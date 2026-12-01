// Fastcar 500's road course (docs/FASTCAR.md, Stage 4). Pure data and geometry, no DOM.
//
// The rules: a lap is 100 increments down the middle lane. The road is up to 7 lanes wide, lane 1 on the right-hand
// edge. In a corner each lane has its own length in cells (a hard corner at full width: 3 on the inside to 10 on the
// outside); a car crossing a corner's cells moves through the corner's share of the lap in proportion, so the inside
// lane is quicker. Narrow sections close lanes 6–7 (the left side).
//
// The drawing: the centreline laid out in the world (x, z) from each section's length and turn. The rule lengths are
// kept exactly; two straights are stretched a little in the drawing only, so the loop closes (worked out on load).

export const LAP = 100, LANES = 7, MID_LANE = 4;
// world units across one lane, and the drawn car's size (a car is about an increment long)
export const LANE_W = 0.55;
// kind: 'straight' | 'hard' | 'soft'; dir: 'right' | 'left' (corners); turn: degrees turned (drawing only);
// lanes: each lane's length in cells, inside → outside (corners)
const RAW = [
  { id: 'front', len: 12, kind: 'straight', width: 7 },
  { id: 't1', len: 7, kind: 'hard', dir: 'right', width: 7, lanes: [3, 4, 5, 7, 8, 9, 10], turn: 120 },
  { id: 'chute', len: 6, kind: 'straight', width: 7 },
  { id: 't2', len: 8, kind: 'soft', dir: 'left', width: 5, lanes: [6, 7, 8, 9, 10], turn: 20 },
  { id: 'neck', len: 8, kind: 'straight', width: 5 },
  { id: 't3', len: 6, kind: 'hard', dir: 'right', width: 5, lanes: [3, 4, 6, 7, 8], turn: 140 },
  { id: 'back', len: 20, kind: 'straight', width: 7 },
  { id: 't4', len: 7, kind: 'hard', dir: 'left', width: 5, lanes: [3, 5, 7, 8, 10], turn: 60 },
  { id: 'short', len: 4, kind: 'straight', width: 5 },
  { id: 'carousel', len: 10, kind: 'soft', dir: 'right', width: 7, lanes: [8, 9, 9, 10, 11, 11, 12], turn: 180 },
  { id: 'home', len: 12, kind: 'straight', width: 7 },
];
export const SECTIONS = (() => { let at = 0; return RAW.map((s, i) => { const o = { ...s, i, from: at, to: at + s.len, turn: s.turn || 0 }; at += s.len; return o; }); })();
// the pit lane: beside the back straight, on the left (lane 7's side), covering 5 increments of it
export const PIT = { from: 55, to: 60, side: 'left' };
export const START = 0; // the start/finish line

export const wrap = (p) => ((p % LAP) + LAP) % LAP;
// (looked up by eighths of an increment: the races ask this thousands of times a beat)
const RES = 8, SEC_AT = Array.from({ length: LAP * RES }, (_, k) => SECTIONS.find((s) => k / RES >= s.from && k / RES < s.to) || SECTIONS[SECTIONS.length - 1]);
export const sectionAt = (p) => SEC_AT[Math.floor(wrap(p) * RES) % (LAP * RES)];
// how far ahead b is of a round the lap (0 … 100)
export const ahead = (a, b) => wrap(b - a);
// whether a lane is open at a place (narrow sections keep lanes 1 … width)
export const laneOpen = (sec, lane) => lane >= 1 && lane <= sec.width;
// a lane's length in cells through a section (a straight: its length in every lane)
export function laneLength(sec, lane) {
  if (!laneOpen(sec, lane)) return null;
  if (sec.kind === 'straight') return sec.len;
  const k = sec.dir === 'right' ? lane - 1 : sec.width - lane; // (0: the inside)
  return sec.lanes[k];
}
// the inside lane of a corner, and which way is "inside" in lane numbers (−1: towards lane 1, the right)
export const insideOf = (sec) => (sec.dir === 'left' ? sec.width : 1);
export const inwardStep = (sec) => (sec.dir === 'left' ? 1 : -1);
// the next corner at or after a place, and how far to it (0 inside it)
const CORNER_AT = Array.from({ length: LAP * RES }, (_, k) => {
  const q = k / RES, here = SEC_AT[k];
  for (let j = 0; j < SECTIONS.length * 2; j++) { const s = SECTIONS[(here.i + j) % SECTIONS.length]; if (s.kind !== 'straight') return { sec: s, j }; }
  return null;
});
export function nextCorner(p) { const q = wrap(p), c = CORNER_AT[Math.floor(q * RES) % (LAP * RES)]; return { sec: c.sec, dist: c.j === 0 ? 0 : ahead(q, c.sec.from) }; }
// the narrowest the road gets between here and `look` increments on
const WA = new Map();
export function widthAhead(p, look) {
  let tab = WA.get(look);
  if (!tab) { tab = Uint8Array.from({ length: LAP * RES }, (_, k) => { let w = LANES; for (let d = 0; d <= look; d += 0.5) w = Math.min(w, SEC_AT[Math.floor(wrap(k / RES + d) * RES) % (LAP * RES)].width); return w; }); WA.set(look, tab); }
  return tab[Math.floor(wrap(p) * RES) % (LAP * RES)];
}

// Moving a car: `pts` move points (cells) in `lane` from progress p → the progress after, crossing sections as it goes
// (each cell in a section is that section's length over the lane's length). A closed lane counts as the nearest open
// one (the car is squeezing in).
export function advance(p, lane, pts) {
  let q = p, left = pts;
  for (let guard = 0; left > 1e-9 && guard < 40; guard++) {
    const sec = sectionAt(q), ln = Math.min(lane, sec.width), cells = laneLength(sec, ln), per = sec.len / cells;
    const room = (sec.to - wrap(q)) / per; // cells to the end of the section (at this q)
    const go = Math.min(left, room > 1e-9 ? room : left);
    q += go * per; left -= go;
    if (room <= 1e-9) q += 1e-6;
  }
  return q;
}

