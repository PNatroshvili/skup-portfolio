"use client";

import Reveal from "./Reveal";
import { useLanguage } from "./LanguageProvider";
import { siteContent } from "@/lib/content";

export default function Faq() {
  const { t, locale } = useLanguage();
  const faq = siteContent.faq;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.items.map((item) => ({
      "@type": "Question",
      name: item.q[locale],
      acceptedAnswer: { "@type": "Answer", text: item.a[locale] },
    })),
  };

  return (
    <section id="faq" className="border-t border-line px-6 py-24 md:py-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[320px_1fr] md:gap-16">
        <Reveal>
          <div className="md:sticky md:top-28">
            <p className="text-[12px] font-medium tracking-[0.12em] text-muted">{t(faq.title)}</p>
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight text-fg md:text-4xl">{t(faq.heading)}</h2>
          </div>
        </Reveal>

        <div className="border-t border-line">
          {faq.items.map((item, i) => (
            <Reveal key={i} delay={i * 40}>
              <details className="faq group border-b border-line">
                <summary className="flex items-center justify-between gap-6 py-6 text-left font-display text-lg text-fg transition-colors hover:text-accent md:text-xl">
                  {t(item.q)}
                  <span className="faq-plus flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-lg leading-none text-subtle group-open:border-accent group-open:text-accent">
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pb-7 text-[15px] leading-[1.75] text-muted">{t(item.a)}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
