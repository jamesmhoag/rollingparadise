// FastCar (docs/FASTCAR.md): the circuit's tracks, the race rules, wear and pits, crashes and cautions, the seed and the
// scripted bets, the drivers and qualifying, the broadcast's order and the director's shots. Each check names the
// requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as F from '../js/sport/fastcar.js';
import * as K from '../js/sport/track.js';
import { DRIVERS, PATTERNS } from '../js/content/drivers.js';
import { ANIMALS } from '../js/content/packers.js';
import * as R from '../js/run.js';
import * as BC from '../js/sport/fastcar-broadcast.js';
import { fastcarChannel, qualiChannel, sightClear, camAt, wp, lockedCam, blockersNow, camInside, wreckCam, sectionCam, blimpCam } from '../js/ui/channels/fastcar.js';
// a screen that counts the drawing calls made on it, never its pixels (docs/TESTING.md TS-11)
const counting = (s) => { let n = 0; for (const k of ['set', 'rect', 'line', 'disc', 'ellipse', 'text', 'fill', 'tone', 'toneEllipse']) { const f = s[k]; if (typeof f === 'function') s[k] = (...a) => { n++; return f(...a); }; } return { s, calls: () => n }; };
import { onScreen } from '../js/ui/pix3d.js';
import { screen } from '../js/ui/pix.js';
const T1 = (() => { K.useTrack(K.CIRCUIT[0]); return K.SECTIONS[1].from; })(); // (where Paradise's Turn 1 starts)
const HS = (() => { K.useTrack(K.CIRCUIT[0]); return K.SECTIONS.at(-1).from + 3 - 87; })(); // (the checks on a straight: Paradise's home straight, from 87 on as they were written)
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.fastcar, keep = { ...T };
const withRules = (o, f) => { Object.assign(T, o); try { return f(); } finally { Object.assign(T, keep); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const at = (r, b, i) => r.D[b * r.n + i], laneAt = (r, b, i) => r.L[b * r.n + i];
// one beat (or a few) of a laid-out scene: cars at { d, lane }, picks forced by `choose`
// (the rule checks run at the rules' own pace: cars already at a steady +2, top speed 2, each holding its lane (unless
// the check lays down a line), so every move is the table's)
const scene = (start, choose = null, beats = 1, extra = {}) => withRules({ readEdge: 0, topSpeed: 2, accel: 9, brakeWear: 0, ...extra.rules }, () => F.simulate(7, { n: start.length, start: start.map((c) => ({ vel: 2, ...c })), choose, beats, plan: (i) => start[i].lane, ...extra }));
const force = (table) => (i, y, opts) => { const f = table[i]; if (f?.seen) f.seen(opts); return f ? { pick: f.pick, cover: f.cover } : null; };

// ---------- Stage 4: the track ----------
const S = K.SECTIONS;
ok(near(S.reduce((s, x) => s + x.len, 0), K.LAP) && S[0].from === 0 && S.at(-1).to === K.LAP, 'FT-1 the sections add up to 100 increments');
for (const s of S.filter((x) => x.kind !== 'straight')) ok(K.laneLength(s, Math.ceil(s.width / 2)) === s.len, `FT-1 ${s.id}: the middle lane is the corner's share of the lap`);
const hard7 = S.find((x) => x.kind === 'hard' && x.width === 7), soft = S.find((x) => x.kind === 'soft'), hard5 = S.find((x) => x.kind === 'hard' && x.width === 5);
ok(K.laneLength(hard7, K.insideOf(hard7)) === 3 && Math.max(...hard7.lanes) === 10, 'FT-2 a hard corner at full width runs 3 on the inside to 10 on the outside');
ok(Math.max(...soft.lanes) - Math.min(...soft.lanes) < 7, 'FT-2 a soft corner\'s lanes are closer together');
ok(hard5.lanes.length === 5 && Math.max(...hard5.lanes) < Math.max(...K.SECTIONS.filter((x) => x.kind === 'hard' && x.width === 7 && x.len === hard5.len).map((x) => x.lanes).flat(), hard5.len + 4), 'FT-2 a narrow corner has fewer lanes and a shorter outside');
for (const s of S.filter((x) => x.kind !== 'straight')) for (let l = 1; l < s.width; l++) { const a = K.laneLength(s, K.insideOf(s) === 1 ? l : s.width + 1 - l), b = K.laneLength(s, K.insideOf(s) === 1 ? l + 1 : s.width - l); ok(a <= b, `FT-2 ${s.id}: lanes get no shorter towards the outside`); }
ok(['straight', 'hard', 'soft'].every((k) => S.some((x) => x.kind === k)) && ['left', 'right'].every((d) => S.some((x) => x.dir === d)) && S.some((x) => x.width === 5), 'FT-3 straights, hard and soft corners, both directions, and a narrowing');
ok(S.filter((x) => x.width === 5).every((x) => !K.laneOpen(x, 6) && !K.laneOpen(x, 7) && K.laneOpen(x, 5)), 'FT-3 the narrowing closes lanes 6–7');
ok(S.filter((x) => x.width === 5).reduce((n, x) => n + x.len, 0) >= 30 && S.some((x) => x.width === 5 && x.kind === 'hard' && x.dir === 'left'), 'FT-3 a third of the lap at five lanes, in both directions');
ok(near(K.PIT.to - K.PIT.from, K.PIT_LEN) && K.sectionAt(K.PIT.from - K.PIT_ROAD).id === 'back' && K.sectionAt(K.PIT.to + K.PIT_ROAD_OUT - 0.01).id === 'back', 'FT-4 the pit lane, its road in and its road out beside the back straight');
ok(K.BOX_GAP >= 1.1 && K.pitBox(K.BOXES - 1) + K.BOX_END <= K.PIT.to + 1e-9, 'FT-4 eight boxes in the pit lane, more than a car\'s length apart');
const loop = K.CENTRE.at(-1); ok(Math.hypot(loop.x - K.CENTRE[0].x, loop.z - K.CENTRE[0].z) < 0.5, 'FT-1 the drawn track closes');
ok(near(K.advance(T1, 1, 2), T1 + (2 * 7) / 3) && near(K.advance(T1, 7, 2), T1 + (2 * 7) / 10), 'FT-2 a move crosses a corner\'s cells in proportion');

// ---------- Stage 5–6: the race ----------
// FR-1: two by two in lanes 3 and 5, a row an increment apart, pole on the line
const race = F.simulate(424242), race2 = F.simulate(515151), races = [race, race2];
ok([...Array(24).keys()].every((i) => near(at(race, 0, i), -(K.GRID_BACK + K.GRID_GAP * Math.floor(i / 2)), 1e-5) && laneAt(race, 0, i) === (i % 2 ? 5 : 3)), 'FR-1 24 cars two by two in lanes 3 and 5, rows an increment and a half apart');
for (const id of K.CIRCUIT) { K.useTrack(id); ok(K.SECTIONS.at(-1).kind === 'straight' && K.SECTIONS.at(-1).len >= K.HOME_MIN && -K.gridSpot(23)[0] < K.SECTIONS.at(-1).len - 0.5, `FR-1 the whole grid on the straight to the line (${id})`); }
K.useTrack(K.CIRCUIT[0]);
for (const id of K.CIRCUIT) { K.useTrack(id); ok(K.SECTIONS[0].kind === 'straight' && K.SECTIONS[0].len >= K.FRONT_MIN, `FT-1 a straight after the line long enough that nobody is turning or braking for the first corner there (${id})`); }
K.useTrack(K.CIRCUIT[0]);
// FP-3 back on the track from the road out without stopping, across the lanes smoothly
{ let jumps = 0, stops2 = 0, outs = 0; for (const id of ['paradise', 'lakeside']) { const r = F.simulate(5, { track: id }); for (const e of r.events.filter((x) => x.kind === 'pitout')) { outs++; const i = e.car; for (let b = e.b - 2; b < e.b + 3; b++) { if (Math.abs(r.Y[(b + 1) * 24 + i] - r.Y[b * 24 + i]) > 1.6) jumps++; if (r.D[(b + 1) * 24 + i] - r.D[b * 24 + i] < 0.3) stops2++; } } }
  ok(outs > 0 && jumps <= outs * 0.05, `FP-3 a car comes back on from the road out across the lanes smoothly (${jumps} jumps in ${outs})`); ok(stops2 <= outs * 0.3, `FP-3 and rarely stops at the end of it (${stops2} in ${outs})`); }
K.useTrack(K.CIRCUIT[0]); // (the checks below on Paradise)
// FR-3: the first across the line at the end of lap 100 wins; the rest in the order they stand
for (const r of races) {
  const b = r.finish.b, w = r.finish.winner, goal = T.laps * K.TRACKS.find((x) => x.id === r.track).lap;
  ok(at(r, b, w) >= goal && at(r, b - 1, w) < goal && r.finish.order[0] === w, 'FR-3 the first car across the line after 100 laps wins');
  ok([...Array(24).keys()].every((i) => i === w || r.S[(b - 1) * 24 + i] === F.OUT || at(r, b - 1, i) < goal), 'FR-3 nobody else was there first');
  const running = r.finish.order.filter((i) => r.S[r.B * 24 + i] !== F.OUT), home = (i) => r.events.find((e) => e.kind === 'home' && e.car === i);
  ok(running.every((c) => home(c)), 'FR-3 every car still running takes its own chequered flag');
  ok(running.every((c, k) => k === 0 || home(running[k - 1]).laps > home(c).laps || (home(running[k - 1]).laps === home(c).laps && r.home[running[k - 1]] <= r.home[c])), 'FR-3 the rest finish in the order they take the flag');
  ok(r.B > b && running.every((c) => home(c).b <= r.B), 'FR-3 the race runs on until the last of them has');
  ok(r.finish.order.length === 24 && new Set(r.finish.order).size === 24, 'FR-3 every car has a place');
}
// FR-4, FR-5 on the home straight (no corner near: every cell an increment; inside is towards lane 1, Turn 1 being a right)
{
  const lone = scene([{ d: (HS + 87), lane: 4 }]); ok(near(at(lone, 1, 0), (HS + 89)), 'FR-4 open road: +2');
  const worn = scene([{ d: (HS + 87), lane: 4, tyre: 0 }]); ok(at(worn, 1, 0) - (HS + 87) > 1.2, 'FP-2 on worn-out tyres it drives on (no crawl)');
  // the tow: a car a few lengths behind another in its lane, on a straight, gains on it, only up to reach; alone, nothing
  const BK = K.SECTIONS.find((x) => x.id === 'back').from, tow = scene([{ d: BK + 6, lane: 4 }, { d: BK + 2, lane: 4 }, { d: HS + 88, lane: 4 }]); // (on the back straight; the lone car on the home straight)
  ok(near(at(tow, 1, 1) - BK - 2, 2 + T.tow) && near(at(tow, 1, 0) - BK - 6, 2), 'FR-14 the tow: close behind on a straight, a car gains');
  ok(near(at(tow, 1, 2) - (HS + 88), 2), 'FR-14 a car on its own gets no tow (no catching up)');
  const towCap = scene([{ d: BK + 6, lane: 4 }, { d: BK + 6 - T.reach - 0.5, lane: 4 }]); ok(near(at(towCap, 1, 0) - at(towCap, 1, 1), T.reach), 'FR-14 the tow only brings it up to reach');
  // corners: worn tyres lose corner speed; pushing (aggression) gains a little
  const fresh = scene([{ d: T1, lane: 1 }]), old = scene([{ d: T1, lane: 1, tyre: 0.1 * T.tyreLaps * K.LAP }]);
  ok(at(old, 1, 0) < at(fresh, 1, 0) - 0.3, 'FP-6 fading tyres lose corner speed (less grip)');
  const hard = F.simulate(7, { n: 1, start: [{ d: T1, lane: 1 }], beats: 1, aggr: [1] }), soft = F.simulate(7, { n: 1, start: [{ d: T1, lane: 1 }], beats: 1, aggr: [0] });
  ok(at(hard, 1, 0) > at(soft, 1, 0), 'FR-13 an aggressive driver carries more speed through a corner');
  // attacks: car 0 a cell ahead of car 1, both in lane 4
  const pass = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: { pick: 'out', cover: 'in' } }));
  ok(near(at(pass, 1, 0), (HS + 96)) && near(at(pass, 1, 1), (HS + 96)) && laneAt(pass, 1, 1) === 5, 'FR-5 defence wrong: the attacker comes alongside (+2, the defender +1), in the lane it picked');
  const held = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: { pick: 'out', cover: 'out' } }));
  ok(near(at(held, 1, 0), (HS + 96)) && near(at(held, 1, 1), (HS + 95)) && laneAt(held, 1, 1) === 4, 'FR-5 defence right: held up, both +1');
  const tucked = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: { pick: 'draft', cover: 'draft' } }));
  ok(near(at(tucked, 1, 1) - (HS + 94), at(tucked, 1, 0) - (HS + 95)), 'FR-5 a draft read: tucked in, moving with the defender');
  const sling = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: { pick: 'draft', cover: 'out' } }));
  ok(near(at(sling, 1, 1), at(sling, 1, 0)) && laneAt(sling, 1, 1) !== 4, 'FR-5 a draft not read: a slingshot alongside on the open side');
  const far = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 95) - T.reach - 0.5, lane: 4 }], force({ 1: { pick: 'out', cover: 'in' } }));
  ok(!far.events.some((e) => e.kind === 'attack'), 'FR-5 a car out of reach does not attack');
  let seen = null; scene([{ d: (HS + 95), lane: 1 }, { d: (HS + 94), lane: 1 }], force({ 1: { pick: 'draft', cover: 'draft', seen: (o) => { seen = o; } } }));
  ok(seen && !seen.includes('in') && seen.includes('out'), 'FR-5 no inside attack from the inside lane');
  // FR-6: alongside, nobody ahead: the pass is completed next beat; a car alongside closes that side
  const two = scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: { pick: 'out', cover: 'in' } }), 2);
  ok(at(two, 2, 1) > at(two, 2, 0) && two.events.some((e) => e.kind === 'pass' && e.car === 1 && e.over[0] === 0), 'FR-6 from alongside with nobody ahead, it completes the pass');
  let opts6 = null; scene([{ d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }, { d: (HS + 94), lane: 5 }], force({ 1: { pick: 'draft', cover: 'draft', seen: (o) => { opts6 = o; } } }));
  ok(opts6 && !opts6.includes('out') && opts6.includes('in'), 'FR-6 a car alongside closes that side: one option fewer');
  // FR-7: car 1 attacks car 0 while car 2 attacks car 1
  const three = (b1, b2) => scene([{ d: (HS + 96), lane: 4 }, { d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 1: b1, 2: b2 }));
  const P_ = { pick: 'out', cover: 'in' }, Pr = { pick: 'out', cover: 'out' }, Q_ = { pick: 'in', cover: 'out' }, Qr = { pick: 'in', cover: 'in' };
  let r7 = three(P_, Qr); ok(near(at(r7, 1, 1), at(r7, 1, 0)) && near(at(r7, 1, 2), (HS + 95)), 'FR-7 pass and thwart: alongside the car ahead, the attacker held up');
  r7 = three(P_, Q_); ok(near(at(r7, 1, 1), at(r7, 1, 0)) && near(at(r7, 1, 2), at(r7, 1, 0)) && new Set([0, 1, 2].map((i) => laneAt(r7, 1, i))).size === 3, 'FR-7 pass but no thwart: three inline');
  r7 = three(Pr, Qr); ok(near(at(r7, 1, 0), (HS + 97)) && near(at(r7, 1, 1), (HS + 96)) && near(at(r7, 1, 2), (HS + 95)), 'FR-7 thwart but no pass: all three held up');
  r7 = three(Pr, Q_); ok(near(at(r7, 1, 1), (HS + 96)) && near(at(r7, 1, 2), (HS + 96)) && laneAt(r7, 1, 2) !== laneAt(r7, 1, 1), 'FR-7 neither: held up, and its attacker alongside');
  // FR-8: the car ahead of a fight, nobody attacking it, pulls away
  const gap = scene([{ d: (HS + 96), lane: 2 }, { d: (HS + 95), lane: 4 }, { d: (HS + 94), lane: 4 }], force({ 2: { pick: 'out', cover: 'out' } }));
  ok(at(gap, 1, 0) - at(gap, 1, 1) > (HS + 96) - (HS + 95), 'FR-8 a fight slows the cars in it; the car ahead pulls away');
  // FR-9: into Turn 1 level, the inside lane gains with no roll (on fresh tyres)
  const corner = scene([{ d: T1, lane: 1 }, { d: T1, lane: 7 }]);
  ok(at(corner, 1, 0) - at(corner, 1, 1) > 0.1 && !corner.events.some((e) => e.kind === 'attack'), 'FR-9 the inside lane gains through a corner, no roll');
  // FR-15: the physics of the line, through Turn 1 (a car alone, at speed, from the front straight): held round the
  // inside lane, round the outside lane, or on its own line (in from wide, the inside at the apex, out wide)
  { const lap = (plan, extra = {}) => F.simulate(7, { n: 1, start: [{ d: K.SECTIONS.find((x) => x.id === 't1').from - 12, lane: plan ? plan(0, 0) : 4, vel: T.topSpeed }], beats: 14, plan, ...extra });
    const t1 = K.SECTIONS.find((x) => x.id === 't1'), past = (r, x) => { let k = 0; while (k < r.B && at(r, k + 1, 0) < x) k++; return k + (x - at(r, k, 0)) / Math.max(1e-6, at(r, k + 1, 0) - at(r, k, 0)); };
    const inside = lap(() => 1), outside = lap(() => 7), own = lap(null), through = (r) => past(r, t1.to + 6) - past(r, t1.from - 3);
    const speedIn = (r) => { let best = 0; for (let k = 0; k < r.B; k++) { const p = at(r, k, 0); if (p >= t1.from + 2 && p < t1.to - 1) best = Math.max(best, (at(r, k + 1, 0) - p) * K.laneLength(t1, r.L[k]) / t1.len); } return best; };
    ok(speedIn(outside) > speedIn(inside) && through(outside) > through(inside), `FR-15 round the outside it carries more speed (${speedIn(outside).toFixed(2)} v ${speedIn(inside).toFixed(2)} a beat) but has further to go, and takes longer (${through(outside).toFixed(2)} v ${through(inside).toFixed(2)} beats)`);
    ok(through(own) < through(inside) && through(own) < through(outside), `FR-15 in from wide, the inside at the apex, out wide again: quickest (${through(own).toFixed(2)} beats)`);
    const ys = []; for (let k = 0; k < own.B; k++) { const p = at(own, k, 0); if (p > t1.from - 6 && p < t1.to + 4) ys.push([p, own.Y[k]]); }
    const apex = Math.min(...ys.map((x) => x[1])), entry = ys[0][1], exit = ys.at(-1)[1];
    ok(entry > apex + 1 && exit > apex + 0.5 && apex < 2.5, `FR-15 its line: wide (${entry.toFixed(1)}), the inside at the apex (${apex.toFixed(1)}), wide out (${exit.toFixed(1)})`);
    // held to the inside by a car alongside it on the outside, it must take the tighter path, slower
    const boxed = F.simulate(7, { n: 2, start: [{ d: t1.from - 18, lane: 1, vel: T.topSpeed }, { d: t1.from - 17.7, lane: 2, vel: T.topSpeed }], beats: 14, plan: (i) => (i === 1 ? 2 : null) ?? 1 });
    const free = F.simulate(7, { n: 1, start: [{ d: t1.from - 18, lane: 1, vel: T.topSpeed }], beats: 14 });
    ok(through(boxed) > through(free), `FR-15 held off its line by traffic, it is slower (${through(boxed).toFixed(2)} v ${through(free).toFixed(2)} beats)`);
    const worn3 = lap(null, { start: [{ d: t1.from - 18, lane: 4, vel: T.topSpeed, tyre: 0.08 * T.tyreLaps * K.LAP }] }); ok(through(worn3) > through(own), 'FR-15 on worn tyres (less grip) it takes the corner slower'); }
  // FR-17: the race moves a driver: with a gap to the car ahead it chases (pushes harder, quicker round the corners);
  // leading with nobody near, it drives within itself and saves fuel and tyres
  { const alone = F.simulate(7, { n: 1, start: [{ d: 0, lane: 4, vel: T.topSpeed }], beats: 30 });
    const chaser = F.simulate(7, { n: 2, start: [{ d: 20, lane: 4, vel: T.topSpeed }, { d: 0, lane: 4, vel: T.topSpeed }], beats: 30 });
    ok(at(chaser, 30, 1) > at(alone, 30, 0) + 0.3, `FR-17 a car with a gap to close drives harder (${(at(chaser, 30, 1) - at(alone, 30, 0)).toFixed(2)} increments up in 30 beats)`);
    const lead = F.simulate(7, { n: 2, start: [{ d: 40, lane: 4, vel: T.topSpeed }, { d: 0, lane: 4, vel: T.topSpeed }], beats: 30, aggr: [0.5, 0.5] });
    const used = (r, i, d0) => (T.fuelLaps * K.LAP - r.fuel[i]) / (at(r, 30, i) - d0);
    ok(used(lead, 0, 40) < 0.97 && near(used(lead, 1, 0), 1), `FR-17 a leader clear of the field saves fuel (${used(lead, 0, 40).toFixed(3)} a increment)`); }
  // FR-16: speed: accelerating out of a corner up to top speed on a straight, braking into the next corner (from far
  // enough out to arrive at its speed); an aggressive driver brakes later and harder, through quicker, at a cost in tyres
  const solo = (ag, beats = 60, at0 = K.SECTIONS.find((x) => x.id === 'back').from) => F.simulate(7, { n: 1, start: [{ d: at0, lane: 4, vel: 1 }], beats, aggr: [ag] });
  { const r = solo(0.5), sp = (b) => at(r, b + 1, 0) - at(r, b, 0); let up = 0; for (let b = 0; b < 4; b++) if (sp(b + 1) > sp(b) + 0.2 && sp(b + 1) - sp(b) <= T.accel * 1.1 + 1e-9) up++;
    ok(up >= 2, 'FR-16 out of a corner a car accelerates, a little a beat');
    let top = 0; for (let b = 0; b < r.B; b++) if (K.sectionAt(at(r, b, 0)).kind === 'straight') top = Math.max(top, sp(b)); ok(top > T.topSpeed - 0.05 && top <= T.topSpeed + T.tow + 1e-9, `FR-16 flat out on a straight, top speed (${top.toFixed(2)})`);
    let braking = 0; for (let b = 1; b < r.B; b++) { const c = K.nextCorner(at(r, b, 0)); if (c.dist > 0 && c.dist < 12 && sp(b) < sp(b - 1) - 0.2) braking++; } ok(braking >= 2, 'FR-16 it brakes into the corners, before it gets there'); }
  { const fast = solo(1, 60), slow = solo(0, 60); ok(at(fast, 60, 0) > at(slow, 60, 0), 'FR-16 an aggressive driver gets into and out of the corners quicker');
    const wearOf = (r) => T.tyreLaps * K.LAP - r.tyre[0] - (at(r, r.B, 0) - 20); ok(wearOf(fast) > wearOf(slow) * 1.5, 'FR-16 and its late braking wears the tyres'); }
  // FR-12: the leader catching a lapped car attacks it like any other
  const lapped = scene([{ d: (HS + 96) + K.LAP, lane: 4 }, { d: (HS + 95.5), lane: 4 }], force({ 1: { pick: 'out', cover: 'out' } }));
  ok(lapped.events.some((e) => e.kind === 'attack' && e.car === 1 && e.def === 0), 'FR-12 a lapped car is raced like any other car ahead');
  // FR-12: … and a pass between cars on different laps moves the passer a length ahead on the road, never onto the
  // other car's lap: over whole races nobody gains more in a beat than a car can go
  for (const track of K.CIRCUIT) { const r = F.simulate(1000, { track }); let most = 0;
    for (let b = 1; b <= r.finish.b; b++) for (let i = 0; i < r.n; i++) most = Math.max(most, at(r, b, i) - at(r, b - 1, i));
    ok(most < 15, `FR-12 ${track}: no car jumps a lap passing a car on another lap (the most in a beat: ${most.toFixed(1)})`); }
  K.useTrack(K.CIRCUIT[0]);
}
// FR-11: the AI leans inside before a corner, the draft on a straight, and uses all three; the racing line takes the inside
{
  const all = races.flatMap((r) => r.events.filter((e) => e.kind === 'attack')), atk = all.filter((e) => e.both); // (where all three were open)
  ok(['in', 'out', 'draft'].every((s) => all.some((e) => e.side === s)), 'FR-11 attacks use inside, outside and the draft');
  const before = atk.filter((e) => K.nextCorner(e.at).dist > 0 && K.nextCorner(e.at).dist <= 10), straight = atk.filter((e) => K.nextCorner(e.at).dist > 10);
  ok(before.filter((e) => e.side === 'in').length > before.filter((e) => e.side === 'out').length, 'FR-11 inside before a corner more than outside');
  ok(straight.filter((e) => e.side === 'draft').length / Math.max(1, straight.length) > before.filter((e) => e.side === 'draft').length / Math.max(1, before.length), 'FR-11 the draft more on a straight');
  let inner = 0, outer = 0; for (const r of races) for (let b = 1; b < r.finish.b; b += 3) for (let i = 0; i < 24; i++) { if (r.S[b * 24 + i] !== F.RUN || r.C[b]) continue; /* (racing: not under the caution) */ const s = K.sectionAt(at(r, b, i)); if (s.kind !== 'hard' || K.wrap(at(r, b, i)) - s.from > s.len * 0.6) continue; /* (to the apex: out of it, cars run wide) */ const l = laneAt(r, b, i); if (l === K.insideOf(s)) inner++; if (l === (K.insideOf(s) === 1 ? s.width : 1)) outer++; }
  ok(inner > outer * 2, `FR-11 the racing line takes the inside into the hard corners, to the apex (${inner} v ${outer})`);
}
// FP-1 … FP-5: fuel, tyres, the pits
{
  const w = scene([{ d: (HS + 89), lane: 4 }, { d: (HS + 88), lane: 4 }], force({ 1: { pick: 'out', cover: 'in' } }));
  const moved = at(w, 1, 1) - (HS + 88), full = T.tyreLaps * K.LAP;
  ok(near(w.tyre[1], full - moved - T.tyreFight * K.LAP) && near(w.tyre[0], full - (at(w, 1, 0) - (HS + 89)) - T.tyreFight * K.LAP), 'FP-1 an inside or outside attack or cover wears the tyres extra');
  // the older the tyres, the more a fight wears them
  const half = full / 2, old = scene([{ d: (HS + 89), lane: 4 }, { d: (HS + 88), lane: 4, tyre: half }], force({ 1: { pick: 'out', cover: 'draft' } }));
  ok(near(half - old.tyre[1] - (at(old, 1, 1) - (HS + 88)), T.tyreFight * K.LAP * (1 + T.wearGrowth * 0.5), 1e-6), 'FP-1 a fight wears old tyres harder');
  const dr = scene([{ d: (HS + 89), lane: 4 }, { d: (HS + 88), lane: 4 }], force({ 1: { pick: 'draft', cover: 'draft' } }));
  ok(near(dr.tyre[1], full - (at(dr, 1, 1) - (HS + 88))), 'FP-1 a draft does not');
  ok(near(dr.fuel[1], T.fuelLaps * K.LAP - (at(dr, 1, 1) - (HS + 88))), 'FP-1 fuel burns with the distance');
  // a stop: in to the box, stood still while the crew works, out
  const stop = scene([{ d: K.PIT.from - K.PIT_ROAD - 1.5, lane: 5, fuel: 1 }], null, 48), pitB = stop.events.find((e) => e.kind === 'pit')?.b;
  let still = 0; for (let k = pitB + 2; k < stop.B && stop.S[k] === F.PITTING; k++) if (near(at(stop, k, 0), at(stop, k - 1, 0))) still++;
  ok(pitB != null && still >= T.crewMin, `FP-3 a car stands in its box while the crew works (${still} beats)`);
  const dry = scene([{ d: K.PIT.from - K.PIT_ROAD - 1.95, lane: 5, fuel: 0 }], null, 12);
  ok(at(dry, 1, 0) - at(dry, 0, 0) > K.advance(at(dry, 0, 0), 5, 1) - at(dry, 0, 0) + 0.2 && dry.events.some((e) => e.kind === 'pit'), 'FP-2 out of fuel: it drives on (no crawl), and in at the next pit lane');
  { const fight = (fuel) => scene([{ d: (HS + 89), lane: 4, fuel }, { d: (HS + 88), lane: 4 }], () => ({ pick: 'in', cover: 'in' }), 1).events.find((e) => e.kind === 'attack');
    ok(fight(T.fuelLaps * K.LAP)?.got === false && fight(0)?.got === true, 'FP-2 out of fuel: every challenge on it is lost, even one it reads');
    const worn2 = scene([{ d: (HS + 89), lane: 4, tyre: 0 }, { d: (HS + 88), lane: 4 }], () => ({ pick: 'in', cover: 'in' }), 1).events.find((e) => e.kind === 'attack'), both = scene([{ d: (HS + 89), lane: 4, tyre: 0, fuel: 0 }, { d: (HS + 88), lane: 4 }], () => ({ pick: 'in', cover: 'in' }), 1).events.find((e) => e.kind === 'attack');
    ok(worn2?.got === true && both?.got === true, 'FP-2 on worn-out tyres the same; both no worse than one');
    // boxed in (a car beside it, one ahead): no attack, it keeps pace in the tow
    const box = scene([{ d: (HS + 89), lane: 1 }, { d: (HS + 88), lane: 1 }, { d: (HS + 88), lane: 2 }], null, 3);
    ok(!box.events.some((e) => e.kind === 'attack' && e.car === 1) && at(box, 3, 1) - (HS + 88) > 3, 'FR-5 boxed in, no attack: it keeps pace until a lane opens'); }
  for (const r of races) {
    const pits = r.events.filter((e) => e.kind === 'pit'), outs = r.events.filter((e) => e.kind === 'pitout');
    for (const p of pits) { const o = outs.find((x) => x.car === p.car && x.b > p.b); if (o) { let queue = 0; for (let qb = p.b; qb <= o.b; qb++) queue = Math.max(queue, [...Array(r.n).keys()].filter((c) => r.S[qb * r.n + c] === F.PITTING).length); ok(o.b - p.b >= T.crewMin + 2 && o.b - p.b <= o.crew + Math.ceil((K.PIT_ROAD + K.PIT_ROAD_OUT + K.PIT_LEN) / T.pitSpeed) + 4 + Math.max(12, 3 * queue), 'FP-3 a stop: down the road in and the pit lane at the speed limit, the crew at work, out and back on (and any wait: a box taken, a gap in lane 7)'); ok(o.crew >= T.crewMin && o.crew <= T.crewMax + T.crewSpent, 'FP-3 the crew takes 5–7 beats (3 more for a car come in spent)'); } }
    const crashed = new Set(r.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars));
    ok(r.stops.every((s, i) => crashed.has(i) || s >= 3), 'FP-5 every car pits at least three times');
    for (const o of outs) ok(laneAt(r, o.b + 1, o.car) >= Math.min(K.LANES, K.widthAhead(K.PIT.to + K.PIT_ROAD_OUT, 5)) - 1, 'FP-3 rejoining from the road out in the outermost lane that runs on');
  }
  const stints = new Set(); for (const r of races) { const last = new Map(); for (const e of r.events.filter((x) => x.kind === 'pit')) { stints.add(Math.round(at(r, e.b, e.car) / K.LAP - (last.get(e.car) ?? 0))); last.set(e.car, at(r, e.b, e.car) / K.LAP); } }
  ok(stints.size >= 3 && Math.max(...stints) <= Math.ceil(T.fuelLaps / (1 - T.leadSave)), 'FP-4 the stops fall off a fixed cadence (and never past a tank, a leader saving fuel stretching it a little)');
}
// FC-1, FC-2: nobody in a closed lane, no two cars on top of each other in a lane
for (const r of races) {
  let closed = 0, overlap = 0;
  for (let b = 0; b <= r.finish.b; b++) for (let i = 0; i < 24; i++) {
    if (r.S[b * 24 + i] !== F.RUN) continue; const p = at(r, b, i), l = laneAt(r, b, i);
    if (l > K.sectionAt(p).width) closed++;
    for (let o = i + 1; o < 24; o++) { if (r.S[b * 24 + o] !== F.RUN || laneAt(r, b, o) !== l) continue; const x = Math.abs(((at(r, b, o) - p) % K.LAP + 1.5 * K.LAP) % K.LAP - K.LAP / 2); if (x < 0.999) overlap++; }
  }
  ok(closed === 0, `FC-2 nobody drives in a closed lane (${closed})`); ok(overlap === 0, `FC-1 no two cars on top of each other in a lane (${overlap})`);
}
// FC-3 … FC-6: crashes come from aggression and wear; a wreck slides to rest off the lanes and is cleared; the caution
{
  const crashesOf = (aggr) => withRules({ crashBase: 0.0003 }, () => [11, 12, 13].reduce((s2, sd) => s2 + F.simulate(sd, { aggr: Array(24).fill(aggr) }).crashes, 0));
  const calm = crashesOf(0.15), hard = crashesOf(0.9);
  ok(hard > calm * 2, `FC-3 aggressive drivers crash far more often (${hard} against ${calm})`);
  const worn = withRules({ crashBase: 0.0003 }, () => F.simulate(14, { start: [...Array(24).keys()].map((i) => ({ d: K.gridSpot(i)[0], lane: K.gridSpot(i)[1], tyre: 0.15 * T.tyreLaps * K.LAP, fuel: T.fuelLaps * K.LAP })), beats: 120 }).crashes), fresh = withRules({ crashBase: 0.0003 }, () => F.simulate(14, { beats: 120 }).crashes);
  ok(worn >= fresh, `FC-3 worn tyres crash more (${worn} against ${fresh})`);
}
withRules({ crashBase: 0.0005 }, () => {
  let r = null; for (let sd = 99; sd < 120 && !(r?.finish && r.crashes); sd++) r = F.simulate(sd);
  const crashes = r.events.filter((e) => e.kind === 'crash');
  ok(crashes.length > 0 && r.finish, 'FC-3 crashes happen, and the race still runs to the flag');
  for (const c of crashes) for (const car of c.cars) ok(r.S[r.B * 24 + car] === F.OUT && r.finish.winner !== car, 'FC-5 a crashed car is out and cannot win');
  ok(crashes.every((c) => c.kinds?.length === c.cars.length && c.kinds.every((k) => ['spin', 'wall', 'wheel', 'flip'].includes(k))), 'FC-5 every crashed car goes off its own way');
  for (const w of r.wrecks.filter((x) => x.rest > 0)) { const Y = r.Y[w.rest * 24 + w.car]; ok(w.rest > w.b && (Y < 0.6 || Y > 7.4 || Y > K.sectionAt(r.D[w.rest * 24 + w.car]).width + 0.4), 'FC-5 a wreck slides to rest by the wall, off the racing lanes'); ok(w.clear < 0 || w.clear > w.rest, 'FC-6 a wreck is cleared after it comes to rest'); }
  ok(r.events.some((e) => e.kind === 'caution') && r.events.some((e) => e.kind === 'green'), 'FC-6 a crash brings out the caution, then green');
  let cb = 0, atk = 0, slow = 0, n2 = 0;
  for (let b = 14; b < r.finish.b; b++) { let all = true; for (let k = b - 14; k <= b; k++) all &&= !!r.C[k]; if (!all) continue; /* (well into a caution: the field slowed) */ cb++; atk += r.events.filter((e) => e.b === b - 1 && (e.kind === 'attack' || e.kind === 'pass')).length; for (let i = 0; i < 24; i++) if (r.S[b * 24 + i] === F.RUN && r.S[(b - 1) * 24 + i] === F.RUN) { n2++; slow += at(r, b, i) - at(r, b - 1, i) <= T.cautionPace * 1.6 + 1e-3 ? 1 : 0; } }
  ok(cb > 0 && atk === 0, 'FC-6 no passing under caution');
  ok(n2 > 0 && slow === n2, 'FC-6 under caution the field goes slow, behind the pace car');
  // the race a bet watches is the one its seed runs, whatever is bet on it
  const m = F.script(31), again = F.replay(m);
  ok(m.order.length > 12 && again.finish.order.join() === m.order.join() && m.hit === undefined, 'FS-4 the race is run from its seed: nothing drawn, nothing steered');
});
const quiet = races.map((r) => r.crashes); ok(quiet.every((n) => n <= 4), 'FC-4 crashes stay uncommon');

