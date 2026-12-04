// FastCar's broadcasts, laid out in time for the TV (docs/FASTCAR.md, Stage 7). Pure logic, no DOM; the pictures
// are drawn by ui/channels/fastcar.js.
//
// qualiShow(): before the bet, qualifying, one car at a time on a flying lap, a commercial after each; once the session
// is done, the grid it set, round and round. raceShow(): from the bet, a commercial (qualifying completes), the grid,
// the build-up, the race, the chequered flag, the podium and the result.
//
// The race's pictures follow a shot list worked out here, the director's: the lead pack by default, handed from
// static camera to static camera as it comes past them and to a chase camera on the straights; a cut to action
// elsewhere (a crash, a lead change, packs coming together, a leader's stop, the start and restarts) unless the lead
// pack has its own; and the leader's whole last lap, on the gantry over the line for the flag (then the photo, if it
// was close). Action is cut to ahead of time and held by how long it lasts. Beside it, the play-by-play calls.
import { RNG } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { ADS, AD_SECS } from './packing.js';
import { LAP, LANES, CAMERAS, SECTIONS, camCovers, camFrames, wrap, sectionAt, useTrack } from './track.js';
import { replay, soloLap, beatSecs, raceSecsPerIncrement, beatsPerLap, OUT, PITTING, COOL } from './fastcar.js';

const P = () => TUNING.fastcar;
// the track guide before the grid: the opening from the blimp, then this long on each corner and straight
export const TOUR_SEC = 3, BLIMP_IN = 7, BLIMP_OUT = 6;
export const BREAK_BLIMP = 3.5; // seconds on the blimp going into a commercial break in the race, and coming back from it
export const GRID_SECS = 94, BUILD_SECS = 12, PODIUM_SECS = 13, RESULT_SECS = 8, Q_INTRO = 2.5, Q_DONE = 3.5, Q_FINAL = 10;
// no cut sooner than SHOT_MIN after the last (a static camera handing the pack on as it goes by included, HANDOFF); a
// held shot is moved on after about SHOT_MAX
export const SHOT_MIN = 2, HANDOFF = 2, SHOT_MAX = 12;
// a challenge near the front is cut to about this often (seconds), at most
export const CHALLENGE_EVERY = 14;
// the share of quiet hand-ons that go to a follow shot of the lead pack instead (5–9 seconds)
export const FOLLOW_SHARE = 0.03;
// an action shot runs at least this long (seconds), so a challenge is seen through, not glimpsed
export const ACTION_MIN = 4;
// a crash: after its replay, the driver out of the car and all right, this long; the wreck being cleared away: the
// tow truck this long before it is gone (fastcar.js clearLap), the field coming by
export const OK_SECS = 3.5, CLEAR_SECS = 5;
// An action cut is timed by its action, not by a clock. The director knows what is coming, so it is on the car a moment
// before (the lead-in: the camera is there when it happens, not after it has gone by), on a camera that will still have the
// car when it does; the shot is held while the action lasts (to ACTION_OUT after it, and on through anything else that
// car does meanwhile) and no longer than ACTION_MAX, then goes back to the lead pack. A crash is cut to a little later
// than a pass (it is seen as it happens; the replay shows the run up to it). The lead-in and the longest hold are tuned.
export const CUT_LEAD = () => P().cutLead ?? 1.5, ACTION_MAX = () => P().cutMax ?? 7, ACTION_OUT = 1.25;
export const leadIn = (kind) => (kind === 'pass' || kind === 'lead' || kind === 'attack' ? CUT_LEAD() : kind === 'crash' ? Math.min(1, CUT_LEAD()) : kind === 'green' ? Math.min(0.5, CUT_LEAD()) : 0);
// a photo finish: second within this many increments of the winner at the line (tuned; a car is about one long), and
// how long the photo is up
export const PHOTO_GAP = () => P().photoGap ?? 1, PHOTO_SECS = 5;
// a commercial break every breakEvery seconds of the race, and the Paradise Sports desk every deskEvery for about
// deskSecs (the race live on the screen behind it; a pass in the lead pack is cut to, then back to the desk): tuned
const BREAK_EVERY = () => P().breakEvery ?? 300, DESK_EVERY = () => P().deskEvery ?? 210, DESK_SECS = () => P().deskSecs ?? 24;
export const CALL_MIN = 4; // a play-by-play line stays up at least this long (unless something bigger happens)
const pace = () => P().pace || 1;

// ---------- the commercials ----------
// three ads a break, none twice in a show until the reel has run through
export function adReel(rng) { let reel = []; return (n = 3) => { if (reel.length < n) reel = reel.concat(rng.shuffle([...Array(ADS).keys()]).filter((a) => !reel.includes(a))); return reel.splice(0, n); }; }

