"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { profileStatusText } from "@/lib/profileCompletion";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { Shimmer } from "@/components/Shimmer";
import { useCart } from "@/cart/CartProvider";
import { useAccountStatus } from "./accountStatus";
import styles from "./AccountTabs.module.css";

const tabs: { id: "profile" | "cart" | "bookings" | "settings"; href: string; label: string; icon?: IconName }[] = [
  { id: "profile", href: "/profile/", label: "Profile", icon: "user" },
  { id: "cart", href: "/cart/", label: "Cart", icon: "cart" },
  { id: "bookings", href: "/bookings/", label: "Bookings", icon: "receipt" },
  { id: "settings", href: "/settings/", label: "Settings", icon: "settings" },
];

export function AccountTabs({
  current,
  requireSignIn = true,
}: {
  current: "profile" | "cart" | "bookings" | "settings";
  requireSignIn?: boolean;
}) {
  const router = useRouter();
  const { ready, signedIn, completion } = useAccountStatus();
  const cart = useCart();
  const unfinished = Boolean(ready && signedIn && completion && !completion.complete);
  const cartHasItems = Boolean(cart.ready && cart.count > 0);

  useEffect(() => {
    if (requireSignIn && ready && !signedIn) router.replace("/login/");
  }, [ready, signedIn, requireSignIn, router]);

  return (
    <nav className={styles.tabs} aria-label="Account">
      {tabs.map((tab) => (
        <span key={tab.id} className={styles.tabSlot}>
          <span className={styles.tabSizer} aria-hidden="true">
            <span className={styles.ring}>
              <span className={styles.circle}>
                <Icon name="settings" size={18} />
              </span>
            </span>
            Settings
          </span>
          <Link
            href={tab.href}
            className={styles.tab}
            aria-current={current === tab.id ? "page" : undefined}
          >
            {tab.icon ? (
              tab.id === "cart" ? (
                <span className={styles.iconWrap}>
                  <Icon name={tab.icon} size={18} />
                </span>
              ) : (
                <span className={styles.ring} aria-hidden>
                  <span className={styles.circle}>
                    <Icon name={tab.icon} size={18} />
                  </span>
                </span>
              )
            ) : null}
            <span className={styles.label}>{tab.label}</span>
            {tab.id === "profile" && unfinished ? <span className={styles.dot} aria-hidden /> : null}
            {tab.id === "profile" && unfinished ? <span className={styles.sr}>Details still needed</span> : null}
            {tab.id === "cart" && cartHasItems ? <span className={styles.dot} aria-hidden /> : null}
            {tab.id === "cart" && cartHasItems ? <span className={styles.sr}>Items in cart</span> : null}
          </Link>
        </span>
      ))}
    </nav>
  );
}

function WaitingLine() {
  return (
    <div className={styles.status} aria-busy="true">
      <Shimmer className={styles.sentence} />
    </div>
  );
}

export function ProfileStatus() {
  const { ready, signedIn, completion } = useAccountStatus();
  if (!ready) return <WaitingLine />;
  if (!signedIn || !completion) return null;
  return (
    <p className={styles.status} role="status">
      {profileStatusText(completion)}
    </p>
  );
}

export function BookingsEmpty() {
  const { ready, signedIn } = useAccountStatus();
  if (!ready) return <WaitingLine />;
  if (!signedIn) return null;
  return <p className={styles.status}>No bookings yet.</p>;
}

export function SettingsSignOut() {
  const router = useRouter();
  const { ready, signedIn } = useAccountStatus();
  const [pending, setPending] = useState(false);

  if (!ready) {
    return (
      <div className={styles.signOutSlot} aria-busy="true">
        <Shimmer className={styles.signOutHold} />
      </div>
    );
  }
  if (!signedIn) return null;

  async function onSignOut() {
    setPending(true);
    await signOut(getFirebaseAuth());
    router.replace("/login/");
  }

  return (
    <button type="button" className={styles.signOut} disabled={pending} onClick={() => void onSignOut()}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
