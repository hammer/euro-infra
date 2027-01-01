import { projectViews, projectViewUrl, type ProjectView } from '../data/projectViews';

const results = document.querySelector<HTMLElement>('#results')!;
const initial = results.querySelector<HTMLElement>('[data-results]')!;
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-view]'));
const controls = document.querySelector<HTMLDetailsElement>('#facets')!;
const selects = Array.from(controls.querySelectorAll('select'));
const search = controls.querySelector<HTMLInputElement>('#query')!;
const year = controls.querySelector<HTMLSelectElement>('#year')!;
const sort = document.querySelector<HTMLSelectElement>('#sort')!;
const total = document.querySelector<HTMLElement>('#total')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const empty = document.querySelector<HTMLElement>('#empty')!;
const error = document.querySelector<HTMLElement>('#load-error')!;
const states = Array.from(document.querySelectorAll<HTMLButtonElement>('.states button'));
const bars = Array.from(document.querySelectorAll<HTMLButtonElement>('.bar'));
const pageSize = 50;
let limit = pageSize;
let view = initial.dataset.results as ProjectView;
let milestoneStatus = '';
let workSort = '';

const mobile = matchMedia('(max-width: 600px)');
controls.open = !mobile.matches;
mobile.addEventListener('change', () => { controls.open = !mobile.matches; });

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Store each view in its original order so Reset and browser history can restore it.
function indexPanel(panel: HTMLElement) {
  const rows = Array.from(panel.querySelectorAll<HTMLElement>('[data-row]'));
  for (const row of rows) row.dataset.search = normalize(row.dataset.search!);
  const groups = Array.from(panel.querySelectorAll('section')).map(section => ({
    section,
    list: section.querySelector('ol, ul')!,
    count: section.querySelector('h2 span')!,
    rows: Array.from(section.querySelectorAll('li')),
  }));
  return { panel, rows, groups };
}
type Panel = ReturnType<typeof indexPanel>;
const panels = new Map<ProjectView, Panel>([[view, indexPanel(initial)]]);

function filterRows(rows: HTMLElement[]) {
  const tokens = normalize(search.value.trim()).split(/\s+/);
  const filters = selects.filter(s => !s.hidden && s !== year && s.value);
  return rows.filter(row => {
    const data = row.dataset;
    return filters.every(s => s.value === '__cross-border' ? data.multi === '1' :
      data[s.id]?.split(',').includes(s.value)) && tokens.every(t => data.search!.includes(t));
  });
}

function showTimeline({ groups, panel }: Panel, filtered: Set<HTMLElement>) {
  const defaultOrder = view === 'updates' ? 'desc' : 'asc';
  if ((panel.dataset.order ?? defaultOrder) !== sort.value) {
    for (const group of groups) group.list.append(...Array.from(group.list.children).reverse());
    const parent = groups[0]?.section.parentElement;
    if (parent) parent.append(...Array.from(parent.children).reverse());
    panel.dataset.order = sort.value;
  }

  const totals = new Map<string, number>();
  let visible = 0;
  // Chart counts ignore the year filter, and status counts ignore the status filter.
  const counts = groups.map(group => {
    const inYear = !year.value || group.section.dataset.year === year.value;
    const byStatus = new Map<string, number>();
    let shown = 0;
    let sum = 0;
    for (const row of group.rows) {
      const matches = filtered.has(row);
      const state = row.dataset.status;
      const inStatus = !milestoneStatus || milestoneStatus === state;
      if (matches && state && inYear) {
        totals.set('', (totals.get('') ?? 0) + 1);
        totals.set(state, (totals.get(state) ?? 0) + 1);
      }
      if (matches && state && inStatus) {
        byStatus.set(state, (byStatus.get(state) ?? 0) + 1);
        sum++;
      }
      row.hidden = !(matches && inStatus && inYear);
      if (!row.hidden) shown++;
    }
    group.section.hidden = !shown;
    group.count.textContent = String(shown);
    visible += shown;
    return { byStatus, sum };
  });
  if (view === 'updates') return visible;
  const peak = Math.max(1, ...counts.map(c => c.sum));
  for (const [i, bar] of bars.entries()) {
    const { byStatus, sum } = counts[i]!;
    bar.setAttribute('aria-pressed', String(bar.value === year.value));
    bar.setAttribute('aria-label', `${bar.value}, ${sum} milestone${sum === 1 ? '' : 's'}`);
    bar.querySelector('strong')!.textContent = String(sum);
    for (const segment of bar.querySelectorAll<HTMLElement>('[data-status]')) {
      segment.style.height = 56 * (byStatus.get(segment.dataset.status!) ?? 0) / peak + 'px';
    }
  }
  for (const button of states) {
    button.setAttribute('aria-pressed', String(button.value === milestoneStatus));
    button.querySelector('span')!.textContent = String(totals.get(button.value) ?? 0);
  }
  return visible;
}

