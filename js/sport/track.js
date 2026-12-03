// FastCar's circuit: five tracks, raced in turn (docs/FASTCAR.md, Stage 4). Pure data and geometry, no DOM.
//
// The rules: a lap is 100 increments down the middle lane. The road is up to 7 lanes wide, lane 1 on the right-hand
// edge. In a corner each lane has its own length in cells (a hard corner at full width: 3 on the inside to 10 on the
// outside); a car crossing a corner's cells moves through the corner's share of the lap in proportion, so the inside
// lane is quicker. Narrow sections close lanes 6–7 (the left side).
//
// The drawing: the centreline laid out in the world (x, z) from each section's length and turn. The rule lengths are
// kept exactly; two straights are stretched a little in the drawing only, so the loop closes (worked out when a track
// is first put in use, useTrack()).

export const LAP = 100, LANES = 7, MID_LANE = 4;
// world units across one lane, and the drawn car's size (a car is about an increment long)
export const LANE_W = 0.55;
// The circuit: five tracks, a race at each in turn. Each one a loop of sections:
// kind: 'straight' | 'hard' | 'soft'; dir: 'right' | 'left' (corners); turn: degrees turned (drawing only);
// lanes: each lane's length in cells, inside → outside (corners; the middle lane is the section's length).
// Every track opens with a straight from the line and closes with one at least 12 long (the grid stands on it); its pit
// lane runs beside a full-width straight on the left (lane 7's side), 5 increments long. close: the two straights
// stretched in the drawing so the loop closes. Their scenery (stands, boards, the bridge) and cameras are with them.
const hard7 = [3, 4, 5, 7, 8, 9, 10], hard5 = (m) => [3, 4, m, m + 2, m + 3];
// (a straight; a corner: its turn in degrees and its lanes' lengths; a camera: where it stands, how far off the road
// and how high, the stretch it covers, and whether it turns)
const S = (id, len, width = 7) => ({ id, len, kind: 'straight', width }), C = (id, len, kind, dir, turn, lanes, width = 7) => ({ id, len, kind, dir, width, lanes, turn });
const cam = (id, p, side, off, y, from, to, pan = false) => ({ id, p, side, off, y, cover: [from, to], ...(pan ? { pan } : {}), ...(id === 'line' ? { line: true } : {}) }); // (line: it covers the line wherever that is)
// (the close ones, up looking down, all turning: `hi`, on a tower by the wall at the end of a stretch, looking back
// down on it and following the car in under itself; `gantry`, on a mast on the gantry over the line, high enough to see the road from wall to wall under it, watching the cars come up the straight
// and tipping down to follow them under it: every track has one, and the finish is seen from it)
const HI_OFF = 0.8, HI_Y = 2.6, hi = (id, p, side, from, to) => ({ ...cam(id, p, side, HI_OFF, HI_Y, from, to, true), close: true });
export const GANTRY_Y = 2.4, gantry = () => ({ ...cam('gantry', 0, 0, 0, GANTRY_Y, 91, 0.6, true), close: true, line: true });
// The grid: two columns of twelve behind the line (pole on the right, lane 3; lane 5 beside it), a row every GRID_GAP
// increments, pole's nose on the line. → where the car on grid slot k (0: pole) starts: [progress, lane]
export const GRID_GAP = 1.5, GRID_BACK = 0.5, GRID_ROWS = 12, HOME_MIN = 18, FRONT_MIN = 10;
export const gridSpot = (k) => [-(GRID_BACK + GRID_GAP * Math.floor(k / 2)), k % 2 ? 5 : 3];
// The pit lane: eight boxes down it, each shared by three teams (car i's: i mod 8), BOX_GAP apart, with room at
// each end; PIT_LEN long.
export const PIT_ROAD = 2.5, PIT_ROAD_OUT = 3.5, PIT_FAST = 8.05, PIT_BOX = 9.3; // (the road out longer than the road in: a car picks up speed down it and comes across the lanes)
export const BOXES = 8, BOX_GAP = 1.15, BOX_END = 0.55, PIT_LEN = BOX_END * 2 + BOX_GAP * (BOXES - 1);
// A track as laid out (in TRACKS) with its line moved forward so the whole grid stands on the straight to it (HOME_MIN
// long at least): grid.shift increments of the straight from the line become the end of the home straight, and
// grid.take: increments taken from other straights (where the line alone cannot move far enough) and added to it.
// grid.front: increments taken from other straights (or a long sweeper, made a little tighter) and added to the straight
// after the line, so the first corner is far enough on (FRONT_MIN, on every track) that nobody is turning or braking for
// it at the line.
// Everything placed by progress (stands, boards, the bridge, the cameras) stays where it stood in the world, moved to
// its new progress; things that belong to the line (line: true: the main grandstand, the cameras on it) move with it.
// The pit lane is given at its new place (from; PIT_LEN long).
function regrid(def) {
  const g = def.grid || {}, k = g.shift || 0, take = g.take || {}, fore = g.front || {}, secs = def.sections.map((x) => ({ ...x }));
  const olds = []; { let at = 0; for (const x of secs) { olds.push({ id: x.id, from: at, len: x.len }); at += x.len; } }
  const front = secs[0], home = secs.at(-1), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  front.len += sum(fore) - k; home.len += k + sum(take);
  // (a corner gives up length as a tighter bend: every lane of it shorter by as much)
  for (const [id, amt] of [...Object.entries(take), ...Object.entries(fore)]) { const x = secs.find((y) => y.id === id); x.len -= amt; if (x.lanes) x.lanes = x.lanes.map((l) => l - amt); }
  const news = []; { let at = 0; for (const x of secs) { news.push({ from: at, len: x.len }); at += x.len; } }
  const map = (p0) => {
    const turns = Math.floor(p0 / LAP), p = p0 - turns * LAP;
    if (p < k) return LAP - k + p + turns * LAP; // (the first of the old straight after the line: now the end of the straight to it)
    const j = olds.findIndex((o, i) => p >= o.from && (i === olds.length - 1 || p < olds[i + 1].from));
    const o = olds[j], nw = news[j], start = j === 0 ? k : 0, u = (p - o.from - start) / (o.len - start);
    return nw.from + u * (j === olds.length - 1 ? nw.len - k : nw.len) + turns * LAP;
  };
  const span = (a, b) => { const x = map(a), y = map(b); return [x, y < x - 1e-9 ? y + LAP : y]; };
  const cams = def.cameras.map((c) => { if (c.line) return c.id === 'line' ? { ...c, p: map(c.p) % LAP, cover: [c.cover[0], Math.max(c.cover[1], news[0].len + 1.5)] } : c; /* (the line's camera on down the straight after it, to the first corner) */ const [a, b] = span(c.cover[0], c.cover[1]); return { ...c, p: map(c.p) % LAP, cover: [a % LAP, b % LAP] }; }).filter((c) => c.id !== 'pits'); // (the line's own camera stands where it stood, still on the line)
  // (the pit lane on its straight, a little nearer the start of it than the end: more room to come back on)
  const ps = news[secs.findIndex((x) => x.id === def.pit.on)], from = Math.round((ps.from + PIT_ROAD + Math.max(0.6, (ps.len - PIT_LEN - PIT_ROAD - PIT_ROAD_OUT) * 0.3)) * 10) / 10, pit = { from, to: from + PIT_LEN };
  cams.push(cam('pits', pit.to + 1, -1, 2.6, 1.2, from - 3, pit.to + 3));
  const out = { ...def, sections: secs, pit, cameras: cams };
  if (def.stands) out.stands = def.stands.map((x) => { if (x.line) return x; const [a, b] = span(x.from, x.to); return { ...x, from: a, to: b }; });
  if (def.boards) out.boards = def.boards.map((x) => ({ ...x, p: map(x.p) % LAP }));
  if (def.bridge) out.bridge = { ...def.bridge, p: map(def.bridge.p) % LAP };
  return out;
}
export const LAYOUTS = [
  { // a road course, mostly right-handers, clockwise
    id: 'paradise', close: ['chute', 'home'], pit: { on: 'back' }, grid: { shift: 6, front: { back: 3, neck: 3 } },
    sections: [
      S('front', 12),
      C('t1', 7, 'hard', 'right', 120, hard7),
      S('chute', 6),
      C('t2', 8, 'soft', 'left', 20, [6, 7, 8, 9, 10], 5),
      S('neck', 8, 5),
      C('t3', 6, 'hard', 'right', 140, [3, 4, 6, 7, 8], 5),
      S('back', 20),
      C('t4', 7, 'hard', 'left', 60, [3, 5, 7, 8, 10], 5),
      S('short', 4, 5),
      C('carousel', 10, 'soft', 'right', 180, [8, 9, 9, 10, 11, 11, 12]),
      S('home', 12),
    ],
    stands: [{ from: 86, to: 112, side: -1, h: 2.2, deep: 2.6, roof: true, line: true }, { from: 12, to: 19, side: -1, h: 1.2, deep: 1.6 }, { from: 40, to: 48, side: -1, h: 1.4, deep: 1.8 }, { from: 66, to: 74, side: 1, h: 1.1, deep: 1.5 }, { from: 79, to: 87, side: -1, h: 1.3, deep: 1.6 }],
    boards: [{ p: 19.5, side: -1, ad: 0 }, { p: 27, side: 1, ad: 4 }, { p: 36, side: 1, ad: 1 }, { p: 49, side: 1, ad: 2 }, { p: 57, side: 1, ad: 3 }, { p: 82, side: -1, ad: 5 }, { p: 91, side: 1, ad: 6 }, { p: 8, side: 1, ad: 7 }, { p: 70, side: -1, ad: 8 }],
    bridge: { p: 64, ad: 10 },
    cameras: [
      cam('line', 12, 1, 3, 3.2, 92, 8), // over the start line from the infield, the main grandstand behind the cars
      cam('turn1', 21, 1, 2.5, 1.6, 8, 24, true), // on Turn 1, turning: the cars coming at it, then away
      cam('chute', 24, 1, 1.4, 0.6, 19.5, 31, true), // low on the wall at the chute, turning with the cars
      cam('sweeper', 36, 1, 4, 3.5, 24, 35), // outside the Turn 2 sweeper, the cars curling towards it into the Neck
      cam('neck', 44, -1, 0.8, 0.8, 35, 42), // low, at the end of the Neck, the cars coming down it at the camera
      cam('hairpin', 44, 1, 4, 6, 40, 50), // high over the hairpin, from inside it
      cam('back', 35, -1, 1.6, 2.4, 40.5, 54.5), // by the track out of the hairpin, up over the boards, the cars going away down the back straight
      cam('bridge', 64, 0, 0, 1.9, 54, 63), // on the bridge, looking back down the back straight at the cars coming
      cam('pits', 61, -1, 2.6, 1.2, 52, 64), // in the pit lane
      cam('turn4', 78, -1, 2.13, 3, 63, 77), // inside Turn 4, from the short straight, the cars swinging round it
      cam('carousel', 73.5, -1, 2.6, 0.45, 76.5, 92.5), // at track level outside the Carousel, the cars swinging round it
      cam('exit', 102, 1, 1, 0.8, 87, 99), // low by the line, looking back up the home straight at the Carousel's exit
      hi('t1top', 20, -1, 10.5, 20.5), hi('t4top', 75, 1, 64.5, 75.5), ({ ...hi('stand', 1, -1, 86, 1.5), line: true }), gantry(),
    ],
  },
  { // a tri-oval: three long sweeping right-handers, full width all the way round, flat out in the draft
    id: 'sunset', close: ['back', 'home'], pit: { on: 'back' }, grid: { shift: 4, front: { t1: 5, run: 1 } },
    sections: [
      S('front', 8),
      C('t1', 20, 'soft', 'right', 160, [17, 18, 19, 20, 21, 22, 23]),
      S('back', 24),
      C('t3', 19, 'soft', 'right', 140, [16, 17, 18, 19, 20, 21, 22]),
      S('run', 8),
      C('dogleg', 7, 'soft', 'right', 60, [6, 6, 7, 7, 8, 8, 9]),
      S('home', 14),
    ],
    cameras: [
      cam('line', 88, 1, 4, 3.2, 92, 8),
      cam('t1', 22.5, -1, 2.6, 0.45, 7.5, 20.5),
      cam('t12', 16.5, -1, 8, 4, 19.5, 28.5),
      cam('back', 23.5, -1, 1.2, 0.45, 27.5, 40.5),
      cam('back2', 56.5, -1, 1.5, 2.5, 39.5, 52.5),
      cam('t3', 47.5, -1, 1.8, 0.45, 51.5, 64.5),
      cam('t32', 59.5, -1, 6, 2.5, 63.5, 76.5),
      cam('dogleg', 71.5, -1, 1.2, 0.45, 75.5, 86.5),
      cam('home7', 81.5, -1, 6, 2.5, 85.5, 92.5),
      cam('pits', 42, -1, 2.6, 1.2, 33, 45),
      hi('t1top', 18.5, -1, 8, 19), hi('t3top', 62.5, -1, 52, 63), ({ ...hi('stand', 1, -1, 86, 1.5), line: true }), gantry(),
    ],
  },
  { // a street circuit: square corners round the blocks, narrow but for the harbour front and the start
    id: 'neon', close: ['harbour', 'avenue'], pit: { on: 'harbour' }, grid: { shift: 2, take: { harbour: 4 }, front: { avenue: 1, alley: 2, cross: 3 } },
    sections: [
      S('front', 6),
      C('t1', 5, 'hard', 'right', 90, hard5(5), 5),
      S('avenue', 12, 5),
      C('t2', 5, 'hard', 'right', 90, hard5(5), 5),
      S('harbour', 24),
      C('t3', 6, 'hard', 'right', 90, [3, 4, 5, 6, 7, 8, 9]),
      S('alley', 6, 5),
      C('t4', 5, 'hard', 'right', 90, hard5(5), 5),
      S('cross', 6, 5),
      C('t5', 5, 'hard', 'left', 90, hard5(5), 5),
      S('jog', 3, 5),
      C('t6', 5, 'hard', 'right', 90, hard5(5), 5),
      S('home', 12),
    ],
    cameras: [
      cam('line', 88, 1, 4, 3.2, 92, 8),
      cam('avenue', 23.5, -1, 1.8, 0.45, 7.5, 20.5),
      cam('t2', 15.5, -1, 8, 2.5, 19.5, 28.5),
      cam('harbour', 23.5, -1, 1.8, 0.45, 27.5, 40.5),
      cam('harbour2', 56.5, -1, 8, 3.5, 39.5, 52.5),
      cam('alley', 47.5, -1, 2.6, 0.45, 51.5, 64.5),
      cam('cross', 61.5, -1, 4, 3, 63.5, 75.5),
      cam('t6', 70.5, 1, 1.2, 0.45, 74.5, 92.5),
      cam('pits', 43, -1, 2.6, 1.2, 34, 46),
      hi('t2top', 30, -1, 19.5, 30.5), hi('t3top', 60, -1, 49.5, 60.5), ({ ...hi('stand', 1, -1, 86, 1.5), line: true }), gantry(),
    ],
  },
  { // anticlockwise round a lake: left-handers, a chicane, the esses
    id: 'lakeside', close: ['back', 'drop'], pit: { on: 'back' }, grid: { shift: 2, take: { drop: 2, shore: 2 }, front: { shore: 2, t2: 2, drop: 2 } },
    sections: [
      S('front', 6),
      C('t1', 7, 'hard', 'left', 80, hard7),
      S('lake', 3),
      C('c1', 4, 'hard', 'right', 50, [3, 3, 4, 5, 6], 5),
      C('c2', 4, 'hard', 'left', 55, [3, 3, 4, 5, 6], 5),
      S('shore', 7, 5),
      C('t2', 10, 'soft', 'left', 90, [8, 9, 9, 10, 11, 11, 12]),
      S('back', 17),
      C('t3', 6, 'hard', 'left', 95, [3, 4, 6, 7, 8], 5),
      S('drop', 11, 5),
      C('esses', 6, 'soft', 'right', 25, [5, 5, 6, 7, 7], 5),
      C('t4', 7, 'soft', 'left', 115, [5, 6, 6, 7, 8, 8, 9]),
      S('home', 12),
    ],
    cameras: [
      cam('line', 12, 1, 4, 2.4, 92, 8),
      cam('lake', 5.5, 1, 2.6, 0.45, 7.5, 20.5),
      cam('shore', 35.5, 1, 4, 2.5, 19.5, 31.5),
      cam('t2', 45.5, 1, 2.6, 0.45, 30.5, 41.5),
      cam('back', 36.5, 1, 2.5, 2.5, 40.5, 53.5),
      cam('t3', 68.5, 1, 1.6, 2, 52.5, 64.5),
      cam('drop', 78.5, -1, 8, 3.5, 63.5, 75.5),
      cam('t4', 83.5, 1, 4, 5, 74.5, 92.5),
      cam('pits', 53, -1, 2.6, 1.2, 44, 56),
      hi('t1top', 16, 1, 5.5, 16.5), hi('t3top', 65.5, 1, 55, 66), ({ ...hi('stand', 1, -1, 86, 1.5), line: true }), gantry(),
    ],
  },
  { // long straights through a canyon: a flat-out kink, a tight hairpin and a long sweeper back
    id: 'canyon', close: ['mesa', 'canyon'], pit: { on: 'canyon' }, grid: { shift: 5, front: { ridge: 2 } },
    sections: [
      S('front', 13),
      C('t1', 7, 'hard', 'right', 80, hard7),
      S('mesa', 8, 5),
      C('kink', 4, 'soft', 'left', 20, [3, 4, 4, 5, 5], 5),
      S('ridge', 7, 5),
      C('hairpin', 7, 'hard', 'right', 150, [3, 4, 7, 9, 11], 5),
      S('canyon', 28),
      C('sweeper', 8, 'soft', 'right', 180, [6, 7, 7, 8, 9, 9, 10]),
      C('t4', 5, 'hard', 'left', 30, [3, 4, 5, 6, 7], 5),
      S('home', 13),
    ],
    cameras: [
      cam('line', 12, 1, 3, 1.6, 92, 8),
      cam('t1', 3.5, 1, 1.8, 0.45, 7.5, 20.5),
      cam('mesa', 15.5, -1, 4, 2.5, 19.5, 32.5),
      cam('ridge', 27.5, 1, 1.2, 0.45, 31.5, 44.5),
      cam('canyon', 60.5, 1, 1.5, 2.5, 43.5, 56.5),
      cam('canyon2', 51.5, 1, 1.2, 0.45, 55.5, 68.5),
      cam('sweeper', 68.5, -1, 8, 5, 67.5, 80.5),
      cam('t4', 96.5, 1, 1.8, 0.45, 79.5, 92.5),
      cam('pits', 62, -1, 2.6, 1.2, 53, 65),
      hi('t1top', 23, -1, 12.5, 23.5), hi('hairpintop', 49, -1, 38.5, 49.5), ({ ...hi('stand', 1, -1, 86, 1.5), line: true }), gantry(),
    ],
  },
];
export const TRACKS = LAYOUTS.map(regrid);
export { regrid };
export const CIRCUIT = TRACKS.map((x) => x.id);
// the track in use (useTrack()): everything below reads it
export let TRACK, SECTIONS, PIT;
// The pit lane's road, beside the track on the left: a road in (PIT_ROAD increments before the pit lane, off lane 7)
// and a road out (as long, back onto lane 7), and in the pit lane two lanes, across the road as lane numbers past lane
// 7 (beyond the pit wall): the fast lane cars drive down, and the boxes beside it where they stop.
// car i's box (BOXES of them down the pit lane, each shared by three teams)
export const pitBox = (i) => PIT.from + BOX_END + (i % BOXES) * BOX_GAP;
export const wrap = (p) => ((p % LAP) + LAP) % LAP;
// (looked up by eighths of an increment: the races ask this thousands of times a beat)
const RES = 8; let SEC_AT, CORNER_AT, WA;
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
export function nextCorner(p) { const q = wrap(p), c = CORNER_AT[Math.floor(q * RES) % (LAP * RES)]; return { sec: c.sec, dist: c.j === 0 ? 0 : ahead(q, c.sec.from) }; }
// the narrowest the road gets between here and `look` increments on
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
const STEP = 8;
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
function solve(close) {
  const w = walk({}), [A, B] = close.map((id) => SECTIONS.findIndex((s) => s.id === id));
  const ua = [Math.cos(w.heads[A]), Math.sin(w.heads[A])], ub = [Math.cos(w.heads[B]), Math.sin(w.heads[B])], det = ua[0] * ub[1] - ua[1] * ub[0];
  const da = (-w.x * ub[1] + w.z * ub[0]) / det, db = (-ua[0] * w.z + ua[1] * w.x) / det, stretch = { [close[0]]: 1 + da / SECTIONS[A].len, [close[1]]: 1 + db / SECTIONS[B].len };
  return { ...walk(stretch), stretch };
}
export let CENTRE, BOUNDS, CAMERAS, STRETCH;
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