// ---------- reading a race at a moment ----------
// the race at fractional beat bf: each car's { p (progress), lane (fractional, mid-change), st, still (not moving: in its
// pit box) }. The drawn speed is smoothed: a car's place is its beat-by-beat place averaged over about three beats round
// the moment (a Hann window), so it brakes, settles and picks up speed over a second or two rather than jumping
// between +1, +2 and +3 a beat; its lane the same way, so a lane change drifts across over a second or two. An average keeps every gap that holds through the window (a car a length behind another
// stays a length behind), so the smoothing never puts two cars in one place.
export const SMOOTH = 1; // (beats either side)
export const KERNEL = (() => { const k = []; for (let s = -SMOOTH; s <= SMOOTH + 1e-9; s += 0.25) k.push([s, 1 + Math.cos((Math.PI * s) / (SMOOTH + 0.25))]); const t = k.reduce((a, [, w]) => a + w, 0); return k.map(([s, w]) => [s, w / t]); })();
export const rawAt = (A, r, i, bf) => { const x = Math.max(0, Math.min(r.B, bf)), b = Math.min(r.B - 1, Math.floor(x)), k = x - b; return A[b * r.n + i] + (A[(b + 1) * r.n + i] - A[b * r.n + i]) * k; };
export function carsAt(r, bf) {
  const b = Math.max(0, Math.min(r.B - 1, Math.floor(bf))), k = Math.max(0, Math.min(1, bf - b)), n = r.n, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = r.D[b * n + i], p1 = r.D[(b + 1) * n + i];
    let p = 0, l = 0; for (const [s, w] of KERNEL) { p += w * rawAt(r.D, r, i, bf + s); l += w * rawAt(r.Y || r.L, r, i, bf + s); }
    out.push({ i, p, lane: l, from: r.L[b * n + i], st: k < 0.5 ? r.S[b * n + i] : r.S[(b + 1) * n + i], still: p1 - p0 < 1e-6 });
  }
  // a car drifting across never runs through one beside it: it holds off, alongside, until there is room
  for (let pass = 0; pass < 2; pass++) for (const a of out) for (const c of out) {
    const need = 0.75 * Math.max(0, Math.min(1, (0.85 - Math.abs(a.p - c.p)) / 0.25)); // (eased in as they close, so nothing jumps)
    if (a === c || a.st === OUT || c.st === OUT || Math.abs(a.lane - c.lane) >= need) continue;
    const m = Math.abs(a.lane - Math.round(a.lane)) >= Math.abs(c.lane - Math.round(c.lane)) ? a : c, o = m === a ? c : a;
    m.lane = Math.max(0.6, Math.min(LANES + 0.4, o.lane + (Math.sign(m.lane - o.lane) || Math.sign(m.from - o.lane) || 1) * need));
  }
  return out;
}
// The leader as the race calls it (the 'lead' events: a new leader once it is a length clear, so two cars side by side
// swapping the front do not flicker the lead), by beat
const LEADERS = new WeakMap();
function leaderBy(r) {
  let a = LEADERS.get(r); if (a) return a;
  a = new Int16Array(r.B + 1).fill(-1); let who = -1, e = 0; const ev = r.events.filter((x) => x.kind === 'lead');
  for (let b = 0; b <= r.B; b++) { while (e < ev.length && ev[e].b <= b) who = ev[e++].car; a[b] = who; }
  LEADERS.set(r, a); return a;
}
// the running order at beat b: cars still in it, front first (cars in the pits marked, cars out last); the called leader
// first while it is still level with the front
export function orderAt(r, b) {
  const n = r.n, B = Math.max(0, Math.min(r.B, Math.round(b))), all = [...Array(n).keys()];
  const going = all.filter((i) => r.S[B * n + i] !== OUT).sort((a, c) => r.D[B * n + c] - r.D[B * n + a] || a - c);
  const L = leaderBy(r)[B], k = L >= 0 ? going.indexOf(L) : -1;
  if (k > 0 && r.D[B * n + going[0]] - r.D[B * n + L] < 1) { going.splice(k, 1); going.unshift(L); }
  // (after the flag: the cars that have taken it first, in the order they finished)
  if (r.finish && B >= r.finish.b && r.home) { const res = r.finish.order, inn = going.filter((i) => r.home[i] > 0 && r.home[i] <= B).sort((a, c) => res.indexOf(a) - res.indexOf(c)); going.splice(0, going.length, ...inn, ...going.filter((i) => !inn.includes(i))); }
  return going.concat(all.filter((i) => r.S[B * n + i] === OUT).sort((a, c) => r.D[B * n + c] - r.D[B * n + a]));
}
// Each car's last move in the running order, by beat: +1 up a place (or more), −1 down, 0 none to show. A move shows
// until the next one, or until the car's next challenge (made or met) leaves it where it was.
const MOVES = new WeakMap();
export function movesAt(r, b) {
  let all = MOVES.get(r);
  if (!all) {
    const n = r.n; all = new Int8Array((r.B + 1) * n); const atks = new Map();
    for (const e of r.events) if (e.kind === 'attack') { if (!atks.has(e.b)) atks.set(e.b, []); atks.get(e.b).push(e); }
    let prev = orderAt(r, 0).map((i, k) => [i, k]).reduce((m, [i, k]) => (m[i] = k, m), new Int16Array(n));
    for (let bb = 1; bb <= r.B; bb++) {
      const ord = orderAt(r, bb), now = new Int16Array(n); ord.forEach((i, k) => { now[i] = k; });
      for (let i = 0; i < n; i++) all[bb * n + i] = now[i] < prev[i] ? 1 : now[i] > prev[i] ? -1 : all[(bb - 1) * n + i];
      for (const e of atks.get(bb - 1) || []) for (const c of [e.car, e.def]) if (now[c] === prev[c]) all[bb * n + c] = 0; // (a challenge that changed nothing: its place resolved)
      prev = now;
    }
    MOVES.set(r, all);
  }
  const B = Math.max(0, Math.min(r.B, Math.round(b)));
  return all.subarray(B * r.n, (B + 1) * r.n);
}
// the lead pack at beat b: the leader and every car in an unbroken chain behind it, each in reach of the next
export function leadPack(r, b) {
  const n = r.n, o = orderAt(r, b).filter((i) => r.S[b * n + i] === 0), pack = o.slice(0, 1);
  for (let k = 1; k < o.length && r.D[b * n + o[k - 1]] - r.D[b * n + o[k]] <= P().reach + 1; k++) pack.push(o[k]);
  return pack;
}
// how many packs there are at beat b (for packs coming together)
function packCount(r, b) { const o = orderAt(r, b).filter((i) => r.S[b * r.n + i] === 0); let c = o.length ? 1 : 0; for (let k = 1; k < o.length; k++) if (r.D[b * r.n + o[k - 1]] - r.D[b * r.n + o[k]] > P().reach + 1) c++; return c; }