function showWorks({ panel, rows }: Panel, filtered: Set<HTMLElement>) {
  if ((panel.dataset.order ?? '') !== workSort) {
    const [key, order] = workSort.split(':');
    const direction = order === 'desc' ? 'desc' : 'asc';
    const headers = Array.from(panel.querySelectorAll<HTMLElement>('th[data-sort]'));
    const sorted = rows.slice();
    if (key && headers.some(th => th.dataset.sort === key)) {
      workSort = key + ':' + direction;
      const collator = new Intl.Collator('en', { numeric: true });
      sorted.sort((a, b) => collator.compare(a.dataset[key] ?? '', b.dataset[key] ?? ''));
      if (direction === 'desc') sorted.reverse();
    } else workSort = '';
    for (const th of headers) {
      if (th.dataset.sort === key) {
        th.dataset.sortDir = direction;
        th.setAttribute('aria-sort', direction === 'desc' ? 'descending' : 'ascending');
      } else {
        delete th.dataset.sortDir;
        th.removeAttribute('aria-sort');
      }
    }
    panel.querySelector('tbody')!.append(...sorted);
    panel.dataset.order = workSort;
  }
  let shown = 0;
  for (const row of panel.querySelectorAll<HTMLTableRowElement>('tbody tr')) {
    row.hidden = !filtered.has(row) || shown >= limit;
    if (!row.hidden) shown++;
  }
  const left = filtered.size - shown;
  panel.querySelector<HTMLElement>('#works-pager')!.hidden = !left;
  panel.querySelector('#works-pager-info')!.textContent = `Showing ${shown} of ${filtered.size} matching works`;
  panel.querySelector('#works-show-more')!.textContent = `Show ${Math.min(pageSize, left)} more`;
  return filtered.size;
}

function apply() {
  const current = panels.get(view);
  if (current) {
    const matches = new Set(filterRows(current.rows));
    const count = view === 'works' ? showWorks(current, matches) : showTimeline(current, matches);
    const size = current.rows.length;
    total.textContent = (count === size ? String(count) : `${count} of ${size}`) + ' ' + projectViews[view].noun;
    empty.hidden = count !== 0;
    current.panel.hidden = !count;
  }

  const params = new URLSearchParams();
  if (search.value.trim()) params.set('q', search.value.trim());
  for (const select of selects) if (!select.hidden && select.value) params.set(select.id, select.value);
  const nFilters = params.size;
  controls.querySelector('summary')!.textContent = nFilters ? `Filters (${nFilters} active)` : 'Filters';
  if (milestoneStatus) params.set('status', milestoneStatus);
  if (view === 'works') {
    if (workSort) params.set('sort', workSort);
  } else if (sort.value !== (view === 'updates' ? 'desc' : 'asc')) params.set('sort', sort.value);
  reset.hidden = !params.size;

  for (const link of links) {
    const target = link.dataset.view as ProjectView;
    link.href = projectViewUrl(target, params, target !== view);
  }
  const url = projectViewUrl(view, params) + location.hash;
  if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
}

