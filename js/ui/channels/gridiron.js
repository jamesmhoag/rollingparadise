// Grid Iron on the Sports Book's TV (docs/GRIDIRON.md): draws a broadcast (sport/gridiron.js) at any moment, in six
// tones of green at 160 × 120. The field is a place in three dimensions (ui/fieldcam.js) and every camera is a spot in
// the stadium looking at it: the main camera high in the home stands at the 50, sliding along with the ball; a camera
// down in the huddle; one on the sideline on the play caller in his headset; one behind the end zone for the replays and
// the celebrations; one behind the kicker; the tunnel; midfield for the coin toss. The home logo at centre field and the
// home team's name in both end zones; goal posts on the end lines; the two benches on opposite sidelines; the stands
// full round all four sides. Every player is an athlete (ui/athlete.js) padded up, in a leather helmet over one of the
// twelve animals' heads. Everything here is a function of the moment, so the same second always draws the same picture.
import { heftOf, heftBody } from '../weight.js';
import { chromeOf, captionOf, tagWord, tagBox, sourceMark } from './chrome.js';
import { fitWords, wrapLine } from '../fitwords.js';
import { stinger, stingerAt, replayEdges, emblem } from '../station.js';
import { W, E, S, K, H, M, darker, mix, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y, glyphOf, NECK, HEAD } from '../pix.js';
import { frame } from '../../sport/packing.js';
import * as GI from '../../sport/gridiron.js';
import { queuePractice } from '../../sport/gridpractice.js';
import { idleTask } from '../spare.js';
import { GRID, QB, RB, WR1, WR2, WR3, TE, K_AT, P_AT } from '../../content/gridteams.js';
import { logoMask, logoSpec } from '../../content/gridlogos.js';
import { toneOfPart, drawLogoSmall, drawLogo } from '../marks.js';
import { printFor } from '../kitprint.js';
import { DEBUG } from '../debugflags.js';
import { standAt, bandAt, crewAt, cheerAt, gridOld, lieOld, catchAt, upFrom } from '../gridmoves.js';
import { RIG, warmSport, toOld, bodyFor } from '../sportbody.js';
import { huddleRig, huddleLayout } from '../huddle.js';
import { BUILDS, HEIGHT, draw3, bakeSoon } from '../athlete.js';
import { GEAR } from '../heads3d.js';
import { shotNote, seen, seen as noteSeen } from '../intents.js';
import { commercial, hash, bottomLine, centred } from './packing.js';
import { sides, card, callTimes, callLine, callStrip, deskNames, F, verbPose, wrapCall, swing } from './globall.js';
import { runPoseM, cycleM } from '../runcycle.js';
import { teamStudio, washOut, scoreBoxes, lerp, callText, studioMatch, deskOver, studioDesk, pose } from './teamgame.js';
import { camera, onScreen, line3 } from '../pix3d.js';
import { dust } from '../impact.js';
import { ground, stood, lineHalf, crowd, cast as castOn, setHouse, houseOf, figureCull } from '../fieldcam.js';
import { steed, draw as drawSteed } from '../steed.js';
import { clamp } from '../../util.js';
import { drawFlag, drawFlag3d } from '../flag.js';
import { followTrackAhead } from '../follow.js';
import { heightOf } from '../../sport/gridbody.js';
import { reach, byHeight } from '../fit.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { t } from '../../text.js';
import { framedPortrait } from '../portrait.js';

const { LEN, WID, MID, END } = GI;
const UNIT = 2.05 / HEIGHT; // (a body unit in yards: a player stands about six feet)
const BUILD = BUILDS.gridiron;
// the kits: a light side in white with hint pants, a dark side in shade with white pants; the officials in stripes
const LOOK = { light: { skin: H, sleeve: W, suit: W, thigh: H, legs: W, shoes: K }, dark: { skin: H, sleeve: S, suit: S, thigh: W, legs: S, shoes: K } };
const REF = { skin: H, sleeve: W, suit: W, thigh: K, legs: K, shoes: K }, SUIT = { skin: H, sleeve: M, suit: M, thigh: S, legs: S, shoes: K };
const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
const short = (s) => fitWords(String(s).toUpperCase(), 20); // (whole words: A-4)

// ---------- the game's people ----------
// who: { teams: [two team indexes, the first at home], records, forms }. The visitors change tone if both wear the same.
// Each team's squad here runs on into its bench (24 on), so a player's index names him either way; sd.lu: the lineup the
// moment being drawn has (each place's player, as injuries change it: GR-20)
// (a side's record and its streak as football says them: 8-5, W3)
const recLine = (rec, st) => [rec ? rec.join('-') : '', st > 0 ? `W${st}` : st < 0 ? `L${-st}` : ''].filter(Boolean).join('  ');
function people(who) { const sd = sides({ clubs: who.teams, records: who.records, forms: who.forms }, GRID); sd.c = sd.c.map((c) => ({ ...c, squad: [...c.squad, ...(c.bench || [])] })); sd.ix = who.teams; sd.streaks = who.streaks || []; sd.kit = sd.tone.map((x) => LOOK[x]); sd.cap = sd.tone.map((x) => (x === 'light' ? W : S)); sd.lu = null; return sd; }
// a man by his place on the field (raw: by his index in the squad and bench)
const man = (sd, team, i, raw = false) => sd.c[team].squad[raw ? i : sd.lu?.[team]?.[i] ?? i] || sd.c[team].squad[0];
// a player as drawn: his side's kit, his own head in a dark leather helmet (GT-4: the light side's in shade with a white
// strip, the dark side's darkest with a hint strip)
// (the gear made once a tone: the same arrays every frame)
const HELMET = { [W]: GEAR.helmet(S, W), [S]: GEAR.helmet(K, H) }, CAP = { [W]: GEAR.cap(W), [S]: GEAR.cap(S) }, HEADSET = GEAR.headset(), CALLER = { [W]: [...CAP[W], ...HEADSET], [S]: [...CAP[S], ...HEADSET] };
// GT-4c the shirt's print: his number front and back, his kind's three letters across the back, the club's mark at the
// collar (its mascot bare, in the TV's greens), all in the tone that stands off the shirt
const gearOf = (sd, team, i, raw = false) => { const p = man(sd, team, i, raw), lt = sd.kit[team].suit === W;
  return { look: sd.kit[team], animal: p.animal, pat: sd.pat[team], accent: sd.accent[team], gear: HELMET[sd.cap[team]], print: printFor(sd.c[team], p, lt), size: heightOf(p) / 73.8 }; }; // (size: GM-40 drawn at his own height, 6'1.8" the build's)

// ---------- the field (GF-1, GF-2) ----------
// The world: x along the field from midfield (the goal lines at ±50, the end lines at ±60), z across it (the near
// sideline, the home bench and the main camera's, at +MID), y up; yards.
const wx = (fx) => fx - LEN / 2, wz = (w) => w - MID, GOAL = LEN / 2, ENDL = GOAL + END, APRON = 7, WALL_X = ENDL + 8, WALL_Z = MID + 11;
// is the pixel (u, v) of a word in the font lit (u: across it, 4 a letter; v: down it, 5 rows)
const lit = (str, u, v) => { if (u < 0 || v < 0 || v >= 5) return false; const c = Math.floor(u), ch = str[Math.floor(c / 4)], b = c % 4; if (ch == null || b === 3) return false; return ((+glyphOf(ch)[Math.floor(v)]) >> (2 - b)) & 1; };
// GF-1 the paint fades as it goes away from the lens: chalk white up close, a hint further off, and far away just a
// step lighter than the grass it is on (dithered across each change, so no edge shows where it turns). By how much
// ground a pixel covers there (fp, yards a pixel): about 35 and 60 yards off through the main camera's lens
const PAINT_NEAR = 0.14, PAINT_FAR = 0.24, PAINT_SOFT = 0.05;
function paintAt(x, z, fp) {
  const h = (x * 7.31 + z * 3.17) % 1, d = h < 0 ? h + 1 : h, k = fp + (d - 0.5) * PAINT_SOFT;
  if (k < PAINT_NEAR) return W;
  if (k < PAINT_FAR) return H;
  const up = Math.abs(x) > GOAL ? E : Math.floor((GOAL - Math.abs(x) + 50) / 5) % 2 ? H : E; // (a step up from the band it is on)
  return k < PAINT_FAR * 1.6 || d < 0.5 ? up : up === H ? E : M; // (and furthest off, half of it lost in the grass)
}
function fieldTone(sd) {
  const tone = paintless(sd);
  return (x, z, fp, vx, vz, se) => { const t = tone(x, z, fp, vx, vz, se); return t === W ? paintAt(x, z, fp) : t; };
}
// a team's mark at (u, v) (0 … 1 across it), from its vector art drawn finer than any camera sees it
const MARK_YDS = 13, MARK_N = 256;
const MARKS = new WeakMap(); // (each team's mark looked up once: the ground asks for it a pixel at a time)
const markAt = (team, u, v) => { if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0; let m = MARKS.get(team); if (!m) MARKS.set(team, (m = logoMask(logoSpec(team), MARK_N))); return m[Math.floor(v * MARK_N) * MARK_N + Math.floor(u * MARK_N)]; };
// GB-24 the down and distance on the grass, as a broadcast lays it there: the line of scrimmage (dark) and the line to
// gain (bright), sideline to sideline, under the players, at their own width however far off (they are the picture's
// lines, not the field's paint, so they never fade). On the field's shots of a down: the line-up, the snap as it plays,
// the walk back and the walk up to the next; not in a replay, not on a kick, and no line to gain when it is goal to go
function downLines(tone, b) {
  const e = b.next ?? b.e; if (!e || e.act !== 'snap' || e.try || b.rp || b.off == null || b.off < 0 || b.yl == null || !b.down) return tone;
  if (!['line', 'snap', 'walkup', 'back', 'after'].includes(b.kind)) return tone;
  const los = at(b.off, b.q, b.yl, 0)[0], first = b.yl + (b.togo ?? 10) < 100 ? at(b.off, b.q, b.yl + b.togo, 0)[0] : null;
  return (x, z, fp, vx, vz, se) => { const t = tone(x, z, fp, vx, vz, se); if (t < 0 || Math.abs(z) > MID) return t; const hw = Math.max(0.12, fp * 0.55);
    if (first != null && Math.abs(x - first) < hw * 1.4) return W; if (Math.abs(x - los) < hw) return K; return t; };
}
function paintless(sd) {
  const name = sd.c[0].name.split(' ').at(-1).toUpperCase(), nameW = name.length * 4 - 1;
  return (x, z, fp, vx, vz, se) => {
    const ax = Math.abs(x), az = Math.abs(z);
    if (ax > ENDL + APRON || az > MID + APRON) return -1;
    if (ax > ENDL + 0.35 || az > MID + 0.35) return az > MID + 2 && az < MID + 6 && ax < 22 ? S : M; // (the apron; the team areas darker)
    const lx = lineHalf(fp, vx, vz, se, 1, 0, 0.1);
    if (ax > ENDL - lx || (az > MID - 1.2 && az > MID - lineHalf(fp, vx, vz, se, 0, 1, 0.1) * 2)) return W; // (the border; a line across the field is only as thick as it looks from here)
    const yard = GOAL - ax; // (yards out from the nearer goal line: 0 … 50; below 0 in an end zone)
    if (yard < 0) { // the end zone: the home team's name across it, reading from the field (GF-2)
      if (Math.abs(yard) < lx) return W;
      const v = ((-yard - 2) / 6) * 5, u = ((x > 0 ? z : -z) / 34 + 0.5) * nameW;
      return lit(name, u, 4.99 - v) ? W : M;
    }
    if (Math.abs(yard % 5) < lx || Math.abs((yard % 5) - 5) < lx) return W; // (a line every five yards)
    if (Math.abs(yard - 2) < lx && az < 0.6) return W; // (the try line)
    const y1 = Math.abs(yard - Math.round(yard)) < lx * 0.9;
    if (y1 && (Math.abs(az - (MID - 1)) < 0.6 || Math.abs(az - (MID - GI.HASH[0])) < 0.4)) return W; // (the yard ticks along the sidelines and the hash marks)
    // the numbers every ten (10 … 50 … 10), their tops toward the sideline, 9 to 12 yards in, the yard line between the digits
    const n10 = Math.round(yard / 10) * 10;
    if (n10 >= 10 && Math.abs(yard - n10) < 2.6 && az > MID - 12 && az < MID - 9) { const s = String(n10), v = ((MID - 9 - az) / 3) * 5, u = ((yard - n10) * (z > 0 ? -1 : 1) * (x > 0 ? -1 : 1) + 2.4) / 4.8 * 7; if (lit(s, u, v)) return W; } // (read from its own sideline: the far side's upright to the camera, the near side's upside down to it, as on television)
    // GF-2a the home side's mark at centre field, painted at full size (13 yards across, from its vector art drawn fine):
    // the camera's own pixels are all that coarsen it
    if (Math.abs(x) < MARK_YDS / 2 && Math.abs(z) < MARK_YDS / 2) { const g = markAt(sd.c[0], x / MARK_YDS + 0.5, z / MARK_YDS + 0.5); if (g) return toneOfPart(sd.c[0], g); }
    return Math.floor((yard + 50) / 5) % 2 ? E : M; // (the grass, mown in five-yard bands)
  };
}
// what is round the field: the wall and its boards, the stands (GF-5): the home crowd everywhere but the visitors'
// block behind their bench on the far side; empty air over them
function standsTone(sd, sec, hype, cheer) {
  return (ox, oy, oz, dx, dy, dz, px, py, k) => {
    let best = Infinity, along = 0, face = 0;
    for (const sg of [1, -1]) {
      // (only a wall the ray goes out through: the main camera sits up in the home stand, behind its wall, and must not
      // see that wall's plane in front of it as a stand full of giants)
      if (sg * dx > 1e-9) { const tt = (sg * WALL_X - ox) / dx, z = oz + dz * tt; if (tt > 0 && tt < best && Math.abs(z) <= WALL_Z) { best = tt; along = z + sg * 300; face = 1; } }
      if (sg * dz > 1e-9) { const tt = (sg * WALL_Z - oz) / dz, x = ox + dx * tt; if (tt > 0 && tt < best && Math.abs(x) <= WALL_X) { best = tt; along = x; face = sg > 0 ? 2 : 3; } }
    }
    if (best === Infinity) return dy > 0 ? K : S;
    const h = oy + dy * best;
    if (h < 0) return S;
    if (h < 1.6) { const n = Math.floor(along / 9); if (h > 1.35) return H; if (((n % 3) + 3) % 3 !== 0) return M; const lv = ((1.3 - h) / 1.2) * 11, lu = ((along - n * 9 - 4.5) / 1.2) * 11 + 5.5, g = markAt(sd.c[0], lu / 11, lv / 11); return g ? toneOfPart(sd.c[0], g) : K; } // (the wall: its boards, the home team's mark on every third, GT-6)
    if (h > 30) return K;
    if (face === 2 && h < 2.6 && Math.abs(along) < 30) return Math.sin(along * 1.7 + sec * 9) > 0.2 ? W : E; // (the cheerleaders' row along the front of the home stand)
    const visitors = face === 3 && along > -22 && along < 2, side = visitors ? 1 : 0, light = sd.tone[side] === 'light';
    const c = crowd(along / 1.1, (h - 1.6) / 1.1, best * k > 0.8 && (best * k) / 1.1 / 0.85, px, py, light, (r) => (cheer === side ? r < 0.25 + hype * 0.7 : cheer === 1 - side && hype > 0.7 ? (r < 0.3 ? 'jeer' : false) : hype > 0.85 && r < 0.3), sec, 0.3);
    return h > 22 ? darker(c) : c;
  };
}
// the goal posts on an end line (GF-3): the post up to a crossbar ten feet high and 18 ft 6 in wide, the uprights 35 feet
// above it, padded at the foot
const BAR = 10 / 3, HALF_BAR = 18.5 / 6, TOP = 45 / 3;
function posts(scr, c, sgn) {
  const x = sgn * ENDL, s = onScreen(c, [x, 0, 0]); if (!s) return;
  const th = (c.F * 0.12) / s[2] > 1.3 ? 2 : 1;
  for (let k = 0; k < th; k++) { const o = k * 0.12; line3(scr, c, [x + o, 0, 0], [x + o, BAR, 0], W); line3(scr, c, [x, BAR, -HALF_BAR + o], [x, BAR, HALF_BAR + o], W); for (const sz of [-1, 1]) line3(scr, c, [x, BAR, sz * HALF_BAR + o], [x, TOP, sz * HALF_BAR + o], W); }
  line3(scr, c, [x, 0, 0], [x, 1.8, 0], S); // (the pad)
}
// GF-3 the kicking net, raised behind the posts for a kick at them: a mesh on two poles a couple of yards back, wider
// than the uprights, from over the crossbar to over their tops. A kick that clears the line carries on into it and
// bellies it back where it went in (and the net swings back and settles), the ball dropping down the mesh to its foot
const NET_BACK = 2.2, NET_W = 7, NET_LO = BAR + 0.6, NET_HI = TOP - 1.5;
const bulge = (t) => (t < 0 ? 0 : t < 0.12 ? (2.4 * t) / 0.12 : 2.4 * Math.exp(-(t - 0.12) * 2) * Math.cos((t - 0.12) * 7));
// a kick at the posts at u through its flight (1: into the net), from x0 toward the posts at x = post along a field
// whose middle is zc, wide by side, peak high, dur seconds a flight: → { ball: [x, z, h], hit: { z, h, t } once in the net }
function kickArc(u, x0, post, zc, side, peak, dur) {
  const at = post + NET_BACK, high = (v) => 0.3 + Math.sin(Math.PI * v * 0.62) * peak;
  if (u <= 1) return { ball: [lerp(x0, at, u), zc + side * u, high(u)], hit: null };
  const t = (u - 1) * dur, h = high(1), z = zc + side;
  const y = Math.max(NET_LO + 0.25, h - 2.5 * t * t);
  return { ball: [at + 0.25 + Math.max(0, bulge(t)) * 0.9, z, y], hit: { z, h: y, t } };
}
function kickNet(scr, c, sg, hit) {
  const x0 = sg * (ENDL + NET_BACK), NZ = 9, NY = 6, P = [];
  // (each knot pushed back by the belly and drawn in toward the ball's weight in it, so the mesh pinches round it)
  for (let j = 0; j <= NY; j++) { const y = NET_LO + ((NET_HI - NET_LO) * j) / NY, row = [];
    for (let i = 0; i <= NZ; i++) { const z = -NET_W + (2 * NET_W * i) / NZ, w = hit ? Math.exp(-((z - hit.z) ** 2 + (y - hit.h) ** 2) / 8) : 0, d = hit ? bulge(hit.t) * w : 0, pull = Math.abs(d) * 0.18;
      row.push([x0 + sg * d, y + (hit ? (hit.h - y) * pull : 0), z + (hit ? (hit.z - z) * pull : 0)]); }
    P.push(row); }
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NZ; i++) {
    const edge = (n, m) => n === 0 || n === m;
    if (i < NZ) line3(scr, c, P[j][i], P[j][i + 1], edge(j, NY) ? E : M);
    if (j < NY) line3(scr, c, P[j][i], P[j + 1][i], edge(i, NZ) ? E : M);
  }
  for (const sz of [-1, 1]) line3(scr, c, [x0, 0, sz * (NET_W + 0.2)], [x0, NET_HI + 0.4, sz * (NET_W + 0.2)], K); // (the poles)
}

