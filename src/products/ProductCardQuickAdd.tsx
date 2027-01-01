"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import type { BookingOffer } from "@/lib/bookings";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { productOffers, productSizes } from "@/cart/cart";
import { useCart } from "@/cart/CartProvider";
import styles from "./ProductCard.module.css";

const ICON_SIZE = 22;

function listingOffer(product: Product, stored: BookingOffer | ""): BookingOffer | null {
  const allowed = productOffers(product);
  if (allowed.length === 0) return null;
  if (stored === "buy" || stored === "rent") return allowed.includes(stored) ? stored : null;
  return allowed[0] ?? null;
}

export function ProductCardQuickAdd({ product }: { product: Product }) {
  const cart = useCart();
  const account = useAccountStatus();
  const router = useRouter();
  const allowed = productOffers(product);
  const sizes = productSizes(product);
  const [pending, setPending] = useState(false);
  const [toast, setToast] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const lockedOut =
    (cart.offer === "buy" || cart.offer === "rent") && allowed.every((offer) => offer !== cart.offer);

  if (allowed.length === 0) return null;

  async function add(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (lockedOut) {
      setToast(cart.offer === "rent" ? "Cart already has rent." : "Cart already has buy.");
      return;
    }
    const offer = listingOffer(product, cart.offer);
    if (!offer) {
      setToast("This product cannot be added to the cart.");
      return;
    }
    if (!account.ready) {
      setToast("The cart is still loading.");
      return;
    }
    if (!account.signedIn) {
      setToast("Log in to add this to the cart.");
      router.push("/login/");
      return;
    }
    if (sizes.length > 0) {
      setToast("Choose a size on the product page.");
      return;
    }
    setPending(true);
    const result = await cart.add({
      productId: product.id,
      quantity: 1,
      size: "",
      offer,
    });
    setPending(false);
    if (result.error) {
      setToast(result.error);
      if (result.error === "Log in to add this to the cart.") router.push("/login/");
      return;
    }
    setToast("Added to cart");
  }

  return (
    <>
      <button
        type="button"
        className={lockedOut ? `${styles.quickAdd} ${styles.quickAddLocked}` : styles.quickAdd}
        aria-label="Add to cart"
        aria-disabled={lockedOut || pending}
        disabled={pending}
        onClick={(event) => void add(event)}
      >
        <Icon name="cart-plus" size={ICON_SIZE} />
      </button>
      {mounted && toast
        ? createPortal(
            <p className={styles.snackbar} role="status">
              {toast}
            </p>,
            document.body,
          )
        : null}
    </>
  );
}
