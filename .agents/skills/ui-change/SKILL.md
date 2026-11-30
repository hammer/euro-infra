---
name: ui-change
description: Change, fix, or review layouts, tables, filters, search, or styles in Euro Infra Index while preserving zero mobile horizontal overflow and semantic table accessibility.
---

# UI Change

1. Keep `600px` as the phone breakpoint and `880px` as the medium table-trim breakpoint (matching `src/styles/global.css`).
2. Keep tables as semantic `<table>` elements driven by `data-*` attributes for client-side sorting and filtering.
3. Ensure long URLs, contractor lists, and milestone text carry `overflow-wrap: anywhere` so narrow viewports (down to 320px) never overflow horizontally.
4. Keep touch form controls at `font-size: 16px` under `@media (pointer: coarse)` to avoid iOS Safari auto-zoom.
5. Verify both desktop and mobile rendering after `npm run build`.
