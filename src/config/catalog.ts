export type GearMode = "rent" | "buy";

export type Category = {
  id: string;
  slug: string;
  name: string;
  blurb?: string;
  /** Optional hex colour or icon identifier from the category document. */
  icon?: string;
};

/** Photo pair from docs products-firestore (4e04b39). listingUrl is the 400×400 file. */
export type ProductPhoto = {
  url: string;
  listingUrl?: string;
};

/** One rental duration. Payable is discountedPrice when that field is present, otherwise price. */
export type DayPrice = {
  days: number;
  price: number;
  discountedPrice?: number;
};

/** Buy price. Same payable rule as a dayPrices row: discountedPrice when present, otherwise price. */
export type BuyPrice = {
  price: number;
  discountedPrice?: number;
};

/** PDP copy. Same keys on products, collections, and combos. */
export type CatalogueSeo = {
  description?: string;
  features?: string[];
  whyRent?: string;
  howToRent?: string;
};

/** Editorial collection. Public path uses pageSlug, not the document id. Merchandising group only — no discount. */
export type GearCollection = {
  id: string;
  pageSlug: string;
  name: string;
  seo?: CatalogueSeo;
  /** Present only when the collection document already stores a share image. */
  ogImageUrl?: string;
  /** Present only when the collection document already stores photo assets. */
  photos?: ProductPhoto[];
};

/** Custom tag. Public path uses pageSlug. Storefront reads published tags only. */
export type GearTag = {
  id: string;
  pageSlug: string;
  name: string;
  backgroundColor?: string;
  textColor?: string;
  /** Landing row heading. Omitted when unset; the row then uses `name`. */
  sectionTitle?: string;
  /** Display order from Firestore. Lower comes first. Omitted when the tag has no stored order. */
  sortOrder?: number;
};

/** Published combo of 2–3 products. Public path uses pageSlug. */
export type Combo = {
  id: string;
  pageSlug: string;
  name: string;
  productIds: string[];
  /** One tag document id. Omitted when the combo has no tag. */
  tagId?: string;
  photos?: ProductPhoto[];
  /** Read only when a combo document already stores a share image. Combos have no required ogImageUrl. */
  ogImageUrl?: string;
  seo?: CatalogueSeo;
  priceBand?: string;
  /** Combo day map. Cart prices a combo from this map only. */
  dayPrices?: DayPrice[];
  /** Admin-set combo security deposit in INR. Absent when the combo record has no amount. Not computed from members. */
  securityDeposit?: number;
  /** GST percent 0–100. Absent when the combo record has no GST. Not computed from members. */
  gst?: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  /** All category ids when the published document lists more than one. */
  categoryIds?: string[];
  /** Editorial collection ids from `collectionIds`. */
  collectionIds?: string[];
  /** One tag document id. Omitted when the product has no tag. */
  tagId?: string;
  mode: GearMode;
  /** Catalogue buy flag. A product may allow buy, rent, or both. */
  buy: boolean;
  /** Catalogue rent flag. A product may allow buy, rent, or both. */
  rent: boolean;
  priceBand: string;
  keywords: string[];
  destinations: string[];
  available: boolean;
  featured?: boolean;
  label?: string;
  /** Sample sizes so a rental line can record a choice. The catalogue import replaces them. */
  sizes?: string[];
  photos?: ProductPhoto[];
  /** Open Graph preview. Distinct from listingUrl and the PDP url. */
  ogImageUrl?: string;
  description?: string;
  /** Offered rental lengths are the keys of these stored price rows. */
  dayPrices?: DayPrice[];
  /** Buy amount from `buyPrice`. Absent when the product record has no buy price. */
  buyPrice?: BuyPrice;
  /** Stored per-product security deposit in INR. Absent when the product record has no amount. */
  securityDeposit?: number;
  /** GST percent 0–100. Absent when the product record has no GST. */
  gst?: number;
};

export const categories: Category[] = [
  { id: "backpacks", slug: "backpacks", name: "Backpacks", blurb: "Packs for multi-day trails" },
  { id: "tents", slug: "tents", name: "Tents", blurb: "Shelter that packs small" },
  { id: "sleeping", slug: "sleeping-bags", name: "Sleeping", blurb: "Bags for cold camps" },
  { id: "footwear", slug: "footwear", name: "Footwear", blurb: "Boots and shoes" },
  { id: "jackets", slug: "jackets", name: "Jackets", blurb: "Shells and insulation" },
  { id: "poles", slug: "trek-poles", name: "Trek poles", blurb: "Support on steep ground" },
];

/** Sample tags while Firestore has no tag documents. */
export const tags: GearTag[] = [{ id: "popular", pageSlug: "popular", name: "Popular" }];

/** Sample combo while Firestore has no combo documents. */
export const combos: Combo[] = [
  {
    id: "weekend-pack",
    pageSlug: "weekend-pack",
    name: "Weekend pack",
    productIds: ["pack-65", "tent-2"],
    tagId: "popular",
    priceBand: "₹450",
  },
];

