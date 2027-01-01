import type { APIRoute } from 'astro';
import { topics } from '../data/stats';
import { getRoundups, names } from '../data/roundups';
import { getProgrammes, getProjects, getPeople, getDeliveredProjects } from '../data/loader';
import { SECTOR_LABELS, TYPE_LABELS, STATUS_LABELS, formatCountries } from '../utils';

/** Compact search record: keeps `kind`, `name`, `sub`, `href` while moving only non-redundant keywords into `extra` */
export const GET: APIRoute = () => {
  const programmes = getProgrammes();
  const projects = getProjects();
  const people = getPeople();
  const delivered = getDeliveredProjects();
  const progMap = new Map(programmes.map((p) => [p.slug, p.name]));

  const items = [
    ...topics.map(({id, label, keywords}) => ({
      group: 'stats', kind: 'Stats', name: label, sub: 'Infrastructure stats',
      href: '/stats#' + id, extra: keywords.toLowerCase(),
    })),
    ...getRoundups().map(r => ({
      group: 'roundup',
      kind: names[r.cadence],
      name: r.title,
      sub: `${names[r.cadence]} roundup · ${r.label}${r.partial ? ' · ' + r.coverage : ''}`,
      href: r.href,
      extra: `roundups ${r.range} ${r.intro} ${r.text}`.toLowerCase(),
    })),
    ...programmes.map((p) => {
      const countryText = formatCountries(p.countries);
      return {
        group: 'programme',
        kind: 'Programme',
        name: p.name,
        sub: `${countryText} · ${SECTOR_LABELS[p.sector] ?? p.sector} · ${STATUS_LABELS[p.status] ?? p.status}`,
        href: `/programmes/${p.slug}`,
        extra: `${p.slug} ${p.countries.join(' ')} ${p.isMultiCountry ? 'cross-border' : ''} ${p.sector} ${p.operator ?? ''} ${p.sponsor ?? ''} ${(p.tags ?? []).join(' ')}`.trim().toLowerCase(),
      };
    }),
    ...delivered.map((d) => {
      const countryText = formatCountries(d.countries);
      return {
        group: 'delivered',
        kind: 'Delivered',
        name: d.name,
        sub: `${countryText} · Opened ${d.schedule.actual_opening} · ${d.cost.final} (${d.cost.overrun_pct >= 0 ? `+${d.cost.overrun_pct}%` : `${d.cost.overrun_pct}%`})`,
        href: `/delivered/${d.slug}`,
        extra: `${d.slug} ${d.countries.join(' ')} ${d.operator ?? ''} ${(d.tags ?? []).join(' ')} delivered benchmark`.trim().toLowerCase(),
      };
    }),
    ...projects.map((w) => {
      const countryText = formatCountries(w.countries);
      return {
        group: 'work',
        kind: TYPE_LABELS[w.type] ?? w.type,
        name: w.name,
        sub: `${progMap.get(w.primaryProgramme) ?? w.primaryProgramme} · ${countryText} · ${w.location} · ${STATUS_LABELS[w.status] ?? w.status}`,
        href: `/projects/${w.primaryProgramme}/${w.slug}`,
        extra: `${w.slug} ${w.countries.join(' ')} ${w.isMultiCountry ? 'cross-border' : ''} ${w.contractor ?? ''} ${w.type} ${w.target_window ?? ''} ${(w.specs?.tbms ?? []).join(' ')} ${(w.tags ?? []).join(' ')}`.trim().toLowerCase(),
      };
    }),
    ...people.map((person) => ({
      group: 'person',
      kind: 'Person',
      name: person.name,
      sub: person.entries.map((e) => `${e.person.role ?? 'Leader'} (${e.programme.name})`).join(' · '),
      href: `/people/${person.slug}`,
      extra: '',
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json' },
  });
};
