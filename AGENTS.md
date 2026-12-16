# AGENTS.md

Guidance for AI coding agents working in the XDog Trekking **website** repo (`xdogtrekking/website`). Planning docs live in `xdogtrekking/docs` (`plan.md`, `BUILD_CHECKLIST.md`). Read the relevant plan section before building a feature.

## Project facts (from docs/plan.md)

- Data in Firestore; sign-in with Firebase Auth (phone OTP); hosted on GitHub Pages. The website and admin are separate repos.
- Product search is a browser-side `catalog.json` filtered with MiniSearch.
- Order statuses: confirmed, delivered, returned, cancelled, refunded.
- Do not add other backends or databases. Check `docs/plan.md` "Agreed decisions" before proposing a stack change.

## Design system: load order

Load these in this exact sequence. When two layers conflict, the later one wins.

1. Anthropic `frontend-design` skill at `.cursor/skills/frontend-design/`.
2. Vercel skills at `.cursor/skills/web-design-guidelines/` and `.cursor/skills/react-best-practices/`.
3. `DESIGN.md` at the repo root — **single source of truth** for colours, type, spacing, radius, shadow and motion. Dembrandt is the extraction layer: raw drafts live under `design/dembrandt/` (reference only). Refresh with `npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg`, then trim and merge into root `DESIGN.md`; never overwrite root with raw output. Dembrandt MCP is wired in `.mcp.json` (`npx -y dembrandt mcp`) for live refreshes. `dembrandt` is also a package `devDependency`.
4. `.cursor/rules/design-theme.mdc`: Avinash's custom rules, loaded last as the final override.

## Visual theme: Airbnb

The storefront theme is **Airbnb-style**: sticky white header with a light bottom border, centred pill-shaped segmented search bar with small labels above each value, outlined pill Login/account, large rounded photo-first cards with a soft low-contrast shadow, horizontally scrolling icon-led category pills, pill chips/filters, generous whitespace, bottom-sheet filters and a slide-in drawer on mobile.

- All colours, radii, shadows, type sizes, spacing and motion come from root `DESIGN.md`. Define them once as CSS variables (`:root`) and reuse them; never hardcode values in components.
- Palette values in `DESIGN.md` are **provisional Airbnb extraction** until XDog chooses brand colours. Do not invent a second accent; do not reintroduce Cleartrip / Global Air Travels colours.
- System font stack for implementation until a brand font is picked (Airbnb Cereal VF is observed on the source site only — do not hotlink it).
- Website: generous whitespace. Admin (separate repo): same tokens, denser spacing and tables.
- Mobile first. Check at 360px.

## Conventions

- Do not hardcode prices, contact details or catalog data in pages; read them from config or Firestore.
- Keep `DESIGN.md` and `.cursor/rules/design-theme.mdc` in sync when the theme changes; update `docs/plan.md` too.
