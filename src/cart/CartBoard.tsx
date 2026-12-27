"use client";

import { useEffect, useMemo } from "react";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { useCart } from "./CartProvider";
import { CartCheckout } from "./CartCheckout";
import { CartLines } from "./CartLines";
import { writeCustomerCartConfig } from "./firestoreCart";
import { quoteCart } from "./rentalPrice";

/** Cart listing and locked checkout. Dates stay off the line and write to cart/config. */
export function CartBoard() {
  const cart = useCart();
  const catalog = useCatalog();
  const account = useAccountStatus();

  const quote = useMemo(
    () => quoteCart(cart.lines, cart.deliveryDate, cart.pickupDate, catalog, cart.offer),
    [cart.lines, cart.deliveryDate, cart.pickupDate, catalog, cart.offer],
  );

  useEffect(() => {
    const customerId = account.customerId;
    if (!account.ready || !account.signedIn || !customerId) return;
    if (!cart.offer || !cart.deliveryDate || !cart.deliveryTime || !cart.handover) return;
    const buy = cart.offer === "buy";
    if (!buy && (!cart.pickupDate || !cart.pickupTime)) return;
    void writeCustomerCartConfig(customerId, {
      offer: cart.offer,
      deliveryDate: cart.deliveryDate,
      pickupDate: cart.pickupDate,
      deliveryTime: cart.deliveryTime,
      pickupTime: cart.pickupTime,
      handover: cart.handover,
      days: buy ? null : cart.days,
    });
  }, [
    account.ready,
    account.signedIn,
    account.customerId,
    cart.offer,
    cart.deliveryDate,
    cart.pickupDate,
    cart.deliveryTime,
    cart.pickupTime,
    cart.handover,
    cart.days,
  ]);

  return (
    <>
      <CartLines quote={quote} />
      <CartCheckout quote={quote} />
    </>
  );
}