// FR-13: aggression: an aggressive driver attacks more often and by changing lanes, so passes more; it eats its tyres
// and stops sooner. Half the field cautious, half aggressive, over two races.
{
  const mix = Array.from({ length: 24 }, (_, i) => (i % 2 ? 0.9 : 0.1)), tally = [0, 1].map(() => ({ atk: 0, lane: 0, pass: 0, stint: [] }));
  for (const seed of [31, 32]) {
    const r = F.simulate(seed, { aggr: mix }), last = new Map();
    for (const e of r.events) {
      if (e.kind === 'attack') { const g = tally[e.car % 2]; g.atk++; if (e.side !== 'draft') g.lane++; }
      if (e.kind === 'pass') tally[e.car % 2].pass++;
      if (e.kind === 'pit') { const lp = at(r, e.b, e.car) / K.LAP; tally[e.car % 2].stint.push(lp - (last.get(e.car) ?? 0)); last.set(e.car, lp); }
    }
  }
  const [calm, wild] = tally, mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  ok(wild.atk > calm.atk * 1.3, `FR-13 aggressive drivers attack more often (${wild.atk} to ${calm.atk})`);
  ok(wild.lane / wild.atk > calm.lane / calm.atk, 'FR-13 … and more by changing lanes than by the draft');
  ok(wild.pass > calm.pass, `FR-13 … and pass more (${wild.pass} to ${calm.pass})`);
  ok(mean(wild.stint) < mean(calm.stint), `FR-13 … but eat their tyres and stop sooner (${mean(wild.stint).toFixed(1)} laps to ${mean(calm.stint).toFixed(1)})`);
}

