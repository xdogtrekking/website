"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CatalogProductRow } from "@/products/catalogJsonTypes";
import { loadSearchCatalog } from "./catalogSearch";

type CatalogSearchApi = {
  rows: CatalogProductRow[] | null;
};

const CatalogSearchContext = createContext<CatalogSearchApi>({ rows: null });

/** Fetches catalog.json after mount so first paint does not wait on it. */
export function CatalogSearchProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<CatalogProductRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadSearchCatalog().then((loaded) => {
      if (!cancelled) setRows(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return <CatalogSearchContext.Provider value={{ rows }}>{children}</CatalogSearchContext.Provider>;
}

export function useCatalogSearch(): CatalogSearchApi {
  return useContext(CatalogSearchContext);
}
