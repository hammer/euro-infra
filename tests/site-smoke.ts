import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { globSync } from 'glob';

const htmlFiles = globSync('dist/**/*.html').sort();
assert.ok(htmlFiles.length >= 20, `Expected >=20 built HTML pages, got ${htmlFiles.length}`);

// Verify search index JSON
const searchRaw = readFileSync('dist/search-data.json', 'utf-8');
const searchItems = JSON.parse(searchRaw) as Array<{ kind: string; name: string; href: string }>;
assert.ok(searchItems.length >= 18, `Expected >=18 search entries, got ${searchItems.length}`);

// Verify every internal link resolves to a built file in dist/
let checkedLinks = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf-8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const href = m[1]!;
    if (href.startsWith('/_astro/')) continue;
    const target =
      href === '/'
        ? 'dist/index.html'
        : existsSync(`dist${href}`)
          ? `dist${href}`
          : `dist${href.replace(/\/$/, '')}/index.html`;
    assert.ok(existsSync(target), `Broken internal link ${href} in ${file} (missing ${target})`);
    checkedLinks++;
  }
}

console.log(`✓ ${htmlFiles.length} HTML pages verified, ${searchItems.length} search items, ${checkedLinks} internal links valid.`);
