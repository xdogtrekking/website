export type WhatsAppShareKind = "product" | "category" | "tag" | "combo" | "collection" | "store";

/** Share copy. A single * is WhatsApp bold. The page URL is appended after the sentence. */
export function whatsappShareText(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  switch (kind) {
    case "product":
      return `Hey, I found *${name}* to rent — book it here: ${pageUrl}`;
    case "category":
      return `Hey, I found *${name}* rentals — book here: ${pageUrl}`;
    case "tag":
      return `Hey, I found *${name}* rental gear — book here: ${pageUrl}`;
    case "combo":
      return `Hey, I found this *${name}* rental combo — book the pack here: ${pageUrl}`;
    case "collection":
      return `Hey, I found this *${name}* rental collection — book here: ${pageUrl}`;
    case "store":
      return `Hey, I found *${name}* — outdoor gear for rent. Book here: ${pageUrl}`;
  }
}

/** Opens WhatsApp so the visitor picks the recipient. No shop number. */
export function whatsappShareHref(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappShareText(kind, name, pageUrl))}`;
}
