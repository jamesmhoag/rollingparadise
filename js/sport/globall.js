// Globall: the Sports Book's football, played out for its TV. Pure logic, no DOM (docs/GLOBALL.md).
//
// Eleven a side, each side in a formation of its own drawn for the match (4-4-2, 4-3-3, 3-5-2 …). The ball carrier
// moves up the field until the nearest defender comes to mark them; then, every play, carrier and marker pick at once:
// pass, press (run up field) or juke (step inside and dodge the mark) against tackle, chase or poke; or the carrier
// plays it back to the man behind. Tackle beats press, chase beats juke, poke beats pass (the ball knocked away, out of
// play if it is knocked over the touchline: a throw-in); otherwise the carrier's move goes through. A carrier nobody
// has come to mark takes the ground in front of them, plays a man through who is clear ahead or, near the box, shoots;
// one who beats their mark with a shot on hits it at once. A shot first rolls to miss (more likely the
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
import { CLUBS } from '../content/clubs.js';

const G = () => TUNING.globall;
// where each position plays (in its own frame)
export const RANGE = { gk: [1, 17], df: [3, 52], mf: [8, 92], fw: [48, 86] };
// The formations a side can line up in: defenders-midfielders-forwards in front of the goalkeeper. The eleven are in
// formation order (the goalkeeper, the defenders left to right, the midfielders, the forwards), so the same shirt can be
// a midfielder in one match and a forward in the next.
// Every unit fields at least two (and at most five): nobody plays a lone forward.
export const FORMATIONS = ['4-4-2', '4-3-3', '3-5-2', '5-3-2', '3-4-3', '5-2-3', '4-2-4', '3-3-4'];
const LINE_Y = { 1: [0.5], 2: [0.36, 0.64], 3: [0.2, 0.5, 0.8], 4: [0.14, 0.38, 0.62, 0.86], 5: [0.1, 0.3, 0.5, 0.7, 0.9] }, LINE_X = { df: 20, mf: 42, fw: 60 };
// A side's lineup in a formation → { id, roles (each of the eleven's position), home (their places), df, mf, fw (who
// plays where), trait (each player's own way of moving: how far they follow the ball up the field and across it, how
// far they push on with it or drop off without it, how late they react and how much they wander; the picture's lag and
// roam are the channel's) }. vary: an RNG to draw the traits from (none: everyone alike, the plain shape).
export function lineup(id = '4-4-2', vary = null) {
  const n = id.split('-').map(Number), roles = ['gk'], home = [[4, 0.5]], who = { df: [], mf: [], fw: [] };
  ['df', 'mf', 'fw'].forEach((role, k) => LINE_Y[n[k]].forEach((y, j) => {
    const wide = Math.abs(y - 0.5) > 0.3, mid = Math.abs(y - 0.5) < 0.05;
    // (full backs and wide midfielders a step up; a lone holding midfielder a step back; a centre forward ahead of wingers)
    const x = LINE_X[role] + (role === 'fw' ? (n[k] >= 3 ? (mid ? 2 : wide ? -2 : 0) : 0) : wide ? 2 : mid && role === 'mf' ? -3 : 0);
    who[role].push(roles.length); roles.push(role); home.push([x, y]);
  }));
  const r = (a, b) => (vary ? a + vary.next() * (b - a) : (a + b) / 2);
  const trait = roles.map((role) => (role === 'gk' ? { follow: 0.12, across: 0.3, push: 0.2, lag: 0.1, roam: 0.3 } : { follow: r(0.45, 0.65), across: r(0.27, 0.43), push: r(0.75, 1.25), lag: r(0.05, 0.55), roam: r(0.4, 1.6) }));
  return { id, roles, home, ...who, trait };
}
export const DEFAULT = lineup();
export const FORMATION = DEFAULT.roles; // (the plain 4-4-2)
// the formations of a match nobody named the clubs of: drawn from its seed (the draw is its own, so the plays do not turn on it)
export const drawnFormations = (seed) => { const r = new RNG((seed ^ 0x3c6ef372) >>> 0); return [r.pick(FORMATIONS), r.pick(FORMATIONS)]; };
// each club plays its own formation (content/clubs.js): a field's two (field: [{ club }, { club }]), or null without clubs
export const formationsOf = (field) => (field?.every((x) => CLUBS[x.club]?.formation) ? field.map((x) => CLUBS[x.club].formation) : null);
// both sides' lineups for a match: its formations, each player's traits drawn from the match's seed
export const lineups = (m) => { const f = m.formations ?? drawnFormations(m.seed); return [0, 1].map((k) => lineup(f[k], new RNG(((m.seed ^ 0x51ed27) + k * 7919) >>> 0))); };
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
export const penOrder = (L = DEFAULT) => [...L.fw, ...L.mf, ...L.df, 0];
export const PEN_ORDER = penOrder();
export const PHASES = ['1H', '2H', 'ET1', 'ET2'];
export const phaseLen = (ph) => (ph < 2 ? G().half : G().extra) * 60;
export const phaseBase = (ph) => [0, G().half, 2 * G().half, 2 * G().half + G().extra][ph] * 60;
// who attacks the right-hand goal: club 0 in the first half and the first period of extra time
export const attacksRight = (team, ph) => (team === 0) === (ph % 2 === 0);

