import snapshot from "../../content/templates.json";

/**
 * Ready-made site templates. The list belongs to the skup-messenger-bot
 * repository (src/templates.ts), where the Messenger bot takes its examples
 * and prices from. It is published at LIST_URL, and the page reads it when it
 * opens, so a new template or price shows up here without a new deploy.
 * content/templates.json is a copy for the first paint, for search engines,
 * and for when the list can't be reached.
 */
export const DEMO = "https://demo.skup.ge";
export const LIST_URL = `${DEMO}/nimushi/list.json`;
const MESSENGER = "https://m.me/1573058065882997";

export interface SiteTemplate {
  slug: string;
  /** The slug without its style: the styles of one site share it. */
  base: string;
  /** "" when the site comes in one style only. */
  style: string;
  title: string;
  price: number;
  package: string;
  includes: string[];
  /** The line of work, a key of CATEGORIES. */
  category?: string;
}

/** In the order they are shown. The keys are also in the address: /templates/#avto. */
export const CATEGORIES: Record<string, string> = {
  saxli: "სახლი და მშენებლობა",
  avto: "ავტო და გადაზიდვა",
  silamaze: "სილამაზე და სპორტი",
  janmrteloba: "ჯანმრთელობა",
  kveba: "კვება",
  turizmi: "ტურიზმი",
  codna: "სწავლება და კონსულტაცია",
  magazia: "ონლაინ მაღაზია",
  xeloba: "ფოტო და ხელნაკეთი",
  qvelmoqmedeba: "ქველმოქმედება",
  sxva: "სხვა",
};

export interface TemplateList {
  /** ₾ a year. */
  domain: number;
  /** ₾ a month. */
  hosting: number;
  templates: SiteTemplate[];
}

export const savedList: TemplateList = snapshot;

const savedCategories = new Map(savedList.templates.map((t) => [t.base, t.category]));
export function categoryOf(t: SiteTemplate): string {
  const category = t.category ?? savedCategories.get(t.base) ?? "";
  return Object.hasOwn(CATEGORIES, category) ? category : "sxva";
}

const isTemplate = (t: Partial<SiteTemplate> | null) =>
  !!t &&
  /^[a-z0-9-]+$/.test(t.slug ?? "") &&
  typeof t.title === "string" &&
  typeof t.style === "string" &&
  typeof t.package === "string" &&
  typeof t.price === "number" &&
  Array.isArray(t.includes);

/**
 * Taken off the page on 31 December 2026, before the bot's list drops them.
 * Clear this once it has: a new design may come back under the same name.
 */
const RETIRED = new Set(["tansacmeli", "saxli", "teqnika", "kosmetika", "aftiaqi", "aqsesuarebi"]);

/** The published list, or null if it isn't there or isn't what we expect. */
export async function loadList(signal: AbortSignal): Promise<TemplateList | null> {
  try {
    const response = await fetch(LIST_URL, { signal });
    if (!response.ok) return null;
    const list: TemplateList = await response.json();
    const complete =
      typeof list.domain === "number" &&
      typeof list.hosting === "number" &&
      Array.isArray(list.templates) &&
      list.templates.length > 0 &&
      list.templates.every(isTemplate);
    if (!complete) return null;
    return { ...list, templates: list.templates.filter((t) => !RETIRED.has(t.slug)) };
  } catch {
    return null;
  }
}

/** The package says so in its name, whatever its price is. */
export const isPremium = (t: SiteTemplate) => t.package.startsWith("პრემიუმ");

export const liveUrl = (t: SiteTemplate) => `${DEMO}/${t.slug}`;
export const pictureUrl = (t: SiteTemplate, view: "desktop" | "mobile") =>
  `${DEMO}/nimushi/cards/${t.slug}-${view}.jpg`;
/** Opens Messenger with a message that names the site, ready to send. */
export const orderUrl = (t: SiteTemplate) =>
  `${MESSENGER}?text=${encodeURIComponent(
    `გამარჯობა! ეს საიტი მინდა: ${t.title}, ${liveUrl(t).replace("https://", "")}`
  )}`;
export const askUrl = `${MESSENGER}?text=${encodeURIComponent(
  "გამარჯობა! საიტი მინდა და შერჩევაში დამეხმარეთ."
)}`;
