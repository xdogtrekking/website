# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/38dd028f3d4e39449da91cf0ec37ef96e2898765/design/DESIGN.md)**  
(docs commit [`38dd028f3d4e39449da91cf0ec37ef96e2898765`](https://github.com/xdogtrekking/docs/commit/38dd028f3d4e39449da91cf0ec37ef96e2898765))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/38dd028f3d4e39449da91cf0ec37ef96e2898765/design/DESIGN.md#responsiveness)** section (breakpoint tokens, device mapping, cards/search/nav per breakpoint).

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/38dd028f3d4e39449da91cf0ec37ef96e2898765/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. CSS `:root` variables in `src/app/globals.css` remain local so the static GitHub Pages build works without private-repo access; keep them aligned with the canonical file — do not invent values here.
