"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGrid } from "./ProductCard";
import { useCatalog } from "./CatalogProvider";

export function SearchResults() {
  const params = useSearchParams();
  const catalog = useCatalog();
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const matched = useMemo(() => {
    if (!query) return catalog.products;
    return catalog.products.filter((item) => {
      const haystack = [item.name, item.categoryId, ...item.keywords, ...item.destinations]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [catalog.products, query]);

  return <ProductGrid products={matched} categories={catalog.categories} tags={catalog.tags} />;
}
