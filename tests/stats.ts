import assert from 'node:assert/strict';
import { annualTwh, generationShare } from '../src/data/electricity';
import { getProjects } from '../src/data/loader';
import { dataCentres, generationPipeline, getStats, journeySavings, statsProject } from '../src/data/stats';

const stats = getStats();
const projects = getProjects();
const wind = stats.wind;
const values = [wind.estimate_2026_twh, wind.scenario_2027_twh];
assert.deepEqual(values.map(v => generationShare(v, wind.illustrative_uk_twh).toFixed(1)), ['1.2', '7.7']);
assert.deepEqual(values.map(v => generationShare(v, wind.uk_2025_twh).toFixed(1)), ['1.3', '8.2']);
assert.equal(annualTwh(1000, 100), 8.76);
assert.equal(annualTwh(6080, 45).toFixed(1), '24.0');
assert.equal(annualTwh(0, 45), 0);
assert.equal(annualTwh(6080, 0), 0);

const centres = dataCentres(stats.centres_2024);
const ireland = centres.find(c => c.code === 'ireland')!;
assert.equal(ireland.capacity, 1.651);
assert.equal(ireland.electricity, 6.969);
assert.equal(ireland.average, 6969 / 8784);
assert.equal(ireland.share, 21.3);
const uk = centres.find(c => c.code === 'uk')!;
assert.equal(uk.capacity, 1.69);
assert.equal(uk.average, null);
assert.equal(uk.electricity, null);
assert.equal(uk.share, undefined);
for (const { code } of centres) {
  assert(projects.some(p => ['hyperscale-dc', 'ai-data-center'].includes(p.type) && p.countries.includes(code)),
    'No data centre project for ' + code);
}

const works = generationPipeline(projects);
const included = works.flatMap(g => g.sites.map(s => s.slug));
assert.equal(new Set(included).size, included.length);
for (const id of ['sizewell-b-refurbishment', 'whitelee-turbine-replacement', 'hornsea-4-reconfiguration',
  'botley-west-solar-refused', 'olkiluoto-unit-3', 'thorpe-marsh-bess-fidra']) {
  assert(!included.includes(id), id + ' must not count as unfinished new generation');
}
for (const row of works) {
  assert.equal(row.planned + row.building, row.sites.reduce((sum, s) => sum + s.specs!.capacity_mw!, 0));
  assert(row.sites.every(p => !['operational', 'cancelled', 'deferred'].includes(p.status)));
}
const sample = statsProject(projects, 'one-earth-solar-farm');
const [solar] = generationPipeline([
  { ...sample, status: 'planned', specs: { capacity_mw: 740 } },
  { ...sample, slug: 'building', status: 'under-construction', specs: { capacity_mw: 230 } },
  { ...sample, slug: 'missing', status: 'planned', specs: {} },
  { ...sample, slug: 'paused', status: 'deferred', specs: { capacity_mw: 800 } },
]);
assert.equal(solar!.planned, 740);
assert.equal(solar!.building, 230);
assert.deepEqual(journeySavings(stats.journeys.find(j => j.route === 'Oslo S – Ski')!), { minutes: 11, percent: 50 });
for (const system of stats.hpl.systems) assert.equal(statsProject(projects, system.project).type, 'supercomputer');
console.log('✓ Stats scenarios, country totals, generation pipeline, routes and benchmark links verified.');
