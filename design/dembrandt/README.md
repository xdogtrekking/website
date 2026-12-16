# Dembrandt drafts (Airbnb)

Raw extraction drafts. Root `DESIGN.md` remains the source of truth — trim and merge into it; never overwrite root with raw output.

## Last successful run

- **Tool:** `dembrandt@0.48.0` (devDependency)
- **Command:**

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg
```

- **Extracted at:** 2026-12-16T03:37:30.320Z (UTC)
- **Landing URL after redirects:** `https://www.airbnb.com/login?redirect_url=%2Fbecome-a-host` (same-domain interstitial; content still Airbnb)

## Files in this folder

| File | Source |
|---|---|
| `airbnb.DESIGN.md` | `--design-md` export (as generated) |
| `airbnb.tokens.json` | `--dtcg` W3C Design Tokens export |
| `airbnb.raw.json` | `--save-output` full extraction JSON |

CLI also writes under `output/airbnb.com/` locally; that folder is not committed.

## Refresh

```bash
npx dembrandt https://www.airbnb.com --design-md --save-output --dtcg
```

Copy the new `output/airbnb.com/DESIGN.md`, `*.tokens.json`, and `*_v*.json` over the `airbnb.*` names above, then merge into root `DESIGN.md`.
