// GM-40 THE MEASURE OF A MAN: how he moves, from his four numbers, his height and his weight, held to what the best
// athletes can do. Calibrated by the combine's own drills run in the engine's own motion (drills below):
//   the 40-yard dash, a straight line from a three-point start: 4.2 s at the very best, 6.0 s at the slowest;
//   the three-cone (L) drill, 30 yards round three cones five apart: 6.28 s at the very best (the record).
// What each number is:
//   speed: his top speed in a line;
//   power: changing his speed (getting up to it, and holding his own when someone tries to change it: the anchor);
//   agility: keeping his speed through a change of direction (how hard he can turn and plant) and how quick his turn;
//   technique: makes the most of the three, and takes the edge off what his frame costs him.
// His frame: height lengthens the stride (faster) but a tall man gets less out of his power (more of him to move);
// weight puts more into his power but costs agility. Agility is at its best in the shortest, lightest frame, where
// speed and power are at their least. Every effect, his frame's included, is held inside 0 … 1 of each capability,
// so no one, however built, goes past the best on the field.
import { GROUP } from '../content/gridteams.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const frac = (x) => x - Math.floor(x);
// (the typical frame by position, from the league's measured rosters: height in inches, weight in pounds, each with its
// spread either side)
const FRAME = {
  QB: [75, 1.6, 222, 10], RB: [70.5, 1.6, 214, 12], FB: [72, 1.2, 245, 10], WR: [72.5, 2.2, 200, 13], TE: [76.5, 1.2, 252, 9],
  OL: [77, 1.2, 312, 13], DE: [76, 1.4, 268, 13], DT: [75, 1.3, 305, 13], NT: [74.5, 1.2, 325, 13],
  OLB: [74.5, 1.2, 245, 9], MLB: [73.5, 1.2, 242, 9], CB: [71, 1.4, 193, 8], FS: [72, 1.3, 205, 8], SS: [72, 1.3, 210, 8],
  K: [72.5, 2, 195, 12], P: [74, 2, 210, 12], LS: [74, 1.2, 240, 9],
};
const frameOf = (pos) => FRAME[pos] ?? FRAME[{ ol: 'OL', dl: 'DT', lb: 'OLB', db: 'CB', rb: 'RB', qb: 'QB', wr: 'WR', te: 'TE' }[GROUP(pos)]] ?? FRAME.WR;
// his height (inches) and weight (pounds): fixed for the man (his number and his place in the squad), the stronger the
// heavier
const hashOf = (p) => { const s = `${p?.name ?? ''}${p?.salt ?? ''}`; let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 9973; }; // (his own: name and salt)
export const heightOf = (p) => { const [h, hs] = frameOf(p?.pos); return Math.round((h + hs * 2 * (frac(((p?.num ?? 0) + 7) * 0.6180339 + hashOf(p) * 7.31) - 0.5) * 2) * 2) / 2; };
export const weightOf = (p) => { const [, , w, ws] = frameOf(p?.pos); return Math.round(w + ws * 2 * (frac(((p?.num ?? 0) + 3) * 0.4142135 + hashOf(p) * 3.77) - 0.5) * 2 * 0.6 + ws * 2 * ((p?.str ?? 0.5) - 0.5)); };
// the frame on 0 … 1: 5'6" … 6'8", 165 … 345 lb
export const frameShare = (p) => [clamp((heightOf(p) - 66) / 14, 0, 1), clamp((weightOf(p) - 165) / 180, 0, 1)];

