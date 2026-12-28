import { instrumentSerif, notoTelugu } from "@/lib/fonts";

export function HeroProof() {
  return (
    <p className="mt-5 flex flex-wrap items-baseline justify-center gap-x-2.5 text-[15px] leading-relaxed text-secondary">
      <span className={`${notoTelugu.className} text-[1.15rem] leading-none text-primary`}>తెలుగు</span>
      <span className="text-primary/30" aria-hidden>
        +
      </span>
      <span className={`${instrumentSerif.className} italic text-primary/55`}>English</span>
      <span className="text-primary/25">·</span>
      <span>one class, Tinglish</span>
    </p>
  );
}
