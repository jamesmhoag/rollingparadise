// npm test: every test file, several at once (one per core, up to RP_JOBS, default 4), each in its own process with a
// time limit (RP_TEST_LIMIT seconds, default 180 for now, 60 once every file is in budget): a file that runs past it is stopped and counted as failed, named, so
// a slow or hung file never holds the run up (docs/TESTING.md TS-8, TS-12). Files over the 30 s budget are listed at the end.
// The rule tests name stock numbers (a 2¢ skip, a 25¢ chip on floor 3), so they run on the content as the tables have
// it (RP_CONTENT=stock). The whole-game tests then run again on the content the game ships with (content/overrides.js laid
// over it), so a Build-mode export that breaks a run, a hover or the text is caught here.
//   npm test                 every file
//   npm test -- chips sim    only these (on whichever content they run on)
//   npm run test:changed     only the tests the change since the last full run touches (TS-13, tools/impact.mjs)
// Before publishing, npm run predeploy also checks the commercials' frames are current (tests/reels.mjs).
// Every change to the game comes with its tests (docs/TESTING.md): new checks for what is new, obsolete ones deleted,
// and the ones it touches brought up to date.
import { spawn } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { impacted, buildMap, GUARDS, ROOT } from '../tools/impact.mjs';

const STOCK = ['sim', 'simday', 'nosim', 'marks', 'kits', 'round19', 'round21', 'round24', 'round25', 'fieldhelp', 'rollers', 'signs', 'ascent', 'flip', 'phases', 'chips', 'round13', 'tilts', 'round15', 'round16', 'round17', 'tuning', 'round18', 'coupons', 'text', 'build',
  'trickmaker', 'chipmaker', 'chipwork', 'movers', 'keep', 'opponents', 'tuner', 'testtable', 'paint', 'pit', 'assets', 'chipterms', 'puddle', 'guidance', 'restore', 'stacks', 'flavor', 'music', 'sfx', 'idle', 'fxchips', 'debt', 'refill', 'bizcards', 'packing', 'fastcar', 'globall', 'globall-engine', 'kickball', 'dribblehoops', 'gridiron', 'beastrace', 'animation', 'anim-run', 'moves', 'body', 'variety', 'broadcast', 'book', 'devmode', 'dupes', 'syntax', 'highlights', 'archive', 'bookmath', 'bookshow', 'trades', 'athletes', 'powerstack', 'sportnet', 'requirements', 'determinism'];
const SHIPPED = ['sim', 'fieldhelp', 'ascent', 'text', 'build', 'assets', 'guidance', 'content', 'fxchips'];
const EXTRA = process.argv.includes('--predeploy') ? ['reels'] : []; // (npm run predeploy: the commercials' frames, on the shipped content)
const LIMIT = Number(process.env.RP_TEST_LIMIT) || 180, BUDGET = 30, // (180 s for now, while the files the run lists as over budget are cut down; then 60 s, TS-8)
  JOBS = Math.max(1, Number(process.env.RP_JOBS) || Math.min(4, os.availableParallelism?.() ?? os.cpus().length));
const only = process.argv.slice(2).filter((a) => !a.startsWith('--')), CHANGED = process.argv.includes('--changed');
// the longest first, so the short ones fill in round them (seconds on a slow two-core machine; a guess for new files)
const COST = { kickball: 600, globall: 400, broadcast: 400, book: 300, bookshow: 300, highlights: 250, gridiron: 200, trades: 200, sim: 150, packing: 150, sportnet: 150, round17: 150, fastcar: 130, 'globall-engine': 110, 'anim-run': 100, bookmath: 100, coupons: 85 };
const jobs = [...STOCK.map((name) => ({ name, label: 'stock content', env: { RP_CONTENT: 'stock' } })), ...[...SHIPPED, ...EXTRA].map((name) => ({ name, label: 'shipped content', env: { RP_CONTENT: '' } }))]
  .filter((j) => !only.length || only.includes(j.name)).sort((a, b) => (COST[b.name] ?? 10) - (COST[a.name] ?? 10));
for (const j of jobs) j.key = `${j.name}|${j.label}`;
// npm run test:changed (TS-13): only the tests the change since the last full run touches, and the guards
let pick = jobs, full = !only.length && !CHANGED;
if (CHANGED) { const imp = impacted();
  for (const w of imp.why.slice(0, 30)) console.log(`  ${w}`); if (imp.why.length > 30) console.log(`  … and ${imp.why.length - 30} more`);
  for (const u of imp.untested) console.log(`  untested: ${u}`);
  if (imp.all) { console.log('a change every test may see: running them all'); full = true; }
  else { const names = new Set([...imp.keys].map((k) => k.split('|')[0])); pick = jobs.filter((j) => imp.keys.has(j.key) || GUARDS.includes(j.name) || imp.keys.has(`${j.name}|new`) && names.has(j.name)); console.log(`${pick.length} of ${jobs.length} test file(s) touched by the change`); } }
// a full run records what each test ran, for the next changed run's map (tools/impact.mjs)
const COV = join(ROOT, '.cache', 'impact-cov'), HOOK = new URL('../tools/cov-hook.mjs', import.meta.url).href; if (full) { rmSync(COV, { recursive: true, force: true }); for (const j of pick) j.cov = join(COV, j.key.replace(/[^a-z0-9-]+/gi, '_')); }

const run = (j) => new Promise((done) => {
  const t0 = Date.now(), p = spawn(process.execPath, [...(j.cov ? ['--import', HOOK] : []), fileURLToPath(new URL(`./${j.name}.mjs`, import.meta.url))], { env: { ...process.env, ...j.env, ...(j.cov ? { RP_COV_DIR: j.cov } : {}) } });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  const timer = setTimeout(() => { j.timedOut = true; p.kill('SIGKILL'); }, LIMIT * 1000);
  p.on('close', (code) => { clearTimeout(timer); j.secs = (Date.now() - t0) / 1000; j.ok = code === 0 && !j.timedOut; j.out = out; done(); });
});
let next = 0;
const worker = async () => { while (next < pick.length) { const j = pick[next++]; await run(j);
  const head = `${j.ok ? 'ok  ' : 'FAIL'} ${j.name} (${j.label}, ${j.secs.toFixed(0)} s)${j.timedOut ? ` — stopped after the ${LIMIT} s limit` : ''}`;
  console.log(j.ok ? head : `\n${head}\n${j.out.trimEnd().split('\n').slice(-40).join('\n')}\n`); } };
const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(JOBS, pick.length) }, worker));
if (full) { buildMap(pick); rmSync(COV, { recursive: true, force: true }); console.log('the map of what each test runs is made (npm run test:changed reads it)'); }
const failed = pick.filter((j) => !j.ok);
console.log(`\nslowest: ${pick.slice().sort((a, b) => b.secs - a.secs).slice(0, 8).map((j) => `${j.name} ${j.secs.toFixed(0)} s`).join(', ')}`);
const over = pick.filter((j) => j.secs > BUDGET); if (over.length) console.log(`over the ${BUDGET} s budget (TS-8, TS-12: cut what they check down to the code that carries it): ${over.map((j) => j.name).join(', ')}`);
console.log(`${pick.length} test file(s) in ${((Date.now() - t0) / 60000).toFixed(1)} min on ${Math.min(JOBS, pick.length)} at once`);
if (failed.length) { console.log(`${failed.length} failed: ${failed.map((j) => `${j.name} (${j.label})`).join(', ')}`); process.exit(1); }
console.log('all tests passed');
