"use client";

import { useEffect, useRef, useState } from "react";
import { absoluteUrl, withBasePath } from "@/config/site";
import { whatsappShareHref, type ShareOffer, type WhatsAppShareKind } from "@/products/whatsappShare";
import styles from "./WhatsAppShare.module.css";

const shareIcon = withBasePath("/icons/whatsapp-fab-icon-outline.png");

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
  offer = "both",
}: {
  kind: WhatsAppShareKind;
  name: string;
  path: string;
  offer?: ShareOffer;
}) {
  const fallbackUrl = absoluteUrl(path);
  const [pageUrl, setPageUrl] = useState(fallbackUrl);
  const shareRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setPageUrl(currentPageUrl(fallbackUrl));
  }, [fallbackUrl]);

  useEffect(() => {
    const node = shareRef.current;
    const viewport = window.visualViewport;
    if (!node || !viewport) return;
    const share = node;
    const view = viewport;

    /** Keep the circle above mobile browser chrome, which covers the layout viewport bottom. */
    function place() {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      share.style.setProperty("--share-covered", `${covered}px`);
    }

    place();
    viewport.addEventListener("resize", place);
    viewport.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      viewport.removeEventListener("resize", place);
      viewport.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <>
    <span className={styles.clearance} aria-hidden="true" />
    <a
      ref={shareRef}
      className={styles.share}
      href={whatsappShareHref(kind, name, pageUrl, offer)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share on WhatsApp"
      onClick={(event) => {
        const nextUrl = currentPageUrl(fallbackUrl);
        setPageUrl(nextUrl);
        event.currentTarget.href = whatsappShareHref(kind, name, nextUrl, offer);
      }}
    >
      <img src={shareIcon} alt="" width={256} height={256} />
    </a>
    </>
  );
}
