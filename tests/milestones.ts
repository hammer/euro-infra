import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getProgrammes, getProjects } from '../src/data/loader';
import { majorMilestones, milestoneDate, milestoneId } from '../src/data/milestones';
import { projectViewUrl } from '../src/data/projectViews';
import { MilestoneSchema } from '../src/schema';

const projects = getProjects();
const programmes = getProgrammes();
const items = majorMilestones(projects, programmes);

test('legacy entries default to incremental and major outcomes require a status and a dated window', () => {
  const entry = { label: 'Passenger service starts', date: '2036–2039' };
  assert.equal(MilestoneSchema.parse(entry).significance, 'incremental');
  const major = { ...entry, significance: 'major', status: 'upcoming' };
  assert.equal(MilestoneSchema.parse(major).significance, 'major');
  assert.equal(MilestoneSchema.parse({ ...major, status: 'deferred' }).status, 'deferred');
  for (const change of [{ status: undefined }, { significance: 'big' }, { label: ' ' }, { date: 'TBC' }]) {
    assert.equal(MilestoneSchema.safeParse({ ...major, ...change }).success, false);
  }
});

test('major service dates remain separate from first power, trials, ceremonies and energisation', () => {
  function check(slug: string, date: string, expected: 'major' | 'incremental') {
    const event = projects.find(p => p.slug === slug)?.milestones?.find(m => m.date === date);
    assert.equal(event?.significance, expected, slug + ' on ' + date);
    assert.equal(items.some(row => row.event === event), expected === 'major');
  }
  check('olkiluoto-unit-3', '2022-03-12', 'incremental');
  check('olkiluoto-unit-3', '2023-05-01', 'major');
  check('belgrade-novi-sad-subotica-hsr', '2025-10-03', 'incremental');
  check('belgrade-novi-sad-subotica-hsr', '2025-10-08', 'major');
  check('budapest-kelebia-railway-hungary', '2026-02-27', 'major');
  check('budapest-kelebia-railway-hungary', '2026-12-14', 'incremental');
  check('start-campus-sines', '2024-11', 'major');
  check('start-campus-sines', '2027-09', 'incremental');
  check('eastern-green-link-2-peterhead-drax', '2029–2030', 'major');
});

test('chronology keeps windows and decade estimates distinct and orders partial dates', () => {
  assert.equal(milestoneDate('2029–2030').period, '2029');
  assert.equal(milestoneDate('Mid-2030s').period, '2030s');
  assert.equal(milestoneDate('Q2 2027').period, '2027');
  const ranks = ['Early 2027', 'Q2 2027', '2027-H2', '2027-Q4', '2027-12', '2027-12-01']
    .map(date => milestoneDate(date).rank);
  for (let i = 1; i < ranks.length; i++) assert.ok(ranks[i - 1]! < ranks[i]!);
  const entries = items.filter(i => i.project.slug === 'gpe-line-18-saclay-orly');
  assert.deepEqual(entries.map(i => i.event.date), ['2027', '2027-Q4', '2030']);
});

test('one link per major milestone, including shared projects and multiple entries on one date', () => {
  const majors = projects.flatMap(p => p.milestones ?? []).filter(m => m.significance === 'major');
  assert.equal(items.length, majors.length);
  assert.equal(new Set(items.map(i => i.href)).size, majors.length);
  const shared = projects.find(p => p.programmeSlugs.length > 1)!;
  const event = MilestoneSchema.parse({ significance: 'major', label: 'Opens', date: '2035', status: 'upcoming' });
  const project = { ...shared, milestones: [event, { ...event, label: 'Second opening' }] };
  const rows = majorMilestones([project], programmes);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0]!.programmes.map(p => p.slug), shared.programmeSlugs);
  assert.notEqual(milestoneId(project.milestones, 0), milestoneId(project.milestones, 1));
  assert.notEqual(rows[0]!.href, rows[1]!.href);
});

test('switching project views carries shared filters without mixing statuses, dates or sort keys', () => {
  const params = new URLSearchParams({
    sector: 'grid', prog: 'ultranet', country: '__cross-border', q: 'A & B',
    status: 'completed', year: '2027', sort: 'desc',
  });
  const common = 'q=A+%26+B&sector=grid&country=__cross-border&prog=ultranet';
  assert.equal(projectViewUrl('milestones', params), '/milestones/?' + common + '&year=2027&status=completed&sort=desc');
  assert.equal(projectViewUrl('works', params, true), '/milestones/?view=works&' + common);
  assert.equal(projectViewUrl('updates', params, true), '/milestones/?view=updates&' + common);
  assert.equal(projectViewUrl('works', new URLSearchParams('type=nuclear&status=testing&sort=name:asc')),
    '/milestones/?view=works&type=nuclear&status=testing&sort=name%3Aasc');
  assert.equal(projectViewUrl('updates', new URLSearchParams('kind=news&status=testing&sort=asc')),
    '/milestones/?view=updates&kind=news&sort=asc');
  assert.equal(projectViewUrl('milestones', new URLSearchParams()), '/milestones/');
});
