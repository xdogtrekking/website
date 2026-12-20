"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Category, Combo, GearCollection, GearTag, Product } from "@/config/catalog";

type CatalogApi = {
  products: Product[];
  categories: Category[];
  combos: Combo[];
  collections: GearCollection[];
  tags: GearTag[];
};

const CatalogContext = createContext<CatalogApi | null>(null);

/** Build-time catalogue snapshot. Static export cannot add product pages after the deploy. */
export function CatalogProvider({
  products,
  categories,
  combos,
  collections,
  tags,
  children,
}: {
  products: Product[];
  categories: Category[];
  combos: Combo[];
  collections: GearCollection[];
  tags: GearTag[];
  children: ReactNode;
}) {
  return (
    <CatalogContext.Provider value={{ products, categories, combos, collections, tags }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogApi {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("Catalogue is only available inside CatalogProvider");
  return value;
}
