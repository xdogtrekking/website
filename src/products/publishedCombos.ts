import { combos as sampleCombos, type Combo } from "@/config/catalog";
import { asNumber, asString, asStringArray, listFirestoreDocuments } from "@/lib/firestoreRest";
import { photosFromAssets } from "./photosFromAssets";
import { isShownOnStorefront } from "./publishedProducts";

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
  const tagIds = asStringArray(data.tagIds);
  const photos = photosFromAssets(data.assets);
  const ogImageUrl = asString(data.ogImageUrl);
  const sortPrice = asNumber(data.sortPrice);
  return {
    id,
    pageSlug,
    name,
    productIds,
    tagIds: tagIds.length > 0 ? tagIds : undefined,
    photos: photos.length > 0 ? photos : undefined,
    ogImageUrl: ogImageUrl || undefined,
    priceBand: sortPrice > 0 ? rupees(sortPrice) : undefined,
  };
}

/** Read published combos. GET only. Draft and deleted stay off the storefront. A failed or empty read keeps the sample combo. */
export async function fetchPublishedCombos(): Promise<Combo[]> {
  try {
    const read = await listFirestoreDocuments("combos", "Combo");
    const rows: Combo[] = [];
    for (const doc of read.documents) {
      const mapped = comboFromPublishedDoc(doc.id, doc.data);
      if (mapped) rows.push(mapped);
    }
    if (read.documentCount > 0) return rows.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    // Combos are staff-read in the current rules. Keep the sample combo.
  }
  return sampleCombos;
}
