# Dembrandt drafts

Extraction layer drafts. Root `DESIGN.md` is the source of truth — trim and merge; do not overwrite it with raw output.

## Current draft (Airbnb)

Generated with dembrandt **v0.48.0** (extracted 2026-12-16T03:37:30.320Z UTC):

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg
```

| File | Role |
|---|---|
| `airbnb.DESIGN.md` | Raw `--design-md` output (used as-is as the draft) |
| `airbnb.tokens.json` | W3C Design Tokens (`--dtcg`) export |
| `airbnb.raw.json` | Full `--save-output` extraction JSON (stable name; prefer over Dembrandt's timestamped filename) |

CLI also writes under `output/airbnb.com/` locally; that folder is not committed. Landing URL after redirects may be a same-domain interstitial; content is still Airbnb.

Refresh by re-running the command above, copy the new files over the `airbnb.*` names, then merge useful token/motion/radius changes into root `DESIGN.md`.
