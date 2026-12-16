# DESIGN.md: XDog Trekking website

Theme: **Airbnb** (provisional palette and metrics from Dembrandt extraction of https://www.airbnb.com). Regenerate drafts with:

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg
```

Save raw drafts under `design/dembrandt/` (`airbnb.DESIGN.md`, `airbnb.tokens.json`, `airbnb.raw.json`). Trim and merge into this file. Do not overwrite this file with raw Dembrandt output. This document is the single source of truth for tokens used by the website and admin (admin is the denser variant: tighter spacing, tables over cards, same tokens).

Layer 3 in the design stack (after the Anthropic frontend-design skill and the Vercel web-design and React skills). Avinash's override rules in `.cursor/rules/design-theme.mdc` come last and win on conflict.

**Website.** Customer-facing storefront: image-led, card-based, mobile first, generous whitespace.

**Admin.** Same tokens; denser internal tool (smaller type rhythm, tighter spacing, tables over photo cards).

## Look and feel

Airbnb-style storefront (product patterns retained for XDog):

- Sticky white header with a light bottom border; logo left, text nav, outlined pill Login/account on the right; mobile uses a slide-in drawer.
- Centred pill-shaped segmented search bar with small labels above each value (stacked on narrow screens).
- Large rounded photo-first cards with a soft low-contrast shadow (not a hard border-led look).
- Horizontally scrolling icon-led category pills.
- Pill chips and filters; bottom-sheet filters on mobile.
- Observed source face on Airbnb is **Airbnb Cereal VF**; until XDog licenses or picks a brand font, implement with the system stack below (do not hotlink Airbnb font URLs in the product).

## Colors

XDog brand colours are **undecided**. Values below are **provisional**, taken from the Airbnb Dembrandt extraction (`dembrandt@0.48.0`, 16 Dec 2026). Marked provisional so they can be swapped for XDog brand colours later without renaming tokens. Do not invent a second XDog accent; do not reintroduce Cleartrip / Global Air Travels oranges or navies.

| Token | Value (provisional) | Airbnb source | Use |
|---|---|---|---|
| `--color-primary` | `#FF385C` | `--palette-bg-primary-core` / `--palette-rausch` | primary CTA, key highlights |
| `--color-primary-hover` | `#DA1249` | `--palette-rausch700` / `--palette-bg-tertiary-core` | CTA hover |
| `--color-focus` | `#222222` | `--palette-border-primary` / text | focus border, active ring pairing |
| `--color-focus-tint` | `#F7F7F7` | `--palette-grey100` | focus ring fill, subtle hover tint |
| `--bg-main` | `#F7F7F7` | `--palette-grey100` | page/section background (body itself is white) |
| `--bg-card` | `#FFFFFF` | surface / background | cards, header, inputs, modals, sheets |
| `--text-dark` | `#222222` | `--palette-text-primary` | headings, values |
| `--text-gray` | `#6C6C6C` | `--palette-text-secondary` | body, labels, nav |
| `--text-muted` | `#C1C1C1` | palette neutral / `--palette-text-secondary-inverse` | placeholders |
| `--border-color` | `#EBEBEB` | `--palette-bg-divider` / `--palette-grey300` | default 1px borders, header bottom rule |
| `--border-focus` | `#222222` | same as `--color-focus` | focused input / search border |
| `--border-hover` | `#DDDDDD` | observed border / hover | hover on cards, inputs, pills |
| `--success-green` | `#12A139` | `--palette-green600` | success |
| `--success-green-light` | `#E6F6E9` | `--palette-bg-discount` | success wash |
| `--error-red` | `#D7251C` | `--palette-red700` | errors |
| `--error-red-light` | `#FFE6E2` | `--palette-bg-dataviz-progress-red` | error wash |
| `--selected-fill` | `#F7F7F7` | `--palette-grey100` | selected card or active chip |

Also observed (reference, not required tokens): logo/brand pink `#FF385C`, light rausch wash `#FFF5F6`, link blue `#0D4DAA`. Prefer one primary (`--color-primary`); do not make the link blue a second product accent.

## Typography

- **Observed on Airbnb:** Airbnb Cereal VF at 11–28px; weights 500 / 600 / 700; common sizes 12, 14, 16, 20, 21, 22, 28.
- **Implement with (until a brand font is chosen):** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`. Body line-height ~1.5, antialiased. Do not ship Airbnb Cereal font files or hotlink muscache font URLs.
- Rem scale aligned to extraction: 0.6875 (11), 0.75 (12), 0.8125 (13), 0.875 (14), 1 (16), 1.25 (20), 1.3125 (21), 1.375 (22), 1.75 (28). Most UI text is 0.875–1. Most page titles 1.375–1.75.
- Weights: 400 (body, placeholders), 500–600 (nav, chips, values), 600–700 (buttons, titles).
- Mini-label (search field label): small, medium/semibold, colour `--text-gray`.
- Input value: ~1rem, medium/semibold, `--text-dark`; placeholder 400, `--text-muted`.
- Primary button text: 600–700.

## Shape (border radius)

From Airbnb extraction (4px base; common 4 / 8 / 12 / 14 / 20 / 32 / 50% / pill):

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `8px` | compact controls, tabs, small buttons |
| `--radius-md` | `12px` | menus, region pickers |
| `--radius-lg` | `16px` | cards / search shell (between observed 14px and 20px) |
| `--radius-xl` | `20px` | photo cards, large media (most common on Airbnb) |
| `--radius-pill` | `50px` | chips, Login, search bar shell, circular controls |

Prefer large rounded photo cards (`--radius-xl`) over sharp corners.

## Elevation

Observed Airbnb shadows (converted to `rgba` for CSS variables):

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 0 0 1px rgba(0, 0, 0, 0.02), 0 2px 6px rgba(0, 0, 0, 0.04), 0 4px 8px rgba(0, 0, 0, 0.1)` | cards, elevated controls |
| `--shadow-sheet` | `0 0 0 1px rgba(0, 0, 0, 0.02), 0 8px 24px rgba(0, 0, 0, 0.1)` | modal / bottom sheet |
| `--shadow-focus` | `0 0 0 3px var(--color-focus-tint)` | focus ring fill with `--border-focus` |

Avoid heavy neon glow. Soft multi-layer shadows as above are intentional (from Airbnb).

## Layout and spacing

- Spacing system base: **4px** (Dembrandt). Common steps: 2, 4, 8, 12, 16, 24, 32.
- Content max-width ~1120–1280px, centred; generous side padding on the website (admin tighter). Mobile first; check 360px.
- Useful breakpoints observed and retained: **744px**, **950px**, **1128px** (plus 320 / 375 / 768 / 1024 from the long Airbnb list — prefer the three named stops in product UI).
- Touch targets: at least 44–48px for primary actions.

## Components

- **Header:** white, sticky, light 1px bottom border; logo left; text nav; outlined pill Login/account right; mobile menu opens a slide-in drawer.
- **Pill (Login/account):** transparent or white, 1px–1.5px dark/grey border, pill radius, medium weight; hover fills `--color-focus-tint` / `#F7F7F7`.
- **Search bar:** centred, pill-shaped segmented control; small label above each value; columns split lightly; stacks on mobile; one primary search CTA.
- **Category pills:** horizontally scrolling row of icon-led pills.
- **Chips and filters:** pill chips; filter UI as a bottom sheet on mobile, inline/popover on larger screens.
- **Buttons:** one primary CTA per view using `--color-primary`; secondary is outlined or ghost. Press uses a light scale with the motion tokens below.
- **Cards:** photo-first, `--radius-xl` (or `--radius-lg`), `--shadow-card`, white surface; image dominates.
- **Imagery:** large rounded photos; avoid sharp-cornered hero crops.
- **Modal / sheet:** white surface, large radius, `--shadow-sheet`; filters prefer bottom sheet on mobile.
- **Footer:** multi-column, airy spacing; contact and address from config.
- **Admin tables:** reuse the same colour, radius, and type tokens with denser row padding (8–12px) instead of photo cards.

## Motion

From Airbnb extraction (`cubic-bezier(0.2, 0, 0, 1)` dominates):

| Token | Value |
|---|---|
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `--duration-fast` | `0.1s` |
| `--duration-base` | `0.2s` |
| `--duration-slow` | `0.3s` |

- Hover / colour shifts: `--duration-fast`–`--duration-base` with `--ease-standard`.
- Buttons: ~0.1–0.25s on transform, box-shadow, colour / background.
- Sheets and drawers: slide with `--duration-base` / `--duration-slow`.
- Respect `prefers-reduced-motion` (collapse durations).

## Do

- Use the token names above; never hardcode colours, radii or shadows in components.
- Treat hex values as provisional Airbnb stand-ins until XDog brand colours are chosen; then update this table and `.cursor/rules/design-theme.mdc` together.
- Keep one primary CTA per view.
- Prefer photo-first cards, pills, and whitespace on the website; denser tables in admin.
- Mobile first; check 360px width.
- After running Dembrandt, trim the draft under `design/dembrandt/` and merge — do not paste raw output over this file.

## Don't

- Don't invent custom XDog brand hexes while the brand is undecided; keep using these provisional Airbnb values (or neutrals) until brand colours are chosen.
- Don't reintroduce `#F26B1F`, `#0B3D91`, Global Air Travels, or Cleartrip.
- Don't add web fonts (including Airbnb Cereal) without an explicit brand/font decision and an update to this file.
- Don't introduce a second product accent (for example treating the observed link blue as a brand colour).
- Don't use sharp-cornered or square-cropped product hero images on the storefront.
