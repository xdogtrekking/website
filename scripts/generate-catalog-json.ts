import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildCatalogProductRows } from "../src/products/catalogJson";

async function main() {
  const outPath = join(process.cwd(), "public", "catalog.json");
  mkdirSync(dirname(outPath), { recursive: true });
  const rows = await buildCatalogProductRows();
  writeFileSync(outPath, `${JSON.stringify(rows)}\n`, "utf8");
  console.log(`[generate-catalog-json] Wrote ${rows.length} product rows to ${outPath}`);
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
