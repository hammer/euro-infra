import { execFileSync, spawnSync } from 'child_process';
import { parse as parseYaml } from 'yaml';

export type EventKind = 'added' | 'changed' | 'removed' | 'renamed';

export interface FieldChange {
  path: string;
  before?: string;
  after?: string;
  op: 'added' | 'changed' | 'removed';
}

export interface ChangeEvent {
  kind: EventKind;
  date: string;
  timestamp: string;
  commitSha: string;
  commitSubject: string;
  subject: string;
  href?: string;
  fields?: FieldChange[];
}

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf-8', maxBuffer: 32 * 1024 * 1024 });
}

function gitOrNull(...args: string[]): string | null {
  try {
    return git(...args);
  } catch {
    return null;
  }
}

function batchFetchBlobs(refs: string[]): Map<string, string | null> {
  const result = new Map<string, string | null>();
  if (refs.length === 0) return result;
  const out = spawnSync('git', ['cat-file', '--batch'], {
    input: Buffer.from(refs.join('\n') + '\n'),
    maxBuffer: 128 * 1024 * 1024,
  });
  if (out.status !== 0 && !out.stdout) return result;
  const buf: Buffer = out.stdout;
  let pos = 0;
  for (const ref of refs) {
    if (pos >= buf.length) {
      result.set(ref, null);
      continue;
    }
    const nl = buf.indexOf(0x0a, pos);
    if (nl < 0) {
      result.set(ref, null);
      break;
    }
    const header = buf.slice(pos, nl).toString('utf-8');
    pos = nl + 1;
    if (header.endsWith(' missing')) {
      result.set(ref, null);
      continue;
    }
    const size = parseInt(header.split(' ').pop()!, 10);
    if (Number.isNaN(size)) {
      result.set(ref, null);
      continue;
    }
    const content = buf.slice(pos, pos + size).toString('utf-8');
    pos += size;
    if (buf[pos] === 0x0a) pos += 1;
    result.set(ref, content);
  }
  return result;
}

export function fmtValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    const s = String(v);
    return s.length > 90 ? s.slice(0, 89) + '…' : s;
  }
  if (Array.isArray(v)) {
    return `${v.length} item${v.length === 1 ? '' : 's'}`;
  }
  if (typeof v === 'object') {
    const obj = v as Record<string, unknown>;
    if (typeof obj.title === 'string') return fmtValue(obj.title);
    if (typeof obj.amount === 'string') return obj.amount;
    if (typeof obj.label === 'string' && typeof obj.value === 'string') {
      return `${obj.label}: ${obj.value}`;
    }
    if (typeof obj.name === 'string') return obj.name;
    const keys = Object.keys(obj);
    if (keys.length === 0) return '{…}';
    const firstStr = keys.find((k) => typeof obj[k] === 'string');
    if (firstStr) return `${firstStr}: ${fmtValue(obj[firstStr])}`;
    return `${keys[0]}: ${fmtValue(obj[keys[0]!])}`;
  }
  return String(v);
}

const PROGRAMME_FIELDS = ['status', 'target_opening', 'budget', 'length_km', 'sponsor', 'operator', 'countries'];
const PROJECT_FIELDS = ['status', 'target_window', 'contractor', 'location', 'country', 'countries', 'flagship', 'date'];

export function diffRecord(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
  kind: 'programme' | 'project'
): FieldChange[] {
  const fields = kind === 'programme' ? PROGRAMME_FIELDS : PROJECT_FIELDS;
  const changes: FieldChange[] = [];
  if (!before || !after) return changes;

  for (const key of fields) {
    const b = before[key];
    const a = after[key];
    if (JSON.stringify(b) === JSON.stringify(a)) continue;
    if (b === undefined && a !== undefined) {
      changes.push({ path: key, after: fmtValue(a), op: 'added' });
    } else if (b !== undefined && a === undefined) {
      changes.push({ path: key, before: fmtValue(b), op: 'removed' });
    } else {
      changes.push({ path: key, before: fmtValue(b), after: fmtValue(a), op: 'changed' });
    }
  }

  // News additions on programmes
  if (kind === 'programme') {
    const bNews = Array.isArray(before.news) ? (before.news as Array<{ url?: string; title?: string }>) : [];
    const aNews = Array.isArray(after.news) ? (after.news as Array<{ url?: string; title?: string }>) : [];
    const bUrls = new Set(bNews.map((n) => n.url ?? n.title));
    for (const item of aNews) {
      if (!bUrls.has(item.url ?? item.title)) {
        changes.push({ path: 'news', after: fmtValue(item), op: 'added' });
      }
    }
  }

  return changes;
}

