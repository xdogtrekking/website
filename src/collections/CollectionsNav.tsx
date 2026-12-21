"use client";

import { CatalogNavMenu } from "@/nav/CatalogNavMenu";
import { useCatalog } from "@/products/CatalogProvider";
import { collectionHref, collectionOptionImage } from "./collections";

/** Header Collections dropdown. Options are the published collections baked into the static export. */
export function CollectionsNav({
  place,
  onNavigate,
}: {
  place: "header" | "drawer";
  onNavigate?: () => void;
}) {
  const { collections, products } = useCatalog();
  return (
    <CatalogNavMenu
      label="Collections"
      place={place}
      onNavigate={onNavigate}
      items={collections.map((item) => ({
        key: item.pageSlug,
        href: collectionHref(item.pageSlug),
        name: item.name,
        image: collectionOptionImage(item, products),
      }))}
    />
  );
}