// ---------- the seed and the bets ----------
const again = F.simulate(424242); ok(again.finish.b === race.finish.b && again.D.every((x, k) => x === race.D[k]), 'FS-1 the same seed runs the same race');
withRules({ laps: 8 }, () => {
  const N = 12; let same = 0, winners = new Set();
  for (let k = 0; k < N; k++) { const m = F.script(900 + k), r = F.replay(m); if (r.finish.winner === m.winner && r.finish.order.join() === m.order.join()) same++; winners.add(m.winner); }
  ok(same === N && winners.size > 3, `FS-4 the result is the race's own: the replay is the race, and seeds give different winners (${winners.size})`);
});
ok(F.hits([3, 1, 2], 3, 'win') && F.hits([0, 1, 2], 2, 'podium') && !F.hits([0, 1, 2, 3], 3, 'podium') && F.MARKET_IDS.join() === 'win,podium,top10', 'FS-2 the three bets: to win, a podium, the top 10');

// ---------- the drivers and qualifying ----------
ok(DRIVERS.length === 24 && ANIMALS.every((a) => DRIVERS.filter((x) => x.animal === a).length === 2), 'FD-1 24 drivers, two to each animal');
ok(new Set(DRIVERS.map((x) => x.num)).size === 24 && new Set(DRIVERS.map((x) => x.name)).size === 24, 'FD-1 every car its own number and name');
ok(DRIVERS.every((x) => x.name.length <= 9 && x.starts >= x.podiums && x.podiums >= x.wins && x.form >= -2 && x.form <= 2), 'FD-1 a name for the running order and a career record');
ok(DRIVERS.every((x) => x.aggr >= 0 && x.aggr <= 1) && DRIVERS.filter((x) => x.aggr < 0.35).length >= 4 && DRIVERS.filter((x) => x.aggr > 0.75).length >= 4, 'FD-1 more and less aggressive drivers');
ok(new Set(DRIVERS.map((x) => `${x.livery.body}/${x.livery.pattern}/${x.livery.accent}`)).size === 24 && DRIVERS.every((x) => PATTERNS.includes(x.livery.pattern)), 'FB-3 24 liveries, no two alike');
const q = F.qualify(77, DRIVERS), q2 = F.qualify(77, DRIVERS);
ok(JSON.stringify(q) === JSON.stringify(q2), 'FQ-5 qualifying is set from the seed');
ok(new Set(q.runOrder).size === 24 && q.grid.every((g, k) => k === 0 || q.times[q.grid[k - 1]] <= q.times[g]), 'FQ-5 everyone runs once; the grid is the times in order');
ok(q.splits.every(([a, b], i) => a > 0 && a < b && b < q.times[i]), 'FQ-2 the splits come before the line');
const pr = F.prices(q.grid.map((i) => DRIVERS[i].form), 5);
ok(pr[0].win > pr[23].win && pr.every((p) => p.win <= p.podium && p.podium <= p.top10), 'FD-2 the odds lean to the front of the grid, each bet at least as likely as the one above it');
ok(near(pr.reduce((s, p) => s + p.win, 0), 1, 1e-6) && near(pr.reduce((s, p) => s + p.top10, 0), 10, 1e-6), 'FD-2 the prices add up (one winner, ten in the top 10)');

