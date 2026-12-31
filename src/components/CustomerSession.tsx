"use client";

import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, limit, onSnapshot, query, where } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseFirestore } from "@/lib/firebase";
import { SIGN_OUT_REASON_KEY, sawCustomerOnServer, signOutMessage, watchSignOutReason } from "@/lib/customerAccess";
import type { LatLng } from "@/lib/newCustomerForm";
import { profileCompletion } from "@/lib/profileCompletion";
import { writeAccountHint } from "./account/accountHint";
import { AccountStatusProvider, type AccountStatus } from "./account/accountStatus";
import styles from "./CustomerSession.module.css";

function pinFromCustomer(value: unknown): LatLng | null {
  if (!value || typeof value !== "object") return null;
  const point = value as { latitude?: unknown; longitude?: unknown };
  if (typeof point.latitude !== "number" || typeof point.longitude !== "number") return null;
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return { lat: point.latitude, lng: point.longitude };
}

/**
 * Listens to the signed-in customer's document on every website page.
 * `enabled: false` signs that phone out.
 */
export function CustomerSession({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<AccountStatus>({
    signedIn: false,
    ready: false,
    completion: null,
    photo: null,
    address: null,
    location: null,
    customerId: null,
    authUid: null,
  });

  useEffect(() => {
    const stored = sessionStorage.getItem(SIGN_OUT_REASON_KEY);
    if (stored) {
      sessionStorage.removeItem(SIGN_OUT_REASON_KEY);
      setNotice(signOutMessage(stored));
    }

    let stopDoc = () => {};
    let hadCustomer = false;
    let ending = false;

    async function endSession(reason: string) {
      if (ending) return;
      ending = true;
      const message = signOutMessage(reason);
      try {
        sessionStorage.setItem(SIGN_OUT_REASON_KEY, reason);
        await signOut(getFirebaseAuth());
        setNotice(message);
        window.dispatchEvent(new CustomEvent("xdog-customer-signed-out", { detail: message }));
      } catch {
        ending = false;
        sessionStorage.removeItem(SIGN_OUT_REASON_KEY);
      }
    }

    const stopAuth = onAuthStateChanged(getFirebaseAuth(), (user) => {
      stopDoc();
      hadCustomer = false;
      ending = false;
      if (!user) {
        writeAccountHint(false);
        setStatus({
          signedIn: false,
          ready: true,
          completion: null,
          photo: null,
          address: null,
          location: null,
          customerId: null,
          authUid: null,
        });
        return;
      }
      writeAccountHint(true);
      setStatus({
        signedIn: true,
        ready: false,
        completion: null,
        photo: null,
        address: null,
        location: null,
        customerId: null,
        authUid: user.uid,
      });

      const customers = query(
        collection(getFirebaseFirestore(), "customers"),
        where("authUid", "==", user.uid),
        limit(1),
      );
      stopDoc = onSnapshot(
        customers,
        (snap) => {
          const pending = snap.metadata.hasPendingWrites;
          const row = snap.docs[0]?.data() as { enabled?: unknown } | undefined;
          const reason = watchSignOutReason(pending, hadCustomer, snap.empty, row?.enabled === false);
          if (sawCustomerOnServer(pending, snap.empty)) hadCustomer = true;
          if (!reason) {
            setNotice("");
            const data = snap.empty ? null : (snap.docs[0].data() as Record<string, unknown>);
            const photo = typeof data?.photo === "string" && data.photo.startsWith("https://") ? data.photo : null;
            const address = typeof data?.address === "string" && data.address.trim() ? data.address.trim() : null;
            const location = pinFromCustomer(data?.location);
            const storedId = typeof data?.id === "string" && data.id ? data.id : snap.docs[0]?.id ?? null;
            setStatus({
              signedIn: true,
              ready: true,
              completion: profileCompletion(data),
              photo,
              address,
              location,
              customerId: storedId,
              authUid: user.uid,
            });
            return;
          }
          void endSession(reason);
        },
        () => {
          // A rules error on the watch is not a deleted account.
        },
      );
    });

    return () => {
      stopAuth();
      stopDoc();
    };
  }, []);

  return (
    <AccountStatusProvider value={status}>
      {notice ? (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      ) : null}
      {children}
    </AccountStatusProvider>
  );
}
