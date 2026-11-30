import { existsSync, readFileSync, writeFileSync } from 'fs';
import { globSync } from 'glob';

export const STATES = ['flagged', 'filed', 'attached', 'rejected', 'deferred'] as const;
export type State = (typeof STATES)[number];

export interface LedgerEntry {
  id: string;
  state: State;
  reason?: string;
  source?: string;
  updated: string;
}

export interface Ledger {
  entries: Record<string, LedgerEntry>;
}

const DEFAULT_PATH = process.env.LEDGER || '.sweep-ledger.json';

export function loadLedger(path = DEFAULT_PATH): Ledger {
  if (!existsSync(path)) return { entries: {} };
  return JSON.parse(readFileSync(path, 'utf-8')) as Ledger;
}

export function saveLedger(ledger: Ledger, path = DEFAULT_PATH) {
  writeFileSync(path, JSON.stringify(ledger, null, 2) + '\n');
}

export function extractIds(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/https?:\/\/[^\s"'<>)\]]+/g)) {
    found.add(m[0].replace(/[.,;:]+$/, ''));
  }
  return [...found];
}

export function appearsInData(id: string, dataGlob = 'data/**/*.yaml'): boolean {
  const needle = id.trim();
  if (needle.length < 4) return false;
  for (const file of globSync(dataGlob)) {
    const content = readFileSync(file, 'utf-8');
    if (content.includes(needle)) return true;
  }
  return false;
}

export function checkLedger(ledger: Ledger, dataGlob = 'data/**/*.yaml'): string[] {
  const violations: string[] = [];
  for (const entry of Object.values(ledger.entries)) {
    if (!STATES.includes(entry.state)) {
      violations.push(`${entry.id}: unknown state "${entry.state}"`);
    } else if (entry.state === 'flagged') {
      violations.push(`${entry.id}: still flagged (needs terminal disposition)`);
    } else if (entry.state === 'filed' || entry.state === 'attached') {
      if (!appearsInData(entry.id, dataGlob)) {
        violations.push(`${entry.id}: marked ${entry.state} but not found in data/`);
      }
    } else if (entry.state === 'rejected' || entry.state === 'deferred') {
      if (!entry.reason?.trim()) {
        violations.push(`${entry.id}: marked ${entry.state} without a reason`);
      }
    }
  }
  return violations;
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const ledger = loadLedger();
  const now = new Date().toISOString();

  if (cmd === 'seed') {
    const file = rest[0];
    const text = file ? readFileSync(file, 'utf-8') : readFileSync(0, 'utf-8');
    const ids = extractIds(text);
    let added = 0;
    for (const id of ids) {
      if (!ledger.entries[id]) {
        ledger.entries[id] = { id, state: 'flagged', source: file ?? 'stdin', updated: now };
        added++;
      }
    }
    saveLedger(ledger);
    console.log(`Seeded ${added} new candidate(s) (${Object.keys(ledger.entries).length} total).`);
    return;
  }

  if (cmd === 'add') {
    const [id, ...reasonParts] = rest;
    if (!id) {
      console.error('Usage: npm run sweep-ledger -- add <id-or-url> [source]');
      process.exit(2);
    }
    if (!ledger.entries[id]) {
      ledger.entries[id] = { id, state: 'flagged', source: reasonParts.join(' ') || 'manual', updated: now };
      saveLedger(ledger);
    }
    console.log(`Added ${id}`);
    return;
  }

  if (cmd === 'set') {
    const [id, state, ...reasonParts] = rest;
    if (!id || !state || !STATES.includes(state as State)) {
      console.error(`Usage: npm run sweep-ledger -- set <id> <${STATES.join('|')}> [reason]`);
      process.exit(2);
    }
    if (!ledger.entries[id]) {
      console.error(`Candidate "${id}" not in ledger; seed or add it first.`);
      process.exit(2);
    }
    ledger.entries[id] = {
      ...ledger.entries[id]!,
      state: state as State,
      reason: reasonParts.join(' ') || undefined,
      updated: now,
    };
    saveLedger(ledger);
    console.log(`${id} -> ${state}${reasonParts.length ? ` (${reasonParts.join(' ')})` : ''}`);
    return;
  }

  if (cmd === 'check') {
    const counts: Record<State, number> = { flagged: 0, filed: 0, attached: 0, rejected: 0, deferred: 0 };
    for (const e of Object.values(ledger.entries)) {
      if (e.state in counts) counts[e.state]++;
    }
    const total = Object.keys(ledger.entries).length;
    console.log(
      `${total} candidate(s): ${counts.flagged} flagged, ${counts.filed} filed, ${counts.attached} attached, ${counts.rejected} rejected, ${counts.deferred} deferred`
    );
    const violations = checkLedger(ledger);
    if (violations.length) {
      for (const v of violations) console.error(`❌ ${v}`);
      process.exit(1);
    }
    console.log('✅ every candidate reached a terminal state.');
    return;
  }

  console.error('Usage: npm run sweep-ledger -- <seed|add|set|check> ...');
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
