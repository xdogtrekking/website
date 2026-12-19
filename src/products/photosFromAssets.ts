import type { ProductPhoto } from "@/config/catalog";
import { asString } from "@/lib/firestoreRest";

/** Photo rows from a catalogue `assets` array. Videos and YouTube rows stay off the photo list. */
export function photosFromAssets(assets: unknown): ProductPhoto[] {
  if (!Array.isArray(assets)) return [];
  const photos: ProductPhoto[] = [];
  for (const row of assets) {
    if (!row || typeof row !== "object") continue;
    const asset = row as Record<string, unknown>;
    const type = asString(asset.type);
    const url = asString(asset.url);
    if (!url) continue;
    if (type && type !== "photo") continue;
    const listingUrl = asString(asset.listingUrl);
    photos.push(listingUrl ? { url, listingUrl } : { url });
  }
  return photos;
}
