// Which tests a change touches (docs/TESTING.md TS-13). A full run (npm test) records, for each test file, the functions
// of the game's code it actually ran (Node's own coverage), and keeps a copy of the code as it was then. A changed run
// (npm run test:changed) compares the code now with that copy, line by line, finds the functions the changed lines are
// in, and runs the tests that ran those functions; the tests that cite a requirement whose line changed in docs/; and
// any test file that changed itself. A change it cannot place (top-level code every importer runs, a file it has no map
// for, the runner, an asset) runs every test that loaded that file, or all of them: it never quietly skips one.
// The map and the copy live in .cache/impact/ (not committed: each checkout makes its own with a full run).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync, cpSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, '.cache', 'impact'), MAP = join(CACHE, 'map.json'), SNAP = join(CACHE, 'snap');
const SKIP = new Set(['.git', 'node_modules', '.cache', 'tools/out']);
// what a change to these never changes a test's outcome (notes for people, the developer's scripts)
const INERT = [/^README\.md$/, /^tools\/(reports|audit)\//, /^tools\/(balance|trace|testprof)\.mjs$/, /^\.gitignore$/, /^\.github\//];
// what a change to these can change every test (the runner and its selection, the packages): run them all
const EVERYTHING = [/^tests\/all\.mjs$/, /^tools\/impact\.mjs$/, /^package(-lock)?\.json$/];
// the guards: quick, and about every file, so they always run
export const GUARDS = ['syntax', 'requirements', 'determinism', 'dupes'];

const sha = (s) => createHash('sha1').update(s).digest('hex');
function walk(dir, out = []) {
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name; if (SKIP.has(rel) || SKIP.has(e.name)) continue;
    if (e.isDirectory()) walk(rel, out); else out.push(rel);
  }
  return out;
}
const hashes = () => Object.fromEntries(walk('').map((f) => [f, sha(readFileSync(join(ROOT, f)))]));

// ---- the map, made from a full run's coverage: { at, files: { 'js/run.js': { loaded: [job…], fns: [[start, end, [job…]]…] } } }
export function buildMap(jobs) {
  const files = {}, names = jobs.map((j) => j.key);
  jobs.forEach((j, ji) => {
    if (!j.cov || !existsSync(j.cov)) return;
    for (const f of readdirSync(j.cov)) {
      let res; try { res = JSON.parse(readFileSync(join(j.cov, f), 'utf8')).result; } catch { continue; }
      for (const s of res) {
        if (!s.url.startsWith('file://')) continue; const rel = relative(ROOT, fileURLToPath(s.url)); if (rel.startsWith('..') || rel.startsWith('node_modules')) continue;
        const F = (files[rel] ||= { loaded: new Set(), fns: new Map() }); F.loaded.add(ji);
        for (const fn of s.functions) { const r = fn.ranges[0]; if (!r || r.count === 0) continue; const k = `${r.startOffset}:${r.endOffset}`; let e = F.fns.get(k); if (!e) F.fns.set(k, (e = new Set())); e.add(ji); }
      }
    }
  });
  const out = { at: new Date().toISOString(), jobs: names, hashes: hashes(), files: {} };
  for (const [rel, F] of Object.entries(files)) out.files[rel] = { loaded: [...F.loaded], fns: [...F.fns].map(([k, s]) => [...k.split(':').map(Number), [...s]]) };
  rmSync(CACHE, { recursive: true, force: true }); mkdirSync(SNAP, { recursive: true });
  for (const rel of Object.keys(out.hashes)) { if (/\.(js|mjs|md)$/.test(rel)) { mkdirSync(join(SNAP, dirname(rel)), { recursive: true }); cpSync(join(ROOT, rel), join(SNAP, rel)); } }
  writeFileSync(MAP, JSON.stringify(out));
  return out;
}

