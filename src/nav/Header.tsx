"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { useCart } from "@/cart/CartProvider";
import { CollectionsNav } from "@/collections/CollectionsNav";
import { CombosNav } from "@/combos/CombosNav";
import { BrandMark } from "./BrandMark";
import { NavDates } from "./NavDates";
import styles from "./Header.module.css";

const topNav = siteConfig.nav.filter((item) => item.label !== "Rent" && item.label !== "Buy" && item.label !== "Guides");

export function Header() {
  const [open, setOpen] = useState(false);
  const { ready, signedIn, completion } = useAccountStatus();
  const cart = useCart();
  const unfinished = Boolean(ready && signedIn && completion && !completion.complete);
  const cartKnown = Boolean(ready && (!signedIn || cart.ready));
  const showCart = Boolean(cartKnown && signedIn && cart.count > 0);
  const drawerId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label={siteConfig.brand.shortName}>
          <span className={styles.mark} aria-hidden>
            <BrandMark size={64} />
          </span>
          {siteConfig.brand.shortName}
        </Link>
        <NavDates place="header" />
        <nav className={styles.nav} aria-label="Primary">
          <CollectionsNav place="header" />
          <CombosNav place="header" />
          {topNav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          <div className={styles.cartSlot} data-show={showCart ? "true" : "false"}>
            {showCart ? (
              <Link href="/cart/" className={styles.cart} aria-label="Cart">
                <Icon name="cart" size={22} />
                <span className={styles.dot} aria-hidden />
                <span className={styles.sr}>Items in cart</span>
              </Link>
            ) : null}
          </div>
          <div className={styles.loginSlot}>
            <Link href="/login/" className={`${styles.login} ${styles.faceOut}`}>
              <span className={styles.iconWrap}>
                <Icon name="user" size={18} />
              </span>
              Log in
            </Link>
            <Link href="/profile/" className={`${styles.login} ${styles.faceIn}`} aria-label="Profile">
              <span className={styles.iconWrap}>
                <Icon name="user" size={18} />
              </span>
              Profile
              {unfinished ? <span className={styles.dot} aria-hidden /> : null}
              {unfinished ? <span className={styles.sr}>Details still needed</span> : null}
            </Link>
          </div>
          <button
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls={drawerId}
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" size={18} />
            {unfinished ? <span className={styles.dot} aria-hidden /> : null}
            {unfinished ? <span className={styles.sr}>Details still needed</span> : null}
          </button>
        </div>
      </div>
      {open ? (
        <>
          <button
            type="button"
            className={styles.backdrop}
            aria-label="Dismiss menu"
            onClick={() => setOpen(false)}
          />
          <div id={drawerId} className={styles.drawer} role="dialog" aria-modal="true" aria-label="Menu">
            <div className={styles.drawerHead}>
              <span className={styles.drawerBrand}>
                <BrandMark size={32} />
                <strong>{siteConfig.brand.name}</strong>
              </span>
              <button type="button" className={styles.close} aria-label="Close menu" onClick={() => setOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <nav className={styles.drawerNav} aria-label="Mobile">
              <CollectionsNav place="drawer" onNavigate={() => setOpen(false)} />
              <CombosNav place="drawer" onNavigate={() => setOpen(false)} />
              {topNav.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
              {showCart ? (
                <Link href="/cart/" className={styles.drawerCart} onClick={() => setOpen(false)}>
                  Cart
                  <span className={styles.dot} aria-hidden />
                  <span className={styles.sr}>Items in cart</span>
                </Link>
              ) : null}
            </nav>
            <Link href="/login/" className={`${styles.drawerLogin} ${styles.faceOut}`} onClick={() => setOpen(false)}>
              <span className={styles.iconWrap}>
                <Icon name="user" size={18} />
              </span>
              Log in
            </Link>
            <Link
              href="/profile/"
              className={`${styles.drawerLogin} ${styles.faceIn}`}
              onClick={() => setOpen(false)}
            >
              <span className={styles.iconWrap}>
                <Icon name="user" size={18} />
              </span>
              Profile
              {unfinished ? <span className={styles.dot} aria-hidden /> : null}
              {unfinished ? <span className={styles.sr}>Details still needed</span> : null}
            </Link>
          </div>
        </>
      ) : null}
    </header>
  );
}
