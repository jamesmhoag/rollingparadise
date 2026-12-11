// Prize Packing: the Sports Book's wrestling, played out for its TV. Pure logic, no DOM (docs/SPORTS-TV.md,
// docs/PACKING-STATES.md).
//
// Every packer has four PAST stats (power, agility, speed, technique), one strong, one weak and two in the middle,
// and every body part goes with one of them: the waist with power, the leg with speed, the head with technique, the arm
// with agility. A match is a run of shoots, each in phases:
//   Phase 0, circling: both packers pick a way to move (speed forward, agility back, power low, technique round). It
//     decides who gets the aggression (CIRCLE): the same way, no match and they circle again (both speed run past each
//     other, both power never close, both technique and both agility circle the same way); agility and speed, or
//     power and technique, no match either (each moves as they meant to); otherwise one takes it, by a counter (power
//     over speed, technique over agility) or by catching the other's escape (agility over power, speed over technique).
//     Circling is no matchup: the stats do not touch it.
//   Phase 1, first contact (the first of the three PAST checks): the aggressor grabs a part (the arm by agility, the
//     leg by speed, the waist by power, the head by technique); the defender answers with an element. The same as the
//     grab: the grab is in (a takedown into that grip; the aggressor never loses picking what the defender picks). The
//     grab's counter (COUNTER: technique against the arm, power against the leg, speed against the waist, agility
//     against the head): the defender takes it over, into their own grip of the counter's part. Either of the other
//     two: an escape, back to circling, the escaper backing off and the aggressor closing the gap.
//   Phase 2 and on (the other two checks): the grip is set and the holder is the aggressor; they go for a part and
//     the grip and the part make the hold (HOLDS), then work a part for the finish (a pin or a submission). The held
//     packer cannot answer with the element of the part held.
// The stats: when the aggressor is stronger than the defender in the element the defender answered with, it goes the
// aggressor's way a step: a counter is only an escape, and an escape is caught (the aggressor goes on a phase).
// Backed off the mat: whoever goes out of the ring gives the other a point. With no finish, the score decides.
//
// simulate() plays a match from a seed; script() finds the match that ends with the winner drawn from the odds;
// broadcast() lays a match out as timed beats for the screen and frame() reads it at a moment.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { ANIMALS, pastOf } from '../content/packers.js';

// the four parts: each phase is a guess between them (text: `packing.part.<id>`, the grab `packing.move.<id>`, the
// defense at neutral `packing.guard.<id>`), and the PAST element that goes with each (text: `packing.el.<id>`)
export const PARTS = ['waist', 'leg', 'head', 'arm'];
export const ELEMENTS = ['pwr', 'spd', 'tch', 'agi'];
// the PAST stats in their own order (a packer's past: [power, agility, speed, technique])
export const PAST = ['pwr', 'agi', 'spd', 'tch'];
export const statOf = (past, part) => (past ? past[PAST.indexOf(ELEMENTS[part])] ?? 5 : 5);
// the holds that go on through the air (a slam, a throw, a trip): the defender up off the mat and down again
export const AIR_HOLDS = new Set(['suplex', 'trip', 'leglift', 'legslam', 'frontslam', 'dragsweep', 'headthrow']);
// each grab's counter (by index): the waist (power) by speed, the leg (speed) by power, the head (technique) by
// agility, the arm (agility) by technique. The other two answers are its escapes.
export const COUNTER = [1, 0, 3, 2];
export const OPPOSITE = COUNTER; // (the part a move is turned through)
export const escapesOf = (m) => [0, 1, 2, 3].filter((x) => x !== m && x !== COUNTER[m]);
// Circling (phase 0): what each element beats when both pick (by index): power counters speed, speed catches
// technique's escape, technique counters agility, agility catches power's escape. The pairs that beat neither way
// (power and technique, speed and agility) are no match, each moving as they meant to.
export const CIRCLE_BEATS = [1, 2, 3, 0];
export const CIRCLE_HOW = ['counter', 'catch', 'counter', 'catch'];
// → { res: 'circle' (the same: no match), 'pass' (no match, each their own way) or 'win', w (who takes the aggression), how }
export function circleOutcome(x, y) {
  if (x === y) return { res: 'circle', w: null, how: ['standoff', 'runpast', 'circle', 'circle'][x] };
  if (CIRCLE_BEATS[x] === y) return { res: 'win', w: 0, how: CIRCLE_HOW[x] };
  if (CIRCLE_BEATS[y] === x) return { res: 'win', w: 1, how: CIRCLE_HOW[y] };
  return { res: 'pass', w: null, how: 'pass' };
}
// how far each element moves its packer in circling, along the way they face (speed in, agility back)
const CIRCLE_STEP = [0, 6, 0, -6];
// who a shoot's points went to (folkstyle, SC-1): the escaper on an escape, the reverser on a reversal (a counter), the
// aggressor otherwise
export const scorerOf = (e) => (e.res === 'reverse' || e.res === 'escape' ? 1 - e.att : e.att);
// the holds: from each grip, going for each part → [id, how it finishes: 'pin' or 'sub' (a submission)] (text:
// `packing.hold.<id>`)
export const HOLDS = {
  waist: { waist: ['suplex', 'pin'], arm: ['armlock', 'sub'], leg: ['trip', 'sub'], head: ['nelson', 'sub'] },
  leg: { leg: ['leglift', 'pin'], arm: ['fireman', 'sub'], waist: ['legslam', 'pin'], head: ['legcrank', 'pin'] },
  head: { head: ['headlock', 'pin'], arm: ['halfnelson', 'pin'], leg: ['cradle', 'pin'], waist: ['frontslam', 'pin'] },
  arm: { arm: ['armbar', 'sub'], waist: ['armwrap', 'sub'], leg: ['dragsweep', 'pin'], head: ['headthrow', 'pin'] },
};
export const HOLD_IDS = Object.values(HOLDS).flatMap((row) => Object.values(row).map(([id]) => id));
// the hold a grip (a part's index) makes going for a part (an index), and how a hold finishes
export const holdAt = (grip, part) => HOLDS[PARTS[grip]][PARTS[part]][0];
export const finishOf = (hold) => Object.values(HOLDS).flatMap(Object.values).find(([id]) => id === hold)?.[1];
const P = () => TUNING.packing;
// the seconds each shoot takes off the clock
export const shootSecs = () => P().roundClock / Math.max(1, P().shoots);
// SC-1 folkstyle scoring: a takedown (control from neutral, by a grab or by countering one) 3; an escape (out from under
// to neutral) 1 to the escaper; a reversal (from underneath to on top) 2; a near fall when a hold that puts the back to
// the mat goes on, 2, 3 or 4 by how long the back is held there. No points for an escape at first contact (nothing was
// held) or for a submission hold going on (it threatens the tap, not the back).
export const PTS = { takedown: () => P().ptsTakedown ?? 3, escape: () => P().ptsEscape ?? 1, reversal: () => P().ptsReversal ?? 2 };
// SC-2 stalling: going out of the ring is fleeing the mat. The first time a warning; then a point, a point, two points
// to the other packer; the next time disqualified. → [points, disqualified]
export const stallAt = (n) => { const L = P().stalling ?? [0, 1, 1, 2]; return n < L.length ? [L[n], false] : [0, true]; };
// SC-3 how a won match is classed: a fall (pin or submission), technical fall (a 15-point lead), disqualification, or on
// points after the periods: a major decision (by 8 to 14) or a decision (1 to 7); level, sudden victory
export const classOf = (m) => m.end;