function restore(params: URLSearchParams) {
  limit = pageSize;
  search.placeholder = `Search ${projectViews[view].noun}…`;
  search.value = params.get('q') ?? '';
  for (const select of selects) {
    const value = params.get(select.id);
    select.value = !select.hidden && value && Array.from(select.options).some(o => o.value === value) ? value : '';
  }
  milestoneStatus = view === 'milestones' ? states.find(s => s.value === params.get('status'))?.value ?? '' : '';
  workSort = view === 'works' ? params.get('sort') ?? '' : '';
  sort.hidden = view === 'works';
  sort.value = view === 'updates' ? 'desc' : 'asc';
  const direction = params.get('sort');
  if (direction === 'asc' || direction === 'desc') sort.value = direction;
}

// The legacy URLs serve the same page with their result set already rendered.
// Fetch only when switching views, and keep the parsed results for the next visit.
let request: AbortController | undefined;
async function activate(fallback: ProjectView = 'milestones') {
  request?.abort();
  const params = new URLSearchParams(location.search);
  const target = params.get('view');
  view = target === 'works' || target === 'updates' ? target : fallback;
  document.title = `Projects · ${projectViews[view].label} | Euro Infra Index`;
  for (const link of links) {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-only]')) el.hidden = el.dataset.only !== view;
  restore(params);
  empty.hidden = error.hidden = true;
  empty.querySelector('h2')!.textContent = `No matching ${projectViews[view].noun}`;
  const alternative = empty.querySelector('a')!;
  alternative.dataset.view = view === 'works' ? 'updates' : 'works';
  alternative.textContent = view === 'works' ? 'Check updates' : 'Check all works';
  let current = panels.get(view);
  if (!current) {
    results.replaceChildren();
    total.textContent = `Loading ${projectViews[view].noun}…`;
    apply();
    request = new AbortController();
    const { signal } = request;
    try {
      const response = await fetch(projectViews[view].path + '/', { signal });
      if (!response.ok) throw new Error(String(response.status));
      const html = await response.text();
      if (signal.aborted) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const panel = doc.querySelector<HTMLElement>(`[data-results="${view}"]`);
      if (!panel) throw new Error('Missing results');
      current = indexPanel(panel);
      panels.set(view, current);
    } catch {
      if (signal.aborted) return;
      total.textContent = '';
      error.hidden = false;
      error.querySelector('a')!.href = projectViews[view].path + '/' + location.search;
      return;
    }
  }
  if (current.panel.parentElement !== results) results.replaceChildren(current.panel);
  apply();
}

for (const link of links) link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (link.dataset.view === view) return;
  history.pushState(null, '', link.href);
  void activate();
});
window.addEventListener('popstate', () => void activate());
controls.addEventListener('input', () => { limit = pageSize; apply(); });
sort.addEventListener('change', apply);
for (const button of states) button.addEventListener('click', () => {
  milestoneStatus = button.value;
  apply();
});
for (const bar of bars) bar.addEventListener('click', () => {
  year.value = year.value === bar.value ? '' : bar.value;
  apply();
});
results.addEventListener('click', event => {
  if (view !== 'works' || !(event.target instanceof Element)) return;
  const key = event.target.closest<HTMLElement>('th[data-sort]')?.dataset.sort;
  if (key) workSort = key + (workSort === key + ':asc' ? ':desc' : ':asc');
  else if (event.target.id === 'works-show-more') limit += pageSize;
  else if (event.target.id === 'works-show-all') limit = Infinity;
  else return;
  apply();
});
function clearAll() {
  restore(new URLSearchParams());
  apply();
  document.querySelector<HTMLElement>('#views a[aria-current]')?.focus();
}
reset.addEventListener('click', clearAll);
document.querySelector('#clear')!.addEventListener('click', clearAll);
void activate(view);
