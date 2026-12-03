// Beast Racing's broadcast (docs/BEASTRACE.md, Stage 16): a race laid out as a show for the Sports Book's TV, and the
// paddock show the set runs before a bet. Pure logic, no DOM: the pictures are in ui/channels/beastrace.js.
//
// A horse race is one shot, mostly: the director's default is the pan camera high in the grandstand, and every cut
// away from it is for a moment (the break at the gate, the field coming into the first turn, the leaders down the
// backstretch, the far turn from overhead, the turn for home head on, the last strides at the wire), then back. The
// cutaways are timed by the race: there before a move, held through it, never longer than their longest.
import { RNG } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { ADS, AD_SECS, AD_CARD, AD_EACH } from './packing.js';
import { replay, beatSecs, clockOf, marginOf, card, runnersOf, simulate, GALLOP } from './beastrace.js';
import { GOAL, furlong, chute, sectionAt, withRace, firstWire, shift } from './course.js';
import { adReel, KERNEL, rawAt, segAt, segList, shotAt, callAt } from './fastcar-broadcast.js';

const P = () => TUNING.beast, pace = () => P().pace || 1;
export const BUGLE_SECS = 5, JOG_SECS = 8, BACK_SECS = 9, PARADE_EACH = 3.4, PARADE_INTRO = 7, LOAD_LEAD = 6, LOAD_EACH = 0.6, LOAD_SECS = 13, TITLE_SECS = 6, NEXT_SECS = 7, PHOTO_SECS = 6, REPLAY_SECS = 9, WIRE_SECS = 5, INQUIRY_SECS = 9, RULING_SECS = 5, OFFICIAL_SECS = 6, CIRCLE_SECS = 10, RESULT_SECS = 9;
export const SHOT_MIN = 2, CALL_MIN = 2.6; // no cut sooner than this after the last (but the break and the wire); a call stays up at least this long
// A cutaway from the pan camera is timed by what happens in it, not by the clock: it goes a moment before the first
// move it is there for (the lead-in, tuned), stays while the moves keep coming (to CUT_OUT after the last of them), no
// shorter than CUT_MIN and no longer than its longest (tuned), then back to the pan.
export const CUT_LEAD = () => P().cutLead ?? 1.5, CUT_MAX = () => P().cutMax ?? 8, CUT_OUT = 1.5, CUT_MIN = 3.5;
export const WALK_SECS = 6.5; // each runner's turn round the paddock ring, before a bet
export const XFADE = 0.6; // seconds a change of scene dissolves over (the picture is never jump-cut from one place to another)
// the post parade: how long each runner is close up (less in a big field, so twenty take no longer than fourteen), and
// how long loading the gate takes (a lead-in while they walk round behind it, then stall by stall)
export const paradeEach = (n) => Math.min(PARADE_EACH, 44 / Math.max(1, n));
// Loading is done stall by stall, each runner held close up in its stall with its record before the next goes in: a
// little less each in a big field, so twenty take about a minute
export const LOAD_HOLD = 3.2;
export const loadEach = (n) => Math.max(2.2, Math.min(LOAD_HOLD, 52 / Math.max(1, n)));
export const loadSecs = (n) => LOAD_LEAD + n * loadEach(n) + 3;

