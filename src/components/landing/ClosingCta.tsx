import { ArrowRight } from "@/components/ui/icons";

/** Centered closing call-to-action band that leads into the contact form. */
export default function ClosingCta() {
  return (
    <section aria-labelledby="closing-cta-title" className="relative overflow-hidden bg-teal text-ink">
      <svg className="absolute inset-0 h-full w-full opacity-[0.14]" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 40">
        <g stroke="#0d1818" strokeWidth="0.15" fill="none">
          <path d="M0 30 C 20 10, 40 35, 60 18 S 90 8, 100 20" />
          <path d="M0 36 C 25 18, 45 40, 65 24 S 92 14, 100 28" />
        </g>
      </svg>
      <div className="container-x relative flex flex-col items-center gap-4 py-20 text-center sm:py-24">
        <p className="text-[17px] font-semibold text-teal-ink sm:text-[19px]" data-reveal>궁금한 점이 있으신가요?</p>
        <h2 id="closing-cta-title" className="text-[30px] font-bold leading-[1.22] tracking-[-0.035em] sm:text-[44px]" data-reveal style={{ ["--i" as string]: 1 }}>
          채널은 그대로, 브랜드의 집을 지으세요.
        </h2>
        <p className="max-w-[540px] text-[16px] leading-relaxed text-ink/70 sm:text-[17px]" data-reveal style={{ ["--i" as string]: 2 }}>
          흩어진 SNS 콘텐츠를 하나의 독립 웹사이트로 묶는 방법을 함께 찾아드립니다.
        </p>
        <a href="#contact" className="btn-primary-dark mt-4 !px-7 !py-3.5" data-reveal style={{ ["--i" as string]: 3 }}>
          상담하러 가기 <ArrowRight className="arrow" />
        </a>
      </div>
    </section>
  );
}
