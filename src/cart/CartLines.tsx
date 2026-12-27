"use client";

import Link from "next/link";
import { productById } from "@/config/catalog";
import { Shimmer } from "@/components/Shimmer";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { GearPhoto } from "@/products/GearPhoto";
import { listingImageUrl } from "@/products/productImages";
import { comboHref, productHref } from "@/products/paths";
import { useCatalog } from "@/products/CatalogProvider";
import frame from "@/components/account/AccountTabs.module.css";
import type { CartLine } from "./cart";
import { useCart } from "./CartProvider";
import { cartLineCatalogName, rupees, type CartQuote } from "./rentalPrice";
import styles from "./CartLines.module.css";

function linePhoto(line: CartLine, catalog: ReturnType<typeof useCatalog>): { src?: string; kind: string; name: string } {
  if (line.comboId) {
    const combo = catalog.combos.find((item) => item.id === line.comboId);
    const photo = combo?.photos?.[0];
    return {
      src: photo?.listingUrl || photo?.url,
      kind: "backpacks",
      name: combo?.name ?? "Combo",
    };
  }
  const product = line.productId ? productById(line.productId, catalog.products) : undefined;
  return {
    src: product ? listingImageUrl(product) : undefined,
    kind: product?.categoryId ?? "backpacks",
    name: product?.name ?? line.productId ?? "Cart line",
  };
}

export function CartLines({ quote }: { quote: CartQuote }) {
  const cart = useCart();
  const catalog = useCatalog();
  const account = useAccountStatus();

  if (!account.ready || !cart.ready || !account.signedIn) {
    return (
      <div className={frame.status} aria-busy="true">
        <Shimmer className={frame.sentence} />
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <p className={styles.lead}>Your cart is empty.</p>
        <Link href="/#categories" className={styles.primary}>
          Browse gear
        </Link>
      </>
    );
  }

  return (
    <ul className={styles.list}>
      {cart.lines.map((line) => {
        const product = line.productId ? productById(line.productId, catalog.products) : undefined;
        const combo = line.comboId ? catalog.combos.find((item) => item.id === line.comboId) : undefined;
        const name = cartLineCatalogName(line, catalog);
        const href = product ? productHref(product.slug) : combo ? comboHref(combo.pageSlug) : undefined;
        const photo = linePhoto(line, catalog);
        const priced = quote.lines.find((item) => item.lineId === line.id);
        return (
          <li key={line.id} className={styles.line}>
            <div className={styles.thumb}>
              {photo.src ? (
                <img src={photo.src} alt={photo.name} width={400} height={400} />
              ) : (
                <GearPhoto kind={photo.kind} label={photo.name} />
              )}
            </div>
            <div className={styles.detail}>
              <h2 className={styles.name}>{href ? <Link href={href}>{name}</Link> : name}</h2>
              <p className={styles.meta}>{cart.offer === "buy" ? "Buy" : cart.offer === "rent" ? "Rental" : "Offer not set"}</p>
              {line.size ? <p className={styles.meta}>Size {line.size}</p> : null}
              {line.collectionId ? <p className={styles.meta}>Collection {line.collectionId}</p> : null}
              {priced?.amount != null ? <p className={styles.price}>{rupees(priced.amount)}</p> : null}
              {priced?.note ? <p className={styles.meta}>{priced.note}</p> : null}
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.remove} aria-label="Remove" onClick={() => cart.remove(line.id)}>
                <Icon name="delete" size={18} />
              </button>
              <div className={styles.qty}>
                <span id={`qty-${line.id}`} className={styles.sr}>
                  Quantity
                </span>
                <div className={styles.stepper} role="group" aria-labelledby={`qty-${line.id}`}>
                  <button
                    type="button"
                    className={styles.step}
                    aria-label="Decrease quantity"
                    onClick={() => {
                      const next = Math.max(1, line.quantity - 1);
                      if (next !== line.quantity) cart.setQuantity(line.id, next);
                    }}
                  >
                    <svg className={styles.stepIcon} viewBox="0 0 28 28" aria-hidden="true">
                      <path d="M7 14h14" />
                    </svg>
                  </button>
                  <span className={styles.qtyValue}>{line.quantity}</span>
                  <button
                    type="button"
                    className={styles.step}
                    aria-label="Increase quantity"
                    onClick={() => cart.setQuantity(line.id, Math.max(1, line.quantity + 1))}
                  >
                    <svg className={styles.stepIcon} viewBox="0 0 28 28" aria-hidden="true">
                      <path d="M14 7v14M7 14h14" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