// ---------- reading a race at a moment ----------
// the race at fractional beat bf: each runner's { i, p (progress), lat (where across the track), gear, tank (0 … 1),
// v (lengths a beat, as drawn) }. The drawn place is averaged over about three beats round the moment (a Hann window,
// as FastCar's), so a runner checks, settles and quickens over a second or two and drifts across from path to path.
export function runnersAt(r, bf) {
  const out = [], b = Math.max(0, Math.min(r.B, Math.round(bf)));
  for (let i = 0; i < r.n; i++) {
    let p = 0, lat = 0; for (const [s, w] of KERNEL) { p += rawAt(r.P, r, i, bf + s) * w; lat += rawAt(r.Y, r, i, bf + s) * w; }
    if (bf < 1) p = Math.min(p, rawAt(r.P, r, i, bf) + 0.6); // (nobody leaves the gate before it opens)
    out.push({ i, p, lat, gear: r.G[b * r.n + i], tank: r.K[b * r.n + i] / 100, v: rawAt(r.P, r, i, bf + 0.5) - rawAt(r.P, r, i, bf - 0.5) });
  }
  return out;
}
// the running order at a beat (runner indexes, leader first)
export function orderAt(r, b) { const k = Math.max(0, Math.min(r.B, Math.floor(b))); return [...Array(r.n).keys()].sort((a, c) => r.P[k * r.n + c] - r.P[k * r.n + a] || a - c); }
// the called leader at a beat (a new one only once it is clear: BB-23), and its lead over the next in lengths
export function leaderAt(r, bf) {
  let lead = orderAt(r, 0)[0]; for (const e of r.events) { if (e.kind !== 'lead') continue; if (e.b <= bf) lead = e.i; else break; }
  const b = Math.max(0, Math.min(r.B, Math.floor(bf))); let by = Infinity; for (let o = 0; o < r.n; o++) if (o !== lead) by = Math.min(by, r.P[b * r.n + lead] - r.P[b * r.n + o]);
  return { lead, by: Math.max(0, by) };
}
// the beat at which the leader reaches a place in the race (fractional)
// when the last runner gets to `at` (lengths from the gate), in beats
export function clearAt(r, at) { for (let b = 1; b <= r.B; b++) { let lo = Infinity, was = Infinity; for (let i = 0; i < r.n; i++) { lo = Math.min(lo, r.P[b * r.n + i]); was = Math.min(was, r.P[(b - 1) * r.n + i]); } if (lo >= at) return b - 1 + (at - was) / Math.max(1e-6, lo - was); } return r.B; }
export const GATE_CLEAR = 4.5; // the gate camera looks back at the gate from 11 lengths out, off to the inside: a runner 4½ lengths out has gone by the side of its picture
export function beatAt(r, at) { for (let b = 1; b <= r.B; b++) { let hi = -Infinity, lo = -Infinity; for (let i = 0; i < r.n; i++) { hi = Math.max(hi, r.P[b * r.n + i]); lo = Math.max(lo, r.P[(b - 1) * r.n + i]); } if (hi >= at) return b - 1 + (at - lo) / Math.max(1e-6, hi - lo); } return r.B; }

