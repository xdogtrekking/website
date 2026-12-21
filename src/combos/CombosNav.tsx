"use client";

import { CatalogNavMenu } from "@/nav/CatalogNavMenu";
import { comboHref } from "@/products/paths";
import { useCatalog } from "@/products/CatalogProvider";
import { comboOptionImage } from "./combos";

/** Header Combos dropdown. Options are the published combos baked into the static export. */
export function CombosNav({
  place,
  onNavigate,
}: {
  place: "header" | "drawer";
  onNavigate?: () => void;
}) {
  const { combos } = useCatalog();
  return (
    <CatalogNavMenu
      label="Combos"
      place={place}
      onNavigate={onNavigate}
      items={combos.map((item) => ({
        key: item.pageSlug,
        href: comboHref(item.pageSlug),
        name: item.name,
        image: comboOptionImage(item),
      }))}
    />
  );
}
