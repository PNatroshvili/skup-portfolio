"use client";

import Reveal from "./Reveal";
import { useLanguage } from "./LanguageProvider";
import { siteContent } from "@/lib/content";

export default function Why() {
  const { t } = useLanguage();
  const why = siteContent.why;

  return (
    <section className="border-t border-line px-6 py-24 md:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-[12px] font-medium tracking-[0.12em] text-muted">{t(why.title)}</p>
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-medium leading-tight text-fg md:text-5xl">{t(why.heading)}</h2>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {why.items.map((item, i) => (
            <Reveal key={i} delay={i * 70}>
              <div className="card-premium h-full p-7">
                <span className="font-display text-sm tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-5 font-display text-lg font-medium leading-snug text-fg">{t(item.title)}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-muted">{t(item.description)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
