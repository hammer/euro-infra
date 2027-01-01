import { readFileSync } from 'fs';
import { getStats } from './data/stats.js';
import { getRoundups } from './data/roundups.js';
import { glob } from 'glob';
import { parse } from 'yaml';
import { ProgrammeSchema, ProjectSchema, DeliveredSchema } from './schema.js';
import { COUNTRY_LABELS, normalizeCountries } from './utils.js';

async function main() {
  let errors = 0;
  const programmes = new Map<string, string>();
  const projects = new Map<string, string>();

  // --- Validate programmes ---
  const programmeFiles = (await glob('data/programmes/*.yaml')).sort();
  for (const file of programmeFiles) {
    const content = parse(readFileSync(file, 'utf-8'));
    const result = ProgrammeSchema.safeParse(content);
    if (!result.success) {
      console.error(`❌ ${file}:`);
      for (const issue of result.error.issues) {
        console.error(`   ${issue.path.join('.')}: ${issue.message}`);
      }
      errors++;
    } else {
      if (programmes.has(result.data.slug)) {
        console.error(`❌ ${file}: duplicate programme slug "${result.data.slug}"`);
        errors++;
      }
      programmes.set(result.data.slug, file);

      // Check country slugs are recognized
      const progCountries = normalizeCountries(result.data.country, result.data.countries);
      for (const c of progCountries) {
        if (!(c in COUNTRY_LABELS)) {
          console.error(`❌ ${file}: unrecognized country code "${c}" (add to COUNTRY_LABELS in src/utils.ts)`);
          errors++;
        }
      }
      for (const segment of result.data.map?.corridors ?? []) {
        for (const code of segment.countries ?? []) {
          if (!progCountries.includes(code)) {
            console.error(`❌ ${file}: map corridor country "${code}" is outside the programme`);
            errors++;
          }
        }
      }
      for (const seg of result.data.country_segments ?? []) {
        if (!(seg.country in COUNTRY_LABELS)) {
          console.error(`❌ ${file}: unrecognized country_segments country "${seg.country}"`);
          errors++;
        }
      }
      for (const ctr of result.data.contractors ?? []) {
        for (const c of normalizeCountries(ctr.country, ctr.countries)) {
          if (!(c in COUNTRY_LABELS)) {
            console.error(`❌ ${file}: unrecognized contractor country "${c}"`);
            errors++;
          }
        }
      }

      // Check reverse-chronological news ordering
      const news = result.data.news ?? [];
      for (let i = 1; i < news.length; i++) {
        if (news[i]!.date > news[i - 1]!.date) {
          console.error(
            `❌ ${file}: news out of reverse-chronological order (${news[i - 1]!.date} before ${news[i]!.date})`
          );
          errors++;
        }
      }
    }
  }

  // --- Validate projects ---
  const projectFiles = (await glob('data/projects/**/*.yaml')).sort();
  const projectPaths = new Set<string>();
  const deferredRelated: Array<{ file: string; related: string[] }> = [];

  for (const file of projectFiles) {
    const content = parse(readFileSync(file, 'utf-8'));
    const result = ProjectSchema.safeParse(content);
    if (!result.success) {
      console.error(`❌ ${file}:`);
      for (const issue of result.error.issues) {
        console.error(`   ${issue.path.join('.')}: ${issue.message}`);
      }
      errors++;
    } else {
      if (projects.has(result.data.slug)) {
        console.error(`❌ ${file}: duplicate project slug "${result.data.slug}" (also in ${projects.get(result.data.slug)})`);
        errors++;
      }
      projects.set(result.data.slug, file);

      for (const c of normalizeCountries(result.data.country, result.data.countries)) {
        if (!(c in COUNTRY_LABELS)) {
          console.error(`❌ ${file}: unrecognized project country "${c}"`);
          errors++;
        }
      }

      const refs = Array.isArray(result.data.programme) ? result.data.programme : [result.data.programme];
      for (const ref of refs) {
        projectPaths.add(`/projects/${ref}/${result.data.slug}`);
        if (!programmes.has(ref)) {
          console.error(`❌ ${file}: references unknown programme "${ref}"`);
          errors++;
        }
      }
      if (result.data.related?.length) {
        deferredRelated.push({ file, related: result.data.related });
      }
    }
  }

  // --- Check related slugs ---
  for (const { file, related } of deferredRelated) {
    for (const slug of related) {
      if (!projects.has(slug)) {
        console.error(`❌ ${file}: related slug "${slug}" does not exist`);
        errors++;
      }
    }
  }

  // --- Validate delivered benchmarks ---
  const delivered = new Map<string, string>();
  const deliveredFiles = (await glob('data/delivered/*.yaml')).sort();
  for (const file of deliveredFiles) {
    const content = parse(readFileSync(file, 'utf-8'));
    const result = DeliveredSchema.safeParse(content);
    if (!result.success) {
      console.error(`❌ ${file}:`);
      for (const issue of result.error.issues) {
        console.error(`   ${issue.path.join('.')}: ${issue.message}`);
      }
      errors++;
    } else {
      if (delivered.has(result.data.slug)) {
        console.error(`❌ ${file}: duplicate delivered slug "${result.data.slug}"`);
        errors++;
      }
      delivered.set(result.data.slug, file);
      for (const c of normalizeCountries(result.data.country, result.data.countries)) {
        if (!(c in COUNTRY_LABELS)) {
          console.error(`❌ ${file}: unrecognized country code "${c}"`);
          errors++;
        }
      }
      for (const peer of result.data.peer_programmes ?? []) {
        if (!programmes.has(peer)) {
          console.error(`❌ ${file}: peer_programmes references unknown programme "${peer}"`);
          errors++;
        }
      }
    }
  }

  const stats = getStats();
  const targets = new Set([
    ...projectPaths,
    ...Array.from(programmes.keys(), slug => '/programmes/' + slug),
    ...Array.from(delivered.keys(), slug => '/delivered/' + slug),
  ]);
  for (const { link } of [...stats.comparisons, ...stats.journeys]) {
    if (!targets.has(link)) {
      console.error('❌ Unknown Stats link ' + link);
      errors++;
    }
  }
  for (const { project } of stats.hpl.systems) {
    if (!projects.has(project)) {
      console.error('❌ Unknown benchmark project ' + project);
      errors++;
    }
  }

  console.log(`\n${programmes.size} programmes, ${projects.size} projects, ${delivered.size} delivered benchmarks, ${getRoundups(projectPaths).length} roundups validated`);
  if (errors > 0) {
    console.error(`❌ ${errors} validation error(s)`);
    process.exit(1);
  }
  console.log('✅ All valid!');
}

main();
