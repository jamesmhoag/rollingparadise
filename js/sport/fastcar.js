// FastCar: the Sports Book's open-wheel race, run for its TV. Pure logic, no DOM (docs/FASTCAR.md, Stages 5–6;
// the tracks of its circuit are in sport/track.js).
//
// A race is a run of beats. Every beat each car moves once: +2 cells on open road (less through the corners on worn
// tyres). Out of fuel or on worn-out tyres it drives on but loses every challenge. A car with another in reach ahead in
// its lane attacks it (unless boxed in, with nowhere to go but the draft: then it keeps pace in the tow):
// inside, outside or draft, against the defender's cover inside, cover outside or hold the line.
//   Defence wrong: the attacker gains a cell on the defender (+2 / +1), coming alongside when it was a cell behind;
//     from alongside, with nobody ahead in reach, it completes the pass next beat.
//   Defence right: held up. An inside or outside attack moves +1 (and a free defender +1 too); a draft is tucked in,
//     moving with the defender.
// A car attacking ahead while attacked from behind does both at once: its own move is its own attack's, and its
// attacker's is measured from it (so pass-and-thwart, three abreast and the rest fall out of the single rules).
// Corners are shorter on the inside, so a car on the inside lane gains on cars in other lanes with no roll at all.
//
// qualify() sets the grid from a seed; prices() the odds for the three bets; simulate() runs a race; script() the
// race a bet will watch.
import { drive, idealLine } from './drive.js';
import { once, simKey } from '../played.js';
import { RNG, clamp, placeChances, realChanceOf } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { LAP, REF_LAP, TRACKS, LANES, MID_LANE, PIT, PIT_ROAD, PIT_ROAD_OUT, PIT_FAST, PIT_BOX, pitBox, BOXES, gridSpot, SECTIONS, TRACK, CIRCUIT, useTrack, sectionAt, wrap, ahead, nextCorner, inwardStep, insideOf, widthAhead, advance } from './track.js';

const P = () => TUNING.fastcar;
export const RUN = 0, PITTING = 1, OUT = 2; // a car's status
export const COOL = 12; // beats after the last car takes the chequered flag, the field slowing round
// the bets: a driver to finish in the top n
// the bets: to win, a podium, a finish in the winnings; each the places it pays down to (the last two tuned)
export const MARKET_IDS = ['win', 'podium', 'top10'];
export const placesOf = (market) => (market === 'podium' ? P().podium ?? 3 : market === 'top10' ? P().top ?? 10 : 1);
export const hits = (order, pick, market) => { const r = order.indexOf(pick); return r >= 0 && r < placesOf(market); };
// screen and race seconds
export const beatsPerLap = () => LAP / 2;
export const beatSecs = () => P().lapSecs / (REF_LAP / 2) / (P().pace || 1); // (a beat the same on every track: a longer lap takes longer)
export const raceSecsPerIncrement = () => P().raceLap / REF_LAP;
// the signed distance round the track from a to b (−50 … 50): how far b is ahead of a
const sd = (a, b) => { let x = b - a; if (x > LAP / 2 || x < -LAP / 2) x -= LAP * Math.round(x / LAP); return x; };

// ---------- qualifying ----------
// One flying lap each, in an order drawn from the seed. → { runOrder (driver indexes, first out first), times (race
// seconds, by driver), splits ([at a third, at two thirds], by driver), grid (driver indexes, pole first) }
export function qualify(seed, drivers, track = CIRCUIT[0]) {
  const T = P(), rng = new RNG(seed >>> 0), n = drivers.length, runOrder = rng.shuffle([...Array(n).keys()]), len = (TRACKS.find((x) => x.id === track) || TRACKS[0]).lap / REF_LAP; // (a longer lap, a longer time)
  const times = drivers.map((d) => Math.round((T.qualiBase + T.qualiSpread * (0.85 * rng.next() + 0.15 * rng.next()) - (d.form || 0) * 0.08) * len * 1000) / 1000);
  const splits = times.map((t) => [t * (0.31 + rng.next() * 0.03), t * (0.64 + rng.next() * 0.03)]);
  const grid = [...Array(n).keys()].sort((a, b) => times[a] - times[b] || a - b);
  return { track, runOrder, times, splits, grid };
}

// ---------- the odds ----------
// The House's price for each car, in grid order (forms: each car's form, pole first), for each bet: the chance it
// finishes in the top 1, the podium's places or the winnings' (3 and 10 unless tuned), as the price has it, leaning to the front of the grid and to form (a car's weight in
// a draw of the finishing order, Plackett–Luce, sampled). → [{ win, podium, top10 }]
export function prices(forms, seed = 1) {
  const T = P(), n = forms.length, rng = new RNG(seed >>> 0), w = forms.map((f, i) => Math.exp(-T.gridLean * i + T.formLean * (f || 0)));
  return placeChances(w, { win: 1, podium: placesOf('podium'), top10: placesOf('top10') }, rng);
}
// how likely a car priced at p really is to land the bet: trueOdds of the way from every car even to the price
export const realChance = realChanceOf(placesOf, P);

// ---------- the race ----------
// opts: n (cars, default 24), laps, solo (one car alone, no fights),
// aggr (each car's aggression, 0 … 1; 0.5 when not given), track (which of the circuit's tracks: track.js TRACKS; the
// first when not given).
// For the checks: start ([{ d, lane, fuel, tyre, vel }] in place of the grid), beats (stop after this many), choose
// ((attacker, defender, options) → { pick, cover }: the two picks made for them), plan ((car, progress) → the lane it
// makes for, in place of its racing line).
// → { seed, n, laps, B (beats), D (progress after each beat, (B+1)·n: row 0 the grid), L (lanes), Y (where across the
// road, a lane number, fractional between lanes: the line it drove), S (statuses),
// C (the caution, per beat), events, finish: { b, order, winner }, stops (per car), crashes }
// FC-3, FR-13 what a driver's aggression does (0 calm … 1 wild): how many beats he takes to set up his next attack (an
// aggressive one fewer, so he attacks more often), and how much likelier a fight of his goes wrong
export const attackGapOf = (aggr) => { const T = P(); return Math.max(1, Math.round(T.attackGap * (1 + T.aggrGap * (1 - 2 * aggr)))); };
export const crashPush = (aggr) => (aggr / 0.5) ** P().crashAggr;