// ---------- the director ----------
// A camera for a car at beat b. Static by default: the camera whose stretch it is in, or coming up to within about a
// second, that keeps it longest (a little shuffled, so two that cover the same stretch both get used): a composed view
// the cars drive into and out of. The pit lane's camera only for a car stopping. mode 'tense': a chase camera, from
// behind or alongside, most of the time; 'static': never.
function camFor(r, car, b, rng, mode = 'static', eb = null) {
  const n = r.n, need = Math.ceil(HANDOFF * 1.2 / beatSecs()), p = (bb) => r.D[Math.min(r.B, bb) * n + car], pitting = r.S[Math.min(r.B, b) * n + car] === PITTING;
  const full = Math.ceil(5 / beatSecs());
  if (pitting) return 'pits';
  if (mode === 'tense' && rng.chance(0.7)) return follower(rng, r, car, b);
  let best = null, keep = 0, any = null, anyK = 0;
  for (const cam of CAMERAS) {
    if (cam.id === 'pits') continue;
    const soon = Math.max(1, Math.round(1.2 / beatSecs())); // (about a second away at most, and close)
    let lead = 0; while (lead < soon && !camFrames(cam, p(b + lead))) lead++; // (in its picture, not just on its stretch)
    if (lead >= soon || wrap(p(b + lead) - p(b)) > 5) continue;
    let k = lead; while (k < 200 && camFrames(cam, p(b + k))) k++;
    // (longest first, up to about five seconds: past that a close camera on a short stretch is as good as a far one on
    // a long one, and a little better; for an action cut, the camera has to have the car when the action comes)
    let score = Math.min(k, full) * (0.8 + rng.next() * 0.4) * (cam.close ? 1.15 : 1);
    if (eb != null && eb > b && !camFrames(cam, p(eb))) score *= 0.15;
    if (k >= need && score > keep) { keep = score; best = cam.id; }
    if (k > anyK) { anyK = k; any = cam.id; }
  }
  // (no static camera would have it for a whole shot: the one that has it longest, else a chase camera, which
  // goes with the car)
  return best || any || follower(rng, r, car, b);
}
// F4 the cameras that go with a car: behind it, alongside it, or on it (onboard: over the car's roof, looking up the
// road at the cars ahead), a third each
// (onboard only with a car close enough to show: one just ahead to look at, or, for a car with none ahead (the
// leader), one just behind, the camera turned to look back at it; the shot's `back` says which, `on` which car)
export const FOLLOWERS = ['chase', 'side', 'onboard'];
export const ONBOARD_NEAR = 3; // (increments between them: a few car lengths)
export function onboardOf(r, car, b) {
  const n = r.n, B = Math.min(r.B, b), o = orderAt(r, B), k = o.indexOf(car), d = (c) => r.D[B * n + c];
  if (k > 0 && r.S[B * n + o[k - 1]] !== OUT && d(o[k - 1]) - d(car) < ONBOARD_NEAR) return { back: false, on: o[k - 1] };
  if (k >= 0 && k + 1 < o.length && r.S[B * n + o[k + 1]] !== OUT && d(car) - d(o[k + 1]) < ONBOARD_NEAR) return { back: true, on: o[k + 1] };
  return null;
}
export const follower = (rng, r = null, car = null, b = 0) => { const pick = FOLLOWERS[Math.floor(rng.next() * 3) % 3]; return pick === 'onboard' && !(r && onboardOf(r, car, b)) ? (rng.chance(0.5) ? 'chase' : 'side') : pick; };
// The shot list for a race: [{ t0, t1, cam, car, why, pri }] in seconds from the race's green flag, over the race and
// the cool-down after the flag. A replay shot carries `from` (the race second it shows from); a commercial break is
// cam 'ad' with its `ads`.
//   Composed static shots of the lead pack by default, handed from camera to camera as it drives through.
//   Action cuts: a crash, a lead change, a stop by a car near the front (the pit lane's camera, for the whole stop),
//   packs coming together, passes in the lead pack, the start and restarts; the lead pack's own action first.
//   Tense moments get the chase cameras: a fight for the lead in the last ten laps, and the last lap itself.
//   A lead change or a crash is replayed, from a chase camera, once things are quiet; a crash then goes to a commercial
//   break while the caution runs. Besides, a commercial break every few minutes, and the Paradise Sports desk now and
//   then, the race live behind it, cut away from for the lead pack's action and back.
//   The last lap is the leader's, and the chequered flag is caught on the line.
export function direct(r, rng = new RNG((r.seed ^ 0x2545f491) >>> 0), ads = () => []) {
  const bs = beatSecs(), n = r.n, end = r.B, shots = [], at = (b) => b * bs, secs = (x) => Math.round(x / bs);
  // what is coming, by the beat the director acts on it: each event its lead-in ahead (leadIn())
  const wreckOf = (car) => (r.wrecks || []).find((w) => w.car === car);
  // (a wreck being cleared away: seen from the moment the truck pulls up, a few seconds before it is gone)
  // (the wrecks of one crash cleared away together, on one shot: from just before the first is hooked on, held till the
  // last has gone)
  const groups = new Map(); for (const w of (r.wrecks || []).filter((x) => x.clear > 0)) { const g = groups.get(w.b) || []; g.push(w); groups.set(w.b, g); }
  const evs = r.events.concat([...groups.values()].map((g) => { const first = g.reduce((a, w) => (w.clear < a.clear ? w : a)), last = g.reduce((a, w) => (w.clear > a.clear ? w : a)); return { kind: 'clearing', car: first.car, b: Math.max(first.rest + 1, first.clear - secs(CLEAR_SECS)), till: last.clear }; }));
  const soon = new Map(); for (const e of evs) { const li = leadIn(e.kind), b = Math.max(1, li > 0 ? e.b - Math.max(1, secs(li)) : e.b + 1); if (!soon.has(b)) soon.set(b, []); soon.get(b).push(e); }
  const white = r.events.find((e) => e.kind === 'white')?.b ?? Infinity, flagB = r.finish.b, onLine = Math.max(white, flagB - Math.ceil(2.2 / bs));
  const under = flagB + secs(0.7), photo = photoOf(r), homes = r.events.filter((e) => e.kind === 'home' && e.b > flagB); // (the winner under the gantry; then the photo, if it was close; then the rest home)
  const lapB = beatsPerLap(), closing = flagB - 10 * lapB; // (the last ten laps)
  const OUT_B = secs(ACTION_OUT), MAX_B = secs(ACTION_MAX());
  let laterClear = null, cur = null, packs = packCount(r, 0), pending = null, waiting = null, quiet = 0, nextBreak = secs(BREAK_EVERY() / pace()), nextDesk = secs((DESK_EVERY() * 0.6) / pace()), deskUntil = -1;
  const cut = (b, cam, car, why, pri, o = {}) => { if (cur) cur.t1 = at(b); cur = { t0: at(b), t1: at(end), cam, car, why, pri, b0: b, ...o, ...(cam === 'onboard' ? { back: !!onboardOf(r, car, b)?.back } : {}) }; shots.push(cur); };
  const age = (b) => (b - cur.b0) * bs;
  const leaderAt = (b) => orderAt(r, b)[0];
  // a challenge worth a cut: near the front, one that gets alongside (or any in the top four), not the same pair again
  // straight after the last one shown
  let lastPair = '', lastPairB = -999, nextChallenge = 0;
  const challenge = (e, b) => { if (b < nextChallenge) return false; const k = orderAt(r, b).indexOf(e.def); if (k < 0 || k >= 12 || (!e.got && k >= 4)) return false; const pair = `${e.car}/${e.def}`; if (pair === lastPair && b - lastPairB < secs(20)) return false; lastPair = pair; lastPairB = b; nextChallenge = b + secs(jitter(CHALLENGE_EVERY) / pace()); return true; }; // (one every so often, not every one)
  // the shots vary: how long a quiet one is held before moving on, and when the breaks and the desk come, each its own
  const holdFor = () => SHOT_MAX * (0.55 + rng.next() * 0.75), jitter = (x) => x * (0.7 + rng.next() * 0.6);
  let heldMax = holdFor();
  // an action shot's action is still running: its own moment not yet out, and not held past the longest it may be
  const acting = (b) => cur.hold != null && b < Math.min(cur.hold, cur.act0 + MAX_B);
  cut(0, 'line', 0, 'start', 5);
  for (let b = 1; b <= end; b++) {
    const lead = leaderAt(Math.min(b, flagB)), pack = new Set(leadPack(r, Math.min(b, r.B)));
    // the last lap is the leader's (tense: the chase cameras too). The flag is caught from the gantry over the line, the
    // winner coming at it and under it; then the photo, if there was a car alongside; then the line from the infield
    if (b >= onLine) {
      if (b < under) { if (cur.cam !== 'gantry' && (age(b) >= SHOT_MIN || b >= flagB - 2)) cut(b, 'gantry', r.finish.winner, 'flag', 9); }
      else if (photo && b < under + secs(PHOTO_SECS / pace())) { if (cur.cam !== 'photo') cut(b, 'photo', r.finish.winner, 'photo', 9, { photo }); }
      else { // (then the rest of the field taking the flag, each car as it comes to the line, from the line or above it)
        const nx = homes.find((h) => h.b >= b + secs(0.8)), car = nx ? nx.car : cur.car;
        if (cur.cam !== 'line' && cur.cam !== 'gantry' && cur.cam !== 'stand') cut(b, 'line', car, 'flag', 9);
        else if (nx && car !== cur.car && age(b) >= SHOT_MIN + 0.5) cut(b, nx.b - b > secs(5) || nx.b - b < secs(2) || rng.chance(0.6) ? 'line' : rng.chance(0.5) ? 'gantry' : 'stand', car, 'home', 9); // (one still far off, a lap down, or nearly there already: the line's camera, not the gantry or the tower looking up an empty straight or down at the line it has crossed)
        else if (cur.cam !== 'line' && age(b) >= SHOT_MIN + 0.5 && (homes.find((h) => h.car === cur.car)?.b ?? Infinity) < b - secs(1.5)) cut(b, 'line', cur.car, 'home', 9); // (its car home and no other coming yet: the gantry and the tower only look up the straight, and it has gone on under them)
      }
      continue;
    }
    if (b >= white) { if (cur.car !== lead && (b === white || age(b) >= SHOT_MIN)) cut(b, camFor(r, lead, b, rng, 'tense'), lead, 'last lap', 8); else if (age(b) >= SHOT_MAX / 2 || (age(b) >= SHOT_MIN && !camHolds(cur, b))) cut(b, camFor(r, lead, b, rng, 'tense'), lead, 'last lap', 8); continue; }
    // a replay or a break runs its length (only a crash cuts in)
    const now = soon.get(b) || [], crashNow = now.some((e) => e.kind === 'crash');
    const clearing = now.find((e) => e.kind === 'clearing');
    if (clearing && cur.until && b < cur.until && cur.cam !== 'wreck') laterClear = clearing; // (a wreck cleared away while a replay runs: seen once it is done)
    if (cur.until && b < cur.until && !crashNow) continue;
    if (cur.until && b >= cur.until) { // (then the break, if one follows, or back to the race, live)
      if (cur.next) { const nx = cur.next; cur.next = null; cut(b, nx.cam, nx.car, nx.why, nx.pri, nx.o); }
      else if (laterClear && b < laterClear.b + secs(CLEAR_SECS)) { cut(b, 'wreck', laterClear.car, 'clear', 5, { until: Math.max(laterClear.b + secs(CLEAR_SECS + 1), (laterClear.till ?? 0) + secs(1.5)) }); laterClear = null; }
      else cut(b, camFor(r, lead, b, rng), lead, 'lead pack', 0);
      continue;
    }
    // what is about to happen, and how much it matters (eb: the beat it happens)
    let best = null;
    const offer = (pri, car, why, mode = 'static', eb = b, till = null) => { if (!best || pri > best.pri || (pri === best.pri && pack.has(car) && !pack.has(best.car))) best = { pri, car, why, mode, eb, till }; };
    const rankOf = (c) => orderAt(r, b).indexOf(c);
    for (const e of now) {
      if (e.kind === 'crash') offer(6, e.cars[0], 'crash', 'static', e.b);
      else if (e.kind === 'clearing') offer(5, e.car, 'clear', 'wreck', e.b + secs(SHOT_MIN), e.till); // (waits for the shot on air to have run its two seconds: it happens once, so it is not dropped)
      else if (e.kind === 'lead') offer(4, e.car, 'lead', b >= closing ? 'tense' : 'static', e.b);
      else if (e.kind === 'green') offer(4, lead, 'restart', 'static', e.b);
      else if (e.kind === 'pit' && rankOf(e.car) < 8) offer(e.car === lead ? 4 : 3, e.car, 'pit');
      else if (e.kind === 'pass' && rankOf(e.car) < 12) offer(pack.has(e.car) ? 3 : 2, e.car, 'pass', 'static', e.b);
      else if (e.kind === 'attack' && e.def === lead && b >= closing) offer(3, e.car, 'battle', 'tense', e.b); // (a fight for the lead, late on)
      else if (e.kind === 'attack' && challenge(e, b)) offer(pack.has(e.def) || rankOf(e.def) < 8 ? 3 : 2, e.car, 'challenge', rankOf(e.def) < 3 && rng.chance(0.35) ? 'tense' : 'static', e.b); // (a challenge near the front: cut to often)
    }
    // packs coming together: a pack's front car back in reach of the pack ahead, after a real gap a second before
    const pc = packCount(r, b), was = Math.max(0, b - Math.round(1 / bs));
    if (pc < packs) { const o = orderAt(r, b).filter((i) => r.S[b * n + i] === 0); for (let k = 1; k < Math.min(o.length, 10); k++) if (r.D[b * n + o[k - 1]] - r.D[b * n + o[k]] <= P().reach + 1 && r.D[was * n + o[k - 1]] - r.D[was * n + o[k]] > P().reach + 4) { offer(pack.has(o[k - 1]) ? 2 : 1, o[k], 'merge'); break; } } // (near the front: catching the lead pack matters most)
    packs = pc;
    if (b < 40) offer(5, lead, 'start');
    // the lead pack's own action wins over action elsewhere at the same time
    if (best && best.pri < 6 && !pack.has(best.car) && now.some((e) => (e.kind === 'pass' || e.kind === 'lead') && pack.has(e.car))) { const e = now.find((x) => (x.kind === 'pass' || x.kind === 'lead') && pack.has(x.car)); best = { pri: 3, car: lead, why: 'pass', mode: 'static', eb: e.b }; }
    // action that could not be cut to when it was first seen coming (too soon after the last cut) is cut to as soon as
    // it can be, for as long as it is still to come; once it has happened it is let go
    if (waiting && (waiting.eb < b || (best && best.pri >= waiting.pri))) waiting = null;
    if (waiting && !best) best = waiting;
    quiet = best && best.pri >= 3 ? 0 : quiet + 1;
    // more from the car the shot is on: the shot is held through that too (to its longest)
    if (best && cur.hold != null && best.car === cur.car && best.pri <= cur.pri && best.why !== 'pit') { cur.hold = Math.max(cur.hold, best.eb + OUT_B); best = null; }
    const busy = cur.pri > 0 && (cur.hold != null ? acting(b) : age(b) < 4.5), atDesk = cur.cam === 'desk';
    if (best && best.pri > (busy ? cur.pri : 0) && (!atDesk || best.pri >= 3)) {
      if (age(b) >= SHOT_MIN || best.pri >= 6) {
        waiting = null;
        // (a crash is held until the wreck comes to rest; the wreck cleared away, from beside it, the field coming by)
        const restB = best.why === 'crash' ? wreckOf(best.car)?.rest ?? best.eb : best.eb, cam = best.mode === 'wreck' ? 'wreck' : camFor(r, best.car, b, rng, best.mode, best.eb);
        cut(b, cam, best.car, best.why, best.pri, best.mode === 'wreck' ? { until: Math.max(best.eb + secs(6), (best.till ?? 0) + secs(1.5)) } : { eb: best.eb, hold: Math.max(restB + OUT_B, b + secs(ACTION_MIN)), act0: b });
        // a lead change or a crash: replayed once things are quiet (a crash then to a break, under the caution)
        if ((best.why === 'lead' || best.why === 'crash') && b < white - 2 * lapB) pending = { from: Math.max(0, best.eb - secs(3)), car: best.car, crash: best.why === 'crash', b: best.eb };
        continue;
      }
      if (best.pri >= 2 && best.eb > b) waiting = best;
    }
    // a pit stop is watched through, on the pit lane's camera, until the car is back out
    if (cur.cam === 'pits' && r.S[Math.min(r.B, b) * n + cur.car] === PITTING) continue;
    // the replay, when it has gone quiet for a couple of seconds (or straight after a crash shot has run)
    if (pending && b > pending.b + OUT_B && age(b) >= SHOT_MIN && (pending.crash ? !acting(b) : quiet >= secs(2)) && b - pending.b < secs(30)) {
      const pr = pending, len = secs(5); pending = null;
      cut(b, rng.chance(0.5) ? 'chase' : 'side', pr.car, 'replay', 2, { from: at(pr.from), until: b + len });
      if (pr.crash) cur.next = { cam: 'wreck', car: pr.car, why: 'ok', pri: 2, o: { until: b + len + secs(OK_SECS) } }; // (then the driver out of the car, waving: all right)
      continue;
    }
    if (pending && b - pending.b >= secs(30)) pending = null;
    // the desk runs its time (cut away for the lead pack's action, and back); a regular break, or the desk, once quiet
    if (atDesk) { if (b >= deskUntil && age(b) >= SHOT_MIN) cut(b, camFor(r, lead, b, rng), lead, 'lead pack', 0); continue; }
    if (deskUntil - b >= secs(SHOT_MIN + 1) && b < closing && !pending && !acting(b) && age(b) >= 4 && !r.C[Math.min(r.B, b)]) { cut(b, 'desk', lead, 'desk', 0); continue; } // (back to the desk)
    if (b < closing && !pending && quiet >= secs(3) && age(b) >= SHOT_MIN && !r.C[Math.min(r.B, b)]) {
      if (b >= nextBreak) { // (into the break from the blimp, pulling out: we'll be right back; the break; back from it on the blimp, drifting in)
        nextBreak = b + secs(jitter(BREAK_EVERY()) / pace()); const out = b + secs(BREAK_BLIMP / pace()), adEnd = out + secs(AD_SECS / pace());
        cut(b, 'blimp', lead, 'break', 2, { until: out, push: -1, next: { cam: 'ad', car: lead, why: 'break', pri: 2, o: { ads: ads(), until: adEnd, next: { cam: 'blimp', car: lead, why: 'back', pri: 2, o: { until: adEnd + secs(BREAK_BLIMP / pace()), push: 1 } } } } }); continue; }
      if (b >= nextDesk) { nextDesk = b + secs(jitter(DESK_EVERY()) / pace()); deskUntil = b + secs(jitter(DESK_SECS()) / pace()); cut(b, 'desk', lead, 'desk', 0); continue; }
    }
    // back to the lead pack once an action shot's action is over (or it has run its longest)
    if (cur.car !== lead && !pack.has(cur.car) && age(b) >= SHOT_MIN && (cur.hold != null ? !acting(b) : age(b) >= 4)) { cut(b, camFor(r, lead, b, rng), lead, 'lead pack', 0); continue; }
    // a static camera handing on as the car leaves its picture (the action it is on goes with it)
    // now and then, quiet, the lead pack followed for a while (alongside or from behind) to break the run of composed shots
    if (age(b) >= HANDOFF && !camHolds(cur, b) && cur.pri === 0 && b < closing && rng.chance(FOLLOW_SHARE)) { heldMax = 5 + rng.next() * 4; cut(b, follower(rng, r, lead, b), lead, 'lead pack', 0); continue; }
    // an action going on out of a static camera's picture: now and then it is followed (alongside or behind) instead
    if (age(b) >= HANDOFF && !camHolds(cur, b) && cur.pri > 0 && acting(b) && rng.chance(0.2)) { cut(b, follower(rng, r, cur.car, b), cur.car, 'follow', Math.min(3, cur.pri), { hold: cur.hold, act0: cur.act0 }); continue; }
    if (age(b) >= HANDOFF && !camHolds(cur, b)) { const car = pack.has(cur.car) || cur.pri > 0 ? cur.car : lead, on = car === cur.car && acting(b); cut(b, camFor(r, car, b, rng, 'static', on ? cur.eb : null), car, cur.why === 'lead pack' ? 'lead pack' : 'handoff', cur.pri > 3 ? 3 : cur.pri, on ? { eb: cur.eb, hold: cur.hold, act0: cur.act0 } : {}); continue; }
    if (age(b) < SHOT_MIN) continue;
    // a held shot moved on
    if (age(b) >= heldMax) { heldMax = holdFor(); cut(b, camFor(r, pack.has(cur.car) ? cur.car : lead, b, rng), pack.has(cur.car) ? cur.car : lead, 'lead pack', 0); }
  }
  cur.t1 = at(end);
  for (const x of shots) { delete x.next; delete x.hold; delete x.act0; if (x.eb != null) { x.at = at(x.eb); delete x.eb; } }
  return shots;
  // (a locked camera has the car while it is in its picture; a turning one, anywhere on its stretch)
  // a camera still has its shot: its car in the picture (on the lead pack, any of the pack's front five: a static camera
  // watches the pack go through, not just the leader)
  function camHolds(shot, b) {
    const cam = CAMERAS.find((c) => c.id === shot.cam); if (shot.cam === 'desk' || shot.cam === 'wreck' || !cam || cam.id === 'pits') return true;
    const B = Math.min(r.B, b), cars = shot.why === 'lead pack' || shot.why === 'handoff' ? [shot.car, ...leadPack(r, B).slice(0, 5)] : [shot.car];
    return cars.some((c) => r.S[B * n + c] === 0 && camFrames(cam, r.D[B * n + c]));
  }
}
// A photo finish: the second car within PHOTO_GAP of the winner as it crosses the line → { second, gap (increments),
// secs (the margin in race seconds) }, or null
export function photoOf(r) {
  const n = r.n, b = r.finish.b, [a, c] = r.finish.order; if (c == null || r.S[b * n + c] === OUT) return null;
  const gap = r.D[b * n + a] - r.D[b * n + c];
  return gap < PHOTO_GAP() ? { second: c, gap, secs: Math.max(0.001, gap * raceSecsPerIncrement()) } : null;
}

