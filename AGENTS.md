# AGENTS.md

Guidance for AI coding agents working in the XDog Trekking **website** repo (`xdogtrekking/website`). Planning docs live in `xdogtrekking/docs` (`plan.md`, `BUILD_CHECKLIST.md`). Read the relevant plan section before building a feature.

## Project facts (from docs/plan.md)

- Data in Firestore; sign-in with Firebase Auth (phone OTP); hosted on GitHub Pages. The website and admin are separate repos.
- Product search lazy-loads build-time `catalog.json` (published Firestore products, names not ids, no `seo` fields) and filters it in the browser with MiniSearch on name, brand, category, and tag. Category pages filter that file by category name, then regex-search those same fields.
- Order statuses: confirmed, delivered, returned, cancelled, refunded.
- Do not add other backends or databases. Check `docs/plan.md` "Agreed decisions" before proposing a stack change.

## Design: hard rule

This repo makes NO local design decisions. Every design decision (colours, tokens, typography, spacing, radius, shadows, motion, breakpoints, responsiveness rules and component styling conventions) lives only in xdogtrekking/docs → design/. This repo may only reference and consume those decisions; it never authors or overrides them. If you hit a design gap or ambiguity, flag it and propose an addition to the docs canonical files instead of deciding locally. Component construction notes live in docs `design/style.md`; update that file in the same change as any component improvement.

**Extraction-first — ABSOLUTE / ZERO TOLERANCE (docs):** Every design value must be backed by docs `design/dembrandt/` (`airbnb.raw.json` / `airbnb.tokens.json`) with a citation, or marked `UNVERIFIED, proposed, pending Avinash's confirmation`. UNVERIFIED values are working placeholders only — never treat them as decided. Do not invent or override extracted values. Interpret verbal instructions literally — e.g. “square” means **1:1 aspect ratio**, not 0 radius. Product cards and PDP media use `--radius-card: 20px` (extraction: 20px / 116 hits on img). Phone floor is **375px**.

## Design system: load order

Load these in this exact sequence. When two layers conflict, the later one wins — except that **layer 3 is the only place design tokens and rules are authored**, and layer 4 is reference-only (no overrides).

1. Anthropic `frontend-design` skill at `.cursor/skills/frontend-design/`.
2. Vercel web design guidelines at `.cursor/skills/web-design-guidelines/` and React best practices at `.cursor/skills/react-best-practices/`.
3. **DESIGN** = **xdogtrekking/docs → [`design/DESIGN.md`](https://github.com/xdogtrekking/docs/blob/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/DESIGN.md)** — **single source of truth** for all design tokens, style, and responsiveness (including the [## Responsiveness](https://github.com/xdogtrekking/docs/blob/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/DESIGN.md#responsiveness) section and Extraction-first zero tolerance). Docs commit [`5ba277079a9dfc67a746a58c08a374d9f652c2e7`](https://github.com/xdogtrekking/docs/commit/5ba277079a9dfc67a746a58c08a374d9f652c2e7). Root `DESIGN.md` in this repo is a pointer only. Dembrandt drafts: docs [`design/dembrandt/`](https://github.com/xdogtrekking/docs/tree/5ba277079a9dfc67a746a58c08a374d9f652c2e7/design/dembrandt); re-run Dembrandt from docs, never recreate drafts here. Dembrandt MCP remains in `.mcp.json`; `dembrandt` stays a `devDependency`.
4. `.cursor/rules/design-theme.mdc`: loaded last, **reference-only** — no local overrides; points at docs `design/`.

Any token or responsiveness change is made in **docs first**, then applied here. This repo must stay in sync with docs on every commit. Consume shared tokens from docs `design/common.css` via the build-time fetch (`npm run fetch:common-css` → gitignored `src/styles/xdog-common.css`, imported from `src/app/globals.css`). Pin docs commit `5ba277079a9dfc67a746a58c08a374d9f652c2e7` until intentionally re-pinned. CI needs `DOCS_READ_TOKEN`. Do not invent values or commit a stale copy of `common.css` as a second source of truth.

## Standing practice: feature modules

**Mandatory. No user approval needed.** New components, utilities, and shared code in this customer website are organized automatically into proper modules and folder structure by feature or domain. Shared utils stay separate from those feature modules. Exports stay clean. The same practice applies on the admin dashboard.

## Conventions

- Do not hardcode prices, contact details or catalog data in pages; read them from config or Firestore.
- Organize new components, utilities, and shared code into feature or domain modules automatically. Keep shared utils separate. Keep exports clean. Do not wait for approval.
- `/login` is phone OTP. After the code is verified the site opens `/profile`, where that customer saves or updates full name, delivery address, map pin, alternate phone, and optional email. A new profile also uploads KYC documents. The mobile stays read-only. `/profile` can also save an optional photo on `customers.photo`. After Delivery Address the profile always shows that full name and delivery address are the billing name and billing address on order invoices. There is no show or hide control for that note. On `/forms/new-customer`, a phone that already has a customer still stops on the customer id, and temporarily also shows Open WhatsApp with the same order message. Signed-in pages share a rail of Profile, Cart, Bookings, and Settings. Profile, Cart, Bookings, and Settings each have an icon and a label. Bookings is `/bookings/` and lists that customer's Firestore bookings with `type`, status, dates, and the unblended amount split. The old `/orders/` path stays in the export and sends the browser to `/bookings/`. Cart shows the same Glacier Teal accent dot as an unfinished profile only after the stored cart lines are read and the cart is not empty. The dot stays off while that read is still pending, and off when the cart is empty. `/cart/` keeps the rail and the Cart title on the first paint and shimmers the result slot until the lines are read, the same way Bookings and Settings shimmer until auth is ready. On a phone the rail is a full-width row with the tabs spaced evenly. From 744px it is a column beside the page. Settings is where that customer signs out. A Glacier Teal dot stays at the top-right corner of the header account circle and the Profile tab until full name, delivery address, map pin, one KYC document, and alternate phone are saved. The dot is on those containers, not on the user glyph. After sign-in the header account control is that icon only. The word Profile stays in the menu drawer. A value still coming from a request is a shimmer in that slot. There is no visible loading sentence. The pattern is in docs `design/style.md` under Waiting for data.
- Do not hardcode colours, radii, shadows, breakpoints or motion; use CSS variables aligned with docs `design/DESIGN.md`.
