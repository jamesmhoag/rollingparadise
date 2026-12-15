// What the Book's TVs take time to make, made without stalling the page. A broadcast's costly part is a game played out
// from its seed (a studio show plays half a dozen for its highlights, a race runs a whole Grand Prix): each is played
// once a run and kept (played.js once(); costly() here is the same). Built through soon(), a channel is made between
// frames: each turn plays one game at most past its time slice, then gives the page back and comes again, building the
// channel over from the start with every game played so far (the builds are deterministic, so it comes out as it
// would have in one go). ready() is the same build, run at once only if every game it needs has been played.
// steps() is for work made a little at a time that is not games (the commercials' pictures, ui/channels/adreel.js).
// TV-18 a game that can be played anywhere (once(key, make, job), js/sport/work.js) is not played on the page at all:
// it is posted to a worker on another core, and the build that wanted it waits, untried, until it comes back (the
// page drawing on meanwhile, the set showing what it showed, or snow). A few workers play at once, so the wall's sets
// are made side by side. Where there are no workers (or one fails, or Build mode has changed the content on the page),
// the games are played here as before, a game a turn.
// Away from a page (the checks, Node) there are no frames to keep: everything is made at once, as it is asked for.
import { once, setPlayGate, forgetPlayed, putPlayed, simKey } from '../../played.js';
import { liveEdits } from '../../data.js';

