// The run family's strips (docs/ANIMATION.md, "Judging the animation"): each pace drawn at the picture's 24 frames a
// second, cropped and enlarged on the runner, beside the reference's key poses at the frames they fall on, and beside
// the run as it was before this pass. Three rows a pace, a second (24 frames) a row:
//   1 the reference keys: touchdown, mid-stance, toe-off, the knee folded highest, the next touchdown, built from the
//     measured angles of the run's reference (the table in the doc), each at the frame the measured timing puts it;
//   2 before: the old run (eight drawn frames a stride, blended by speed), at the same pace on the picture;
//   3 after: the run from reference (ui/runcycle.js) at that pace.
// The camera follows the hips; the grass's marks go by underneath at the runner's pace, so a foot that skates shows.
// Under each frame a bar: lit where a foot is down (the after row: as the cycle has it; the before row: by its height).
//   node tools/anim-run-sheet.mjs [out.png] [paces m/s, comma separated]
import { screen, mix, HIP, FB, FF } from '../js/ui/pix.js';
import { F, drawAt } from '../js/ui/channels/globall.js';
import * as RC from '../js/ui/runcycle.js';

export const FPS = 24, CW = 72, CH = 72, SCALE = 2.4; // (a cell; the runner at 2.4 pixels a unit, about 55 pixels tall)
const KIT = { look: { skin: 3, suit: 0, legs: 0, shoes: 0, sleeve: 0, thigh: 2 }, side: null };
const PXM = 2.4 * 1.315 * RC.U_M; // (pixels a metre on the grass at this scale)
const R = Math.PI / 180;

// the old run, as it was before this pass (globall.js before December 2026): a stride of eight drawn frames per gait,
// walk, jog, run and sprint mixed by the speed in close-up pixels a second, turned over by distance / (16 + 0.3 v)
const GAITS = [[0, 'w'], [26, 'w'], [42, 'j'], [66, 'r'], [96, 'p']];
export function oldGait(v, dist) {
  const cyc = dist / (16 + Math.max(0, v) * 0.3), f8 = (((cyc % 1) + 1) % 1) * 8, i = Math.floor(f8), u = f8 - i, at = (g) => mix(F[`${g}${i + 1}`], F[`${g}${((i + 1) % 8) + 1}`], u);
  let k = 0; while (k < GAITS.length - 2 && v > GAITS[k + 1][0]) k++;
  const [v0, g0] = GAITS[k], [v1, g1] = GAITS[k + 1], t = Math.max(0, Math.min(1, (v - v0) / Math.max(1, v1 - v0)));
  return g0 === g1 ? at(g0) : mix(at(g0), at(g1), t);
}

