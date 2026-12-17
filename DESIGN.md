# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/DESIGN.md)**  
(docs commit [`5ba277079a9dfc67a746a58c08a374d9f652c2e7`](https://github.com/xdogtrekking/docs/commit/5ba277079a9dfc67a746a58c08a374d9f652c2e7))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/DESIGN.md#responsiveness)** section and the docs **Extraction-first — ABSOLUTE / ZERO TOLERANCE** rule: every value must be backed by the extraction or marked `UNVERIFIED` (and UNVERIFIED values are not treated as decided). “Square” means 1:1 aspect, not 0 radius.

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit.

**Shared CSS:** docs [`design/common.css`](https://github.com/xdogtrekking/docs/blob/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/common.css) is fetched at **build time** from pinned docs commit [`5ba277079a9dfc67a746a58c08a374d9f652c2e7`](https://github.com/xdogtrekking/docs/commit/5ba277079a9dfc67a746a58c08a374d9f652c2e7) (see docs `design/README.md`). Requires repo secret `DOCS_READ_TOKEN` (Contents: Read on `xdogtrekking/docs` only). The generated file is `src/styles/xdog-common.css` (gitignored) and is bundled into the Pages export — never loaded from the private docs repo at runtime. `src/app/globals.css` imports that generated file and keeps only website-specific layers (stacking z-index, `.container` alias, link/reset tweaks).
