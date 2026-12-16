# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/DESIGN.md)**  
(docs commit [`e73f6842ddbabbcb489a9e2ae4ec466830de1840`](https://github.com/xdogtrekking/docs/commit/e73f6842ddbabbcb489a9e2ae4ec466830de1840))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/DESIGN.md#responsiveness)** section and the docs **Extraction-first — ABSOLUTE / ZERO TOLERANCE** rule: every value must be backed by the extraction or marked `UNVERIFIED` (and UNVERIFIED values are not treated as decided). “Square” means 1:1 aspect, not 0 radius.

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit.

**Shared CSS:** docs [`design/common.css`](https://github.com/xdogtrekking/docs/blob/b89a260d307a71ebf0c488668c683c716405d931/design/common.css) is fetched at **build time** from pinned docs commit [`b89a260d307a71ebf0c488668c683c716405d931`](https://github.com/xdogtrekking/docs/commit/b89a260d307a71ebf0c488668c683c716405d931) (see docs `design/README.md`). Requires repo secret `DOCS_READ_TOKEN` (Contents: Read on `xdogtrekking/docs` only). The generated file is `src/styles/xdog-common.css` (gitignored) and is bundled into the Pages export — never loaded from the private docs repo at runtime. `src/app/globals.css` imports that generated file and keeps only website-specific layers (stacking z-index, `.container` alias, link/reset tweaks).
