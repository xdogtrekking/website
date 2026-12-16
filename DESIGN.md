# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/DESIGN.md)**  
(docs commit [`e73f6842ddbabbcb489a9e2ae4ec466830de1840`](https://github.com/xdogtrekking/docs/commit/e73f6842ddbabbcb489a9e2ae4ec466830de1840))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/DESIGN.md#responsiveness)** section and the docs **Extraction-first — ABSOLUTE / ZERO TOLERANCE** rule: every value must be backed by the extraction or marked `UNVERIFIED` (and UNVERIFIED values are not treated as decided). “Square” means 1:1 aspect, not 0 radius.

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/e73f6842ddbabbcb489a9e2ae4ec466830de1840/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. CSS `:root` variables in `src/app/globals.css` remain local so the static GitHub Pages build works without private-repo access; keep them aligned with the canonical file — do not invent values here.
