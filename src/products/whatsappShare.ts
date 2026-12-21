export type WhatsAppShareKind = "product" | "category" | "tag" | "combo" | "collection" | "store";

function withPageUrl(message: string, pageUrl: string): string {
  return `${message}\n\n${pageUrl}`;
}

/** Share copy. A single * is WhatsApp bold. Message, one empty line, then the page URL. */
export function whatsappShareText(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  switch (kind) {
    case "product":
      return withPageUrl(`Hey, I found *${name}* to rent — book it here:`, pageUrl);
    case "category":
      return withPageUrl(`Hey, I found *${name}* rentals — book here:`, pageUrl);
    case "tag":
      return withPageUrl(`Hey, I found *${name}* rental gear — book here:`, pageUrl);
    case "combo":
      return withPageUrl(`Hey, I found this *${name}* rental combo — book the pack here:`, pageUrl);
    case "collection":
      return withPageUrl(`Hey, I found this *${name}* rental collection — book here:`, pageUrl);
    case "store":
      return withPageUrl(`Hey, I found *${name}* — outdoor gear for rent. Book here:`, pageUrl);
  }
}

/** Opens WhatsApp so the visitor picks the recipient. No shop number. */
export function whatsappShareHref(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappShareText(kind, name, pageUrl))}`;
}
