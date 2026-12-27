"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import type { BookingHandover, BookingOffer } from "@/lib/bookings";
import {
  addOffer,
  cartOfferMismatch,
  isCartHandover,
  itemCount,
  isComboAdd,
  validateAdd,
  validateComboAdd,
  type AddDraft,
  type CartLine,
} from "./cart";
import { cartOffer } from "./rentalPrice";
import {
  addCustomerCartLine,
  removeCustomerCartLine,
  setCustomerCartQuantity,
  watchCustomerCart,
} from "./firestoreCart";
import { useRentalDates } from "./RentalDatesProvider";

type CartApi = {
  lines: CartLine[];
  count: number;
  ready: boolean;
  deliveryDate: string;
  pickupDate: string;
  deliveryTime: string;
  pickupTime: string;
  days: number | null;
  handover: BookingHandover | "";
  offer: BookingOffer | "";
  chooseHandover: (handover: BookingHandover) => void;
  add: (draft: AddDraft) => Promise<{ error: string | null }>;
  setQuantity: (lineId: string, quantity: number) => void;
  remove: (lineId: string) => void;
};

const CartContext = createContext<CartApi | null>(null);

function writeError(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  if (code.includes("permission-denied")) {
    return "The cart could not be saved.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "The cart could not be saved.";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const catalog = useCatalog();
  const account = useAccountStatus();
  const dates = useRentalDates();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [handover, setHandover] = useState<BookingHandover | "">("");
  const [offer, setOffer] = useState<BookingOffer | "">("");
  const [ready, setReady] = useState(false);
  const customerRef = useRef<string | null>(null);
  const handoverPicked = useRef(false);

  useEffect(() => {
    if (!account.ready) {
      setReady(false);
      return;
    }
    const customerId = account.signedIn ? account.customerId : null;
    customerRef.current = customerId;
    if (!customerId) {
      setLines([]);
      setHandover("");
      setOffer("");
      handoverPicked.current = false;
      setReady(true);
      return;
    }
    setReady(false);
    setHandover("");
    setOffer("");
    handoverPicked.current = false;
    return watchCustomerCart(
      customerId,
      (next) => {
        setLines(next.lines);
        setOffer(next.offer);
        if (!handoverPicked.current) setHandover(next.handover);
        setReady(true);
      },
      () => {
        setLines([]);
        setOffer("");
        setReady(true);
      },
    );
  }, [account.ready, account.signedIn, account.customerId]);

  async function add(draft: AddDraft) {
    if (!account.ready) return { error: "The cart is still loading." };
    if (!account.signedIn || !customerRef.current) return { error: "Log in to add this to the cart." };
    if (!ready) return { error: "The cart is still loading." };
    const nextOffer = addOffer(draft, catalog.products, catalog.combos);
    if (!nextOffer) {
      if (!isComboAdd(draft)) {
        const product = catalog.products.find((item) => item.id === draft.productId);
        if (product && product.buy && product.rent && draft.offer !== "buy" && draft.offer !== "rent") {
          return { error: "Choose Buy or Rent." };
        }
      }
      return { error: "That item is not in the catalogue." };
    }
    const stored = offer || (lines.length > 0 ? cartOffer(lines, catalog) : "");
    const locked = stored === "buy" || stored === "rent" ? stored : "";
    const mismatch = cartOfferMismatch(locked, nextOffer);
    if (mismatch) return { error: mismatch };
    if (isComboAdd(draft)) {
      const checked = validateComboAdd(draft, catalog.combos);
      if (checked.error !== null) return { error: checked.error };
      try {
        await addCustomerCartLine(
          customerRef.current,
          {
            comboId: checked.combo.id,
            quantity: draft.quantity,
          },
          nextOffer,
        );
        return { error: null };
      } catch (error) {
        return { error: writeError(error) };
      }
    }
    const checked = validateAdd(draft, catalog.products);
    if (checked.error !== null) return { error: checked.error };
    try {
      await addCustomerCartLine(
        customerRef.current,
        {
          productId: checked.product.id,
          quantity: draft.quantity,
          size: checked.size,
          collectionId: checked.collectionId,
        },
        nextOffer,
      );
      return { error: null };
    } catch (error) {
      return { error: writeError(error) };
    }
  }

  function setQuantity(lineId: string, quantity: number) {
    const customerId = customerRef.current;
    if (!ready || !customerId) return;
    void setCustomerCartQuantity(customerId, lineId, quantity);
  }

  function remove(lineId: string) {
    const customerId = customerRef.current;
    if (!ready || !customerId) return;
    void removeCustomerCartLine(customerId, lineId);
  }

  function chooseHandover(next: BookingHandover) {
    if (!isCartHandover(next)) return;
    handoverPicked.current = true;
    setHandover(next);
  }

  return (
    <CartContext.Provider
      value={{
        lines,
        count: itemCount(lines),
        ready,
        deliveryDate: dates.start,
        pickupDate: dates.end,
        deliveryTime: dates.startTime,
        pickupTime: dates.endTime,
        days: dates.days,
        handover,
        offer,
        chooseHandover,
        add,
        setQuantity,
        remove,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartApi {
  const value = useContext(CartContext);
  if (!value) throw new Error("Cart is only available inside CartProvider");
  return value;
}
