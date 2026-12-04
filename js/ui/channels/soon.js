// What the Book's TVs take time to make, made without stalling the page. A broadcast's costly part is a game played out
// from its seed (a studio show plays half a dozen for its highlights, a race runs a whole Grand Prix): each is wrapped
// in costly(key, make), which keeps what it makes. Built through soon(), a channel is made between frames: each turn
// runs one costly game at most past its time slice, then gives the page back and comes again, building the channel
// over from the start with every game it has kept so far (the builds are deterministic, so it comes out as it would
// have in one go). ready() is the same build, run at once only if everything it needs is already kept.
// Away from a page (the checks, Node) there are no frames to keep: everything is made at once, as it is asked for.
import { kept } from '../../util.js';

export const LIVE = typeof document !== 'undefined' && typeof requestAnimationFrame === 'function';
const games = new Map(), KEEP = 64; // (each a game played out: a few hundred kilobytes to a few megabytes)
const PENDING = { pending: true };
let until = null, made = 0; // the time slice of the build running now (performance.now() ms; -1: none at all, ready()), and the games it has made
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// (a build in slices always makes one game a turn, however long the rest of it took: so it always gets there)
export const costly = (key, make) => kept(games, key, () => { if (until != null && (until < 0 || (made > 0 && clock() > until))) throw PENDING; made++; return make(); }, KEEP);
// build() with a slice of ms (-1: only what is kept) → { v }, or null if a costly game was still to be made
function attempt(build, ms) {
  const was = [until, made]; until = ms < 0 ? -1 : clock() + ms; made = 0;
  try { return { v: build() }; } catch (e) { if (e === PENDING) return null; throw e; } finally { [until, made] = was; }
}
// (the checks: build() made a game a turn, as a page makes it, all at once) → it, and how many turns it took
export function inTurns(build) { for (let n = 1; n < TURNS; n++) { const r = attempt(build, 0); if (r) return { v: r.v, turns: n }; } return { v: build(), turns: TURNS }; }
export const forget = () => games.clear();
// build() now if all it needs is kept (or away from a page), else null, its games queued to be made (want)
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
// for first (what has just come on screen matters more than what was queued before it).
const line = [], jobs = new Map(); let pumping = false;
const TURNS = 120; // (a build that has not got there in this many turns, its games let go as fast as it makes them, is made in one go)
const SLICE = 8; // ms of a frame a build may take before it gives the page back (one game may run past it)
export function soon(key, build, done = null) {
  if (!LIVE) { const v = build(); done?.(v); return; }
  let j = jobs.get(key);
  if (!j) { j = { key, build, done: [], turns: 0 }; jobs.set(key, j); } else line.splice(line.indexOf(j), 1);
  line.unshift(j); if (done) j.done.push(done);
  pump();
}
// (between turns a frame is drawn, so the page keeps moving while the games are played)
const turn = (f) => (typeof document !== 'undefined' && document.hidden ? setTimeout(f, 0) : requestAnimationFrame(() => setTimeout(f, 0)));
function pump() {
  if (pumping || !line.length) return; pumping = true;
  turn(() => {
    pumping = false; const j = line[0]; if (!j) return;
    let r; try { r = ++j.turns < TURNS ? attempt(j.build, SLICE) : { v: j.build() }; } catch (e) { r = { failed: e }; }
    if (r) { line.splice(line.indexOf(j), 1); jobs.delete(j.key);
      if (r.failed) console.error('TV: a channel failed to build', r.failed); else for (const d of j.done) d(r.v); }
    pump();
  });
}
