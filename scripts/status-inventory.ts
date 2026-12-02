import { getProgrammes, getProjects } from '../src/data/loader.js';

const programmes = getProgrammes();
const projects = getProjects();

console.log(`Euro Infra Index Inventory: ${programmes.length} programmes, ${projects.length} projects\n`);

for (const prog of programmes) {
  const subs = projects.filter((p) => p.programmeSlugs.includes(prog.slug));
  const byStatus: Record<string, number> = {};
  for (const s of subs) {
    byStatus[s.status] = (byStatus[s.status] ?? 0) + 1;
  }
  const summary = Object.entries(byStatus)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  const countryTag = prog.countries.map((c) => c.toUpperCase()).join('/');
  console.log(
    `- ${prog.name} (${countryTag}, ${prog.sector}, ${prog.status}, budget ${prog.budget?.amount ?? 'n/a'}): ${subs.length} works [${summary}]`
  );
}
