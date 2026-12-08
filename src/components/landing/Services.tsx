/* eslint-disable @next/next/no-img-element */
import type { Service } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { ServiceIcon } from "@/components/ui/icons";

export default function Services({ services }: { services: Service[] }) {
  return (
    <section id="services" className="relative bg-paper-2 py-24 sm:py-32">
      <div className="absolute inset-0 grid-bg-light [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" aria-hidden="true" />
      <div className="container-x relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeader
            index="02"
            eyebrow="Services"
            heading="소셜 매시업부터 운영까지, 한 번에"
            description="채널과 웹사이트를 따로 만들지 않습니다. 연결을 전제로 설계하고, 운영까지 이어지도록 만듭니다."
          />
          <a href="#contact" className="btn-outline" data-reveal>상담 요청하기</a>
        </div>

        <ul className="mt-14 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <li key={s.id} className="group relative bg-paper p-7 transition-colors duration-300 hover:bg-ink sm:p-8" data-reveal style={{ ["--i" as string]: i % 3 }}>
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-sm border border-line text-ink transition-colors duration-300 group-hover:border-teal group-hover:bg-teal group-hover:text-ink">
                  <ServiceIcon name={s.icon} />
                </span>
                <span className="font-mono text-[12px] text-muted transition-colors group-hover:text-white/40">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-8 text-[22px] font-bold tracking-[-0.02em] text-ink transition-colors group-hover:text-white">{s.title}</h3>
              {s.subtitle && <p className="mt-1 text-[14px] font-semibold text-teal-ink transition-colors group-hover:text-teal">{s.subtitle}</p>}
              <p className="mt-4 text-[15px] leading-relaxed text-muted transition-colors group-hover:text-white/70">{s.description}</p>
              {s.image_url && (
                <img src={s.image_url} alt={`${s.title} 대표 이미지`} loading="lazy" className="mt-6 aspect-[16/9] w-full rounded-xs object-cover" />
              )}
              <span className="absolute bottom-0 left-0 h-[3px] w-0 bg-teal transition-[width] duration-500 group-hover:w-full" aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
