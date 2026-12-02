// Paradise Downs: Beast Racing's track (docs/BEASTRACE.md, Stage 14). Pure geometry, no DOM.
//
// Distances are in lengths (one beast, nose to tail). A furlong is 80 lengths, as in life; the Paradise Derby is 10
// furlongs, 800 lengths, measured down the middle path. The track is a dirt oval of 8 furlongs with a chute at the
// head of the stretch: the field starts in the chute, runs the stretch past the stands, then a full lap to the wire.
// Left-handed: the rail is on the runners' left. Seven paths, numbered from the rail (path 1 on the rail, path 7 by
// the outside fence). Round a turn each path out is longer (TUNING.beast.turnGround lengths a path a turn).
import { TUNING } from '../content/tuning.js';

const P = () => TUNING.beast;
export const PATHS = 7, MID = 4;
export const furlong = () => P().furlong ?? 80;
// The race being run or drawn may be set shorter than the tuned distance (a heat on the card: 8½ to 10 furlongs, each
// from the chute at the head of the stretch). Whatever runs or draws a race sets its distance for as long as it works on
// it (withRace), so everything here reads the race in hand.
let RACE = null;
export const DISTANCES = [8.5, 9, 9.5, 10]; // the distances a heat is run at: a gate in the chute, a lap and a bit
export const furlongsOf = (day) => day?.furlongs ?? P().furlongs ?? 10;
export function withRace(day, fn) { const was = RACE; RACE = day?.furlongs ?? null; try { return fn(); } finally { RACE = was; } }
export const GOAL = () => furlong() * (RACE ?? P().furlongs ?? 10); // the wire, the second time
export const REF = () => furlong() * (P().furlongs ?? 10); // the tuned race, by which the clock and the screen are set
export const LAP = () => furlong() * 8;
const Q = () => furlong() * 2; // a quarter of a mile: each straight and each turn of the oval, down the middle
export const chute = () => furlong() / 4; // the chute before the head of the stretch
const past = () => furlong() / 4; // from the wire on to the turn
// how far before the wire the race starts, in laps and a bit: the Derby's 10 furlongs are a lap and a quarter, so the
// gate stands a quarter of a mile before the wire, in the chute
const START = () => ((GOAL() % LAP()) || LAP());
export const firstWire = START; // the wire the first time past it (two furlongs from the gate in the Derby)
export const shift = () => START() - 2 * furlong(); // how much later in the race each place round the lap comes than in the Derby

