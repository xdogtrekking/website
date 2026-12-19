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
import { useCart } from "@/components/CartProvider";
import { useAccountStatus } from "./accountStatus";
import styles from "./AccountTabs.module.css";

const tabs: { id: "profile" | "cart" | "orders" | "settings"; href: string; label: string; icon?: IconName }[] = [
  { id: "profile", href: "/profile/", label: "Profile", icon: "user" },
  { id: "cart", href: "/cart/", label: "Cart" },
  { id: "orders", href: "/orders/", label: "Orders", icon: "receipt" },
  { id: "settings", href: "/settings/", label: "Settings", icon: "settings" },
];

export function AccountTabs({
  current,
  requireSignIn = true,
}: {
  current: "profile" | "cart" | "orders" | "settings";
  requireSignIn?: boolean;
}) {
  const router = useRouter();
  const { ready, signedIn, completion } = useAccountStatus();
  const cart = useCart();
  const unfinished = Boolean(ready && signedIn && completion && !completion.complete);
  const cartCount = cart.ready ? cart.count : 0;
  const cartLabel = `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`;

  useEffect(() => {
    if (requireSignIn && ready && !signedIn) router.replace("/login/");
  }, [ready, signedIn, requireSignIn, router]);

  if (!requireSignIn && (!ready || !signedIn)) return null;

  return (
    <nav className={styles.tabs} aria-label="Account">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          className={styles.tab}
          aria-current={current === tab.id ? "page" : undefined}
          aria-label={tab.id === "cart" ? cartLabel : undefined}
        >
          {tab.icon ? (
            <span className={styles.iconWrap}>
              <Icon name={tab.icon} size={18} />
            </span>
          ) : null}
          <span className={styles.label}>{tab.label}</span>
          {tab.id === "cart" ? <span className={styles.count}>{cartCount}</span> : null}
          {tab.id === "profile" && unfinished ? <span className={styles.dot} aria-hidden /> : null}
          {tab.id === "profile" && unfinished ? <span className={styles.sr}>Details still needed</span> : null}
        </Link>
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

export function OrdersEmpty() {
  const { ready, signedIn } = useAccountStatus();
  if (!ready) return <WaitingLine />;
  if (!signedIn) return null;
  return <p className={styles.status}>No orders yet.</p>;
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
