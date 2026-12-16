# Dembrandt drafts — pointer only

Canonical Dembrandt extraction files live in the private **xdogtrekking/docs** repo, not here.

| Canonical path (docs) | Role |
|---|---|
| `design/dembrandt/airbnb.DESIGN.md` | Raw Dembrandt `--design-md` draft |
| `design/dembrandt/airbnb.tokens.json` | W3C Design Tokens (DTCG), including curated breakpoints |
| `design/dembrandt/airbnb.raw.json` | Full `--save-output` extraction (stable filename) |

Pinned docs commit: [`e73f6842ddbabbcb489a9e2ae4ec466830de1840`](https://github.com/xdogtrekking/docs/commit/e73f6842ddbabbcb489a9e2ae4ec466830de1840)

Trimmed design system (tokens, components, motion, responsiveness, Extraction-first (ABSOLUTE / ZERO TOLERANCE)): [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/DESIGN.md) in the same docs commit. Folder overview: [`design/README.md`](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/README.md).

**Do not recreate** `airbnb.DESIGN.md`, `airbnb.tokens.json`, or `airbnb.raw.json` in this website repo.

**Re-run Dembrandt only from the docs repo** (see docs `design/README.md`):

```bash
npx dembrandt@0.48.0 https://www.airbnb.com --design-md --save-output --dtcg
```

Then update the stable `design/dembrandt/airbnb.*` names in docs and merge useful changes into docs `design/DESIGN.md` using the Extraction-first (ABSOLUTE / ZERO TOLERANCE) rule. Values without an extraction citation must stay marked UNVERIFIED and must not be treated as decided. Never paste raw Dembrandt output over the trimmed DESIGN.md. The Dembrandt MCP in this repo’s `.mcp.json` is for tooling convenience only; write extractions into docs, not here.
