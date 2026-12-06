"use client";

import { siteContent } from "@/lib/content";

/** Slow band of shipped project names — social proof without made-up logos. */
export default function Marquee() {
  const names = siteContent.projects.items.map((p) => p.name);
  const row = [...names, ...names];

  return (
    <div aria-hidden className="marquee overflow-hidden border-y border-line py-6">
      <div className="marquee-track">
        {row.map((name, i) => (
          <span key={i} className="flex shrink-0 items-center font-display text-lg text-subtle md:text-xl">
            <span className="px-8 transition-colors hover:text-fg md:px-12">{name}</span>
            <span className="h-1 w-1 rounded-full bg-accent/70" />
          </span>
        ))}
      </div>
    </div>
  );
}
