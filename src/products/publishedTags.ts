import { tags as sampleTags, type GearTag } from "@/config/catalog";
import { asString, isPublishedStatus, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";

function optionalSortOrder(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) ? value : undefined;
}

/** Lower `sortOrder` first. Tags with no stored order follow those that have one. */
export function compareTagDisplayOrder(a: GearTag, b: GearTag): number {
  const left = typeof a.sortOrder === "number" ? a.sortOrder : Number.POSITIVE_INFINITY;
  const right = typeof b.sortOrder === "number" ? b.sortOrder : Number.POSITIVE_INFINITY;
  if (left !== right) return left - right;
  return a.name.localeCompare(b.name);
}

export function tagFromDoc(id: string, data: Record<string, unknown>): GearTag | null {
  if (!id || !isPublishedStatus(data.status)) return null;
  const pageSlug = asString(data.pageSlug) || asString(data.slug);
  const name = asString(data.name);
  if (!pageSlug || !name) return null;
  const backgroundColor = asString(data.backgroundColor);
  const textColor = asString(data.textColor);
  const sectionTitle = asString(data.sectionTitle);
  const sortOrder = optionalSortOrder(data.sortOrder);
  return {
    id,
    pageSlug,
    name,
    backgroundColor: backgroundColor || undefined,
    textColor: textColor || undefined,
    sectionTitle: sectionTitle || undefined,
    sortOrder,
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
    if (rows.length > 0) return rows.sort(compareTagDisplayOrder);
  } catch {
    // Keep the sample list when the published query is denied or fails.
  }
  return sampleTags;
}
