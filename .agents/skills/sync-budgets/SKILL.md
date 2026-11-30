---
name: sync-budgets
description: Audit and refresh official capital cost estimates, price-base years, and target-opening windows across tracked European infrastructure programmes, reconciling description prose against structured fields.
---

# Sync Budgets & Delivery Windows

1. Inspect every `data/programmes/*.yaml` file's `budget:` block (`amount`, `currency`, `price_base`, `date`) and `target_opening:`.
2. Check the latest official government / parliamentary / audit-office / delivery-body cost estimate for each programme.
3. **Never mix price bases silently:** record the exact `price_base` (e.g., `"2025 prices"`, `"2019 prices"`, `"Outturn"`) and `date` (`YYYY-MM`). Mention the equivalent constant-price figure in prose when official reports publish both.
4. **Reconcile prose:** grep `data/programmes/` and `data/projects/` for old cost figures and old opening years so narrative text never contradicts the structured `budget:` or `target_opening:` fields.
5. File any official reset or cost revision as a `news:` entry, then run `npm run validate` and `npm run test:changelog`.
