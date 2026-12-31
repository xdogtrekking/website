"use client";

import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_PRODUCT_GRID_VIEW,
  parseProductGridView,
  readStoredProductGridView,
  writeStoredProductGridView,
  type ProductGridView,
} from "./productGridView";

type Api = {
  view: ProductGridView;
  chooseView: (view: ProductGridView) => void;
};

const ProductGridViewContext = createContext<Api | null>(null);

export function ProductGridViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ProductGridView>(() => {
    if (typeof document === "undefined") return DEFAULT_PRODUCT_GRID_VIEW;
    return parseProductGridView(document.documentElement.dataset.productGridView);
  });

  useLayoutEffect(() => {
    const stored = readStoredProductGridView();
    setView(stored);
    document.documentElement.dataset.productGridView = stored;
  }, []);

  const value = useMemo<Api>(
    () => ({
      view,
      chooseView: (next) => {
        const view = parseProductGridView(next);
        setView(view);
        writeStoredProductGridView(view);
      },
    }),
    [view],
  );

  return <ProductGridViewContext.Provider value={value}>{children}</ProductGridViewContext.Provider>;
}

export function useProductGridView(): Api {
  const value = useContext(ProductGridViewContext);
  if (!value) throw new Error("Product grid view is only available inside ProductGridViewProvider");
  return value;
}