// ---------- the director ----------
// The race's shots: [{ cam, t0, t1 (seconds after the break), why }]. cam: 'gate', 'pan', 'turn' (the clubhouse turn,
// looking back up the stretch), 'back' (the backstretch truck), 'over' (overhead on the far turn), 'head' (head on up
// the stretch), 'wire'. Each cutaway has its part of the track, and inside that its time is set by the race: the
// backstretch truck and the overhead go to the moves made there (a pass, a change of leader, a runner shut off, bumped
// or asked, among the first six), on air before the move and through it; the clubhouse turn is held until the leader
// is nearly on the camera; none runs longer than the longest a cutaway may. With no move to go to, a cutaway takes its
// usual place and is kept short. The stretch is the leaders': from the eighth pole nothing cuts away.
export function direct(r) { return withRace(r.day, () => directIn(r)); }
function directIn(r) {
  const bs = beatSecs(), f = furlong(), g = GOAL(), fw = firstWire(), sh = shift(), T = (at) => beatAt(r, at) * bs, max = CUT_MAX() / pace(), lead = CUT_LEAD() / pace(), min = Math.min(CUT_MIN / pace(), max);
  // the moves a close camera is worth cutting to, each with a weight: [second, weight]
  const moves = []; for (const e of r.events) { const front = (i) => orderAt(r, e.b).indexOf(i) < 6;
    if (e.kind === 'lead' && !e.first) moves.push([e.b * bs, 3]); else if (e.kind === 'pass' && (front(e.i) || front(e.y))) moves.push([e.b * bs, 2]); else if (e.kind === 'bump') moves.push([e.b * bs, 2]);
    else if ((e.kind === 'shut' || e.kind === 'asked') && front(e.i)) moves.push([e.b * bs, 1]); }
  moves.sort((a, c) => a[0] - c[0]);
  // a cutaway's time inside its window [w0, w1]: the stretch of it, no longer than the longest, with the most going on
  // (each start tried a lead-in before a move, the earliest of the best), cut back to its last move; or, with no move
  // there, its usual place [d0, d1], kept short
  const cutaway = (w0, w1, d0, d1) => {
    const ms = moves.filter((m) => m[0] >= w0 + Math.min(lead, 0.5) && m[0] <= w1 - 0.5);
    if (!ms.length) return [d0, Math.min(d1, d0 + Math.max(min, max * 0.6))];
    let best = null;
    for (const m of ms) { const t0 = Math.max(w0, m[0] - lead), inIt = ms.filter((x) => x[0] >= t0 && x[0] <= Math.min(w1, t0 + max) - Math.min(CUT_OUT / pace(), max / 2)), w = inIt.reduce((a, x) => a + x[1], 0); if (inIt.length && (!best || w > best.w)) best = { t0, w, last: inIt.at(-1)[0] }; }
    if (!best) return [d0, Math.min(d1, d0 + Math.max(min, max * 0.6))];
    let t0 = best.t0, t1 = Math.min(w1, best.last + CUT_OUT / pace(), t0 + max);
    if (t1 - t0 < min) { t1 = Math.min(w1, t0 + min); t0 = Math.max(w0, t1 - min); }
    return [t0, t1];
  };
  const turnEnd = T(fw + 56), turn = [Math.max(T(fw - 12), turnEnd - max), turnEnd]; // (the field coming at the camera, until the leader is nearly on it)
  const back = cutaway(T(4.1 * f + sh), T(5.7 * f + sh), T(4.4 * f + sh), T(5.4 * f + sh)), over = cutaway(T(6.2 * f + sh), T(7.9 * f + sh), T(6.5 * f + sh), T(7.5 * f + sh));
  const headEnd = T(g - 1.25 * f), head = [Math.max(T(g - 1.8 * f), headEnd - max), headEnd];
  // (the gate camera only until the last runner has gone by it and out of its picture: never the empty gate)
  const gone = clearAt(r, GATE_CLEAR) * bs, away = Math.max(SHOT_MIN / pace(), Math.min(gone, T(chute() + 18)));
  const cuts = [['gate', 0, 'the break'], ['pan', away, 'past the stands'], ['turn', turn[0], 'into the clubhouse turn'], ['pan', turn[1], 'round the turn'], ['back', back[0], 'the backstretch'],
    ['pan', back[1], 'to the far turn'], ['over', over[0], 'the far turn'], ['pan', over[1], 'the quarter pole'], ['head', head[0], 'the turn for home'], ['pan', head[1], 'the stretch'], ['wire', T(g - 0.3 * f), 'the wire']];
  // (a shorter heat starts nearer the turn: a cut that would come before the last, or too soon after it, is dropped)
  const kept = []; for (const c of cuts) { const last = kept.at(-1); if (!last || c[0] === 'wire' || c[1] >= last[1] + SHOT_MIN / pace()) { if (last && last[0] === c[0]) continue; kept.push(c); } }
  const end = r.finish.b * bs, shots = [];
  kept.forEach(([cam, t0, why], k) => { const t1 = k + 1 < kept.length ? kept[k + 1][1] : end + 1.2; if (t1 - t0 > 0.2) shots.push({ cam, t0, t1, why }); });
  return shots;
}
// The calls: [{ t (seconds after the break), key, i, y, n, secs, margin, pri }] in order, each up at least CALL_MIN
// unless something bigger happens. Moves are called near the front (the first six).
export function calls(r) { return withRace(r.day, () => callsIn(r)); }
function callsIn(r) {
  const bs = beatSecs(), out = [], f = furlong(), raw = [];
  const rank = (b, i) => orderAt(r, b).indexOf(i), add = (b, key, pri, o = {}) => raw.push({ t: b * bs, key, pri, ...o });
  add(0, 'off', 3);
  const brk = r.events.filter((e) => e.kind === 'break'), stum = brk.find((e) => e.how === 'stumble');
  if (stum) add(1.2, 'stumbles', 2, { i: stum.i });
  for (const e of r.events) {
    const front = (i) => rank(e.b, i) < 6;
    if (e.kind === 'lead') add(e.b, e.first ? 'breaksOnTop' : 'toLead', 2, { i: e.i });
    else if (e.kind === 'pole') { const k = { f1: 'quarter', f2: 'half', f3: 'three', f4: 'mile' }[e.id]; if (k) add(e.b, `frac.${k}`, 2, { secs: e.secs, i: e.i }); }
    else if (e.kind === 'stretch') add(e.b, 'stretch', 3, { i: e.i });
    else if (e.kind === 'shut' && front(e.i)) add(e.b, e.side === 'rail' ? 'shutRail' : 'shutOut', 1, { i: e.i, y: e.y });
    else if (e.kind === 'boxed' && front(e.i)) add(e.b, 'boxed', 1, { i: e.i });
    else if (e.kind === 'wide' && e.paths >= 4 && front(e.i)) add(e.b, 'wide', 0, { i: e.i, n: e.paths });
    else if (e.kind === 'asked' && rank(e.b, e.i) < 8 && e.at < GOAL() - 0.5 * f) add(e.b, 'asked', 1, { i: e.i });
    else if (e.kind === 'pass' && (front(e.i) || front(e.y))) add(e.b, rank(e.b, e.i) === 0 ? 'toLead' : e.side === 'rail' ? 'passRail' : 'passOut', rank(e.b, e.i) < 3 ? 2 : 1, { i: e.i, y: e.y });
    else if (e.kind === 'tiring' && front(e.i)) add(e.b, 'tiring', 1, { i: e.i });
    else if (e.kind === 'bump') add(e.b, 'bump', 2, { i: e.by, y: e.on });
  }
  // into the clubhouse turn: who leads, and by how much; the eighth pole: a duel, or the leader's margin
  { const b = beatAt(r, firstWire() + 22), L = leaderAt(r, b); add(b, 'leadsInto', 1, { i: L.lead, margin: marginOf(L.by) }); }
  { const b = beatAt(r, GOAL() - f), o = orderAt(r, b), k = Math.floor(b), gap = r.P[k * r.n + o[0]] - r.P[k * r.n + o[1]]; if (gap < 0.6) add(b, 'duel', 2, { i: o[0], y: o[1] }); else add(b, 'leadsBy', 2, { i: o[0], margin: marginOf(gap) }); }
  // a runner making up five places or more round the far turn and into the stretch
  { const b0 = Math.floor(beatAt(r, 6 * f + shift())), b1 = Math.floor(beatAt(r, GOAL() - 1.2 * f)), o0 = orderAt(r, b0), o1 = orderAt(r, b1); const up = o1.slice(0, 5).find((i) => o0.indexOf(i) - o1.indexOf(i) >= 5); if (up != null) add(b1, 'flying', 2, { i: up }); }
  raw.sort((a, c) => a.t - c.t || c.pri - a.pri);
  for (const c of raw) { const last = out.at(-1); if (!last || c.t >= last.t + CALL_MIN / pace() || c.pri > last.pri) { if (last && c.t < last.t + 0.8 && c.pri <= last.pri) continue; out.push(c); } }
  return out;
}

