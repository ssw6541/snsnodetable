/**
 * SMTP socket for Nodemailer's official `getSocket` option on Cloudflare Workers/Pages.
 *
 * Why: on the production edge, Node-compat `tls.connect({ socket })` (Nodemailer's STARTTLS
 * upgrade) hung until UPGRADE_TIMEOUT, and TLS to an IP literal is refused. Cloudflare's native
 * TCP API (`cloudflare:sockets`) connects by hostname and performs TLS / STARTTLS itself with
 * certificate verification done by the runtime. The resulting stream is wrapped as a Node Duplex
 * and handed to Nodemailer, which then runs EHLO / AUTH / MAIL / RCPT / DATA as usual.
 *
 * - implicit TLS (secure, e.g. 465): secureTransport "on"
 * - requireTLS (e.g. 587): secureTransport "starttls"; greeting, EHLO, STARTTLS exchanged here,
 *   then startTls(); the server's real greeting is replayed to Nodemailer, which re-sends EHLO
 *   over TLS (RFC 3207). Any byte received after the STARTTLS reply aborts (injection guard).
 * - otherwise (local plain SMTP such as Mailpit): node:net.
 *
 * Only stage names are reported through `mark`; no credentials, commands args or content.
 */
import net from "node:net";
import { Duplex } from "node:stream";
import { connect } from "cloudflare:sockets";

type CfSocket = ReturnType<typeof connect>;

type Mark = (step: string) => void;
// Nodemailer types `connection` as net.Socket; it only uses the Duplex surface plus setTimeout.
// `secure` is merged into the transport options: a socket already upgraded here must not get a second STARTTLS.
type SocketOptions = { connection: net.Socket; secured: boolean; secure?: boolean };
type GetSocketOpts = { host?: string; port?: number | string; secure?: boolean; requireTLS?: boolean; connectionTimeout?: number };

class StageError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

/** Reads one complete (possibly multi-line) SMTP reply. Returns [reply, leftover bytes]. */
async function readReply(reader: ReadableStreamDefaultReader<Uint8Array>, buf: string): Promise<[string, string]> {
  const dec = new TextDecoder();
  for (;;) {
    const lines = buf.split("\r\n");
    for (let i = 0; i < lines.length - 1; i++) {
      if (/^\d{3} /.test(lines[i])) return [lines.slice(0, i + 1).join("\r\n"), lines.slice(i + 1).join("\r\n")];
      if (!/^\d{3}-/.test(lines[i])) throw new StageError("Malformed SMTP reply", "EPROTOCOL");
    }
    if (buf.length > 16_384) throw new StageError("SMTP reply too long", "EPROTOCOL");
    const { value, done } = await reader.read();
    if (done) throw new StageError("Connection closed during SMTP setup", "ECONNECTION");
    buf += dec.decode(value, { stream: true });
  }
}

async function openStartTls(host: string, port: number, mark: Mark): Promise<[CfSocket, Uint8Array]> {
  const sock = connect({ hostname: host, port }, { secureTransport: "starttls", allowHalfOpen: false });
  await sock.opened;
  mark("cf.tcpOpen");
  const reader = sock.readable.getReader();
  const writer = sock.writable.getWriter();
  const enc = new TextEncoder();
  try {
    let rest = "";
    let greeting: string;
    [greeting, rest] = await readReply(reader, rest);
    if (!greeting.startsWith("220")) throw new StageError("Unexpected greeting", "EPROTOCOL");
    mark("cf.greeting");
    await writer.write(enc.encode("EHLO [127.0.0.1]\r\n"));
    let ehlo: string;
    [ehlo, rest] = await readReply(reader, rest);
    if (!ehlo.startsWith("250") || !/^250[ -]STARTTLS\b/im.test(ehlo)) throw new StageError("Server does not offer STARTTLS", "ETLS");
    mark("cf.ehlo");
    await writer.write(enc.encode("STARTTLS\r\n"));
    let st: string;
    [st, rest] = await readReply(reader, rest);
    if (!st.startsWith("220")) throw new StageError("STARTTLS rejected", "ETLS");
    if (rest) throw new StageError("Unexpected data after STARTTLS", "ETLS");
    mark("cf.starttlsReply");
    reader.releaseLock();
    writer.releaseLock();
    const secure = sock.startTls();
    await secure.opened;
    mark("cf.tlsSecure");
    return [secure, enc.encode(greeting + "\r\n")];
  } catch (e) {
    sock.close().catch(() => {});
    throw e;
  }
}

/** Wraps a Cloudflare socket as the Node stream Nodemailer expects (write/pipe/end/setTimeout). */
function toDuplex(sock: CfSocket, prefix?: Uint8Array): Duplex {
  const reader = sock.readable.getReader();
  const writer = sock.writable.getWriter();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idleMs = 0;
  const touch = () => {
    if (timer) clearTimeout(timer);
    timer = idleMs ? setTimeout(() => d.emit("timeout"), idleMs) : undefined;
  };
  const d = new Duplex({
    read() {
      reader.read().then(
        ({ value, done }: ReadableStreamReadResult<Uint8Array>) => {
          touch();
          d.push(done ? null : Buffer.from(value));
        },
        (err: Error) => d.destroy(err),
      );
    },
    write(chunk: Buffer, _enc, cb) {
      touch();
      writer.write(chunk).then(() => cb(), cb);
    },
    final(cb) {
      writer.close().then(() => cb(), () => cb());
    },
    destroy(err, cb) {
      if (timer) clearTimeout(timer);
      sock.close().catch(() => {});
      cb(err);
    },
  });
  if (prefix) d.push(Buffer.from(prefix));
  Object.assign(d, {
    setTimeout(ms: number, cb?: () => void) {
      idleMs = ms;
      if (cb) d.once("timeout", cb);
      touch();
      return d;
    },
    setKeepAlive: () => d,
    setNoDelay: () => d,
  });
  return d;
}

export function cloudflareSmtpSocket(mark: Mark) {
  return (opts: GetSocketOpts, cb: (err: Error | null, socketOptions?: SocketOptions) => void): void => {
    const host = String(opts.host);
    const port = Number(opts.port);
    const mode = opts.secure ? "tls" : opts.requireTLS ? "starttls" : "plain";
    mark(`getSocket:${port}:${mode}`);
    if (mode === "plain") {
      const connection = net.connect({ host, port });
      mark("getSocket.cb");
      return cb(null, { connection, secured: false });
    }
    const open = async (): Promise<SocketOptions> => {
      if (mode === "tls") {
        const sock = connect({ hostname: host, port }, { secureTransport: "on", allowHalfOpen: false });
        await sock.opened;
        mark("cf.tlsOpen");
        return { connection: toDuplex(sock) as unknown as net.Socket, secured: true };
      }
      const [sock, greeting] = await openStartTls(host, port, mark);
      return { connection: toDuplex(sock, greeting) as unknown as net.Socket, secured: true, secure: true };
    };
    const limit = Number(opts.connectionTimeout) || 10_000;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      deadline = setTimeout(() => reject(new StageError("SMTP socket setup timed out", "ETIMEDOUT")), limit);
    });
    Promise.race([open(), timeout]).then(
      (so) => {
        clearTimeout(deadline);
        mark("getSocket.cb");
        cb(null, so);
      },
      (err: Error & { code?: string }) => {
        clearTimeout(deadline);
        mark(`getSocket.error:${err.code ?? ""}`);
        cb(err);
      },
    );
  };
}