// where player i of a side stands, in its own frame, with the ball at (bx, by) in that frame and the side attacking
// (it has the ball) or not: each holds its place in the shape, moving up with the ball and back without it, each by
// their own measure (L: the side's lineup), so a line is never dead straight nor moves as one
export function homeOf(i, bx, by, attacking, L = DEFAULT) {
  const [hx, hy] = L.home[i], role = L.roles[i], [lo, hi] = RANGE[role], gk = role === 'gk', tr = L.trait[i];
  let x = hx + (bx - 50) * tr.follow + (attacking ? 9 : -7) * tr.push, y = hy + (by - 0.5) * tr.across;
  // without the ball, everyone is drawn toward it, as far as their place allows: the side of the pitch the ball is on
  // fills up, and the far side opens (a pass across it beats the press, markChance below)
  if (!attacking && !gk) { const pull = G().press; x += (bx - x) * pull * 0.35; y += (by - y) * pull; }
  return [clamp(x, lo, hi), clamp(y, 0.04, 0.96)];
}
// Both sides' shape with the ball at (bx, by) in the attacking side's frame → { att, def }: each eleven [x, y], the
// attackers in their frame, the defenders in theirs. The defence holds its line a little higher (lineUp), to catch
// forwards offside; the forwards run to the brink of that line, as far forward as they can stand onside (line: the
// last defender, in the attackers' frame).
export function shape(bx, by, A = DEFAULT, D = DEFAULT) {
  const T = G(), att = [], def = [];
  for (let i = 0; i < 11; i++) { att.push(homeOf(i, bx, by, true, A)); def.push(homeOf(i, 100 - bx, 1 - by, false, D)); }
  for (const i of D.df) def[i][0] = clamp(def[i][0] + T.lineUp, RANGE.df[0], RANGE.df[1]);
  const line = 100 - Math.min(...D.df.map((i) => def[i][0]));
  for (const i of A.fw) att[i][0] = clamp(Math.max(att[i][0], line - 0.8), RANGE.fw[0], Math.max(RANGE.fw[0], Math.min(RANGE.fw[1], line - 0.8)));
  return { att, def, line };
}
// the player of a side nearest a point (in that side's frame), but those left out
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 60);
export function nearest(bx, by, attacking, pt, out = [], mine = DEFAULT, theirs = DEFAULT) {
  const sh = attacking ? shape(bx, by, mine, theirs).att : shape(100 - bx, 1 - by, theirs, mine).def;
  const off = mine.off; // (mine: the side whose man is wanted, attacking or not)
  let best = -1, bd = Infinity;
  for (let i = 0; i < 11; i++) { if (out.includes(i) || off?.has(i)) continue; const d = dist(sh[i], pt); if (d < bd) { bd = d; best = i; } }
  return best;
}
// how open an attacker is (0 … 1): how far the nearest defender is, a dozen units and more counting as open
export function openness(sh, i, off = null) {
  const [x, y] = sh.att[i]; let d = Infinity;
  for (let k = 0; k < 11; k++) if (!off?.has(k)) d = Math.min(d, dist([x, y], [100 - sh.def[k][0], 1 - sh.def[k][1]]));
  return clamp(d / 12, 0, 1);
}
// The open teammate a carrier at (x, y) passes to: the best mix of open and further up the field (forward and across),
// never backward; → { to, x, y, open, offside, cross } or null. A cross is a ball from out wide into the box: risky, so
// it counts only when the side is willing to cross (crossing: how keen they are now, 0 leaves crosses out).
export const isCross = (x, y, px, py) => px > 82 && x > 66 && Math.abs(py - y) > 0.25 && (y < 0.28 || y > 0.72);
// the best of a carrier's teammates by score(i, place, shape) (higher better; null leaves him out), but the carrier and
// anyone sent off → { i, v, p (where he stands), sh } or null
function bestMate(x, y, who, A, D, score) {
  const sh = shape(x, y, A, D); let best = null;
  for (let i = 1; i < 11; i++) { if (i === who || A.off?.has(i)) continue; const v = score(i, sh.att[i], sh); if (v != null && (!best || v > best.v)) best = { i, v, p: sh.att[i], sh }; }
  return best;
}
export function openMan(x, y, who, A = DEFAULT, D = DEFAULT, crossing = 0) {
  const b = bestMate(x, y, who, A, D, (i, [px, py], sh) => {
    if (px < x - 2) return null; const cross = isCross(x, y, px, py); if (cross && !crossing) return null;
    const v = openness(sh, i, D.off) * 1.2 + (px - x) / 30 + (cross ? 0.4 * crossing : 0); return v > 0.35 ? v : null;
  });
  if (!b) return null;
  const [px, py] = b.p, cross = isCross(x, y, px, py);
  return { to: b.i, x: clamp(px + 2, x, 96), y: py, open: openness(b.sh, b.i, D.off), offside: px > 50 && px >= b.sh.line - 1.5, cross }; // (nobody is offside in their own half)
}
// The man behind a carrier at (x, y), for the ball back: an outfield teammate standing behind the ball (never level or
// ahead: a ball back goes back), down the line: a forward's to a midfielder, a midfielder's to a defender, a defender's
// to another defender. switchSide: how much to prefer a man across the pitch from the ball (the triangle: back, then out
// to the other side), 0 the nearest. → { to, x, y } or null when the carrier is the last man
const BACK_TO = { fw: ['mf', 'df'], mf: ['df', 'mf'], df: ['df'], gk: ['df'] };
export function backMan(x, y, who, A = DEFAULT, D = DEFAULT, switchSide = 0) {
  const want = BACK_TO[A.roles[who]] ?? ['df'];
  const b = bestMate(x, y, who, A, D, (i, [px, py]) => { if (px > x - 4) return null; const rank = want.indexOf(A.roles[i]); return -(dist([px, py], [x, y]) + (rank < 0 ? 40 : rank * 12) - switchSide * Math.abs(py - y) * 40); });
  return b && { to: b.i, x: b.p[0], y: b.p[1] };
}
// how many outfield defenders stand where test(x, y) says, in the attackers' frame (but those sent off)
function defenders(x, y, A, D, test) {
  const sh = shape(x, y, A, D); let n = 0;
  for (let k = 1; k < 11; k++) if (!D.off?.has(k) && test(100 - sh.def[k][0], 1 - sh.def[k][1])) n++;
  return n;
}
// … between a shooter at (x, y) and the goal (in the channel a shot would take)
export const inTheWay = (x, y, A = DEFAULT, D = DEFAULT) => defenders(x, y, A, D, (dx, dy) => dx > x + 1 && Math.abs(dy - (y + (0.5 - y) * ((dx - x) / Math.max(1, 100 - x)))) < 0.09);
// … set in their own box (x over 83, between the posts' lines)
export const inBoxDef = (x, y, A = DEFAULT, D = DEFAULT) => defenders(x, y, A, D, (dx, dy) => dx > 83 && dy > 0.2 && dy < 0.8);
// the defender who comes to mark a carrier at (x, y): the nearest of the other side (the goalkeeper only in the box)
const markerFor = (x, y, A = DEFAULT, D = DEFAULT) => nearest(100 - x, 1 - y, false, [100 - x, 1 - y], 100 - x < 14 ? [] : [0], D, A);
export const markChance = (x) => clamp(G().markBase + (G().markDepth * x) / 100, 0, 0.97);
// a shot blocked by a defender in the line goes off them as it came: high with the head, at the post with the body,
// low with a foot
export const BLOCK = { high: 'header', highCorner: 'header', farCorner: 'header', highPost: 'body', farPost: 'body', lowPost: 'foot', lowCorner: 'foot', legs: 'foot' };
// a carrier's taste for each move, by where they are: deep, pass it about; near the box, take people on
const carryTaste = (x) => { const p = G().passTaste; return x < 35 ? { pass: 2.4 * p, press: 1, juke: 0.8 } : x > 70 ? { pass: 0.8 * p, press: 1.2, juke: 1.4 } : { pass: 1.4 * p, press: 1, juke: 1 }; };
// a marker's taste for each move against those (a booked player will not risk a tackle: they chase or poke)
const markTaste = (taste, booked) => (k) => (k === 'tackle' && booked ? 0 : taste[BEATS[k]]);
// … and for the ball back to the man behind, weighed against those: more deep in their own half and with nobody open
// ahead, less near the box
export const backTaste = (x, open) => G().backPass * (x < 40 ? 1.4 : x > 70 ? 0.5 : 1) * (open == null ? 1.6 : 1 - open * 0.6);
// A carrier who has just beaten their mark hits it at once if the shot is on: as keen as an unmarked carrier there
// (shootChance), a little less for each defender still in the way
export const snapChance = (d, y, role, blockers) => shootChance(d, y, role) * (inBox(d, y) ? 1 : clamp(1 - G().shootCover * blockers, 0.4, 1));
// how keen an unmarked carrier is to shoot from d units out (nobody from beyond the range, a few from its edge)
// In the penalty box nobody passes: whoever has it there with a shot on shoots (the tuner's box chances, 100% as they
// come), whatever their position. Out wide of the box and from outside it, by position and angle, falling away to none
// at the range.
export const inBox = (d, y) => d <= 16 && y >= 0.16 && y <= 0.84;
export function shootChance(d, y, role) {
  const T = G(), r = { gk: 0, df: 0.3, mf: 1, fw: 1.3 }[role] ?? 1, lane = [0.35, 0.75, 1, 0.75, 0.35][angleOf(y)];
  if (d > T.shootRange || role === 'gk') return 0;
  if (inBox(d, y)) return clamp(d <= 6 ? T.goalBox : T.shootBox, 0, 1);
  return clamp(T.shootFar * (d <= 16 ? 2 : Math.pow((T.shootRange - d) / (T.shootRange - 16), 2)) * r * lane, 0, 0.95);
}
export const missChance = (d, header = false, y = 0.5) => clamp(G().missBase + G().missPer * d + (header ? G().headerMiss : 0) + (FAR_TARGETS === targetsFrom(y) ? G().angleMiss : 0), 0, 0.92);
// a strength from a chance to win: 0 at evens, ±1 at certain
export const strengthOf = (p) => clamp((p - 0.5) * 2, -1, 1);

