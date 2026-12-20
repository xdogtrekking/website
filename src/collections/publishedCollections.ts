import type { GearCollection } from "@/config/catalog";
import { asString, isPublishedStatus, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";
import { seoFrom } from "@/products/catalogueSeo";
import { photosFromAssets } from "@/products/photosFromAssets";

export function collectionFromPublishedDoc(id: string, data: Record<string, unknown>): GearCollection | null {
  if (!id || !isPublishedStatus(data.status)) return null;
  const pageSlug = asString(data.pageSlug) || asString(data.slug) || id;
  const name = asString(data.name) || pageSlug;
  if (!pageSlug || !name) return null;
  const photos = photosFromAssets(data.assets);
  const ogImageUrl = asString(data.ogImageUrl);
  const seo = seoFrom(data.seo);
  const row: GearCollection = { id, pageSlug, name };
  if (ogImageUrl) row.ogImageUrl = ogImageUrl;
  if (photos.length > 0) row.photos = photos;
  if (seo) row.seo = seo;
  return row;
}

async function listCollectionDocs(collectionName: string): Promise<GearCollection[]> {
  const read = await queryPublishedFirestoreDocuments(collectionName);
  const rows: GearCollection[] = [];
  for (const doc of read.documents) {
    const mapped = collectionFromPublishedDoc(doc.id, doc.data);
    if (mapped) rows.push(mapped);
  }
  return rows;
}

async function listCollectionDocsSafe(collectionName: string): Promise<GearCollection[]> {
  try {
    return await listCollectionDocs(collectionName);
  } catch {
    return [];
  }
}

/** Read published editorial collections from `collections`. Query only. */
export async function fetchPublishedCollections(): Promise<GearCollection[]> {
  const rows = await listCollectionDocsSafe("collections");
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}
