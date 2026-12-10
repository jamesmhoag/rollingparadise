// Kickball: the Sports Book's ball game, played out for its TV. Pure logic, no DOM (docs/KICKBALL.md).
//
// Baseball's rules with the feet and a rolled, bouncy ball: nine a side, nine innings. Every roll, the roller and the
// kicker pick at once. The roller: a line across the plate (five: off the plate inside, inside, middle, outside, off
// the plate outside), a speed (slow, moderate, fast) and a delivery (roll, spin, bounce). The kicker: take it, or kick
// with an aim (inside, middle, outside), a timing (slow, moderate, fast), a guess at the delivery, and what they want to
// do with it (a deep fly, a hard liner, a grounder or a bunt: a decision from the situation and who they are).
//   Timing and aim, in steps off: both right, a square kick, placed where nobody is; a step off on one, pulled (early,
//     or aimed outside the ball) or pushed (late, or inside it); a step off on both the same way, hooked, mostly foul;
//     opposite ways, weak contact; two steps on either, a miss.
//   Which of those the kicker sees is the read, a matchup against the roller (what they cannot see, they sit on).
//   The kick itself is the launch, a matchup: the foot against the ball as rolled (its pace, the delivery read or
//     misread: a bounce gets under the foot, a roll stays down, a spin curls off it). Its flight follows: the speed off
//     the foot (the roll's pace, the kicker's power, how well it was met), the angle meant and how the ball moved it,
//     slowed by the air. Slow rolls stay in; the dingers are big kickers meaning to go deep and getting all of it.
// A ball in play is then run a twentieth of a second at a time: the ball, nine fielders and up to four runners, each
// with a place and a speed. Fielders catch it or run it down and throw; base coaches send or hold; a forced runner is
// out when the ball beats them to the base, anyone else has to be tagged. At the plate, a runner who finds the catcher
// waiting with the ball and is not forced charges them, and now and then jars it loose. When the play is over the ball
// goes back to the roller by hand (a throw, by way of the cut-off from the outfield): play.back.
//
// runnerAt() says where a runner is at any moment of a play and how they are moving: rounding a base they are running
// on through, through the bag at first, sliding where there is a play on them, across the plate.
//
// The field: home plate at (0, 0), y out to centre field, x to the first-base side; bases 60 apart.
// simulate() plays a match from a seed; script() finds the match that agrees with the bet drawn from the odds;
// broadcast() lays a match out as timed beats for the screen.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { sampleChances, scriptBet, wrapUp, calibrated } from './packing.js';
import { CALIBRATION } from '../content/calibration.js';
import { teamsOf, adReel, aired } from './teamgame.js';
import { once, simKey } from '../played.js';
import { ANIMALS } from '../content/packers.js';
import { TEAMS, ORDER } from '../content/teams.js';
import * as BALL from './ball.js';
import { meet, thing, past, mover, reachTime, covered, timeFor, Track, fielderAt, LOSE, COUNTER, ESCAPE } from './kbplay.js';
export { fielderAt } from './kbplay.js';

