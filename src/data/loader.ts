import { readFileSync } from 'fs';
import { globSync } from 'glob';
import { parse } from 'yaml';
import {
  ProgrammeSchema,
  ProjectSchema,
  type Programme,
  type Project,
  type Person,
} from '../schema.js';
import { slugify } from '../utils.js';

export interface LoadedProject extends Project {
  primaryProgramme: string;
  programmeSlugs: string[];
  filePath: string;
}

export interface PersonRecord {
  slug: string;
  name: string;
  entries: Array<{
    programme: Programme;
    person: Person;
  }>;
}

export function getProgrammes(): Programme[] {
  const files = globSync('data/programmes/*.yaml').sort();
  return files.map((file) => {
    const raw = readFileSync(file, 'utf-8');
    return ProgrammeSchema.parse(parse(raw));
  });
}

export function getProgrammeBySlug(slug: string): Programme | undefined {
  return getProgrammes().find((p) => p.slug === slug);
}

export function getProjects(): LoadedProject[] {
  const files = globSync('data/projects/**/*.yaml').sort();
  const projects = files.map((file) => {
    const raw = readFileSync(file, 'utf-8');
    const parsed = ProjectSchema.parse(parse(raw));
    const programmeSlugs = Array.isArray(parsed.programme)
      ? parsed.programme
      : [parsed.programme];
    return {
      ...parsed,
      primaryProgramme: programmeSlugs[0]!,
      programmeSlugs,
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
