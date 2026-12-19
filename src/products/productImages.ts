import type { Product, ProductPhoto } from "@/config/catalog";

function firstPhoto(product: Product): ProductPhoto | undefined {
  return product.photos?.[0];
}

/** Listing grids load the 400×400 file. Missing listingUrl falls back to the full-size url. */
export function listingImageUrl(product: Product): string | undefined {
  const photo = firstPhoto(product);
  if (!photo) return undefined;
  return photo.listingUrl || photo.url || undefined;
}

/** Product detail loads every photo's full-size url. */
export function pdpImageUrls(product: Product): string[] {
  return (product.photos ?? []).map((photo) => photo.url).filter((url) => url.length > 0);
}

/** Open Graph preview. Missing ogImageUrl falls back to the first photo's full-size url. */
export function openGraphImageUrl(product: Product): string | undefined {
  if (product.ogImageUrl) return product.ogImageUrl;
  const photo = firstPhoto(product);
  return photo?.url || undefined;
}
