// Beast Racing: the Sports Book's horse race, run for its TV. Pure logic, no DOM (docs/BEASTRACE.md, Stages 14–15; the
// track is in sport/course.js, each kind of beast's own way of running in content/beasts.js).
//
// The racing is FastCar's (sport/fastcar.js), changed for what a ridden animal is. A race is a run of beats; every beat
// each runner moves once, front of the field first, by its gear: rated, cruising, sent on, asked, spent. It has a tank
// in place of fuel and tyres and nowhere to fill it, so pace makes the race. A runner in reach of another in its path
// is covered up (it spends less) and may sit there; when it wants more pace than the one ahead it makes a move: the
// rail, outside or wait, against the defender's shut the rail, carry them wide or kick on.
//   Defence wrong: the mover takes the path it picked and comes alongside (a wait read wrong: through on the open side).
//   Defence right: shut off. The mover is checked; the defender keeps its pace and pays tank for it. (A wait read
//     right: still covered, and the defender has kicked on.)
// Round a turn every path out is longer, so the rail is the short way and a wide trip costs ground. Once in the race
// the jockey asks, and the beast runs asked until its tank is gone. Nobody falls: trouble is a check or a bump, and a
// bump that cost a place is looked at by the stewards before the result is official.
//
// card() draws the day, the field, the rides and the posts from a seed; chances() prices the three bets by running
// the card; simulate() runs a race; script() is the race a bet will watch.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { KINDS, KIND_IDS, BEASTS, styleOf, realmOf } from '../content/beasts.js';
import { JOCKEYS } from '../content/jockeys.js';
import { once, simKey } from '../played.js';
import { PATHS, GOAL, REF, DISTANCES, withRace, inTurn, sectionAt, advance, progressPer, poles, chute } from './course.js';

const P = () => TUNING.beast;
export const RATED = 0, CRUISE = 1, SENT = 2, ASKED = 3, SPENT = 4, CHECKED = 5, PULLED = 6; // a runner's gear, as it is logged
export const GALLOP = 28; // beats after the last runner is home, the field pulling up round the turn
export const GOINGS = ['fast', 'good', 'muddy', 'sloppy'];
// the bets: to win, to place, to show: each the places it pays down to (the last two tuned)
export const MARKET_IDS = ['win', 'place', 'show'];
export const placesOf = (market) => (market === 'place' ? P().place ?? 2 : market === 'show' ? P().show ?? 3 : 1);
export const hits = (official, pick, market) => { const r = official.indexOf(pick); return r >= 0 && r < placesOf(market); };
// screen and race seconds: a race run at the cruising pace takes raceSecs on screen and reads `clock` on the clock
// (set by the tuned race, the Derby's distance: a shorter heat takes less time on screen and reads less on the clock)
export const parBeats = () => REF() / P().cruise;
export const beatSecs = () => P().raceSecs / parBeats() / (P().pace || 1);
export const clockOf = (beats) => (beats * P().clock) / parBeats();
// how far behind the leader each style sits, in lengths: [at least, at most]
export const BANDS = { speed: [0, 0], stalker: [1.5, 4], midpack: [4, 8], closer: [7, 12] };
// a margin in racing's terms: 'nose', 'head', 'neck', 'half', or a number of lengths
export const marginOf = (x) => (x < 0.08 ? 'nose' : x < 0.18 ? 'head' : x <= 0.3 ? 'neck' : x < 0.75 ? 'half' : Math.max(1, Math.round(x)));
const HEAVY = { heavy: 2, middle: 1, light: 0 };

