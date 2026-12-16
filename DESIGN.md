# DESIGN.md: XDog Trekking website

Theme: **Airbnb-style**, with tokens seeded from a Dembrandt extraction of https://www.airbnb.com (dembrandt **v0.48.0**, 16 Dec 2026). Root `DESIGN.md` is the single source of truth. Raw drafts live under `design/dembrandt/` and must be trimmed before merge — never paste raw Dembrandt output over this file.

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg
```

**Provisional palette.** XDog's own brand colours are still undecided. Until then, the Airbnb-derived accent and neutrals below are the working palette, marked **provisional**. Replace accent values when XDog's brand is chosen; keep token names. Do not invent unrelated stand-in accents.

Layer 3 in the design stack (after the Anthropic frontend-design skill and the Vercel web-design and React skills). Avinash's override rules in `.cursor/rules/design-theme.mdc` come last and win on conflict.

**Website.** Customer-facing storefront: image-led, card-based, mobile first, generous whitespace. **Same shared tokens as admin** (typography, spacing steps, radius, shadow, motion). Admin is the denser variant (tighter spacing, tables over cards) — see admin `DESIGN.md` "Admin density"; do not diverge shared token values here.

## Colors (provisional — from Airbnb extraction)

| Token | Value | Use |
|---|---|---|
| `--color-accent` | `#FF385C` *(provisional)* | primary CTA, highlights, selected state (`--palette-bg-primary-core` / Rausch) |
| `--color-accent-hover` | `#DA1249` *(provisional)* | CTA hover / pressed (`--palette-bg-tertiary-core`) |
| `--color-accent-muted` | `#FFF5F6` *(provisional)* | selected chip/card tint (`--palette-rausch100`) |
| `--color-focus` | `#222222` *(provisional)* | focus border / active chrome |
| `--color-focus-muted` | `#F7F7F7` *(provisional)* | focus ring fill / light hover |
| `--bg-main` | `#F7F7F7` | page/section background (`--palette-grey100`) |
| `--bg-card` | `#FFFFFF` | cards, header, inputs, modals |
| `--text-dark` | `#222222` | headings, values (`--palette-text-primary`) |
| `--text-gray` | `#6C6C6C` | body, labels, secondary (`--palette-text-secondary`) |
| `--text-muted` | `#C1C1C1` | placeholders / disabled chrome |
| `--border-color` | `#DDDDDD` | default 1px borders (neutral chrome) |
| `--border-focus` | `#222222` | focused input border |
| `--border-hover` | `#C1C1C1` | hover on cards, inputs, pills |
| `--success-green` / light | `#008A05` / `#EAF6F0` | success (not primary brand; refine later) |
| `--error-red` / light | `#C13515` / `#FFF5F3` | errors / destructive |

## Typography

- **Font for XDog:** system stack unless a brand font is picked: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`. (Airbnb ships **Airbnb Cereal VF**; do not load that proprietary face — match sizes/weights only.)
- Observed sizes (px → rem at 16px root): 11, 12, 13, 14, 16, 20, 21, 22, 28. Most UI 14–16px (0.875–1rem). Titles 20–28px (1.25–1.75rem).
- Weights observed: 400, 500, 600, 700.
- Body line-height ~1.25–1.43; antialiased.
- Labels: 14px / 500, muted grey — not forced uppercase.
- Mini-label (search field label): small, medium/semibold, `--text-gray`.
- Input value: ~1rem, medium/semibold, `--text-dark`; placeholder 400, `--text-muted`.
- Primary button text: 700.

## Shape (border radius)

From extraction (plus full pill):

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `4px` | small controls, badges |
| `--radius-md` | `8px` | compact buttons, tabs |
| `--radius-lg` | `12px` | menus, panels |
| `--radius-xl` | `14px` | photo/card corners (common on listing imagery) |
| `--radius-2xl` | `20px` | larger buttons / groups |
| `--radius-pill` | `9999px` | search pill, chips, Login |
| `--radius-circle` | `50%` | icon buttons, avatars |

Storefront cards/photos prefer `--radius-xl` (14px) or `--radius-2xl` (20px) for large media. Admin panels prefer `--radius-md` (8px).

## Elevation

Observed shadows (normalized to `rgba`), as CSS variables for website/admin parity:

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 0 0 1px rgba(0, 0, 0, 0.02), 0 2px 6px rgba(0, 0, 0, 0.04), 0 4px 8px rgba(0, 0, 0, 0.1)` | cards, elevated controls |
| `--shadow-sheet` | `0 0 0 1px rgba(0, 0, 0, 0.02), 0 8px 24px rgba(0, 0, 0, 0.1)` | modal / bottom sheet / elevated |
| `--shadow-focus` | `0 0 0 3px var(--color-focus-muted)` | focus ring fill with `--border-focus` |

