import { existsSync } from 'node:fs';
import { getProgrammes, getProjects } from '../src/data/loader.js';
import { cadences, collectUpdates, londonDay, previousPeriod, readRoundup } from '../src/data/roundups.js';

const [filter, today = londonDay()] = process.argv.slice(2);
if (filter === 'check') {
  const issue = readRoundup(today);
  console.log(`Checked ${issue.slug} (${issue.range})${issue.partial ? ' · partial' : ''}`);
  process.exit(0);
}
if (filter && !cadences.some(c => c === filter)) throw new Error('Expected weekly, monthly or quarterly');
const programmes = getProgrammes();
const works = getProjects();
for (const cadence of cadences) {
  if (filter && filter !== cadence) continue;
  const period = previousPeriod(cadence, today);
  const file = `data/roundups/${period.slug}.md`;
  const published = existsSync(file) ? readRoundup(file) : null;
  const state = !published ? 'new' : published.partial ? 'finish partial edition' : 'already covered';
  const { reports, milestones } = collectUpdates({ start: period.start, through: period.end }, programmes, works);
  console.log(JSON.stringify({
    ...period, state, publishedThrough: published?.through,
    draft: `drafts/roundups/${period.slug}.md`, reports, milestones,
  }, null, 2));
}
