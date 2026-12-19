import { categories as sampleCategories, type Category } from "@/config/catalog";
import { asString, isPublishedStatus, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";

export function categoryFromDoc(id: string, data: Record<string, unknown>): Category | null {
  if (!id || !isPublishedStatus(data.status)) return null;
  const slug = asString(data.pageSlug) || asString(data.slug);
  const name = asString(data.name);
  if (!slug || !name) return null;
  const icon = asString(data.icon);
  return {
    id,
    slug,
    name,
    blurb: asString(data.blurb) || undefined,
    icon: icon || undefined,
  };
}

/** Read published categories. Query only. An empty or failed read keeps the sample categories. */
export async function fetchCategories(): Promise<Category[]> {
  try {
    const read = await queryPublishedFirestoreDocuments("categories", "Category");
    const rows: Category[] = [];
    for (const doc of read.documents) {
      const mapped = categoryFromDoc(doc.id, doc.data);
      if (mapped) rows.push(mapped);
    }
    if (rows.length > 0) return rows.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    // Keep the sample list when the published query is denied or fails.
  }
  return sampleCategories;
}