/** Sample size lists. Real sizes arrive with the catalogue import. */
const apparelSizes = ["S", "M", "L"];
const bootSizes = ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];
const oneSize = ["One size"];

export const destinations = [
  "Kedarnath",
  "Triund",
  "Valley of Flowers",
  "Roopkund",
  "Hampta Pass",
] as const;

export const products: Product[] = [
  {
    id: "pack-65",
    slug: "65l-trekking-backpack",
    name: "65L trekking backpack",
    categoryId: "backpacks",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹120 / day",
    keywords: ["backpack", "rucksack", "65l"],
    destinations: ["Kedarnath", "Roopkund"],
    available: true,
    featured: true,
    label: "Popular",
    tagId: "popular",
    sizes: apparelSizes,
  },
  {
    id: "tent-2",
    slug: "2-person-dome-tent",
    name: "2-person dome tent",
    categoryId: "tents",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹250 / day",
    keywords: ["tent", "dome"],
    destinations: ["Triund", "Hampta Pass"],
    available: true,
    featured: true,
    label: "New",
    tagId: "popular",
    sizes: oneSize,
  },
  {
    id: "bag-10",
    slug: "minus-10-sleeping-bag",
    name: "−10°C sleeping bag",
    categoryId: "sleeping",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹180 / day",
    keywords: ["sleeping bag", "winter"],
    destinations: ["Roopkund"],
    available: true,
    featured: true,
    sizes: oneSize,
  },
  {
    id: "boots",
    slug: "waterproof-hiking-boots",
    name: "Waterproof hiking boots",
    categoryId: "footwear",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹150 / day",
    keywords: ["boots", "shoes", "hiking"],
    destinations: ["Valley of Flowers", "Kedarnath"],
    available: true,
    featured: true,
    sizes: bootSizes,
  },
  {
    id: "shell",
    slug: "rain-shell-jacket",
    name: "Rain shell jacket",
    categoryId: "jackets",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹90 / day",
    keywords: ["jacket", "rain", "shell"],
    destinations: ["Hampta Pass", "Triund"],
    available: true,
    sizes: apparelSizes,
  },
  {
    id: "poles",
    slug: "collapsible-trek-poles",
    name: "Collapsible trek poles",
    categoryId: "poles",
    mode: "rent",
    buy: false,
    rent: true,
    priceBand: "From ₹40 / day",
    keywords: ["poles", "sticks"],
    destinations: ["Kedarnath", "Triund"],
    available: true,
    sizes: oneSize,
  },
  {
    id: "dry-bag",
    slug: "tripole-dry-bag",
    name: "Tripole dry bag",
    categoryId: "backpacks",
    mode: "buy",
    buy: true,
    rent: false,
    priceBand: "₹450",
    buyPrice: { price: 450 },
    keywords: ["dry bag", "tripole", "retail"],
    destinations: [],
    available: true,
  },
];

export function categoryBySlug(slug: string, list: Category[] = categories) {
  return list.find((item) => item.slug === slug);
}

export function tagByPageSlug(pageSlug: string, list: GearTag[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

export function comboByPageSlug(pageSlug: string, list: Combo[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

function matchesStoredTag(stored: string | undefined, tag: GearTag): boolean {
  return Boolean(stored && (stored === tag.id || stored === tag.pageSlug));
}

export function productsForTag(tag: GearTag, list: Product[] = products) {
  return list.filter((item) => matchesStoredTag(item.tagId, tag));
}

/** Landing label row. Matches scalar `tagId` to the tag id or pageSlug. */
export function productsForLabel(tag: GearTag, list: Product[]): Product[] {
  return productsForTag(tag, list);
}

export function combosForTag(tag: GearTag, list: Combo[]) {
  return list.filter((item) => matchesStoredTag(item.tagId, tag));
}

export function productCategoryIds(product: Product): string[] {
  if (product.categoryIds && product.categoryIds.length > 0) return product.categoryIds;
  return [product.categoryId];
}

export function productsForCategory(slug: string, list: Product[] = products, categoryList: Category[] = categories) {
  if (slug === "all") return list;
  if (slug === "buy") return list.filter((item) => item.mode === "buy");
  const category = categoryBySlug(slug, categoryList);
  if (!category) return [];
  return list.filter(
    (item) => productCategoryIds(item).includes(category.id) || productCategoryIds(item).includes(category.slug),
  );
}

export function productBySlug(slug: string, list: Product[] = products) {
  return list.find((item) => item.slug === slug);
}

export function productById(id: string, list: Product[] = products) {
  return list.find((item) => item.id === id);
}

/** Home featured row. Published Firestore rows have no featured flag, so the row shows every published product. */
export function featuredProducts(list: Product[] = products) {
  const featured = list.filter((item) => item.featured);
  return featured.length > 0 ? featured : list;
}

export const categoryParams = [
  { slug: "all" },
  { slug: "buy" },
  ...categories.map((item) => ({ slug: item.slug })),
];
