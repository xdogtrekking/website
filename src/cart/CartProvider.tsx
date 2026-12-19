"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import {
  addLine,
  cartStorageKey,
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

function customerKey(customerId: string | null, authUid: string | null): string | null {
  return customerId || authUid;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const catalog = useCatalog();
  const account = useAccountStatus();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const linesRef = useRef<CartLine[]>([]);
  const keyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!account.ready) {
      setReady(false);
      return;
    }
    const key = account.signedIn ? customerKey(account.customerId, account.authUid) : null;
    keyRef.current = key;
    if (!key) {
      linesRef.current = [];
      setLines([]);
      setReady(true);
      return;
    }
    const stored = readCart(window.localStorage.getItem(cartStorageKey(key)), catalog.products);
    linesRef.current = stored;
    setLines(stored);
    setReady(true);
  }, [account.ready, account.signedIn, account.customerId, account.authUid, catalog.products]);

  function commit(next: CartLine[]) {
    const key = keyRef.current;
    if (!key) return;
    linesRef.current = next;
    window.localStorage.setItem(cartStorageKey(key), serializeCart(next));
    setLines(next);
    setReady(true);
  }

  function add(draft: AddDraft) {
    if (!account.ready) return { error: "The cart is still loading." };
    if (!account.signedIn || !keyRef.current) return { error: "Log in to add this to the cart." };
    const next = addLine(linesRef.current, draft, catalog.products, crypto.randomUUID());
    if (!next.error) commit(next.lines);
    return { error: next.error };
  }

  function setQuantity(lineId: string, quantity: number) {
    if (!ready || !keyRef.current) return;
    commit(setLineQuantity(linesRef.current, lineId, quantity));
  }

  function remove(lineId: string) {
    if (!ready || !keyRef.current) return;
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
