import type { Combo } from "@/config/catalog";

/** Nav thumb: listing file, else full-size photo, else the stored share image. */
export function comboOptionImage(combo: Combo): string | undefined {
  const photo = combo.photos?.[0];
  return photo?.listingUrl || photo?.url || combo.ogImageUrl || undefined;
}