// ---------- the Book ----------
const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const run = R.newRun('hustler', 'standard', 55); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 1e7;
const ev = R.bookEvent(run, 'fastcar'); run.fs.book.events.push(ev);
ok(ev.field.length === 24 && new Set(ev.field.map((x) => x.driver)).size === 24 && R.marketsOf('fastcar').join() === 'win,podium,top10', 'FS-5 the Book offers all 24 drivers, three bets on each');
const qb = R.fastcarQuali(ev); ok(ev.field.map((x) => x.driver).join() === qb.grid.join(), 'FQ-5 the field is the qualifying order: the grid');
ok(ev.field[0].p > ev.field[23].p, 'FD-2 the odds lean to the front of the grid');
for (const x of ev.field) {
  ok(x.mk.win.p <= x.mk.podium.p + 1e-9 && x.mk.podium.p <= x.mk.top10.p + 1e-9 && x.mk.win.pay >= x.mk.podium.pay && x.mk.podium.pay >= x.mk.top10.pay, 'FS-2 to win, a podium, the top 10: each a shorter price than the one before');
  for (const m of F.MARKET_IDS) ok(x.mk[m].off === (x.mk[m].pay <= 1 || x.mk[m].p < 0.002), 'FS-3 no bet at even money or less');
}
const shut = ev.field.findIndex((x) => x.mk.top10.off);
ok(shut >= 0 && shut < 6 && !R.placeBet(run, ev.key, shut, run.fs.book.min, 'top10') && !ev.bet, 'FS-3 a front-runner\'s top-10 bet is not offered, and cannot be placed');
const fastcarQ = R.fastcarQuali, pick = ev.field.findIndex((x) => !x.mk.podium.off), before = ev.field.map((x) => R.driverStats(x.name));
ok(R.placeBet(run, ev.key, pick, 1000, 'podium') && ev.match?.kind === 'fastcar' && ev.bet.market === 'podium', 'FS-4 a bet goes on and the race is scripted');
const rr = F.replay(ev.match); ok(rr.finish.order.join() === ev.match.order.join(), 'FS-1 the stored race replays from its seed');
const purse0 = run.purse, tk = R.finishAndCheck(run, ev.key);
ok(tk && tk.won === F.hits(ev.match.order, pick, 'podium') && run.purse === purse0 + tk.pay && tk.pay === (tk.won ? Math.round(1000 * (1 + ev.field[pick].mk.podium.pay)) : 0), 'FS-4 the ticket settles by the race the TV played, at the bet\'s own odds');
ok(R.finishAndCheck(run, ev.key) === null && R.resolveBets(run).length === 0, 'TV-10 never settled twice');
const after = ev.field.map((x) => R.driverStats(x.name)), o = ev.match.order;
{ const w = ev.field[o[0]].name, last = ev.field[o.at(-1)].name, cw = R.driverCard(w, ev.track, ev.season), cl = R.driverCard(last, ev.track, ev.season), b0 = ev.cards[w];
  ok(ev.cards && Object.keys(ev.cards).length === 24 && ev.season >= 1, 'FB-31 the Book posts every driver\'s card with the race');
  ok(cw.pts === b0.pts + R.SEASON_POINTS[0] && cl.pts === ev.cards[last].pts + R.SEASON_POINTS[o.length - 1] && cw.races === b0.races + 1 && cw.best === 1, 'FB-31 a race adds its points to the season, a race at the track, the winner\'s best finish there a win');
  ok(cw.lap <= fastcarQ(ev).times[ev.field[o[0]].driver] + 1e-9, 'FB-31 the best lap at the track is no slower than the lap the driver qualified with there');
  ok(ev.match.times[o[0]] > 0 && cw.race <= ev.match.times[o[0]] + 1e-9 && ev.match.times[o[0]] <= ev.match.times[o[1]], 'FB-31 a race time for every car that went the distance (the winner\'s the quickest), and the best race at the track no slower'); }
