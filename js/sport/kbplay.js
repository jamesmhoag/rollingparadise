// Kickball on the matchup engine (docs/MATCHUPS.md, "Kickball"): the pieces simulate() plays a ball in play with.
//   meet:     a matchup from its table (TUNING.kbMatch, content/kbmatch.js), between players (each their PAST in a skill,
//             content/kbskills.js) or a player and the ball (a thing: its own numbers in the four)
//   mover:    how a fielder or a runner gets about, from their PAST in a skill: the first step (power), the top speed
//             (speed), the turn back on a ball over the head (agility), the line taken (technique)
//   Track:    where every fielder is going and what they do, recorded as the play is decided, so the picture plays it
//             back (the replays and the close cameras are this, nothing made up after)
// Units are the field's: feet and seconds. A thing: { sk: { [skill]: { pow, agi, spd, tec } } }.
import { roll, tablePhase, basicPhase, sideValue, LOSE, COUNTER, ESCAPE } from './matchup.js';
import { TUNING } from '../content/tuning.js';

export { LOSE, COUNTER, ESCAPE };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TR = ['pow', 'agi', 'spd', 'tec'];
// a player's (or a thing's) four in a skill, the technique lifting the other three a little as Grid Iron's does
const PAST = new WeakMap(), MID = { pow: 0.5, agi: 0.5, spd: 0.5, tec: 0.5 };
const pastOf = (v) => { const lift = 0.15 * (v.tec - 0.5); return { pow: clamp(v.pow + lift, 0, 1.2), agi: clamp(v.agi + lift, 0, 1.2), spd: clamp(v.spd + lift, 0, 1.2), tec: v.tec }; };
// (kept per player and skill: a player's numbers do not change through a match)
export const past = (x, sk) => { const v = x?.sk?.[sk]; if (!v) return pastOf(MID); let m = PAST.get(v); if (!m) { m = pastOf(v); PAST.set(v, m); } return m; };
// the ball (or any thing) at x in all four (x: 0 easy … 1 as hard as it gets), as the skill it meets
export const thing = (skill, x) => ({ sk: { [skill]: { pow: x, agi: x, spd: x, tec: x } } });
// MX-7 … MX-10 a matchup from its table: A the engager(s), B the engaged (or none: it goes through). na, nb: a number
// each side's are multiplied by as they come into it (tired legs, a dive's stretch). → { rel: LOSE (the engager's
// result) | ESCAPE | COUNTER (the engaged's), play, counter (traits), gap }
const PHASES = new WeakMap(), BASIC_PHASE = basicPhase();
const phaseOf = (tb) => { if (!tb) return BASIC_PHASE; let ph = PHASES.get(tb); if (!ph) { ph = tablePhase(tb); PHASES.set(tb, ph); } return ph; };
// (a side's four in a skill as it comes in: one man's own, times n; several, the best man's whole and a share of each other's)
const side = (xs, sk, n, share) => {
  if (xs.length === 1) { const v = past(xs[0], sk); return n === 1 ? v : { pow: v.pow * n, agi: v.agi * n, spd: v.spd * n, tec: v.tec * n }; }
  const o = {}; for (const m of TR) o[m] = sideValue(xs.map((x) => past(x, sk)[m] * n), share); return o;
};
const leadOf = (x, sk, n) => { const v = past(x, sk); return n === 1 ? v : { pow: v.pow * n, agi: v.agi * n, spd: v.spd * n, tec: v.tec * n }; };
export function meet(rng, kind, A, B, na = 1, nb = 1) {
  const tb = TUNING.kbMatch?.[kind], T = TUNING.kickball, As = Array.isArray(A) ? A : [A], Bs = B == null ? [] : Array.isArray(B) ? B : [B], share = T.crowdShare ?? 0.3;
  const r = roll(rng, phaseOf(tb), { val: side(As, tb?.a, na, share), lead: leadOf(As[0], tb?.a, na), n: As.length }, Bs.length ? { val: side(Bs, tb?.b, nb, share), lead: leadOf(Bs[0], tb?.b, nb), n: Bs.length } : null, { sharp: T.pickSharp ?? 3, shift: T.contest ?? 1.6 });
  return { rel: r.rel, play: r.play.m, counter: r.counter?.m, gap: r.gap };
}

