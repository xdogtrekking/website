"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGridHold } from "./ProductCard";
import { useCatalogSearch } from "@/search/CatalogSearchProvider";
import { searchCatalog } from "@/search/catalogSearch";
import { SearchPreview } from "@/search/SearchPreview";

export function SearchResults() {
  const params = useSearchParams();
  const { rows } = useCatalogSearch();
  const query = (params.get("q") ?? "").trim();
  const matched = useMemo(() => {
    if (!rows) return [];
    return searchCatalog(rows, query);
  }, [rows, query]);

  if (rows == null) return <ProductGridHold />;
  return <SearchPreview rows={matched} />;
}
