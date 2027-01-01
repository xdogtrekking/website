# AGENTS.md — xdogtrekking/website

Guidance for AI agents in `xdogtrekking/website` (Next.js static export, GitHub Pages).
Planning docs live in private `xdogtrekking/docs` (`plan.md`, `BUILD_CHECKLIST.md`). Read the relevant section before building.

## Architecture & Stack
- **Data & Auth:** Firestore + Firebase Auth (phone OTP). Separate repo from `admin`.
- **Search:** Lazy-loads build-time `catalog.json` (published products, names not IDs, no `seo` fields), filtered browser-side with MiniSearch (`name`, `brand`, `category`, `tag`).
- **Order statuses:** `confirmed`, `delivered`, `returned`, `cancelled`, `refunded`.
- Do not add other backends/databases; check `docs/plan.md` ("Agreed decisions") first.

## Design (docs is strictly authoritative)
All design decisions, tokens, typography, spacing, radii, shadows, motion, and breakpoints live **only** in `xdogtrekking/docs/design/` (pinned at commit `5ba277079a9dfc67a746a58c08a374d9f652c2e7`):
- `design/DESIGN.md` — single source of truth, responsiveness (375px phone floor), **Extraction-first** rule (values must cite `design/dembrandt/` or be marked `UNVERIFIED, proposed, pending Avinash's confirmation`).
- `design/common.css` — fetched at build/dev (`npm run fetch:common-css`, CI uses `DOCS_READ_TOKEN`) into gitignored `src/styles/xdog-common.css`, imported by `src/app/globals.css`. Do not commit stale copies or redefine `:root` tokens locally.
- `design/style.md` — component construction notes (update in the same change as component improvements) and shimmer/loading pattern.

**Load order:**
1. `.cursor/skills/frontend-design/`
2. `.cursor/skills/web-design-guidelines/` & `.cursor/skills/react-best-practices/`
3. `xdogtrekking/docs/design/DESIGN.md` (canonical source of truth)
4. `.cursor/rules/design-theme.mdc` (pointer only, no overrides)

Use CSS variables aligned with `docs/design/DESIGN.md` (e.g., `--radius-card: 20px`). Interpret verbal design terms literally (e.g., "square" = 1:1 aspect ratio, not 0 radius). Flag design gaps for `docs` rather than deciding locally.

## Conventions
- **Feature modules (mandatory, no approval needed):** Organize new components/code by feature or domain; keep shared utils separate and exports clean.
- **No hardcoding:** Read prices, contact details, and catalog data from config or Firestore; no hardcoded colours, radii, shadows, breakpoints, or motion.
- **Brand mark:** Header and footer use `BrandMark` (Glacier Teal ring and dots, Deep Slate monogram). The tab icon is `favicon.svg` (same as admin). Apple touch and PWA 192/512 stay in their own tags/manifest, circular with a transparent square (`npm run generate:icons`). `theme-color` is white. Landing, category, and tag share cards use `/brand/xdog-og.jpg` (1200×630 JPEG).
- **No loading sentences:** Render chrome immediately; show a shimmer in the slot while data loads.
- **Account routes:** `/login` (phone OTP) → `/profile` (name, address, pin, alt phone, optional email/photo, KYC). Signed-in rail: Profile, Cart (`/cart/`), Bookings (`/bookings/`; `/orders/` redirects there), Settings (sign out). Horizontal row on phone; column from `744px`.
- *(For detailed screen-by-screen UX specs, check `xdogtrekking/docs/plan.md`.)*