export const LIVE = typeof document !== 'undefined' && typeof requestAnimationFrame === 'function';
const PENDING = { pending: true };
let until = null, made = 0; // the time slice of the build running now (performance.now() ms; -1: none at all, ready()), and the games it has played
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// (a build in slices always plays one game a turn, however long the rest of it took: so it always gets there; a game
// with a job goes to a worker instead, and the build waits for it)
let waits = false; // (whether the attempt running now stopped for a game being played on another core)
setPlayGate((key, job) => {
  if (until == null) return;
  if (job && !local.has(key) && workers()) { if (!away.has(key)) send(key, job); waits = true; throw PENDING; }
  if (until < 0 || (made > 0 && clock() > until)) throw PENDING; made++;
});
// The workers (a few, one core each, leaving one for the page) and the games out with them
const away = new Map(), WORKERS = [], local = new Set(); let broken = false;
const CORES = LIVE && typeof Worker !== 'undefined' ? Math.max(1, Math.min(3, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2) - 1)) : 0;
function workers() {
  if (!CORES || broken || liveEdits()) return null;
  if (!WORKERS.length) for (let i = 0; i < CORES; i++) {
    let w; try { w = new Worker(new URL('../../sport/worker.js', import.meta.url), { type: 'module' }); } catch { broken = true; return null; }
    w.out = 0; w.onmessage = ({ data }) => { w.out--; back(data); }; w.onerror = (e) => { e.preventDefault?.(); fail(`a worker failed: ${e.message || e}`); }; WORKERS.push(w);
  }
  return WORKERS;
}
// (the workers let go once nothing has been out with them for IDLE ms: each holds a whole copy of the sports engine, and
// they are made again when a game is next sent out)
const IDLE = 15000; let idleTimer = null;
function idleCheck() { clearTimeout(idleTimer); idleTimer = null; if (away.size || !WORKERS.length) return; idleTimer = setTimeout(() => { if (away.size) return; for (const w of WORKERS) w.terminate(); WORKERS.length = 0; }, IDLE); }
function send(key, job) {
  clearTimeout(idleTimer); away.set(key, job); const w = WORKERS.reduce((a, b) => (b.out < a.out ? b : a)); w.out++; w.postMessage({ key, job });
}
// a job for a worker that is not a game a build waits on (a circuit's ground): → a promise of its result, or null
// where there are no workers
const waiters = new Map();
export function awayJob(key, job) { if (!workers()) return null; clearTimeout(idleTimer); return new Promise((res, rej) => { waiters.set(key, { res, rej }); away.set(key, job); const w = WORKERS.reduce((a, b) => (b.out < a.out ? b : a)); w.out++; w.postMessage({ key, job }); }); }
function back({ key, v, error }) {
  const job = away.get(key); away.delete(key); if (!away.size) idleCheck();
  const wt = waiters.get(key); if (wt) { waiters.delete(key); if (error) wt.rej(new Error(error)); else wt.res(v); return; }
  if (error) { console.warn('TV: a game played on another core failed; playing it here', key, error); local.add(key); }
  else { putPlayed(key, v);
    // (a league game's plays are kept under its own playing too, as the sport's script(…, keep) keeps them)
    if (job?.[0] === 'script') putPlayed(simKey(job[1], v.seed, v.s, job[1] === 'globall' ? v.formations : v.teams), v); }
  for (const j of line) j.waiting = false; pump();
}
// (no workers after all: everything out with them is played here, and every build tried again)
function fail(why) { if (broken) return; broken = true; console.warn(`TV: ${why}; the games are played on the page`); for (const w of WORKERS) w.terminate(); away.clear(); for (const wt of waiters.values()) wt.rej(new Error(why)); waiters.clear(); for (const j of line) j.waiting = false; pump(); }
export const gamesAway = () => away.size;
export const costly = once;
// A point a build in slices may stop at and come back to, for work that is not a game but costs like one (a clip's
// trim, drawn frame by frame till its play is in the picture): it counts as a game played, its result kept by its
// own maker so the build finds it done when it comes back
export function turnPoint() { if (until == null) return; if (until < 0 || (made > 0 && clock() > until)) throw PENDING; made++; }
// build() with a slice of ms (-1: only what is played) → { v }, or null if a game was still to be played
function attempt(build, ms) {
  const was = [until, made]; until = ms < 0 ? -1 : clock() + ms; made = 0; waits = false;
  try { return { v: build() }; } catch (e) { if (e === PENDING) return null; throw e; } finally { [until, made] = was; }
}
// (the checks: build() made a game a turn, as a page makes it, all at once) → it, and how many turns it took
export function inTurns(build) { for (let n = 1; n < TURNS; n++) { const r = attempt(build, 0); if (r) return { v: r.v, turns: n }; } return { v: build(), turns: TURNS }; }
export const forget = forgetPlayed;
// build() now if every game it needs has been played (or away from a page), else null, its games queued (want)
export function ready(key, build, want = true) {
  if (!LIVE || until != null) return build(); // (inside a build already: a part of it)
  const r = attempt(build, -1); if (r) return r.v;
  if (want) soon(key, build);
  return null;
}
// A value made a slice at a time: get() → it, or null until it is made (asking for it the first time)
export function lazy(key, build) {
  let v = null, asked = -1; // (asked: the generation it was queued in; queued builds let go (dropQueued), it asks again)
  return () => { if (v != null) return v; if (!LIVE || until != null) return (v = build()); if (asked !== GEN) { asked = GEN; soon(key, build, (x) => { v = x; }); } return v; };
}
// Make build() a slice at a time; done(value) when it is made. The builds wait in line, one at a time, the latest asked
// for first (what has just come on screen matters more than what was queued before it); steps() wait behind them all.
const line = [], jobs = new Map(); let pumping = false;
const TURNS = 120; // (a build that has not got there in this many turns is made in one go)
const SLICE = 8; // ms of a frame a build may take before it gives the page back (one game may run past it)
export function soon(key, build, done = null) {
  if (!LIVE) { const v = build(); done?.(v); return; }
  let j = jobs.get(key);
  if (!j) { j = { key, build, done: [], turns: 0 }; jobs.set(key, j); } else line.splice(line.indexOf(j), 1);
  line.unshift(j); if (done) j.done.push(done);
  pump();
}
// Work done a step at a time when nothing more pressing waits: step() → undefined while there is more, WAIT while it
// waits on something else (it is asked again next turn), else what it made (done(it)); each turn takes as many steps
// as fit its slice. (Away from a page: all of it, now.)
export const WAIT = Symbol('wait');
export function steps(key, step, done = null) {
  if (!LIVE) { let v; while ((v = step()) === undefined || v === WAIT); done?.(v); return; }
  if (jobs.has(key)) return;
  const j = { key, step, done: done ? [done] : [] }; jobs.set(key, j); line.push(j); pump();
}
export const pending = (key) => jobs.has(key);
// A new floor: the builds still queued for the last one are let go (their sets are gone with it; a set on now asks for
// its own afresh). Left queued, a build waiting on a game held its whole channel, and every floor's added to the pile.
let GEN = 0;
export function dropQueued() { line.length = 0; jobs.clear(); GEN++; }
export const queued = () => jobs.size;
// (between turns a frame is drawn, so the page keeps moving while the games are played; steps() wait for the page to
// be idle, and take only what it has spare)
const turn = (f) => (typeof document !== 'undefined' && document.hidden ? setTimeout(f, 0) : requestAnimationFrame(() => setTimeout(f, 0)));
// (and when the page is never idle, a step a tenth of a second all the same)
const idle = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback((d) => f(d), { timeout: 100 }) : turn(f));
// (a build waiting on a game out with a worker is not tried again until a game comes back; each turn tries the builds
// that are not waiting, in line, while its slice lasts, so every set's next game is out at once)
function pump() {
  const first = line.find((x) => !x.waiting); if (pumping || !first) return; pumping = true;
  (first.step ? idle : turn)((d) => {
    pumping = false; const t0 = clock();
    for (const j of [...line]) {
      if (j.waiting || !jobs.has(j.key)) continue;
      if (j.step && j !== line.find((x) => !x.waiting)) continue; // (steps only when nothing else is in line before them)
      let r;
      try {
        if (j.step) { const spare = d?.timeRemaining ? () => d.timeRemaining() > 1 : () => clock() - t0 < SLICE; let v; do v = j.step(); while (v === undefined && spare()); r = v === undefined || v === WAIT ? null : { v }; }
        else { r = j.turns < TURNS ? attempt(j.build, SLICE) : { v: j.build() }; if (!r && waits) j.waiting = true; else j.turns++; }
      } catch (e) { r = { failed: e }; }
      if (r) { line.splice(line.indexOf(j), 1); jobs.delete(j.key);
        if (r.failed) console.error('TV: a channel failed to build', r.failed); else for (const dn of j.done) dn(r.v); }
      if (clock() - t0 > SLICE) break;
    }
    pump();
  });
}
