import { asString, asStringArray, queryPublishedFirestoreDocuments } from "@/lib/firestoreRest";
import { dayPricesFrom } from "./dayPrices";
import type { CatalogOneDayPrice, CatalogProductRow } from "./catalogJsonTypes";

export type { CatalogOneDayPrice, CatalogProductRow };

const ROW_KEYS = new Set([
  "type",
  "name",
  "pageSlug",
  "ogImageUrl",
  "brand",
  "dayPrices",
  "categories",
  "tags",
  "collections",
]);

function namesFromIds(ids: string[], byId: Map<string, string>): string[] {
  const names: string[] = [];
  for (const id of ids) {
    const name = byId.get(id);
    if (name) names.push(name);
  }
  return names;
}

/** 0 or 1 display name from scalar `products.tagId`. Does not read `tagIds`. */
function tagNamesFromId(tagId: string, tags: Map<string, string>): string[] {
  if (!tagId) return [];
  const name = tags.get(tagId);
  return name ? [name] : [];
}

function nameMap(documents: { id: string; data: Record<string, unknown> }[]): Map<string, string> {
  const byId = new Map<string, string>();
  for (const doc of documents) {
    const name = asString(doc.data.name);
    if (doc.id && name) byId.set(doc.id, name);
  }
  return byId;
}

function oneDayPrice(value: unknown): CatalogOneDayPrice | undefined {
  const row = dayPricesFrom(value).find((item) => item.days === 1);
  if (!row) return undefined;
  return row.discountedPrice == null
    ? { days: 1, price: row.price }
    : { days: 1, price: row.price, discountedPrice: row.discountedPrice };
}

function membershipIds(data: Record<string, unknown>, listKey: string, singleKey: string): string[] {
  const fromList = asStringArray(data[listKey]);
  const single = asString(data[singleKey]);
  if (!single) return fromList;
  return fromList.includes(single) ? fromList : [...fromList, single];
}

export function catalogRowFromPublishedProduct(
  data: Record<string, unknown>,
  categories: Map<string, string>,
  tags: Map<string, string>,
  collections: Map<string, string>,
): CatalogProductRow | null {
  const name = asString(data.name);
  const pageSlug = asString(data.pageSlug) || asString(data.slug);
  if (!name || !pageSlug) return null;

  const row: CatalogProductRow = {
    type: "product",
    name,
    pageSlug,
    categories: namesFromIds(membershipIds(data, "categoryIds", "categoryId"), categories),
    tags: tagNamesFromId(asString(data.tagId), tags),
    collections: namesFromIds(membershipIds(data, "collectionIds", "collectionId"), collections),
  };

  const ogImageUrl = asString(data.ogImageUrl);
  if (ogImageUrl) row.ogImageUrl = ogImageUrl;
  const brand = asString(data.brand);
  if (brand) row.brand = brand;
  const day = oneDayPrice(data.dayPrices);
  if (day) row.dayPrices = [day];
  return row;
}

function assertHumanReadableRow(row: CatalogProductRow): void {
  for (const key of Object.keys(row)) {
    if (!ROW_KEYS.has(key)) throw new Error(`catalog.json row has forbidden key ${key}`);
  }
}

/** Published products only. Taxonomy ids become display names. No Firestore ids in the file. */
export async function buildCatalogProductRows(): Promise<CatalogProductRow[]> {
  const [categoryRead, tagRead, collectionRead] = await Promise.all([
    queryPublishedFirestoreDocuments("categories", "Category"),
    queryPublishedFirestoreDocuments("tags", "Tag"),
    queryPublishedFirestoreDocuments("collections", "Collection"),
  ]);
  const productRead = await queryPublishedFirestoreDocuments("products", "Product");
  const categories = nameMap(categoryRead.documents);
  const tags = nameMap(tagRead.documents);
  const collections = nameMap(collectionRead.documents);
  const rows: CatalogProductRow[] = [];
  for (const doc of productRead.documents) {
    const row = catalogRowFromPublishedProduct(doc.data, categories, tags, collections);
    if (!row) continue;
    assertHumanReadableRow(row);
    rows.push(row);
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}
