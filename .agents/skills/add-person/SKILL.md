---
name: add-person
description: Add, update, or verify leadership and key engineering figures in a programme's people section, including role changes, departures, and official profile links.
---

# Add Person

1. Verify the person's current role, appointment date, prior major infrastructure roles (e.g., Crossrail, TfL, DB, SNCF, SBB), and official bio URL (delivery body leadership page, government press release, or Wikipedia).
2. Add or update the entry in `data/programmes/<slug>.yaml` under `people:`. People pages auto-generate at `/people/<slug>` (set explicit `slug:` only to disambiguate).
3. On departures, preserve historical leaders when notable and mark their `role:` as `Former ... (departed YYYY-MM)` rather than deleting career context.
4. Run `npm run validate`.
