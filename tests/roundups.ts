import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  collectUpdates, getRoundups, londonDay, periodFor, previousPeriod, readRoundup, withinEdition,
} from '../src/data/roundups.js';
import { getProgrammes, getProjects } from '../src/data/loader.js';

test('London calendar handles clock changes, leap years and year boundaries', () => {
  assert.equal(londonDay(new Date('2026-03-29T23:30Z')), '2026-03-30');
  assert.equal(londonDay(new Date('2026-10-25T23:30Z')), '2026-10-25');
  const week = previousPeriod('weekly', '2027-01-04');
  assert.deepEqual([week.slug, week.end], ['weekly-2026-12-28', '2027-01-03']);
  assert.equal(previousPeriod('monthly', '2028-03-01').end, '2028-02-29');
  assert.equal(previousPeriod('monthly', '2027-01-01').slug, 'monthly-2026-12');
  assert.equal(previousPeriod('quarterly', '2027-01-01').slug, 'quarterly-2026-q4');
  assert.equal(previousPeriod('quarterly', '2027-04-01').start, '2027-01-01');
  assert.deepEqual(previousPeriod('annual', '2027-01-01'), {
    cadence: 'annual', slug: 'annual-2026', start: '2026-01-01', end: '2026-12-31', label: '2026',
  });
  assert.deepEqual(periodFor('annual', '2028-02-29'), previousPeriod('annual', '2029-08-31'));
  assert.throws(() => periodFor('weekly', '2026-02-29'));
});

test('coverage is inclusive, requires complete periods for imprecise dates and excludes forecasts', () => {
  const year = { start: '2026-01-01', through: '2026-12-31' };
  for (const d of ['2026', '2026-01', '2026-12', year.start, year.through]) assert.ok(withinEdition(d, year));
  for (const d of ['2025', '2027-01-01', '2026–2027']) assert.ok(!withinEdition(d, year));
  assert.ok(!withinEdition('2026', { ...year, through: '2026-12-30' }));
  assert.ok(!withinEdition('2026', { ...year, start: '2026-01-02' }));
  const window = { start: '2026-10-01', through: '2026-12-20' };
  for (const d of ['2026-10-01', '2026-11', '2026-12-20']) assert.ok(withinEdition(d, window));
  for (const d of ['2026', '2026-09-30', '2026-12', '2026-12-21', '2027–2028']) {
    assert.ok(!withinEdition(d, window));
  }
  assert.ok(!withinEdition('2026-11', { start: '2026-11-02', through: '2026-11-08' }));
  const updates = collectUpdates(window, getProgrammes(), getProjects());
  assert.ok(updates.reports.length && updates.milestones.length);
  assert.ok(updates.milestones.every(m => m.status && m.status !== 'upcoming'));
  const coverage = new Set(updates.related.map(r => r.slug));
  for (const r of updates.reports) assert.ok(coverage.has(r.programme));
  for (const m of updates.milestones) for (const slug of m.programmes) {
    assert.ok(updates.related.find(r => r.slug === slug)?.works.some(w => w.href === m.href + '#milestones'));
  }
});

