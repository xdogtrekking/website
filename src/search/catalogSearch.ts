import MiniSearch from "minisearch";
import type { CatalogProductRow } from "@/products/catalogJsonTypes";
import { withBasePath } from "@/config/site";

export type { CatalogProductRow };

let catalogLoad: Promise<CatalogProductRow[]> | null = null;
let searchIndex: MiniSearch<CatalogProductRow> | null = null;

function rowText(row: CatalogProductRow): string {
  return [row.name, row.brand ?? "", ...row.categories, ...row.tags].join(" ");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function asRows(value: unknown): CatalogProductRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is CatalogProductRow => {
    if (!row || typeof row !== "object") return false;
    const item = row as CatalogProductRow;
    return item.type === "product" && typeof item.name === "string" && typeof item.pageSlug === "string";
  });
}

/** One in-memory fetch of the baked catalog. Starts on first call; does not block render. */
export function loadSearchCatalog(): Promise<CatalogProductRow[]> {
  if (!catalogLoad) {
    catalogLoad = fetch(withBasePath("/catalog.json"))
      .then(async (response) => {
        if (!response.ok) throw new Error(`catalog.json ${response.status}`);
        return asRows(await response.json());
      })
      .catch(() => []);
  }
  return catalogLoad;
}

function getIndex(rows: CatalogProductRow[]): MiniSearch<CatalogProductRow> {
  if (!searchIndex) {
    searchIndex = new MiniSearch({
      fields: ["name", "brand", "categories", "tags"],
      storeFields: ["name", "pageSlug", "ogImageUrl", "brand", "dayPrices", "categories", "tags", "collections"],
      idField: "pageSlug",
      extractField: (row, field) => {
        const value = row[field as keyof CatalogProductRow];
        if (Array.isArray(value)) return value.join(" ");
        return typeof value === "string" ? value : "";
      },
    });
    searchIndex.addAll(rows);
  }
  return searchIndex;
}

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function textMatches(row: CatalogProductRow, query: string): boolean {
  const text = rowText(row);
  if (new RegExp(escapeRegex(query), "i").test(text)) return true;
  const needle = compact(query);
  return needle.length > 0 && compact(text).includes(needle);
}

export function searchCatalog(rows: CatalogProductRow[], query: string): CatalogProductRow[] {
  const trimmed = query.trim();
  if (!trimmed) return rows;
  const hits = getIndex(rows).search(trimmed, { prefix: true, combineWith: "AND" });
  const bySlug = new Map(rows.map((row) => [row.pageSlug, row]));
  const ordered: CatalogProductRow[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    const row = bySlug.get(String(hit.id));
    if (!row || seen.has(row.pageSlug)) continue;
    seen.add(row.pageSlug);
    ordered.push(row);
  }
  for (const row of rows) {
    if (seen.has(row.pageSlug) || !textMatches(row, trimmed)) continue;
    seen.add(row.pageSlug);
    ordered.push(row);
  }
  return ordered;
}

export function searchCatalogInCategory(rows: CatalogProductRow[], categoryName: string, query: string): CatalogProductRow[] {
  const inCategory = rows.filter((row) => row.categories.includes(categoryName));
  const trimmed = query.trim();
  if (!trimmed) return inCategory;
  return inCategory.filter((row) => textMatches(row, trimmed));
}
