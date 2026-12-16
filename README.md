# XDog Trekking — website

Customer storefront. Visual theme is Airbnb-style; canonical design lives in **xdogtrekking/docs → design/** at commit [`e73f6842ddbabbcb489a9e2ae4ec466830de1840`](https://github.com/xdogtrekking/docs/commit/e73f6842ddbabbcb489a9e2ae4ec466830de1840) (see root `DESIGN.md` pointer). Brand accent colours are still TBD.

## Local

```bash
npm install
npm run dev
```

Open http://localhost:3000 and check 375px width.

```bash
GITHUB_PAGES=true npm run build
```

Static files land in `out/`. With `GITHUB_PAGES=true`, `basePath` is `/website`.

## Deploy

Push to `main`. Workflow: `.github/workflows/deploy-pages.yml` (checkout/setup-node v5, Node 24, upload-pages-artifact v5, deploy-pages v5).

Live: https://xdogtrekking.github.io/website/

Walk-in sign-up: https://xdogtrekking.github.io/website/forms/new-customer/

## Config

- `src/config/site.ts` — brand, contact, nav
- `src/config/catalog.ts` — categories and featured gear
- `public/catalog.json` — lean catalog seed for later MiniSearch
- `src/lib/firebase.ts` — public Firebase web client config for the website app (inlined; not env vars; not the admin appId/measurementId)

Firestore and Storage security rules and Firebase deploy config live in the private **xdogtrekking/docs** repo (`firebase/`). See its `FIREBASE_SETUP.md`. This repo only consumes the public client config at runtime.

Walk-in form (`/forms/new-customer/`) uses Firebase phone OTP and writes `customers/{uid}` after verification. Enable Phone auth and authorized domains before testing on Pages (see docs `firebase/FIREBASE_SETUP.md`).