// ---------- the race show ----------
// m: the scripted race (sport/beastrace.js script()); seed: for the ads; o: { race, of } (its place on the card). →
// { kind: 'race', segs, total, r, t0 (when the gate opens), shots, calls, order (the official order), finale (where the
// show picks up for a race settled while you were away: the eighth pole) }. Each segment { kind, t, dur, … }: 'ad',
// 'title' (the race's card over the track), 'bugle' (the call to the post), 'parade' (the field walks out onto the
// track, in from off the picture, then each runner close up), 'jog' (they turn and canter away up the stretch, out of
// the picture), 'load' (they walk in round behind the gate from off the picture, then stall by stall, each held close up
// with its record), 'race',
// 'gallop', 'photo', 'replay' (the stretch again, head on), 'wire' (the finish again, slowed), 'back' (the beaten walk
// back past the stands, in from one side and out of the other), 'inquiry', 'ruling', 'official', 'circle' (the winner
// walked in), 'result'. No runner is ever put on the picture where it was not a moment before: every scene starts
// with the field out of the picture, or with a cut from a place they could have walked to.
export function raceShow(m, seed = m.simSeed, o = {}) { return withRace(m.day, () => raceShowIn(m, seed, o)); }
function raceShowIn(m, seed, o) {
  const r = replay(m), rng = new RNG((seed ^ 0x7f4a7c15) >>> 0), ads = adReel(rng), L = segList(), { segs, add } = L, bs = beatSecs(), fin = r.finish, n = r.n;
  if (!o.noAd) add('ad', AD_SECS / pace(), { ads: ads() });
  add('title', TITLE_SECS / pace()); add('bugle', BUGLE_SECS / pace());
  const each = paradeEach(n); add('parade', (PARADE_INTRO + n * each) / pace(), { each: each / pace(), intro: PARADE_INTRO / pace() });
  add('jog', JOG_SECS / pace()); add('load', loadSecs(n) / pace(), { lead: LOAD_LEAD / pace(), each: loadEach(n) / pace() });
  const t0 = L.t; add('race', fin.b * bs + 1.2); add('gallop', Math.max(4, Math.min(11, (r.B - fin.b) * bs - 1.2)));
  if (fin.photo) add('photo', PHOTO_SECS / pace());
  add('replay', REPLAY_SECS / pace(), { from: Math.max(0, fin.b - 16), to: fin.b + 1 }); add('wire', WIRE_SECS / pace(), { from: Math.max(0, fin.b - 3.2), to: fin.b + 0.6 }); add('back', BACK_SECS / pace());
  if (fin.inquiry) { add('inquiry', INQUIRY_SECS / pace(), { from: Math.max(0, fin.inquiry.b - 4), to: fin.inquiry.b + 5 }); add('ad', (AD_CARD + AD_EACH) / pace(), { ads: ads(1) }); add('ruling', RULING_SECS / pace()); }
  add('official', OFFICIAL_SECS / pace()); add('circle', CIRCLE_SECS / pace()); add('result', RESULT_SECS / pace());
  return { kind: 'race', segs, total: L.t, r, t0, race: o.race ?? 0, of: o.of ?? 1, shots: direct(r), calls: calls(r), order: fin.official, finale: t0 + beatAt(r, GOAL() - furlong()) * bs };
}
// ---------- the card show: the races bet on, one after another ----------
// Each race a whole broadcast of its own (its break, its title, the parade and the gate before it; the replays, the
// stewards, the winner's circle and the result after it), and between two of them the desk ("coming up, race 3") and a
// highlight from around the meet, so the set never cuts straight from one race's result to the next one's paddock.
// races: [{ m (the scripted race), race (its place on the card), of }]. → { kind: 'card', parts: [{ show, t, race }],
// segs (every part's, on the card's clock, each with its part), total, t0 (the first race's gate), finale (the last
// race's eighth pole), r (the last race: its highlights are the game's) }
export function cardShow(races, seed = 1) {
  const parts = [], segs = [], rng = new RNG((seed ^ 0x1b873593) >>> 0); let t = 0;
  races.forEach((x, k) => {
    if (k) { // (between two races: the desk, then a race from round the meet)
      const desk = { kind: 'next', t, dur: NEXT_SECS / pace(), race: x.race, part: -1 }; segs.push(desk); t += desk.dur;
      const hl = meetClip(rng); segs.push({ ...hl, t, part: -1 }); t += hl.dur;
    }
    const show = raceShow(x.m, (seed ^ Math.imul(k + 1, 0x85ebca6b)) >>> 0, { race: x.race, of: x.of });
    parts.push({ show, t, race: x.race }); for (const g of show.segs) segs.push({ ...g, t: t + g.t, part: parts.length - 1 }); t += show.total;
  });
  const last = parts.at(-1);
  return { kind: 'card', parts, segs, total: t, t0: parts[0].t + parts[0].show.t0, finale: last.t + last.show.finale, r: last.show.r, order: last.show.order };
}
// a race from round the meet, for a highlight: its stretch run (a card of its own, drawn and run from the seed)
function meetClip(rng) {
  const s2 = rng.int(2 ** 31), c2 = card(s2), run = runnersOf(c2), r = simulate(s2 ^ 0x51ed, { runners: run, day: c2 }), bs = beatSecs(), from = withRace(c2, () => beatAt(r, GOAL() - 1.1 * furlong()));
  return { kind: 'hl', dur: (r.finish.b + 1.5 - from) * bs, r, card: c2, from };
}
// → { seg, i, k (0 … 1 through it), s (seconds into it), over }
export function frame(show, sec) {
  let x = sec; if (show.loop) x = ((x % show.loop) + show.loop) % show.loop;
  return segAt(show, x, sec);
}
// the clock at a beat of the race, and the latest fraction passed (race seconds)
export const clockAt = (r, bf) => clockOf(Math.min(bf, r.finish.times[r.finish.order[0]]));
export const fractionAt = (r, bf) => { let last = null; for (const e of r.events) if (e.kind === 'pole' && e.secs != null && e.b <= bf && e.id[0] === 'f') last = e; return last; };
export const toRun = (p) => Math.max(0, (GOAL() - p) / furlong()); // furlongs to run
export { sectionAt, GALLOP, shotAt, callAt };

