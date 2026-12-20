# XDog Trekking — website

Customer storefront. Visual theme is Airbnb-style spacing with the XDog palette (Glacier Teal, Summit Ochre, Deep Slate). Canonical design lives in **xdogtrekking/docs → design/** at commit [`5ba2770`](https://github.com/xdogtrekking/docs/commit/5ba277079a9dfc67a746a58c08a374d9f652c2e7).

## Local

```bash
npm install
# Fetches docs design/common.css into src/styles/xdog-common.css (gitignored)
# Needs DOCS_READ_TOKEN, or a local docs clone (DOCS_LOCAL_PATH / sibling checkout)
npm run fetch:common-css
npm run dev
```

Open http://localhost:3000 and check 375px width.

```bash
GITHUB_PAGES=true npm run build   # runs fetch:common-css via prebuild
```

Static files land in `out/`. With `GITHUB_PAGES=true`, `basePath` is `/website`.

Shared design CSS is pinned to docs commit [`5ba2770`](https://github.com/xdogtrekking/docs/commit/5ba277079a9dfc67a746a58c08a374d9f652c2e7) (`design/common.css`). See docs `design/README.md`.

## Deploy

Push to `main`. Workflow: `.github/workflows/deploy-pages.yml` (checkout/setup-node v5, Node 24, fetch shared CSS, upload-pages-artifact v5, deploy-pages v5).

**Required secret:** `DOCS_READ_TOKEN` — fine-grained PAT with **Contents: Read** on **`xdogtrekking/docs` only**. Without it the Pages build fails on purpose so a site without the shared stylesheet is not published.

Live: https://xdogtrekking.github.io/website/

Walk-in sign-up: https://xdogtrekking.github.io/website/forms/new-customer/

## Config

- `src/config/site.ts` — brand (name, shortName “Outdoor Gear”, logo), contact, nav
- `src/config/catalog.ts` — sample categories and gear while Firestore has no product documents
- Storefront lists, search, cart, and product pages show `published` products only. Catalogue reads query `status == "published"` for products, categories, tags, combos, and collections. `draft`, `deleted`, and a missing status stay hidden. A failed catalogue read, or a published product query that returns no rows, keeps the sample catalogue.
- Public catalogue paths: `/products/`, `/products/{pageSlug}/`, `/products/categories/{pageSlug}/`, `/products/tags/{pageSlug}/`, `/products/combos/{pageSlug}/`, `/products/collections/{pageSlug}/`. Old `/product/{slug}/` and `/category/{slug}/` URLs redirect to those paths. `/category/all/` and `/category/buy/` redirect to `/products/`. A slug that matches no published product, category, tag, combo, or collection shows a 404 page with type-specific text.
- The product page does not list stored per-duration prices. The rental block is five readouts: rental days, number of days, per-day price, total, and security deposit. Total is the per-day rate times the number of days. The payable amount still comes from the stored day-to-price map (`discountedPrice` when that field is stored, otherwise `price`). With no dates selected, rental days reads “select the dates above” and the price uses the one-day rate. It shows a size field only when the product has a size value. An empty or missing size list shows no size field and no size label. The storefront does not invent `One size`.
- The product page shows every stored category as a link that opens that category’s product list in a new tab, every stored tag as plain text, and every stored collection as a link that opens that collection’s product list in a new tab. It shows a membership only when the stored id matches a published category, tag, or collection. If a product has none, the page shows none.
- The product page reads `seo.description`. If that string contains HTML, the page renders it and keeps only `h1`, `h2`, `h3`, `p`, `ul`, `ol`, `li`, `strong`, `em`, and `br`. If the string has no HTML tags, the page shows it as text and keeps the line breaks. The field name stays `seo.description`.
- On the product page, the photo and the purchase controls sit together at the top. From 744px the purchase controls are beside the photo. The description sits below that block on every screen size. The purchase controls are the Rent or Buy label, the five rental price readouts, quantity, and Add to cart. When the product record stores `securityDeposit`, that amount is the fifth readout. When the record has no amount, the page shows no deposit.
- Published products (read-only): listing cards use `assets[].listingUrl` (400×400), the product page uses `assets[].url`, and share tags use `ogImageUrl`. If `listingUrl` or `ogImageUrl` is missing, the storefront uses `url`. Product membership reads `categoryIds`, `collectionIds`, and `tagIds`. Offer flags are `buy` and `rent`. Buy-only stays buy; rent, or buy and rent together, shows as rent. Sample catalogue rows already use `mode: "rent"` or `mode: "buy"`.
- Categories, tags, combos, and collections show only when `status` is `published`. Combos also need `productIds` of 2 or 3 products. A failed or empty published categories, tags, or combos read keeps the sample rows.
- Category pills read each category’s stored `icon` id. When that id matches a docs icon filename, the pill draws that icon. When the id is missing or does not match, the pill draws `package`.
- The landing page, `/products/`, and each category page show the same category row. There is no Categories heading. The row is centred when the circles fit, and it scrolls sideways when they do not. Each category is a circle with that stored docs icon and the category name below. The row uses icons only. Only the selected category has a Glacier Teal ring. The landing page and `/products/` have no selected category, so no ring uses the accent colour there. A category page selects the current category.
- From 744px the top navbar shows a Categories menu. It lists every category already fetched for the storefront, with that category’s icon and name, and each item opens that category page. The phone drawer is unchanged.
- Editorial collections: the header Collections control is a dropdown of published collections baked at build time. Each option is the collection `name` and opens `/products/collections/{pageSlug}/`. There is no `/products/collections` index. Collection documents are read from `collections` with the published query. The public segment stays `pageSlug`.
- Share images: the landing page, category pages, and tag pages set the app logo (`/brand/xdog-logo.png`) as the Open Graph and Twitter image. Products, combos, and collections use the stored share image when the record has one, otherwise the first photo. A collection with neither stays without a share image.
- WhatsApp share: product, category, tag, combo, and collection pages show a floating WhatsApp icon button in the bottom-right corner. The circle is 10 percent larger than 48px, and the icon inside it stays 32px. The icon is the repo file `public/icons/whatsapp-fab-icon-outline.png`. On a phone, Add to cart stops before that circle so the circle does not cover it. The circle stays above the mobile browser chrome. The control opens `https://wa.me/?text=` in a new tab so the visitor picks the recipient. The message fills in that page’s name and the current page URL. It does not send a shop query.
- `public/catalog.json` — lean catalog seed for later MiniSearch
- `src/lib/firebase.ts` — public Firebase web client config for the website app (inlined; not env vars; not the admin appId/measurementId)
- `src/cart/cart.ts` — Firestore cart lines at `customers/{customerId}/cart/{nanoId}`. The same product, size, and collection increase quantity on the existing line

Firestore and Storage security rules and Firebase deploy config live in the private **xdogtrekking/docs** repo (`firebase/`). See its `FIREBASE_SETUP.md`. This repo only consumes the public client config at runtime.

### Cart

`/cart/` requires login. A customer who has finished OTP can add items before the profile is complete. Checkout stays blocked until the profile is complete: the cart shows an error and opens `/profile/`. Add to cart is on the product page and the collection page. A line stores `collectionId` only when the add comes from a collection page, or from a product page opened with that collection. Size is stored only when the product has sizes. Cart lines do not store rental dates. The cart page treats every line as a rental and shows a photo on each line. Delivery and pickup dates come from the shared top-nav date control on every page. That control shows the delivery date, the pickup date, the day count, and Edit or Select. Opening it shows Select rental dates, delivery and pickup cards, and a two-month calendar. The first tap sets delivery, a later tap sets pickup, and tapping Pickup changes only pickup. Confirm writes the shared dates. Rental length is the calendar days from the start date to the end date. The page prices each line from the product or combo day map when it loads and again when the dates or quantities change. Product rental lengths are the keys of the stored day-price rows. The site does not read `daysOverride` or the catalogue default day list. Every stored price row is offered. An exact stored day count uses that window’s payable price. A length between two stored windows uses the nearest stored window strictly below it: that window’s payable price divided by its days, times the requested length. A length longer than the largest window uses that largest window’s per-day rate for every day. A length shorter than every stored window has no price. Each cart row keeps the photo and details on the left. A delete icon sits at the top right, with smaller minus and plus controls and the quantity below it. Minus at quantity 1 leaves the quantity at 1. The summary lists the day count, each line’s per-day price and line total, the security deposit when a cart product stores `securityDeposit`, tax as zero, and the final total. The deposit is the stored per-product amount, added once for each distinct product. Quantity does not multiply it. A product with no stored amount adds nothing, and the page does not invent a deposit. A combo line adds no deposit. The total is the rental price plus that stored deposit. The per-day figure is the line total divided by days and quantity, so it matches the day-map price. Checkout stays closed: there is no payment gateway and no reservation, and the cart is not cleared. Adding the same product, size, and collection increases quantity on the existing line. The cart has no quantity cap; a line quantity is a whole number of at least 1. The storefront catalogue has no inventory count or product quantity cap yet, so the cart does not enforce those. The old browser cart is not imported. Cart lines live at `customers/{customerId}/cart/{nanoId}` with `id`, `customerId`, `productId`, `quantity`, optional `size`, optional `collectionId`, and `updatedAt`. Profile, Cart, Bookings, and Settings use one row of equal-width tabs that scrolls sideways on a phone, and a left rail from 744px. The page keeps those tabs and the Cart title on the first paint. The result slot shimmers until the stored lines are read, then shows the lines or the empty sentence. Cart is the second profile tab, with the same icon and label as the other tabs. The Glacier Teal dot sits on Cart only after those lines are read and the cart is not empty.

### Account and walk-in

Walk-in form (`/forms/new-customer/`) uses Firebase phone OTP, then creates `customers/{id}` on submit. A phone that signs in at `/login/` and has no customer yet creates the same document on the first `/profile/` save. Both creates store `createdAt` and `updatedAt`. A later profile save stores a new `updatedAt` and leaves `createdAt` as it is. Both fields are ISO-8601 UTC strings, the same form as catalogue and cart `updatedAt`, for example `2026-12-19T10:31:07.391Z`. Existing customers are not backfilled. `id` is letters and digits (also stored on the document; no underscore or hyphen). `reserveCustomerId` (asia-south1) issues 8 characters, sets custom claims `customerId`, `phone`, optional `email`, and `role` (`user` for a new walk-in), and the form refreshes the ID token before the upload. A new customer is stored with `enabled: true`. `enabled: false` blacklists that phone: the site listens to the customer document and signs them out. Firestore rules do not check that length. `authUid` is the phone-login uid.

One to four ID files (Aadhaar, DL, Voter ID, College ID; at least one) are stored as JPEGs at `customers/{id}/id-document/{type}/{type}.jpg`. The browser converts each photo or PDF before upload: 1028 px wide, aspect ratio kept. A PDF keeps its first two pages, stacked in that one JPEG. Alternate phone is required. An optional email is saved only when `emails/{email}` is free. A phone that already has a customer stops after OTP and shows only that customer id, plus a temporary Open WhatsApp link with the same order message. After OTP a walk-in can sign out from that screen.

Account login is `/login/` (phone OTP) and then `/profile/`, where the same person saves or updates full name, delivery address, map pin, alternate phone, optional email, KYC documents, and a required square profile photo (`customers.photo`: crop then 400×400 JPEG; replace only, not remove). The first save also uploads KYC documents. Later visits show those documents as already on file; a completed profile can still add KYC document types that are not on file. After Delivery Address the profile always shows that full name and delivery address are the billing name and billing address on order invoices.

Profile, Cart, Bookings, and Settings are the signed-in tabs (row on a phone, column from 744px). Bookings is `/bookings/`. The old `/orders/` path stays in the export and sends the browser to `/bookings/`, because the static host cannot emit an HTTP redirect. On a phone the row fills the width and the tabs are spaced evenly. Settings is where that customer signs out. A teal dot stays at the top-right corner of the header account circle and the Profile tab until photo, full name, delivery address, map pin, one KYC document, and alternate phone are saved. Enable Phone auth and authorized domains before testing on Pages (see docs `firebase/FIREBASE_SETUP.md`).