// ---------- where everyone is ----------
// A side's yards → the world: yl (from its own goal line) and w (across) in quarter q
const at = (team, q, yl, w) => [wx(GI.fieldX(team, q, yl)), wz(w)];
// the formation (GB-2): each of the twenty-two's place before the snap, as [d (yards past the line of scrimmage,
// toward the goal the offence attacks), w], for the offence (0 … 10, by squad place) and the defence (11 … 21)
const FORMS = new WeakMap(); // (each play's formation, worked out once)
export function formation(e) {
  let f = FORMS.get(e); if (!f) { f = e.tracks ? e.tracks.map((tr) => [tr[0], tr[1]]) : formationOf(e); FORMS.set(e, f); } return f;
}
function formationOf(e) {
  const w0 = e.w ?? MID, gun = e.form === 'gun', lane = (dw) => clamp(w0 + dw, 3, WID - 3), d = e.def || 'zone';
  const O = [[gun ? -5 : -1.2, w0], gun ? [-5, w0 + 1.6] : [-7, w0], [-1, clamp(w0 - 17, 3, WID - 3)], [-1, clamp(w0 + 17, 3, WID - 3)], [-1.6, lane(-9)], [-1, lane(4.6)],
    [-1, lane(-3)], [-1, lane(-1.5)], [-0.5, w0], [-1, lane(1.5)], [-1, lane(3)]];
  const deep = d === 'prevent' ? 7 : 0, box = d === 'box';
  const D = [[1, lane(-4.9)], [1, lane(-1)], [1, lane(1.2)], [1, lane(5.6)], [4.5 + deep * 0.4, lane(-5)], [4.5 + deep * 0.4, w0], [4.5 + deep * 0.4, lane(5)],
    [6 + deep, O[2][1]], [6 + deep, O[3][1]], [13 + deep, lane(-6)], [box ? 5 : 11 + deep, lane(box ? 3 : 6)]];
  return [...O, ...D];
}
// a path [[tt, d, w] …] at time tt → [d, w]
const along = (path, tt) => { if (!path?.length) return null; if (tt <= path[0][0]) return [path[0][1], path[0][2]]; for (let i = 1; i < path.length; i++) if (tt <= path[i][0]) { const a = path[i - 1], b = path[i], u = (tt - a[0]) / Math.max(1e-6, b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } const z = path.at(-1); return [z[1], z[2]]; };
const toward = (p, q, dist) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return l <= dist || l < 1e-6 ? q.slice() : [p[0] + (dx / l) * dist, p[1] + (dy / l) * dist]; };
// A snap at tt seconds after it (GM-18): the play as the engine played it, every man where he was each tenth of a
// second (eased between), in the pose his state calls for: set, running, blocking, beaten, wrapped up, down, throwing,
// catching. → { P (everyone's [d, w], offence-relative), key, ball ([d, w, height]), car, carTeam (0: the offence's
// man has it, 1: the defence's), up } (ballOnly: just the ball, for where the camera looks)
// (the engine's record at tt seconds: everyone's [d, w] and the ball's [d, w, height], eased between its tenths; d
// shifted by d0)
function sampled(e, tt, d0 = 0, ballOnly = false) {
  const n = e.ball.length / 3, u = clamp(tt / 0.1, 0, n - 1), i0 = Math.floor(u), i1 = Math.min(n - 1, i0 + 1), f = u - i0, B = e.ball;
  const ball = [d0 + lerp(B[i0 * 3], B[i1 * 3], f), lerp(B[i0 * 3 + 1], B[i1 * 3 + 1], f), lerp(B[i0 * 3 + 2], B[i1 * 3 + 2], f)];
  return { n, i0, ball, P: ballOnly ? null : e.tracks.map((tr) => [d0 + lerp(tr[i0 * 2], tr[i1 * 2], f), lerp(tr[i0 * 2 + 1], tr[i1 * 2 + 1], f)]) };
}
const KEY_OF = { s: 'set', r: 'run', b: 'push', k: 'lunge', d: 'down', w: 'push', t: 'throw', c: 'catch', p: 'pocket' };
const GRASS = new WeakMap();
function grassBall(e, g) {
  let path = GRASS.get(e);
  if (!path) { const B = e.ball, n = B.length / 3, i1 = n - 1, i0 = Math.max(0, n - 2), b = { d: B[i1 * 3], w: B[i1 * 3 + 1], h: B[i1 * 3 + 2], vd: (B[i1 * 3] - B[i0 * 3]) / 0.1, vw: (B[i1 * 3 + 1] - B[i0 * 3 + 1]) / 0.1, vh: (B[i1 * 3 + 2] - B[i0 * 3 + 2]) / 0.1 - 2 };
    path = []; let k = 0; const r = () => hash(e.t * 13.1 + (k++) * 7.7 + e.q);
    for (let st = 0; st <= 160; st++) { path.push([b.d, b.w, Math.max(0.12, b.h)]); for (let j = 0; j < 2; j++) { const dt = 0.01; b.d += b.vd * dt; b.w += b.vw * dt;
      if (b.h > 0 || b.vh > 0) { b.vh -= 10.7 * dt; b.h += b.vh * dt; if (b.h <= 0) { b.h = 0; const sp = Math.hypot(b.vd, b.vw), a = Math.atan2(b.vw, b.vd) + (r() - 0.5) * 2.2, keep = 0.45 + r() * 0.35; b.vd = Math.cos(a) * sp * keep; b.vw = Math.sin(a) * sp * keep; b.vh = Math.abs(b.vh) * (0.2 + r() * 0.35) + sp * keep * r() * 0.25; if (b.vh < 0.6) b.vh = 0; } }
      else { const kk = Math.max(0, 1 - 2.2 * dt); b.vd *= kk; b.vw *= kk; }
      if (b.w < -2 || b.w > WID + 2) { b.w = clamp(b.w, -2, WID + 2); b.vd = b.vw = b.vh = 0; b.h = 0; } } } // (out past the sideline it is in among the benches: stopped there)
    GRASS.set(e, path); }
  return path[Math.min(path.length - 1, Math.floor(g / 0.02))].slice();
}
const STILL_KEYS = new Set(['set', 'low', 'stance', 'huddle', 'huddleM', 'huddleQ', 'up']);
function snapScene(e, tt, ballOnly = false) {
  if (!e.tracks) return kneelScene(e, tt, ballOnly);
  const { n, i0, P } = sampled(e, tt, 0, ballOnly && !e.td), up = {}; let { ball } = sampled(e, tt, 0, true);
  // GM-27 an incompletion is a football let go on the grass: it comes down at the pace it was going, bounces off at an
  // angle (its points), lower each time, skids and rolls to a stop, and lies there till an official picks it up
  if (e.res === 'inc' && tt > (n - 1) * 0.1) ball = grassBall(e, tt - (n - 1) * 0.1);
  if (ballOnly && !e.td) return { ball };
  const key = e.states.map((st, j) => (tt <= 0 ? (j >= 6 && j <= 14 || j === 5 ? 'low' : 'set') : KEY_OF[st[i0]] || 'set'));
  const runner = e.runner ?? e.car, end = (n - 1) * 0.1;
  // the end of it: the tackler on top of the man he brought down, the carrier going over; a score, the arms up
  const fin0 = (e.moves || []).find((m) => m.kind === 'tackle' || m.kind === 'sack'), fin = fin0?.kind === 'sack' ? { ...fin0, of: fin0.by, by: fin0.of } : fin0; // (AN-49 the sack's record has the passer as `by` and the rusher as `of`, the other way round from a tackle's: read as a tackle's, the rusher went down as the man tackled and the ball jumped from the passer's hands to him)
  const us = {}, PILE = new Map();
  // GM-31e the lunge: a man chasing the carrier who launched himself from past his arms is laid out in the air at the
  // legs through the dive's flight (further the faster he came), then down on the grass where it took him
  for (const m of e.moves || []) if (m.kind === 'lunge' && m.by >= 0 && m.by !== fin?.by && tt >= m.tt - 0.05 && tt < m.tt + (m.air ?? 0.25 + 0.06 * (m.l ?? 1))) { const hit = m.air != null ? e.moves.find((y) => y.by === m.by && y.tt > m.tt && y.tt <= m.tt + m.air && (y.kind === 'sure' || y.kind === 'helps' || y.kind === 'tackle')) : null; if (hit && tt >= hit.tt) continue; if (fin && tt > fin.tt) { key[m.by] = 'down'; up[m.by] = 0; continue; } /* (the play over with him still in the air: he has come down) */ const fl = m.air ?? 0.25 + 0.06 * (m.l ?? 1), /* (GM-46d the flight as long as the engine flew it, or till his hands are on the runner) */ v = clamp((tt - m.tt + 0.05) / fl, 0, 1); key[m.by] = v < 1 ? 'dive' : 'down'; up[m.by] = v < 1 ? (0.3 + 0.1 * (m.l ?? 1)) * Math.sin(Math.PI * v) : 0; }
  if (fin && fin.by >= 0 && tt >= fin.tt - 0.25) { const T0 = sampled(e, Math.max(0, fin.tt - 0.4)).P[fin.by], T1 = sampled(e, fin.tt - 0.25).P[fin.by], T2d = sampled(e, fin.tt).P[fin.by], launch = fin.sure ? false /* (GM-10c the sure tackle is squared up and wrapped, never a dive) */ : T0 && T1 && T2d ? Math.hypot(T1[0] - T0[0], T1[1] - T0[1]) / 0.15 >= 3 && Math.hypot(T2d[0] - T1[0], T2d[1] - T1[1]) >= 0.6 : true, lg0 = launch && (e.moves || []).filter((m) => m.kind === 'lunge' && m.by === fin.by && m.tt <= fin.tt).at(-1), lg = lg0 && (lg0.l ?? 1) >= 1 ? lg0 : null, /* (GB-3d a lunge of under a yard is a reach, not a dive) */ fe = lg ? Math.min(fin.tt, lg.tt + 0.05) : fin.tt, v = launch ? clamp((tt - fe + 0.25) / 0.25, 0, 1) : clamp((tt - fin.tt + 0.25) / 0.45, 0, 1); /* (GM-31f the flight ends where his dive got hold of him, not at the whistle) */ /* (GB-3f the dive is the flight to him: it ends at the hit, and he is down on him) */ /* (GB-3d the tackler launches only from a run; from a stand he wraps him and goes down with him) */ us[fin.by] = v; key[fin.by] = v < 1 ? (launch && !(lg0 && !lg) ? 'dive' : 'push') : 'pile'; up[fin.by] = v < 1 ? (launch ? 0.4 * Math.sin(Math.PI * v) : 0) : 0.22;
    // (GB-3f a tackle from where he stands: no launch. He drives the man back out of his athletic stance (power), wraps
    // him and turns him down (technique), or spins him down (agility); the two of them going over together the way it put
    // them, the runner first)
    if (!launch && v < 1 && P[runner] && P[fin.by]) { const a = P[fin.by], r = P[runner], dx = r[0] - a[0], dz = r[1] - a[1], l = Math.hypot(dx, dz) || 1, push = (fin.m === 'pow' ? 0.7 : fin.m === 'tec' ? 0.35 : 0.2) * smooth01(v); P[runner] = [r[0] + (dx / l) * push, r[1] + (dz / l) * push]; P[fin.by] = [a[0] + (dx / l) * push * 0.9, a[1] + (dz / l) * push * 0.9]; }
    if (launch && v < 1 && T1) { const T2 = T2d || P[fin.by], w = v; /* (in the air his speed along the ground holds: a straight line, not eased) */ P[fin.by] = [lerp(T1[0], T2[0], w), lerp(T1[1], T2[1], w)]; } /* (GB-3d the dive carries him: from where he left his feet into the man, the body going with the pose) */ const R0 = sampled(e, Math.max(0, tt - 0.1)).P[runner], R1 = sampled(e, tt).P[runner], falling = R0 && R1 && Math.hypot(R1[0] - R0[0], R1[1] - R0[1]) / 0.1 > 1.2; key[runner] = tt < fin.tt + 0.35 || (falling && tt < fin.tt + 1.2) ? 'tumble' : tt > end + 2 ? 'kneel' : 'down'; /* (GB-3d still going over while he is still moving: down once he has stopped) */
    // a gang tackle, a gang sack (GB-3): everyone who had him goes down on him together, one pile
    // (each comes down on him from where he came, a body's width round the man under him, not through the others: the
    // first over the runner's legs, the next across his back, each a layer higher than the man he lands on)
    // (GB-3c joining it at his own pace: his speed is what it was as the tackle went in (the engine's), never one put on
    // him. Running (3 yards a second and more), he carries on at that pace to his place on the pile and only the last
    // stride is the dive, the way he was already going (his place on the side he comes from, so he goes forward into
    // it, never sideways or back); from a walk or a stand he steps in and goes down on to it, no dive)
    const S0 = sampled(e, Math.max(0, fin.tt - 0.15)).P, S1 = sampled(e, fin.tt).P;
    (fin.all || []).filter((j) => j !== fin.by && j !== runner).forEach((j, n) => { const r = P[runner], f0 = S1[j] || P[j], dx = f0[0] - r[0], dz = f0[1] - r[1], rad = 0.62 + 0.12 * n, ang = Math.atan2(dz, dx) + (n % 2 ? 0.35 : -0.35);
      const v0 = S0[j] ? Math.hypot(f0[0] - S0[j][0], f0[1] - S0[j][1]) / 0.15 : 0, running = v0 >= 3, pace = running ? Math.min(v0, 9.5) : 2.2;
      const slot = [r[0] + Math.cos(ang) * rad, r[1] + Math.sin(ang) * rad], far = Math.hypot(slot[0] - f0[0], slot[1] - f0[1]), last = running ? Math.min(1.3, far) : Math.min(0.5, far), leap = running && last >= 0.6, runT = Math.max(0, far - last) / pace, t0j = fin.tt + 0.06 * n, uRun = runT > 0 ? clamp((tt - t0j) / runT, 0, 1) : 1, uDive = clamp((tt - t0j - runT) / (running ? Math.max(0.15, last / pace) : 0.5), 0, 1); /* (GB-3c the dive at the pace he left his feet) */
      if (tt < t0j) return;
      const via = [lerp(f0[0], slot[0], runT > 0 ? ((far - last) / far) * uRun : 0), lerp(f0[1], slot[1], runT > 0 ? ((far - last) / far) * uRun : 0)];
      P[j] = uRun < 1 ? via : [lerp(via[0], slot[0], uDive), lerp(via[1], slot[1], uDive)]; us[j] = uDive;
      key[j] = uRun < 1 ? 'run' : uDive < 1 ? (leap ? 'dive' : 'kneel') : 'pile'; up[j] = uRun < 1 ? 0 : uDive < 1 ? (leap ? 0.3 * Math.sin(Math.PI * uDive) : 0) : 0.12 + 0.14 * (n + 1); if (uRun >= 1) PILE.set(j, r); }); }
  // GB-3 a run-in: the scorer does not stop on the line. He carries on into the end zone at the pace he crossed it,
  // slowing, the chasers with him; one with a man on him (a tackler within a couple of yards as he gets there) dives
  // for it, stretched out over the line, down in the end zone, then up. The arms go up once he has stopped.
  if (e.td && runner >= 0 && tt > end - 0.45) {
    const A1 = sampled(e, end).P, A0 = sampled(e, Math.max(0, end - 0.2)).P, mine = runner >= 11, r1 = A1[runner];
    const dive = Math.hypot(r1[0] - A0[runner][0], r1[1] - A0[runner][1]) / 0.2 > 3 && A1.some((p, j) => j >= 11 !== mine && Math.hypot(p[0] - r1[0], p[1] - r1[1]) < 2.2); // (GB-3d a dive for the line only from a run)
    if (tt > end) { const g = tt - end, glide = (tau) => tau * (1 - Math.exp(-g / tau));
      A1.forEach((p, j) => { const tau = j === runner ? (dive ? 0.22 : 0.75) : 0.45; P[j] = [p[0] + ((p[0] - A0[j][0]) / 0.2) * glide(tau), p[1] + ((p[1] - A0[j][1]) / 0.2) * glide(tau)]; if (j !== runner && key[j] !== 'down') key[j] = 'run'; });
      ball = [P[runner][0] + 0.35, P[runner][1], dive ? 0.25 : 1]; }
    if (dive) { const u = clamp((tt - end + 0.45) / 0.6, 0, 1); key[runner] = tt < end + 0.15 ? 'dive' : tt < end + 1.2 ? 'down' : 'up'; us[runner] = u; up[runner] = u < 1 ? 0.45 * Math.sin(Math.PI * u) : 0; }
    else key[runner] = tt < end + 1 ? key[runner] === 'set' ? 'run' : key[runner] : 'up';
  }
  // GB-3 the tackle by its directions: how the two met (the tackler from in front, beside or behind the runner's line;
  // high, or low at the legs: a dive is low) and how fast each was going decide which way the runner goes down and who
  // ends up over whom. High stops him: he goes down the way the two men's momentum together goes (driven back by a man
  // coming at him, forward with one from behind, sideways off one from the side). Low takes his legs: his body carries
  // on over the tackler, further the faster he was (a flip over a braced man at full speed). Even pads head on, both
  // fast and high: they bounce off each other. Stood still, he goes where the tackler drives him. lie: the way each lies
  const lie = {}, tkl = {}; for (const [j, r] of PILE) lie[j] = r; // (each in the pile lies with his head toward the man under it)
  if (fin && fin.by >= 0 && fin.of >= 0 && tt >= fin.tt - 0.1) {
    const tk = fin.by, rn = fin.of, f0 = sampled(e, Math.max(0, fin.tt - 0.3)).P, f1 = sampled(e, fin.tt).P, vel = (j) => [(f1[j][0] - f0[j][0]) / 0.3, (f1[j][1] - f0[j][1]) / 0.3];
    const rv = vel(rn), tv = vel(tk), rs = Math.hypot(...rv), ts = Math.hypot(...tv), un = (v, l) => (l > 1e-3 ? [v[0] / l, v[1] / l] : [1, 0]);
    const line = rs > 1 ? un(rv, rs) : un(tv, ts), to = [f1[tk][0] - f1[rn][0], f1[tk][1] - f1[rn][1]], c = (to[0] * line[0] + to[1] * line[1]) / (Math.hypot(...to) || 1);
    const low = fin.m === 'spd' || !!fin.dive, from = c > 0.45 ? 'front' : c < -0.45 ? 'back' : 'side', u = ease(clamp((tt - fin.tt + 0.1) / 0.6, 0, 1));
    let rd, td, rl, tl, rUp = 0, tUp = 0;
    const mom = [rv[0] + tv[0] * 1.1, rv[1] + tv[1] * 1.1], ml = Math.hypot(...mom), md = un(mom, ml);
    if (!low && from === 'front' && rs > 3 && ts > 3 && Math.abs(rs - ts) < 1.5) { rd = [-line[0] * 0.45, -line[1] * 0.45]; const tn = un(tv, ts); td = [-tn[0] * 0.45, -tn[1] * 0.45]; rl = [-line[0], -line[1]]; tl = [-tn[0], -tn[1]]; key[tk] = tt < fin.tt ? (key[tk] === 'dive' ? 'dive' : 'push') : 'sprawl'; } // (even pads: both knocked back; in the air only if he launched)
    else if (low && rs > 1.5) { const k3 = Math.min(1.3, 0.25 + rs * 0.12); rd = [line[0] * k3, line[1] * k3]; td = [0, 0]; rl = line; tl = un(to.map((x) => -x), 1); rUp = rs > 5 ? 0.6 : 0.3; key[tk] = tt < fin.tt ? (key[tk] === 'dive' ? 'dive' : 'push') /* (the flight is the launch's, above: only a man who launched is in the air) */ : tt < fin.tt + 0.3 && ts < 3 ? 'push' : ts >= 3 ? 'sprawl' : 'pile'; } // (his legs taken: over the top of him; from a stand, low into his legs and driving, no launch: GB-3f)
    else { const k3 = Math.min(0.9, 0.15 + ml * 0.07); rd = [md[0] * k3, md[1] * k3]; td = [md[0] * k3 * 0.8, md[1] * k3 * 0.8]; rl = md; tl = md; tUp = 0.12; } // (high: down the way the two of them were going, the tackler on top)
    const arc = Math.sin(Math.PI * clamp((tt - fin.tt) / 0.5, 0, 1));
    P[rn] = [P[rn][0] + rd[0] * u, P[rn][1] + rd[1] * u]; P[tk] = [P[tk][0] + td[0] * u, P[tk][1] + td[1] * u];
    if (u < 1) { up[rn] = Math.max(up[rn] || 0, rUp * arc); if (tUp) up[tk] = Math.max(up[tk] || 0, tUp); }
    lie[rn] = [P[rn][0] + rl[0] * 3, P[rn][1] + rl[1] * 3]; lie[tk] = [P[tk][0] + tl[0] * 3, P[tk][1] + tl[1] * 3];
    if (tt < fin.tt + 0.05) delete lie[rn];
    // (12 of the catalog: the tackle as both men take it, for their poses: which way he came at him (front, side,
    // behind), high or low, a hit through him, a spin down (agility), a trip, even pads bouncing off)
    const bounce = !low && from === 'front' && rs > 3 && ts > 3 && Math.abs(rs - ts) < 1.5, trip = !!fin.trip, spin = fin.m === 'agi' && !low;
    tkl[rn] = { role: 'r', kind: bounce ? 'bounce' : trip ? 'trip' : low && from !== 'back' ? 'over' : spin ? 'spin' : from === 'front' ? (fin.m === 'pow' ? 'back' : 'fwd') : from === 'side' ? 'side' : 'fwd', u, v: rs };
    tkl[tk] = { role: 't', kind: bounce ? 'bounce' : trip ? 'trip' : from === 'back' ? 'behind' : low ? 'low' : 'high', u, v: ts };
    (fin.all || []).forEach((j) => { if (j !== tk && j !== rn) tkl[j] = { role: 't', kind: 'pile', u, v: 0 }; });
  }
  // (after the whistle, not a score: nobody stops dead. Each man still on his feet eases off from the pace he had,
  // the hard running gone out of it within a second, and then he is walking: the ball with its man)
  if (!e.td && tt > end && n > 2) { const A1 = sampled(e, end).P, A0 = sampled(e, Math.max(0, end - 0.2)).P, g = tt - end, tau = 0.45, gl = tau * (1 - Math.exp(-g / tau)), hb = (e.moves || []).some((m) => m.kind === 'fumble') ? -1 : runner;
    A1.forEach((p, j) => { if (LYING.has(key[j]) || key[j] === 'pile') return; const vd = (p[0] - A0[j][0]) / 0.2, vw = (p[1] - A0[j][1]) / 0.2, sp = Math.hypot(vd, vw); if (sp < 0.4) return;
      const dd = vd * gl, dw = vw * gl; P[j] = [p[0] + dd, p[1] + dw]; key[j] = sp * Math.exp(-g / tau) > 1.4 ? 'run' : 'set'; if (j === hb && e.res !== 'inc') ball = [ball[0] + dd, ball[1] + dw, ball[2]]; }); }
  if (ballOnly) return { ball };
  const pair = touching(e, tt, i0, P, key);
  // (the ball stays in the hands that have it: put down with the man who has it, under him on the grass, never left in
  // the air where he was or through the men on him)
  if (fin && fin.of >= 0 && tt >= fin.tt - 0.25 && e.res !== 'fum' && e.res !== 'inc' && !(e.moves || []).some((m) => m.kind === 'fumble' || m.kind === 'strip')) { const r = P[fin.of], k2 = key[fin.of], lie = LYING.has(k2); ball = [r[0] + (lie ? 0.45 : 0.25), r[1], k2 === 'tumble' ? 0.6 : lie ? 0.22 : Math.min(ball[2], 1.1)]; }
  for (const m of e.moves || []) if (m.miss && m.by >= 0 && tt > m.tt - 0.2 && tt < m.tt + 0.5 && !(fin && Math.abs(fin.tt - m.tt) < 0.05)) { /* (MX-26a got out of it but down on his own feet at once: the tackle's picture, not the miss's) */ const M0 = sampled(e, Math.max(0, m.tt - 0.35)).P[m.by], M1 = sampled(e, Math.max(0, m.tt - 0.2)).P[m.by], mv = M0 && M1 ? Math.hypot(M1[0] - M0[0], M1[1] - M0[1]) / 0.15 : 0; /* (GB-3d how fast he was really going into it) */
    key[m.by] = m.kind === 'hurdle' ? 'sprawl' : m.kind === 'stumble' ? (mv > 3 ? 'run' : 'lunge') : m.m === 'pow' ? (mv >= 3 ? 'sprawl' : 'push') : m.m === 'spd' && mv >= 3 ? 'dive' : 'lunge';
    // (GB-3f missed from where he stood: stiff armed, he is knocked back on his feet, half a yard off the man, not laid out)
    if (m.m === 'pow' && mv < 3 && m.of >= 0 && P[m.of] && P[m.by]) { const a = P[m.by], r = P[m.of], dx = a[0] - r[0], dz = a[1] - r[1], l = Math.hypot(dx, dz) || 1, kb = 0.55 * Math.sin(Math.PI * clamp((tt - m.tt + 0.2) / 0.7, 0, 1)); P[m.by] = [a[0] + (dx / l) * kb, a[1] + (dz / l) * kb]; } /* (made to miss by the move that beat him: stiff armed onto the grass, hurdled over flat out, outrun diving at air, juked or spun reaching for where he was) */ up[m.by] = key[m.by] === 'dive' ? 0.3 * Math.sin(Math.PI * clamp((tt - m.tt + 0.2) / 0.5, 0, 1)) : 0; } // (made to miss: left diving at air, or on the grass)
  // (who has it now: the man the ball is with, when it is in someone's hands: the passer before the throw, the catcher,
  // the runner, whoever picked it up)
  let hold = -1, best = 1.3; if (tt >= 0.1 && ball[2] <= 1.4) P.forEach((p, j) => { const l = Math.hypot(p[0] - ball[0], p[1] - ball[1]); if (l < best) { best = l; hold = j; } });
  // (GB-3b nobody slides in a held pose: a man covering ground faster than a walk round the pile, the tackle or anywhere
  // in the play, stood, set or in his stance, has his feet going: the run, by his pace)
  if (tt > 0.15 && tt <= end) { const B = sampled(e, tt - 0.1).P, N0 = sampled(e, tt).P; P.forEach((p, j) => { if (PILE.has(j)) return; const sp = Math.hypot(N0[j][0] - B[j][0], N0[j][1] - B[j][1]) / 0.1;
    if (STILL_KEYS.has(key[j])) { if (sp > 1.8) key[j] = 'run'; return; }
    // (GB-3d the pose is how he is really moving: stumbled or beaten but still going (3 yards a second and more), he is
    // running, his agility keeping him on his feet, not reaching or falling; a dive only from a run, never a stand)
    if (key[j] === 'lunge' && sp > 3) key[j] = 'run';
    else if ((key[j] === 'down' || key[j] === 'downBack') && sp > 1.2) key[j] = 'tumble'; // (still going over while he is still moving: down once he has stopped)
    else if (key[j] === 'dive' && sp < 3 && j !== fin?.by) key[j] = 'lunge';
    // (GB-3e knocked off his feet (a collision, a block that floored him), not a tackle he made: down the way the hit
    // took him, back or to the side, never the face-down dive of a man who launched himself)
    else if (key[j] === 'down' && j !== runner && j !== fin?.by && !(fin?.all || []).includes(j) && !(e.moves || []).some((m) => m.by === j && (m.kind === 'lunge' || m.kind === 'tackle'))) key[j] = 'downBack'; }); }
  return { P, key, ball, car: hold, carTeam: hold >= 11 ? 1 : 0, up, us, pair, lie, tkl };
}
// GM-30 bodies in contact are one picture: two (or three, a double team) who are in a matchup together are drawn as one
// group, touching and facing each other, eased into it over a quarter of a second as they meet and out of it as they
// part (never through each other). Two going at each other (a collision of rams) jolt apart at the hit and come back
// together. → each one's partner (-1 for nobody), P moved to touching
const TOUCH_AT = 0.9;
function touching(e, tt, i0, P, key) {
  const pair = P.map(() => -1); if (!e.links || tt <= 0) return pair;
  const L = e.links, n = L[0]?.length ?? 0, of = (j, i) => (L[j]?.[clamp(i, 0, n - 1)] ?? 0) - 1;
  const P0 = P.map((p) => p.slice());
  for (let j = 0; j < P.length; j++) {
    const q = of(j, i0); if (q < 0 || !P0[q]) continue; pair[j] = q;
    let a = 0; while (a < 3 && of(j, i0 - a - 1) === q) a++; let b = 0; while (b < 3 && of(j, i0 + b + 1) === q) b++; // (how long he has been in it, and has left in it, in tenths)
    const f = tt / 0.1 - i0, w = clamp(Math.min((a + f) / 2.5, (b + 1 - f) / 2.5, 1), 0, 1);
    const dx = P0[j][0] - P0[q][0], dy = P0[j][1] - P0[q][1], l = Math.hypot(dx, dy) || 1, mutual = of(q, i0) === j, sh = (l - TOUCH_AT) * (mutual ? 0.5 : 1) * w;
    P[j] = [P[j][0] - (dx / l) * sh, P[j][1] - (dy / l) * sh];
  }
  for (const m of e.moves || []) if (m.kind === 'ram' && tt > m.tt && tt < m.tt + 0.5) { const u = (tt - m.tt) / 0.5, k = clamp(0.05 * (m.v ?? 10), 0.2, 0.8) * Math.sin(Math.PI * u), /* (thrown back by how hard they came together) */ a = P[m.by], b = P[m.of]; if (!a || !b) continue; const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; P[m.by] = [a[0] + (dx / l) * k, a[1] + (dy / l) * k]; P[m.of] = [b[0] - (dx / l) * k, b[1] - (dy / l) * k]; if (u < 0.6) { key[m.by] = 'push'; key[m.of] = key[m.of] === 'run' ? 'push' : key[m.of]; } } // (the hit: both thrown back off it)
  return pair;
}
// a kneel (GR-17): the snap, and the quarterback down on a knee with it, the rest standing. A spike (GK-8): the snap,
// and the ball thrown straight down into the grass in front of him, bouncing up off it
function kneelScene(e, tt, ballOnly) {
  const F0 = formation(e), spike = e.o === 'spike', qb = [F0[QB][0] - (spike ? Math.min(tt, 0.3) * 1.5 : Math.min(tt, 0.6)), F0[QB][1]];
  const u = clamp((tt - 0.35) / 0.12, 0, 1), b = tt - 0.47;
  const ball = tt < 0.25 ? [lerp(-0.4, qb[0], tt / 0.25), e.w ?? MID, 0.6] : !spike ? [qb[0], qb[1], 0.6] : tt < 0.35 ? [qb[0], qb[1], 1.6] : b < 0 ? [qb[0] + u * 0.8, qb[1], lerp(1.9, 0.1, u)] : [qb[0] + 0.8 + b * 1.2, qb[1] + b * 0.6, Math.max(0.1, Math.abs(Math.sin(b * 5)) * 1.2 * Math.exp(-b * 2.5))];
  if (ballOnly) return { ball };
  const P = F0.map((p) => p.slice()), key = P.map((_, i) => (i >= 6 && i <= 14 ? (tt > 0 ? 'push' : 'low') : 'set')); P[QB] = qb;
  if (spike) { if (tt > 0.3) key[QB] = 'throw'; return { P, key, ball, car: tt < 0.4 ? QB : -1, carTeam: 0, up: {}, us: { [QB]: clamp((tt - 0.3) / 0.3, 0, 1) } }; }
  if (tt > 0.4) key[QB] = 'kneel';
  return { P, key, ball, car: QB, carTeam: 0, up: {} };
}
// a tackle at tt: fin (the move that ended it: when, and by whom), bp (the carrier's [d, w]); moves the tackler (and
// the two nearest, onto the pile) in P and sets their keys and how far off the ground they are (up). → { down: the
// carrier is going over, carrier: his key }
function tackle(fin, tt, bp, P, key, up, base = 0) {
  if (!fin || fin.by == null || fin.by < 0) return { down: false };
  const by = fin.by - base, hit = fin.tt, from = P[by];
  if (tt < hit - 0.9) return { down: false };
  const dir = [bp[0] - from[0], bp[1] - from[1]], l = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / l, uy = dir[1] / l;
  if (tt < hit - 0.28) { P[by] = toward(from, bp, Math.max(0, (tt - (hit - 0.9)) * 9)); key[by] = 'run'; return { down: false }; }
  // the launch: off the ground at the carrier, through where he was
  const u = clamp((tt - (hit - 0.28)) / 0.5, 0, 1);
  P[by] = [bp[0] - ux * (0.9 - u * 0.9), bp[1] - uy * (0.9 - u * 0.9)]; key[by] = u < 1 ? 'dive' : 'pile'; up[by] = u < 1 ? 0.45 * Math.sin(Math.PI * u) : 0.22; // (in the air at him, then lying on top of him)
  // the pile: the two nearest who are not him arrive over the next second and go in low over the top
  if (tt > hit) { const near = P.map((p, i) => [i, Math.hypot(p[0] - bp[0], p[1] - bp[1])]).filter(([i]) => i !== by && i >= 11 - base && i <= 21 - base).sort((a, c) => a[1] - c[1]).slice(0, 2);
    near.forEach(([i], n) => { const go = tt - hit - 0.2 - n * 0.3; if (go > 0) { P[i] = toward(P[i], [bp[0] + (n ? 0.6 : -0.5), bp[1] + (n ? -0.5 : 0.6)], go * 7); key[i] = go > 0.6 ? 'pile' : 'run'; } }); }
  return { down: tt >= hit - 0.05, carrier: tt < hit + 0.4 ? 'tumble' : tt > hit + 2.2 ? 'kneel' : 'down' };
}
// A kick (a kickoff, a free kick, a punt): the kicking side's and the receiving side's eleven, each [yl in the
// receiving side's yards, w], and the ball: off the tee (or the punter's foot), down where it lands, then with the
// returner. → { P (22: the kicking side's first), key, ball, rec }
// A place kick (a kickoff, a field goal, the try): a soccer-style kicker, never one who runs through the ball. He
// stands off it, back and to the side (35 degrees off the line of the kick), runs in on that line at his pace and
// lands his plant foot beside the ball as the kicking leg comes through: the foot meets the ball at kickT and only
// then does it go; he follows through a step or three up the field after it. bx, by: the ball on the tee or the
// hold; dir: which way along x the kick goes (+1, -1); far: how far back he starts. → { p, key, u: seconds from
// contact (the kick's swing is drawn by it) }
function placeKick(tt, kickT, bx, by, dir, far, fol) {
  const th = (35 * Math.PI) / 180, hit = [bx - dir * 0.45, by + 0.3], start = [hit[0] - dir * far * Math.cos(th), hit[1] + far * Math.sin(th)];
  const pace = far > 4 ? 6.2 : 3.2, Ta = far / pace, t0 = kickT - Ta, u = tt - kickT;
  if (tt < kickT) { const w = clamp((tt - t0) / Ta, 0, 1); return { p: [lerp(start[0], hit[0], w), lerp(start[1], hit[1], w)], key: tt < t0 ? 'set' : u < -0.2 ? 'run' : 'kick', u }; }
  const d = fol * (1 - Math.exp(-u / 0.45)); return { p: [hit[0] + dir * d, hit[1] - 0.2 * (d / fol)], key: u < 0.35 ? 'kick' : d < fol * 0.92 ? 'run' : 'set', u };
}
function kickScene(e, tt) {
  const punt = e.act === 'punt', rk = punt ? 1 - e.off : e.rec, P = [], key = [], us = {};
  // (GR-14b the snap back to him in 0.7 s, two steps up and the ball off his foot: at 2 s, the speed punt's at 1.85 s)
  const dep = e.depth ?? 15, kp = dep - 2.2, from = punt ? 100 - e.yl : e.kind === 'free' ? 80 : 65, land = e.land ?? 10, kickT = punt ? (e.call === 'speedpunt' ? 1.85 : 2.05) : 1.1, hang = punt ? 4.2 - kickT : 2.3, retAt = kickT + hang; /* (AN-49 the ball comes down when the engine has it caught, 4.2 s after the snap (returnAt's): a punt's hang of 3 s had it still 17 m up at the catch, and it jumped to the returner's hands) */
  // (GR-14a a punt let go: it bounces by its spin from where it came down, checking up, popping up and staying, rolling
  // on, or running off toward the sideline, until it stops, goes into the end zone or a gunner downs it)
  // (GR-14c every punt that comes down bounces: off its points, each hop lower and at its own odd interval, the spin
  // leaning how high and how far, out to where the engine says it stopped: e.roll on, e.rw across)
  const rolled = (u) => { const w = Math.min(1, (1 - Math.exp(-u / 0.8)) / 0.95), p = (e.roll ?? 0) * w, w0 = e.lw ?? (ret?.[0]?.[2] != null ? ret[0][2] : MID), sd = (e.land ?? 10) > 0 && (hash(e.t * 7) < 0.5) ? -1 : 1, w1 = e.rw ?? w0 + (e.spin === 'side' ? sd * (e.roll ?? 0) * 0.9 : 0);
    const f = 5 + hash(e.t * 13) * 4, f2 = 9 + hash(e.t * 17) * 5, up = e.spin === 'dead' ? 1.3 : e.spin === 'back' ? 0.7 : 1.0, h = up * (Math.abs(Math.sin(u * f)) * Math.exp(-u * 2.2) * 0.8 + Math.abs(Math.sin(u * f2 + 1.3)) * Math.exp(-u * 3.5) * 0.35);
    return [(e.land ?? 10) - p, w0 + (w1 - w0) * w, 0.15 + h]; };
  const ret = e.ret, who = e.who ?? WR3, bp = (tt2) => (tt2 < kickT ? (punt ? [tt2 < 0.7 ? lerp(from, from + dep - 0.5, tt2 / 0.7) : lerp(from + dep - 0.5, from + kp, clamp((tt2 - 0.7) / (kickT - 0.7), 0, 1)), MID, 0.8] : [from, MID, 0.2]) : tt2 < retAt ? [lerp(from + (punt ? kp : 0), land, (tt2 - kickT) / hang), MID + (((['fc', 'ret', 'muff'].includes(e.res) ? null : e.lw) ?? (ret?.[0]?.[2] != null ? ret[0][2] : MID)) - MID) * ((tt2 - kickT) / hang), 0.5 + Math.sin(Math.PI * (tt2 - kickT) / hang) * hang * 7] : ret ? [...along(ret.map(([x, y, w]) => [x - (punt ? 4.2 : 3.4) + retAt, y, w]), tt2), 1] : e.letGo || e.bounce ? rolled(tt2 - retAt) : [land, e.lw ?? MID, 0.2]); // (GK-36 to where it was aimed: e.lw, the sideline's)
  const ball = bp(tt), b2 = ball.slice(0, 2);
  // the kicking side: the kicker or punter, the rest across the field at the receiving side's 40 (a kickoff) or the line
  // GR-14 a punt: the punter fifteen back (backed up, as deep as the end line lets him: e.depth) takes the snap and kicks it; the gunners split wide go at the snap, straight
  // for the returner, there (as close as they got: e.gap) as it comes down; the rest release after the kick and come
  // down the field in lanes. The receiving side's line turns and drops back to form the return
  if (punt) {
    const rw = ret?.[0]?.[2] ?? MID, who0 = [land, rw], dA = e.res === 'fc' ? 1.8 : e.res === 'ret' || e.res === 'muff' ? Math.max(2, e.gap ?? 6) : 0.8;
    for (let i = 0; i < 11; i++) {
      const lane = MID + (i - 5) * 1.8 * (i === 1 || i === 2 ? 0 : 1) + (i === 1 ? -20 : i === 2 ? 20 : 0), start = i === 0 ? [from + (e.depth ?? 15), MID] : [from + 0.5, clamp(lane, 2, WID - 2)];
      let p = start, k2 = 'set';
      if (i === 0) { p = tt < 0.7 ? start : tt < kickT ? toward(start, [from + kp, MID], (tt - 0.7) * (2.2 / (kickT - 0.7))) : toward([from + kp, MID], [from, MID], (tt - kickT) * 3); k2 = Math.abs(tt - kickT) < 0.3 ? 'kick' : tt > kickT + 0.3 ? 'run' : 'set'; }
      else { const gun = i === 1 || (i === 2 && e.call !== 'speedpunt'), t0 = gun ? 0.15 : kickT + 0.2, /* (GR-14b max protect: one gunner, the other stays in to block) */ goal = gun ? (e.letGo && tt > retAt ? b2 : who0) : [land + 7 + (i % 3) * 3, clamp(rw + (i - 6.5) * 4, 3, WID - 3)], far = Math.hypot(goal[0] - start[0], goal[1] - start[1]) - (gun ? dA : 0);
        const v = gun ? far / Math.max(0.5, retAt - t0) : 6 + hash(i) * 1.5, run = clamp((tt - t0) * v, 0, far); p = toward(start, goal, run); k2 = tt > t0 && run < far - 0.05 ? 'run' : 'set'; }
      P.push(p); key.push(k2);
    }
    for (let i = 0; i < 11; i++) {
      if (i === 10 && e.letGo) { P.push([land + 3 + Math.min(2, Math.max(0, tt - retAt + 1)), rw]); key.push('set'); continue; } // (he lets it go: steps off it, waving his men away)
      if (i === 10) { const fair = e.res === 'fc', u = tt - retAt; P.push(who0.slice()); key.push(fair && u > -1.7 && u < -0.35 ? 'fair' : u > -0.6 && u < 0.25 && e.res !== 'tb' && e.res !== 'down' && e.res !== 'oob' ? 'catch' : 'set'); continue; }
      const start = [from - 1.5, clamp(MID + (i - 4.5) * 2, 2, WID - 2)], goal = [land + 10 + (i % 3) * 2, clamp(rw + (i - 4.5) * 3, 3, WID - 3)], far = Math.hypot(goal[0] - start[0], goal[1] - start[1]), run = clamp((tt - kickT - 0.3) * 6, 0, far);
      P.push(toward(start, goal, run)); key.push(run > 0 && run < far - 0.05 ? 'run' : 'set');
    }
    if (!ret && tt > retAt && e.res === 'tb') key[21] = 'set';
    const hold = e.res === 'fc' && tt >= retAt ? [land, rw, 1] : null; /* (AN-49 in his hands as it comes down to them, not a twentieth before) */
    return { P, key, ball: hold || ball, rec: rk, up: {} };
  }
  for (let i = 0; i < 11; i++) {
    const lane = 4 + (i / 10) * (WID - 8), start = punt ? (i === 0 ? [from + 14, MID] : [from + 0.5, MID + (i - 5) * 1.8]) : i === 0 ? [from + 4, MID] : [40, lane];
    // (GR-2 the ten hold their marks until the ball is down; the kicker follows through a few steps and jogs; on a ball
    // left live in the end zone the nearest of the cover runs on to it and falls on it)
    const go = Math.max(0, tt - (punt ? kickT - 0.5 : retAt)), fall = e.res === 'live' && i === 1, goal = fall ? [Math.min(land, -1), MID] : b2, lim = e.res === 'tb' && !fall ? 12 : 99, pk = i === 0 && !punt ? placeKick(tt, kickT, from, MID, -1, 7, 4) : null, p = pk ? pk.p : toward(start, goal, Math.min(lim, go * (6.2 + hash(i) * 2)));
    const there = i > 0 && Math.hypot(goal[0] - p[0], goal[1] - p[1]) < 0.6; P.push(p); if (pk) { key.push(pk.key); us[0] = pk.u; continue; } key.push(i === 0 && Math.abs(tt - kickT) < 0.3 ? 'kick' : fall && there ? 'down' : (go > 0 && !there && (i > 0 ? go * 6 < lim : tt - kickT < 1)) || (i === 0 && tt < kickT) ? 'run' : 'set');
  }
  // the receiving side: five on its 35, four in the setup zone, the returners in the landing zone (GR-2); for a punt,
  // the line and the returner deep
  for (let i = 0; i < 11; i++) {
    const r = i === 10 ? who : i, start = punt ? (i === 10 ? [land, ret?.[0]?.[2] ?? MID] : [from - 1.5, MID + (i - 5) * 2]) : i < 5 ? [35, 6 + i * 10] : i < 9 ? [30, 10 + (i - 5) * 11] : [i === 9 ? 12 : land, i === 9 ? MID - 8 : MID];
    let p, k2 = 'set';
    if (i === 10 && ret && tt >= retAt) { p = b2; k2 = 'run'; } else if (i === 10 && e.late != null) { const g0 = retAt + e.late; p = toward(start, [Math.min(land, -0.5), ball[1]], Math.max(0, tt - g0) * 7); k2 = tt > g0 ? 'run' : 'set'; } /* (GR-2c he read it going out the back, and only went once he saw it had not) */ else if (i === 10) { p = toward(start, [land, ball[1]], Math.max(0, tt - kickT) * 4); k2 = tt > retAt - 0.6 && tt < retAt + 0.2 ? 'catch' : 'set'; } else { const g1 = punt ? kickT + 0.6 : retAt; p = tt < g1 ? start : toward(start, [lerp(start[0], b2[0], 0.6), lerp(start[1], b2[1], 0.5)], (tt - g1) * 6); k2 = tt > g1 ? 'run' : 'set'; } /* (GR-2 the setup zone holds until it is down) */
    P.push(p); key.push(k2); void r;
  }
  const up = {};
  if (ret && e.moves) { const fin = e.moves.find((m) => m.kind === 'tackle'), T = fin && tackle({ ...fin, by: clamp(fin.by - 11, 1, 10) }, tt, b2, P, key, up); if (T?.down) key[21] = T.carrier; }
  if (!ret && tt > retAt && (e.res === 'tb' || e.res === 'fc')) key[21] = e.res === 'tb' ? 'kneel' : 'catch';
  return { P, key, ball, rec: rk, up, us };
}
// A field goal or the extra point: the snap to the holder seven yards back, the kick, the ball on its way to the
// posts (through or wide). → { P (the kicking side's eleven, then the defence's), key, ball }
function fgScene(e, tt) {
  const P = [], key = [], kickT = 1.05, flight = 1.4, d = (e.dist ?? 33) - 17 - (100 - e.yl), good = e.good;
  const toD = 100 - e.yl + END, side = good ? 0 : (hash(e.t * 13 + 1) < 0.5 ? -1 : 1) * (HALF_BAR + 1.2), short = !good && e.dist > 45 && hash(e.t * 3) < 0.4;
  const pk = placeKick(tt, kickT, -7, MID, 1, 3, 1.5), us = { 0: pk.u };
  for (let i = 0; i < 11; i++) { const p = i === 0 ? pk.p : i === 1 ? [-7.3, MID - 0.9] : [-0.8, MID + (i - 6) * 1.1]; P.push(p); key.push(i === 0 ? pk.key : i === 1 ? 'kneel' : 'push'); } // (the holder kneels beside the spot, the ball under his finger)
  for (let i = 0; i < 11; i++) { P.push([0.9 + (tt > 0.3 ? Math.min(1.5, tt) : 0), MID + (i - 5) * 1.2]); key.push(i === 5 && tt > kickT - 0.2 && tt < kickT + 0.4 ? 'jump' : 'push'); }
  let ball, hit = null;
  if (tt < 0.35) ball = [lerp(0, -7, tt / 0.35), MID, 0.5]; else if (tt < kickT) ball = [-7, MID, 0.3];
  else if (short) { const u = clamp((tt - kickT) / flight, 0, 1.3); ball = [lerp(-7, toD - 4, u), MID + side * u, u <= 1 ? 0.3 + Math.sin(Math.PI * u * 0.62) * 3.2 : Math.max(0.2, BAR - (u - 1) * 6)]; }
  else ({ ball, hit } = kickArc(Math.max(0, (tt - kickT) / flight), -7, toD, MID, side, BAR + 3.5, flight)); // (through or wide, on into the net: GF-3)
  void d; return { P, key, ball, hit, us };
}
// GM-31d the developer's rings (the remote's ◎): a man as the engine sees him at tt — his BODY (by his power), his
// REACH (arms and lunge, out with his speed), his LOOK (how far he reads, narrowing with his speed) as a span ahead of
// him, the line to the point he is steering at with a dot along it for how far through reading the play he is, and
// how fast he can turn there (the wedge his heading can swing through in half a second at his speed, by his agility),
// and his DIVE (dashed: past his arms, how far he can lay out at his pace, GM-31e).
// All in the world, on the grass. → { at, body, reach, look, aim, read, head (unit), turn (radians in half a second) }
function ringsAt(e, tt, i, k, q) {
  const n = e.ball.length / 3, j = clamp(Math.round(tt / 0.1), 0, n - 1), tr = e.tracks[i], R = e.rings[i], j0 = Math.max(0, j - 1), j1 = Math.min(n - 1, j + 1);
  const p = at(k, q, e.yl + tr[j * 2], tr[j * 2 + 1]), p0 = at(k, q, e.yl + tr[j0 * 2], tr[j0 * 2 + 1]), p1 = at(k, q, e.yl + tr[j1 * 2], tr[j1 * 2 + 1]);
  const vx = (p1[0] - p0[0]) / ((j1 - j0 || 1) * 0.1), vz = (p1[1] - p0[1]) / ((j1 - j0 || 1) * 0.1), v = Math.hypot(vx, vz);
  const am = e.aims?.[i], aim = am ? at(k, q, e.yl + am[j * 2], am[j * 2 + 1]) : null, ah = aim ? [aim[0] - p[0], aim[1] - p[1]] : [0, 0], al = Math.hypot(ah[0], ah[1]);
  const head = v > 0.4 ? [vx / v, vz / v] : al > 0.3 ? [ah[0] / al, ah[1] / al] : [k === 0 ? 1 : -1, 0];
  // (PS-11 a play sim's snap carries the engine's own rings every tenth: those, not worked out again from the rings' makings)
  const X5 = e.ringT?.[i]; if (X5) { const x = Math.min(j, X5.length / 5 - 1) * 5; return { at: p, body: R[0], reach: X5[x], dive: X5[x + 2], look: X5[x + 1], aim, read: X5[x + 4], head, turn: X5[x + 3] }; }
  return { at: p, body: R[0], reach: R[1] + (R[5] ?? 0.06) * v, dive: R[7] != null ? Math.max(R[1] + (R[5] ?? 0.06) * v, R[7] + R[6] * v) : R[1] + (R[5] ?? 0.06) * v + (R[6] ?? 0) * v, /* (GM-45d the layout past his centre and his flight's ground) */ look: R[2] * (1 - 0.6 * clamp(v / R[3], 0, 1)), aim, read: e.reads ? +e.reads[i][j] / 9 : null, head, turn: Math.min(Math.PI, (v > 0.5 ? R[4] / v : R[4] / 0.5) * 0.5) };
}
function drawRings(scr, c, A, ball) {
  const Y = 0.04, ring = (o, r, col, a0 = 0, a1 = 2 * Math.PI, n = 28) => { let pv = null; for (let s2 = 0; s2 <= n; s2++) { const a = a0 + ((a1 - a0) * s2) / n, pt = [o[0] + Math.cos(a) * r, Y, o[1] + Math.sin(a) * r]; if (pv) line3(scr, c, pv, pt, col); pv = pt; } };
  // (1: the man with the ball (nearest it) whole, and the bodies and reaches round him; 2: everyone whole)
  if (DEBUG.pick) return pickedRings(scr, c, A.filter((a) => a.dbg), ring, Y);
  const men = A.filter((a) => a.dbg); if (!men.length) return; const near = (a) => (ball ? Math.hypot(a.dbg.at[0] - ball[0], a.dbg.at[1] - ball[1]) : 0), me = men.reduce((p, q) => (near(q) < near(p) ? q : p));
  for (const a of men) { const g = a.dbg, o = g.at, hd = Math.atan2(g.head[1], g.head[0]), whole = DEBUG.rings === 2 || a === me;
    if (!whole && Math.hypot(o[0] - me.dbg.at[0], o[1] - me.dbg.at[1]) > 7) continue;
    ring(o, g.body, K); ring(o, g.reach, W); // (his body; his reach)
    if (g.dive > g.reach + 0.15) for (let d2 = 0; d2 < 18; d2++) ring(o, g.dive, H, (d2 * 2 * Math.PI) / 18, ((d2 + 0.5) * 2 * Math.PI) / 18, 2); // (GM-31e his dive, dashed: how far past his arms he can lay out at his pace)
    if (!whole) continue;
    ring(o, g.look, H, hd - 1.05, hd + 1.05, 20); line3(scr, c, [o[0], Y, o[1]], [o[0] + Math.cos(hd - 1.05) * g.look, Y, o[1] + Math.sin(hd - 1.05) * g.look], H); line3(scr, c, [o[0], Y, o[1]], [o[0] + Math.cos(hd + 1.05) * g.look, Y, o[1] + Math.sin(hd + 1.05) * g.look], H); // (his look, the span ahead of him)
    for (const sg of [-1, 1]) line3(scr, c, [o[0], Y, o[1]], [o[0] + Math.cos(hd + sg * g.turn) * g.reach * 1.6, Y, o[1] + Math.sin(hd + sg * g.turn) * g.reach * 1.6], S); // (how far round he can turn in half a second)
    if (g.aim) { line3(scr, c, [o[0], Y, o[1]], [g.aim[0], Y, g.aim[1]], S); if (g.read != null) { const u = g.read, s2 = onScreen(c, [o[0] + (g.aim[0] - o[0]) * u, Y, o[1] + (g.aim[1] - o[1]) * u]); if (s2) scr.rect(Math.round(s2[0]) - 1, Math.round(s2[1]) - 1, 3, 3, u >= 0.99 ? W : K); } } } // (where he steers; the dot: how far through his read)
}
// PS-11 the play sim's picked men's rings, each kind shown or not (DEBUG.pick: { men: places 0 … 21, show: { body,
// reach, dive, look, read, turn, touch } }): the look a range all round him, as the engine has it; where his rings meet
// another man's, bodies touching (a solid line), a reach on a body (dashed)
function pickedRings(scr, c, men, ring, Y) {
  const { men: on, show } = DEBUG.pick, seg = (p, q, col, dash = false) => { if (!dash) return line3(scr, c, [p[0], Y, p[1]], [q[0], Y, q[1]], col); for (let k = 0; k < 8; k += 2) line3(scr, c, [p[0] + (q[0] - p[0]) * k / 8, Y, p[1] + (q[1] - p[1]) * k / 8], [p[0] + (q[0] - p[0]) * (k + 1) / 8, Y, p[1] + (q[1] - p[1]) * (k + 1) / 8], col); };
  for (const a of men) { if (!on.has(a.i)) continue; const g = a.dbg, o = g.at, hd = Math.atan2(g.head[1], g.head[0]);
    if (show.look) for (let d2 = 0; d2 < 30; d2++) ring(o, g.look, H, (d2 * 2 * Math.PI) / 30, ((d2 + 0.3) * 2 * Math.PI) / 30, 1);
    if (show.dive && a.i >= 11 && g.dive > g.reach + 0.15) for (let d2 = 0; d2 < 18; d2++) ring(o, g.dive, H, (d2 * 2 * Math.PI) / 18, ((d2 + 0.5) * 2 * Math.PI) / 18, 2);
    if (show.reach) ring(o, g.reach, W); if (show.body) ring(o, g.body, K);
    if (show.read && g.read != null) ring(o, g.body + 0.15, g.read >= 0.99 ? W : E, -Math.PI / 2, -Math.PI / 2 + g.read * 2 * Math.PI, 16);
    if (show.turn) for (const sg of [-1, 1]) seg(o, [o[0] + Math.cos(hd + sg * g.turn) * g.reach * 1.6, o[1] + Math.sin(hd + sg * g.turn) * g.reach * 1.6], S);
    if (show.touch) for (const b of men) { if (b === a) continue; const q = b.dbg.at, dist = Math.hypot(q[0] - o[0], q[1] - o[1]); if (dist <= g.body + b.dbg.body) seg(o, q, W); else if ((a.i < 11) !== (b.i < 11) && (dist <= g.reach + b.dbg.body || dist <= b.dbg.reach + g.body)) seg(o, q, H, true); } }
}
// where the play stands at tt (any kind): the twenty-two in the world, their poses and headings, and the ball
function playAt(e, tt, q) {
  if (e.act === 'snap') { const s = snapScene(e, tt), k = e.off; return { list: s.P.map((p, i) => ({ team: i < 11 ? k : 1 - k, i, at: at(k, q, e.yl + p[0], p[1]), dbg: DEBUG.rings && e.rings ? ringsAt(e, tt, i, k, q) : null, tkl: s.tkl?.[i], key: s.key[i], up: s.up?.[i] || 0, pair: s.pair?.[i] ?? -1, lie: s.lie?.[i] && LYING.has(s.key[i]) ? at(k, q, e.yl + s.lie[i][0], s.lie[i][1]) : null })), ball: [...at(k, q, e.yl + s.ball[0], s.ball[1]), s.ball[2]], car: s.car >= 0 ? s.car : null, team: k, carTeam: s.carTeam ? 1 - k : k, us: s.us };
  }
  if (e.act === 'fg') { const s = fgScene(e, tt), k = e.off, net = { sg: Math.sign(at(k, q, 100, MID)[0]), hit: s.hit && { ...s.hit, z: at(k, q, e.yl, s.hit.z)[1] } }; return { net, list: s.P.map((p, i) => ({ team: i < 11 ? k : 1 - k, i: i < 11 ? [K_AT, P_AT, 6, 7, 8, 9, 10, TE, 2, 3, 4][i] : 11 + (i - 11), at: at(k, q, e.yl + p[0], p[1]), key: s.key[i], ...(i >= 2 ? { head: at(k, q, e.yl + p[0] + (i < 11 ? 10 : -10), p[1]) } : {}) })), ball: [...at(k, q, e.yl + s.ball[0], s.ball[1]), s.ball[2]], team: k, us: s.us }; } // (the protection faces the rush, downfield, and the rush faces back at the kick: never turned to the camera for the ball behind them)
  if (e.tracks) return returnAt(e, tt, q);
  const s = kickScene(e, tt), rk = s.rec, kk = 1 - rk;
  return { list: s.P.map((p, i) => ({ team: i < 11 ? kk : rk, i: i < 11 ? (i === 0 ? (e.act === 'punt' ? P_AT : K_AT) : 11 + i) : i === 21 ? e.who ?? WR3 : 11 + (i - 11), at: at(rk, q, p[0], p[1]), key: s.key[i], up: s.up?.[i] || 0 })), ball: [...at(rk, q, s.ball[0], s.ball[1]), s.ball[2]], team: rk, us: s.us, ...kickHolder(s, e, rk) };
}
// GK-10 at the line before the snap (sb: seconds before it): everyone set where the snap has them, but for what the
// reads move: a man shifting or in motion along the line (his man going with him when the coverage showed man), the
// free safety creeping down and back as the defence shows its look, the passer, the centre or the middle backer up
// pointing out a check
const POINTS = { check: 0, slide: 8, dcheck: 16 };
function preAt(e, sb, q) {
  const s = snapScene(e, 0), k = e.off, P = s.P.map((p) => p.slice()), key = s.key.slice();
  // (GK-10b the shifts, the motion and the safety's creep are the engine's pre-snap routes: each man where his own run
  // has him, a tenth at a time (x.path), his cover with him (x.cpath); before his first move, where it starts)
  const pre = (e.pre || []).filter((x) => x.path).sort((a, b) => b.s - a.s), samp = (pth, u) => { const n = pth.length / 2, f = clamp(u / 0.1, 0, n - 1), i0 = Math.floor(f), w = f - i0, i1 = Math.min(n - 1, i0 + 1); return [lerp(pth[i0 * 2], pth[i1 * 2], w), lerp(pth[i0 * 2 + 1], pth[i1 * 2 + 1], w)]; };
  const firstOf = new Map(); for (const x of pre.slice().reverse()) { firstOf.set(x.who, x.path); if (x.cpath) firstOf.set(x.cov, x.cpath); }
  for (const x of pre.slice().reverse()) { /* (the earliest first, so each man's start is his first move's) */ if (firstOf.get(x.who) === x.path) P[x.who] = [x.path[0], x.path[1]]; if (x.cpath && firstOf.get(x.cov) === x.cpath) P[x.cov] = [x.cpath[0], x.cpath[1]]; }
  for (const x of pre) { const u = x.s - sb; if (u < 0) continue; P[x.who] = samp(x.path, u); if (x.cpath) P[x.cov] = samp(x.cpath, u); if (u < x.dur && x.kind !== 'look') key[x.who] = 'run'; }
  for (const x of e.pre || []) { const u = clamp((x.s - sb) / x.dur, 0, 1); if (POINTS[x.kind] != null && u > 0 && u < 1 && Math.floor(sb * 1.6) % 2 === 0) key[POINTS[x.kind] ?? x.who] = 'coach'; }
  return { list: P.map((p, i) => ({ team: i < 11 ? k : 1 - k, i, at: at(k, q, e.yl + p[0], p[1]), key: key[i], up: 0 })), ball: [...at(k, q, e.yl + s.ball[0], s.ball[1]), s.ball[2]], car: s.car >= 0 ? s.car : null, team: k, carTeam: k, us: s.us };
}
// who has a kick in his hands: the punter before he kicks it, the returner once he has it (by who is nearest the
// ball, near enough to hold it); nobody while it is in the air or on the tee
function kickHolder(s, e, rk) {
  const d = (j) => Math.hypot(s.P[j][0] - s.ball[0], s.P[j][1] - s.ball[1]), ret = d(21) < d(0);
  return s.ball[2] > 1.6 || Math.min(d(0), d(21)) > 1.2 || (!ret && e.act !== 'punt') ? { car: null } : ret ? { car: e.who ?? WR3, carTeam: rk } : { car: P_AT, carTeam: 1 - rk };
}
// a returned kick (GM-19): the kick as kickScene has it till he catches it, the twenty-two easing from their places
// to where the return starts; from the catch, the return as the engine played it (the return unit first, its men by
// e.rix's squad places, then the cover unit)
function returnAt(e, tt, q) {
  const punt = e.act === 'punt', rk = punt ? 1 - e.off : e.rec, kk = 1 - rk, land = e.land ?? 10, retAt = punt ? 4.2 : 3.4, ks = kickScene(e, Math.min(tt, retAt - 0.01));
  const { n, i0, ball: b0, P } = sampled(e, tt - retAt, land), up = {};
  const key = e.states.map((st) => KEY_OF[st[i0]] || 'set');
  let us;
  if (tt < retAt) { const kT = punt ? 1.2 : 1.1, v = ease(clamp((tt - kT) / (retAt - kT), 0, 1)), from = [...ks.P.slice(11, 22).reverse(), ...ks.P.slice(0, 11)], fk = [...ks.key.slice(11, 22).reverse(), ...ks.key.slice(0, 11)]; // (the receiving side's returner is kickScene's last; the kicking side its first eleven)
    // (GR-2 nobody goes till the ball is kicked: until then each is where the kick has him, the kicker running in on it;
    // after it they go to where the return finds them)
    // (GR-2 a kickoff: nobody on either side moves until the ball comes down in the landing zone or is caught there;
    // each stands on the mark the return starts him from. Only the kicker, following through, and the returner going
    // under the ball move. A punt's coverage goes at the snap)
    P.forEach((p, j) => { if (!punt && j !== 0 && j !== 11) { key[j] = 'set'; return; } const a = from[j] || p; P[j] = [lerp(a[0], p[0], v), lerp(a[1], p[1], v)]; key[j] = tt < kT ? fk[j] || 'set' : tt > retAt - 1.2 || v > 0.05 ? 'run' : 'set'; }); key[0] = tt > retAt - 0.6 ? 'catch' : key[0];
    if (!punt && ks.us?.[0] != null && ks.us[0] < 0.35) { P[11] = from[11]; key[11] = fk[11]; us = { 11: ks.us[0] }; } }
  const fin = (e.moves || []).find((m) => m.kind === 'tackle'), end = retAt + (n - 1) * 0.1;
  if (fin && tt >= fin.tt - 0.25) { const v = clamp((tt - fin.tt + 0.25) / 0.45, 0, 1); key[fin.by] = v < 1 ? 'dive' : 'pile'; up[fin.by] = v < 1 ? 0.4 * Math.sin(Math.PI * v) : 0.22; key[fin.of] = tt < fin.tt + 0.35 ? 'tumble' : 'down'; }
  if (e.td && tt >= end - 0.2) key[0] = 'up';
  const ball = tt < retAt ? ks.ball : b0;
  const [ox, dx] = e.rix;
  return { list: P.map((p, j) => ({ team: j < 11 ? rk : kk, i: j < 11 ? ox[j] : dx[j - 11], at: at(rk, q, p[0], p[1]), key: key[j], up: up[j] || 0 })), ball: [...at(rk, q, ball[0], ball[1]), ball[2]], team: rk, us, car: tt >= retAt && ball[2] <= 1.4 ? e.who : null };
}
// just the ball at tt, in the world (for where the camera looks: no one else worked out for a snap)
// GB-17 between plays, as it is on the field: from where the last play left everyone (the pile getting up, a man
// celebrating, two who ended up in each other's faces giving each other a shove), the offence walks back to its huddle
// behind the ball and the defence to its own side; at the break the offence walks up to the line and both sides set,
// in time for the snap. Played out once for each gap between plays, a tenth of a second at a time: each walks (jogs,
// if it is far) to where he is going, and steps round anyone in his way rather than through him. plan: { p: the last
// play, e: the next, after: how far after its end the walk starts (s), brk: when the huddle breaks, line: when they
// must be set (s from the start) }
const BETWEEN = new Map(), WALK = 1.7, JOG = 3.4, ROOM = 1.05;
function betweenPlan(plan) {
  const key = `${plan.p.t}:${plan.p.q}:${plan.e.t}:${plan.brk}:${plan.line}`; let P = BETWEEN.get(key); if (P) return P;
  if (BETWEEN.size > 40) BETWEEN.clear();
  const { p, e } = plan, end = playAt(p, (p.rt || 2) + plan.after, p.q), fm = playAt(e, 0, e.q), sgn = GI.dirOf(e.off, e.q), los = [fm.ball[0], fm.ball[1]];
  const idOf = (a) => `${a.team}:${a.i}`, from = new Map(end.list.map((a) => [idOf(a), a])), N = fm.list.length, hx = los[0] - sgn * 8;
  const r = (n) => hash(e.t * 0.37 + n * 17.13 + e.q * 3.1);
  const men = fm.list.map((a, n) => { const st = from.get(idOf(a)) || { at: [a.at[0] - sgn * 6, a.at[1]], key: 'set' }, off = a.team === e.off;
    const hud = off ? (a.i === QB ? [hx + sgn * 0.7, los[1]] : (() => { const k = [...Array(11).keys()].filter((j) => j !== QB).indexOf(a.i), ang = Math.PI * (0.25 + (1.5 * k) / 9); return [hx + Math.cos(ang) * 2.2 * sgn, los[1] + Math.sin(ang) * 2.2]; })())
      : [a.at[0] + sgn * (2.5 + r(n) * 2), los[1] + (a.at[1] - los[1]) * 0.75];
    return { a, off, n, p: st.at.slice(), end: st.key, up: LYING.has(st.key) ? 0.7 + r(n + 40) * 1.2 : 0, hud, set: a.at, fkey: a.key, rel: false };
  });
  // GB-20b the personnel changing in the picture: where the man in a place for the next snap is not the one who played
  // the last (the play wants a fullback, a second end, a fourth receiver), the new man jogs on from his sideline to the
  // huddle and the man he replaces jogs off to it, each at his own pace
  // (both sides: the offence's personnel for the call, the defence's package for it, e.lu: who is on, place by place)
  const personOf = (ev, team, slot) => ev?.lu?.[team]?.[slot] ?? (ev?.off === team ? ev?.subs?.[slot] : null) ?? slot, benchZ = (tm) => (tm === 0 ? 1 : -1) * (MID + 3.2);
  for (const x of men.slice()) { if (p.act !== 'snap' || e.act !== 'snap' || (p.off === e.off) !== true) continue; const was = personOf(p, x.a.team, x.a.i), now = personOf(e, x.a.team, x.a.i); if (was === now) continue;
    const z = benchZ(x.a.team), pace = JOG * (0.75 + 0.5 * r(x.n + 77));
    men.push({ a: { team: x.a.team, i: was }, raw: was, off: x.off, n: men.length, p: x.p.slice(), end: x.end, up: x.up, hud: [x.p[0] - sgn * 2, z], set: [x.p[0] - sgn * 2, z], fkey: 'set', leaving: true, pace });
    x.raw = now; x.pace = pace; x.p = [los[0] - (x.off ? sgn : -sgn) * (3 + r(x.n + 5) * 6), z]; x.up = 0; x.end = 'run'; } // (on from his own side of the ball)
  // (a shove: two of the other sides who finished the play on top of each other, now and then)
  const pairs = []; for (const x of men) for (const y of men) if (x.off && !y.off && !x.up && !y.up && Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1]) < 1.6 && pairs.length < 1 && r(x.n * 3 + y.n) < 0.35) { pairs.push([x, y]); x.shove = y; y.shove = x; }
  const cel = p.act === 'snap' && p.first && (p.yds ?? 0) >= 8 ? men.find((x) => x.off && x.a.i === p.car) : null;
  // GA-7 nobody pops up: a man down gets up, often helped up by a team-mate who was near (he jogs over, reaches down,
  // takes his hand and pulls as the other comes up through the kneel, the two as one); else up through the kneel on
  // his own. He lies until then (the whistle, the pile coming apart)
  for (const x of men) if (x.up > 0) x.rise = 1.15;
  for (const x of men.filter((y) => y.up > 0).sort((a, b) => a.up - b.up)) { if (r(x.n + 91) > 0.68) continue;
    const h = men.filter((y) => y !== x && y.a.team === x.a.team && !y.up && !y.shove && !y.leaving && y !== cel && !y.helping && Math.hypot(y.p[0] - x.p[0], y.p[1] - x.p[1]) < 7).sort((a, b) => Math.hypot(a.p[0] - x.p[0], a.p[1] - x.p[1]) - Math.hypot(b.p[0] - x.p[0], b.p[1] - x.p[1]))[0]; if (!h) continue;
    const dx = h.p[0] - x.p[0], dz = h.p[1] - x.p[1], l = Math.hypot(dx, dz) || 1; h.helpAt = [x.p[0] + (dx / l) * 0.85, x.p[1] + (dz / l) * 0.85]; h.helping = x; x.helper = h; x.rise = 0.9;
    x.up = Math.max(x.up, Math.max(0, l - 0.85) / JOG + 0.35); } // (he lies until his team-mate is there)
  const steps = Math.ceil(plan.line / 0.1) + 2, pos = [], keys = [], heads = [], gus = [], pairs2 = [];
  for (let k = 0; k < steps; k++) {
    const t = k * 0.1, brk = t >= plan.brk;
    for (const x of men) {
      let goal = brk ? x.set : x.off ? x.hud : x.hud, v = 0;
      const d = Math.hypot(goal[0] - x.p[0], goal[1] - x.p[1]); x.gu = null; x.pr = -1;
      if (x.helping && t < x.helping.up + x.helping.rise) { const hx2 = x.helpAt, d2 = Math.hypot(hx2[0] - x.p[0], hx2[1] - x.p[1]);
        if (t < x.helping.up) { const st = Math.min(d2, JOG * 0.1); if (d2 > 0.05) { x.p[0] += ((hx2[0] - x.p[0]) / d2) * st; x.p[1] += ((hx2[1] - x.p[1]) / d2) * st; } x.v = d2 > 0.3 ? JOG : 0; x.key = d2 > 0.3 ? 'run' : 'help'; x.gu = 0; x.hd = d2 > 0.3 ? hx2 : x.helping.p; }
        else { x.v = 0; x.key = 'help'; x.gu = (t - x.helping.up) / x.helping.rise; x.hd = x.helping.p; x.pr = men.indexOf(x.helping); }
        continue; }
      if (t < x.up) { x.key = x.end; x.v = 0; continue; }
      if (x.rise && t < x.up + x.rise) { x.key = 'getup'; x.gu = (t - x.up) / x.rise; x.v = 0; x.pr = x.helper ? men.indexOf(x.helper) : -1; if (x.helper) x.hd = x.helper.p; continue; }
      if (x.shove && t < 1.6) { x.key = 'push'; x.v = 0; x.hd = x.shove.p; continue; }
      if (x === cel && t < 1.4) { x.key = 'up'; x.v = 0; continue; }
      if (x.leaving) goal = x.hud;
      const was = (x.v ?? 0) > 0; // (AN-49 a man stood stays stood till he is well off his mark: nudged by a neighbour he holds, not a step there and back each tenth)
      if (brk && !x.leaving) v = d > (was || plan.line - t < 0.9 ? 0.15 : 0.35) ? clamp(d / Math.max(0.3, plan.line - t - 0.3), WALK * 0.7, 7) : 0;
      else v = d > (was ? 0.25 : 0.7) ? (x.pace ?? (d > 12 ? JOG : WALK)) : 0;
      // (AN-49 he gets going, slows to his mark and turns round with his weight: his speed changes by no more than a body
      // can in a tenth (ACC), and he slows to arrive; going back the way he came he slows to a stop first, so he turns as
      // he gets going again, never reversed on the spot)
      const ACC = 7, sp = d > 0 ? Math.min(v, Math.sqrt(2 * ACC * Math.max(0, d - 0.05)) + (v > 0 ? 0.3 : 0)) : 0, want = d > 0 ? [((goal[0] - x.p[0]) / d) * sp, ((goal[1] - x.p[1]) / d) * sp] : [0, 0];
      x.vel ??= [0, 0]; { const dv = [want[0] - x.vel[0], want[1] - x.vel[1]], dl = Math.hypot(dv[0], dv[1]), m = ACC * 0.1; if (dl > m) { dv[0] *= m / dl; dv[1] *= m / dl; } x.vel[0] += dv[0]; x.vel[1] += dv[1]; }
      { let st = [x.vel[0] * 0.1, x.vel[1] * 0.1]; const sl = Math.hypot(st[0], st[1]); if (sl > d && (st[0] * (goal[0] - x.p[0]) + st[1] * (goal[1] - x.p[1])) > 0) { st = [goal[0] - x.p[0], goal[1] - x.p[1]]; x.vel = [st[0] * 10 * 0.5, st[1] * 10 * 0.5]; } x.p[0] += st[0]; x.p[1] += st[1]; }
      const vs = Math.hypot(x.vel[0], x.vel[1]);
      { const hud = x.off ? [hx, los[1]] : [los[0], los[1]], up = [x.p[0] + sgn * (x.off ? 5 : -5), x.p[1]]; x.v = v; x.hd = brk ? turnTo(x.p, hud, up, smooth01((t - plan.brk) / 0.5)) : hud; } /* (the way he faces stood: going, the picture turns him to his way by his pace; out of the huddle he turns from it to the field over half a second, AN-49) */
      x.key = vs > 0.5 ? 'run' : x.leaving ? 'set' : brk ? x.fkey : x.off ? (x.a.i === QB ? 'coach' : 'huddle') : 'set';
    }
    // (room: nobody walks through anybody; each pair too close steps apart, the one still standing the less)
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const x = men[i], y = men[j]; if (x.shove === y) continue; if (brk && !x.leaving && !y.leaving && Math.hypot(x.set[0] - x.p[0], x.set[1] - x.p[1]) < 0.8 && Math.hypot(y.set[0] - y.p[0], y.set[1] - y.p[1]) < 0.8) continue; /* (AN-49 two men at their marks for the snap are not shoved off them: their marks are set apart already, and the shove had them walking off and back on, turning round each time) */ const dx = y.p[0] - x.p[0], dz = y.p[1] - x.p[1], dd = Math.hypot(dx, dz);
      if (dd > 0.001 && dd < ROOM && !(brk && plan.line - t < 0.6)) { const push = (ROOM - dd) / 2, ux = dx / dd, uz = dz / dd, wx2 = x.v > 0 ? 1 : 0.4, wy = y.v > 0 ? 1 : 0.4; x.p[0] -= ux * push * wx2; x.p[1] -= uz * push * wx2; y.p[0] += ux * push * wy; y.p[1] += uz * push * wy; } }
    if (plan.line - t < 0.45) for (const x of men) if (!x.leaving) { const last = plan.line - t < 0.15, w = last ? 1 : 0.5; x.p = [x.p[0] + (x.set[0] - x.p[0]) * w, x.p[1] + (x.set[1] - x.p[1]) * w]; x.vel = [0, 0]; } // (set, on their marks, for the snap: the last of the way eased on, AN-49)
    pos.push(men.map((x) => x.p.slice())); keys.push(men.map((x) => x.key)); heads.push(men.map((x) => x.hd?.slice() ?? null)); gus.push(men.map((x) => x.gu)); pairs2.push(men.map((x) => x.pr));
  }
  P = { men, pos, keys, heads, gus, pairs: pairs2, los, team: e.off }; BETWEEN.set(key, P); return P;
}
function betweenAt(plan, tb) {
  const P = betweenPlan(plan), f = clamp(tb / 0.1, 0, P.pos.length - 1), k0 = Math.floor(f), k1 = Math.min(P.pos.length - 1, k0 + 1), u = f - k0;
  const list = P.men.map((x, n) => ({ team: x.a.team, i: x.raw ?? x.a.i, raw: x.raw != null, at: [lerp(P.pos[k0][n][0], P.pos[k1][n][0], u), lerp(P.pos[k0][n][1], P.pos[k1][n][1], u)], key: P.keys[k0][n], head: P.heads[k0][n], ...(P.gus[k0][n] != null ? { gu: P.gus[k1][n] != null ? lerp(P.gus[k0][n], P.gus[k1][n], u) : P.gus[k0][n] } : {}), ...(P.pairs[k0][n] >= 0 ? { pair: P.pairs[k0][n] } : {}), ...(P.keys[k0][n] === 'getup' ? { ek: P.men[n].end } : {}) }));
  return { list, ball: [P.los[0], P.los[1], 0.15], team: P.team, car: null };
}
function ballAt(e, tt, q) { if (e.act !== 'snap') return playAt(e, tt, q).ball; const s = snapScene(e, tt, true); return [...at(e.off, q, e.yl + s.ball[0], s.ball[1]), s.ball[2]]; }
// ---------- GA-1 Grid Iron's own moves ----------
// Studied from the game's slow motion, as the other sports' were. Facing right, feet at 0, the body's points as
// everywhere (head, neck, hip, the far arm's elbow and hand, the near arm's, the far leg's knee and foot, the near
// leg's): the linemen's three-point stance (hips up, back flat, the near hand down on the grass, the far forearm on
// the thigh, eyes up the field); the two-point stance of the backs, receivers and backers (bent at the waist, hands
// on the thighs); the quarterback under centre; the throw in three (cocked, the ball back behind the ear and the lead
// arm at the target; released over the top with the hips through; the follow-through across the body); the pass set
// (sat back, hands up at the chest) and the drive block (low, hands into the man, legs driving); the wrap tackle
// (head across, arms round); hands on the knees in the huddle; the punt (the leg through high); arms straight up for
// a score; the holder on a knee, the ball down.
export const GP = {
  stance3: pose('6,-8.5 4,-7.5 -2,-8.5 2.5,-4.5 0,-6.5 5,-4 5.5,0 -1,-4.5 -4,0 1,-4.5 0.5,0'),
  stance2: pose('3,-17 2,-15 -1,-8.5 1,-11 1.5,-8 2.5,-11.5 2.5,-8.5 1,-4.5 -1.5,0 2,-4.5 1.5,0'),
  under: pose('2,-16 1.5,-14 -1.5,-8 3.5,-11.5 5.5,-10 3.5,-11 5.5,-10.5 0.5,-4.5 -2,0 1.5,-4.5 2,0'),
  cock: pose('0.5,-19 0,-16 -0.5,-9 -3,-16.5 -4.5,-19.5 3,-15 6,-15 -2,-5 -4.5,0 2.5,-5 4.5,0'),
  release: pose('1.5,-18.5 1,-16 0,-9 3,-18 6,-19.5 0,-13 -2,-11 -1.5,-5 -4,-1 3,-5 5,0'),
  follow: pose('2.5,-17.5 2,-15.5 0.5,-9 4,-13 3,-9.5 -0.5,-12.5 -2.5,-11 0,-5 -2.5,-1.5 3,-5 5,0'),
  passSet: pose('1,-17 0.5,-15 -1.5,-8.5 1.5,-12 4,-13 2,-12.5 4.5,-13.5 -2,-4.5 -4,0 1,-4.5 2,0'),
  drive: pose('6,-14 4.5,-12.5 -1,-8 6.5,-11 8.5,-12 6.5,-11.5 8.5,-12.5 0,-4 -4,-0.5 3,-4.5 2,0'),
  wrap: pose('6.5,-12.5 5,-11.5 -0.5,-7.5 7,-12.5 9.5,-10.5 7,-10.5 9.5,-9 -1,-3.5 -5,-1 3,-4 2,0'),
  bend: pose('4,-14 2.5,-13 -2,-9 2,-10 1.5,-6.5 2.5,-10 2,-6.5 1,-5 -0.5,0 -1,-5 -2.5,0'),
  punt: pose('-1,-19 -1,-16 0,-9 -3,-14 -6,-15 3,-15 6,-16 0,-5 0,0 5,-12 9,-16'),
  armsUp: pose('0,-19 0,-16 0,-9 -0.5,-19 -1,-22.5 0.5,-19 1,-22.5 1,-5 1,0 -1,-5 -1,0'),
  hold: pose('2,-13 1.5,-11 -1,-6 3,-8 4,-4 3,-8.5 4.5,-4.5 1.5,-0.5 -3,0 2.5,-5 3,0'),
  spike: pose('1,-18.5 0.5,-16 0,-9 -2,-13 -3,-10 3,-12.5 4,-8 1.5,-5 2.5,0 -1,-5 -2,0'),
  sky: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 0.5,-19 1.5,-22.5 1,-5 1,0 -1,-5 -1,0'),
  hips: pose('0.5,-18.5 0.3,-16 0,-9 -2.5,-12 -1,-9.5 2.5,-12 1,-9.5 1,-5 1.5,0 -1,-5 -1.5,0'),
  horn: pose('0,-19 0,-16 0,-9 1.5,-15 3,-17 2,-15.5 3.5,-17.5 1,-5 1,0 -1,-5 -1,0'),
  sigFirst: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 3,-16 6.5,-16 1,-5 1,0 -1,-5 -1,0'),
  // GB-23 the white cap's signals for a foul: holding (a wrist gripped at the chest), interference (both hands pushed
  // out), a personal foul (one hand chopping at the other wrist over his head), a face mask (a hand pulling down at
  // his face), offside (hands on the hips: hips), a false start (the forearms rolled over each other: sigRoll)
  sigHold: pose('0,-19 0,-16 0,-9 1.5,-13 3,-14.5 1.5,-12.5 3,-14 1,-5 1,0 -1,-5 -1,0'),
  sigPush: pose('0,-19 0,-16 0,-9 2.5,-15 5.5,-15.5 2.5,-14.5 5.5,-15 1,-5 1,0 -1,-5 -1,0'),
  sigChop: pose('0,-19 0,-16 0,-9 -0.5,-19 0,-22.5 2,-17.5 1,-21 1,-5 1,0 -1,-5 -1,0'),
  sigMask: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 2.5,-16 1.5,-18.5 1,-5 1,0 -1,-5 -1,0'),
};
const SIG_OF = { hold: 'sigHold', dhold: 'sigHold', dpi: 'sigPush', rough: 'sigChop', mask: 'sigMask', offside: 'hips', false: 'sigRoll', delay: 'sigHold' };
// the ball carried: a run's stride with the near arm tucked round the ball against the chest; or the far arm out
// straight at a tackler, the stiff arm
// the carrier's moves (MOVE_NAMES.carry and the misses he makes): what each is on him, and its time round the moment
// the sim has it (MV_IN before, MV_OUT after)
const CARRY_MV = { stiff: 'stiff', sprint: 'burst', spin: 'spin', cut: 'plant', hurdle: 'hurdle', stumble: 'stumble' }, MV_IN = 0.25, MV_OUT = 0.4;
const smooth01 = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
const tucked = (p) => { const q = p.map((x) => x.slice()); q[5] = [q[1][0] + 0.5, q[1][1] + 5]; q[6] = [q[1][0] + 2, q[1][1] + 2.5]; return q; };
const stiff = (p) => { const q = p.map((x) => x.slice()); q[3] = [q[1][0] + 3.5, q[1][1] + 0.5]; q[4] = [q[1][0] + 7, q[1][1] + 0.5]; return q; };
// GA-2 a player's pose, eased out of the move he was in (po.from: { key, w }) over BLEND seconds
const BLEND = 0.14, BLEND_MAX = 0.4, smooth = (w) => w * w * (3 - 2 * w);
// AN-2 how long a change of move takes, by how far the body goes: up off the grass or down on to it the longest, out of
// a stance into the first drive a quarter of a second, a run to a stop or a stop to a run a fifth, the rest (an arm,
// the hands) the old seventh
const DOWN_KEYS = new Set(['down', 'downBack', 'pile', 'tumble', 'sprawl', 'dive', 'kneel']);
function blendOf(from, to) {
  if (DOWN_KEYS.has(from) !== DOWN_KEYS.has(to)) return 0.36;
  if (from === 'low' || from === 'set') return to === 'run' || to === 'push' || to === 'pocket' ? 0.24 : 0.18;
  if ((from === 'run') !== (to === 'run')) return 0.2;
  return BLEND;
}
function blended(a, sec, n) { const o = a.po || {}, now = poseOf(a.key, sec, n, a.v ?? 6, a.dist ?? 0, o); if (!(o.from && o.from.w < 1)) return now; const oo = { ...o, from: null, pre: o.pre || o.from.pre }; let was = poseOf(o.from.key, sec, n, a.v ?? 6, a.dist ?? 0, oo); if (o.from.gw != null) was = mix(poseOf('set', sec, n, a.v ?? 6, a.dist ?? 0, oo), was, smooth(o.from.gw)); return mix(was, now, smooth(o.from.w)); } // (from.gw: he was between stood and going, AN-49) // (from the stance he held set, at the snap)
// a pose for a key at this moment (n: who, so no two move in step; v: how fast they are going; o: { role ('line',
// 'qb', 'back'), pass (a passing play), u (how far into a throw or a tackle, 0 … 1), ball (carrying it), stiff (a
// stiff arm thrown) })
// (v: yards a second; dist: yards he has come, which turns the stride over, so the legs never jump when the pace changes)
// each one's stride phase at tt in a play (or the time between plays): the ground covered over the stride length at each
// moment's pace, a 24th of a second at a time, kept for the play (key: the play, or the plan between plays)
const PHASES = new WeakMap();
function phasesAt(key, sceneAt, tt) {
  let c = PHASES.get(key); if (!c) { c = { ph: [], prev: null }; PHASES.set(key, c); }
  const DT = 1 / 24, n = Math.max(0, Math.ceil(Math.max(0, tt) / DT));
  while (c.ph.length <= n + 1) {
    const i = c.ph.length, sc = sceneAt(i * DT);
    c.ph.push(sc.list.map((a, j) => { const p = c.prev?.list[j], was = i ? c.ph[i - 1][j] ?? 0 : 0; if (!p) return was; const d = Math.hypot(a.at[0] - p.at[0], a.at[1] - p.at[1]) * 0.9144, ms = d / DT; return was + (ms > 0.3 ? d / cycleM(ms) : 0); }));
    c.prev = sc;
  }
  const f = Math.max(0, tt) / DT, i0 = Math.floor(f), w = f - i0; return c.ph[i0].map((p, j) => p + ((c.ph[i0 + 1]?.[j] ?? p) - p) * w);
}
const UM = 1 / ((BUILDS.gridiron.thigh + BUILDS.gridiron.shin + BUILDS.gridiron.ankle) / 9.2 * UNIT * 0.9144); // (pose units a metre along a Grid Iron leg)
// (for the tests: a Grid Iron player's run at v yards a second, dist yards along)
export const gridRun = (v, dist, n = 0) => poseOf('run', 0, n, v, dist);
export const GRID_UM = () => UM;
// (for the tools: any key's pose with its options, tools/grid-seq.mjs)
export const gridPoseOf = (key, o = {}, v = 6, dist = 0, sec = 0) => poseOf(key, sec, 0, v, dist, o);
// the stance his place in the play gives him (the snap's list: the offence 0 QB, 1 RB, 2–4 WR, 5 TE, 6–10 the line; the
// defence 11–14 the line, 15–17 the backers, 18–21 the backs); down: in the line's (the 'low' key) or stood in his
// two-point (the 'set' key before the snap)
// an upper body (the head, the arms, the trunk's lean) laid over another pose's legs: the hips where the legs put
// them, the rest moved with them (the eleven points: 0 head, 1 neck, 2 hips, 3–6 the arms, 7–10 the legs)
function onLegs(up, legs) {
  const dx = legs[2][0] - up[2][0], dy = legs[2][1] - up[2][1], o = legs.map((p, i) => (i === 2 || i >= 7 ? p.slice() : [up[i][0] + dx, up[i][1] + dy]));
  o.free = legs.free; o.pitch = legs.pitch; return o;
}
// the tackle's poses for one man (t: { role 'r' the runner | 't' a tackler, kind, u 0 … 1 through it, v his speed })
// the runner: driven back over on his back (a hit head on); pitched forward (from behind, or wrapped and taken down);
// over the top (his legs taken low); on his side (from the side; spun down); a trip (stumbling, the hands out to the
// grass); even pads, knocked back. Down with the ball he keeps it the way GM-39 says (tucked or reached out).
// The tackler: high (the wrap, driving through), low (the dive at the legs), from behind (round the waist, riding
// him down), the trip (flat out, a hand at the ankle), a man piling on; even pads, knocked back himself.
function tackleOf(key, t, o) {
  const falling = key === 'tumble' || key === 'dive';
  if (t.role === 'r') {
    if (!falling && o.ball) return null; // (down with it: GM-39's)
    const fall = { back: 'rBack', bounce: 'rBack', over: 'fly', fwd: 'rFwd', side: 'rSide', spin: 'rSide', trip: 'rStumble' }[t.kind] || 'rFwd';
    const down = { back: 'back', bounce: 'back', side: 'side', spin: 'side' }[t.kind] || 'chest';
    if (falling) return fall === 'fly' ? lieOld('fly') : gridOld(fall);
    return down === 'side' ? gridOld('tuckDown') : lieOld(down);
  }
  if (falling) { const hit = { high: 'wrap', low: 'diveTackle', behind: 'tBehind', trip: 'tTrip', pile: 'diveTackle', bounce: 'rBack' }[t.kind] || 'wrap'; return mix(gridOld('drive'), gridOld(hit), clamp((t.u ?? 1) / 0.5, 0, 1)); }
  return t.kind === 'trip' ? gridOld('tTrip') : t.kind === 'bounce' ? lieOld('back') : lieOld('chest'); // (on top of him, on his chest; the tripper where he fell; bounced off, on his back)
}
function stanceOf(o, down) {
  const n = o.idx ?? 0;
  if (n === 0) return gridOld(o.gun ? 'gun' : 'under');
  if (n <= 10) return gridOld(n >= 5 && (down || n >= 6) ? 'st3' : n === 1 ? 'st2LB' : 'st2WR');
  if (n <= 14) return gridOld(o.short && (n === 12 || n === 13) ? 'st4' : 'st3D');
  return gridOld(n <= 17 ? 'st2LB' : 'stDB');
}
const HUDDLE_POSES = new Map();
const huddlePose = (qb, heft) => { const k = `${qb}:${Math.round(heft * 10)}`; let p = HUDDLE_POSES.get(k); if (!p) { const b = heftBody(bodyFor(BUILD), heft); p = toOld(huddleRig(b, qb), b, BUILD); HUDDLE_POSES.set(k, p); } return p; };
function poseOf(key, sec, n, v = 6, dist = 0, o = {}) {
  // (12 of the catalog: the tackle by how it came, both men: tackleOf picks the runner's fall and the tackler's hit)
  if (o.tkl && (key === 'tumble' || key === 'down' || key === 'dive' || key === 'pile' || key === 'sprawl')) { const p = tackleOf(key, o.tkl, o); if (p) return p; }
  // (the run from reference, runcycle.js, by the speed in metres a second and the ground covered, at the scale of this
  // build's legs: a pose unit along them is legS of its units, each UNIT yards, so the foot down stays down)
  // (the backpedal: the stride run backward, short and quick, low; AN-27)
  // (the matchups' moves laid over what he is doing, eased in and out (an envelope over its time, never switched): the
  // rusher's swipe at the ball; the carrier's move by the trait that won it)
  if (o.swipe != null && key !== 'down' && key !== 'pile') { const u = clamp(o.swipe, 0, 1), up = mix(gridOld('swipeA'), gridOld('swipeB'), smooth01((u - 0.25) / 0.5)), env = Math.sin(Math.PI * u); const base = poseOf(key, sec, n, v, dist, { ...o, swipe: null }); return mix(base, v > 1.2 ? onLegs(up, base) : up, clamp(env * 1.6, 0, 1)); }
  if (o.mv && (key === 'run' || key === 'set')) { const base = poseOf('run', sec, n, v, dist, { ...o, mv: null }), u = clamp(o.mv.u, 0, 1), env = clamp(Math.sin(Math.PI * u) * 1.5, 0, 1);
    if (o.mv.k === 'stiff') return base;
    if (o.mv.k === 'stumble') return mix(base, gridOld('rStumble'), env * 0.7);
    const mvp = gridOld({ plant: 'plant', burst: 'burst', spin: 'spinA', hurdle: 'hurdle' }[o.mv.k] || 'plant');
    return mix(base, o.mv.k === 'burst' ? onLegs(mvp, base) : mvp, env * (o.mv.k === 'burst' ? 0.75 : 1)); }
  if (key === 'run' && o.pedal) { const ms = Math.min(v * 0.9144, 4.5), ph = (dist * 0.9144) / cycleM(Math.max(0.05, ms)) + n * 0.37, back = mix(runPoseM(ms, ((-ph % 1) + 1) % 1, { um: UM }), gridOld('stDB'), 0.3); return o.pedal === true || o.pedal >= 1 ? back : mix(poseOf(key, sec, n, v, dist, { ...o, pedal: 0 }), back, smooth01(o.pedal)); }
  if (key === 'run') { const ms = v * 0.9144, g = runPoseM(ms, (dist * 0.9144) / cycleM(Math.max(0.05, ms)) + n * 0.37, { um: UM }); return o.stiff ? stiff(tucked(g)) : o.ball ? tucked(g) : g; }
  // GA-7 up off the grass: through the kneel (the way up from the chest, kbmoves UPS), helped or not; the helper bent
  // over him, his hand down to him, then sitting back and pulling as he comes up
  if (key === 'getup') return upFrom(o.ek === 'down' && o.tk === 1, clamp(o.gu ?? 0, 0, 1) * (o.ek === 'down' && o.tk === 1 ? 1.0 : 0.8)); // (off his back as he lay, or off his chest)
  if (key === 'help') { const u = clamp(o.gu ?? 0, 0, 1); return u < 0.15 ? gridOld('helpA') : mix(gridOld('helpA'), gridOld('helpB'), smooth01((u - 0.15) / 0.75)); }
  if (key === 'refReady') return gridOld('refReady');
  if (key === 'downBack') return lieOld('back'); // (GB-3e knocked over: on his back)
  if (key === 'pile') return lieOld('chest'); // (13 of the catalog: on the man he brought down, on the chest)
  // GM-33 the passer in the pocket: the ball up in both hands at his chest, ready to throw, his feet shuffling under him
  // as he drops and slides (the legs of a walk at his pace, the body set)
  if (key === 'pocket') { const up = gridOld('load'), vq = o.vq ?? v; if (vq < 0.1) return up; /* (set: side on, the ball up by the ear in both hands, the elbows up, ready to throw) */ /* (AN-49 the steps eased in by his pace, the stride's phase his own ground covered (o.ph), the stride's length by how fast he goes back: never a stride put in, or its phase jumped, in a frame) */ const ms = Math.min(2.2 + 3.8 * (+o.qbBack || 0), Math.max(0.05, vq * 0.9144)), ph = o.ph != null ? o.ph : (dist * 0.9144) / cycleM(Math.max(0.05, ms)), g = runPoseM(ms, ph + n * 0.37, { um: UM }), st = up.map((p, i) => (i >= 7 ? [g[i][0] - g[2][0] + up[2][0], g[i][1] - g[2][1] + up[2][1]] : p)); return mix(up, st, smooth01((vq - 0.1) / 0.5)); } // (any step in the pocket is a step: the legs stepping under the ball held up; the drop a run back, side on)
  if (key === 'tumble') return o.ball ? (o.reach ? lieOld('fly') : gridOld('tuckDown')) : lieOld('fly'); // (going over: with the ball tucked, curled on it; reaching, laid out with it) // (going over, laid out on his way to the grass)
  // (7 of the catalog: the line's fight, each man shoving through it with his whole body in his own rhythm, never held:
  // a pass rusher by his own move (the bull rush, the dip and rip, the swim, the hand fight), the blocker set in his
  // pass set and sat down into his anchor as the push comes, a run blocker driving; the move his by his seed and the
  // play's, so the four are seen across a line)
  if (key === 'push') { const k = 0.85 + 0.3 * hash(n * 3.1), beat = 0.5 + 0.5 * Math.sin(sec * 7.5 * k + n * 1.7), mv = ['bull', 'rip', 'swim', 'fight'][Math.floor(hash(n * 13 + (o.tk ?? 0) * 7) * 4)];
    if (o.role === 'line' && o.pass && o.off) return mix(gridOld('olSet'), gridOld('anchor'), 0.3 + 0.5 * beat);
    if (o.off === false && o.role === 'line') return mix(gridOld('rush'), gridOld(mv), 0.45 + 0.55 * beat);
    return mix(gridOld('drive'), gridOld('bull'), 0.25 + 0.45 * beat); }
  // (4 of the catalog: each in his own stance, on the rig, gridmoves.js)
  if (key === 'low') return stanceOf(o, true);
  // (GA-5 worn down late in the game: between the snaps more and more of them stood with their hands on their hips)
  // (in a live play a man not moving is set in his athletic position, ready, never stood flat footed: the athletic stance
  // as a backer's, the knees bent, the hips hinged, the chest over the knees, weight on the balls of the feet)
  if (key === 'set' && o.live && o.idx != null) return o.idx === 0 ? gridOld('qbSet') : o.role === 'line' && o.off && o.pass ? gridOld('olSet') : gridOld(o.idx >= 18 ? 'stDB' : 'st2LB');
  if (key === 'set') return o.pre && o.idx != null ? stanceOf(o, false) : o.pre && o.role !== 'qb' ? GP.stance2 : o.tired && hash(n * 31 + 7) < o.tired * 0.6 ? gridOld('hips') : verbPose('stand', sec, n);
  if (key === 'throw' && o.hurried && !o.fading) { const t2 = poseOf('throw', sec, n, v, dist, { ...o, fading: true }), u = o.u ?? 0.5; return mix(t2, gridOld('fade'), 0.55 * clamp((u - 0.3) / 0.25, 0, 1)); } // (a man on him: let go falling away, the weight back)
  if (key === 'throw') { const u = o.u ?? 0.5, cock = mix(gridOld('qbSet'), gridOld('cock'), 0.45 + 0.55 * (o.far ?? 0.6)); return u < 0.45 ? mix(gridOld('load'), cock, Math.min(1, u / 0.4)) /* (from the pocket's ball up by the ear: the stride and the arm back, no drop to the chest first) */ : u < 0.7 ? mix(cock, gridOld('release'), (u - 0.45) / 0.25) : mix(gridOld('release'), gridOld('follow'), Math.min(1, (u - 0.7) / 0.2)); }
  // a place kick by its time from contact (o.u): the last strides in, the plant and the leg drawn back, the knee
  // driving through, the foot into the ball at 0, the follow-through high, and down out of it
  if (key === 'kick') { if (o.punt) return gridOld('punt'); const k = o.u ?? 0;
    if (k < -0.12) return mix(poseOf('run', sec, n, v, dist), F.backswing, clamp((k + 0.2) / 0.08, 0, 1));
    if (k < -0.05) return mix(F.backswing, F.kneeDrive, (k + 0.12) / 0.07);
    if (k < 0) return mix(F.kneeDrive, F.contact, (k + 0.05) / 0.05);
    if (k < 0.12) return mix(F.contact, F.through, k / 0.12);
    return mix(F.through, F.stand, clamp((k - 0.12) / 0.23, 0, 1)); }
  // (the catch and the throw on the move: their upper body over the legs still running, as they are in a game; only
  // stood still are they flat footed, the sideline's practice and warm ups)
  if ((key === 'catch' || key === 'throw') && v > 1.2) { const up = poseOf(key, sec, n, 0, dist, o), run = poseOf('run', sec, n, v, dist, { ...o, ball: false, stiff: false }); return onLegs(up, run); }
  // (the catch adjusted by the move that got him there, GM-28: laid out for it (speed), turned back to it over his
  // shoulder (agility), up over the man for it (power), the toes kept in with the body stretched to it (technique))
  if (key === 'catch' && o.adj) { const base = o.target ? catchAt(o.target[0] * UNIT * 0.9144, -o.target[1] * UNIT * 0.9144) : F.leap, w = clamp(Math.sin(Math.PI * clamp(o.adj.u, 0, 1)) * 1.4, 0, 1);
    return mix(base, o.adj.m === 'spd' ? gridOld('layout') : o.adj.m === 'agi' ? gridOld('twist') : o.adj.m === 'pow' ? catchAt(0.3, 2.4) : gridOld('toes'), w); }
  if (key === 'catch' && o.target) return catchAt(o.target[0] * UNIT * 0.9144, -o.target[1] * UNIT * 0.9144); // (11 of the catalog: the hands to the ball's real point, the body by its height)
  if (key === 'catch' || key === 'jump') return F.leap;
  // (GA-3 a tackle his own way: wrapped up and driven down, a shoulder through him upright, or a dive at the legs)
  if (key === 'dive') { const u = o.u ?? 1, w = o.tk ?? 0, hit = w === 1 ? gridOld('drive') : gridOld('wrap'); if (w === 2) return mix(gridOld('drive'), gridOld('diveTackle'), Math.min(1, u / 0.5)); return u < 0.45 ? mix(gridOld('drive'), hit, u / 0.45) : mix(hit, w === 1 ? gridOld('wrap') : gridOld('diveTackle'), Math.min(1, (u - 0.45) / 0.4)); }
  if (key === 'down' && o.ball) return gridOld(o.reach ? 'reachOut' : 'tuckDown'); // (GM-39 down with the ball: reached out for the ground, or tucked under him)
  if (key === 'down') return lieOld(o.tk === 1 ? 'back' : 'chest'); // (driven over on his back by a shoulder through him; else taken down on his chest)
  if (key === 'sprawl') return lieOld('chest');
  if (key === 'lunge') return gridOld('wrap');
  if (key === 'kneel') return o.hold ? gridOld('holdK') : lieOld('kneelUp'); // (up off the grass through the kneel)
  // GA-3 a scorer's own way: arms straight up and a jump, the ball spiked, a finger to the sky, or a flex
  // (AN-49 the two-pose celebrations and signals swung through the poses between (AN-40, swing()), never flipped from
  // one drawing to the other on the beat)
  if (key === 'up' && o.way != null) { const w = o.way % 4, q = sec + n / 3; return w === 0 ? SWG.upLeap(q) : w === 1 ? SWG.spike(q) : w === 2 ? gridOld('sky') : SWG.fists(q); }
  if (key === 'up') return SWG.upLeap(sec + n / 3);
  if (key === 'clap') return SWG.clap(sec + n / 5);
  if (key === 'huddle') return gridOld('huddle');
  if (key === 'huddleM' || key === 'huddleQ') return huddlePose(key === 'huddleQ', o.heft ?? 0.45); // (GB-2a on the rig, his own flesh: huddle.js)
  if (key === 'shoot') return F.crouch;
  if (key === 'horn') { const sw = Math.sin(sec * Math.PI * 2 + n * 0.3) * 0.7; return GP.horn.map((p, i) => (i <= 1 || (i >= 3 && i <= 6) ? [p[0] + sw * (i <= 1 ? 1 : 0.6), p[1]] : p)); }
  if (key === 'sigTD') return gridOld('armsUp');
  if (key === 'sigFirst') return gridOld('sigFirst');
  if (key === 'sigRoll') { const a2 = sec * 9; return GP.sigHold.map((p, i) => (i === 4 || i === 6 ? [p[0] + Math.cos(a2 + (i === 4 ? 0 : Math.PI)) * 0.9, p[1] + Math.sin(a2 + (i === 4 ? 0 : Math.PI)) * 0.9] : p)); }
  if (key === 'hips') return gridOld('hips');
  if (key === 'sigHold' || key === 'sigPush' || key === 'sigChop' || key === 'sigMask') return SWG[key](sec + n / 2.2);
  if (key === 'fair') return SWG.fair(sec + n / 4); // (GR-14 the fair catch: an arm up over his head, waved)
  if (key === 'coach') { const c = (sec * 0.7 + n) / 3, x = c - Math.floor(c), w = smooth01(x / 0.08) * (1 - smooth01((x - 0.26) / 0.08)); return mix(F.stand, F.whistle, w); } // (the whistle up a third of the time, eased up and down)
  // GB-9b the anthem: a hand over the heart (the helmet under the other arm); the singer, the microphone up at the mouth,
  // the free arm opening out on the long notes (o.u: how far into the song)
  if (key === 'heart') return reach(F.stand, 'F', [F.stand[NECK][0] + 0.4, F.stand[NECK][1] + 2.4], { lean: 0 });
  if (key === 'sing') { const out = reach(F.stand, 'F', [F.stand[HEAD][0] + 1.3, F.stand[HEAD][1] + 0.9], { lean: 0 }), open = 0.5 + 0.5 * Math.sin(sec * 0.9 + n); return (o.u ?? 0) > 0.9 ? reach(out, 'B', [F.stand[HEAD][0] - 2, F.stand[HEAD][1] - 3], { lean: 0 }) : reach(out, 'B', [F.stand[NECK][0] - 2 - 2 * open, F.stand[NECK][1] + 3 - 2 * open], { lean: 0 }); }
  return F.stand;
}
// ---------- the cameras ----------
// main (GB-1): high in the home stands at the 50, sliding along with the ball (eased), looking down across the field
// ED-1 the cutaways at a timeout and the two-minute warning: the side's play caller first, then the huddle, the home
// stand, the other sideline, the other side's huddle
export const STOP_BANK = { timeout: ['coach', 'huddle', 'crowd', 'other', 'theirs'], warn: ['coach', 'theirs', 'crowd', 'other', 'huddle'] };
// (it follows the ball all the way to the pylon and into the end zone's back corners, and opens out a little there so the
// sideline and the end line both stay in it)
// (re: the same camera aimed dz yards further across, for the composition round the graphics, A-13)
const mainCam = (bx, bz = 0, dz = 0, up = 0) => { const hi = clamp((up - 3) / 22, 0, 1); /* (a kick high in the air: the lens opens out a little, eased by the ball's own height: the ball may leave the top of the picture a moment, as on air) */ const x = clamp(bx, -57, 57), deep = clamp((Math.abs(x) - 40) / 17, 0, 1), lz = clamp(clamp(bz * 1.35, -32, 34) - 4 + dz, -40, 27), wide = Math.max(0, lz - 18) * 0.014; /* (GB-1b never looking straight down: toward the near sideline it tilts down only so far and opens out instead) */ const c = camera([x * 0.6, 30 + deep * 2.5, MID + 44 + deep * 3], [x, 0, lz], 0.4 + deep * 0.05 + wide * 0.6 + hi * 0.1); /* (WN-1 the network's main camera: high in the press box with a long lens, about 35 yards of field across the picture, the yard lines near parallel, all 22 in it) */ c.re = (d) => mainCam(bx, bz, dz + d, up); c.along = (d) => mainCam(bx + d, bz, dz, up); return c; };
// A-13 the main camera frames the play clear of the graphics: everyone on the field (not the benches, nor the band) with
// their head under the live tag and their feet over the bug and the feed. Anyone under the top and it aims further
// across, so the picture comes down; anyone under the strip and it aims nearer; as little as it takes (found by halves),
// so it moves with them and never jumps. A play that fills the picture top to bottom keeps the top clear.
const TOP_CLEAR = 9, BOT_CLEAR = SH - 26; // (GB-7c the bug and the feed are along the bottom, 25 rows; the top only has the live tag)
// (ball: the play is where the ball is: those round it, out of bounds or in the end zone too, are what must be clear of
// the graphics, as a network frames a run to the sideline or a catch in the corner over its strip; the far side of a
// wide field may go under the bug)
// WN-2 sl: the shot's slew ({ key, sec }): the two nudges (along the field to keep the ball off the side edges, across to
// keep the players clear of the graphics) are found afresh each frame, but within a shot move no faster than an
// operator pans (SLEW_RATE yards a second), so a man crossing in or out of what is counted never jumps the picture
const SLEW_RATE = 9;
function composed(c, A, ball = null, sl = null) {
  if (!c.re) return c;
  const c0 = c; let bA = 0;
  // (the ball never at the picture's side edge: a play running away from the camera's follow, a score in the corner,
  // brought back in toward the middle, a network's operator leading the play)
  if (ball && c.along) { const sx = (cam) => onScreen(cam, [ball[0], ball[2] ?? 0, ball[1]])?.[0] ?? cam.w / 2, M = 22, off = (cam) => { const x = sx(cam); return x < M ? x - M : x > cam.w - M ? x - (cam.w - M) : 0; };
    const o = off(c); if (o) { const sg = Math.sign(o), bad = (d) => off(c.along(d)) * sg > 0; let a = 0, b = sg * 12; if (!bad(b)) { for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (bad(m)) a = m; else b = m; } } bA = b; const c2 = c.along(b); c2.re = (d) => c.along(b).re(d); c = c2; } }
  const onField = (a) => Math.abs(a.at[1]) <= MID + 0.5 && Math.abs(a.at[0]) <= ENDL, round = (a) => !!ball && Math.hypot(a.at[0] - ball[0], a.at[1] - ball[1]) < 12 && Math.abs(a.at[1]) <= MID + 6 && Math.abs(a.at[0]) <= ENDL + 3, inPlay = (a) => onField(a) || round(a);
  const span = (cam) => { let lo = Infinity, hi = -Infinity; for (const a of A) { if (!(a.team >= 0) || a.raw || !inPlay(a) || (cam.only && !cam.only(a))) continue; // (only: who the shot is of)
    // (a figure is drawn standing up the picture from its feet, as tall as it is at that distance, whatever the camera's angle)
    const f = onScreen(cam, [a.at[0], 0, a.at[1]]); if (!f || f[0] < 0 || f[0] >= cam.w) continue; const h = f[1] - (cam.F * 2.05 * (a.size || 1)) / f[2]; if (h >= -3) lo = Math.min(lo, h); if (f[1] <= cam.h + 3) hi = Math.max(hi, f[1]); } return [lo, hi]; }; // (one cut by the picture's own edge, past it, is not under a graphic)
  const settle = (dR) => { if (sl) { const dt = sl.sec - (sl.last ?? -9); if (sl.key === sl.lastKey && dt > 0 && dt < 0.25) { const m = SLEW_RATE * dt; bA = sl.bA + clamp(bA - sl.bA, -m, m); dR = sl.dR + clamp(dR - sl.dR, -m, m); } sl.bA = bA; sl.dR = dR; sl.last = sl.sec; sl.lastKey = sl.key; }
    const cb = bA && c0.along ? (() => { const c2 = c0.along(bA); c2.re = (d) => c0.along(bA).re(d); return c2; })() : c0; return dR ? cb.re(dR) : cb; };
  const [lo, hi0] = span(c), hi = c.topOnly ? -Infinity : hi0; if (lo >= TOP_CLEAR && hi <= BOT_CLEAR) return settle(0); // (topOnly: a close camera, the feet out of the picture as framed)
  let bad = lo < TOP_CLEAR ? (d) => span(c.re(d))[0] < TOP_CLEAR : (d) => span(c.re(d))[1] > BOT_CLEAR, sg = lo < TOP_CLEAR ? -1 : 1;
  if (c.topOnly && sg > 0) return settle(0);
  if (c.both) { bad = (d) => { const [l, h2] = span(c.re(d)); return l < TOP_CLEAR || h2 > BOT_CLEAR; }; sg = -1; } // (both: re opens the shot out, every way at once)
  let a = 0, b = sg * (c.reach ?? 9); if (bad(b)) return settle(b);
  for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (bad(m)) a = m; else b = m; }
  return settle(b);
}
// behind the end zone the play is going toward, up high, looking up the field at the ball
// (GB-4: further back and higher than the end line, sliding across with the ball as far as the pylons, wide enough to
// keep the back corner and the sideline in the picture: the catch at the back of the end zone, a dive for the pylon)
// (the end-zone camera: high behind the end zone, a long lens on the play: zoomed so the play fills about 24 yards of
// the picture however far down the field it is, ED-6 targets in frame)
const endCam = (sgn, b, dd = 0) => { const h = Math.max(0, (b[2] ?? 0) - 2), at = [sgn * (WALL_X - 1.2), 16, clamp(b[1] * 0.8, -(MID - 2), MID - 2)], near = h > 1 ? 0 : clamp((sgn * b[0] - (ENDL - 14)) / 10, 0, 1), look = [clamp(b[0], -ENDL - 4, ENDL - 2) - sgn * 3 * (1 - near) + sgn * dd, 1 + h * 0.8, b[1] * 0.9], d = Math.hypot(at[0] - look[0], at[1] - look[1]);
  const c = camera(at, look, clamp(0.74 * 24 / Math.max(24, d) + h * 0.025 + near * 0.35, 0.2, 0.95)); c.re = (x) => endCam(sgn, b, dd + x); return c; }; // (re: aimed further up the field or back, for the composition round the graphics, A-13) // (the play come right up under it, into the end zone: on the ball, and wider) // (a ball up in the air: the lens up after it and wider, the ball kept in the picture)
