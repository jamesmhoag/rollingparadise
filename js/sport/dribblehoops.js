// DribbleHoops: the Sports Book's basketball, played out for its TV. Pure logic, no DOM (docs/DRIBBLEHOOPS.md).
//
// Five a side with five on the bench, four periods. The heart of it is Globall's faceoff: the player with the ball
// against whoever marks them, both picking at once. The carrier: run, juke, pass, shoot, or call a play. The marker:
// steal, chase, block. Steal beats run (stripped), chase beats juke (stayed with), block beats pass (tipped, always)
// and spoils the shot (a marked one); a run past raised hands gets all the way by.
//   Everyone has a place on the court (feet: 94 by 50, x along it, y across, the camera's side at y 0) and moves by
//   their speed, so who gets where first (a defender to the carrier, a screen to the marker, a helper to the rim, the
//   defence back on a break) is decided by where they stood. A shot goes in by its range and how clean the look is
//   (open: nobody within 6; covered; marked: a defender set within 3).
//   The offence calls plays to work someone open (reset, screen, give and go, loop, triangle); the defence picks where
//   to pick the ball up (full court, half court, or sat back at the arc); a miss is fought for under the basket; a foul
//   is free throws; a coach sits a tired player or one in foul trouble, and near the end of a half calls a timeout and
//   draws up an inbounds play.
// simulate() plays a match from a seed; script() is the match a bet watches; broadcast() lays a match out as timed
// beats for the screen.
import { HOOPS, PLAYS } from '../content/hoopteams.js';
import { TUNING } from '../content/tuning.js';
import { ANIMALS } from '../content/packers.js';
import { clamp, RNG } from '../util.js';
import { adReel, teamBets, signOff } from './teamgame.js';
import { CALIBRATION } from '../content/calibration.js';
import * as BALL from './ball.js';

