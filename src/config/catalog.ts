export type GearMode = "rent" | "buy";

export type Category = {
  id: string;
  slug: string;
  name: string;
  blurb: string;
};

/** Photo pair from docs products-firestore (4e04b39). listingUrl is the 400×400 file. */
export type ProductPhoto = {
  url: string;
  listingUrl?: string;
};

export type CollectionDiscount = {
  type: "percent" | "fixed";
  value: number;
};

/** Editorial collection. Public path uses pageSlug, not the document id. */
export type GearCollection = {
  id: string;
  pageSlug: string;
  name: string;
  discount?: CollectionDiscount;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  /** All category ids when the published document lists more than one. */
  categoryIds?: string[];
  /** Editorial collection ids. Reads collectionIds, then legacy slugIds. */
  collectionIds?: string[];
  mode: GearMode;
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
};

export const categories: Category[] = [
  { id: "backpacks", slug: "backpacks", name: "Backpacks", blurb: "Packs for multi-day trails" },
  { id: "tents", slug: "tents", name: "Tents", blurb: "Shelter that packs small" },
  { id: "sleeping", slug: "sleeping-bags", name: "Sleeping", blurb: "Bags for cold camps" },
  { id: "footwear", slug: "footwear", name: "Footwear", blurb: "Boots and shoes" },
  { id: "jackets", slug: "jackets", name: "Jackets", blurb: "Shells and insulation" },
  { id: "poles", slug: "trek-poles", name: "Trek poles", blurb: "Support on steep ground" },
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
    priceBand: "From ₹120 / day",
    keywords: ["backpack", "rucksack", "65l"],
    destinations: ["Kedarnath", "Roopkund"],
    available: true,
    featured: true,
    label: "Popular",
    sizes: apparelSizes,
  },
  {
    id: "tent-2",
    slug: "2-person-dome-tent",
    name: "2-person dome tent",
    categoryId: "tents",
    mode: "rent",
    priceBand: "From ₹250 / day",
    keywords: ["tent", "dome"],
    destinations: ["Triund", "Hampta Pass"],
    available: true,
    featured: true,
    label: "New",
    sizes: oneSize,
  },
  {
    id: "bag-10",
    slug: "minus-10-sleeping-bag",
    name: "−10°C sleeping bag",
    categoryId: "sleeping",
    mode: "rent",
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
    priceBand: "₹450",
    keywords: ["dry bag", "tripole", "retail"],
    destinations: [],
    available: true,
  },
];

export function categoryBySlug(slug: string) {
  return categories.find((item) => item.slug === slug);
}

export function productCategoryIds(product: Product): string[] {
  if (product.categoryIds && product.categoryIds.length > 0) return product.categoryIds;
  return [product.categoryId];
}

export function productsForCategory(slug: string, list: Product[] = products) {
  if (slug === "all") return list;
  if (slug === "buy") return list.filter((item) => item.mode === "buy");
  const category = categoryBySlug(slug);
  if (!category) return [];
  return list.filter((item) => productCategoryIds(item).includes(category.id) || productCategoryIds(item).includes(category.slug));
}

export function productBySlug(slug: string, list: Product[] = products) {
  return list.find((item) => item.slug === slug);
}

export function collectionByPageSlug(pageSlug: string, list: GearCollection[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

export function productsForCollection(collectionId: string, list: Product[] = products) {
  return list.filter((item) => (item.collectionIds ?? []).includes(collectionId));
}

export function collectionHref(pageSlug: string) {
  return `/products/collections/${pageSlug}/`;
}

export function collectionDiscountLabel(discount: CollectionDiscount | undefined) {
  if (!discount || discount.value <= 0) return "";
  if (discount.type === "fixed") return `₹${discount.value.toLocaleString("en-IN")} off`;
  return `${discount.value}% off`;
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