// the reference's key poses, by pace: the stance leg's thigh and knee (degrees: the thigh forward of straight down, the
// knee's bend), the other leg's, the trunk's lean, the arms' swing; and the moment in the stride (a share of it from
// touchdown) each falls at, from the measured timing (the step rate and the time a foot is down)
export const REF_KEYS = {
  1.3: { name: 'walk', keys: [['touchdown', 0, [25, 3], [-12, 35], 3, 15], ['mid-stance', 0.3, [0, 15], [10, 60], 3, 0], ['toe-off', 0.62, [-18, 40], [25, 5], 3, -15], ['swing, knee highest', 0.72, [-8, 10], [15, 62], 3, -10]] },
  3.5: { name: 'jog', keys: [['touchdown', 0, [28, 20], [-10, 95], 6, 30], ['mid-stance', 0.17, [5, 42], [35, 110], 6, 0], ['toe-off', 0.34, [-25, 18], [45, 80], 6, -30], ['flight, knee highest', 0.42, [-15, 60], [40, 60], 6, -25]] },
  9: { name: 'sprint', keys: [['touchdown', 0, [35, 35], [15, 125], 9, 60], ['mid-stance', 0.12, [10, 45], [55, 120], 9, 0], ['toe-off', 0.24, [-28, 18], [75, 90], 9, -60], ['flight, knee highest', 0.32, [-15, 120], [60, 40], 9, -40]] },
};
// a pose from those angles: the stance foot flat on the grass under its thigh and knee, the hips as high as that leg
// puts them, the other leg hanging from the hips at its own, the trunk leant, the arms against the legs
export function refPose([th, kn], [th2, kn2], lean, arm) {
  const T = 4.5, Sh = 4.5, footOf = (h, a, k) => { const knee = [h[0] + T * Math.sin(a * R), h[1] + T * Math.cos(a * R)]; return [knee, [knee[0] + Sh * Math.sin((a - k) * R), knee[1] + Sh * Math.cos((a - k) * R)]]; };
  const [, f0] = footOf([0, 0], th, kn), hip = [0, -f0[1]], [k1, f1] = footOf(hip, th, kn), [k2, f2] = footOf(hip, th2, kn2);
  const neck = [hip[0] + 7 * Math.sin(lean * R), hip[1] - 7 * Math.cos(lean * R)], head = [neck[0] + 3 * Math.sin(lean * 0.6 * R), neck[1] - 3 * Math.cos(lean * 0.6 * R)];
  const armOf = (a) => { const e = [neck[0] + 4 * Math.sin(a * R), neck[1] + 4 * Math.cos(a * R)]; return [e, [e[0] + 3.3 * Math.sin((a + 80) * R), e[1] + 3.3 * Math.cos((a + 80) * R)]]; };
  const [eF, hF] = armOf(arm), [eB, hB] = armOf(-arm);
  return [head, neck, hip, eB, hB, eF, hF, k2, f2, k1, f1]; // (the near leg the one on the ground)
}
// one cell: the grass with its marks (going by at the pace), the figure drawn on it at its own place
function cell(pose, groundX, bar) {
  const s = screen(CW, CH + 4); s.fill(2); const gy = CH - 8;
  s.rect(0, gy, CW, CH - gy, 1); s.rect(0, gy, CW, 1, 3);
  for (let m = -2; m < 8; m++) { const x = Math.round(m * 12 - (((groundX % 12) + 12) % 12)); s.rect(x, gy + 2, 2, 1, 4); s.rect(x + 6, gy + 5, 1, 1, 4); }
  if (pose) drawAt(s, pose, 0, CW / 2, 1, KIT, 0, { scale: SCALE, y: gy, shadow: false });
  s.rect(0, CH + 1, CW, 2, bar === 2 ? 0 : bar === 1 ? 4 : 3);
  return s;
}
const blank = () => { const s = screen(CW, CH + 4); s.fill(3); return s; };
export function rows(x) {
  const v = x * RC.PX_M, cl = RC.cycleLen(v), out = [];
  // 1 the reference keys at their frames
  const ref = REF_KEYS[x], step = 1 / RC.stepRate(x), stride = 2 * step, ref1 = Array.from({ length: FPS }, blank);
  if (ref) for (const [, at, st, sw, lean, arm] of ref.keys) { const f = Math.round(at * stride * FPS); if (f < FPS) ref1[f] = cell(refPose(st, sw, lean, arm), 0, 2); }
  out.push(ref1);
  // 2 before, 3 after: a second of each, the grass going by at the pace (pixels at this scale)
  const before = [], after = [];
  for (let f = 0; f < FPS; f++) {
    const t = f / FPS, gx = x * PXM * t, p = RC.runPose(v, (v * t) / cl), o = oldGait(v, v * t), pl = RC.planted(v, (v * t) / cl);
    before.push(cell(o, gx, o[FB][1] > -0.2 || o[FF][1] > -0.2 ? 1 : 0)); after.push(cell(p, gx, pl[0] || pl[1] ? 1 : 0));
  }
  out.push(before, after);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [out = 'run-sheet.png', pacesS = '1.3,2.5,3.5,5,9'] = process.argv.slice(2), paces = pacesS.split(',').map(Number), cells = [];
  for (const x of paces) for (const r of rows(x)) cells.push(...r);
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(cells, out, FPS, 2);
  for (const x of paces) console.log(`${x} m/s: ${(RC.stepRate(x) * 60).toFixed(0)} steps a minute, a step ${(FPS / RC.stepRate(x)).toFixed(1)} frames, a foot down ${((RC.duty(x) * 2) / RC.stepRate(x) * FPS).toFixed(1)} frames, a stride ${RC.cycleM(x).toFixed(2)} m`);
}