// ---------- PA-4 the packers on the day: effective stats ----------
// A packer's PAST as it plays at a moment: their stat worn down by fatigue (0 fresh … 1 spent) and lifted or dragged by
// momentum (−1.5 … 1.5, from the run of play). Nothing else touches it: no odds, no record, no streak.
export const effStat = (stat, fat, mom) => stat * (1 - (P().fatigueBite ?? 0.35) * fat) + mom;
// FT-2 fatigue by what happened, in units (fatigueUnit each), the same whichever element did it:
//   an escape (at first contact or out from under): +1 to both
//   a win (the move in): the winner +1, the one it went in on +2; every win past the first contact in a row (the hold
//     going on from the grip), the winner −1 (it lifts them), the other +2
//   a pin check (a part worked from a hold, a fall or not): the one underneath +2, the one on top +1
//   a counter: the counterer +1, the countered +2; a counter of a pin check, or of a submission or a slam going on
//     (the hold that leads to the fall), the counterer −1 (the lift of getting out of it), the countered +2
export const FATIGUE = { escape: [1, 1], win: [1, 2], winOn: [-1, 2], pinCheck: [1, 2], counter: [1, 2], bigCounter: [-1, 2] }; // [the one doing it, the other]

// where on the mat (px from the middle) a packer's body is from the pair's centre, and which end of the line they are on
export const BODY_OFF = 27; // (the crouch apart: 15 figure units either side, drawn at 1.8)
const sideOf = (who, swap) => ((who === 0) !== swap ? -1 : 1); // (-1: the near end, on the left side on; packer 0, unless the sides have changed)
// a grip from behind (the waist, the arm) goes round the one grabbed: the sides change
const BEHIND = (p) => p === 0 || p === 3;

