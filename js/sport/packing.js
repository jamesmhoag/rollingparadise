// Prize Packing: the Sports Book's wrestling, played out for its TV. Pure logic, no DOM (docs/SPORTS-TV.md).
//
// A match is a run of shoots. One packer attacks and the other defends; each picks one of four moves for the depth
// they are at. At neutral a right guess blocks (the other packer attacks next) and a wrong one takes the defender down
// into the grip that was picked. From a grip (T1) and then a hold (T2) a right guess escapes, scoring for the attacker,
// and the escaper attacks next; a wrong one takes them deeper, and wrong at T2 pins them. With no pin, the score
// decides after the last round.
//
// simulate() plays a match from a seed; script() finds the match that ends with the winner drawn from the odds;
// broadcast() lays a match out as timed beats for the screen and frame() reads it at a moment.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';

// the moves at each depth: offense i is stopped by defense i (the defense's text is `packing.guard.<id>`)
export const MOVES = [
  ['waist', 'leg', 'head', 'arm'], // neutral: the grips
  ['suplex', 'headlock', 'wrist', 'knee'], // T1: the holds, standing in control
  ['slam', 'squeeze', 'armbar', 'legsub'], // T2: the finishes, taking them to the mat
];
const P = () => TUNING.packing;
// what an escape is worth to the attacker, by the depth it was made from
export const escapePoints = (depth) => (depth >= 2 ? P().ptsDanger : P().ptsHold);
// the seconds each shoot takes off the clock
export const shootSecs = () => P().roundClock / Math.max(1, P().shoots);
// the moves the attacker can try: any of the four, or (holds follow the grip) only the one on the grip's line
const options = (depth, line) => (depth > 0 && P().gripHolds ? [line] : [0, 1, 2, 3]);
// the chance the defense reads the move: the depth's read, shifted by the gap in strength (each -1 … 1, from the odds)
export const readChance = (depth, gap) => clamp(P()[`read${Math.min(depth, 2)}`] + (P().edge * gap) / 2, 0, 1);
// a packer's strength from their chance to win: 0 at evens, ±1 at certain
export const strengthOf = (p) => clamp((p - 0.5) * 2, -1, 1);

// One match from a seed. s: both packers' strengths. → { ex: [the exchanges], score, winner, end: 'pin' | 'tech' | 'decision', … }
// Each exchange: { r: round, i: shoot in round, att, depth, line (the grip's line, at T1 and T2), move, guard, res, pts }
// where res is 'block' | 'takedown' | 'hold' | 'pin' | 'escape' | 'bell' (held in control when the round ran out).
export function simulate(seed, s = [0, 0]) {
  const T = P(), rng = new RNG(seed), ex = [], score = [0, 0], best = [0, 0];
  // each packer's taste in moves (how often they go for each), so two matches between them feel different
  const taste = [0, 1].map(() => MOVES.map(() => [0, 1, 2, 3].map(() => 0.5 + rng.next())));
  let att = rng.int(2), depth = 0, line = 0, end = null, winner = null, last = null;
  const scoreFor = (who, pts) => { score[who] += pts; best[who] = Math.max(best[who], pts); last = who; };
  for (let r = 0; r < T.rounds && !end; r++) {
    for (let i = 0; i < T.shoots && !end; i++) {
      const def = 1 - att, opts = options(depth, line);
      const move = rng.weighted(opts, (m) => taste[att][depth][m]);
      const guard = rng.chance(readChance(depth, s[def] - s[att])) ? move : rng.pick([0, 1, 2, 3].filter((m) => m !== move));
      const e = { r, i, att, depth, line, move, guard, res: '', pts: 0 };
      if (guard === move) {
        if (depth === 0) e.res = 'block';
        else { e.res = 'escape'; e.pts = escapePoints(depth); scoreFor(att, e.pts); depth = 0; }
        att = def;
      } else if (depth === 0) { e.res = 'takedown'; depth = 1; line = move; }
      else if (depth === 1) { e.res = 'hold'; depth = 2; line = move; }
      else { e.res = 'pin'; end = 'pin'; winner = att; }
      ex.push(e);
      if (!end && T.techLead > 0 && Math.abs(score[0] - score[1]) >= T.techLead) { end = 'tech'; winner = score[0] > score[1] ? 0 : 1; }
    }
    // the round runs out with a packer in control: the takedown counts, and they stand up for the next round
    if (!end && depth > 0) { const pts = escapePoints(depth); ex.push({ r, i: T.shoots, att, depth, line, move: -1, guard: -1, res: 'bell', pts }); scoreFor(att, pts); depth = 0; att = 1 - att; }
  }
  let tie = null;
  if (!end) {
    end = 'decision';
    if (score[0] !== score[1]) winner = score[0] > score[1] ? 0 : 1;
    // tied: the higher-value move, then the last to score, then the referee's call
    else if (best[0] !== best[1]) { winner = best[0] > best[1] ? 0 : 1; tie = 'best'; }
    else if (last != null) { winner = last; tie = 'last'; }
    else { winner = rng.int(2); tie = 'ref'; }
  }
  return { seed, s, ex, score, winner, end, tie, first: ex[0]?.att ?? 0 };
}

