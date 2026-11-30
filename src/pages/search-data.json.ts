import type { APIRoute } from 'astro';
import { getProgrammes, getProjects, getPeople } from '../data/loader';
import { COUNTRY_LABELS, SECTOR_LABELS, TYPE_LABELS, STATUS_LABELS } from '../utils';

export const GET: APIRoute = () => {
  const programmes = getProgrammes();
  const projects = getProjects();
  const people = getPeople();
  const progMap = new Map(programmes.map((p) => [p.slug, p.name]));

  const items = [
    ...programmes.map((p) => ({
      kind: 'Programme',
      name: p.name,
      sub: `${COUNTRY_LABELS[p.country] ?? p.country} · ${SECTOR_LABELS[p.sector] ?? p.sector} · ${STATUS_LABELS[p.status] ?? p.status}`,
      href: `/programmes/${p.slug}`,
      haystack: `${p.name} ${p.slug} ${p.country} ${p.sector} ${p.operator ?? ''} ${p.sponsor ?? ''} ${(p.tags ?? []).join(' ')}`.toLowerCase(),
    })),
    ...projects.map((w) => ({
      kind: TYPE_LABELS[w.type] ?? w.type,
      name: w.name,
      sub: `${progMap.get(w.primaryProgramme) ?? w.primaryProgramme} · ${w.location} · ${STATUS_LABELS[w.status] ?? w.status}`,
      href: `/projects/${w.primaryProgramme}/${w.slug}`,
      haystack: `${w.name} ${w.slug} ${w.location} ${w.contractor ?? ''} ${w.type} ${w.status} ${w.target_window ?? ''} ${(w.specs?.tbms ?? []).join(' ')} ${(w.tags ?? []).join(' ')}`.toLowerCase(),
    })),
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