// One match from a seed. s: both clubs' strengths. → { ev: [the plays], score, reg (the score at full time), pens,
// kicks (each side's penalties, true scored), winner, end ('reg' | 'et' | 'pens'), stop (stoppage minutes a phase),
// first (who kicked off) }. Each play: { ph, c0, c1 (the phase's clock, match seconds), rest (of that, dead ball after
// it), act, s0, s1 (the ball before and after: { team, who, x, y, mk (the marker, or -1) }), score (after), ... }.
// act: 'kickoff' | 'run' | 'pass' (to the open man; res 'pass', 'intercept' or 'offside') | 'back' (the ball back to the
// man behind, picked in a faceoff) | 'face' (c, m: the picks; res; shoots: the mark beaten and the shot hit at once) |
// 'loose' | 'out' (knocked over the touchline: tx, ty) | 'throwin' | 'shot' (target, dive, covered, res, block, header,
// open, snap: straight off a beaten mark) | 'free' (after an offside) | 'goalkick' | 'corner' (cross, crowd, res) |
// 'punt' | 'roll' | 'keeper' (res) | 'whistle' | 'pen'. formations: each side's (its club's; drawn from the seed when no
// clubs are named), and lineups(m) who plays where in them.
export function simulate(seed, s = [0, 0], formations = null) {
  const T = G(), rng = new RNG(seed), ev = [], score = [0, 0], stop = [], first = rng.int(2);
  formations ??= drawnFormations(seed);
  const L = lineups({ seed, formations }), cards = [new Map(), new Map()];
  L.forEach((x) => { x.off = new Set(); });
  // how keen a side is to cross: hardly at all, unless they are behind with time running out
  const crossing = (team) => { const late = (ph >= 1 && clock > phaseLen(ph) * 0.55) || ph >= 2; return score[team] < score[1 - team] && late ? T.crossLate : T.crossTaste; };
  const nearOf = (side, bx, by, attacking, pt, out = []) => nearest(bx, by, attacking, pt, out, L[side], L[1 - side]);
  const markerOf = (team, x, y) => markerFor(x, y, L[team], L[1 - team]);
  // the man a carrier looks for: a cross only if the side is minded to risk one now
  const manFor = (team, x, y, who) => { const c = crossing(team), m = openMan(x, y, who, L[team], L[1 - team], c); return m?.cross && !rng.chance(Math.min(1, c)) ? openMan(x, y, who, L[team], L[1 - team], 0) : m; };
  // (the man of a unit nearest a place across the pitch, but those sent off; the unit's nearest outfield man if all of it is)
  const nearY = (ids, team, y) => { const on = ids.filter((i) => !L[team].off.has(i)), pool = on.length ? on : [...L[team].df, ...L[team].mf, ...L[team].fw].filter((i) => !L[team].off.has(i)); return pool.reduce((a, i) => (Math.abs(L[team].home[i][1] - y) < Math.abs(L[team].home[a][1] - y) ? i : a)); };
  let ph = 0, clock = 0, st = null, restart = null, reg = null;
  const push = (act, dt, s1, o = {}) => {
    const e = { ph, c0: clock, c1: clock + dt, rest: 0, act, s0: st && { ...st }, s1: s1 && { ...s1 }, ...o };
    clock += dt; if (s1) st = { ...s1 }; e.score = score.slice(); ev.push(e); return e;
  };
  const span = (a, b) => a + rng.next() * (b - a);
  const marked = (team, x, y, k = 1) => (rng.chance(markChance(x) * k * (1 - T.manDown * L[1 - team].off.size)) ? markerOf(team, x, y) : -1); // (a man down, the defence is stretched)
  // the ball to the other side at (x, y) in the side that had it's frame
  const turn = (team, who, x, y, k = 0.5) => ({ team: 1 - team, who, x: 100 - x, y: 1 - y, mk: marked(1 - team, 100 - x, 1 - y, k) });
  // a loose ball at (x, y) in `team`'s frame: the other side wins it `def` of the time; the nearest player gets it
  const loose = (team, x, y, def, why, secs = span(5, 9), far = 0) => {
    const other = rng.chance(def), side = other ? 1 - team : team, fx = other ? 100 - x : x, fy = other ? 1 - y : y;
    const who = nearOf(side, fx, fy, !other, [fx, fy], side === team ? [] : [0]);
    push('loose', secs, { team: side, who, x: fx, y: fy, mk: marked(side, fx, fy, 0.6) }, { why, far });
  };
  // the kick-off: the centre forward taps it back to a midfielder
  const kickoff = (team) => { st = { team, who: nearY(L[team].fw, team, 0.5), x: 50, y: 0.5, mk: -1 }; push('kickoff', 18, { team, who: nearY(L[team].mf, team, 0.45), x: 44, y: 0.45, mk: -1 }); };
  const keeperBall = (team) => { restart = { kind: rng.chance(T.punt) ? 'punt' : 'roll', team }; };
  function shot(o = {}) {
    const { team, who, x, y } = st, d = 100 - x, def = 1 - team, viable = targetsFrom(y);
    const e = { team, who, res: '', header: !!o.header, open: !!o.open, snap: !!o.snap, target: null, dive: null, covered: [] };
    // (the ball's flight: the further out, the longer; hit at once off a beaten mark, there is no setting it up)
    const fly = () => (o.snap ? 2.5 : 4) + d * 0.22 + rng.next() * 1.5;
    if (rng.chance(clamp(missChance(d, o.header, y) + (o.snap ? T.snapMiss : 0), 0, 0.92) * (o.open ? 0.5 : 1))) { // (hit at once, it is less often on target)
      e.res = 'miss'; e.target = rng.chance(0.5) ? 'wide' : 'over';
      const p = push('shot', fly() + T.restShot, null, e); p.rest = T.restShot; restart = { kind: 'goalkick', team: def }; return;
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
      e.res = 'blocked'; e.block = BLOCK[e.target]; e.by = nearOf(def, 100 - x, 1 - y, false, [100 - x + 3, 1 - y], [0]);
      const p = push('shot', Math.min(fly(), 6) + 6, null, e); p.rest = 6;
      if (rng.chance(T.blockCorner)) restart = { kind: 'corner', team, y }; else loose(team, x - 4, y, T.looseDef, 'block');
      return;
    }
    if (o.open) { e.res = 'goal'; } else {
      const read = clamp(T.keeperRead + (T.edge * (s[def] - s[team])) / 2, 0, 1);
      e.dive = rng.chance(read) || open.length === 1 ? e.target : rng.pick(open.filter((tg) => tg !== e.target));
      e.res = e.dive === e.target ? (rng.chance(T.catch) ? 'caught' : 'parried') : 'goal';
    }
    if (e.res === 'goal') { score[team]++; const p = push('shot', fly() + T.restGoal, null, e); p.rest = T.restGoal; restart = { kind: 'kickoff', team: def }; return; }
    const p = push('shot', fly() + T.restShot * 0.6, null, e); p.rest = T.restShot * 0.6;
    if (e.res === 'caught') keeperBall(def); else restart = { kind: 'corner', team, y };
  }
  function unmarked() {
    const { team, who, x, y } = st, role = L[team].roles[who];
    if (st.open) return shot({ open: true });
    if (rng.chance(shootChance(100 - x, y, role))) return shot();
    // nobody has come to mark them: they take the ground in front of them, and play it early only to a man clear ahead
    // of them (a ball through, or across into the box)
    const man = manFor(team, x, y, who);
    // a defender in their own half moves it on quickly and safely, to the nearest man ahead who is free
    if (role === 'df' && x < 50 && man && man.x > x + 3 && rng.chance(T.dfPass)) return through(man, { quick: true });
    if (man && !inBox(100 - x, y) && (man.x >= x + T.throughGain || (man.cross && x > 66)) && rng.chance(T.passFwd * (0.5 + man.open) * (man.cross ? 0.6 : 1))) return through(man);
    // in the other half, with the defence set (nobody open ahead), they keep it: back down the line, out to the other side
    if (x > 50 && !inBox(100 - x, y) && (!man || man.open < 0.5) && rng.chance(T.recycle)) { const b = backMan(x, y, who, L[team], L[1 - team], 1); if (b) return back(b, { recycle: true }, 'back'); }
    const x2 = Math.max(x, Math.min(97, x + span(T.runMin, T.runMax))), y2 = clamp(y + (0.5 - y) * (x2 > 70 ? 0.3 : 0.1) + (rng.next() - 0.5) * 0.12, 0.05, 0.95);
    push('run', span(9, 15), { team, who, x: x2, y: y2, mk: marked(team, x2, y2) });
  }
  // A pass to the open man, forward or across (a cross, a ball into the middle): the more open, the less likely cut out
  // and the less likely marked when it gets there. To a man on the brink of the defence it can be offside: a free kick
  // to the defence. Played from a mark it is the faceoff's pass (poke beats it); o: what to add to the play.
  function through(man, o = {}, act = 'pass') {
    const { team, who, x, y } = st, { to, x: x2, y: y2, open } = man, dt = span(5, 8);
    if (man.offside && rng.chance(T.offside)) { restart = { kind: 'free', team: 1 - team, x: 100 - x2, y: 1 - y2 }; return push(act, dt, null, { ...o, res: 'offside', to, tx: x2, ty: y2 }); }
    // (a cross into a set defence is cut out most of the time: the more defenders in the box, the more often)
    const cut = man.cross ? T.crossCut * clamp(inBoxDef(x, y, L[team], L[1 - team]) / 4, 0.3, 1) * (1 - open * 0.4)
      : (T.interceptFwd + (T.interceptDepth * x2) / 100) * (1 - open * 0.75) * (o.quick ? T.dfSafe : 1);
    if (rng.chance(cut)) {
      const by = nearOf(1 - team, 100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0]);
      return push(act, dt, turn(team, by, x2, y2), { ...o, res: 'intercept', to, by, tx: x2, ty: y2, cross: man.cross });
    }
    if (x2 >= 84 && x2 > x + 6 && rng.chance(T.keeperOut)) { // through on goal: the goalkeeper comes for it
      const won = rng.chance(T.keeperWin);
      push('keeper', span(7, 11), won ? { team: 1 - team, who: 0, x: 100 - x2, y: 1 - y2, mk: -1 } : { team, who: to, x: x2, y: y2, mk: -1, open: true }, { res: won ? 'won' : 'beaten', to, tx: x2, ty: y2, from: who });
      if (won) keeperBall(1 - team);
      return;
    }
    return push(act, dt, { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, 1 - open * 0.8) }, { ...o, res: 'pass', to, cross: man.cross });
  }
  // the ball back: to the man behind (backMan), where he stands; hardly ever cut out, and he has time on it
  function back(man, o = {}, act = 'back') {
    const { team, mk } = st, { to, x: x2, y: y2 } = man, dt = span(4, 6);
    if (rng.chance(T.interceptBack)) { const by = nearOf(1 - team, 100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0, mk]); return push(act, dt, turn(team, by, x2, y2), { ...o, res: 'intercept', to, by, tx: x2, ty: y2 }); }
    return push(act, dt, { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, T.backRelief) }, { ...o, res: 'pass', to });
  }
  function face() {
    const { team, who, x, y, mk } = st, def = 1 - team, taste = carryTaste(x), role = L[team].roles[who];
    // the carrier's picks: pass (to the open man ahead), press, juke, or the ball back to the man behind (only under a
    // mark, only if there is a man behind, and only when they pick it over the others; no marker's move beats it)
    const man = manFor(team, x, y, who), behind = backMan(x, y, who, L[team], L[def]);
    if (behind) taste.back = backTaste(x, man ? man.open : null);
    if (!man && !behind) taste.pass = 0; // (nobody to give it to: take them on)
    if (inBox(100 - x, y)) { taste.pass = 0; delete taste.back; } // (in the penalty box nobody passes: they work the shot, press or juke)
    const booked = cards[def].get(mk) === 1;
    let c = rng.weighted(Object.keys(taste), (m) => taste[m]), m = rng.weighted(MARK, markTaste(taste, booked));
    if (c === 'back') return back(behind, { m });
    const lean = T.markRead + (T.edge * (s[def] - s[team])) / 2;
    if (lean > 0 && rng.chance(lean) && !(booked && COUNTER[c] === 'tackle')) m = COUNTER[c];
    else if (lean < 0 && rng.chance(-lean)) c = rng.pick(CARRY.filter((k) => BEATS[m] !== k && taste[k] > 0));
    const o = { c, m, res: '' }, dt = span(2, 3.5);
    // the referee: a tackle (more so) or a poke can be a foul worth a card: the ball dead, a free kick where it happened.
    // A second yellow, or now and then a straight red, and the side plays a man down.
    if ((m === 'tackle' || m === 'poke') && rng.chance((m === 'tackle' ? T.yellowTackle : T.yellowPoke) * (booked ? 0.4 : 1))) { // (a booked player goes in carefully)
      const red = m === 'tackle' && rng.chance(T.straightRed), n = (cards[def].get(mk) ?? 0) + 1, card = red ? 'red' : n >= 2 ? 'second' : 'yellow';
      cards[def].set(mk, red ? 2 : n); if (card !== 'yellow') L[def].off.add(mk);
      restart = { kind: 'free', team, x, y };
      return push('card', dt + span(14, 20), null, { ...o, res: 'foul', card, by: mk, team: def, on: who, off: [...L[def].off] });
    }
    if (c === 'pass') {
      if (m === 'poke') {
        // poked: the ball is knocked away from the carrier, back the way they came or out to a side; over the touchline
        // it is out of play, a throw-in to the side that had it
        o.res = 'poked'; push('face', dt, null, o);
        const far = span(T.pokeMin, T.pokeMax) * (rng.chance(T.pokeLong) ? 1.6 : 1), a = (rng.next() - 0.5) * Math.PI * 1.3, px = clamp(x - Math.cos(a) * far, 2, 98), side = Math.sin(a) * far;
        // (knocked toward the middle there are players to stop it; toward the touchline nobody is, and it runs on)
        const py = y + (side * ((side < 0) === (y < 0.5) ? T.pokeRun : 1)) / 60;
        if (py < 0 || py > 1) { push('out', 1.5 + far * 0.25, null, { why: 'poke', by: mk, tx: px, ty: py < 0 ? 0 : 1 }); restart = { kind: 'throw', team, x: px, y: py < 0 ? 0 : 1 }; return; }
        return loose(team, px, clamp(py, 0.03, 0.97), T.looseDef, 'poke', 2 + far * 0.3, far);
      }
      return man ? through(man, o, 'face') : back(behind, { ...o, back: true }, 'face'); // (nobody open ahead: it goes back)
    }
    if (c === 'press') {
      // the tackle goes through the ball and on past the carrier: the tackler comes out the far side with it
      if (m === 'tackle') { const t1 = turn(team, mk, x, y); t1.x = Math.min(97, t1.x + 3); return push('face', dt, t1, { ...o, res: 'tackled' }); }
      return push('face', dt, { team, who, x: Math.max(x, Math.min(97, x + span(T.pressMin, T.pressMax))), y, mk }, { ...o, res: 'press' });
    }
    if (m === 'chase') return push('face', dt, { team, who, x: Math.max(x, Math.min(97, x + span(0.5, 2))), y: clamp(y + (rng.next() - 0.5) * 0.12, 0.05, 0.95), mk }, { ...o, res: 'chased' }); // (jostled, a little ground)
    // juked: the mark is beaten. With a shot on they hit it at once, out of the sidestep (nobody gets across in time);
    // otherwise, near the box, another defender may step across to cover
    const x2 = Math.min(97, x + span(2, 5)), y2 = clamp(y + (0.5 - y) * 0.35, 0.05, 0.95);
    if (rng.chance(snapChance(100 - x2, y2, role, inTheWay(x2, y2, L[team], L[def])))) { push('face', span(2, 3), { team, who, x: x2, y: y2, mk: -1 }, { ...o, res: 'dodged', shoots: true }); return shot({ snap: true }); }
    return push('face', dt, { team, who, x: x2, y: y2, mk: rng.chance(T.cover * (x > 70 ? 1 : 0.3)) ? nearOf(def, 100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0, mk]) : -1 }, { ...o, res: 'dodged' });
  }
  function corner({ team, y }) {
    const side = laneOf(y) === 1 ? (rng.chance(0.5) ? 0.02 : 0.98) : y < 0.5 ? 0.02 : 0.98, taker = nearOf(team, 99, side, true, [99, side], [0]);
    st = { team, who: taker, x: 99, y: side, mk: -1 };
    const cross = rng.pick(CROSSES), crowd = rng.pick(CROSSES), near = side < 0.5 ? 0.36 : 0.64;
    const spot = { near: [95, near], spot: [89, 0.5], far: [94, 1 - near] }[cross];
    if (cross === crowd) { push('corner', span(14, 18), null, { cross, crowd, res: 'cleared', side }); return loose(team, 82, spot[1], T.clearDef, 'clear'); }
    const to = nearOf(team, spot[0], spot[1], true, spot, [0, taker]);
    push('corner', span(14, 18), { team, who: to, x: spot[0], y: spot[1], mk: -1 }, { cross, crowd, res: 'chance', side, to });
    shot({ header: rng.chance(T.header) });
  }
  function step() {
    if (restart) {
      const r = restart; restart = null;
      if (r.kind === 'kickoff') return kickoff(r.team);
      if (r.kind === 'goalkick') { st = { team: r.team, who: 0, x: 5, y: 0.5, mk: -1 }; const y = rng.pick([0.15, 0.85]); return push('goalkick', span(12, 18), { team: r.team, who: nearY(L[r.team].df, r.team, y), x: 16, y, mk: -1 }); }
      if (r.kind === 'corner') return corner(r);
      if (r.kind === 'free') { st = { team: r.team, who: nearOf(r.team, r.x, r.y, true, [r.x, r.y], [0]), x: r.x, y: r.y, mk: -1 }; return push('free', span(10, 14), { ...st, x: Math.min(97, r.x + 8) }); }
      if (r.kind === 'throw') { // a throw-in, from where it went out: to a teammate a few yards in from the line
        const side = r.y < 0.5 ? 0.01 : 0.99, taker = nearOf(r.team, r.x, side, true, [r.x, side], [0]);
        st = { team: r.team, who: taker, x: r.x, y: side, mk: -1 };
        const x2 = clamp(r.x + span(-5, 8), 3, 96), y2 = side < 0.5 ? span(0.1, 0.24) : span(0.76, 0.9), to = nearOf(r.team, x2, y2, true, [x2, y2], [0, taker]);
        return push('throwin', span(8, 12), { team: r.team, who: to, x: x2, y: y2, mk: marked(r.team, x2, y2, 0.6) }, { to });
      }
      st = { team: r.team, who: 0, x: 8, y: 0.5, mk: -1 };
      if (r.kind === 'roll') { const y = rng.pick([0.2, 0.8]); return push('roll', span(8, 12), { team: r.team, who: nearY(L[r.team].df.slice(1, -1), r.team, y), x: 15, y, mk: -1 }); }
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
      push('pen', 0, null, { team: k, who: penOrder(L[k])[(kicks[k].length - 1) % 11], res, target, dive, n: kicks[k].length, pens: pens.slice() });
    }
  }
  const winner = score[0] !== score[1] ? (score[0] > score[1] ? 0 : 1) : pens[0] > pens[1] ? 0 : 1;
  return { seed, s, ev, score, reg, pens, kicks, winner, end, stop, first, kfirst, formations, off: L.map((x) => [...x.off]) };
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
export const script = (seed, field) => { const f = formationsOf(field); return scriptBet(seed, field, (sd, st) => simulate(sd, st, f)); };
// each club's chance of landing each bet at strengths s, by sampling matches between them → [{ win, reg, by2 }, …]
export const globChances = (s, seed = 1, N = 240) => sampleChances(simulate, globHit, GL_MARKETS, s, seed, N, 0x9e3779b1);

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, scene, ... } in seconds from the screen turning on. scene: 'ad' | 'pre' | 'walk' |
// 'kickoff' | 'pitch' (the stadium camera) | 'close' (a close-up) | 'desk' | 'card' | 'pens' | 'final'. Each carries
// ph (the phase), clock ([start, end] in the phase's match seconds), score, pens, the play it shows (e) and, on the
// pitch, the ball before and after (s0, s1) and its path (ball: [x0, y0, x1, y1, arc] in pitch coordinates, club 0
// attacking right in the first half); call (the line under the bar from here on: { key, team, who }), hype (0 … 1),
// cheer (which club's end is up), ref (the referee's signal).
const CARD_CALL = { yellow: 'tv.gl.call.yellow', second: 'tv.gl.call.second', red: 'tv.gl.call.red' };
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
  let t = 0, score = [0, 0], call = null, ph = 0, clock = 0, pens = [[], []], off = [[], []];
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'pitch', ph, clock: [clock, clock], call, hype: 0.25, cheer: -1, ref: 'run', ...o };
    b.score = score.slice(); b.pens = pens.map((p) => p.slice()); b.off = off; beats.push(b); t += dur; call = b.call; return b;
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
    // (a poke knocked well away goes up off the grass)
    const b = ball(e, s0, s1, e.act === 'goalkick' ? 9 : e.act === 'corner' ? 8 : crossed ? 6 : e.act === 'throwin' ? 5 : e.act === 'pass' || e.act === 'free' ? 2 : e.act === 'out' ? 1 + (e.why === 'poke' ? 3 : 0) : e.act === 'loose' && e.why === 'poke' ? Math.min(6, (e.far ?? 0) * 0.3) : 0);
    if ((e.res === 'intercept' || e.res === 'offside' || e.act === 'keeper' || e.act === 'out') && e.tx != null) { const p = absOf(s0.team, e.ph, e.tx, e.ty); b[2] = p[0]; b[3] = p[1]; }
    const said = e.act === 'card' ? { key: CARD_CALL[e.card], team: e.team, who: e.by } : e.res === 'offside' ? { key: 'tv.gl.call.offside', team: s0.team, who: e.to } : e.act === 'face' ? { tackled: { key: 'tv.gl.call.tackle', team: s1.team, who: s1.who }, poked: { key: 'tv.gl.call.poke', team: 1 - s0.team, who: s0.mk }, intercept: { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }, dodged: { key: 'tv.gl.call.juke', team: s0.team, who: s0.who } }[e.res]
      : e.res === 'offside' ? { key: 'tv.gl.call.offside', team: s0.team, who: e.to }
      : (e.act === 'pass' || e.act === 'back') && e.res === 'intercept' ? { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }
      : e.act === 'free' ? { key: 'tv.gl.call.free', team: s0.team, who: s0.who }
      : e.act === 'out' ? { key: 'tv.gl.call.out', team: s0.team, who: s0.who }
      : e.act === 'throwin' ? { key: 'tv.gl.call.throwin', team: s0.team, who: s0.who }
      : e.act === 'corner' ? { key: 'tv.gl.call.corner', team: s0.team, who: s0.who }
      : e.act === 'goalkick' ? { key: 'tv.gl.call.goalkick', team: s0.team, who: 0 }
      : e.act === 'keeper' ? { key: e.res === 'won' ? 'tv.gl.call.claims' : 'tv.gl.call.beaten', team: e.res === 'won' ? 1 - s0.team : s0.team, who: e.res === 'won' ? 0 : e.to }
      : null;
    const near = Math.max(s0.x, s1.team === s0.team ? s1.x : 0), hype = 0.2 + clamp((near - 50) / 50, 0, 1) * 0.5;
    play(e, e.act, live, { ball: b, hype, cheer: near > 70 ? s0.team : -1, ...(said ? { call: said } : {}), ...(e.act === 'card' ? { ref: e.card === 'yellow' ? 'yellow' : 'red', hype: 0.6 } : e.act === 'corner' || e.act === 'goalkick' || e.act === 'free' || e.act === 'throwin' ? { ref: 'point' } : e.act === 'out' ? { ref: 'whistle' } : e.res === 'offside' ? { ref: 'whistle' } : {}) });
    // the fourth official's board, a minute before the half's time is up: the stoppage called
    if (ph < 4 && !called[ph] && clock >= phaseLen(ph) - 60) { called[ph] = true; const bb = beats.at(-1); bb.call = { key: 'tv.gl.call.added', n: m.stop[ph] }; call = bb.call; }
    if (e.act === 'card' && e.card !== 'yellow') off = off.map((o, k) => (k === e.team ? [...o, e.by] : o)); // (shown the card, they are gone from the next play on)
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