// ---------- the play-by-play ----------
// The lines along the bottom: [{ t (seconds from the green flag), key, cars, side, secs, turn }]. The big ones always,
// passes only near the front, each up a while before the next unless the next is bigger.
export function calls(r) {
  const bs = beatSecs(), n = r.n, out = [], rank = (b, c) => orderAt(r, b).indexOf(c);
  const add = (b, pri, o) => { const t = b * bs, last = out.at(-1); if (last && t - last.t < CALL_MIN && pri <= last.pri) return; out.push({ t, pri, ...o }); };
  out.push({ t: 0, pri: 5, key: 'tv.fc.green' });
  for (const e of r.events) {
    if (e.kind === 'crash') add(e.b, 6, { key: e.cars.length > 1 ? 'tv.fc.crash2' : 'tv.fc.crash1', cars: e.cars, turn: sectionAt(e.at).id });
    else if (e.kind === 'caution') add(e.b, 5, { key: 'tv.fc.caution' });
    else if (e.kind === 'green') add(e.b, 5, { key: 'tv.fc.green' });
    else if (e.kind === 'white') add(e.b, 7, { key: 'tv.fc.white', cars: [e.car] });
    else if (e.kind === 'finish') add(e.b, 9, { key: 'tv.fc.wins', cars: [e.car] });
    else if (e.kind === 'lead' && e.b > 2) add(e.b, 4, { key: 'tv.fc.lead', cars: [e.car] });
    else if (e.kind === 'pitout' && rank(e.b, e.car) < 10) add(e.b, 3, { key: 'tv.fc.pits', cars: [e.car], secs: (e.crew * raceSecsPerIncrement() * LAP) / beatsPerLap() });
    else if (e.kind === 'pass' && rank(e.b, e.car) < 10) add(e.b, 2, { key: e.side === 'in' ? 'tv.fc.passIn' : 'tv.fc.passOut', cars: [e.car, e.over[0]] });
  }
  return out;
}

