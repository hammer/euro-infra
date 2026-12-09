export interface FilterSpec {
  elementId: string;
  param: string;
  dataAttr: string;
  mode?: 'exact' | 'csv' | 'country';
}

export interface TableControlsConfig {
  tableId: string;
  searchInputId?: string;
  searchParam?: string;
  filters?: FilterSpec[];
  countId?: string;
  noun: string;
  resetBtnId?: string;
  disclosureId?: string;
  disclosureLabelId?: string;
  pageSize?: number;
  pagerId?: string;
  pagerInfoId?: string;
  showMoreBtnId?: string;
  showAllBtnId?: string;
  urlSync?: boolean;
  onUpdate?: (matchedRows: HTMLTableRowElement[], allRows: HTMLTableRowElement[]) => void;
}

export function initTableControls(cfg: TableControlsConfig): void {
  const table = document.getElementById(cfg.tableId);
  if (!table) return;
  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  const searchEl = cfg.searchInputId
    ? (document.getElementById(cfg.searchInputId) as HTMLInputElement | null)
    : null;
  const countEl = cfg.countId ? document.getElementById(cfg.countId) : null;
  const resetBtn = cfg.resetBtnId ? document.getElementById(cfg.resetBtnId) : null;
  const disclosure = cfg.disclosureId
    ? (document.getElementById(cfg.disclosureId) as HTMLDetailsElement | null)
    : null;
  const disclosureLabel = cfg.disclosureLabelId
    ? document.getElementById(cfg.disclosureLabelId)
    : null;

  const pagerEl = cfg.pagerId ? document.getElementById(cfg.pagerId) : null;
  const pagerInfoEl = cfg.pagerInfoId ? document.getElementById(cfg.pagerInfoId) : null;
  const showMoreBtn = cfg.showMoreBtnId ? document.getElementById(cfg.showMoreBtnId) : null;
  const showAllBtn = cfg.showAllBtnId ? document.getElementById(cfg.showAllBtnId) : null;

  const filterBindings = (cfg.filters ?? []).map((f) => ({
    ...f,
    el: document.getElementById(f.elementId) as HTMLSelectElement | null,
  }));

  const searchParam = cfg.searchParam ?? 'q';
  const urlSync = cfg.urlSync !== false;
  const pageSize = cfg.pageSize ?? 0;
  let visibleLimit = pageSize > 0 ? pageSize : Number.POSITIVE_INFINITY;

  let sortKey = '';
  let sortAsc = true;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const sortHeaders = Array.from(table.querySelectorAll<HTMLTableCellElement>('th.sortable'));

  function updateSortIndicators(): void {
    for (const th of sortHeaders) {
      if (th.dataset.sort === sortKey) {
        th.setAttribute('data-sort-dir', sortAsc ? 'asc' : 'desc');
        th.setAttribute('aria-sort', sortAsc ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('data-sort-dir');
        th.removeAttribute('aria-sort');
      }
    }
  }

  function sortRows(): void {
    if (!sortKey || !tbody) return;
    const rows = Array.from(tbody.querySelectorAll<HTMLTableRowElement>('tr'));
    rows.sort((a, b) => {
      const av = a.dataset[sortKey] ?? '';
      const bv = b.dataset[sortKey] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') {
        return sortAsc ? an - bn : bn - an;
      }
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    for (const r of rows) tbody.appendChild(r);
    updateSortIndicators();
  }

  function syncUrlState(): void {
    if (!urlSync) return;
    const params = new URLSearchParams(window.location.search);
    const q = (searchEl?.value ?? '').trim();
    if (q) params.set(searchParam, q);
    else params.delete(searchParam);

    for (const f of filterBindings) {
      const val = f.el?.value ?? '';
      if (val) params.set(f.param, val);
      else params.delete(f.param);
    }

    if (sortKey) params.set('sort', `${sortKey}:${sortAsc ? 'asc' : 'desc'}`);
    else params.delete('sort');

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }

  function apply(pushUrl = true): void {
    if (!tbody) return;
    const q = (searchEl?.value ?? '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];
    const rows = Array.from(tbody.querySelectorAll<HTMLTableRowElement>('tr'));

    let activeFilterCount = q ? 1 : 0;
    for (const f of filterBindings) {
      if (f.el?.value) activeFilterCount++;
    }

    const matched: HTMLTableRowElement[] = [];
    for (const row of rows) {
      let ok = true;
      if (tokens.length > 0) {
        const hay = row.dataset.search ?? '';
        for (const t of tokens) {
          if (!hay.includes(t)) {
            ok = false;
            break;
          }
        }
      }
      if (ok) {
        for (const f of filterBindings) {
          const val = f.el?.value ?? '';
          if (!val) continue;
          const raw = row.dataset[f.dataAttr] ?? '';
          if (f.mode === 'country') {
            if (val === '__cross-border') {
              if (row.dataset.multi !== '1') ok = false;
            } else if (!raw.split(',').includes(val)) {
              ok = false;
            }
          } else if (f.mode === 'csv') {
            if (!raw.split(',').includes(val)) ok = false;
          } else if (raw !== val) {
            ok = false;
          }
          if (!ok) break;
        }
      }

      if (ok) {
        matched.push(row);
      } else {
        row.hidden = true;
      }
    }

    // Progressive row windowing (keeps all semantic rows in DOM for SSR/a11y)
    let shown = 0;
    for (const row of matched) {
      const show = shown < visibleLimit;
      row.hidden = !show;
      if (show) shown++;
    }

    if (countEl) {
      countEl.textContent =
        matched.length === rows.length
          ? `${rows.length} ${cfg.noun}`
          : `${matched.length} of ${rows.length} ${cfg.noun}`;
    }

    if (resetBtn) {
      resetBtn.hidden = activeFilterCount === 0;
    }

    if (disclosureLabel) {
      disclosureLabel.textContent =
        activeFilterCount > 0 ? `Filters (${activeFilterCount} active)` : 'Filters & Search';
    }

    if (pagerEl) {
      const hasMore = pageSize > 0 && matched.length > shown;
      pagerEl.hidden = !hasMore;
      if (pagerInfoEl && hasMore) {
        pagerInfoEl.textContent = `Showing ${shown} of ${matched.length} matching ${cfg.noun}`;
      }
      if (showMoreBtn && hasMore) {
        const nextBatch = Math.min(pageSize, matched.length - shown);
        showMoreBtn.textContent = `Show ${nextBatch} more`;
      }
    }

    if (pushUrl) syncUrlState();
    cfg.onUpdate?.(matched, rows);
  }

  // Restore initial state from URLSearchParams
  let hadInitialFilters = false;
  if (urlSync) {
    const params = new URLSearchParams(window.location.search);
    const q = params.get(searchParam);
    if (q && searchEl) {
      searchEl.value = q;
      hadInitialFilters = true;
    }
    for (const f of filterBindings) {
      const val = params.get(f.param);
      if (val && f.el && Array.from(f.el.options).some((opt) => opt.value === val)) {
        f.el.value = val;
        hadInitialFilters = true;
      }
    }
    const sortParam = params.get('sort');
    if (sortParam) {
      const [key, dir] = sortParam.split(':');
      if (key && sortHeaders.some((th) => th.dataset.sort === key)) {
        sortKey = key;
        sortAsc = dir !== 'desc';
        sortRows();
      }
    }
  }

  // Collapse mobile filter disclosure by default unless URL filters are active
  if (disclosure && window.innerWidth <= 600 && !hadInitialFilters) {
    disclosure.open = false;
  }

  // Bind controls
  searchEl?.addEventListener('input', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (pageSize > 0) visibleLimit = pageSize;
      apply(true);
    }, 120);
  });

  for (const f of filterBindings) {
    f.el?.addEventListener('change', () => {
      if (pageSize > 0) visibleLimit = pageSize;
      apply(true);
    });
  }

  resetBtn?.addEventListener('click', () => {
    if (searchEl) searchEl.value = '';
    for (const f of filterBindings) {
      if (f.el) f.el.value = '';
    }
    if (pageSize > 0) visibleLimit = pageSize;
    apply(true);
  });

  showMoreBtn?.addEventListener('click', () => {
    visibleLimit += pageSize > 0 ? pageSize : 50;
    apply(false);
  });

  showAllBtn?.addEventListener('click', () => {
    visibleLimit = Number.POSITIVE_INFINITY;
    apply(false);
  });

  for (const th of sortHeaders) {
    th.addEventListener('click', () => {
      const key = th.dataset.sort ?? '';
      if (!key) return;
      if (sortKey === key) {
        sortAsc = !sortAsc;
      } else {
        sortKey = key;
        sortAsc = true;
      }
      sortRows();
      apply(true);
    });
  }

  apply(false);
}
