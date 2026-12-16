# DESIGN.md: XDog Trekking website

Theme: **Airbnb**. Regenerate/refresh with the Dembrandt extractor against Airbnb and merge, keeping the patterns below as the baseline:

```bash
npx dembrandt https://www.airbnb.com --design-md
```

Save a fresh draft under `design/dembrandt/` (for example `design/dembrandt/airbnb.DESIGN.md` plus JSON tokens), trim it, and merge into this file. Do not overwrite this file with raw Dembrandt output. Until a new draft exists, treat this document as the source of truth.

Layer 3 in the design stack (after the Anthropic frontend-design skill and the Vercel web-design and React skills). Avinash's override rules in `.cursor/rules/design-theme.mdc` come last and win on conflict.

**Website.** Customer-facing storefront: image-led, card-based, mobile first, generous whitespace.

## Look and feel

Airbnb-style storefront:

- Sticky white header with a light bottom border; logo left, text nav, outlined pill Login/account on the right; mobile uses a slide-in drawer.
- Centred pill-shaped segmented search bar with small labels above each value (stacked on narrow screens).
- Large rounded photo-first cards with a soft low-contrast shadow (not a hard border-led look).
- Horizontally scrolling icon-led category pills.
- Pill chips and filters; bottom-sheet filters on mobile.
- System font stack unless a brand font is chosen later.

## Colors

XDog brand colours and accent are **TBD**. Use neutral greys and white until brand accents are chosen. Keep token **names** stable so only values change later.

| Token | Value | Use |
|---|---|---|
| `--color-primary` | **TBD** (placeholder: `#222222`) | primary CTA, key highlights, selected accents |
| `--color-primary-hover` | **TBD** (placeholder: `#000000`) | CTA hover |
| `--color-focus` | **TBD** (placeholder: `#222222`) | focus border, active/focus ring pairing |
| `--color-focus-tint` | **TBD** (placeholder: `#F7F7F7`) | focus ring fill, subtle hover tint |
| `--bg-main` | `#F7F7F7` | page/section background (body itself is white) |
| `--bg-card` | `#FFFFFF` | cards, header, inputs, modals, sheets |
| `--text-dark` | `#222222` | headings, values |
| `--text-gray` | `#6A6A6A` | body, labels, nav |
| `--text-muted` | `#B0B0B0` | placeholders |
| `--border-color` | `#EBEBEB` | default 1px borders, header bottom rule |
| `--border-focus` | **TBD** (same as `--color-focus`) | focused input / search border |
| hover border | `#DDDDDD` | hover on cards, inputs, pills |
| `--success-green` / light | `#008A05` / `#EAF6EE` | success |
| `--error-red` / light | `#C13515` / `#FDF2F0` | errors |
| selected card / chip fill | `#F7F7F7` | selected card or active chip (pair with primary border once brand colour exists) |

Do not invent a second accent. When brand colours land, update this table and `.cursor/rules/design-theme.mdc` together.

## Typography

- Font: system stack only until a brand font is picked: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`. Body line-height 1.5, antialiased.
- Sizes (rem): 0.75, 0.8, 0.875, 0.9, 1, 1.125, 1.25, 1.5, 2. Most UI text is 0.875 to 1.125. Page titles 1.5 to 2. Logo text ~1.125–1.25.
- Weights: 400 (body, placeholders), 500–600 (nav, chips, values), 600–700 (buttons, titles).
- Mini-label (search field label): small, medium/semibold, colour `--text-gray` (not necessarily uppercase).
- Input value: ~1rem, medium/semibold, `--text-dark`; placeholder 400, `--text-muted`.
- Primary button text: 600–700.

## Shape (border radius)

Soft and round: ~8px for compact controls, ~12–16px for cards and search container (`--border-radius-lg`), full pill (`50px` / large radius) for chips, Login, and the search bar shell. Prefer large rounded photo cards over sharp corners.

## Elevation

- Card: soft low-contrast shadow, e.g. `0 6px 16px rgba(0,0,0,0.08)` (tune after Airbnb Dembrandt refresh).
- Small / chip: lighter shadow or border only.
- Modal / bottom sheet: stronger shadow over a dimmed backdrop.
- Focus ring: soft tint (`--color-focus-tint`) plus focus border.
- Avoid heavy multi-layer drop shadows and neon glow.

## Layout and spacing

- Content max-width ~1120–1280px, centred, generous side padding (mobile first; check 360px).
- Large vertical rhythm between sections; card padding generous.
- Breakpoints: mobile first; useful stops around 744px and 950–1128px (refine after Dembrandt).
- Touch targets: at least 44–48px for primary actions.

## Components

- **Header:** white, sticky, light 1px bottom border; logo left; text nav; outlined pill Login/account right; mobile menu opens a slide-in drawer.
- **Pill (Login/account):** transparent or white, 1px–1.5px dark/grey border, pill radius, medium weight; hover fills a light grey tint.
- **Search bar:** centred, pill-shaped (or large-radius) segmented control; small label above each value; columns split lightly; stacks on mobile; one primary search CTA.
- **Category pills:** horizontally scrolling row of icon-led pills (image or icon + label).
- **Chips and filters:** pill chips; filter UI as a bottom sheet on mobile, inline/popover on larger screens.
- **Buttons:** one primary CTA per view using `--color-primary` (TBD); secondary is outlined or ghost.
- **Cards:** photo-first, large radius, soft shadow, white surface; image dominates; title and meta below or overlaid lightly—no dense bordered “result table” look.
- **Imagery:** large rounded photos (consistent crop); avoid sharp-cornered or square-cropped hero product images.
- **Modal / sheet:** white surface, large radius; filters prefer bottom sheet on mobile.
- **Footer:** multi-column, airy spacing; contact and address from config, not hardcoded in components.

## Motion

Short ease (~0.15–0.2s) for hover and colour; light press scale on buttons; content can fade/slide modestly. Sheets and drawers slide. Respect `prefers-reduced-motion`.

## Do

- Use the token names above; never hardcode colours, radii or shadows in components.
- Keep one primary CTA per view once brand colour exists.
- Prefer photo-first cards, pills, and whitespace over dense borders and tight grids.
- Mobile first; check 360px width.
- After running Dembrandt on Airbnb, trim the draft and merge—do not paste raw output over this file.

## Don't

- Don't reference Cleartrip, Global Air Travels, or any prior cab-site tokens.
- Don't invent brand accent hex values; leave primaries as TBD placeholders until XDog chooses them.
- Don't add web fonts without updating this file.
- Don't introduce a second accent colour.
- Don't use sharp-cornered or square-cropped product hero images.
