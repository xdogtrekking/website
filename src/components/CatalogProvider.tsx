"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Product } from "@/config/catalog";

type CatalogApi = {
  products: Product[];
};

const CatalogContext = createContext<CatalogApi | null>(null);

/** Build-time catalogue snapshot. Static export cannot add product pages after the deploy. */
export function CatalogProvider({ products, children }: { products: Product[]; children: ReactNode }) {
  return <CatalogContext.Provider value={{ products }}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogApi {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("Catalogue is only available inside CatalogProvider");
  return value;
}