test('completing a provisional issue preserves its URL and rejects bad dates and unsourced copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'roundups-'));
  const file = join(dir, 'monthly-2026-12.md');
  const path = '/projects/alpine-base-tunnels/brenner-base-tunnel-bbt';
  const story = `### Austria and Italy · Excavation\n[Brenner](${path}/) [report](https://www.bbt-se.com/)`;
  const article = `## Transport\n${story}\n## Outlook\nNext`;
  const read = (through: string, prepared: string, body = article) => {
    writeFileSync(file, ['---', 'cadence: monthly', 'title: Title', 'intro: Intro',
      'through: ' + through, 'prepared: ' + prepared, '---', body].join('\n'));
    return readRoundup(file, new Set([path]));
  };
  try {
    const partial = read('2026-12-20', '2026-12-20');
    assert.ok(partial.partial);
    assert.equal(read('2026-12-31', '2026-12-31').coverage, 'Provisional');
    const complete = read('2026-12-31', '2027-01-01');
    assert.equal(complete.href, partial.href);
    assert.ok(!complete.partial);
    assert.throws(() => read('2026-12-31', '2026-12-29'));
    assert.throws(() => read('2026-11-30', '2026-12-01'));
    assert.throws(() => read('2026-12-20', '2026-12-20', '## News\n## Conclusion'));
    const draft = (body: string) => read('2026-12-20', '2026-12-20', body);
    assert.throws(() => draft(article.replace(path, '/programmes/alpine-base-tunnels')), /needs a project link/);
    assert.throws(() => draft(article.replace('## Outlook', '### Germany · Work\n[DB](https://www.bahn.de/)\n## Outlook')),
      /needs a project link under Germany/);
    assert.throws(() => draft(article.replace('https://www.bbt-se.com/', path)), /needs a source/);
    assert.throws(() => draft(article + '\n[Another work](/projects/hs2/unknown)'), /unknown project/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('shared stories link to each individual work alongside the original reporting', () => {
  const story = (slug: string, countries: string) => {
    const source = readFileSync(`data/roundups/${slug}.md`, 'utf8');
    return source.split(/^#{2,3} /m).find(section => section.startsWith(countries + ' · '))!;
  };
  const rail = story('quarterly-2026-q4', 'Germany and Sweden');
  assert.ok(rail.includes('[Rastatt Tunnel](/projects/germany-rail-svik/rhine-valley-karlsruhe-basel)'));
  assert.ok(rail.includes('[Västlänken](/projects/nordic-rail-tunnels/vastlanken-gothenburg-west-link)'));
  assert.match(rail, /\]\(https:\/\/www1\.deutschebahn\.com\//);
  assert.match(rail, /\]\(https:\/\/www\.trafikverket\.se\//);
  const computing = story('weekly-2026-11-16', 'Switzerland, Finland and Italy');
  for (const slug of ['alps-cscs-lugano', 'lumi-csc-kajaani', 'leonardo-bologna-technopole']) {
    assert.ok(computing.includes(`/${slug})`), slug);
  }
});

test('archive covers every calendar interval overlapping 20 September to 20 December 2026', () => {
  const editions = getRoundups();
  const seen = new Set(editions.map(r => r.slug));
  assert.equal(seen.size, editions.length);
  const backfill = new Set<string>();
  for (let day = Date.UTC(2026, 8, 20); day <= Date.UTC(2026, 11, 20); day += 86400000) {
    for (const cadence of ['weekly', 'monthly', 'quarterly'] as const) {
      const slug = periodFor(cadence, new Date(day).toISOString().slice(0, 10)).slug;
      assert.ok(seen.has(slug), slug);
      backfill.add(slug);
    }
  }
  assert.equal(backfill.size, 20);
  assert.equal(new Set(editions.filter(r => backfill.has(r.slug)).map(r => r.title)).size, 20);
});

test('the four completed editions for New Year 2027 include the first annual review', () => {
  const editions = getRoundups();
  for (const cadence of ['weekly', 'monthly', 'quarterly', 'annual'] as const) {
    const period = previousPeriod(cadence, '2027-01-01');
    const issue = editions.find(r => r.slug === period.slug);
    assert.ok(issue, period.slug);
    assert.equal(issue.through, period.end);
    assert.equal(issue.partial, false);
  }
});

test('sector sections contain sourced country stories followed by an outlook', () => {
  for (const edition of getRoundups()) {
    const source = readFileSync(`data/roundups/${edition.slug}.md`, 'utf8');
    const sections = source.split(/^## /m).slice(1);
    const closing = sections.pop()!;
    assert.ok(!closing.includes('### ') && closing.includes('\n\n'), edition.slug);
    for (const section of sections) {
      const [sector, ...stories] = section.split(/^### /m);
      assert.ok(stories.length, `${edition.slug} needs country headings in ${sector?.trim()}`);
      for (const story of stories) {
        const heading = story.split('\n')[0]!;
        assert.match(heading, /^.+ · .+$/, edition.slug);
        assert.match(story, /\]\(https:\/\/[^)]+\)/, `${edition.slug} has no source under ${heading}`);
      }
    }
  }
});