// the old file's changed lines (1-based, inclusive), from git's line diff of the copy against the file now
function changedLines(rel) {
  const r = spawnSync('git', ['diff', '--no-index', '--unified=0', '--no-color', join(SNAP, rel), join(ROOT, rel)], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const spans = []; for (const m of (r.stdout || '').matchAll(/^@@ -(\d+)(?:,(\d+))? \+\d+(?:,\d+)? @@/gm)) { const a = Number(m[1]), n = m[2] == null ? 1 : Number(m[2]); spans.push(n === 0 ? [a + 1, a] : [a, a + n - 1]); } // (n 0: lines added after line a)
  return spans;
}
const lineStarts = (src) => { const at = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') at.push(i + 1); return at; };

// → { all: bool, why: [..], keys: Set(job key), untested: [where] }
export function impacted() {
  if (!existsSync(MAP)) return { all: true, why: ['no map yet: a full run (npm test) makes one'], keys: new Set(), untested: [] };
  const map = JSON.parse(readFileSync(MAP, 'utf8')), now = hashes(), keys = new Set(), why = [], untested = [];
  const add = (idx, reason) => { for (const i of idx) keys.add(map.jobs[i]); if (idx.length && reason) why.push(reason); };
  const jobsOf = (name) => map.jobs.map((k, i) => [k, i]).filter(([k]) => k.split('|')[0] === name).map(([, i]) => i);
  const changed = [...new Set([...Object.keys(now), ...Object.keys(map.hashes)])].filter((f) => now[f] !== map.hashes[f]);
  let all = false;
  for (const rel of changed) {
    if (INERT.some((re) => re.test(rel))) continue;
    if (EVERYTHING.some((re) => re.test(rel))) { all = true; why.push(`${rel}: the runner or the packages`); continue; }
    if (/^tests\/[^/]+\.mjs$/.test(rel)) { const name = rel.slice(6, -4), own = jobsOf(name); if (own.length) add(own, `${rel}: the test itself`); else if (existsSync(join(ROOT, rel))) why.push(`${rel}: a new test file (runs on its own list)`), keys.add(`${name}|new`); }
    if (/^docs\/.+\.md$/.test(rel)) { // the requirement IDs on its changed lines, old and new, and the tests that cite them
      const r = spawnSync('git', ['diff', '--no-index', '--unified=0', '--no-color', join(SNAP, rel), join(ROOT, rel)], { encoding: 'utf8', maxBuffer: 1 << 28 });
      const ids = new Set(); for (const l of (r.stdout || '').split('\n')) if (/^[+-](?![+-])/.test(l)) for (const m of l.matchAll(/\b([A-Z]{1,4}\d?-\d+[a-z]?)\b/g)) ids.add(m[1]);
      for (const t of walk('tests').filter((f) => f.endsWith('.mjs'))) { const src = readFileSync(join(ROOT, t), 'utf8'); for (const id of ids) if (new RegExp(`\\b${id.replace('-', '\\-')}\\b`).test(src)) { add(jobsOf(t.slice(6, -4)), `${rel}: ${id} cited in ${t}`); break; } }
      continue; }
    const F = map.files[rel];
    if (!F) { if (/^tests\//.test(rel) || /^(js|content)\//.test(rel) && !existsSync(join(SNAP, rel))) { if (!existsSync(join(ROOT, rel))) continue; untested.push(`${rel} (new: no test loads it yet)`); continue; } all = true; why.push(`${rel}: no map for it`); continue; }
    if (!existsSync(join(ROOT, rel))) { add(F.loaded, `${rel}: deleted, every test that loaded it`); continue; }
    const old = readFileSync(join(SNAP, rel), 'utf8'), starts = lineStarts(old);
    for (const [a, b] of changedLines(rel)) {
      const s = starts[Math.min(a, starts.length) - 1] ?? old.length, e = b >= a ? (starts[b] ?? old.length) - 1 : s; // (an insertion: the point it went in at)
      // the innermost function the change is in (the source's own): none, top-level code, every test that loaded the
      // file; one some test ran, those tests; one no test ran, untested (TS-1: a check for it is missing)
      const fns = fnsAt(old, s, e);
      if (!fns.length) { add(F.loaded, `${rel}:${a}: top-level code, every test that loaded it`); continue; }
      for (const fnAt of fns) {
        const ran = F.fns.filter(([fs, fe]) => fs <= fnAt[0] + 1 && fe >= fnAt[1] - 1 && (fe - fs) <= (fnAt[1] - fnAt[0]) + 40); // (V8 starts a method at its name, the parser at its brackets)
        if (ran.length) add([...new Set(ran.flatMap((x) => x[2]))], `${rel}:${a}: in a function ${new Set(ran.flatMap((x) => x[2])).size} test file(s) ran`);
        else untested.push(`${rel}:${a} (no test runs this code)`); }
    }
  }
  return { all, why, keys, untested };
}
// the functions a change is in (declaration, expression, arrow, method): the innermost one that holds all of it, or, when
// it runs over more than one (or takes in an 'export' before one), each outermost one it touches → [[start, end]…],
// none for top-level code
const PARSED = new Map();
function fnsAt(src, s, e) {
  while (s < e && /\s/.test(src[s])) s++; while (e > s && /\s/.test(src[e])) e--;
  let ast = PARSED.get(src); if (!ast) { try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true }); } catch { return [[0, src.length]]; } PARSED.set(src, ast); } // (a file that does not parse: as if all one function)
  const kids = (n) => { const out = []; for (const k in n) { const v = n[k]; if (Array.isArray(v)) for (const c of v) { if (c && typeof c.type === 'string') out.push(c); } else if (v && typeof v === 'object' && typeof v.type === 'string') out.push(v); } return out; };
  const isFn = (n) => /Function/.test(n.type);
  let holder = null; // the innermost function holding all of [s, e]
  const down = (n) => { if (n.start > s || n.end < e) return; if (isFn(n)) holder = n; for (const c of kids(n)) down(c); };
  down(ast); if (holder) return [[holder.start, holder.end]];
  const touched = []; // otherwise the outermost functions it overlaps
  const over = (n) => { if (n.end < s || n.start > e) return; if (isFn(n)) { touched.push([n.start, n.end]); return; } for (const c of kids(n)) over(c); };
  over(ast); return touched;
}
