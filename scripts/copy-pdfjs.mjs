import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("pdfjs-dist/package.json"));
const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "pdfjs");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(pkgDir, "build", "pdf.worker.min.mjs"), join(outDir, "pdf.worker.min.js"));
cpSync(join(pkgDir, "standard_fonts"), join(outDir, "standard_fonts"), { recursive: true });
cpSync(join(pkgDir, "cmaps"), join(outDir, "cmaps"), { recursive: true });