// ---------- the cameras ----------
// Static cameras round each track (FB-7, in TRACKS): where they stand (progress, side: +1 right of the road, −1 left,
// how far off it and how high) and the stretch of track they cover. Locked on their stretch, but the turning ones
// (pan: true), which follow the car.
// where a static camera stands, as [progress, lateral offset] (side 0: over the road, on the bridge)
export const camSpot = (cam) => { const [r, l] = edges(cam.p); return [cam.p, cam.side > 0 ? r + cam.off : cam.side < 0 ? l - cam.off : cam.off]; };
export const camCovers = (cam, p) => { const q = wrap(p), [a, b] = cam.cover; return a <= b ? q >= a && q < b : q >= a || q < b; };
// What a locked camera's one picture holds of its stretch: all of it but a little at each end, more at the end nearer
// the camera, where the cars come into the picture or leave it big and quick (held in, that end would take half the
// picture and leave the rest a thin band). camEnds(): the share of the stretch left out at its start and at its end;
// camFrames(): whether a car at p is in the picture (a turning camera: anywhere on its stretch).
export const FRAME_NEAR = 0.12, FRAME_FAR = 0.03;
export function camEnds(cam) {
  if (cam.ends) return cam.ends;
  const [a, b] = cam.cover, len = wrap(b - a) || LAP, [cp, lat] = camSpot(cam), me = at(cp, lat), d = (p) => { const q = at(p); return Math.hypot(q.x - me.x, q.z - me.z); }, da = d(a), db = d(a + len), dm = d(a + len / 2), mid = (FRAME_NEAR + FRAME_FAR) / 2;
  return (cam.ends = cam.pan ? [0, 0] : dm < Math.min(da, db) ? [mid, mid] : da < db ? [FRAME_NEAR, FRAME_FAR] : [FRAME_FAR, FRAME_NEAR]);
}
export const camFrames = (cam, p) => { const [a, b] = cam.cover, len = wrap(b - a) || LAP, e = camEnds(cam), k = wrap(p - a) / len; return camCovers(cam, p) && k >= e[0] && k <= 1 - e[1]; };

