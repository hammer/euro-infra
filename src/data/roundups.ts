import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { globSync } from 'glob';
import { parse } from 'yaml';
import { z } from 'zod';
import type { LoadedProgramme, LoadedProject } from './loader';

export const cadences = ['weekly', 'monthly', 'quarterly'] as const;
export type Cadence = (typeof cadences)[number];
export const names = { weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly' };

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
  const quarter = Math.floor(month / 3);
  const weekly = cadence === 'weekly';
  const start = weekly
    ? new Date(Date.UTC(year, month, date.getUTCDate() - (date.getUTCDay() + 6) % 7))
    : new Date(Date.UTC(year, cadence === 'monthly' ? month : quarter * 3, 1));
  const end = weekly
    ? new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 6))
    : new Date(Date.UTC(year, cadence === 'monthly' ? month + 1 : quarter * 3 + 3, 0));
  const key = weekly ? iso(start) : cadence === 'monthly' ? iso(start).slice(0, 7) : `${year}-q${quarter + 1}`;
  const label = weekly ? dates.formatRange(start, end)
    : cadence === 'monthly' ? start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    : `Q${quarter + 1} ${year}`;
  return { slug: `${cadence}-${key}`, cadence, start: iso(start), end: iso(end), label };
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

export function readRoundup(file: string) {
  const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const parts = /^---\n([\s\S]+?)\n---\n([\s\S]*)$/.exec(source);
  if (!parts) throw new Error(`${file} needs Markdown front matter`);
  const info = metadata.parse(parse(parts[1]!));
  const period = periodFor(info.cadence, info.through);
  const body = parts[2]!.trim();
  if (basename(file, '.md') !== period.slug) throw new Error(`${file} should be ${period.slug}.md`);
  if (info.prepared < info.through) throw new Error(`${file} extends beyond its preparation date`);
  if ((body.match(/^## /gm) ?? []).length < 2 || !body.includes('](https://')) {
    throw new Error(`${file} needs a sourced article and a conclusion`);
  }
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

export function getRoundups() {
  return globSync('data/roundups/*.md').map(readRoundup).sort((a, b) =>
    b.through.localeCompare(a.through) || cadences.indexOf(a.cadence) - cadences.indexOf(b.cadence));
}

type Window = { start: string; through: string };

export function withinEdition(date: string, { start, through }: Window) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return start <= date && date <= through;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) return false;
  // A month-only milestone can be placed only when the entire month is covered.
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
