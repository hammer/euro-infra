import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { globSync } from 'glob';
import { getStats, topics } from '../src/data/stats';
import { cadences, names } from '../src/data/roundups';
import { getProgrammes, getProjects } from '../src/data/loader';
import { majorMilestones } from '../src/data/milestones';
import { GENERATION_TYPES, TYPE_LABELS } from '../src/utils';

const htmlFiles = globSync('dist/**/*.html').sort();
assert.ok(htmlFiles.length >= 20, `Expected >=20 built HTML pages, got ${htmlFiles.length}`);

// Verify search index JSON
const searchRaw = readFileSync('dist/search-data.json', 'utf-8');
const searchItems = JSON.parse(searchRaw) as Array<{ kind: string; name: string; href: string }>;
assert.ok(searchItems.length >= 18, `Expected >=18 search entries, got ${searchItems.length}`);

const archive = readFileSync('dist/roundups/index.html', 'utf-8');
for (const cadence of cadences) {
  assert(archive.includes(`data-filter="${cadence}"`), `Missing ${cadence} archive filter`);
  const issues = searchItems.filter(item => item.kind === names[cadence] && item.href.startsWith('/roundups/'));
  assert(issues.length, `No ${cadence} roundup in search`);
  for (const issue of issues) {
    assert(archive.includes(`href="${issue.href}"`), `Missing archive link for ${issue.href}`);
  }
}

// Check the routes from the type selector, programme pages and atlas to generating sites.
const works = readFileSync('dist/projects/index.html', 'utf-8');
const typeOptions = new Map(Array.from(works.matchAll(/<option\b[^>]*\bvalue="([^"]+)"[^>]*>([^<]+)<\/option>/g),
  (match) => [match[1], match[2]]));
const home = readFileSync('dist/index.html', 'utf-8');
const directory = home.match(/<a\b[^>]*\bdata-dir-search="[^"]*"[^>]*>/g) ?? [];
for (const type of GENERATION_TYPES) {
  const label = TYPE_LABELS[type]!;
  assert.equal(typeOptions.get(type), label, `Missing ${label} filter`);
  const sites = new Set(searchItems.filter((item) => item.kind === label).map((item) => item.href.split('/')[2]));
  assert(sites.size, `No search results for ${label}`);
  if (type === 'nuclear') assert(sites.has('hinkley-point-c'));
  for (const slug of sites) {
    const link = directory.find((tag) => tag.includes(`data-programme="${slug}"`));
    assert(link && link.includes('data-domain="energy"'), `Missing energy atlas entry for ${slug}`);
    assert(link.includes(label.toLowerCase()), `Atlas type search misses ${slug}`);
    const programme = readFileSync(`dist/programmes/${slug}/index.html`, 'utf-8');
    assert(programme.includes(`href="/projects?type=${type}"`), `Missing type link on ${slug}`);
  }
}
const solar = directory.find((tag) => tag.includes('data-programme="east-midlands-giga-solar-cluster"'));
assert(solar?.includes('west burton solar'), 'Atlas should match individual projects inside a programme');
assert(works.includes('480 MW / 62.5 MWh'), 'Preserve fractional storage capacity at West Burton');

// Check the fragments as well as the files. The general link scan skips anchors.
const timeline = readFileSync('dist/milestones/index.html', 'utf-8');
const projects = getProjects();
const programmes = getProgrammes();
const majorLinks = majorMilestones(projects, programmes).map(i => i.href);
assert.deepEqual([...timeline.matchAll(/href="(\/projects\/[^"]+#milestone-[^"]+)"/g)].map(m => m[1]), majorLinks);
for (const href of majorLinks) {
  const [path, anchor] = href.split('#');
  const detail = readFileSync(`dist${path}/index.html`, 'utf8');
  const marker = detail.match(new RegExp(`<li\\b[^>]*id="${anchor}"[^>]*>`));
  assert(marker?.[0].includes('data-significance="major"'), `Missing major milestone at ${href}`);
}
// All three static entry points share one switch and serve only the requested results.
const updates = readFileSync('dist/timeline/index.html', 'utf-8');
const newsCount = programmes.reduce((n, p) => n + (p.news?.length ?? 0), 0);
for (const [view, html, count] of [
  ['milestones', timeline, majorLinks.length],
  ['works', works, projects.length],
  ['updates', updates, projects.length + newsCount],
] as const) {
  assert(html.includes(`data-results="${view}"`));
  assert.equal((html.match(/\bdata-row(?=[ >])/g) ?? []).length, count, view);
  assert.equal((html.match(/<a\b[^>]*data-view="[^"]+"[^>]*aria-current="page"/g) ?? []).length, 1);
  for (const path of ['/milestones', '/projects', '/timeline']) {
    assert(html.includes(`href="${path}"`), `Missing view link to ${path}`);
  }
}
assert.equal((updates.match(/data-kind="news"/g) ?? []).length, newsCount);
assert.equal((updates.match(/data-kind="work"/g) ?? []).length, projects.length);
const menus = [...home.matchAll(/<nav\b[^>]*aria-label="(?:Main|Mobile) navigation"[^>]*>([\s\S]+?)<\/nav>/g)];
assert.equal(menus.length, 2);
for (const nav of menus) {
  assert.match(nav[1]!, /<a\b[^>]*href="\/"[^>]*>Atlas<\/a>/);
  assert.match(nav[1]!, /<a\b[^>]*href="\/milestones"[^>]*>Projects<\/a>/);
  assert.match(nav[1]!, /<a\b[^>]*href="\/stats"[^>]*>Stats<\/a>/);
  assert(!/href="\/(projects|timeline)"/.test(nav[1]!));
}

const statsHtml = readFileSync('dist/stats/index.html', 'utf-8');
for (const topic of topics) {
  assert(statsHtml.includes(`id="${topic.id}"`));
  assert(searchItems.some(s => s.kind === 'Stats' && s.href === '/stats#' + topic.id));
}
const stats = getStats();
for (const row of [...stats.comparisons, ...stats.journeys]) {
  assert(statsHtml.includes(`href="${row.link}"`));
  for (const { url } of row.sources) assert(statsHtml.includes(`href="${url}"`), url);
}
assert.equal((statsHtml.match(/data-route="/g) ?? []).length,
  programmes.reduce((n,p) => n + (p.journey_times?.length ?? 0), 0));

// Verify every internal link resolves to a built file in dist/
let checkedLinks = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf-8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const href = m[1]!;
    if (href.startsWith('/_astro/')) continue;
    const target =
      href === '/'
        ? 'dist/index.html'
        : existsSync(`dist${href}`)
          ? `dist${href}`
          : `dist${href.replace(/\/$/, '')}/index.html`;
    assert.ok(existsSync(target), `Broken internal link ${href} in ${file} (missing ${target})`);
    checkedLinks++;
  }
}

console.log(`✓ ${htmlFiles.length} HTML pages verified, ${searchItems.length} search items, ${checkedLinks} internal links valid.`);
