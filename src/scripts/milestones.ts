const timeline = document.querySelector('#years')!;
const groups = Array.from(timeline.querySelectorAll<HTMLElement>('section')).map(section => ({
  section,
  list: section.querySelector('ol')!,
  count: section.querySelector('h2 span')!,
  rows: Array.from(section.querySelectorAll('li')),
}));
const totalRows = groups.reduce((n, g) => n + g.rows.length, 0);
const bars = Array.from(document.querySelectorAll<HTMLButtonElement>('.chart button'));
const states = Array.from(document.querySelectorAll<HTMLButtonElement>('.states button'));
const facets = document.querySelector<HTMLDetailsElement>('#facets')!;
const selects = Array.from(facets.querySelectorAll('select'));
const year = document.querySelector<HTMLSelectElement>('#year')!;
const sort = document.querySelector<HTMLSelectElement>('#sort')!;
const search = document.querySelector<HTMLInputElement>('#query')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const params = new URLSearchParams(location.search);

for (const select of [...selects, sort]) {
  const value = params.get(select.id);
  if (value && Array.from(select.options).some(o => o.value === value)) select.value = value;
}
let selectedStatus = states.find(button => button.value === params.get('status'))?.value ?? '';
search.value = params.get('q') ?? '';
const mobile = matchMedia('(max-width: 600px)');
facets.open = !mobile.matches;
mobile.addEventListener('change', () => { facets.open = !mobile.matches; });

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

let order = 'asc';
function apply(sync = true) {
  const tokens = normalize(search.value).trim().split(/\s+/);
  const filters = selects.filter(s => s.value && s !== year);
  const nFilters = filters.length + Number(!!year.value) + Number(!!search.value.trim());
  const totals = new Map<string, number>();
  let visible = 0;

  // Reverse the server's chronological order in the DOM, including within years.
  if (order !== sort.value) {
    order = sort.value;
    for (const group of groups) {
      group.list.append(...Array.from(group.list.children).reverse());
    }
    timeline.append(...Array.from(timeline.children).reverse());
  }

  // Each facet's counts ignore its own selection, so alternatives stay visible.
  const counts = groups.map(group => {
    let shown = 0;
    const inYear = !year.value || group.section.dataset.year === year.value;
    const byStatus = new Map<string, number>();
    for (const row of group.rows) {
      const data = row.dataset;
      const state = data.status!;
      const matches = filters.every(s => data[s.id]!.split(',').includes(s.value)) &&
        tokens.every(token => normalize(data.search!).includes(token));
      const inStatus = !selectedStatus || selectedStatus === state;
      if (matches && inYear) {
        totals.set('', (totals.get('') ?? 0) + 1);
        totals.set(state, (totals.get(state) ?? 0) + 1);
      }
      if (matches && inStatus) byStatus.set(state, (byStatus.get(state) ?? 0) + 1);
      row.hidden = !(matches && inStatus && inYear);
      if (!row.hidden) shown++;
    }
    group.section.hidden = !shown;
    group.count.textContent = String(shown);
    visible += shown;
    return { byStatus, sum: [...byStatus.values()].reduce((a, b) => a + b, 0) };
  });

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
    button.setAttribute('aria-pressed', String(button.value === selectedStatus));
    button.querySelector('span')!.textContent = String(totals.get(button.value) ?? 0);
  }
  facets.querySelector('summary')!.textContent = nFilters ? `Filters (${nFilters} active)` : 'Filters';
  reset.hidden = !(nFilters || selectedStatus || order !== 'asc');
  document.querySelector<HTMLElement>('#empty')!.hidden = visible !== 0;
  document.querySelector('#total')!.textContent =
    (visible === totalRows ? String(visible) : `${visible} of ${totalRows}`) + ' milestones';

  if (sync) {
    const url = new URL(location.href);
    const values = { ...Object.fromEntries(selects.map(s => [s.id, s.value])),
      q: search.value.trim(), status: selectedStatus, sort: order === 'asc' ? '' : order };
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
  }
}

for (const select of [...selects, sort]) select.addEventListener('change', () => apply());
search.addEventListener('input', () => apply());
for (const button of states) {
  button.addEventListener('click', () => {
    selectedStatus = button.value;
    apply();
  });
}
for (const bar of bars) {
  bar.addEventListener('click', () => {
    year.value = year.value === bar.value ? '' : bar.value;
    apply();
  });
}
function clearAll() {
  for (const select of [...selects, sort]) select.selectedIndex = 0;
  selectedStatus = search.value = '';
  apply();
  states[0]!.focus();
}
reset.addEventListener('click', clearAll);
document.querySelector('#clear')!.addEventListener('click', clearAll);
apply(false);
