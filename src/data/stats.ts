import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import { LinkSchema } from '../schema';
import { COUNTRY_LABELS, GENERATION_TYPES } from '../utils';
import type { LoadedProject } from './loader';

export const topics = [
  { id: 'generation', label: 'Generation', keywords: 'electricity offshore wind solar nuclear gas power output' },
  { id: 'grid', label: 'Grid & storage', keywords: 'interconnectors transmission battery pumped hydro duration' },
  { id: 'transport', label: 'Transport', keywords: 'rail transit journey times frequency ridership punctuality' },
  { id: 'data-centres', label: 'Data centres', keywords: 'data centers electricity consumption capacity GW' },
  { id: 'supercomputing', label: 'Supercomputing', keywords: 'EuroHPC performance benchmarks TOP500' },
];

const positive = z.number().finite().positive();
const url = z.string().url().startsWith('https://');
const sources = z.array(LinkSchema).min(1);
const entry = z.object({ label: z.string(), value: positive });
const country = z.object({
  colocation_mw: positive,
  owned_mw: z.number().nonnegative(),
  gwh: positive.optional(),
  share: z.number().min(0).max(100).optional(),
}).strict().refine(row => (row.gwh == null) === (row.share == null), 'Pair electricity and share');
const statsSchema = z.object({
  wind: z.object({
    estimate_2026_twh: positive, scenario_2027_twh: positive, illustrative_uk_twh: positive,
    uk_2025_twh: positive, offshore_2025_twh: positive, solar_2025_twh: positive,
    national_source: url, renewables_source: url,
  }).strict(),
  comparisons: z.array(z.object({
    section: z.enum(['generation', 'grid']), title: z.string(), location: z.string(),
    evidence: z.enum(['Recorded', 'Proposed', 'Target', 'Modelled']),
    link: z.string(), unit: z.enum(['GW', 'MW', 'TWh', '%']),
    before: entry, after: entry, summary: z.string(), note: z.string(), sources,
  }).strict()),
  journeys: z.array(z.object({
    route: z.string(), context: z.string(), link: z.string(),
    evidence: z.enum(['Delivered', 'Target']), before_min: positive, after_min: positive, sources,
  }).strict().refine(row => row.after_min < row.before_min, 'Expected a time saving')).min(1),
  centres_2024: z.object({
    sources,
    countries: z.record(z.string().refine(code => Object.hasOwn(COUNTRY_LABELS, code), 'Unknown country'), country),
  }),
  hpl: z.object({
    source: url,
    systems: z.array(z.object({ name: z.string(), project: z.string(), pflops: positive })).min(1),
  }),
}).strict();

export function getStats() {
  return statsSchema.parse(parse(readFileSync('data/stats.yaml', 'utf8')));
}

export type Stats = ReturnType<typeof getStats>;

export function dataCentres({ countries }: Stats['centres_2024']) {
  return Object.entries(countries).map(([code, row]) => ({
    code, name: COUNTRY_LABELS[code]!,
    capacity: (row.colocation_mw + row.owned_mw) / 1000,
    electricity: row.gwh == null ? null : row.gwh / 1000,
    average: row.gwh == null ? null : row.gwh / (366 * 24), // 2024 was a leap year
    share: row.share,
  })).sort((a, b) => (b.share ?? -1) - (a.share ?? -1) || b.capacity - a.capacity);
}

export function journeySavings(row: Stats['journeys'][number]) {
  const minutes = row.before_min - row.after_min;
  return { minutes, percent: 100 * minutes / row.before_min };
}

// Count individual works once. Never add a parent programme's rating to its units.
// Replacement and life-extension ratings describe existing plant as well as additions.
export function generationPipeline(projects: LoadedProject[]) {
  const eligible = projects.filter(p => GENERATION_TYPES.includes(p.type)
    && !['operational', 'deferred', 'cancelled'].includes(p.status)
    && p.slug !== 'sizewell-b-refurbishment' && p.slug !== 'whitelee-turbine-replacement'
    && (p.specs?.capacity_mw ?? 0) > 0);
  return GENERATION_TYPES.map(type => {
    const sites = eligible.filter(p => p.type === type);
    const total = (list: LoadedProject[]) => list.reduce((sum, p) => sum + p.specs!.capacity_mw!, 0);
    const planned = total(sites.filter(p => p.status === 'planned'));
    return { type, sites, planned, building: total(sites) - planned };
  }).filter(row => row.sites.length).sort((a, b) => b.planned + b.building - a.planned - a.building);
}

export function statsProject(projects: LoadedProject[], slug: string) {
  const project = projects.find(p => p.slug === slug);
  if (!project) throw Error('Unknown Stats project ' + slug);
  return { ...project, href: `/projects/${project.primaryProgramme}/${slug}` };
}
