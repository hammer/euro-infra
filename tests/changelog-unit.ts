import assert from 'node:assert/strict';
import { buildChangelog, diffRecord, fmtValue } from '../src/data/changelog.js';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  console.log(`✓ ${name}`);
  passed++;
}

test('fmtValue: budget object renders amount', () => {
  assert.equal(fmtValue({ amount: '£87.7B–£102.7B', date: '2026-05' }), '£87.7B–£102.7B');
});

test('fmtValue: news object renders title', () => {
  assert.equal(fmtValue({ title: 'HS2 Reset Report Published', date: '2026-05-19' }), 'HS2 Reset Report Published');
});

test('fmtValue: long strings truncate cleanly', () => {
  const out = fmtValue('a'.repeat(120));
  assert.equal(out.length, 90);
  assert.ok(out.endsWith('…'));
});

test('diffRecord: detects status and news additions', () => {
  const before = { status: 'under-construction', news: [] };
  const after = {
    status: 'structurally-complete',
    news: [{ title: 'Chiltern Tunnel Civils Complete', url: 'https://www.hs2.org.uk/', date: '2026-01-15' }],
  };
  const changes = diffRecord(before, after, 'programme');
  assert.equal(changes.length, 2);
  assert.equal(changes[0]!.path, 'status');
  assert.equal(changes[1]!.path, 'news');
  assert.equal(changes[1]!.after, 'Chiltern Tunnel Civils Complete');
});

test('regression: buildChangelog runs over git history without placeholder leaks', () => {
  const events = buildChangelog('6 months ago');
  for (const ev of events) {
    for (const f of ev.fields ?? []) {
      assert.notEqual(f.after, '[object Object]');
      assert.notEqual(f.before, '[object Object]');
    }
  }
  console.log(`  (${events.length} git changelog event(s) checked)`);
});

console.log(`\nAll ${passed} changelog tests passing.`);