// One match from a seed and the two packers' PAST stats ([power, agility, speed, technique] each; equal when not given).
// Pure (PU-1): nothing from the odds, the records or the streaks; the outcome is the two packers' choices, their PAST,
// where they are on the mat, their momentum and their fatigue. Chance is only in the choices (each packer picks as
// their own game leans, never knowing the other's pick).
// → { ex: [the shoots], score, winner, end, margin, pens, fat, first }, end: 'pin' | 'sub' | 'tech' | 'dq' | 'major' |
// 'decision' | 'sv' (sudden victory in overtime) | 'criteria'. Each shoot: { r (period; 3 and on: overtime), i, att,
// depth (0 first contact, 1 from a grip, 2 from a hold), grip, hold, move, guard, res, pts, nf (near-fall seconds),
// past ('blunt' | 'caught'), circ, x0, x, z0, z, th0, th, swapFrom, swap, out, pens: [{ who, pts, n, dq }], eff: the
// aggressor's and defender's effective stat in the element answered with }
export function simulate(seed, past = null) {
  const T = P(), rng = new RNG(seed), ex = [], score = [0, 0], all = [0, 1, 2, 3], edge = T.ringEdge ?? 60;
  const S = past || [[5, 5, 5, 5], [5, 5, 5, 5]], raw = (who, part) => statOf(S[who], part);
  const fat = [0, 0], mom = [0, 0], stalls = [0, 0], td = [0, 0], penPts = [0, 0], aggr = [0, 0];
  const eff = (who, part) => effStat(raw(who, part), fat[who], mom[who]);
  const tire = (who, kind) => { const [mine, theirs] = FATIGUE[kind], u = T.fatigueUnit ?? 0.03; fat[who] = clamp(fat[who] + mine * u, 0, 1); fat[1 - who] = clamp(fat[1 - who] + theirs * u, 0, 1); };
  // (momentum: a score lifts the scorer and drags the other; it fades a little with every exchange)
  const swingMom = (who, pts) => { mom[who] = clamp(mom[who] + 0.3 * pts, -1.5, 1.5); mom[1 - who] = clamp(mom[1 - who] - 0.15 * pts, -1.5, 1.5); };
  const fade = () => { for (const w of [0, 1]) mom[w] *= T.momentumFade ?? 0.8; };
  let att = 0, depth = 0, grip = -1, hold = null, end = null, winner = null, x = 0, z = 0, th = 0, swap = false, last = null;
  const scoreFor = (who, pts) => { if (!pts) return; score[who] += pts; last = who; swingMom(who, pts); };
  // CH-1 a packer's pick: their own stats as they stand, leaning to where they are stronger than the other (each knows
  // the other's game: the shadow matchup), away from what would wear them out tired, and off the elements they can't
  // use (held there). Near their edge nobody steps back.
  const pick = (who, opts, o = {}) => rng.weighted(opts, (m) => {
    const mine = eff(who, m), theirs = eff(1 - who, m);
    return Math.max(0.05, mine) ** 1.5 * (mine > theirs ? T.scoutLean ?? 1.6 : 1) * (o.edgy?.[who] && m === 3 ? 0.15 : 1);
  });
  let xOut = 0, zOut = 0;
  const bodyAt = (who) => { const o = sideOf(who, swap) * BODY_OFF; return [x + o * Math.cos(th), z + o * Math.sin(th)]; };
  const nearEdge = (who) => Math.hypot(...bodyAt(who)) > edge - 10;
  // SC-2 out of the ring: stalling, as stallAt says, and back to the middle
  // (fled: they took themselves out, backing off; driven out by the other's push it is only out of bounds, no call)
  const outCheck = (into, fled = [true, true]) => { for (const who of [0, 1]) if (Math.hypot(...bodyAt(who)) > edge) {
    if (!fled[who]) { (into.pens ||= []).push({ who, pts: 0, n: stalls[who], dq: false, bounds: true }); xOut = x; zOut = z; x = 0; z = 0; return who; }
    const [pts, dq] = stallAt(stalls[who]++), pen = { who, pts, n: stalls[who], dq }; (into.pens ||= []).push(pen);
    if (pts) { score[1 - who] += pts; penPts[1 - who] += pts; last = 1 - who; } mom[who] = clamp(mom[who] - 0.3, -1.5, 1.5);
    if (dq) { end = 'dq'; winner = 1 - who; }
    xOut = x; zOut = z; x = 0; z = 0; return who; } return null; };
  const along = (who, d) => { x = clamp(x + sideOf(who, swap) * d * Math.cos(th), -80, 80); z = clamp(z + sideOf(who, swap) * d * Math.sin(th), -80, 80); };
  // (backed off further by a fresher, rolling aggressor; with the edge at their back the escaper circles off it instead)
  const retreat = (who) => { const d = (T.retreat ?? 9) + 6 * fat[1 - who] + 3 * Math.max(0, mom[1 - who]); along(who, d); if (Math.hypot(...bodyAt(who)) > edge - 4) { along(who, -d * 0.8); pivot(1 - who, swing(0.7, 1.2)); } };
  const turnBy = (who, ang, gap) => {
    if (who == null) { th += ang; return; }
    const off = sideOf(1 - who, swap) * gap, px = x + off * Math.cos(th), pz = z + off * Math.sin(th); th += ang;
    x = clamp(px - off * Math.cos(th), -80, 80); z = clamp(pz - off * Math.sin(th), -80, 80);
  };
  // (a packer swinging round the other goes the way that keeps them on the mat: their way, else the other way, else a
  // short way; nobody steps off the edge on purpose)
  const pivot = (who, ang, gap = BODY_OFF) => {
    const keep = [x, z, th], inside = () => who == null || [0, 1].every((w) => Math.hypot(...bodyAt(w)) <= edge - 2);
    for (const a of [ang, -ang, ang * 0.25, 0]) { [x, z, th] = keep; turnBy(who, a, gap); if (inside()) return; }
  };
  const swing = (lo, hi) => (rng.chance(0.5) ? 1 : -1) * (lo + rng.next() * (hi - lo));
  // one shoot (phase 0 when on the feet, then a PAST check) → whether the period's clock should stop (a fall, a DQ)
  const shoot = (r, i) => {
    const x0 = x, swapFrom = swap, e = { r, i, att, depth, grip, hold, move: -1, guard: -1, res: '', pts: 0, x0, z0: z, th0: th, swapFrom };
    if (depth === 0) { // CR-1 circling for the aggression, until one takes it
      const circ = []; let ground = [0, 0];
      for (let n = 0; ; n++) {
        const edgy = [nearEdge(0), nearEdge(1)], c = [0, 1].map((w) => pick(w, all, { edgy })), o = circleOutcome(c[0], c[1]), agi = [0, 1].filter((w) => c[w] === 3), spin = [0, 0];
        for (const w of [0, 1]) if (c[w] === 3) ground[w]++;
        if (o.how === 'circle' && c[0] === 2) pivot(null, swing(Math.PI * 0.5, Math.PI));
        else if (agi.length === 2) pivot(null, swing(Math.PI * 0.25, Math.PI * 0.5));
        else if (agi.length === 1) { const g = swing(0.5, 1.1); pivot(agi[0], g); spin[agi[0]] = Math.sign(g) * 2 * Math.PI; }
        else pivot(null, swing(0.1, 0.3));
        if (o.how === 'runpast') swap = !swap;
        else for (const w of [0, 1]) along(1 - w, CIRCLE_STEP[c[w]] / 2);
        const pens0 = (e.pens || []).length, out = outCheck(e, [c[0] === 3, c[1] === 3]); circ.push({ c, ...o, x, z, th, swap, spin, out, ...(out != null ? { xOut, zOut, pen: e.pens[pens0] } : {}) });
        if (end) { e.circ = circ; e.res = 'dq'; ex.push(e); return true; }
        if (o.res === 'win') { att = o.w; break; }
        // (SC-2 circling too long: the one giving more ground is the one stalling; the other goes, the other packer's
        // initiative; a packer who has given no more ground than the other just goes on circling)
        // (and with no end to it, the fresher one goes)
        const w = n + 1 >= (T.circleMax ?? 5) && ground[0] !== ground[1] ? (ground[0] > ground[1] ? 1 : 0) : n > 60 ? (fat[0] <= fat[1] ? 0 : 1) : null;
        if (w != null) { circ.push({ c: [-1, -1], res: 'win', w, how: 'ref', x, z, th, swap, spin: [0, 0], out: null }); att = w; break; }
      }
      e.circ = circ; e.att = att; aggr[att]++;
    }
    const def = 1 - att, held = depth >= 1 ? grip : -1;
    // CH-2 both pick at once, neither knowing the other's: the aggressor a move, the defender an answer
    const move = pick(att, all), guard = pick(def, all.filter((m) => m !== held));
    e.move = move; e.guard = guard; e.route = guard; e.hold = depth === 1 ? holdAt(grip, move) : hold;
    let res = guard === move ? 'on' : guard === COUNTER[move] ? 'counter' : 'escape';
    // PA-1 the PAST check, on the day's stats: stronger in the element answered with, the aggressor takes it a step
    const ea = eff(att, guard), ed = eff(def, guard); e.eff = [ea, ed];
    if (res !== 'on' && ea > ed) { e.past = res === 'counter' ? 'blunt' : 'caught'; res = res === 'counter' ? 'escape' : 'on'; }
    if (move === 3 || guard === 3) { // AG-1 agility turns them round
      const gap = depth === 0 ? BODY_OFF : 8; e.spin = [0, 0];
      if (move === 3 && guard === 3) pivot(null, swing(0.6, 1.2));
      else if (move === 3) pivot(att, swing(0.5, 1.1), gap);
      else { const g = swing(0.6, 1.3); pivot(def, g, gap); e.spin[def] = Math.sign(g) * 2 * Math.PI; }
      e.xT = x; e.zT = z; e.thT = th;
    }
    if (res === 'counter') { // a counter: from neutral a takedown for the counterer, from underneath a reversal
      const big = depth === 2 || (depth === 1 && (finishOf(e.hold) === 'sub' || AIR_HOLDS.has(e.hold))); tire(def, big ? 'bigCounter' : 'counter');
      e.res = 'reverse'; e.rev = depth === 2 ? 2 : 1; grip = guard; hold = e.rev === 2 ? holdAt(guard, move) : null;
      e.pts = depth === 0 ? PTS.takedown() : PTS.reversal(); scoreFor(def, e.pts); if (depth === 0) td[def]++;
      depth = e.rev; if (e.rev === 1 && BEHIND(guard)) swap = !swap; att = def;
    } else if (res === 'escape') {
      const across = BREAK_ACROSS.has(breakKey({ res: depth === 0 ? 'block' : 'escape', depth, move, hold: e.hold }));
      tire(def, 'escape'); if (depth === 0) e.res = 'block'; else { e.res = 'escape'; e.pts = PTS.escape(); scoreFor(def, e.pts); }
      depth = 0; grip = -1; hold = null; if (across) swap = !swap;
      retreat(def); e.out = outCheck(e); if (e.out != null) { e.xOut = xOut; e.zOut = zOut; }
      if (end) { e.x = x; e.z = z; e.th = th; e.swap = swap; ex.push(e); return true; }
    } else if (depth === 0) { tire(att, 'win'); e.res = 'takedown'; depth = 1; grip = move; e.pts = PTS.takedown(); scoreFor(att, e.pts); td[att]++; if (BEHIND(move)) swap = !swap; }
    else if (depth === 1) { // SC-1 the hold goes on: a near fall, counted by how long (a submission hold as a pin hold: SC-4)
      tire(att, 'winOn'); e.res = 'hold'; depth = 2; hold = e.hold;
      { const secs = clamp(Math.round(2 + (eff(att, move) - eff(def, move)) / 3), 2, 4); e.nf = secs; e.pts = (T.nearFall ?? [0, 0, 2, 3, 4])[secs]; scoreFor(att, e.pts); }
    // PN-1 the fall: the right part worked, and the holder stronger on the day in it; level or weaker, the hold is only
    // held (the one underneath fighting it off, and tiring for it)
    } else { tire(att, 'pinCheck'); if (eff(att, move) > eff(def, move)) { e.res = 'finish'; end = finishOf(hold); winner = att; } else e.res = 'held'; }
    e.x = x; e.z = z; e.th = th; e.swap = swap; ex.push(e); fade();
    if (!end && T.techLead > 0 && Math.abs(score[0] - score[1]) >= T.techLead) { end = 'tech'; winner = score[0] > score[1] ? 0 : 1; }
    return !!end;
  };
  // the periods, then sudden victory while level
  const period = (r, n) => {
    x = 0; z = 0; th = 0; swap = false; depth = 0; grip = -1; hold = null; // (each period from the middle, side on, neutral)
    const s0 = score.slice();
    for (let i = 0; i < n && !end; i++) { if (shoot(r, i)) break; if (r >= T.rounds && (score[0] !== s0[0] || score[1] !== s0[1]) && score[0] !== score[1]) { end = 'sv'; winner = score[0] > score[1] ? 0 : 1; } }
    if (!end && depth > 0) { ex.push({ r, i: n, att, depth, grip, hold, move: -1, guard: -1, res: 'bell', pts: 0, x0: x, x, z0: z, z, th0: th, th, swapFrom: swap, swap }); depth = 0; grip = -1; hold = null; }
    for (const w of [0, 1]) fat[w] *= 1 - (T.recover ?? 0.4); // (the break between periods: some of it back)
  };
  for (let r = 0; r < T.rounds && !end; r++) period(r, T.shoots);
  if (!end) {
    if (score[0] !== score[1]) { winner = score[0] > score[1] ? 0 : 1; end = Math.abs(score[0] - score[1]) >= (T.majorAt ?? 8) ? 'major' : 'decision'; }
    else {
      for (let r = T.rounds; r < T.rounds + (T.svPeriods ?? 4) && !end; r++) period(r, T.svShoots ?? 10);
      // still level: on criteria, from the match itself: more takedowns, fewer points given away, more of the aggression, the fresher
      if (!end) { end = 'criteria'; const k = [td[0] - td[1], penPts[0] - penPts[1], aggr[0] - aggr[1], fat[1] - fat[0]].find((v) => v !== 0) ?? 0; winner = k > 0 ? 0 : k < 0 ? 1 : (last ?? 0); }
    }
  }
  return { seed, past: S, ex, score, winner, end, margin: Math.abs(score[0] - score[1]), fat: fat.slice(), first: ex[0]?.att ?? 0 };
}
// the stalling calls in a shoot, each { who, pts, n, dq }
export const pensOf = (e) => e.pens || [];
// who went out of the ring in a shoot, each time (circling or backed off after an escape) → [the packer out, …]
export const outsOf = (e) => [...(e.circ || []).filter((c) => c.out != null).map((c) => c.out), ...(e.out != null ? [e.out] : [])];