const K = () => TUNING.kickball;
export const LINES = ['offIn', 'in', 'mid', 'out', 'offOut'], SPEEDS = ['slow', 'mod', 'fast'];
// The deliveries (docs/KICKBALL.md "The pitches"): the roll; the spin (a curve, off the side of the hand); the bouncy
// (it must touch down twice and come in under a foot: a fast one comes in over the foot, a ball whatever its line); the
// backspin (it brakes on the dirt, arriving a pace slower than it was let go: shift −1); the topspin (it skids on, a pace
// quicker: +1); the knuckler (no spin at all: it wobbles late, hard to read and to control); the change (the fast one's
// motion, let go soft: a pace slower than it looks). trick: how much harder it is to put where it's meant; arm: what it
// costs the arm over a plain roll.
export const DELIVERIES = ['roll', 'spin', 'bounce', 'back', 'top', 'knuckle', 'change'];
export const DELIVERY = { roll: { shift: 0, trick: 0, arm: 0 }, spin: { shift: 0, trick: 1, arm: 1 }, bounce: { shift: 0, trick: 1, arm: 1 }, back: { shift: -1, trick: 0.8, arm: 1 }, top: { shift: 1, trick: 0.6, arm: 1 }, knuckle: { shift: 0, trick: 2, arm: 0.5 }, change: { shift: -1, trick: 0.8, arm: 0.5 } };
const DEL = (d) => DELIVERY[DELIVERIES[d]];
// the pace a roll arrives at: its release pace, moved by its spin
export const paceOf = (e) => clamp(e.speed + DEL(e.del).shift, 0, 2);
// a roll in the zone: on the plate's three lines, and a bouncy under the foot (a fast bouncy comes in over it)
export const inZone = (e) => e.line >= 1 && e.line <= 3 && !(e.del === 2 && e.speed === 2);
// The roller's approach to a kicker (as Grid Iron's play caller reads the down and distance): from the count, the
// runners, the outs, the score and who is kicking.
//   attack: into the zone (behind in the count, bases full, a weak kicker)
//   edges:  on the corners, the spinning ones and the change, to a kicker who can hurt them on a level count
//   chase:  ahead in the count, off the plate and the high bouncy, the ones that look hittable and aren't
//   ground: the topspin low and quick, for a grounder (a double play on, a runner on third to keep from a fly)
//   around: a big kicker with first open and a runner in scoring position, late and close: four off the plate on purpose
//   hold:   a quick runner about to go: the quick one, so the catcher has it at once
// s: { count, outs, on, lead (the rolling side's runs less the other's), late, threat (the kicker's kicking power),
// thief (the speed of a runner who might go), arm (the roller's arm left), roller (their rolling PAST) }. Then the
// pitch from the approach: a line, a release pace and a delivery, weighted by it and by what the roller is good at.
export const APPROACHES = ['attack', 'edges', 'chase', 'ground', 'around', 'hold'];
const ALINE = { attack: [0.9, 1, 1, 1, 0.9], edges: [2, 1, 0.15, 1, 2], chase: [1.5, 0.3, 0.05, 0.3, 1.5], ground: [0.7, 1, 0.6, 1, 0.7], around: [1, 0, 0, 0, 1], hold: [0.1, 1, 1.2, 1, 0.1] };
const APACE = { attack: [0.6, 1.2, 1], edges: [1, 1, 0.8], chase: [0.6, 0.8, 1.3], ground: [0.4, 1, 1.4], around: [1, 1, 0.2], hold: [0.15, 0.8, 2] };
const ADEL = { attack: [2, 0.4, 0.3, 0.5, 1, 0.1, 0.3], edges: [0.8, 1.2, 0.4, 1, 0.4, 0.6, 0.9], chase: [0.4, 1, 1.4, 0.6, 0.6, 1, 0.5], ground: [1.2, 0.4, 0.2, 0.2, 2, 0.2, 0.3], around: [1, 0, 0, 0, 0, 0, 0], hold: [1.5, 0.2, 0.1, 0.2, 1, 0, 0] };
export function approachOf(s) {
  const T = K(), [b, st] = s.count, on = s.on, open = on[0] < 0, scoring = on[1] >= 0 || on[2] >= 0, full = on.every((x) => x >= 0);
  return {
    attack: T.appAttack + T.appBehind * Math.max(0, b - st) + (b === 3 ? T.appBehind * 2 : 0) + (full ? T.appBehind : 0) + (1 - s.threat) * T.appWeak,
    edges: T.appEdges + s.threat * T.appWeak,
    chase: st === 2 && b < 3 ? T.appChase * (1 + 0.5 * (st - b)) : st > b ? T.appChase * 0.3 : 0.05,
    ground: (on[0] >= 0 && s.outs < 2 ? T.appGround : 0) + (on[2] >= 0 && s.outs < 2 ? T.appGround * 0.6 : 0),
    around: s.threat > T.aroundThreat && open && scoring && b < 3 && (s.late || s.outs === 2) && Math.abs(s.lead) <= 2 ? T.appAround : 0,
    hold: s.thief > T.stealGo ? T.appHold * s.thief : 0,
  };
}
export function pitchOf(rng, s) {
  const T = K(), w = approachOf(s), app = rng.weighted(APPROACHES, (a) => w[a] + 1e-6), r = s.roller, tired = 1 - s.arm;
  // (a spent arm can't paint or spin it as it did: more over the middle, fewer of the trick ones)
  const aimed = rng.weighted([0, 1, 2, 3, 4], (l) => ALINE[app][l] * (l >= 1 && l <= 3 ? 0.8 + 0.4 * r.tec : 1) * (l === 2 ? 1 + T.tiredMiddle * tired : 1));
  const speed = rng.weighted([0, 1, 2], (v) => APACE[app][v] * (v === 2 ? 0.5 + r.pow - 0.6 * tired : v === 0 ? 1 + T.boopSlow * s.threat : 1));
  const del = rng.weighted([0, 1, 2, 3, 4, 5, 6], (d) => ADEL[app][d] * (d ? (0.4 + 1.2 * r.agi) * (1 - 0.6 * tired) : 1));
  return { app, aimed, speed, del };
}
// what a kicker can mean to do with a roll (intentOf decides it from the situation)
export const INTENTS = ['fly', 'liner', 'grounder', 'chop', 'bunt'];
const AIR = new Set(['fly', 'liner', 'pop', 'slice']), INFIELD = ['R', '1B', '2B', 'SS', '3B'];
// How a ball was fielded (FS-1), and what it means (seconds; the take's added hardness, the share of the hop's in it):
// gather, the time to a throw from the moment it is taken; rel, the release; off, how much harder the throw is (off
// balance, on the run, from the knees); miss, the time lost if the take goes the ball's way. In position early, the
// least goes wrong and the least can; a desperate play, the most.
//   set: in front of it early, taken standing on a good hop        step: a step to it, still squared up
//   charge: in on a slow one, scooped barehanded on the run, thrown from there      range: on the run to it, either side
//   dive: laid out for it, up off the grass before a throw       (in the air) run: on the run, back: going back, the eyes up
export const FIELD_STYLE = {
  set: { hard: 0, hop: 0.6, gather: 0.3, rel: 0.4, off: 0, miss: 0.5 }, step: { hard: 0.04, hop: 0.8, gather: 0.35, rel: 0.42, off: 0.03, miss: 0.7 },
  charge: { hard: 0.1, hop: 0.5, gather: 0.05, rel: 0.28, off: 0.15, miss: 0.9 }, range: { hard: 0.14, hop: 1, gather: 0.4, rel: 0.5, off: 0.15, miss: 1.1 },
  dive: { hard: 0.4, hop: 1, gather: 0.95, rel: 0.45, off: 0.25, miss: 0 }, run: { hard: 0.12, hop: 0, gather: 0.5, rel: 0.45, off: 0.1, miss: 0 }, back: { hard: 0.16, hop: 0, gather: 0.7, rel: 0.45, off: 0.12, miss: 0 },
};
export const BASE = 60;
const JAR_SECS = 0.9; // (how long the catcher is after a ball knocked loose)
const HALF = BASE / Math.SQRT2;
export const BASES = [[0, 0], [HALF, HALF], [0, 2 * HALF], [-HALF, HALF]]; // home, first, second, third
export const STATION = { R: [0, 40], C: [0, -6], '1B': [36, 52], '2B': [20, 80], SS: [-20, 80], '3B': [-36, 52], LF: [-72, 138], CF: [0, 158], RF: [72, 138] };
// where the field stands for a kicker: at their stations, the corners (first and third) in on a quick kicker with no
// power, a bunt the threat (by the kicker's running speed over their kicking power)
export function setFor(kicker) {
  const T = K(), out = { ...STATION };
  if (kicker && past(kicker, 'running').spd - past(kicker, 'kicking').pow > T.buntThreat) for (const pos of ['1B', '3B']) { const [x, y] = STATION[pos], d = Math.hypot(x, y); out[pos] = [x * (1 - T.creepIn / d), y * (1 - T.creepIn / d)]; }
  return out;
}
export const DUGOUTS = [[-60, 8], [60, 8]]; // (the visitors' on the third-base side, the home side's on the first-base side)
export const polar = (th, d) => [Math.sin((th * Math.PI) / 180) * d, Math.cos((th * Math.PI) / 180) * d];
// where the field is dirt: round the plate, the roller's strip, the base paths and the infield's arc (the rest is grass)
// BP-1, BP-4 a ball along the ground, by the shared ball (sport/ball.js): kicked along it from the plate, or dropping
// short of the fielders and bouncing on, from where it lands (from), along the kick's line (th), hopping and rolling over
// the dirt and the grass, stopped at the fence. o: { v, el, spin, h0 }. The sim and the drawing ask for the same path.
export function rollOf(th, from, o) {
  const [ux, uy] = polar(th, 1), F = K().fence, b = from[0] * ux + from[1] * uy, c = from[0] ** 2 + from[1] ** 2 - F * F, wall = -b + Math.sqrt(Math.max(0, b * b - c));
  return BALL.pathOf({ ...o, ball: BALL.BALLS.kickball, surf: (r) => (onDirt(from[0] + ux * r, from[1] + uy * r) ? 'dirt' : 'grass'), key: `kb${th.toFixed(3)},${from[0].toFixed(2)},${from[1].toFixed(2)}`, wall });
}
export const onDirt = (x, y) => { const a = Math.abs(x); return Math.hypot(x, y) < 13 || Math.hypot(x, y - 40) < 5 || (Math.hypot(x, y - 40) < 58 && a + Math.abs(y - HALF) >= HALF - 9 && y > a - 9); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// the spots in the order: 1–2 the volume kickers, 3–5 the boopers, 6–9 the rest
export const slotKind = (slot) => (slot < 2 ? 'volume' : slot < 5 ? 'booper' : 'plain');
// What a kicker means to do with the roll, a decision from the situation and who they are (their kicking and running):
// a deep fly for the power to reach the fence, more when ahead in the count, a runner on third with fewer than two out
// (a fly scores them), behind late; a liner to hit it hard where it is, more with two strikes (shortened up) and
// runners in scoring position; a grounder for the quick, or to move a runner on second over with nobody out (less with
// a runner on first and a double play on); a chopper (kicked down hard to bounce high) for the quick with little
// power; a bunt for the quick with no power (less when the corners are in for it:
// setFor), or the sacrifice late in a close game (never with two strikes). s: { count: [b, st], outs, on, lead (their side's runs less the other's), late }.
export function intentOf(kicker, s) {
  const T = K(), k = past(kicker, 'kicking'), q = past(kicker, 'running').spd, [b, st] = s.count, on = s.on, late = s.late, close = Math.abs(s.lead) <= 1;
  const sac = on[2] >= 0 && s.outs < 2, dp = on[0] >= 0 && s.outs < 2, two = st === 2;
  const want = {
    fly: T.wantDeep * k.pow + T.wantCount * (b - st) + (sac ? T.wantSac : 0) + (late && s.lead < 0 ? T.wantLate : 0) - (two ? T.wantShort : 0),
    liner: T.wantLine + T.wantTec * k.tec + (two ? T.wantShort : 0) + (on[1] >= 0 || on[2] >= 0 ? T.wantLate : 0),
    grounder: T.wantQuick * q + (s.outs === 0 && on[1] >= 0 && on[2] < 0 ? T.wantSac : 0) - (dp ? T.wantShort : 0),
    chop: two ? -9 : T.wantChop * (q - 0.5) * 2 - k.pow * T.wantChop + (s.outs === 0 && on[1] >= 0 && on[2] < 0 ? T.wantSac * 0.5 : 0),
    bunt: two ? -9 : T.wantBunt * (q - k.pow) + (s.outs === 0 && (on[0] >= 0 || on[1] >= 0) && on[2] < 0 && late && close ? T.wantSac : 0) - (s.outs === 2 ? T.wantShort : 0) - (q - k.pow > T.buntThreat ? T.wantIn : 0),
  };
  return INTENTS.reduce((x, y) => (want[y] > want[x] ? y : x));
}
// … and which side of the field: the power kicker going deep pulls it; on the ground with a runner on second and nobody
// out, the other way (behind the runner, to move them over); sitting outside, the other way; a quick kicker on the
// ground, away from the third baseman; else up the middle, or where the kicker's own placing takes them
export function sideOf(kicker, intent, s) {
  const k = past(kicker, 'kicking'), on = s.on;
  if (intent === 'fly') return k.pow > 0.6 ? 'pull' : k.agi > 0.6 ? 'oppo' : 'mid';
  if ((intent === 'grounder' || intent === 'chop') && s.outs === 0 && on[1] >= 0 && on[2] < 0) return 'oppo';
  if (s.away) return 'oppo';
  if (intent === 'chop' || intent === 'bunt') return 'pull';
  return k.tec > 0.62 ? (s.count[1] === 2 ? 'oppo' : 'pull') : 'mid';
}
// The kick, from how far off the kicker was: dt, the timing less the roll's speed (+1 a step early); da, the aim less
// the roll's line (+1 a step outside the ball). → { q: 'square' | 'off' | 'hook' | 'weak' | 'miss', dir: +1 pulled, −1
// pushed }
export function contact(dt, da) {
  if (Math.abs(dt) > 1 || Math.abs(da) > 1) return { q: 'miss', dir: 0 };
  if (!dt && !da) return { q: 'square', dir: 0 };
  if (dt && da) return dt === da ? { q: 'hook', dir: dt } : { q: 'weak', dir: 0 };
  return { q: 'off', dir: dt || da };
}
// who covers a base for a throw (0 or 4: home), and who goes out as the cut-off, by where the ball is and who has it
export function coverOf(base, holder, x) {
  if (base % 4 === 0) return holder === 'C' ? 'R' : 'C';
  if (base === 1) return holder === '1B' ? 'R' : '1B';
  if (base === 3) return holder === '3B' ? 'SS' : '3B';
  const want = x < 0 ? '2B' : 'SS'; return holder === want ? (want === 'SS' ? '2B' : 'SS') : want;
}
export const cutOf = (x) => (x < 0 ? 'SS' : '2B');
// who backs up a throw to a base (FR-2): the plate, the roller; first, the catcher on a throw across the infield (the
// right fielder on one from the right side); second, the centre fielder; third, the left fielder; never the thrower or
// the cover
export function backupOf(base, from, cover) {
  const c = base % 4 === 0 ? ['R', '1B'] : base === 1 ? (from === '2B' || from === '1B' || from === 'RF' ? ['RF', 'C'] : ['C', 'RF']) : base === 2 ? ['CF', 'LF'] : ['LF', 'SS'];
  return c.find((p) => p !== from && p !== cover) ?? null;
}
const toward2 = (pt, from, by) => { const d = Math.hypot(from[0] - pt[0], from[1] - pt[1]); return d <= by ? from : [pt[0] + ((from[0] - pt[0]) * by) / d, pt[1] + ((from[1] - pt[1]) * by) / d]; }; // (the point short of pt by `by`, on the way from `from`)
const unitV = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
// a point kept on the field: inside the fence and the stands down the lines
const inField = (p) => { let [x, y] = p; const r = Math.hypot(x, y), lim = K().fence - 3; if (r > lim) { x *= lim / r; y *= lim / r; } const over = Math.abs(x) - y - 36; if (over > 0) { const s2 = Math.sign(x); x -= (s2 * over) / 2; y += over / 2; } return [x, y]; };
export const strengthOf = (p) => clamp((p - 0.5) * 2, -1, 1);
// a player of a side by id: 0–8 the nine in kicking order, 9 and 10 the relief rollers
// the kicking spot of whoever plays a position for a side (each side fields its order its own way)
export const slotOf = (teamIx, pos) => TEAMS[teamIx % TEAMS.length].squad.findIndex((x) => x.pos === pos);
export const playerOf = (teamIx, id) => { const tm = TEAMS[teamIx % TEAMS.length]; return id < 9 ? tm.squad[id] : tm.pen[id - 9]; };

// One match from a seed. s: both teams' strengths; teams: their indexes in TEAMS (the first kicks first, the second is
// at home). → { ev, score, lines (runs by inning), winner, innings (played), rollers (each side's, in order) }.
// Each event: { act, inn, half (0 top, 1 bottom) }. act 'side': a half inning starts. 'change': a relief roller (team,
// out, in). 'roll': kt (the side kicking), who (the kicker's id), slot, rl (the roller's id), b, st, outs, on (the
// runners' ids on first, second, third, or −1), score: all as they stood before it; line, speed, del (the roll, as
// indexes), aimed (the line meant), take, aim, time, guess, intent (the kicker's picks), q, dir (the contact), res
// ('ball' | 'called' | 'miss' | 'foul' | 'foulout' | 'play'), end (what it ended the kicker's turn with: 'walk' | 'k'
// | 'out' | 'play' | null), play (a ball kicked, fair or foul), arm (the roller's, after), after: { b, st, outs, on,
// score }.
// A play: { kind, th (degrees off centre, + to right field), d, hang, foul, res ('caught' | 'hit' | 'dinger' | 'gr2'),
// by (the fielder who got it, a position), tf (when), at (where), land, ball: [the ball's path: { t0, t1, a, b, h,
// kind: 'air' | 'ground' | 'bounce' | 'throw', to, by }], runners: [{ id, from, legs: [{ t0, t1, a, b }], out: { t,
// base, how } | null, home: t | null, end (the base they end on, 4 home, −1 out) }], sig (the coaches' signals: { t,
// coach, go, id }), calls ({ t, safe, base, id, how: 'force' | 'tag' | 'jar' | 'caught' | 'doubled', under (in under
// the tag), charge (at the plate, into the catcher) }), outs, runs, took (the base the kicker reached), dp, sac, err,
// jar (the ball knocked loose at the plate), end (seconds), held (who has the ball when it is over: { pos, at }), back
// (its way back to the roller: throws, each { t0, t1 (seconds after the play), a, b, from, by, h }) }.
export function simulate(seed, s = [0, 0], teams = [0, 1]) {
  const T = K(), rng = new RNG(seed), ev = [], score = [0, 0], lines = [[], []], at = [0, 0], rl = [8, 8], arm = [1, 1], hurt = [0, 0], rollers = [[8], [8]];
  const man = (team, id) => playerOf(teams[team], id), idAt = (team, slot) => (slot === 8 ? rl[team] : slot);
  let inn = 1, half = 0, outs = 0, on = [-1, -1, -1], done = false;
  const push = (act, o = {}) => { const e = { act, inn, half, ...o }; ev.push(e); return e; };
  const runs = (kt, n) => { if (!n) return; score[kt] += n; lines[kt][inn - 1] = (lines[kt][inn - 1] || 0) + n; hurt[1 - kt] += n; };
  const span = (a, b) => a + rng.next() * (b - a);
  const run = (p) => T.runBase + T.runSpd * p.spd, thr = (p) => T.throwBase + T.throwArm * p.arm, glove = (p) => (p.spd + p.arm) / 2;

  // ---- a ball kicked: where it goes ----
  // The kick, as the kicker meant it and as the foot met the ball (docs/MATCHUPS.md "The kick"). The read (guessing the
  // roll) has already said how well they met it: square, a step off (pulled or pushed), hooked, weak. Then the launch, a
  // matchup: the kicker's kicking against the ball as it was rolled (a thing, harder the faster the roll, the further
  // off the kick, a delivery misread; easier off a spent arm). Won, the kick they meant, its winning play shaping it
  // (driven further, lifted, on a line, exactly as meant); escaped, most of it, the ball's counter taking some (dead off
  // the foot, under it, over it, spun off the side); countered, the ball's: no carry, popped up, topped into the ground,
  // sliced. Its speed off the foot is the roll's pace, the kicker's power and how well it was met; its angle the kick
  // meant, moved by all that; how high and how far it goes is that flight, slowed by the air. Nothing drawn at random.
  // e: the roll's event (intent, q, dir, speed, del, guess, aim); def: the field's read of the kicker (for placement).
  function kicked(kicker, e, def, tired, edge = 0, rp = null) {
    const kp = past(kicker, 'kicking'), pull = kicker.foot === 'R' ? -1 : 1, q = e.q, misread = e.guess !== e.del, intent = e.intent;
    const hard = clamp(T.launchHard + T.launchFast * e.pace + (q === 'off' ? T.launchOff : q === 'hook' ? T.launchHook : q === 'weak' ? T.launchWeak : 0) + (misread ? T.launchMisread * (e.del === 5 ? 2 : 1) : 0) - T.launchTired * tired, 0, 1);
    const L = meet(rng, 'launch', kicker, thing('kicking', hard), Math.max(0.2, 1 + T.kickEdge * edge + (e.readBonus ?? 0))); e.launch = L.rel; /* (the sides' edge in the kicker's numbers, as the read has it) */ e.lplay = L.play; e.lcounter = L.counter;
    // (the roll's own pace in it: a roller with the arm for it rolls each pace harder; how far into the step off the
    // timing and the aim were (the read's margin, e.rgap) and how clean the launch (its margin, L.gap) are degrees and
    // feet a second, not steps: so no two kicks off the same roll go the same way)
    const rollPace = [T.paceSlow, T.paceMod, 1][e.pace] * (1 - T.rollerPace / 2 + T.rollerPace * (rp?.pow ?? 0.5)), lg = clamp(L.gap ?? 0, -0.6, 0.6), rg = clamp(e.rgap ?? 0, -0.6, 0.6);
    let v = T.kickV * rollPace * (T.kickBase + T.kickPow * kp.pow) * (q === 'square' ? 1 : q === 'off' ? T.offV : q === 'hook' ? T.hookV : T.weakV) * (1 + T.gapV * lg);
    // its angle meant, and the side of the field meant (e.side: pulled, up the middle, the other way); the step off on
    // the timing early or late takes it round and up or down with it
    let a = { fly: T.flyA + T.deepA * (kp.pow - 0.5), liner: T.linerA, grounder: T.groundA, chop: T.chopA, bunt: T.groundA }[intent] + T.gapA * lg * (L.rel === LOSE ? 1 : -1), sliced = false;
    let th = pull * ({ pull: 1, mid: 0, oppo: -1 }[e.side ?? 'mid'] * T.sideAngle * (0.6 + 0.8 * kp.agi) + (2 - e.aim) * T.aimSpread + rg * T.readSpread);
    if (q === 'off') { th += pull * e.dir * T.offAngle * (0.7 + 0.6 * Math.abs(rg)); a -= e.dir * T.earlyA; } else if (q === 'hook') { th += pull * e.dir * T.hookAngle; a -= e.dir * T.earlyA; }
    if (q === 'weak') a += e.del === 2 ? T.underA : T.overA; // (off the toe under a bounce: up; off the top of anything else: down into the ground)
    // a delivery misread: the ball does what it does on the foot (a bounce gets under it, a roll stays down, a spin
    // curls off it)
    // (a backspin gets under the foot as a bounce does, a little less; a topspin skids under it and is topped; a knuckler
    // wobbles off the side of the foot the way it was moving; a change only fools the timing)
    if (misread) { const d = DELIVERIES[e.del];
      if (d === 'bounce') a += T.bounceA; else if (d === 'back') a += T.bounceA * 0.7; else if (d === 'roll') a -= T.rollA; else if (d === 'top') a -= T.rollA * 1.3;
      else if (d === 'spin') th += pull * T.sliceCurl; else if (d === 'knuckle') th += (e.line < 2 ? -1 : 1) * T.sliceCurl; }
    const by = L.rel === LOSE ? L.play : L.counter, n = L.rel === COUNTER ? 2 : 1; // (escaped: a little of the ball's counter; countered, all of it)
    if (L.rel === LOSE) { if (by === 'pow') v *= 1 + T.drivePow; else if (by === 'agi') a += T.liftA; else if (by === 'spd') { v *= 1 + T.drivePow / 2; a -= T.liftA; } a = Math.min(a, T.popA - 3); } // (won: never popped up)
    else { v *= L.rel === ESCAPE ? T.escV : T.escV * T.escV; if (by === 'pow') v *= L.rel === ESCAPE ? T.deadV : T.deadV * T.deadV; else if (by === 'agi') a += n * T.underA / 2; else if (by === 'spd') a += n * T.overA / 2; else { th += n * pull * T.sliceCurl; sliced = n === 2; } }
    // the flight from the foot: up and out, the air taking its share the longer it hangs
    // (its spin off the foot: under the ball, backspin, carrying a little further and checking where it lands; over the
    // top, topspin, dipping short and running on)
    const spin = clamp((a - T.linerA) / 25, -0.8, 0.8);
    const fly = (v0, deg) => { const r = (deg * Math.PI) / 180, hang = (2 * v0 * Math.sin(r)) / BALL.G; return { hang, d: ((v0 * Math.cos(r) * hang) / (1 + T.drag * hang)) * (1 + T.spinCarry * spin) }; };
    const make = (th1) => {
      const k = { kind: 'fly', th: th1, d: 0, hang: 0, v: 0, up: 0, a, v0: v, spin };
      if (intent === 'bunt' && a < 20) { k.kind = 'bunt'; k.v = v * T.buntV; k.d = k.v * 1.1; k.el = 0.03; k.spin = -0.2; return k; } // (a bunt: pushed, dead, along the ground)
      if (a < T.groundTop) { const gv = v * T.groundV * (a > 0 ? 1.1 : 1); k.kind = gv < T.dribV ? 'dribbler' : 'grounder'; k.v = gv; k.d = gv * 2; k.el = clamp(0.02 + Math.abs(a) * 0.008, 0.02, 0.26); /* (a chopper: kicked down hard, up off the dirt in a big hop) */ k.spin = k.kind === 'dribbler' ? -0.3 : clamp(0.1 - a * 0.025, 0.1, 0.6); return k; }
      const f = fly(v, a); k.d = f.d; k.hang = f.hang; k.up = clamp((BALL.G * f.hang * f.hang) / 8 * 0.43, 3, 34);
      k.kind = sliced && a < T.flyA ? 'slice' : a >= T.popA ? 'pop' : a < T.lineTop ? 'liner' : 'fly'; return k;
    };
    // a square kick is placed: of a few lines round the one it was aimed down, the one whose ball is furthest from a
    // fielder (in the air, how far from anyone it comes down; on the ground, how wide of the infielders its line runs).
    // The placing, a matchup: the kicker's placing against the field's read of them (its shortstop and centre
    // fielder): into the gap, as it comes (the best of the near ones), or at someone
    const wide = (th1, at) => { const [ux, uy] = polar(th1, 1), along = at[0] * ux + at[1] * uy; return along < 0 ? 99 : Math.abs(at[0] * uy - at[1] * ux); };
    const set = setFor(kicker), gap = (k) => (Math.abs(k.th) > 45 ? -1 : AIR.has(k.kind) ? Math.min(...ORDER.map((pos) => dist(set[pos], polar(k.th, k.d)))) : Math.min(...INFIELD.map((pos) => wide(k.th, set[pos]))));
    if (q !== 'square') return make(th);
    th = clamp(th, -40, 40); // (met square, it goes where it was meant: inside the lines)
    const r = meet(rng, 'place', kicker, def), w = r.rel === ESCAPE ? 1 : Math.floor(T.place / 2), C = [];
    for (let j = -w; j <= w; j++) C.push(make(th + j * T.placeStep));
    C.sort((x, y) => gap(y) - gap(x)); e.placed = r.rel; const fair = C.filter((k) => Math.abs(k.th) <= 45);
    return r.rel === COUNTER ? (fair.at(-1) ?? C.at(-1)) : C[0]; // (at someone: the fair line nearest a fielder)
  }

  // ---- a ball in play: fielded, thrown, run out ----
  function inPlay(kt, who, kicker, k, going = -1) {
    const ft = 1 - kt, F = {}, set = setFor(kicker);
    for (const pos of ORDER) { const id = idAt(ft, slotOf(teams[ft], pos)); F[pos] = { id, p: man(ft, id), at: set[pos] }; }
    // (each fielder how they get about, and their first step off the kick: a matchup, their read against the kick)
    // (the fielding side's edge (the sides' strength, as the kicker's read has it) in each fielder's numbers as they come
    // into a matchup: the first step, the catch, the dive, the hop, the throw)
    const fe = Math.max(0.2, 1 + T.fieldEdge * ((T.edge * (s[ft] - s[kt])) / 2));
    for (const f of Object.values(F)) { f.m = mover(f.p, 'chasing', T); const j = meet(rng, 'jump', f.p, kicker, fe); f.jump = j.rel; f.delay = T.react * (j.rel === LOSE ? T.jumpGood : j.rel === COUNTER ? T.jumpBad : 1); }
    const track = new Track(F), when = (f, to) => reachTime(f.m, f.at, to, f.delay, f === F.C), two = outs === 2, posAt = (pos, tt) => fielderAt(track.F[pos], tt);
    for (const [pos, f] of Object.entries(F)) track.act(pos, 0, 'jump', { res: f.jump });
    const play = { kind: k.kind, th: k.th, d: k.d, hang: k.hang, spin: k.spin, foul: false, res: 'hit', by: null, tf: 0, at: null, land: null, ball: [], runners: [], sig: [], calls: [], outs: 0, runs: 0, took: 0, dp: false, sac: false, err: null, end: 0 };
    const R = [];
    for (let b = 2; b >= 0; b--) if (on[b] >= 0) R.push({ id: on[b], p: man(kt, on[b]), from: b + 1, base: b + 1, pos: 0, go: false, forced: [0, 1, 2].slice(0, b).every((x) => on[x] >= 0), legs: [], trips: [], out: null, home: null });
    for (const r of R) r.pos = r.id === going ? T.stealJump : T.leadoff; // (off the base as it is rolled; further, for one stealing)
    const me = { id: who, p: kicker, from: 0, base: 0, pos: 0, go: true, forced: true, legs: [], trips: [], out: null, home: null, kicker: true, t0: T.jump }; R.push(me);
    const alive = (r) => !r.out && r.home == null;
    const coverT = {}; // (FR-4 who is going to each bag, and when they get there)
    // (a cover's run to a bag is a sprint to a spot he knows, at a runner's pace, from a stand: no ball to read)
    const sprint = (f, a, b) => { const d = dist(a, b), v = run(f.p) * 0.95, ta = 0.45; return d <= (v * ta) / 2 ? Math.sqrt((2 * d * ta) / v) : ta + (d - (v * ta) / 2) / v; };
    // (when a bag can take a throw: its cover there; a cover not yet on his way goes from where he is now)
    const coverAt = (base, holder, x, tNow) => { const c = coverT[base % 4]; if (c && c.pos !== holder) return c.t; const pos = coverOf(base, holder, x), f = F[pos]; if (!f) return Infinity; const at = posAt(pos, tNow), d = dist(at, BASES[base % 4]); return d < 1.5 ? tNow : tNow + 0.15 + sprint(f, at, BASES[base % 4]); };
    let t = 0, third = null, hold = null, fl = null, tf, spot, by, caught = false, hard = false, hop = null, ready = { rel: T.release, off: 0 }, loose = null; // (third: how the third out was made; hold, fl: who has the ball, or the throw in the air)
    const putOut = (r, base, how, when = t) => {
      r.out = { t: when, base, how }; if (r.go) r.legs.push({ t0: r.t0, t1: Math.max(when, r.t0 + 0.1), a: r.base, b: r.base + 1, part: clamp(r.pos / BASE, 0, 1) });
      r.go = false; play.outs++; play.calls.push({ t: when, safe: false, base, id: r.id, how });
      if (outs + play.outs >= 3) third = { how, t: when };
      for (const x of R) if (x.from > r.from) x.forced = false; // (the force is off everyone ahead)
    };
    const finish = () => {
      // the third out a force, a fly caught or the kicker short of first: nothing scores; a tag: what crossed before it
      const dead = third && third.how !== 'tag';
      for (const r of R) { r.end = r.out ? -1 : r.home != null ? 4 : r.base; if (r.home != null && !dead && (!third || r.home <= third.t)) play.runs++; else if (r.home != null) r.end = -2; }
      play.took = me.out ? 0 : me.home != null ? 4 : me.base; play.dp = play.outs >= 2; play.end = t;
      // the ball back to the roller: out of the yard, a new one from the umpire by way of the catcher; from the outfield,
      // by way of the cut-off; in the roller's own hands, carried
      const gone = play.res === 'dinger' || play.res === 'gr2', strip = STATION.R, lob = T.throwBase * 0.85;
      const held = gone ? { pos: 'C', at: STATION.C } : hold ? { pos: hold.pos, at: hold.at } : fl ? { pos: fl.by, at: fl.b } : { pos: by, at: spot };
      const back = []; let from = held.pos, at = held.at, tb = 0.5;
      const toss = (b, to) => { const t1 = tb + dist(at, b) / lob; back.push({ t0: tb, t1, a: at, b, from, by: to, h: Math.min(9, dist(at, b) / 12), kind: 'throw', to: to === 'R' ? 'R' : 'cut' }); tb = t1 + T.release; at = b; from = to; };
      if (dist(at, strip) > T.cutDist && cutOf(at[0]) !== from) toss([strip[0] + (at[0] - strip[0]) * 0.42, strip[1] + (at[1] - strip[1]) * 0.42], cutOf(at[0]));
      if (from !== 'R') toss(strip, 'R');
      play.held = held; play.back = back; play.track = track.out();
      play.runners = R.map((r) => ({ id: r.id, from: r.from, legs: r.legs, trips: r.trips, out: r.out, home: r.home, end: r.end }));
      return play;
    };
    // everyone round on a ball out of the yard (n bases each: 4, all the way)
    const free = (n, pace) => {
      const from = t; // (everyone at once: nobody waits for the runner ahead)
      for (const r of R) { if (!alive(r)) continue; let tt = Math.max(from, r.due || 0, r.kicker ? T.jump : 0); // (due: when the base path they were on is run)
        for (let i = 0; i < n && r.base < 4; i++) { const t1 = tt + BASE / (run(r.p) * pace); r.legs.push({ t0: tt, t1, a: r.base, b: r.base + 1 }); r.base++; tt = t1; if (r.base === 4) r.home = t1; }
        t = Math.max(t, tt); }
    };
    const air = AIR.has(k.kind);
    if (air) {
      const land = polar(k.th, k.d); play.land = land;
      // (the ball's height in feet at a share u of its flight: a thrown path off the foot, its top from its hang time)
      const apex = (32.2 * k.hang * k.hang) / 8, hAt = (u) => 4 * apex * u * (1 - u) + T.footH * (1 - u);
      // (its flight as the picture draws it: h for the high camera; apex, h0 and u1 (the share of the whole flight this
      // part is) the real heights in feet, for the cameras on the field; hc, the height it is caught at)
      const seg = (t1, b, o = {}) => ({ t0: 0, t1, a: [0, 0], b, h: k.up, kind: 'air', apex, h0: T.footH, u1: t1 / k.hang, ...o });
      let robbed = false;
      if ((k.kind === 'fly' || k.kind === 'liner') && k.d >= T.fence) { // a dinger: out of the yard on the fly …
        // … unless an outfielder gets to the wall in time and it crosses low enough to reach with a leap: then the leap
        // against the ball (the wall matchup), the glove over the top of the wall. Who goes back for it is whoever can get
        // there soonest; how far up they reach is their own (standing reach and the leap, their catching's power)
        const wall = polar(k.th, T.fence - 1.5), tw = (k.hang * T.fence) / k.d, hw = hAt(T.fence / k.d), offWall = hw <= T.fenceH; // (under the top of the fence: it hits the wall)
        const w = ['LF', 'CF', 'RF'].map((pos) => ({ pos, t: when(F[pos], wall) })).sort((a, b) => a.t - b.t)[0], f = F[w.pos];
        const reach = T.standReach + T.leapBase + T.leapPow * past(f.p, 'catching').pow, there = w.t <= tw - T.plant;
        const stop = there ? wall : polar(k.th, Math.max(dist(f.at, [0, 0]), T.fence - 1.5 - Math.max(0, (w.t - tw) * f.m.vmax))); // (short of it: as far as they got)
        track.run(w.pos, f.delay, f.at, stop, 'wall');
        play.wall = { pos: w.pos, t: tw, h: hw, reach, there, at: stop };
        play.wall.off = offWall;
        if (there && hw <= reach) { // (up for it: a leap with the glove over the top, or a catch against the wall for one off it)
          const r = meet(rng, 'wall', f.p, thing('catching', clamp(T.wallHard + T.wallSpan * ((hw - T.fenceH) / Math.max(0.5, reach - T.fenceH)), 0, 1)));
          robbed = r.rel === LOSE; play.wall.res = r.rel; track.act(w.pos, tw - T.plant, hw > T.fenceH - 1 ? 'leap' : 'catch', { res: r.rel, at: wall, h: hw });
        } else track.act(w.pos, there ? tw : w.t, 'watch', { how: there ? 'wall' : 'gone', at: stop });
        if (!robbed && offWall) { // off the wall: back off the boards as far as its pace into them takes it (its speed along the ground, a share of
          // it coming back), the fielder there (or on their way) to it
          const carom = clamp(T.caromE * (k.d / k.hang) * T.caromSecs, 3, 45), back = polar(k.th, T.fence - carom), tb = tw + T.caromSecs; play.wall.carom = carom; const q = ['LF', 'CF', 'RF'].map((pos) => ({ pos, t: Math.max(tb, when(F[pos], back)) })).sort((a, b) => a.t - b.t)[0];
          play.ball.push(seg(tw, wall), { t0: tw, t1: tb, a: wall, b: back, h: 3, kind: 'bounce' });
          play.offWall = true; by = q.pos; spot = back; tf = q.t + FIELD_STYLE.range.gather; hop = 0.4; play.how = 'range'; ready = { rel: FIELD_STYLE.range.rel, off: FIELD_STYLE.range.off }; if (q.pos !== w.pos) track.run(q.pos, F[q.pos].delay, F[q.pos].at, back, 'ball'); else track.run(w.pos, tw + 0.2, stop, back, 'ball');
        }
        else if (!robbed) { play.res = 'dinger'; play.ball.push(seg(k.hang, land, { h: k.up * 1.2 })); t = k.hang * 0.5; free(4, 0.62); return finish(); }
        else { play.robbed = hw > T.fenceH; play.land = wall; play.hang = tw; caught = true; by = w.pos; tf = tw; spot = wall; play.dive = false; play.star = play.robbed; /* (caught at the wall: its flight ends there) */ track.act(w.pos, tw, 'catch', { res: LOSE, at: wall, how: 'wall' });
          play.ball.push(seg(tw, wall, { hc: hw })); }
      }
      // (a ball in the air through the infield: an infielder in its way, there in time a step or two either side of its
      // line, takes it on the way past (on its way up and out) while it is still low enough to reach, up with a leap for one over the head; the
      // catch, harder the higher they have to go: held, or knocked down there off the glove)
      const cut = !robbed && !play.offWall && k.kind !== 'pop' ? (() => {
        let best = null;
        for (const pos of ['R', '1B', '2B', 'SS', '3B']) { const f = F[pos], top = T.standReach + T.leapBase + T.leapPow * past(f.p, 'catching').pow;
          for (let u = 0.03; u < 0.5; u += 0.01) { // (on its way up and out: one coming down to them is a catch under it, below)
            const pt = polar(k.th, k.d * u), tu = k.hang * u, h = hAt(u); if (Math.hypot(pt[0], pt[1]) < 14 || h > top) continue;
            const d = dist(f.at, pt), near = d <= T.reachRun ? f.at : [pt[0] + ((f.at[0] - pt[0]) * T.reachRun) / d, pt[1] + ((f.at[1] - pt[1]) * T.reachRun) / d];
            if (when(f, near) <= tu) { if (!best || tu < best.tu) best = { pos, f, u, tu, pt, near, h, top }; break; } } }
        return best;
      })() : null;
      if (cut) {
        const { pos, f, tu, pt, near, h, top } = cut, leap = h > T.standReach - 0.5, r = meet(rng, 'catch', f.p, thing('catching', clamp(T.catchHard + (k.kind === 'liner' || k.kind === 'slice' ? T.linerHard : 0) + (leap ? T.leapHard * ((h - T.standReach + 0.5) / Math.max(0.5, top - T.standReach + 0.5)) : 0), 0, 1)), fe);
        caught = r.rel !== COUNTER; play.catchRes = r.rel; play.cut = { pos, h, leap }; by = pos; play.land = pt; play.hang = tu; play.star = leap && caught;
        track.run(pos, f.delay, f.at, near, 'ball'); track.act(pos, leap ? tu - T.plant : tu, leap ? 'leap' : 'catch', { res: r.rel, at: pt, h });
        play.ball.push(seg(tu, pt, { hc: h }));
        if (caught) { tf = tu; spot = pt; const st = FIELD_STYLE[leap ? 'run' : 'set']; play.how = leap ? 'leap' : 'set'; ready = { rel: st.rel, off: st.off }; hold = null; tf += leap ? 0.35 : 0.15; /* (down from the leap, or set, before a throw) */ }
        else { const drop = polar(k.th, k.d * cut.u + 4); spot = drop; tf = tu + 0.5 + T.pickup; hop = 0.6; play.tip = true; play.ball.push({ t0: tu, t1: tu + 0.5, a: pt, b: drop, h: 2, kind: 'bounce' }); track.run(pos, tu + 0.15, near, drop, 'ball'); }
      }
      else if (!robbed && !play.offWall) {
        // the catch: whoever can get under it soonest goes for it; at the moment it comes down, how far they still are from
        // it says what they can do: there (a catch on the run or waiting), a dive's length away (a dive), or not there
        const C = ORDER.map((pos) => ({ pos, t: when(F[pos], land) })).sort((a, b) => a.t - b.t), f = F[C[0].pos], pos = C[0].pos;
        const back = land[1] - f.at[1] > 0.5 * dist(f.at, land), ran = Math.max(0, k.hang - f.delay - (back ? f.m.turn : 0)), left = Math.max(0, dist(f.at, land) - covered(f.m, ran) / f.m.line);
        const dive = T.diveBase + T.diveAgi * past(f.p, 'catching').agi, hardBall = (k.kind === 'liner' ? T.linerHard : 0) + (C[0].t > k.hang - 0.3 ? T.runHard : 0);
        by = pos; hard = k.hang - C[0].t < T.hardCatch;
        // (how: camped under it early and set, on the run to it, or going back with the eyes up (a drift, or turned and
        // running): FS-2)
        const how = k.hang - C[0].t >= T.setEarly ? 'set' : back ? 'back' : 'run', HS = FIELD_STYLE[how];
        if (left <= T.reachRun) { const r = meet(rng, 'catch', f.p, thing('catching', clamp(T.catchHard * (how === 'set' ? 0.5 : 1) + hardBall + HS.hard, 0, 1)), fe); caught = r.rel !== COUNTER; play.catchRes = r.rel; play.how = how; ready = { rel: HS.rel, off: HS.off }; track.run(pos, f.delay, f.at, land, 'ball'); track.act(pos, k.hang, 'catch', { res: r.rel, at: land, how }); }
        else if (left <= T.reachRun + dive) { const r = meet(rng, 'dive', f.p, thing('catching', clamp(T.catchHard + hardBall + T.diveHard, 0, 1)), fe); caught = r.rel !== COUNTER; play.dive = true; play.catchRes = r.rel; play.how = 'dive'; ready = { rel: FIELD_STYLE.dive.rel, off: FIELD_STYLE.dive.off }; const got = [land[0] + (f.at[0] - land[0]) * (left / dist(f.at, land)), land[1] + (f.at[1] - land[1]) * (left / dist(f.at, land))]; track.run(pos, f.delay, f.at, got, 'ball'); track.act(pos, k.hang - 0.2, 'dive', { res: r.rel, at: land }); track.run(pos, k.hang - 0.2, got, toward2(land, got, 2.5), 'dive', 0.4); } // (laid out: the body carried on through the air to it)
        else { caught = false; const got = [land[0] + (f.at[0] - land[0]) * (left / dist(f.at, land)), land[1] + (f.at[1] - land[1]) * (left / dist(f.at, land))]; track.run(pos, f.delay, f.at, got, 'ball'); }
        play.ball.push(seg(k.hang, land, caught ? { hc: play.dive ? 1 : 4 } : {}));
        if (caught) { tf = k.hang + FIELD_STYLE[play.how ?? 'set'].gather * (play.how === 'set' ? 0.6 : 1); spot = land; play.star = !!play.dive; } // (a catch: until a throw can go, by how it was caught; laid out, up off the grass first)
        else {
          // (BP-4: it lands with the pace of its flight and bounces on along its line: over the fence on the hop if it
          // gets there high enough, a ground-rule double; else whoever can cut it off soonest takes it, on whatever hop)
          const vx = k.d / k.hang, vh = (BALL.G * k.hang) / 2, roll = { v: Math.hypot(vx, vh), el: -Math.atan2(vh, vx), spin: k.spin != null ? 0.3 - 0.5 * k.spin : k.kind === 'liner' ? 0.4 : 0.1, h0: 1 }, P = rollOf(k.th, land, roll);
          if (P.wallH != null && P.wallH > T.wallH) { play.res = 'gr2'; play.ball.push({ t0: k.hang, t1: k.hang + 0.9, a: land, b: polar(k.th, T.fence + 6), h: 9, kind: 'bounce' }); t = k.hang; free(2, 0.85); t += 1; play.track = track.out(); return finish(); }
          const [ux, uy] = polar(k.th, 1), along = (r) => [land[0] + ux * r, land[1] + uy * r];
          let best2 = null; for (const q of ORDER) for (let r = 2; ; r += 3) { const rr = Math.min(r, P.stop.r), pt = along(rr), tb = k.hang + BALL.tAt(P, rr), tm = when(F[q], pt);
            if (tm <= tb || rr >= P.stop.r) { const tt = Math.max(tb, tm, k.hang + 0.3); if (!best2 || tt < best2.t) best2 = { pos: q, t: tt, pt, rr }; break; } }
          hop = BALL.hardness(P, best2.t - k.hang); tf = best2.t + FIELD_STYLE.range.gather; spot = best2.pt; by = best2.pos; play.roll = roll; play.how = 'range'; ready = { rel: FIELD_STYLE.range.rel, off: FIELD_STYLE.range.off };
          if (best2.pos !== pos) track.run(best2.pos, F[best2.pos].delay, F[best2.pos].at, spot, 'ball'); else track.run(pos, k.hang + 0.1, track.F[pos].runs.at(-1)?.b ?? f.at, spot, 'ball');
          play.ball.push({ t0: k.hang, t1: best2.t, a: land, b: spot, h: 2, kind: 'bounce', roll });
        }
      }
    } else { // on the ground (BP-4): hopping, then rolling to a stop, by the ball; whoever can cut it off soonest fields it, on whatever hop it is on
      const roll = { v: k.v, el: k.el ?? 0.05, spin: k.spin ?? 0 }, P = rollOf(k.th, [0, 0], roll), D = P.stop.r; play.d = D; play.roll = roll;
      // (each fielder to the first point on its path they can get a glove to in time: the glove reaches a step either
      // side of where they stand (reachGround), so they need not be on its line; an infielder who can't get there on their
      // feet can lay out for it, a dive's length further, if that keeps it in the infield)
      const toward = (pt, f, by) => { const d = dist(f.at, pt); return d <= by ? f.at : [pt[0] + ((f.at[0] - pt[0]) * by) / d, pt[1] + ((f.at[1] - pt[1]) * by) / d]; };
      const scan = (skip = null, from = 0) => { let foot = null, dive = null;
        for (const pos of ORDER) { if (pos === skip) continue; const f = F[pos], dl = T.diveBase + T.diveAgi * past(f.p, 'catching').agi, inf = INFIELD.includes(pos) || pos === 'C';
          for (let r = Math.max(4, from); ; r += 2) { const rr = Math.min(r, D), pt = polar(k.th, rr), tb = BALL.tAt(P, rr), near = toward(pt, f, T.reachGround), tm = when(f, near);
            if (tm <= tb || rr >= D) { let c = { pos, t: Math.max(tb, tm), pt, near, rr, margin: tb - tm };
              // (FS-1 a ball not slow enough to charge: a step or two further back along it, if that gets them there and set in
              // front of it in time (setWait), they take it there: in position, not lunging at the first point they can reach)
              if (rr < D && 2 / Math.max(0.01, BALL.tAt(P, rr + 1) - BALL.tAt(P, rr - 1)) >= T.chargeV) for (let r2 = rr + 2; r2 < Math.min(D, rr + 30); r2 += 2) { const p2 = polar(k.th, r2), t2 = BALL.tAt(P, r2); if (t2 > c.t + T.setWait) break; const n2 = toward(p2, f, T.reachGround), m2 = when(f, n2); if (t2 - m2 >= T.setEarly) { c = { pos, t: t2, pt: p2, near: n2, rr: r2, margin: t2 - m2 }; break; } }
              if (!foot || c.t < foot.t) foot = c; break; }
            if (inf && rr < 130 && !(dive && dive.t <= tb)) { const nd = toward(pt, f, T.reachGround + dl); if (when(f, nd) + T.diveLaunch <= tb) { dive = { pos, t: tb, pt, near: nd, rr, margin: 0, dive: true }; } } } }
        return dive && dive.t < foot.t - T.diveWorth ? dive : foot; };
      let best = scan();
      // (FR-4 the first baseman keeps to the bag: a ball the roller or the second baseman can field nearly as soon is
      // theirs, and he stays to take the throw)
      if (best.pos === '1B') { const alt = scan('1B'); if (alt && (alt.pos === 'R' || alt.pos === '2B') && alt.t - best.t < T.firstStays) best = alt; }
      // (how it was fielded, from where they were when it got there: set in front of it early, a step to it, charging a
      // slow one in and taking it on the run, ranging to it on the run, or laid out for it. That sets how hard the take
      // is, what a miss means, how long until the throw is away and how true it can be: FS-1)
      const vAt = (rr) => 2 / Math.max(0.01, BALL.tAt(P, rr + 1) - BALL.tAt(P, rr - 1)), styleOf = (c) => { const f = F[c.pos], moved = dist(f.at, c.near), inward = Math.hypot(...c.pt) < Math.hypot(...f.at) - 5;
        return c.dive ? 'dive' : vAt(c.rr) < T.chargeV && (inward || c.pos === 'C' || c.pos === 'R') ? 'charge' : c.margin >= T.setEarly ? 'set' : moved < 8 ? 'step' : 'range'; };
      let how = styleOf(best);
      const FS = FIELD_STYLE[how], fr = meet(rng, 'field', F[best.pos].p, thing('catching', clamp(T.fieldHard + T.hopHard * BALL.hardness(P, best.t) * FS.hop + FS.hard, 0, 1)), fe);
      play.ball.push({ t0: 0, t1: best.t, a: [0, 0], b: best.pt, h: 0, kind: 'ground', roll }); track.run(best.pos, F[best.pos].delay, F[best.pos].at, best.near, 'ball'); if (how === 'dive') track.run(best.pos, best.t - T.diveLaunch, best.near, toward2(best.pt, best.near, T.reachGround * 0.5), 'dive', 0.4); // (and on through the air to it)
      track.act(best.pos, best.t - (how === 'dive' ? T.diveLaunch : 0.15), how === 'dive' ? 'dive' : 'field', { res: fr.rel, at: best.pt, how });
      if (fr.rel === COUNTER && (how === 'dive' || how === 'range')) { // (by them: on through, the next fielder after it)
        const next = scan(best.pos, best.rr + 4); play.by1 = best.pos; play.err = how === 'range' ? 'bobble' : null;
        play.ball.at(-1).t1 = next.t; play.ball.at(-1).b = next.pt; track.run(next.pos, F[next.pos].delay, F[next.pos].at, next.near, 'ball'); best = next; how = next.margin >= T.setEarly ? 'set' : 'range';
        track.act(next.pos, next.t - 0.15, 'field', { res: LOSE, at: next.pt, how }); play.fieldRes = LOSE;
      } else play.fieldRes = how === 'set' && fr.rel === COUNTER && BALL.hardness(P, best.t) < 0.7 ? ESCAPE : fr.rel; // (set in front of it, a bad one is only a juggle, short of a wicked hop)
      // (FR-4 the bags covered as it is kicked: first by the first baseman, or by the roller when the first baseman has
      // gone for it; second by the middle infielder not fielding it; third by the third baseman, or the shortstop)
      for (const [base, pos] of [[1, best.pos === '1B' ? 'R' : '1B'], [2, best.pos === '2B' || (best.pos !== 'SS' && best.pt[0] > 0) ? 'SS' : '2B'], [3, best.pos === '3B' ? 'SS' : '3B']]) {
        if (pos === best.pos || coverT[base] != null) continue; const f = F[pos], go = pos === 'R' ? Math.min(f.delay, T.react * 0.5) : f.delay, secs = sprint(f, f.at, BASES[base]); coverT[base] = { pos, t: go + secs }; track.run(pos, go, f.at, BASES[base], 'cover', secs); } // (the roller breaks for first as it is kicked: drilled into them)
      const F2 = FIELD_STYLE[how]; play.how = how; hop = BALL.hardness(P, best.t); by = best.pos; spot = best.pt;
      const fr2 = play.fieldRes === LOSE && fr.rel !== LOSE ? LOSE : play.fieldRes; tf = best.t + F2.gather + (fr2 === ESCAPE && best.pos === by ? T.juggle : 0) + (fr2 === COUNTER && best.pos === by ? F2.miss : 0); if (fr2 === COUNTER && best.pos === by && !play.err) play.err = 'bobble';
      ready = { rel: F2.rel, off: F2.off };
    }
    // a bobble: on a ball down, by the hop it was taken on (a short hop, an in-between one) and its pace (BP-4); a fly dropped, as it was
    play.hop = hop;
    // (a ball down: taken off the hop, a matchup, the fielder's hands against the hop: clean, a juggle, or bobbled)
    if (!caught && air) { const r = meet(rng, 'field', F[by].p, thing('catching', clamp(T.fieldHard + T.hopHard * (hop ?? 0.3), 0, 1)), fe); play.fieldRes = r.rel; if (r.rel === COUNTER) { tf += 1.1; play.err = 'bobble'; } else if (r.rel === ESCAPE) tf += T.juggle; track.act(by, tf - T.pickup * 0.6, 'field', { res: r.rel, at: spot, how: 'set' }); }
    play.by = by; play.tf = tf; play.at = spot; play.res = caught ? 'caught' : 'hit';
    const through = !air && dist(spot, [0, 0]) > 100; // (a grounder through the infield: everyone runs)
    let fielded = false, dead = false, down = false;
    const crit = (base) => base === 4 && (outs + play.outs < 2 || true) && score[kt] + play.runs + 1 >= score[ft] && inn >= 7; // (a run that ties it or goes ahead, late: worth a risk)
    const held2 = (r) => r.from === 1 && r.base === 2 && !play.err && !caught && dist(spot, [0, 0]) < T.deep; // (first to third on a single: the arms are too good, short of an error. They round second and go back)
    const eta = (r) => t + (BASE - r.pos) / run(r.p);
    const start = (r) => { r.go = true; r.t0 = t - r.pos / run(r.p); };
    // a base coach, for a runner stood on a base (or just off it): send them on, or hold them
    function consider(r) {
      if (r.go || !alive(r) || r.base < 1 || r.base > 3 || r.late > t) return false;
      const sl = r.base > 1 ? play.calls.findLast((x) => x.id === r.id && x.base === r.base && x.safe) : null; if (sl && t < sl.t + downFor(sl, r.id)) return false; // (AN-12 down in the slide: up off the dirt before going on)
      if (held2(r)) return false;
      const next = r.base + 1; if (R.some((x) => x !== r && alive(x) && x.base === next && !x.go)) return false; // (the base ahead is taken)
      const tgt = BASES[next % 4];
      const tb = loose ? loose.t + T.release + dist(loose.at, tgt) / thr(F[loose.pos].p) : fl ? fl.t1 + (fl.to === next ? 0 : T.release + dist(fl.b, tgt) / T.throwBase) : hold ? Math.max(t, hold.until || 0) + T.release + dist(hold.at, tgt) / thr(F[hold.pos].p) : tf + T.release + dist(spot, tgt) / thr(F[by].p);
      // (the coach and the runner reading it against the fielder with the ball: read right, read a beat late (held back a
      // little), or fooled by the arm (sent into an out))
      const holder = loose ? F[loose.pos]?.p : fl ? F[fl.by]?.p : hold ? F[hold.pos]?.p : F[by]?.p, rd = meet(rng, 'send', r.p, holder);
      const send = tb + T.tag - eta(r) + (rd.rel === LOSE ? 0 : rd.rel === ESCAPE ? -T.readLate : T.readFool) > T.sendMargin - (outs + play.outs === 2 ? 0.15 : 0);
      play.sig.push({ t, coach: next <= 2 ? 1 : 3, go: send, id: r.id });
      if (send) start(r);
      return send;
    }
    const coaches = () => { let any = false; for (const r of R) any = consider(r) || any; return any; };
    const throwTo = (b, to, cover, far) => {
      // (FR-4 never at an empty bag: held until the cover will be on it as it arrives)
      const sp = thr(F[hold.pos].p) / (far ? 1.12 : 1), d = dist(hold.at, b), t0 = Math.max(t + (hold.rel ?? T.release), to === 'cut' ? 0 : coverAt(to, hold.pos, hold.at[0], t) + T.coverSet - d / sp);
      // (the throw against how hard a throw it is: on the bag, off line (the cover pulled off it a moment), or away)
      const r = to === 'cut' ? { rel: LOSE } : meet(rng, 'throw', F[hold.pos].p, thing('throwing', clamp(T.throwHard + d / T.throwFar + (hold.run ?? 0), 0, 1)), fe); // (harder off balance, on the run, from the knees: the take's own)
      fl = { t0, t1: t0 + d / sp + (r.rel === ESCAPE ? T.offLine : 0), a: hold.at, b, to, from: hold.pos, by: cover, wild: r.rel === COUNTER, res: r.rel };
      track.act(hold.pos, t0, 'throw', { to, res: r.rel, at: hold.at, b }); if (F[cover]) { track.run(cover, Math.max(0, t0 - 1.2), track.F[cover].runs.at(-1)?.b ?? F[cover].at, b, 'cover'); track.act(cover, fl.t1, 'take', { at: b, res: r.rel }); }
      // (FR-2 backed up: the one whose job it is behind the bag on the line of the throw, there before it if they can be)
      const bu0 = to === 'cut' ? null : backupOf(to, hold.pos, cover), bu = bu0 && Object.values(coverT).some((c) => c.pos === bu0) ? null : bu0; if (bu && F[bu]) { /* (FR-4 never one holding a bag of his own) */ const u = unitV([b[0] - hold.at[0], b[1] - hold.at[1]]), spot2 = inField([b[0] + u[0] * T.backupDist, b[1] + u[1] * T.backupDist]); fl.backup = { pos: bu, at: spot2 }; track.run(bu, Math.max(F[bu].delay, t), posAt(bu, t), spot2, 'back'); track.act(bu, fl.t1, 'back', { at: spot2 }); }
      hold = null;
      play.ball.push({ t0: fl.t0, t1: fl.t1, a: fl.a, b: fl.b, h: Math.min(8, dist(fl.a, fl.b) / 14), kind: 'throw', to, by: cover, from: fl.from });
    };
    // the fielder with the ball: where it goes
    function decide() {
      if (!hold || fl || dead || hold.until > t) return;
      const sp = thr(F[hold.pos].p), going = R.filter((r) => r.go && alive(r));
      // (FR-4 the first baseman with it near the bag takes it there himself when that is quicker than a throw to a cover)
      const selfAt = (base) => (base === 1 && hold.pos === '1B' ? t + 0.15 + timeFor(F['1B'].m, dist(hold.at, BASES[1]) * F['1B'].m.line) : Infinity);
      const plays = going.map((r) => { const base = r.base + 1, d = dist(hold.at, BASES[base % 4]), self = selfAt(base); return { r, base, d, self: self < Math.max(t + T.release + d / sp, coverAt(base, hold.pos, hold.at[0], t) + T.coverSet), by: eta(r) - Math.min(self, Math.max(t + T.release + d / sp, coverAt(base, hold.pos, hold.at[0], t) + T.coverSet)) - (r.forced ? 0 : T.tag) }; });
      const live = plays.filter((x) => x.by > -T.tryFor), surest = live.slice().sort((a, b) => b.by - a.by)[0];
      // the out worth most that is sure: the runner furthest round. With none sure: a run that matters is tried for at
      // the plate; otherwise the surest (first, as a rule). With two out, the surest: any out ends it.
      const sure = live.filter((x) => x.by > T.sure).sort((a, b) => b.base - a.base)[0];
      let pick = !live.length ? null : outs + play.outs === 2 ? surest : sure || live.find((x) => crit(x.base)) || surest;
      const deep = dist(hold.at, BASES[2]) > 48 && dist(hold.at, [0, 0]) > dist(BASES[2], [0, 0]); // (out past the infield: an infielder at a bag holds it, the runners looked back, rather than throw it away to a cut-off)
      if (!pick) { // nobody to get: in to the cut-off from the outfield, else held
        if (deep) { throwTo([BASES[2][0] + (hold.at[0] - BASES[2][0]) * 0.3, BASES[2][1] + (hold.at[1] - BASES[2][1]) * 0.3], 'cut', cutOf(hold.at[0])); coaches(); }
        return;
      }
      const tgt = BASES[pick.base % 4];
      if (pick.self) { // (carried to the bag: the ball in his hand all the way, the bag touched as the runner comes)
        const t1 = selfAt(1); fl = { t0: t, t1, a: hold.at, b: tgt, to: 1, from: '1B', by: '1B', wild: false, res: LOSE, carry: true }; track.run('1B', t, hold.at, tgt, 'ball'); track.act('1B', t1, 'take', { at: tgt, res: LOSE });
        play.ball.push({ t0: t, t1, a: hold.at, b: tgt, h: 0, kind: 'carry', to: 1, by: '1B', from: '1B' }); hold = null; coaches(); return; }
      // a long throw goes through the cut-off (who can turn and throw elsewhere), unless there is no time for it
      if (pick.d > T.cutDist && pick.by > 0.5) throwTo([tgt[0] + (hold.at[0] - tgt[0]) * 0.45, tgt[1] + (hold.at[1] - tgt[1]) * 0.45], 'cut', cutOf(hold.at[0]));
      else throwTo(tgt, pick.base, coverT[pick.base % 4] && coverT[pick.base % 4].pos !== hold.pos ? coverT[pick.base % 4].pos : coverOf(pick.base, hold.pos, hold.at[0]), pick.d > T.cutDist);
      coaches(); // (someone may go on the throw)
    }
    for (let guard = 0; !dead && guard < 700; guard++) {
      t += 0.05;
      // the ball comes down, or is picked up
      if (!fielded && t >= tf) {
        fielded = true; hold = { pos: by, at: spot, rel: ready.rel, run: ready.off };
        // (the lead runner looked back before anything else: a runner on second or third not forced stays until the
        // ball is away from the fielder with it, on a ball in the infield)
        if (!caught && dist(spot, [0, 0]) < 130) for (const r of R) if (alive(r) && !r.go && !r.forced && r.base >= 2) r.late = Math.max(r.late || 0, tf + ready.rel + T.lookBack);
        if (caught) {
          putOut(me, 0, 'caught', tf); if (third) break;
          // back to their bases (they tag up); one who went too far on a catch that looked hard can be thrown out going back
          let off2 = null;
          for (const r of R) if (alive(r)) { const back = tf + r.pos / run(r.p) + 0.15; const far = r.pos > T.leadoff + 1; if (far) r.trips.push({ t0: Math.min(0.15, tf - r.pos / run(r.p)), t1: tf, back, a: r.base, part: r.pos / BASE }); /* (off with the roll: as far as they got by the catch, at their own speed) */ r.late = far ? back : 0;
            const cv = coverOf(r.base, by, spot[0]), tb = Math.max(tf + T.release + dist(spot, BASES[r.base]) / thr(F[by].p), F[cv] ? when(F[cv], BASES[r.base]) + T.coverSet : Infinity); if (r.late && tb < back - 0.45 && (!off2 || tb - back < off2.m)) off2 = { r, tb, m: tb - back }; // (FR-4 only to a bag its cover has got to)
            r.pos = 0; r.go = false; r.forced = false; }
          if (off2) { const r = off2.r, cover = coverOf(r.base, by, spot[0]), fly2 = dist(spot, BASES[r.base]) / thr(F[by].p); t = r.late; track.run(cover, F[cover].delay, F[cover].at, BASES[r.base], 'cover'); play.ball.push({ t0: off2.tb - fly2, t1: off2.tb, a: spot, b: BASES[r.base], h: 4, kind: 'throw', to: r.base, by: cover, from: by }); putOut(r, r.base, 'doubled'); if (third) break; hold = { pos: cover, at: BASES[r.base] }; }
          // a liner snagged in the infield can catch a runner off the base
          const off = R.find((r) => alive(r) && r.base >= 1);
          const offCv = off ? coverOf(off.base, by, spot[0]) : null, offAt = offCv && F[offCv] ? when(F[offCv], BASES[off.base]) + T.coverSet : Infinity;
          if (off && offAt <= t + 1.1 && (k.kind === 'liner' || k.kind === 'slice') && dist(spot, [0, 0]) < 95 && meet(rng, 'send', off.p, thing('throwing', T.linerRead)).rel === COUNTER) { t += 1.1; track.run(offCv, F[offCv].delay, F[offCv].at, BASES[off.base], 'cover'); play.ball.push({ t0: tf + T.release, t1: t, a: spot, b: BASES[off.base], h: 3, kind: 'throw', to: off.base, by: coverOf(off.base, by, spot[0]), from: by }); putOut(off, off.base, 'doubled'); if (third) break; hold = { pos: coverOf(off.base, by, spot[0]), at: BASES[off.base] }; }
        }
        coaches(); decide();
      }
      if (air && !caught && !fielded && !down && t >= k.hang) { down = true; for (const r of R) if (alive(r) && !r.go && r.forced) start(r); coaches(); } // (it drops: everyone forced goes, and the coaches look at the rest)
      // the runners
      for (const r of R) {
        if (!alive(r)) continue;
        // off at the kick: on the ground if forced (or it is through), and on anything with two out. In the air they wait
        // on the base to tag up; if the catch looks hard, they go half-way and have to get back if it is made
        if (!r.go) { if (!fielded && !r.kicker && !held2(r) && (two || ((r.forced || through) && !air)) && t > 0.15) start(r); else if (!fielded && !r.kicker) r.pos = air && !hard ? r.pos : Math.min(air ? BASE * 0.5 : T.lead, r.pos + run(r.p) * (air ? 0.05 : 0.025)); continue; }
        if (t < r.t0) continue;
        r.pos += run(r.p) * 0.05;
        if (r.pos < BASE) continue;
        const forced = r.forced; r.legs.push({ t0: r.t0, t1: t, a: r.base, b: r.base + 1 }); r.base++; r.pos = 0; r.go = false; r.forced = false;
        if (r.base === 4) {
          if (hold?.base === 4 && !forced) { // the catcher is waiting with it: the runner charges, and now and then jars it loose
            if (F.C && meet(rng, 'charge', F.C.p, r.p).rel === COUNTER) { r.home = t; play.jar = true; play.calls.push({ t, safe: true, base: 4, id: r.id, how: 'jar', charge: true }); hold.base = null; hold.until = t + JAR_SECS; continue; }
            r.base--; putOut(r, 4, 'tag'); r.legs.at(-1).part = 1; play.calls.at(-1).charge = true; hold.until = t + 0.3; if (third) { dead = true; break; } continue;
          }
          r.home = t; if (fl && fl.to === 4) play.calls.push({ t, safe: true, base: 4, id: r.id, how: 'tag' }); continue;
        }
        // beaten to the base by a whisker either way: the umpire's call
        if (fl && fl.to === r.base && fl.t1 - t < T.bang && forced && F[fl.by] && meet(rng, 'force', F[fl.by].p, r.p).rel === LOSE) { r.base--; putOut(r, r.base + 1, 'force'); r.legs.at(-1).part = 1; track.act(fl.by, t, 'tag', { how: 'force', res: LOSE, at: BASES[r.base + 1] }); if (third) { dead = true; break; } continue; } // (beaten to it by a whisker: the cover's stretch against the runner's lunge)
        if (hold && hold.base === r.base && !forced) { r.base--; putOut(r, r.base + 1, 'tag'); r.legs.at(-1).part = 1; hold.until = t + 0.3; if (third) { dead = true; break; } continue; }
        if (fl && fl.to === r.base || hold?.base === r.base) play.calls.push({ t, safe: true, base: r.base, id: r.id, how: forced ? 'force' : 'tag' });
        if (consider(r) && hold) decide();
      }
      if (dead) break;
      // a throw arrives
      if (fl && t >= fl.t1) {
        const f = fl; fl = null; hold = { pos: f.by, at: f.b, base: f.to === 'cut' ? null : f.to };
        if (f.wild) { // (FR-3 away from the cover: on past the bag until it is run down, the backup first; the runners go on it)
          play.err = 'wild'; hold = null; const u = unitV([f.b[0] - f.a[0], f.b[1] - f.a[1]]), pace = thr(F[f.from].p), at2 = inField([f.b[0] + u[0] * clamp(T.overrun * pace / 62, 12, 45), f.b[1] + u[1] * clamp(T.overrun * pace / 62, 12, 45)]), tb = t + dist(f.b, at2) / (pace * 0.45);
          const q = ORDER.map((pos) => ({ pos, t: Math.max(tb, t + reachTime(F[pos].m, posAt(pos, t), at2, 0)) })).sort((a2, b2) => a2.t - b2.t)[0];
          loose = { pos: q.pos, at: at2, t: q.t + T.pickup * 0.6 }; play.ball.push({ t0: t, t1: tb, a: f.b, b: at2, h: 1, kind: 'bounce' }); track.run(q.pos, t, posAt(q.pos, t), at2, 'ball'); track.act(q.pos, q.t, 'field', { res: LOSE, at: at2, how: 'range' });
          coaches(); continue; }
        const r = f.to === 'cut' ? null : R.find((x) => alive(x) && x.go && x.base + 1 === f.to);
        if (r) {
          const lead = eta(r) - t;
          const cov = F[f.by]?.p;
          // (a force: the ball there first is out; by a whisker, out unless the runner's lunge beats the stretch (MX-14: an
          // escape leaves the timing standing))
          if (r.forced) { if (lead > T.bang || !cov || meet(rng, 'force', cov, r.p).rel !== COUNTER) { putOut(r, f.to, 'force'); track.act(f.by, t, 'tag', { how: 'force', at: f.b }); if (third) break; } }
          // the ball is waiting: tagged as they come in, a matchup when it is close (the tag against the slide: round it, under
          // it); at the plate they charge the catcher (the charge: held on, or jarred loose)
          else if (lead > T.tag * 1.5 || (lead > T.tag * 0.5 && (!cov || meet(rng, 'tag', cov, r.p).rel !== COUNTER))) {
            const when = eta(r); r.pos = BASE; track.act(f.by, when, 'tag', { how: 'tag', at: f.b });
            if (f.to === 4 && F.C && meet(rng, 'charge', F.C.p, r.p).rel === COUNTER) { r.legs.push({ t0: r.t0, t1: when, a: 3, b: 4 }); r.base = 4; r.pos = 0; r.go = false; r.forced = false; r.home = when; play.jar = true; play.calls.push({ t: when, safe: true, base: 4, id: r.id, how: 'jar', charge: true }); hold.base = null; hold.until = when + JAR_SECS; }
            else { putOut(r, f.to, 'tag', when); if (f.to === 4) play.calls.at(-1).charge = true; hold.until = when; if (third) { t = when; break; } }
          } else if (lead > 0 && cov && meet(rng, 'tag', cov, r.p).rel === LOSE) { const when = eta(r); r.pos = BASE; putOut(r, f.to, 'tag', when); track.act(f.by, when, 'tag', { how: 'tag', at: f.b, res: LOSE }); hold.until = when; if (third) { t = when; break; } } // (a quick tag down in time)
          else { hold.base = null; play.calls.push({ t: eta(r), safe: true, base: f.to, id: r.id, how: 'tag', under: true }); track.act(f.by, eta(r), 'tag', { how: 'tag', at: f.b, res: COUNTER }); } // (in under the tag)
        }
        coaches(); decide();
      }
      if (loose && t >= loose.t) { hold = { pos: loose.pos, at: loose.at, rel: 0.45, run: 0.15 }; loose = null; coaches(); decide(); }
      if (hold?.until && t >= hold.until) { hold.until = 0; coaches(); decide(); }
      if (fielded && !fl && !loose && !hold?.until && R.every((r) => !r.go || !alive(r))) { if (!coaches()) dead = true; else decide(); }
    }
    for (const r of R) if (alive(r) && r.go) { const t1 = eta(r); r.legs.push({ t0: r.t0, t1, a: r.base, b: r.base + 1 }); r.base++; r.go = false; if (r.base === 4) r.home = t1; t = Math.max(t, t1); } // (never in practice)
    finish(); play.sac = caught && play.runs > 0;
    return play;
  }

  // ---- a steal, or a wild roll: what the high camera sees (a play in small: the ball, the runners, the call) ----
  // t = 0 as the roll reaches the plate. → the same shape as a play (res: 'steal' | 'wild').
  function dash(kt, was, o) {
    const ft = 1 - kt, C = STATION.C, play = { kind: o.res, res: o.res, th: 0, d: 0, hang: 0, foul: false, by: 'C', tf: 0, at: C, land: null, ball: [], runners: [], sig: [], calls: [], outs: 0, runs: 0, took: 0, dp: false, sac: false, err: null, dash: true };
    const R = was.map((id, i) => (id < 0 ? null : { id, from: i + 1, legs: [], trips: [], out: null, home: null, end: i + 1 })).filter(Boolean);
    let held = { pos: 'C', at: C }, end = 1;
    if (o.res === 'steal') {
      const r = R.find((x) => x.id === o.id), to = r.from + 1, cover = coverOf(to, 'C', 0), cat = man(ft, idAt(ft, slotOf(teams[ft], 'C'))), fly = dist(C, BASES[to]) / thr(cat), t1 = o.tBall - T.tag, v = run(man(kt, o.id));
      play.ball.push({ t0: 0, t1: 0.05, a: [0, 0], b: C, h: 0, kind: 'ground' }, { t0: t1 - fly, t1, a: C, b: BASES[to], h: 5, kind: 'throw', to, by: cover, from: 'C' });
      r.legs.push({ t0: o.tRun - BASE / v, t1: o.tRun, a: r.from, b: to });
      if (o.safe) r.end = to; else { r.out = { t: o.tRun, base: to, how: 'tag' }; r.end = -1; play.outs = 1; }
      play.calls.push({ t: o.tRun, safe: o.safe, base: to, id: o.id, how: 'tag', under: o.safe && t1 < o.tRun });
      held = { pos: cover, at: BASES[to] }; end = Math.max(o.tRun, t1) + 0.3;
    } else { // by the catcher to the backstop; everyone up a base
      const stop = [-7, -17];
      play.ball.push({ t0: 0, t1: 0.7, a: [0, 0], b: stop, h: 0, kind: 'ground' }); play.tf = 1.7; play.at = stop; held = { pos: 'C', at: stop };
      for (const r of R) { const t1 = 0.25 + (BASE - T.leadoff) / run(man(kt, r.id)); r.legs.push({ t0: 0.25, t1, a: r.from, b: r.from + 1 }); r.end = r.from + 1; if (r.end === 4) { r.home = t1; play.runs = 1; } end = Math.max(end, t1 + 0.2); }
    }
    const t0 = 0.5, t1 = t0 + dist(held.at, STATION.R) / (T.throwBase * 0.85);
    play.runners = R; play.end = end; play.held = held; play.back = [{ t0, t1, a: held.at, b: STATION.R, from: held.pos, by: 'R', h: Math.min(9, dist(held.at, STATION.R) / 12), kind: 'throw', to: 'R' }];
    return play;
  }

  // ---- one roll ----
  function roll(kt, slot, count) {
    const ft = 1 - kt, who = idAt(kt, slot), kicker = man(kt, who), kind = slotKind(slot), [b, st] = count;
    const tired = 1 - arm[ft], gap = (T.edge * (s[kt] - s[ft])) / 2, scoring = on[1] >= 0 || on[2] >= 0;
    const e = push('roll', { kt, who, slot, rl: rl[ft], b, st, outs, on: on.slice(), score: score.slice() });
    // the roller: an approach to this kicker from the situation, and the pitch from it (pitchOf)
    const roller = man(ft, rl[ft]), rp = past(roller, 'rolling');
    const sb0 = on[1] >= 0 && on[2] < 0 ? 1 : on[0] >= 0 && on[1] < 0 ? 0 : -1, thiefSpd = sb0 >= 0 ? past(man(kt, on[sb0]), 'running').spd - (sb0 ? T.stealThird : 0) : 0;
    ({ app: e.app, aimed: e.aimed, speed: e.speed, del: e.del } = pitchOf(rng, { count, outs, on, lead: score[ft] - score[kt], late: inn >= T.innings - 2, threat: past(kicker, 'kicking').pow, thief: thiefSpd, arm: arm[ft], roller: rp }));
    // (on its line or drifted a line: the roller against their own tiredness and how hard a roll it is, a matchup)
    const drift = meet(rng, 'control', roller, thing('rolling', clamp(T.ctl + (e.speed === 2 ? T.ctlFast : 0) + T.ctlTrick * DEL(e.del).trick + T.ctlTired * tired, 0, 1))).rel === COUNTER;
    e.line = drift ? clamp(e.aimed + (rng.chance(0.5) ? 1 : -1), 0, 4) : e.aimed;
    const zone = inZone(e); e.pace = paceOf(e);
    arm[ft] = Math.max(0, arm[ft] - [T.armSlow, T.armMod, T.armFast][e.speed] - T.armTrick * DEL(e.del).arm); e.arm = arm[ft];
    // the kicker: take or kick (a good eye sees whether it is in the zone), then the aim, the timing, the delivery
    // the kicker's read of the roll, a matchup (the roller hiding it against the kicker seeing it), the side's edge and a
    // tired arm in the numbers: read (the zone, the line, the pace and the delivery all seen: e.read 'counter'), part read
    // (the eye and only one of the three, by what the roller's play leaves: the heat the line, the spin the pace, the
    // quick roll and the edges the delivery), or fooled (guessing all of it)
    const rd = meet(rng, 'read', roller, kicker, 1 - gap * T.readEdge, 1 + gap * T.readEdge + T.tiredRead * tired); e.read = rd.rel;
    // the read is an edge, never the whole roll (docs/MATCHUPS.md "The read"): the kicker comes in with a plan (what they
    // sit on, by what they mean to do and the count) and the read moves it a step toward what is really coming:
    //   read well (counter): a step on the timing and a step on the aim, the spin picked up, and the ball met a little
    //     cleaner (the launch's numbers lifted by readBonus); the zone judged right
    //   part read (escape): a step on the one thing their play read (power the line, agility the pace, speed or
    //     technique the spin); the zone judged right but on the black, where it can look either way
    //   fooled (lose): nothing moved; a roll moving late (a spin, a knuckler, a change) or the chase off the plate looks
    //     like a strike to all but a good eye (chaseEye), and a corner of the zone moving late like a ball
    e.intent = intentOf(kicker, { count, outs, on, lead: score[kt] - score[ft], late: inn >= T.innings - 2 });
    e.rgap = rd.gap;
    const sit = { fly: [1, 2], liner: [st > b ? 3 : 2, 1], grounder: [3, st === 2 ? 1 : 0], chop: [2, st === 2 ? 1 : 0], bunt: [2, 0] }[e.intent];
    e.side = sideOf(kicker, e.intent, { count, outs, on, away: sit[0] === 3 });
    const well = rd.rel === COUNTER, part = rd.rel === ESCAPE, step = (from, to) => from + Math.sign(to - from);
    const moves = (what) => well || (part && { pow: 'aim', agi: 'time', spd: 'guess', tec: 'guess' }[rd.play] === what);
    e.guess = moves('guess') ? e.del : 0;
    const looks = e.guess === e.del ? e.pace : e.speed; // (the pace it looks: the arm's, unless the spin was picked up)
    e.aim = moves('aim') ? step(sit[0], clamp(e.line, 1, 3)) : sit[0];
    e.time = moves('time') ? step(sit[1], looks) : sit[1];
    e.readBonus = well ? T.readBonus : 0;
    // what it looks like: a strike or a ball. Read, as it is (on the black, a corner, the kicker's eye decides: the
    // reading technique); fooled, by how it moves
    const late = e.del === 1 || e.del === 5 || e.del === 6, black = e.line === 1 || e.line === 3, eye = past(kicker, 'reading').tec;
    const looksIn = rd.rel === LOSE ? (zone ? !(black && late) : (late || e.app === 'chase') && eye < T.chaseEye) : part && black ? zone && eye > T.blackEye : zone; // (part read, on the black: a good eye sees the corner, a lesser one calls it a ball)
    // the take, by the count and the kicker's eye: a ball that looks a ball is taken; one that looks a strike is kicked
    // at, but 3-0 (taken), the first roll for a patient eye (taken), and with two strikes anything close is protected
    e.take = !looksIn ? !(st === 2 && (black || e.line === 0 || e.line === 4) && rd.rel === LOSE) : (b === 3 && st === 0) || (b + st === 0 && eye > T.patience);
    e.q = null; e.dir = 0; e.play = null; e.end = null;
    // a runner off with the roll: the lead runner with the base ahead open (never home), a decision: their speed
    // against the catcher's arm, in a running count (not two strikes, the kicker not behind), more with two out and in a
    // close game, less for third
    const sb = on[1] >= 0 && on[2] < 0 ? 1 : on[0] >= 0 && on[1] < 0 ? 0 : -1, thief = sb >= 0 ? man(kt, on[sb]) : null, cat = man(ft, idAt(ft, slotOf(teams[ft], 'C')));
    const goes = thief && st < 2 && b >= st && past(thief, 'running').spd - T.stealArm * past(cat, 'throwing').pow + (outs === 2 ? T.stealTwo : 0) + (Math.abs(score[0] - score[1]) <= 2 ? T.stealTwo : -T.stealTwo) - (sb ? T.stealThird : 0) > T.stealGo;
    let nb = b, ns = st;
    if (e.take) { e.res = zone ? 'called' : 'ball'; if (zone) ns++; else nb++; }
    else {
      ({ q: e.q, dir: e.dir } = contact(e.time - e.pace, e.aim - e.line));
      if (e.q === 'miss') { e.res = 'miss'; ns++; }
      else {
        const k = kicked(kicker, e, ['SS', 'CF'].map((pos) => man(ft, idAt(ft, slotOf(teams[ft], pos)))), tired, gap, rp);
        if (Math.abs(k.th) > 45) { // foul: a strike, but never the third; caught in the air, an out
          // (a foul in the air close enough to the line to get to: the catcher, first or third against it, a matchup)
          const fc = man(ft, idAt(ft, slotOf(teams[ft], k.th > 0 ? (k.d < 60 ? 'C' : '1B') : k.d < 60 ? 'C' : '3B')));
          const got = (k.kind === 'fly' || k.kind === 'pop') && Math.abs(k.th) < T.foulReach && meet(rng, 'catch', fc, thing('catching', T.foulHard)).rel === LOSE;
          e.play = { kind: k.kind, th: k.th, d: k.d, hang: k.hang || 1.2, foul: true, res: got ? 'caught' : 'foul' }; e.res = got ? 'foulout' : 'foul';
          if (got) { outs++; e.end = 'out'; } else if (ns < 2) ns++;
        } else {
          e.res = 'play'; e.end = 'play'; e.play = inPlay(kt, who, kicker, k, goes ? on[sb] : -1);
          const next = [-1, -1, -1]; for (const r of e.play.runners) if (r.end >= 1 && r.end <= 3) next[r.end - 1] = r.id;
          on = next; outs += e.play.outs; runs(kt, e.play.runs);
        }
      }
    }
    // not kicked: a wild roll gets by the catcher (mostly a fast one off the plate outside) and everyone moves up; else
    // a runner who went is thrown at. A fast roll is in the catcher's hands at once: an easy throw. A slow one, and one
    // outside, gives the runner the time.
    if ((e.res === 'ball' || e.res === 'called' || e.res === 'miss') && nb < 4 && ns < 3) {
      // (a hard roll off the plate, a fast one or a bounce in the dirt, with runners on: the catcher blocking it, a
      // matchup; countered, it gets by)
      const hardOff = (e.line === 0 || e.line === 4) && (e.pace === 2 || e.del === 2 || e.del === 5 || (drift && e.del !== 0)); // (a fast one, a bouncy, a knuckler, or a spinning one that got away from the roller: in the dirt off the plate)
      if (on.some((x) => x >= 0) && hardOff && meet(rng, 'block', cat, thing('catching', clamp(T.blockHard + T.blockTired * tired + (drift ? T.blockPace : 0) + (e.pace === 2 ? T.blockPace : 0) + (e.del === 2 || e.del === 5 ? T.blockPace : 0) + (e.line === 4 ? T.blockPace : 0), 0, 1))).rel === COUNTER) {
        e.wild = true; e.dash = dash(kt, on, { res: 'wild' });
        if (on[2] >= 0) runs(kt, 1); on = [-1, on[0], on[1]];
      } else if (goes) {
        const id = on[sb], tRun = (BASE - T.stealJump) / run(thief), tBall = [T.stealSlow, T.stealMod, T.stealFast][e.pace] + (e.line >= 3 ? T.stealOut : 0) + (e.del ? 0.08 : 0) + T.stealPop + dist(STATION.C, BASES[sb + 2]) / thr(cat) + T.tag;
        // (the runner's jump against the catcher's pop and throw, a matchup: a great jump, as it stands, or thrown out)
        const sr = meet(rng, 'steal', thief, cat), safe = tRun - (sr.rel === LOSE ? T.stealEdge : 0) < tBall - (sr.rel === COUNTER ? T.stealEdge : 0);
        e.steal = { id, from: sb + 1, safe, tRun, tBall }; e.dash = dash(kt, on, { res: 'steal', ...e.steal }); on[sb] = -1; if (safe) on[sb + 1] = id; else outs++;
        if (outs >= 3) e.end = 'cs'; // (caught for the third out: the kicker is up again next time)
      }
    }
    if (!e.end && nb === 4) { // a walk: the kicker to first, and everyone forced on
      e.end = 'walk'; let carry = who; for (let i = 0; i < 3 && carry >= 0; i++) { const was = on[i]; on[i] = carry; carry = was; } if (carry >= 0) runs(kt, 1);
    }
    if (!e.end && ns === 3) { e.end = 'k'; outs++; }
    e.after = { b: e.end ? 0 : nb, st: e.end ? 0 : ns, outs, on: on.slice(), score: score.slice() };
    return e;
  }

  // ---- the innings ----
  const walkoff = () => half === 1 && inn >= T.innings && score[1] > score[0];
  for (inn = 1; !done && inn < 40; inn++) {
    for (half = 0; half < 2 && !done; half++) {
      if (half === 1 && inn >= T.innings && score[1] > score[0]) { done = true; break; } // (the home side is ahead: no need to kick)
      const kt = half, ft = 1 - kt; outs = 0; on = [-1, -1, -1]; hurt[ft] = 0;
      if (inn > T.innings && T.ghost) on[1] = idAt(kt, (at[kt] + 8) % 9); // (extra innings: the last kicker starts on second)
      push('side', { kt, score: score.slice(), on: on.slice() });
      while (outs < 3 && !done) {
        // the manager: a fresh arm, when this one is spent or has been hit
        if (rollers[ft].length < 3 && (arm[ft] < T.relArm + (rng.next() - 0.5) * 0.1 || (hurt[ft] >= T.relRuns && arm[ft] < 0.75))) {
          const inId = 8 + rollers[ft].length; push('change', { team: ft, out: rl[ft], in: inId, outs, on: on.slice(), score: score.slice() }); rl[ft] = inId; rollers[ft].push(inId); arm[ft] = 1; hurt[ft] = 0;
        }
        const slot = at[kt] % 9; let count = [0, 0];
        for (;;) { const e = roll(kt, slot, count); count = [e.after.b, e.after.st]; if (walkoff()) done = true; if (e.end || done) break; }
        if (ev.at(-1).end !== 'cs') at[kt]++;
      }
    }
    if (!done && inn >= T.innings && score[0] !== score[1]) done = true;
    if (done) break;
  }
  return { seed, s, teams, ev, score, lines, winner: score[0] > score[1] ? 0 : 1, innings: inn, rollers };
}

// ---------- the bets ----------
// The ladder, each a longer price than the one before: to win; to win by two runs or more; to win by five or more.
export const KB_MARKETS = ['win', 'runs2', 'runs5'];
export function kickHit(m, pick, market = 'win') {
  const d = m.score[pick] - m.score[1 - pick];
  return market === 'win' ? m.winner === pick : d >= (market === 'runs2' ? K().runsLow ?? 2 : K().runsHigh ?? 5); // (by the tuned margins: runs2 the smaller, runs5 the bigger)
}
// The match a bet will watch: whether the bet comes in is drawn from its real chance, then the first match from the
// seed's line that agrees, so the screen and the ticket agree (as Globall's).
// the strengths a side priced at p is played at (BK-1): calibrated, so it wins about p of the time
export const strengthsFor = calibrated(CALIBRATION.kickball);
// (keep: played once a run and kept for the screen, played.js)
// (KS-3, 9 December: every game is played at even, the sides as their players make them: the House's prices are a
// guess from the table, not a strength the game is played at)
export function script(seed, field, keep = false) { const teams = teamsOf(field); return scriptBet(seed, field, (sd, st) => (keep ? once(simKey('kickball', sd, st, teams), () => simulate(sd, st, teams)) : simulate(sd, st, teams)), () => [0, 0]); }
// each side's chance of landing each bet at strengths s, by sampling matches → [{ win, runs2, runs5 }, …]
export const kickChances = (s, seed = 1, N = 160, teams = [0, 1]) => sampleChances((sd, st) => simulate(sd, st, teams), kickHit, KB_MARKETS, s, seed, N, 0x9e3779b1);

// ---------- where a runner is, and how they are moving ----------
// How a runner comes home: 'trot' (a dinger, or a ball bounced over: nothing to beat), 'clear' (no throw coming: across
// at a run), 'slide' (the ball is coming in, or it is a force) or 'charge' (the catcher has it and it is not a force:
// into them, to jar it loose).
export function homeHow(p, r) {
  if (p.res === 'dinger' || p.res === 'gr2') return 'trot';
  const c = p.calls.find((x) => x.base === 4 && x.id === r.id);
  return !c ? 'clear' : c.charge ? 'charge' : 'slide';
}
// How they slide where there is a play on them: 'hook' (feet first: one foot reaching for the base, the other knee up)
// on a force or ahead of the throw; 'dive' (head first, a hand reaching for the base) under a tag, and most times a tag
// is waiting.
// AN-12 down and up: a runner down in a slide (or flat off the catcher) gets up from it, their own way, over its own time
// where they lie (RISE_SECS: kbmoves.js's UPS, the seconds each takes): off a feet-first slide the pop-up; off a head-first
// one the belly scramble or, for some, the thighs splayed out, up on the knees and round; off the back, sat up and over a
// knee. → { how: the slide still (τ < 0), 'getup' with up: { kind, tau } while rising, else then }
export const RISE_SECS = { hook: 0.5, belly: 0.95, splay: 1.0, back: 1.02 };
export const upOf = (down, id) => (down === 'hook' ? 'hook' : down === 'down' ? 'back' : id % 3 === 1 ? 'splay' : 'belly');
export const SLIDE_HOLD = { hook: 0.25, dive: 0.45, down: 0.3 }; // (down in it a moment before getting up: seconds)
export const downFor = (c, id) => { const d = slideOf(c, id); return SLIDE_HOLD[d] + RISE_SECS[upOf(d, id)]; };
function rising(down, r, tau, then) {
  if (tau < 0) return { how: down };
  const kind = upOf(down, r.id);
  return tau < RISE_SECS[kind] ? { how: 'getup', up: { kind, tau } } : { how: then };
}
export const slideOf = (c, id) => (c.how === 'force' ? 'hook' : c.under || (!c.safe && (id + c.base) % 3) ? 'dive' : 'hook');
// The bend round a base (in the field's units): how far outside the straight path a runner swings before a base they
// are running on through (pre, over the last preU of the path) and after it (post, over the first postU); wider out of
// third (third, thirdU: onto the grass); how far through the bag they run at first (through) and through the plate
// (cross).
export const ROUND = { pre: 5.5, preU: 0.3, post: 6.5, postU: 0.34, third: 10, thirdU: 0.52, through: 18, cross: 9, look: 9 }; // (through: how far past first the kicker runs on, slowing, before coming back or off: AK-3)
const OUTWARD = [0, 1, 2, 3].map((a) => { const A = BASES[a], B = BASES[(a + 1) % 4]; return [(B[1] - A[1]) / BASE, -(B[0] - A[0]) / BASE]; }); // (off each base path, away from the infield)
const easeOut = (u) => u * (2 - u);
// A runner (one of play.runners) tt seconds into the play → { at: [x, y], how }. how: 'kick' (the kicker, not yet away) |
// 'stand' | 'run' | 'trot' | 'walk' | 'hook' | 'dive' (sliding, and held a moment after) | 'charge' | 'down' (after the
// crash at the plate) | 'pump' (across the plate) | 'gone' (in the dugout). dug: their dugout, where they go once out or
// home; stay: home, they stay by the plate (the winning run, mobbed).
// A runner who is running on (the next base path begun as this one ends) keeps their speed and rounds the base: out
// wide of the path before it, the bag cut on the inside, wide again after, on the dirt but for the bend out of third.
// The kicker runs through first if they are stopping there (and when thrown out there), and comes back to the bag.
// Nobody stops on the plate: across it and on.
export function runnerAt(p, r, tt, dug, stay = false) {
  const L = r.legs, trot = p.res === 'dinger' || p.res === 'gr2';
  const flows = (i) => i >= 0 && i + 1 < L.length && L[i].part == null && L[i + 1].t0 - L[i].t1 < 0.25;
  // (a leg as it is seen: beaten by the throw on a force, they run it out all the same)
  const seen = (i) => { const g = L[i], part = g.part ?? 1, v = part / Math.max(0.01, g.t1 - g.t0), uEnd = r.out?.how === 'force' && i === L.length - 1 ? 1 : part; return { g, v, uEnd, tEnd: g.t0 + uEnd / v }; };
  const where = (now) => {
    let i = -1; while (i + 1 < L.length && L[i + 1].t0 <= now) i++;
    // off the base while a fly is up, and back to it when it is caught
    const trip = (r.trips || []).find((x) => now >= x.t0 && now <= x.back && x.part > 0 && !L.some((g) => g.t0 <= now));
    if (trip) { const A = BASES[trip.a % 4], B = BASES[(trip.a + 1) % 4], u = now <= trip.t1 ? (trip.part * (now - trip.t0)) / Math.max(0.01, trip.t1 - trip.t0) : trip.part * (1 - (now - trip.t1) / Math.max(0.01, trip.back - trip.t1)); return { at: [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], how: trip.part > 0.2 ? 'run' : 'stand' }; }
    if (i < 0) return { at: BASES[r.from % 4], how: r.from === 0 ? 'kick' : 'stand' };
    const { g, v, uEnd, tEnd } = seen(i), a = g.a % 4, A = BASES[a], B = BASES[g.b % 4], n = OUTWARD[a], c = p.calls.find((x) => x.id === r.id && x.base === g.b);
    const on = (u, off = 0, past = 0) => [A[0] + ((B[0] - A[0]) * (u * BASE + past)) / BASE + n[0] * off, A[1] + ((B[1] - A[1]) * (u * BASE + past)) / BASE + n[1] * off];
    const home = g.b === 4 ? homeHow(p, r) : null;
    const bend = (u) => { let off = 0;
      if (flows(i) && g.b < 4 && u > 1 - ROUND.preU) off += ROUND.pre * Math.sin((Math.PI * (u - 1 + ROUND.preU)) / ROUND.preU);
      if (flows(i - 1)) { const w = a === 3 ? ROUND.third : ROUND.post, span = a === 3 ? ROUND.thirdU : ROUND.postU; if (u < span) off += w * Math.sin((Math.PI * u) / span); }
      return off; };
    if (now <= tEnd) { // on the way
      const u = (now - g.t0) * v, near = tEnd - now, off = bend(u);
      const how = uEnd < 1 ? 'run' : home === 'trot' || (trot && !home) ? 'trot' : home === 'charge' ? (near < 0.5 ? 'charge' : 'run')
        : c && g.b > 1 && near < 0.55 && home !== 'clear' ? slideOf(c, r.id) : 'run'; // (down a couple of body lengths out: AK-2)
      return { at: on(u, off), how };
    }
    const tau = now - tEnd;
    if (uEnd < 1) { const ov = (3.5 / BASE) * easeOut(Math.min(1, tau / 0.55)); return { at: on(uEnd + ov, bend(uEnd)), how: tau < 0.45 ? 'walk' : r.out ? 'slump' : 'stand' }; } // (pulled up short, the ball caught: slowed over a few strides, not stopped dead (KB-58); out, the head goes down)
    if (g.b === 4) { // the plate: nobody stops on it
      if (home === 'charge') { const at = on(1, 0, r.out ? -3 * Math.min(1, tau / 0.2) : -3 * clamp(Math.min(tau / 0.2, (1.4 - tau) / 0.3), 0, 1)); return { at, ...rising('down', r, tau - (r.out ? 0.6 : 0.3), r.out ? 'stand' : 'pump') }; } // (off the catcher, down on the back: up off it, out, or onto the plate)
      if (home === 'slide') return { at: on(1), ...rising(slideOf(c, r.id), r, tau - SLIDE_HOLD[slideOf(c, r.id)], r.out ? 'stand' : 'pump') };
      return { at: on(1, 0, ROUND.cross * easeOut(Math.min(1, tau / 0.8))), how: home === 'trot' ? 'trot' : tau < 1 ? 'pump' : 'run' };
    }
    // the ball in the outfield and nobody throwing at them: round the base a few strides toward the next, look, and back
    const nxt = L[i + 1], deep = p.at && Math.hypot(p.at[0], p.at[1]) > 100;
    if (g.b < 4 && deep && !c && !(r.out && i === L.length - 1)) {
      const w = Math.min(nxt ? nxt.t0 - tEnd : 1.9, 1.9), f = tau / w, amp = ROUND.look * Math.min(1, w / 1.4), C = BASES[(g.b + 1) % 4], k = f >= 1 ? 0 : (amp * (f < 0.35 ? easeOut(f / 0.35) : 1 - (f - 0.35) / 0.65)) / BASE;
      return { at: [B[0] + (C[0] - B[0]) * k, B[1] + (C[1] - B[1]) * k], how: f >= 1 ? 'stand' : f < 0.35 ? 'run' : 'walk' };
    }
    if (g.b === 1 && r.from === 0) { // first: through the bag, and (safe) back to it
      if (r.out && i === L.length - 1) return { at: on(1, 0, ROUND.through * easeOut(Math.min(1, tau / 1.1))), how: tau < 0.9 ? 'run' : 'walk' };
      const nx = L[i + 1], w = Math.min(nx ? nx.t0 - tEnd : 3.4, 3.4), f = tau / w, amp = ROUND.through * Math.min(1, w / 2.4);
      return f < 1 ? { at: on(1, 0, amp * (f < 0.5 ? easeOut(f / 0.5) : 1 - (f - 0.5) / 0.5)), how: f < 0.45 ? 'run' : 'walk' } : { at: on(1), how: 'stand' };
    }
    return { at: on(1), ...(c ? rising(slideOf(c, r.id), r, tau - SLIDE_HOLD[slideOf(c, r.id)], 'stand') : { how: 'stand' }) };
  };
  // out, or home: a moment where it happened, then away to the dugout
  const down = L.length && p.calls.some((x) => x.id === r.id && x.base === L.at(-1).b) ? RISE_SECS.splay : 0; // (up off the dirt first)
  const left = r.out ? Math.max(r.out.t, L.length ? seen(L.length - 1).tEnd : 0) + 0.8 + down : r.home != null && !stay ? r.home + 1.1 + down : null;
  if (left == null || tt <= left) return where(tt);
  // (KB-58 off to the dugout at a walk (a jog for one who scored), easing into it and out of it, on a line of their own
  // (a bow off the straight), not at one speed on a rail; turned to it as they go)
  const from = where(left).at, D = Math.hypot(dug[0] - from[0], dug[1] - from[1]), v = r.out ? 5 + 1.5 * ((r.id * 7) % 3) / 2 : 8, T = D / v + 0.7, u = Math.min(1, (tt - left) / T), f = u * u * (3 - 2 * u), bow = Math.sin(Math.PI * f) * D * 0.08 * (r.id % 2 ? 1 : -1);
  const nx = D ? -(dug[1] - from[1]) / D : 0, ny = D ? (dug[0] - from[0]) / D : 0;
  return { at: [from[0] + (dug[0] - from[0]) * f + nx * bow, from[1] + (dug[1] - from[1]) * f + ny * bow], how: u < 1 ? (r.out ? 'walk' : 'trot') : 'gone' };
}

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, scene, ... } in seconds from the screen turning on. scene: 'ad' | 'card' (card: 'pre' |
// 'lineup' | 'result') | 'roll' (the camera behind the roller) | 'field' (high behind home plate) | 'close' (cam:
// 'relief' (a change of roller, from high home: the new one in from the bullpen);
// 'foulball' (where a foul went), 'kback' (a kicker struck out, back to the dugout);
// (a 'dash': a steal or a wild roll, seen from high home like a play in small; p: what happens in it)
// 'catch' | 'base' | 'fence' | 'home' (a run across the plate) | 'getball' (the roller taking the ball back) | 'nextup'
// (the next kicker)) | 'desk' | 'dugout' | 'change' (a relief roller) | 'final'. Each carries the game as the
// bar shows it through the beat (inn, half, kt, count, outs, on, score, who, slot, rl: the roller's id, arm), the roll
// it shows (e), for a roll its wait and travel (wind, travel), for a ball in play the stretch of the play it covers
// (pt: [from, to] in the play's seconds), what each run did to the score (lifts: by the runner's id, 'add' | 'tie' |
// 'lead' | 'win') and the winning run (win: { id, sure (nothing could stop it), t (when it was decided) }); call (the
// line under the bar from here on: { key, team, who, n }), hype (0 … 1), cheer (which side's fans are up), ump (the
// umpire's signal).
// After a ball in play the ball is never just back in the roller's hand. 'settle' carries the play's clock on (back0:
// from when the ball starts back): the runners who are out or home clear the field, the fielders go back to their
// places, the ball is thrown in to the roller. Then a replay, or a close-up (the roller taking it, or the next kicker),
// and only then the roll camera. On the third out (retire) nothing goes back: the side jogs off from where it stands.
// The kick is seen out on the roll camera: the swing, the follow-through and the first strides for first (KICK_TAIL
// seconds past the ball being met); the cut to high home comes then, the ball already on its way.
export const KICK_TAIL = 0.7;
// (the wide shot holds at least this long before a close camera cuts in: the reference broadcasts hold the play wide
// for three to ten seconds; the reaction shot before a replay; how fast a replay runs)
export const WIDE_FIRST = 2.5, REACT_SECS = 2.2, REPLAY_SPEED = 0.5;
// A dinger's shots (docs/ANIMATION.md, "Kickball: the dinger"). Once the ball is gone the story is the trot, so it is
// cut up as a director would, never one wide shot held on a fence the ball has already left:
//   the flight, high behind home (the field before the first cut; 1.5 s at least, as ED-2 asks of every shot);
//   the wall: the outfielder back to it, leaping for one just over, out of room for one further, watching one that is
//   way out (the close camera 'fence', its kind from how far over it went);
//   the field again, following the runners (follow: 'runners');
//   the kicker close up rounding a base, celebrating their own way ('trot', the base picked by the seed from those that
//   fit);
//   a reaction: the roller on the strip ('roller'), or the fans ('fans'), by the seed;
//   the field following the kicker on round;
//   home: the kicker across the plate ('home', as any run that matters).
// Every shot holds two seconds at least; a shot that cannot fit is left out, the field holding instead.
function dingerCuts(p, e, star, across) {
  const H = p.hang, me = p.runners.find((r) => r.id === e.who), legs = me?.legs || [], seed = Math.floor(p.end * 977 + H * 131) % 1000;
  const w = p.wall, leapt = w && p.track?.[w.pos]?.acts.some((a) => a.act === 'leap'), how = leapt ? 'leap' : w?.there ? 'wall' : 'gone'; // (what the simulation had the outfielder do: up at the wall, back to it watching, or short of it)
  const fa = Math.max(KICK_TAIL + 1.5, H - 1.1), fence = { cam: 'fence', a: fa, b: Math.max(H + 1.4, fa + 2.5), at: H, how }, end = across ? across.t0 : p.end; // (a low one, out before a wide shot could hold two seconds: the wide shot a moment, then the wall)
  const lo = fence.b + 2, hi = end - 2, REACT = 2.6; // (the first close after the wall can start at lo, the last must end by hi)
  // (the kicker rounding a base: one they touch between, picked by the seed; the reactions, the roller and the fans in
  // an order by the seed, one in the time before the trot and one after it if they fit, the field between each)
  const bases = [1, 2, 3].map((n) => ({ n, t: legs.find((l) => l.b === n)?.t1 })).filter((x) => x.t && x.t - 1.5 >= lo && x.t + 1.5 <= hi);
  const pick = bases.length ? bases[seed % bases.length] : null, trot = pick && { cam: 'trot', a: pick.t - 1.5, b: pick.t + 1.5, at: pick.t, id: e.who, base: pick.n };
  // (the reactions: the roller, the fans and both benches, in an order by the seed, as many as fit; the reference cuts
  // through a trot to whoever is reacting, the wide shot only between)
  const pool = ['roller', 'fans', 'bench', 'benchOther'], kinds = []; for (let k = 0, q = seed; pool.length; k++, q = Math.floor(q / 3) + 7) kinds.push(pool.splice(q % pool.length, 1)[0]);
  const cuts = [fence];
  const react = (a, b, tight = false) => { if (b - a < REACT || !kinds.length) return; const at = tight ? a : a + (b - a - REACT) * ((seed >> 5) % 3 === 0 ? 0 : 0.5); cuts.push({ cam: kinds.shift(), a: at, b: at + REACT, at }); }; // (tight: straight on from the shot before)
  // (back to back where there is room: a reaction straight after another, no wide shot between them)
  const fill = (a, b, tight) => { let at = a; while (b - at >= REACT && kinds.length) { react(at, b, tight); at = cuts.at(-1).b; tight = true; } };
  if (trot) { fill(lo, trot.a, true); cuts.push(trot); fill(trot.b, hi, true); }
  else fill(lo, hi, true);
  cuts.sort((x, y) => x.a - y.a); for (let i = 0; i + 1 < cuts.length; i++) { const gap = cuts[i + 1].a - cuts[i].b; if (gap > 0 && gap < 2) cuts[i].b = cuts[i + 1].a; } // (no sliver of a wide shot between two: the one before held on)
  if (across) cuts.push({ ...across, a: Math.max(across.t0, cuts.at(-1).b + 2), b: across.t1 });
  return cuts.map((c, i) => ({ ...c, follow: i ? 'runners' : undefined }));
}
// a steal: the catcher up out of the crouch and throwing down to the base, seen from the roll camera before the high one
export const STEAL_TAIL = 0.75;
export const PRE_SECS = 7, CARD_SECS = 5, ORDER_SECS = 3.6, TAKE_SECS = 4.5, UP_SECS = 3.2, UP_FIRST = 4.4, UP_QUICK = 2.6, DESK_SECS = 2.6, SETTLE_SECS = [2, 3.2], READY_SECS = 2;
// what a run does to the score: mine, the scoring side's runs with it; other, the other side's
export const liftOf = (mine, other, last) => (mine === other + 1 ? (last ? 'win' : 'lead') : mine === other ? 'tie' : 'add');
const OUT_AT = ['tv.kb.call.out.home', 'tv.kb.call.out.first', 'tv.kb.call.out.second', 'tv.kb.call.out.third'], SAFE_AT = ['tv.kb.call.safe.home', 'tv.kb.call.safe.first', 'tv.kb.call.safe.second', 'tv.kb.call.safe.third'];
const TOOK = [null, null, 'tv.kb.call.double', 'tv.kb.call.triple', 'tv.kb.call.inpark'];
const OUTFIELD = new Set(['LF', 'CF', 'RF']);
// whether a play makes the highlights: a dinger, a double play, a play at the plate, a diving catch
export const isHighlight = (p) => !!p && !p.foul && (p.res === 'dinger' || p.dp || !!p.dive || p.calls.some((c) => c.base === 4));
export function broadcast(m) {
  const T = K(), rng = new RNG((m.seed ^ 0x165667b1) >>> 0), beats = [], clips = [], pace = T.pace || 1;
  const st = { inn: 1, half: 0, kt: 0, count: [0, 0], outs: 0, on: [-1, -1, -1], score: [0, 0], who: 0, slot: 0, rls: [8, 8], arms: [1, 1] };
  const seenUp = new Set(); // (who has come up yet: a first time up has the longer introduction, KB-50)
  let t = 0, call = null, rolls = 0, fresh = true, finale = 0, quick = false, prev = null, newBall = false; // (newBall: the last one went foul: the umpire throws the roller another) // (quick: the next kicker has just been seen close up; prev: the roll before)
  const lastRoll = m.ev.findLast((x) => x.act === 'roll');
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'roll', call, hype: 0.2, cheer: -1, ump: 'set', clock: [rolls, rolls], inn: st.inn, half: st.half, kt: st.kt, count: st.count.slice(), outs: st.outs, on: st.on.slice(), score: st.score.slice(), who: st.who, slot: st.slot, rl: st.rls[1 - st.kt], arm: st.arms[1 - st.kt], ...o };
    beats.push(b); t += dur; call = b.call; return b;
  };
  const cast = { ump: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] }, ads = adReel(rng, add);
  const span = (a, b) => a + rng.next() * (b - a);
  ads(3);
  add('pre', PRE_SECS, { scene: 'card', card: 'pre', call: { key: 'tv.kb.call.shortly' } });
  // (KB-18, KB-51 each side's order one kicker at a time, and where each plays, over the live picture of the sides at
  // practice: the side named in the field at their places taking balls kicked to them, the other kicking them; the one
  // named gets the ball. Not hurried: a few seconds each)
  for (const team of [0, 1]) for (let n = 0; n < 9; n++) add('lineup', ORDER_SECS, { scene: 'field', move: 'practice', team, n, hype: 0.25, ...(n ? {} : { call: { key: 'tv.kb.call.orderOf', team } }) });
  add('take', TAKE_SECS, { scene: 'field', move: 'take', hype: 0.5 });
  const upNext = (e) => { const nx = m.ev.slice(m.ev.indexOf(e) + 1).find((x) => x.act === 'roll'); if (nx) { st.who = nx.who; st.slot = nx.slot; } }; // (whoever kicks next is the one seen waiting)
  const deskAfter = (e) => e.half === 0 && (e.inn - 1) % 3 === 0;
  for (const e of m.ev) {
    if (e.act === 'side') {
      if (beats.at(-1).kind !== 'take') { // the sides change over: an ad (three at the stretch), the desk
        add('swap', 7, { scene: 'field', move: 'swap', outs: 3, hype: 0.3, e: prev?.res === 'play' ? prev : null, call: { key: e.half ? 'tv.kb.call.middle' : 'tv.kb.call.endOf', n: e.half ? e.inn : e.inn - 1 } }); // (e: the play that ended it, for where everyone was)
        ads(e.inn === 7 && e.half === 1 ? 3 : 1);
      }
      Object.assign(st, { inn: e.inn, half: e.half, kt: e.kt, count: [0, 0], outs: 0, on: e.on.slice(), score: e.score.slice() }); upNext(e);
      // (back from the break: the announcers' view only every third time the sides change (after the 3rd, the 6th and the
      // 9th), otherwise straight back to the kicker coming up, so the change of sides' own
      // pictures and the game carry it, KB-21 / A-3)
      if (beats.at(-1).kind === 'ad' && deskAfter(e)) add('desk', DESK_SECS, { scene: 'desk' });
      add('kickerup', 1.6, { ump: 'up', hype: 0.4, call: { key: 'tv.kb.call.kickerUp' } }); fresh = true; continue;
    }
    if (e.act === 'change') { // the manager out to the strip, an ad while the new arm warms up
      upNext(e);
      // a word at the strip (nothing hurried); then, from high home, the relief in from the bullpen, the ball handed to
      // the manager, the roller off to the dugout (their own crowd on its feet for them, at home)
      add('hook', 3, { scene: 'change', phase: 'out', team: e.team, was: e.out, now: e.in, call: { key: 'tv.kb.call.hook', team: e.team, who: e.out } });
      add('relief', 5, { scene: 'field', move: 'relief', team: e.team, was: e.out, now: e.in, hype: e.team === 1 ? 0.8 : 0.3, cheer: e.team === 1 ? 1 : -1, call: { key: 'tv.kb.call.hook', team: e.team, who: e.out } });
      ads(1); st.rls[e.team] = e.in; st.arms[e.team] = 1;
      add('warm', 3, { scene: 'change', phase: 'in', team: e.team, was: e.out, now: e.in, call: { key: 'tv.kb.call.rolling', team: e.team, who: e.in } }); continue;
    }
    st.who = e.who; st.slot = e.slot; st.count = [e.b, e.st];
    if (fresh) { const first = !seenUp.has(`${e.kt}:${e.who}`); seenUp.add(`${e.kt}:${e.who}`); add('up', first ? UP_FIRST : quick ? UP_QUICK : UP_SECS, { e, first, call: { key: 'tv.kb.call.up', team: e.kt, who: e.who, n: e.slot + 1 } }); }
    fresh = !!e.end; quick = false; prev = e;
    let wind = span(T.windMin, T.windMax); const travel = T.rollSecs * [1.3, 1, 0.75][e.pace ?? e.speed], ft = 1 - e.kt, p = e.play;
    const tense = 0.25 + (e.on[1] >= 0 || e.on[2] >= 0 ? 0.15 : 0) + (e.st === 2 ? 0.1 : 0) + (e.inn >= 8 ? 0.1 : 0), t0 = t;
    // (KB-47 in the wait before the roll, the director on the kicker or the roller close for a stretch of it, as the
    // reference cuts between pitches: about one roll in two that follows a call, the wait long enough to come back to the
    // roll camera 1.2 s before the approach. Only the camera: the roll's own time is the same)
    // (it spans the end of the call before it, after the umpire's word, and the wait: the catcher's throw back, the
    // kicker out of the box and in again, the roller taking it and looking in)
    // (the roller takes a moment longer over it when the director is close (up to 1.6 s more of the wait, the live game
    // going on: rocking, looking in), so the close-up holds two seconds and the roll camera is back 1.1 s before the approach)
    const pc = beats.at(-1), inCall = pc?.kind === 'call' && !pc.e?.end && !pc.seen ? pc.dur - 0.9 : 0, go = inCall > 0.4 && !newBall && rng.chance(0.55), who = rng.chance(0.5) ? 'kicker' : 'roller';
    if (go) { const A0 = Math.min([1.1, 0.9, 0.72][e.speed] ?? 1, wind - 0.2); wind += Math.min(1.6, Math.max(0, 2.2 - inCall - Math.max(0, wind - A0 - 1.1))); }
    const A1 = Math.min([1.1, 0.9, 0.72][e.speed] ?? 1, wind - 0.2), inRoll = Math.max(0, wind - A1 - 1.1), cw = go && inRoll >= 0.3 ? { a: 0, b: inRoll, who } : null;
    if (go) pc.closeAt = { a: 0.9, b: pc.dur, who };
    const tail = e.res === 'play' || e.res.startsWith('foul') ? KICK_TAIL : e.steal ? STEAL_TAIL : 0, rb = add('roll', wind + travel + tail, { e, wind, travel, tail, newBall, hype: tense, closeAt: cw || null }); rolls++; finale = t0; newBall = false;
    const after = () => { st.count = [e.after.b, e.after.st]; st.outs = e.after.outs; st.on = e.after.on.slice(); st.score = e.after.score.slice(); st.arms[ft] = e.arm; };
    if (e.dash) { // a runner off with the roll, or a roll by the catcher: out to the high camera for it, and the ball back
      const d = e.dash, total = d.end + 0.6, retire = e.after.outs >= 3 || e === lastRoll, back = d.back.at(-1).t1, secs = retire ? 1.5 : clamp(back + 0.35, ...SETTLE_SECS);
      const said = e.wild ? { key: 'tv.kb.call.wildRoll' } : e.steal.safe ? { key: 'tv.kb.call.steal', team: e.kt, who: e.steal.id, n: ['', '', 'second', 'third'][e.steal.from + 1] } : { key: 'tv.kb.call.caughtStealing', team: e.kt, who: e.steal.id };
      const view = { scene: 'field', e, p: d, hype: 0.7, cheer: e.wild || e.steal.safe ? e.kt : ft, lifts: {}, win: null };
      add('dash', Math.max(2, total), { ...view, pt: [0, Math.max(2, total)], call: said });
      after();
      add('settle', secs, { ...view, pt: [Math.max(2, total), Math.max(2, total) + secs], back0: retire ? null : Math.max(2, total), retire, call: said, hype: 0.4 });
      if (!retire) add('ready', READY_SECS, { scene: 'close', cam: back > secs - 0.2 ? 'getball' : 'nextup', e, p: d, from: d.back.at(-1).from, next: { slot: e.slot, who: e.who }, hype: 0.3 });
      continue;
    }
    if (e.res !== 'play') {
      after();
      const k = e.end === 'k', said = e.end === 'walk' ? { key: 'tv.kb.call.walk', team: e.kt, who: e.who } : k ? { key: 'tv.kb.call.k', team: e.kt, who: e.who }
        : e.res === 'ball' ? { key: 'tv.kb.call.ball' } : e.res === 'foul' ? { key: 'tv.kb.call.foul' } : e.res === 'foulout' ? { key: 'tv.kb.call.foulout', team: e.kt, who: e.who } : { key: 'tv.kb.call.strike' };
      const foul = e.res.startsWith('foul');
      // (KB-48 a foul cut to live: off the roll camera as it leaves the foot to high home to follow where it went (a ball
      // boy has it, or a fielder under it), then back for the call and the new ball)
      if (foul) { add('foulball', 2.2, { scene: 'field', move: 'foul', off: KICK_TAIL, e, hype: e.end ? 0.7 : 0.3, cheer: e.end ? ft : -1 }); newBall = true; }
      add('call', k ? 2.6 : e.res === 'ball' ? 1.5 : foul ? 2 : 1.9, { e, call: said, seen: foul, since: KICK_TAIL + 2.2, ump: e.res === 'ball' ? (e.end ? 'ball4' : 'ball') : e.res.startsWith('foul') ? (e.end ? 'out' : 'foul') : k ? 'punch' : 'strike', hype: k || e.end === 'out' ? 0.7 : tense, cheer: k || e.end === 'out' ? ft : -1, count: k || e.end ? [e.b + (e.res === 'ball' ? 1 : 0), Math.min(3, e.st + (e.res === 'ball' ? 0 : 1))] : st.count.slice() });
      if (e.end === 'walk') add('walk', 2.8, { scene: 'field', move: 'walk', e, on: e.on.slice(), hype: 0.4, cheer: e.kt });
      // a foul leaves the picture: out to high home to see where it went (a ball boy has it, or a fielder under it), and the umpire throws the roller a new one
      // struck out: back to the dugout, seen from high home (the third out is the change of sides)
      if (k && e.after.outs < 3) add('kback', 2.4, { scene: 'field', move: 'kback', e, hype: 0.4, cheer: ft });
      continue;
    }
    // a ball in play: high behind home, cutting to a close camera for the moment of it (two a play at most)
    const plate = p.calls.find((c) => c.base === 4), last = p.calls.filter((c) => c.how !== 'caught').at(-1), total = p.end + 0.6;
    const retire = e.after.outs >= 3, walkoff = e === lastRoll && e.half === 1 && e.after.score[1] > e.after.score[0];
    // the runs, in the order they cross: what each does to the score; and the one to watch: the one that wins it or takes
    // the lead (a dinger: the kicker, last round), else the one that ties it, else the last
    const scorers = p.runners.filter((r) => r.end === 4).sort((a, b) => a.home - b.home), lifts = {};
    scorers.forEach((r, n) => { lifts[r.id] = liftOf(e.score[e.kt] + n + 1, e.score[ft], walkoff); });
    const star = p.res === 'dinger' ? scorers.at(-1) : scorers.find((r) => lifts[r.id] === 'win' || lifts[r.id] === 'lead') || scorers.find((r) => lifts[r.id] === 'tie') || scorers.at(-1);
    const starHow = star && homeHow(p, star), open = starHow === 'trot' || starHow === 'clear', lift = scorers.some((r) => lifts[r.id] === 'win') ? 'win' : star ? lifts[star.id] : null;
    // the winning run: the bench comes out for it, at once if nothing can stop it (no throw to the plate), else once it is called
    const win = walkoff && star ? { id: star.id, sure: open, t: star.home } : null;
    // the close cameras the play could have, best first: the fence for a dinger, a play at the plate, the run that
    // matters across the plate, a catch in the outfield, any other run across, the last close call at a base
    const across = star && open ? { cam: 'home', t0: star.home - 1.4, t1: star.home + (win ? 4.4 : lift === 'add' ? 1.2 : 1.6), at: star.home, id: star.id } : null, cands = []; // (across and a step or two on: not the plate left empty)
    if (p.res === 'dinger') cands.push({ cam: 'fence', t0: p.hang - 1, t1: p.hang + 1.3, at: p.hang });
    else if (plate && !p.dp) cands.push({ cam: 'base', t0: plate.t - 1, t1: plate.t + (win ? 4 : 1.3), at: plate.t, c: plate });
    if (across && lift !== 'add') cands.push(across);
    if (p.robbed) cands.push({ cam: 'fence', how: 'rob', t0: p.hang - 1.1, t1: p.hang + 1.6, at: p.hang }); // (a dinger taken back at the wall: the leap, the glove over the top, the ball in it)
    else if (p.res === 'caught' && OUTFIELD.has(p.by)) cands.push({ cam: 'catch', t0: p.hang - 0.9, t1: p.hang + 1.1, at: p.hang });
    if (across && lift === 'add') cands.push(across);
    // (not on a double play: the turn is the play, held wide from the ball fielded to the throw on to first, as a
    // director holds it; the close at the bag comes in its replay)
    if (last && last !== plate && !p.dp) cands.push({ cam: 'base', t0: last.t - 0.9, t1: last.t + 1.2, at: last.t, c: last });
    // each holds two seconds at least, and no cut comes within two seconds of another (or of the kick): one that cannot
    // be on air before its moment is left out
    const wins = p.res === 'dinger' ? dingerCuts(p, e, star, across) : [], near = (a, b, but) => wins.find((x) => x !== but && a < x.b + 2 && b > x.a - 2);
    if (p.res !== 'dinger') for (const w of cands) {
      if (wins.length === 2) break;
      let a = Math.max(KICK_TAIL + WIDE_FIRST, w.t0), hit = near(a, Math.max(a + 2, w.t1));
      if (hit && hit.b + 2 <= w.at - 0.4) { a = hit.b + 2; hit = near(a, Math.max(a + 2, w.t1), hit); }
      if (!hit && w.at >= a + 0.4) wins.push({ ...w, a, b: Math.max(a + 2, w.t1) });
    }
    wins.sort((x, y) => x.a - y.a);
    // (after the last close, nothing more to see: no call to come and no run to cross. The director stays on it a moment
    // and goes to the reactions, never back out to a wide shot of a play that is over)
    const lastW = wins.at(-1), more = lastW && (p.calls.some((c) => c.t > lastW.at + 0.4) || scorers.some((r) => r.home > lastW.at + 0.4));
    if (lastW && !more) lastW.b = Math.max(lastW.b, Math.min(total, lastW.at + 1.6));
    else if (wins.length && total - wins.at(-1).b < 1.2) wins.at(-1).b = Math.max(total, wins.at(-1).b); // (too little left to go back out for)
    if (win && ['home', 'base'].includes(wins.at(-1)?.cam)) wins.at(-1).b = Math.max(wins.at(-1).b, win.t + 3.5); // (the game is won: stay on the plate, the bench on its way)
    const over = lastW && !more && p.res !== 'dinger' && !win ? lastW.b : Math.max(total, wins.at(-1)?.b ?? 0, win ? win.t + 3.5 : 0);
    const side = p.th < -15 ? 'tv.kb.call.hit.left' : p.th > 15 ? 'tv.kb.call.hit.right' : 'tv.kb.call.hit.centre', big = p.res === 'dinger' || p.runs > 0;
    const first = { key: p.kind === 'bunt' ? 'tv.kb.call.bunt' : side, team: e.kt, who: e.who };
    const lead = p.runners.find((r) => r.end === 4), fielder = { team: ft, who: p.by === 'R' ? e.rl : slotOf(m.teams[ft], p.by) };
    const said = p.res === 'dinger' ? { key: 'tv.kb.call.dinger', team: e.kt, who: e.who, n: p.runs } : p.res === 'gr2' ? { key: 'tv.kb.call.gr2' }
      : p.dp ? { key: 'tv.kb.call.dp' } : p.sac ? { key: 'tv.kb.call.sac', team: e.kt, who: lead?.id ?? e.who }
      : p.jar && lead ? { key: 'tv.kb.call.jar', team: e.kt, who: p.calls.find((c) => c.how === 'jar').id }
      : p.runners.some((r) => r.out?.how === 'doubled') ? { key: 'tv.kb.call.doubled', team: e.kt, who: p.runners.find((r) => r.out?.how === 'doubled').id }
      : p.res === 'caught' ? { key: p.dive ? 'tv.kb.call.dive' : 'tv.kb.call.caught', ...fielder } : p.err && p.took ? { key: 'tv.kb.call.error', team: e.kt, who: e.who }
      : !p.took ? { key: OUT_AT[(last?.base ?? 1) % 4] } : p.runs ? { key: 'tv.kb.call.scores', team: e.kt, n: p.runs } : TOOK[p.took] ? { key: TOOK[p.took], team: e.kt, who: e.who }
      : last ? { key: (last.safe ? SAFE_AT : OUT_AT)[last.base % 4] } : first;
    const hype = p.res === 'dinger' || (lift && lift !== 'add') ? 1 : big ? 0.85 : 0.6, cheer = p.took || p.runs ? e.kt : ft;
    const shot = (kind, scene, a, b, o = {}) => add(kind, b - a, { scene, e, pt: [a, b], hype, cheer, lifts, win, ...o });
    let cur = KICK_TAIL; const seen = () => cur > KICK_TAIL;
    for (const w of wins) { if (w.a > cur + 0.05) shot('play', 'field', cur, w.a, { call: seen() ? said : first, follow: w.follow }); shot('play', 'close', w.a, w.b, { cam: w.cam, c: w.c, id: w.id, base: w.base, how: w.how, call: seen() ? said : first, said, at: w.at }); cur = w.b; }
    if (cur < over) shot('play', 'field', cur, over, { call: seen() ? said : first, said, follow: p.res === 'dinger' ? 'runners' : undefined });
    after();
    // then the field clears and the ball goes back (not on the third out, nor when the game is won)
    const again = !walkoff && (p.res === 'dinger' || p.dp || plate || p.took >= 2 || p.star);
    // (the director going to the roller to take the throw back: off the field while it is still in the air, so it comes in
    // to them on the live clock, KB-49; else the field until it is back)
    const back = p.back.length ? p.back.at(-1).t1 : 0, getIt = !again && !retire && !walkoff && back > 0.9 && beats.at(-1).dur >= 2 && rng.chance(0.4), secs = retire ? 1.5 : getIt ? 0 : clamp(back + 0.35, ...SETTLE_SECS);
    if (!walkoff && !getIt) shot('settle', 'field', over, over + secs, { back0: retire ? null : over, retire, call: said, hype: big ? 0.9 : 0.4 }); // (not when the director has gone straight to the roller for the throw back)
    // (KB-49 the dead time after the play is the live game going on: every shot in it is given the play's clock where it
    // starts (w0), so a camera on the bench, a replay or the roller taking the ball back sees the game as it is then)
    let wNow = walkoff ? over : over + secs; const liveAdd = (kind, dur, o) => { const b = add(kind, dur, { ...o, w0: wNow }); wNow += dur; return b; };
    if (isHighlight(p)) clips.push({ t0: t0 + wind - 0.4, t1: t, team: e.kt });
    if (p.res === 'dinger' && !walkoff) liveAdd('dugout', 2.6, { scene: 'dugout', e, team: e.kt, hype: 1, cheer: e.kt }); // (the kicker in to the bench and the hands out for them)
    // Again, cut up: the kick (the roll camera), the ball fielded (another camera), and the base it was run to if there
    // was a call there. For a dinger, a double play, a play at the plate, an extra-base hit, a catch only a dive could
    // reach. (Not the run that wins it: that stays on the plate and the bench round it, until the result.)
    // (the reaction first, as a director cuts it: the bench of the side the play went for, up off it, before the replay;
    // a dinger has had its own, through the trot)
    if (again && p.res !== 'dinger') { const went = p.took || p.runs ? e.kt : ft; liveAdd('dugout', REACT_SECS, { scene: 'dugout', e, team: went, hype: 0.9, cheer: went }); }
    // (the replay: other cameras than the live one, slowed (REPLAY_SPEED: half speed, a dinger's flight a little
    // quicker), the stinger over the cut in and out. Two angles, three where there was a call at a bag or the plate:
    // the kick from the roll camera, the play from the field's replay camera, the bag close up)
    if (again) {
      const c = plate || p.calls.findLast((x) => x.how !== 'caught' && x.how !== 'doubled'), view = { e, replay: true, hype: 0.6, lifts, win }, S = REPLAY_SPEED;
      liveAdd('replay', 1.5 / S, { scene: 'roll', src: rb, from: rb.dur - 1.5, span: 1.5, ...view });
      if (p.res === 'dinger') { const a = 0.3, z = Math.min(5.2, p.hang - 0.3); // (to the ball going out: not on across empty wall after it)
        liveAdd('replay', (z - a) / 0.65, { scene: 'field', pt: [a, z], angle: Math.floor(p.end * 31 + p.hang * 7) % 3, ...view }); } // (one of three angles, the field cam's own)
      else { const a = Math.max(0.3, p.tf - 1.3); liveAdd('replay', 2.2 / S, { scene: 'field', pt: [a, a + 2.2], ...view }); }
      if (c) liveAdd('replay', 2.6 / S, { scene: 'close', cam: 'base', c, pt: [c.t - 1.1, c.t + 1.5], at: c.t, ...view });
    }
    // or a close-up while it gets there: the roller taking the ball back (always, when it is still in the air), or the
    // next kicker on their way up
    if (!again && !retire && !walkoff) {
      // (by the live game: the roller taking the ball only while it is still on its way back to them, KB-49)
      const slot = (e.slot + 1) % 9, still = p.back.length && back - (wNow - over) > 0.3, cam = still ? 'getball' : 'nextup';
      liveAdd('ready', READY_SECS, { scene: 'close', cam, e, from: p.back.at(-1)?.from ?? null, next: { slot, who: slot === 8 ? st.rls[e.kt] : slot }, hype: 0.3, inAt: back - (wNow - over) }); quick = cam === 'nextup';
    }
    if (p.res === 'dinger' && !walkoff) liveAdd('desk', DESK_SECS, { scene: 'desk', hype: 0.8 });
  }
  const end = t;
  wrapUp(add, beats, pace, m.winner, { key: 'tv.kb.call.wins', team: m.winner }, 1);
  return aired(beats, t, Math.min(finale, end), pace, m, cast, clips);
}
// the highlights of a broadcast: each a clip [t0, t1], from the roll through the call
export const highlights = (bc) => bc.clips;
