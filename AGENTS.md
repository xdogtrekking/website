# AGENTS.md

Guidance for AI coding agents working in the XDog Trekking **website** repo (`xdogtrekking/website`). Planning docs live in `xdogtrekking/docs` (`plan.md`, `BUILD_CHECKLIST.md`). Read the relevant plan section before building a feature.

## Project facts (from docs/plan.md)

- Data in Firestore; sign-in with Firebase Auth (phone OTP); hosted on GitHub Pages. The website and admin are separate repos.
- Product search is a browser-side `catalog.json` filtered with MiniSearch.
- Order statuses: confirmed, delivered, returned, cancelled, refunded.
- Do not add other backends or databases. Check `docs/plan.md` "Agreed decisions" before proposing a stack change.

## Design: hard rule

This repo makes NO local design decisions. Every design decision (colours, tokens, typography, spacing, radius, shadows, motion, breakpoints, responsiveness rules and component styling conventions) lives only in xdogtrekking/docs → design/. This repo may only reference and consume those decisions; it never authors or overrides them. If you hit a design gap or ambiguity, flag it and propose an addition to the docs canonical files instead of deciding locally.

## Design system: load order

Load these in this exact sequence. When two layers conflict, the later one wins — except that **layer 3 is the only place design tokens and rules are authored**, and layer 4 is reference-only (no overrides).

1. Anthropic `frontend-design` skill at `.cursor/skills/frontend-design/`.
2. Vercel web design guidelines at `.cursor/skills/web-design-guidelines/` and React best practices at `.cursor/skills/react-best-practices/`.
3. **DESIGN** = **xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/DESIGN.md)** — **single source of truth** for all design tokens, style, and responsiveness (including the [## Responsiveness](https://github.com/xdogtrekking/docs/blob/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/DESIGN.md#responsiveness) section). Docs commit [`8d07c576cac4b960d6172e7cf90b5599514e8e3d`](https://github.com/xdogtrekking/docs/commit/8d07c576cac4b960d6172e7cf90b5599514e8e3d). Root `DESIGN.md` in this repo is a pointer only. Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/8d07c576cac4b960d6172e7cf90b5599514e8e3d/design/dembrandt); re-run Dembrandt from docs, never recreate drafts here. Dembrandt MCP remains in `.mcp.json`; `dembrandt` stays a `devDependency`.
4. `.cursor/rules/design-theme.mdc`: loaded last, **reference-only** — no local overrides; points at docs `design/`.

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. Consume shared tokens via CSS variables in `src/app/globals.css` (keep the Pages build self-contained; do not invent values).

## Conventions

- Do not hardcode prices, contact details or catalog data in pages; read them from config or Firestore.
- Do not hardcode colours, radii, shadows, breakpoints or motion; use CSS variables aligned with docs `design/DESIGN.md`.
