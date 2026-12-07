import type { APIRoute } from 'astro';
import { getProgrammes, getProjects, getPeople, getDeliveredProjects } from '../data/loader';
import { COUNTRY_LABELS, SECTOR_LABELS, TYPE_LABELS, STATUS_LABELS, formatCountries } from '../utils';

export const GET: APIRoute = () => {
  const programmes = getProgrammes();
  const projects = getProjects();
  const people = getPeople();
  const delivered = getDeliveredProjects();
  const progMap = new Map(programmes.map((p) => [p.slug, p.name]));

  const items = [
    ...programmes.map((p) => {
      const countryText = formatCountries(p.countries);
      return {
        kind: 'Programme',
        name: p.name,
        sub: `${countryText} · ${SECTOR_LABELS[p.sector] ?? p.sector} · ${STATUS_LABELS[p.status] ?? p.status}`,
        href: `/programmes/${p.slug}`,
        haystack: `${p.name} ${p.slug} ${p.countries.join(' ')} ${countryText} ${p.isMultiCountry ? 'cross-border multi-country' : ''} ${p.sector} ${p.operator ?? ''} ${p.sponsor ?? ''} ${(p.tags ?? []).join(' ')}`.toLowerCase(),
      };
    }),
    ...projects.map((w) => {
      const countryText = formatCountries(w.countries);
      return {
        kind: TYPE_LABELS[w.type] ?? w.type,
        name: w.name,
        sub: `${progMap.get(w.primaryProgramme) ?? w.primaryProgramme} · ${countryText} · ${w.location} · ${STATUS_LABELS[w.status] ?? w.status}`,
        href: `/projects/${w.primaryProgramme}/${w.slug}`,
        haystack: `${w.name} ${w.slug} ${w.countries.join(' ')} ${countryText} ${w.isMultiCountry ? 'cross-border' : ''} ${w.location} ${w.contractor ?? ''} ${w.type} ${w.status} ${w.target_window ?? ''} ${(w.specs?.tbms ?? []).join(' ')} ${(w.tags ?? []).join(' ')}`.toLowerCase(),
      };
    }),
    ...delivered.map((d) => {
      const countryText = formatCountries(d.countries);
      return {
        kind: 'Delivered',
        name: d.name,
        sub: `${countryText} · Opened ${d.schedule.actual_opening} · ${d.cost.final} (${d.cost.overrun_pct >= 0 ? `+${d.cost.overrun_pct}%` : `${d.cost.overrun_pct}%`})`,
        href: `/delivered/${d.slug}`,
        haystack: `${d.name} ${d.slug} ${d.countries.join(' ')} ${countryText} ${d.operator ?? ''} ${d.verdict_summary} ${d.utility.actual} ${(d.tags ?? []).join(' ')} delivered benchmark`.toLowerCase(),
      };
    }),
    ...people.map((person) => ({
      kind: 'Person',
      name: person.name,
      sub: person.entries.map((e) => `${e.person.role ?? 'Leader'} (${e.programme.name})`).join(' · '),
      href: `/people/${person.slug}`,
      haystack: `${person.name} ${person.entries.map((e) => `${e.programme.name} ${e.person.role ?? ''}`).join(' ')}`.toLowerCase(),
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json' },
  });
};
