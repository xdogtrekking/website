import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import styles from "../listing.module.css";

export const metadata: Metadata = {
  title: "Bookings",
  alternates: { canonical: "/bookings/" },
};

/** Static export cannot emit an HTTP redirect, so the old path sends the browser to bookings. */
export default function LegacyOrdersPage() {
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href="/bookings/" />
    </div>
  );
}
