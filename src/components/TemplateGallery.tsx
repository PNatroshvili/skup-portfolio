"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  askUrl,
  liveUrl,
  loadList,
  orderUrl,
  pictureUrl,
  savedList,
  type SiteTemplate,
} from "@/lib/templates";

/** The chosen price lives in the address (/templates/#400), so a filtered list can be sent as a link. */
const onHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const useHash = () =>
  useSyncExternalStore(
    onHash,
    () => window.location.hash.slice(1),
    () => ""
  );

function choose(price: number | null) {
  const { pathname, search } = window.location;
  window.history.replaceState(null, "", `${pathname}${search}${price ? `#${price}` : ""}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  const list = document.getElementById("list");
  if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView();
}

function Card({ template }: { template: SiteTemplate }) {
  const name = template.style ? `${template.title}, ${template.style}` : template.title;

  return (
    <article className="flex flex-col">
      <a
        href={liveUrl(template)}
        target="_blank"
        rel="noopener"
        aria-label={`${name}: ნახეთ ცოცხლად`}
        className="group relative block pb-4 pr-3"
      >
        <span className="block aspect-[1600/1060] overflow-hidden rounded-lg border border-line-strong bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pictureUrl(template, "desktop")}
            alt=""
            width={1600}
            height={1060}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </span>
        <span className="absolute bottom-0 right-0 block aspect-[390/844] w-[19%] overflow-hidden rounded-[10px] border-[3px] border-[#1b1b1e] bg-surface shadow-[0_12px_28px_-8px_rgba(0,0,0,0.8)] outline outline-1 outline-white/15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pictureUrl(template, "mobile")}
            alt=""
            width={780}
            height={1688}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
          />
        </span>
      </a>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-medium leading-snug text-fg">{template.title}</h3>
          {template.style && <p className="mt-1 text-[13px] text-accent">{template.style}</p>}
        </div>
        <p className="shrink-0 whitespace-nowrap font-display text-lg font-medium leading-snug text-fg">
          {template.price} ₾
        </p>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-muted">{template.includes.join(" · ")}</p>

      <div className="mt-auto flex gap-2.5 pt-5">
        <a
          href={liveUrl(template)}
          target="_blank"
          rel="noopener"
          className="flex-1 whitespace-nowrap rounded-full border border-line-strong px-3 py-2.5 text-center text-[13px] font-medium text-fg transition-colors hover:border-fg"
        >
          ნახეთ ცოცხლად
        </a>
        <a
          href={orderUrl(template)}
          target="_blank"
          rel="noopener"
          aria-label={`ეს მინდა: ${name}`}
          className="flex-1 whitespace-nowrap rounded-full bg-fg px-3 py-2.5 text-center text-[13px] font-medium text-bg transition-opacity hover:opacity-85"
        >
          ეს მინდა
        </a>
      </div>
    </article>
  );
}

export default function TemplateGallery() {
  const [list, setList] = useState(savedList);
  const [query, setQuery] = useState("");
  const hash = useHash();

  useEffect(() => {
    const request = new AbortController();
    loadList(request.signal).then((latest) => {
      if (latest && !request.signal.aborted) setList(latest);
    });
    return () => request.abort();
  }, []);

  const prices = useMemo(
    () => [...new Set(list.templates.map((t) => t.price))].sort((a, b) => a - b),
    [list]
  );
  const chosen = prices.find((price) => String(price) === hash) ?? null;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = list.templates.filter((t) => {
    const text = `${t.title} ${t.style} ${t.package} ${t.includes.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const groups = prices
    .filter((price) => chosen === null || price === chosen)
    .map((price) => {
      const templates = matches.filter((t) => t.price === price);
      return { price, templates, kinds: [...new Set(templates.map((t) => t.package))] };
    })
    .filter((group) => group.templates.length > 0);

  return (
    <>
      <section className="px-6 pb-12 pt-14 md:pb-16 md:pt-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="max-w-3xl text-balance font-display text-4xl font-medium leading-[1.2] tracking-tight text-fg md:text-5xl">
            აირჩიეთ საიტი თქვენი საქმისთვის
          </h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted">
            {list.templates.length} მზა დიზაინი. გახსენით ცოცხლად, დაათვალიერეთ და მოგვწერეთ,
            რომელი მოგწონთ. ტექსტებს, ფოტოებს, ფერებსა და პროდუქტებს თქვენს სურვილზე მოვარგებთ.
          </p>
          <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-subtle">
            ფასი საიტის დამზადებისაა. ცალკე ემატება დომენი, წელიწადში {list.domain}&nbsp;₾, და
            ჰოსტინგი, თვეში {list.hosting}&nbsp;₾. ნიმუშებში სახელები, ფასები და პროდუქტები მოგონილია.
          </p>
        </div>
      </section>

      <div id="list" className="scroll-mt-[70px]">
        {/* On phones the search slides under the header and only the prices stay in view. */}
        <div className="sticky top-4 z-40 border-y md:top-[70px] border-line bg-bg/95 px-6 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-col-reverse gap-3 py-3 md:flex-row md:items-center md:justify-between">
            <div
              role="group"
              aria-label="ფასი"
              className="-mx-6 flex gap-2 overflow-x-auto px-6 py-1 [scrollbar-width:none] md:mx-0 md:px-1"
            >
              {[null, ...prices].map((price) => (
                <button
                  key={price ?? "all"}
                  type="button"
                  aria-pressed={chosen === price}
                  onClick={() => choose(price)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium transition-colors ${
                    chosen === price
                      ? "border-accent bg-accent text-bg"
                      : "border-line-strong text-muted hover:text-fg"
                  }`}
                >
                  {price === null ? "ყველა" : `${price} ₾`}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="მოძებნეთ: სალონი, მაღაზია..."
              aria-label="თიმფლეითის ძებნა"
              className="w-full rounded-full border border-line-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-subtle md:w-72 md:text-[13px]"
            />
          </div>
        </div>

        <div className="px-6 pb-24">
          <div className="mx-auto max-w-6xl">
            {groups.map(({ price, templates, kinds }) => (
              <section key={price} aria-labelledby={`price-${price}`} className="pt-14 md:pt-20">
                <div className="flex flex-col gap-2 border-b border-line pb-5 md:flex-row md:items-baseline md:gap-6">
                  <h2 id={`price-${price}`} className="font-display text-3xl font-medium text-fg">
                    {price} ₾
                  </h2>
                  <p className="text-[14px] leading-relaxed text-muted">{kinds.join(" · ")}</p>
                </div>
                <div className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                  {templates.map((template) => (
                    <Card key={template.slug} template={template} />
                  ))}
                </div>
              </section>
            ))}

            {groups.length === 0 && (
              <div className="py-24 text-center">
                <p className="font-display text-xl font-medium text-fg">ასეთი ნიმუში ჯერ არ გვაქვს</p>
                <p className="mt-3 text-[14px] leading-relaxed text-muted">
                  სცადეთ სხვა სიტყვა ან მოგვწერეთ, რას საქმიანობთ.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    choose(null);
                  }}
                  className="mt-6 cursor-pointer rounded-full border border-line-strong px-5 py-2.5 text-[13px] font-medium text-fg transition-colors hover:border-fg"
                >
                  ყველას ჩვენება
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="border-t border-line px-6 py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-2xl font-medium text-fg">ვერ აირჩიეთ?</h2>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
              მოგვწერეთ, რას საქმიანობთ, და შესაფერის ნიმუშს გაჩვენებთ. საიტს თქვენი საკუთარი
              დიზაინითაც ვაკეთებთ.
            </p>
          </div>
          <a
            href={askUrl}
            target="_blank"
            rel="noopener"
            className="shrink-0 rounded-full bg-fg px-6 py-3 text-[13px] font-medium text-bg transition-opacity hover:opacity-85"
          >
            მოგვწერეთ Messenger-ში
          </a>
        </div>
      </section>
    </>
  );
}
