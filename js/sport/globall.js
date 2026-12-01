// Globall: the Sports Book's football, played out for its TV. Pure logic, no DOM (docs/GLOBALL.md).
//
// Eleven a side. The ball carrier moves up the field until the nearest defender comes to mark them; then, every play,
// carrier and marker pick at once: pass, press (run up field) or juke (step inside and dodge the mark) against tackle,
// chase or poke. Tackle beats press, chase beats juke, poke beats pass; otherwise the carrier's move goes through. An
// unmarked carrier runs, passes (forward too) or, near the box, shoots. A shot first rolls to miss (more likely the
// further out); on target the shooter picks one of the targets open from where they are and the goalkeeper picks one at
// the same time: the same is a save, any other a goal. Corners are a faceoff of their own; two halves, stoppage time,
// extra time and penalties.
//
// Positions on the pitch are in the frame of the side with the ball: x from its own goal line (0) to the opponent's
// (100), y from its left touchline (0) to its right (1). simulate() plays a match from a seed; script() finds the match
// that agrees with the bet drawn from the odds; broadcast() lays a match out as timed beats for the screen.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { sampleChances, crew, scriptBet, wrapUp } from './packing.js';

const G = () => TUNING.globall;
// the eleven, in formation order (4-4-2), and where each position plays (in its own frame)
export const FORMATION = ['gk', 'df', 'df', 'df', 'df', 'mf', 'mf', 'mf', 'mf', 'fw', 'fw'];
export const RANGE = { gk: [1, 17], df: [3, 52], mf: [8, 92], fw: [48, 86] };
const HOME = [[4, 0.5], [22, 0.14], [20, 0.38], [20, 0.62], [22, 0.86], [44, 0.14], [42, 0.38], [42, 0.62], [44, 0.86], [60, 0.36], [60, 0.64]];
// the faceoff (text `tv.gl.move.<id>`): each marker's move beats one of the carrier's
export const CARRY = ['pass', 'press', 'juke'], MARK = ['tackle', 'chase', 'poke'];
export const BEATS = { tackle: 'press', chase: 'juke', poke: 'pass' };
const COUNTER = { press: 'tackle', juke: 'chase', pass: 'poke' };
// the shot's six targets: from a side only the post and corner ones are open; from a tight angle out wide, only the far
// post and the far corner
export const TARGETS = ['highPost', 'lowPost', 'highCorner', 'lowCorner', 'high', 'legs'];
export const SIDE_TARGETS = TARGETS.slice(0, 4);
export const FAR_TARGETS = ['farPost', 'farCorner'];
export const CROSSES = ['near', 'spot', 'far'];
export const laneOf = (y) => (y < 1 / 3 ? 0 : y < 2 / 3 ? 1 : 2); // 0 left, 1 centre, 2 right
// the five angles a shot is taken from: far left, left, centre, right, far right
export const ANGLES = ['farLeft', 'left', 'centre', 'right', 'farRight'];
export const angleOf = (y) => (y < 0.16 ? 0 : y < 0.38 ? 1 : y < 0.62 ? 2 : y < 0.84 ? 3 : 4);
export const targetsFrom = (y) => [FAR_TARGETS, SIDE_TARGETS, TARGETS, SIDE_TARGETS, FAR_TARGETS][angleOf(y)];
// the shootout's order: the forwards, the midfielders, the defenders, the goalkeeper eleventh
export const PEN_ORDER = [9, 10, 5, 6, 7, 8, 1, 2, 3, 4, 0];
export const PHASES = ['1H', '2H', 'ET1', 'ET2'];
export const phaseLen = (ph) => (ph < 2 ? G().half : G().extra) * 60;
export const phaseBase = (ph) => [0, G().half, 2 * G().half, 2 * G().half + G().extra][ph] * 60;
// who attacks the right-hand goal: club 0 in the first half and the first period of extra time
export const attacksRight = (team, ph) => (team === 0) === (ph % 2 === 0);

