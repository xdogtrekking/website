"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import { useCart } from "@/cart/CartProvider";
import { displayRentalDate, useRentalDates } from "@/cart/RentalDatesProvider";
import styles from "./Header.module.css";

const topNav = siteConfig.nav.filter((item) => item.label !== "Rent" && item.label !== "Buy" && item.label !== "Guides");

export function Header() {
  const [open, setOpen] = useState(false);
  const { ready, signedIn, completion, photo } = useAccountStatus();
  const cart = useCart();
  const dates = useRentalDates();
  const pathname = usePathname();
  const onLanding = pathname === "/";
  const showDates = Boolean(!onLanding && dates.start && dates.end);
  const unfinished = Boolean(ready && signedIn && completion && !completion.complete);
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = Boolean(photo && !photoFailed);

  useEffect(() => {
    setPhotoFailed(false);
  }, [photo]);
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
            <Icon name="tent" size={48} />
          </span>
          {siteConfig.brand.shortName}
        </Link>
        <nav className={styles.nav} aria-label="Primary">
          {topNav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        {showDates ? (
          <p className={styles.dates}>
            Delivery {displayRentalDate(dates.start)}. Pickup {displayRentalDate(dates.end)}.
          </p>
        ) : null}
        <div className={styles.actions}>
          <Link href="/cart/" className={styles.cart}>
            Cart
            {cart.ready ? (
              <span className={styles.cartCount}>{cart.count}</span>
            ) : (
              <Shimmer className={styles.cartHold} />
            )}
          </Link>
          {ready ? (
            <Link
              href={signedIn ? "/profile/" : "/login/"}
              className={signedIn ? styles.account : styles.login}
            >
              {showPhoto ? (
                <img src={photo ?? ""} alt="" className={styles.accountPhoto} onError={() => setPhotoFailed(true)} />
              ) : (
                <span className={styles.iconWrap}>
                  <Icon name="user" size={18} />
                </span>
              )}
              {signedIn ? <span className={styles.sr}>Profile</span> : "Log in"}
              {unfinished ? <span className={styles.dot} aria-hidden /> : null}
              {unfinished ? <span className={styles.sr}>Details still needed</span> : null}
            </Link>
          ) : (
            <span className={styles.account} aria-busy="true">
              <Shimmer className={styles.accountHold} />
            </span>
          )}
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
                <Icon name="tent" size={32} />
                <strong>{siteConfig.brand.name}</strong>
              </span>
              <button type="button" className={styles.close} aria-label="Close menu" onClick={() => setOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <nav className={styles.drawerNav} aria-label="Mobile">
              {topNav.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
              <Link href="/cart/" onClick={() => setOpen(false)}>
                Cart
                {cart.ready ? ` ${cart.count}` : <Shimmer className={styles.cartHold} />}
              </Link>
            </nav>
            <Link
              href={signedIn ? "/profile/" : "/login/"}
              className={styles.drawerLogin}
              onClick={() => setOpen(false)}
            >
              <span className={styles.iconWrap}>
                {showPhoto ? (
                  <img src={photo ?? ""} alt="" onError={() => setPhotoFailed(true)} />
                ) : (
                  <Icon name="user" size={18} />
                )}
              </span>
              {ready ? signedIn ? "Profile" : "Log in" : <Shimmer className={styles.wordHold} />}
              {unfinished ? <span className={styles.dot} aria-hidden /> : null}
              {unfinished ? <span className={styles.sr}>Details still needed</span> : null}
            </Link>
          </div>
        </>
      ) : null}
    </header>
  );
}
