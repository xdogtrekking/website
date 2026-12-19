import { tags as sampleTags, type GearTag } from "@/config/catalog";
import { asString, isPublishedStatus, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";

export function tagFromDoc(id: string, data: Record<string, unknown>): GearTag | null {
  if (!id || !isPublishedStatus(data.status)) return null;
  const pageSlug = asString(data.pageSlug) || asString(data.slug);
  const name = asString(data.name);
  if (!pageSlug || !name) return null;
  const backgroundColor = asString(data.backgroundColor);
  const textColor = asString(data.textColor);
  return {
    id,
    pageSlug,
    name,
    backgroundColor: backgroundColor || undefined,
    textColor: textColor || undefined,
  };
}

/** Read published tags. Query only. A failed or empty read keeps the sample tags. */
export async function fetchTags(): Promise<GearTag[]> {
  try {
    const read = await queryPublishedFirestoreDocuments("tags", "Tag");
    const rows: GearTag[] = [];
    for (const doc of read.documents) {
      const mapped = tagFromDoc(doc.id, doc.data);
      if (mapped) rows.push(mapped);
    }
    if (rows.length > 0) return rows.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    // Keep the sample list when the published query is denied or fails.
  }
  return sampleTags;
}
