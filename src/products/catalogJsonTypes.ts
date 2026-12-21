export type CatalogOneDayPrice = {
  days: 1;
  price: number;
  discountedPrice?: number;
};

export type CatalogProductRow = {
  type: "product";
  name: string;
  pageSlug: string;
  ogImageUrl?: string;
  brand?: string;
  dayPrices?: CatalogOneDayPrice[];
  categories: string[];
  tags: string[];
  collections: string[];
};
