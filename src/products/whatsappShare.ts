export type WhatsAppShareKind = "product" | "category" | "tag" | "combo" | "collection" | "store";

/** Share copy. A single * is WhatsApp bold. The page URL is appended after the sentence. */
export function whatsappShareText(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  switch (kind) {
    case "product":
      return `Hey, I found this great product *${name}* — check it out: ${pageUrl}`;
    case "category":
      return `Hey, I found this good *${name}* category with great products — check it out: ${pageUrl}`;
    case "tag":
      return `Hey, I found this *${name}* tag with interesting finds — check it out: ${pageUrl}`;
    case "combo":
      return `Hey, I found this *${name}* combo — check it out: ${pageUrl}`;
    case "collection":
      return `Hey, I found this *${name}* collection — check it out: ${pageUrl}`;
    case "store":
      return `Hey, I found *${name}* — check it out: ${pageUrl}`;
  }
}

/** Opens WhatsApp so the visitor picks the recipient. No shop number. */
export function whatsappShareHref(kind: WhatsAppShareKind, name: string, pageUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappShareText(kind, name, pageUrl))}`;
}