// the calibration (tuning.js GM-40: T.move): top speed, acceleration, the turn and plant, each from its least to its most
export const MOVE = { vLo: 7.42, vHi: 10.4, aLo: 11.28, aHi: 25.88, tLo: 23, tHi: 34 }; // (solved against the drills: tools/grid-drills.mjs)
// his frame on his numbers: each effect a share of the capability, a cost taken partly back by technique, all held in 0 … 1
export function capOf(ef, h = 0.5, w = 0.5) {
  const tec = clamp(ef.tec ?? 0.5, 0, 1), cost = (x) => (x < 0 ? x * (1 - 0.6 * tec) : x);
  const spd = clamp((ef.spd ?? 0.5) + cost(0.14 * (h - 0.5)), 0, 1);
  const pow = clamp((ef.pow ?? 0.5) * (1 + cost(0.4 * (w - 0.5)) + cost(-0.25 * (h - 0.5))), 0, 1);
  const agi = clamp((ef.agi ?? 0.5) * (1 + cost(-0.35 * (w - 0.5)) + cost(-0.15 * (h - 0.5))), 0, 1);
  return { spd, pow, agi, tec };
}
// how he moves: top speed (yards a second), acceleration along his way (power's), the turn and plant (agility's: the
// most his speed can be turned or stopped, yards a second each second), the anchor (power held against another's)
export function motionOf(ef, h = 0.5, w = 0.5, M = MOVE) {
  const c = capOf(ef, h, w);
  return { vmax: M.vLo + (M.vHi - M.vLo) * c.spd, acc: M.aLo + (M.aHi - M.aLo) * c.pow, turn: M.tLo + (M.tHi - M.tLo) * c.agi, anchor: c.pow, cap: c };
}
// one tenth of his motion toward (ud, uw) at speed v: along his way up to his acceleration, pulling up and across by
// his turn (agility: a quick man changes direction at once, a slow one swings round wide); from a standstill the first
// step is his acceleration's (power: the drills' starts, the line's get-off). arrive: he means to stop there (l yards on), so he eases off as his plant allows
export function steer(a, ud, uw, v, mo, DT, l = Infinity, arrive = false, top = mo.vmax) {
  if (arrive) v = Math.min(v, Math.sqrt(2 * mo.turn * 0.8 * Math.max(0, l - 0.3)));
  // (GM-45a getting up to speed is not a constant push: his drive is all his power's at a standstill and falls away as he
  // nears his top speed (the sprinter's curve: v = top·(1 − e^(−t/τ)), τ = top / acceleration), so the last yards a
  // second come slowest; the tenth's gain taken exactly on that curve)
  // (GM-46b a runner retargets the way runners do: he plants and pushes off toward where he now wants to go, not round in
  // an arc. Taken in the frame of the way he wants to go: the speed he has across it is stopped by the plant (agility's
  // turn), and any of it going the wrong way along it, the plant and the speed along it is driven up by his acceleration
  // (power's, on his sprinter's curve, from what of his speed already goes that way: the speed he keeps through the cut).
  // The plant is one push: stopping across and braking along share it, and while he plants he is not driving on (the harder his plant, his agility, the
  // sooner it is done and the more of his speed he keeps; getting it back is his power's). So a sharp change of target is a sharp change of
  // direction, paid for in speed, more by the less agile)
  const va = a.vd * ud + a.vw * uw, vc = -a.vd * uw + a.vw * ud, turn = mo.turn * DT, dA = v - va;
  const lin = Math.max(0, top - Math.max(0, va)) * (1 - Math.exp(-mo.acc * DT / Math.max(top, 1e-3)));
  let brake = dA < 0 ? Math.min(-dA, turn) : 0, stop = Math.min(Math.abs(vc), turn); const pl = Math.hypot(brake, stop); if (pl > turn) { brake *= turn / pl; stop *= turn / pl; }
  const na = va + (dA > 0 ? Math.min(dA, lin * (1 - Math.min(1, pl / turn))) : -brake), nc = vc - Math.sign(vc) * stop; /* (a foot planted to stop is not driving: the drive gets what of the step the plant leaves) */
  a.vd = ud * na - uw * nc; a.vw = uw * na + ud * nc;
}

// ---- the drills, run in the engine's motion (a tenth of a second at a time, as a play is) ----
const DT = 0.1;
// the 40: from a three-point start (timed from his first movement) straight down the line
export function forty(mo) {
  const a = { d: 0, w: 0, vd: 0, vw: 0 }; let t = 0;
  while (t < 20) { steer(a, 1, 0, mo.vmax, mo, DT); const d0 = a.d; a.d += a.vd * DT; t += DT; if (a.d >= 40) return t - DT + (DT * (40 - d0)) / (a.d - d0); }
  return Infinity;
}
// the three-cone: cones at the start (0, 0), five yards up (5, 0) and five across from that (5, 5). Up to the second
// and a hand down at the line, back to the first and a hand down, up again round the outside of the second, across to
// the third and round it, back round the second and through the start. (stop: a hand down at the line, so he pulls up
// to it; round: past the cone a body's width out; the finish: through the start line)
const CONES = [[5, 0, 'stop'], [0, 0, 'stop'], [5.6, -0.6], [5.6, 4.4], [5.0, 5.7], [4.4, 5.0], [4.4, 0.6], [-1, 0, 'end']];
export function threeCone(mo) {
  const a = { d: 0, w: 0, vd: 0, vw: 0 }; let t = 0, k = 0;
  while (t < 30 && k < CONES.length) {
    const [cd, cw, how] = CONES[k], dd = cd - a.d, dw = cw - a.w, l = Math.hypot(dd, dw);
    steer(a, dd / (l || 1), dw / (l || 1), mo.vmax, mo, DT, l, how === 'stop');
    const d0 = a.d, w0 = a.w; a.d += a.vd * DT; a.w += a.vw * DT; t += DT;
    if (how === 'end') { if (a.d <= 0) return t - DT * (a.d / (a.d - d0)); continue; }
    // (passed within reach of it at any moment of the tenth: the closest point of his way to it)
    const ed = a.d - d0, ew = a.w - w0, e2 = ed * ed + ew * ew, u = e2 < 1e-9 ? 1 : clamp(((cd - d0) * ed + (cw - w0) * ew) / e2, 0, 1);
    if (Math.hypot(d0 + ed * u - cd, w0 + ew * u - cw) < (how === 'stop' ? 0.45 : 0.6)) k++;
  }
  return t;
}
// the drills for a player as he is (his running skill's past)
export const drillsOf = (ef, h, w) => { const mo = motionOf(ef, h, w); return { forty: forty(mo), cone: threeCone(mo), mo }; };