ok(after.every((a, i) => a.starts === before[i].starts + 1) && after[o[0]].wins === before[o[0]].wins + 1 && o.slice(0, 3).every((i) => after[i].podiums === before[i].podiums + 1) && after[o[5]].podiums === before[o[5]].podiums, 'FD-3 a race adds a start to all, a win to the winner, podiums to the top three');
delete globalThis.localStorage;

// ---------- the broadcast ----------
const show = BC.raceShow(ev.match), segs = show.segs, bs = F.beatSecs(); K.useTrack(show.track); // (the checks below on the race's own track)
ok(segs.map((x) => x.kind).join() === 'ad,blimp,grid,tour,blimpOut,ad,build,race,flag,podium,result', 'FB-17, FB-18 the build-up (a commercial, the blimp, the grid, the track guide, the blimp out, a commercial, the start), the race, the flag, the podium, the result');
{ const tour = segs.find((x) => x.kind === 'tour'), was = K.TRACK.id; ok(tour.dur > 20 && tour.dur < 120, `FB-30 the track guide after the grid (${tour.dur.toFixed(0)}s)`);
  for (const id of K.TRACKS.map((x) => x.id)) { K.useTrack(id); ok(K.SECTIONS.every((x) => !t(`tv.fc.sec.${id}.${x.id}`).startsWith('tv.')), `FB-30 every turn and straight at ${id} has its name`); }
  K.useTrack(was); }
