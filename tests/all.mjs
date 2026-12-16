// npm test: every test file, several at once (one per core, up to RP_JOBS, default 4), each in its own process with a
// time limit (RP_TEST_LIMIT seconds, default 180 for now, 60 once every file is in budget): a file that runs past it is stopped and counted as failed, named, so
// a slow or hung file never holds the run up (docs/TESTING.md TS-8, TS-12). Files over the 30 s budget are listed at the end.
// The rule tests name stock numbers (a 2¢ skip, a 25¢ chip on floor 3), so they run on the content as the tables have
// it (RP_CONTENT=stock). The whole-game tests then run again on the content the game ships with (content/overrides.js laid
// over it), so a Build-mode export that breaks a run, a hover or the text is caught here.
//   npm test                 every file
//   npm test -- chips sim    only these (on whichever content they run on)
// Before publishing, npm run predeploy also checks the commercials' frames are current (tests/reels.mjs).
// Every change to the game comes with its tests (docs/TESTING.md): new checks for what is new, obsolete ones deleted,
// and the ones it touches brought up to date.
import { spawn } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const STOCK = ['sim', 'simday', 'nosim', 'marks', 'kits', 'round19', 'round21', 'round24', 'round25', 'fieldhelp', 'rollers', 'signs', 'ascent', 'flip', 'phases', 'chips', 'round13', 'tilts', 'round15', 'round16', 'round17', 'tuning', 'round18', 'coupons', 'text', 'build',
  'trickmaker', 'chipmaker', 'chipwork', 'movers', 'keep', 'opponents', 'tuner', 'testtable', 'paint', 'pit', 'assets', 'chipterms', 'puddle', 'guidance', 'restore', 'stacks', 'flavor', 'music', 'sfx', 'idle', 'fxchips', 'debt', 'refill', 'bizcards', 'packing', 'fastcar', 'globall', 'globall-engine', 'kickball', 'dribblehoops', 'gridiron', 'beastrace', 'animation', 'anim-run', 'moves', 'body', 'variety', 'broadcast', 'book', 'devmode', 'dupes', 'syntax', 'highlights', 'archive', 'bookmath', 'bookshow', 'trades', 'athletes', 'powerstack', 'sportnet', 'requirements', 'determinism'];
const SHIPPED = ['sim', 'fieldhelp', 'ascent', 'text', 'build', 'assets', 'guidance', 'content', 'fxchips'];
const EXTRA = process.argv.includes('--predeploy') ? ['reels'] : []; // (npm run predeploy: the commercials' frames, on the shipped content)
const LIMIT = Number(process.env.RP_TEST_LIMIT) || 180, BUDGET = 30, // (180 s for now, while the files the run lists as over budget are cut down; then 60 s, TS-8)
  JOBS = Math.max(1, Number(process.env.RP_JOBS) || Math.min(4, os.availableParallelism?.() ?? os.cpus().length));
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// the longest first, so the short ones fill in round them (seconds on a slow two-core machine; a guess for new files)
const COST = { kickball: 600, globall: 400, broadcast: 400, book: 300, bookshow: 300, highlights: 250, gridiron: 200, trades: 200, sim: 150, packing: 150, sportnet: 150, round17: 150, fastcar: 130, 'globall-engine': 110, 'anim-run': 100, bookmath: 100, coupons: 85 };
const jobs = [...STOCK.map((name) => ({ name, label: 'stock content', env: { RP_CONTENT: 'stock' } })), ...[...SHIPPED, ...EXTRA].map((name) => ({ name, label: 'shipped content', env: { RP_CONTENT: '' } }))]
  .filter((j) => !only.length || only.includes(j.name)).sort((a, b) => (COST[b.name] ?? 10) - (COST[a.name] ?? 10));

const run = (j) => new Promise((done) => {
  const t0 = Date.now(), p = spawn(process.execPath, [fileURLToPath(new URL(`./${j.name}.mjs`, import.meta.url))], { env: { ...process.env, ...j.env } });
  let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  const timer = setTimeout(() => { j.timedOut = true; p.kill('SIGKILL'); }, LIMIT * 1000);
  p.on('close', (code) => { clearTimeout(timer); j.secs = (Date.now() - t0) / 1000; j.ok = code === 0 && !j.timedOut; j.out = out; done(); });
});
let next = 0;
const worker = async () => { while (next < jobs.length) { const j = jobs[next++]; await run(j);
  const head = `${j.ok ? 'ok  ' : 'FAIL'} ${j.name} (${j.label}, ${j.secs.toFixed(0)} s)${j.timedOut ? ` — stopped after the ${LIMIT} s limit` : ''}`;
  console.log(j.ok ? head : `\n${head}\n${j.out.trimEnd().split('\n').slice(-40).join('\n')}\n`); } };
const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, worker));
const failed = jobs.filter((j) => !j.ok);
console.log(`\nslowest: ${jobs.slice().sort((a, b) => b.secs - a.secs).slice(0, 8).map((j) => `${j.name} ${j.secs.toFixed(0)} s`).join(', ')}`);
const over = jobs.filter((j) => j.secs > BUDGET); if (over.length) console.log(`over the ${BUDGET} s budget (TS-8, TS-12: cut what they check down to the code that carries it): ${over.map((j) => j.name).join(', ')}`);
console.log(`${jobs.length} test file(s) in ${((Date.now() - t0) / 60000).toFixed(1)} min on ${Math.min(JOBS, jobs.length)} at once`);
if (failed.length) { console.log(`${failed.length} failed: ${failed.map((j) => `${j.name} (${j.label})`).join(', ')}`); process.exit(1); }
console.log('all tests passed');