// ---------- the bets ----------
// The ladder, each a longer price than the one before: to win; to win by a finish (a pin or a submission); to win by a
// finish in a named round. A ticket comes in only if every part does.
// Each round's own result: who won it (more points in it; level, the last to score in it; nobody scoring, nobody) and
// what each packer did in it: points, takedowns, holds put on, escapes, reversals. A mechanism of the match, for the broadcast
// (the round's stats, the desk's word on it, the round winner's highlights); the match itself is still won on the
// whole (the finish, or the points). → [{ r, pts, td, holds, esc, winner }], one a round they wrestled
export function roundsOf(m) {
  const out = [];
  for (const e of m.ex) {
    const R = out[e.r] || (out[e.r] = { r: e.r, pts: [0, 0], td: [0, 0], holds: [0, 0], esc: [0, 0], rev: [0, 0], out: [0, 0], last: null, winner: null });
    if (e.pts) { R.pts[scorerOf(e)] += e.pts; R.last = scorerOf(e); }
    for (const pn of pensOf(e)) { R.out[pn.who]++; if (pn.pts) { R.pts[1 - pn.who] += pn.pts; R.last = 1 - pn.who; } } // (out of the ring: stalling, SC-2)
    if (e.res === 'takedown') R.td[e.att]++; else if (e.res === 'hold') R.holds[e.att]++; else if (e.res === 'escape') R.esc[1 - e.att]++; else if (e.res === 'reverse') R.rev[1 - e.att]++;
  }
  for (const R of out) if (R) R.winner = R.pts[0] !== R.pts[1] ? (R.pts[0] > R.pts[1] ? 0 : 1) : R.last;
  return out.filter(Boolean);
}
export const PACK_MARKETS = ['win', 'finish', 'r1', 'r2', 'r3'];
export function packHit(m, pick, market = 'win') {
  if (m.winner !== pick) return false;
  if (market === 'win') return true;
  if (m.end !== 'pin' && m.end !== 'sub') return false;
  return market === 'finish' || m.ex.at(-1).r === Number(market.slice(1)) - 1;
}
// Each of two sides' chance of landing each bet (markets) at strengths s, by sampling N games between them with sim
// (seed, s), each landing or not by hit(game, side, market) → [{ market: chance, … }, …]. Also Globall's.
export function sampleChances(sim, hit, markets, s, seed, N, step = 0x2c1b3c6d) {
  const got = [0, 1].map(() => Object.fromEntries(markets.map((k) => [k, 0]))), margins = [];
  for (let k = 0; k < N; k++) { const m = sim((seed + Math.imul(k + 1, step)) >>> 0, s); for (const i of [0, 1]) for (const mk of markets) if (hit(m, i, mk)) got[i][mk]++; if (m.score) margins.push(m.score[0] - m.score[1]); }
  // (and how the first side finished against the second, match by match: the spread's line is set from it)
  return Object.assign(got.map((g) => Object.fromEntries(markets.map((k) => [k, g[k] / N]))), { margins });
}
// The spread (docs/BOOK.md, BK-10): the half-point line that makes a game about even to cover, from the first side's
// margins in sampled matches. A side covers when its margin plus its line is above 0: the favourite gives the line
// (−), the underdog takes it (+). → { line (the first side's), cover: [the first side's chance, the second's] }
export function spreadOf(margins) {
  if (!margins?.length) return { line: -0.5, cover: [0.5, 0.5] };
  const n = margins.length, over = (x) => margins.filter((d) => d + x > 0).length / n, lo = Math.min(...margins), hi = Math.max(...margins);
  let best = 0.5, gap = Infinity;
  for (let k = -hi - 1; k <= -lo; k++) { const x = k + 0.5, g = Math.abs(over(x) - 0.5); if (g < gap - 1e-9 || (Math.abs(g - gap) < 1e-9 && Math.abs(x) < Math.abs(best))) { gap = g; best = x; } }
  return { line: best, cover: [over(best), 1 - over(best)] };
}
// whether a side covered a line (its margin plus the line above 0)
export const covers = (m, pick, line) => m.score[pick] - m.score[1 - pick] + line > 0;
// Each packer's chance of landing each bet at strengths s, by sampling matches between them → [{ win, finish, r1, … }]
export const packChances = (past, seed = 1, N = 300) => sampleChances((sd) => simulate(sd, past), packHit, PACK_MARKETS, [0, 0], seed, N);

