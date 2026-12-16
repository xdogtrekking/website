"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGrid } from "@/components/ProductCard";
import { products } from "@/config/catalog";

export function SearchResults() {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const matched = useMemo(() => {
    if (!query) return products;
    return products.filter((item) => {
      const haystack = [item.name, item.categoryId, ...item.keywords, ...item.destinations]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [query]);

  return <ProductGrid products={matched} />;
}
