"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Reveal from "./Reveal";
import {
  askUrl,
  CATEGORIES,
  categoryOf,
  isPremium,
  liveUrl,
  loadList,
  orderUrl,
  pictureUrl,
  savedList,
  type SiteTemplate,
} from "@/lib/templates";

/**
 * The choice lives in the address, so a filtered list can be sent as a link:
 * /templates/#avto, /templates/#300 or /templates/#magazia/300.
 */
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

function choose(category: string | null, price: number | null) {
  const { pathname, search } = window.location;
  const hash = [category, price].filter(Boolean).join("/");
  window.history.replaceState(null, "", `${pathname}${search}${hash ? `#${hash}` : ""}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.2, 0.7, 0.3, 1)";

/**
 * When the list changes, the cards that stay glide from their old place to the
 * new one, and the rest fade in. Someone deep in the list is taken back to its
 * start, because the page under them has changed.
 */
function useGlide(change: string) {
  const list = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, DOMRect>());
  const shown = useRef(change);

  // Before the change: where the cards on the screen are now.
  const remember = () => {
    places.current = new Map();
    for (const card of list.current?.querySelectorAll<HTMLElement>("[data-card]") ?? []) {
      const place = card.getBoundingClientRect();
      if (place.bottom > 0 && place.top < window.innerHeight) {
        places.current.set(card.dataset.card!, place);
      }
    }
  };

  useLayoutEffect(() => {
    if (shown.current === change || !list.current || !bar.current) return;
    shown.current = change;

    // Where the bar stands while it is not stuck to the header.
    const start = bar.current.parentElement!.getBoundingClientRect().top;
    const stuck = parseFloat(getComputedStyle(bar.current).top);
    if (start < stuck) {
      window.scrollTo({ top: window.scrollY + start - stuck, behavior: "instant" });
    }
    if (calm()) return;

    let entering = 0;
    for (const card of list.current.querySelectorAll<HTMLElement>("[data-card]")) {
      for (const running of card.getAnimations()) running.cancel();
      const now = card.getBoundingClientRect();
      if (now.bottom < 0 || now.top > window.innerHeight) continue;
      const before = places.current.get(card.dataset.card!);
      if (before) {
        const x = before.left - now.left;
        const y = before.top - now.top;
        if (x || y) {
          card.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
            duration: 550,
            easing: EASE,
          });
        }
      } else {
        card.animate(
          [
            { opacity: 0, transform: "translateY(20px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 500, delay: 80 + entering++ * 45, easing: EASE, fill: "backwards" }
        );
      }
    }
    places.current = new Map();
  }, [change]);

  return { list, bar, remember };
}

/** Buttons with one highlight that slides to the chosen one. On phones they are one row that scrolls sideways. */
function Chips<T extends string | number>({
  label,
  options,
  chosen,
  onChoose,
}: {
  label: string;
  options: { value: T | null; text: string }[];
  chosen: T | null;
  onChoose: (value: T | null) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const button = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!button || !highlight.current) return;
      highlight.current.style.width = `${button.offsetWidth}px`;
      highlight.current.style.height = `${button.offsetHeight}px`;
      highlight.current.style.transform = `translate(${button.offsetLeft}px, ${button.offsetTop}px)`;
    };
    place();
    // The font arrives late, and a window of another width moves the buttons
    // without resizing them, so the row is watched too, with its padding.
    const resized = new ResizeObserver(place);
    if (row.current) resized.observe(row.current, { box: "border-box" });
    for (const button of row.current?.querySelectorAll("button") ?? []) resized.observe(button);
    return () => resized.disconnect();
  }, [chosen, options]);

  useEffect(() => {
    const button = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row.current || !button) return;
    row.current.scrollTo({
      left: button.offsetLeft - (row.current.clientWidth - button.offsetWidth) / 2,
      behavior: calm() ? "instant" : "smooth",
    });
  }, [chosen]);

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      className="relative -mx-6 flex gap-1 overflow-x-auto px-6 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
    >
      <span
        ref={highlight}
        aria-hidden="true"
        className="absolute left-0 top-0 rounded-full bg-accent transition-[transform,width] duration-500 ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none"
      />
      {options.map(({ value, text }) => (
        <button
          key={value ?? "all"}
          type="button"
          aria-pressed={chosen === value}
          onClick={() => onChoose(value)}
          className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors duration-300 ${
            chosen === value ? "text-white" : "text-muted hover:text-fg"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A screenshot that fades in once it has loaded. */
function Picture({ template, view }: { template: SiteTemplate; view: "desktop" | "mobile" }) {
  const [loaded, setLoaded] = useState(false);
  const [width, height] = view === "desktop" ? [1600, 1060] : [780, 1688];

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // It may have loaded before React was there to hear about it.
      ref={(image) => {
        if (image?.complete && image.naturalWidth) setLoaded(true);
      }}
      onLoad={() => setLoaded(true)}
      src={pictureUrl(template, view)}
      alt=""
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={`h-full w-full object-cover object-top transition-[opacity,scale] duration-[900ms] ease-[ease] motion-reduce:transition-none ${
        loaded ? "opacity-100" : "opacity-0"
      } ${view === "desktop" ? "group-hover:scale-[1.035] motion-reduce:group-hover:scale-100" : ""}`}
    />
  );
}

/** Tailwind 4 moves and scales with `translate` and `scale`, so these are what a transition must name, not `transform`. */
const PRESS =
  "transition-[color,background-color,border-color,opacity,scale] duration-500 ease-[ease] active:scale-[0.97] active:duration-150 motion-reduce:transition-none motion-reduce:active:scale-100";

function Card({ template }: { template: SiteTemplate }) {
  const name = template.style ? `${template.title}, ${template.style}` : template.title;

  return (
    <article
      data-card={template.slug}
      className="row-span-4 grid grid-rows-subgrid overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(17,24,39,0.05),0_10px_28px_-18px_rgba(17,24,39,0.25)] transition-[translate,box-shadow] duration-700 ease-[ease] group-hover:-translate-y-1 group-hover:shadow-[0_2px_4px_rgba(17,24,39,0.05),0_26px_48px_-22px_rgba(17,24,39,0.35)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
    >
      <a
        href={liveUrl(template)}
        target="_blank"
        rel="noopener"
        aria-label={`${name}: ნახეთ ცოცხლად`}
        className="relative block aspect-[1600/1060] overflow-hidden border-b border-line bg-surface-2"
      >
        <Picture template={template} view="desktop" />
        <span className="absolute -bottom-3 right-4 block aspect-[390/844] w-[19%] overflow-hidden rounded-[10px] border-[3px] border-[#22262c] bg-surface-2 shadow-[0_10px_24px_-8px_rgba(17,24,39,0.5)] transition-[translate] duration-[900ms] ease-[ease] group-hover:-translate-y-2 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
          <Picture template={template} view="mobile" />
        </span>
      </a>

      {/* The rows line up across the cards beside each other, however long a title is. */}
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex flex-wrap gap-1.5 text-[12px] font-medium">
            {isPremium(template) && (
              <span className="rounded-full bg-accent px-3 py-1 text-white">პრემიუმ</span>
            )}
            {template.style && (
              <span className="rounded-full bg-surface-2 px-3 py-1 text-muted">{template.style}</span>
            )}
          </span>
          <span className="whitespace-nowrap text-xl font-medium leading-7 text-fg">{template.price} ₾</span>
        </div>
        <h3 className="mt-3 font-display text-lg font-medium leading-snug text-fg">{template.title}</h3>
      </div>

      <ul className="space-y-1.5 px-5 pt-3 text-[13px] leading-relaxed text-muted">
        {template.includes.map((line) => (
          <li key={line} className="flex gap-2.5">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-[3px] h-3.5 w-3.5 shrink-0 text-subtle">
              <path d="m3 8.5 3.2 3.2L13 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {line}
          </li>
        ))}
      </ul>

      <div className="flex gap-2.5 p-5">
        <a
          href={liveUrl(template)}
          target="_blank"
          rel="noopener"
          className={`flex-1 whitespace-nowrap rounded-full border border-line-strong px-2 py-2.5 text-center text-[13px] font-medium text-fg hover:border-subtle hover:bg-surface-2 ${PRESS}`}
        >
          ნახეთ ცოცხლად
        </a>
        <a
          href={orderUrl(template)}
          target="_blank"
          rel="noopener"
          aria-label={`ეს მინდა: ${name}`}
          className={`flex-1 whitespace-nowrap rounded-full bg-button px-2 py-2.5 text-center text-[13px] font-medium text-white hover:opacity-85 ${PRESS}`}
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
  const categories = useMemo(() => {
    const used = new Set(list.templates.map(categoryOf));
    return Object.keys(CATEGORIES).filter((category) => used.has(category));
  }, [list]);
  const priceOptions = useMemo(
    () => [
      { value: null, text: "ყველა ფასი" },
      ...prices.map((value) => ({ value, text: `${value} ₾` })),
    ],
    [prices]
  );
  const categoryOptions = useMemo(
    () => [
      { value: null, text: "ყველა" },
      ...categories.map((value) => ({ value, text: CATEGORIES[value] })),
    ],
    [categories]
  );
  const parts = hash.split("/");
  const category = categories.find((value) => parts.includes(value)) ?? null;
  const price = prices.find((value) => parts.includes(String(value))) ?? null;

  const { list: listRef, bar, remember } = useGlide(`${category}|${price}|${query.trim()}`);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = list.templates.filter((t) => {
    if (price !== null && t.price !== price) return false;
    const text =
      `${t.title} ${t.style} ${t.package} ${CATEGORIES[categoryOf(t)]} ${t.includes.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const groups = categories
    .filter((value) => category === null || value === category)
    .map((value) => ({ value, templates: matches.filter((t) => categoryOf(t) === value) }))
    .filter((group) => group.templates.length > 0);

  return (
    <>
      <section className="px-6 pb-10 pt-14 md:pb-12 md:pt-20">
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

      <div className="px-6 pb-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Chips
            label="ფასი"
            options={priceOptions}
            chosen={price}
            onChoose={(value) => {
              remember();
              choose(category, value);
            }}
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              remember();
              setQuery(event.target.value);
            }}
            placeholder="მოძებნეთ: სალონი, მაღაზია..."
            aria-label="თიმფლეითის ძებნა"
            className="w-full rounded-full border border-line-strong bg-surface px-4 py-2 text-base text-fg transition-colors duration-300 placeholder:text-subtle hover:border-subtle md:w-72 md:text-[13px]"
          />
        </div>
      </div>

      <div>
        <div
          ref={bar}
          className="sticky top-[70px] z-40 border-y border-line bg-bg/95 px-6 backdrop-blur-xl"
        >
          <div className="mx-auto max-w-6xl py-2">
            <Chips
              label="საქმიანობა"
              options={categoryOptions}
              chosen={category}
              onChoose={(value) => {
                remember();
                choose(value, price);
              }}
            />
          </div>
        </div>

        <div ref={listRef} className="min-h-[70vh] px-6 pb-24 [overflow-anchor:none]">
          <div className="mx-auto max-w-6xl">
            {groups.map(({ value, templates }) => (
              <section key={value} aria-labelledby={`category-${value}`} className="pt-12 md:pt-16">
                <h2
                  id={`category-${value}`}
                  className="border-b border-line pb-5 font-display text-2xl font-medium text-fg md:text-3xl"
                >
                  {CATEGORIES[value]}
                </h2>
                <div className="mt-8 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                  {templates.map((template, i) => (
                    <Reveal
                      key={template.slug}
                      delay={(i % 3) * 70}
                      // It stays still while the card rises, so the pointer never slips off the edge.
                      className="group row-span-4 mb-6 grid grid-rows-subgrid"
                    >
                      <Card template={template} />
                    </Reveal>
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
                    remember();
                    setQuery("");
                    choose(null, null);
                  }}
                  className={`mt-6 cursor-pointer rounded-full border border-line-strong px-5 py-2.5 text-[13px] font-medium text-fg hover:border-fg ${PRESS}`}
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
            className={`shrink-0 rounded-full bg-button px-6 py-3 text-[13px] font-medium text-white hover:opacity-85 ${PRESS}`}
          >
            მოგვწერეთ Messenger-ში
          </a>
        </div>
      </section>
    </>
  );
}