// where player i of a side stands, in its own frame, with the ball at (bx, by) in that frame and the side attacking
// (it has the ball) or not: each holds its place in the shape, moving up with the ball and back without it
export function homeOf(i, bx, by, attacking) {
  const [hx, hy] = HOME[i], role = FORMATION[i], [lo, hi] = RANGE[role], gk = role === 'gk';
  let x = hx + (bx - 50) * (gk ? 0.12 : 0.55) + (attacking ? 9 : -7) * (gk ? 0.2 : 1), y = hy + (by - 0.5) * (gk ? 0.3 : 0.35);
  // without the ball, everyone is drawn toward it, as far as their place allows: the side of the pitch the ball is on
  // fills up, and the far side opens (a pass across it beats the press, markChance below)
  if (!attacking && !gk) { const pull = G().press; x += (bx - x) * pull * 0.35; y += (by - y) * pull; }
  return [clamp(x, lo, hi), clamp(y, 0.04, 0.96)];
}
// Both sides' shape with the ball at (bx, by) in the attacking side's frame → { att, def }: each eleven [x, y], the
// attackers in their frame, the defenders in theirs. The defence holds its line a little higher (lineUp), to catch
// forwards offside; the forwards run to the brink of that line, as far forward as they can stand onside (line: the
// last defender, in the attackers' frame).
export function shape(bx, by) {
  const T = G(), att = [], def = [];
  for (let i = 0; i < 11; i++) { att.push(homeOf(i, bx, by, true)); def.push(homeOf(i, 100 - bx, 1 - by, false)); }
  for (let i = 1; i <= 4; i++) def[i][0] = clamp(def[i][0] + T.lineUp, RANGE.df[0], RANGE.df[1]);
  const line = 100 - Math.min(...def.slice(1, 5).map((p) => p[0]));
  for (const i of [9, 10]) att[i][0] = clamp(Math.max(att[i][0], line - 0.8), RANGE.fw[0], Math.max(RANGE.fw[0], Math.min(RANGE.fw[1], line - 0.8)));
  return { att, def, line };
}
// the player of a side nearest a point (in that side's frame), but those left out
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 60);
export function nearest(bx, by, attacking, pt, out = []) {
  const sh = attacking ? shape(bx, by).att : shape(100 - bx, 1 - by).def;
  let best = -1, bd = Infinity;
  for (let i = 0; i < 11; i++) { if (out.includes(i)) continue; const d = dist(sh[i], pt); if (d < bd) { bd = d; best = i; } }
  return best;
}
// how open an attacker is (0 … 1): how far the nearest defender is, a dozen units and more counting as open
export function openness(sh, i) {
  const [x, y] = sh.att[i]; let d = Infinity;
  for (let k = 0; k < 11; k++) d = Math.min(d, dist([x, y], [100 - sh.def[k][0], 1 - sh.def[k][1]]));
  return clamp(d / 12, 0, 1);
}
// The open teammate a carrier at (x, y) passes to: the best mix of open and further up the field (forward and across,
// a cross or a ball into the middle near the box), never backward; → { to, x, y, open, offside } or null
export function openMan(x, y, who) {
  const sh = shape(x, y); let best = null, bv = 0.35;
  for (let i = 1; i < 11; i++) {
    if (i === who) continue; const [px, py] = sh.att[i]; if (px < x - 2) continue;
    const open = openness(sh, i), gain = (px - x) / 30, box = px > 84 && x > 70 ? 0.4 : 0, v = open * 1.2 + gain + box;
    if (v > bv) { bv = v; best = { to: i, x: clamp(px + 2, x, 96), y: py, open, offside: px >= sh.line - 1.5 }; }
  }
  return best;
}
// the defender who comes to mark a carrier at (x, y): the nearest of the other side (the goalkeeper only in the box)
const markerFor = (x, y) => nearest(100 - x, 1 - y, false, [100 - x, 1 - y], 100 - x < 14 ? [] : [0]);
export const markChance = (x) => clamp(G().markBase + (G().markDepth * x) / 100, 0, 0.97);
// a shot blocked by a defender in the line goes off them as it came: high with the head, at the post with the body,
// low with a foot
export const BLOCK = { high: 'header', highCorner: 'header', farCorner: 'header', highPost: 'body', farPost: 'body', lowPost: 'foot', lowCorner: 'foot', legs: 'foot' };
// a carrier's taste for each move, by where they are: deep, pass it about; near the box, take people on
const carryTaste = (x) => { const p = G().passTaste; return x < 35 ? { pass: 2.4 * p, press: 1, juke: 0.8 } : x > 70 ? { pass: 0.8 * p, press: 1.2, juke: 1.4 } : { pass: 1.4 * p, press: 1, juke: 1 }; };
// how keen an unmarked carrier is to shoot from d units out (nobody from beyond the range, a few from its edge)
export function shootChance(d, y, role) {
  const T = G(), r = { gk: 0, df: 0.3, mf: 1, fw: 1.3 }[role] ?? 1, lane = [0.35, 0.75, 1, 0.75, 0.35][angleOf(y)];
  if (d > T.shootRange) return 0;
  if (d <= 6) return clamp(T.goalBox * (lane > 0.5 ? 1 : 0.7) * Math.min(1, r), 0, 0.98); // (free in the goal box: hit it)
  return clamp((d <= 16 ? T.shootBox : T.shootBox * Math.pow((T.shootRange - d) / (T.shootRange - 16), 2) * 0.35) * r * lane, 0, 0.95);
}
export const missChance = (d, header = false, y = 0.5) => clamp(G().missBase + G().missPer * d + (header ? G().headerMiss : 0) + (FAR_TARGETS === targetsFrom(y) ? G().angleMiss : 0), 0, 0.92);
// a strength from a chance to win: 0 at evens, ±1 at certain
export const strengthOf = (p) => clamp((p - 0.5) * 2, -1, 1);