// a show's segments, laid end to end: add(kind, seconds, more) → { kind, t, dur, … }; t: where the next one starts
export function segList() { const L = { segs: [], t: 0, add(kind, dur, o = {}) { L.segs.push({ kind, t: L.t, dur, ...o }); L.t += dur; } }; return L; }

// ---------- the race show ----------
// m: the scripted race (sport/fastcar.js script()); seed: for the ads and the cameras. → { kind: 'race', segs, total,
// r (the race), t0 (when the green flag drops), shots, calls }. Each segment { kind, t, dur, ads? }: 'ad', 'blimp',
// 'grid', 'tour', 'blimpOut', 'ad', 'build', 'race', 'flag', 'podium', 'result'.
export function raceShow(m, seed = m.simSeed) {
  const r = replay(m); useTrack(r.track); const rng = new RNG((seed ^ 0x68e31da4) >>> 0), ads = adReel(rng), L = segList(), { segs, add } = L, bs = beatSecs();
  add('ad', AD_SECS / pace(), { ads: ads() }); // (qualifying completes during the break)
  add('blimp', BLIMP_IN / pace()); // (the whole track from the blimp, drifting in)
  add('grid', GRID_SECS / pace()); // (the field, row by row)
  add('tour', (SECTIONS.length * TOUR_SEC) / pace()); // (the track guide: each corner and straight in turn)
  add('blimpOut', BLIMP_OUT / pace()); add('ad', AD_SECS / pace(), { ads: ads() }); // (the blimp pulling out, into the last break before the start)
  add('build', BUILD_SECS / pace());
  const t0 = L.t; add('race', r.finish.b * bs); add('flag', (r.B - r.finish.b) * bs); // (the flag: till the last car has taken it)
  add('podium', PODIUM_SECS / pace()); add('result', RESULT_SECS / pace());
  // finale: where the show picks up for a race settled while you were away (the flag)
  return { kind: 'race', track: r.track, segs, total: L.t, r, t0, shots: direct(r, rng, ads), calls: calls(r), order: r.finish.order, finale: segs.find((g) => g.kind === 'flag').t - 3 };
}