Prefer soft shadow over heavy borders on photo-first cards; thin borders OK on inputs and table chrome.

## Layout and spacing

Observed spacing scale (trimmed to a usable step; prefer these): `2, 4, 6, 8, 10, 12, 16, 24, 32` px. Base unit **4px**.

- Storefront: generous whitespace; card padding ~16–24px; section gaps 24–32px+.
- Content width: centre content; max ~1120–1280px. Key Airbnb breakpoints — **744px**, **950px**, **1128px** (plus common 480 / 768). Ignore the long raw breakpoint dump.
- Touch targets: ~48px primary CTA on storefront; denser in admin.
- Mobile first; check ~360–375px width.

## Components

- **Header:** white, sticky, light 1px bottom border; logo left; text nav; outlined pill Login/account right; mobile menu opens a slide-in drawer.
- **Pill (Login/account):** transparent or white, 1px–1.5px dark/grey border, `--radius-pill`, medium weight; hover fills `--color-focus-muted`.
- **Pill search:** centred pill-shaped segmented search/filter bar; small labels above each value; soft border or `--shadow-card`; stacks on mobile; one primary search CTA.
- **Category pills:** horizontally scrolling row of icon-led pills.
- **Chips and filters:** `--radius-pill`, light border or soft fill; active uses `--color-accent` / `--color-accent-muted`; bottom sheet on mobile.
- **Buttons:** primary = `--color-accent` fill, white 700 text, hover `--color-accent-hover`; secondary = outlined/ghost with `--border-color`. One primary action per view. Press: slight scale with motion tokens below.
- **Cards:** photo-first, `--radius-xl` (or `--radius-2xl` for large media), `--shadow-card`, title/meta below; hover elevates slightly. Rounded rectangles, not circular crops.
- **Imagery:** consistent aspect-ratio rounded photos; avoid sharp-cornered hero crops.
- **Modal / sheets:** `--shadow-sheet`, rounded (`--radius-lg`+), dimmed backdrop; filters prefer bottom sheet on mobile.
- **Forms:** soft borders, rounded inputs (`--radius-md`), focus with `--border-focus`.
- **Footer:** multi-column, airy spacing; contact and address from config.

## Motion

Shared motion scale (website and admin). Observed Airbnb durations: `0.1s`, `0.15s`, `0.2s`, `0.25s` (most common), `0.3s`. Dominant easing: `cubic-bezier(0.2, 0, 0, 1)`.

| Token | Value | Typical use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | default transition easing |
| `--duration-fast` | `0.1s` | colour / opacity micro-feedback |
| `--duration-quick` | `0.15s` | short reveals |
| `--duration-base` | `0.2s` | links, general UI |
| `--duration-emphasized` | `0.25s` | buttons (transform, box-shadow, background) — most common |
| `--duration-slow` | `0.3s` | sheets, drawers, larger slides |

Contexts: links ~`--duration-base` on color/box-shadow/transform; buttons ~`--duration-emphasized` on transform/box-shadow/background-color/border-color. Respect `prefers-reduced-motion` (disable non-essential transforms and fades).

## Do

- Use the token names above; never hardcode colours, radii, shadows or motion in components.
- Keep website and admin on the **same** shared token values; only density (spacing/type/control size) differs in admin.
- Keep one primary CTA per view.
- Treat accent colours as **provisional** until XDog brand colours are chosen.
- Mobile first for storefront; check ~360–375px width.

## Don't

- Don't reintroduce Cleartrip / Global Air Travels references or accents `#F26B1F` / `#0B3D91`.
- Don't invent a second brand accent on top of the provisional Airbnb palette.
- Don't load Airbnb Cereal VF; use the system stack (or a future XDog brand font).
- Don't overwrite this file with raw Dembrandt output.
- Don't use sharp-cornered product images or dense segmented search rows.