// GB-4b the slow motion's camera: on the sideline at the field's level (a hand-held at the line, as the networks have
// it), a long lens on where the ball is, a little behind it so the play comes toward it
const lowCam = (sgn, b) => { const hb = b[2] ?? 0.9, back = Math.max(0, hb - 3) * 1.6, x = clamp(b[0], -ENDL + 4, ENDL - 4), at = [x - sgn * (7 + back), 1.5 + back * 0.15, MID + 3 + back], look = [clamp(b[0], -ENDL - 1, ENDL + 1) + sgn * 1.5 * (1 - Math.min(1, back / 4)), clamp(hb * 0.7, 0.9, 8), clamp(b[1], -MID + 2, MID - 2)], d = Math.hypot(at[0] - look[0], at[2] - look[2]);
  return camera(at, look, clamp(2 * Math.atan(Math.max(4.2, hb * 0.75) / Math.max(4, d)), 0.16, 0.9)); }; // (a ball up in the air: the camera backs off and tilts up a little, wider, so the ball and the men under it stay in the picture rather than only the stands) // (a ball up in the air: the camera tilts up after it and widens, so it stays in the picture)
// GB-4b at his feet: at the grass beside the catch, from the field side looking out at the line he is by (the sideline,
// or the end line), close and tight on his feet
const feetCam = (b) => { const side = b[1] > 0 ? 1 : -1, x = clamp(b[0], -ENDL - 9, ENDL + 9), z = b[1]; return camera([x - 3.2, 0.55, z - side * 3.4], [x, 0.4, z], 0.42); };
// HL-14 the chase camera: behind the play and over it (as a cable camera flies), a lens on the ball and the men round
// it, following where the ball has been (eased: a pass does not whip it); a ball up in the air: back and wider
// (WN-10 open: 1 at the snap, the whole offence in the picture from behind it (the passer and the backs in their
// stances), easing in to the chase once the ball is thrown or handed off)
const chaseCam = (sgn, b, open = 0) => { const h = Math.max(0, (b[2] ?? 1) - 2), x = clamp(b[0], -ENDL - 6, ENDL + 6), z = clamp(b[1], -MID + 2, MID - 2), back = 11 + h * 0.8 + 9 * open;
  return camera([x - sgn * back, 6 + h * 0.4 + 4 * open, z * 0.7 + 4 * (1 - open)], [x + sgn * (4 - open), 1 + h * 0.5, z * (1 - 0.4 * open)], clamp(0.6 + h * 0.03 + 0.15 * open, 0.5, 0.95)); };
