import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFunctions, type Functions } from "firebase/functions";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Client-only Firebase singleton for the **website** web app
 * (Firebase console → xdogtrekking-799a1 → website web app).
 * Public client config is inlined here — not read from NEXT_PUBLIC_FIREBASE_*.
 * Do not use the admin app’s appId / measurementId.
 *
 * Firestore and Storage security rules and Firebase deploy config live in the
 * private xdogtrekking/docs repo (firebase/). See its FIREBASE_SETUP.md.
 * This repo only consumes the public client config at runtime.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyDegHvgh_wytcml6CGSATWcQGdS1-OdzJE",
  authDomain: "xdogtrekking-799a1.firebaseapp.com",
  projectId: "xdogtrekking-799a1",
  storageBucket: "xdogtrekking-799a1.firebasestorage.app",
  messagingSenderId: "371873303948",
  appId: "1:371873303948:web:01dcf6f070dfe7e8b1daa9",
  measurementId: "G-9ZHDEWBZ61",
} as const satisfies FirebaseOptions;

function assertBrowser(): void {
  if (typeof window === "undefined") {
    throw new Error("Firebase client APIs are browser-only (static export / GitHub Pages).");
  }
}

export function getFirebaseApp(): FirebaseApp {
  assertBrowser();
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function getFirebaseFirestore(): Firestore {
  return getFirestore(getFirebaseApp());
}

export function getFirebaseStorage(): FirebaseStorage {
  return getStorage(getFirebaseApp());
}

/** Callables (`reserveCustomerId`, `quoteDelivery`) are deployed in asia-south1. */
export function getFirebaseFunctions(): Functions {
  return getFunctions(getFirebaseApp(), "asia-south1");
}