// A locked camera whose picture would end on the straight just before a corner (where the cars brake) takes in the
// corner's turn-in too: cars slowing for nothing they can be seen to turn into look wrong.
export const TURN_IN = 2.5;
function turnIn(cam) {
  if (cam.pan || cam.line || cam.id === 'pits') return cam;
  const [a, b] = cam.cover, len = wrap(b - a) || LAP, end = a + len * (1 - FRAME_NEAR), sec = sectionAt(end), nc = nextCorner(end); // (the most the picture leaves out at that end)
  if (sec.kind !== 'straight' || nc.dist >= 5) return cam;
  const to = a + (end - a + nc.dist + TURN_IN) / (1 - FRAME_NEAR);
  if (wrap(cam.p - b) < wrap(to - b) + 2) return cam; // (not where the camera stands itself: it looks back down the straight at the cars coming)
  return { ...cam, cover: [a, wrap(to)] };
}
// ---------- the circuit ----------
// Put a track in use (by id; the first one when it isn't known): the sections, the pit lane, the look-up tables, the
// drawing and the cameras. Cheap to call again with the track already in use.
const BUILT = new Map();
export function useTrack(id = CIRCUIT[0]) {
  const def = TRACKS.find((x) => x.id === id) || TRACKS[0];
  if (TRACK === def) return def;
  TRACK = def; PIT = { ...def.pit, side: 'left' };
  let got = BUILT.get(def.id);
  if (!got) {
    let at = 0; const secs = def.sections.map((x, i) => { const o = { ...x, i, from: at, to: at + x.len, turn: x.turn || 0 }; at += x.len; return o; });
    SECTIONS = secs;
    const sa = Array.from({ length: LAP * RES }, (_, k) => secs.find((x) => k / RES >= x.from && k / RES < x.to) || secs[secs.length - 1]);
    const ca = Array.from({ length: LAP * RES }, (_, k) => { const here = sa[k]; for (let j = 0; j < secs.length * 2; j++) { const x = secs[(here.i + j) % secs.length]; if (x.kind !== 'straight') return { sec: x, j }; } return null; });
    SEC_AT = sa; CORNER_AT = ca;
    const solved = solve(def.close), pts = solved.pts, xs = pts.map((c) => c.x), zs = pts.map((c) => c.z);
    got = { secs, sa, ca, wa: new Map(), centre: pts, stretch: solved.stretch, bounds: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, cameras: (def.cameras || []).map(turnIn) };
    BUILT.set(def.id, got);
  }
  SECTIONS = got.secs; SEC_AT = got.sa; CORNER_AT = got.ca; WA = got.wa; CENTRE = got.centre; BOUNDS = got.bounds; CAMERAS = got.cameras; STRETCH = got.stretch;
  return def;
}
useTrack();