// The match a bet will watch: the one the seed plays, between the two as strong as their real chances make them. Nothing
// is drawn first and nothing is steered: the tickets are on, the match is played, and the result is the result.
// (also a team game's, Globall's and Kickball's: sim(seed, strengths) plays one)
// BW-1 (the whole Book, every sport): a game is never played from its odds. The sides go in level ([0, 0]) and play
// as they are; the price is the House's guess at the result, never a lever on it. (str is kept for the signature.)
export function scriptBet(seed, field, sim, str = null) { void str; return firstOnLine(seed, [0, 0], sim, () => true, 1); }
// A two-sided team game's strengths for the first side's chance p, calibrated (content/calibration.js, docs/BOOK.md
// BK-1): the first side at the strength that wins p of the time over the league's pairings, the other at the opposite.
// table: [[how often the first side wins, its strength] …], rising. → (p) → [s, −s]
export const calibrated = (table) => (p) => {
  if (!table?.length) { const s = clamp((p - 0.5) * 2, -1, 1); return [s, -s]; }
  const q = clamp(p, table[0][0], table.at(-1)[0]); let i = 1; while (i < table.length - 1 && table[i][0] < q) i++;
  const [p0, s0] = table[i - 1], [p1, s1] = table[i], s = p1 > p0 ? s0 + ((q - p0) / (p1 - p0)) * (s1 - s0) : (s0 + s1) / 2;
  return [s, -s];
};
// the two packers' PAST stats, from the field (each one's own, or the roster's by name); null when either is unknown
export const pastsOf = (field) => { const p = field.map((x) => x?.past || (x?.name ? pastOf(x.name) : null)); return p.every(Boolean) ? p : null; };
// PU-1 the match a bet watches: the one its seed plays between the two packers as they are. Nothing about the price,
// the bet or anyone's record goes in.
export const script = (seed, field) => simulate(seed, pastsOf(field));
// the end of a team game's broadcast (Globall's and Kickball's): the winners, then the result card; and the whole of it
// at its pace
// The end (PO-1, PO-3): the camera held back on the winners celebrating for WIDE_FINAL seconds, then the close-ups, longer
// after a home win (the team and the fans stay at it). home: the side at home
export const WIDE_FINAL = 2.5;
export function wrapUp(add, beats, pace, winner, call, home = null) {
  add('final', WIDE_FINAL + (winner === home ? 8.5 : 5.5), { scene: 'final', team: winner, hype: 1, cheer: winner, call, home: winner === home, wide: WIDE_FINAL });
  add('result', 4.5, { scene: 'card', card: 'result', team: winner, hype: 0.8, cheer: winner });
  for (const b of beats) { b.t /= pace; b.dur /= pace; }
}
// The first game on a seed's line (sim(seed + k·φ, s) for k = 1, 2, …) that ok(game) accepts, or the last one tried.
// Also Globall's and Kickball's.
export function firstOnLine(seed, s, sim, ok, tries) {
  let m = null;
  for (let k = 0; k < tries; k++) { m = sim((seed + Math.imul(k + 1, 0x9e3779b1)) >>> 0, s); if (ok(m)) return m; }
  return m;
}

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, ... } in seconds from the screen turning on. What each carries for the screen:
// scene ('pre' | 'ad' | 'match' | 'final'), pose (the pair's pose at the end of the beat: 'stance', 'grip:<part>',
// 'hold:<hold>', 'end:<hold>' and the rest) and from (at its start), att (who is attacking, so who leads the pose) and
// attFrom, cx (where on the mat they are), ref (the referee's signal), hype (0 … 1: how loud the crowd and the desk
// are), score (after the beat), r (round), clock ([start, end] in clock seconds), call (the overlay's line from here
// on: { key, w (who it names), w2, move | guard | part (a part's id), hold }), ads (a commercial break's three ads).
// Beside the beats: cast, the referee's and the two announcers' animals.
export const PRE_SECS = 7, ENTRANCE_SECS = 7.5, ADS = 13, AD_EACH = 12, AD_CARD = 1.4, AD_SECS = AD_CARD + 3 * AD_EACH;
const WON = { pin: 'tv.call.won.pin', sub: 'tv.call.won.sub', tech: 'tv.call.won.tech', decision: 'tv.call.won.decision', major: 'tv.call.won.major', dq: 'tv.call.won.dq', sv: 'tv.call.won.sv', criteria: 'tv.call.won.criteria' };
// the pose of a packer in control: holding a grip at T1, a hold at T2
// the holds that put the defender up over the attacker's shoulder: escaped, they come down over it, on the far side
export const OVER_SHOULDER = new Set(['fireman']);
// Every break (a grab blocked, a grip or a hold escaped) shows what was being done first: the grab lands, the hold goes
// on (a slam goes up and lands), the hold goes deeper. Then the escaper breaks out the way their momentum takes them:
// through or past the attacker to the far side (they change sides), or out the side they are on. Which way, by the
// state they break from (breakKey): standing, the way they face (a packer held from behind breaks away forward);
// lying, a roll over the shoulder their head is on; up over the shoulder, down the far side. (Worked out from the
// drawings' own poses; tests/packing.mjs checks the two agree.)
export const breakKey = (e) => (e.res === 'block' ? `grip:${PARTS[e.move]}` : e.depth === 1 ? `hold:${e.hold}` : `end:${e.hold}`);
export const BREAK_ACROSS = new Set(['grip:leg', 'grip:head', 'hold:suplex', 'end:suplex', 'hold:fireman', 'end:fireman', 'hold:legslam', 'end:legslam', 'hold:legcrank', 'hold:headlock', 'end:headlock', 'end:halfnelson', 'hold:cradle', 'end:cradle', 'hold:frontslam', 'end:frontslam', 'hold:armbar', 'end:armbar', 'hold:dragsweep', 'end:dragsweep', 'hold:headthrow', 'end:headthrow']);
export const poseOf = (depth, grip, hold) => (depth >= 2 ? `hold:${hold}` : depth === 1 ? `grip:${PARTS[grip]}` : 'stance');

