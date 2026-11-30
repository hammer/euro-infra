---
name: add-programme
description: Add or substantially update a European infrastructure megaproject programme in Euro Infra Index, including its profile, official budget and price base, contractors, leadership, news, and initial civil works.
---

# Add Programme

## 1. Research the Programme
Before writing `data/programmes/<slug>.yaml`, gather verified facts from primary sources (delivery body, transport/energy ministry, national audit office, EU TEN-T/CINEA, engineering trade press):
- Official name, slug (lowercase alphanumeric + hyphens), country, region, sector, and status.
- Sponsor (ministry / government body) and operator/delivery company.
- Corridor length (`length_km`), construction start year, and latest official target opening window.
- Official **budget** with explicit `currency`, `price_base` (e.g., `2025 prices` vs `2019 prices` vs `Outturn`), and `date` (`YYYY-MM`).
- Main works contractor joint ventures (`contractors:`), current leadership (`people:`), and 3–6 reverse-chronological primary-source `news:` entries.

## 2. Create `data/programmes/<slug>.yaml`
Follow `ProgrammeSchema` in `src/schema.ts`. Write clear HTML paragraphs in `description:` covering scope, strategic purpose, current construction phase, cost/schedule trajectory, and key engineering highlights.

## 3. Add Core Civil Works
Create `data/projects/<slug>/` and file the programme's flagship physical structures and critical-path packages using the `add-project` skill.

## 4. Verify
Run:
```bash
npm run validate
npm run inventory
npm run build
```
