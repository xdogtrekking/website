export type WhatsAppShareKind = "product" | "category" | "tag" | "combo" | "collection" | "store";

/** Catalogue offer for share copy. Missing flags count as both so we never invent a mode. */
export type ShareOffer = "rent" | "buy" | "both";

export function shareOfferFromFlags(buy?: boolean, rent?: boolean): ShareOffer {
  if (buy === true && rent !== true) return "buy";
  if (rent === true && buy !== true) return "rent";
  return "both";
}

function withPageUrl(message: string, pageUrl: string): string {
  return `${message}\n\n${pageUrl}`;
}

function productLine(name: string, offer: ShareOffer): string {
  if (offer === "buy") return `Hey, I found *${name}* for sale — buy it here:`;
  if (offer === "both") return `Hey, I found *${name}* to rent or buy — see it here:`;
  return `Hey, I found *${name}* to rent — book it here:`;
}

/** Share copy. A single * is WhatsApp bold. Message, one empty line, then the page URL. */
export function whatsappShareText(
  kind: WhatsAppShareKind,
  name: string,
  pageUrl: string,
  offer: ShareOffer = "both",
): string {
  switch (kind) {
    case "product":
      return withPageUrl(productLine(name, offer), pageUrl);
    case "combo":
      return withPageUrl(`Hey, I found this *${name}* combo to rent — book the pack here:`, pageUrl);
    case "category":
    case "tag":
    case "collection":
    case "store":
      return withPageUrl(`Hey, I found *${name}* — outdoor gear to rent or buy. See it here:`, pageUrl);
  }
}

/** Opens WhatsApp so the visitor picks the recipient. No shop number. */
export function whatsappShareHref(
  kind: WhatsAppShareKind,
  name: string,
  pageUrl: string,
  offer: ShareOffer = "both",
): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappShareText(kind, name, pageUrl, offer))}`;
}
