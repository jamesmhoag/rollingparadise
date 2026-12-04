// What the Book's TVs take time to make, made without stalling the page. A broadcast's costly part is a game played out
// from its seed (a studio show plays half a dozen for its highlights, a race runs a whole Grand Prix): each is played
// once a run and kept (played.js once(); costly() here is the same). Built through soon(), a channel is made between
// frames: each turn plays one game at most past its time slice, then gives the page back and comes again, building the
// channel over from the start with every game played so far (the builds are deterministic, so it comes out as it
// would have in one go). ready() is the same build, run at once only if every game it needs has been played.
// steps() is for work made a little at a time that is not games (the commercials' pictures, ui/channels/adreel.js).
// Away from a page (the checks, Node) there are no frames to keep: everything is made at once, as it is asked for.
import { once, setPlayGate, forgetPlayed } from '../../played.js';

export const LIVE = typeof document !== 'undefined' && typeof requestAnimationFrame === 'function';
const PENDING = { pending: true };
let until = null, made = 0; // the time slice of the build running now (performance.now() ms; -1: none at all, ready()), and the games it has played
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// (a build in slices always plays one game a turn, however long the rest of it took: so it always gets there)
setPlayGate(() => { if (until == null) return; if (until < 0 || (made > 0 && clock() > until)) throw PENDING; made++; });
export const costly = once;
// build() with a slice of ms (-1: only what is played) → { v }, or null if a game was still to be played
function attempt(build, ms) {
  const was = [until, made]; until = ms < 0 ? -1 : clock() + ms; made = 0;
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
  let v = null, asked = false;
  return () => { if (v != null) return v; if (!LIVE || until != null) return (v = build()); if (!asked) { asked = true; soon(key, build, (x) => { v = x; }); } return v; };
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
// (between turns a frame is drawn, so the page keeps moving while the games are played; steps() wait for the page to
// be idle, and take only what it has spare)
const turn = (f) => (typeof document !== 'undefined' && document.hidden ? setTimeout(f, 0) : requestAnimationFrame(() => setTimeout(f, 0)));
// (and when the page is never idle, a step a tenth of a second all the same)
const idle = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback((d) => f(d), { timeout: 100 }) : turn(f));
function pump() {
  if (pumping || !line.length) return; pumping = true;
  (line[0].step ? idle : turn)((d) => {
    pumping = false; const j = line[0]; if (!j) return;
    let r;
    try {
      if (j.step) { const t0 = clock(), spare = d?.timeRemaining ? () => d.timeRemaining() > 1 : () => clock() - t0 < SLICE; let v; do v = j.step(); while (v === undefined && spare()); r = v === undefined || v === WAIT ? null : { v }; }
      else r = ++j.turns < TURNS ? attempt(j.build, SLICE) : { v: j.build() };
    } catch (e) { r = { failed: e }; }
    if (r) { line.splice(line.indexOf(j), 1); jobs.delete(j.key);
      if (r.failed) console.error('TV: a channel failed to build', r.failed); else for (const d of j.done) d(r.v); }
    pump();
  });
}
