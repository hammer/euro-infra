// Each route can serve its view on its own. In the interactive page they are
// also the sources for the two result sets we don't load until requested.
export const projectViews = {
  milestones: { path: '/milestones', label: 'Major milestones', noun: 'milestones' },
  works: { path: '/projects', label: 'All works', noun: 'works' },
  updates: { path: '/timeline', label: 'Updates', noun: 'updates' },
};

export type ProjectView = keyof typeof projectViews;

export const sharedFilters = ['q', 'sector', 'country', 'prog'] as const;

export function projectViewUrl(view: ProjectView, params: URLSearchParams, sharedOnly = false) {
  const query = new URLSearchParams();
  if (view !== 'milestones') query.set('view', view);
  const specific = {
    milestones: ['year', 'status', 'sort'],
    works: ['type', 'status', 'sort'],
    updates: ['kind', 'sort'],
  };
  for (const key of [...sharedFilters, ...(sharedOnly ? [] : specific[view])]) {
    const value = params.get(key)?.trim();
    if (value) query.set(key, value);
  }
  return '/milestones/' + (query.size ? '?' + query : '');
}