// behind the kicker, low, the posts beyond
const kickCam = (sgn, b) => camera([b[0] - sgn * 13, 4.2, b[1] + 1.5], [b[0] + sgn * 22, 3.2, 0], 0.68);
const close = (at, look, fov = 0.8) => camera(at, look, fov);
// ED-2 / ED-5 the live field's other angles between plays and at the line (AN-49): 'low', the sideline at the field's
// level on the spot (the men walking back past it); 'qb', the quarterback close: at the line over his shoulder from
// behind, the defence he reads in front of him; walking back, from his side a little up the field, up over the men between. Both hold still or ease with their man.
function liveAngle(b, s, e) {
  const sg = GI.dirOf(s.team, e.q);
  if (b.cam === 'low') return lowCam(sg, [s.ball[0], s.ball[1], 0.9]);
  if (b.cam === 'qb') { const qb = s.list.find((a) => a.team === s.team && a.i === QB) || { at: [s.ball[0], s.ball[1]] }, side = qb.at[1] > 0 ? -1 : 1; return b.line ? close([qb.at[0] - sg * 6.5, 3.9, qb.at[1] + side * 1.6], [qb.at[0] + sg * 5, 0.5, qb.at[1]], 0.66) /* (at the line: over his shoulder from behind, the line and the defence he reads in front of him) */ : close([qb.at[0] + sg * 3.5, 3.4, qb.at[1] + side * 10.5], [qb.at[0] + sg * 0.8, 1.0, qb.at[1]], 0.6); }
  return null;
}
// PS-5 overhead, for the play sim: high over the play and a little behind it, looking almost straight down at the ball
const skyCam = (b) => camera([b[0] - 6, 32, b[1] * 0.9], [b[0] + 2, 0, b[1] * 0.9], 0.95);

