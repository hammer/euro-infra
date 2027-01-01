# Euro Infra Index

**An open, structured tracker of European infrastructure megaprojects, major civil works, budgets, and delivery milestones.**

## What This Is

Euro Infra Index tracks large-scale public and cross-border infrastructure programmes across Europe — high-speed rail corridors, alpine base tunnels, fixed links, urban transit networks, energy interconnectors, and power/water megaprojects — down to their individual civil engineering structures (tunnels, viaducts, stations, depots, earthworks, and rail-systems packages).

Every **programme** has a profile with official budget (and price base), corridor length, target opening window, sponsor/operator, main works contractor joint ventures, leadership roster, and reverse-chronological news. Every **civil work / package** has structured technical specs (length, cost, TBMs, platforms, site area), delivery milestones, primary-source links, and cross-links to related structures along the corridor.

[Projects](https://euro-infra.pages.dev/milestones/) opens on **Major milestones**, covering past openings and future targets. Switch to **All works** for the sortable directory, including projects without a major milestone, or **Updates** for each project's latest report and programme news. Search, sector, country and programme carry across views. Date, status and sorting controls apply to the selected view. **What's New** tracks changes to the underlying records.

The Projects page uses `/milestones/` with `?view=works` or `?view=updates` for sharing. The older `/projects/` and `/timeline/` links still render their respective views directly. All three entry points use the same Astro component, loading additional results only when requested. Keyboard shortcuts **g m**, **g w** and **g t** open milestones, works and updates.

### Infrastructure stats

[Stats](https://euro-infra.pages.dev/stats/) or **g s** opens the comparison charts. The generation breakdown uses project ratings, excluding replacements and life extensions. The route directory reads each programme’s `journey_times` and preserves ranges and qualifications.

Edit `data/stats.yaml` for the wind scenario, power and grid comparisons, selected journey savings, country series and supercomputer results. Keep each year, unit, source and evidence label together. Update the accompanying text when a baseline changes. The national electricity series and commercial IT capacity estimates cover different populations. Leave missing observations blank. Check any new repowering or refurbishment projects against `generationPipeline` in `src/data/stats.ts` before counting capacity.

### Recording major milestones

Classify individual entries in a project's `milestones` list. Entries default to `significance: incremental`. Add `significance: major` when a project or distinct phase provides its intended service, or has an explicit target for doing so. For example, Olkiluoto 3 supplied its first power during testing and entered commercial service later.

```yaml
milestones:
  - date: '2022-03-12'
    label: First power supplied to the grid
    status: completed
  - date: '2023-05-01'
    label: Commercial service begins
    status: completed
    significance: major
```

- Look for near-full generation or transmission, regular commercial power service, trains carrying paying passengers or freight, or a data centre serving users. Record a distinct opening once per project. A station and its line may open together. Keep tests, construction, first energisation, ceremonies and readiness announcements incremental.
- Give each major milestone a source-backed date or window including a year, and a status of `completed`, `in-progress`, `upcoming` or `deferred`. Only `completed` confirms delivery. Split distinct dates for ceremonies and actual service. Preserve the precision of reports and update forecasts when confirmed.
- The [major milestones timeline](https://euro-infra.pages.dev/milestones/) groups entries by the first reported year or decade. A project listed under multiple programmes appears once and matches any parent. Filters and sort order are shareable through the URL. Use **g m** to open the page.

### First Tracked Programme: HS2 (United Kingdom)

The index launches with **High Speed 2 (HS2) Phase 1** — the 140-mile (~225 km) high-speed rail corridor between London and Birmingham — tracking its 2026 programme reset (£87.7B–£102.7B official cost range, 320 km/h design cap, May 2036–Oct 2039 initial Old Oak Common–Curzon Street opening) alongside the **10 largest civil engineering landmarks**, the **remaining cut-and-cover green tunnels**, **central corridor earthworks and bridges**, and the **deferred Handsacre Junction northern spur** across the critical **2027–2030 construction window**.

## Quick Start

```bash
npm install
npm run dev          # local dev server at http://localhost:4321 (YAML edits hot-reload)
```

Common commands:

```bash
npm run validate           # Zod-validate every programme and project YAML + cross-references
npm run inventory          # Print counts and status breakdown by programme
npm run test:changelog     # Unit + git-history regression check for /whats-new
npm run test:stats         # Energy calculations, national comparisons and time savings
npm run test:milestones    # Classification, chronology and project view URLs
npm run test:sweep-ledger  # Candidate-ledger disposition gate tests
npm run build              # Build static site -> dist/ (run AFTER git commit for /whats-new)
npm run preview            # Preview the built static site locally
```

## Architecture

Static-first [Astro 5](https://astro.build/) site with TypeScript and [Zod](https://zod.dev/)-validated YAML data. No runtime database required; deploys cleanly to Cloudflare Pages, GitHub Pages, or any static host.

```text
data/programmes/*.yaml              One file per megaproject programme (profile, budget, contractors, people, news)
data/projects/<programme>/*.yaml    One file per civil structure, station, depot, or work package
data/roundups/*.md                  Approved weekly, monthly, quarterly and annual articles at /roundups
src/schema.ts                       Zod schemas for programmes, projects, budgets, milestones, people, news
src/data/loader.ts                  Typed YAML loader
src/data/changelog.ts               Git-log structured diff engine powering /whats-new
src/pages/                          Astro routes (/, /projects, /programmes/[slug], /projects/[programme]/[slug], /people/[slug], /milestones, /timeline, /whats-new)
scripts/                            Inventory and sweep-ledger tooling
tests/                              Unit tests for changelog rendering and sweep-ledger checks
.agents/skills/                     Reusable Agent Skills for adding/updating programmes, works, budgets, people, news, and sweeps
```

## Infrastructure roundups

The calendar uses London time. Monday covers the preceding Monday to Sunday. The first day of each month covers the previous calendar month. The first of January, April, July and October also covers the previous quarter. On 1 January the annual review covers the previous calendar year. Scheduled tasks prepare drafts for review. The static build only publishes articles under `data/roundups/`.

1. Run `npm run roundups -- weekly`, `monthly`, `quarterly` or `annual` for the previous period. An optional second argument sets the London run date, for example `npm run roundups -- annual 2027-01-01` for `annual-2026`. This gathers dated programme reports and work milestones. Milestones dated only by month or year need the whole month or year to be covered. Forecasts need separate verification.
2. Search for developments missing from the index and check the primary reporting, including dates, scope, costs and whether a project is in service. Use the editorial format below. Set `through` to the last day covered and `prepared` to the actual London drafting date. Follow an existing article’s Markdown front matter.
3. Save the draft in the ignored `drafts/roundups/` folder. Run `npm run roundups -- check drafts/roundups/<slug>.md` to check its structure. A partial edition keeps its URL when completed. Review the changes against any existing edition before replacing it.
4. After editorial approval, place the reviewed file in `data/roundups/`, run `npm run validate` and `npm run test:roundups`, then commit. Build after the commit and run `npm run test:smoke`. Pushing and deploying require explicit approval.

### Writing an edition

Open with a concrete development and its effect on readers. Group related projects under `## Transport`, `## Energy & Grid` and `## Data Centers`, leading with the most relevant sector. Omit quiet sectors. Use country headings such as `### Denmark and Germany · A new section off Lolland` within each sector. The site uses those headings to build jump links. Keep stories for a country together. Finish with a distinct second-level heading and a conclusion about what to check next.

For each news item, link the first mention of each tracked project to its specific page, for example `[Rastatt Tunnel](/projects/germany-rail-svik/rhine-valley-karlsruhe-basel)`. Use the `projects` and `milestones` in the roundup report and verify the scope in `data/projects/`. Keep the external link on the publisher or reported finding. The draft check verifies project destinations and requires a project link and source in every country section. Review every item in a shared section individually, including projects in the conclusion. If the story covers a wider policy or a separate site, make the relationship to the tracked work explicit.

Explain what preceded the event, who gains or has to wait, and what the reported number measures. Name the source in the text. Link directly to primary material and useful independent or local coverage. When a video adds context, check its uploader, date and subject, then explain what to look for. Distinguish earlier footage and later confirmations from events inside the period. Identify each project's next test, decision or likely date and who is responsible. Use the monthly, quarterly and annual editions to trace changes over time.

## Contributing & Agent Workflow

See [AGENTS.md](./AGENTS.md) for the inclusion gate, price-base budget discipline, primary-source verification rules, and development workflow. Reusable task skills live under `.agents/skills/`:

- `add-programme` — Onboard or update a European infrastructure megaproject programme
- `add-project` — Add or update an individual civil structure, station, tunnel, viaduct, or work package
- `add-person` — Add or update leadership and key engineering figures
- `add-news` — Log official updates, parliamentary reports, contract awards, and milestone announcements
- `sweep-infrastructure` — Periodic sweep of official programme portals, transport ministries, and trade press
- `sync-budgets` — Audit official cost estimates, price-base years, and target-opening revisions
- `ui-change` — Responsive layout, table, and accessibility conventions

## License

Data and code in this repository are published for research, journalism, and educational use.
