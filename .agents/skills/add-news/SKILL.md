---
name: add-news
description: Add or update a dated news item on a European infrastructure programme (parliamentary reports, contract awards, TBM breakthroughs, viaduct launches, budget resets, or policy shifts) and check whether structured fields also need updating.
---

# Add News

1. Verify the exact publication date (`YYYY-MM-DD`) and canonical URL from the primary source (`gov.uk`, delivery-body media centre, EU CINEA, *New Civil Engineer*, *Railway Gazette*, *BBC*, *FT*).
2. Insert the item in **strict reverse-chronological order** under `news:` in `data/programmes/<slug>.yaml` (`npm run validate` enforces ordering).
3. Check whether the news requires structured updates:
   - Did a civil structure complete excavation or reach structural completion? Update its `status:` and `milestones:` in `data/projects/<programme>/<slug>.yaml`.
   - Did an official budget range or target-opening window change? Follow `sync-budgets`.
   - Did a CEO, Chair, or Project Director change? Follow `add-person`.
4. Run `npm run validate`.
