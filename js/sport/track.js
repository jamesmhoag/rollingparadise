// FastCar's circuit: five tracks, raced in turn (docs/FASTCAR.md, Stage 4). Pure data and geometry, no DOM.
//
// The rules: a lap is 300 increments down the middle lane. The road is up to 7 lanes wide, lane 1 on the right-hand
// edge. In a corner each lane has its own length in cells (a hard corner at full width: 3 on the inside to 10 on the
// outside); a car crossing a corner's cells moves through the corner's share of the lap in proportion, so the inside
// lane is quicker. Narrow sections close lanes 6–7 (the left side).
//
// The drawing: the centreline laid out in the world (x, z) from each section's length and turn. The rule lengths are
// kept exactly; two straights are stretched a little in the drawing only, so the loop closes (worked out when a track
// is first put in use, useTrack()).

// LAP: the lap of the track in use, in increments (each track its own: useTrack()); REF_LAP the one a lap's screen time
// is set by (a longer lap takes longer, at the same speeds)
export let LAP = 300;
export const REF_LAP = 100, LANES = 7, MID_LANE = 4;
// world units across one lane, and the drawn car's size (a car is about an increment long)
export const LANE_W = 0.55;
// world units along the road for one increment (a car is about one long)
export const SCALE = 1;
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
export const GANTRY_Y = 2.4, gantry = () => ({ ...cam('gantry', 0, 0, 0, GANTRY_Y, -9, 0.6, true), close: true, line: true });
// (the grandstand's tower over the run to the line, and the line's camera across it)
const standCam = () => ({ ...hi('stand', 1, -1, -14, 1.5), line: true }), lineCam = (p, side, off, y) => cam('line', p, side, off, y, -8, 8); // (a cover from below 0: that far short of the line, the lap's own length known in regrid())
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
  const LAP = def.sections.reduce((t, x) => t + x.len, 0); // (this track's own lap)
  const stretchesOver = (spots) => { const len = (LAP - 16) / spots.length; return spots.map(([p, side, off, y], k) => cam(`s${k + 1}`, p, side, off, y, 7.5 + k * len, 8.5 + (k + 1) * len)); };
  def = { ...def, cameras: def.cameras.flatMap((c) => (c.stretches ? stretchesOver(c.stretches) : [c])).map((c) => (c.cover[0] < 0 || c.cover[1] < 0 ? { ...c, p: c.p < 0 ? c.p + LAP : c.p, cover: c.cover.map((v) => (v < 0 ? v + LAP : v)) } : c)) };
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
  const cams = def.cameras.map((c) => { if (c.line) return c.id === 'line' ? { ...c, p: map(c.p) % LAP, cover: [c.cover[0], Math.max(c.cover[1], Math.min(news[0].len + 1.5, 12))] } : c; /* (the line's camera on down the straight after it, to the first corner if that is near) */ const [a, b] = span(c.cover[0], c.cover[1]); return { ...c, p: map(c.p) % LAP, cover: [a % LAP, b % LAP] }; }).filter((c) => c.id !== 'pits'); // (the line's own camera stands where it stood, still on the line)
  // (the pit lane on its straight, a little nearer the start of it than the end: more room to come back on)
  const ps = news[secs.findIndex((x) => x.id === def.pit.on)], from = Math.round((ps.from + PIT_ROAD + Math.max(0.6, (ps.len - PIT_LEN - PIT_ROAD - PIT_ROAD_OUT) * 0.3)) * 10) / 10, pit = { from, to: from + PIT_LEN };
  cams.push(cam('pits', pit.to + 1, -1, 2.6, 1.2, from - 3, pit.to + 3));
  const out = { ...def, lap: LAP, sections: secs, pit, cameras: cams };
  if (def.stands) out.stands = def.stands.map((x) => { if (x.line) return x; const [a, b] = span(x.from, x.to); return { ...x, from: a, to: b }; });
  if (def.boards) out.boards = def.boards.map((x) => ({ ...x, p: map(x.p) % LAP }));
  if (def.bridge) out.bridge = { ...def.bridge, p: map(def.bridge.p) % LAP };
  return out;
}
// (corners' lanes, inside → outside, the middle lane the corner's share of the lap: hard at full width from 3 to its
// length and on, narrow ones, and soft ones closer together)
const hd7 = (n) => (n === 7 ? hard7 : [3, 3 + Math.round((n - 3) / 3), 3 + Math.round((2 * (n - 3)) / 3), n, n + 1, n + 2, n + 3]), hd5 = (n) => [3, Math.ceil((3 + n) / 2), n, n + 2, n + 3];
const sf7 = (n) => [n - 2, n - 1, n - 1, n, n + 1, n + 1, n + 2], sf5 = (n) => [n - 1, n - 1, n, n + 1, n + 1];
const R = 'right', L = 'left', hard = (id, n, dir, turn, w = 7) => C(id, n, 'hard', dir, turn, w === 7 ? hd7(n) : hd5(n), w), soft = (id, n, dir, turn, w = 7) => C(id, n, 'soft', dir, turn, w === 7 ? sf7(n) : sf5(n), w);
// (a locked camera on each stretch of the lap from 8 to LAP − 8, an increment over at each end, the stretches
// alike: where each stands as [progress, side, off, height])
const stretches = (spots) => ({ stretches: spots }); // (laid out over the lap in regrid())
export const LAYOUTS = [
  { // a road course round the resort, mostly right-handers, clockwise: Turn 1, the kink and the Esses, the Neck into the
    // hairpin, the lagoon and the Boulevard, the casino's jog, the back straight, the marina and the Carousel
    id: 'paradise', close: ['boulevard', 'dive'], pit: { on: 'back' },
    sections: [
      S('front', 26), hard('t1', 7, R, 120), S('chute', 18), soft('t2', 8, L, 16, 5), soft('es1', 7, R, 58, 5), S('link', 4, 5), soft('es2', 7, L, 32, 5), S('neck', 16, 5),
      hard('hairpin', 12, R, 145, 5), S('pool', 10, 5), hard('t4', 6, L, 68, 5), S('lagoon', 16), soft('t5', 12, R, 44), S('boulevard', 24), hard('t6', 7, R, 90),
      S('casino', 8, 5), hard('t7', 6, L, 46, 5), S('strip', 8, 5), hard('t8', 6, R, 62, 5), S('back', 22), soft('t9', 10, R, 32), S('marina', 6), soft('carousel', 20, R, 141), S('dive', 40), soft('bowl', 22, L, 170), S('home', 30),
    ],
    cameras: [
      stretches([[6, 1, 4.5, 0.8], [24.6, -1, 1.2, 2.5], [71.9, 1, 1.2, 1.6], [66.4, 1, 4.5, 7], [112.1, -1, 3, 2.5], [118.6, 1, 4.5, 7], [152.3, -1, 1.2, 0.8], [172.4, 1, 1.2, 2.5], [196.5, 1, 1.2, 7], [211.2, -1, 2, 7], [232.8, -1, 1.2, 0.45], [227.3, -1, 1.2, 7], [273, -1, 1.2, 1.6], [267.5, 1, 2, 5], [287.6, 1, 1.2, 0.45], [319.8, 1, 2, 7], [326.4, 1, 1.2, 0.45]]),
      lineCam(20, 1, 0.3, 2.6),
      hi('hairpintop', 106, 1, 91.5, 106),
      hi('carouseltop', 267, -1, 244.5, 267),
      hi('t1top', 34, -1, 24.5, 34),
      standCam(), gantry(),
    ],
  },
  { // the beach at sundown: a tri-oval, two long sweeping right-handers, a chicane on the back stretch, a kink on the
    // boardwalk run and the dogleg home; flat out in the draft
    id: 'sunset', close: ['back2', 'dive'], pit: { on: 'back2' },
    sections: [
      S('front', 26), soft('t1', 45, R, 183), S('back1', 25), hard('c1', 5, R, 56), hard('c2', 5, L, 37), S('back2', 30), soft('t3', 40, R, 146), S('run', 30),
      soft('kink', 8, L, 12), soft('dogleg', 20, R, 194), S('dive', 40), soft('bowl', 22, L, 170), S('home', 30),
    ],
    cameras: [
      stretches([[30.9, 1, 1.2, 0.45], [48.8, -1, 2, 3.5], [69.6, -1, 2, 1.6], [87.5, -1, 2, 7], [108.4, 1, 1.2, 1.6], [126.3, 1, 2, 5], [120.8, 1, 1.2, 0.8], [165, -1, 2, 7], [159.5, -1, 1.2, 0.8], [203.8, 1, 2, 7], [198.3, -1, 1.2, 0.45], [242.5, -1, 2, 7], [263.4, 1, 1.2, 0.45], [257.9, 1, 1.2, 7], [300.6, 1, 8, 1.6], [320, 1, 2, 7]]),
      lineCam(20, 1, 0.3, 2.6),
      hi('t1top', 72, -1, 43, 72), // (the last of the long sweeper only: from the end of it the start is across the plaza, too far and too low to see)
      hi('c1top', 102, -1, 94.5, 102),
      hi('c2top', 107, 1, 99.5, 107),
      standCam(), gantry(),
    ],
  },
  { // a street circuit: square corners round the blocks, narrow but for Harbour Drive and the start
    id: 'neon', close: ['side', 'jog'], pit: { on: 'harbour' },
    sections: [
      S('front', 24), hard('t1', 6, R, 90, 5), S('avenue', 22, 5), hard('t2', 6, L, 90, 5), S('block', 14, 5), hard('t3', 6, R, 90, 5), S('side', 36, 5), hard('t4', 6, R, 90),
      S('harbour', 34), hard('t5', 6, R, 90, 5), S('alley', 30, 5), hard('t6', 6, L, 90, 5), S('jog', 40, 5), hard('t7', 6, R, 90, 5), S('cross', 18, 5), hard('t8', 6, R, 90, 5),
      S('mall', 10, 5), hard('t9', 6, L, 90, 5), S('market', 10, 5), hard('t10', 6, R, 90, 5), S('home', 32),
    ],
    cameras: [
      stretches([[6, 1, 4.5, 1.6], [49.3, 1, 1.2, 7], [43.8, 1, 1.2, 1.6], [76.7, -1, 3, 7], [109.6, 1, 1.2, 0.45], [115.9, -1, 3, 7], [148.9, 1, 1.2, 0.45], [155.2, -1, 3, 7], [161.5, 1, 1.2, 0.45], [181.1, 1, 2, 2.5], [227.4, 1, 1.2, 0.45], [245.5, -1, 2, 5], [241.5, 1, 1.2, 0.8], [284.8, 1, 1.2, 7], [279.3, -1, 4.5, 1.6], [324, 1, 1.2, 5]]),
      lineCam(20, 1, 0.3, 2.6),
      hi('t1top', 31, 1, 22.5, 31),
      hi('t2top', 59, 1, 50.5, 59),
      hi('t3top', 79, 1, 70.5, 79),
      hi('t4top', 121, -1, 112.5, 121),
      standCam(), gantry(),
    ],
  },
  { // anticlockwise round the lake and over it: left-handers, the chicane, the bridge across the lake, the Esses
    id: 'lakeside', close: ['bridge', 'home'], pit: { on: 'back' }, lake: { on: 'bridge', r: 22 },
    sections: [
      S('front', 30), hard('t1', 7, L, 67), S('lake', 14), hard('c1', 5, R, 51, 5), hard('c2', 5, L, 68, 5), S('shore', 18, 5), soft('t2', 12, L, 61), S('bridge', 36),
      soft('t3', 10, L, 33), S('back', 26), hard('t4', 7, L, 84, 5), S('drop', 10, 5), soft('es1', 9, L, 66, 5), S('link', 14, 5), soft('es2', 16, R, 150, 5), S('link2', 12, 5), soft('es3', 9, L, 78, 5),
      S('woods', 20, 5), hard('t5', 6, R, 23, 5), soft('t6', 14, L, 127), S('home', 40),
    ],
    cameras: [
      stretches([[31.8, -1, 1.2, 0.45], [26.3, 1, 1.2, 7], [70.8, 1, 6, 7], [91.1, 1, 1.2, 3.5], [85.6, 1, 1.2, 0.45], [131.6, 1, 1.2, 3.5], [126.1, 1, 1.2, 0.45], [172.1, 1, 1.2, 7], [193.9, 1, 1.2, 1.6], [212.7, -1, 2, 3.5], [232.9, 1, 1.2, 2.5], [253.2, 1, 1.2, 3.5], [247.7, -1, 2, 0.8], [268, 1, 1.2, 2.5], [288.2, 1, 1.2, 0.45]]),
      lineCam(20, 1, 0.3, 2.6),
      hi('es2top', 220, 1, 201.5, 220),
      hi('t6top', 281, 1, 264.5, 281),
      hi('t4top', 171, 1, 161.5, 171),
      hi('es3top', 241, 1, 229.5, 241),
      standCam(), gantry(),
    ],
  },
  { // through a canyon, back and forth down its levels: Turns 1 and 2 down to the Canyon straight and its kinks, the
    // hairpin, the Gulch and its chicane, the long Sweeper, the Ledge, Turns 3 and 4 up onto the home straight
    id: 'canyon', close: ['mesa', 'ledge'], pit: { on: 'canyon2' },
    sections: [
      S('front', 30), hard('t1', 7, R, 90), S('mesa', 30, 5), hard('t2', 6, R, 90, 5), S('canyon1', 26), soft('k1', 6, L, 20), soft('k2', 6, R, 20), S('canyon2', 22),
      hard('hairpin', 15, R, 180, 5), S('gulch1', 16, 5), hard('ch1', 5, L, 45, 5), hard('ch2', 5, R, 45, 5), S('gulch2', 14, 5), soft('sweeper', 16, L, 180), S('ledge', 40, 5),
      hard('t3', 6, R, 90, 5), S('climb', 12, 5), hard('t4', 6, R, 90, 5), S('home', 32),
    ],
    cameras: [
      stretches([[31.8, 1, 1.2, 0.45], [26.3, -1, 1.2, 7], [45.1, 1, 1.2, 0.45], [91.1, 1, 1.2, 5], [112.9, -1, 1.2, 1.6], [131.7, 1, 1.2, 5], [153.5, -1, 2, 1.6], [172.3, 1, 3, 5], [192.6, -1, 1.2, 1.6], [200.7, 1, 2, 7], [234.6, 1, 1.2, 0.45], [253.4, -1, 2, 7], [249.4, 1, 1.2, 1.6], [294, 1, 1.2, 5]]),
      lineCam(20, 1, 0.3, 2.6),
      hi('t1top', 38, 1, 28.5, 38),
      hi('t2top', 74, -1, 65.5, 74),
      standCam(), gantry(),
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
    const n = s.len * STEP, L = (s.len * (stretch[s.id] || 1) * SCALE) / n, dh = (-(turn * Math.PI) / 180) / n;
    for (let i = 0; i < n; i++) { pts.push({ x, z, h: h + dh / 2 }); h += dh / 2; x += Math.cos(h) * L; z += Math.sin(h) * L; h += dh / 2; }
  }
  return { pts, x, z, heads };
}
function solve(close) {
  const w = walk({}), [A, B] = close.map((id) => SECTIONS.findIndex((s) => s.id === id));
  const ua = [Math.cos(w.heads[A]), Math.sin(w.heads[A])], ub = [Math.cos(w.heads[B]), Math.sin(w.heads[B])], det = ua[0] * ub[1] - ua[1] * ub[0];
  const da = (-w.x * ub[1] + w.z * ub[0]) / det, db = (-ua[0] * w.z + ua[1] * w.x) / det, stretch = { [close[0]]: 1 + da / (SECTIONS[A].len * SCALE), [close[1]]: 1 + db / (SECTIONS[B].len * SCALE) };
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
  TRACK = def; PIT = { ...def.pit, side: 'left' }; LAP = def.lap;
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
