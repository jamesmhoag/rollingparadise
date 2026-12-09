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
import { sampleChances, crew, scriptBet, calibrated } from './packing.js';
import { CALIBRATION } from '../content/calibration.js';
import { CLUBS } from '../content/clubs.js';
import * as BALL from './ball.js';
import { chooser } from '../variety.js';
import { once, simKey } from '../played.js';
// VG, VA-1 the ways a scorer celebrates (ui/channels/globall.js draws each): never one player's same way twice running
export const CELEBRATIONS = ['slide', 'naruto', 'flag', 'fists', 'shush', 'knee'];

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
const COUNTER = { press: 'tackle', juke: 'chase', pass: 'poke', clear: 'poke' }; // (a clearance: the marker tries to charge it down)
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
// GL-1: the bench's places (content/clubs.js BENCH, as roles), how hard each place runs, and who covers a place when the
// bench has nobody for it (a forward's place by a midfielder, a midfielder's by a forward or a defender, a defender's by a midfielder)
export const BENCH_ROLES = ['gk', 'df', 'mf', 'mf', 'fw'];
const TIRE_ROLE = { gk: 0.25, df: 0.85, mf: 1.1, fw: 1 }, NEXT_ROLE = { fw: ['mf'], mf: ['fw', 'df'], df: ['mf'] };
// Who is in each place after the first n plays: [[squad index for each of the eleven places], …] a side (the bench after
// the eleven: a substitute takes his man's place). A stoppage's substitutions ride on its restart's play (changes: [{
// team, subs: [{ slot, off, on }] }], made before it is taken; subSecs: the match seconds they take, at its start).
export function onField(ev, n = ev.length) {
  const on = [0, 1].map(() => Array.from({ length: 11 }, (_, i) => i));
  for (let i = 0; i < Math.min(n, ev.length); i++) for (const c of ev[i].changes || []) for (const g of c.subs) on[c.team][g.slot] = g.on;
  return on;
}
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
// The man a carrier lofts it up to: a teammate a line or two ahead (12 to 45 units up the field), the more open the
// better; a ball in the air is rarely cut out. → as openMan, with loft: true, or null
export function loftMan(x, y, who, A = DEFAULT, D = DEFAULT) {
  const b = bestMate(x, y, who, A, D, (i, [px, py], sh) => { if (px < x + 12 || px > x + 45 || isCross(x, y, px, py)) return null; const o = openness(sh, i, D.off); return o > 0.3 ? o * 1.2 + (px - x) / 40 : null; });
  if (!b) return null;
  return { to: b.i, x: clamp(b.p[0] + 1, x, 96), y: b.p[1], open: openness(b.sh, b.i, D.off), offside: b.p[0] > 50 && b.p[0] >= b.sh.line - 1.5, cross: false, loft: true };
}
// how long a ball takes to get there, in match seconds: a pass along the grass, or one lofted (slower across the ground)
export const flightOf = (d, loft = false) => G().passBase + d * (loft ? G().loftPer : G().passPer);
// how keen a defender on the ball in their own half is to clear it, by where he is: deep, always; near halfway, hardly
export const clearTaste = (x) => G().clearTaste * clamp((G().clearLine - x) / (G().clearLine - 10), 0, 1.4);
// How much room a carrier at (x, y) has: how far (units) to the nearest defender in the defence's shape, the ball there
export function roomAt(x, y, A = DEFAULT, D = DEFAULT, at = [x, y]) {
  const sh = shape(x, y, A, D); let d = Infinity;
  for (let k = 0; k < 11; k++) if (!D.off?.has(k)) d = Math.min(d, dist(at, [100 - sh.def[k][0], 1 - sh.def[k][1]]));
  return d;
}
// Where an unmarked carrier runs: the lane across (a little either way, or straight on) with the most room ahead, and
// only part of the way to the nearest defender in it, so the man coming to mark him meets him halfway
export function runTo(x, y, len, A = DEFAULT, D = DEFAULT) {
  let best = null;
  for (const dy of [-0.22, -0.11, 0, 0.11, 0.22]) {
    const ly = clamp(y + dy, 0.06, 0.94), x2 = Math.min(97, x + len), room = roomAt(x, y, A, D, [x2, ly]) - Math.abs(dy) * 6 - (x2 > 70 ? Math.abs(ly - 0.5) * 8 : 0);
    if (!best || room > best.room) best = { y: ly, room };
  }
  const ahead = roomAt(x, y, A, D, [x + len * 0.5, best.y]); // (the nearest defender to his way: he goes only so far toward him)
  return { x: Math.max(x, Math.min(97, x + Math.min(len, Math.max(len * 0.45, ahead * 0.55)))), y: best.y };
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
// how far up the goalkeeper walks holding a caught ball: to the edge of the penalty box (its line at 16), the big box;
// the goal box is the small one in front of the goal
export const HOLD_X = 15.7;
export const PEN_KICK = 44; // match seconds a penalty's kick takes (the run-up and the strike, close up)
export function simulate(seed, s = [0, 0], formations = null) {
  const T = G(), rng = new RNG(seed), ev = [], score = [0, 0], stop = [], first = rng.int(2);
  formations ??= drawnFormations(seed);
  const L = lineups({ seed, formations }), cards = [new Map(), new Map()];
  // GL-1: each player's legs (1 fresh) and engine (how slowly he tires, his own, drawn apart from the play), who is in
  // each place (sq: the squad index; the bench after the eleven) and the subs used
  const fit = new RNG((seed ^ 0x7a11f00d) >>> 0);
  L.forEach((x) => { x.off = new Set(); x.sq = x.roles.map((_, i) => i); x.legs = x.roles.map(() => 1); x.engine = Array.from({ length: 11 + BENCH_ROLES.length }, () => 0.8 + fit.next() * 0.4); x.used = new Set(); x.subs = 0; x.windows = 0; });
  // how keen a side is to cross: hardly at all, unless they are behind with time running out
  const crossing = (team) => { const late = (ph >= 1 && clock > phaseLen(ph) * 0.55) || ph >= 2; return score[team] < score[1 - team] && late ? T.crossLate : T.crossTaste; };
  const nearOf = (side, bx, by, attacking, pt, out = []) => nearest(bx, by, attacking, pt, out, L[side], L[1 - side]);
  const markerOf = (team, x, y) => markerFor(x, y, L[team], L[1 - team]);
  // the man a carrier looks for: a cross only if the side is minded to risk one now
  const winger = (team, who, x) => { const r = L[team].roles[who], hy = L[team].home[who][1]; return (r === 'fw' || r === 'mf') && (hy < 0.24 || hy > 0.76) && x > 60; }; // (AG-12: down the touchline, to cross it)
  const manFor = (team, x, y, who) => { const c = winger(team, who, x) ? Math.max(crossing(team), T.wingCross) : crossing(team), m = openMan(x, y, who, L[team], L[1 - team], c); return m?.cross && !rng.chance(Math.min(1, c)) ? openMan(x, y, who, L[team], L[1 - team], 0) : m; };
  // (the man of a unit nearest a place across the pitch, but those sent off; the unit's nearest outfield man if all of it is)
  const nearY = (ids, team, y) => { const on = ids.filter((i) => !L[team].off.has(i)), pool = on.length ? on : [...L[team].df, ...L[team].mf, ...L[team].fw].filter((i) => !L[team].off.has(i)); return pool.reduce((a, i) => (Math.abs(L[team].home[i][1] - y) < Math.abs(L[team].home[a][1] - y) ? i : a)); };
  // poss: where and when the side on the ball won it (a shot soon after winning it in their own half is a fast break)
  let ph = 0, clock = 0, st = null, restart = null, reg = null, poss = { team: -1, x: 50, at: 0 };
  // tiring: everyone on the pitch a little each match second, the two in a faceoff a little more
  const tire = (dt, act) => {
    if (ph > 3) return;
    for (const X of L) X.roles.forEach((r, i) => { if (!X.off.has(i)) X.legs[i] = Math.max(0.05, X.legs[i] - (dt * T.tireRate * TIRE_ROLE[r]) / X.engine[X.sq[i]]); });
    if (act === 'face' && st && st.mk >= 0) { const c = L[st.team], d = L[1 - st.team]; c.legs[st.who] = Math.max(0.05, c.legs[st.who] - T.tireWork); d.legs[st.mk] = Math.max(0.05, d.legs[st.mk] - T.tireWork); }
  };
  let changes = null; // (substitutions made at this stoppage: carried by the restart's own play, GL-1)
  const push = (act, dt, s1, o = {}) => {
    if (changes) { o = { ...o, changes, subSecs: T.subSecs * changes.length }; dt += o.subSecs; changes = null; }
    tire(dt, act);
    const e = { ph, c0: clock, c1: clock + dt, rest: 0, act, s0: st && { ...st }, s1: s1 && { ...s1 }, ...o };
    clock += dt; if (s1) { if (s1.team !== poss.team) poss = { team: s1.team, x: s1.x, at: clock }; st = { ...s1 }; } e.score = score.slice(); ev.push(e); return e;
  };
  const span = (a, b) => a + rng.next() * (b - a);
  const far = (x, y, x2, y2) => Math.hypot(x2 - x, (y2 - y) * 60);
  const marked = (team, x, y, k = 1) => (rng.chance(markChance(x) * k * (1 - T.manDown * L[1 - team].off.size) * (L[team].pulled ? 1 - T.pulledPress : 1)) ? markerOf(team, x, y) : -1); // (a man down, the defence is stretched)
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
  // the goalkeeper's ball: off a fast break, now and then booted at once three quarters of the way up the field; otherwise
  // held while the other side gets back and his defenders get out of the box, then rolled out or punted
  const keeperBall = (team, fast = false) => { restart = fast && rng.chance(T.counterBoot) ? { kind: 'punt', team, boot: true } : { kind: rng.chance(T.punt) ? 'punt' : 'roll', team, hold: true }; };
  // a foul: a free kick where it happened, or a penalty in the box
  const foulKick = (team, x, y) => { restart = inBox(100 - x, y) ? { kind: 'pen', team } : { kind: 'free', team, x, y, foul: true }; };
  function shot(o = {}) {
    const { team, who, x, y } = st, d = 100 - x, def = 1 - team, viable = targetsFrom(y);
    // AG-7, AG-8, AG-12 how it is finished: a ball crossed in is headed (jumping, or diving at a low one), volleyed, or turned
    // in with a foot stuck out (hit at once); in the box, now and then, a bicycle kick off a ball popped up
    const finish = o.wall || o.open ? null : st.crossed ? (rng.chance(T.redirect) ? 'redirect' : rng.pick(['header', 'header', 'diving', 'volley'])) : o.header ? (rng.chance(0.3) ? 'diving' : 'header') : inBox(d, y) && rng.chance(T.bicycle) ? 'bicycle' : null;
    if (finish === 'header' || finish === 'diving') o = { ...o, header: true };
    const e = { team, who, res: '', header: !!o.header, open: !!o.open, snap: !!o.snap, target: null, dive: null, covered: [], ...(finish ? { finish } : {}), ...(o.wall ? { wall: o.wall } : {}) };
    const fast = poss.team === team && poss.x < 50 && clock - poss.at < T.breakSecs; // (off a fast break: the other side is caught upfield)
    // (the ball's flight: the further out, the longer; hit at once off a beaten mark, there is no setting it up)
    const fly = () => (o.snap ? 2.5 : 4) + d * 0.22 + rng.next() * 1.5;
    const scored = () => { score[team]++; const p = push('shot', fly() + T.restGoal, null, e); p.rest = T.restGoal; restart = { kind: 'kickoff', team: def }; };
    // a free kick over or round the wall: the wall stops some of them, and they miss more often than a shot in play
    if (o.wall && rng.chance(T.wallBlock)) {
      e.res = 'blocked'; e.block = rng.chance(0.5) ? 'header' : 'body'; e.by = nearOf(def, 100 - x - 9, 1 - y, false, [100 - x - 9, 1 - y], [0]); e.wallHit = true;
      const p = push('shot', 3 + 6, null, e); p.rest = 6;
      if (rng.chance(T.blockCorner)) restart = { kind: 'corner', team, y }; else loose(team, x - 3, y, T.looseDef, 'block');
      return;
    }
    if (rng.chance(o.wall ? T.fkMiss : clamp(missChance(d, o.header, y) + T.tiredMiss * (1 - L[team].legs[who]) + (o.snap || finish === 'redirect' ? T.snapMiss : 0) + (finish === 'bicycle' ? 0.2 : 0), 0, 0.92) * (o.open ? 0.5 : 1))) { // (hit at once, it is less often on target)
      e.res = 'miss'; e.target = rng.chance(0.5) ? 'wide' : 'over';
      // BP-4 now and then a miss is only just one, off the woodwork: off the inside of the post and in, back out into
      // play (a loose ball in front of goal), or away behind
      if (!o.wall && rng.chance(T.woodwork * (inBox(d, y) ? 1.3 : 1))) {
        e.post = e.target === 'over' ? 'bar' : 'post'; const r = rng.next();
        if (r < T.postIn) { e.res = 'goal'; e.target = rng.pick(viable); return scored(); }
        if (r < T.postIn + T.postBack) { e.back = true; const p = push('shot', Math.min(fly(), 6) + 4, null, e); p.rest = 4; loose(team, Math.max(x, 90), 0.5 + (y - 0.5) * 0.4, T.looseDef, 'post'); return; }
      }
      const p = push('shot', fly() + T.restShot, null, e); p.rest = T.restShot; restart = { kind: 'goalkick', team: def }; return;
    }
    // the defenders in the line: each goes for a target to block (more of them in the middle); the shooter picks theirs
    // at the same time, and one read right blocks it, with the head, the body or a foot
    if (!o.open && !o.wall) {
      const w = viable === TARGETS ? [0.25, 0.3, 0.25, 0.15, 0.05] : viable === SIDE_TARGETS ? [0.5, 0.35, 0.15] : [0.7, 0.3];
      const n = Math.min(viable === TARGETS ? T.coverMax : viable.length - 1, rng.weighted([...w.keys()], (k) => w[k]));
      e.covered = rng.shuffle(viable).slice(0, n);
    }
    e.target = rng.pick(viable);
    const open = viable.filter((tg) => !e.covered.includes(tg));
    if (e.covered.includes(e.target)) { // a defender read it: blocked
      e.res = 'blocked'; e.block = BLOCK[e.target]; e.by = nearOf(def, 100 - x, 1 - y, false, [100 - x + 3, 1 - y], [0]);
      // AG-8 in off the man who blocked it, near his own goal: an own goal; AG-9 blocked with an arm: a hand ball
      if (e.block !== 'header' && d <= 14 && rng.chance(T.ownGoal)) { e.res = 'goal'; e.og = true; return scored(); }
      if (e.block === 'body' && rng.chance(T.handBall)) { e.hand = true; const p = push('shot', 3 + T.restShot * 0.5, null, e); p.rest = T.restShot * 0.5; foulKick(team, x, y); return; }
      const p = push('shot', Math.min(fly(), 6) + 6, null, e); p.rest = 6;
      if (rng.chance(T.blockCorner)) restart = { kind: 'corner', team, y }; else loose(team, x - 4, y, T.looseDef, 'block');
      return;
    }
    if (o.open) { e.res = 'goal'; } else {
      const read = clamp(T.keeperRead + (T.edge * (s[def] - s[team])) / 2, 0, 1);
      e.dive = rng.chance(read) || open.length === 1 ? e.target : rng.pick(open.filter((tg) => tg !== e.target));
      if (L[def].pulled) e.standIn = true;
      const saved = e.dive === e.target && !(L[def].pulled && !rng.chance(T.standInSave)); // (GL-2: a stand-in in goal reads it but often cannot keep it out)
      if (saved) { // BP-4 held or parried by the ball as it arrives: its pace, and whether it bounced up in front of him
        const f = flightTo(d, o.header); e.pace = Math.round(f.pace); if (f.bounced) e.skid = true;
        e.res = rng.chance(T.catch * clamp(1.5 - f.pace / 90, 0.45, 1.25) * (f.bounced ? 0.6 : 1)) ? 'caught' : 'parried';
        if (e.res === 'parried' && rng.chance(Math.min(0.9, T.spill * (f.bounced ? 1.5 : 1) * clamp(f.pace / 70, 0.5, 1.4)))) e.spill = true; // (spilled in front of him, not out)
      } else e.res = 'goal';
    }
    if (e.res === 'goal') return scored();
    const p = push('shot', (e.spill ? Math.min(fly(), 6) + 3 : fly() + T.restShot * 0.6), null, e); p.rest = e.spill ? 3 : T.restShot * 0.6;
    if (e.res === 'caught') keeperBall(def, fast); else if (e.spill) loose(team, 95, 0.5 + (y - 0.5) * 0.3, T.looseDef, 'spill'); else restart = { kind: 'corner', team, y };
  }
  // BP-4 a shot's ball (sport/ball.js): struck at its pace (a header softer, from up at the head), skimming or rising; how
  // hard it arrives at the goal line d out (pitch units: metres), and whether it bounced in the last few yards in front
  // of the goalkeeper. → { pace (ft/s), bounced }
  function flightTo(d, header) {
    const v = header ? span(36, 50) : span(60, 92), P = BALL.path({ v, el: header ? span(-0.25, 0.1) : span(-0.02, 0.2), spin: span(-0.2, 0.5), ball: BALL.BALLS.globall, surf: () => 'grass', h0: header ? 6 : 0.4, max: 4 });
    const ft = d * 3.28, t = Math.min(BALL.tAt(P, ft), P.t.at(-1)), i = Math.max(1, Math.min(P.t.length - 1, Math.round(t * 120)));
    return { pace: Math.hypot(P.r[i] - P.r[i - 1], P.h[i] - P.h[i - 1]) * 120, bounced: P.hops.some((hp) => hp.r < ft && hp.r > ft - 20) };
  }
  function unmarked() {
    const { team, who, x, y } = st, role = L[team].roles[who];
    if (st.open) return shot({ open: true });
    if (rng.chance(shootChance(100 - x, y, role))) return shot();
    // nobody has come to mark them: they take the ground in front of them, and play it early only to a man clear ahead
    // of them (a ball through, or across into the box)
    const man = manFor(team, x, y, who), deep = role === 'df' && x < T.clearLine;
    // a defender in their own half moves it on quickly and safely, to the nearest man ahead who is free; or lofts it up a
    // line or two; or, the deeper he is, the more likely, just clears it. He never runs with it.
    if (deep && man && man.x > x + 3 && rng.chance(T.dfPass * (1 - clearTaste(x) * 0.5))) return through(man, { quick: true });
    const lob = inBox(100 - x, y) ? null : loftMan(x, y, who, L[team], L[1 - team]);
    if (lob && rng.chance(T.loft * (deep ? 1.5 : 1))) return through(lob, { loft: true });
    if (deep) return clear();
    if (man && !inBox(100 - x, y) && (man.x >= x + T.throughGain || (man.cross && x > 66)) && rng.chance(T.passFwd * (0.5 + man.open) * (man.cross ? 0.6 : 1))) return through(man);
    // in the other half, with the defence set (nobody open ahead), they keep it: back down the line, out to the other side
    if (x > 50 && !inBox(100 - x, y) && (!man || man.open < 0.5) && rng.chance(T.recycle)) { const b = backMan(x, y, who, L[team], L[1 - team], 1); if (b) return back(b, { recycle: true }, 'back'); }
    // a defender closing and a man in space: give it to him rather than run into the mark
    if (man && !man.cross && !inBox(100 - x, y) && man.open >= 0.5 && roomAt(x, y, L[team], L[1 - team]) < T.pressRoom && rng.chance(T.spacePass)) return through(man, { space: true });
    // else into the open field: the lane with the most room, the marker coming out to meet him
    const way = runTo(x, y, span(T.runMin, T.runMax), L[team], L[1 - team]), x2 = way.x, y2 = clamp(way.y + (rng.next() - 0.5) * 0.04, 0.05, 0.95);
    push('run', span(9, 15), { team, who, x: x2, y: y2, mk: marked(team, x2, y2) });
  }
  // A pass to the open man, forward or across (a cross, a ball into the middle): the more open, the less likely cut out
  // and the less likely marked when it gets there. To a man on the brink of the defence it can be offside: a free kick
  // to the defence. Played from a mark it is the faceoff's pass (poke beats it); o: what to add to the play.
  function through(man, o = {}, act = 'pass') {
    const { team, who, x, y } = st, { to, x: x2, y: y2, open } = man, loft = !!(o.loft || man.loft), dt = flightOf(far(x, y, x2, y2), loft) + span(0, 1.5);
    if (loft) o = { ...o, loft: true };
    if (man.offside && rng.chance(T.offside)) { restart = { kind: 'free', team: 1 - team, x: 100 - x2, y: 1 - y2 }; return push(act, dt, null, { ...o, res: 'offside', to, tx: x2, ty: y2 }); }
    // (a cross into a set defence is cut out most of the time: the more defenders in the box, the more often)
    const cut = man.cross ? T.crossCut * clamp(inBoxDef(x, y, L[team], L[1 - team]) / 4, 0.3, 1) * (1 - open * 0.4)
      : (T.interceptFwd + (T.interceptDepth * x2) / 100) * (1 - open * 0.75) * (o.quick ? T.dfSafe : 1) * (loft ? T.loftSafe : 1); // (up in the air, it is rarely cut out)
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
    return push(act, dt, { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, 1 - open * 0.8), crossed: !!man.cross }, { ...o, res: 'pass', to, cross: man.cross });
  }
  // the ball back: to the man behind (backMan), where he stands; hardly ever cut out, and he has time on it
  function back(man, o = {}, act = 'back') {
    const { team, mk, x, y } = st, { to, x: x2, y: y2 } = man, dt = flightOf(far(x, y, x2, y2)) + span(0, 1);
    if (rng.chance(T.interceptBack)) { const by = nearOf(1 - team, 100 - x2, 1 - y2, false, [100 - x2, 1 - y2], [0, mk]); return push(act, dt, turn(team, by, x2, y2), { ...o, res: 'intercept', to, by, tx: x2, ty: y2 }); }
    return push(act, dt, { team, who: to, x: x2, y: y2, mk: marked(team, x2, y2, T.backRelief) }, { ...o, res: 'pass', to });
  }
  // A defender clears it: booted long up the field to a patch of grass (whoever gets there first has it), into touch for a
  // throw-in to the other side, or now and then over their goal line for a goal kick. Nobody minds who wins it.
  function clear(o = {}) {
    const { team, x, y } = st, d = span(T.clearMin, T.clearMax), x2 = x + d, y2 = clamp(y + (rng.next() - 0.5) * 0.6, 0.04, 0.96), dt = flightOf(d, true) + span(0, 1);
    if (rng.chance(T.clearTouch * (Math.abs(y - 0.5) > 0.25 ? 1.8 : 0.5))) { // (out over the nearer touchline)
      const tx = clamp(x + d * 0.55, 3, 97), ty = y < 0.5 ? 0 : 1; push('clear', dt * 0.7, null, { ...o, res: 'touch', tx, ty }); restart = { kind: 'throw', team: 1 - team, x: 100 - tx, y: 1 - ty }; return;
    }
    if (x2 >= 99) { push('clear', dt, null, { ...o, res: 'long', tx: 100, ty: y2 }); restart = { kind: 'goalkick', team: 1 - team }; return; }
    const other = rng.chance(T.clearLoss), side = other ? 1 - team : team, fx = other ? 100 - x2 : x2, fy = other ? 1 - y2 : y2;
    const who = nearOf(side, fx, fy, !other, [fx, fy], [0]);
    push('clear', dt, { team: side, who, x: fx, y: fy, mk: marked(side, fx, fy, 0.7) }, { ...o, res: other ? 'lost' : 'won', tx: x2, ty: y2 });
  }
  // G2 a carrier and his mark locked together (pressing and jostled, over and over, pinned at the byline or the
  // flag): after FACE_MAX of them the mark wins it, the tackle going through; never a minute and more of it
  let stuckKey = -1, stuck = 0;
  function face() {
    const { team, who, x, y, mk } = st, def = 1 - team, taste = carryTaste(x), role = L[team].roles[who];
    { const key = team * 100 + who; if (key === stuckKey) stuck++; else { stuckKey = key; stuck = 0; } }
    const forced = stuck >= FACE_MAX; if (forced) { stuck = 0; stuckKey = -1; }
    // the carrier's picks: pass (to the open man ahead), press, juke, or the ball back to the man behind (only under a
    // mark, only if there is a man behind, and only when they pick it over the others; no marker's move beats it)
    const man = manFor(team, x, y, who), behind = backMan(x, y, who, L[team], L[def]);
    if (behind) taste.back = backTaste(x, man ? man.open : null);
    if (!man && !behind) taste.pass = 0; // (nobody to give it to: take them on)
    if (inBox(100 - x, y)) { taste.pass = 0; delete taste.back; } // (in the penalty box nobody passes: they work the shot, press or juke)
    if (role === 'df' && x < T.clearLine) { taste.clear = clearTaste(x) * 2; taste.press *= T.dfTakeOn; taste.juke *= T.dfTakeOn; } // (a defender in his own half does not take people on: he gets rid of it)
    const booked = cards[def].get(mk) === 1;
    let c = rng.weighted(Object.keys(taste), (m) => taste[m]), m = rng.weighted(MARK, markTaste(taste, booked));
    if (c === 'back') return back(behind, { m });
    const lean = T.markRead + (T.edge * (s[def] - s[team])) / 2 + T.tiredEdge * (L[def].legs[mk] - L[team].legs[who]); // (fresher legs read it better)
    if (lean > 0 && rng.chance(lean) && !(booked && COUNTER[c] === 'tackle')) m = COUNTER[c];
    else if (lean < 0 && rng.chance(-lean)) c = rng.pick(CARRY.filter((k) => BEATS[m] !== k && taste[k] > 0));
    if (forced) { c = booked ? (inBox(100 - x, y) ? 'juke' : 'pass') : 'press'; m = booked ? 'poke' : 'tackle'; } // (G2 the mark wins it at last: a tackle, or a poke from a booked man)
    const o = { c, m, res: '' }, dt = span(2, 3.5);
    const fouled = (m === 'tackle' || m === 'poke') && !(c === 'clear'), care = inBox(100 - x, y) ? T.boxFoul : 1; // (in his own box a defender goes in carefully: a foul there is a penalty)
    // the referee: a tackle (more so) or a poke can be a foul worth a card: the ball dead, a free kick where it happened.
    // A second yellow, or now and then a straight red, and the side plays a man down.
    if (fouled && rng.chance((m === 'tackle' ? T.yellowTackle : T.yellowPoke) * (booked ? 0.4 : 1) * care)) { // (a booked player goes in carefully)
      const red = m === 'tackle' && rng.chance(T.straightRed), n = (cards[def].get(mk) ?? 0) + 1, card = red ? 'red' : n >= 2 ? 'second' : 'yellow';
      cards[def].set(mk, red ? 2 : n); if (card !== 'yellow') L[def].off.add(mk);
      foulKick(team, x, y);
      const stop = span(14, 20), ce = push('card', dt + stop, null, { ...o, stop, res: 'foul', card, by: mk, team: def, on: who, off: [...L[def].off] }); restart.cause = ev.length - 1; restart.carded = true; return ce;
    }
    // most fouls are just fouls: the whistle, and a free kick (a penalty in the box)
    if (fouled && rng.chance((m === 'tackle' ? T.foulTackle : T.foulPoke) * (booked ? 0.5 : 1) * care)) { foulKick(team, x, y); const stop = span(5, 8), fe = push('foul', dt + stop, null, { ...o, stop, res: 'foul', by: mk, team: def, on: who }); restart.cause = ev.length - 1; return fe; }
    if (c === 'clear') { // cleared under a mark: a poke can charge it down
      if (m === 'poke' && rng.chance(T.chargeDown)) { o.res = 'charged'; push('face', dt, null, o); return loose(team, x - span(2, 6), clamp(y + (rng.next() - 0.5) * 0.15, 0.03, 0.97), 0.5, 'charge', span(2, 4), 4); }
      return clear({ c, m });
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
  // A ball into the box from a set piece (a corner, or a free kick out wide of the goal): the kicker aims at the near post,
  // the penalty spot or the far post, the defence crowds one. Read right, headed clear; read wrong, a header or a shot.
  // set: the match seconds the set piece takes to set up before the kick (the taker to the ball, the box filling).
  function setCross(act, set, o = {}) {
    const { team, who, x, y } = st, cross = rng.pick(CROSSES), crowd = rng.pick(CROSSES), near = y < 0.5 ? 0.36 : 0.64;
    const spot = { near: [95, near], spot: [89, 0.5], far: [94, 1 - near] }[cross], dt = set + flightOf(far(x, y, spot[0], spot[1]), true);
    if (cross === crowd) { push(act, dt, null, { ...o, cross, crowd, res: 'cleared', set, tx: spot[0], ty: spot[1], punch: rng.chance(T.keeperPunch) }); st = { ...st, x: spot[0], y: spot[1], mk: -1 }; return loose(team, 82, spot[1], T.clearDef, 'clear'); }
    const to = nearOf(team, spot[0], spot[1], true, spot, [0, who]);
    push(act, dt, { team, who: to, x: spot[0], y: spot[1], mk: -1 }, { ...o, cross, crowd, res: 'chance', to, set });
    shot({ header: rng.chance(T.header) });
  }
  function corner({ team, y }) {
    const side = laneOf(y) === 1 ? (rng.chance(0.5) ? 0.02 : 0.98) : y < 0.5 ? 0.02 : 0.98, taker = nearOf(team, 99, side, true, [99, side], [0]);
    st = { team, who: taker, x: 99, y: side, mk: -1 };
    setCross('corner', span(T.setCorner * 0.8, T.setCorner * 1.2), { side });
  }
  // a penalty's kick (in play or in the shootout): missed 1 in 10; on target, saved 1 in 6; the goalkeeper dives
  const penKick = () => { const res = rng.chance(T.penMiss) ? 'miss' : rng.chance(T.penSave) ? 'saved' : 'goal', target = rng.pick(TARGETS); return { res, target, dive: res === 'saved' ? target : rng.pick(TARGETS.filter((tg) => tg !== target)) }; };
  // A penalty: the kicker and the goalkeeper, everyone else out of the box. As a shootout's kick (GR-23), then play on.
  function penalty(team, cause = null) { // (cause: the foul that gave it)
    const def = 1 - team, who = penOrder(L[team]).find((i) => !L[team].off.has(i)) ?? 1, set = span(T.setPen * 0.8, T.setPen * 1.2);
    st = { team, who, x: 89, y: 0.5, mk: -1 };
    const { res, target, dive } = penKick(), caught = res === 'saved' && rng.chance(T.catch);
    if (res === 'goal') score[team]++;
    const rest = res === 'goal' ? T.restGoal : T.restShot, e = push('penalty', set + PEN_KICK + rest, null, { team, who, res, target, dive, n: 1, set, caught, ...(cause != null ? { cause } : {}) });
    e.rest = rest;
    if (res === 'goal') restart = { kind: 'kickoff', team: def }; else if (res === 'miss') restart = { kind: 'goalkick', team: def }; else if (caught) keeperBall(def); else restart = { kind: 'corner', team, y: 0.5 };
  }
  // GL-1 substitutions, at a stoppage in the second half or extra time (never for a penalty): each side brings off its
  // players tired past subLegs (and with them any nearly as tired), the most tired first, for bench players of their place (or the next place up or back),
  // up to its subs and its stoppages to make them in
  // GL-2 all out: a goal down in the last minutes of normal time or of extra time, a side may take its goalkeeper off for
  // another forward: a defender goes in goal in the keeper's shirt, the forward takes the defender's place, and the side
  // throws everyone forward (marked less on the ball), with a stand-in in goal who saves far less
  const pullFor = (t, X, et) => {
    if (X.pulled || ph % 2 === 0 || score[1 - t] - score[t] !== 1 || clock < phaseLen(ph) - T.pullMins * 60 || X.off.has(0)) return null;
    const j = ['fw', 'mf'].map((r) => BENCH_ROLES.findIndex((b, k) => b === r && !X.used.has(11 + k))).find((k) => k >= 0), d = X.df.find((i) => !X.off.has(i));
    if (j == null || d == null || !rng.chance(T.pullKeeper)) return null;
    return [{ slot: 0, off: X.sq[0], on: X.sq[d], move: true }, { slot: d, off: X.sq[d], on: 11 + j, move: true }];
  };
  const subsAt = () => {
    for (const t of [0, 1]) {
      const X = L[t], et = ph >= 2 ? 1 : 0; if (X.subs >= T.subs + et || X.windows >= T.subWindows + et) continue;
      const all = pullFor(t, X, et);
      if (all) { X.windows++; X.subs++; X.pulled = true; X.used.add(all[1].on); (changes ||= []).push({ team: t, subs: all, pulled: true }); X.sq[0] = all[0].on; X.sq[all[1].slot] = all[1].on; X.legs[0] = X.legs[all[1].slot]; X.legs[all[1].slot] = 1; cards[t].set(0, cards[t].get(all[1].slot)); cards[t].delete(all[1].slot); continue; }
      const fresh = X.roles.map((_, i) => i).filter((i) => i > 0 && !X.off.has(i)), worst = Math.min(...fresh.map((i) => X.legs[i])); if (!(worst < T.subLegs)) continue;
      const tired = fresh.filter((i) => X.legs[i] < T.subLegs + 0.06).sort((a, b) => X.legs[a] - X.legs[b]), go = []; // (with one to come off, those nearly as tired go too)
      for (const i of tired) {
        if (X.subs + go.length >= T.subs + et) break;
        const pick = (role) => BENCH_ROLES.findIndex((r, j) => r === role && !X.used.has(11 + j) && !go.some((g) => g.on === 11 + j));
        const j = [X.roles[i], ...(NEXT_ROLE[X.roles[i]] || [])].map(pick).find((k) => k >= 0); if (j == null) continue;
        go.push({ slot: i, off: X.sq[i], on: 11 + j });
      }
      if (!go.length) continue;
      X.windows++; (changes ||= []).push({ team: t, subs: go });
      for (const g of go) { X.used.add(g.on); X.sq[g.slot] = g.on; X.legs[g.slot] = 1; X.subs++; cards[t].delete(g.slot); } // (the man on has no booking)
    }
  };
  function step() {
    if (restart) {
      if (ph >= 1 && ph < 4 && restart.kind !== 'pen') subsAt();
      const r = restart; restart = null;
      if (r.kind === 'kickoff') return kickoff(r.team);
      // Every restart has a taker who goes to the ball first (set: the match seconds that takes, as everyone gets where
      // the restart puts them), then the kick (or the throw).
      const setOf = (k) => span(k * 0.8, k * 1.2);
      // (a foul's restart knows the foul that gave it, cause: the broadcast shows that again over its set-up)
      const calm = (set) => (r.cause != null ? { set, cause: r.cause } : { set });
      if (r.kind === 'goalkick') { // the goalkeeper's, from the edge of the goal box, out to a defender wide outside the box
        st = { team: r.team, who: 0, x: 5.5, y: 0.5, mk: -1 }; const y = rng.pick([0.15, 0.85]), q = calm(setOf(T.setGoalKick));
        return push('goalkick', q.set + flightOf(far(5.5, 0.5, 18, y)), { team: r.team, who: nearY(L[r.team].df, r.team, y), x: 18, y, mk: -1 }, q);
      }
      if (r.kind === 'corner') return corner(r);
      if (r.kind === 'pen') return penalty(r.team, r.cause);
      if (r.kind === 'free') {
        const taker = nearOf(r.team, r.x, r.y, true, [r.x, r.y], [0]), d = 100 - r.x;
        st = { team: r.team, who: taker, x: r.x, y: r.y, mk: -1 };
        // near the box (in range, not too wide): a set piece against a wall, struck at goal or crossed in
        if (r.foul && d <= T.fkRange && Math.abs(r.y - 0.5) < 0.34) {
          const wall = clamp(Math.round(5 - (d - 17) / 4), 2, 5), q = calm(setOf(T.setWall)), set = q.set, direct = rng.chance(T.fkShot * (Math.abs(r.y - 0.5) < 0.2 ? 1 : 0.4));
          if (direct) { push('fk', set, null, { wall, how: 'shot', ...q }); return shot({ wall }); }
          return setCross('fkcross', set, { wall, ...(q.cause != null ? { cause: q.cause } : {}) });
        }
        const man = openMan(r.x, r.y, taker, L[r.team], L[1 - r.team], 0) ?? backMan(r.x, r.y, taker, L[r.team], L[1 - r.team]), q = calm(setOf(T.setFree));
        if (!man) return push('free', q.set + 4, { ...st, x: Math.min(97, r.x + 8) }, q);
        return push('free', q.set + flightOf(far(r.x, r.y, man.x, man.y)), { team: r.team, who: man.to, x: man.x, y: man.y, mk: marked(r.team, man.x, man.y, 0.5) }, { ...q, to: man.to });
      }
      if (r.kind === 'throw') { // a throw-in, from where it went out: to a teammate a few yards in from the line
        const side = r.y < 0.5 ? 0.01 : 0.99, taker = nearOf(r.team, r.x, side, true, [r.x, side], [0]), q = calm(setOf(T.setThrow)), set = q.set;
        st = { team: r.team, who: taker, x: r.x, y: side, mk: -1 };
        const x2 = clamp(r.x + span(-5, 8), 3, 96), y2 = side < 0.5 ? span(0.1, 0.24) : span(0.76, 0.9), to = nearOf(r.team, x2, y2, true, [x2, y2], [0, taker]);
        return push('throwin', set + flightOf(far(r.x, side, x2, y2), true) * 0.8, { team: r.team, who: to, x: x2, y: y2, mk: marked(r.team, x2, y2, 0.6) }, { ...q, to });
      }
      // the goalkeeper's own ball: held, walked up to the edge of his box while the other side gets back (unless he boots
      // it at once, off a fast break), then rolled to a defender or punted deep
      st = { team: r.team, who: 0, x: 8, y: 0.5, mk: -1 };
      if (r.hold) { const q = calm(span(T.holdMin, T.holdMax)); push('hold', q.set, { team: r.team, who: 0, x: HOLD_X, y: 0.5, mk: -1 }, { ...q, then: r.kind }); }
      if (r.kind === 'roll') { const y = rng.pick([0.2, 0.8]); return push('roll', flightOf(far(st.x, 0.5, 24, y)) + 2, { team: r.team, who: nearY(L[r.team].df, r.team, y), x: 24, y, mk: -1 }); }
      const x2 = r.boot ? span(70, 80) : span(55, 72), y2 = 0.3 + rng.next() * 0.4; push('punt', flightOf(x2 - st.x, true) + span(4, 8), null, { tx: x2, ty: y2, boot: !!r.boot });
      st = { ...st, x: x2, y: y2, mk: -1 }; // (the scramble for it starts where it came down, not back at the goalkeeper)
      return loose(r.team, x2, y2, 1 - T.puntWin * (r.boot ? 1.15 : 1), 'punt');
    }
    if (st.mk >= 0) return face();
    unmarked();
  }
  for (ph = 0; ph < 4; ph++) {
    if (ph === 2) { reg = score.slice(); if (score[0] !== score[1]) break; }
    clock = 0; restart = null; stop[ph] = rng.range(T.stopMin, T.stopMax);
    if (ph > 0) for (const X of L) X.legs = X.legs.map((v) => Math.min(1, v + (ph === 2 ? T.tireRest : ph === 1 ? T.tireRest : 0))); // (a breather at half time and before extra time)
    kickoff(ph % 2 === 0 ? first : 1 - first);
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
      const { res, target, dive } = penKick();
      if (res === 'goal') pens[k]++; kicks[k].push(res === 'goal');
      push('pen', 0, null, { team: k, who: penOrder(L[k])[(kicks[k].length - 1) % 11], res, target, dive, n: kicks[k].length, pens: pens.slice() });
    }
  }
  const winner = score[0] !== score[1] ? (score[0] > score[1] ? 0 : 1) : pens[0] > pens[1] ? 0 : 1;
  return { seed, s, ev, score, reg, pens, kicks, winner, end, stop, first, kfirst, formations, off: L.map((x) => [...x.off]), legs: L.map((x) => x.legs.slice()) };
}

// The match's numbers so far (the first n plays): each side's goals, shots, on target, saves, passes (and found their
// man), possession (the share of the ball's time in play each side had it), tackles won, corners, fouls, cards and
// offsides. The shootout is not in them.
const STAT_ACTS = new Set(['run', 'pass', 'face', 'back', 'clear', 'loose', 'keeper']);
export function statsOf(ev, n = ev.length) {
  const s = [0, 1].map(() => ({ goals: 0, shots: 0, onTarget: 0, saves: 0, passes: 0, passesMade: 0, poss: 0, tackles: 0, corners: 0, fouls: 0, yellow: 0, red: 0, offsides: 0 }));
  const held = [0, 0];
  for (let i = 0; i < Math.min(n, ev.length); i++) {
    const e = ev[i], by = e.s0?.team;
    if (e.act === 'shot' || e.act === 'penalty') {
      const a = s[e.team]; a.shots++;
      if (e.res === 'goal') { a.goals++; a.onTarget++; } else if (e.res === 'caught' || e.res === 'parried' || e.res === 'saved') { a.onTarget++; s[1 - e.team].saves++; }
    }
    if ((e.act === 'pass' || e.act === 'back' || (e.act === 'face' && (e.c === 'pass' || e.c === 'back') && e.res !== 'poked' && e.res !== 'foul')) && by != null) { s[by].passes++; if (e.res === 'pass') s[by].passesMade++; }
    if (e.act === 'face' && e.res === 'tackled') s[1 - by].tackles++;
    if (e.act === 'corner') s[by].corners++;
    if (e.act === 'foul' || e.act === 'card') { s[e.team].fouls++; if (e.card === 'yellow') s[e.team].yellow++; if (e.card === 'second') { s[e.team].yellow++; s[e.team].red++; } if (e.card === 'red') s[e.team].red++; }
    if (e.res === 'offside' && by != null) s[by].offsides++;
    if (STAT_ACTS.has(e.act) && by != null) held[by] += e.c1 - e.c0 - (e.rest || 0);
  }
  const all = held[0] + held[1] || 1; s[0].poss = Math.round((held[0] / all) * 100); s[1].poss = 100 - s[0].poss;
  return s;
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
// the strengths a side priced at p is played at (BK-1): calibrated, so it wins about p of the time
export const strengthsFor = calibrated(CALIBRATION.globall);
// (keep: played once a run and kept for the screen, played.js)
export const script = (seed, field, keep = false) => { const f = formationsOf(field); return scriptBet(seed, field, (sd, st) => (keep ? once(simKey('globall', sd, st, f), () => simulate(sd, st, f)) : simulate(sd, st, f)), strengthsFor); };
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
// the walk-out (GB-38) and the introductions (GB-39): out of the tunnel close up, out to a line at halfway, each club's
// anthem under the league's flag (the visitors' first), then each side's formation and its players one by one, the
// visitors first, forwards back to the goalkeeper
export const TUNNEL_SECS = 5, LINEUP_SECS = 4, ANTHEM_SECS = 5, FORMATION_SECS = 3, PLAYER_SECS = 1.4;
export const introOrder = (L) => [...L.fw, ...L.mf, ...L.df, 0];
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
export const strikeOf = (e, d, fed = null) => (e.finish === 'diving' ? 'dive' : e.finish === 'redirect' ? 'redirect' : e.finish === 'volley' ? 'volley' : e.finish === 'bicycle' ? 'bicycle' : e.og ? 'shot' : e.header ? (fed === 'corner' ? 'traffic' : 'header') : d <= 9 || e.open ? 'tap' : 'shot');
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
// the goal's mouth across the pitch (its posts' insides, the ball's width in from each), for a ball going in
export const POSTS_IN = [0.452, 0.548];

// Every restart is set up before it is taken: the taker goes to the ball and everyone to where the restart puts them
// (b.set on the setup beat: 'goalkick' | 'throw' | 'free' | 'wall' | 'corner' | 'hold' | 'pen'; the kick that follows
// carries the same in b.from, so the picture starts it from that shape).
const SET_OF = { goalkick: 'goalkick', throwin: 'throw', free: 'free', fk: 'wall', fkcross: 'wall', corner: 'corner', hold: 'hold', penalty: 'pen' };
const SPOT_CALL = { goal: 'tv.gl.call.spot.goal', saved: 'tv.gl.call.spot.saved', miss: 'tv.gl.call.spot.miss' };
// a goal again, slowed (the screen seconds it takes; cued this many seconds of the play before the shot, held there, then
// at this speed)
export const SLOW = { secs: 2.8, before: 0.7, hold: 0.9, speed: 0.4 }; // (a save or a booking again, close up: seconds on screen)
export const OFFICIAL_CLOSE = { card: 2.2, foul: 1.3, offside: 1.4 }; // (G5 the officials close up: seconds on screen)
export const FACE_MAX = 8; // (G2: contests in a row between one carrier and his mark before the mark wins it)
export const RESTART_CLOSE = { goalkick: 1.7, throw: 1.3, free: 1.3, wall: 1.8 }; // (G1 the restart's close-up, seconds on screen)
export const STATS_SECS = 7, UPDATE_SECS = 3.4, RECAP_MAX = 4, CORNER_SECS = 1.4;
// A stretch of a broadcast shown again (after a break, the match's goals so far): { t0, t1 } in its seconds.
// From a moment before the shot (no further back than the play it came from) through the ball in the net and the
// reaction; a penalty's kick close up. With no goals yet, the best chances (shots saved, or missed from close in).
export function recapOf(beats) {
  const B = beats, goals = [], chances = [];
  const startOf = (i) => { let s = i; while (s > 0 && B[s - 1].scene === 'pitch' && B[s - 1].e && Math.abs(B[s - 1].t + B[s - 1].dur - B[s].t) < 1e-6 && B[i].t - B[s - 1].t <= 3.2) s--; return B[s].t; };
  B.forEach((b, i) => {
    if (b.kind === 'shot') {
      const n = B[i + 1]?.kind === 'goalreact' ? i + 1 : i, clip = { t0: startOf(i), t1: B[n].t + B[n].dur };
      if (b.e.res === 'goal') goals.push(clip); else if (b.e.res === 'caught' || b.e.res === 'parried' || (b.e.res === 'miss' && 100 - b.e.s0.x <= 12)) chances.push(clip);
    }
    if (b.kind === 'spot' && B[i + 1]?.kind === 'spotRes') (b.e.res === 'goal' ? goals : chances).push({ t0: b.t, t1: B[i + 1].t + B[i + 1].dur });
  });
  return (goals.length ? goals : chances.slice(-2)).slice(-RECAP_MAX);
}

// Replays over live play (GB-37). The broadcast is live: the match never waits for a replay. A save, a block, a
// booking's foul (or a foul that gives a penalty or a free kick at a wall) is shown again close up, marked Replay, over
// a calm moment while play goes on under it (a small live picture in the corner): never straight after what it shows,
// and cut back to live before anything that matters. A foul's is shown as its own restart is set up; the others wait
// for a calm spell (a goal kick, a throw-in, a free kick in play or a goalkeeper holding it being set up, or the ball
// moved about anywhere between the boxes) at least replayGap match seconds on, in the same period, and are let go after
// replayStale. Each { t0, t1, kind, e (the play it shows), close, team, who, ... } in pre-pace broadcast seconds.
export const OVER = { max: 2.4, min: 1.2, lead: 0.8, mid: [18, 82] };
const HOT = new Set(['shot', 'goalreact', 'corner', 'card', 'foul', 'keeper', 'whistle', 'penalty', 'fkcross', 'fk', 'kickoff', 'settle', 'offside']);
export const calmBeat = (b) => {
  if (b.kind === 'restart') return b.set !== 'wall'; // (G1 a restart's close-up: the ball dead, nothing coming; not a free kick in range, about to be struck)
  if (b.scene !== 'pitch' || !b.e || HOT.has(b.kind) || b.e.res === 'offside' || b.e.res === 'intercept' || b.e.res === 'charged') return false;
  if (b.kind === 'setup') return ['goalkick', 'throw', 'free', 'hold'].includes(b.set);
  if (b.kind === 'face' && b.e.res !== 'press' && b.e.res !== 'chased') return false;
  const [x0, , x1] = b.ball || [], [lo, hi] = OVER.mid;
  return x0 >= lo && x0 <= hi && x1 >= lo && x1 <= hi;
};
function replaysOver(B, owed, m, sideOf, pace) {
  const T = G(), out = [], end = (b) => b.t + b.dur, min = OVER.min * pace, max = OVER.max * pace;
  const runEnd = (i) => { let j = i; while (j < B.length - 1 && calmBeat(B[j + 1]) && Math.abs(end(B[j]) - B[j + 1].t) < 1e-6) j++; return end(B[j]); };
  // (the replays placed so far, as [from, to]: a new one goes in the first gap long enough between them; the bookings'
  // are placed first, so the saves and blocks that the ball now brings more of fit round them, never crowd one out)
  const taken = [];
  const place = (o, src, t0, t1, least = min) => {
    let a = t0, moved = true; while (moved) { moved = false; for (const [x, y] of taken) if (a < y && a + least > x) { a = y; moved = true; } }
    const next = Math.min(...taken.filter(([x]) => x >= a).map(([x]) => x), Infinity), z = Math.min(t1, a + max, next); if (z - a < least) return false;
    const by = { save: { close: 'save', team: 1 - src.team, who: 0, side: sideOf[o.n] ?? 0, call: { key: 'tv.gl.call.saveAgain', team: 1 - src.team, who: 0 } },
      block: { close: 'blocked', team: src.team, who: src.by ?? 4, call: null },
      foul: { close: 'foul', team: src.team, who: src.by, onTeam: src.s0.team, on: src.s0.who, m: src.m, call: { key: 'tv.gl.call.foulAgain', team: src.team, who: src.by } } }[o.kind];
    out.push({ kind: o.kind, t0: a, t1: z, e: src, scene: 'close', replay: true, hype: 0.55, cheer: -1, on: B.find((b) => b.e === src)?.on, ...by }); taken.push([a, z]); return true;
  };
  // (in turn: every booking at its own restart's set-up; then any booking that found no room there, at a calm moment
  // after; then the rest in order, round them)
  const isCard = (o) => o.kind === 'foul' && m.ev[o.n]?.act === 'card', done = new Set(), srcOf = (o) => { const src = m.ev[o.n]; let si = -1; B.forEach((b, i) => { if (b.e === src) si = i; }); return [src, si]; };
  const own = (o) => { const [src, si] = srcOf(o); if (si < 0) return true;
    const r = B.find((b, i) => i > si && b.kind === 'setup' && b.e.cause === o.n);
    if (!r || (src.act !== 'card' && r.set !== 'pen' && r.set !== 'wall')) return src.act !== 'card';
    // (the restart's close-up after its set-up is dead ball too, G1: the replay may run on over it)
    const rc = B[B.indexOf(r) + 1]?.kind === 'restart' ? B[B.indexOf(r) + 1] : r, span0 = end(rc) - r.t;
    const lead = src.act === 'card' ? Math.min(OVER.lead * pace, Math.max(0.5, span0 - OVER.min * pace)) : OVER.lead * pace; // (a booking's on a short set-up: in with it, not after a beat)
    return place(o, src, r.t + lead, end(rc), src.act === 'card' ? 0.6 * pace : min) || src.act !== 'card'; }; // (a booking's may be short, to be had at all)
  const later = (o) => { const [src, si] = srcOf(o); if (si < 0) return;
    for (let i = si + 1; i < B.length; i++) {
      const b = B[i]; if (b.ph !== src.ph || (b.e && b.clock[0] - src.c1 > T.replayStale)) break;
      if (!calmBeat(b) || b.clock[0] < src.c1 + T.replayGap) continue;
      if (place(o, src, b.t, runEnd(i))) break;
    } };
  for (const o of owed.filter(isCard)) if (own(o)) done.add(o);
  for (const o of owed.filter(isCard)) if (!done.has(o)) later(o);
  for (const o of owed.filter((x) => !isCard(x))) { if (o.kind === 'foul') { own(o); continue; } later(o); }
  return out.sort((p, q) => p.t0 - q.t0);
}

export function broadcast(m) {
  const T = G(), rng = new RNG((m.seed ^ 0x27d4eb2f) >>> 0), beats = [], pace = T.pace || 1;
  let t = 0, score = [0, 0], call = null, ph = 0, clock = 0, pens = [[], []], off = [[], []], on = onField([]);
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'pitch', ph, clock: [clock, clock], call, hype: 0.25, cheer: -1, ref: 'run', ...o };
    b.score = score.slice(); b.pens = pens.map((p) => p.slice()); b.off = off; b.on = on; beats.push(b); t += dur; call = b.call; return b; // (on: who is in each place, GL-1)
  };
  const { cast, adBreak } = crew(rng, add);
  // after a goal: back live on the stadium camera, both sides walking back to their halves for the kickoff, the ball on
  // the centre spot (where the next picture, a whistle or the kickoff, finds it)
  const walkBack = (e, secs) => { const c = absOf(1 - e.team, e.ph, 50, 0.5); last = [c[0], c[1], c[0], c[1], 0]; play(e, 'walkback', secs, { ball: last.slice(), hype: 0.6, cheer: e.team, back: e.team }); };
  const cel = chooser(m.seed ^ 0x51ed), celOf = (team, who) => CELEBRATIONS[cel.pick(`${team}:${who}`, 'celebrate', CELEBRATIONS.length)];
  // a play on the pitch: dur on screen from its match seconds; the clock runs through it
  const play = (e, kind, secs, o = {}) => { const c0 = clock; clock += secs; return add(kind, secs / T.rate, { e, clock: [c0, clock], ...o }); };
  const ball = (e, s0, s1, arc = 0) => { const a = absOf(s0.team, e.ph, s0.x, s0.y), b = absOf(s1.team, e.ph, s1.x, s1.y); return [a[0], a[1], b[0], b[1], arc]; };
  // the match's numbers so far, with the announcers (title: 'ht', 'reg', 'aet', 'ft', 'pens'); n: the plays so far
  const stats = (title, n) => add('stats', STATS_SECS, { scene: 'stats', title, stats: statsOf(m.ev, n), call: null, hype: 0.3 });
  // back from a break: the match's goals so far again (marked Replay), then the score, the time and what comes next
  const backOn = (next) => {
    for (const c of recapOf(beats)) add('recap', c.t1 - c.t0, { scene: 'recap', from: c.t0, replay: true, call: null });
    add('update', UPDATE_SECS, { scene: 'update', next, clock: [0, 0], call: null, hype: 0.4 });
  };
  adBreak();
  add('pre', PRE_SECS, { scene: 'pre', call: { key: 'tv.gl.call.shortly' } });
  add('tunnel', TUNNEL_SECS, { scene: 'close', close: 'tunnel', hype: 0.6, call: { key: 'tv.gl.call.walkout' } });
  add('lineup', LINEUP_SECS, { scene: 'walk', line: true, hype: 0.5 });
  for (const team of [1, 0]) add('anthem', ANTHEM_SECS, { scene: 'close', close: 'anthem', team, hype: 0.3, call: { key: 'tv.gl.call.anthem', team } });
  const LU = lineups(m);
  for (const team of [1, 0]) {
    add('formation', FORMATION_SECS, { scene: 'intro', team, call: { key: 'tv.gl.call.lineupOf', team } });
    for (const who of introOrder(LU[team])) add('player', PLAYER_SECS, { scene: 'intro', team, who });
  }
  add('walk', WALK_SECS, { scene: 'walk', hype: 0.6, call: null });
  let last = null, prevAct = null; const called = [], sideOf = {}, owed = []; // (sideOf: each save's post side, for its replay; owed: the replays to show)
  for (const [n, e] of m.ev.entries()) {
    if (e.act === 'pen') break;
    if (e.ph !== ph) { // between phases: half time (or before extra time), the commercials, out again
      ph = e.ph; clock = 0;
      if (ph === 2) { add('card', 4, { scene: 'card', ph: 1, clock: [phaseLen(1), phaseLen(1)], card: 'et', call: { key: 'tv.gl.call.et' } }); stats('reg', n); }
      if (ph < 3) { adBreak(); backOn(ph); } // (half time, and before extra time; the teams just change ends between its periods)
      last = null;
    }
    // (BC-31 the clock never stops for a camera: a close-up that ran on past the play (an official's, after a foul) is
    // match time, and the restart's set-up after it is that much shorter; what it cannot take is carried on)
    const lag = Math.max(0, clock - e.c0); clock = Math.max(clock, e.c0);
    if (e.act === 'whistle') {
      add('whistle', ph % 2 ? 2.2 : 9, { ref: 'whistle', hype: 0.5, call: { key: ph % 2 ? 'tv.gl.call.full' : ph === 0 ? 'tv.gl.call.half' : 'tv.gl.call.etHalf' }, ball: last && [last[2], last[3], last[2], last[3], 0] });
      if (ph === 0) stats('ht', n);
      continue;
    }
    // GL-1: a stoppage's substitutions first, each side's: the board held up by the touchline, the numbers off and on;
    // then on the stadium camera as they swap
    for (const c of e.changes || []) {
      const shown = c.pulled ? [{ slot: 0, off: c.subs[0].off, on: c.subs[1].on }] : c.subs, g0 = shown[0], at = last ? [last[2], last[3]] : [50, 0.5], secs = (e.subSecs || 0) / e.changes.length; // (GL-2: the board shows the keeper off, the forward on)
      play(e, 'sub', secs * 0.6, { scene: 'close', close: 'sub', team: c.team, subs: shown, pulled: !!c.pulled, hype: c.pulled ? 0.7 : 0.3, cheer: c.pulled ? c.team : -1, call: { key: c.pulled ? 'tv.gl.call.allOut' : shown.length > 1 ? 'tv.gl.call.subs' : 'tv.gl.call.sub', team: c.team, off: g0.off, on: g0.on, n: shown.length - 1 } });
      play(e, 'subRun', secs * 0.4, { team: c.team, subs: c.subs, ball: [at[0], at[1], at[0], at[1], 0], ref: 'point', hype: 0.25 });
      on = on.map((x, k) => (k === c.team ? x.map((sq, i) => c.subs.find((g) => g.slot === i)?.on ?? sq) : x));
    }
    const s0 = e.s0, s1 = e.s1 || s0, dt = e.c1 - e.c0 - (e.subSecs || 0);
    // the setup: the ball brought to its spot (rolled, easing to a stop; the goalkeeper's carried in his hands), the taker
    // to it, everyone where the restart puts them
    const setK = e.set > 0 ? SET_OF[e.act] : null;
    if (setK) {
      const hold = e.act === 'hold', at = hold ? absOf(s1.team, e.ph, s1.x, s1.y) : absOf(s0.team, e.ph, s0.x, s0.y), from = hold ? absOf(s0.team, e.ph, s0.x, s0.y) : last ? [last[2], last[3]] : at;
      const said = { goalkick: { key: 'tv.gl.call.goalkick', team: s0.team, who: 0 }, throw: { key: 'tv.gl.call.throwin', team: s0.team, who: s0.who }, corner: { key: 'tv.gl.call.corner', team: s0.team, who: s0.who }, free: { key: 'tv.gl.call.free', team: s0.team, who: s0.who }, wall: { key: 'tv.gl.call.wall', team: s0.team, who: s0.who }, pen: { key: 'tv.gl.call.penalty', team: s0.team, who: e.who }, hold: { key: 'tv.gl.call.holds', team: s0.team, who: 0 } }[setK];
      // G1 the restart close up first, the ball dead and the clock with it: the goalkeeper putting the ball down on the
      // edge of the goal box, the thrower at the line with it, the taker over it (with the wall lined up, at a free kick
      // in range); then the wide as everyone goes to where the restart puts them, and the kick
      // (BC-31 the close-up is a camera on the set-up as it happens, the clock running: the wide as the ball is brought
      // and everyone goes to their places, then close on the taker stood over it, from the dead time the set-up has)
      const avail = e.set - lag, want = (RESTART_CLOSE[setK] || 0) * T.rate, WIDE = 0.5 * T.rate, rc0 = want ? Math.min(want, avail - WIDE) : 0, rc = rc0 >= want * 0.6 ? rc0 : 0; // (the world's set-up runs on under it: keysOf)
      play(e, 'setup', Math.max(WIDE, avail - rc), { set: setK, ball: [from[0], from[1], at[0], at[1], 0], hype: setK === 'pen' || setK === 'wall' ? 0.6 : 0.3, ref: setK === 'hold' ? 'run' : 'point', call: said, wall: e.wall, cheer: setK === 'pen' || setK === 'wall' ? s0.team : -1 });
      if (rc) play(e, 'restart', rc, { scene: 'close', close: 'restart', set: setK, team: s0.team, who: setK === 'goalkick' ? 0 : s0.who, ball: [at[0], at[1], at[0], at[1], 0], hype: setK === 'wall' ? 0.55 : 0.3, cheer: -1, call: said, ref: 'point', wall: e.wall });
      last = [at[0], at[1], at[0], at[1], 0]; prevAct = e.act;
      if (hold || e.act === 'fk') continue; // (the whole of it is the setup: the kick is the next play)
    }
    const live = dt - e.rest - (setK ? e.set : 0), from = setK || (prevAct === 'fk' ? 'wall' : prevAct === 'hold' ? 'hold' : null);
    prevAct = e.act;
    if (e.act === 'kickoff') { play(e, 'kickoff', live, { scene: 'kickoff', ref: 'whistle', hype: 0.5, call: { key: 'tv.gl.call.kickoff', team: s0.team }, ball: ball(e, s0, s1) }); last = beats.at(-1).ball; continue; }
    if (e.act === 'penalty') { // the kick close up, from behind the kicker (as the shootout's); then the scorers, or the kicker gutted
      const R = T.rate, at = absOf(e.team, e.ph, 89, 0.5);
      play(e, 'spot', PEN_KICK * 0.73, { scene: 'pens', team: e.team, who: e.who, hype: 0.9, call: { key: 'tv.gl.call.penUp', team: e.team, who: e.who } });
      if (e.res === 'goal') score = e.score.slice();
      play(e, 'spotRes', PEN_KICK * 0.27, { scene: 'pens', team: e.team, who: e.who, hype: 1, cheer: e.res === 'goal' ? e.team : 1 - e.team, call: { key: SPOT_CALL[e.res], team: e.res === 'saved' ? 1 - e.team : e.team, who: e.res === 'saved' ? 0 : e.who } });
      if (e.res === 'goal') { const cd = Math.max(2.6 * R, e.rest - DESK_SECS * R); play(e, 'celebrate', cd, { scene: 'close', close: celOf(e.team, e.who), team: e.team, who: e.who, hype: 1, cheer: e.team }); walkBack(e, e.rest - cd); }
      else play(e, 'gutted', e.rest, { scene: 'close', close: rng.pick(['head', 'squat']), team: e.team, who: e.who, hype: 0.6, cheer: 1 - e.team });
      last = [at[0], at[1], at[0], at[1], 0]; continue;
    }
    if (e.act === 'shot') {
      const g = goalOf(e.team, e.ph), side = postSide(e.target, s0.y, rng.int(2)), [ax, ay] = absOf(e.team, e.ph, s0.x, s0.y), [ac, up] = targetAt(e.target, side);
      // (the targets across the mouth, between the posts' insides; wide goes past the far post, on across and away)
      const gy = e.target === 'wide' ? (ay < 0.5 ? 0.568 : 0.432) : 0.5 + (ac - 0.5) * 0.1 * (g ? 1 : -1);
      // a goal goes in over the line and into the net, which takes the pace off it (ball[2] past the line, net: true); a
      // free kick into the wall stops at it
      const wallAt = e.wallHit ? absOf(e.team, e.ph, Math.min(97, s0.x + 9), s0.y + (0.5 - s0.y) * 0.3) : null;
      // (a goal crosses the line between the posts and carries on the way it was going into the net, never in through
      // the side netting; a miss wide goes past the outside of the post and on behind, clear of the net; over, on behind)
      const dg = g ? 1 : -1, slope = (gy - ay) / Math.max(0.5, Math.abs(g - ax)), into = slope ? Math.min(2.3, Math.max(0.15, ((slope > 0 ? POSTS_IN[1] : POSTS_IN[0]) - gy) / slope)) : 2.3, deep = gy + slope * into, wy = gy + (gy - ay) * (3 / Math.max(1, Math.abs(g - ax)));
      const to = wallAt || (e.res === 'blocked' ? [ax + (g ? 3 : -3), ay] : e.res === 'caught' ? [g ? 98 : 2, gy] : e.res === 'parried' ? [g ? 99.5 : 0.5, gy < 0.5 ? gy - 0.16 : gy + 0.16] : e.res === 'goal' ? [g + dg * into, deep] : e.target === 'wide' ? [g + dg * 3, wy] : [g + dg * 3, gy]);
      const said = e.og ? { key: 'tv.gl.call.og', team: 1 - e.team, who: e.by } : e.hand ? { key: 'tv.gl.call.hand', team: 1 - e.team, who: e.by } : e.res === 'goal' ? { key: e.open ? 'tv.gl.call.open' : 'tv.gl.call.scores', team: e.team, who: e.who }
        : e.res === 'miss' ? { key: e.post === 'bar' ? 'tv.gl.call.bar' : e.post ? 'tv.gl.call.post' : e.target === 'wide' ? 'tv.gl.call.wide' : 'tv.gl.call.over', team: e.team, who: e.who }
        : e.res === 'blocked' ? { key: e.wallHit ? 'tv.gl.call.wallHit' : BLOCK_CALL[e.block], team: 1 - e.team, who: e.by }
        : { key: 'tv.gl.call.saved', team: 1 - e.team, who: 0 };
      play(e, 'shot', live, { ball: [ax, ay, to[0], to[1], e.target === 'over' ? 12 : e.header ? 3 : e.wall ? 7 : 4 + (1 - up) * 4], up, side, net: e.res === 'goal', line: g, hype: e.res === 'goal' ? 1 : 0.85, cheer: e.res === 'goal' || e.res === 'miss' ? (e.res === 'goal' ? e.team : 1 - e.team) : 1 - e.team, call: said, ...(from ? { from } : {}) });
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
        const how = celOf(e.team, e.who), R = T.rate, d = 100 - s0.x, was = m.ev[n - 1];
        const fed = was?.act === 'corner' ? 'corner' : was?.res === 'pass' || was?.act === 'keeper' ? 'pass' : null;
        const rd = REACT_SECS * R, sd = strikeSecs(d) * R, nd = NET_SECS * R, sl = SLOW.secs * R, cd = Math.max(2.6 * R, rest - rd - sd - nd - sl - (1.3 + DESK_SECS * 0.5) * R);
        // (the slowed replay: cued a moment before the shot, in the play it came from)
        const at = beats.length - 1; let run0 = at; while (run0 > 0 && (beats[run0 - 1].scene === 'pitch' || beats[run0 - 1].close === 'duel') && beats[run0 - 1].e && Math.abs(beats[run0 - 1].t + beats[run0 - 1].dur - beats[run0].t) < 1e-6) run0--;
        const cue = Math.max(beats[run0].t, beats[at].t - SLOW.before);
        const cut = (kind, secs, o) => { if (secs > 0) { play(e, kind, secs, { hype: 1, cheer: e.team, ...o }); used += secs; } };
        cut('goalreact', rd, { ball: [to[0], to[1], to[0], to[1], 0], net: true, line: g, ref: 'point' });
        cut('celebrate', cd, { scene: 'close', close: how, team: e.team, who: e.who });
        cut('slowmo', sl, { scene: 'slowmo', from: cue, hold: SLOW.hold, speed: SLOW.speed, replay: true, call: null });
        cut('strike', sd, { scene: 'close', close: 'strike', how: strikeOf(e, d, fed), fed, up, team: e.team, who: e.who, replay: true });
        cut('netcam', nd, { scene: 'net', side, replay: true, bonk: !!e.post }); // (in off the post or the bar: seen hitting it)
        cut('gutted', Math.min(rest - used - DESK_SECS * 0.5 * R, 1.6 * R), { scene: 'close', close: 'gutted', team: 1 - e.team, who: 0, hype: 0.8 });
        // (then back live, on the stadium camera, as both sides walk back to their halves for the kickoff and the scorers
        // jog back slapping hands: in football the studio desk comes on only at half time and full time, A-3 / G3)
        walkBack(e, rest - used);
      } else if (e.res === 'miss') { // again from behind the net (off the post or the bar, or past it), then the shooter
        // (held only until the ball has gone past the goal and the goalkeeper has come down: the shot's own moment, as the
        // channel's netView times it, and half a second after, no empty goal held on)
        const near = clamp(1 - (100 - s0.x) / 30, 0, 1), nd = Math.min(rest * 0.5, 1.4 * T.rate, 0.35 + (1 - near) * 0.45 + 0.55);
        const _ = rng.chance(0.5); // (kept so the broadcast's later picks are as they were)
        play(e, 'netcam', nd, { scene: 'net', side, replay: true, bonk: !!e.post, hype: 0.7, cheer: 1 - e.team }); // (off the woodwork only if it was)
        play(e, 'gutted', rest - nd, { scene: 'close', close: rng.pick(['head', 'squat']), team: e.team, who: e.who, hype: 0.6 });
      } else if (rest > 0) play(e, 'settle', rest, { ball: [to[0], to[1], to[0], to[1], 0], hype: 0.5, cheer: 1 - e.team }); // (a save or a block: shown again later, over a calm moment)
      sideOf[n] = side;
      if (e.res === 'caught' || e.res === 'parried') owed.push({ kind: 'save', n }); else if (e.res === 'blocked' && !e.wallHit && !e.hand) owed.push({ kind: 'block', n });
      continue;
    }
    if (e.act === 'punt') { // a close-up of the goalkeeper punting it (booted at once off a fast break), then the ball deep up the field
      const k = absOf(s0.team, e.ph, s0.x, s0.y), d = absOf(s0.team, e.ph, e.tx, e.ty), split = Math.min(live * 0.45, 1.6 * T.rate);
      play(e, 'punt', split, { scene: 'close', close: 'punt', team: s0.team, who: 0, call: { key: e.boot ? 'tv.gl.call.boot' : 'tv.gl.call.punt', team: s0.team, who: 0 } });
      play(e, 'flight', live - split, { ball: [k[0], k[1], d[0], d[1], 16], hype: 0.4, ...(from ? { from } : {}) }); last = beats.at(-1).ball; continue;
    }
    if (e.act === 'corner') { // from behind the taker at the flag, his run-up and the kick; at the end of the kick, back to the stadium with the ball on its way
      const ck = Math.min(live * 0.45, CORNER_SECS * T.rate);
      play(e, 'cornerkick', ck, { scene: 'close', close: 'corner', team: s0.team, who: s0.who, side: e.side, hype: 0.6, cheer: s0.team });
      const fly = live - ck, a = absOf(s0.team, e.ph, s0.x, s0.y), z = e.res === 'chance' ? absOf(s1.team, e.ph, s1.x, s1.y) : absOf(s0.team, e.ph, e.tx, e.ty);
      play(e, 'corner', fly, { ball: [a[0], a[1], z[0], z[1], 8], hype: 0.7, cheer: s0.team, from: 'corner' }); last = beats.at(-1).ball;
      if (e.punch) play(e, 'punch', 1.9, { scene: 'close', close: 'punch', team: 1 - s0.team, who: 0, hype: 0.6, cheer: 1 - s0.team, call: { key: 'tv.gl.call.punch', team: 1 - s0.team, who: 0 } }); // (the keeper up through them, punching it clear: AG-2)
      continue;
    }
    const crossed = (e.act === 'pass' || e.act === 'face') && e.res !== 'poked' && e.to != null && s1.x > 80 && Math.abs(s1.y - s0.y) > 0.3; // (a ball into the middle goes in the air)
    // (a poke knocked well away goes up off the grass; a lofted ball and a clearance go up high)
    const b = ball(e, s0, s1, e.act === 'goalkick' ? 9 : e.act === 'fkcross' ? 8 : e.act === 'clear' ? 11 : e.loft ? 8 : crossed ? 6 : e.act === 'throwin' ? 5 : e.act === 'pass' || e.act === 'free' ? 1 : e.act === 'out' ? 1 + (e.why === 'poke' ? 3 : 0) : e.act === 'loose' && e.why === 'poke' ? Math.min(6, (e.far ?? 0) * 0.3) : 0);
    if ((e.res === 'intercept' || e.res === 'offside' || e.res === 'cleared' || e.act === 'keeper' || e.act === 'out' || e.act === 'clear') && e.tx != null) { const p = absOf(s0.team, e.ph, e.tx, e.ty); b[2] = p[0]; b[3] = p[1]; }
    const steal = e.act === 'face' && ['tackled', 'poked', 'intercept'].includes(e.res) || (e.act === 'pass' || e.act === 'back') && e.res === 'intercept';
    const said = setK ? null : e.act === 'card' ? { key: CARD_CALL[e.card], team: e.team, who: e.by } : e.act === 'foul' ? { key: 'tv.gl.call.foul', team: e.team, who: e.by } : e.res === 'offside' ? { key: 'tv.gl.call.offside', team: s0.team, who: e.to } : e.act === 'face' ? { tackled: { key: 'tv.gl.call.tackle', team: s1.team, who: s1.who }, poked: { key: 'tv.gl.call.poke', team: 1 - s0.team, who: s0.mk }, intercept: { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }, dodged: { key: 'tv.gl.call.juke', team: s0.team, who: s0.who }, charged: { key: 'tv.gl.call.charged', team: 1 - s0.team, who: s0.mk } }[e.res]
      : (e.act === 'pass' || e.act === 'back') && e.res === 'intercept' ? { key: 'tv.gl.call.intercept', team: 1 - s0.team, who: e.by }
      : e.act === 'clear' ? { key: e.res === 'touch' ? 'tv.gl.call.clearTouch' : 'tv.gl.call.clear', team: s0.team, who: s0.who }
      : e.act === 'out' ? { key: 'tv.gl.call.out', team: s0.team, who: s0.who }
      : e.act === 'keeper' ? { key: e.res === 'won' ? 'tv.gl.call.claims' : 'tv.gl.call.beaten', team: e.res === 'won' ? 1 - s0.team : s0.team, who: e.res === 'won' ? 0 : e.to }
      : null;
    // the home crowd (and the visitors' corner) at the moments: a steal, a foul, a card, a chance
    const near = Math.max(s0.x, s1.team === s0.team ? s1.x : 0), hype = 0.2 + clamp((near - 50) / 50, 0, 1) * 0.5;
    const fans = steal ? 1 - s0.team : e.act === 'foul' || e.act === 'card' ? 1 - e.team : near > 70 ? s0.team : -1;
    // a faceoff won or lost, now and then seen close as it happens (AG-4, AG-5, AG-6): the tackle and the getting up, the poke, the juke
    // (in the half nearer goal, about one in four: each adds a couple of seconds to the broadcast)
    const du = e.act === 'face' && ['tackled', 'poked', 'dodged'].includes(e.res) && near > 55 && rng.chance(0.25) ? (e.res === 'tackled' ? 2.6 : 1.7) : 0;
    // (BC-31 the official's close-up is a camera on the stoppage the foul brings, the clock running: the wide has the
    // foul and the whistle, then close on the referee as he deals with it)
    const oc = e.act === 'card' ? Math.min(OFFICIAL_CLOSE.card * T.rate, e.stop ?? 0) : e.act === 'foul' ? Math.min(OFFICIAL_CLOSE.foul * T.rate, e.stop ?? 0) : e.res === 'offside' ? OFFICIAL_CLOSE.offside * T.rate * 0.6 : 0;
    play(e, e.act, live - (e.act === 'card' || e.act === 'foul' ? oc : 0), { ball: b, ...(du ? { closeAt: { a: 0.12, b: 0.96, m: e.res } } : {}), hype: steal ? Math.max(hype, 0.55) : hype, cheer: fans, ...(said ? { call: said } : {}), ...(from ? { from } : {}), ...(e.act === 'card' ? { ref: e.card === 'yellow' ? 'yellow' : 'red', hype: 0.6 } : e.act === 'foul' ? { ref: 'whistle', hype: 0.5 } : e.act === 'corner' || e.act === 'goalkick' || e.act === 'free' || e.act === 'throwin' ? { ref: 'point' } : e.act === 'out' ? { ref: 'whistle' } : e.res === 'offside' ? { ref: 'whistle' } : {}) });
    // the fourth official's board, a minute before the half's time is up: the stoppage called
    if (ph < 4 && !called[ph] && clock >= phaseLen(ph) - 60) { called[ph] = true; const bb = beats.at(-1); bb.call = { key: 'tv.gl.call.added', n: m.stop[ph] }; call = bb.call; }
    // G5 the officials close up, the ball dead and the clock with it: the referee holding the card up at the man booked
    // (the card the colour it is), the assistant on the line with his flag up for an offside, the referee's whistle and
    // arm out for a foul, the man fouled down
    // (BC-31 cameras on the game: the clock runs through them, the time taken from the restart's set-up after)
    const held = [b[2], b[3], b[2], b[3], 0];
    if (e.act === 'card' && oc > 0) play(e, 'booking', oc, { scene: 'close', close: 'booking', card: e.card, team: e.team, who: e.by, onTeam: s0.team, on: s0.who, ball: held, hype: 0.6, cheer: 1 - e.team, ref: e.card === 'yellow' ? 'yellow' : 'red' });
    else if (e.act === 'foul' && oc > 0) play(e, 'whistled', oc, { scene: 'close', close: 'whistled', team: e.team, who: e.by, onTeam: s0.team, on: s0.who, ball: held, hype: 0.45, cheer: 1 - e.team, ref: 'whistle' });
    else if (e.res === 'offside') play(e, 'flagged', oc, { scene: 'close', close: 'flagged', team: s0.team, who: e.to ?? s0.who, side: (Math.round(e.c0) & 1), ball: held, hype: 0.4, cheer: 1 - s0.team, ref: 'whistle' });
    if (e.act === 'card' || e.act === 'foul') owed.push({ kind: 'foul', n });
    if (e.act === 'card' && e.card !== 'yellow') off = off.map((o, k) => (k === e.team ? [...o, e.by] : o)); // (shown the card, they are gone from the next play on)
    last = b;
  }
  // the full-time whistle (or the end of extra time), then penalties if it is still level
  if (m.pens) {
    const n = m.ev.findIndex((x) => x.act === 'pen');
    add('card', 4, { scene: 'card', card: 'pens', call: { key: 'tv.gl.call.pens' } }); stats('aet', n); adBreak(); backOn(4);
    ph = 4; clock = 0;
    for (const e of m.ev.filter((x) => x.act === 'pen')) {
      add('pen', 4.6, { scene: 'pens', e, team: e.team, who: e.who, hype: 0.9, call: { key: 'tv.gl.call.penUp', team: e.team, who: e.who } });
      pens[e.team].push(e.res === 'goal');
      add('penRes', 1.6, { scene: 'pens', e, team: e.team, who: e.who, hype: e.res === 'goal' ? 0.9 : 1, cheer: e.res === 'goal' ? e.team : 1 - e.team, call: { key: PEN_CALL[e.res], team: e.res === 'saved' ? 1 - e.team : e.team, who: e.res === 'saved' ? 0 : e.who } });
    }
  }
  // the end: the winners celebrating, then the announcers with the match's numbers (and the result); the post-game show
  // follows, from its commercial break
  const finale = t;
  add('final', 1.2 + (m.winner === 0 ? 8.5 : 5.5), { scene: 'final', team: m.winner, hype: 1, cheer: m.winner, home: m.winner === 0, wide: 1.2, call: { key: WON[m.end], team: m.winner } }); // (a home win: a bigger celebration, PO-3)
  add('stats', STATS_SECS + 1.5, { scene: 'stats', title: m.end === 'pens' ? 'pens' : m.end === 'et' ? 'aet' : 'ft', stats: statsOf(m.ev), team: m.winner, hype: 0.5, cheer: m.winner, call: null });
  // BC-31 every beat in the match's time is a camera on the one game going on: a close-up, a cut to the scorers, a
  // replay shown in the dead time, all carry the world on (the ball where the play left it; the players moving on from
  // where they were), so the live picture after one finds everyone where the game has taken them, never reset
  let lastBall = null;
  for (const b of beats) {
    if (b.scene === 'pitch' && b.ball) { lastBall = b.ball; continue; }
    if (!b.e || b.ph > 3 || !lastBall) { lastBall = b.e ? lastBall : null; continue; }
    b.live = true; if (!b.ball) b.ball = [lastBall[2], lastBall[3], lastBall[2], lastBall[3], 0]; lastBall = b.ball;
    if (b.kind === 'celebrate' || b.kind === 'gutted') b.net = beats[beats.indexOf(b) - 1]?.net;
  }
  const overlays = replaysOver(beats, owed, m, sideOf, pace);
  for (const b of beats) { b.t /= pace; b.dur /= pace; if (b.from != null && (b.scene === 'recap' || b.scene === 'slowmo')) b.from /= pace; }
  for (const o of overlays) { o.t0 /= pace; o.t1 /= pace; o.t = o.t0; o.dur = o.t1 - o.t0; }
  return { beats, total: t / pace, finale: finale / pace, match: m, cast, overlays };
}