// Who is working a broadcast (the referee's and the two announcers' animals), and its commercial breaks: each a break
// of three, added with add(kind, dur, o), no ad twice in a broadcast until all have run. Also Globall's.
export function crew(rng, add) {
  const cast = { ref: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] }, reel = rng.shuffle([...Array(ADS).keys()]);
  const adBreak = () => { const ads = reel.splice(0, 3); if (ads.length < 3) ads.push(...rng.shuffle([...Array(ADS).keys()]).slice(0, 3 - ads.length)); add('ad', AD_SECS, { scene: 'ad', ads }); };
  return { cast, adBreak };
}

export function broadcast(m) {
  const T = P(), rng = new RNG((m.seed ^ 0x5bd1e995) >>> 0), beats = [], step = shootSecs();
  // swap: the packers have changed sides (the waist grab goes round behind; a slam escaped lands on the far side)
  // cz, th: the pair's place back into the picture and the angle of the line between them (MR-1)
  let t = 0, score = [0, 0], call = null, pose = 'out', att = m.first, cx = 0, cz = 0, th = 0, clock = T.roundClock, r = 0, swap = false;
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'match', from: pose, attFrom: att, cxFrom: cx, czFrom: cz, thFrom: th, swapFrom: swap, pose, att, cx, cz, th, swap, ref: 'watch', hype: 0.15, r, clock: [clock, clock], call, ...o };
    b.score = score.slice(); beats.push(b); t += dur; pose = b.pose; att = b.att; cx = b.cx; cz = b.cz; th = b.th; call = b.call; swap = b.swap; return b;
  };
  // how long a shoot is wriggled before it resolves: some fast, most a while, never the same twice
  const wriggle = () => (rng.chance(T.quick) ? T.holdMin * (0.3 + rng.next() * 0.5) : T.holdMin + (T.holdMax - T.holdMin) * Math.pow(rng.next(), 1.4));
  // closing in from apart: a step or two in, hand fighting; sometimes they shoot straight off it
  const engage = () => add('engage', 0.6 + rng.next() * 0.7, { pose: 'stance', hype: 0.3 });
  // out from the chairs: walk to the middle, shake hands, back off into the crouch apart, and close in
  const walkOut = () => { add('walk', 2.6 + rng.next(), { pose: 'center', cx: 0, cz: 0, th: 0, swap: false }); add('shake', 1.6 + rng.next() * 0.6, { pose: 'shake' }); add('ready', 1.1, { pose: 'apart', ref: 'start', hype: 0.4 }); };
  // out of the ring (OR-1): the one backed out over the edge, the referee's point to the other, both walked back to the
  // middle and set apart again
  // (SC-2 the call: a warning, a stalling point or two to the other, or disqualified)
  const ringOut = (who, xo, zo, pen = { pts: 0, dq: false }) => {
    score[1 - who] += pen.pts;
    const call = pen.dq ? { key: 'tv.call.stall.dq', w: who } : pen.pts ? { key: 'tv.call.stall.pts', w: who, w2: 1 - who, n: pen.pts } : { key: 'tv.call.stall.warn', w: who };
    add('ringout', 2.4 + rng.next() * 0.4, { pose: 'apart', att: who, cx: xo, cz: zo, ref: 'out', pts: pen.pts, w: 1 - who, hype: 0.8, call });
    if (!pen.dq) add('recenter', 2 + rng.next() * 0.5, { pose: 'apart', cx: 0, cz: 0, ref: 'watch', hype: 0.3 });
  };
  const TAKES = { counter: 'tv.call.takes.counter', catch: 'tv.call.takes.catch', ref: 'tv.call.takes.ref' };
  // phase 0 (CR-1): circling, an exchange a beat, each moving the way they picked, until one takes the aggression
  const circling = (e) => { for (const c of e.circ || []) {
    const won = c.res === 'win', call = won ? { key: TAKES[c.how], w: c.w } : c.how === 'runpast' ? { key: 'tv.call.runpast' } : undefined;
    add('circle', (won ? 1.2 : 1.5) + rng.next() * 0.5, { pose: 'apart', att: won ? c.w : att, cx: c.out != null ? c.xOut : c.x, cz: c.out != null ? c.zOut : c.z, th: c.th, swap: c.swap, circ: c, spin: c.spin, hype: 0.3, ...(call ? { call } : {}) });
    if (c.out != null) ringOut(c.out, c.xOut, c.zOut, c.pen);
  } };
  // who is working the match, and the commercials: a break of three before the match and after each round, no ad twice
  const { cast, adBreak } = crew(rng, add);
  // from the bet: the commercials, then the packers sat by their chairs while the match is introduced, a close-up of
  // each with their card (name, record, height, weight), then out
  adBreak();
  // the entrances (BC-25): each in from their tunnel in their robe, down to their chair, their card up; then sat
  for (const w of [0, 1]) add('entrance', ENTRANCE_SECS, { scene: 'entrance', w, pose: w ? 'sit' : 'enter0', ref: 'idle', hype: 0.55, call: { key: 'tv.call.enters', w } });
  add('pre', PRE_SECS, { scene: 'pre', pose: 'sit', ref: 'idle', hype: 0.2, call: { key: 'tv.call.shortly' } });
  for (const w of [0, 1]) add('intro', 4.2, { scene: 'intro', w, hype: 0.25 });
  walkOut();
  // between rounds, before the break: a close-up of both at their chairs with the round's stats and the match's, the
  // desk on the round, then the round winner's best moments in it again (BC-19)
  const rounds = roundsOf(m), moves = [];
  const roundBreak = (n) => {
    const R = rounds[n]; if (!R) return;
    add('roundstats', 5.5, { scene: 'stats', rs: R, hype: 0.25 });
    add('rounddesk', 6, { scene: 'desk', rs: R, total: score.slice(), hype: 0.2 });
    if (R.winner == null) return;
    // (the winner's moves in it, the best first: a finish, a hold, an escape from a hold, a takedown, an escape, a block)
    const did = (x) => (x.e.res === 'escape' || x.e.res === 'block' || x.e.res === 'reverse' ? 1 - x.e.att : x.e.att) === R.winner;
    const worth = (x) => ({ reverse: 5, hold: 5, takedown: 3, escape: x.e.depth >= 2 ? 4 : 2, block: 1 }[x.e.res] ?? 0);
    const best = moves.filter((x) => x.e.r === n && did(x) && worth(x) > 0).sort((p, q) => worth(q) - worth(p) || p.b.t - q.b.t).slice(0, 2).sort((p, q) => p.b.t - q.b.t);
    for (const x of best) { const t0 = Math.max(x.prev.t, x.b.t - 1.6), t1 = x.after.t + x.after.dur; add('replay', t1 - t0, { scene: 'replay', src: [t0, t1], rs: R }); }
  };
  for (const e of m.ex) {
    if (e.r !== r) { // between rounds: back to the chairs, then out again
      add('corner', 8.5 + rng.next() * 2, { pose: 'sit', ref: 'idle', hype: 0.2, call: { key: 'tv.call.round', n: e.r + 1 } });
      roundBreak(r); adBreak(); r = e.r; clock = T.roundClock; walkOut();
    }
    const c0 = clock, c1 = Math.max(0, clock - step), here = poseOf(e.depth, e.grip, e.hold), hype = 0.15 + e.depth * 0.2, def = 1 - e.att;
    if (e.res === 'bell') { add('bell', 2.2, { ref: 'idle', w: e.att, hype: 0.6, clock: [0, 0], call: { key: 'tv.call.bell', w: e.att } }); add('reset', 1, { pose: 'escape', att: e.att }); add('apart', 1, { pose: 'apart', att: def }); continue; }
    const mid = c0 - (c0 - c1) * 0.8, part = PARTS[e.move];
    if (e.res === 'dq') { circling(e); continue; } // (SC-2 out once too often: disqualified, the match over)
    if (e.circ) { circling(e); engage(); }
    add('idle', wriggle(), { pose: here, att: e.att, hype, clock: [c0, mid] });
    // the move, and its call: a grab blocked or taken down, a hold escaped or put on, a part worked for the finish
    const brk = e.res === 'block' || (e.res === 'escape' && e.depth > 0), across = brk && BREAK_ACROSS.has(breakKey(e));
    const rev = e.res === 'reverse', next = rev ? (e.rev === 2 ? `hold:${e.revHold}` : `grip:${PARTS[e.route]}`) : brk ? (across ? 'escapeX' : 'escape') : e.res === 'escape' ? 'escape' : e.res === 'takedown' ? `grip:${part}` : e.res === 'hold' ? `hold:${e.hold}` : `end:${e.hold}`;
    const said = rev ? (e.rev === 2 ? { key: 'tv.call.reversesHold', w: def, w2: e.att, hold: e.revHold } : { key: 'tv.call.reverses', w: def, w2: e.att, move: PARTS[e.route] })
      : e.depth === 2 ? { key: 'tv.call.works', w: e.att, part }
      : e.past === 'blunt' ? { key: 'tv.call.blunts', w: e.att, w2: def, guard: PARTS[e.guard] }
      : e.res === 'block' ? { key: 'tv.call.blocks', w: def, guard: PARTS[e.guard] }
      : e.past === 'caught' ? (e.depth === 0 ? { key: 'tv.call.caught', w: e.att, move: part } : { key: 'tv.call.caughtHold', w: e.att, hold: e.hold })
      : e.depth === 0 ? { key: 'tv.call.executes', w: e.att, move: part }
      : { key: e.res === 'escape' ? 'tv.call.escapes' : 'tv.call.puts', w: e.res === 'escape' ? def : e.att, hold: e.hold };
    const slam = e.res === 'hold' && AIR_HOLDS.has(e.hold); // (a slam goes up through the air and lands: a longer move)
    // A shoot plays out in order: the attacker's move to its end (the grab lands; the hold goes on, a slam up and down;
    // the hold goes deeper), then the defender's answer from there: held (the next shoot starts in it), an escape out
    // with the momentum (across to the far side or out their own side: BREAK_ACROSS), or a reversal (from there to the
    // start of their own move, then that move played out). So a break or a reversal is a longer move.
    const fought = brk, lands = e.res === 'escape' && e.depth === 1 && AIR_HOLDS.has(e.hold);
    const prev = beats.at(-1);
    // (a reversal: the move goes on, then the defender turns it, coming round into their own grip or hold: the sides
    // kept, unless their grip goes round behind)
    const turns = e.swap !== swap; // (the sides as the match has them: sport rules, simulate())
    // (each in time for the attacker's move played out in full, as long as it takes when it lands, then the answer: BC-30)
    const attempt = e.depth === 0 ? 0.6 : e.depth === 1 && AIR_HOLDS.has(e.hold) ? 1.3 : 0.8, behindTD = e.res === 'takedown' && turns;
    const mv = add('move', (rev ? attempt + 0.3 + 0.9 + 1.0 + (e.rev === 2 && AIR_HOLDS.has(e.revHold) ? 0.4 : 0) : slam ? 1.1 : lands ? attempt + 0.3 + 1.6 : e.res === 'block' ? attempt + 0.3 + 1.3 : fought ? attempt + 0.3 + 1.5 : behindTD ? 1.3 : 0.5) + rng.next() * 0.35, { swap: e.swap, ...(e.thT != null ? { th: e.thT, cx: e.xT, cz: e.zT, spin: e.spin } : {}), pose: next, att: rev ? def : e.att, ex: e, hype: hype + 0.15, clock: [mid, c1], call: said });
    clock = c1; moves.push({ e, b: mv, prev, get after() { return beats[beats.indexOf(mv) + 1] || mv; } });
    if (e.res === 'block') {
      // the break: the blocker shoves off, they settle into the crouch apart, and close in again
      add('react', 0.9 + rng.next() * 0.6, { pose: 'apart', att: def, ref: 'block', hype: 0.35, cx: e.out != null ? e.xOut : e.x, cz: e.out != null ? e.zOut : e.z, clock: [c1, c1] });
      if (e.out != null) ringOut(e.out, e.xOut, e.zOut, e.pens?.at(-1));
    } else if (e.res === 'escape') {
      score[def] += e.pts; // (SC-1 an escape is the escaper's point)
      add('react', 1.8 + rng.next() * 0.7, { pose: 'apart', att: def, ref: 'escape', pts: e.pts, w: def, hype: 0.85, cx: e.out != null ? e.xOut : e.x, cz: e.out != null ? e.zOut : e.z, cz: e.out != null ? e.zOut : e.z, clock: [c1, c1],
        ...(e.depth === 2 ? { call: { key: 'tv.call.slips', w: def, part } } : {}) });
      if (e.out != null) ringOut(e.out, e.xOut, e.zOut, e.pens?.at(-1));
    } else if (rev) { // the reverser scores as the takedown they landed (a grip, or a hold)
      score[def] += e.pts;
      add('react', 1.3 + rng.next() * 0.6, { ref: e.rev === 2 ? 'danger' : 'takedown', pts: e.pts, w: def, hype: 0.9, clock: [c1, c1] });
    } else if (e.res === 'finish') { // the end state of the hold, fought to the last: the shoulders down, or the tap
      const pin = finishOf(e.hold) === 'pin';
      add('endfight', 3.6 + rng.next() * 1.6, { ref: pin ? 'down' : 'close', hype: 1, clock: [c1, c1] });
      add('end', 2.2, { ref: pin ? 'pin' : 'stop', hype: 1, call: { key: pin ? 'tv.call.pins' : 'tv.call.taps', w: pin ? e.att : def, w2: pin ? def : e.att, hold: e.hold }, clock: [c1, c1] });
    } else {
      score[e.att] += e.pts; // (the points go up as the referee signals them)
      add('react', 1.1 + rng.next() * 0.7, { ref: e.res === 'takedown' ? 'takedown' : 'danger', pts: e.pts, w: e.att, hype: 0.7 + e.depth * 0.15, clock: [c1, c1], ...(e.nf ? { call: { key: 'tv.call.nearfall', w: e.att, n: e.pts } } : {}) });
    }
  }
  const lastClock = beats.at(-1).clock[1];
  // the end: the referee raises the winner's arm; the winner flexes to the front stands, then turns to the back ones,
  // while the loser trudges back to the chair and sits, head in hands
  add('result', 2.6, { scene: 'final', pose: 'raise', att: m.winner, ref: 'raise', hype: 1, score: m.score.slice(), clock: [lastClock, lastClock], call: { key: WON[m.end], w: m.winner, tie: m.tie } });
  beats.at(-1).score = m.score.slice();
  add('flex', 3.6, { scene: 'final', pose: 'flex', ref: 'idle', hype: 1 });
  add('flexback', 3.6, { scene: 'final', pose: 'flexback', ref: 'idle', hype: 0.9 });
  for (const b of beats) { b.t /= T.pace || 1; b.dur /= T.pace || 1; if (b.src) b.src = b.src.map((x) => x / (T.pace || 1)); }
  return { beats, total: t / (T.pace || 1), match: m, cast };
}

