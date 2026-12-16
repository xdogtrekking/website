# DESIGN.md — pointer only

**This file holds no design content.**

The single source of truth for all design tokens, style, responsiveness, and component conventions is:

**xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/DESIGN.md)**  
(docs commit [`8d07c576cac4b960d6172e7cf90b5599514e8e3d`](https://github.com/xdogtrekking/docs/commit/8d07c576cac4b960d6172e7cf90b5599514e8e3d))

Including the **[## Responsiveness](https://github.com/xdogtrekking/docs/blob/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/DESIGN.md#responsiveness)** section (breakpoint tokens, device mapping, cards/search/nav per breakpoint).

Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/dembrandt) (see also this repo’s `design/dembrandt/README.md` pointer).

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. CSS `:root` variables in `src/app/globals.css` remain local so the static GitHub Pages build works without private-repo access; keep them aligned with the canonical file — do not invent values here.