// ---------- the qualifying show ----------
// q: qualify()'s result; seed: for the laps' lines, the ads and the cameras. → { kind: 'quali', segs, loopFrom,
// total: Infinity, laps (each driver's flying lap: { r (a solo run), B0 … B1 (its beats from the line to the line), dur }) }.
// Segments: 'qintro', 'qlap' and 'qdone' for each driver in the order they run ({ k: their place in that order, who:
// the driver }), a break ('ad') after every QUALI_BREAK, the blimp going into it ('qout') and coming back ('qin');
// then 'qfinal' and 'ad', round and round from loopFrom.
export const QUALI_BREAK = 4; // drivers between one commercial break and the next
// The session's running order on the clock, without the laps themselves (so the Book can follow it as cheaply as the
// set does): each driver in turn, on the line, a flying lap that takes its time, the time; a break after every few;
// once all have run, the result and a break, round and round. Every part knows how many drivers had their time by then
// (done).
export function qualiPlan(q) {
  const segs = []; let t = 0; const add = (kind, dur, o = {}) => { segs.push({ kind, t, dur, ...o }); t += dur; }, n = q.runOrder.length;
  q.runOrder.forEach((who, k) => {
    add('qintro', Q_INTRO / pace(), { k, who, done: k }); add('qlap', (P().qualiLapSecs * q.times[who]) / P().qualiBase / pace(), { k, who, done: k }); add('qdone', Q_DONE / pace(), { k, who, done: k + 1 });
    if ((k + 1) % QUALI_BREAK === 0 && k + 1 < n) { add('qout', BREAK_BLIMP / pace(), { k, who, done: k + 1 }); add('ad', AD_SECS / pace(), { k, who, done: k + 1 }); add('qin', BREAK_BLIMP / pace(), { k, who, done: k + 1 }); } // (out to the blimp, the break, back on the blimp)
  });
  const loopFrom = t;
  for (let i = 0; i < 4; i++) { add('qfinal', Q_FINAL / pace(), { done: n }); add('ad', AD_SECS / pace(), { done: n }); }
  return { segs, loopFrom, loopLen: t - loopFrom };
}
// how far through the session at second sec of it: how many drivers have their time
export function qualiDone(plan, sec) { if (sec >= plan.loopFrom) return plan.segs.at(-1).done; const { seg } = segAt(plan, sec); return seg.done; }
export function qualiShow(q, seed) {
  const rng = new RNG((seed ^ 0x1b873593) >>> 0), ads = adReel(rng), plan = qualiPlan(q), laps = [];
  for (const g of plan.segs) if (g.kind === 'ad') g.ads = ads();
  q.runOrder.forEach((who, k) => {
    // (the flying lap: the second of the car's run, from the line to the line)
    const r = soloLap((seed + Math.imul(k + 1, 0x9e3779b1)) >>> 0, q.track); let B0 = 0; while (B0 < r.B && r.D[B0] < LAP) B0++; let B1 = B0; while (B1 < r.B && r.D[B1] < 2 * LAP) B1++;
    laps[who] = { r, B0, B1, dur: plan.segs.find((g) => g.kind === 'qlap' && g.who === who).dur };
  });
  useTrack(q.track); return { kind: 'quali', track: q.track, segs: plan.segs, loopFrom: plan.loopFrom, loopLen: plan.loopLen, total: Infinity, laps, q };
}
// The standings at a moment of the session: who has run (with their times, quickest first) and who has not yet.
// k: how many have finished their laps.
export function standings(q, k) {
  const run = q.runOrder.slice(0, k).sort((a, b) => q.times[a] - q.times[b] || a - b);
  return { run, waiting: q.runOrder.slice(k) };
}

