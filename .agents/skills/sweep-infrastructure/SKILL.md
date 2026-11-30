---
name: sweep-infrastructure
description: Sweep tracked European infrastructure programmes and official portals for new construction milestones, TBM breakthroughs, contract awards, parliamentary reports, budget updates, and candidate European megaprojects.
---

# Sweep Infrastructure

## 1. Load Policy
Read [AGENTS.md](../../../AGENTS.md) before sweeping. Apply the inclusion gate before spending verification time.

## 2. Sweep Surfaces
For each tracked programme (e.g., HS2) and target European corridors:
1. **Official delivery-body media centres & construction portals** (e.g., `mediacentre.hs2.org.uk`, `hs2.org.uk/building-hs2/`, `bbt-se.com`, `telt.eu`, `femern.com`, `railbaltica.org`).
2. **Government & parliamentary reports** (e.g., UK DfT 6-monthly HS2 reports to Parliament on `gov.uk`, National Audit Office / Cour des comptes / Bundesrechnungshof reports, EU TEN-T corridor reports).
3. **Engineering & transport trade press** (*New Civil Engineer*, *Railway Gazette*, *Construction Enquirer*, *International Railway Journal*, *Global Construction Review*, *BBC*, *FT*).
4. **Forward-looking prose reconciliation:** grep `data/` for dated promises (`due in`, `expected in`, `scheduled for`, `complete in 2026`, `halfway`) and close out any milestone that has since occurred.

## 3. Track Candidates in the Sweep Ledger
Seed discovered URLs/items into `.sweep-ledger.json` and close out every row to a terminal state:
```bash
npm run sweep-ledger -- seed <notes-file>
npm run sweep-ledger -- set <id> <filed|attached|rejected|deferred> [reason]
npm run sweep-ledger -- check
```

## 4. File & Verify
Use `add-project`, `add-news`, and `sync-budgets` for accepted updates, then run:
```bash
npm run validate
npm run test:changelog
npm run test:sweep-ledger
npm run build   # AFTER git commit so /whats-new includes the commit
```