const H = () => TUNING.dribblehoops;
export const LEN = 94, WID = 50, RIM = 5.25, ARC = 23.75, CORNER = 22, PAINT_W = 16, PAINT_L = 19, FT_LINE = 13.75;
export const CARRIER = ['run', 'juke', 'pass', 'shoot', 'play'], MARKER = ['steal', 'chase', 'block'];
// what beats what: the marker's pick that stops each of the carrier's
export const BEATS = { run: 'steal', juke: 'chase', pass: 'block', shoot: 'block' };
export const LOOKS = ['open', 'covered', 'marked'], KINDS = ['dunk', 'layup', 'close', 'mid', 'three', 'deep'];
export const PICKUPS = ['full', 'half', 'sit'];
// where each position stands in the set: [feet out from the basket toward halfway, feet across from the middle]
export const SET = [[25.5, 0], [15, 19], [14, -20], [13, -9], [3, 7]];
// … against a full-court press, as the ball comes in: [feet up from their own baseline, across]. The small forward
// waits at halfway, where the press has nobody.
const BREAK = [[13, -3], [26, 16], [50, -10], [8, 6], [78, 4]];
// the 2-3 zone: the guards at the top, the forwards on the baseline, the centre in the middle
const ZONE = [[18, 9], [18, -9], [6, -14], [6, 14], [5, 0]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const toward = (a, b, d) => { const l = dist(a, b); return l <= d || l < 1e-6 ? b.slice() : [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
const segDist = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], u = clamp(((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(p[0] - a[0] - vx * u, p[1] - a[1] - vy * u); };
const inCourt = (p) => [clamp(p[0], 1, LEN - 1), clamp(p[1], 1, WID - 1)];
// the referee's lane: just off the near sideline (and, for a job at an end, just behind that baseline)
export const REF_Y = -1.5, REF_OUT = 1.5;
// … and where he stands for free throws: just behind the baseline beside the basket, on our side of it
export const ftSpot = (team, q) => [hoopOf(team, q)[0] > LEN / 2 ? LEN + REF_OUT : -REF_OUT, WID / 2 - 7];
// the way a side attacks in a period (+1: toward x 94), the basket it attacks, and a place given from that basket
export const dirOf = (team, q) => ((team === 0) === (q <= 2) ? 1 : -1);
export const hoopOf = (team, q) => [dirOf(team, q) > 0 ? LEN - RIM : RIM, WID / 2];
export const spotAt = (team, q, out, across) => { const d = dirOf(team, q); return [hoopOf(team, q)[0] - d * out, WID / 2 + across * d]; };
const upAt = (team, q, up, across) => { const d = dirOf(team, q); return [d > 0 ? up : LEN - up, WID / 2 + across * d]; };
// DF-2: a place's range from the basket being attacked
export function rangeOf(p, team, q) {
  const hp = hoopOf(team, q), d = dist(p, hp), base = dirOf(team, q) > 0 ? LEN - p[0] : p[0], side = Math.abs(p[1] - WID / 2);
  if (d > 40) return 'heave';
  if (d <= 4.5) return 'rim';
  if (d >= 28) return 'deep';
  if (d >= ARC || (side >= CORNER && base <= 14)) return 'three';
  return (side <= PAINT_W / 2 && base <= PAINT_L) || d <= 9 ? 'close' : 'mid';
}
export const strengthOf = (p) => clamp((p - 0.5) * 2, -1, 1);
export const playerOf = (teamIx, id) => HOOPS[teamIx % HOOPS.length].squad[id];
// DR-14: who can dunk: the hops or the height
export const canDunk = (p) => p.hops + (p.ft - 6) * 0.5 >= H().dunkNeed;

// One match from a seed. s: both teams' strengths; teams: their indexes in HOOPS (the second is at home).
// → { ev, score, lines (points by period), winner, periods, players (each side's ten: pts, pf, secs) }.
// Each event: { act, q (the period), t (seconds into it at its start), dt (how long it ran on the game clock), still
// (seconds it takes with the clock stopped), sc (the shot clock at its start), off (the side with the ball), c, mk
// (the carrier's and the marker's places in their fives at its start), pos (where all ten stand at its end: side 0's
// five then side 1's, x then y), on (both fives, by squad number), score (after it) }, and by act:
//   'tip' (win); 'inb' (kind 'base' | 'side' | 'play', who, to, res 'ok' | 'cut' | 'tip', by; for a play: tgt, cov);
//   'adv' (who: the carrier takes ground; brk on a break; step: back behind the arc); 'face' (who, by, pick, def, res
//   'strip' | 'gain' | 'by' | 'dodge' | 'stay' | 'foul'); 'pass' (who, to, res 'ok' | 'cut' | 'tip', by, len, pick, def);
//   'shot' (who, kind, look, pts, res 'make' | 'miss' | 'block' | 'foul' | 'and1' | 'charge', by, land, brk, buzzer,
//   juke, step, sp, dp, pick, def, play); 'reb' (team, slot, offb); 'loose' (at, team, slot, oob); 'foul' (team, slot,
//   kind, shots, pf, tf, out); 'ft' (team, who, n, of, made); 'viol' (kind 'shot' | 'eight'); 'play' (play, who,
//   early); 'screen' (scr, res 'take' | 'stay'); 'cut' (who, free); 'to' (team); 'sub' (team, slot, was, now, why);
//   'period' and 'end'.
export function simulate(seed, s = [0, 0], teams = [0, 1], lite = false) {
  const T = H(), rng = new RNG(seed), ev = [];
  const TM = teams.map((i) => HOOPS[i % HOOPS.length]), on = [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4]];
  const S = TM.map((tm) => tm.squad.map(() => ({ wind: 1, pf: 0, pts: 0, secs: 0 })));
  const pos = [0, 1].map((k) => [0, 1, 2, 3, 4].map((i) => [LEN / 2 + (k ? 7 : -7), 15 + i * 5]));
  const score = [0, 0], lines = [[], []], tos = [T.timeouts, T.timeouts], go = [[], []];
  let tf = [0, 0], q = 1, t = 0, len = T.periodMins * 60, now = 0, P = null, arrow = 0, held = 0, heldC = 0;
  // DB-10, DB-35: the referee has a place on the floor like everyone else and jogs from one to the next at his own top
  // speed, never faster: down the near sideline with the ball, or to a job (the ball after a basket, the line for free
  // throws), and play waits for him. frozen: the clock stopped after a basket in the last two minutes (DR-33)
  let ref = [LEN / 2, REF_Y], refGo = null, frozen = false;
  const span = (a, b) => a + rng.next() * (b - a), ALL = [0, 1].flatMap((tm) => [0, 1, 2, 3, 4].map((i) => [tm, i]));
  const pl = (k, i) => TM[k].squad[on[k][i]], ps = (k, i) => S[k][on[k][i]];
  const tired = (k, i) => clamp((T.tiredAt - ps(k, i).wind) / T.tiredAt, 0, 1);
  const vel = (k, i) => (T.speed + T.speedSpan * pl(k, i).spd) * (1 - T.tiredSlow * tired(k, i));
  // AD-2 how far out a dunker leaves the floor: by their hops, and how fast they are coming (a break at full tilt: from up
  // to the free-throw line); and where they pick it up, two steps before that. The run stops there, and the dunk is taken
  // from there, so the further out it is the further they fly.
  const runIn = (k, i, brk) => Math.min(vel(k, i) * T.sprint, vel(k, i) * T.dribble * (brk ? T.breakPush : 1)); // (a break pushed as hard as they can sprint, never harder)
  const takeoff = (k, i, brk) => clamp(T.takeoffBase + T.takeoffHops * pl(k, i).hops + T.takeoffSpeed * Math.max(0, runIn(k, i, brk) - 14), T.takeoffBase, T.takeoffMax);
  const gatherAt = (k, i, brk) => (canDunk(pl(k, i)) ? takeoff(k, i, brk) + T.gatherFt : 3);
  const left = () => len - t, hoop = (k) => hoopOf(k, q), spot = (k, a, b) => spotAt(k, q, a, b), up = (k, a, b) => upAt(k, q, a, b);
  const isBack = (k, p) => (dirOf(k, q) > 0 ? p[0] : LEN - p[0]) < LEN / 2;
  const zone = (d) => TM[d].def === 'zone';
  const snap = () => { const out = []; for (const k of [0, 1]) for (const p of pos[k]) out.push(Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10); return out; };
  // (hold: the seconds a marked carrier sized it up before this, counted into the event)
  const push = (act, o = {}) => { const e = { act, q, t: t - heldC, n0: now - held, dt: 0, rt: 0, hold: held, sc: P ? P.sc + heldC : 0, off: P ? P.off : -1, c: P ? P.c : -1, mk: P ? P.mk : -1, dead: !!P?.dead, ...o }; held = 0; heldC = 0; ev.push(e); return e; };
  // (dt: the seconds of the game clock it ran; rt: the seconds it took, as it is seen)
  const fin = (e, _dt = 0, still = 0) => { e.dt = Math.max(0, t - e.t); e.rt = Math.max(0, now - e.n0); if (still) e.still = still; if (!lite) { e.pos = snap(); e.on = [on[0].slice(), on[1].slice()]; e.ref = [Math.round(ref[0] * 100) / 100, Math.round(ref[1] * 100) / 100]; } e.score = score.slice(); e.off1 = P ? P.off : -1; e.c1 = P ? P.c : -1; return e; };
  const points = (k, i, n) => { score[k] += n; ps(k, i).pts += n; lines[k][q - 1] = (lines[k][q - 1] || 0) + n; };

  // ---- time, wind, and everyone moving ----
  // Everyone moves in real seconds; the game clock runs faster than that, and faster still once the ball is over
  // halfway and the offence is set (the tuner's two clock speeds): the run back is seen as it is, and the minutes go
  // in the half court.
  const rate = () => (P && !P.back && !P.brk ? T.clockSet : T.clockRun);
  const spend = (real) => {
    const dt = frozen ? 0 : real * rate(); t += dt; now += real; refStep(real); if (P && !P.wait) { P.sc -= dt; if (P.back) P.back8 += dt; }
    for (const k of [0, 1]) {
      const hard = P && k !== P.off && P.press ? T.pressCost : P && P.brk ? 1.4 : 1;
      TM[k].squad.forEach((p, id) => { const st = S[k][id]; if (on[k].includes(id)) { st.wind = Math.max(0, st.wind - (dt * hard) / (60 * T.windMins * (0.6 + 0.8 * p.stam))); st.secs += dt; } else st.wind = Math.min(1, st.wind + dt / (60 * T.restMins)); });
    }
  };
  // the referee: where he is going (his job, or level with the ball down the near sideline), along the lanes off the
  // court (a job behind a baseline is reached along the sideline to the corner and up the baseline, and left the same
  // way, so he is never in the way of a rebound); at his top speed and no faster
  const refFollow = () => { const bx = P ? pos[P.off][P.c][0] : ref[0]; return [clamp(bx * 0.8 + (LEN / 2) * 0.2, 5, LEN - 5), REF_Y]; };
  const behind = (p) => p[0] < 0 || p[0] > LEN;
  const refStep = (real) => {
    const goal = refGo || refFollow(); let dd = T.refSpeed * real;
    for (let n = 0; n < 3 && dd > 1e-9; n++) {
      let tg = goal;
      if (behind(ref) && !behind(goal) && goal[1] < 0 && Math.abs(ref[1] - goal[1]) > 0.05) tg = [ref[0], goal[1]]; // (out along the baseline to the corner first)
      else if (behind(goal) && ref[1] < 0 && !behind(ref) && Math.abs(ref[0] - goal[0]) > 0.05) tg = [goal[0], ref[1]]; // (along the sideline to the corner first)
      const l = dist(ref, tg); if (l <= dd) { ref = tg.slice(); dd -= l; } else { ref = toward(ref, tg, dd); dd = 0; }
    }
  };
  // play waits while the referee jogs to his job (and while `also` is not yet so): the seconds it took
  const walkRef = (also = () => true) => { let n = 0; while ((dist(ref, refGo) > 0.05 || !also()) && n++ < 80) advance(0.2); return n * 0.2; };
  // where a player without the ball is going: their spot in the set (or against the press), a step away from a
  // defender who has lost them
  const offSpot = (i) => {
    const k = P.off; if (P.press && P.back) return up(k, BREAK[i][0], BREAK[i][1]);
    const sp = SET[i], w = P.wob[i], at = spot(k, sp[0] + w[0], sp[1] * (P.flip[i] ? -1 : 1) + w[1]), dj = P.man.indexOf(i);
    // (lost by their defender: a shooter steps away into the space; the small forward cuts for the basket)
    if (dj >= 0 && P.lost[dj] > now) return i === 2 && !P.back ? toward(hoop(k), at, 4) : inCourt(toward(at, pos[1 - k][dj], -4));
    // the carrier has picked up their dribble: the two nearest come to the ball to be passed to
    if (P.dead && i !== P.c) { const mine = dist(pos[k][i], pos[k][P.c]), nearer = pos[k].filter((p, x) => x !== P.c && x !== i && dist(p, pos[k][P.c]) < mine).length; if (nearer < 2 && mine > 11) return toward(at, pos[k][P.c], 6); }
    return at;
  };
  // … and a defender: on the ball, two and a half feet off it toward the basket; off it, sagged off their own player
  // toward the basket and the ball (or their place in the zone, shifted to the ball); no further out than the
  // pick-up point; one who has lost their player stands and watches
  const defSpot = (j) => {
    const k = P.off, d = 1 - k, hp = hoop(k), ball = pos[k][P.c];
    if (P.lost[j] > now) return null;
    let tg;
    if (j === P.mk) tg = toward(ball, hp, 2.5);
    else if (P.press && P.back && j === 1) tg = toward(ball, pos[d][j], 3); // (the trap)
    else if (P.press && P.back && j === 3) tg = spot(k, 30, 0); // (the one left back, above their own arc)
    else if (zone(d) && !(P.press && P.back)) { const z = spot(k, ZONE[j][0], ZONE[j][1]); tg = toward([z[0], z[1] + (ball[1] - WID / 2) * 0.4], ball, 1.5); }
    else { const a = pos[k][P.man[j]], sag = (P.press && P.back) || dist(a, hp) < 10 ? 2 : dist(a, ball) > T.denyReach ? 5.5 : 2.6; tg = toward(toward(a, hp, sag), ball, sag > 5 ? 2.5 : 0.4); } // (tight a pass away, sagged off on the far side)
    const far = P.pick === 'sit' ? ARC + 6 : P.pick === 'half' || !P.press ? 43 : 0;
    return far && dist(tg, hp) > far ? toward(hp, tg, far) : tg;
  };
  // (everyone picks where to go from where everyone stands now, then all move: neither side sees the other's step first)
  const moveAll = (dt) => {
    const to = [0, 1].map((k) => [0, 1, 2, 3, 4].map((i) => (P && k === P.off && i === P.c && !go[k][i] ? null : go[k][i] || (!P ? null : k === P.off ? offSpot(i) : defSpot(i)))));
    for (const k of [0, 1]) for (let i = 0; i < 5; i++) if (to[k][i]) pos[k][i] = toward(pos[k][i], inCourt(to[k][i]), vel(k, i) * dt);
  };
  const advance = (dt) => { moveAll(dt); spend(dt); };
  const clearGo = () => { go[0] = []; go[1] = []; };

  // ---- a possession ----
  const fresh = (k, c, live) => ({ off: k, c, mk: -1, sc: T.shotClock, back: isBack(k, pos[k][c]), back8: 0, pick: 'half', press: false, man: [0, 1, 2, 3, 4], lost: [0, 0, 0, 0, 0], beat: [0, 0, 0, 0, 0],
    wob: SET.map(() => [span(-2, 2), span(-2, 2)]), flip: [], dead: false, plays: 0, play: null, tri: 0, brk: false, live, born: now, isNew: true, came: false, moment: 0, drive: false, hot: null, putback: false, mis: false, moved: 0, passed: -9 });
  // DR-22, DR-23: where the defence picks the ball up, by the team's habit, the score, the clock and its wind
  const pickUp = (d, dead) => {
    // (full court is a risk a side takes only when it is behind late, and only from a dead ball)
    if (dead && q >= 4 && left() <= T.pressWindow && score[d] < score[1 - d] && rng.chance(T.pressLate)) return 'full';
    const habit = TM[d].press; return rng.chance(T.habit) ? habit : habit === 'half' ? 'sit' : 'half';
  };
  // how clean a player's look is: the nearest defender (one who has lost them counts as a step further off)
  const lookOf = (i) => {
    const k = P.off, d = 1 - k, p = pos[k][i]; let m = 99, by = -1;
    for (let j = 0; j < 5; j++) { const dd = dist(pos[d][j], p) + (P.lost[j] > now || P.beat[j] > now ? 3 : 0); if (dd < m) { m = dd; by = j; } }
    return { look: m < 3.2 ? 'marked' : m < 6 ? 'covered' : 'open', by: m < 6 ? by : -1 };
  };
  const TABLE = { dunk: [T.dunkOpen, T.dunkCov, T.dunkMark], layup: [T.layOpen, T.layCov, T.layMark], close: [T.closeOpen, T.closeCov, T.closeMark], mid: [T.midOpen, T.midCov, T.midMark], three: [T.threeOpen, T.threeCov, T.threeMark], deep: [T.deepOpen, T.deepCov, T.deepMark] };
  const kindAt = (k, i, look, p = pos[k][i]) => { const rg = rangeOf(p, k, q); return rg === 'rim' ? (canDunk(pl(k, i)) && look !== 'marked' ? 'dunk' : 'layup') : rg === 'heave' ? 'deep' : rg; };
  // DR-12: how often a shot goes in
  const pMake = (k, i, kind, look, juke = false) => {
    const p = pl(k, i), skill = kind === 'three' || kind === 'deep' ? p.three : kind === 'mid' ? p.mid : p.close, soft = kind === 'dunk' || kind === 'layup' ? 0.4 : 1;
    // DR-46: a set defence contests harder: with time on the shot clock the hand is there sooner and higher, and it costs
    // a long shot most (a deep one more than a three)
    const set = P ? clamp((Math.min(P.sc, left()) - T.setFrom) / T.setSpan, 0, 1) : 0, far = kind === 'deep' ? T.deepContest : kind === 'three' ? T.threeContest : kind === 'mid' ? 1 + (T.threeContest - 1) * 0.5 : 1;
    const open = TABLE[kind][0], cost = (open - TABLE[kind][LOOKS.indexOf(look)]) * clamp(1 + T.contest * (0.72 - skill), 0.4, 1.6) * (1 + T.setContest * set) * far;
    return clamp(open - cost + T.skill * soft * (skill - 0.6) - T.tiredShot * tired(k, i) - (juke ? T.jukeShot : 0) + T.edge * (s[k] - s[1 - k]) * 0.5, 0.02, 0.99);
  };
  const evOf = (i, look, juke) => { const k = P.off, kind = kindAt(k, i, look); return rangeOf(pos[k][i], k, q) === 'heave' ? 0.05 : (kind === 'three' || kind === 'deep' ? 3 : 2) * pMake(k, i, kind, look, juke); };
  // how good a shot has to be to take it now: a good one early, anything late; holding for the last shot of a period
  const needNow = () => { const eff = Math.min(P.sc, left()); return left() < P.sc && left() > 6 ? 1.6 : T.need * clamp((eff - T.rush) / T.patience, 0, 1) * (1 - 0.08 * TM[P.off].pace); };
  // DR-41: a defender is in the way of a pass, or is not: in its lane (near its line, between the two of them, past the
  // passer's own reach and short of the catch) and not one who has lost their player or been beaten. One who is not in
  // the way cannot cut it out, whatever else
  const inWay = (p, a, b, x) => { if (P.lost[x] > now || P.beat[x] > now) return false; const vx = b[0] - a[0], vy = b[1] - a[1], u = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1); return u > 0.1 && u < 0.92 && Math.hypot(p[0] - a[0] - vx * u, p[1] - a[1] - vy * u) <= T.lane; };
  // (the marker, whose hands are up: in the way of a pass that goes past them, not of one that goes away from them)
  const markWay = (a, b) => { if (P.mk < 0) return false; const m = pos[1 - P.off][P.mk], l = dist(a, b) || 1, dm = dist(a, m) || 1; return ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * dm) > T.markLane; };
  // DR-8: the chance a pass is cut out, by its length and the defenders near its line and its receiver
  const pCut = (i, j) => {
    const k = P.off, d = 1 - k, a = pos[k][i], b = pos[k][j], l = dist(a, b); let n = 0;
    for (let x = 0; x < 5; x++) if (x !== P.mk && inWay(pos[d][x], a, b, x)) n++;
    if (!n) return 0; // nobody in its way: it cannot be cut out
    return clamp((T.cut * n * (0.5 + l / 40) + T.cutLong * Math.max(0, l - 30) / 30) * (1.25 - 0.5 * pl(k, i).pass) * (P.press && P.back ? T.trapCut : 1), 0, 0.6);
  };
  // DR-7: the best pass a carrier sees
  const bestPass = (i) => {
    const k = P.off, hp = hoop(k), mine = dist(pos[k][i], hp); let best = null;
    for (let j = 0; j < 5; j++) {
      if (j === i) continue;
      const lk = lookOf(j), far = dist(pos[k][j], hp), ahead = mine - far;
      const clear = pos[1 - k].every((p, x) => P.beat[x] > now || dist(p, hp) >= far - 1); // (nobody between them and the basket)
      let v = P.back ? (clear && ahead > 10 && P.live ? 1.6 : P.press ? (ahead > 8 ? 0.7 + ahead / 60 : 0.2) + (lk.look === 'open' ? 0.4 : 0) : 0) : evOf(j, lk.look);
      if (lk.look === 'marked') v *= 0.6;
      const cut = pCut(i, j), past = markWay(pos[k][i], pos[k][j]), free = cut === 0 && !past;
      v = v * (1 - cut) * (past && lk.look !== 'open' ? T.pastMark : 1) + (free && !P.back ? T.clearPass : 0); // DR-41: a pass nobody is in the way of is the one they like
      if (!best || v > best.v) best = { j, v, look: lk.look, clear: free };
    }
    return best;
  };
  // who marks the carrier: their own defender, or, with that one beaten, whoever can get in front soonest (who then
  // leaves their own player to the one beaten)
  const assign = () => {
    const k = P.off, d = 1 - k; if (P.mk >= 0 && P.beat[P.mk] <= now && P.lost[P.mk] <= now) return;
    const front = toward(pos[k][P.c], hoop(k), 4); let best = -1, bd = T.helpReach;
    for (let j = 0; j < 5; j++) { if (P.beat[j] > now) continue; const dd = dist(pos[d][j], front) - (!zone(d) && P.man[j] === P.c ? 40 : 0); if (dd < bd) { bd = dd; best = j; } }
    if (best >= 0 && !zone(d) && P.man[best] !== P.c) { const was = P.man.indexOf(P.c), old = P.man[best]; P.man[best] = P.c; if (was >= 0 && was !== best) { P.man[was] = old; P.lost[was] = Math.max(P.lost[was], now + T.recover); } }
    P.mk = best;
  };
  // DP-6: off the ball, a defender now and then watches it and loses their player
  // (a side that is ahead eases off, and one that is behind digs in: how far, by the lead)
  const ballWatch = (mult = 1) => { const d = 1 - P.off, ease = 1 + T.ease * clamp((score[d] - score[P.off]) / T.easeBy, -1, 1); for (let j = 0; j < 5; j++) if (j !== P.mk && P.lost[j] <= now && rng.chance(T.lose * mult * ease * (1 + T.loseTired * tired(d, j)))) P.lost[j] = now + span(1, 1.8); };

  // ---- the ball changing hands ----
  // in transition nobody looks for their own player: the attackers nearest the basket are picked up first, each by the
  // defender nearest to getting in front of them
  const matchUp = () => {
    const k = P.off, d = 1 - k, hp = hoop(k), free = [0, 1, 2, 3, 4];
    for (const a of [0, 1, 2, 3, 4].sort((x, y) => dist(pos[k][x], hp) - dist(pos[k][y], hp))) {
      const front = toward(pos[k][a], hp, 4); let best = 0; for (let n = 1; n < free.length; n++) if (dist(pos[d][free[n]], front) < dist(pos[d][free[best]], front)) best = n;
      P.man[free[best]] = a; free.splice(best, 1);
    }
  };
  const turn = (k, c, live = true) => { clearGo(); P = fresh(k, c, live); P.pick = pickUp(1 - k, false); matchUp(); };
  const viol = (kind) => { const k = P.off, e = push('viol', { kind }); fin(e, 0, 1.2); sideIn(1 - k, pos[k][P.c]); };
  // a loose ball: to whoever is nearest, by a scramble, or out of play (thrown in by the side that did not touch it last)
  const loose = (at, touch, out = T.oob, fav = -1) => {
    const k = P.off, e = push('loose', { at: at.map(Math.round) });
    if (rng.chance(out * (at[1] < 8 || at[1] > WID - 8 ? 2 : 1))) { e.oob = true; e.team = 1 - touch; spendOnly(0.5); fin(e, 0.5, 0.5); return sideIn(1 - touch, at, 1 - touch === k); }
    const [tm, i] = rng.weighted(ALL, ([a, b]) => (a === fav ? 2 : 1) / (dist(pos[a][b], at) + 3) ** 2);
    go[tm][i] = at; advance(0.9); clearGo(); e.team = tm; e.slot = i; fin(e, 0.9);
    if (tm !== k) return turn(tm, i);
    P.c = i; P.mk = -1; P.drive = false; P.tri = 0; P.dead = false;
    if (P.sc <= 0.05 && left() > 0) viol('shot'); // DR-21: knocked down with no time left to get another up
  };
  const spendOnly = (real) => { const dt = real * rate(); t += dt; now += real; refStep(real); if (P) P.sc -= dt; };

  // ---- the coaches: who is on the court ----
  // DP-8: at a dead ball, a tired player off for their backup and back when rested; one whose fouls are ahead of the
  // match sat down and kept for the end; the starters on to finish a close one
  const foulLimit = () => (q === 1 ? 2 : q === 2 ? 3 : q === 3 ? 4 : 5);
  const coach = () => {
    for (const k of [0, 1]) for (let i = 0; i < 5; i++) {
      const a = i, b = i + 5, cur = on[k][i], st = S[k][cur]; let other = cur === a ? b : a;
      if (S[k][other].pf >= T.foulOut) { if (st.pf < T.foulOut) continue; other = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4].find((id) => !on[k].includes(id) && S[k][id].pf < T.foulOut) ?? -1; if (other < 0) continue; }
      const so = S[k][other];
      const close = q >= 4 && left() <= T.closeMins * 60 && Math.abs(score[0] - score[1]) <= 10, held = (id) => S[k][id].pf >= foulLimit() && S[k][id].pf < T.foulOut && !close;
      const won = q >= 4 && score[k] - score[1 - k] >= T.restLead; // (well ahead in the last period: the starters sit)
      let why = null;
      if (cur === a) { if (held(a)) why = 'fouls'; else if (won) why = 'rest'; else if (st.wind < T.subWind && so.wind > 0.5 && !close) why = 'wind'; }
      else if (!held(a) && !won && (close || so.wind >= T.subBack || st.wind < 0.25)) why = 'back';
      if (st.pf >= T.foulOut) why = 'out';
      if (!why) continue;
      on[k][i] = other; fin(push('sub', { team: k, slot: i, was: cur, now: other, why }), 0, 0.01);
    }
  };

  // ---- fouls and free throws ----
  // → whether the fouled side shoots
  const foulOn = (d, j, kind, shots) => {
    const st = ps(d, j); st.pf++; tf[d]++;
    const out = st.pf >= T.foulOut, e = push('foul', { team: d, slot: j, id: on[d][j], kind, shots, pf: st.pf, tf: tf[d], out });
    fin(e, 0, 1.1); return e;
  };
  const freeThrows = (k, i, n) => {
    const d = 1 - k, hp = hoop(k), dr = dirOf(k, q); clearGo();
    // the shooter at the line, the bigs along the lane (the defence inside), the guards back
    go[k][i] = [hp[0] - dr * FT_LINE, WID / 2];
    let lane = 0; for (let x = 4; x >= 0; x--) { if (x !== i && lane < 2) { go[k][x] = [hp[0] - dr * 7, WID / 2 + (lane ? 8 : -8)]; lane++; } else if (x !== i) go[k][x] = [hp[0] - dr * (26 + x * 3), 12 + x * 9]; }
    go[d][4] = [hp[0] - dr * 3, WID / 2 - 8]; go[d][3] = [hp[0] - dr * 3, WID / 2 + 8]; go[d][2] = [hp[0] - dr * 11, WID / 2 - 8]; go[d][1] = [hp[0] - dr * 24, WID / 2 + 6]; go[d][0] = [hp[0] - dr * 30, WID / 2 - 4];
    moveAll(6); coach(); moveAll(2);
    // DB-29: the ball goes to the referee, who jogs it to the baseline beside the basket: everyone walks to their places
    // and the line waits for him (the seconds he takes, in walk)
    refGo = ftSpot(k, q); let walk = 0; while (dist(ref, refGo) > 0.05 && walk < 20) { refStep(0.1); walk += 0.1; }
    fin(push('line', { off: k, walk: Math.round(walk * 10) / 10 }), 0, 0.01);
    let made = false;
    for (let x = 1; x <= n; x++) {
      made = rng.chance(clamp(T.ftBase + T.ftSkill * (pl(k, i).fts - 0.8) - (k === 0 ? T.homeFt : 0), 0.3, 0.98));
      // (between free throws the ball comes back to the referee: a player in the lane fetches it and passes it to him)
      const e = push('ft', { team: k, who: i, n: x, of: n, made, off: k, c: i }); if (made) points(k, i, 1); fin(e, 0, T.ftSecs + (x < n ? T.ftBack : 0));
    }
    clearGo();
    if (made) return baseIn(d); // (the last one made: a basket like any other)
    refGo = null; // (the last one missed is live: he leaves along the baseline and stays out of the rebound)
    P = fresh(k, i, true); P.c = i; rebound('ft', ftSpot(k, q));
  };

  // ---- the shot ----
  // DR-25, DR-26: a miss comes off to a place and goes to whoever gets there with the best of place, height, hops and
  // rebounding; the defence, already inside, wins most
  // BP-4 where a miss comes off, from the shot itself (sport/ball.js): it comes into the iron at the pace and angle of
  // its flight from where it was taken; off the front of the rim it pops up and comes back short, toward the shooter;
  // off the back it is thrown out long and, as often as not, kicked across to the weak side; the longer the shot, the
  // harder it comes in and the further it goes. Where it lands is where it comes down to a rebounder's hands.
  function carom(from, hp) {
    const D = Math.max(2, dist(from, hp)), back = rng.chance(0.42 + 0.18 * clamp((D - 10) / 14, 0, 1)), vin = 15 + D * 0.55;
    const P = BALL.path({ v: vin * (back ? 0.5 : 0.34), el: back ? span(0.55, 1.05) : span(0.95, 1.35), spin: -0.3, ball: BALL.BALLS.hoops, surf: () => 'wood', h0: 10.2, max: 3 });
    let n = P.h.indexOf(Math.max(...P.h)); while (n < P.h.length - 1 && P.h[n] > 8) n++; // (down to the hands)
    const r = clamp(P.r[n], 1.2, 20), u = [(from[0] - hp[0]) / D, (from[1] - hp[1]) / D], weak = back && rng.chance(0.55), a = span(-0.45, 0.45);
    const v = weak ? [u[0], -u[1]] : u, c = Math.cos(a), sn = Math.sin(a), w = [v[0] * c - v[1] * sn, v[0] * sn + v[1] * c];
    return inCourt([hp[0] + w[0] * r, hp[1] + w[1] * r]);
  }
  function rebound(kind, from = null) {
    const k = P.off, d = 1 - k, hp = hoop(k), dr = dirOf(k, q), far = kind === 'three' || kind === 'deep' ? 13 : kind === 'ft' ? 6 : 8;
    const land = from ? carom(from, hp) : inCourt([hp[0] - dr * span(1.5, far), WID / 2 + span(-1, 1) * far * 0.8]);
    const fight = ([a, b]) => { const p = pl(a, b); return (0.3 + p.reb) * (0.6 + (p.ft - 6) * 0.5 + p.hops * 0.3) * Math.exp(-dist(pos[a][b], land) / T.rebReach) * (a === d ? T.boxOut * (kind === 'ft' ? 1.5 : 1) : 1) * (1 - 0.3 * tired(a, b)); };
    // DR-47: the offence goes for it too: hands go up from both sides, and now and then it is batted out of the scrum, off
    // someone's hands, to whoever is out on the perimeter (either side, by who is nearest where it pops to)
    // (whoever comes down with it: there in `secs`; the side shooting keeps it, a put-back when close, or it turns over)
    const won = (e, tm, i, at, secs, putback) => {
      go[tm][i] = at; advance(secs); clearGo(); fin(e, secs);
      if (tm === k) { P.c = i; P.mk = -1; P.sc = T.orebClock; P.drive = false; P.tri = 0; P.play = null; P.moment = 0; P.hot = null; P.dead = false; P.putback = putback(); P.back = false; }
      else turn(d, i);
    };
    if (kind !== 'ft' && rng.chance(T.batOut)) {
      const [bt, bi] = rng.weighted(ALL, fight), a = span(-1.25, 1.25), r = span(15, 23), spot = inCourt([hp[0] - dr * Math.cos(a) * r, WID / 2 + Math.sin(a) * r]);
      const [tm, i] = rng.weighted(ALL, ([x, y]) => 1 / (dist(pos[x][y], spot) + 2) ** 3 * (x === k ? T.batOff : 1));
      const e = push('reb', { team: tm, slot: i, offb: tm === k, land: spot.map(Math.round), bat: [bt, bi] });
      won(e, tm, i, spot, 1.2, () => false);
      return;
    }
    const [tm, i] = rng.weighted(ALL, fight);
    const e = push('reb', { team: tm, slot: i, offb: tm === k, land: land.map(Math.round) });
    won(e, tm, i, land, 0.8, () => dist(pos[k][i], hp) <= 6.5);
  }
  // everyone's run to the glass (or back) while a shot is in the air
  // (shooter: they land where they went up, and follow the shot only once it is down: never moved while it is in the air)
  const crash = (shooter = -1) => {
    const k = P.off, d = 1 - k, hp = hoop(k), dr = dirOf(k, q); clearGo();
    go[k][4] = [hp[0] - dr * 4, WID / 2 + 4]; go[k][3] = [hp[0] - dr * 5, WID / 2 - 5]; if (rng.chance(TM[k].crash)) go[k][2] = [hp[0] - dr * 8, WID / 2 + (pos[k][2][1] > WID / 2 ? 9 : -9)];
    go[k][0] = up(k, 52, 0);
    go[d][4] = [hp[0] - dr * 2.5, WID / 2 + 2]; go[d][3] = [hp[0] - dr * 3.5, WID / 2 - 3.5]; go[d][2] = [hp[0] - dr * 6, WID / 2 + (pos[d][2][1] > WID / 2 ? 6 : -6)];
    if (rng.chance(T.leak)) go[d][1] = up(d, 60, 12); // (a guard leaks out)
    if (shooter >= 0) go[k][shooter] = null;
  };
  // i shoots. o: look, by (the defender on it), juke, kind (a pull-up's), foul (a blocking foul: fouled for sure),
  // pick, def, sp, dp (the picks that led to it), step (off a step back)
  function shoot(i, o = {}) {
    const k = P.off, d = 1 - k, p0 = pos[k][i], hp = hoop(k), lk = o.look ? o : lookOf(i), look = lk.look, by = lk.by ?? -1;
    let kind = o.kind || kindAt(k, i, look), look2 = look;
    // AD-6: a forward or centre close in with a hand on them can go to a post move: a cleaner look
    const post = kind === 'close' && i >= 3 && look !== 'open' && !o.sp && !o.pick && rng.chance(T.postMove) ? ['fade', 'hook', 'turn'][Math.floor(rng.next() * 3)] : null;
    if (post) look2 = look === 'marked' ? 'covered' : 'open';
    // DB-38: a shot from close in under the basket goes up as a hook (one hand, side on to the rim, the other arm holding the
    // defender off): taken where they stand, never backed out to a cleaner jumper. How it looks, not how often it goes in.
    const hook = kind === 'close' && post !== 'fade' && post !== 'turn' && dist(p0, hp) <= T.hookIn;
    const pts = kind === 'three' || kind === 'deep' ? 3 : 2, near = kind === 'dunk' || kind === 'layup' || kind === 'close', heave = rangeOf(p0, k, q) === 'heave';
    const flight = 0.5 + dist(p0, hp) / 36, buzzer = left() < flight * rate() + 1.2;
    const e = push('shot', { who: i, kind, look: look2, pts, by, res: 'miss', at: [Math.round(p0[0] * 100) / 100, Math.round(p0[1] * 100) / 100], bank: bankOf(k, i, kind, p0), juke: !!(o.juke || P.moment > now), brk: P.brk, buzzer, step: !!o.step, sp: o.sp, dp: o.dp, pick: o.pick, def: o.def, play: P.play, post, hook, ...(o.take ? { take: o.take, gather: o.gather, v: o.v } : {}) });
    const p = pMake(k, i, kind, look2, e.juke) * (heave ? 0.1 : 1);
    // DR-29: by where it is taken: most at the rim, less close in, rare on a jump shot from outside (a closeout too far)
    const pf = by >= 0 ? T.foulShot * (look2 === 'marked' ? 1 : look2 === 'covered' ? T.foulCov : T.foulCov * 0.5) * (kind === 'dunk' || kind === 'layup' ? T.foulRim : kind === 'close' ? 1 : kind === 'mid' ? T.foulMid : T.foulThree) * (1 + T.foulTired * tired(d, by)) : 0;
    if (o.foul || rng.chance(pf)) { // DR-30: a foul on the shot: a hard basket to make, and one more if it goes; else the line
      const made = rng.chance(p * T.andOne); e.res = made ? 'and1' : 'foul'; if (made) points(k, i, pts);
      crash(i); advance(flight); fin(e, flight);
      foulOn(d, by, o.foul ? 'block' : 'shot', made ? 1 : pts); return freeThrows(k, i, made ? 1 : pts);
    }
    if (look2 === 'marked' && by >= 0) { // DR-15: a hand to it: blocked, or it goes up as a marked shot
      const me = pl(k, i), him = pl(d, by), pb = T.block * (near ? 1.5 : 1) * (kind === 'dunk' ? 0.5 : 1) * clamp(1 + (him.ft - me.ft) + (him.hops - me.hops) * 0.8, 0.3, 2.5);
      if (rng.chance(pb)) { e.res = 'block'; advance(0.5); fin(e, 0.5); return loose(inCourt([p0[0] + span(-7, 7), p0[1] + span(-7, 7)]), d); }
    }
    crash(i);
    if (rng.chance(p)) { e.res = 'make'; points(k, i, pts); advance(flight); fin(e, flight); return baseIn(d); }
    advance(flight); fin(e, flight); rebound(kind, p0);
  }
  // DB-33: off the glass? A layup from the side always; a close shot from the angle about half the time, a mid-range one
  // now and then (more for a good mid-range shooter); never from straight on, the top, or behind the arc
  function bankOf(k, i, kind, p) {
    const hp = hoop(k), a = (Math.atan2(Math.abs(p[1] - hp[1]), Math.abs(hp[0] - p[0])) * 180) / Math.PI;
    if (kind === 'layup') return a > 15;
    if (a < 30 || a > 60) return false;
    return kind === 'close' ? rng.chance(T.bankClose) : kind === 'mid' ? rng.chance(T.bankMid * (0.5 + pl(k, i).mid)) : false;
  }
  // DR-16: going to the rim with a defender in the way: go through or pull up, against set or jump
  function rimFace(by, margin) {
    const k = P.off, d = 1 - k, i = P.c, me = pl(k, i), hp = hoop(k);
    let sp = rng.chance(T.goThrough + 0.2 * (me.hops - 0.5)) ? 'go' : 'pull', dp = rng.chance(T.setFeet) ? 'set' : 'jump';
    if (rng.chance(T.rimRead)) dp = sp === 'go' ? 'set' : 'jump';
    P.drive = false; P.hot = null;
    if (sp === 'pull') { pos[k][i] = toward(hp, pos[k][i], 7.5); return shoot(i, { look: dp === 'set' ? 'open' : 'marked', by: dp === 'set' ? -1 : by, kind: 'close', sp, dp }); }
    pos[k][i] = toward(hp, pos[k][i], 3);
    if (dp === 'jump') return shoot(i, { look: 'marked', by, sp, dp });
    if (margin >= T.setTime) { // the feet were set: a charge, the defence's ball
      const e = push('shot', { who: i, kind: 'layup', look: 'marked', pts: 2, by, res: 'charge', sp, dp, brk: P.brk, at: [Math.round(pos[k][i][0] * 100) / 100, Math.round(pos[k][i][1] * 100) / 100], bank: false }); advance(0.6); fin(e, 0.6);
      const st = ps(k, i); st.pf++; tf[k]++; fin(push('foul', { team: k, slot: i, id: on[k][i], kind: 'charge', shots: 0, pf: st.pf, tf: tf[k], out: st.pf >= T.foulOut }), 0, 1.3);
      return sideIn(d, pos[k][i]);
    }
    return shoot(i, { look: 'covered', by, sp, dp, foul: true }); // still moving to the spot: a blocking foul
  }

  // ---- passes ----
  // o.safe: never cut out (the pass back, an outlet); o.tip: a block read it
  function passTo(j, o = {}) {
    const k = P.off, d = 1 - k, i = P.c, a = pos[k][i].slice(), b = pos[k][j], l = dist(a, b), dt = T.passHold + l / T.passSpeed; // (DR-44: the pass was picked before it could be thrown, and the catch goes straight into what comes next)
    const open = lookOf(j).look === 'open', way = markWay(a, b), lane = [0, 1, 2, 3, 4].filter((x) => x !== P.mk && inWay(pos[d][x], a, b, x));
    const e = push('pass', { who: i, to: j, res: 'ok', len: Math.round(l), pick: o.pick, def: o.def, play: P.play, safe: !!o.safe, open, way, lane: lane.length, low: !open && l < 20 && !P.back, over: P.press && P.back && !isBack(k, b) });
    P.dead = false;
    // raised hands tip a pass that goes past them to a player who is not open; one that goes away from them, or to an open player, they cannot reach
    if (o.tip && way && !open) { e.res = 'tip'; e.by = P.mk; advance(0.4); fin(e, 0.4); return loose(inCourt([a[0] + (b[0] - a[0]) * 0.3 + span(-5, 5), a[1] + (b[1] - a[1]) * 0.3 + span(-5, 5)]), d, T.tipOut, k); }
    if (!o.safe && lane.length && rng.chance(pCut(i, j))) { // cut out: the defender in its way nearest its line has it, going the other way
      let by = lane[0], bd = 1e9; for (const x of lane) { const dd = segDist(pos[d][x], a, b); if (dd < bd) { bd = dd; by = x; } }
      e.res = 'cut'; e.by = by; go[d][by] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; advance(dt * 0.6); clearGo(); fin(e, dt * 0.6); return turn(d, by);
    }
    // the zone is a step late to a ball swung across it
    P.c = j; P.mk = -1;
    if (zone(d) && !(P.press && P.back)) { // the zone: whoever is nearest goes out to the catch as the ball is in the air, a step late to one swung across
      let z = -1, zd = T.helpReach + 6; for (let x = 0; x < 5; x++) { const dd = dist(pos[d][x], b); if (dd < zd && P.lost[x] <= now) { zd = dd; z = x; } }
      if (z >= 0 && Math.abs(a[1] - b[1]) >= 14 && rng.chance(T.zoneLate)) P.lost[z] = now + 0.9; else P.mk = z;
    }
    advance(dt); fin(e, dt); P.came = false;
    // DR-42: the ball moves faster than the defence: every pass, each defender off the ball may be late to where they should now be, more to one swung a long way and more again when the ball has just been moved
    P.moved = now - P.passed < T.cycleSecs ? Math.min(3, P.moved + 1) : 1; P.passed = now;
    if (!P.back) ballWatch(T.swing * clamp(l / 18, 0.4, 1.6) * P.moved);
    if (P.back && !isBack(k, pos[k][j])) crossed();
    P.drive = false; P.mis = false; ballWatch(rangeOf(b, k, q) === 'close' || rangeOf(b, k, q) === 'rim' ? 2 : 1);
  }
  const crossed = () => { P.back = false; if (P.press) { P.press = false; P.mk = -1; matchUp(); } };

  // ---- dead balls ----
  // DR-36: a timeout, by the coach of the side with the ball, at a high-leverage possession near the end of a half
  const wantTimeout = (k) => {
    if (tos[k] <= 0 || left() > T.toWindow || left() < 1.5) return false;
    if (q === 2) return rng.chance(left() <= 30 ? T.toLast : T.toCall * 0.6);
    if (q < 4 || Math.abs(score[0] - score[1]) > T.toMargin || score[k] > score[1 - k] + 2) return false;
    return rng.chance(left() <= 30 ? T.toLast : T.toCall);
  };
  // DR-22, DB-35: after a basket (or a made last free throw) the referee picks the ball up under the basket, carries it
  // out behind that baseline and hands it to the inbounder (the big nearest that baseline), who throws it in, generally
  // to the point guard. Play waits for him. The clock runs through it, except in the last two minutes, when it stops
  // until the throw-in is touched; the shot clock starts on the touch.
  function baseIn(k) {
    const d = 1 - k, line = up(k, 1, 6); clearGo();
    const who = dist(pos[k][3], line) <= dist(pos[k][4], line) ? 3 : 4; P = fresh(k, who, false);
    if (wantTimeout(k)) return timeout(k);
    P.pick = pickUp(d, true); P.press = P.pick === 'full'; if (P.press) P.man = [0, 0, 1, 3, 4];
    P.back = true; go[k][who] = line; go[k][0] = up(k, 13, -3);
    frozen = q >= 4 && left() <= T.stopLast; P.wait = true; // (the shot clock waits for the touch)
    const ball = up(k, 3.6, span(-1.5, 1.5)), hand = up(k, -REF_OUT, 3.5);
    const f = push('fetch', { at: [Math.round(ball[0] * 100) / 100, Math.round(ball[1] * 100) / 100], who, pick: P.pick, off: k, c: who }); refGo = ball; walkRef(); fin(f);
    const c = push('carry', { who, pick: P.pick, off: k, c: who }); refGo = hand; walkRef(() => dist(pos[k][who], line) < 0.8); fin(c);
    const e = push('inb', { kind: 'base', who, to: 0, res: 'ok', pick: P.pick, off: k, c: who, hand: T.handSecs });
    advance(T.handSecs + T.inbSecs); P.back8 = 0; P.sc = T.shotClock; P.wait = false; frozen = false; refGo = null;
    if (P.press && rng.chance(T.pressInb)) { e.res = 'cut'; e.by = 0; fin(e); clearGo(); return turn(d, 0); }
    P.c = 0; P.mk = -1; pos[k][who] = line; clearGo(); fin(e);
  }
  // from the sideline, the clock stopped. keep: the same side still has it (the shot clock as it was, 14 at least)
  function sideIn(k, at, keep = false) {
    const d = 1 - k, sc = keep && P ? Math.max(P.sc, T.orebClock) : T.shotClock, y = at[1] < WID / 2 ? 0.5 : WID - 0.5, x = clamp(at[0], 6, LEN - 6);
    clearGo(); P = fresh(k, 1, false); P.sc = sc;
    coach();
    if (wantTimeout(k)) return timeout(k);
    P.pick = pickUp(d, true); if (P.pick === 'full' && !isBack(k, [x, y])) P.pick = 'half';
    P.press = P.pick === 'full'; if (P.press) P.man = [0, 0, 1, 3, 4];
    go[k][1] = [x, y]; go[k][0] = inCourt([x - dirOf(k, q) * 4, y < 25 ? 11 : WID - 11]);
    P.back = isBack(k, [x, y]);
    const e = push('inb', { kind: 'side', who: 1, to: 0, res: 'ok', pick: P.pick, off: k, c: 1 });
    // the thrower walks to the line and everyone to their places, the clock stopped: as long as that takes
    let walk = 0; while (walk < T.setSecs && dist(pos[k][1], [x, y]) > 1.5) { moveAll(0.25); refStep(0.25); walk += 0.25; }
    P.c = 0; P.mk = -1; clearGo(); advance(0.6); P.back8 = 0; e.walk = walk; fin(e, 0.6, walk + 0.5);
  }
  // DR-36 to DR-38: the timeout, then the inbounds play: the shooter, the rim or the safe man, against which one the
  // defence covers; with seconds left, a catch and a shot at once
  function timeout(k) {
    const d = 1 - k; tos[k]--;
    fin(push('to', { team: k, left: tos[k], off: k }), 0, 0.01);
    for (const tm of [0, 1]) for (const st of S[tm]) st.wind = Math.min(1, st.wind + T.toWind);
    coach(); clearGo(); P = fresh(k, 1, false); P.pick = 'half'; P.back = false;
    const hp = hoop(k), dr = dirOf(k, q), from = [hp[0] - dr * 26, 0.5], need = score[d] - score[k], last = left() < T.lastSecs;
    const best = [0, 1, 2].reduce((a, b) => (pl(k, a).three >= pl(k, b).three ? a : b)), big = pl(k, 4).close >= pl(k, 3).close ? 4 : 3, thrower = best === 2 ? 1 : 2, safe = best === 0 ? (thrower === 1 ? 2 : 1) : 0;
    P.c = thrower; pos[k][thrower] = from; ref = [from[0] - dr * 5, REF_Y]; refGo = null;
    for (let i = 0; i < 5; i++) if (i !== thrower) pos[k][i] = spot(k, SET[i][0], SET[i][1]);
    pos[k][best] = spot(k, 16, -19); pos[k][big] = [hp[0] - dr * 3, WID / 2 - 3]; pos[k][safe] = [hp[0] - dr * 34, 14];
    for (let i = 0; i < 5; i++) pos[d][i] = toward(pos[k][i], hp, 4);
    const want = { shooter: need >= 3 && last ? 6 : 2 + pl(k, best).three, rim: need >= 3 && last ? 0.2 : 1.6, safe: last ? 0.3 : 1.6 }, tgt = rng.weighted(['shooter', 'rim', 'safe'], (x) => want[x]);
    const cov = rng.chance(T.inbRead) ? tgt : rng.weighted(['shooter', 'rim', 'safe'], (x) => (x === 'safe' ? 0.4 : 1));
    const who = { shooter: best, rim: big, safe }, to = who[tgt], read = cov === tgt;
    for (let i = 0; i < 5; i++) pos[d][i] = toward(pos[k][i], hp, i === who[cov] ? 2 : cov === 'rim' && i === best ? 8 : 5);
    if (!read) { pos[d][to] = toward(pos[k][to], hp, 9); P.lost[to] = now + 1.2; }
    fin(push('line', { off: k }), 0, 0.01); // (out of the huddles and into their places)
    const e = push('inb', { kind: 'play', who: thrower, to, tgt, cov, res: 'ok', off: k, c: thrower, last });
    if (read && rng.chance(T.inbCut)) { // read, and got to: tipped away or cut out
      const by = to; e.res = rng.chance(0.5) ? 'cut' : 'tip'; e.by = by; spendOnly(0.5); fin(e, 0.5, 1.6);
      return e.res === 'cut' ? turn(d, by) : loose(inCourt([pos[k][to][0] + span(-5, 5), pos[k][to][1] + span(-5, 5)]), d);
    }
    P.c = to; P.mk = -1; spendOnly(0.6); fin(e, 0.6, 1.6);
    if (last || left() < 2.5) return shoot(to, { look: read ? 'marked' : 'open', by: read ? to : -1 });
    if (read) P.mk = to;
  }
  function tipoff() {
    clearGo(); P = null;
    for (const k of [0, 1]) { const dr = dirOf(k, q); pos[k][4] = [LEN / 2 - dr * 1.5, WID / 2]; pos[k][0] = [LEN / 2 - dr * 14, WID / 2]; pos[k][1] = [LEN / 2 - dr * 5, WID / 2 + 9]; pos[k][2] = [LEN / 2 - dr * 5, WID / 2 - 9]; pos[k][3] = [LEN / 2 + dr * 6, WID / 2 + 3]; }
    ref = [LEN / 2, WID / 2 - 1.2]; refGo = null; fin(push('line', { off: -1 }), 0, 0.01);
    const w = (k) => (pl(k, 4).ft - 6) + pl(k, 4).hops + rng.next() * 0.8, win = w(0) >= w(1) ? 0 : 1;
    const e = push('tip', { win, off: win, c: 0 }); P = fresh(win, 0, true); P.pick = pickUp(1 - win, false); arrow = 1 - win; fin(e, 0, 2.4);
  }

  // ---- the ball in hand ----
  // DR-9, DR-10: unmarked: run, pass or shoot
  function free() {
    const k = P.off, i = P.c, c = pos[k][i], hp = hoop(k), dh = dist(c, hp), eff = Math.min(P.sc, left()), moment = P.moment > now;
    if (P.back && i >= 2 && !P.brk) { const g = dist(pos[k][0], c) <= dist(pos[k][1], c) || i === 1 ? 0 : 1; return passTo(g, { safe: true }); } // a big gives it to a guard
    const lk = lookOf(i), rg = rangeOf(c, k, q), need = needNow() * (moment ? 0.9 : 1);
    // nobody back: go (a fast break, if the ball was won in play)
    const backN = pos[1 - k].filter((p, j) => P.beat[j] <= now && dist(p, hp) < dh - 2).length;
    if (P.brk && canDunk(pl(k, i)) && lk.look !== 'marked' && dh <= gatherAt(k, i, true) + 0.6) return shoot(i, { ...lk, kind: 'dunk', take: takeoff(k, i, true), gather: T.gatherFt, v: runIn(k, i, true) }); // (a break: up off two steps from where the run stopped)
    if (rg === 'rim') return shoot(i, lk);
    if (eff <= T.rush) return shoot(i, lk);
    if (backN === 0 && dh > 5) { if (P.live && now - P.born < 7) P.brk = true; return run(hp, true); }
    // AD-8: one back, the ball won in play and pushed hard: still a break, attacking the one before the rest get back
    if (backN === 1 && dh > 18 && P.live && now - P.born < 5 && (P.brk || rng.chance(T.breakOne))) { P.brk = true; return run(hp, true); }
    if (P.drive && eff > T.rush + 1) return run(hp, false); // past their marker: on to the rim
    const mine = P.back || rg === 'heave' ? 0 : evOf(i, lk.look, moment);
    // DR-35: a step or two inside the arc, open, with a good chance at both: back behind the line for three
    const behind = inCourt([hp[0] + ((c[0] - hp[0]) * (ARC + 1)) / dh, hp[1] + ((c[1] - hp[1]) * (ARC + 1)) / dh]);
    if (rg === 'mid' && lk.look === 'open' && ARC - dh > 0 && ARC - dh <= T.stepBack && eff > 3 && rangeOf(behind, k, q) === 'three' && pMake(k, i, 'three', 'open') * 3 > pMake(k, i, 'mid', 'open') * 2) {
      const e = push('adv', { who: i, step: true }); pos[k][i] = behind; advance(0.6); fin(e, 0.6);
      return shoot(i, { ...lookOf(i), step: true });
    }
    // DR-43: an outside shot is the last thing looked for: it has to be a better one, and it waits for any pass worth more
    // DR-44: with the clock going, a pass has to be clearly better than the shot in hand: nobody passes up a fair look to
    // hunt a slightly better one while the clock runs down
    const best = bestPass(i), outside = rg === 'mid' || rg === 'three' || rg === 'deep', hurry = clamp((T.hurryAt - eff) / Math.max(1, T.hurryAt - T.rush), 0, 1);
    if (!P.back && mine + span(-0.1, 0.1) >= need * (outside ? 1 + T.outside : 1) && !(outside && best && best.v > mine + T.hurryMargin * hurry)) return shoot(i, lk);
    if (best && best.v > mine + T.passMargin + T.hurryMargin * hurry && (P.back ? best.v > 0.6 : best.v >= need * 0.8 || rng.chance(0.25))) return passTo(best.j);
    return run(dh > 30 && !P.brk ? spot(k, SET[0][0], SET[0][1]) : hp, false);
  }
  // the carrier takes the ground in front of them, until a defender comes
  function run(to, brk) {
    const k = P.off, i = P.c, dt = 0.8, e = push('adv', { who: i, brk: brk && P.brk });
    const stop = P.mk >= 0 ? Math.max(0, dist(pos[k][i], pos[1 - k][P.mk]) - 2.6) : 99;
    pos[k][i] = inCourt(toward(pos[k][i], to, Math.min((brk && P.brk ? runIn(k, i, true) : vel(k, i) * T.dribble) * dt * (P.back && !P.live && !P.press ? T.walkUp : 1), stop, Math.max(0, dist(pos[k][i], to) - (to === hoop(k) || dist(to, hoop(k)) < 1 ? (brk && P.brk ? gatherAt(k, i, true) : 3) : 0)))));
    advance(dt); fin(e, dt); P.came = true;
    if (P.back && !isBack(k, pos[k][i])) crossed();
  }
  // DR-1: marked: the faceoff
  function face() {
    const k = P.off, d = 1 - k, i = P.c, j = P.mk, me = pl(k, i), him = pl(d, j), c = pos[k][i], hp = hoop(k), dh = dist(c, hp), eff = Math.min(P.sc, left()), rg = rangeOf(c, k, q);
    const need = needNow(), evM = P.back || rg === 'heave' ? 0 : evOf(i, 'covered'), early = P.isNew && !P.back;
    // DR-2: met on the move (a carrier coming up the floor as the defender arrives): no sizing up, it is decided at once and at speed
    const onMove = P.came && !P.dead; P.isNew = false; P.came = false;
    // otherwise the carrier sizes it up, the ball protected, before the move (less in the back court, and never past the clock)
    held = onMove ? 0 : clamp(span(T.holdMin, T.holdMax) * (P.back ? 0.4 : 1), 0, Math.max(0, (eff - 1.5) / rate())); { const c0 = t; advance(held); heldC = t - c0; }
    // DR-40: the dribble picked up: no run, no juke, no play to call: a pass or a shot, and the others get open for it
    if (P.dead) { const d2 = 1 - k; for (let x = 0; x < 5; x++) { if (x === i || dist(pos[k][x], c) > 30) continue; const dj = zone(d2) ? pos[d2].reduce((a, p, n) => (dist(p, pos[k][x]) < dist(pos[d2][a], pos[k][x]) ? n : a), 0) : P.man.indexOf(x); if (dj >= 0 && dj !== j && rng.chance(T.outlet)) P.lost[dj] = Math.max(P.lost[dj], now + 1); } }
    const live = P.dead ? 0 : 1, best = bestPass(i);
    const w = {
      run: live * T.wRun * (0.6 + 0.8 * me.handle) * (dh < 20 ? 1.3 : 1) * (P.back ? 1.3 : 1),
      juke: live * T.wJuke * (0.5 + me.handle) * (P.mis ? 1.5 : 1),
      pass: T.wPass * (0.5 + me.pass) * (best && best.look !== 'marked' ? 1.5 : 0.8) * (best && best.clear ? 1 + T.cycle : 1) * (P.dead ? 2 : 1),
      shoot: P.back ? 0 : T.wShoot * Math.max(0.03, evM - need * 0.85 * (rg === 'rim' || rg === 'close' ? 1 : 1 + T.outside)) * 3,
      play: live && !P.back && eff > 9 && P.plays < 2 ? T.wPlay * (i === 0 ? 1.6 : 0.5) * (early ? 2 : 1) : 0,
    };
    // DR-21: with the clock running down the shot goes up, whatever the look (one pass first, with the time for it, to somebody open)
    const must = eff <= T.rush && !P.back;
    if (must && best && best.look === 'open' && eff > T.rush * 0.45 && best.v > evM) return passTo(best.j, { pick: 'pass', def: 'chase' });
    const pick = must ? 'shoot' : rng.weighted(CARRIER, (x) => w[x]);
    const dw = { steal: (P.dead ? 0.3 : 1) * T.dSteal * (0.5 + him.hands) * (P.press && P.back ? T.trapSteal : P.back ? 1.4 : 1) * (1.2 - 0.5 * me.handle), chase: T.dChase * (dh < 18 ? 1.4 : 1), block: T.dBlock * (0.6 + (rg === 'three' ? me.three : me.mid)) * (eff < 6 ? 1.6 : 1) };
    let def = rng.weighted(MARKER, (x) => dw[x]);
    const read = clamp(T.read + T.readHands * (him.hands - me.handle) + (P.press && P.back ? T.trap : 0) - (P.mis ? 0.08 : 0) - T.tiredRead * tired(d, j) - T.edge * (s[k] - s[d]) * 0.5, 0.02, 0.6);
    if (BEATS[pick] && rng.chance(read)) def = BEATS[pick];
    // DR-29: a foul on the mark, more from a reach and a body, more from tired legs
    if (pick !== 'shoot' && pick !== 'play' && rng.chance(T.foulMark * (def === 'steal' ? 1.6 : 1) * (pick === 'run' ? 1.4 : 1) * (1 + T.foulTired * tired(d, j)))) {
      const e = push('face', { who: i, by: j, pick, def, res: 'foul' }); advance(0.7); fin(e, 0.7);
      const bonus = tf[d] + 1 >= T.bonus; foulOn(d, j, 'mark', bonus ? 2 : 0);
      return bonus ? freeThrows(k, i, 2) : sideIn(k, c, true);
    }
    if (pick === 'shoot') return shoot(i, { look: def === 'steal' ? 'open' : def === 'chase' ? 'covered' : 'marked', by: j, pick, def });
    if (pick === 'pass') return passTo(best ? best.j : (i + 1) % 5, { pick, def, tip: def === 'block' });
    if (pick === 'play') return callPlay(early, def);
    // DB-36: which juke, by the player and the place: the spin for the bigs and into the paint, the quick side step for a
    // shooter at the arc, the crossover for the rest; and a dodge against a handle well over the hands puts the marker down
    const jk = pick !== 'juke' ? null : i >= 3 || dh < 14 ? 'spin' : rg === 'three' || (dh >= 19 && me.three >= 0.62) ? 'side' : 'cross';
    const e = push('face', { who: i, by: j, pick, def, res: 'stay', move: onMove, ...(jk ? { jk, big: me.handle - him.hands > 0.3 } : {}) });
    if (pick === 'run' && def === 'steal') { // stripped: the marker has it, or it is knocked loose
      if (!rng.chance(clamp(T.strip * (0.5 + him.hands) * (1.25 - 0.5 * me.handle), 0, 1))) { e.res = 'stop'; P.dead = true; advance(0.7); return fin(e, 0.7); } // the feet were set: the ball kept, the dribble not
      e.res = 'strip'; advance(0.7); fin(e, 0.7);
      return rng.chance(T.stripHas) ? turn(d, j) : loose(inCourt([c[0] + span(-6, 6), c[1] + span(-6, 6)]), d, T.stripOut); // (AD-9: a strip knocked loose goes out more often than a loose ball does)
    }
    if (pick === 'run' && def === 'chase') { // a few feet, still marked
      e.res = 'gain'; pos[k][i] = inCourt(toward(c, hp, Math.min(span(3, 6), Math.max(0, dh - 3)))); { const spot = toward(pos[k][i], hp, 2.5); pos[d][j] = toward(pos[d][j], spot, Math.min(dist(pos[d][j], spot), 2)); } advance(1); fin(e, 1); // (the marker stays in front, as far as their legs take them)
      if (dist(pos[k][i], hp) <= 5.5) P.hot = { by: j, margin: span(-0.2, 0.6) };
    } else if (pick === 'run') { // by them: the hands were up, the feet were not
      e.res = 'by'; P.beat[j] = now + T.recover; P.mk = -1; P.drive = true; pos[k][i] = inCourt(toward(c, hp, Math.min(6, Math.max(0, dh - 3)))); advance(0.8); fin(e, 0.8); ballWatch(2);
    } else if (def === 'chase') { e.res = 'stay'; P.dead = true; advance(0.9); fin(e, 0.9); } // stayed with: the space is gone, and so is the dribble
    else { // dodged: a moment unmarked
      e.res = 'dodge'; P.beat[j] = now + T.jukeFree; P.mk = -1; P.moment = now + T.jukeFree + 0.3; const side = c[1] > WID / 2 ? -1 : 1;
      pos[k][i] = onMove ? inCourt((() => { const f = toward(c, hp, Math.min(5, Math.max(0, dh - 6))); return [f[0], f[1] + side * 2.5]; })()) : inCourt([c[0], c[1] + side * 3.5]); advance(0.7); fin(e, 0.7); ballWatch(2); // (on the move: round them and on)
    }
    if (P.back && !isBack(k, pos[k][i])) crossed();
  }

  // ---- plays ----
  // DR-4, DR-17 to DR-20: the call (a second with the ball protected, the marker one go at it, unless it was called as
  // they set), then the play
  function callPlay(early, def) {
    const k = P.off, d = 1 - k, i = P.c, j = P.mk, eff = Math.min(P.sc, left()), W = TM[k].plays;
    const w = { reset: i === 0 ? 0.3 : 1.4, screen: i <= 2 ? W.screen : 0, givego: W.givego, loop: i !== 1 && eff > 11 ? W.loop : 0, triangle: eff > 12 ? W.triangle : 0, wing: i !== 2 && eff > 9 ? W.wing : 0 };
    const play = rng.weighted(['reset', ...PLAYS], (x) => w[x]), e = push('play', { play, who: i, by: j, early, def });
    P.plays++; P.play = play;
    const stripped = (p) => { if (!rng.chance(p * (0.5 + pl(d, j).hands))) return false; return true; };
    if (!early) { advance(T.callSecs); if (def === 'steal' && stripped(T.playSteal * T.callSecs)) { e.res = 'strip'; fin(e); return turn(d, j); } }
    fin(e);
    if (play === 'reset') return passTo(i === 0 ? 1 : 0, { safe: true }); // DR-18: the pass back, never cut out
    if (play === 'screen') { // DR-20: a race: the big has to get there while the carrier still has it
      const scr = dist(pos[k][3], pos[k][i]) <= dist(pos[k][4], pos[k][i]) ? 3 : 4, sd = P.man.indexOf(scr);
      const wait = clamp(dist(pos[k][scr], pos[d][j]) / vel(k, scr) - (early ? 1 : 0), 0.4, 3);
      go[k][scr] = toward(pos[d][j], pos[k][scr], 1.5);
      const e2 = push('screen', { scr, who: i, by: j, res: 'stay' });
      if (wait > 1.2 && stripped(T.playSteal * wait)) { e2.res = 'strip'; advance(wait * 0.6); clearGo(); fin(e2, wait * 0.6); return turn(d, j); }
      advance(wait); clearGo();
      const take = !zone(d) && sd >= 0 && rng.chance(T.switch);
      if (take) { e2.res = 'take'; P.man[sd] = i; P.man[j] = scr; P.mk = sd; P.mis = true; P.lost[j] = now + 0.8; pos[k][i] = inCourt(toward(pos[k][i], hoop(k), 4)); }
      else { P.beat[j] = now + T.recover + 0.4; P.mk = -1; P.drive = true; pos[k][i] = inCourt(toward(pos[k][i], hoop(k), 5)); }
      P.wob[scr] = [SET[4][0] - SET[scr][0], -SET[scr][1] + (pos[k][scr][1] > WID / 2 ? 3 : -3) * dirOf(k, q)]; // (the screener rolls to the rim)
      advance(0.5); return fin(e2, wait + 0.5);
    }
    if (play === 'givego') { // pass, cut, and take it back if the cutter's defender watched the ball
      const r = [0, 1, 2, 3, 4].filter((x) => x !== i).reduce((a, b) => (dist(pos[k][a], pos[k][i]) <= dist(pos[k][b], pos[k][i]) ? a : b));
      passTo(r, {}); if (P.off !== k || P.c !== r) return;
      const free = rng.chance(T.giveGo * (zone(d) ? 0.5 : 1) * (1 + tired(d, j))), e2 = push('cut', { who: i, free });
      if (free) P.lost[j] = now + 1.6;
      go[k][i] = toward(hoop(k), pos[k][i], 3.5); advance(0.9); clearGo(); fin(e2, 0.9);
      if (free) passTo(i, {});
      return;
    }
    if (play === 'loop') { // a shooter round the baseline to the far wing, off the bigs
      const sh = 1, dj = P.man.indexOf(sh), free = rng.chance(T.loopFree * (zone(d) ? 0.7 : 1) * (1 + (dj >= 0 ? tired(d, dj) : 0))), e2 = push('cut', { who: sh, free, loop: true });
      P.flip[sh] = !P.flip[sh]; if (free && dj >= 0) P.lost[dj] = now + T.loopSecs + 0.9;
      if (stripped(T.playSteal * T.loopSecs * 0.6)) { e2.res = 'strip'; advance(T.loopSecs * 0.5); fin(e2, T.loopSecs * 0.5); return turn(d, j); }
      advance(T.loopSecs); fin(e2, T.loopSecs); return passTo(sh, {});
    }
    if (play === 'wing') { // the small forward off the big's back and along the baseline to the rim: a pass over the top if their defender was caught
      const sf = 2, dj = zone(d) ? -1 : P.man.indexOf(sf), free = rng.chance(T.wingFree * (zone(d) ? 0.7 : 1) * (1 + (dj >= 0 ? tired(d, dj) : 0))), e2 = push('cut', { who: sf, free, wing: true });
      if (free && dj >= 0) P.lost[dj] = now + T.wingSecs + 1.2;
      go[k][sf] = toward(hoop(k), pos[k][sf], 3.5);
      if (stripped(T.playSteal * T.wingSecs * 0.6)) { e2.res = 'strip'; advance(T.wingSecs * 0.5); clearGo(); fin(e2); return turn(d, j); }
      advance(T.wingSecs); fin(e2);
      if (free) { passTo(sf, {}); if (P && P.off === k && P.c === sf && dist(pos[k][sf], hoop(k)) < 9) pos[k][sf] = toward(hoop(k), pos[k][sf], 3.5); } // (caught at the rim, if the cut got them there)
      return clearGo();
    }
    P.tri = 3; // the triangle: quick short passes on one side until someone is open
  }
  function triangle() {
    const k = P.off, d = 1 - k, i = P.c, ring = [0, 1, 3].includes(i) ? [0, 1, 3] : [0, 2, 3], j = ring[(ring.indexOf(i) + 1) % 3] ?? 0, dj = P.man.indexOf(j);
    P.tri--; if (rng.chance(T.triLate * (zone(d) ? 1.3 : 1) * (1 + (dj >= 0 ? tired(d, dj) : 0))) && dj >= 0) { P.lost[dj] = now + 1.3; P.tri = 0; }
    passTo(j, { safe: P.tri === 2 });
  }

  // ---- one step of play ----
  function step() {
    const k = P.off;
    if (P.back && P.back8 >= T.backSecs) return viol('eight');
    if (P.putback) { P.putback = false; const lk = lookOf(P.c); return shoot(P.c, { look: lk.look === 'open' ? 'covered' : 'marked', by: lk.by }); }
    if (P.hot) { const h = P.hot; return rimFace(h.by, h.margin); }
    const must = Math.min(P.sc, left()) <= T.rush; // DR-21: the clock running down: the shot goes up
    if (P.tri > 0) { if (!must && lookOf(P.c).look !== 'open') return triangle(); P.tri = 0; }
    assign();
    const c = pos[k][P.c], m = P.mk >= 0 ? pos[1 - k][P.mk] : null, on2 = m && dist(c, m) <= T.markAt;
    if (on2 && P.drive && dist(c, hoop(k)) <= 10) { // DR-16: a helper in the way of a drive: dish it, or take it to them
      const by = P.mk, old = P.man.findIndex((a, x) => x !== by && P.lost[x] > now), left2 = old >= 0 ? P.man[old] : -1;
      if (left2 >= 0 && left2 !== P.c && rng.chance(T.dish * (0.4 + pl(k, P.c).pass))) return passTo(left2, {});
      return rimFace(by, span(-0.4, 0.5) + (P.pick === 'sit' ? 0.3 : 0) + (zone(1 - k) ? 0.2 : 0));
    }
    if (on2) return face();
    P.tri = 0; return free();
  }

  // ---- the match ----
  for (;;) {
    t = 0; len = (q <= 4 ? T.periodMins : T.otMins) * 60; tf = [0, 0];
    if (q === 3) { tos[0] = T.timeouts; tos[1] = T.timeouts; } if (q > 4) { tos[0] = Math.max(tos[0], 1); tos[1] = Math.max(tos[1], 1); }
    fin(push('period', { off: -1 }), 0, 0.01);
    if (q === 1 || q > 4) tipoff(); else { ref = [LEN / 2 + 6, REF_Y]; refGo = null; coach(); fin(push('line', { off: -1 }), 0, 0.01); sideIn(arrow, [LEN / 2, 0]); arrow = 1 - arrow; }
    for (let guard = 0; t < len && guard < 6000; guard++) step();
    P = null; clearGo(); fin(push('end', { off: -1 }), 0, 0.01);
    if (q >= 4 && score[0] !== score[1]) break;
    for (const k of [0, 1]) for (const st of S[k]) st.wind = Math.min(1, st.wind + (q === 2 ? T.halfWind : T.breakWind));
    q++; if (q > 12) break;
  }
  const winner = score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : rng.int(2);
  return { seed, s, teams, ev, score, lines, winner, periods: q, players: S.map((side) => side.map((st) => ({ pts: st.pts, pf: st.pf, secs: Math.round(st.secs) }))) };
}

