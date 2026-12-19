"use client";

import { useEffect, useState } from "react";
import { absoluteUrl, withBasePath } from "@/config/site";
import { whatsappShareHref, type WhatsAppShareKind } from "@/products/whatsappShare";
import styles from "./WhatsAppShare.module.css";

const shareIcon = withBasePath("/icons/whatsapp-share.png");

/** Current page URL without a hash, so the shared link matches what the visitor is viewing. */
function currentPageUrl(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const url = new URL(window.location.href);
  url.hash = "";
  return url.toString();
}

export function WhatsAppShare({
  kind,
  name,
  path,
}: {
  kind: WhatsAppShareKind;
  name: string;
  path: string;
}) {
  const fallbackUrl = absoluteUrl(path);
  const [pageUrl, setPageUrl] = useState(fallbackUrl);

  useEffect(() => {
    setPageUrl(currentPageUrl(fallbackUrl));
  }, [fallbackUrl]);

  return (
    <a
      className={styles.share}
      href={whatsappShareHref(kind, name, pageUrl)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share on WhatsApp"
      onClick={(event) => {
        const nextUrl = currentPageUrl(fallbackUrl);
        setPageUrl(nextUrl);
        event.currentTarget.href = whatsappShareHref(kind, name, nextUrl);
      }}
    >
      <img src={shareIcon} alt="" width={32} height={32} />
    </a>
  );
}