export function simulate(seed, opts = {}) {
  useTrack(opts.track ?? CIRCUIT[0]);
  const T = P(), rng = new RNG(seed >>> 0), n = opts.n ?? 24, laps = opts.laps ?? T.laps, goal = laps * LAP;
  // aggression: each driver's own, moved by the race: with a gap to the car ahead to close, it pushes harder; leading
  // with nobody close behind, it drives within itself and saves fuel and tyres (to make a stop fewer)
  const base = (i) => opts.aggr?.[i] ?? 0.5, agNow = new Float64Array(n).fill(0.5), saving = new Uint8Array(n), chasing = new Uint8Array(n);
  const ag = (i) => agNow[i];
  // an aggressive driver sets up its next attack sooner, and leans to changing lanes (inside, outside) over the draft
  const gapOf = (i) => attackGapOf(ag(i));
  const style = (i, o) => (o === 'draft' ? 1.5 - ag(i) : 0.5 + ag(i));
  // a lane change in a fight wears the tyres, and wears them harder the older they are
  const fightWear = (i) => { tyre[i] -= T.tyreFight * LAP * (1 + T.wearGrowth * clamp(1 - tyre[i] / full(T.tyreLaps), 0, 1)); };
  // through a corner an aggressive driver pushes: carries a little more speed (and works its tyres harder for it)
  const push = (i) => 1 + T.cornerPush * (2 * ag(i) - 1);
  // grip: past the fade point a set of tyres loses corner speed, down to fadeMin of it at the end of its life
  // spent: out of fuel or on worn-out tyres (either, not more for both): it loses every challenge until it has pitted
  const spent = (i) => fuel[i] <= 0 || tyre[i] <= 0;
  const grip = (i) => { const f = clamp(tyre[i] / full(T.tyreLaps), 0, 1); return f >= T.fade ? 1 : T.fadeMin + (1 - T.fadeMin) * (f / T.fade); };
  // where a car stops in the pit lane: its own box, between the entry and the exit
  // A stop, as the cars drive it: off lane 7 at the road in (PIT_ROAD before the pit lane), slowing to the speed limit;
  // down the pit lane's fast lane to its box (BOXES of them, each shared by three teams: a car whose box is taken
  // waits behind it), across into the box, stood there while the crew works, back out into the fast lane and down to
  // the end of the road out, and onto lane 7 once there is room. No car in the pits is on the track; in the pit lane a
  // car keeps a length behind the car ahead in the fast lane.
  const boxOf = pitBox, ENTRY = PIT.from - PIT_ROAD, EXIT = PIT.to + PIT_ROAD_OUT, OUT_LANE = Math.min(LANES, widthAhead(EXIT, 5)); // (the road out brings a car to the outermost lane that runs on past it: lane 5 where the road narrows just after)
  const forPits = (i) => wantPit[i] && !finish && st[i] === RUN && ahead(d[i], ENTRY) < 16; // (heading for the road in: it makes for lane 7)
  const toRoadIn = (i) => forPits(i) && ((sectionAt(d[i]).kind === 'straight' && nextCorner(d[i]).dist > ahead(d[i], ENTRY)) || ahead(d[i], ENTRY) < 3); // (making for lane 7: on the straight to the road in, no corner between; or running wide out of the corner just before it)
  const phase = new Uint8Array(n); // (in the pits: 1 driving in, 2 in its box, 3 driving out, 4 at the end of the road out)
  const pitAhead = (i, at) => { let lim = Infinity; for (let o = 0; o < n; o++) { if (o === i || st[o] !== PITTING || phase[o] === 2) continue; const x = sd(at, pos(o)); if (x > 1e-6 || (x > -1e-6 && o < i)) lim = Math.min(lim, at + x - 1); } return lim; };
  const boxTaken = (i) => { for (let o = 0; o < n; o++) if (o !== i && st[o] === PITTING && phase[o] === 2 && o % BOXES === i % BOXES) return true; return false; };
  // where across the road a car in the pits is (as a lane number past lane 7): eased off lane 7 down the road in, the
  // fast lane, eased across into its box and out of it, eased back towards lane 7 down the road out
  const ease = (a, b2, k) => a + ((b2 - a) * (1 - Math.cos(Math.PI * clamp(k, 0, 1)))) / 2;
  const pitY = (i) => {
    const q = wrap(d[i]), bx = boxOf(i);
    if (phase[i] === 1 && q < PIT.from) return ease(LANES, PIT_FAST, (q - ENTRY) / PIT_ROAD);
    if (phase[i] === 2) return PIT_BOX;
    if (phase[i] <= 3 && Math.abs(q - bx) < 0.8) return ease(PIT_BOX, PIT_FAST, Math.abs(q - bx) / 0.8);
    if (q > PIT.to) { const u = clamp((q - PIT.to) / PIT_ROAD_OUT, 0, 1); return PIT_FAST + (OUT_LANE + 0.75 - PIT_FAST) * u; } // (across at an even rate: no jink in the middle)
    return PIT_FAST;
  };
  // ---- driving: the physics of the car's own path (sport/drive.js) ----
  // grip: the tyres' (fading as they wear), and an aggressive driver uses a little more of it
  const gripOf = (i) => T.grip * grip(i) * push(i) * (chasing[i] ? 1 + T.chasePush : 1); // (a car chasing the one ahead drives closer to the limit)
  const full = (k) => k * LAP;
  const d = new Float64Array(n), lane = new Int8Array(n), st = new Uint8Array(n), fuel = new Float64Array(n), tyre = new Float64Array(n);
  const passing = new Int16Array(n).fill(-1), vel = new Float64Array(n), lf = new Float64Array(n), head = new Float64Array(n), pitT = new Int8Array(n), wantPit = new Uint8Array(n), along = new Int16Array(n).fill(-1), stops = new Uint16Array(n), crew = new Int8Array(n);
  for (let i = 0; i < n; i++) { const [gp, gl] = gridSpot(i); d[i] = gp; lane[i] = opts.solo ? 3 : gl; fuel[i] = full(T.fuelLaps); tyre[i] = full(T.tyreLaps); }
  (opts.start || []).forEach((c, i) => { d[i] = c.d; lane[i] = c.lane; if (c.vel != null) vel[i] = c.vel; if (c.fuel != null) fuel[i] = c.fuel; if (c.tyre != null) tyre[i] = c.tyre; });
  for (let i = 0; i < n; i++) lf[i] = lane[i]; // (each car in the middle of its lane, pointing down the road)
  const line = idealLine(T.lineWide, T.lineReach), plans = new Map(), PIT_LINE = new Float32Array(LAP * 8).fill(LANES);
  const planLine = (i) => { if (!plans.has(i)) plans.set(i, Float32Array.from({ length: LAP * 8 }, (_, k) => opts.plan(i, k / 8))); return plans.get(i); }; // (the checks' own line)
  let cap = Math.ceil(laps * beatsPerLap() * 1.6) + COOL + 400, D = new Float32Array((cap + 1) * n), L = new Int8Array((cap + 1) * n), Y = new Float32Array((cap + 1) * n), S = new Uint8Array((cap + 1) * n), C = new Uint8Array(cap + 1);
  const cap0 = cap, grow = () => { const c2 = cap * 2, grow1 = (A, Ty, k) => { const B2 = new Ty((c2 + 1) * k); B2.set(A); return B2; }; D = grow1(D, Float32Array, n); L = grow1(L, Int8Array, n); Y = grow1(Y, Float32Array, n); S = grow1(S, Uint8Array, n); C = grow1(C, Uint8Array, 1); cap = c2; };
  const log = (b) => { for (let i = 0; i < n; i++) { D[b * n + i] = d[i]; L[b * n + i] = lane[i]; Y[b * n + i] = st[i] === PITTING ? pitY(i) : lf[i]; S[b * n + i] = st[i]; } };
  log(0);
  const events = []; let b = 0, cautionEnd = -1, finish = null, cool = 0, crashes = 0, white = false, lastLeader = 0, contacts = 0, nudges = 0;
  const flagged = new Uint8Array(n), finAt = new Float64Array(n), finLaps = new Int16Array(n); // (each car's own chequered flag: when it crossed the line, and on which lap)
  const ev = (kind, o) => events.push({ b, kind, ...o });
  const dn = new Float64Array(n), ln = new Int8Array(n), drove = new Uint8Array(n), fin2 = new Uint8Array(n), done = new Uint8Array(n), tgt = new Int16Array(n), atk = new Int16Array(n), passed = new Uint8Array(n), wait = new Uint8Array(n), ord = Int16Array.from({ length: n }, (_, k) => k);
  const pos = (i) => (done[i] ? dn[i] : d[i]), lnOf = (i) => (done[i] ? ln[i] : lane[i]);
  const onTrack = (i) => st[i] === RUN;
  // is lane `l` clear for car i between lo and hi increments of where it is now (by the others' current places)?
  // is lane `l` clear within a length of place p (for a car coming out of the pits at the exit)?
  const clearAt = (i, p, l) => { for (let o = 0; o < n; o++) { if (o === i || !solid(o) || lnOf(o) !== l) continue; if (Math.abs(sd(p, pos(o))) < 1.1) return false; } return true; };
  const clear = (i, l, lo, hi) => { for (let o = 0; o < n; o++) { if (o === i || !solid(o) || lnOf(o) !== l) continue; const x = sd(d[i], pos(o)); if (x > lo && x < hi) return false; } return true; };
  // a lane change open to car i: inside the road here and where it is going, and clear
  // (moving in, towards lane 1, is always on while that lane is open here: a car merging for a narrowing goes a lane at a
  // time, and the lane between may close too)
  const canTake = (i, l, hi) => { const p = d[i]; return l >= 1 && l <= sectionAt(p).width && (l < lane[i] || l <= widthAhead(p, 3)) && clear(i, l, -1.05, hi); };
  // in reach: close behind in time, not only in distance (at speed the same gap in seconds is more increments)
  const reachOf = (i) => T.reach * Math.max(1, vel[i] / 2);
  const reachAhead = (i) => { let best = -1, bd = Infinity; const rch = reachOf(i); for (let o = 0; o < n; o++) { if (o === i || !onTrack(o) || Math.abs(lane[o] - lane[i]) > 1 || o === along[i]) continue; // (the car ahead, in its lane or the next, not one it is alongside: at speed the lines run close)
 const x = sd(d[i], d[o]); if (x > (lane[o] === lane[i] ? 0 : 0.8) && x <= rch && x < bd) { bd = x; best = o; } } return best; };
  // the most it may move in its lane without coming within a car's length of the car ahead in that lane
  // (only cars ahead count: two cars level in a lane, which the lane changes never make, would otherwise hold each other)
  const room = (i, l, want) => { let lim = want; for (let o = 0; o < n; o++) { if (o === i || !solid(o) || lnOf(o) !== l) continue; const x = sd(d[i], pos(o)); if ((x > 1e-6 || (x > -1e-6 && o < i)) && x < 12) lim = Math.min(lim, d[i] + x - 1); } return Math.max(d[i], lim); };
  // which way is inside for car i (the coming corner's), and its lanes either side
  const inward = (i) => inwardStep(nextCorner(d[i]).sec);
  // the attack options open to car i chasing car y: inside, outside (if clear), draft
  const options = (i, y) => { const g = sd(d[i], d[y]), k = inward(i), o = ['draft']; if (canTake(i, lane[i] + k, g + 1.6)) o.push('in'); if (canTake(i, lane[i] - k, g + 1.6)) o.push('out'); return o; };
  const lean = (i, o) => { const c = nextCorner(d[i]); return style(i, o) * (o === 'in' ? (c.dist <= 10 ? T.insideLean : 1) : o === 'draft' ? (c.dist > 10 ? T.draftLean : 0.7) : 1); };
  // The line a driver sets out to drive (traffic allowing): out-in-out. Wide before a corner, to the inside for the apex
  // (its first half), and then let it run out wide (the physics carries it out: see fastest()); move in early for a
  // narrowing. Only the plan: how fast it goes round is the path it actually drives.
  const lineLane = (i) => {
    if (opts.plan) return opts.plan(i, d[i]); // (the checks: a line laid down for it)
    if (toRoadIn(i)) return LANES; // (for the road in, once past the last corner before it)
    const p = d[i], sec = sectionAt(p), c = nextCorner(p), narrow = widthAhead(p, 10);
    if (lane[i] > narrow) return narrow;
    if (c.dist === 0) { const into = (wrap(p) - sec.from) / sec.len; return into < 0.5 ? insideOf(sec) : clamp(insideOf(sec) - T.lineWide * inwardStep(sec), 1, sec.width); }
    if (c.dist <= 1.5) return Math.min(insideOf(c.sec), narrow); // (turn in)
    if (c.dist <= 9) return clamp(insideOf(c.sec) - T.lineWide * inwardStep(c.sec), 1, narrow); // (wide for the entry)
    return lane[i];
  };
  const leaderNow = () => { let best = -1; for (let i = 0; i < n; i++) if (st[i] !== OUT && (best < 0 || d[i] > d[best])) best = i; return best; };
  const orderNow = (arr) => [...Array(n).keys()].filter((i) => st[i] !== OUT).sort((a, c) => arr[c] - arr[a] || a - c);
  // The chance a fight goes wrong: from how hard the attacker is pushing (its aggression now: late in the race, chasing,
  // all raise it) and the state of the two cars (worn tyres, a car running long before a stop it needs), more where
  // they are three or four abreast, in a corner, where the road narrows.
  let tight = null, tights = 0; // (the last fight's spot: cars abreast round it, and the road's width there; how many fights were in a crowd)
  const wornOf = (i) => clamp(1 - tyre[i] / full(T.tyreLaps), 0, 1);
  function crashChance(x, y) {
    const p = pos(y), sec = sectionAt(p); let abreast = 0;
    for (let o = 0; o < n; o++) { if (!onTrack(o)) continue; if (Math.abs(sd(p, pos(o))) < 1) abreast++; }
    tight = { abreast, width: sec.width }; if (abreast > 2) tights++;
    const wear = Math.max(wornOf(x), wornOf(y)), push = crashPush(ag(x));
    return T.crashBase * push * (1 + T.crashWear * wear ** 2) * (1 + T.crashAbreast * Math.max(0, abreast - 2)) * (sec.kind === 'hard' ? T.crashHard : sec.kind === 'soft' ? T.crashSoft : 1) * (sec.width < LANES ? T.crashNarrow : 1);
  }
  // No car ends a move in a lane that has closed: it stops short of the narrowing and merges when there is room. A
  // car already squeezed into one (pushed there in a fight) takes the lane inside if it can, and otherwise rides the
  // edge at +1, a tight spot.
  function keepOpen(i) {
    if (ln[i] <= sectionAt(dn[i]).width) return;
    if (ln[i] <= sectionAt(d[i]).width) { // (stop short of where the first narrow section starts)
      for (let k = 1, s = sectionAt(d[i]); k <= SECTIONS.length; k++) { const nx = SECTIONS[(s.i + k) % SECTIONS.length]; if (nx.width < ln[i]) { dn[i] = Math.max(d[i], d[i] + ahead(d[i], nx.from) - 0.05); return; } }
      return;
    }
    const w = sectionAt(d[i]).width;
    if (canTake(i, w, 1.6)) { ln[i] = w; fin2[i] = 1; return; }
    dn[i] = Math.min(dn[i], advance(d[i], ln[i], 1));
    const cc = T.crashBase * T.crashNarrow; if (rng.chance(cc)) crash([i], d[i], 'squeeze');
  }
  // A crash: the cars in it are out of the race. Each one goes off its own way (kinds: a spin, into the wall, a wheel
  // torn off, over on its back), sliding on down the road and across it towards the outside, slowing, until it comes to
  // rest by the wall, off the racing lanes; while it slides it is in the way, and the cars behind it get round it as
  // they can (a car right behind, or beside it, may be collected: a cautious driver less often). The wreck is cleared
  // away under the caution, by the time the field comes round to it again.
  const crashed = [], wv = new Float64Array(n), wrest = new Float64Array(n), wst = new Uint8Array(n), wrecks = []; // (wst: 1 sliding, 2 at rest, 3 cleared)
  const sliding = (o) => wst[o] === 1 && lf[o] > 0.6 && lf[o] < sectionAt(d[o]).width + 0.4; // (a wreck still on the road: in the way)
  const solid = (o) => onTrack(o) || sliding(o);
  function crash(cars, at, how) {
    const out = cars.filter((c) => st[c] === RUN); if (!out.length) return;
    // the cars right behind or beside each one may be collected
    for (const c of [...out]) { for (let o = 0; o < n; o++) { if (out.includes(o) || !onTrack(o) || Math.abs(lane[o] - lane[c]) > 1) continue; const g = sd(pos(o), pos(c)); if (g > -0.6 && g <= T.reach && rng.chance(T.collect * (lane[o] === lane[c] ? 1 : 0.5) * (0.5 + ag(o)))) out.push(o); } }
    const sec = sectionAt(at), outward = sec.kind === 'straight' ? 0 : -inwardStep(sec), kinds = [];
    for (const c of out) {
      st[c] = OUT; crashed.push(c); wst[c] = 1; along[c] = -1; passing[c] = -1;
      // where it ends up: towards the outside of a corner, the nearer edge on a straight (lanes past the edge: by the wall)
      const side = outward || (lf[c] > (sec.width + 1) / 2 ? 1 : -1); wrest[c] = side > 0 ? sec.width + 0.95 : 0.05;
      const fast = vel[c] > 2.4, roll = rng.next();
      const kind = c === out[0] && fast && out.length > 1 && roll < T.crashFlip ? 'flip' : roll < 0.3 ? 'wheel' : roll < 0.6 ? 'wall' : 'spin';
      wv[c] = Math.max(1, vel[c] * (kind === 'wall' ? 0.6 : 0.85)); kinds.push(kind);
      wrecks.push({ car: c, b: b + 1, kind, dir: rng.chance(0.5) ? 1 : -1, side, turns: kind === 'spin' ? 1 + rng.int(3) : kind === 'flip' ? 1 + rng.int(2) : 0, rest: -1, clear: -1, lap: d[leaderNow()] });
    }
    crashes++; ev('crash', { cars: out, kinds, at: wrap(at), how, ...(how === 'fight' ? tight : {}) });
    if (cautionEnd < 0) ev('caution', {}); cautionEnd = d[leaderNow()] + T.cautionLaps * LAP; // (a crash under caution runs it on)
  }
  // a wreck's slide this beat: on down the road, slowing, across towards where it comes to rest
  function slide(i) {
    if (wst[i] === 1) {
      dn[i] = d[i] + wv[i]; wv[i] *= T.slideDecel; if (wrest[i] > 1) wrest[i] = sectionAt(dn[i]).width + 0.95; lf[i] += (wrest[i] - lf[i]) * T.slideAcross; /* (by the wall on its side: the road's width where it is now) */ ln[i] = clamp(Math.round(lf[i]), 1, LANES);
      if (wv[i] < 0.06 && Math.abs(wrest[i] - lf[i]) < 0.08) { wst[i] = 2; lf[i] = wrest[i]; const w = wrecks.find((x) => x.car === i); if (w) w.rest = b + 1; }
    }
  }
  // Speed: each car carries its speed (vel, cells a beat) from beat to beat: up towards top speed (and the tow) on the
  // power, down by braking, never more round a bend than its grip allows (fastest()). Before a corner it brakes from far
  // enough out to arrive at the speed its line through it allows (cornerSpeed()). An aggressive driver brakes later and
  // harder and gets on the power sooner, and uses a little more grip; braking hard and loading the tyres up wear them.
  const brakeOf = (i) => T.brake * (1 + T.brakeAggr * (2 * ag(i) - 1)), accelOf = (i) => T.accel * (1 + T.accelAggr * (2 * ag(i) - 1));
  // the tow: on a straight, a car a few lengths behind another in its lane rides its slipstream up to it (only close:
  // a car on its own gets nothing, so a leader clear of the pack is caught only when its tyres fade or it stops)
  // how far ahead the nearest wreck still sliding on the road is, in lane l (Infinity: none within 12)
  const wreckAhead = (i, l) => { let best = Infinity; for (const w of wrecks) { const o = w.car; if (!sliding(o) || Math.abs(lf[o] - l) > 0.75) continue; const x = sd(d[i], pos(o)); if (x > -0.9 && x < 12) best = Math.min(best, Math.max(0, x)); } return best; };
  const LANE_LINES = new Map(), laneLine = (l) => { if (!LANE_LINES.has(l)) LANE_LINES.set(l, new Float32Array(LAP * 8).fill(l)); return LANE_LINES.get(l); };
  const towOf = (i) => { if (!T.tow) return 0; for (let o = 0; o < n; o++) { if (o === i || !onTrack(o) || lane[o] !== lane[i]) continue; const x = sd(d[i], d[o]), rch = reachOf(i); if (x > rch && x <= T.towReach * Math.max(1, vel[i] / 2)) return Math.min(T.tow, x - rch); } return 0; };

  while (true) {
    if (b + 1 > cap) grow();
    const caution = cautionEnd >= 0 && !finish, lead = leaderNow();
    done.fill(0); tgt.fill(-1); atk.fill(-1); drove.fill(0); fin2.fill(0);
    { const top = leaderNow(); for (let i = 0; i < n; i++) {
      let gapA = Infinity, gapB = Infinity; if (onTrack(i)) for (let o = 0; o < n; o++) { if (o === i || !onTrack(o)) continue; const x = sd(d[i], d[o]); if (x > 0) gapA = Math.min(gapA, x); else gapB = Math.min(gapB, -x); }
      const chase = gapA > reachOf(i) && gapA < T.chaseGap, cruise = i === top && gapB > T.chaseGap / 2 && cautionEnd < 0 && !opts.solo; // (a car alone, qualifying, never eases off)
      // (and the later in the race, the harder they push: all but the leader, who has the race to lose)
      const late = i === top ? 0 : (T.lateAggr ?? 0) * clamp(d[i] / goal, 0, 1) ** 2;
      saving[i] = cruise ? 1 : 0; chasing[i] = chase ? 1 : 0; agNow[i] = clamp(base(i) + late + (chase ? T.chaseAggr : 0) - (cruise ? T.leadCalm : 0), 0, 1);
    } }
    // who attacks whom (not under caution, nor once the flag is out, nor a worn car)
    if (!caution && !opts.solo) for (let i = 0; i < n; i++) { if (!onTrack(i) || flagged[i] || spent(i) || forPits(i)) continue; const y = reachAhead(i); // (a car making for the road in races nobody; and nobody races a car that has taken the flag)
      // (boxed in, nowhere to go but the draft: no attack; it keeps pace in the tow until a lane opens)
      if (y >= 0 && !flagged[y] && options(i, y).length > 1) { tgt[i] = y; if (atk[y] < 0 || sd(d[atk[y]], d[y]) > sd(d[i], d[y])) atk[y] = i; } }
    for (let i = 0; i < n; i++) if (tgt[i] >= 0 && atk[tgt[i]] !== i) tgt[i] = -1; // (only the nearest car behind in a lane attacks)
    // a car setting up its next attack sits in the draft: its car ahead is not under attack this beat
    for (let i = 0; i < n; i++) { if (wait[i] > 0) { wait[i]--; if (tgt[i] >= 0) atk[tgt[i]] = -1; } }
    passed.fill(0); for (let i = 0; i < n; i++) if (along[i] >= 0) { if (st[i] === RUN && st[along[i]] === RUN) passed[along[i]] = 1; else along[i] = -1; } // (a car being passed moves +1; a pass by a car since stopped or out is off)
    // the last word on a move: out of closed lanes, and a lane change that would land within a length of a car already in
    // that lane is called off (the car stays in its lane and keeps its distance)
    const fin = (i) => {
      if (st[i] === RUN) {
        keepOpen(i);
        if (ln[i] !== lane[i]) for (let o = 0; o < n; o++) { if (o === i || !onTrack(o) || lnOf(o) !== ln[i] || Math.abs(sd(dn[i], pos(o))) >= 1) continue; ln[i] = lane[i]; dn[i] = room(i, lane[i], dn[i]); keepOpen(i); fin2[i] = 1; break; }
      }
      done[i] = 1;
    };
    const resolve = (i) => {
      if (done[i]) return; done[i] = 2; // (2: being resolved, so a chain never loops)
      const out = () => fin(i);
      ln[i] = lane[i]; dn[i] = d[i];
      if (st[i] === OUT) { slide(i); return out(); }
      if (st[i] === PITTING) {
        const lap0 = d[i] - wrap(d[i]);
        if (phase[i] === 2) { // in its box: the crew at work
          if (--pitT[i] <= 0) { phase[i] = 3; vel[i] = 0; fuel[i] = full(T.fuelLaps); tyre[i] = full(T.tyreLaps); wantPit[i] = 0; }
          return out();
        }
        // back on the track: from the road out (from halfway down it, at the speed it has built up, where it is across) as
        // soon as lane 7 has room beside and behind it; at the end of it, it waits rolling for room
        const join = () => { st[i] = RUN; phase[i] = 0; ln[i] = OUT_LANE; lf[i] = pitY(i); head[i] = 0; drove[i] = 1; ev('pitout', { car: i, crew: crew[i] }); };
        if (phase[i] === 4) { if (clear(i, OUT_LANE, -2.6, 1.3)) { join(); dn[i] = room(i, OUT_LANE, d[i] + Math.max(0.8, vel[i] + accelOf(i))); vel[i] = dn[i] - d[i]; } else vel[i] *= 0.5; return out(); }
        // driving: in to its box at the speed limit (slowing to it); out of it at the limit down the pit lane, then
        // pulling away down the road out
        const onRoad = phase[i] === 3 && wrap(d[i]) >= PIT.to - 1e-9, v = phase[i] === 1 ? Math.max(T.pitSpeed, vel[i] - brakeOf(i)) : onRoad ? Math.min(T.pitSpeed * 1.4, vel[i] + accelOf(i)) : Math.min(T.pitSpeed, vel[i] + accelOf(i)), goal2 = lap0 + (phase[i] === 1 ? boxOf(i) : EXIT);
        if (onRoad && wrap(d[i]) >= PIT.to + PIT_ROAD_OUT * (OUT_LANE < LANES ? 0.85 : 0.4) && clear(i, OUT_LANE, -2.6, 1.3)) { join(); dn[i] = room(i, OUT_LANE, d[i] + v); vel[i] = dn[i] - d[i]; return out(); }
        let to = Math.min(d[i] + v, goal2, pitAhead(i, d[i]));
        if (phase[i] === 1 && to >= goal2 - 1e-9) { if (boxTaken(i)) to = Math.min(to, goal2 - 0.9); else { phase[i] = 2; to = goal2; } }
        else if (phase[i] === 3 && to >= goal2 - 1e-9) { phase[i] = 4; to = goal2; }
        dn[i] = Math.max(d[i], to); vel[i] = dn[i] - d[i]; ln[i] = LANES;
        return out();
      }
      if (flagged[i] || caution) { // under caution (or after its flag): slow, in line, no passing; round a wreck in its lane, merging for a narrowing
        const want = lineLane(i);
        if (wreckAhead(i, lane[i]) < 9) { for (const l of [lane[i] - 1, lane[i] + 1]) if (l >= 1 && l <= widthAhead(d[i], 3) && canTake(i, l, 2.2) && wreckAhead(i, l) >= 9) { ln[i] = l; break; } }
        else if (want < lane[i] && canTake(i, lane[i] - 1, 2.2)) ln[i] = lane[i] - 1;
        // the pace: the leader at the caution's (the pace car's), the rest closing up behind the car ahead, a length back
        // (the car ahead: the nearest already moved this beat, the order being worked front to back)
        let ahead1 = -1, ga = Infinity; for (let o = 0; o < n; o++) { if (o === i || !onTrack(o) || done[o] !== 1) continue; const x = sd(d[i], dn[o]); if (x > 0.05 && x < ga) { ga = x; ahead1 = o; } }
        const pace = flagged[i] ? T.coolPace : T.cautionPace, target = i !== lead && !flagged[i] && ga > 2.5 ? pace * 1.6 : pace;
        const vp = b > 0 ? d[i] - D[(b - 1) * n + i] : 0; // (speeds here along the road, whatever the lane: its last beat's)
        const v = vp > target ? Math.max(target, vp - brakeOf(i) * 0.7) : Math.min(target, vp + accelOf(i) * 0.5);
        dn[i] = room(i, ln[i], d[i] + v);
        // (never past the car ahead: a length behind it in its lane, at most level beside it; but a car held up where its
        // lane closes is let by, or the cars beside it and it would wait on each other for ever)
        if (ahead1 >= 0 && caution && !flagged[i] && ga < 6 && lnOf(ahead1) <= widthAhead(pos(ahead1), 4)) dn[i] = Math.max(d[i], Math.min(dn[i], d[i] + ga - (lnOf(ahead1) === ln[i] ? 1.2 : 0.05)));
        return out();
      }
      const y = tgt[i];
      if (y >= 0) {
        along[i] = -1; resolve(y);
        // between attacks (a few beats to set the next one up) it sits in the draft, tucked in
        if (atk[y] !== i) { dn[i] = room(i, ln[i], d[i] + (dn[y] - d[y])); return out(); }
        wait[i] = gapOf(i);
        const opts2 = options(i, y), forced = opts.choose?.(i, y, opts2);
        const pick = forced?.pick ?? rng.weighted(opts2, (o) => lean(i, o)), cover = forced?.cover ?? rng.weighted(opts2, (o) => lean(y, o));
        let read = cover === pick || (!forced && rng.chance(T.readEdge));
        if (opts2.length === 1) read = true; // (boxed in: nowhere to go but the draft, no slingshot)
        else {
          // the more aggressive of the two has the edge: an attacker committing harder than its defender gets read less
          // often, a defender more aggressive than its attacker reads it more often
          const lean2 = T.aggrEdge * (ag(i) - ag(y)); if (!forced && lean2 && rng.chance(Math.abs(lean2))) read = lean2 < 0;
          read = (read);
        }
        if (spent(y) && opts2.length > 1) read = false; // (out of fuel or on worn-out tyres: it cannot hold anyone off; every challenge on it is lost)
        if (pick !== 'draft') fightWear(i); if (cover !== 'draft') fightWear(y);
        const cc = crashChance(i, y); if (cc > 0 && rng.chance(cc)) { crash([i, y], d[y], 'fight'); if (st[i] === OUT) return out(); }
        const dy = dn[y] - d[y], g = sd(d[i], d[y]);
        if (!read) {
          const side = pick === 'draft' ? (opts2.includes('in') ? 'in' : 'out') : pick;
          ln[i] = lane[i] + (side === 'in' ? inward(i) : -inward(i));
          dn[i] = Math.min(d[i] + g + dy, d[i] + dy + 1); // (a cell gained on the defender, no further than level)
          if (d[i] + g + dy - dn[i] < 0.5) { dn[i] = d[i] + g + dy; along[i] = y; passing[i] = y; }
          dn[i] = room(i, ln[i], dn[i]);
          ev('attack', { car: i, def: y, side: pick, got: true, at: wrap(d[i]), open: opts2.length, both: opts2.includes('in') && opts2.includes('out') });
        } else {
          dn[i] = pick === 'draft' ? d[i] + dy : advance(d[i], lane[i], 1);
          dn[i] = room(i, ln[i], dn[i]); along[i] = -1;
          ev('attack', { car: i, def: y, side: pick, got: false, at: wrap(d[i]), open: opts2.length, both: opts2.includes('in') && opts2.includes('out') });
        }
        return out();
      }
      // alongside a car it passed, with nobody ahead in reach: complete the pass, a length ahead of it
      const a = along[i]; along[i] = -1;
      if (a >= 0 && st[a] === RUN && Math.abs(sd(d[i], d[a])) < 1.2) {
        // (a length ahead of where it is on the road: the car passed may be laps ahead or behind in the count, so the gap
        // is taken round the lap, never from its total distance, which would hand the passer every lap between them)
        resolve(a); dn[i] = room(i, ln[i], Math.max(advance(d[i], lane[i], 2), d[i] + sd(d[i], d[a]) + (dn[a] - d[a]) + 1));
        if (dn[i] > dn[a] && passing[i] === a) { passing[i] = -1; ev('pass', { car: i, over: [a], side: (lane[i] - lane[a]) * inward(i) > 0 ? 'in' : 'out' }); }
        return out();
      }
      // open road: of staying in its lane or moving a lane either way (where there is room), the move that gets it
      // furthest this beat within its grip, leaning to its line; held to +1 while being attacked
      if (lane[i] > widthAhead(d[i], 2) && !canTake(i, lane[i] - 1, 2.6)) { // (its lane is closing and the one inside is taken: it backs off, never into the narrowing)
        let edge = Infinity; for (let x = 0; x <= 3; x += 0.25) if (sectionAt(d[i] + x).width < lane[i]) { edge = d[i] + x - 0.05; break; }
        dn[i] = room(i, ln[i], Math.max(d[i], Math.min(advance(d[i], ln[i], 1), edge))); return out();
      }
      // a wreck sliding ahead in its lane: it makes for a lane clear of it (and brakes for it, room() below, if it cannot)
      const wa = wreckAhead(i, lane[i]); let dodge = null;
      if (wa < 10) for (const l of [lane[i] - 1, lane[i] + 1, lane[i] - 2, lane[i] + 2]) if (l >= 1 && l <= widthAhead(d[i], 3) && wreckAhead(i, l) >= 10) { dodge = l; break; }
      // drive it: its line (or the lane its racing line wants), within the lanes free to it, as fast as its grip lets
      const held = atk[i] >= 0 || passed[i], w = sectionAt(d[i]).width;
      const loL = canTake(i, lane[i] - 1, 2.6) ? lane[i] - 1 : lane[i], hiL = Math.min(w, widthAhead(d[i], 3), canTake(i, lane[i] + 1, 2.6) ? lane[i] + 1 : lane[i]);
      const top = held ? Math.min(1, T.topSpeed) : T.topSpeed + (sectionAt(d[i]).kind === 'straight' ? towOf(i) : 0);
      const m = drive({ p: d[i], lf: lf[i], head: head[i], v: vel[i] }, { lo: Math.min(loL, lane[i]), hi: Math.max(lane[i], hiL), top, grip: gripOf(i), accel: accelOf(i), brake: brakeOf(i), line: opts.plan ? planLine(i) : dodge != null ? laneLine(dodge) : toRoadIn(i) ? PIT_LINE : line, ease: dodge != null ? 1.5 : 3 });
      ln[i] = clamp(Math.round(m.lf), 1, w); dn[i] = room(i, ln[i], m.p); drove[i] = 1;
      lf[i] = m.lf; head[i] = m.head; vel[i] = dn[i] < m.p - 1e-6 ? Math.max(0.3, dn[i] - d[i]) : m.v; // (held up by the car ahead: down to its pace)
      tyre[i] -= LAP * 0.01 * (T.loadWear * m.load + T.slideWear * m.scrub);
      return out();
    };
    for (let k = 1; k < n; k++) { const v = ord[k]; let j = k - 1; while (j >= 0 && d[ord[j]] < d[v]) { ord[j + 1] = ord[j]; j--; } ord[j + 1] = v; } // (front to back: it barely changes beat to beat)
    for (let k = 0; k < n; k++) resolve(ord[k]);
    // fuel and tyres, the pits (decided round the back of the hairpin, taken at the pit lane)
    for (let i = 0; i < n; i++) {
      if (st[i] !== RUN) continue;
      const moved = dn[i] - d[i], sec = sectionAt(d[i]), save = saving[i] ? 1 - T.leadSave : 1; fuel[i] -= moved * save; tyre[i] -= moved * save;
      // a car moved by the rules this beat (a fight, the caution, the pits) is straight in its lane at the pace it went;
      // braking hard wears the tyres (the more aggressive, the more)
      if (!drove[i]) { const v1 = moved / Math.max(1e-6, advance(d[i], ln[i], 1) - d[i]); if (v1 < vel[i] - 0.2) tyre[i] -= (vel[i] - v1) * T.brakeWear * 2 * ag(i); vel[i] = v1; lf[i] = ln[i]; head[i] = 0; }
      else if (fin2[i]) { lf[i] = ln[i]; head[i] = 0; } // (its lane change called off: back in its lane)
      if (spent(i)) wantPit[i] = 1;
      const p0 = wrap(d[i]), p1 = p0 + moved;
      if (!finish && p0 < ENTRY - 12 && p1 >= ENTRY - 12 && !wantPit[i]) wantPit[i] = decidePit(i) ? 1 : 0; // (decided a little before the road in)
      if (!finish && wantPit[i] && p0 < ENTRY && p1 >= ENTRY && ln[i] >= LANES - (Math.min(fuel[i] / full(T.fuelLaps) * T.fuelLaps, tyre[i] / full(T.tyreLaps) * T.tyreLaps) < 1.1 ? 3 : 2)) { // (off at the road in, from lane 7, or 6 or 5 cutting across; from 4 if it would not make another lap)
        st[i] = PITTING; phase[i] = 1; crew[i] = T.crewMin + rng.int(T.crewMax - T.crewMin + 1) + (spent(i) ? T.crewSpent : 0); pitT[i] = crew[i]; /* (longer for a car come in dry or on worn-out tyres) */ stops[i]++;
        dn[i] = d[i] + (ENTRY - p0); ln[i] = LANES; along[i] = -1; ev('pit', { car: i });
      }
    }
    function decidePit(i) {
      const lapsLeft = (goal - d[i]) / LAP, f = fuel[i] / LAP, ty = tyre[i] / LAP, least = Math.min(f, ty);
      if (lapsLeft <= least - 0.5) return false; // (it can make the flag)
      if (least <= 1.45) return true; // (its last chance: it would not make another lap, with a little in hand in case traffic keeps it from the road in)
      if (least > T.pitWindow) return false;
      // (short of that, most run on past the pits once or twice: likelier the less is left)
      let p = T.pitEager * (1 - (least - 1.45) / Math.max(0.1, T.pitWindow - 1.45)) ** 2;
      if (cautionEnd >= 0) p += 0.6;
      for (let o = 0; o < n; o++) if (o !== i && wantPit[o] && Math.abs(sd(d[i], d[o])) < 3) p += 0.3; // (with the cars round it)
      if (i === lead) { let gap = Infinity; for (let o = 0; o < n; o++) if (o !== i && st[o] !== OUT) gap = Math.min(gap, d[i] - d[o]); if (gap > 3) p *= 0.5; } // (a leader with a gap may run long)
      return rng.chance(clamp(p, 0, 1));
    }
    // a pass made: a car that came alongside another and is now clear ahead of it, by whatever way it got there (on to
    // the next car, or through the corner); called off if it dropped back behind
    for (let i = 0; i < n; i++) { const a = passing[i]; if (a < 0) continue; if (st[i] !== RUN || st[a] !== RUN) { passing[i] = -1; continue; } const x = sd(dn[a], dn[i]); if (x > 0.6) { passing[i] = -1; ev('pass', { car: i, over: [a], side: (ln[i] - ln[a]) * inward(i) > 0 ? 'in' : 'out' }); } else if (x < -1.2) passing[i] = -1; }
    // Cars that would end the beat on top of each other (within a length along the road, less than a car's width across):
    // in lanes of their own, each is held to its own (its line drifting into the next lane's car checked); in one lane,
    // they touch: the car behind is knocked back a length behind, and it may be a crash.
    for (let i = 0; i < n; i++) { if (st[i] !== RUN) continue; for (let o = i + 1; o < n; o++) {
      if (st[o] !== RUN || st[i] !== RUN || Math.abs(sd(dn[i], dn[o])) >= 0.85 || Math.abs(lf[i] - lf[o]) >= 0.6) continue;
      if (opts.contactLog) opts.contactLog.push({ b, i, o, x: sd(dn[i], dn[o]), y: lf[o] - lf[i], li: ln[i], lo: ln[o], di: drove[i], do: drove[o] });
      if (ln[i] !== ln[o]) { for (const c of [i, o]) { lf[c] = ln[c] + clamp(lf[c] - ln[c], -0.2, 0.2); head[c] *= 0.5; } nudges++; continue; }
      const [t, f] = sd(dn[i], dn[o]) > 0 ? [i, o] : [o, i]; contacts++;
      dn[t] = Math.max(d[t], dn[t] + sd(dn[t], dn[f]) - 0.9); vel[t] = Math.min(vel[t], vel[f]);
      if (rng.chance(T.contactCrash)) crash([t, f], dn[f], 'contact');
    } }
    for (let i = 0; i < n; i++) { d[i] = dn[i]; lane[i] = ln[i]; }
    b++;
    // a new leader once clear of the old one by a length (the order swings back and forth through the corners as the
    // inside lane gains; that is not a change of lead until it sticks), or the old one has stopped or crashed
    const top = leaderNow();
    if (!finish && !opts.solo && top >= 0 && top !== lastLeader && (st[lastLeader] !== RUN || d[top] - d[lastLeader] >= 1)) { ev('lead', { car: top, from: lastLeader }); lastLeader = top; }
    if (cautionEnd >= 0 && d[leaderNow()] >= cautionEnd) { cautionEnd = -1; if (!finish) ev('green', {}); }
    C[b] = cautionEnd >= 0 ? 1 : 0;
    const lead2 = leaderNow();
    if (!white && d[lead2] >= goal - LAP) { white = true; ev('white', { car: lead2 }); }
    // (the winner: of the cars across the line at the end of the last lap this beat, the first to it)
    const crossAt = (i) => { const was = D[(b - 1) * n + i], line2 = Math.floor(d[i] / LAP) * LAP; return was < line2 ? (line2 - was) / Math.max(1e-6, d[i] - was) : Infinity; };
    if (!finish && d[lead2] >= goal) { let w = lead2; for (let i = 0; i < n; i++) if (st[i] === RUN && d[i] >= goal && crossAt(i) < crossAt(w)) w = i; finish = { b, order: null, winner: w }; ev('finish', { car: w }); }
    // the chequered flag for each car: the winner's, then each one the next time it crosses the line
    if (finish) for (let i = 0; i < n; i++) {
      if (flagged[i] || st[i] !== RUN) continue; const was = D[(b - 1) * n + i], line2 = Math.floor(d[i] / LAP) * LAP;
      if (i === finish.winner || (was < line2 && (b > finish.b || d[i] >= goal))) { flagged[i] = 1; finLaps[i] = Math.round(line2 / LAP); finAt[i] = b - 1 + clamp((line2 - was) / Math.max(1e-6, d[i] - was), 0, 1); ev('home', { car: i, laps: finLaps[i] }); }
    }
    // the wrecks: cleared away by the time the field comes round to them again
    { const L2 = leaderNow(); for (const w of wrecks) if (w.clear < 0 && w.rest >= 0 && d[L2] - w.lap >= T.clearLap * LAP && ahead(d[L2], d[w.car]) < 14) { w.clear = b; wst[w.car] = 3; } } // (gone as the leader comes up to it)
    log(b);
    if (finish && [...Array(n).keys()].every((i) => st[i] === OUT || flagged[i])) { if (++cool >= COOL) break; }
    if (finish && b > finish.b + 3 * beatsPerLap()) break; // (never in practice: a car stranded)
    if (opts.beats && b >= opts.beats) break;
    if (b > cap0 * 4 || leaderNow() < 0) { if (b > cap0 * 4 && opts.onStuck) opts.onStuck(b); break; } // (never in practice: every car out, or the field stuck)
  }
  const B = b;
  // (a race that never reached the flag, every car out or the field stuck: settled where it stands)
  if (!finish) { const lead3 = [...Array(n).keys()].sort((a, c) => (st[a] === OUT) - (st[c] === OUT) || d[c] - d[a])[0]; finish = { b: B, order: null, winner: lead3, short: true }; }
  // the result: by laps done when each car took its flag, then by when it took it; the crashed last, the last to go out
  // first of them
  if (finish) finish.order = [...Array(n).keys()].filter((i) => st[i] !== OUT).sort((a, c) => flagged[c] - flagged[a] || finLaps[c] - finLaps[a] || finAt[a] - finAt[c] || d[c] - d[a]).concat(crashed.slice().reverse());
  return { seed, track: TRACK.id, n, laps, B, finAt: [...finAt], finLaps: [...finLaps], D: D.subarray(0, (B + 1) * n), L: L.subarray(0, (B + 1) * n), Y: Y.subarray(0, (B + 1) * n), S: S.subarray(0, (B + 1) * n), C: C.subarray(0, B + 1), events, finish, stops: [...stops], crashes, tights, contacts, nudges, wrecks, home: [...finAt], fuel: [...fuel], tyre: [...tyre] };
}

