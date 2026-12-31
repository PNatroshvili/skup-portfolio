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

    // Beside the list, on wide screens, the prices over it stay in view too.
    const start = bar.current.parentElement!.getBoundingClientRect().top;
    const wanted = parseFloat(getComputedStyle(bar.current).scrollMarginTop);
    if (start < wanted) {
      window.scrollTo({ top: window.scrollY + start - wanted, behavior: "instant" });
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

/**
 * Buttons with one highlight that slides to the chosen one. On phones they are
 * one row that scrolls sideways; `column` stands them in a column on wide screens.
 */
function Chips<T extends string | number>({
  label,
  options,
  chosen,
  onChoose,
  column = false,
}: {
  label: string;
  options: { value: T | null; text: string; count?: number }[];
  chosen: T | null;
  onChoose: (value: T | null) => void;
  column?: boolean;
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
      className={`relative -mx-6 flex gap-1 overflow-x-auto px-6 py-1 [mask-image:linear-gradient(to_right,transparent,#000_1.5rem,#000_calc(100%-1.5rem),transparent)] [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 md:[mask-image:none] ${
        column ? "lg:flex-col lg:flex-nowrap lg:gap-0.5 lg:overflow-visible" : ""
      }`}
    >
      <span
        ref={highlight}
        aria-hidden="true"
        className="absolute left-0 top-0 rounded-full bg-accent transition-[transform,width,height] duration-500 ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none"
      />
      {options.map(({ value, text, count }) => (
        <button
          key={value ?? "all"}
          type="button"
          aria-pressed={chosen === value}
          onClick={() => onChoose(value)}
          className={`relative flex shrink-0 cursor-pointer items-baseline gap-2 whitespace-nowrap rounded-full py-2.5 text-[13px] font-medium leading-5 transition-[color,opacity] duration-300 ${
            column ? "px-4 lg:justify-between" : "px-3 sm:px-4"
          } ${chosen === value ? "text-white" : "text-muted hover:text-fg"} ${
            count === 0 && chosen !== value ? "opacity-45" : ""
          }`}
        >
          {text}
          {count !== undefined && (
            <span
              className={`text-[12px] font-normal tabular-nums transition-colors duration-300 ${
                chosen === value ? "text-white/70" : "text-subtle"
              }`}
            >
              {count}
            </span>
          )}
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

function PremiumMark() {
  return (
    <span className="premium-mark inline-flex items-center gap-1.5 rounded-full py-1 pl-2.5 pr-3 text-[12px] font-medium leading-5">
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="h-3 w-3">
        <path d="M8 .8c.5 3.9 2.8 6.3 7.2 7.2-4.4.9-6.7 3.3-7.2 7.2C7.5 11.3 5.2 8.9.8 8 5.2 7.1 7.5 4.7 8 .8Z" />
      </svg>
      პრემიუმი
    </span>
  );
}

function Card({ template }: { template: SiteTemplate }) {
  const name = template.style ? `${template.title}, ${template.style}` : template.title;
  const premium = isPremium(template);

  return (
    <article
      data-card={template.slug}
      className={`row-span-4 grid grid-rows-subgrid overflow-hidden rounded-[22px] border bg-surface p-2 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_12px_32px_-22px_rgba(17,24,39,0.28)] transition-[translate,box-shadow,border-color] duration-700 ease-[ease] group-hover:-translate-y-1 group-hover:shadow-[0_2px_4px_rgba(17,24,39,0.04),0_30px_56px_-26px_rgba(17,24,39,0.38)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 ${
        premium ? "border-[#f0c04a]" : "border-line group-hover:border-line-strong"
      }`}
    >
      <a
        href={liveUrl(template)}
        target="_blank"
        rel="noopener"
        aria-label={`${name}: ნახეთ ცოცხლად`}
        className="relative block aspect-[1600/1060] overflow-hidden rounded-[15px] bg-surface-2 after:pointer-events-none after:absolute after:inset-0 after:rounded-[15px] after:ring-1 after:ring-inset after:ring-[rgba(17,24,39,0.08)]"
      >
        <Picture template={template} view="desktop" />
        <span className="absolute -bottom-3 right-4 block aspect-[390/844] w-[19%] overflow-hidden rounded-[10px] border-[3px] border-[#22262c] bg-surface-2 shadow-[0_10px_24px_-8px_rgba(17,24,39,0.5)] transition-[translate] duration-[900ms] ease-[ease] group-hover:-translate-y-2 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
          <Picture template={template} view="mobile" />
        </span>
      </a>

      {/* The rows line up across the cards beside each other, however long a title is. */}
      <div className="px-3.5 pt-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-balance font-display text-[19px] font-medium leading-snug text-fg">
            {template.title}
          </h3>
          <span className="whitespace-nowrap text-[21px] font-medium leading-[26px] tabular-nums text-fg">
            {template.price} ₾
          </span>
        </div>
        <div className="mt-2.5 flex min-h-7 items-center">
          {premium ? (
            <PremiumMark />
          ) : (
            <span className="text-[13px] leading-5 text-subtle">{template.style || template.package}</span>
          )}
        </div>
      </div>

      <ul className="mx-3.5 mt-3.5 space-y-2 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
        {template.includes.map((line) => (
          <li key={line} className="flex gap-2.5">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-[3px] h-3.5 w-3.5 shrink-0 text-fg">
              <path d="m3 8.5 3.2 3.2L13 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {line}
          </li>
        ))}
      </ul>

      <div className="flex gap-2 px-1.5 pb-1.5 pt-5">
        <a
          href={liveUrl(template)}
          target="_blank"
          rel="noopener"
          className={`flex-1 whitespace-nowrap rounded-full border border-line-strong px-2 py-[11px] text-center text-[13px] font-medium leading-5 text-fg hover:border-subtle hover:bg-surface-2 ${PRESS}`}
        >
          ნახეთ ცოცხლად
        </a>
        <a
          href={orderUrl(template)}
          target="_blank"
          rel="noopener"
          aria-label={`ეს მინდა: ${name}`}
          className={`flex-1 whitespace-nowrap rounded-full border border-button bg-button px-2 py-[11px] text-center text-[13px] font-medium leading-5 text-white hover:opacity-85 ${PRESS}`}
        >
          ეს მინდა
        </a>
      </div>
    </article>
  );
}

/** The most colourful sites, for the head of the page. One that leaves the list is skipped. */
const SHOWN_FIRST = [
  ["avtoservisi-interaqtiuli", "mtis-turebi", "cxovelebi", "restorani-interaqtiuli"],
  ["sacxobi-interaqtiuli", "binebi", "sabavshvo", "mcenareebi"],
];

/** Screenshots that drift past: two columns beside the title on wide screens, one row under it on others. */
function Showcase({ templates }: { templates: SiteTemplate[] }) {
  const columns = SHOWN_FIRST.map((slugs) =>
    slugs.flatMap((slug) => templates.find((t) => t.slug === slug) ?? [])
  );
  const shots = (row: SiteTemplate[], className: string) =>
    [...row, ...row].map((template, i) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={i}
        src={pictureUrl(template, "desktop")}
        alt=""
        width={1600}
        height={1060}
        loading="lazy"
        decoding="async"
        className={`rounded-2xl border border-line bg-surface-2 object-cover object-top shadow-[0_18px_40px_-26px_rgba(17,24,39,0.45)] ${className}`}
      />
    ));

  return (
    <div aria-hidden="true">
      <div className="hidden h-[500px] grid-cols-2 gap-5 overflow-hidden [mask-image:linear-gradient(transparent,#000_14%,#000_86%,transparent)] lg:grid">
        {columns.map((row, i) => (
          <div key={i} className="min-w-0">
            <div className={i ? "drift-down" : "drift-up"}>{shots(row, "mb-5 h-auto w-full")}</div>
          </div>
        ))}
      </div>
      <div className="-mx-6 overflow-hidden pb-6 lg:hidden">
        <div className="drift-left flex w-max">
          {shots(columns.flat(), "mr-3 aspect-[1600/1060] h-auto w-[230px] sm:w-[300px]")}
        </div>
      </div>
    </div>
  );
}

/** The heading over the premium cards. It is not a line of work, so it is not in CATEGORIES. */
const PREMIUM = "premium";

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
  const categoryOptions = [
    { value: null, text: "ყველა", count: matches.length },
    ...categories.map((value) => ({
      value,
      text: CATEGORIES[value],
      count: matches.filter((t) => categoryOf(t) === value).length,
    })),
  ];
  // Among all the sites the premium ones come first, together. In a line of work they stand with the rest of it.
  const groupOf = (t: SiteTemplate) =>
    category === null && isPremium(t) ? PREMIUM : categoryOf(t);
  const groups = (category === null ? [PREMIUM, ...categories] : [category])
    .map((value) => ({ value, templates: matches.filter((t) => groupOf(t) === value) }))
    .filter((group) => group.templates.length > 0);

  return (
    <>
      <section className="overflow-hidden px-6 pt-12 md:pt-16 lg:pt-6">
        <div className="mx-auto grid max-w-[81rem] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          <div>
            <h1 className="max-w-xl text-balance font-display text-[38px] font-medium leading-[1.15] tracking-tight text-fg md:text-[56px]">
              აირჩიეთ საიტი თქვენი საქმისთვის
            </h1>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted md:text-base md:leading-relaxed">
              {list.templates.length} მზა დიზაინი. გახსენით ცოცხლად და მოგვწერეთ, რომელი მოგწონთ.
              ტექსტებს, ფოტოებს, ფერებსა და პროდუქტებს თქვენს სურვილს მოვარგებთ.
            </p>
            <dl className="mt-9 flex max-w-lg divide-x divide-line-strong">
              {[
                ["საიტი", `${prices[0]} ₾-დან`],
                ["დომენი წელიწადში", `${list.domain} ₾`],
                ["ჰოსტინგი თვეში", `${list.hosting} ₾`],
              ].map(([what, much]) => (
                <div key={what} className="flex flex-col-reverse justify-end gap-1 px-4 first:pl-0 last:pr-0 sm:px-7">
                  <dt className="text-[12px] leading-snug text-subtle sm:text-[13px]">{what}</dt>
                  <dd className="whitespace-nowrap text-lg font-medium tabular-nums text-fg sm:text-[22px]">{much}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Showcase templates={list.templates} />
        </div>
      </section>

      <div className="px-6 pb-5 pt-4 lg:pb-0 lg:pt-10">
        <div className="mx-auto flex max-w-[81rem] flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Chips
            label="ფასი"
            options={priceOptions}
            chosen={price}
            onChoose={(value) => {
              remember();
              choose(category, value);
            }}
          />
          <div className="relative shrink-0 md:w-64 lg:w-80">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle">
              <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
              <path d="m13.2 13.2 3.3 3.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              id="template-search"
              type="search"
              value={query}
              onChange={(event) => {
                remember();
                setQuery(event.target.value);
              }}
              placeholder="მოძებნეთ: სალონი, მაღაზია..."
              aria-label="მზა საიტის ძებნა"
              className="h-11 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-base text-fg transition-colors duration-300 placeholder:text-subtle hover:border-subtle md:text-[13px]"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[84rem] lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-10 lg:px-6">
        <div
          ref={bar}
          className="sticky top-[70px] z-40 scroll-mt-[70px] lg:scroll-mt-40 border-y border-line bg-bg/95 px-6 py-2 backdrop-blur-xl lg:top-24 lg:mb-28 lg:mt-10 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
        >
          <Chips
            column
            label="საქმიანობა"
            options={categoryOptions}
            chosen={category}
            onChoose={(value) => {
              remember();
              choose(value, price);
            }}
          />
        </div>

        <div ref={listRef} className="min-h-[70vh] px-6 pb-20 [overflow-anchor:none] lg:px-0 lg:pb-28">
          {groups.map(({ value, templates }) => (
            <section key={value} aria-labelledby={`category-${value}`} className="pt-12 first:lg:pt-11 lg:pt-16">
              <div className="flex items-baseline justify-between gap-6">
                <h2
                  id={`category-${value}`}
                  className="font-display text-[26px] font-medium leading-tight text-fg md:text-[32px]"
                >
                  {value === PREMIUM ? "პრემიუმი" : CATEGORIES[value]}
                </h2>
                <span className="whitespace-nowrap text-[13px] tabular-nums text-subtle">
                  {templates.length} დიზაინი
                </span>
              </div>
              {value === PREMIUM && (
                <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-muted">
                  საიტები, სადაც სტუმარი თავად ირჩევს და აწყობს: ბინას გეგმაზე, მწვანე კუთხეს, მთის
                  ტურს.
                </p>
              )}
              <div className={`mt-7 grid gap-x-5 sm:grid-cols-2 ${value === PREMIUM ? "" : "xl:grid-cols-3"}`}>
                {templates.map((template, i) => (
                  <Reveal
                    key={template.slug}
                    delay={(i % 3) * 70}
                    // It stays still while the card rises, so the pointer never slips off the edge.
                    className="group row-span-4 mb-5 grid grid-rows-subgrid"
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

      <section className="px-6 pb-20 md:pb-28">
        <div className="mx-auto max-w-[81rem]">
          <div className="flex flex-col items-start gap-8 rounded-[28px] border border-line bg-surface px-7 py-10 shadow-[0_30px_70px_-50px_rgba(17,24,39,0.4)] md:flex-row md:items-center md:justify-between md:px-14 md:py-14">
            <div>
              <h2 className="font-display text-[28px] font-medium leading-tight text-fg md:text-[36px]">ვერ აირჩიეთ?</h2>
              <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-muted">
                მოგვწერეთ, რას საქმიანობთ, და შესაფერის ნიმუშს შეგირჩევთ. შეგვიძლია, საიტი
                ინდივიდუალური დიზაინითაც შეგიქმნათ.
              </p>
            </div>
            <a
              href={askUrl}
              target="_blank"
              rel="noopener"
              className={`shrink-0 rounded-full bg-button px-7 py-3.5 text-[14px] font-medium text-white hover:opacity-85 ${PRESS}`}
            >
              მოგვწერეთ Messenger-ში
            </a>
          </div>
          <p className="mt-6 text-[13px] leading-relaxed text-subtle">
            ნიმუშებში სახელები, ფასები და პროდუქტები გამოგონილია.
          </p>
        </div>
      </section>
    </>
  );
}