ok(segs.every((x, i) => i === 0 || Math.abs(x.t - (segs[i - 1].t + segs[i - 1].dur)) < 1e-9) && Math.abs(show.total - (segs.at(-1).t + segs.at(-1).dur)) < 1e-9, 'the show runs end to end');
const raceSeg = segs.find((x) => x.kind === 'race'), perLap = raceSeg.dur / T.laps, per100 = (perLap * 100) / K.TRACKS.find((x) => x.id === show.track).lap; ok(per100 > 18 && per100 < 36, `FB-20 20-36 seconds for each 100 increments of lap, the cars as quick as ever (${perLap.toFixed(1)}s a lap)`);
const shots = show.shots, flagT = show.r.finish.b * bs, white = show.r.events.find((e) => e.kind === 'white').b * bs;
ok(shots.every((x, i) => i === 0 || Math.abs(x.t0 - shots[i - 1].t1) < 1e-9), 'FB-12 the shots run end to end');
ok(shots.slice(0, -1).every((x, i) => x.t1 - x.t0 >= BC.HANDOFF - 1e-9 || ['crash', 'flag', 'last lap'].includes(shots[i + 1].why)), 'FB-12 no shot shorter than 2 seconds (but a cut to a crash, the white flag or the chequered flag)');
const action = shots.filter((x) => ['pass', 'lead', 'merge', 'pit'].includes(x.why)); ok(action.every((x, i) => i === 0 || x.t0 - action[i - 1].t0 >= BC.SHOT_MIN - 1e-9 || x.why === 'crash'), 'FB-12 no action cut within 2 seconds of the last');
ok(shots.filter((x) => x.t0 >= white && x.t1 <= flagT + 1e-9).every((x) => x.car === BC.orderAt(show.r, Math.round(x.t0 / bs))[0] || x.car === show.r.finish.winner), 'FB-11 the last lap follows the leader');
ok(shots.some((x) => Math.abs(x.t0 - white) < bs * 1.01 && x.why === 'last lap') || shots.find((x) => white >= x.t0 && white < x.t1)?.car === BC.orderAt(show.r, Math.round(white / bs))[0], 'FB-11 at the white flag, straight to the leader');
const atFlag = shots.find((x) => flagT >= x.t0 && flagT < x.t1); ok(atFlag && atFlag.cam === 'gantry' && atFlag.car === show.r.finish.winner && ['line', 'gantry', 'stand'].includes(shots.at(-1).cam), 'FB-11 on the line for the chequered flag: from the gantry over it, the winner coming under; then the line from the infield');
let onPack = 0, all = 0; for (const x of shots) { const b = Math.min(show.r.B, Math.round(x.t0 / bs)); all += x.t1 - x.t0; if (BC.leadPack(show.r, b).includes(x.car)) onPack += x.t1 - x.t0; }
ok(onPack / all > 0.55, `FB-9 the lead pack by default (${Math.round((100 * onPack) / all)}% of the race)`);
// FB-26: an action cut is timed by its action: on air before it, held through it, then back, never past the longest
{ const act = shots.filter((x) => x.at != null && ['pass', 'lead', 'battle', 'crash'].includes(x.why)), cover = (x) => { let k = shots.indexOf(x), t1 = x.t1; while (shots[k + 1] && shots[k + 1].car === x.car && shots[k + 1].from == null && shots[k + 1].cam !== 'ad') t1 = shots[++k].t1; return t1; };
  ok(act.length > 10 && act.every((x) => x.at >= x.t0 - 1e-9), `FB-26 an action cut is on air before its action (${act.length} cuts)`);
  ok(act.filter((x) => x.at <= cover(x) + 1e-9).length / act.length > 0.95, 'FB-26 and stays on the car through it');
  const early = act.filter((x) => x.why !== 'crash' && x.at - x.t0 >= BC.CUT_LEAD() - bs - 1e-9).length / act.filter((x) => x.why !== 'crash').length; ok(early > 0.2, `FB-26 many of them the lead-in ahead (${Math.round(100 * early)}%)`);
  const away = shots.filter((x, k) => x.why === 'pass' && x.at != null && !BC.leadPack(show.r, Math.min(show.r.B, Math.round(x.t0 / bs))).includes(x.car) && shots[k + 1]?.why === 'lead pack');
  ok(away.every((x) => x.t1 - x.t0 <= BC.ACTION_MAX() + BC.SHOT_MIN + bs), 'FB-26 an action shot away from the lead pack goes back to it within its longest');
  withRules({ cutLead: 0 }, () => { const s0 = BC.direct(show.r); ok(s0.filter((x) => x.at != null && x.why === 'pass').every((x) => x.t0 >= x.at - 1e-9), 'FB-26 the lead-in is tuned (0: the cut comes after)'); }); }
// FB-27: the close cameras, up looking down: towers that follow a car in under them, and the gantry over the line
{ const close = K.CAMERAS.filter((c) => c.close), g = K.CAMERAS.find((c) => c.id === 'gantry'); let on = 0, all4 = 0; for (const x of shots) { if (x.cam === 'ad') continue; all4 += x.t1 - x.t0; if (close.some((c) => c.id === x.cam)) on += x.t1 - x.t0; }
  ok(close.length >= 4 && close.every((c) => c.pan && c.y >= 2) && g && g.side === 0 && K.camCovers(g, K.LAP - 0.1) && K.camCovers(g, 0.2), 'FB-27 close cameras high over the track, one on the gantry over the line');
  ok(on / all4 > 0.04 && on / all4 < 0.4, `FB-27 the director uses them, among the composed shots (${Math.round((100 * on) / all4)}% of the race)`);
  for (const cam of K.CAMERAS.filter((c) => !c.pan && c.id !== 'pits')) { const [a, b] = cam.cover, len = K.wrap(b - a) || 100, e = K.camEnds(cam); ok(K.camFrames(cam, a + len / 2) && !K.camFrames(cam, a + len * e[0] * 0.5) && e[0] + e[1] <= 0.16, `FB-7 camera ${cam.id}'s picture holds all but the ends of its stretch`); } }
// FB-28: a photo finish, when second is on the line with the winner: the still, square to the line, after the flag
{ ok(!!BC.photoOf(show.r) === shots.some((x) => x.cam === 'photo'), 'FB-28 the photo only for a finish that close');
  withRules({ photoGap: 1000 }, () => { const ph = BC.direct(show.r), k = ph.findIndex((x) => x.cam === 'photo'), x = ph[k];
    ok(k > 0 && ph[k - 1].cam === 'gantry' && x.t0 > flagT && Math.abs(x.t1 - x.t0 - BC.PHOTO_SECS) < bs && ph[k + 1]?.cam === 'line' && x.photo.second === show.r.finish.order[1], 'FB-28 the photo: after the winner is under the gantry, about five seconds, then the line');
    const sc2 = screen(160, 120), ch3 = fastcarChannel({ ...show, shots: ph }, ev.field.map((y) => y.driver)); let threw = null; for (const u of [0.1, 0.5, 0.9]) { try { ch3.draw(sc2, show.t0 + x.t0 + (x.t1 - x.t0) * u); } catch (e) { threw ||= e.message; } }
    ok(!threw, `FB-28 the photo draws${threw ? ` (${threw})` : ''}`); }); }
// FB-9: composed static shots by default; the chase cameras for tense moments (a late fight for the lead, the last lap) and replays
{ let stat = 0, chase = 0, all2 = 0; for (const x of shots) { if (x.cam === 'ad') continue; const d2 = x.t1 - x.t0; all2 += d2; if (K.CAMERAS.some((c) => c.id === x.cam)) stat += d2; else if (x.from == null && (x.cam === 'chase' || x.cam === 'side')) chase += d2; }
  ok(stat / all2 > 0.75, `FB-9 mostly static cameras (${Math.round((100 * stat) / all2)}%)`); ok(chase / all2 < 0.12, `FB-9 the chase cameras kept for tense moments (${Math.round((100 * chase) / all2)}% outside replays)`);
}
// FB-7: every camera sees its stretch past the stands, boards and garages; a locked camera's one composition frames it
for (const cam of K.CAMERAS) { if (cam.id === 'pits') continue;
  const at = camAt(cam), [a, b] = cam.cover, len = K.wrap(b - a) || 100, c = cam.pan ? null : lockedCam(cam.id); let seen = 0, framed = 0, tot = 0;
  for (let k = 0; k <= len; k += 0.5) { const p = a + k, w = K.sectionAt(p).width; for (const l of [2, Math.ceil(w / 2), w - 1]) { const pt = wp(p, K.laneLat(l), 0.05); tot++; if (sightClear(at, pt)) seen++; const q = c && onScreen(c, pt); if (q && q[0] >= 0 && q[0] < 160 && q[1] >= 0 && q[1] < 108) framed++; } }
  ok(seen / tot >= (cam.pan ? 0.98 : 0.85), `FB-7 camera ${cam.id} unobstructed (${Math.round((100 * seen) / tot)}%)`);
  if (c) ok(framed / tot >= 0.8, `FB-7 locked camera ${cam.id} frames its stretch (${Math.round((100 * framed) / tot)}%)`);
}
// FB-25: commercial breaks every few minutes, and the Paradise Sports desk now and then (cut away from for the lead
// pack's action, then back), never in the last ten laps
{ const brk = shots.filter((x) => x.cam === 'ad' && x.why === 'break'), dsk = shots.filter((x) => x.cam === 'desk'), lastTen = (show.r.finish.b - 10 * F.beatsPerLap()) * bs;
  ok(brk.length >= Math.floor((0.75 * raceSeg.dur) / TUNING.fastcar.breakEvery) - 2 && brk.every((x) => x.ads?.length === 3), `FB-25 a commercial break every few minutes (${brk.length})`);
  ok(dsk.length >= 3 && dsk.every((x) => x.t0 < lastTen), `FB-25 the desk now and then, not in the last ten laps (${dsk.length})`);
}
// FB-22: replays: a lead change or a crash shown again from a chase camera, marked, about five seconds
{ const reps = shots.filter((x) => x.from != null);
  ok((reps.length > 0 || show.r.events.filter((e) => e.kind === 'lead' || e.kind === 'crash').length < 2) && reps.every((x, k) => ['chase', 'side'].includes(x.cam) && x.from < x.t0 && x.t1 - x.t0 < 5.7 && (x.t1 - x.t0 > 4.3 || shots[shots.indexOf(x) + 1]?.why === 'crash')), 'FB-22 replays, from a chase camera, about five seconds (unless a crash cuts in)');
  ok(reps.every((x) => show.r.events.some((e) => (e.kind === 'lead' || e.kind === 'crash') && e.b * bs >= x.from && e.b * bs <= x.from + 5)), 'FB-22 each replay shows a lead change or a crash'); }
