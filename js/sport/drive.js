// FastCar's driving: how a car moves on open road, as a car does (docs/FASTCAR.md, FR-15, FR-16). Pure maths, no DOM.
//
// A car has a speed (cells a beat), a place across the road (a lane number, fractional between lanes) and a heading
// against the road's own. Each beat is driven in small steps: the driver steers for the line it wants and sets its
// speed for what is coming; the tyres hold the car to its path only while its sideways load (speed² × how sharply its
// path bends) is within their grip. Round a corner the lanes are arcs of one turn, lane l of radius
// laneLength(l) / angle (Turn 1's inside: 3 cells round 120°, a radius of 1.4; its outside 10, 4.8). So:
//   - a car can go round a wide lane faster (√(grip × radius)) but further, and the inside shorter but slower;
//   - the quickest way round is the line that bends least: in from wide, across to the inside at the apex, and out
//     wide again (out-in-out). No bonus is given for it: it is the bend of the path the car drives;
//   - accelerating out of a corner, the car runs wide (its grip will not hold a tighter path at the higher speed);
//   - a car held off its line by traffic has to take a tighter path, and so go slower (or slide, scrubbing speed and
//     tyre, when it comes in too fast for the path it is left).
import { LAP, LANE_W, MID_LANE, sectionAt, laneLength, insideOf, inwardStep, widthAhead, wrap, SECTIONS, TRACK } from './track.js';

const RES = 8, STEPS = 8;
// how far past the middle of the outermost lane free to it a car may run (in lanes): short of the next car, a car being
// about six tenths of a lane wide: two cars side by side, each at its edge, still clear
const EDGE = 0.2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ang = (sec) => (sec.turn * Math.PI) / 180;
// lane l's radius round a corner (fractional lanes in between)
export function radius(sec, lf) {
  const l = clamp(lf, 1, sec.width), a = Math.floor(l), b = Math.min(sec.width, a + 1), k = l - a;
  return (laneLength(sec, a) * (1 - k) + laneLength(sec, b) * k) / ang(sec);
}
// across the road, in cells, leftwards (lane 1 is the right-hand edge): the lanes' spacing, the same everywhere (as
// the road is drawn), so a car's place across the road runs on smoothly from a straight into a corner
export const across = (sec, lf) => (lf - MID_LANE) * LANE_W;
const spacing = () => LANE_W;
// how far along the road (progress) a cell of path covers, in lane lf
const along = (sec, lf) => (sec.kind === 'straight' ? 1 : sec.len / (radius(sec, lf) * ang(sec)));
// the road's own turn at lane lf, per cell of path, leftwards (a right-hander turns right: negative)
const roadTurn = (sec, lf) => (sec.kind === 'straight' ? 0 : (sec.dir === 'left' ? 1 : -1) / radius(sec, lf));

// The line a driver wants with nobody about, by progress: out-in-out round each corner (`wide` lanes out from the
// inside going in and coming out, the inside lane at the apex, eased between); between corners, eased from the one
// line onto the next; smoothed, so it never jinks. Worked out once a track.
const LINES = new Map();
export function idealLine(wide, reach) {
  const key = `${TRACK.id}/${wide}/${reach}`; if (LINES.has(key)) return LINES.get(key);
  const N = LAP * RES, raw = new Float32Array(N), corners = SECTIONS.filter((s) => s.kind !== 'straight');
  const span = corners.map((c) => { const a = insideOf(c), h = c.len / 2 + reach; return { c, apex: c.from + c.len / 2, h, a, o: a - wide * inwardStep(c) }; });
  for (let k = 0; k < N; k++) {
    const p = k / RES; let wsum = 0, lsum = 0;
    for (const q of span) { const dp = Math.abs(((p - q.apex + LAP * 1.5) % LAP) - LAP / 2); if (dp >= q.h) continue; const f = dp / q.h, w = 1 - f; wsum += w; lsum += w * (q.a + (q.o - q.a) * (1 - Math.cos(Math.PI * f)) / 2); }
    if (wsum > 0) { raw[k] = lsum / wsum; continue; }
    // (between: from the last corner's way out to the next one's way in)
    let prev = null, next = null, gp = Infinity, gn = Infinity;
    for (const q of span) { const a = wrap(p - (q.apex + q.h)), b = wrap(q.apex - q.h - p); if (a < gp) { gp = a; prev = q; } if (b < gn) { gn = b; next = q; } }
    const f = gp / Math.max(1e-6, gp + gn); raw[k] = prev.o + (next.o - prev.o) * (1 - Math.cos(Math.PI * f)) / 2;
  }
  let line = raw;
  for (let pass = 0; pass < 3; pass++) { const nx = new Float32Array(N), W2 = RES; for (let k = 0; k < N; k++) { let t = 0; for (let j = -W2; j <= W2; j++) t += line[(k + j + N) % N]; nx[k] = t / (2 * W2 + 1); } line = nx; }
  for (let k = 0; k < N; k++) line[k] = clamp(line[k], 1, widthAhead(k / RES, 2));
  LINES.set(key, line); return line;
}
const lineAt = (line, p) => line[Math.floor(wrap(p) * RES) % (LAP * RES)];

