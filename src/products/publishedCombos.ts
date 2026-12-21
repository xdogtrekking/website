import { combos as sampleCombos, type Combo } from "@/config/catalog";
import { asNumber, asString, asStringArray, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";
import { seoFrom } from "./catalogueSeo";
import { dayPricesFrom } from "./dayPrices";
import { photosFromAssets } from "./photosFromAssets";
import { gstPercentFrom, isShownOnStorefront, securityDepositFrom } from "./publishedProducts";

function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function comboFromPublishedDoc(id: string, data: Record<string, unknown>): Combo | null {
  if (!id || !isShownOnStorefront(data.status)) return null;
  const pageSlug = asString(data.pageSlug) || asString(data.slug);
  const name = asString(data.name);
  if (!pageSlug || !name) return null;
  const productIds = asStringArray(data.productIds);
  if (productIds.length < 2 || productIds.length > 3) return null;
  const tagId = asString(data.tagId);
  const photos = photosFromAssets(data.assets);
  const ogImageUrl = asString(data.ogImageUrl);
  const seo = seoFrom(data.seo);
  const sortPrice = asNumber(data.sortPrice);
  const dayPrices = dayPricesFrom(data.dayPrices);
  const securityDeposit = securityDepositFrom(data.securityDeposit);
  const gst = gstPercentFrom(data.gst);
  return {
    id,
    pageSlug,
    name,
    productIds,
    tagId: tagId || undefined,
    photos: photos.length > 0 ? photos : undefined,
    ogImageUrl: ogImageUrl || undefined,
    seo,
    priceBand: sortPrice > 0 ? rupees(sortPrice) : undefined,
    dayPrices: dayPrices.length > 0 ? dayPrices : undefined,
    securityDeposit,
    gst,
  };
}

/** Read published combos. Query only. Draft and deleted stay off the storefront. A failed or empty read keeps the sample combo. */
export async function fetchPublishedCombos(): Promise<Combo[]> {
  try {
    const read = await queryPublishedFirestoreDocuments("combos", "Combo");
    const rows: Combo[] = [];
    for (const doc of read.documents) {
      const mapped = comboFromPublishedDoc(doc.id, doc.data);
      if (mapped) rows.push(mapped);
    }
    if (rows.length > 0) return rows.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    // Keep the sample combo when the published query is denied or fails.
  }
  return sampleCombos;
}
