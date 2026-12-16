# Dembrandt drafts

Generate a fresh Airbnb draft (do not overwrite root `DESIGN.md`):

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output
```

Copy the resulting `DESIGN.md` / JSON into this folder (e.g. `airbnb.DESIGN.md`, `airbnb.tokens.json`), trim, and merge into the repo-root `DESIGN.md`. Root `DESIGN.md` remains the source of truth.
