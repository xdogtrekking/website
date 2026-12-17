#!/usr/bin/env node
/**
 * Fetch design/common.css from a pinned xdogtrekking/docs commit at build time.
 * Writes src/styles/xdog-common.css for the bundler (gitignored — not a SoT).
 *
 * Auth: DOCS_READ_TOKEN (Contents: Read on xdogtrekking/docs only).
 * Optional local fallback: DOCS_LOCAL_PATH or sibling /agent/repos/docs checkout
 * at the pinned commit (for agent/dev machines that already have docs mounted).
 *
 * Pin: DOCS_COMMIT (default below). Re-pin when intentionally adopting a newer docs design.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const outPath = join(root, "src", "styles", "xdog-common.css");
const DOCS_COMMIT =
  process.env.DOCS_COMMIT?.trim() || "5ba277079a9dfc67a746a58c08a374d9f652c2e7";
const REL_PATH = "design/common.css";

function fail(message) {
  console.error(`[fetch-docs-common-css] ${message}`);
  process.exit(1);
}

function writeCss(css, source) {
  if (!css.includes("--color-accent") || !css.includes(":root")) {
    fail(`Fetched content from ${source} does not look like design/common.css`);
  }
  mkdirSync(dirname(outPath), { recursive: true });
  const banner = `/* GENERATED — do not edit or commit as source of truth.\n * Pinned docs commit: ${DOCS_COMMIT}\n * Path: ${REL_PATH}\n * Source: ${source}\n * Re-run: npm run fetch:common-css\n */\n\n`;
  writeFileSync(outPath, banner + css.replace(/\r\n/g, "\n"), "utf8");
  console.log(`[fetch-docs-common-css] Wrote ${outPath} from ${source} @ ${DOCS_COMMIT}`);
}

async function fetchViaGithubApi(token) {
  const url = `https://api.github.com/repos/xdogtrekking/docs/contents/${REL_PATH}?ref=${DOCS_COMMIT}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.raw",
      "User-Agent": "xdogtrekking-website-build",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!response.ok) {
    const body = await response.text();
    fail(
      `GitHub Contents API ${response.status} for ${REL_PATH}@${DOCS_COMMIT}: ${body.slice(0, 400)}`,
    );
  }
  return response.text();
}

function fetchViaLocalGit(repoPath) {
  const workingPath = join(repoPath, REL_PATH);
  if (existsSync(workingPath)) {
    return { css: readFileSync(workingPath, "utf8"), source: `working-tree:${repoPath}` };
  }
  try {
    return {
      css: execFileSync("git", ["-C", repoPath, "show", `${DOCS_COMMIT}:${REL_PATH}`], {
        encoding: "utf8",
        maxBuffer: 2 * 1024 * 1024,
      }),
      source: `local:${repoPath}@${DOCS_COMMIT}`,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`Local git show failed in ${repoPath} for ${DOCS_COMMIT}:${REL_PATH}: ${detail}`);
  }
}

function looksLikeDocsRepo(path) {
  return existsSync(join(path, ".git")) || existsSync(join(path, "design", "common.css"));
}

function resolveLocalDocsPath() {
  if (process.env.DOCS_LOCAL_PATH?.trim()) {
    const configured = resolve(process.env.DOCS_LOCAL_PATH.trim());
    return looksLikeDocsRepo(configured) ? configured : null;
  }
  const sibling = resolve(root, "../docs");
  const agentMount = "/agent/repos/docs";
  if (looksLikeDocsRepo(agentMount)) return agentMount;
  if (looksLikeDocsRepo(sibling)) return sibling;
  return null;
}

const token = process.env.DOCS_READ_TOKEN?.trim();

if (token) {
  const css = await fetchViaGithubApi(token);
  writeCss(css, "github-api+DOCS_READ_TOKEN");
  process.exit(0);
}

const localPath = resolveLocalDocsPath();
if (localPath) {
  console.warn(
    `[fetch-docs-common-css] DOCS_READ_TOKEN unset; using local docs checkout at ${localPath}`,
  );
  const local = fetchViaLocalGit(localPath);
  writeCss(local.css, local.source);
  process.exit(0);
}

fail(
  [
    "DOCS_READ_TOKEN is missing and no local docs checkout was found.",
    "Add a GitHub secret DOCS_READ_TOKEN (Contents: Read on xdogtrekking/docs only),",
    "or set DOCS_LOCAL_PATH to a docs clone that contains the pinned commit.",
    `Pinned commit: ${DOCS_COMMIT}`,
  ].join(" "),
);