// ---------- the drawing ----------
// The centreline sampled every 1/8 increment: { x, z, h } (h: heading in radians, x along cos h, z along sin h; a
// right turn lowers h). `stretch`: world units per increment, per section (1 but for the two straights that close it).
const STEP = 8, CLOSE = ['front', 'back'];
function walk(stretch) {
  const pts = []; let x = 0, z = 0, h = 0; const heads = [];
  for (const s of SECTIONS) {
    const turn = (s.dir === 'left' ? -1 : 1) * s.turn; // (a right turn lowers the heading)
    heads.push(h - (turn * Math.PI) / 360);
    const n = s.len * STEP, L = (s.len * (stretch[s.id] || 1)) / n, dh = (-(turn * Math.PI) / 180) / n;
    for (let i = 0; i < n; i++) { pts.push({ x, z, h: h + dh / 2 }); h += dh / 2; x += Math.cos(h) * L; z += Math.sin(h) * L; h += dh / 2; }
  }
  return { pts, x, z, heads };
}
const solved = (() => {
  const w = walk({}), [A, B] = CLOSE.map((id) => SECTIONS.findIndex((s) => s.id === id));
  const ua = [Math.cos(w.heads[A]), Math.sin(w.heads[A])], ub = [Math.cos(w.heads[B]), Math.sin(w.heads[B])], det = ua[0] * ub[1] - ua[1] * ub[0];
  const da = (-w.x * ub[1] + w.z * ub[0]) / det, db = (-ua[0] * w.z + ua[1] * w.x) / det;
  return walk({ [CLOSE[0]]: 1 + da / SECTIONS[A].len, [CLOSE[1]]: 1 + db / SECTIONS[B].len });
})();
export const CENTRE = solved.pts;
// the centreline at progress p, moved `lat` world units to the right of travel: { x, z, h }
export function at(p, lat = 0) {
  const f = wrap(p) * STEP, i = Math.floor(f), k = f - i, a = CENTRE[i % CENTRE.length], b = CENTRE[(i + 1) % CENTRE.length];
  let dh = b.h - a.h; if (dh > Math.PI) dh -= 2 * Math.PI; if (dh < -Math.PI) dh += 2 * Math.PI;
  const h = a.h + dh * k, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
  return { x: x + Math.sin(h) * lat, z: z - Math.cos(h) * lat, h };
}
// a lane's lateral offset from the centreline, in world units (lane 1 on the right); fractional lanes for cars
// moving between them
export const laneLat = (lane) => (MID_LANE - lane) * LANE_W;
// the road's edges at p: [right, left] lateral offsets
export const edges = (p) => { const s = sectionAt(p); return [laneLat(1) + LANE_W / 2, laneLat(s.width) - LANE_W / 2]; };
export const BOUNDS = (() => { const xs = CENTRE.map((c) => c.x), zs = CENTRE.map((c) => c.z); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; })();

// ---------- the cameras ----------
// Static cameras round the track (FB-7): where they stand (progress, side: +1 right of the road, −1 left, how far
// off it and how high) and the stretch of track they cover. Locked on their stretch, but the turning ones (pan: true),
// which follow the car.
export const CAMERAS = [
  { id: 'line', p: 6, side: 1, off: 6, y: 5, cover: [92, 8] }, // high over the start line from the infield, the main grandstand behind the cars
  { id: 'turn1', p: 21, side: 1, off: 2.5, y: 1.6, cover: [8, 24], pan: true }, // on Turn 1, turning: the cars coming at it, then away
  { id: 'chute', p: 24, side: 1, off: 1.4, y: 0.6, cover: [19.5, 31], pan: true }, // low on the wall at the chute, turning with the cars
  { id: 'sweeper', p: 36, side: 1, off: 4, y: 3.5, cover: [24, 35] }, // outside the Turn 2 sweeper, the cars curling towards it into the Neck
  { id: 'neck', p: 44, side: -1, off: 2, y: 0.8, cover: [35, 42] }, // low, at the end of the Neck, the cars coming down it at the camera
  { id: 'hairpin', p: 44, side: 1, off: 4, y: 6, cover: [40, 50] }, // high over the hairpin, from inside it
  { id: 'back', p: 60, side: 1, off: 10, y: 8, cover: [47, 62] }, // wide and high on the back straight
  { id: 'bridge', p: 64, side: 0, off: 0, y: 1.9, cover: [54, 63] }, // on the bridge, looking back down the back straight at the cars coming
  { id: 'pits', p: 61, side: -1, off: 2.6, y: 1.2, cover: [52, 64] }, // in the pit lane
  { id: 'turn4', p: 78, side: -1, off: 2.13, y: 3, cover: [63, 77] }, // inside Turn 4, from the short straight, the cars swinging round it
  { id: 'carousel', p: 83, side: 1, off: 5, y: 3.5, cover: [77, 88] }, // in the infield at the Carousel
  { id: 'exit', p: 102, side: 1, off: 1, y: 0.8, cover: [87, 99] }, // low by the line, looking back up the home straight at the Carousel's exit
];
// where a static camera stands, as [progress, lateral offset] (side 0: over the road, on the bridge)
export const camSpot = (cam) => { const [r, l] = edges(cam.p); return [cam.p, cam.side > 0 ? r + cam.off : cam.side < 0 ? l - cam.off : cam.off]; };
export const camCovers = (cam, p) => { const q = wrap(p), [a, b] = cam.cover; return a <= b ? q >= a && q < b : q >= a || q < b; };
