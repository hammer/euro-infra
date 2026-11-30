---
name: add-project
description: Add, update, split, or enrich an individual civil engineering structure, station, tunnel, viaduct, depot, earthworks package, or rail-systems project under a tracked European infrastructure programme.
---

# Add Project / Civil Work

## 1. Check Scope & Deduplicate
- Verify the structure or package belongs under a tracked programme in `data/programmes/`.
- List `data/projects/<programme>/` in full to ensure no duplicate slug exists globally (`slug` must be unique across all programmes).
- Do not file minor local diversions or temporary compounds individually — fold them into the parent structure or corridor earthworks package.

## 2. Gather Primary-Source Facts
From official project pages, delivery-body media releases, parliamentary reports, and engineering press:
- `type`: `station | tunnel | green-tunnel | viaduct | bridge | depot | junction | earthworks | rail-systems | rolling-stock | power | other`
- `status`: `planned | under-construction | structurally-complete | fit-out | testing | operational | deferred | cancelled`
- `location`, `contractor` (JV name + member companies in prose), `date` (`YYYY-MM-DD` of latest verified milestone/report), `target_window` (e.g., `"2027–2030"`).
- `specs`: `length_km`, `cost`, `platforms`, `area_ha`, `tbms`, and `key_metrics`.
- `milestones`: chronological key milestones with `completed`, `in-progress`, `upcoming`, or `deferred` status.
- `sources`: at least one verified primary URL.

## 3. Write `data/projects/<programme>/<slug>.yaml`
Follow `ProjectSchema` in `src/schema.ts`. Link adjacent structures in `related:` (every slug is validated by `npm run validate`) and link tracked leaders with `<a href="/people/<slug>">` where mentioned.

## 4. Verify
```bash
npm run validate
npm run build
```
