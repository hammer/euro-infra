import { readFileSync } from 'fs';
import { globSync } from 'glob';
import { parse } from 'yaml';
import {
  ProgrammeSchema,
  ProjectSchema,
  DeliveredSchema,
  type Programme,
  type Project,
  type DeliveredProject,
  type Person,
} from '../schema.js';
import { slugify, normalizeCountries } from '../utils.js';

export interface LoadedProgramme extends Omit<Programme, 'countries'> {
  countries: string[];
  isMultiCountry: boolean;
}

export interface LoadedProject extends Omit<Project, 'countries'> {
  primaryProgramme: string;
  programmeSlugs: string[];
  countries: string[];
  isMultiCountry: boolean;
  filePath: string;
}

export interface LoadedDelivered extends Omit<DeliveredProject, 'countries'> {
  countries: string[];
  isMultiCountry: boolean;
  filePath: string;
}

export interface PersonRecord {
  slug: string;
  name: string;
  entries: Array<{
    programme: LoadedProgramme;
    person: Person;
  }>;
}

export function getProgrammes(): LoadedProgramme[] {
  const files = globSync('data/programmes/*.yaml').sort();
  return files.map((file) => {
    const raw = readFileSync(file, 'utf-8');
    const parsed = ProgrammeSchema.parse(parse(raw));
    const countries = normalizeCountries(parsed.country, parsed.countries);
    return {
      ...parsed,
      countries,
      isMultiCountry: countries.length > 1,
    };
  });
}

export function getProgrammeBySlug(slug: string): LoadedProgramme | undefined {
  return getProgrammes().find((p) => p.slug === slug);
}

export function getProjects(): LoadedProject[] {
  const progCountryMap = new Map(getProgrammes().map((p) => [p.slug, p.countries]));
  const files = globSync('data/projects/**/*.yaml').sort();
  const projects = files.map((file) => {
    const raw = readFileSync(file, 'utf-8');
    const parsed = ProjectSchema.parse(parse(raw));
    const programmeSlugs = Array.isArray(parsed.programme)
      ? parsed.programme
      : [parsed.programme];
    const explicitCountries = normalizeCountries(parsed.country, parsed.countries);
    const inheritedCountries = [
      ...new Set(programmeSlugs.flatMap((slug) => progCountryMap.get(slug) ?? [])),
    ];
    const countries = explicitCountries.length > 0 ? explicitCountries : inheritedCountries;
    return {
      ...parsed,
      primaryProgramme: programmeSlugs[0]!,
      programmeSlugs,
      countries,
      isMultiCountry: countries.length > 1,
      filePath: file,
    };
  });
  return projects.sort((a, b) => {
    const ra = a.rank ?? 9999;
    const rb = b.rank ?? 9999;
    if (ra !== rb) return ra - rb;
    return b.date.localeCompare(a.date);
  });
}

export function getProjectsForProgramme(programmeSlug: string): LoadedProject[] {
  return getProjects().filter((p) => p.programmeSlugs.includes(programmeSlug));
}

export function getProjectBySlug(slug: string): LoadedProject | undefined {
  return getProjects().find((p) => p.slug === slug);
}

export function getPeople(): PersonRecord[] {
  const map = new Map<string, PersonRecord>();
  for (const programme of getProgrammes()) {
    for (const person of programme.people ?? []) {
      const slug = person.slug ?? slugify(person.name);
      if (!map.has(slug)) {
        map.set(slug, { slug, name: person.name, entries: [] });
      }
      map.get(slug)!.entries.push({ programme, person });
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function getPersonBySlug(slug: string): PersonRecord | undefined {
  return getPeople().find((p) => p.slug === slug);
}

export function getDeliveredProjects(): LoadedDelivered[] {
  const files = globSync('data/delivered/*.yaml').sort();
  const items = files.map((file) => {
    const raw = readFileSync(file, 'utf-8');
    const parsed = DeliveredSchema.parse(parse(raw));
    const countries = normalizeCountries(parsed.country, parsed.countries);
    return {
      ...parsed,
      countries,
      isMultiCountry: countries.length > 1,
      filePath: file,
    };
  });
  return items.sort((a, b) => {
    const ra = a.rank ?? 999;
    const rb = b.rank ?? 999;
    if (ra !== rb) return ra - rb;
    return b.cost.final_eur_bn - a.cost.final_eur_bn;
  });
}

export function getDeliveredProjectBySlug(slug: string): LoadedDelivered | undefined {
  return getDeliveredProjects().find((d) => d.slug === slug);
}
