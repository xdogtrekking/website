import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Public Firebase web client config (safe in the browser).
 * Override with NEXT_PUBLIC_FIREBASE_* env vars when needed; defaults match
 * the XDog website Firebase project pasted by Avinash.
 *
 * Firestore and Storage security rules and Firebase deploy config live in the
 * private xdogtrekking/admin repo (firebase/). See its FIREBASE_SETUP.md.
 * This repo only consumes the public client config at runtime.
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyDegHvgh_wytcml6CGSATWcQGdS1-OdzJE",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "xdogtrekking-799a1.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "xdogtrekking-799a1",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "xdogtrekking-799a1.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "371873303948",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:371873303948:web:01dcf6f070dfe7e8b1daa9",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "G-9ZHDEWBZ61",
} as const;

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