// ---------- the card ----------
// A card of heats, each drawn from the event's seed when the Book opens (BT-5, BT-6, BA-2, BJ-1, BJ-2, BJ-4): a dry land
// heat, a wet heat and a flying heat in an order of the day, then the zoo heat, everyone, as the feature. Each heat
// fields 8 to 20 (tuned), at 8½ to 10 furlongs, on its own going (dry land fast or good; the wet heat muddy or sloppy;
// the others as the day draws it) with the day's wind. No beast runs twice on a card; a jockey may ride in every heat,
// never twice in one.
export const HEATS = ['dry', 'wet', 'fly', 'zoo'];
export const HEAT_REALM = { dry: 'land', wet: 'wet', fly: 'air', zoo: null };
// One heat. o: { heat ('zoo' when not given), used (beasts already on the card: left out), n (the field, when set),
// furlongs }. → { heat, furlongs, going (0 fast … 3 sloppy), wind (0 still; 1 down the stretch, against the runners
// there; −1 down the backstretch), runners: [{ beast, jockey }] (indexes into the stable and the jockeys) in post order }
export function card(seed, o = {}, beasts = BEASTS, jockeys = JOCKEYS) {
  const T = P(), rng = new RNG(seed >>> 0), u = rng.next(), heat = o.heat || 'zoo', realm = HEAT_REALM[heat];
  let going = u < T.fast ? 0 : u < T.fast + T.good ? 1 : u < T.fast + T.good + T.muddy ? 2 : 3;
  if (heat === 'dry') going = Math.min(going, 1); else if (heat === 'wet') going = Math.max(2, going === 3 || rng.chance(0.55) ? 3 : 2);
  const wind = rng.chance(T.windy) ? (rng.chance(0.5) ? 1 : -1) : 0, furlongs = o.furlongs ?? rng.pick(DISTANCES);
  // the field: a spread of the realm's kinds (one of each kind round, then another round), none of them on the card already
  const pool = rng.shuffle(beasts.map((_, i) => i).filter((i) => !o.used?.has(i) && (!realm || realmOf(beasts[i].kind) === realm)));
  const lo = Math.max(2, T.heatMin ?? 8), hi = Math.max(lo, T.heatMax ?? 20), n = Math.min(pool.length, o.n ?? lo + rng.int(hi - lo + 1));
  const byKind = new Map(); for (const i of pool) { const k = beasts[i].kind; if (!byKind.has(k)) byKind.set(k, []); byKind.get(k).push(i); }
  const steeds = []; for (let round = 0; steeds.length < n; round++) { let got = false; for (const list of byKind.values()) if (list[round] != null && steeds.length < n) { steeds.push(list[round]); got = true; } if (!got) break; }
  const riders = rng.shuffle(jockeys.map((_, i) => i));
  return { heat, furlongs, going, wind, runners: rng.shuffle(steeds).map((b, k) => ({ beast: b, jockey: riders[k % riders.length] })) };
}
// The card: four heats, the zoo heat last. → { races: [heat card, …] }
export function meet(seed, beasts = BEASTS, jockeys = JOCKEYS) {
  const rng = new RNG((seed ^ 0x6a09e667) >>> 0), order = [...rng.shuffle(HEATS.filter((h) => h !== 'zoo')), 'zoo'], used = new Set(), races = [];
  for (const heat of order) { const c = card((seed + Math.imul(races.length + 1, 0x9e3779b1)) >>> 0, { heat, used }, beasts, jockeys); c.runners.forEach((x) => used.add(x.beast)); races.push(c); }
  return { races };
}
// the runners a card puts in the gate, as the race needs them: [{ kind, style, nerve }] in post order
export const runnersOf = (c, beasts = BEASTS, jockeys = JOCKEYS) => c.runners.map((r) => ({ kind: beasts[r.beast].kind, style: styleOf(beasts[r.beast]), nerve: jockeys[r.jockey].nerve, form: beasts[r.beast].form || 0 }));