// The highlights of a broadcast, the studio show's clips: every goal (from a moment before the shot through the
// celebration and its replay), booking, free kick at a wall and corner. Each { kind, t0, t1, team }.
export function highlights(bc) {
  const B = bc.beats, out = [], end = (b) => b.t + b.dur, pitch = (b) => b?.scene === 'pitch';
  B.forEach((b, i) => {
    if (b.kind === 'shot' && b.e.res === 'goal') {
      let n = i + 1; while (n < B.length - 1 && ['goalreact', 'celebrate', 'strike', 'netcam'].includes(B[n].kind)) n++;
      out.push({ kind: 'goal', t0: pitch(B[i - 1]) ? Math.max(B[i - 1].t, b.t - 2.5) : b.t, t1: B[n].t, team: b.e.team }); // (from the play before it, if that was on the pitch)
    }
    // a booking (the foul, the card out, the foul again close up); a free kick at a wall (the wall, the kick and where it
    // went); a corner (the box filling, the kick from behind the taker, the ball in); each opening on the pitch
    if (b.kind === 'card' && pitch(b)) out.push({ kind: 'card', t0: Math.max(pitch(B[i - 1]) ? B[i - 1].t : b.t, b.t - 2), t1: end(b), team: b.e.team });
    if (b.kind === 'setup' && b.set === 'wall' && B[i + 1]) { const n = B[i + 2]?.kind === 'shot' ? i + 2 : i + 1; out.push({ kind: 'freekick', t0: b.t + Math.max(0, b.dur - 1.5), t1: Math.min(end(B[n]) + 0.8, end(B[n]) + (B[n + 1]?.dur ?? 0)), team: b.e.s0.team }); }
    if (b.kind === 'setup' && b.set === 'corner' && B[i + 2]?.kind === 'corner') out.push({ kind: 'corner', t0: b.t + Math.max(0, b.dur - 1.2), t1: end(B[i + 2]) + Math.min(1.5, B[i + 3]?.dur ?? 0), team: b.e.s0.team });
  });
  return out;
}
