import type { CatalogueSeo } from "@/config/catalog";
import { asString, asStringArray } from "@/lib/firestoreRest";

/** Stored `seo` map. Empty keys are omitted. */
export function seoFrom(value: unknown): CatalogueSeo | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const description = asString(row.description);
  const features = asStringArray(row.features).map((item) => item.trim());
  const whyRent = asString(row.whyRent);
  const howToRent = asString(row.howToRent);
  if (!description && features.length === 0 && !whyRent && !howToRent) return undefined;
  return {
    ...(description ? { description } : {}),
    ...(features.length > 0 ? { features } : {}),
    ...(whyRent ? { whyRent } : {}),
    ...(howToRent ? { howToRent } : {}),
  };
}