// FB-23: pit stops near the front on the pit lane's camera
{ const pits = show.r.events.filter((e) => e.kind === 'pit' && BC.orderAt(show.r, e.b).indexOf(e.car) < 4);
  ok(pits.length === 0 || shots.some((x) => x.cam === 'pits'), 'FB-23 stops near the front are shown from the pit lane'); }
const cams = new Set(shots.map((x) => x.cam)); ok([...cams].filter((c) => K.CAMERAS.some((x) => x.id === c)).length >= 4, 'FB-7 static cameras round the track');
ok(cams.has('chase') && cams.has('side'), 'FB-8 chase cameras, behind and alongside');
withRules({ crashBase: 0.0005 }, () => { let m = null, sh = null; for (let sd = 1234; sd < 1260 && !sh?.r.wrecks.some((w) => w.clear > 0); sd++) { m = F.script(sd); sh = BC.raceShow(m); }
  ok(sh.shots.some((x) => x.why === 'crash'), 'FB-10 a crash is cut to');
  const w = sh.r.wrecks.find((x) => x.clear > 0), cr = sh.shots.find((x) => x.why === 'crash' && x.car === w.car) || sh.shots.find((x) => x.why === 'crash'), after = sh.shots.filter((x) => x.t0 >= cr.t0 && x.t0 < w.clear * bs + 3);
  ok(after.some((x) => x.why === 'replay') && after.some((x) => x.cam === 'wreck' && x.why === 'ok'), 'FB-24 a crash: its replay, then the driver out and all right');
  ok(after.some((x) => x.cam === 'wreck' && x.t0 <= w.clear * bs && x.t1 >= w.clear * bs - 1), 'FB-24 the wreck seen towed away as the field comes round');
  ok(!sh.shots.some((x) => x.cam === 'ad' && sh.r.C[Math.round(x.t0 / bs)]), 'FB-24 no commercial break while the caution is out: the field is followed');
  ok(sh.shots.some((x) => ['pass', 'lead', 'merge', 'challenge'].includes(x.why)), 'FB-10 action is cut to'); });
const fill = (c) => t(c.key, { car: '7 REDLINE', car2: '12', cars: '3 & 18', turn: 'Turn 4', secs: '4.2S', n: 1 });
ok(show.calls.every((c) => !fill(c).startsWith('tv.') && !/[{}]/.test(fill(c))), 'FB-14 every call fills in');
ok(show.calls[0].key === 'tv.fc.green' && show.calls.some((c) => c.key === 'tv.fc.wins') && show.calls.some((c) => c.key === 'tv.fc.white'), 'FB-14 the green flag, the white flag, the winner');
ok(show.calls.every((c, i) => i === 0 || c.t - show.calls[i - 1].t >= BC.CALL_MIN - 1e-9 || c.pri > show.calls[i - 1].pri), 'FB-14 a call stays up a while unless the next is bigger');
withRules({ pace: 2 }, () => ok(Math.abs(BC.raceShow(ev.match).total * 2 - show.total) < 1e-6, 'pace plays it faster'));
const flagSeg = segs.find((x) => x.kind === 'flag'); ok(show.finale > raceSeg.t && show.finale < flagSeg.t, 'FB-21 a race settled while you were away picks up just before the flag');
ok(Array.isArray(ev.match.aggr) && ev.match.aggr.length === 24 && ev.match.aggr.every((a, i) => a === DRIVERS[ev.field[i].driver].aggr), 'FR-13 the race is run with each driver\'s own aggression');
// qualifying, before the bet: one car at a time, a commercial after every few, then the grid it set
const qs = BC.qualiShow(qb, ev.qseed), nq = qb.runOrder.length, qk = qs.segs.slice(0, qs.segs.findIndex((x) => x.kind === 'qfinal'));
const cars3 = qk.filter((x) => !['ad', 'qout', 'qin'].includes(x.kind));
ok(cars3.every((x, i) => x.kind === ['qintro', 'qlap', 'qdone'][i % 3] && x.who === qb.runOrder[Math.floor(i / 3)]), 'FQ-1 each driver in turn: to the line, a flying lap, the time');
ok(qk.filter((x) => x.kind === 'ad').length === Math.ceil(nq / BC.QUALI_BREAK) - 1 && qk.every((x, i) => x.kind !== 'ad' || qk[i - 1].kind === 'qout' && qk[i - 2].kind === 'qdone' && qk[i + 1].kind === 'qin' && (qk[i - 2].k + 1) % BC.QUALI_BREAK === 0), 'FQ-4 a commercial after every fourth driver, into it from the blimp and back');
{ const brk = show.shots.filter((x) => x.cam === 'ad'); ok(brk.length > 0 && brk.every((x) => { const k = show.shots.indexOf(x); return show.shots[k - 1].cam === 'blimp' && show.shots[k - 1].why === 'break' && (k === show.shots.length - 1 || x.t1 < show.shots[k].t1 + 1e-9 && (show.shots[k + 1].cam === 'blimp' && show.shots[k + 1].why === 'back' || show.shots[k + 1].why === 'crash')); }), 'FB-25 into every break from the blimp, back from it on the blimp'); }
ok(qk.filter((x) => x.kind === 'qlap').every((x) => Math.abs(x.dur / qk[1].dur - qb.times[x.who] / qb.times[qk[1].who]) < 1e-9), 'FQ-2 a lap takes its time');
ok(qs.segs[qk.length].kind === 'qfinal' && qs.total === Infinity && BC.frame(qs, qs.loopFrom + qs.loopLen * 3.5).seg.kind !== undefined, 'FQ-3 then the grid, round and round');
const st = BC.standings(qb, 5); ok(st.run.length === 5 && st.waiting.length === 19 && st.run.every((d, i) => i === 0 || qb.times[st.run[i - 1]] <= qb.times[d]), 'FQ-3 those who have run, quickest first');
ok(qk.every((x) => x.done === (x.kind === 'qintro' || x.kind === 'qlap' ? x.k : x.k + 1)) && BC.qualiDone(BC.qualiPlan(qb), qs.loopFrom + 1) === nq && BC.qualiDone(BC.qualiPlan(qb), 0) === 0, 'FQ-7 how far the session has got, by its clock');
{ const lap = qs.laps[qb.runOrder[0]], v = []; for (let b = lap.B0; b < lap.B1; b++) v.push(lap.r.D[b + 1] - lap.r.D[b]); ok(lap.B1 > lap.B0 && v.reduce((a, b) => a + b, 0) / v.length > 0.85 * T.topSpeed * 0.9, 'FQ-1 the flying lap at full speed, from a running start'); }
{ const ev2 = { sport: 'fastcar', qseed: ev.qseed, track: ev.track, showAt: 0 }, all = R.qualiStanding({ ...ev2, showAt: undefined }), mid = R.qualiStanding(ev2, qs.segs.find((x) => x.kind === 'qdone' && x.k === 4).t * 1000 + 500), end = R.qualiStanding({ ...ev2, bet: {} });
  ok(all.done === 0 && all.places.size === 0, 'FQ-7 before the set has shown it, nobody has a place');
  ok(mid.done === 5 && mid.places.size === 5 && [...mid.places.values()].map((x) => x.place).sort((a, b) => a - b).join() === '1,2,3,4,5', 'FQ-7 part way: those who have run, ranked');
  ok(end.done === nq && end.places.size === nq, 'FQ-7 with a ticket on, the whole grid'); }
// every picture draws (TV-6's six tones are a Lab check, docs/TESTING.md TS-11)
const scr = screen(160, 120), fc = fastcarChannel(show, ev.field.map((x) => x.driver)), qc = qualiChannel(qs);
ok(fc.finale === show.finale, 'FB-21 the channel knows where to pick up');
let bad = 0; const look = () => {}; // (drawing is the check: a frame that throws fails the file)
for (let k = 0; k <= 40; k++) { fc.draw(scr, (show.total * k) / 40); look(); }
for (const g of segs.filter((x) => ['blimp', 'tour', 'blimpOut'].includes(x.kind))) for (let u = 0.02; u < 1; u += 0.07) { fc.draw(scr, g.t + g.dur * u); look(); }
{ let prev = null, still = 0; for (let k = 0; k <= 12; k++) { const c = blimpCam(k / 12, { push: 1 }), at = JSON.stringify([c.at, c.blimp]); if (at === prev) still++; prev = at; } ok(still === 0, 'FB-30 the blimp moves all through its shot: the camera somewhere new at every step (no held frames)'); }
for (const x of qs.segs.filter((y) => y.kind === 'qlap' && y.k % 3 === 1).slice(0, 2)) { qc.draw(scr, x.t + x.dur * 0.5); look(); }
for (const x of qs.segs.slice(0, 12).concat(qs.segs.slice(qk.length, qk.length + 2))) { qc.draw(scr, x.t + x.dur / 2); look(); }
for (const tq of [5, 40, 150]) { scr.fill(3); qc.overlay(scr, tq); look(); }
{ const cs = counting(screen(160, 120)); qc.overlay(cs.s, qs.loopFrom + 30); ok(cs.calls() === 0, 'FQ-4 once every driver has run, nothing live is drawn over the replays (no drawing call at all)'); }