// ---------- the bets ----------
// The ladder, each a longer price than the one before: to win; to win by the smaller margin; to win by the bigger.
export const DH_MARKETS = ['win', 'by6', 'by12'];
// (the tuned margins; the match a bet will watch: the one the seed plays (lite: without where everyone stood, for a
// match nobody watches), the strengths a side priced at p is played at calibrated so it wins about p of the time, BK-1)
const BETS = teamBets(simulate, DH_MARKETS, () => [H().byLow ?? 6, H().byHigh ?? 12], CALIBRATION.dribblehoops, 0x7f4a7c15, 'dribblehoops');
export const hoopHit = BETS.hit, strengthsFor = BETS.strengthsFor, script = BETS.script, hoopChances = BETS.chances;

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, scene, cam, ... } in seconds from the screen turning on. scene: 'ad' | 'card' (card:
// 'pre' | 'five' | 'half' | 'result') | 'court' (the match, from cam: 'court' the centre-court camera, or a close one:
// 'tip' | 'ft' | 'baseline' | 'ball' | 'bench') | 'desk' | 'final'. A beat of play carries its event (e, and i: where it
// is in the match), where everyone stood at its start and its end (p0, p1), the game clock and the shot clock through
// it (clock, sc: [from, to]), and the game as the bar shows it (q, score, tf: fouls this period, tos: timeouts left,
// off, on: who is on the court); rp: a replay shown over it ({ i: the event shown again, t0, dur }) while the walk up
// goes on underneath; call (the line under the bar from here on: { key, team, who, who2, n }), hype (0 … 1), cheer
// (which side that moment was good for: the crowd is the home side's), ref (the referee's signal).
// Play is shown as it happens (an event's rt seconds); the game clock runs faster than that (its dt), at the phase's rate.
export const PRE_SECS = 7, CARD_SECS = 5, REPLAY_SECS = 2.6, INTRO_SECS = 3.4, RUNOUT_SECS = 5.6, CLEAR_SECS = 3.6, ANTHEM_SECS = 8;
const END_OF = ['tv.dh.call.end1', 'tv.dh.call.half', 'tv.dh.call.end3', 'tv.dh.call.full'];
// DB-22: what a player does in a play is called as it happens; a play's own name never is
const CUT_CALL = { givego: 'tv.dh.call.cuts', loop: 'tv.dh.call.loop', wing: 'tv.dh.call.wing' };
const MIN_DUR = { shot: 0.8, pass: 0.32, face: 0.7, adv: 0.3, reb: 0.45, loose: 0.5, play: 0.4, screen: 0.6, cut: 0.5, inb: 0.9 };
// what makes the highlights: a dunk, a three, a basket through a foul, a shot at the buzzer, a block
export const isHighlight = (e) => e.act === 'shot' && ((e.res === 'make' && (e.kind === 'dunk' || e.pts === 3 || e.buzzer)) || e.res === 'and1' || e.res === 'block');
// a great defensive play, shown again at the next break in play
const stopOf = (e) => (e.act === 'shot' && (e.res === 'block' || e.res === 'charge')) || (e.act === 'face' && e.res === 'strip') || (e.act === 'pass' && e.res === 'cut');
const DEAD = new Set(['lineup', 'timeout', 'huddle', 'break', 'fetch', 'carry', 'inb', 'whistle', 'buzzer']);
export const periodSecs = (q) => (q <= 4 ? H().periodMins : H().otMins) * 60;
export function broadcast(m) {
  const T = H(), rng = new RNG((m.seed ^ 0x51ed270b) >>> 0), beats = [], clips = [], pace = T.pace || 1, E = m.ev;
  const st = { q: 1, score: [0, 0], tf: [0, 0], tos: [T.timeouts, T.timeouts], off: -1, on: [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4]], has: [-1, -1] }, pts = [Array(10).fill(0), Array(10).fill(0)];
  const tops = () => pts.map((side) => { const who = side.indexOf(Math.max(...side)); return { who, n: side[who] }; });
  let subAt = null, fromBench = false, t = 0, call = null, last = E.find((e) => e.pos)?.pos || null, lastRef = E.find((e) => e.ref)?.ref || null, clk = 0, scl = T.shotClock, finale = 0, cutAt = -9, cam = 'court', pending = null, over = null, run = { team: -1, n: 0 };
  // BC-31 the cuts are cameras on the game going on, never time taken from it: a cut to a coach, to the bench for a
  // change, a stop shown again, rides on the beats of play after it (cut: { cam, team, call, until }; rpOn: a replay
  // { i, t0, dur } shown over them), the game going on under it
  let cut = null, rpOn = null;
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'court', cam: 'court', call, hype: 0.25, cheer: -1, ref: null, clock: [clk, clk], sc: [scl, scl], q: st.q, score: st.score.slice(), tf: st.tf.slice(), tos: st.tos.slice(), off: st.off, on: st.on, has: st.has, p0: last, p1: last, r0: lastRef, r1: lastRef, ...o };
    // (only over the ball dead: the walk to the line, the bench, the ball fetched and thrown in; never over a free
    // throw or play, which ends it)
    const dead = DEAD.has(kind) || (kind === 'adv' && !o.e?.brk);
    if (rpOn && (!dead || t >= rpOn.t0 + rpOn.want - 0.05 || t + dur - rpOn.t0 > rpOn.want + 2 || b.scene !== 'court')) rpOn = null; else if (rpOn && !b.rp) { b.rp = rpOn; rpOn.dur = t + dur - rpOn.t0; } // (it runs to the end of the beat it is over: in and out on a cut)
    if (cut && (!dead || t >= cut.until - 0.05 || b.scene !== 'court')) cut = null;
    if (cut && b.cam === 'court') { b.cam = cut.cam; b.team = cut.team; if (cut.change) b.change = { e: cut.change, t0: subAt.t0, dur: subAt.dur }; if (cut.yell) b.yell = true; if (cut.call) { b.call = cut.call; cut.call = null; } } else if (cut && t >= cut.until - 0.05) cut = null;
    if (!o.e || kind !== o.e.act || kind === 'sub') { cam = 'court'; cutAt = t; } // (a break in play: back to centre court after it)
    beats.push(b); t += dur; call = b.call; return b;
  };
  const cast = { ref: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] }, ads = adReel(rng, add);
  const id = (e, team, slot) => (slot >= 0 ? e.on?.[team]?.[slot] ?? slot : -1);
  // a beat of play: its event, at the clock's speed (and never so quick it cannot be seen)
  const live = (e, i, o = {}) => {
    const dur = Math.max(MIN_DUR[e.act] || 0.3, e.rt) + (e.still || 0);
    if (over && i <= over.until) { o.rp = over; if (over.t0 == null) over.t0 = t; over.dur = t + dur - over.t0; } else over = null;
    const waits = e.act === 'fetch' || e.act === 'carry' || (e.act === 'inb' && e.kind === 'base'); // (the shot clock waits for the throw-in to be touched)
    const b = add(e.act, dur, { e, i, clock: [e.t, e.t + e.dt], sc: waits ? [e.sc, e.sc] : [e.sc, e.sc - e.dt], p1: e.pos, r1: e.ref || lastRef, off: e.off, cam, ...o });
    last = e.pos; if (e.ref) lastRef = e.ref; clk = e.t + e.dt; scl = waits ? e.sc : e.sc - e.dt; st.score = e.score.slice(); st.off = e.off; st.has = [e.off1, e.c1];
    if (e.act === 'ft' && e.made) pts[e.team][id(e, e.team, e.who)]++; if (e.act === 'shot' && (e.res === 'make' || e.res === 'and1')) pts[e.off][id(e, e.off, e.who)] += e.pts;
    return b;
  };
  // a defensive play shown again, at a break in play
  const again = () => { if (pending && clk - pending.at < 45 || pending?.q !== st.q && pending) rpOn = { i: pending.i, t0: t, dur: 0, want: REPLAY_SECS }; pending = null; }; // (over the stoppage that follows: the walk to the line, the bench, the throw-in)
  const cutTo = (to, must = false) => { if (to === cam) return true; if (!must && t - cutAt < 2) return false; cam = to; cutAt = t; return true; };
  ads(3);
  add('pre', PRE_SECS, { scene: 'card', card: 'pre', call: { key: 'tv.dh.call.shortly' } });
  // DB-37: the visitors introduced one at a time during their shootaround, each with a card of their season; then they
  // clear the floor for their bench, and a commercial. The home side in the dark, one at a time out of their bench into
  // a spotlight with their card. The anthem with both benches lined up; a commercial; the tip-off.
  for (let who = 0; who < 5; who++) add('intro', INTRO_SECS, { scene: 'warm', team: 0, who, hype: 0.3, cheer: -1 });
  add('clear', CLEAR_SECS, { scene: 'warm', team: 0, hype: 0.25 });
  ads(1);
  for (let who = 0; who < 5; who++) add('intro', RUNOUT_SECS, { scene: 'lights', team: 1, who, hype: 1, cheer: 1 }); // (out of the tunnel, through the team for high fives, into the light: the crowd going nuts)
  add('anthem', ANTHEM_SECS, { scene: 'anthem', hype: 0.1 });
  ads(1);
  for (let i = 0; i < E.length; i++) {
    const e = E[i], nx = E.slice(i + 1, i + 4).find((x) => x.act !== 'sub'), d = 1 - e.off;
    if (e.on) st.on = e.on;
    if (e.act === 'line' && fromBench && e.pos) { // (BC-31 out of a huddle with no break between: back out from the benches to their places, seen)
      const huddled = Array(20).fill(0).map((_, j) => { const tm = j < 10 ? 0 : 1, i = (j % 10) >> 1, a = (i - 2) * 0.5; return j % 2 ? WID + 0.5 - Math.cos(a) * 3.5 : [70, 24][tm] + Math.sin(a) * 7; });
      add('lineup', 3.2, { p0: huddled, p1: e.pos, r1: e.ref || lastRef, e: null, hype: 0.5 }); fromBench = false; last = e.pos; if (e.ref) lastRef = e.ref; if (E[i + 1]?.act !== 'ft') continue;
    }
    if (e.act === 'line') { // everyone takes their places: for free throws it is seen (the walk to the line); out of a huddle or a break it happened while the picture was elsewhere
      // (… and for free throws the referee jogs the ball to the baseline: the line waits for him)
      if (E[i + 1]?.act === 'ft' && last) { let far = 0; for (let n = 0; n < 20; n += 2) far = Math.max(far, Math.hypot(e.pos[n] - last[n], e.pos[n + 1] - last[n + 1])); add('lineup', Math.max(clamp(far / 11, 1.2, 9), (e.walk || 0) + 0.5), { p1: e.pos, r1: e.ref || lastRef, e: null, hype: 0.3, ft: E[i + 1] }); }
      last = e.pos; if (e.ref) lastRef = e.ref; continue;
    }
    if (e.act === 'period') { st.q = e.q; st.tf = [0, 0]; clk = 0; if (e.q === 3) st.tos = [T.timeouts, T.timeouts]; if (e.q > 4) st.tos = st.tos.map((x) => Math.max(1, x)); continue; }
    if (st.q >= 4 && !finale && e.t >= periodSecs(st.q) - 60) finale = t;
    if (e.act === 'tip') { live(e, i, { hype: 0.6, ref: 'toss', call: { key: 'tv.dh.call.tip', team: e.win } }); continue; }
    if (e.act === 'sub') { // one beat on the bench for a change (the first of a batch), named
      if (e.why === 'fouls' || (e.why !== 'back' && E[i - 1]?.act !== 'sub' && rng.chance(0.4))) { cut = { cam: 'bench', team: e.team, until: t + 2.6, change: e, call: { key: e.why === 'fouls' ? 'tv.dh.call.sits' : 'tv.dh.call.sub', team: e.team, who: e.now, who2: e.was } }; subAt = { e, t0: t, dur: 2.6 }; }
      continue;
    }
    if (e.act === 'to') {
      st.tos[e.team] = e.left; again();
      add('timeout', 7.5, { cam: 'bench', team: e.team, ref: 'timeout', hype: 0.6, call: { key: 'tv.dh.call.timeout', team: e.team } });
      if (!(st.q >= 4 && periodSecs(st.q) - clk <= 60)) ads(1); else { add('huddle', 5, { cam: 'bench', team: 1 - e.team, hype: 0.8 }); fromBench = true; } // (no break to hide it: they walk back out from the huddles, BC-31)
      cutAt = t; continue;
    }
    if (e.act === 'end') {
      const fin = e.q >= 4 && e.score[0] !== e.score[1];
      clk = periodSecs(e.q); add('buzzer', 2.2, { e, ref: 'end', hype: fin ? 1 : 0.5, call: { key: fin ? 'tv.dh.call.full' : e.q >= 4 ? 'tv.dh.call.overtime' : END_OF[e.q - 1] } }); again();
      if (fin) break;
      add('break', 7, { cam: 'bench', team: e.q % 2, hype: 0.3 });
      if (e.q === 2) { add('desk', 4.5, { scene: 'desk' }); add('half', CARD_SECS, { scene: 'card', card: 'half', tops: tops() }); ads(3); } else ads(1);
      cam = 'court'; cutAt = t; continue;
    }
    if (e.act === 'foul') {
      st.tf[e.team] = e.tf;
      add('whistle', e.still, { e, i, ref: e.kind === 'charge' ? 'charge' : e.kind === 'block' ? 'blocking' : 'foul', hype: 0.5, cheer: 1 - e.team,
        call: e.out ? { key: 'tv.dh.call.fouledout', team: e.team, who: e.id } : e.kind === 'charge' ? { key: 'tv.dh.call.charge', team: e.team, who: e.id } : e.shots ? { key: 'tv.dh.call.foul', team: e.team, who: e.id, n: e.shots } : { key: 'tv.dh.call.foul0', team: e.team, who: e.id } });
      again(); continue;
    }
    if (e.act === 'ft') {
      live(e, i, { hype: 0.45, cheer: e.made ? e.team : 1 - e.team, ref: 'ft', call: { key: e.made ? 'tv.dh.call.ftmake' : 'tv.dh.call.ftmiss', team: e.team, who: id(e, e.team, e.who), n: e.n } });
      continue;
    }
    if (e.act === 'viol') { live(e, i, { ref: e.kind, hype: 0.5, cheer: d, call: { key: e.kind === 'shot' ? 'tv.dh.call.shotclock' : 'tv.dh.call.eight' } }); again(); continue; }
    // ---- live play ----
    const o = {};
    if (e.act === 'inb') {
      if (e.kind === 'base' && run.n >= 10 && run.said !== run.n) { o.call = { key: 'tv.dh.call.run', team: run.team, n: run.n }; run.said = run.n; }
      else if (e.kind === 'base' && e.pick === 'full') o.call = { key: 'tv.dh.call.press', team: d };
      else if (e.kind === 'play') { o.call = { key: 'tv.dh.call.inbounds', team: e.off, n: Math.max(0, Math.round((periodSecs(e.q) - e.t) * 10) / 10) }; o.hype = 0.8; }
    } else if (e.act === 'adv') { if (e.brk && E[i - 1]?.act !== 'adv') { o.call = { key: 'tv.dh.call.break', team: e.off, who: id(e, e.off, e.who) }; o.hype = 0.6; o.cheer = e.off; } }
    else if (e.act === 'face') {
      if (e.res === 'strip') { o.call = { key: 'tv.dh.call.steal', team: d, who: id(e, d, e.by) }; o.hype = 0.8; o.cheer = d; }
      else if (e.res === 'dodge' && e.jk === 'spin') { o.call = { key: 'tv.dh.call.spins', team: e.off, who: id(e, e.off, e.who), who2: id(e, d, e.by), other: d }; o.hype = 0.55; }
      else if (e.res === 'dodge' && e.jk === 'cross') { o.call = { key: 'tv.dh.call.crosses', team: e.off, who: id(e, e.off, e.who) }; o.hype = 0.5; }
      else if (e.res === 'by') { o.call = { key: 'tv.dh.call.drives', team: e.off, who: id(e, e.off, e.who) }; o.hype = 0.5; }
    }
    else if (e.act === 'pass') {
      if (e.res === 'tip') { o.call = { key: 'tv.dh.call.tipped', team: d, who: id(e, d, e.by) }; o.hype = 0.5; }
      else if (e.over) { o.call = { key: 'tv.dh.call.over', team: e.off }; o.hype = 0.5; }
      else if (e.res === 'ok' && E[i - 1]?.act === 'cut' && E[i - 1].free && E[i - 1].who === e.to && !E[i - 1].loop && !E[i - 1].wing) o.call = { key: 'tv.dh.call.back', team: e.off, who: id(e, e.off, e.to) }; // (the give and go: the cutter gets it back)
    } else if (e.act === 'cut') { const kind = e.loop ? 'loop' : e.wing ? 'wing' : 'givego'; o.call = { key: CUT_CALL[kind], team: e.off, who: id(e, e.off, e.who) }; }
    else if (e.act === 'screen') o.call = { key: 'tv.dh.call.screen', team: e.off, who: id(e, e.off, e.scr) };
    else if (e.act === 'reb') { o.call = { key: e.bat ? 'tv.dh.call.batted' : e.offb ? 'tv.dh.call.oreb' : 'tv.dh.call.reb', team: e.team, who: id(e, e.team, e.slot) }; o.hype = e.bat ? 0.5 : 0.4; }
    else if (e.act === 'shot') {
      const who = id(e, e.off, e.who), made = e.res === 'make' || e.res === 'and1';
      o.call = e.res === 'block' ? { key: 'tv.dh.call.block', team: d, who: id(e, d, e.by) } : e.res === 'charge' || e.res === 'foul' ? call
        : e.res === 'and1' ? { key: 'tv.dh.call.andone', team: e.off, who } : !made ? { key: 'tv.dh.call.miss', team: e.off, who }
        : e.buzzer ? { key: 'tv.dh.call.buzzer', team: e.off, who } : e.kind === 'dunk' ? { key: 'tv.dh.call.slam', team: e.off, who } : e.pts === 3 ? { key: e.step ? 'tv.dh.call.stepback' : 'tv.dh.call.three', team: e.off, who }
        : e.kind === 'layup' && e.sc > T.orebClock - 0.5 && E[i - 1]?.act === 'reb' ? { key: 'tv.dh.call.putback', team: e.off, who } : e.bank ? { key: 'tv.dh.call.glass', team: e.off, who } : e.kind === 'layup' ? { key: 'tv.dh.call.layup', team: e.off, who } : { key: 'tv.dh.call.scores', team: e.off, who };
      o.hype = made ? (e.kind === 'dunk' || e.buzzer || e.res === 'and1' ? 1 : e.pts === 3 ? 0.9 : 0.7) : e.res === 'block' ? 0.85 : 0.4; o.cheer = made ? e.off : e.res === 'miss' ? -1 : d;
      o.ref = made ? (e.pts === 3 ? 'three' : 'two') : null; o.made = made;
      if (made) { if (run.team === e.off) run.n += e.pts; else run = { team: e.off, n: e.pts }; }
    }
    if ((e.act === 'pass' || e.act === 'inb') && e.res === 'cut') { o.call = { key: 'tv.dh.call.cut', team: d, who: id(e, d, e.by) }; o.hype = 0.8; o.cheer = d; }
    // the director: live play is centre court's; the close cameras are for breaks in play and for replays
    cutTo('court', true);
    const b = live(e, i, o);
    // AD-10 a ball out of bounds: often a close camera on the coach of the side that lost it, pointing and yelling
    if (e.act === 'loose' && e.oob && rng.chance(0.7)) cut = { cam: 'coach', team: 1 - e.team, until: t + 2.8, yell: true };
    if (isHighlight(e)) clips.push({ t0: beats.at(-2)?.e && beats.at(-2).scene === 'court' ? beats.at(-2).t : b.t, t1: t, team: e.off, i });
    if (stopOf(e) || (e.act === 'shot' && e.res === 'and1')) pending = { i, at: clk, q: st.q };
    // a basket, shown again while the ball is thrown in and walked up, if there is time: not against a press
    // (the referee bringing the ball out, the throw-in and the walk up)
    const inb = E.slice(i + 1, i + 6).find((x) => x.act === 'inb');
    if (e.act === 'shot' && e.res === 'make' && nx?.act === 'fetch' && inb?.kind === 'base' && inb.pick !== 'full' && inb.res === 'ok') {
      let j = i + 1, secs = 0; while (j < E.length && secs < T.replaySecs && (E[j].act === 'fetch' || E[j].act === 'carry' || E[j].act === 'inb' || (E[j].act === 'adv' && !E[j].brk && !E[j].step))) { secs += Math.max(MIN_DUR[E[j].act] || 0.3, E[j].rt); j++; }
      if (secs >= 2) over = { i, until: j - 1, t0: null, dur: 0 };
    }
  }
  return signOff(add, beats, finale, pace, m, cast, clips, { key: 'tv.dh.call.wins', team: m.winner });
}
// the highlights of a broadcast: each a clip [t0, t1], from the move before the shot through the crowd
export const highlights = (bc) => bc.clips;