// The highlights of a broadcast: any escape or reversal from a grip or a hold (T2 and up), any hold put on and any finish (a T2
// execution and up). Each a clip [t0, t1]: a moment before the move, through the call after it (the pin or the tap).
export const isHighlight = (e) => !!e && (((e.res === 'escape' || e.res === 'reverse') && e.depth >= 1) || (e.res === 'hold' && e.depth === 1) || e.res === 'finish');
export function highlights(bc) {
  const B = bc.beats, out = [];
  B.forEach((b, i) => {
    if (b.kind !== 'move' || !isHighlight(b.ex)) return;
    let n = i + 1; if (b.ex.res === 'finish') while (n < B.length - 1 && B[n].kind !== 'end') n++;
    const last = B[Math.min(n, B.length - 1)];
    out.push({ t0: Math.max(B[i - 1]?.t ?? b.t, b.t - 2.2), t1: last.t + last.dur, ex: b.ex });
  });
  return out;
}

// The broadcast at `sec` seconds in: the beat, how far through it (k, 0 … 1) and the clock then. Past the end: the
// last beat, held.
export function frame(bc, sec) {
  const B = bc.beats; if (!B?.length) return { b: { t: 0, dur: 1, clock: [0, 0], kind: 'none' }, i: -1, k: 0, clock: 0, over: true }; // (no beats yet, or none at all: an empty picture, never a crash)
  let lo = 0, hi = B.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= sec) lo = mid; else hi = mid - 1; }
  const b = B[lo], k = clamp((sec - b.t) / (b.dur || 1), 0, 1);
  return { b, i: lo, k, clock: b.clock[0] + (b.clock[1] - b.clock[0]) * k, over: sec >= bc.total };
}
