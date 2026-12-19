export function productHref(pageSlug: string): string {
  return `/products/${pageSlug}/`;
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
