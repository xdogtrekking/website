# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/bf4a0a5717d58bd5268445d96bb638b72b116327/design/DESIGN.md)**  
(docs commit [`bf4a0a5717d58bd5268445d96bb638b72b116327`](https://github.com/xdogtrekking/docs/commit/bf4a0a5717d58bd5268445d96bb638b72b116327))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/bf4a0a5717d58bd5268445d96bb638b72b116327/design/DESIGN.md#responsiveness)** section (breakpoint tokens, device mapping, cards/search/nav per breakpoint).

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/bf4a0a5717d58bd5268445d96bb638b72b116327/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. CSS `:root` variables in `src/app/globals.css` remain local so the static GitHub Pages build works without private-repo access; keep them aligned with the canonical file — do not invent values here.