// The fastest it can go now and still make every bend on the way it means to go (the next `look` increments): each
// stretch's limit is √(grip ÷ bend); it brakes no harder than `brake` a beat, so a bend coming up limits it now by
// √(limit² + 2 × brake × the distance to it).
function speedFor(car, plan, grip, brake, look) {
  let best = Infinity, dist = 0, prev = null, prev2 = null;
  for (let x = 0; x <= look; x += 0.5) {
    const p = car.p + x, sec = sectionAt(p), lf = plan(x), y = across(sec, lf), ds = 0.5 / along(sec, lf);
    if (prev && prev2) {
      const curve = Math.abs(roadTurn(sec, lf) + (y - 2 * prev.y + prev2.y) / (ds * ds));
      if (curve > 1e-4) best = Math.min(best, Math.sqrt(grip / curve + 2 * brake * dist));
    }
    prev2 = prev; prev = { y }; dist += ds;
  }
  return best;
}

// One beat of open road for a car { p, lf, head, v }: aiming for lane `want` (or its ideal line), never outside
// [lo, hi] (the lanes free to it), at most `top` (top speed and the tow). k: { grip, accel, brake, line, look }.
// → its new { p, lf, head, v }, and how much load (Σ load² × path) and scrub (speed lost sliding) it put through its tyres
export function drive(car, { lo, hi, top, grip, accel, brake, line, look = 14, ease = 3 }) {
  const p0 = car.p, l0 = car.lf;
  // the way it means to go: from where it is, easing onto its line over a few increments, inside the lanes it may use
  // (from where it is and the way it is pointing, curving onto its line over `ease` increments: a cubic that leaves
  // the car on its heading and arrives on the line along it)
  const X = ease, m0 = Math.tan(clamp(car.head, -1.2, 1.2)) / along(sectionAt(p0), l0) / LANE_W, l1 = lineAt(line, p0 + X), m1 = (lineAt(line, p0 + X + 0.25) - lineAt(line, p0 + X - 0.25)) / 0.5;
  const way = (x) => { if (x >= X) return clamp(lineAt(line, p0 + x), 1, sectionAt(p0 + x).width); const t = x / X, h = (2 * t - 3) * t * t + 1; return clamp(h * l0 + (t * t * t - 2 * t * t + t) * X * m0 + (1 - h) * l1 + (t * t * t - t * t) * X * m1, 1, sectionAt(p0 + x).width); };
  const plan = (x) => clamp(way(x), lo - EDGE, hi + EDGE); // (this beat, inside the lanes free to it)
  const want = Math.min(top, speedFor(car, way, grip, brake, look));
  let { p, lf, head, v } = car, load = 0, scrub = 0;
  // speed: on the power or the brakes (spread over the beat's steps)
  v = want >= v ? Math.min(want, v + accel) : Math.max(want, v - brake);
  const dt = 1 / STEPS;
  for (let s = 0; s < STEPS; s++) {
    const sec = sectionAt(p), ds = v * dt, la = Math.max(1.2, v * 0.9);
    // steer: for the point on its way la cells ahead
    const target = plan(clamp(p - p0 + la * along(sec, lf), 0, look)), err = across(sec, target) - across(sec, lf);
    const road = roadTurn(sec, lf), wantHead = Math.atan2(err, la);
    let bend = road * Math.cos(head) + (2 * (wantHead - head)) / la, limit = grip / Math.max(0.05, v * v);
    if (Math.abs(bend) > limit) bend = Math.sign(bend) * limit; // (the tyres hold no more: it runs wide of what it wanted)
    load += ((v * v * Math.abs(bend)) / grip) ** 2 * ds;
    head += (bend - road * Math.cos(head)) * ds;
    const dl = (Math.sin(head) * ds) / spacing(sec, lf);
    let nl = lf + dl;
    // the lanes free to it are its walls: a car squeezed there follows its lane, slower if its grip will not hold that
    if (nl < lo - EDGE || nl > hi + EDGE) {
      nl = clamp(nl, lo - EDGE, hi + EDGE); head = 0;
      const need = Math.abs(road); if (need * v * v > grip) { const v2 = Math.sqrt(grip / need); scrub += v - v2; v = v2; }
    }
    lf = clamp(nl, 1, sec.width + EDGE);
    p += Math.cos(head) * ds * along(sec, lf);
  }
  return { p, lf, head, v, load, scrub };
}
