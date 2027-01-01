import type { Milestone } from '../schema';
import type { LoadedProgramme, LoadedProject } from './loader';
import { slugify } from '../utils';

export const milestoneStatus = {
  completed: 'Completed',
  'in-progress': 'In progress',
  upcoming: 'Target',
  deferred: 'Deferred',
};

// Date-based links survive edits to the wording and insertions on earlier dates.
export function milestoneId(milestones: Milestone[], index: number) {
  const date = slugify(milestones[index]!.date);
  const earlier = milestones.slice(0, index).filter(m => slugify(m.date) === date).length;
  return `milestone-${date}${earlier ? `-item-${earlier + 1}` : ''}`;
}

// Sort on the first year given. These ranks only order entries within a year.
// Never turn the bounds of a forecast into precise dates for display.
export function milestoneDate(date: string) {
  const period = date.match(/\d{4}s?/)![0];
  const iso = date.match(/^(\d{4})-(\d\d)(?:-(\d\d))?/);
  const quarter = date.match(/Q([1-4])/i);
  const half = date.match(/H([12])/i);
  let rank = 0;
  if (iso) rank = Number(iso[2]) * 100 + Number(iso[3] ?? 0);
  else if (quarter) rank = (Number(quarter[1]) * 3 - 2) * 100;
  else if (half) rank = half[1] === '1' ? 100 : 700;
  else if (/^early/i.test(date)) rank = 100;
  else if (/^(mid|second half)/i.test(date)) rank = 700;
  else if (/^late/i.test(date)) rank = 1000;
  return { period, rank };
}

export function majorMilestones(projects: LoadedProject[], programmes: LoadedProgramme[]) {
  const bySlug = new Map(programmes.map(p => [p.slug, p]));
  return projects.flatMap(project => {
    const milestones = project.milestones ?? [];
    return milestones.flatMap((event, index) => {
      if (event.significance !== 'major') return [];
      return [{
        event, project,
        programmes: project.programmeSlugs.map(slug => bySlug.get(slug)!),
        href: `/projects/${project.primaryProgramme}/${project.slug}#${milestoneId(milestones, index)}`,
        ...milestoneDate(event.date),
      }];
    });
  }).sort((a, b) =>
    a.period.localeCompare(b.period) || a.rank - b.rank ||
    a.project.name.localeCompare(b.project.name, 'en')
  );
}