// The race's sections, from the gate (0) to the wire (GOAL): { id, kind: 'straight' | 'turn', from, to }.
export function sections() {
  const q = Q(), c = chute(), w = START(), g = GOAL(), lap = LAP(), out = [];
  // the first run to the wire: the chute, then as much of the stretch as the distance leaves
  out.push({ id: 'chute', kind: 'straight', from: 0, to: c });
  out.push({ id: 'stretch1', kind: 'straight', from: c, to: w });
  let at = w; // (the wire)
  for (let l = 0; at < g - 1e-6; l++) {
    out.push({ id: 'past', kind: 'straight', from: at, to: at + past() });
    out.push({ id: 'clubhouse', kind: 'turn', from: at + past(), to: at + past() + q });
    out.push({ id: 'back', kind: 'straight', from: at + past() + q, to: at + past() + 2 * q });
    out.push({ id: 'far', kind: 'turn', from: at + past() + 2 * q, to: at + past() + 3 * q });
    out.push({ id: 'stretch', kind: 'straight', from: at + past() + 3 * q, to: at + lap });
    at += lap;
  }
  return out;
}
// where on the oval a place in the race is: s, lengths round from the head of the stretch (negative: in the chute)
// (the numbers lapAt and inTurn need, kept while the race in hand and the furlong stay the same: they are asked every
// beat for every runner)
let GK = null, G0 = 0, GQ = 0, GL = 0;
const geomOf = () => { const f = furlong(), key = (RACE ?? P().furlongs ?? 10) * 1000 + f; if (key !== GK) { GK = key; GQ = Q(); GL = LAP(); G0 = START() - (GQ - past()); } };
const lapAt = (p) => { geomOf(); const s = p - G0; return s < 0 ? s : s % GL; };
// the section a place in the race is in (past the wire it runs on round the clubhouse turn: the gallop out)
export function sectionAt(p) {
  const s = lapAt(p), q = Q();
  if (s < 0) return { id: 'chute', kind: 'straight' };
  if (s < q) return { id: s >= q - past() ? 'past' : p < START() ? 'stretch1' : 'stretch', kind: 'straight' };
  if (s < 2 * q) return { id: 'clubhouse', kind: 'turn' };
  if (s < 3 * q) return { id: 'back', kind: 'straight' };
  return { id: 'far', kind: 'turn' };
}
export const inTurn = (p) => { const s = lapAt(p); return s >= GQ && (s < 2 * GQ || s >= 3 * GQ); };
// a turn's length on each path (the middle path its share of the race), and so how far a runner on that path gets
// along the race for each length it runs
export const turnLen = (path) => Q() + (P().turnGround ?? 3) * (path - MID);
export const progressPer = (p, path) => (inTurn(p) ? Q() / turnLen(path) : 1);
// a runner's place after running `run` lengths on its path from p (a move that crosses into or out of a turn is taken
// in two parts)
export function advance(p, path, run) {
  let at = p, left = run;
  for (let k = 0; k < 4 && left > 1e-9; k++) {
    const s = lapAt(at), q = Q(), per = progressPer(at, path), edge = s < 0 ? -s : q - (s % q), need = edge / per;
    if (left <= need + 1e-9) return at + left * per;
    at += edge + 1e-7; left -= need;
  }
  return at;
}
// the poles and the points of call, as places in the race: the quarter-mile fractions, the quarter pole and the
// eighth pole (two furlongs and one to run)
export const poles = () => { const g = GOAL(), f = furlong(), out = []; for (let d = 2 * f; d < g - 1e-6; d += 2 * f) out.push({ id: `f${Math.round(d / (2 * f))}`, at: d, frac: true }); out.push({ id: 'eighth', at: g - f }); return out; };

// ---------- the track in the world ----------
// The oval laid on the ground (x east, z north; a length a unit): the stretch along the south side, run west to east,
// so from the grandstand south of it the field goes by left to right; the clubhouse turn at the east end, the
// backstretch along the north side, the far turn at the west end. The middle path's turns are half circles of radius
// R; each path out is `gap` further from the centre.
export const radius = () => Q() / Math.PI;
export const pathGap = () => (P().turnGround ?? 3) / Math.PI;
// a place in the race, `lat` paths out from the rail (a path number, fractional between paths) → { x, z, h (the way the
// runner faces, radians from east, anticlockwise), out: [x, z] (the unit vector toward the outside fence) }
export function at(p, lat = MID) {
  const s = lapAt(p), q = Q(), R = radius(), r = R + (lat - MID) * pathGap(), hw = q / 2;
  if (s < q) return { x: -hw + s, z: -r, h: 0, out: [0, -1] };
  if (s >= 2 * q && s < 3 * q) return { x: hw - (s - 2 * q), z: r, h: Math.PI, out: [0, 1] };
  // (a turn: half a circle about the end of the straights, the clubhouse turn at the east end, the far turn at the west)
  const east = s < 2 * q, a = (east ? -0.5 : 0.5) * Math.PI + ((s - (east ? q : 3 * q)) / q) * Math.PI;
  return { x: (east ? hw : -hw) + Math.cos(a) * r, z: Math.sin(a) * r, h: a + Math.PI / 2, out: [Math.cos(a), Math.sin(a)] };
}
// the wire, as a place on the oval (for the world: the post, the line)
export const wireAt = () => GOAL();