// One match from a seed. s: both clubs' strengths. → { ev: [the plays], score, reg (the score at full time), pens,
// kicks (each side's penalties, true scored), winner, end ('reg' | 'et' | 'pens'), stop (stoppage minutes a phase),
// first (who kicked off) }. Each play: { ph, c0, c1 (the phase's clock, match seconds), rest (of that, dead ball after
// it), act, s0, s1 (the ball before and after: { team, who, x, y, mk (the marker, or -1) }), score (after), ... }.
// act: 'kickoff' | 'run' | 'pass' (to the open man; res 'pass', 'intercept' or 'offside') | 'back' (the safe ball back) |
// 'face' (c, m: the picks; res) | 'loose' | 'shot' (target, dive, covered, res, block, header, open) | 'free' (after an
// offside) | 'goalkick' | 'corner' (cross, crowd, res) | 'punt' | 'roll' | 'keeper' (res) | 'whistle' | 'pen'.
export function simulate(seed, s = [0, 0]) {
  const T = G(), rng = new RNG(seed), ev = [], score = [0, 0], stop = [], first = rng.int(2);
  let ph = 0, clock = 0, st = null, restart = null, reg = null;
  const push = (act, dt, s1, o = {}) => {
    const e = { ph, c0: clock, c1: clock + dt, rest: 0, act, s0: st && { ...st }, s1: s1 && { ...s1 }, ...o };
    clock += dt; if (s1) st = { ...s1 }; e.score = score.slice(); ev.push(e); return e;
  };
  const span = (a, b) => a + rng.next() * (b - a);
  const marked = (team, x, y, k = 1) => (rng.chance(markChance(x) * k) ? markerFor(x, y) : -1);
  // the ball to the other side at (x, y) in the side that had it's frame
  const turn = (team, who, x, y, k = 0.5) => ({ team: 1 - team, who, x: 100 - x, y: 1 - y, mk: marked(1 - team, 100 - x, 1 - y, k) });
  // a loose ball at (x, y) in `team`'s frame: the other side wins it `def` of the time; the nearest player gets it
  const loose = (team, x, y, def, why) => {
    const other = rng.chance(def), side = other ? 1 - team : team, fx = other ? 100 - x : x, fy = other ? 1 - y : y;
    const who = nearest(fx, fy, !other, [fx, fy], side === team ? [] : [0]);
    push('loose', span(5, 9), { team: side, who, x: fx, y: fy, mk: marked(side, fx, fy, 0.6) }, { why });
  };
  const kickoff = (team) => { st = { team, who: 9, x: 50, y: 0.5, mk: -1 }; push('kickoff', 18, { team, who: 6, x: 44, y: 0.45, mk: -1 }); };
  const keeperBall = (team) => { restart = { kind: rng.chance(T.punt) ? 'punt' : 'roll', team }; };
  function shot(o = {}) {
    const { team, who, x, y } = st, d = 100 - x, def = 1 - team, viable = targetsFrom(y);
    const e = { team, who, res: '', header: !!o.header, open: !!o.open, target: null, dive: null, covered: [] };
    if (rng.chance(missChance(d, o.header, y) * (o.open ? 0.5 : 1))) {
      e.res = 'miss'; e.target = rng.chance(0.5) ? 'wide' : 'over';
      const p = push('shot', span(8, 11) + T.restShot, null, e); p.rest = T.restShot; restart = { kind: 'goalkick', team: def }; return;
    }
    // the defenders in the line: each goes for a target to block (more of them in the middle); the shooter picks theirs
    // at the same time, and one read right blocks it, with the head, the body or a foot
    if (!o.open) {
      const w = viable === TARGETS ? [0.25, 0.3, 0.25, 0.15, 0.05] : viable === SIDE_TARGETS ? [0.5, 0.35, 0.15] : [0.7, 0.3];
      const n = Math.min(viable === TARGETS ? T.coverMax : viable.length - 1, rng.weighted([...w.keys()], (k) => w[k]));
      e.covered = rng.shuffle(viable).slice(0, n);
    }
    e.target = rng.pick(viable);
    const open = viable.filter((tg) => !e.covered.includes(tg));
    if (e.covered.includes(e.target)) { // a defender read it: blocked
      e.res = 'blocked'; e.block = BLOCK[e.target]; e.by = nearest(100 - x, 1 - y, false, [100 - x + 3, 1 - y], [0]);
      const p = push('shot', span(8, 10) + 6, null, e); p.rest = 6;
      if (rng.chance(T.blockCorner)) restart = { kind: 'corner', team, y }; else loose(team, x - 4, y, T.looseDef, 'block');
      return;
    }
    if (o.open) { e.res = 'goal'; } else {
      const read = clamp(T.keeperRead + (T.edge * (s[def] - s[team])) / 2, 0, 1);
      e.dive = rng.chance(read) || open.length === 1 ? e.target : rng.pick(open.filter((tg) => tg !== e.target));
      e.res = e.dive === e.target ? (rng.chance(T.catch) ? 'caught' : 'parried') : 'goal';
    }
    if (e.res === 'goal') { score[team]++; const p = push('shot', span(8, 11) + T.restGoal, null, e); p.rest = T.restGoal; restart = { kind: 'kickoff', team: def }; return; }
    const p = push('shot', span(8, 11) + T.restShot * 0.6, null, e); p.rest = T.restShot * 0.6;
    if (e.res === 'caught') keeperBall(def); else restart = { kind: 'corner', team, y };
  }
  function unmarked() {
    const { team, who, x, y } = st, role = FORMATION[who];
    if (st.open) return shot({ open: true });
    if (rng.chance(shootChance(100 - x, y, role))) return shot();
    const man = openMan(x, y, who);
    if (man && rng.chance(T.passFwd * (0.5 + man.open))) return through(man);
    const x2 = Math.min(97, x + span(T.runMin, T.runMax)), y2 = clamp(y + (0.5 - y) * (x2 > 70 ? 0.3 : 0.1) + (rng.next() - 0.5) * 0.12, 0.05, 0.95);
    push('run', span(9, 15), { team, who, x: x2, y: y2, mk: marked(team, x2, y2) });
  }
  // A pass to the open man, forward or across (a cross, a ball into the middle): the more open, the less likely cut out
  // and the less likely marked when it gets there. To a man on the brink of the defence it can be offside: a free kick
  // to the defence. Played from a mark it is the faceoff's pass (poke beats it); o: what to add to the play.
  function through(man, o = {}, act = 'pass') {
    const { team, who, x } = st, { to, x: x2, y: y2, open } = man, dt = span(5, 8);
    if (man.offside && rng.chance(T.offside)) { restart = { kind: 'free', team: 1 - team, x: 100 - x2, y: 1 - y2 }; return push(act, dt, null, { ...o, res: 'offside', to, tx: x2, ty: y2 }); }
    if (rng.chance((T.interceptFwd + (T.interceptDepth * x2) / 100) * (1 - open * 0.75))) {
      const by = nearest(100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0]);
      return push(act, dt, turn(team, by, x2, y2), { ...o, res: 'intercept', to, by, tx: x2, ty: y2 });
    }
    if (x2 >= 84 && x2 > x + 6 && rng.chance(T.keeperOut)) { // through on goal: the goalkeeper comes for it
      const won = rng.chance(T.keeperWin);
      push('keeper', span(7, 11), won ? { team: 1 - team, who: 0, x: 100 - x2, y: 1 - y2, mk: -1 } : { team, who: to, x: x2, y: y2, mk: -1, open: true }, { res: won ? 'won' : 'beaten', to, tx: x2, ty: y2, from: who });
      if (won) keeperBall(1 - team);
      return;
    }
    return push(act, dt, { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, 1 - open * 0.8) }, { ...o, res: 'pass', to });
  }
  // the safe ball back: a short pass behind to the nearest teammate, hardly ever cut out, and they have time on it
  function back(o = {}, act = 'back') {
    const { team, who, x, y, mk } = st, x2 = clamp(x - span(6, 14), 2, 97), y2 = clamp(y + (rng.next() - 0.5) * 0.7, 0.05, 0.95), to = nearest(x2, y2, true, [x2, y2], [who]);
    if (rng.chance(T.interceptBack)) { const by = nearest(100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0, mk]); return push(act, span(4, 6), turn(team, by, x2, y2), { ...o, res: 'intercept', to, by, tx: x2, ty: y2 }); }
    return push(act, span(4, 6), { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, T.backRelief) }, { ...o, res: 'pass', to });
  }
  function face() {
    const { team, who, x, y, mk } = st, def = 1 - team, taste = carryTaste(x);
    // under a mark, a carrier with nobody open ahead (or deep in their own half) can always play it safely back
    const man = openMan(x, y, who);
    if (rng.chance(T.backPass * (x < 40 ? 1.4 : x > 70 ? 0.5 : 1) * (man ? 1 - man.open * 0.6 : 1.6))) return back();
    let c = rng.weighted(CARRY, (m) => taste[m]), m = rng.weighted(MARK, (k) => taste[BEATS[k]]);
    const lean = T.markRead + (T.edge * (s[def] - s[team])) / 2;
    if (lean > 0 && rng.chance(lean)) m = COUNTER[c];
    else if (lean < 0 && rng.chance(-lean)) c = rng.pick(CARRY.filter((k) => BEATS[m] !== k));
    const o = { c, m, res: '' }, dt = span(3, 6);
    if (c === 'pass') {
      if (m === 'poke') { o.res = 'poked'; push('face', dt, null, o); return loose(team, x, y, T.looseDef, 'poke'); }
      return man ? through(man, o, 'face') : back({ ...o, back: true }, 'face'); // (nobody open: it goes back)
    }
    if (c === 'press') {
      // the tackle goes through the ball and on past the carrier: the tackler comes out the far side with it
      if (m === 'tackle') { const t1 = turn(team, mk, x, y); t1.x = Math.min(97, t1.x + 3); return push('face', dt, t1, { ...o, res: 'tackled' }); }
      return push('face', dt, { team, who, x: Math.max(x, Math.min(97, x + span(T.pressMin, T.pressMax))), y, mk }, { ...o, res: 'press' });
    }
    if (m === 'chase') return push('face', dt, { team, who, x: Math.max(x, Math.min(97, x + span(0.5, 2))), y: clamp(y + (rng.next() - 0.5) * 0.12, 0.05, 0.95), mk }, { ...o, res: 'chased' }); // (jostled, a little ground)
    // juked: the mark is beaten, but near the box another defender may step across to cover
    const x2 = Math.min(97, x + span(2, 5)), y2 = clamp(y + (0.5 - y) * 0.35, 0.05, 0.95);
    return push('face', dt, { team, who, x: x2, y: y2, mk: rng.chance(T.cover * (x > 70 ? 1 : 0.3)) ? nearest(100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0, mk]) : -1 }, { ...o, res: 'dodged' });
  }
  function corner({ team, y }) {
    const side = laneOf(y) === 1 ? (rng.chance(0.5) ? 0.02 : 0.98) : y < 0.5 ? 0.02 : 0.98, taker = nearest(99, side, true, [99, side], [0]);
    st = { team, who: taker, x: 99, y: side, mk: -1 };
    const cross = rng.pick(CROSSES), crowd = rng.pick(CROSSES), near = side < 0.5 ? 0.36 : 0.64;
    const spot = { near: [95, near], spot: [89, 0.5], far: [94, 1 - near] }[cross];
    if (cross === crowd) { push('corner', span(14, 18), null, { cross, crowd, res: 'cleared', side }); return loose(team, 82, spot[1], T.clearDef, 'clear'); }
    const to = nearest(spot[0], spot[1], true, spot, [0, taker]);
    push('corner', span(14, 18), { team, who: to, x: spot[0], y: spot[1], mk: -1 }, { cross, crowd, res: 'chance', side, to });
    shot({ header: rng.chance(T.header) });
  }
  function step() {
    if (restart) {
      const r = restart; restart = null;
      if (r.kind === 'kickoff') return kickoff(r.team);
      if (r.kind === 'goalkick') { st = { team: r.team, who: 0, x: 5, y: 0.5, mk: -1 }; const y = rng.pick([0.15, 0.85]); return push('goalkick', span(12, 18), { team: r.team, who: y < 0.5 ? 1 : 4, x: 16, y, mk: -1 }); }
      if (r.kind === 'corner') return corner(r);
      if (r.kind === 'free') { st = { team: r.team, who: nearest(r.x, r.y, true, [r.x, r.y], [0]), x: r.x, y: r.y, mk: -1 }; return push('free', span(10, 14), { ...st, x: Math.min(97, r.x + 8) }); }
      st = { team: r.team, who: 0, x: 8, y: 0.5, mk: -1 };
      if (r.kind === 'roll') { const y = rng.pick([0.2, 0.8]); return push('roll', span(8, 12), { team: r.team, who: y < 0.5 ? 2 : 3, x: 15, y, mk: -1 }); }
      const x2 = span(55, 72), y2 = 0.3 + rng.next() * 0.4; push('punt', span(20, 26), null, { tx: x2, ty: y2 });
      return loose(r.team, x2, y2, 1 - T.puntWin, 'punt');
    }
    if (st.mk >= 0) return face();
    unmarked();
  }
  for (ph = 0; ph < 4; ph++) {
    if (ph === 2) { reg = score.slice(); if (score[0] !== score[1]) break; }
    clock = 0; restart = null; stop[ph] = rng.range(T.stopMin, T.stopMax); kickoff(ph % 2 === 0 ? first : 1 - first);
    while (clock < phaseLen(ph) + stop[ph] * 60) step();
    push('whistle', 0, null);
  }
  reg ??= score.slice();
  // still level: penalties, five a side, then one each until one side leads after as many kicks
  let pens = null, kicks = null, end = reg[0] !== reg[1] ? 'reg' : 'et', kfirst = 0;
  if (score[0] === score[1]) {
    end = 'pens'; pens = [0, 0]; kicks = [[], []]; kfirst = rng.int(2); ph = 4; clock = 0;
    const over = () => { const n = [kicks[0].length, kicks[1].length];
      if (n[0] < 5 || n[1] < 5) return pens[0] + (5 - n[0]) < pens[1] || pens[1] + (5 - n[1]) < pens[0];
      return n[0] === n[1] && pens[0] !== pens[1]; };
    for (let k = kfirst, n = 0; !over() && n < 80; k = 1 - k, n++) {
      const res = rng.chance(T.penMiss) ? 'miss' : rng.chance(T.penSave) ? 'saved' : 'goal', target = rng.pick(TARGETS);
      const dive = res === 'saved' ? target : rng.pick(TARGETS.filter((tg) => tg !== target));
      if (res === 'goal') pens[k]++; kicks[k].push(res === 'goal');
      push('pen', 0, null, { team: k, who: PEN_ORDER[(kicks[k].length - 1) % 11], res, target, dive, n: kicks[k].length, pens: pens.slice() });
    }
  }
  const winner = score[0] !== score[1] ? (score[0] > score[1] ? 0 : 1) : pens[0] > pens[1] ? 0 : 1;
  return { seed, s, ev, score, reg, pens, kicks, winner, end, stop, first, kfirst };
}

