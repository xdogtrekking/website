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

- `src/config/site.ts` — brand, contact, nav
- `src/config/catalog.ts` — categories and featured gear
- `public/catalog.json` — lean catalog seed for later MiniSearch
- `src/lib/firebase.ts` — public Firebase web client config for the website app (inlined; not env vars; not the admin appId/measurementId)

Firestore and Storage security rules and Firebase deploy config live in the private **xdogtrekking/docs** repo (`firebase/`). See its `FIREBASE_SETUP.md`. This repo only consumes the public client config at runtime.

Walk-in form (`/forms/new-customer/`) uses Firebase phone OTP, then creates `customers/{id}` on submit. `id` is letters and digits (also stored on the document; no underscore or hyphen). `reserveCustomerId` (asia-south1) issues 8 characters, sets custom claims `customerId`, `phone`, optional `email`, and `role` (`user` for a new walk-in), and the form refreshes the ID token before the upload. A new customer is stored with `enabled: true`. `enabled: false` blacklists that phone: the site listens to the customer document and signs them out. Firestore rules do not check that length. `authUid` is the phone-login uid. One to four ID files (Aadhaar, DL, Voter ID, College ID; at least one) are stored as JPEGs at `customers/{id}/id-document/{type}/{type}.jpg`. The browser converts each photo or PDF before upload: 1028 px wide, aspect ratio kept. A PDF keeps its first two pages, stacked in that one JPEG. Alternate phone is required. An optional email is saved only when `emails/{email}` is free. A phone that already has a customer stops after OTP and shows only that customer id, plus a temporary Open WhatsApp link with the same order message. Account login is `/login/` (phone OTP) and then `/profile/`, where the same person saves or updates full name, delivery address, map pin, alternate phone, optional email, and an optional photo (`customers.photo`). The first save also uploads ID documents. Later visits show those documents as already on file. Profile, Orders, and Settings are the signed-in tabs. Settings is where that customer signs out. A teal dot stays at the top-right corner of the header account circle and the Profile tab until the five required details are saved. Enable Phone auth and authorized domains before testing on Pages (see docs `firebase/FIREBASE_SETUP.md`).
