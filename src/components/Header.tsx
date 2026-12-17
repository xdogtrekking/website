"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { siteConfig } from "@/config/site";
import { getFirebaseAuth } from "@/lib/firebase";
import { Icon } from "./Icon";
import styles from "./Header.module.css";

export function Header() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const drawerId = useId();

  useEffect(() => {
    return onAuthStateChanged(getFirebaseAuth(), (user) => {
      setSignedIn(Boolean(user));
    });
  }, []);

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
            <Icon name="tent" size={18} />
          </span>
          {siteConfig.brand.shortName}
        </Link>
        <nav className={styles.nav} aria-label="Primary">
          {siteConfig.nav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          <Link href={signedIn ? "/profile/" : "/login/"} className={styles.login}>
            <Icon name="user" size={18} />
            {signedIn ? "Profile" : "Log in"}
          </Link>
          <button
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls={drawerId}
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" size={18} />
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
              <strong>{siteConfig.brand.name}</strong>
              <button type="button" className={styles.close} aria-label="Close menu" onClick={() => setOpen(false)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <nav className={styles.drawerNav} aria-label="Mobile">
              {siteConfig.nav.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              href={signedIn ? "/profile/" : "/login/"}
              className={styles.drawerLogin}
              onClick={() => setOpen(false)}
            >
              <Icon name="user" size={18} />
              {signedIn ? "Profile" : "Log in"}
            </Link>
          </div>
        </>
      ) : null}
    </header>
  );
}