// ---------- the paddock show, before the bet ----------
// Round and round, the whole card: for each race its title over the track, then its field in groups of four (or so).
// A group comes out of the barn at the back of the paddock (the wide shot, 'barn'), walks round the ring together
// while the camera goes with each in turn ('walk', its card up; the camera pans from one to the next, never cutting),
// and goes back into the barn while the set cuts away: the tote board with the race's prices, the desk, a race from
// round the meet ('hl'), and every other group a commercial break. Every runner is on the ring only between leaving
// the barn and going back in: nobody is put on the picture.
// cards: the races ([heat card], or one card); seed: for the ads and the highlights. → { kind: 'paddock', segs, loop,
// total: Infinity, trips: [{ race, who (its post in the race), leave (when it leaves the barn) }] }. Segments: 'title'
// ({ race }), 'barn' ({ race, group: [posts] }), 'walk' ({ race, who, prev }), 'board' ({ race }), 'desk' ({ line }),
// 'hl' ({ r, card, from }), 'ad'.
export const TRIP = { door: 7, ring: 3.1, speed: 1, gap: 3.4 }; // the barn door's distance behind the ring's middle; the ring's radius; walking pace; spacing
export const tripSecs = () => (2 * (TRIP.door - TRIP.ring) + 2 * Math.PI * TRIP.ring) / TRIP.speed;
export function paddockShow(seed, cards) {
  const list = Array.isArray(cards?.races) ? cards.races : Array.isArray(cards) ? cards : [cards];
  const rng = new RNG((seed ^ 0x3c6ef372) >>> 0), ads = adReel(rng), L = segList(), { segs, add } = L, trips = []; let line = 0, cut = 0, groups = 0;
  list.forEach((c, race) => {
    const n = c.runners.length, size = Math.ceil(n / Math.ceil(n / 4));
    add('title', TITLE_SECS / pace(), { race });
    for (let k = 0; k < n; k += size) {
      const group = [...Array(Math.min(size, n - k)).keys()].map((j) => k + j), g0 = L.t;
      group.forEach((who, j) => trips.push({ race, who, leave: g0 + (0.5 + j * TRIP.gap / TRIP.speed) / pace() }));
      add('barn', 5 / pace(), { race, group });
      group.forEach((who, j) => add('walk', WALK_SECS / pace(), { race, who, prev: j ? group[j - 1] : null, group }));
      // (cut away while they walk back in: the board, the desk or a race from round the meet; a break every other group)
      const pick = cut++ % 3;
      if (pick === 0) add('board', 6 / pace(), { race }); else if (pick === 1) add('desk', 7 / pace(), { line: line++ % 3, race }); else { const h = meetClip(rng); add('hl', h.dur, h); }
      if (++groups % 2 === 0) add('ad', AD_SECS / pace(), { ads: ads() });
    }
  });
  return { kind: 'paddock', segs, loop: L.t, total: Infinity, trips, races: list };
}
// Where a runner is in the paddock at show time `t`: on its way out of the barn, round the ring (anticlockwise seen from
// above, in at the back), or back in. → { pos: [x, 0, z], fwd, inside (still in the barn, or back in it) } or null
// (not out today at this time). The ring's middle is the world's origin; the barn door is behind it (−z).
export function tripAt(trip, t) {
  const s = (t - trip.leave) * TRIP.speed * pace(), out = TRIP.door - TRIP.ring, ring = 2 * Math.PI * TRIP.ring, len = 2 * out + ring;
  if (s < -0.3 || s > len + 0.3) return null;
  if (s < out) return { pos: [0, 0, -TRIP.door + Math.max(0, s)], fwd: [0, 0, 1], inside: s < 0.25 };
  if (s < out + ring) { const a = -Math.PI / 2 + (s - out) / TRIP.ring; return { pos: [Math.cos(a) * TRIP.ring, 0, Math.sin(a) * TRIP.ring], fwd: [-Math.sin(a), 0, Math.cos(a)], inside: false }; }
  return { pos: [0, 0, -TRIP.ring - Math.min(out, s - out - ring)], fwd: [0, 0, -1], inside: s > len - 0.25 };
}
