// The sport rig's sheet (docs/ANIMATION.md, "The sport rig"): the athlete at rest from every side, large and at the TV's
// close-up size; each joint through its range; the hands' shapes; and each sport's build.
//   node tools/rig-sheet.mjs [out.png] [build]
//   node tools/rig-sheet.mjs out.png heads [build]   → the twelve animals' heads on the rig: side on, three-quarter, front,
//     behind, and nodding and turning on the neck
import { screen, K, W, E, S, H as HT, M } from '../js/ui/pix.js';
import { pose, draw, bodyOf, BODIES } from '../js/ui/body.js';
import { HEADS3, head3 } from '../js/ui/heads3d.js';
import { roundSize } from '../js/ui/channels/packing.js';

export const LOOK = { skin: S, suit: W, thigh: K, legs: W, shoes: K, hair: K };
const CW = 120, CHh = 128;
export function cell(P, o = {}) {
  const s = screen(o.w ?? CW, o.h ?? CHh); s.fill(o.bg ?? HT); const gy = (o.h ?? CHh) - 8; s.rect(0, gy + 1, o.w ?? CW, 7, M);
  draw(s, P, o.look ?? LOOK, { x: o.x ?? (o.w ?? CW) / 2, y: gy, z: o.z ?? 4.6, yaw: o.yaw ?? 0, dir: o.dir ?? 1, body: o.body ?? bodyOf(o.build), ...(o.animal ? { head3: head3(o.animal, { size: roundSize(o.animal) }), head3size: roundSize(o.animal) } : {}) });
  if (o.label) { s.rect(0, 0, Math.min(o.w ?? CW, o.label.length * 4 + 3), 7, K); s.text(o.label.toUpperCase(), 2, 1, W); }
  return s;
}
const Q = Math.PI / 4;
export const ROM = [
  ['rest', {}], ['knee up', { hipR: 0, hip: { R: { flex: 120 } }, knee: { R: { flex: 120 } } }], ['leg back', { hip: { R: { flex: -25 } }, knee: { R: { flex: 10 } }, ankle: { R: { flex: -40 } } }],
  ['squat', { root: { tilt: 25 }, hip: { flex: 120, abd: 18, rot: -15 }, knee: { flex: 140 }, ankle: { flex: 28 }, spine: { flex: 30 }, shoulder: { flex: 80 }, elbow: { flex: 20 } }],
  ['on the toes', { ankle: { flex: -45 }, toe: { up: 60 } }], ['arm up', { shoulder: { R: { flex: 175, abd: 10 } }, clav: { R: { elev: 30 } }, elbow: { R: { flex: 5 } } }],
  ['arms out', { shoulder: { abd: 90, flex: 0 }, clav: { elev: 15 }, elbow: { flex: 5 }, fore: { pron: 80 } }], ['elbows bent', { shoulder: { flex: 40 }, elbow: { flex: 140 }, hand: 'fist' }],
  ['bent over', { root: { tilt: 50 }, hip: { flex: 52 }, knee: { flex: 12 }, ankle: { flex: 8 }, spine: { flex: 45 }, look: { flex: -25 }, shoulder: { flex: 75 }, elbow: { flex: 10 } }], ['arched', { root: { tilt: -4 }, hip: { flex: -10 }, knee: { flex: 12 }, ankle: { flex: 4 }, spine: { flex: -24 }, look: { flex: -20 }, shoulder: { flex: 165 }, elbow: { flex: 10 } }],
  ['twisted', { spine: { twist: 45 }, look: { twist: 40 }, shoulder: { R: { flex: 50 }, L: { flex: -30 } } }], ['side bend', { spine: { side: 40 }, shoulder: { L: { abd: 160 } }, clav: { L: { elev: 30 } } }],
  ['lunge', { root: { tilt: 5 }, hip: { R: { flex: 85 }, L: { flex: -20 } }, knee: { R: { flex: 85 }, L: { flex: 70 } }, ankle: { R: { flex: 10 }, L: { flex: -10 } }, toe: { L: { up: 55 } } }],
  ['hands', { shoulder: { R: { flex: 90 }, L: { flex: 90 } }, elbow: { flex: 10 }, hand: { R: 'fist', L: 'spread' } }],
];
export const SIDES = [['side', 0], ['three quarter', Q], ['front', 2 * Q], ['back', -2 * Q], ['back three q', -Q]];

if (import.meta.url === `file://${process.argv[1]}` && process.argv[3] === 'heads') {
  const [out, , build = 'globall'] = process.argv.slice(2), cells = [], animals = Object.keys(HEADS3);
  const views = [['side', 0, {}], ['three q', Q, {}], ['front', 2 * Q, {}], ['behind', -2 * Q, {}], ['looks up', Q, { look: { flex: -35 } }], ['turns', 0.3, { look: { twist: 60 }, spine: { twist: 10 } }]];
  for (const [vn, yaw, spec] of views) for (const a of animals) cells.push(cell(pose(spec), { yaw, label: `${a} ${vn}`, build, animal: a, w: 84, h: 124, z: 3.4 }));
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(cells, out, animals.length, 2);
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const [out = 'rig.png', build = 'globall'] = process.argv.slice(2), cells = [], cols = 7;
  const P0 = pose();
  for (const [name, yaw] of SIDES) cells.push(cell(P0, { yaw, label: name, build }));
  for (const [z, name] of [[2.6, 'tv size'], [1.6, 'wide']]) cells.push(cell(P0, { z, label: name, build }));
  for (const [name, spec] of ROM.slice(1)) cells.push(cell(pose(spec), { yaw: name === 'arms out' || name === 'side bend' || name === 'twisted' || name === 'hands' ? 2 * Q - 0.3 : 0.25, label: name, build }));
  for (const b of Object.keys(BODIES)) cells.push(cell(P0, { yaw: 0.6, label: b, build: b }));
  while (cells.length % cols) cells.push(screen(CW, CHh));
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(cells, out, cols, cells.length / cols);
}
