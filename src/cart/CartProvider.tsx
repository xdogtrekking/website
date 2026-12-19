"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useCatalog } from "@/products/CatalogProvider";
import {
  CART_STORAGE_KEY,
  addLine,
  itemCount,
  readCart,
  removeLine,
  serializeCart,
  setLineQuantity,
  type AddDraft,
  type CartLine,
} from "./cart";

type CartApi = {
  lines: CartLine[];
  count: number;
  ready: boolean;
  add: (draft: AddDraft) => { error: string | null };
  setQuantity: (lineId: string, quantity: number) => void;
  remove: (lineId: string) => void;
};

const CartContext = createContext<CartApi | null>(null);

function persist(lines: CartLine[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const catalog = useCatalog();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const linesRef = useRef<CartLine[]>([]);
  const loaded = useRef(false);

  function storedLines(): CartLine[] {
    return readCart(window.localStorage.getItem(CART_STORAGE_KEY), catalog.products);
  }

  useEffect(() => {
    if (loaded.current) {
      setReady(true);
      return;
    }
    loaded.current = true;
    const stored = storedLines();
    linesRef.current = stored;
    setLines(stored);
    setReady(true);
  }, []);

  function commit(next: CartLine[]) {
    linesRef.current = next;
    persist(next);
    setLines(next);
    setReady(true);
  }

  function add(draft: AddDraft) {
    const base = loaded.current ? linesRef.current : storedLines();
    loaded.current = true;
    const next = addLine(base, draft, catalog.products, crypto.randomUUID());
    if (!next.error) commit(next.lines);
    else setReady(true);
    return { error: next.error };
  }

  function setQuantity(lineId: string, quantity: number) {
    if (!loaded.current) return;
    commit(setLineQuantity(linesRef.current, lineId, quantity));
  }

  function remove(lineId: string) {
    if (!loaded.current) return;
    commit(removeLine(linesRef.current, lineId));
  }

  return (
    <CartContext.Provider value={{ lines, count: itemCount(lines), ready, add, setQuantity, remove }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartApi {
  const value = useContext(CartContext);
  if (!value) throw new Error("Cart is only available inside CartProvider");
  return value;
}
