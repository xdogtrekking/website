export function productHref(pageSlug: string, collectionId?: string): string {
  const path = `/products/${pageSlug}/`;
  return collectionId ? `${path}?collection=${encodeURIComponent(collectionId)}` : path;
}

export function categoryHref(pageSlug: string): string {
  return `/products/categories/${pageSlug}/`;
}

export function tagHref(pageSlug: string): string {
  return `/products/tags/${pageSlug}/`;
}

export function comboHref(pageSlug: string): string {
  return `/products/combos/${pageSlug}/`;
}

export function productsIndexHref(): string {
  return "/products/";
}

/** Keep a missing-slug path in the static export so a failed lookup can render the 404 page. */
export function withMissingSlug(params: { slug: string }[]): { slug: string }[] {
  return params.some((item) => item.slug === "_") ? params : [...params, { slug: "_" }];
}
