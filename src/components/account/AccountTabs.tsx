"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { profileStatusText } from "@/lib/profileCompletion";
import { useAccountStatus } from "./accountStatus";
import styles from "./AccountTabs.module.css";

export function AccountTabs({ current }: { current: "profile" | "orders" }) {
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