// The match a bet will watch: the winner drawn from the field's odds (field: [{ p }, { p }]), then the first match from
// the seed's line that ends that way, so the screen and the ticket agree and the odds hold.
export function script(seed, field) {
  const rng = new RNG(seed), want = rng.chance(field[0].p) ? 0 : 1, s = field.map((x) => strengthOf(x.p));
  let m = null;
  for (let k = 0; k < 400; k++) { m = simulate((seed + Math.imul(k + 1, 0x9e3779b1)) >>> 0, s); if (m.winner === want) return m; }
  return { ...m, winner: want }; // (never in practice: a few tries find one)
}

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, ... } in seconds from the screen turning on. What each carries for the screen:
// scene ('pre' | 'ad' | 'match' | 'final'), pose (the pair's pose at the end of the beat) and from (at its start),
// att (who is attacking, so who leads the pose) and attFrom, cx (where on the mat they are), ref (the referee's
// signal), hype (0 … 1: how loud the crowd and the desk are), score (after the beat), r (round), clock ([start, end]
// in clock seconds), call (the overlay's line from here on: { key, w, move, guard }), ad (which commercial).
export const PRE_SECS = 7, AD_SECS = 6;
const POSE_AT = ['grip', 'hold', 'mat'];
const WON = { pin: 'tv.call.won.pin', tech: 'tv.call.won.tech', decision: 'tv.call.won.decision' };
export const poseOf = (depth, line) => (depth > 0 ? `${POSE_AT[depth - 1]}:${MOVES[depth - 1][line]}` : 'stance');

