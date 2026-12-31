"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGrid, ProductGridHold } from "./ProductCard";
import { useCatalog } from "./CatalogProvider";
import { useCatalogSearch } from "@/search/CatalogSearchProvider";
import { searchCatalog } from "@/search/catalogSearch";

export function SearchResults() {
  const params = useSearchParams();
  const { rows } = useCatalogSearch();
  const catalog = useCatalog();
  const query = (params.get("q") ?? "").trim();
  const products = useMemo(() => {
    if (!rows) return [];
    const matched = searchCatalog(rows, query);
    const bySlug = new Map(catalog.products.map((product) => [product.slug, product]));
    return matched.flatMap((row) => {
      const product = bySlug.get(row.pageSlug);
      return product ? [product] : [];
    });
  }, [rows, query, catalog.products]);

  if (rows == null) return <ProductGridHold />;
  return <ProductGrid products={products} categories={catalog.categories} tags={catalog.tags} catalogView />;
}
