"use client";

import { useEffect, useState } from "react";
import { siteContent } from "@/lib/content";

const shadow = "shadow-[0_40px_90px_-30px_rgba(0,0,0,0.95)]";

/**
 * Hero visual: one laptop that cross-fades through the studio's own projects,
 * with the active project's name underneath. Pure presentation — all images
 * are already used further down the page.
 */
export default function HeroShowcase() {
  const slides = siteContent.projects.items
    .filter((p) => p.image)
    .slice(0, 5)
    .map((p) => ({ name: p.name, src: (p.image as { desktop: string }).desktop }));
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % slides.length), 4200);
    return () => window.clearInterval(id);
  }, [slides.length]);

  return (
    <div className="relative">
      <div aria-hidden className="glow-sand absolute -inset-10 -z-10 opacity-80 blur-2xl" />
      <div className="float-slow">
        <div className={`rounded-t-[14px] border border-white/12 bg-[#1b1b1e] p-[6px] ${shadow}`}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] bg-black">
            {slides.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={s.name}
                src={s.src}
                alt={s.name}
                loading={i === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-1000 ${
                  i === active ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
          </div>
        </div>
        <div className="relative left-1/2 h-[11px] w-[110%] -translate-x-1/2 rounded-b-[12px] border-x border-b border-white/10 bg-linear-to-b from-[#26262a] to-[#0f0f11]">
          <div className="absolute left-1/2 top-0 h-[4px] w-[14%] -translate-x-1/2 rounded-b-full bg-black/60" />
        </div>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <p className="font-display text-sm text-fg">
          <span className="text-subtle">{String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
          <span className="ml-3">{slides[active]?.name}</span>
        </p>
        <div className="flex gap-1.5" role="tablist" aria-label="Projects">
          {slides.map((s, i) => (
            <button
              key={s.name}
              role="tab"
              aria-selected={i === active}
              aria-label={s.name}
              onClick={() => setActive(i)}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === active ? "w-8 bg-accent" : "w-3 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
