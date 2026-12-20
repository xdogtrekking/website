"use client";

import { featuredProducts, productsForCategory, type Product } from "@/config/catalog";
import { useCatalog } from "./CatalogProvider";
import { ProductGrid } from "./ProductCard";

type Props = {
  initial: Product[];
  pick: "featured" | "all" | { category: string };
};

export function LiveProductGrid({ pick }: Props) {
  const catalog = useCatalog();
  const list = catalog.products;
  const products =
    pick === "featured" ? featuredProducts(list) : pick === "all" ? list : productsForCategory(pick.category, list);
  return <ProductGrid products={products} categories={catalog.categories} tags={catalog.tags} />;
}
