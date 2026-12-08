/* eslint-disable @next/next/no-img-element */
import type { Service } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { ServiceIcon } from "@/components/ui/icons";

export default function Services({ services }: { services: Service[] }) {
  return (
    <section id="services" className="relative bg-paper-2 py-24 sm:py-32">
      <div className="container-x relative">
        <SectionHeader
          align="center"
          index="02"
          eyebrow="Services"
          heading="소셜 매시업부터 운영까지, 한 번에"
          description="채널과 웹사이트를 따로 만들지 않습니다. 연결을 전제로 설계하고, 운영까지 이어지도록 만듭니다."
        />

        <ul className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <li
              key={s.id}
              className="group bubble relative flex flex-col items-center border border-line bg-paper px-7 pb-9 pt-10 text-center transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-teal-deep hover:shadow-[0_24px_50px_-30px_rgba(1,105,104,0.45)]"
              data-reveal
              style={{ ["--i" as string]: i % 3 }}
            >
              <span className="absolute left-5 top-5 font-mono text-[12px] text-muted/70">{String(i + 1).padStart(2, "0")}</span>
              <span className="bubble grid h-16 w-16 place-items-center bg-mint text-teal-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-teal">
                <ServiceIcon name={s.icon} className="h-7 w-7" />
              </span>
              <h3 className="mt-6 text-[21px] font-bold tracking-[-0.02em] text-ink">{s.title}</h3>
              {s.subtitle && <p className="mt-1 text-[14px] font-semibold text-teal-ink">{s.subtitle}</p>}
              <p className="mt-4 text-[15px] leading-relaxed text-muted">{s.description}</p>
              {s.image_url && (
                <img src={s.image_url} alt={`${s.title} 대표 이미지`} loading="lazy" className="bubble-sm mt-6 aspect-[16/9] w-full object-cover" />
              )}
            </li>
          ))}
        </ul>

        <div className="mt-12 flex justify-center" data-reveal>
          <a href="#contact" className="btn-outline">어떤 서비스가 맞을지 상담받기</a>
        </div>
      </div>
    </section>
  );
}