// 1–2 of the catalog: who is standing about (or sat), and so which acts he has (gridmoves.js standAt): a player on the
// field between plays or in the line before it (not in his stance: that is the play's), a man on the sideline, a coach
// or a trainer, an official, a man on the bench
function standerOf(a) {
  if (a.key === 'sit') return 'bench';
  if (a.key !== 'set' || a.po?.pre || a.po?.live) return null; // (in the play itself a man stood still is watching it, not standing about)
  if (a.team >= 0) return a.raw ? 'side' : 'player';
  return a.look === REF ? 'ref' : 'staff';
}
function standing(a, sec, who, n) {
  const seed = a.team >= 0 ? (a.team + 1) * 23 + (a.i ?? 0) + (a.raw ? 300 : 0) : 600 + n * 7 + Math.round((a.at[0] + 99) * 3);
  return standAt(sec, seed, who, a.po?.tired ?? 0).pose;
}
// (the group being drawn as one unit, read by each body's draw as it is called: AN-31)
const UNIT_DRAW = { join: false, hold: false, pb: 0 };
// the ball in the hands of the man who has it, drawn as part of him on the rig (a football, 11 inches): the passer's in
// both hands at his chest in the pocket and in his set, in the throwing hand through the throw; a man running with it
// tucked high and tight along the forearm, the nose in the hand, the back end at the elbow (the five points of
// pressure); down with it, under him, tucked. null where the old figure carries it (drawn on its own)
function heldBall(a) {
  if (!a.carry) return null; const k = a.key, M2 = 23.5 / 1.85;
  if (k === 'pocket' || k === 'set' || k === 'low') return { shape: 'football', hand: 'both', m: M2 };
  if (k === 'throw') return { shape: 'football', hand: 'R', m: M2 };
  if ((k === 'down' || k === 'tumble') && a.po?.reach) return { shape: 'football', hand: 'R', m: M2 }; // (reached out, in the hand out ahead)
  if (k === 'catch' || k === 'jump') return { shape: 'football', hand: 'both', m: M2 };
  return { shape: 'football', hand: 'R', how: 'tuck', m: M2 };
}
// a bench: a plank on four legs, its length along the sideline, drawn under whoever sits on it
function bench3(scr, c, at, ax) {
  const SEAT = 0.5, x = at[0], z = at[1], ex = [ax[0] * 1.6, ax[1] * 1.6], out = [ax[1] * -0.22, ax[0] * 0.22];
  for (const d of [-1, 1]) for (const e of [-1, 1]) line3(scr, c, [x + ex[0] * d + out[0] * e, 0, z + ex[1] * d + out[1] * e], [x + ex[0] * d + out[0] * e, SEAT, z + ex[1] * d + out[1] * e], K);
  for (const h2 of [SEAT, SEAT - 0.04]) for (const e of [-1, -0.3, 0.3, 1]) line3(scr, c, [x - ex[0] + out[0] * e, h2, z - ex[1] + out[1] * e], [x + ex[0] + out[0] * e, h2, z + ex[1] + out[1] * e], e === 1 || h2 < SEAT ? S : M);
}
// draw the field from a camera with the people on it: A: [{ team (−1 the officials), i, at: [x, z], key, head: [x, z]
// (what they face), look (else the kit), gear, v, up, size }]; ball: [x, z, height] or null
// net: the kicking net raised at one end ({ sg: which end, hit: where a kick went into it, and when: kickNet })
const SL = { key: null, sec: 0 }; // (WN-2 the live picture's slew: one shot at a time)
function paint(scr, c, sd, b, sec, A, ball, extra = null, carrier = null, net = null) {
  SL.key = b; SL.sec = sec; c = composed(c, A, ball, c.re ? SL : null);
  if (DEBUG.tap) DEBUG.tap({ cam: c, sec, b, ball }); /* (the audit's tap: tools/grid-audit.mjs) */
  // (GA-5 eyes on the ball: every head turned to it on the neck, the body going where it goes)
  const eyes = ball ? [ball[0], ball[1]] : null;
  ground(scr, c, downLines(fieldTone(sd), b), standsTone(sd, sec, b.hype ?? 0.3, b.cheer ?? -1));
  const near = (sg) => (sg > 0 ? c.at[0] > ENDL : c.at[0] < -ENDL);
  const list = castOn(scr, c);
  // (the posts at the far end, and the net behind them, drawn by how far off they are: a kick going on past them goes
  // behind them, and anyone stood behind the end line is behind the posts)
  for (const sg of [1, -1]) if (!near(sg)) { const p = onScreen(c, [sg * ENDL, 0, 0]); if (p) list.add(p[2], () => posts(scr, c, sg)); }
  if (net) { const p = onScreen(c, [net.sg * (ENDL + NET_BACK), NET_LO, 0]); if (p) list.add(p[2], () => kickNet(scr, c, net.sg, net.hit)); }
  const groups = new Map(), put = (a, z, fn, cull = null) => { if (!a.grp) { list.add(z, fn, cull); return; } const g = groups.get(a.grp) || []; g.push([z, fn]); groups.set(a.grp, g); }; // (GM-30 a group in contact: one picture, drawn together, the far one first)
  for (const a of A) {
    const s = onScreen(c, [a.at[0], 0, a.at[1]]); if (!s || s[2] > 140 || s[2] < 1.2) continue; // (nobody right up against the lens: a man walking past a camera at the field's level is out of its way)
    const g = a.team >= 0 && a.i >= 0 ? gearOf(sd, a.team, a.i, a.raw) : { look: a.look || REF, animal: a.animal || 'owl', gear: a.gear };
    if (g.size && a.size == null) a.size = g.size;
    const tall = (c.F * 2.05 * (a.size || 1)) / s[2];
    if (tall < FAR_PX) { const lk = a.look || g.look; put(a, s[2], () => figure(scr, s, tall, lk, a.key)); continue; } // (too far to be a body: a figure)
    const head = a.head || (ball ? [ball[0], ball[1]] : [0, 0]), heading = [head[0] - a.at[0], head[1] - a.at[1]];
    { const hh = (c.F * 2.05 * (a.size || 1)) / s[2]; if ((a.team >= 0 || a.subject != null) && hh > 40) seen(scr, 'part', s[0], s[1] - hh * 0.9, { side: a.team >= 0 ? a.team : a.subject }); } // (a close-up's head: what a graphic must keep off, A-13)
    if ((a.team >= 0 || a.subject != null) && scr.note('actor', s[0], s[1] - Math.max(6, (c.F * 2.05 * (a.size || 1)) / s[2] * 0.6), { side: a.team >= 0 ? a.team : a.subject, id: a.i, animal: g.animal, bench: (!!c.re || a.raw) && Math.abs(a.at[1]) > MID + 2, h: (c.F * 2.05 * (a.size || 1)) / s[2] })) continue; // (left out for the camera check, tools/cams.mjs; bench: on the sideline, not in play: A-13)
    const hd = Math.hypot(heading[0], heading[1]) > 0.05 ? heading : [1, 0], who = standerOf(a), ps = who ? standing(a, sec, who, A.indexOf(a)) : a.key === 'horn' ? bandAt(sec, A.indexOf(a)) : a.key === 'shoot' ? crewAt(sec, A.indexOf(a)) : a.key === 'clap' ? cheerAt(sec, (a.team + 1) * 23 + (a.i ?? 0) + A.indexOf(a)) : (a.po?.from?.key === 'set' && a.po.from.w < 1 && standerOf({ ...a, key: 'set', po: { ...a.po, from: null } }) ? mix(standing({ ...a, key: 'set' }, sec, standerOf({ ...a, key: 'set', po: { ...a.po, from: null } }), A.indexOf(a)), poseOf(a.key, sec, (a.team + 1) * 23 + (a.i ?? 0), a.v ?? 6, a.dist ?? 0, { ...a.po, from: null }), smooth(a.po.from.w)) /* (AN-49 out of his idle and back to it, not out of a stance he was never in) */ : blended(a, sec, (a.team + 1) * 23 + (a.i ?? 0)));
    if (DEBUG.tap) DEBUG.tap({ a, ps, hd, sec, b, tall, s }); /* (the audit's tap) */
    if (a.key === 'sit') { const lz = hd[0] * 0.55, lx = -hd[1] * 0.55; put(a, s[2] + 0.02, () => bench3(scr, c, a.at, [lx, lz])); } // (the bench under a man sat on it)
    if (DEBUG.keys) { const k = `${a.team >= 0 ? 'player' : 'other'}:${a.key}${a.key === 'run' ? (a.v > 6 ? ':fast' : a.v > 3 ? ':run' : ':walk') : ''}${a.po?.ball ? ':ball' : ''}`; DEBUG.keys[k] = (DEBUG.keys[k] || 0) + tall; } // (the tools' tally: weighted by how big he is on the picture)
    const heft = a.heft ?? (a.team >= 0 && a.i >= 0 ? heftOf(man(sd, a.team, a.i, a.raw)) : 0.45); // (his flesh and his weight by his build: weight.js)
    put(a, s[2], (hidden) => stood(scr, c, a.at[0], a.at[1], hd, UNIT * (a.size || 1), ps, a.look || g.look, { hidden, heft, wt: a.wt ? { ...a.wt, m: heft } : { m: heft, run: a.key === 'run', breath: sec + A.indexOf(a) * 1.37, hard: a.po?.tired ?? 0 }, animal: g.animal, pat: a.look ? null : g.pat, accent: g.accent, print: a.look ? null : g.print, prop: a.carry && ball && ball[2] < 1.6 ? heldBall(a) : undefined, join: UNIT_DRAW.join, hold: UNIT_DRAW.hold, pb: UNIT_DRAW.pb, build: BUILD, rig: true, up: a.up || 0, headGear: a.bare ? null : g.gear, lookAt: eyes }), figureCull(c, a.at[0], a.at[1], UNIT * (a.size || 1), ps, a.up || 0, BUILD)); /* (bare: the helmet off, under his arm: the anthem) */ /* (figureCull: where he can reach on the picture and where he is solid, for the cast's flush) */
    // (AN-45 a man hitting the grass: the turf thrown up round him, as hard as he came down, gone in under a second)
    if (a.wt?.land && a.wt.land.t < 0.75 && tall > 8) { const L = a.wt.land, px = tall / 20; list.add(s[2] - 0.003, () => dust(scr, s[0], s[1], L.t, L.v, px, 'grass', (a.i ?? 0) + (a.team ?? 0) * 11)); }
    // (GA-5 loose kit, close up: the quarterback's and the linemen's towels tucked in at the waist, trailing as they
    // move and swinging on the stride)
    if (a.team >= 0 && tall > 16 && (a.i === 0 || (a.i >= 6 && a.i <= 10)) && !['down', 'downBack', 'pile', 'tumble', 'dive', 'sprawl'].includes(a.key)) {
      const ah = onScreen(c, [a.at[0] + hd[0] * 0.3, 0, a.at[1] + hd[1] * 0.3]), back = ah ? -Math.sign(ah[0] - s[0]) : 0, v = a.v ?? 0;
      const tx = Math.round(s[0] + back * (tall * 0.08 + Math.min(3, v * 0.25)) + Math.sin(sec * 9 + (a.i ?? 0)) * Math.min(1, v * 0.15)), ty = Math.round(s[1] - tall * 0.47), len = Math.max(2, Math.round(tall * 0.16));
      list.add(s[2] - 0.004, () => { scr.rect(tx, ty, Math.max(1, Math.round(tall / 18)), len, W); scr.set(tx, ty + len, H); }); }
    if (a.pole) { const p0 = [a.at[0] + 0.5, 0, a.at[1] - 0.3], s2 = onScreen(c, p0); if (s2) list.add(s2[2] - 0.01, () => { line3(scr, c, p0, [p0[0], 2.4, p0[2]], H); line3(scr, c, [p0[0] - 0.25, 2.4, p0[2]], [p0[0] + 0.25, 2.4, p0[2]], W); }); }
    // GB-3 the ball in his arm: at his tucked hand, in front of his chest, drawn with him (hidden behind those in front)
    if (a.carry && ball && ball[2] < 1.6 && !(RIG.on && heldBall(a))) { const l = Math.hypot(hd[0], hd[1]), h = ps[6], fx = (h[0] * UNIT) / l, up = -h[1] * UNIT + (a.up || 0); list.add(s[2] - 0.05, () => drawBall(scr, c, Object.assign([a.at[0] + hd[0] * fx, a.at[1] + hd[1] * fx, up - 0.15], { axis: [hd[0] / l, 0.4, hd[1] / l] }))); } // (along his forearm, the point up)
  }
  // (AN-30, AN-31 a group in contact, a tackle, a block, a pile, as one unit: drawn into one depth-tested layer, each body's
  // parts numbered apart, so limbs interleave where they meet (an arm round a waist in front of one body and behind the
  // other) and each keeps its own outline and volume; the picture painted once, after the last of them)
  for (const g of groups.values()) { g.sort((p, q) => q[0] - p[0]); list.add(Math.min(...g.map((x) => x[0])), () => { draw3.layer(scr.w, scr.h); g.forEach(([, fn], k) => { UNIT_DRAW.join = true; UNIT_DRAW.hold = true; UNIT_DRAW.pb = (k % 4) * 32; fn(); }); UNIT_DRAW.join = false; UNIT_DRAW.hold = false; UNIT_DRAW.pb = 0; draw3.paint(scr); }); }
  if (ball && !(carrier && ball[2] < 1.6)) { const sb = onScreen(c, [ball[0], ball[2], ball[1]]); if (sb) list.add(sb[2], () => drawBall(scr, c, ball)); } // (in the air or on the grass: with everyone else, by how near it is)
  if (extra) extra(list, c);
  list.flush();
  for (const sg of [1, -1]) if (near(sg)) posts(scr, c, sg);
  if (DEBUG.rings) drawRings(scr, c, A, ball);
}
// a body too small to be one (under FAR_PX tall): its helmet, jersey, pants and legs as a few pixels, lying down if down
const FAR_PX = 7;
function figure(scr, s, tall, lk, key) {
  const x = Math.round(s[0]), y = Math.round(s[1]), h = Math.max(3, Math.round(tall));
  if (key === 'down' || key === 'downBack' || key === 'pile' || key === 'dive') { scr.rect(x - 2, y - 1, 4, 1, lk.suit); scr.set(x + 2, y - 1, lk.skin); return; }
  const leg = Math.max(1, Math.round(h * 0.4)), body = Math.max(1, h - leg - 1);
  scr.rect(x - (leg > 1 ? 1 : 0), y - leg, leg > 1 ? 2 : 1, leg, lk.legs); scr.rect(x - 1, y - leg - body, 2, body, lk.suit); scr.set(x, y - h, lk.skin);
}
// GB-3 the ball: dark leather in a white rim with its laces, never under two pixels long; in the air it grows with its
// height (as if it came up toward the lens) and throws a shadow on the grass under it, so a pass's arc reads. It is drawn
// in its place among the players, not over them: a carried ball is in the carrier's arm (tucked()), his pose the tell
// GB-3 the ball as a ball: a long leather shape (its length along its axis, ball.axis, in the world) with its laces
// along one side, small, dark leather in a dark edge; in the air it grows with its height as it comes up toward the
// lens, its shadow on the grass. Thrown, it spirals (its point along its flight, the laces round and round: ball.spin);
// kicked or punted, it turns end over end; carried, along the arm; down, on its side; on the tee, stood up on end.
function drawBall(scr, c, ball) {
  const [x, z, h] = ball, ctr = [x, h + 0.15, z], s = onScreen(c, ctr); if (!s) return; 
  const lift = clamp((h - 1.6) / 6, 0, 1), grow = 1 + lift * 0.9, R = 0.12 * grow, L = 0.2 * grow, ax = ball.axis || [1, 0, 0];
  const p1 = onScreen(c, [ctr[0] + ax[0] * L, ctr[1] + ax[1] * L, ctr[2] + ax[2] * L]), p2 = onScreen(c, [ctr[0] - ax[0] * L, ctr[1] - ax[1] * L, ctr[2] - ax[2] * L]); if (!p1 || !p2) return;
  if (h > 1.8) { const g = onScreen(c, [x, 0, z]); if (g) scr.ellipse(Math.round(g[0]), Math.round(g[1]), Math.max(1, Math.round((c.F * L) / g[2])), 1, K); }
  const px = Math.round(s[0]), py = Math.round(s[1]); if (scr.note('ball', px, py, {})) return;
  // (never smaller than a few pixels: at the main camera's distance it is still a ball, a dark edge round leather and a lace)
  const r = Math.max(1.1, (c.F * R) / s[2]), sc = Math.max(1, 1.6 / Math.max(0.01, Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) / 2));
  const ax1 = s[0] + (p1[0] - s[0]) * Math.min(sc, 4), ay1 = s[1] + (p1[1] - s[1]) * Math.min(sc, 4), bx = s[0] + (p2[0] - s[0]) * Math.min(sc, 4), by = s[1] + (p2[1] - s[1]) * Math.min(sc, 4), dx = bx - ax1, dy = by - ay1, ll = dx * dx + dy * dy || 1e-6;
  const dist = (X, Y) => { const u = clamp(((X - ax1) * dx + (Y - ay1) * dy) / ll, 0, 1), qx = ax1 + dx * u - X, qy = ay1 + dy * u - Y; return [Math.hypot(qx, qy) - r * (0.55 + 0.45 * Math.sin(Math.PI * u)), u]; }; // (a capsule that tapers to its points)
  const x0 = Math.floor(Math.min(ax1, bx) - r - 2), x1 = Math.ceil(Math.max(ax1, bx) + r + 2), y0 = Math.floor(Math.min(ay1, by) - r - 2), y1 = Math.ceil(Math.max(ay1, by) + r + 2);
  const laces = ball.spin == null || Math.cos(ball.spin) > -0.2, nx = -dy / Math.sqrt(ll), ny = dx / Math.sqrt(ll), side = ny > 0 ? -1 : 1; // (the laces on the side toward the sky, as it turns)
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const [d, u] = dist(X + 0.5, Y + 0.5); if (d > 1) continue; if (d > 0) { scr.set(X, Y, K); continue; }
    const off = ((X + 0.5 - ax1 - dx * u) * nx + (Y + 0.5 - ay1 - dy * u) * ny) * side;
    scr.set(X, Y, laces && u > 0.3 && u < 0.7 && Math.abs(off - r * 0.25 * Math.cos(ball.spin ?? 0)) < 0.6 ? W : S);
  }
}
// (lying down with it: the ball is under him, not in his arm)
const LYING = new Set(['down', 'downBack', 'pile', 'tumble', 'sprawl', 'dive', 'kneel']); // ('sit': upright, on the bench)
// the benches and their people on the two sidelines (GF-4): the home side's on the near one, the visitors' across the field
// GA-6 the field's edges: the chain crew on the far sideline (the box at the line of scrimmage, the two rods ten
// yards apart ending at the line to gain, in white bibs, each with his pole up), and the home side's cheerleaders in
// the near corners, clapping through the play and up for the home side's big moments
const PRESS = { skin: H, sleeve: K, suit: S, thigh: K, legs: K, shoes: K }, BIB = { skin: H, sleeve: K, suit: W, thigh: K, legs: K, shoes: K }, CREW = ['owl', 'yak', 'hog'];
function edgesOf(sd, e, b, sec) {
  const A = [];
  if (e.act === 'snap' && b.togo && b.off >= 0) { const xs = [at(b.off, e.q, b.yl ?? e.yl, MID)[0], at(b.off, e.q, (b.yl ?? e.yl) + b.togo - 10, MID)[0], at(b.off, e.q, (b.yl ?? e.yl) + b.togo, MID)[0]];
    xs.forEach((x, n) => A.push({ team: -1, at: [x, -(MID + 1.4)], key: 'set', head: [x, 0], look: BIB, animal: CREW[n], pole: true })); }
  const look = { skin: H, sleeve: sd.look?.[0]?.suit ?? W, suit: sd.look?.[0]?.suit ?? W, thigh: W, legs: H, shoes: W }, up = b.cheer === 0 && (b.hype ?? 0) > 0.6;
  for (let n = 0; n < 6; n++) { const end = n < 3 ? -1 : 1, x = end * (27 + (n % 3) * 3.2), beat = 0.5 + 0.5 * Math.sin((sec * 2.2 + n * 0.5) * Math.PI); /* (AN-49 the routine's beat swung, never flipped) */
    A.push({ team: -1, at: [x, MID + 3 + (n % 2) * 0.8], key: up ? 'up' : 'clap', po: up ? {} : { from: { key: 'set', w: smooth01(beat) } }, head: [0, 0], look, animal: ['fox', 'cat', 'doe'][n % 3], size: 0.92, up: up ? 0.3 * smooth01(beat) : 0 }); }
  // (the photographers knelt along each end line either side of the posts, lenses after the ball)
  for (const end of [-1, 1]) for (let n = 0; n < 4; n++) { const z = (n < 2 ? -1 : 1) * (6 + (n % 2) * 5 + hash(n * 13 + end + 9) * 2), x = end * (ENDL + 1.6);
    A.push({ team: -1, at: [x, z], key: 'shoot', head: null, look: PRESS, animal: CREW[(n + (end > 0 ? 1 : 0)) % 3], size: 0.95 }); }
  // (the home side's band along the foot of the stand behind one end zone: three ranks in white coats in the home
  // colours, horns up and swaying on the beat, playing up the home side's big moments)
  const band = { skin: H, sleeve: sd.look?.[0]?.suit ?? E, suit: W, thigh: K, legs: K, shoes: K }, loud = b.cheer === 0 && (b.hype ?? 0) > 0.6;
  for (let r = 0; r < 3; r++) for (let n = 0; n < 7; n++) { const x = -(ENDL + 3.4 + r * 1.3), z = (n - 3) * 2.1 + (r % 2) * 1.05;
    A.push({ team: -1, at: [x, z], key: 'horn', head: [x - 10, z], look: band, animal: BAND[(r * 7 + n) % BAND.length], size: 0.9, up: loud ? 0.12 * Math.max(0, Math.sin((sec * 4 + n + r) * Math.PI)) : 0 }); } /* (AN-49 bouncing on the beat, never popped up and down) */
  return A;
}
const BAND = ['owl', 'fox', 'hog', 'yak', 'emu', 'bat', 'cod'];
// GB-22 the sidelines, live (the world the broadcast is a layer over): every man of each side's active roster who is
// not on the field (the starters of the other unit, the specialists, the backups, the depth men), on his team's
// sideline between the 30s: most of them stood along the front of the team area or sat on the bench behind; the unit
// that goes on next stood up at the white with its helmets on (the punt or the kicking team before a fourth down); the
// kicker warming up, kicking into the net behind the bench when a kick may be next; a man hurt earlier on the bench with
// a trainer; a passer who has just thrown a pick, or a man who missed a tackle on a score, sat with his coordinator and
// the tablet going over it; the head coach and his coordinators at the front. ctx: { E (the game's events), i (the
// event being shown), lu (each side's lineup) }
const DEPTH = 14, ANIMAL_LIST = ['owl', 'hog', 'fox', 'ant', 'yak', 'emu', 'olm', 'eel', 'cod', 'bat', 'asp', 'fly']; // (the depth men each side dresses beyond its squad and bench: a look, a number, no name on the broadcast)
const TRAINER = { skin: H, sleeve: W, suit: W, thigh: S, legs: S, shoes: K };
// AN-49 the swings, made once each on first use (the poses they swing between are built further down the file)
const SWG = new Proxy({}, { get(o, k) { if (!o[k]) { const mk = { upLeap: () => swing(F.leap, gridOld('armsUp'), 3), spike: () => swing(F.stand, gridOld('spike'), 3), fists: () => swing(gridOld('armsUp'), F.fists, 3), clap: () => swing(F.stand, F.fists, 5), fair: () => swing(mix(gridOld('sky'), F.stand, 0.4), gridOld('sky'), 4) }; for (const s of ['sigHold', 'sigPush', 'sigChop', 'sigMask']) mk[s] = () => swing(mix(gridOld(s), gridOld('square'), 0.35), gridOld(s), 2.2); o[k] = mk[k](); } return o[k]; } });
// AN-49 a heading turned part of the way from one to another (w 0 … 1), the short way round, about where he stands
function turnTo(at, h0, h1, w) { const a0 = Math.atan2(h0[1] - at[1], h0[0] - at[0]), a1 = Math.atan2(h1[1] - at[1], h1[0] - at[0]); let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const a = a0 + d * clamp(w, 0, 1); return [at[0] + Math.cos(a) * 10, at[1] + Math.sin(a) * 10]; }
// AN-49 the bench's cheering: up on the toes with the arms going and back down, eased through the poses between, never
// switched (it hopped from stood to arms-up in a frame, about once a second); w: how far up, 0 … 1
// (the arms pumped up and down slowly, about every two and a half seconds; the bounce on the toes on the beat, down
// through the landing; ph: his own beat, rad)
const cheerW = (ph) => ({ arms: smooth01(0.55 + 0.6 * Math.sin(ph * 0.36)), lift: 0.18 * Math.max(0, Math.sin(ph)) });
const cheering = (c) => (!c || c.arms <= 0 ? { key: 'set', up: c ? c.lift * 0.5 : 0 } : { key: 'up', up: c.lift, po: c.arms < 1 ? { from: { key: 'set', w: c.arms } } : {} });
// AN-49 the kicker warming up into the net, a loop with no seam: a run-up and the kick (u −0.7 … 1.1), the follow-through
// let down, a walk back to his mark turned away from the net, and round to face it again (he slid back on the kick and
// was put back on his mark in a frame, every 2.2 s)
const WARM = 4.6;
function warmUp(sec, z) {
  const ph = ((sec % WARM) + WARM) % WARM, X0 = -22, X1 = -23.2, turn = (a, b, w) => a + (b - a) * smooth01(w); let x, key, po = {}, th;
  if (ph < 1.8) { const u = -0.7 + (ph / 1.8) * 1.8; x = X0 + (X1 - X0) * smooth01(ph / 0.9); key = 'kick'; po = { u, from: ph < 0.35 ? { key: 'set', w: ph / 0.35 } : null }; th = Math.PI; } /* (out of his stand into the run-up, not switched) */
  else if (ph < 2.2) { x = X1; key = 'set'; po = { u: 1.1, from: { key: 'kick', w: (ph - 1.8) / 0.4 } }; th = turn(Math.PI, 0, (ph - 1.95) / 0.25); }
  else if (ph < 4.1) { const w = (ph - 2.2) / 1.9; x = X1 + (X0 - X1) * smooth01(w); key = 'run'; th = 0; po = { from: w < 0.12 ? { key: 'set', w: w / 0.12 } : null }; }
  else { x = X0; key = 'set'; th = turn(0, Math.PI, (ph - 4.1) / 0.4); po = { from: ph < 4.3 ? { key: 'run', w: (ph - 4.1) / 0.2 } : null }; }
  return { at: [x, z], key, po, v: key === 'run' ? 1.4 : 0, dist: key === 'run' ? (ph - 2.2) * 1.4 : 0, head: [x + Math.cos(th) * 4, z + Math.sin(th) * 4] };
}
function sidelines(sd, sec, hype, cheer, only = null, ctx = null) {
  const A = [], E = ctx?.E || [], ci = ctx?.i ?? -1, cur = E[ci] || null, ahead = (n) => { for (let j = ci + 1; j < E.length && j <= ci + n; j++) if (['snap', 'punt', 'fg', 'kick'].includes(E[j].act)) return E[j]; return null; };
  const next = ahead(4), off = cur?.off ?? next?.off ?? 0;
  for (const team of only ?? [0, 1]) {
    const z = team === 0 ? MID + 4 : -(MID + 4), sz = Math.sign(z), tm = sd.c[team], squadN = tm.squad.length;
    // (who is on the field now: the side with the ball its offence, the other its defence; the rest are here)
    const onField = new Set(team === off ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    const here = [...Array(squadN + (tm.bench?.length || 0)).keys()].filter((j) => !onField.has(j));
    // (GB-22a the unit going on next, at the white with helmets on)
    const unit = next && next.act !== 'snap' && (next.act === 'punt' || next.act === 'fg' ? next.off === team : next.act === 'kick' && (next.rec === team || next.off === team)) ? new Set(next.act === 'punt' ? [P_AT, 19, 20, 5, 15] : next.act === 'fg' ? [K_AT, P_AT, 5] : [K_AT, 19, 20, 15, 16]) : new Set();
    // (GB-22b the stories on the bench: the last hurt man of this side, sat with a trainer; a pick thrown or a score given
    // up on this side's last drive: the man and his coordinator over the tablet)
    let hurt = -1, review = -1; for (let j = ci; j >= 0 && j >= ci - 40; j--) { const x = E[j]; if (!x) continue; if (hurt < 0 && x.act === 'inj' && x.team === team && x.sev !== 'plays') hurt = x.who; if (review < 0 && x.act === 'snap' && x.res === 'int' && x.off === team) review = 0; if (review < 0 && x.act === 'snap' && x.td && x.off !== team && x.tk == null && x.moves?.some((m) => m.miss && m.by >= 11)) review = (x.moves.find((m) => m.miss && m.by >= 11).by); }
    let row = 0, bench = 0;
    for (const j of here) {
      if (j === hurt) { A.push({ team, i: j, raw: true, at: [9, z + sz * 1.6], key: 'kneel', head: [9, z - sz * 3], bare: true }, { team: -1, at: [9.8, z + sz * 1.2], key: 'kneel', head: [9, z + sz * 1.6], look: TRAINER, animal: 'emu' }); continue; }
      if (j === review) { A.push({ team, i: j, raw: true, at: [3.6, z + sz * 1.7], key: 'kneel', head: [4.6, z + sz * 1.7], bare: true }, { team: -1, at: [4.7, z + sz * 1.5], key: 'coach', head: [3.6, z + sz * 1.7], look: SUIT, animal: tm.oc, gear: HEADSET }); continue; }
      if (unit.has(j)) { const x = -6 + [...unit].indexOf(j) * 2.2; A.push({ team, i: j, raw: true, at: [x, z - sz * 1.6], key: 'set', head: [x, 0] }); continue; }
      if (j === K_AT && next && (next.act === 'fg' || next.act === 'kick' || (next.down ?? 0) >= 3)) { A.push({ team, i: j, raw: true, bare: true, ...warmUp(sec, z + sz * 1.2) }); continue; } // (warming up into the net: AN-49 a loop with no seam)
      // (the rest: a front row stood along the team area, a second behind it, and those sat on the bench at the back)
      const sit = (j % 3 === 2) && bench < 10;
      if (sit) { const x = -14 + bench * 2.8; bench++; A.push({ team, i: j, raw: true, at: [x, z + sz * 2.4], key: 'sit', head: [x, 0], bare: hash(j + team * 7) < 0.6 }); continue; }
      const x = -16 + (row % 15) * 2.2 + hash(j * 7 + team) * 0.8, depthRow = Math.floor(row / 15); row++;
      const up = cheer === team && hype > 0.7 ? cheerW(sec * 7 + j) : null;
      A.push({ team, i: Math.min(squadN + (tm.bench?.length || 0) - 1, j), raw: true, at: [x, z + depthRow * 1.3 * sz - sz * 0.3], ...cheering(up), head: [x, 0], bare: hash(j * 3 + team) < 0.35 });
    }
    // (the depth men: a look and a number, filling out the sideline)
    for (let n = 0; n < DEPTH; n++) { const x = -15 + n * 2.3 + hash(n * 11 + team) * 0.6, up = cheer === team && hype > 0.7 ? cheerW(sec * 6 + n) : null; const bareD = hash(n + team * 5) < 0.5; A.push({ team: -1, at: [x, z + sz * 3.4], ...cheering(up), head: [x, 0], look: sd.kit[team], animal: ANIMAL_LIST[Math.floor(hash(n * 13 + team * 29) * ANIMAL_LIST.length)], gear: bareD ? null : HELMET[sd.cap[team]] }); }
    A.push({ team: -1, subject: team, raw: true, at: [-1, z * 0.94], key: 'coach', head: [0, 0], look: SUIT, animal: tm.coach, gear: CALLER[sd.cap[team]] }); // (the head coach: the play caller's shot is of him)
    if (review < 0) A.push({ team: -1, at: [2.5, z * 0.97], key: 'set', head: [0, 0], look: SUIT, animal: tm.oc, gear: HEADSET }); // (a coordinator)
    A.push({ team: -1, at: [-3.5, z * 0.97], key: 'set', head: [0, 0], look: SUIT, animal: tm.dc, gear: HEADSET }); // (the other coordinator)
    A.push({ team: -1, at: [12 + team * 3, z * 1.04], key: 'set', head: [0, 0], look: { ...SUIT, suit: H, sleeve: H }, animal: tm.dc }); // (the equipment manager)
  }
  return A;
}
// the officials on a play: the white cap behind the offence, the line judges on the sidelines at the line
// GA-1 their signals once a play is over: both arms straight up for a score, an arm out down the field for a first down
// GB-18 the officials where the crew stands: the referee (the white cap) behind the quarterback and off to his side,
// the umpire in the offensive backfield across from him, a judge on each sideline on the line of scrimmage, the side and
// field judges downfield on the sidelines, the back judge deep. In
// the play the sideline judges run with the ball along their lines, and when it is down the one on the nearer side
// runs in to where it stopped and marks it (an arm out at the spot), so where the ball got is plain to see. o: { los
// ([x, z], the line), sgn (the way the offence goes), ball ([x, z], now), lag (the ball half a second ago), tt (s
// into the play; null: between plays), end (when the play was over), spot (where it ended), gun, sig }
function officials(cast, o) {
  const { los, sgn, sig = null } = o, key = sig === 'td' ? 'sigTD' : sig === 'first' ? 'sigFirst' : 'set', ball = o.ball || los, look = { look: REF, animal: cast.ref };
  const head = sig === 'first' ? [los[0] + sgn * 20, 0] : ball, deep = o.gun ? 5 : 1.2;
  const ref = { team: -1, at: [los[0] - sgn * (deep + 5), los[1] + 3], key, head, ...look, gear: CAP[W] }, ump = { team: -1, at: [los[0] - sgn * (deep + 9), los[1] - 4], key: 'set', head: ball, ...look }; /* (the umpire in the offensive backfield, across from the referee: the NFL's crew since 2010, not in among the linebackers) */
  const lx = o.lag ? o.lag[0] : los[0], A = [ref, ump];
  for (const sd of [1, -1]) A.push({ team: -1, at: [lx, sd * (MID + 1.4)], key: 'set', head: ball, ...look });
  A.push({ team: -1, at: [los[0] + sgn * 24, los[1] * 0.4], key: 'set', head: ball, ...look }); // (the back judge deep in the middle)
  for (const sd of [1, -1]) A.push({ team: -1, at: [los[0] + sgn * 18, sd * (MID - 2)], key: 'set', head: ball, ...look }); // (the side and field judges downfield on the sidelines: the seven of an NFL crew)
  if (o.tt != null && o.tt > 0 && (o.end == null || o.tt <= o.end)) for (const x of A) if (x.key === 'set') x.key = 'refReady'; // (the crew in the play: in their stance, watching it, never stood flat)
  if (o.tt != null && o.end != null && o.tt > o.end && o.spot) { // (the ball down: the nearer judge in to the spot to mark it)
    const sd = o.spot[1] >= 0 ? 1 : -1, j = A[sd > 0 ? 2 : 3], from = [j.at[0], j.at[1]], to = [o.spot[0], o.spot[1] + sd * 1.1], d = Math.hypot(to[0] - from[0], to[1] - from[1]), u = clamp(((o.tt - o.end) * 6.5) / Math.max(1, d), 0, 1);
    j.at = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)]; j.key = u < 1 ? 'run' : 'coach'; j.head = u < 1 ? to : [o.spot[0], o.spot[1]]; j.v = 6.5; j.dist = u * d;
    if (o.fetch && u >= 1) { j.key = 'set'; A.fetched = [j.at[0], j.at[1] - sd * 0.5]; } // (an incompletion: he has gone and got the ball, and has it)
  }
  return A;
}

