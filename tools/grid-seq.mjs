// Grid Iron's matchup moves through their time, as the broadcast plays them (docs/ANIMATION.md "Grid Iron: the
// matchups' moves"): each row one move, its frames from before it to after, drawn on the rig from the side.
//   node tools/grid-seq.mjs <out.png> [z]
import { screen, W, E, S, K, H, M } from '../js/ui/pix.js';
import { BUILDS } from '../js/ui/athlete.js';
import { drawSport } from '../js/ui/sportbody.js';
import { head3, GEAR } from '../js/ui/heads3d.js';
import { roundSize } from '../js/ui/channels/packing.js';
import { gridPoseOf } from '../js/ui/channels/gridiron.js';
import { sheet } from './tv-shots.mjs';

const [out = 'grid-seq.png', zS = '2.4', yawS = '0'] = process.argv.slice(2);
const LOOK = { skin: H, sleeve: W, suit: W, thigh: H, legs: W, shoes: K }, z = +zS, yaw = +yawS, N = 7, frames = [];
const ROWS = [
  ['cut (tec)', (u) => ['run', { ball: true, mv: { k: 'plant', u } }, 7]],
  ['burst (spd)', (u) => ['run', { ball: true, mv: { k: 'burst', u } }, 8]],
  ['spin (agi)', (u) => ['run', { ball: true, mv: { k: 'spin', u } }, 5]],
  ['hurdle', (u) => ['run', { ball: true, mv: { k: 'hurdle', u } }, 7]],
  ['stiff (pow)', (u) => ['run', { ball: true, stiff: u > 0.25 && u < 0.75, mv: { k: 'stiff', u } }, 6]],
  ['swipe', (u) => ['run', { swipe: u }, 3]],
  ['hurried throw', (u) => ['throw', { hurried: true, u, far: 0.6 }, 0]],
  ['catch spd', (u) => ['catch', { adj: { m: 'spd', u }, target: [4, -12] }, 0]],
  ['catch agi', (u) => ['catch', { adj: { m: 'agi', u }, target: [4, -12] }, 0]],
  ['catch tec', (u) => ['catch', { adj: { m: 'tec', u }, target: [4, -12] }, 0]],
  ['get up (chest)', (u) => ['getup', { gu: u, ek: 'pile' }, 0]],
  ['get up (back)', (u) => ['getup', { gu: u, ek: 'down', tk: 1 }, 0]],
  ['helping up', (u) => ['help', { gu: u }, 0]],
];
for (const [name, f] of ROWS) for (let i = 0; i < N; i++) { const u = i / (N - 1), [key, o, v] = f(u), s = screen(70, 80); s.fill(E); s.rect(0, 72, 70, 8, M); if (!i) s.text(name.toUpperCase(), 2, 2, K);
  drawSport(s, gridPoseOf(key, o, v, u * 3), LOOK, { x: 35, y: 72, z, yaw, build: BUILDS.gridiron, head3: head3('yak', { size: roundSize('yak'), gear: GEAR.helmet(S, W) }), prop: o.ball ? { shape: 'football', hand: 'R', how: 'tuck', m: 12.7 } : undefined });
  frames.push(s); }
sheet(frames, out, N, 2);
console.log(frames.length, 'frames');