// ---------- reading a show at a moment ----------
// → { seg, i, k (0 … 1 through it), s (seconds into it), over }. A qualifying show past its session goes round its
// last part.
export function frame(show, sec) {
  let x = sec;
  if (show.kind === 'quali' && x >= show.loopFrom) x = show.loopFrom + ((x - show.loopFrom) % show.loopLen);
  return segAt(show, x, sec);
}
// the segment of a show at second x of it (sec: the clock, for whether the show is over)
export function segAt(show, x, sec = x) {
  const S = show.segs; let lo = 0, hi = S.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (S[mid].t <= x) lo = mid; else hi = mid - 1; }
  const seg = S[lo], s = Math.max(0, x - seg.t);
  return { seg, i: lo, s, k: Math.min(1, s / (seg.dur || 1)), over: sec >= show.total };
}
// the race's shot and call at seconds after the green flag
export const shotAt = (show, rs) => show.shots.find((s) => rs >= s.t0 && rs < s.t1) || show.shots.at(-1);
export function callAt(show, rs) { let c = null; for (const x of show.calls) { if (x.t <= rs) c = x; else break; } return c; }
// the gap from the leader to second at a beat, in race seconds
export function gapAt(r, bf) {
  const o = orderAt(r, Math.floor(bf)).filter((i) => r.S[Math.floor(bf) * r.n + i] !== OUT), cs = carsAt(r, bf);
  return o.length > 1 ? Math.max(0, (cs[o[0]].p - cs[o[1]].p) * raceSecsPerIncrement()) : 0;
}
export const lapOf = (p) => Math.max(1, Math.min(P().laps, Math.floor(p / LAP) + 1));
export { wrap };