export function broadcast(m) {
  const T = P(), rng = new RNG((m.seed ^ 0x5bd1e995) >>> 0), beats = [], step = shootSecs();
  let t = 0, score = [0, 0], call = null, pose = 'corner', att = m.first, cx = 0, clock = T.roundClock, r = 0;
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'match', from: pose, attFrom: att, cxFrom: cx, pose, att, cx, ref: 'watch', hype: 0.15, r, clock: [clock, clock], call, ...o };
    b.score = score.slice(); beats.push(b); t += dur; pose = b.pose; att = b.att; cx = b.cx; call = b.call; return b;
  };
  // how long a shoot is wriggled before it resolves: some fast, most a while, never the same twice
  const wriggle = () => (rng.chance(T.quick) ? T.holdMin * (0.3 + rng.next() * 0.5) : T.holdMin + (T.holdMax - T.holdMin) * Math.pow(rng.next(), 1.4));
  const walkOut = () => { add('walk', 2.6 + rng.next(), { pose: 'center', cx: 0 }); add('shake', 1.6 + rng.next() * 0.6, { pose: 'shake' }); add('ready', 0.9, { pose: 'stance', ref: 'start', hype: 0.4 }); };
  add('pre', PRE_SECS, { scene: 'pre', ref: 'idle', hype: 0.2, call: { key: 'tv.call.shortly' } });
  add('ad', AD_SECS, { scene: 'ad', ad: rng.int(3) });
  walkOut();
  for (const e of m.ex) {
    if (e.r !== r) { // between rounds: back to the chairs, then out again
      add('corner', 5 + rng.next() * 2, { pose: 'sit', ref: 'idle', hype: 0.2, call: { key: 'tv.call.round', n: e.r + 1 } });
      r = e.r; clock = T.roundClock; walkOut();
    }
    const c0 = clock, c1 = Math.max(0, clock - step), here = poseOf(e.depth, e.line), hype = 0.15 + e.depth * 0.2;
    if (e.res === 'bell') { add('bell', 2.2, { ref: 'points', pts: e.pts, w: e.att, hype: 0.6, clock: [0, 0], call: { key: 'tv.call.bell', w: e.att, move: `${e.depth - 1}:${e.line}` } }); score[e.att] += e.pts; beats.at(-1).score = score.slice(); add('reset', 1, { pose: 'stance', att: 1 - e.att }); continue; }
    const mid = c0 - (c0 - c1) * 0.8;
    add('idle', wriggle(), { pose: here, att: e.att, hype, clock: [c0, mid] });
    const next = e.res === 'block' ? 'block' : e.res === 'escape' ? 'escape' : poseOf(e.depth + 1, e.move);
    // the call: who blocked with what, who escaped what, or who executed what
    const said = e.res === 'block' ? { key: 'tv.call.blocks', w: 1 - e.att, guard: `${e.depth}:${e.guard}` }
      : { key: e.res === 'escape' ? 'tv.call.escapes' : 'tv.call.executes', w: e.res === 'escape' ? 1 - e.att : e.att, move: `${e.depth}:${e.move}` };
    add('move', 0.5 + rng.next() * 0.35, { pose: next, att: e.att, ex: e, hype: hype + 0.15, clock: [mid, c1], call: said });
    clock = c1;
    if (e.res === 'block') {
      add('react', 0.9 + rng.next() * 0.6, { pose: 'stance', att: 1 - e.att, ref: 'block', hype: 0.35, cx: clamp(cx + (rng.next() - 0.5) * 14, -14, 14), clock: [c1, c1] });
    } else if (e.res === 'escape') {
      score[e.att] += e.pts;
      add('react', 1.3 + rng.next() * 0.7, { pose: 'stance', att: 1 - e.att, ref: 'escape', pts: e.pts, w: e.att, hype: 0.85, cx: clamp(cx + (rng.next() - 0.5) * 10, -14, 14), clock: [c1, c1] });
    } else if (e.res === 'pin') {
      add('pinfight', 2.4 + rng.next() * 1.6, { ref: 'down', hype: 1, clock: [c1, c1] });
      add('pin', 2.2, { ref: 'pin', hype: 1, call: { key: 'tv.call.pin', w: e.att }, clock: [c1, c1] });
    } else {
      add('react', 1.1 + rng.next() * 0.7, { ref: e.res === 'takedown' ? 'takedown' : 'danger', w: e.att, hype: 0.7 + e.depth * 0.15, clock: [c1, c1] });
    }
  }
  const lastClock = beats.at(-1).clock[1];
  add('result', 9, { scene: 'final', pose: 'win', att: m.winner, ref: 'raise', hype: 1, score: m.score.slice(), clock: [lastClock, lastClock], call: { key: WON[m.end], w: m.winner, tie: m.tie } });
  beats.at(-1).score = m.score.slice();
  for (const b of beats) b.t /= T.pace || 1, b.dur /= T.pace || 1;
  return { beats, total: t / (T.pace || 1), match: m };
}

// The broadcast at `sec` seconds in: the beat, how far through it (k, 0 … 1) and the clock then. Past the end: the
// last beat, held.
export function frame(bc, sec) {
  const B = bc.beats; let lo = 0, hi = B.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= sec) lo = mid; else hi = mid - 1; }
  const b = B[lo], k = clamp((sec - b.t) / (b.dur || 1), 0, 1);
  return { b, i: lo, k, clock: b.clock[0] + (b.clock[1] - b.clock[0]) * k, over: sec >= bc.total };
}
// the move or defense named in a call ('depth:index') → its id, for the text
export const moveId = (ref) => { const [d, i] = String(ref).split(':').map(Number); return MOVES[d]?.[i]; };
