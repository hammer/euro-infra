# AGENTS.md — AI Coding Agent Guidance

## Project Overview

**Euro Infra Index** is a static site tracking major European infrastructure programmes, their civil engineering works, budgets, contractors, leadership, and delivery milestones. Built with Astro, TypeScript, and Zod-validated YAML data.

## Scope & Inclusion Gate

**The gate.** A programme or civil work qualifies only if it is a **nationally or continentally significant European physical infrastructure project** where tracking civil milestones, cost trajectories, and delivery windows informs public understanding of European build capacity. One of the following must hold:

1. **Top-level Programme (`data/programmes/<slug>.yaml`):** A major European infrastructure programme — high-speed rail corridor (HS2, Brenner Base Tunnel, Lyon–Turin TELT, Rail Baltica, Fehmarnbelt), major urban transit expansion (Grand Paris Express, Elizabeth line follow-ons), cross-border fixed link, utility-scale energy/nuclear/offshore-wind hub, continental grid interconnector, major port/flood/water megaproject — typically **≥€500M / £500M** capital value or strategic TEN-T / national-network significance.
2. **Tracked Civil Work / Package (`data/projects/<programme>/<slug>.yaml`):** A major physical landmark, discrete contract package, or critical-path corridor component inside a tracked programme:
   - Bored tunnels, cut-and-cover green tunnels, major viaducts and bridges, hub stations, rolling-stock depots & control centres, key junctions/tie-ins, corridor earthworks packages, or core rail-systems / power packages.
   - Do **not** create separate files for minor local road diversions, temporary compounds, or single routine planning applications — fold those into the parent structure or corridor earthworks package.

## Source & Data Discipline

1. **Primary sources first.** Prefer official delivery-body portals (`hs2.org.uk`, `mediacentre.hs2.org.uk`, `bbt-se.com`, `telt.eu`, `femern.com`, `railbaltica.org`), national government / parliamentary updates (`gov.uk`, national transport ministries, national audit offices), EU TEN-T / CINEA reports, and established engineering/transport trade press (*New Civil Engineer*, *Railway Gazette*, *Construction Enquirer*, *International Railway Journal*, *Financial Times*, *BBC*).
2. **Never fabricate URLs or dates.** Every `sources:` entry and `news:` item must carry a verified URL. For milestone dates, use exact dates (`YYYY-MM-DD`) when reported and explicit ranges (`2027–2028`, `May 2036 – Oct 2039`) for forward windows.
3. **Price-base discipline on budgets (`budget:`):** Infrastructure budgets routinely drift because outlets mix **constant prices** (e.g., 2019 prices), **outturn/nominal cash prices**, and **partial vs full-scheme scopes**. Always record `price_base` (e.g. `"2025 prices"`, `"2019 prices"`, `"Outturn"`) and `date` (`YYYY-MM`) on `budget:`, and reconcile description prose whenever an official reset changes the headline range.
4. **Separate structural completion from operational readiness.** A tunnel breakthrough or viaduct deck completion does not mean the railway is open. Use `status: structurally-complete` when heavy civils finish, `fit-out` during portals/MEP/trackbed prep, `testing` for dynamic trials, `deferred` for explicitly paused spurs (such as Handsacre Junction), and reserve `operational` for passenger/commercial service.
5. **Close out sweep candidates explicitly.** Use `npm run sweep-ledger` during periodic sweeps so surfaced milestones and updates reach a terminal disposition (`filed`, `attached`, `rejected`, `deferred`) verified against `data/`.

## Development Commands

```bash
npm install               # Install dependencies
npm run dev               # Local dev server at http://localhost:4321
npm run validate          # Validate all YAML against Zod schemas & cross-links
npm run inventory         # Print programme/project counts and status breakdown
npm run sweep-ledger      # Track periodic sweep candidates to terminal states
npm run test:changelog    # Unit + git-history regression guard for /whats-new
npm run test:sweep-ledger # Unit tests for sweep-ledger logic
npm run build             # Build static site -> dist/ (run AFTER git commit!)
```

**Build-after-commit invariant:** `src/data/changelog.ts` reads `git log` at build time to generate `/whats-new`. Always run `npm run build` **after** `git commit` when preparing a deployment.

## Responsive & UI Conventions

- **600px** is the phone breakpoint; **880px** is the medium table-trim breakpoint.
- **No horizontal page overflow** at 320px–1440px. Long URLs and technical names use `overflow-wrap: anywhere`; tables that cannot trim further wrap inside `.table-scroll` (never wrap sticky-header main tables in `overflow-x: auto` without testing sticky pinning).
- **Tables stay semantic HTML `<table>` elements** with sorting and filtering driven by `data-*` attributes rather than visible text.
- **Touch inputs** use `font-size: 16px` under `@media (pointer: coarse)` to prevent iOS Safari zoom.

## Skills

Reusable Agent Skills following the Agent Skills open standard live in `.agents/skills/`:

| Skill | Path | Purpose |
|---|---|---|
| **add-programme** | [`.agents/skills/add-programme/SKILL.md`](.agents/skills/add-programme/SKILL.md) | Add or substantially update a European infrastructure programme |
| **add-project** | [`.agents/skills/add-project/SKILL.md`](.agents/skills/add-project/SKILL.md) | Add or update a civil structure, station, tunnel, viaduct, or work package |
| **add-person** | [`.agents/skills/add-person/SKILL.md`](.agents/skills/add-person/SKILL.md) | Add or update leadership and key engineering figures |
| **add-news** | [`.agents/skills/add-news/SKILL.md`](.agents/skills/add-news/SKILL.md) | Add or correct a programme news item or official report |
| **sweep-infrastructure** | [`.agents/skills/sweep-infrastructure/SKILL.md`](.agents/skills/sweep-infrastructure/SKILL.md) | Periodic sweep of tracked programmes and candidate European megaprojects |
| **sync-budgets** | [`.agents/skills/sync-budgets/SKILL.md`](.agents/skills/sync-budgets/SKILL.md) | Audit official cost estimates, price bases, and target-opening windows |
| **ui-change** | [`.agents/skills/ui-change/SKILL.md`](.agents/skills/ui-change/SKILL.md) | Layout, table, filter, and responsive UI changes |

## Important Notes

- Never push to GitHub or deploy to production without explicit user approval.
- Always run `npm run validate` before committing any data change.