// How someone gets about (feet, seconds), from their PAST in a skill (chasing for a fielder, running for a runner):
//   vmax: top speed; acc: how long to reach it; turn: the time lost turning to go back (a ball over the head); line: how
//   much longer than straight their path is. o: the sport's base numbers (T.chase …)
export function mover(p, skill, T) {
  const k = past(p, skill);
  return { vmax: T.moveBase + T.moveSpd * k.spd, acc: Math.max(0.25, T.accBase - T.accPow * k.pow), turn: T.turnBase - T.turnAgi * k.agi, line: 1 + T.lineTec * (1 - k.tec) };
}
// the ground covered τ seconds after setting off (from a stand): up to speed over acc, then at it
export const covered = (m, tau) => (tau <= 0 ? 0 : tau < m.acc ? (m.vmax * tau * tau) / (2 * m.acc) : m.vmax * (tau - m.acc / 2));
// the time to cover d feet from a stand
export const timeFor = (m, d) => { const dAcc = (m.vmax * m.acc) / 2; return d <= dAcc ? Math.sqrt((2 * d * m.acc) / m.vmax) : m.acc + (d - dAcc) / m.vmax; };
// how long it takes someone at `at`, facing home, to get to `to`: their first step, the turn if it is behind them (back
// over the head), the run (a little longer than straight by their line)
export function reachTime(m, at, to, delay = 0, out = false) {
  const dx = to[0] - at[0], dy = (to[1] - at[1]) * (out ? -1 : 1), d = Math.hypot(dx, dy), back = d > 1 && dy > 0 && dy / d > 0.5; // (going back: away from home, deep; for the catcher, who faces out, toward the backstop)
  return delay + (back ? m.turn : 0) + timeFor(m, d * m.line);
}

// The fielders' record for the picture: for each fielder their runs (each from a place to a place, set off at t0 with
// their mover, so the picture can put them where the play had them at any moment) and what they do (acts: { t, act,
// res, at }: 'jump' (the first step, its read), 'dive', 'leap', 'catch', 'field', 'throw', 'take' (a throw taken at the
// bag), 'tag', 'cover', 'back' (backing up), 'watch')
export class Track {
  constructor(F) { this.F = {}; for (const [pos, f] of Object.entries(F)) this.F[pos] = { id: f.id, home: f.at.slice(), runs: [], acts: [], m: f.m }; }
  // (secs: a run that takes its own time, not their stride's: a dive's flight, carried at once and slowing to the ground)
  run(pos, t0, a, b, why, secs = 0) { const f = this.F[pos]; if (!f) return; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.5) return; f.runs.push({ t0, t1: t0 + (secs || timeFor(f.m, d * f.m.line)), a: a.slice(), b: b.slice(), why, ...(secs ? { secs } : {}) }); }
  act(pos, t, act, o = {}) { const f = this.F[pos]; if (f) f.acts.push({ t, act, ...o }); }
  out() { return this.F; }
}
// where a fielder is at t, by their record: the last run begun, along its line by their mover's ground covered
export function fielderAt(rec, t) {
  let at = rec.home;
  for (const r of rec.runs) { if (t < r.t0) break; const d = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), u = r.secs ? 1 - (1 - Math.min(1, (t - r.t0) / r.secs)) ** 2 : d ? Math.min(1, covered(rec.m, t - r.t0) / (d * rec.m.line)) : 1; at = [r.a[0] + (r.b[0] - r.a[0]) * u, r.a[1] + (r.b[1] - r.a[1]) * u]; }
  return at;
}