// GB-23 the flag: out of the hand of the official who saw it, at the moment he saw it, a bright little flop through the
// air to the grass a few yards on toward the foul; there it lies till the penalty is sorted out. → { ci (which of the
// crew threw it), from, to ([x, z]), ft (when, in the play) } or null. The crew in order: the white cap, the umpire,
// the judge on the near sideline (z > 0), the far one, the back judge
const FLAG_AIR = 0.65;
const CREW_OF = { 0: 0, 1: 1, 2: 3, 3: 2, 4: 4 }; // (the sim's crew → the picture's: its line judges by the sideline they are on)
function flagPath(cast, e, los0, sgn) {
  const p = e?.pen; if (!p || p.ft == null) return null;
  const ft = Math.max(0, p.ft), ball = e.act === 'snap' ? playAt(e, ft, e.q).ball : [los0[0], los0[1], 0], ci = CREW_OF[p.ref ?? 0] ?? 0;
  const crew = officials(cast, { los: los0, sgn, ball: [ball[0], ball[1]], lag: e.act === 'snap' ? playAt(e, Math.max(0, ft - 0.5), e.q).ball : null, tt: e.act === 'snap' ? ft : null, end: 99, gun: e.form === 'gun' });
  const from = crew[ci].at, spot = p.fd != null ? at(e.off, e.q, e.yl + p.fd, p.fw) : [ball[0], ball[1]], dx = spot[0] - from[0], dz = spot[1] - from[1], l = Math.hypot(dx, dz) || 1, go = Math.min(l * 0.8, 6) + 0.8;
  return { ci, from, to: [from[0] + (dx / l) * go, from[1] + (dz / l) * go], ft };
}
// the official who threw it walks to the white cap, between him and the flag, and they talk it over, facing each other
// (the white cap threw it himself: the umpire comes to him)
function meet(crew, F, k) {
  const a = crew[0], o = crew[F.ci === 0 ? 1 : F.ci], mid = [lerp(a.at[0], F.to[0], 0.5), lerp(a.at[1], F.to[1], 0.5)], u = smooth(clamp(k * 2.2, 0, 1));
  for (const [m, sd] of [[a, -1], [o, 1]]) { const goal = [mid[0] + sd * 0.55, mid[1] + sd * 0.2], from = m.at; m.at = [lerp(from[0], goal[0], u), lerp(from[1], goal[1], u)]; m.key = u < 1 ? 'run' : 'coach'; m.v = 3; m.dist = u * Math.hypot(goal[0] - from[0], goal[1] - from[1]); m.head = u < 1 ? goal : [mid[0] - sd * 2, mid[1] - sd * 0.4]; }
  return mid;
}
// the flag where it is u seconds after it left the hand (in the air for FLAG_AIR, then on the grass), drawn among the rest
function flagThing(scr, list, c, F, u, sec) {
  const v = clamp(u / FLAG_AIR, 0, 1), x = lerp(F.from[0], F.to[0], v), z = lerp(F.from[1], F.to[1], v), y = v < 1 ? 1.9 * (1 - v) + 1.6 * Math.sin(Math.PI * v) : 0.03;
  const s = onScreen(c, [x, y, z]); if (!s) return;
  list.add(s[2] - 0.02, () => { const n = Math.max(1, Math.round((c.F * 0.22) / s[2])), px = Math.round(s[0]), py = Math.round(s[1]);
    if (v < 1) { const fl = Math.floor(sec * 14) % 2; scr.rect(px - (fl ? n : 0), py - n, n * 2 - (fl ? 0 : 1), n + fl, W); scr.set(px + n, py - n + 1, H); } // (tumbling, the cloth flopping over its weight)
    else { const g = onScreen(c, [x, 0, z]); if (g) { scr.rect(Math.round(g[0]) - n, Math.round(g[1]) - 1, n * 2 + 1, Math.max(1, Math.round(n * 0.6)), W); scr.set(Math.round(g[0]) + n + 1, Math.round(g[1]) - 1, H); } } });
}
// GT-6 a team's mark at half size (six pixels square), for the bug, and on the picture (ui/marks.js)
// ---------- the bar (GB-7, GB-8) ----------
const clockText = (secs) => { const s = Math.max(0, Math.ceil(secs)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const QN = ['1ST', '2ND', '3RD', '4TH'], DN = ['1ST', '2ND', '3RD', '4TH'];
// GB-7b the bug is an overlay on the whole broadcast (the live play, the replays, the cutaways to the sidelines and
// the stands, the walk back): it goes only where another graphic takes its place and the score means nothing to what
// is shown: a full-screen card, the desk, the half-time show, the commercials (which never reach here)
const BUG_OFF = new Set(['card', 'desk', 'halftime']);
// GB-7c the bug sits bottom right (the field runs across the picture and the line of scrimmage up the middle of it, so
// the turf low in the corner is what it covers), three rows and nothing else: the visitors over the home side, each
// with the ball by it when it has it, its mark, its city's letters, its timeouts left as pips and its score; the
// quarter and the time left in a column at the right; under them the down and distance, the play clock (from 15 down,
// or all the way on a no-huddle drive) and the station's sun. Beside it, as tall as it, the feed (bar)
const BUG_H = 24, BUG_Y = SH - BUG_H - 1;
const bugWidth = (sd, b) => { const sc = Math.max(...[0, 1].map((tm) => textWidth(String(b.score[tm])))), cd = Math.max(...[0, 1].map((tm) => textWidth(sd.c[tm].code))); return Math.max(4 + 7 + cd + 2 + 3 + sc + 4 + 2 + textWidth('00:00') + 2, 2 + textWidth('4TH & 10') + 3 + textWidth('FLAG') + 4 + 10); }; // (GB-7d room on the bottom row for the down and distance and the play clock's box (or the flag's) beside it, the sun after)
function bug(scr, f, sd, sec) {
  const b = f.b, fin = b.scene === 'final' || b.card === 'result';
  if (BUG_OFF.has(b.scene)) return 0;
  const bw = bugWidth(sd, b), x0 = SW - bw - 1, y = BUG_Y + 2, cd = Math.max(...[0, 1].map((tm) => textWidth(sd.c[tm].code))), sc = Math.max(...[0, 1].map((tm) => textWidth(String(b.score[tm]))));
  scr.rect(x0, BUG_Y, bw, BUG_H, K); scr.rect(x0, BUG_Y, bw, 1, S);
  [1, 0].forEach((tm, r) => {
    const yy = y + r * 7, has = !fin && b.off === tm; let x = x0 + 1;
    if (has) { scr.rect(x, yy + 2, 3, 1, W); scr.rect(x + 1, yy + 1, 1, 3, W); } x += 4; // (the ball: a little diamond, by the side with it)
    drawLogoSmall(scr, sd.c[tm], x, yy + 1); x += 7;
    scr.text(sd.c[tm].code, x, yy, has ? W : H); x += cd + 2;
    for (let j = 0; j < 3; j++) scr.rect(x, yy + j * 2, 2, 1, j < (b.tos?.[tm] ?? 0) ? W : M); x += 3; // (the timeouts, upright pips)
    const s2 = String(b.score[tm]); scr.rect(x, yy - 1, sc + 4, 7, tm === 1 ? E : M); scr.text(s2, x + 2 + sc - textWidth(s2), yy, W);
  });
  const rx = x0 + bw - 2, q = b.q > 4 ? 'OT' : QN[b.q - 1], clk = clockText(GI.quarterSecs(b.q) - lerp(b.clock[0], b.clock[1], f.k)), qs = fin ? t('tv.gi.final').toUpperCase() : q;
  scr.text(qs, rx - textWidth(qs), y, W); if (!fin) scr.text(clk, rx - textWidth(clk), y + 7, W);
  const y3 = y + 15; scr.rect(x0 + 1, y3 - 2, bw - 2, 1, M);
  emblem(scr, rx - 5, y3 + 2, 3, { sec }); // (the station's sun: Paradise Sports)
  // GB-7d the down and distance always there while the game is on (KICKOFF for a kickoff, the try after a score);
  // the play clock in its own box beside it whenever it is running; a flag takes the play clock's place (that time is
  // not being used: both clocks stop while it is sorted out, GR-10b)
  if (!fin) {
    const e = b.e, tryOn = e?.try || (e?.act === 'fg' && e.kind === 'pat') || b.kind === 'celebrate' || (e?.td && !b.earlier && (b.settle || b.rp || b.kind === 'after' || b.kind === 'replay')) /* (after the score, before the try: never ahead of the play that scores) */, kick = e?.act === 'kick' || b.kind === 'kick';
    const dd = (tryOn ? t(e?.try ? 'tv.gi.bug.two' : 'tv.gi.bug.try') : kick ? t('tv.gi.bug.kickoff') : b.off >= 0 && b.down ? (b.yl + b.togo >= 100 ? t('tv.gi.goal', { d: DN[b.down - 1] }) : t('tv.gi.and', { d: DN[b.down - 1], n: b.togo })) : '').toUpperCase();
    if (dd) scr.text(dd, x0 + 2, y3, W);
    const px = Math.max(x0 + 4 + textWidth(dd), rx - 10 - textWidth('FLAG') - 4);
    if (b.flag) { const fl = t('tv.gi.flag').toUpperCase(), pw = textWidth(fl) + 4; if (px + pw <= rx - 7) { scr.rect(px, y3 - 1, pw, 7, Math.sin(sec * 6) > -0.6 ? W : H); scr.text(fl, px + 2, y3, K); } }
    else if (b.pcl) { const left = Math.max(0, Math.ceil(lerp(b.pcl[0], b.pcl[1], f.k))), str2 = `:${String(left).padStart(2, '0')}`, pw = textWidth(str2) + 4; if (px + pw <= rx - 7) { scr.rect(px, y3 - 1, pw, 7, left <= 5 ? H : M); scr.text(str2, px + 2, y3, left <= 5 ? K : W); } } }
  return bw;
}
// GB-8b the booth calls the play as it happens, a line at a time along the bottom (the drop or the handoff, the throw
// and who for, the catch, the pick, the sack, a cut to the open lane, a man made to miss, the score), and as the play
// ends what happened on it comes up and holds (HOLD seconds) over the pile and the walk back
const HOLD = 7;
function pbpLine(e, tt, sd) {
  if (e?.act !== 'snap' || e.try || e.spike || e.kneel) return '';
  const k = e.off, nm = (i) => (i == null || i < 0 ? '' : man(sd, i < 11 ? k : 1 - k, i).name), car = e.car, th = e.thr, items = [];
  if (e.kind === 'pass' || th) items.push([0.2, 'tv.gi.pbp.drop', nm(QB)]); else if (car != null && car !== QB) items.push([0.2, 'tv.gi.pbp.hand', nm(QB), nm(car)]); else items.push([0.2, 'tv.gi.pbp.keep', nm(QB)]);
  if (e.kind === 'scramble') items.push([Math.max(0.5, (e.moves || []).find((m) => m.kind === 'escape')?.tt ?? 1.5), 'tv.gi.pbp.scramble', nm(QB)]);
  if (th && th.t != null) {
    if (th.res === 'away') items.push([th.t, 'tv.gi.pbp.away', nm(QB)]);
    else { items.push([th.t, (th.to?.[0] ?? 0) > 15 ? 'tv.gi.pbp.deep' : 'tv.gi.pbp.throw', nm(QB), nm(th.tgt)]);
      const at2 = th.t + (th.air || 0.6); items.push([at2, th.res === 'catch' ? 'tv.gi.pbp.catch' : th.res === 'int' ? 'tv.gi.pbp.int' : th.res === 'tip' ? 'tv.gi.pbp.tip' : 'tv.gi.pbp.pbu', th.res === 'int' ? nm(th.by) : nm(th.tgt)]); } }
  for (const m of e.moves || []) {
    if (m.kind === 'sack') items.push([m.tt, 'tv.gi.pbp.sack', nm(QB), nm(m.by >= 11 ? m.by : m.of ?? e.tk)]); /* (the sack's record has the passer as `by` and the rusher as `of`) */
    else if (m.kind === 'readr' && m.by === car && car !== QB) items.push([m.tt, m.m === 'spd' ? 'tv.gi.pbp.bounce' : 'tv.gi.pbp.cut', nm(car)]);
    else if (m.miss && m.of === car && car != null) items.push([m.tt, 'tv.gi.pbp.miss', nm(car), nm(m.by)]);
    else if ((m.kind === 'strip' || m.kind === 'fumble') && !items.some((x) => x[1] === 'tv.gi.pbp.loose')) items.push([m.tt, 'tv.gi.pbp.loose']);
    else if (!th?.t || m.tt < th.t) { if ((m.kind === 'reachqb' || m.kind === 'rushbeat' || m.kind === 'hurry') && m.by >= 11 && !items.some((x) => x[1] === 'tv.gi.pbp.pressure')) items.push([m.tt, 'tv.gi.pbp.pressure', nm(QB), nm(m.by)]); } /* (GS-9 the pressure, the first of it) */
    if (m.kind === 'tackle' && e.kind === 'run' && (e.yac ?? 0) >= 3 && car != null) items.push([Math.max(0, m.tt - 0.3), 'tv.gi.pbp.drag', nm(car), String(Math.round(e.yac))]); /* (GS-9 yards after the contact) */
  }
  if (th && th.t != null && e.qbh?.length && th.res !== 'away') items.push([th.t + 0.05, 'tv.gi.pbp.hit', nm(QB), nm(e.qbh[0])]); /* (GS-9 hit as he throws) */
  if (e.td) items.push([Math.max(0, (e.rt || 2) - 1.2, ...items.map((x) => x[0] + 0.3)), 'tv.gi.pbp.td', nm(car ?? QB)]);
  const now = items.filter((x) => x[0] <= tt).sort((a, b) => a[0] - b[0]).at(-1);
  return now ? t(now[1], { name: now[2] || '', name2: now[3] || '' }) : '';
}
// GB-8c the feed: beside the bug and as tall as it (three lines), the booth's words as they are said: the play by play
// while the play runs, what happened on it when it ends, and the story of the game between plays; empty (nothing drawn,
// the picture clear) when nobody is saying anything. Where the bug is off (a card, the desk), it runs the width
const feedLines = (text, n) => wrapLine(String(text).replace(/\n/g, ' '), n, 3);
function bar(scr, f, sd, sec, replay, callT) {
  if (scr.clean) { scr.said = null; return; }
  const b = f.b, C = chromeOf(scr), bw = C?.bug === false ? 0 : bug(scr, f, sd, sec); // (HL-17 a highlight's use of the overlay: chrome.js)
  const live = b.e && !b.rp && !b.line && !b.settle && b.kind === b.e.act && b.e.act === 'snap', pbp = !C?.caption && live && sec < callT ? pbpLine(b.e, f.k * b.dur, sd) : '';
  const said = captionOf(C) || (pbp ? String(pbp).toUpperCase() : callLine(callText(b.call, sd), sec, callT, b, HOLD) || (scr.said ? String(scr.said).toUpperCase() : '')); scr.said = null; // (scr.said: a word from the picture itself, the fan cam's or the mascots' race's)
  if (said) feed(scr, said, bw);
  const rp = replay || b.replay || !!C, tag = tagWord(C) || (b.slow ? t('tv.hl.slowmo') : b.earlier ? t('tv.gi.earlier') : rp ? t('tv.replay') : t('tv.live')).toUpperCase(), tx = SW - SAFE_X - textWidth(tag) - (rp ? 3 : 9) - (C?.tag === 'classic' ? 6 : 0);
  tagBox(scr, sec, tag, tx, SAFE_Y - 2, !rp); sourceMark(scr, C, tx, SAFE_Y - 2);
}
export const FEED_X = 1;
function feed(scr, said, bw) {
  const right = bw ? SW - bw - 2 : SW - 1, w = right - FEED_X, n = Math.floor((w - 4 + 1) / 4), lines = feedLines(said, n).split('\n'), y0 = BUG_Y + 2 + Math.round((3 - lines.length) * 3.5);
  scr.rect(FEED_X, BUG_Y, w, BUG_H, K); scr.rect(FEED_X, BUG_Y, w, 1, M);
  lines.forEach((l, i) => scr.text(l, FEED_X + 2, y0 + i * 7, W));
}
// ---------- the channel ----------
// The channel for one game: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { teams, records, forms }.
export const _paint = (sd) => fieldTone(sd); // (for the checks: the field's paint, by where on it)
export const _between = (plan, tb) => betweenAt(plan, tb), _playAt = (e, tt) => playAt(e, tt, e.q);
export function gridironChannel(bc, who, { replay = false, cams = replay, angle = 0 } = {}) { // (cams: the replay's cameras on every play, for the highlights and the classics (HL-14); angle 1: the other one)
  const sd = people(who), m = bc.match, cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'], fan: 'emu', racer: 'fox' }, calls = resultTimes(bc), B = bc.beats;
  const E = m.ev || [], house = houseOf(m?.seed ?? 1, bc.finale ? 1 : 0);
  if (m?.teams?.length === 2) queuePractice(idleTask, [m.teams]); // (GL-4 the league's practice in the TV's spare time: camp and the preseason where not done, the week's against each other)
  // where the main camera looks: after the ball, eased (where it was over the last moment, averaged), so it slides
  // GB-1 (as DribbleHoops' DB-1): the main camera follows the ball loosely: where it looks trails the ball (where the
  // ball has been over the last second and a bit, averaged) and has GIVE yards either side before it is pulled along,
  // so a short pass or a step does not move the picture, and a run up the field does; between plays, the line of
  // scrimmage
  const GIVE = 7, seen = new Map(), ids = new Map(); // (the ball's places the camera has looked up, by event and a sixtieth of a second: the next frames ask again)
  const cached = (e, tt) => { const key = `${ids.get(e) ?? ids.set(e, ids.size).get(e)}:${Math.round(tt * 60)}`; let p = seen.get(key); if (!p) { if (seen.size > 600) seen.clear(); p = ballAt(e, tt, e.q); seen.set(key, p); } return p; };
  const ballOf = (b, k) => { const e = b.next ?? b.e; if (b.chor) return cached(e, 0); if (e && (e.act === 'snap' || e.act === 'kick' || e.act === 'punt' || e.act === 'fg')) return cached(e, b.line ? 0 : b.settle ? e.rt + k * b.dur : b.rp ? 0 : k * b.dur); return b.off >= 0 && b.scene === 'field' && b.cam === 'main' ? at(b.off, b.q, b.yl ?? 50, b.w ?? MID) : null; };
  // (CC-1, CC-2 the main camera holds: a dead zone round the ball, eased moves, both along the field and across it,
  // worked out once (ui/follow.js); a jump between plays is a cut)
  const ballNow = (sec) => { if (!bc.beats?.length) return null; const f = frame(bc, sec); return ballOf(f.b, f.k); };
  let tx = null, tz = null; void GIVE;
  // (GB-1a the camera leads a pass: from the moment the ball is thrown it goes for where the ball is going (the catch
  // point), not where it is, so a catch on the sideline or deep is in the picture when it is made; across the field it
  // moves quicker toward a sideline catch)
  const leadNow = (sec) => { if (!bc.beats?.length) return null; const f = frame(bc, sec), b = f.b, e = b.e; if (e?.act === 'snap' && e.thr && e.thr.res !== 'away' && !b.rp && !b.line && !b.settle && !b.chor) { const tt = f.k * b.dur, th = e.thr; if (tt >= th.t - 0.2 && tt <= th.t + th.air + 0.3) { const to = cached(e, th.t + th.air), now = ballNow(sec) || to; const w = 0.6 * Math.min(clamp((tt - (th.t - 0.2)) / 0.5, 0, 1), clamp((th.t + th.air + 0.3 - tt) / 0.3, 0, 1)); /* (WN-2 eased into and out of: a jump in the aim the follow would take for a cut, a frame skipped mid-play) */ return [now[0] + (to[0] - now[0]) * w, now[1] + (to[1] - now[1]) * w]; } } return ballNow(sec); }; // (most of the way to the catch point, the ball and the man going to it still in the picture)
  tx = followTrackAhead((t2) => leadNow(t2)?.[0] ?? null, 0, bc.total, { dead: 4, vmax: 38, acc: 55, jump: 6, lo: -48, hi: 48 });
  tz = followTrackAhead((t2) => leadNow(t2)?.[1] ?? null, 0, bc.total, { dead: 5, vmax: 18, acc: 30, jump: 6 });
  const aimX = (sec) => tx(sec), aimZ = (sec) => tz(sec);
  // (the production's timeline: what the broadcast will need is made ahead in the TV's spare time, before the shot that
  // first wants it, not in that shot's first picture: the cameras' following over the whole game, the gaits and heads
  // on the rig, and every man's shirt baked into his texture, the starters first)
  idleTask(tx, (ms) => tx.work(ms), true); idleTask(tz, (ms) => tz.work(ms), true);
  if (RIG.on) warmSport(BUILDS.gridiron);
  for (const team of [0, 1]) for (const p of sd.c[team].squad) bakeSoon(printFor(sd.c[team], p, sd.kit[team].suit === W));
  const focus = (sec) => (ballNow(sec) ? [aimX(sec), aimZ(sec)] : null);
  // the play from a camera (the main one, or another for a replay or a celebration)
  // AN-5 / AN-49 nobody turns faster than a body can: each man's facing worked out again (without drawing) on a grid of
  // twelfths of a second over the last 0.6 s, remembered per scene, and his facing carried along it turned no faster than
  // TURN_RATE toward where each moment would have him face; so a flip in what he faces becomes a turn
  const HEADS = new Map(), TURN_RATE = (480 * Math.PI) / 180, TURN_G = 12, TURN_WIN = 0.6;
  const wrapA = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const field = (scr, b, k, sec, e, tt, camFor, sceneAt = (x) => playAt(e, x, e.q), sceneKey = null, dry = false) => {
    // (AN-49 a man stood facing the ball turns to it with his body as it goes, a beat behind (where it has been over the
    // last 0.3 s), never swung round in a frame as it flies past him; his head is on it this frame, paint's eyes)
    const s = sceneAt(tt), lag = !sceneKey && tt > 0.1 && !b.line ? [0, 0.1, 0.2, 0.3].map((d) => (d ? (e.act === 'snap' ? ballAt(e, Math.max(0, tt - d), e.q) : sceneAt(Math.max(0, tt - d)).ball) : s.ball)).reduce((q, p) => [q[0] + p[0] / 4, q[1] + p[1] / 4], [0, 0]) : [s.ball[0], s.ball[1]];
    const A = s.list.map((a) => ({ ...a, head: a.head ?? (a.key === 'set' || a.key === 'low' || a.key === 'push' ? lag : null) }));
    const sgn = GI.dirOf(s.team, e.q), x0 = s.ball[0];
    const se = b.next ? b.e : e, sig = b.settle && se?.act === 'snap' ? (se.td ? 'td' : se.down1 === 1 && se.next === se.off ? 'first' : null) : null; // (se: the play the signal is for)
    const los0 = b.chor ? [s.ball[0], s.ball[1]] : playAt(e, 0, e.q).ball.slice(0, 2), live = !b.chor && e.act === 'snap';
    let endS = live && tt > (e.rt || 2) ? playAt(e, e.rt || 2, e.q).ball : null;
    if (endS && e.res === 'tackle' && e.poss === 0 && e.d != null) endS = [at(e.off, e.q, e.yl + e.d, 0)[0], endS[1], endS[2]]; // (GM-30 marked at his forward progress, however far back the hit put him)
    const inc = live && e.res === 'inc', rest = inc && tt > (e.rt || 2) ? playAt(e, (e.rt || 2) + 3.2, e.q).ball : null; // (an incompletion: the official goes to where the ball came to rest)
    const crew = officials(cast, { los: los0, sgn, ball: [s.ball[0], s.ball[1]], lag: live ? playAt(e, Math.max(0, Math.min(tt, e.rt || 2) - 0.5), e.q).ball : null, tt: live ? tt : null, end: (e.rt || 2) + (inc ? 1.2 : 0), spot: rest || endS, fetch: !!rest, gun: e.form === 'gun', sig });
    if (crew.fetched && tt > (e.rt || 2) + 1.2) s.ball = [crew.fetched[0], crew.fetched[1], 1.05];
    // GB-23 the flag out of the hand of the official who saw it; at the conference after, he and the white cap together
    const FP = !b.chor && e.pen ? flagPath(cast, e, los0, sgn) : null;
    if (FP && tt >= FP.ft && tt < FP.ft + 0.45) { crew[FP.ci].key = 'sigFirst'; crew[FP.ci].head = FP.to; }
    const mid = FP && b.kind === 'confer' ? meet(crew, FP, k) : null;
    A.push(...crew, ...sidelines(sd, sec, b.hype, b.cheer, null, { E, i: b.i ?? E.indexOf(e) }), ...edgesOf(sd, e, b, sec));
    // (the heading of a runner: where he is going, a moment on)
    // (each one's pace and heading from where he is a moment on: a runner going under a yard a second walks, and stood
    // still stands; the stride turns over with the distance he has come)
    // (the stride's phase: the ground he has covered over each moment's stride length, kept a 24th of a second at a
    // time from the start of the play, so it turns over smoothly however his pace changes: dist is that phase's ground)
    // (AN-49 stood and going are one move eased by his pace, never switched: under a walk's pace the stance and the walk
    // are mixed by how fast he is going (gw), and his heading turns from the way he faced stood to the way he goes by the
    // same; it flicked between the two, and round, every time a man shuffled at about a yard a second)
    const s2 = sceneAt(tt + 0.15), sB = tt > 0.05 || sceneKey ? sceneAt(tt - 0.2) : null, PH = phasesAt(sceneKey ?? e, sceneAt, tt); s.list.forEach((a, n) => { const p2 = s2.list[n].at, dx = p2[0] - a.at[0], dz = p2[1] - a.at[1], v = Math.hypot(dx, dz) / 0.15;
      const pB = sB?.list[n]?.at, vs = pB ? Math.hypot(p2[0] - pB[0], p2[1] - pB[1]) / 0.35 : v; // (his pace over the last fifth and the next sixth of a second: what he is doing, for how far he is into going or stopping)
      A[n].vq = v; A[n].ph = PH[n] ?? 0;
      if (Math.max(v, vs) > 0.35) { const gw = smooth01((vs - 0.35) / 2.2), hw = smooth01((vs - 0.35) / 3.4), h0 = A[n].head ?? [s.ball[0], s.ball[1]], wd = pB && vs > v ? [p2[0] - pB[0], p2[1] - pB[1]] : [dx, dz], wl = Math.hypot(wd[0], wd[1]) || 1, go = [a.at[0] + (wd[0] / wl) * 10, a.at[1] + (wd[1] / wl) * 10]; A[n].head = hw < 1 ? turnTo(a.at, h0, go, hw) : go; /* (the turn to his way a little behind the pose's change, so a half turn takes a third of a second or more at a sprinter's start: AN-5) */ A[n].v = clamp(vs, 1, 10); /* (AN-49 his run's lean and stride by his pace over the last fifth and next sixth of a second: by this instant's, the lean snapped forward in a few frames off the snap) */ A[n].dist = ((PH[n] ?? 0) * cycleM(A[n].v * 0.9144)) / 0.9144; if (A[n].key === 'set' || A[n].key === 'run') { if (gw < 1) A[n].gw = gw; A[n].key = 'run'; }
        // (10 of the catalog: a defensive back or a backer dropping into coverage early in a pass play backpedals, facing
        // the line, at no more than a little over half speed; going faster, or later, he turns and runs)
        if (e.act === 'snap' && n >= 15 && n <= 21 && tt > 0) { const fr = (dx * sgn) / (Math.hypot(dx, dz) || 1), pw = Math.min(smooth01((2.2 - tt) / 0.3), smooth01((5.5 - v) / 1.2), smooth01((fr - 0.7) / 0.2)); /* (AN-49 out of the backpedal his hips open and he turns to run over a few frames, by how near he is to going too fast, too late or the wrong way to keep it up: he spun round in a frame) */
          if (pw > 0) { A[n].head = turnTo(a.at, A[n].head, [a.at[0] - sgn * 10, a.at[1] - dz * 4], pw); A[n].pedal = pw; } }
      } else if (A[n].key === 'run') A[n].key = 'set'; });
    s.list.forEach((a, n) => { if (a.lie && n < A.length) A[n].head = a.lie; }); // (down: lying the way the tackle put him)
    // GM-33 the passer in the pocket faces down the field whichever way his feet are going (the drop, a slide, a step up)
    // (the drop: a right-handed passer opens to his right and gets back, side on, the front (left) shoulder at the line,
    // the ball up by his ear, his eyes down the field over that shoulder: going back quickly, turned to run back at a
    // slant; set, or stepping up, side on to the target, never square to it with his feet at the line)
    s.list.forEach((a, n) => { if (a.key !== 'pocket' || n >= A.length) return; const p2 = s2.list[n].at, back = -(p2[0] - a.at[0]) * sgn / 0.15;
      const qb = smooth01((back - 1) / 1); A[n].head = turnTo(a.at, [a.at[0] + sgn * 2, a.at[1] + sgn * 10], [a.at[0] - sgn * 7, a.at[1] + sgn * 7], qb); A[n].qbBack = qb; }); // (AN-49 into the drop and out of it by how fast he is going back, turned through it, never flicked round)
    // (GM-12c a back or an end kept in to block on a pass, stood by the passer: facing up the field for a rusher, never
    // turned round to the ball in the passer's hands)
    if (e.act === 'snap' && !!e.states?.[0]?.includes('t') && tt > 0.3) s.list.forEach((a, n) => { if (n < A.length && a.team === e.off && a.i !== 0 && (a.key === 'set' || a.key === 'push') && !A[n].v) { const qb = s.list.find((x) => x.team === e.off && x.i === 0); if (qb && Math.hypot(qb.at[0] - a.at[0], qb.at[1] - a.at[1]) < 5) A[n].head = [a.at[0] + sgn * 10, a.at[1]]; } });
    // (the backs and the ends in their stance face down the field, and at the snap look up it, not back at the ball,
    // till they are on their way: their heading is then where they run)
    if (e.act === 'snap' && s.team === e.off) s.list.forEach((a, n) => { if (n >= 1 && n <= 5 && n < A.length && a.team === e.off && A[n].key !== 'run' && A[n].key !== 'catch' && (tt <= 0 || (tt < 1 && (n > 1 || e.kind === 'pass')))) A[n].head = [a.at[0] + sgn * 10, a.at[1]]; });
    // GM-30 in contact: facing the man he is in it with, drawn as one group with him (and whoever else is in it)
    { const grp = s.list.map((_, n) => n), root = (n) => (grp[n] === n ? n : (grp[n] = root(grp[n])));
      const carIx = s.car != null ? s.list.findIndex((x) => x.i === s.car && x.team === (s.carTeam ?? s.team)) : -1; // (the man with the ball in a tackle keeps his own way: he is not spun round to face whoever has him)
      // (AN-49 into contact he turns to his man as he meets him, over a fifth of a second from where he was facing, never
      // squared up to him in a frame)
      const sP = tt > 0.05 && s.list.some((a) => a.pair >= 0) ? (sB ?? sceneAt(Math.max(0, tt - 0.2))) : null;
      s.list.forEach((a, n) => { if (a.pair >= 0 && a.pair < s.list.length && !LYING.has(a.key)) { if (n !== carIx) { const to = s.list[a.pair].at; let w = 1; if (sP && sP.list[n] && sP.list[n].pair !== a.pair) { let lo = Math.max(0, tt - 0.2), hi = tt; for (let r = 0; r < 3; r++) { const m = (lo + hi) / 2; if (sceneAt(m).list[n]?.pair === a.pair) hi = m; else lo = m; } w = smooth01((tt - hi) / 0.2); } A[n].head = w < 1 && A[n].head ? turnTo(a.at, A[n].head, to, w) : to; } grp[root(n)] = root(a.pair); } });
      s.list.forEach((a, n) => { if (a.pair >= 0 || s.list.some((x) => x.pair === n)) A[n].grp = root(n) + 1; }); }
    // (WN-11 a lineman blocking stays square: facing up the field, turned only a little to his man, not round to the ball
    // behind him nor along the line he slides in his set; out in front on his way somewhere at speed, he faces his way)
    if (e.act === 'snap' && tt > 0 && s.team === e.off) s.list.forEach((a, n) => { if (n < 6 || n > 10 || n >= A.length || a.team !== e.off || LYING.has(a.key) || (A[n].v ?? 0) > 3.5) return; const pr = a.pair >= 0 ? s.list[a.pair]?.at : null, dz = pr ? clamp(pr[1] - a.at[1], -4, 4) * 0.35 : 0; A[n].head = [a.at[0] + sgn * 6, a.at[1] + dz]; });
    // GA-1 each one's own move: who he is on the play (a lineman, the quarterback, a back), before the snap or after,
    // a pass or a run, how far into a throw or a tackle, the carrier's tuck and his stiff arm
    const pass = e.act === 'snap' && !!e.states?.[0]?.includes('t'), runner = e.runner ?? e.car;
    s.list.forEach((a, n) => { if (n >= A.length) return;
      const off = a.team === e.off, role = e.act !== 'snap' ? 'back' : (n >= 6 && n <= 10) || (n >= 11 && n <= 14) || n === 5 ? 'line' : n === 0 ? 'qb' : 'back';
      const po = { tk: Math.floor(hash((e.t * 10 | 0) * 7 + n * 131 + 3) * 3), role, off, pass, idx: n, gun: e.form === 'gun', short: (e.dist ?? 10) <= 1, pre: tt <= 0, live: tt > 0 && !(b.settle || tt > (e.rt ?? 3)), tired: clamp(((e.q ?? 1) - 1) / 3, 0, 1) * (b.settle || tt > (e.rt ?? 3) ? 1 : 0), punt: e.act === 'punt', hold: e.act === 'fg' && n === 1, u: s.us?.[n] };
      if (a.key === 'throw' && e.states?.[n]) { const st = e.states[n], at = clamp(Math.floor(tt / 0.1), 0, st.length - 1); let r0 = at, r1 = at; while (r0 > 0 && st[r0 - 1] === 't') r0--; while (r1 < st.length - 1 && st[r1 + 1] === 't') r1++; po.u = clamp((tt / 0.1 - r0) / (r1 - r0 + 1), 0, 1);
        // (GA-4 a throw by how far it goes: a flick for a short one, the whole arm back for a long one)
        const land = playAt(e, (r1 + 1) * 0.1 + 1.2, e.q).ball; po.far = clamp((Math.hypot(land[0] - a.at[0], land[1] - a.at[1]) - 6) / 30, 0, 1); }
      if (s.car != null && a.i === s.car && a.team === (s.carTeam ?? s.team)) { po.ball = true; po.reach = (e.moves || []).some((m) => m.kind === 'reach' && m.of === runner); po.stiff = (e.moves || []).some((m) => m.m === 'pow' && m.of === runner && Math.abs(tt - m.tt) < 0.35);
        const mv = (e.moves || []).find((m) => m.of === runner && m.miss && CARRY_MV[m.kind] && tt > m.tt - MV_IN && tt < m.tt + MV_OUT); if (mv) po.mv = { k: CARRY_MV[mv.kind] === 'stiff' && mv.m !== 'pow' ? 'plant' : CARRY_MV[mv.kind], u: (tt - mv.tt + MV_IN) / (MV_IN + MV_OUT) }; }
      // (the matchups at the passer: the rusher's swipe down at the ball as he gets there (the sack won by agility, a
      // strip; a hand at the arm as it comes through, armhit); the passer with a man on him throws falling away)
      for (const m of e.moves || []) { if ((m.kind === 'strip' && m.kn === 'sack' || m.kind === 'armhit') && m.by === n && a.team !== e.off && tt > m.tt - 0.3 && tt < m.tt + 0.25) po.swipe = (tt - m.tt + 0.3) / 0.55;
        if (m.kind === 'hurried' && m.of === n && a.team === e.off) po.hurried = true;
        if (m.kind === 'adjust' && m.of === n && a.team === e.off && tt > m.tt - 0.45 && tt < m.tt + 0.3) po.adj = { m: m.m, u: (tt - m.tt + 0.45) / 0.75 }; }
      if (a.key === 'up' && e.td && a.i === runner && off) po.way = Math.floor(hash(Math.round(e.t * 10) + e.q * 97) * 4);
      if (A[n].pedal) po.pedal = A[n].pedal; if (A[n].qbBack) po.qbBack = A[n].qbBack; po.vq = A[n].vq; po.ph = A[n].ph; if (A[n].gw != null) po.from = { key: 'set', w: A[n].gw };
      if (a.tkl) po.tkl = a.tkl;
      if (a.ek) po.ek = a.ek; if (a.gu != null) po.gu = a.gu; // (AN-12 how far through getting up, or helping him up)
      // (the spin: his heading turned all the way round through it, back to where he was going; the hurdle and the
      // diving catch: off the grass, up and down through it)
      if (po.mv?.k === 'spin' && A[n].head) { const r = Math.PI * 2 * smooth01(po.mv.u) * (hash(n * 7 + Math.round(e.t)) < 0.5 ? 1 : -1), dx = A[n].head[0] - a.at[0], dz = A[n].head[1] - a.at[1]; A[n].head = [a.at[0] + dx * Math.cos(r) - dz * Math.sin(r), a.at[1] + dx * Math.sin(r) + dz * Math.cos(r)]; }
      if (po.mv?.k === 'hurdle') A[n].up = Math.max(A[n].up || 0, 0.55 * Math.sin(Math.PI * clamp(po.mv.u, 0, 1)));
      if (po.adj?.m === 'spd' || po.adj?.m === 'pow') A[n].up = Math.max(A[n].up || 0, (po.adj.m === 'spd' ? 0.35 : 0.5) * Math.sin(Math.PI * clamp(po.adj.u, 0, 1)));
      A[n].po = po; });
    if (dry) return s.list.map((a, n) => { const h = A[n].head ?? [s.ball[0], s.ball[1]]; return Math.hypot(h[0] - a.at[0], h[1] - a.at[1]) > 0.05 ? Math.atan2(h[1] - a.at[1], h[0] - a.at[0]) : NaN; });
    { const lo = b.line || sceneKey ? tt - TURN_WIN : Math.max(0, tt - TURN_WIN), g0 = Math.ceil(lo * TURN_G), g1 = Math.floor(tt * TURN_G - 1e-9);
      if (g1 > g0) {
        const key = sceneKey ? b : e; let M = HEADS.get(key); if (!M) { if (HEADS.size > 300) HEADS.clear(); M = new Map(); HEADS.set(key, M); }
        const H = (g) => { let v = M.get(g); if (!v) { v = field(null, b, k, sec, e, g / TURN_G, camFor, sceneAt, sceneKey, true); M.set(g, v); } return v; };
        const cur = H(g0).slice(), m = TURN_RATE / TURN_G, step = (want, mm) => { for (let n = 0; n < cur.length; n++) { const w = want[n]; if (!Number.isFinite(w)) continue; if (!Number.isFinite(cur[n])) { cur[n] = w; continue; } const d = wrapA(w - cur[n]); cur[n] += Math.max(-mm, Math.min(mm, d)); } };
        for (let g = g0 + 1; g <= g1; g++) step(H(g), m);
        const now = s.list.map((a, n) => { const h = A[n].head ?? [s.ball[0], s.ball[1]]; return Math.hypot(h[0] - a.at[0], h[1] - a.at[1]) > 0.05 ? Math.atan2(h[1] - a.at[1], h[0] - a.at[0]) : NaN; });
        step(now, TURN_RATE * (tt - g1 / TURN_G));
        s.list.forEach((a, n) => { if (n >= A.length || LYING.has(a.key) || A[n].po?.mv?.k === 'spin' || !Number.isFinite(cur[n]) || !Number.isFinite(now[n]) || Math.abs(wrapA(cur[n] - now[n])) < 1e-3) return; A[n].head = [a.at[0] + Math.cos(cur[n]) * 10, a.at[1] + Math.sin(cur[n]) * 10]; }); } }
    // WEIGHT in every pose (weight.js, docs/ANIMATION.md "Weight in every pose"): his heft; how athletic he stands; what
    // moves him (his acceleration a moment either side, forward and to his side); in contact, which way the ground is
    // going and his own rhythm in it; down on the grass, how long since he hit it and how hard. And turning means his
    // feet move: a man in a live play whose facing swings round steps round with it, never pivots on the spot
    { const carIx2 = s.car != null ? s.list.findIndex((x) => x.i === s.car && x.team === (s.carTeam ?? s.team)) : -1, DT = 0.15, s1 = sceneAt(tt - DT), s2b = sceneAt(tt + DT), memo = new Map(), at = (x) => { const k2 = Math.round(x * 20) / 20; let r = memo.get(k2); if (!r) memo.set(k2, (r = sceneAt(k2))); return r; };
      s.list.forEach((a, n) => { if (n >= A.length) return; const A2 = A[n], p0 = s1.list[n]?.at || a.at, p2 = s2b.list[n]?.at || a.at, po = A2.po || {};
        const v0 = [(a.at[0] - p0[0]) / DT, (a.at[1] - p0[1]) / DT], v1 = [(p2[0] - a.at[0]) / DT, (p2[1] - a.at[1]) / DT], ac = [(v1[0] - v0[0]) / DT, (v1[1] - v0[1]) / DT];
        const hh = A2.head ? [A2.head[0] - a.at[0], A2.head[1] - a.at[1]] : s.ball ? [s.ball[0] - a.at[0], s.ball[1] - a.at[1]] : [1, 0], hl = Math.hypot(hh[0], hh[1]) || 1, f = [hh[0] / hl, hh[1] / hl], rt = [-f[1], f[0]];
        const vs = Math.hypot(v1[0], v1[1]), wt = { m: A2.heft ?? 0.5, run: A2.key === 'run', v: A2.key === 'run' ? vs * 0.9144 : 0, dist: A2.dist ?? 0, acc: [clamp(ac[0] * f[0] + ac[1] * f[1], -12, 12), clamp(ac[0] * rt[0] + ac[1] * rt[1], -12, 12)] };
        if (po.live && !LYING.has(A2.key)) wt.ath = A2.key === 'set' ? 0.35 : A2.key === 'low' ? 0 : A2.key === 'run' ? clamp(1 - vs / 3.5, 0, 1) * 0.8 : A2.key === 'pocket' || A2.key === 'catch' ? 0.45 : 0;
        if (A2.key === 'push') { const pr = a.pair >= 0 ? s.list[a.pair]?.at : null; wt.push = { f: clamp((v1[0] * f[0] + v1[1] * f[1]) / 1.2, -1, 1), ph: tt, n: n * 7 + (A2.team ?? 0) * 3, d: pr ? Math.hypot(pr[0] - a.at[0], pr[1] - a.at[1]) : 1 }; }
        if (LYING.has(A2.key)) { let t0 = null; for (let d = 0.1; d <= 0.9; d += 0.1) if (!LYING.has(at(tt - d).list[n]?.key)) { t0 = d - 0.05; break; }
          if (t0 != null) { const q0 = at(tt - t0 - 0.1).list[n]?.at || a.at, q1 = at(tt - t0).list[n]?.at || a.at; wt.land = { t: t0, v: Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 0.1 + (A2.key === 'tumble' || A2.key === 'dive' ? 3 : 1.5) }; } }
        // (turning steps: his facing a moment ago against now; swung round while he is not running, his feet step it)
        if (po.live && A2.key === 'set' && s1.list[n]) { const pb = s1.ball || s.ball, h0 = s1.list[n].pair >= 0 ? s1.list[s1.list[n].pair]?.at : pb ? [pb[0], pb[1]] : null;
          if (h0) { const a0 = Math.atan2(h0[1] - p0[1], h0[0] - p0[0]), a1 = Math.atan2(f[1], f[0]); let dA = a1 - a0; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
            if (Math.abs(dA) / DT > 1.6) { A2.key = 'run'; A2.v = 1.4; A2.dist = tt * 1.5 + n * 0.37; wt.run = true; } } }
        // ANTICIPATION and FOLLOW-THROUGH from the play itself (it is already known): what he is about to do, and what he
        // has just done. Going: still now and running a moment on; stopping: running a moment ago and still now; a hit, a
        // leap or a dive about to come or just come; any other change of what he is doing, a settle
        const spd = (x) => { const q0 = at(x).list[n]?.at, q1 = at(x + 0.05).list[n]?.at; return q0 && q1 ? Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 0.05 : 0; }, kAt = (x) => at(x).list[n]?.key;
        const vNow = spd(tt), still = vNow < 0.9, HIT = new Set(['push', 'dive', 'tumble']), LEAP = new Set(['dive', 'jump']);
        if (!LYING.has(a.key) && a.key !== 'throw') for (let d2 = 0.05; d2 <= 0.42; d2 += 0.05) { const k2 = kAt(tt + d2), v2 = spd(tt + d2), u = 1 - d2 / 0.45;
          if (k2 && k2 !== a.key && (LEAP.has(k2) || HIT.has(k2))) { wt.ant = { k: LEAP.has(k2) && !(k2 === 'dive' && a.key === 'push') ? 'leap' : 'hit', u }; break; }
          if (still && v2 > 2.2 && (a.key === 'set' || a.key === 'low' || a.key === 'pocket')) { wt.ant = { k: 'go', u }; break; } }
        for (let d2 = 0.05; d2 <= 0.65; d2 += 0.05) { const k0 = kAt(tt - d2), v0 = spd(tt - d2);
          if (k0 && k0 !== a.key && !(LYING.has(k0) && LYING.has(a.key))) { wt.ft = { k: HIT.has(a.key) || (a.key === 'pile') ? 'hit' : v0 > 2.5 && still ? 'stop' : 'arrive', t: d2 - 0.025 }; break; }
          if (still && v0 > 2.5) { wt.ft = { k: 'stop', t: d2 - 0.025 }; break; }
          if (!still && v0 < 0.9 && vNow > 2) { wt.ft = { k: 'go', t: d2 - 0.025 }; break; } }
        if (A2.key === 'push' && wt.push && a.pair >= 0 && a.pair === carIx2) wt.push.wrap = true; // (the man on the carrier wraps him up)
        if (A2.key === 'pile') wt.lie = n * 3 + (A2.team ?? 0);
        wt.breath = sec + n * 1.37; wt.hard = clamp((po.tired ?? 0) * 0.5 + (b.settle || tt > (e.rt ?? 3) ? 0.6 : 0), 0, 1);
        A2.wt = wt; }); }
    // GA-4 a catch to the ball's real point: the hands where the ball is, by how far ahead of him it is and how high
    s.list.forEach((a, n) => { if (a.key !== 'catch' || n >= A.length) return; const hd = A[n].head ? [A[n].head[0] - a.at[0], A[n].head[1] - a.at[1]] : [s.ball[0] - a.at[0], s.ball[1] - a.at[1]], l = Math.hypot(hd[0], hd[1]) || 1;
      const fwd = ((s.ball[0] - a.at[0]) * hd[0] + (s.ball[1] - a.at[1]) * hd[1]) / l; A[n].po.target = [clamp(fwd / UNIT, -2, 11), -clamp((s.ball[2] ?? 1) / UNIT, 2, 25)]; });
    // GA-2 every change of move blended over BLEND seconds, never switched: the move each was in a moment ago, and how
    // far they are through the change (found by halving the time between)
    // (AN-2 timed by how far the body has to go: blendOf; out of the stance at the snap too, from the pose he held set)
    const back = Math.min(BLEND_MAX, Math.max(0, tt)), s0 = back > 0.01 ? sceneAt(tt - back) : null;
    if (s0) s.list.forEach((a, n) => { let was = s0.list[n]?.key; const t0 = tt - back; if (!was || was === a.key || n >= A.length) return; if ((was === 'set' || was === 'run') && (a.key === 'set' || a.key === 'run') && (A[n].gw != null || A[n].key === 'run')) return; /* (AN-49 stood and going are mixed by his pace already (gw): not blended over again from the other) */
      let lo = t0, hi = tt; for (let r = 0; r < 5; r++) { const m = (lo + hi) / 2; if (sceneAt(m).list[n].key === a.key) hi = m; else lo = m; }
      let gw0 = null; if (was === 'set' || was === 'run') { const p0 = sceneAt(Math.max(0, lo - 0.2)).list[n]?.at, p1 = sceneAt(lo + 0.15).list[n]?.at; if (p0 && p1) { const vs0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.35; was = vs0 > 0.8 ? 'run' : 'set'; if (vs0 > 0.8 && vs0 < 2.55) gw0 = smooth01((vs0 - 0.35) / 2.2); } } // (AN-49 out of the move he was drawn in: stood, going, or the mix of the two his pace had him in, as the picture has it)
      const pre0 = hi <= 0.02, dl = pre0 ? 0.03 + 0.11 * hash(n * 13.7 + (e.t | 0) * 0.31) : 0, bl = blendOf(was, a.key), w = clamp((tt - hi - dl) / bl, 0, 1); if (w < 1) A[n].po.from = { key: was, w, pre: pre0, ...(gw0 != null ? { gw: gw0 } : {}) }; }); // (off the snap each man by his own reaction: never a unit out of its stance on the same frame)
    const cr = s.car != null ? A.slice(0, s.list.length).find((a) => a.i === s.car && a.team === (s.carTeam ?? s.team)) : null; if (cr && !LYING.has(cr.key)) cr.carry = true; // (down with it: the ball is under him, on the grass)
    if (s.ball) { const nb = sceneAt(tt + 0.05).ball, v = [(nb[0] - s.ball[0]) / 0.05, (nb[2] - s.ball[2]) / 0.05, (nb[1] - s.ball[1]) / 0.05], sp = Math.hypot(...v), air = s.ball[2] > 0.6 && !cr && sp > 3;
      const kicked = e.act === 'kick' || e.act === 'punt' || e.act === 'fg', hv = Math.hypot(v[0], v[2]) || 1, fw = [v[0] / hv, 0, v[2] / hv];
      if (air && kicked) { const th = tt * Math.PI * 2 * 2.6; s.ball.axis = [fw[0] * Math.cos(th), Math.sin(th), fw[2] * Math.cos(th)]; } // (end over end)
      else if (air) { s.ball.axis = v.map((x) => x / sp); s.ball.spin = tt * 37; } // (a spiral, its point along its flight)
      else if (e.act === 'kick' && tt < 1.15 && !b.chor) s.ball.axis = [0.15, 1, 0]; // (on the tee)
      else if (cr) { const hd = cr.head ? [cr.head[0] - cr.at[0], cr.head[1] - cr.at[1]] : [1, 0], l = Math.hypot(...hd) || 1; s.ball.axis = [hd[0] / l, 0.35, hd[1] / l]; }
      else s.ball.axis = [Math.cos(s.ball[0] * 3.1 + s.ball[1]), 0.05, Math.sin(s.ball[0] * 3.1 + s.ball[1])]; } // (down on its side)
    paint(scr, mid ? close([mid[0] + 1.5, 3.2, mid[1] + 9], [mid[0], 0.9, mid[1]], 0.62) : DEBUG.cam ? DEBUG.cam(s, close) : camFor(s), /* (DEBUG.cam: a review tool's own camera on the play) */ sd, b, sec, A, s.ball, FP && tt >= FP.ft ? (list, c) => flagThing(scr, list, c, FP, tt - FP.ft, sec) : null, cr?.carry ? cr : null, s.net);
  };
  const view = (scr, f, sec) => {
    let { b, k } = f;
    if (STOP_BANK[b.kind] && b.scene !== 'desk') { // ED-1 a timeout or the two-minute warning cut as shots from the bank
      const sh = shotIn(stopPlan(b.dur, STOP_BANK[b.kind], Math.round(b.t * 10)), k * b.dur), tm = b.team ?? 0;
      b = { ...b, cam: sh.name === 'other' ? 'coach' : sh.name === 'theirs' ? 'huddle' : sh.name, team: sh.name === 'other' || sh.name === 'theirs' ? 1 - tm : tm };
    }
    if (scr.notes) shotNote(scr, ['card', 'desk', 'halftime', 'final'].includes(b.scene) ? b.scene : b.cam || 'main'); // (A-11 the shot's intent: the first noted is the shot)
    if (b.scene === 'card') {
      scr.fill(K); paint(scr, mainCam(0), sd, { hype: 0.3, cheer: -1 }, sec, sidelines(sd, sec, 0.3, -1), null); washOut(scr);
      if (b.card === 'pre') { card(scr, [t('tuner.gridiron').toUpperCase(), short(sd.c[0].name), recLine(sd.records?.[0], sd.streaks?.[0] ?? 0), t('tv.vs').toUpperCase(), short(sd.c[1].name), recLine(sd.records?.[1], sd.streaks?.[1] ?? 0)], SW - 2 * (SAFE_X + 27)); /* (WN-9 the lines kept clear of the two marks) (GT-3 football's way: the record and the streak, not form) */ scr.rect(0, 104, SW, 9, K); centred(scr, short(sd.c[0].stadium), 106, H); scr.rect(SAFE_X, 46, 24, 24, K); drawLogo(scr, sd.c[1], SAFE_X + 1, 47, 2); scr.rect(SW - SAFE_X - 24, 46, 24, 24, K); drawLogo(scr, sd.c[0], SW - SAFE_X - 23, 47, 2); } // (GT-6 the visitors' mark and the home side's)
      else if (b.card === 'half' || b.card === 'result') { const S = m.stats || [{}, {}], rows = [['yds', 'yds'], ['pass', 'pass'], ['rush', 'rush'], ['first', 'first'], ['to', 'to']];
        card(scr, [(b.card === 'half' ? t('tv.gi.half') : t('tv.gi.final')).toUpperCase(), `${sd.c[1].code} ${b.score[1]}-${b.score[0]} ${sd.c[0].code}`, ...(b.card === 'result' ? rows.map(([key, lab]) => `${t(`tv.gi.stat.${lab}`).toUpperCase().padEnd(12)} ${String(S[1][key] ?? 0).padStart(4)} ${String(S[0][key] ?? 0).padStart(4)}`) : []),
          ...(b.card === 'result' ? [(b.team == null || b.team < 0 ? t('tv.gi.call.tie') : t('tv.gi.call.wins', { team: short(sd.c[b.team].name) })).toUpperCase()] : [])]); scr.rect(SAFE_X, 46, 24, 24, K); drawLogo(scr, sd.c[1], SAFE_X + 1, 47, 2); scr.rect(SW - SAFE_X - 24, 46, 24, 24, K); drawLogo(scr, sd.c[0], SW - SAFE_X - 23, 47, 2); }
      return;
    }
    if (b.scene === 'desk') { studioDesk(scr, k * b.dur, sec, cast.desk, `${sd.c[1].code} ${b.score[1]}-${b.score[0]} ${sd.c[0].code}`, [t('tuner.gridiron'), t('tv.gi.half')]); return; } // (A-3 half time in the studio)
    if (b.scene === 'halftime') return halftime(scr, b, k, sec);
    if (b.scene === 'final') { // the winners on the field, the home crowd up if it was theirs
      const tie = b.team == null || b.team < 0, A = []; for (let i = 0; i < (tie ? 22 : 11); i++) { const w = tie ? (i < 11 ? 0 : 1) : b.team; // (GR-19a a tie: both sides on the field, nobody celebrating) // (A-7 a loose knot, each celebrating their own way at their own pace: jumping, arms up to the sky, a fist, the horns, a spike; not a row of the same)
        const own = hash(i * 29 + w * 3 + 7), r = hash(i * 17 + 4), key = tie ? 'set' : own < 0.8 ? 'up' : 'clap', way = Math.floor(hash(i * 41 + 3) * 4), bounce = key === 'up' && way === 0, j = i % 11;
        A.push({ team: w, i: j, at: [(j - 5) * 1.5 + (r - 0.5) * 2.2, (hash(i * 5 + 9) - 0.5) * 3.4 + (tie ? (w ? 3 : -3) : 0)], key, po: { way }, head: [(r - 0.5) * 30, MID + 30], up: bounce ? Math.max(0, Math.sin(sec * (5.5 + r * 3) + i * 2.1)) * (0.3 + r * 0.4) : 0 }); }
      A.push({ team: -1, at: [-3, -4], key: 'set', head: [3, -4], look: SUIT, animal: sd.c[0].coach, gear: CAP[sd.cap[0]] }, { team: -1, at: [3, -4], key: 'set', head: [-3, -4], look: SUIT, animal: sd.c[1].coach, gear: CAP[sd.cap[1]] }); // (the coaches meeting at midfield)
      paint(scr, close([0, 4, 16], [0, 1.4, 0], 0.75), sd, b, sec, A, null); return;
    }
    if (b.cam === 'tunnel' && b.kind === 'intro') { // GB-9b one man introduced: out of the tunnel alone, through the line of the men already out, toward the camera and past it
      const tm = b.team ?? 0, sg = tm === 0 ? 1 : -1, zs = tm === 0 ? 1 : -1, A = [], R = sd.c[tm].squad, man = R[b.who];
      // (AN-49 he runs out at a run's pace, getting up to it out of the mouth and carrying on past (he was eased over 26
      // yards in two seconds, faster than anyone runs, his stride not keeping up with the ground); his stride by his pace)
      const L = 16, kk = clamp(k, 0, 1), u = (kk < 0.25 ? 2 * kk * kk : kk - 0.125) / 0.875, du = (kk < 0.25 ? 4 * kk : 1) / 0.875, pace = clamp((du * L) / Math.max(0.5, b.dur), 1, 10);
      const tx = sg * (ENDL + 3), tz = zs * (MID + 2), run = [tx - sg * u * L, tz - zs * u * L * 0.23]; // (from the tunnel's mouth up the line toward the field)
      A.push({ team: tm, i: b.who, raw: true, at: run, key: 'run', head: [run[0] - sg * 10, run[1] - zs * 2.3], v: pace, dist: u * L });
      for (let n = 0; n < (b.n ?? 0); n++) { const side = n % 2 ? 1 : -1, along = 8 + Math.floor(n / 2) * 2.4, at = [tx - sg * along, tz - zs * (along * 0.23) + side * 1.7]; A.push({ team: tm, i: n, at, key: 'up', po: { from: { key: 'clap', w: smooth01(0.5 + 0.5 * Math.sin((sec * 4 + n) * Math.PI)) } }, head: [at[0], at[1] - side * 3] }); } // (the ones already out, a line either side clapping him through, the arms swung up and down, AN-49)
      A.push(...sidelines(sd, sec, b.hype, b.cheer, [1 - tm]));
      const cam = close([tx - sg * 30, 2.0, tz - zs * 5], [run[0] - sg * 2, 1.3, run[1]], 0.62); paint(scr, cam, sd, b, sec, A, null);
      if (man && k > 0.15) { const y0 = SAFE_Y + 2, w = 104, x0 = SAFE_X; scr.rect(x0, y0, w, 15, K); scr.rect(x0, y0 + 14, w, 1, W); scr.text(`${man.num} ${String(man.name).toUpperCase()}`.slice(0, 20), x0 + 3, y0 + 2, W); scr.text(`${man.pos}  ${sd.c[tm].name.toUpperCase()}`.slice(0, 20), x0 + 3, y0 + 8, H); } // (the name over the picture, clear of the booth's strip)
      return;
    }
    if (b.cam === 'starter') { // GB-9c the starters: his picture, number, name and position, the unit and the side over it
      const tm = b.team ?? 0, man = sd.c[tm].squad[b.who]; scr.fill(K);
      for (let yy = 0; yy < SH; yy += 6) scr.rect(0, yy, SW, 3, S); // (the network's backdrop)
      if (man) { const kit = sd.kit?.[tm] || {}, w = 56, h = 64, x0 = 18, y0 = 24, sl = ease(clamp(k * 6, 0, 1)), dx = Math.round((1 - sl) * -70);
        framedPortrait(scr, x0 + dx, y0, w, h, { sport: 'gridiron', animal: man.animal, num: man.num, kit: { shirt: sd.c[tm].kit?.shirt, pattern: sd.c[tm].kit?.pattern } }, sec);
        scr.text((b.unit === 'off' ? t('tv.gi.startoff') : t('tv.gi.startdef')).toUpperCase(), SAFE_X, 12, E);
        scr.text(String(sd.c[tm].name).toUpperCase().slice(0, 24), SAFE_X, 4, W);
        const tx = x0 + w + 10 - dx; scr.text(`${man.num}`, tx, y0 + 6, W, 2); scr.text(String(man.name).toUpperCase().slice(0, 14), tx, y0 + 24, W); scr.text(man.pos, tx, y0 + 32, H); }
      return;
    }
    if (b.cam === 'tunnel') { // the side out of the tunnel at the corner, past the camera onto the field (GB-9)
      const tm = b.team ?? 0, A = [], sg = tm === 0 ? 1 : -1;
      // (ED-6: the first of them already in the picture as the shot opens; at half time walking in, toward the camera)
      for (let i = 0; i < 22; i++) { const lk = b.kind === 'locker', el = k * (b.dur || 2), pace = lk ? 1.6 : 7.5, u = lk ? 0.75 - (el * pace) / 40 + i * 0.03 : 0.32 + (el * pace) / 40 - i * 0.05, x = sg * (ENDL + 4) - sg * u * 40, z = (tm === 0 ? 1 : -1) * (MID + 2) - (tm === 0 ? 1 : -1) * Math.min(u, 0.6) * 12 + ((i % 4) - 1.5) * 1.6; if (u > 0.22) A.push({ team: tm, i, at: [x, z], key: 'run', head: lk ? [x + sg * 10, z] : [x - sg * 10, z], v: pace, dist: el * pace + i * 0.7 }); } /* (AN-49 out at a run's pace, each stride by the ground he covers: they went at 24 yards a second with their legs still) */
      A.push(...sidelines(sd, sec, b.hype, b.cheer, [1 - tm]));
      paint(scr, close([sg * (ENDL - 6), 2.2, (tm === 0 ? 1 : -1) * (MID - 4)], [sg * (ENDL - 18), 1.2, (tm === 0 ? 1 : -1) * (MID + 1)], 0.95), sd, b, sec, A, null); return;
    }
    if (b.cam === 'toss') { // the coin toss at midfield: the captains and the white cap, the coin up and down (GR-1)
      const A = [{ team: 0, i: QB, at: [2.2, 0.6], key: 'set', head: [0, 0] }, { team: 0, i: 15, at: [2.4, -1.1], key: 'set', head: [0, 0] }, { team: 1, i: QB, at: [-2.2, 0.6], key: 'set', head: [0, 0] }, { team: 1, i: 15, at: [-2.4, -1.1], key: 'set', head: [0, 0] },
        { team: -1, at: [0, -1.4], key: k < 0.35 ? 'coach' : 'set', head: [0, 6], look: REF, animal: cast.ref, gear: CAP[W] }];
      const coinU = clamp((k - 0.3) / 0.35, 0, 1), coin = coinU > 0 && coinU < 1 ? [0, -0.6, 1.6 + Math.sin(Math.PI * coinU) * 2.5] : null;
      paint(scr, close([0, 2.6, 9], [0, 1.5, 0], 0.8), sd, b, sec, A, null);
      if (coin) { const s = onScreen(close([0, 2.6, 9], [0, 1.5, 0], 0.8), [coin[0], coin[2], coin[1]]); if (s) scr.rect(Math.round(s[0]) - 1, Math.round(s[1]), Math.sin(sec * 30) > 0 ? 3 : 1, 2, W); }
      return;
    }
    if (b.cam === 'coach' || b.cam === 'huddle') { // between plays (GB-2): the caller on his headset, or down in the huddle
      const tm = b.team ?? 0, e = b.e || E.find((x) => x.act === 'snap'), q = b.q, sgn = GI.dirOf(tm, q), los = at(tm, q, b.yl ?? 25, b.w ?? MID);
      if (b.cam === 'coach') {
        const z = tm === 0 ? MID + 4 : -(MID + 4), A = sidelines(sd, sec, b.hype, b.cheer, [tm]).map((a) => ({ ...a, at: [a.at[0] + clamp(los[0], -20, 20) * 0, a.at[1]] }));
        // (A-6 never the same picture twice in a row: from the field in front of him, tighter on his face, or wider with
        // the bench beside him; a slow push in as he calls it)
        const sz = Math.sign(z), way = Math.floor(hash(Math.round(b.t * 10) + tm * 7) * 3), push = 1 - 0.12 * k;
        const m = sz, cx = -1, cam = way === 0 ? close([cx + 2 * m, 1.9, z - sz * 4.5 * push], [cx - 0.5 * m, 1.6, z * 0.95], 0.55) : way === 1 ? close([cx + 1.6 * m, 1.85, z - sz * 4.8 * push], [cx - 0.8 * m, 1.75, z * 0.95], 0.5) : close([cx + 1.6 * m, 2.2, z - sz * 6.2 * push], [cx - 0.4 * m, 1.4, z * 0.95], 0.68); // (cx: where the caller stands, sidelines(); m: either sideline framed the same way round)
        paint(scr, cam, sd, b, sec, A, null); void e; return;
      }
      const hx = los[0] - sgn * 8, hz = los[1], A = [];
      // (GB-2a the ten shoulder to shoulder in a horseshoe at their own sizes, the passer in its mouth facing them with his
      // back to the line, the ring as tight as their bodies allow and no tighter: huddle.js)
      const men = Array.from({ length: 11 }, (_, i) => { const p = man(sd, tm, i); return { i, qb: i === QB, h: heightOf(p) / 36, heft: heftOf(p) }; }), HL = huddleLayout(men, bodyFor(BUILD));
      for (const x of HL) { const m = men[x.i], at = [hx + sgn * x.at[0], hz + x.at[1]]; A.push({ team: tm, i: x.i, at, key: m.qb ? 'huddleQ' : 'huddleM', po: { heft: m.heft }, head: m.qb ? [hx - sgn * 3, hz] : [hx, hz], grp: 'huddle' }); }
      // (A-6 the huddle a different way each time: low from behind the backs, from above looking down into it, or low
      // from its other side; easing round it)
      const way = Math.floor(hash(Math.round(b.t * 10) + tm * 13 + 5) * 3), sw = (k - 0.5) * 1.6;
      // (A-13 composed clear of the bug and the call's strip: re lifts where the low ones look, so the far side's heads
      // come down out from under the bug; the one from above it takes up higher, the ring smaller in the picture)
      const hud = (d) => { const c = way === 0 ? close([hx - sgn * 5, 2.4, hz + 4.5 + sw], [hx, 0.8 - d * 0.25, hz], 0.75) : way === 1 ? close([hx - sgn * 1.2, 7.5 - d * 0.6, hz + 2.2 + sw * 0.5], [hx, 0, hz], 0.8) : close([hx - sgn * 5, 2.4, hz - 4.5 - sw], [hx, 0.8 - d * 0.25, hz], 0.7); c.re = (d2) => hud(d + d2); c.only = (a) => a.team === tm; c.reach = 16; if (way === 1) c.both = true; else c.topOnly = true; return c; };
      const cam = hud(0);
      paint(scr, cam, sd, b, sec, A, null); return;
    }
    if (b.cam === 'bench') { // GB-21 the man who made the drive (or broke it) on his sideline: up with his team-mates, or sat with his head down
      const tm = b.team ?? 0, z = tm === 0 ? MID + 4 : -(MID + 4), sz = Math.sign(z), good = (b.mood ?? 1) > 0, x0 = 4 + hash(Math.round(b.t)) * 6;
      const A = sidelines(sd, sec, 0.3, -1, [tm]).filter((a) => Math.abs(a.at[0] - x0) > 2.2);
      A.push({ team: tm, i: b.who, raw: true, at: [x0, z - sz * 0.4], key: good ? 'up' : 'kneel', po: good ? { from: { key: 'clap', w: smooth01(0.5 + 0.5 * Math.sin(sec * 2.5 * Math.PI)) } } : {}, head: good ? [x0, 0] : [x0 + 0.5, z - sz * 3], up: 0 });
      for (const [dx, n] of [[-1.5, 1], [1.6, 2]]) A.push({ team: tm, i: 11 + ((b.who + n * 5) % 12), raw: true, at: [x0 + dx, z + sz * 0.5], key: good ? 'clap' : 'set', po: good ? { from: { key: 'set', w: smooth01(0.5 + 0.5 * Math.sin((sec * 2.5 + n) * Math.PI)) } } : {}, head: [x0, z] });
      // (A-6 never the same picture twice: tight from the field in front of him, low from one side, or wider with the bench round him; a slow push in)
      const way = Math.floor(hash(Math.round(b.t * 10) + tm * 11 + 3) * 3), push = 1 - 0.1 * k, wide2 = b.wide ? 1.5 : 1;
      const cam = way === 0 ? close([x0 + 1.5, 1.7, z - sz * 7 * push * wide2], [x0, 1.1, z], 0.5) : way === 1 ? close([x0 - 3.5, 1.1, z - sz * 6.5 * push * wide2], [x0 + 0.2, 1.1, z], 0.55) : close([x0 + 3, 2.6, z - sz * 8.5 * push * wide2], [x0 - 0.3, 0.9, z], 0.62);
      paint(scr, cam, sd, b, sec, A, null);
      // (his name and his day so far, low in the picture over the call's strip)
      const p = man(sd, tm, b.who, true), L = b.line || {}, ln = L.kind === 'pass' ? t('tv.gi.line.pass', { a: L.a, b: L.b, y: L.y, td: L.td, i: L.i }) : L.kind === 'rush' ? t('tv.gi.line.rush', { a: L.a, y: L.y, td: L.td }) : L.kind === 'rec' ? t('tv.gi.line.rec', { a: L.a, y: L.y, td: L.td }) : t('tv.gi.line.def', { a: L.a, b: L.b, i: L.i });
      const nm = `${p.num != null ? `#${p.num} ` : ''}${p.name} - ${sd.c[tm].code}`.toUpperCase(), y2 = BUG_Y - 18, w2 = Math.max(textWidth(nm), textWidth(ln.toUpperCase())) + 8;
      scr.rect(SAFE_X, y2, w2, 16, K); scr.rect(SAFE_X, y2, 2, 16, good ? W : H); scr.text(nm, SAFE_X + 5, y2 + 2, W); scr.text(ln.toUpperCase(), SAFE_X + 5, y2 + 9, H);
      return;
    }
    if (b.cam === 'crowd') { // the home stand on its feet (GB-14); A-6 a different angle each time: along the front row from the field, high and wide over the stand, tight on a section, or the visitors' end
      const way = Math.floor(hash(Math.round(b.t * 10) + 17) * 3), pan = (k - 0.5) * 6, cams = [close([4 + pan, 2.4, MID - 16], [-2 + pan, 7, MID + 30], 0.9), close([-10 + pan, 9, MID - 30], [6 + pan, 9, MID + 30], 0.75), close([-30 + pan, 2.8, -(MID - 14)], [-36 + pan, 7.5, -(MID + 30)], 0.85)];
      paint(scr, cams[way], sd, { ...b, cheer: b.cheer < 0 ? 0 : b.cheer }, sec, sidelines(sd, sec, b.hype, b.cheer), null); noteSeen(scr, 'crowd', SW / 2, SH / 2 - 10); // (the stand fills the picture: the fans are what it is of)
      if (b.cheer >= 0 && b.hype > 0.7) drawFlag(scr, 18 + Math.round(pan * 3), 30, 40, 18, sec * 1.4 + b.t, { poleTo: 70 }); // (a big flag waved in the stand when they have something to cheer)
      return;
    }
    if (b.kind === 'injury' || b.kind === 'helped') return injured(scr, b, k, sec);
    if (b.kind === 'signal') return whiteCap(scr, b, k, sec);
    // ---- the plays ----
    if (b.chor && E[b.chor.p]) { const ne = b.next ?? b.e, plan = { p: E[b.chor.p], e: ne, after: b.chor.after, brk: b.chor.brk, line: b.chor.line }, tb = sec - b.chor.t0; // (ne: the play they go back for; the whistle's own shot carries the last play as its e)
      field(scr, b, k, sec, ne, tb, (sc) => liveAngle(b, sc, ne) || (() => { const fo = focus(sec) || cached(ne, 0); return mainCam(fo[0], fo[1]); })(), (x) => betweenAt(plan, x), plan); return; }
    const e = b.rp ? E[b.rp.i] : b.e;
    if (e && (e.act === 'snap' || e.act === 'kick' || e.act === 'punt' || e.act === 'fg')) {
      const tt = b.rp ? (b.rp.from != null ? lerp(b.rp.from, b.rp.to, clamp((sec - b.rp.t0) / b.rp.dur, 0, 1)) : clamp((sec - b.rp.t0) / b.rp.dur, 0, 1) * (e.rt || 2)) : b.line ? 0 : b.settle ? (e.rt || 2) + k * b.dur : b.kind === 'celebrate' ? (e.rt || 2) : k * b.dur;
      if (b.kind === 'swap') { // GB-20 the units change, live: the men on the field jog off to their sidelines, the kicking and the return units come on to their marks
        const pv = E[b.from], end = pv ? playAt(pv, (pv.rt || 2) + 1.5, pv.q) : null, to = playAt(e, 0, e.q), u = clamp(k * 1.05, 0, 1), off = ease(clamp(u / 0.55, 0, 1)), on = ease(clamp((u - 0.3) / 0.65, 0, 1));
        const benchZ = (tm) => (tm === 0 ? 1 : -1) * (MID + 4), A = [];
        for (const a of end?.list || []) { if (to.list.some((x) => x.team === a.team && x.i === a.i)) continue; // (a man on both units stays: he walks to his new mark)
          const dst = [a.at[0] + (a.at[0] > 0 ? -1 : 1) * 3, benchZ(a.team)], p = [lerp(a.at[0], dst[0], off), lerp(a.at[1], dst[1], off)]; if (off >= 1) continue; A.push({ ...a, at: p, key: off > 0 && off < 1 ? 'run' : 'set', head: dst, v: 4, dist: off * 20 }); }
        for (const a of to.list) { const was = end?.list.find((x) => x.team === a.team && x.i === a.i), src = was ? was.at : [a.at[0], benchZ(a.team)], p = [lerp(src[0], a.at[0], on), lerp(src[1], a.at[1], on)];
          A.push({ ...a, at: p, key: on > 0 && on < 1 ? 'run' : on >= 1 ? a.key : 'set', head: on < 1 ? a.at : a.head, v: 4.5, dist: on * 24 }); }
        const sc = { list: A, ball: [to.ball[0], to.ball[1], 0.15], team: to.team, car: null };
        field(scr, b, k, sec, e, 0, () => mainCam(to.ball[0], to.ball[1]), () => sc); return;
      }
      if (b.kind === 'celebrate') { // the scorer and his teammates in the end zone (GB-6)
        // (GB-6a his own way (arms up and a jump, the ball spiked, a finger to the sky, a flex, or a dance his team joins);
        // the team-mates who were near run to him and gather round, the rest come jogging; first wide from the end zone,
        // then close on him)
        const s = playAt(e, e.rt || 2, e.q), tm = b.team, sgn = s.ball[0] > 0 ? 1 : -1, mine = s.list.filter((a) => a.team === tm), sc = mine.find((a) => a.i === (e.car ?? -1)) || mine.sort((x, y) => Math.hypot(x.at[0] - s.ball[0], x.at[1] - s.ball[1]) - Math.hypot(y.at[0] - s.ball[0], y.at[1] - s.ball[1]))[0];
        const way = Math.floor(hash(Math.round(e.t * 10) + e.q * 97) * 5), cxz = sc ? [sc.at[0] + sgn * Math.min(2, k * 3), sc.at[1]] : [sgn * (GOAL + 4), s.ball[1]], A = [], u = ease(clamp(k * 1.5, 0, 1));
        A.push({ team: tm, i: sc?.i ?? 2, at: cxz, key: 'up', grp: u >= 0.95 ? 'cele' : undefined, head: [cxz[0] - sgn * 4, cxz[1]], up: way === 4 ? 0 : Math.max(0, Math.sin(sec * 6)) * 0.6, po: way === 4 ? null : { way } });
        mine.filter((a) => a !== sc).forEach((a, n) => { const near = Math.hypot(a.at[0] - cxz[0], a.at[1] - cxz[1]) < 22, ang = n * 0.9 + k * (way === 4 ? 3 : 0.6), ring = [cxz[0] + Math.cos(ang) * (1.0 + 0.35 * (n % 2)), cxz[1] + Math.sin(ang) * (1.0 + 0.35 * (n % 2))]; /* (gathered round him close enough to touch: the slaps, the hugs, one unit with him) */
          const p = near ? [lerp(a.at[0], ring[0], u), lerp(a.at[1], ring[1], u)] : [lerp(a.at[0], cxz[0] - sgn * 12, u * 0.4), lerp(a.at[1], cxz[1], u * 0.3)];
          A.push({ team: tm, i: a.i, at: p, key: u < 0.95 && near ? 'run' : way === 4 && near ? 'up' : 'clap', po: u < 0.95 && near ? {} : way === 4 && near ? { from: { key: 'clap', w: smooth01(0.5 + 0.5 * Math.sin((sec * 4 + n) * Math.PI)) } } : {}, head: cxz, v: 6, dist: u * 20, grp: near && u >= 0.95 ? 'cele' : undefined }); });
        const ball = way === 1 ? (k < 0.3 ? [cxz[0] + 0.3, cxz[1], 1.6] : [cxz[0] + 0.8 + (k - 0.3), cxz[1], 0.15 + Math.abs(Math.sin((k - 0.3) * 18)) * 0.6 * Math.exp(-(k - 0.3) * 6)]) : null; // (spiked: down off the grass)
        const cam = k < 0.45 ? endCam(sgn, [cxz[0], cxz[1]]) : close([cxz[0] - sgn * 7.5, 1.8, cxz[1] + 3], [cxz[0], 1.15, cxz[1]], 0.62);
        paint(scr, cam, sd, b, sec, A, ball); return;
      }
      const camFor = (s) => { if (!b.rp && (b.cam === 'qb' || b.cam === 'low')) return liveAngle(b, s, e); if (b.cam === 'feet') return feetCam(s.ball); if (b.cam === 'sky') return skyCam(focus(sec) || s.ball); if (b.cam === 'low' && b.rp) { const seen = tt > 0 && !b.chor ? [0, 0.12, 0.24, 0.36, 0.48].map((d) => (d ? playAt(e, Math.max(0, tt - d), e.q).ball : s.ball)) : [s.ball]; return lowCam(GI.dirOf(s.team, e.q), [0, 1, 2].map((i) => seen.reduce((q, p) => q + (p[i] ?? 1), 0) / seen.length)); } // (GB-4b the moment slowed, from the field's level; AN-49 aimed at where the ball has been over the last half second, as the chase camera is: it jumped with the ball)
        // (HL-14 a highlight's or a classic's play from the replay's cameras, the athletes close: chasing the ball from
        // behind and over the play (angle 0) or at the field's level on the sideline (angle 1); a kick from behind the kicker)
        if (cams && !b.chor && b.kind !== 'celebrate') { if (e.act === 'fg') return kickCam(GI.dirOf(e.off, e.q), at(e.off, e.q, e.yl - 7, MID)); const sg = GI.dirOf(s.team, e.q), seen = tt > 0 ? [0, 0.12, 0.24, 0.36, 0.48].map((d) => (d ? playAt(e, Math.max(0, tt - d), e.q).ball : s.ball)) : [s.ball], av = [0, 1, 2].map((i) => seen.reduce((q, p) => q + (p[i] ?? 1), 0) / seen.length); if (e.act === 'punt' || e.act === 'kick') { const upT = (e.act === 'punt' ? (e.call === 'speedpunt' ? 1.85 : 2.05) : 1.1) + 0.55; if (tt > upT) { const rk = e.act === 'punt' ? 1 - e.off : e.rec, rt = s.list.find((a) => a.team === rk && a.i === (e.who ?? WR3)); if (tt > upT + 1.2 && av[2] < 2.2) return angle ? lowCam(GI.dirOf(rk, e.q), av) : chaseCam(GI.dirOf(rk, e.q), av); return endCam(-GI.dirOf(rk, e.q), rt?.at ? [rt.at[0], rt.at[1], s.ball[2]] : s.ball); } /* (coming down: the end zone's camera behind the returner, high, as the replays have it) */ if (angle) return kickCam(GI.dirOf(e.off, e.q), s.ball); } /* (a kick: up the field behind the kicker, then once it is up the end zone's camera behind the returner) */ const t0 = e.thr?.t != null ? e.thr.t - 0.4 : 0.6, u = clamp((tt - t0) / 1.2, 0, 1), open = e.act === 'snap' ? 1 - u * u * (3 - 2 * u) : 0; return angle ? lowCam(sg, av) : chaseCam(sg, av, open); } // (aimed at where the ball has been over the last half second: a pass carries the camera, never whips it)
        // (GB-5c a kick live, as the networks shoot one (15 December, the owner: the cut to behind the returner was a video
        // game's camera, not a live game's): the main camera stays with it, panning with the ball up the field and
        // opening out while it is high, so the ball, the returner under it and the coverage coming down are in one picture,
        // and it comes back in for the return; the end zone's camera is for the replay)
        const kickUp = !b.rp && !b.line && !b.settle && b.kind === e.act && (e.act === 'punt' || e.act === 'kick') && tt > 0 ? [0, 0.15, 0.3, 0.45, 0.6].reduce((h, d) => h + (playAt(e, Math.max(0, tt - d), e.q).ball[2] ?? 0), 0) / 5 : 0;
        if ((b.rp || b.cam === 'endzone') && e.act !== 'fg') { const sgn = GI.dirOf(s.team, e.q), seen = tt > 0 && !b.line ? [0, 0.1, 0.2, 0.3, 0.4].map((d) => (d ? playAt(e, Math.max(0, tt - d), e.q).ball : s.ball)) : [s.ball]; return endCam(sgn, [0, 1, 2].map((i) => seen.reduce((q, p) => q + (p[i] ?? 1), 0) / seen.length)); } // (AN-49 aimed at where the ball has been over the last 0.4 s: on the ball this frame it jerked at every tenth of the engine's record, slowed most of all)
        if (e.act === 'fg' && e.kind === 'pat' && !b.line) { const sg = GI.dirOf(e.off, e.q), hold = at(e.off, e.q, e.yl - 7, MID); return camera([sg * (ENDL + 16), 9, 0], [hold[0], 1.4, hold[1]], 0.5); } // (the extra point: from the stands behind the net, looking back down at the kicker, the posts and the net in front)
        if (e.act === 'fg' || b.cam === 'kick') return kickCam(GI.dirOf(e.off, e.q), at(e.off, e.q, e.yl - 7, MID));
        const fo = focus(sec) || s.ball; return mainCam(fo[0], fo[1], 0, kickUp); };
      if (b.line && b.snapAt != null && e.act === 'snap' && !b.rp) { field(scr, b, k, sec, e, Math.min(0, (sec - b.snapAt) / (b.sc || 1)), camFor, (x) => (x < 0 ? preAt(e, -x, e.q) : playAt(e, x, e.q))); return; } // (GK-10 the time at the line: tt counts up to the snap)
      field(scr, b, k, sec, e, tt, camFor);
      return;
    }
    // anything else (a whistle, a flag, a timeout, the two-minute warning): the main camera on the line of scrimmage
    const los = b.off >= 0 ? at(b.off, b.q, b.yl ?? 50, b.w ?? MID) : [0, 0], A = sidelines(sd, sec, b.hype, b.cheer);
    const crew0 = officials(cast, { los, sgn: b.off >= 0 ? GI.dirOf(b.off, b.q) : 1 }), pre = b.e?.act === 'flag' && (b.kind === 'flag' || b.kind === 'confer') ? flagPath(cast, b.e, los, b.off >= 0 ? GI.dirOf(b.off, b.q) : 1) : null;
    // (GB-23 a flag before the snap: thrown at the line as the man moved, the official's arm out; then he and the white cap)
    const fu = pre ? (b.kind === 'flag' ? k * b.dur - 0.25 : 9) : -1;
    if (pre && fu >= 0 && fu < 0.45) { crew0[pre.ci].key = 'sigFirst'; crew0[pre.ci].head = pre.to; }
    const mid0 = pre && b.kind === 'confer' ? meet(crew0, pre, k) : null;
    A.push(...crew0);
    // (the players are on the field for it, ED-6: round the spot of the last play, waiting; at a whistle ending a half
    // or the game, walking off to their sidelines)
    const off = b.kind === 'whistle' ? ease(k) : 0;
    for (const tm of [0, 1]) for (let i = 0; i < 11; i++) { const sz = tm === 0 ? 1 : -1, a0 = [los[0] + (tm === b.off ? -1 : 1) * (2 + (i % 4) * 1.6) + hash(i * 7 + tm) * 2, los[1] + (i - 5) * 1.7];
      const p = [a0[0], lerp(a0[1], sz * (MID - 1), off * 0.7)]; A.push({ team: tm, i, at: p, key: off > 0.05 ? 'run' : 'set', head: off > 0.05 ? [p[0], sz * 40] : los, v: 1.4, dist: off * 15 }); }
    paint(scr, mid0 ? close([mid0[0] + 1.5, 3.2, mid0[1] + 9], [mid0[0], 0.9, mid0[1]], 0.62) : mainCam(los[0], los[1]), sd, b, sec, A, null, pre && fu >= 0 ? (list, c) => flagThing(scr, list, c, pre, fu, sec) : null);
  };
  // GB-23 the white cap's call: close on him, the flag a yellow blur on the grass behind; he points to the side that
  // fouled, then gives the foul's own signal, over and over as the call is made (the words in the feed)
  const whiteCap = (scr, b, k, sec) => {
    const e = b.e, sgn = b.off >= 0 ? GI.dirOf(b.off, b.q) : 1, los = b.off >= 0 ? at(b.off, b.q, b.yl ?? 50, b.w ?? MID) : [0, 0], deep = e?.form === 'gun' ? 5 : 1.2;
    const me = [los[0] - sgn * (deep + 5), los[1] + 3], fouled = e?.pen ? (e.pen.team === b.off ? -sgn : sgn) : sgn, pt = k < 0.28, A = sidelines(sd, sec, b.hype, b.cheer);
    const camAt = [me[0] + sgn * 1.4, 1.75, me[1] + 5.2];
    A.push({ team: -1, at: me, key: pt ? 'sigFirst' : SIG_OF[e?.pen?.kind] || 'sigHold', head: pt ? [me[0] + fouled * 10, me[1] + 2] : [camAt[0], camAt[2]], look: REF, animal: cast.ref, gear: CAP[W] });
    for (let n = 0; n < 8; n++) { const tm = n % 2, p = [los[0] + (tm === b.off ? -1 : 1) * (2 + (n % 3) * 1.8), los[1] - 1 - n * 0.9]; A.push({ team: tm, i: [6, 11, 8, 13, 2, 15, 0, 17][n], at: p, key: 'set', head: me }); }
    const F = e?.pen ? flagPath(cast, e, los, sgn) : null;
    paint(scr, close(camAt, [me[0], 1.25, me[1]], 0.62), sd, b, sec, A, null, F ? (list, c) => flagThing(scr, list, c, F, 9, sec) : null);
  };
  // GR-20 a man down where the play ended: the trainers knelt over him, his teammates stood round, a knee taken; then up
  // between two trainers and off to his sideline (carted, if it is weeks), the crowd clapping him off
  const TRAINER = { skin: H, sleeve: H, suit: H, thigh: S, legs: S, shoes: K };
  const injured = (scr, b, k, sec) => {
    const e = b.e, tm = e.team, spot = at(e.off, e.q, clamp(e.yl, 1, 99), e.w ?? MID), side = tm === 0 ? 1 : -1, A = [];
    const off = b.kind === 'helped', u = off ? ease(k) : 0, pos = [spot[0], lerp(spot[1], side * (MID + 2), u * 0.85)];
    A.push({ team: tm, i: e.who, raw: true, at: pos, key: off ? (e.sev === 'weeks' ? 'down' : 'run') : 'down', head: [pos[0], side * 40], v: 1.3, dist: u * 20 });
    for (const n of [0, 1]) { const tp = off ? [pos[0] + (n ? 0.8 : -0.8), pos[1]] : [spot[0] + (n ? 0.9 : -0.9), spot[1] + 0.5]; A.push({ team: -1, at: tp, key: off ? 'run' : 'kneel', head: off ? [tp[0], side * 40] : spot, v: 1.3, dist: u * 20, look: TRAINER, animal: sd.c[tm].dc }); }
    for (let n = 0; n < 6; n++) { const a = n * 1.05 + 0.4, p = [spot[0] + Math.cos(a) * 3.2, spot[1] + Math.sin(a) * 3.2]; A.push({ team: n < 3 ? tm : 1 - tm, i: [6, 8, 2, 15, 16, 17][n], at: p, key: n % 3 === 1 ? 'kneel' : 'set', head: spot }); }
    A.push(...sidelines(sd, sec, b.hype, b.cheer));
    paint(scr, mainCam(spot[0], spot[1]), sd, b, sec, A, null);
  };
  // GB-10 half time: the fan's kick for the prize, then the race down the sideline (the fan, the mascot in its costume,
  // the live beast it is dressed as)
  const halftime = (scr, b, k, sec) => {
    const mascot = sd.c[0].mascot;
    if (b.show === 'kick') {
      const kickT = 0.45, u = clamp((k - kickT) / 0.4, 0, 1.2), x0 = GOAL - 25 - 7, good = b.good, side = good ? 0 : (hash(sec | 0) < 0.5 ? -1 : 1) * 0.1 + (good ? 0 : HALF_BAR + 1.4);
      const A = [{ team: -1, at: [x0 - (k < kickT ? 2 * (1 - k / kickT) : 0), -1.2], key: Math.abs(k - kickT) < 0.08 ? 'kick' : k < kickT ? 'run' : u > 1 ? (good ? 'up' : 'set') : 'set', head: [ENDL, 0], look: { ...sd.kit[0], thigh: K }, animal: cast.fan, subject: 0 }, // (subject: the shot is on them, A-2)
        { team: -1, at: [x0 - 2, MID + 3], key: 'clap', head: [x0, 0], look: SUIT, animal: sd.c[0].coach }];
      const fly = k < kickT ? { ball: [x0, 0, 0.2], hit: null } : kickArc(Math.max(0, (k - kickT) / 0.4), x0, ENDL, 0, side, BAR + 3, 0.4 * b.dur);
      paint(scr, kickCam(1, [x0, 0]), sd, { ...b, cheer: u > 1 && good ? 0 : -1, hype: u > 1 && good ? 1 : 0.5 }, sec, A, fly.ball, null, null, { sg: 1, hit: fly.hit });
      if (u > 1) scr.said = t(good ? 'tv.gi.fan.good' : 'tv.gi.fan.miss');
      return;
    }
    // the race: from the far 10 down the near sideline; the order they finish in is the beat's (0 the fan, 1 the mascot, 2 the beast)
    const order = b.order || [2, 0, 1], speed = [0, 1, 2].map((who) => 1 - Math.max(0, order.indexOf(who)) * 0.07), z = MID - 3, A = [], u = clamp(k * 1.15, 0, 1);
    const xOf = (who) => -40 + 80 * ease(Math.min(1, u * speed[who] * 1.08));
    A.push({ team: -1, at: [xOf(0), z - 3], key: u < 1 ? 'run' : 'up', head: [60, z - 3], v: 8, look: { ...sd.kit[0], thigh: K }, animal: cast.racer, subject: 0 });
    // the mascot: a costume in the beast's coat, the big round head
    A.push({ team: -1, at: [xOf(1), z], key: u < 1 ? 'run' : 'clap', head: [60, z], v: 7, look: { skin: M, sleeve: M, suit: M, thigh: M, legs: M, shoes: K }, animal: 'hog', size: 1.1, subject: 0 });
    const fo = clamp(order.reduce((a2, w2) => a2 + xOf(w2), 0) / order.length, -38, 38), c = close([fo - 3, 3.2, z + 11], [fo + 2, 1, z], 0.8);
    const beastAt = [xOf(2), z + 3.2];
    paint(scr, c, sd, { ...b, cheer: 0, hype: 0.8 }, sec, A, null, (list) => {
      const s = onScreen(c, [beastAt[0], 0, beastAt[1]]); if (!s || !order.includes(2)) return; // (GT-7 no live animal for a mascot that is no racing beast)
      list.add(s[2], () => { const model = steed(mascot, { phase: (sec * 2.6) % 1, gait: u < 1 ? 'run' : 'stand', jockey: null }); drawSteed(scr, c, model, [beastAt[0], 0, beastAt[1]], [1, 0, 0], null, 1.9); });
    });
    if (u >= 1) scr.said = t(`tv.gi.race.${order[0]}`, { beast: mascot });
  };
  // (BR-2, ED-4 the station's stinger over every cut into and out of a replay)
  const edges = replay ? [] : replayEdges(bc.beats, (b) => b.replay);
  return { total: bc.total, finale: bc.finale, aimX, ballNow, draw(scr, sec) { setHouse(house); const f = frame(bc, sec); if (f.b.scene === 'ad') return commercial(scr, f.b, f.k, sec); sd.lu = f.b.lu || null; view(scr, f, sec); bar(scr, f, sd, sec, replay, calls[f.i]); const u = stingerAt(edges, sec); if (u != null) stinger(scr, u); },
    overlay(scr, sec) { const f = frame(bc, sec); if (f.b.scene === 'ad' || scr.clean) return; bug(scr, f, sd, sec); }, // (GB-7b the bug over a cutaway drawn by someone else)
    chrome(scr, sec) { const f = frame(bc, sec); if (f.b.scene === 'ad' || scr.clean) return; bar(scr, f, sd, sec, true, -Infinity); } }; // (HL-17 the broadcast's interface alone, over a picture drawn by someone else, as scr.chrome asks)
}

// A-8 a play's call (its result: the gain and who made the tackle, the catch, the pick) comes up as the play ends, not
// as it starts (where it would give the play away and be gone before the tackle), and stays four seconds over the
// pile: the moment each beat's call comes up
function resultTimes(bc) {
  const B = bc.beats, at = callTimes(bc), PLAY = new Set(['snap', 'kick', 'punt', 'fg']);
  const first = new Map(); B.forEach((b, i) => { if (!first.has(b.t)) first.set(b.t, i); });
  return B.map((b, i) => { const ob = B[first.get(at[i])]; return ob && ob.e && PLAY.has(ob.e.act) && ob.kind === ob.e.act ? ob.t + ob.dur * 0.92 : at[i]; });
}

// GB-9a, GB-9b the anthem, Grid Iron's own, produced as a network does it (ANTHEM_SECS long): in the home stadium, both
// teams in a line along their sidelines, helmets off under the arm and a hand on the heart, the coaches in front of
// them, the singer on the riser at midfield; the league's flag on its pole up over the end stand, flying on the wind,
// seen from wherever the shot is. The shots, one after another: wide from high behind the end zone over the whole
// stadium; the singer, low and pushing in, the name on a lower third; slowly along the home side's line; the flag from
// the field looking up at it; along the visitors' line from across the field; tight on three faces; and wide again
// from the other end as the song ends and the stadium comes up.
export const ANTHEM_SECS = 30;
const SINGERS = ['emu', 'owl', 'fox', 'yak', 'bat', 'eel'];
export function gridironAnthem(scr, k, sec, who) {
  const sd = people(who), seed = (who.teams?.[0] ?? 0) * 13 + (who.teams?.[1] ?? 1) * 7, singer = { animal: SINGERS[seed % SINGERS.length], name: t(`tv.gi.anthem.singer.${seed % 4}`) };
  const lineOf = (tm) => { const z = tm === 0 ? MID + 1.6 : -(MID + 1.6), out = [];
    for (let n = 0; n < 22; n++) { const i = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21][n], x = -21 + n * 2; out.push({ team: tm, i, raw: true, at: [x, z + (n % 2) * 0.5], key: 'heart', head: [x, 0], bare: true }); }
    const T2 = sd.c[tm]; out.push({ team: -1, subject: tm, raw: true, at: [-1, z * 0.93], key: 'heart', head: [0, 0], look: SUIT, animal: T2.coach, gear: CALLER[sd.cap[tm]] }, { team: -1, at: [2.5, z * 0.93], key: 'heart', head: [0, 0], look: SUIT, animal: T2.oc }, { team: -1, at: [-4.5, z * 0.93], key: 'heart', head: [0, 0], look: SUIT, animal: T2.dc });
    return out; };
  const A = [...lineOf(0), ...lineOf(1), { team: -1, at: [0, 0], key: 'sing', po: { u: k }, head: [0, MID], look: { skin: H, sleeve: W, suit: S, thigh: S, legs: S, shoes: K }, animal: singer.animal, size: 1 }];
  // the shots: [from k, to k, camera at u (0 … 1 through the shot)]
  const POLES = [[WALL_X + 0.5, 30, 0], [-(WALL_X + 0.5), 30, 0]], POLE = POLES[0], SHOTS = [ // (a flag on its pole over each end stand, up against the sky)
    [0, 0.13, (u) => close([-34 + u * 10, 10 - u * 2, MID + 14], [4 + u * 4, 0, -4], 1.05)], // (wide from high in the home stand's corner) // (wide from high behind the end zone)
    [0.13, 0.27, (u) => close([0, 1.1, 7 - u * 3], [0, 1.4, 0], 0.55 - u * 0.15)], // (the singer, low, pushing in)
    [0.27, 0.43, (u) => close([-14 + u * 26, 1.6, MID - 5.5], [-12 + u * 26, 1.3, MID + 1.6], 0.6)], // (along the home side's line)
    [0.43, 0.55, (u) => close([WALL_X - 30 - u * 3, 1, -4 + u * 6], [POLE[0] - 3, POLE[1] + 5, POLE[2] + 6], 0.55)], // (the flag, from the field looking up at it)
    [0.55, 0.7, (u) => close([12 - u * 26, 1.8, -(MID - 6)], [10 - u * 26, 1.3, -(MID + 1.6)], 0.6)], // (along the visitors' line, from across the field)
    [0.7, 0.84, (u) => { const n = Math.min(2, Math.floor(u * 3)), x = [-9, 5, 13][n], z = n === 1 ? -(MID + 1.6) : MID + 1.6, sz = Math.sign(z); return close([x + 0.5, 2.0, z - sz * 3.4], [x, 1.9, z], 0.42); }], // (tight on three faces: at their heads' height, the face and the shoulders)
    [0.84, 1.01, (u) => close([36 - u * 6, 9 + u * 4, -(MID + 12)], [-6, 4 + u * 10, 2], 1.05 + u * 0.1)], // (wide from the other corner, tilting up to the flag as it ends) // (wide from the other end as it ends)
  ];
  const sh = SHOTS.find((x) => k >= x[0] && k < x[1]) || SHOTS.at(-1), u = clamp((k - sh[0]) / (sh[1] - sh[0]), 0, 1), cam = sh[2](u);
  const ends = k > 0.93, A2 = ends ? A.map((a) => (a.team >= 0 && a.key === 'heart' ? { ...a, key: Math.floor(sec * 3 + (a.i ?? 0)) % 4 ? 'clap' : 'up' } : a)) : A;
  paint(scr, { ...cam, re: null }, sd, { hype: ends ? 0.95 : 0.2, cheer: ends ? 0 : -1, scene: 'field' }, sec, A2, null);
  for (const P0 of POLES) drawFlag3d(scr, (p) => onScreen(cam, p), P0, sec + P0[0] * 0.01, { pole: 10, L: 13, h: 8.5, wind: [-0.35, 1] });
  // the lower third: the anthem and who sings it, on the singer's shot; the song's name over the opening wide shot
  if (sh === SHOTS[1] && u > 0.15) { const l1 = t('tv.gi.anthem.title').toUpperCase(), l2 = singer.name.toUpperCase(), w2 = Math.max(textWidth(l1), textWidth(l2)) + 10, y2 = SH - 30; scr.rect(SAFE_X, y2, w2, 17, K); scr.rect(SAFE_X, y2, 2, 17, W); scr.text(l1, SAFE_X + 6, y2 + 2, H); scr.text(l2, SAFE_X + 6, y2 + 9, W); }
  if (sh === SHOTS[0] && u > 0.2) { const l = t('tv.pg.anthem').toUpperCase(), x = SW - SAFE_X - textWidth(l) - 6; scr.rect(x - 4, SAFE_Y, textWidth(l) + 10, 9, K); scr.text(l, x, SAFE_Y + 2, W); }
}
// ---------- before a bet: the studio show (GB-13) ----------
// Highlights from games around the league (touchdowns, picks, sacks, long field goals; marked Highlights, Replay), the
// two announcers at the desk, and the commercials, round and round, as the other team sports'.
export function gridironStudio(seed) {
  let sd = null;
  return teamStudio(seed, GRID.length, studioMatch(GI, gridironChannel, 'gridiron'), (scr, into, sec, line, cast, home, shot) => {
    sd ||= people({ teams: home });
    paint(scr, mainCam(0), sd, { hype: 0.3, cheer: -1 }, sec, sidelines(sd, sec, 0.3, -1), null); deskOver(scr, into, sec, cast.desk, t(`tv.gi.studio.${line}`, deskNames(cast.desk)), shot);
  }, { markAt: 'top' }); // (GB-7c the bug is bottom right here, so the mark goes top left)
}
