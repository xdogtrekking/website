"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { profileStatusText } from "@/lib/profileCompletion";
import { useAccountStatus } from "./accountStatus";
import styles from "./AccountTabs.module.css";

export function AccountTabs({ current }: { current: "profile" | "orders" | "settings" }) {
  const router = useRouter();
  const { ready, signedIn, completion } = useAccountStatus();
  const unfinished = Boolean(ready && signedIn && completion && !completion.complete);

  useEffect(() => {
    if (ready && !signedIn) router.replace("/login/");
  }, [ready, signedIn, router]);

  return (
    <nav className={styles.tabs} aria-label="Account">
      <Link href="/profile/" className={styles.tab} aria-current={current === "profile" ? "page" : undefined}>
        Profile
        {unfinished ? (
          <>
            <span className={styles.dot} aria-hidden />
            <span className={styles.sr}>Details still needed</span>
          </>
        ) : null}
      </Link>
      <Link href="/orders/" className={styles.tab} aria-current={current === "orders" ? "page" : undefined}>
        Orders
      </Link>
      <Link href="/settings/" className={styles.tab} aria-current={current === "settings" ? "page" : undefined}>
        Settings
      </Link>
    </nav>
  );
}

export function ProfileStatus() {
  const { ready, signedIn, completion } = useAccountStatus();
  if (!ready || !signedIn || !completion) return null;
  return (
    <p className={styles.status} role="status">
      {profileStatusText(completion)}
    </p>
  );
}

export function OrdersEmpty() {
  const { ready, signedIn } = useAccountStatus();
  if (!ready || !signedIn) return null;
  return <p className={styles.status}>No orders yet.</p>;
}

export function SettingsSignOut() {
  const router = useRouter();
  const { ready, signedIn } = useAccountStatus();
  const [pending, setPending] = useState(false);

  if (!ready || !signedIn) return null;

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
