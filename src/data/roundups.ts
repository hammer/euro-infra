import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { globSync } from 'glob';
import { parse } from 'yaml';
import { z } from 'zod';
import { getProjects, type LoadedProgramme, type LoadedProject } from './loader.js';

export const cadences = ['weekly', 'monthly', 'quarterly', 'annual'] as const;
export type Cadence = (typeof cadences)[number];
export const names = { weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' };

const iso = (date: Date) => date.toISOString().slice(0, 10);
const dateOf = (value: string) => new Date(value + 'T00:00:00Z');
const day = z.string().date();
const dates = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
});

export function londonDay(now = new Date()) {
  return now.toLocaleDateString('sv-SE', { timeZone: 'Europe/London' });
}

// Date arithmetic uses civil days, so a clock change never adds or drops a day.
export function periodFor(cadence: Cadence, on: string) {
  const date = dateOf(day.parse(on));
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  function period(start: Date, end: Date, key: string, label: string) {
    return { slug: `${cadence}-${key}`, cadence, start: iso(start), end: iso(end), label };
  }
  if (cadence === 'weekly') {
    const monday = date.getUTCDate() - (date.getUTCDay() + 6) % 7;
    const start = new Date(Date.UTC(year, month, monday));
    const end = new Date(Date.UTC(year, month, monday + 6));
    return period(start, end, iso(start), dates.formatRange(start, end));
  }
  const months = { monthly: 1, quarterly: 3, annual: 12 }[cadence];
  const index = Math.floor(month / months);
  const start = new Date(Date.UTC(year, index * months, 1));
  const end = new Date(Date.UTC(year, (index + 1) * months, 0));
  if (cadence === 'annual') return period(start, end, String(year), String(year));
  if (cadence === 'quarterly') return period(start, end, `${year}-q${index + 1}`, `Q${index + 1} ${year}`);
  const label = start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return period(start, end, iso(start).slice(0, 7), label);
}

export function previousPeriod(cadence: Cadence, today: string) {
  const date = dateOf(periodFor(cadence, today).start);
  date.setUTCDate(date.getUTCDate() - 1);
  return periodFor(cadence, iso(date));
}

const metadata = z.object({
  title: z.string().trim().min(1),
  intro: z.string().trim().min(1),
  cadence: z.enum(cadences),
  through: day,
  prepared: day,
}).strict();

function projectPaths() {
  return new Set(getProjects().flatMap(work =>
    work.programmeSlugs.map(programme => `/projects/${programme}/${work.slug}`)));
}

function checkStoryLinks(file: string, body: string, paths: ReadonlySet<string>) {
  const projectLink = /(?<!!)\[[^\]\n]+\]\((\/projects\/[^)\s]+)\)/g;
  const sections = body.split(/^## /m).slice(1);
  if (sections.length < 2) throw new Error(`${file} needs a sourced article and a conclusion`);
  // The closing section can recap several projects without repeating every link.
  for (const section of sections.slice(0, -1)) {
    const [sector, ...stories] = section.split(/^### /m);
    if (!stories.length) throw new Error(`${file} needs country stories under ${sector?.trim()}`);
    for (const story of stories) {
      const [heading, ...lines] = story.split('\n');
      const copy = lines.join('\n');
      if (!copy.match(projectLink)) throw new Error(`${file} needs a project link under ${heading}`);
      if (!copy.includes('](https://')) throw new Error(`${file} needs a source under ${heading}`);
    }
  }
  for (const [, href] of body.matchAll(projectLink)) {
    const path = href!.split(/[?#]/)[0]!.replace(/\/$/, '');
    if (!paths.has(path)) throw new Error(`${file} links to an unknown project ${href}`);
  }
}

export function readRoundup(file: string, paths: ReadonlySet<string> = projectPaths()) {
  const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const parts = /^---\n([\s\S]+?)\n---\n([\s\S]*)$/.exec(source);
  if (!parts) throw new Error(`${file} needs Markdown front matter`);
  const info = metadata.parse(parse(parts[1]!));
  const period = periodFor(info.cadence, info.through);
  const body = parts[2]!.trim();
  if (basename(file, '.md') !== period.slug) throw new Error(`${file} should be ${period.slug}.md`);
  if (info.prepared < info.through) throw new Error(`${file} extends beyond its preparation date`);
  checkStoryLinks(file, body, paths);
  const text = body.replace(/\]\([^)]+\)/g, '').replace(/[\[\]#*]/g, '').replace(/\s+/g, ' ');
  const minutes = Math.ceil((info.intro + ' ' + text).split(/\s+/).length / 210);
  const partial = info.through < period.end || info.prepared <= period.end;
  const coverage = !partial ? '' : info.through === period.end ? 'Provisional'
    : 'Through ' + dates.format(dateOf(info.through));
  return {
    ...info, ...period, text, minutes, partial, coverage,
    href: `/roundups/${period.slug}`,
    range: dates.formatRange(dateOf(period.start), dateOf(info.through)),
  };
}

export type Roundup = ReturnType<typeof readRoundup>;

export function getRoundups(paths: ReadonlySet<string> = projectPaths()) {
  return globSync('data/roundups/*.md').map(file => readRoundup(file, paths)).sort((a, b) =>
    b.through.localeCompare(a.through) || cadences.indexOf(a.cadence) - cadences.indexOf(b.cadence));
}

type Window = { start: string; through: string };

export function withinEdition(date: string, { start, through }: Window) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return start <= date && date <= through;
  // Imprecise milestones belong only to editions covering the entire year or month.
  if (/^\d{4}$/.test(date)) return start <= date + '-01-01' && date + '-12-31' <= through;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) return false;
  const month = periodFor('monthly', date + '-01');
  return start <= month.start && month.end <= through;
}

export function collectUpdates(window: Window, programmes: LoadedProgramme[], works: LoadedProject[]) {
  const reports = programmes.flatMap(p => (p.news ?? []).filter(n => withinEdition(n.date, window))
    .map(n => ({ ...n, programme: p.slug })));
  const milestones = works.flatMap(w => (w.milestones ?? [])
    .filter(m => m.status && m.status !== 'upcoming' && withinEdition(m.date, window))
    .map(m => ({
      ...m, programmes: w.programmeSlugs, name: w.name, href: `/projects/${w.primaryProgramme}/${w.slug}`,
      sources: w.sources,
    })));
  const covered = new Set([...reports.map(r => r.programme), ...milestones.flatMap(m => m.programmes)]);
  const related = programmes.filter(p => covered.has(p.slug)).map(p => ({
    label: p.map?.short_name ?? p.name.split(' (')[0]!, href: '/programmes/' + p.slug, slug: p.slug,
    reports: reports.filter(r => r.programme === p.slug).length,
    works: [...new Map(milestones.filter(m => m.programmes.includes(p.slug))
      .map(m => [m.href, { name: m.name, href: m.href + '#milestones' }])).values()],
  })).sort((a, b) => a.label.localeCompare(b.label));
  return { reports, milestones, related };
}
