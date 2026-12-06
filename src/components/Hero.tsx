"use client";

import Reveal from "./Reveal";
import HeroShowcase from "./HeroShowcase";
import { useLanguage } from "./LanguageProvider";
import { siteContent } from "@/lib/content";

export default function Hero() {
  const { t } = useLanguage();
  const hero = siteContent.hero;

  return (
    <section id="top" className="relative overflow-hidden px-6 pt-20 pb-16 md:pt-28 md:pb-24">
      <div aria-hidden className="glow-sand pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 -z-10 opacity-[0.3] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div>
          <Reveal>
            <span className="eyebrow-pill">{t(hero.eyebrow)}</span>
          </Reveal>

          <Reveal delay={60}>
            <h1 className="mt-7 font-display text-[2.4rem] leading-[1.1] font-medium tracking-tight text-fg sm:text-5xl lg:text-[3.1rem]">
              {t(hero.title)} <span className="text-gradient">{t(hero.titleAccent)}</span>
            </h1>
          </Reveal>

          <Reveal delay={140}>
            <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-muted">{t(hero.subtitle)}</p>
          </Reveal>

          <Reveal delay={220}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="group inline-flex items-center gap-2.5 rounded-full bg-fg px-7 py-3.5 text-[13px] font-medium text-bg transition-opacity hover:opacity-85"
              >
                {t(hero.ctaPrimary)}
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform duration-300 group-hover:translate-x-0.5">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <a
                href="#contact"
                className="inline-flex items-center rounded-full border border-line-strong px-7 py-3.5 text-[13px] font-medium text-fg transition-colors hover:border-accent hover:text-accent"
              >
                {t(hero.ctaSecondary)}
              </a>
            </div>
          </Reveal>

          <Reveal delay={300}>
            <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-[12px] tracking-[0.06em] text-subtle">
              {hero.chips.map((chip) => (
                <li key={chip.en} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  {t(chip)}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={200}>
          <HeroShowcase />
        </Reveal>
      </div>
    </section>
  );
}
