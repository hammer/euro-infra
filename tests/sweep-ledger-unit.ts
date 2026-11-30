import assert from 'node:assert/strict';
import { checkLedger, extractIds, STATES, type Ledger } from '../scripts/sweep-ledger.js';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  console.log(`✓ ${name}`);
  passed++;
}

test('STATES contains all 5 dispositions', () => {
  assert.deepEqual([...STATES], ['flagged', 'filed', 'attached', 'rejected', 'deferred']);
});

test('extractIds extracts canonical URLs and strips trailing punctuation', () => {
  const ids = extractIds('Check https://www.hs2.org.uk/stations/old-oak-common/. Also https://www.gov.uk/government/speeches/hs2-reset, ok.');
  assert.deepEqual(ids, [
    'https://www.hs2.org.uk/stations/old-oak-common/',
    'https://www.gov.uk/government/speeches/hs2-reset',
  ]);
});

test('checkLedger flags unresolved and unreasoned entries', () => {
  const ledger: Ledger = {
    entries: {
      'https://example.com/a': { id: 'https://example.com/a', state: 'flagged', updated: '2026-11-30' },
      'https://example.com/b': { id: 'https://example.com/b', state: 'rejected', updated: '2026-11-30' },
      'https://example.com/c': { id: 'https://example.com/c', state: 'rejected', reason: 'out of scope', updated: '2026-11-30' },
    },
  };
  const violations = checkLedger(ledger, 'data/**/*.yaml');
  assert.equal(violations.length, 2);
});

console.log(`\nAll ${passed} sweep-ledger tests passing.`);