// The race a bet will watch: the one the seed runs. Nothing is drawn first and nothing is steered: the tickets are on,
// the race is run, and the result is the result. aggr: each car's aggression. → { simSeed, track, aggr, order, winner }
// (replay() runs it again, for the screen)
// (a Grand Prix is played once a run: the result here and the race the screen runs are the one playing, played.js)
// (and its track put in use, as playing it puts it)
const race = (seed, aggr, track) => { const r = once(simKey('fastcar', seed, null, { aggr, track }), () => simulate(seed, { aggr, track }), ['race', seed, aggr, track]); useTrack(track ?? CIRCUIT[0]); return r; };
export function script(seed, aggr = null, track = CIRCUIT[0]) {
  const r = race(seed, aggr, track), bs = beatSecs();
  // (each car's race time in seconds, from the green flag to its chequered flag, for a car that ran the full distance)
  const times = r.finAt.map((x, i) => (r.finLaps[i] >= r.laps ? Math.round(x * bs * 10) / 10 : null));
  return { simSeed: seed >>> 0, track, aggr, order: [...r.finish.order], winner: r.finish.winner, times };
}
// the race a scripted result runs (for the screen and the checks)
export const replay = (m) => race(m.simSeed, m.aggr, m.track);
// a qualifying lap: one car alone round the racing line (for the screen)
// A car alone on the track, qualifying: an out lap, then its flying lap flat out (as aggressive as a driver gets)
export const soloLap = (seed, track) => simulate(seed, { n: 1, laps: 3, solo: true, track, aggr: [1] });