// ---------- the bets ----------
// The ladder, each a longer price than the one before: to win (extra time and penalties and all); to win in normal
// time; to win by two or more in normal time.
export const GL_MARKETS = ['win', 'reg', 'by2'];
export function globHit(m, pick, market = 'win') {
  if (market === 'win') return m.winner === pick;
  const d = m.reg[pick] - m.reg[1 - pick];
  return market === 'reg' ? d > 0 : d >= (G().byGoals ?? 2); // (by2: by the tuned margin, two unless changed)
}
// The match a bet will watch: whether the bet comes in is drawn from its real chance (field[pick].mk[market].real; with
// no bet, the first club's chance to win), then the first match from the seed's line that agrees, so the screen and the
// ticket agree.
export const script = (seed, field, bet = null) => scriptBet(seed, field, bet, simulate, globHit, 3000);
// each club's chance of landing each bet at strengths s, by sampling matches between them → [{ win, reg, by2 }, …]
export const globChances = (s, seed = 1, N = 240) => sampleChances(simulate, globHit, GL_MARKETS, s, seed, N, 0x9e3779b1);

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, scene, ... } in seconds from the screen turning on. scene: 'ad' | 'pre' | 'walk' |
// 'kickoff' | 'pitch' (the stadium camera) | 'close' (a close-up) | 'desk' | 'card' | 'pens' | 'final'. Each carries
// ph (the phase), clock ([start, end] in the phase's match seconds), score, pens, the play it shows (e) and, on the
// pitch, the ball before and after (s0, s1) and its path (ball: [x0, y0, x1, y1, arc] in pitch coordinates, club 0
// attacking right in the first half); call (the line under the bar from here on: { key, team, who }), hype (0 … 1),
// cheer (which club's end is up), ref (the referee's signal).
const BLOCK_CALL = { header: 'tv.gl.call.block.header', body: 'tv.gl.call.block.body', foot: 'tv.gl.call.block.foot' };
const WON = { reg: 'tv.gl.won.reg', et: 'tv.gl.won.et', pens: 'tv.gl.won.pens' }, PEN_CALL = { goal: 'tv.gl.call.pen.goal', saved: 'tv.gl.call.pen.saved', miss: 'tv.gl.call.pen.miss' };
export const PRE_SECS = 8, WALK_SECS = 6, KICKOFF_SECS = 3.2, DESK_SECS = 2.4, NET_SECS = 2, REACT_SECS = 1.6;
// Which post a shot goes for (0: the shooter's left, 1: their right): from an angle, a post shot is the near post and a
// corner shot the far corner; the far post and far corner are the far side's; from the centre, either (flip).
export function postSide(target, y, flip) {
  const near = y < 0.5 ? 0 : 1;
  if (FAR_TARGETS.includes(target)) return 1 - near;
  if (angleOf(y) === 2 || !SIDE_TARGETS.includes(target)) return flip;
  return target.endsWith('Post') ? near : 1 - near;
}
// how a goal was struck, for its replay: a header, a tap-in from close in (or into an open goal), or a shot; and how
// long the replay stays on the strike before it cuts to the view from behind the net: the nearer the goal, the sooner
export const strikeOf = (e, d) => (e.header ? 'header' : d <= 9 || e.open ? 'tap' : 'shot');
export const strikeSecs = (d) => 1 + clamp(d / 30, 0, 1) * 0.6;
// where a target sits in the goal mouth: across (0 the left post … 1 the right, from the shooter) and up (0 the bar …
// 1 the ground); `side` says which post the shooter went for
export function targetAt(tg, side) {
  const [a, up] = { highPost: [0.9, 0.35], lowPost: [0.93, 0.82], highCorner: [0.8, 0.1], lowCorner: [0.8, 0.92], high: [0.5, 0.08], legs: [0.5, 0.92], wide: [1.18, 0.5], over: [0.6, -0.4], farPost: [0.92, 0.5], farCorner: [0.84, 0.12] }[tg] ?? [0.5, 0.5];
  return [side ? a : 1 - a, up];
}
// the pitch coordinates of a point in a side's frame, in a phase
export const absOf = (team, ph, x, y) => (attacksRight(team, ph) ? [x, y] : [100 - x, 1 - y]);
const goalOf = (team, ph) => (attacksRight(team, ph) ? 100 : 0);