function classifyPath(path: string): { kind: 'programme' | 'project'; programme?: string; slug?: string } | null {
  const prog = path.match(/^data\/programmes\/([^/]+)\.yaml$/);
  if (prog) return { kind: 'programme', slug: prog[1] };
  const proj = path.match(/^data\/projects\/([^/]+)\/([^/]+)\.yaml$/);
  if (proj) return { kind: 'project', programme: proj[1], slug: proj[2] };
  return null;
}

export function buildChangelog(since = '6 months ago'): ChangeEvent[] {
  const raw = gitOrNull('log', `--since=${since}`, '--pretty=format:%H%x01%P%x01%cI%x01%s', '--', 'data/');
  if (!raw || !raw.trim()) return [];

  const commits = raw
    .trim()
    .split('\n')
    .map((line) => {
      const [sha, parents, isoDate, ...subj] = line.split('\x01');
      return {
        sha: sha!,
        parent: (parents ?? '').trim().split(/\s+/).filter(Boolean)[0] ?? null,
        isoDate: isoDate!,
        utcDate: new Date(isoDate!).toISOString().slice(0, 10),
        subject: subj.join('\x01'),
      };
    });

  const commitFiles = commits.map((c) => {
    const out = gitOrNull('show', '--name-status', '--find-renames', '--pretty=format:', '-m', '--first-parent', c.sha, '--', 'data/');
    const files: Array<{ status: string; path: string; oldPath?: string }> = [];
    for (const line of (out ?? '').trim().split('\n')) {
      if (!line.trim()) continue;
      const parts = line.split('\t');
      const st = parts[0]!;
      if (st.startsWith('R')) files.push({ status: 'R', oldPath: parts[1], path: parts[2]! });
      else files.push({ status: st[0]!, path: parts[1]! });
    }
    return { commit: c, files };
  });

  const refs = new Set<string>();
  for (const { commit, files } of commitFiles) {
    for (const f of files) {
      if (!classifyPath(f.path)) continue;
      if (f.status !== 'D') refs.add(`${commit.sha}:${f.path}`);
      if (commit.parent && f.status !== 'A') refs.add(`${commit.parent}:${f.oldPath ?? f.path}`);
    }
  }
  const blobs = batchFetchBlobs([...refs]);
  const parseRef = (ref: string): Record<string, unknown> | null => {
    const txt = blobs.get(ref);
    if (!txt) return null;
    try {
      return parseYaml(txt) as Record<string, unknown>;
    } catch {
      return null;
    }
  };

  const events: ChangeEvent[] = [];
  for (const { commit, files } of commitFiles) {
    for (const f of files) {
      const info = classifyPath(f.path);
      if (!info) continue;
      const after = f.status !== 'D' ? parseRef(`${commit.sha}:${f.path}`) : null;
      const before = commit.parent && f.status !== 'A' ? parseRef(`${commit.parent}:${f.oldPath ?? f.path}`) : null;
      const name = String(after?.name ?? before?.name ?? info.slug);
      const href =
        info.kind === 'programme'
          ? `/programmes/${info.slug}`
          : `/projects/${info.programme}/${info.slug}`;

      if (f.status === 'A') {
        events.push({
          kind: 'added',
          date: commit.utcDate,
          timestamp: commit.isoDate,
          commitSha: commit.sha.slice(0, 7),
          commitSubject: commit.subject,
          subject: name,
          href,
        });
      } else if (f.status === 'D') {
        events.push({
          kind: 'removed',
          date: commit.utcDate,
          timestamp: commit.isoDate,
          commitSha: commit.sha.slice(0, 7),
          commitSubject: commit.subject,
          subject: name,
        });
      } else {
        const fields = diffRecord(before, after, info.kind);
        if (fields.length > 0) {
          events.push({
            kind: 'changed',
            date: commit.utcDate,
            timestamp: commit.isoDate,
            commitSha: commit.sha.slice(0, 7),
            commitSubject: commit.subject,
            subject: name,
            href,
            fields,
          });
        }
      }
    }
  }

  return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