// ---------- the circuit: five tracks, each a different shape ----------
ok(K.CIRCUIT.length === 5 && new Set(K.TRACKS.map((x) => x.id)).size === 5, 'FT-5 five tracks in the circuit');
const shapes = new Set(); let deskCuts = 0; const cutAway = (sh) => sh.filter((x, k) => k > 0 && sh[k - 1].cam === 'desk' && ['pass', 'lead', 'crash', 'pit', 'challenge', 'battle'].includes(x.why) && sh.slice(k + 1, k + 4).some((y) => y.cam === 'desk')).length;
for (const id of K.CIRCUIT) {
  K.useTrack(id); const S2 = K.SECTIONS, tag2 = `(${id})`;
  ok(near(S2.reduce((a, x) => a + x.len, 0), K.LAP) && S2.at(-1).to === K.LAP, `FT-1 the sections add up to 100 ${tag2}`);
  for (const x of S2.filter((q) => q.kind !== 'straight')) ok(x.lanes.length === x.width && K.laneLength(x, Math.ceil(x.width / 2)) === x.len && x.lanes.every((v, k) => k === 0 || v >= x.lanes[k - 1]), `FT-1 ${x.id}: lanes inside to outside, the middle one its share ${tag2}`);
  ok(S2[0].kind === 'straight' && S2.at(-1).kind === 'straight' && S2.at(-1).len >= 12 && S2.at(-1).width === 7, `FT-5 a straight from the line and one at least 12 long onto it, for the grid ${tag2}`);
  ok(S2.every((x) => x.width === 5 || x.width === 7), `FT-3 five or seven lanes everywhere ${tag2}`);
  const ps = K.sectionAt(K.PIT.from); ok(near(K.PIT.to - K.PIT.from, K.PIT_LEN) && ps.kind === 'straight' && ps.width === 7 && K.sectionAt(K.PIT.to + K.PIT_ROAD_OUT - 0.01) === ps && K.PIT.from - ps.from >= K.PIT_ROAD, `FT-4 the pit lane beside a full-width straight, its eight boxes long ${tag2}`);
  const C = K.CENTRE, n2 = C.length; ok(Math.hypot(C.at(-1).x - C[0].x, C.at(-1).z - C[0].z) < 0.5 && Object.values(K.STRETCH).every((v) => v > 0.75 && v < 1.9), `FT-1 the drawn track closes, its straights stretched only a little ${tag2}`);
  let close = Infinity; for (let i = 0; i < n2; i += 4) for (let j = i + 4; j < n2; j += 4) if (Math.min(j - i, n2 - j + i) / 8 >= 9) close = Math.min(close, Math.hypot(C[i].x - C[j].x, C[i].z - C[j].z)); ok(close > 5, `FT-5 the road never runs into itself (${close.toFixed(1)}) ${tag2}`);
  shapes.add(S2.map((x) => `${x.kind[0]}${x.dir?.[0] || ''}${x.width}`).join());
  // a race on it: to the flag, every car stopping at least three times, nobody in a closed lane, crashes rare
  const rr = F.simulate(9000 + id.length, { track: id }); K.useTrack(id); const out2 = new Set(rr.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars));
  ok(rr.track === id && rr.finish && rr.finish.order.length === 24, `FR-3 a race runs to the flag ${tag2}`);
  ok(rr.stops.every((x, i) => out2.has(i) || x >= 3), `FP-5 every car stops at least three times ${tag2}`);
  let shut = 0; for (let b = 0; b <= rr.finish.b; b += 2) for (let i = 0; i < 24; i++) if (rr.S[b * 24 + i] === F.RUN && rr.L[b * 24 + i] > K.sectionAt(rr.D[b * 24 + i]).width) shut++;
  ok(shut < 40, `FC-2 cars keep out of closed lanes (${shut}) ${tag2}`); ok(rr.crashes <= 6, `FC-4 crashes stay uncommon (${rr.crashes}) ${tag2}`);
  // its cameras: each sees its stretch, the locked ones framing it; the director mostly on them
  for (const cam of K.CAMERAS) { if (cam.id === 'pits') continue;
    const at2 = camAt(cam), [a, b] = cam.cover, len = K.wrap(b - a) || 100, c = cam.pan ? null : lockedCam(cam.id); let seen = 0, framed = 0, tot = 0;
    for (let k = 0; k <= len; k += 0.5) { const p = a + k, w = K.sectionAt(p).width; for (const l of [2, Math.ceil(w / 2), w - 1]) { const pt = wp(p, K.laneLat(l), 0.05); tot++; if (sightClear(at2, pt)) seen++; const q = c && onScreen(c, pt); if (q && q[0] >= 0 && q[0] < 160 && q[1] >= 0 && q[1] < 108) framed++; } }
    ok(!camInside(at2, 0.2), `FB-7 camera ${cam.id} stands clear of the stands and buildings ${tag2}`);
    ok(seen / tot >= 0.85 && (!c || framed / tot >= 0.8), `FB-7 camera ${cam.id} sees and frames its stretch (${Math.round((100 * seen) / tot)}%, ${Math.round((100 * framed) / tot)}%) ${tag2}`);
  }
  { let cov = 0; for (let p = 0; p < K.LAP; p += 0.5) if (K.CAMERAS.some((cm) => cm.id !== 'pits' && K.camCovers(cm, p))) cov++; ok(cov === K.LAP * 2, `FB-7 the cameras cover the whole lap ${tag2}`); }
  // the cameras that go where the car is (the wreck's crane, the track guide's) never stand inside the stands, the
  // bridge or the skybridge, and the guide sees its section
  { let bad = 0; for (let p = 0; p < K.LAP; p += 0.5) if (camInside(wreckCam({ p, lane: 4 }).at)) bad++; ok(bad === 0, `FB-7 the wreck's crane never stands in anything (${bad}) ${tag2}`);
    for (const x of K.SECTIONS) { let seen = 0, n = 0; for (const u of [0, 0.5, 1]) { const c = sectionCam(x, u); ok(!camInside(c.at), `FB-30 the guide's camera on ${x.id} stands clear ${tag2}`); for (let k = 0; k <= 8; k++) { n++; if (sightClear(c.at, wp(x.from + (x.len * k) / 8, 0, 0.1))) seen++; } } ok(seen / n >= 0.75, `FB-30 the guide sees ${x.id} (${Math.round((100 * seen) / n)}%) ${tag2}`); } }
  const sh2 = BC.raceShow({ simSeed: 9000 + id.length, track: id, favour: null, immune: [], aggr: null }); let st2 = 0, all3 = 0; for (const x of sh2.shots) { if (x.cam === 'ad') continue; all3 += x.t1 - x.t0; if (K.CAMERAS.some((c) => c.id === x.cam)) st2 += x.t1 - x.t0; }
  deskCuts += cutAway(sh2.shots);
  ok(sh2.track === id && st2 / all3 > 0.7, `FB-9 mostly static cameras (${Math.round((100 * st2) / all3)}%) ${tag2}`);
  const ch2 = fastcarChannel(sh2, [...Array(24).keys()]); let threw2 = null; for (let k = 0; k <= 8; k++) { try { ch2.draw(scr, (sh2.total * k) / 8); } catch (e) { threw2 ||= e.message; } }
  ok(!threw2, `FB-9 its pictures draw ${tag2}${threw2 ? ` (${threw2})` : ''}`);
  ok(K.SECTIONS.every((x) => !t(`tv.fc.turn.${id}.${x.id}`).startsWith('tv.')) && !t(`tv.fc.track.${id}`).startsWith('tv.'), `FB-14 every part of it has a name for the calls ${tag2}`);
}
ok(shapes.size === 5 && K.TRACKS.some((x) => x.sections.filter((q) => q.dir === 'left').reduce((a, q) => a + q.turn, 0) > x.sections.filter((q) => q.dir === 'right').reduce((a, q) => a + q.turn, 0)), 'FT-5 five different shapes, one of them run anticlockwise');
ok(deskCuts + cutAway(shots) > 0, `FB-25 the desk cuts away for the action, then back (${deskCuts})`);
K.useTrack('paradise');
// on the Book: FastCar at the Paradise 100, the circuit's track named on the event and its race run there
{ const e2 = R.bookEvent(run, 'fastcar'); ok(K.CIRCUIT.includes(e2.track) && R.eventName(e2, { name: 'FastCar' }) === t('tv.fc.event', { track: t(`tv.fc.track.${e2.track}`) }) && R.fastcarQuali(e2).track === e2.track, 'FT-5 a Book event names its track, and qualifies there');
  ok(t('tv.fc.event', { track: t('tv.fc.track.paradise') }) === 'FastCar at the Paradise 100', 'FastCar at the Paradise 100'); }
ok(ev.match.track === ev.track && BC.raceShow(ev.match).track === ev.track, 'FT-5 the race is run on the event\'s track');

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, FastCar: the circuit\'s tracks, race rules, pits, crashes, cautions, the seed, bets, drivers, qualifying and the broadcast');