export function broadcast(m) {
  const T = G(), rng = new RNG((m.seed ^ 0x27d4eb2f) >>> 0), beats = [], pace = T.pace || 1;
  let t = 0, score = [0, 0], call = null, ph = 0, clock = 0, pens = [[], []];
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'pitch', ph, clock: [clock, clock], call, hype: 0.25, cheer: -1, ref: 'run', ...o };
    b.score = score.slice(); b.pens = pens.map((p) => p.slice()); beats.push(b); t += dur; call = b.call; return b;
  };
  const { cast, adBreak } = crew(rng, add);
  // a play on the pitch: dur on screen from its match seconds; the clock runs through it
  const play = (e, kind, secs, o = {}) => { const c0 = clock; clock += secs; return add(kind, secs / T.rate, { e, clock: [c0, clock], ...o }); };
  const ball = (e, s0, s1, arc = 0) => { const a = absOf(s0.team, e.ph, s0.x, s0.y), b = absOf(s1.team, e.ph, s1.x, s1.y); return [a[0], a[1], b[0], b[1], arc]; };
  adBreak();
  add('pre', PRE_SECS, { scene: 'pre', call: { key: 'tv.gl.call.shortly' } });
  add('walk', WALK_SECS, { scene: 'walk', hype: 0.6 });
  let last = null; const called = [];
  for (const [n, e] of m.ev.entries()) {
    if (e.act === 'pen') break;
    if (e.ph !== ph) { // between phases: half time (or before extra time), the commercials, out again
      ph = e.ph; clock = 0;
      if (ph === 2) add('card', 4, { scene: 'card', ph: 1, clock: [phaseLen(1), phaseLen(1)], card: 'et', call: { key: 'tv.gl.call.et' } });
      if (ph < 3) adBreak(); // (half time, and before extra time; the teams just change ends between its periods)
    }
    clock = e.c0;
    if (e.act === 'whistle') {
      add('whistle', 2.2, { ref: 'whistle', hype: 0.5, call: { key: ph % 2 ? 'tv.gl.call.full' : ph === 0 ? 'tv.gl.call.half' : 'tv.gl.call.etHalf' }, ball: last });
      if (ph === 0) { add('desk', DESK_SECS * 2, { scene: 'desk', call: { key: 'tv.gl.call.half' } }); }
      continue;
    }
    const s0 = e.s0, s1 = e.s1 || s0, dt = e.c1 - e.c0, live = dt - e.rest;
    if (e.act === 'kickoff') { play(e, 'kickoff', live, { scene: 'kickoff', ref: 'whistle', hype: 0.5, call: { key: 'tv.gl.call.kickoff', team: s0.team }, ball: ball(e, s0, s1) }); last = beats.at(-1).ball; continue; }
    if (e.act === 'shot') {
      const g = goalOf(e.team, e.ph), side = postSide(e.target, s0.y, rng.int(2)), [ax, ay] = absOf(e.team, e.ph, s0.x, s0.y), [ac, up] = targetAt(e.target, side);
      const gy = 0.5 + (ac - 0.5) * 0.14 * (g ? 1 : -1);
      // a goal goes in over the line and into the net, which takes the pace off it (ball[2] past the line, net: true)
      const to = e.res === 'blocked' ? [ax + (g ? 3 : -3), ay] : e.res === 'caught' ? [g ? 98 : 2, gy] : e.res === 'parried' ? [g ? 99.5 : 0.5, gy < 0.5 ? gy - 0.16 : gy + 0.16] : e.res === 'goal' ? [g + (g ? 2.3 : -2.3), gy] : [g, gy];
      const said = e.res === 'goal' ? { key: e.open ? 'tv.gl.call.open' : 'tv.gl.call.scores', team: e.team, who: e.who }
        : e.res === 'miss' ? { key: e.target === 'wide' ? 'tv.gl.call.wide' : 'tv.gl.call.over', team: e.team, who: e.who }
        : e.res === 'blocked' ? { key: BLOCK_CALL[e.block], team: 1 - e.team, who: e.by }
        : { key: 'tv.gl.call.saved', team: 1 - e.team, who: 0 };
      play(e, 'shot', live, { ball: [ax, ay, to[0], to[1], e.target === 'over' ? 12 : e.header ? 3 : 4 + (1 - up) * 4], up, side, net: e.res === 'goal', line: g, hype: e.res === 'goal' ? 1 : 0.85, cheer: e.res === 'goal' ? e.team : 1 - e.team, call: said });
      last = beats.at(-1).ball;
      if (e.res === 'goal') { score = e.score.slice(); beats.at(-1).call = null; call = said; } // (the score and the call go up as it hits the net: from the celebration on)
      // the close-up after every shot: on a goal the scorers celebrate (and the announcers at the desk); on a miss the
      // shooter's frustration; a save, the goalkeeper (punting it, or back to the stadium for the roll)
      const rest = e.rest; let used = 0;
      if (e.res === 'goal') {
        // Still on the stadium camera, the reaction: the scorers away with their arms up and the crowd with them, the
        // defence sunk, the goalkeeper still finishing the dive. Then the cut in to the celebration, live; then the goal
        // again (marked Replay): the strike close up (a shot, a header, a tap-in), cutting to the view from behind the
        // net as the ball nears the goal (sooner the closer it was struck); then the side scored on, and the desk.
        const how = rng.pick(['slide', 'naruto', 'flag', 'fists']), R = T.rate, d = 100 - s0.x, was = m.ev[n - 1];
        const fed = was?.act === 'corner' ? 'corner' : was?.res === 'pass' || was?.act === 'keeper' ? 'pass' : null;
        const rd = REACT_SECS * R, sd = strikeSecs(d) * R, nd = NET_SECS * R, cd = Math.max(2.6 * R, rest - rd - sd - nd - (1.3 + DESK_SECS * 0.5) * R);
        const cut = (kind, secs, o) => { if (secs > 0) { play(e, kind, secs, { hype: 1, cheer: e.team, ...o }); used += secs; } };
        cut('goalreact', rd, { ball: [to[0], to[1], to[0], to[1], 0], net: true, line: g, ref: 'point' });
        cut('celebrate', cd, { scene: 'close', close: how, team: e.team, who: e.who });
        cut('strike', sd, { scene: 'close', close: 'strike', how: strikeOf(e, d), fed, up, team: e.team, who: e.who, replay: true });
        cut('netcam', nd, { scene: 'net', side, replay: true });
        cut('gutted', Math.min(rest - used - DESK_SECS * 0.5 * R, 1.6 * R), { scene: 'close', close: 'gutted', team: 1 - e.team, who: 0, hype: 0.8 });
        cut('react', rest - used, { scene: 'desk' });
      } else if (e.res === 'miss') { // again from behind the net (off the post or the bar, or past it), then the shooter
        const nd = Math.min(rest * 0.5, 1.4 * T.rate);
        play(e, 'netcam', nd, { scene: 'net', side, replay: true, bonk: rng.chance(0.5), hype: 0.7, cheer: 1 - e.team });
        play(e, 'gutted', rest - nd, { scene: 'close', close: rng.pick(['head', 'squat']), team: e.team, who: e.who, hype: 0.6 });
      } else if (rest > 0) play(e, 'settle', rest, { ball: [to[0], to[1], to[0], to[1], 0], hype: 0.5 });
      continue;
    }
    if (e.act === 'punt') { // a close-up of the goalkeeper punting it, then the ball deep up the field
      const k = absOf(s0.team, e.ph, s0.x, s0.y), d = absOf(s0.team, e.ph, e.tx, e.ty), split = live * 0.45;
      play(e, 'punt', split, { scene: 'close', close: 'punt', team: s0.team, who: 0, call: { key: 'tv.gl.call.punt', team: s0.team, who: 0 } });
      play(e, 'flight', live - split, { ball: [k[0], k[1], d[0], d[1], 16], hype: 0.4 }); last = beats.at(-1).ball; continue;
    }
    const crossed = (e.act === 'pass' || e.act === 'face') && e.res !== 'poked' && e.to != null && s1.x > 80 && Math.abs(s1.y - s0.y) > 0.3; // (a ball into the middle goes in the air)
    const b = ball(e, s0, s1, e.act === 'goalkick' ? 9 : e.act === 'corner' ? 8 : crossed ? 6 : e.act === 'pass' || e.act === 'free' ? 2 : 0);
    if ((e.res === 'intercept' || e.res === 'offside' || e.act === 'keeper') && e.tx != null) { const p = absOf(s0.team, e.ph, e.tx, e.ty); b[2] = p[0]; b[3] = p[1]; }
    const said = e.res === 'offside' ? { key: 'tv.gl.call.offside', team: s0.team, who: e.to } : e.act === 'face' ? { tackled: { key: 'tv.gl.call.tackle', team: s1.team, who: s1.who }, poked: { key: 'tv.gl.call.poke', team: 1 - s0.team, who: s0.mk }, intercept: { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }, dodged: { key: 'tv.gl.call.juke', team: s0.team, who: s0.who } }[e.res]
      : e.res === 'offside' ? { key: 'tv.gl.call.offside', team: s0.team, who: e.to }
      : (e.act === 'pass' || e.act === 'back') && e.res === 'intercept' ? { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }
      : e.act === 'free' ? { key: 'tv.gl.call.free', team: s0.team, who: s0.who }
      : e.act === 'corner' ? { key: 'tv.gl.call.corner', team: s0.team, who: s0.who }
      : e.act === 'goalkick' ? { key: 'tv.gl.call.goalkick', team: s0.team, who: 0 }
      : e.act === 'keeper' ? { key: e.res === 'won' ? 'tv.gl.call.claims' : 'tv.gl.call.beaten', team: e.res === 'won' ? 1 - s0.team : s0.team, who: e.res === 'won' ? 0 : e.to }
      : null;
    const near = Math.max(s0.x, s1.team === s0.team ? s1.x : 0), hype = 0.2 + clamp((near - 50) / 50, 0, 1) * 0.5;
    play(e, e.act, live, { ball: b, hype, cheer: near > 70 ? s0.team : -1, ...(said ? { call: said } : {}), ...(e.act === 'corner' || e.act === 'goalkick' || e.act === 'free' ? { ref: 'point' } : e.res === 'offside' ? { ref: 'whistle' } : {}) });
    // the fourth official's board, a minute before the half's time is up: the stoppage called
    if (ph < 4 && !called[ph] && clock >= phaseLen(ph) - 60) { called[ph] = true; const bb = beats.at(-1); bb.call = { key: 'tv.gl.call.added', n: m.stop[ph] }; call = bb.call; }
    last = b;
  }
  // the full-time whistle (or the end of extra time), then penalties if it is still level
  if (m.pens) {
    add('card', 4, { scene: 'card', card: 'pens', call: { key: 'tv.gl.call.pens' } }); adBreak();
    ph = 4; clock = 0;
    for (const e of m.ev.filter((x) => x.act === 'pen')) {
      add('pen', 4.6, { scene: 'pens', e, team: e.team, who: e.who, hype: 0.9, call: { key: 'tv.gl.call.penUp', team: e.team, who: e.who } });
      pens[e.team].push(e.res === 'goal');
      add('penRes', 1.6, { scene: 'pens', e, team: e.team, who: e.who, hype: e.res === 'goal' ? 0.9 : 1, cheer: e.res === 'goal' ? e.team : 1 - e.team, call: { key: PEN_CALL[e.res], team: e.res === 'saved' ? 1 - e.team : e.team, who: e.res === 'saved' ? 0 : e.who } });
    }
  }
  const finale = t;
  wrapUp(add, beats, pace, m.winner, { key: WON[m.end], team: m.winner });
  return { beats, total: t / pace, finale: finale / pace, match: m, cast };
}

// The highlights of a broadcast: every goal, from a moment before the shot through the celebration and its replay. Each a clip
// [t0, t1].
export function highlights(bc) {
  const B = bc.beats, out = [];
  B.forEach((b, i) => {
    if (b.kind !== 'shot' || b.e.res !== 'goal') return;
    let n = i + 1; while (n < B.length - 1 && ['goalreact', 'celebrate', 'strike', 'netcam'].includes(B[n].kind)) n++;
    out.push({ t0: Math.max(B[i - 1]?.t ?? b.t, b.t - 2.5), t1: B[n].t, team: b.e.team });
  });
  return out;
}