// ---------- the odds ----------
// The House's price on each runner, in post order, for each bet: how often it finished in the first place, the place's
// places and the show's, when the House ran this card itself: the same field, rides, posts, going and wind, over and
// over from seeds of its own. So everything on the card is in the price, and nothing else is: the race you bet on is
// one more run, from a seed the House has not seen. A runner that never got there in the House's runs is still given a
// sliver of a chance, so the longest shot on the board can be backed. → [{ win, place, show }]
export function chances(runners, day, seed = 1, N = P().priceRaces ?? 100) {
  const n = runners.length, ids = MARKET_IDS, got = runners.map(() => [0, 0, 0]), deep = ids.map(placesOf);
  for (let s = 0; s < N; s++) simulate((seed + Math.imul(s + 1, 0x2c1b3c6d)) >>> 0, { runners, day, quick: true, bare: true }).finish.official.forEach((i, at) => { deep.forEach((d, k) => { if (at < d) got[i][k]++; }); });
  return got.map((g) => Object.fromEntries(ids.map((id, k) => [id, (g[k] + (3 * deep[k]) / n) / (N + 3)])));
}

// ---------- the race ----------
// opts: runners ([{ kind, style, nerve, form }] in post order; one of each kind, middling nerve, when not given), day
// ({ going, wind }), quick (stop when the last runner is home: no gallop out, for counting results).
// For the checks: start ([{ p, path, tank (a share of full), vel, asked }] in place of the gate), beats (stop after this
// many), choose ((mover, defender, options) → { pick, cover }: the two picks made for them), still (nobody changes
// path but by a move), noBreak (everyone breaks clean).
// → { seed, n, B (beats), P (progress after each beat, (B+1)·n: row 0 the gate), Y (where across the track, a path
// number, fractional in the chute), G (gears), K (the tank left, 0 … 100), events, fouls, day, runners,
// finish: { b, order (as they crossed the wire), official (after the stewards), times (beats, by runner), margins
// (lengths behind the one in front, by place), photo, inquiry ({ by, on, lost, margin, down } or null), secs } }
export function simulate(seed, opts = {}) { return withRace(opts.day, () => run(seed, opts)); }
function run(seed, opts) {
  const R = opts.runners || KIND_IDS.map((kind) => ({ kind, style: KINDS[kind].style, nerve: 0.5 })), rng = new RNG(seed >>> 0), T = P();
  const n = R.length, goal = GOAL(), day = opts.day || { going: 0, wind: 0 }, off = day.going | 0;
  const K = R.map((r) => KINDS[r.kind] || KINDS.horse), nerve = (i) => R[i].nerve ?? 0.5;
  // each runner today: its pace (its kind's, the day's, the going's), its tank, and how well its jockey judges the ask
  const dayK = R.map((r, i) => (K[i].base ?? 1) * (1 + (rng.next() * 2 - 1) * T.daySpread) * (K[i].flier ? 1 : 1 - T.offSlow * off + (K[i].wet || 0) * off) * (1 + (r.form || 0) * (T.formPace ?? 0)));
  const full = R.map((r, i) => T.tank * (K[i].tank ?? 1));
  const askAt = R.map((r, i) => clamp(1 + (rng.next() + rng.next() - 1) * T.askNoise + (nerve(i) - 0.5) * 2 * T.askNerve, 0.6, 1.6));
  const p = new Float64Array(n), path = new Int8Array(n), vel = new Float64Array(n), tank = Float64Array.from(full), lat0 = new Float64Array(n);
  const gear = new Uint8Array(n).fill(CRUISE), asked = new Uint8Array(n), check = new Int8Array(n), cool = new Int16Array(n), latCool = new Int8Array(n), kickOn = new Int8Array(n);
  const fin = new Uint8Array(n), tfin = new Float64Array(n).fill(Infinity), chasing = new Int16Array(n).fill(-1), chaseT = new Int16Array(n), said = new Int16Array(n).fill(-99), wideIn = new Int16Array(n).fill(-1), tired = new Uint8Array(n);
  const events = [], fouls = []; let b = 0;
  const bare = !!opts.bare, ev = bare ? () => {} : (kind, o) => events.push({ b, kind, ...o }); // (bare: only the finish wanted, for the House's prices: nothing logged)
  // the gate: twelve stalls across the track, closing into the seven paths down the chute; each runner's break
  const HOW = { sharp: 1, clean: 0, slow: -1, stumble: -2 };
  for (let i = 0; i < n; i++) {
    const k = K[i], u = rng.next(), jit = rng.next() * 0.3, stumble = T.breakStumble, slow = clamp(T.breakSlow - (k.brk || 0) * 0.4, 0.02, 0.6), sharp = clamp(T.breakSharp + (k.brk || 0) * 0.6, 0.02, 0.7);
    const how = opts.noBreak ? 'clean' : u < stumble ? 'stumble' : u < stumble + slow ? 'slow' : u > 1 - sharp ? 'sharp' : 'clean';
    p[i] = HOW[how] + jit; if (how === 'stumble') check[i] = 1;
    lat0[i] = 0.5 + ((i + 0.5) * PATHS) / n; path[i] = clamp(Math.round(((i + 1) * PATHS) / n + 0.25), 1, PATHS);
    if (how !== 'clean') ev('break', { i, how });
  }
  (opts.start || []).forEach((c, i) => { p[i] = c.p; path[i] = c.path; lat0[i] = c.path; if (c.vel != null) vel[i] = c.vel; if (c.tank != null) tank[i] = full[i] * c.tank; if (c.asked) asked[i] = 1; });
  let cap = 700, PP = new Float32Array((cap + 1) * n), Y = new Float32Array((cap + 1) * n), G = new Uint8Array((cap + 1) * n), KK = new Uint8Array((cap + 1) * n);
  const C0 = chute();
  const log = () => { if (bare) return; for (let i = 0; i < n; i++) { const k = b * n + i; PP[k] = p[i]; Y[k] = p[i] < C0 && !opts.start ? lat0[i] + (path[i] - lat0[i]) * clamp(p[i] / C0, 0, 1) : path[i]; G[k] = gear[i]; KK[k] = Math.round(clamp(tank[i] / full[i], 0, 1) * 100); } };
  log();
  const dn = new Float64Array(n), done = new Uint8Array(n);
  const pos = (i) => (done[i] ? dn[i] : p[i]);
  // the nearest runner ahead of i in path l, within `within` lengths, as the beat began (now: by where the ones ahead
  // have already moved to this beat, for the room it has to run into) → [runner, gap] or null
  // (→ the runner, or −1; its gap is left in `gapAhead`: asked for every runner several times a beat, so no array is made)
  let gapAhead = 0;
  const aheadIn = (i, l, within, now = false) => { let best = -1, bd = within; const pi = p[i]; for (let o = 0; o < n; o++) { if (o === i || path[o] !== l) continue; const x = (now ? pos(o) : p[o]) - pi; if ((x > 1e-6 || (x > -1e-6 && o < i)) && x <= bd) { bd = x; best = o; } } gapAhead = bd; return best; };
  // is path l clear for runner i from lo behind to hi ahead of where it is?
  const clear = (i, l, lo, hi) => { if (l < 1 || l > PATHS) return false; for (let o = 0; o < n; o++) { if (o === i || path[o] !== l) continue; const x = p[o] - p[i]; if (x > lo && x < hi) return false; } return true; };
  const leaderNow = () => { let best = 0; for (let i = 1; i < n; i++) if (p[i] > p[best]) best = i; return best; };
  // covered up: one in reach ahead in its path that gives cover, and no dirt in the face on an off track
  const coverOf = (i) => { const k = K[i], a = aheadIn(i, path[i], T.reach); if (a < 0 || (k.cover ?? 1) === 0) return 0; if (off >= 2 && !(k.dust || k.flier || K[a].flier)) return 0; return T.cover * (k.cover ?? 1) * (K[a].shade ?? 1); };
  // head and head: another runner within half a length, in the path next door or its own
  const beside = (i) => { for (let o = 0; o < n; o++) if (o !== i && Math.abs(path[o] - path[i]) <= 1 && Math.abs(p[o] - p[i]) < 0.6) return o; return -1; };
  const paceOf = (i, g) => {
    const k = K[i]; if (g === SPENT) return T.spent; if (g === PULLED) return Math.max(1.2, vel[i] - 0.25);
    let v = [T.rated, T.cruise, T.sent, T.asked][g] * dayK[i] * (1 + (inTurn(p[i]) ? k.turns || 0 : k.straights || 0));
    if (g === SENT) v *= 1 + (k.early || 0);
    if (g === ASKED) { v *= 1 + (k.kick || 0); if (k.pack) { const a = aheadIn(i, path[i], T.reach * 2); if (a >= 0 && tired[a]) v *= 1 + k.pack; } }
    return v;
  };
  const costOf = (i, g, lead, second) => {
    const k = K[i], base = [T.costRated, T.costCruise, T.costSent, T.costAsked][g]; if (base == null) return 0;
    let m = 1 - coverOf(i);
    if (g === SENT || g === ASKED) { for (let o = 0; o < n; o++) if (o !== i && gear[o] === g && Math.abs(p[o] - p[i]) < (g === SENT ? 1.5 : 0.6) && (g === SENT || Math.abs(path[o] - path[i]) <= 1)) { m += T.duel; break; } } // (a duel)
    if (k.glide && aheadIn(i, path[i], T.reach) < 0) m -= k.glide;
    if (k.lone && i === lead && p[i] - p[second] > 2) m += k.lone;
    if (k.flier && day.wind) { const id = sectionAt(p[i]).id, into = id === 'back' ? -day.wind : id === 'clubhouse' || id === 'far' ? 0 : day.wind; m += into * T.wind * (k.wind || 1); }
    return base * Math.max(0.2, m);
  };
  // the gear a jockey rides in: by the tank, the ask, and where its style sits behind the leader
  function pickGear(i, lead, second) {
    if (fin[i]) return PULLED; if (tank[i] <= 0) return SPENT; if (asked[i]) return ASKED;
    const st = R[i].style, gap = p[lead] - p[i], left = goal - p[i], early = p[i] < T.settle, [lo, hi] = BANDS[st] || BANDS.stalker;
    // the ask: where what is left in the tank, asked, will last to the wire, as the jockey judges it (and sooner if the
    // leaders are getting away)
    const lasts = (tank[i] / T.costAsked) * T.asked * dayK[i]; // (as if out in the open all the way)
    if (left <= lasts * askAt[i] || left < T.asked * 6 || (p[i] > goal * 0.62 && gap > hi + 8 && left <= lasts * 1.4)) { asked[i] = 1; ev('asked', { i, at: p[i] }); return ASKED; }
    if (kickOn[i] > 0) return SENT;
    const can = tank[i] > (left / T.cruise) * T.costCruise + T.reserve; // (more left than cruising home needs, and a little kept back: it can spare some)
    // speed goes for the lead: sent on until it has it by two lengths, or the field has settled; on the lead it is sent on
    // again only when another comes to it head and head. Off the lead it sits close.
    if (st === 'speed') {
      if (i === lead) { const by = p[i] - p[second]; return can && ((early && by < 2) || by < 0.8) ? SENT : CRUISE; }
      if (early && gap < 3) return can ? SENT : CRUISE;
      return gap < 0.5 ? RATED : gap > 3 && can ? SENT : CRUISE;
    }
    // the rest sit where their style does: held back when too close, sent on only when the leader is getting away
    if (early) return gap < lo ? RATED : st === 'stalker' && gap > hi && can ? SENT : CRUISE;
    return gap < lo ? RATED : gap > hi + 3 && can ? SENT : CRUISE;
  }
  // how many beats a jockey takes to set up the next move
  const gapOf = (i) => Math.max(1, Math.round(T.moveGap * (1 + T.nerveGap * (1 - 2 * nerve(i)))));
  // a bump: only in a tight spot (the paths round the two full but a few), by a chance from how many are abreast, how
  // tired they are, the turn and the mover's nerve. The lighter of the two is checked; the other has fouled it.
  function bump(i, y) {
    const lanes = new Set(); let abreast = 0;
    for (let o = 0; o < n; o++) { const g = Math.abs(p[o] - p[y]); if (g < 1.5) lanes.add(path[o]); if (g < 1) abreast++; }
    if (lanes.size < Math.max(T.tightMin, PATHS - T.tightSlack)) return false;
    const gone = Math.max(1 - tank[i] / full[i], 1 - tank[y] / full[y]);
    const ch = T.bumpBase * (1 + 0.5 * Math.max(0, abreast - 2)) * (1 + T.bumpTired * clamp(gone, 0, 1)) * (inTurn(p[i]) ? T.bumpTurn : 1) * (0.5 + nerve(i));
    if (!rng.chance(ch)) return false;
    const wi = HEAVY[K[i].build] + (K[i].solid ? 3 : 0), wy = HEAVY[K[y].build] + (K[y].solid ? 3 : 0);
    const on = wi < wy ? i : wy < wi ? y : rng.chance(0.5) ? i : y, by = on === i ? y : i;
    if (K[on].solid) return false; // (neither gives)
    check[on] = T.checkBeats; fouls.push({ b, by, on, lost: T.bumpLost }); ev('bump', { by, on });
    return true;
  }
  // a move: runner i on y, in reach ahead in its path
  function move(i, y, gap) {
    const open = ['wait'], side = (l) => clear(i, l, -1.1, 1.6); // (room beside it to move over into)
    if (side(path[i] - 1)) open.push('rail'); if (side(path[i] + 1)) open.push('out');
    cool[i] = gapOf(i);
    if (open.length === 1) { if (b - said[i] > 24 && p[i] > T.settle) { said[i] = b; ev('boxed', { i, y }); } cool[i] = 2; return; }
    const turnish = inTurn(p[i]) || inTurn(p[i] + 30), lean = (who, o) => (o === 'rail' ? (0.5 + nerve(who)) * (turnish ? T.railLean : 1) : o === 'out' ? (1.5 - nerve(who)) * (turnish ? 1 : 1.5) : 0.7);
    let pick, cover;
    if (opts.choose) ({ pick, cover } = opts.choose(i, y, open));
    else {
      pick = rng.weighted(open, (o) => lean(i, o)); cover = rng.weighted(['rail', 'out', 'wait'], (o) => lean(y, o));
      let read = T.readEdge + T.nerveEdge * (nerve(y) - nerve(i)) + (K[y].read || 0) - (K[i].read || 0) + (pick === 'rail' ? T.railRead - (K[i].rail || 0) : 0);
      const w = beside(y); if (w >= 0 && w !== i && K[w].beside) read -= K[w].beside;
      if (tired[y] || fin[y]) read = -1; // (a spent runner defends nothing)
      if (rng.chance(clamp(read, 0, 0.95))) cover = pick; else if (tired[y] && cover === pick) cover = pick === 'wait' ? 'rail' : 'wait';
    }
    if (pick !== 'wait' && bump(i, y)) return;
    if (pick === cover) {
      if (pick === 'wait') { if (!asked[y] && tank[y] > 0) kickOn[y] = 3; ev('covered', { i, y }); return; }
      check[i] = T.checkBeats; tank[y] = Math.max(0, tank[y] - T.shutCost); ev('shut', { i, y, side: pick }); return;
    }
    const to = pick === 'rail' ? path[i] - 1 : pick === 'out' ? path[i] + 1 : open.includes('rail') && (!open.includes('out') || rng.chance(0.5)) ? path[i] - 1 : path[i] + 1;
    path[i] = to; latCool[i] = 3; if (pick !== 'wait' && !K[i].sidle) tank[i] -= T.pathCost;
    chasing[i] = y; chaseT[i] = b; ev(pick === 'wait' ? 'through' : 'alongside', { i, y, side: to < path[y] ? 'rail' : 'out' });
  }
  // where a runner goes across the track when it is not making a move: for the rail when the way in is clear (the
  // short way round), out a path when it is spent or (the elephant) on a turn
  function drift(i) {
    if (opts.still || latCool[i] > 0 || p[i] < C0 || fin[i]) return;
    const k = K[i], turn = inTurn(p[i]);
    if ((tired[i] && rng.chance(0.06)) || (k.bear && turn && rng.chance(k.bear))) { if (clear(i, path[i] + 1, -1.3, 1.3)) { path[i]++; latCool[i] = 6; } return; }
    if (k.bear && turn) return;
    // (for the rail when there is room there to run, nobody alongside or just ahead; round a turn a runner out wide
    // will also drop in behind one, covered up, to save the ground)
    if (path[i] > 1 && goal - p[i] > 60) {
      const wide = (path[i] >= 3 && (turn || inTurn(p[i] + 40))) || p[i] < T.settle; // (and from a wide post, across on the run to the first turn)
      if (!clear(i, path[i] - 1, -1.4, wide ? 1.6 : 3.2)) return;
      path[i]--; latCool[i] = 3; if (!k.sidle) tank[i] -= T.pathCost * 0.5;
    }
  }
  const ord = Int16Array.from({ length: n }, (_, k) => k);
  let called = -1, nextPole = 0, last = -1, inStretch = false; const POLES = poles(), fracs = [];
  while (b < cap) {
    if (opts.beats != null && b >= opts.beats) break;
    done.fill(0); ord.sort((a, c) => p[c] - p[a] || a - c);
    const lead = ord[0], second = ord[1] ?? ord[0];
    for (let q = 0; q < n; q++) {
      const i = ord[q], k = K[i], was = p[i];
      let g = pickGear(i, lead, second); if (kickOn[i] > 0) kickOn[i]--;
      let want = paceOf(i, g);
      if (check[i] > 0) { if (check[i] === T.checkBeats || vel[i] < T.checked) vel[i] = Math.min(vel[i], T.checked * (1 + (k.firm || 0))); check[i]--; g = CHECKED; }
      const up = T.accel * (p[i] < C0 + 20 ? 4 * (k.away || 1) : 1) * (g === CHECKED ? 1.6 : 1);
      let v = vel[i] + clamp(want - vel[i], -T.accel * 1.5, up);
      // one in reach ahead in its path: sit covered up, or, wanting more pace than it has, make a move
      if (!fin[i] && cool[i] <= 0 && check[i] <= 0 && p[i] > C0) {
        const a = aheadIn(i, path[i], T.reach + 1.5);
        if (a >= 0 && want > vel[a] + 0.15 && !fin[a]) move(i, a, gapAhead);
      }
      if (cool[i] > 0) cool[i]--; if (latCool[i] > 0) latCool[i]--;
      if (check[i] === T.checkBeats) { v = Math.min(v, T.checked * (1 + (k.firm || 0))); g = CHECKED; }
      else if (g !== CHECKED) drift(i);
      // as far as its pace takes it, but never within a length of the one ahead in its path
      let to = advance(p[i], path[i], v); const a = aheadIn(i, path[i], 12, true);
      if (a >= 0) { const lim = pos(a) - 1; if (to > lim) { to = Math.max(p[i], lim); v = Math.max(0, (to - p[i]) / progressPer(p[i], path[i])); } }
      tank[i] -= costOf(i, g === CHECKED ? CRUISE : g, lead, second);
      if (tank[i] <= 0 && !tired[i] && !fin[i]) { tank[i] = 0; tired[i] = 1; if (goal - p[i] > 40) ev('tiring', { i }); }
      dn[i] = to; done[i] = 1; vel[i] = v; gear[i] = g;
      if (!fin[i] && to >= goal) { fin[i] = 1; tfin[i] = b + (goal - was) / Math.max(1e-6, to - was); }
    }
    for (let i = 0; i < n; i++) p[i] = dn[i];
    b++;
    // what the beat showed: a pass completed, a wide trip, the called leader, the poles
    for (let i = 0; i < n; i++) {
      if (chasing[i] >= 0) { if (p[i] > p[chasing[i]] + 0.6) { ev('pass', { i, y: chasing[i], side: path[i] < path[chasing[i]] ? 'rail' : 'out' }); chasing[i] = -1; } else if (b - chaseT[i] > 14) chasing[i] = -1; }
      if (!fin[i] && inTurn(p[i]) && path[i] >= 4 && wideIn[i] !== (sectionAt(p[i]).id === 'far' ? 1 : 0)) { wideIn[i] = sectionAt(p[i]).id === 'far' ? 1 : 0; ev('wide', { i, paths: path[i] }); }
    }
    const ln = leaderNow();
    if (called < 0) { if (p[ln] > C0) { called = ln; ev('lead', { i: ln, first: true }); } }
    else if (ln !== called && p[ln] - p[called] > 0.3 && !fin[called]) { called = ln; ev('lead', { i: ln }); }
    while (nextPole < POLES.length && p[ln] >= POLES[nextPole].at) { const po = POLES[nextPole++]; if (po.frac) fracs.push(clockOf(b)); ev('pole', { id: po.id, i: ln, secs: clockOf(b) }); }
    if (!inStretch && sectionAt(p[ln]).id === 'stretch') { inStretch = true; ev('stretch', { i: ln }); }
    if (b >= cap - 1) { cap *= 2; const g1 = (A, Ty) => { const B2 = new Ty((cap + 1) * n); B2.set(A); return B2; }; PP = g1(PP, Float32Array); Y = g1(Y, Float32Array); G = g1(G, Uint8Array); KK = g1(KK, Uint8Array); }
    log();
    if (last < 0 && fin.every(Boolean)) { last = b; if (opts.quick) break; }
    if (last >= 0 && b >= last + GALLOP) break;
    if (b > 2000) break;
  }
  // the wire: as they crossed it; the margins; a photo; the stewards
  const order = [...Array(n).keys()].sort((a, c) => tfin[a] - tfin[c] || p[c] - p[a] || a - c);
  const margins = order.map((i, k) => (k === 0 || !isFinite(tfin[i]) ? 0 : (tfin[i] - tfin[order[k - 1]]) * T.asked * 0.85));
  const photo = margins.slice(1, 4).some((m, k) => order[k + 1] != null && isFinite(tfin[order[k + 1]]) && m <= T.photo);
  let inquiry = null; const official = order.slice();
  if (isFinite(tfin[order[0]])) {
    for (const f of fouls) {
      const a = order.indexOf(f.by), c = order.indexOf(f.on); if (a > c || a >= T.inquiryPlaces) continue;
      const margin = margins.slice(a + 1, c + 1).reduce((s, m) => s + m, 0), q = { by: f.by, on: f.on, lost: f.lost, margin, down: f.lost >= margin, b: f.b };
      if (!inquiry || (q.down && !inquiry.down)) inquiry = q;
    }
    if (inquiry?.down) { official.splice(official.indexOf(inquiry.by), 1); official.splice(official.indexOf(inquiry.on) + 1, 0, inquiry.by); }
  }
  const fb = Math.ceil(tfin[order[0]]);
  return { seed: seed >>> 0, n, B: b, P: PP, Y, G, K: KK, events, fouls, day, runners: R, fracs,
    finish: { b: isFinite(fb) ? fb : b, last: last < 0 ? b : last, order, official, winner: official[0], times: Array.from(tfin), margins, photo, inquiry, secs: clockOf(tfin[order[0]]) } };
}

// ---------- the race a bet will watch ----------
// The one the seed runs. Nothing is drawn first and nothing is steered: the tickets are on, the race is run, and the
// result is the result. → { simSeed, runners, day, order (the official order), winner }
// (a race is played once a run: the result here and the race the screen runs are the one playing, played.js)
const race = (seed, runners, day) => once(simKey('beast', seed, null, { runners, day }), () => simulate(seed, { runners, day }));
export function script(seed, runners = null, day = null) {
  const r = race(seed, runners, day);
  return { simSeed: seed >>> 0, runners, day, order: [...r.finish.official], winner: r.finish.winner };
}
// the race a scripted result runs (for the screen and the checks)
export const replay = (m) => race(m.simSeed, m.runners, m.day);
