# Generated shared CSS

`xdog-common.css` is **generated at build time** from private **xdogtrekking/docs** → `design/common.css`.

- Pinned docs commit: see `DOCS_COMMIT` in `scripts/fetch-docs-common-css.mjs` / CI (`5ba277079a9dfc67a746a58c08a374d9f652c2e7`).
- Fetch with `DOCS_READ_TOKEN` (Contents: Read on `xdogtrekking/docs` only), or a local docs checkout for agent/dev.
- Do **not** commit `xdog-common.css` as a second source of truth (it is gitignored).
- Do **not** load `design/common.css` from the private docs repo in the browser.

```bash
npm run fetch:common-css
```
