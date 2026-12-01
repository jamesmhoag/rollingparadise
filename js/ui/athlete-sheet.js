// The athlete's model sheet (tools/tv-shots.mjs model …, and the TV lab): a build stood and turned through every view,
// then its poses side on and from other sides, so the body can be judged on its own.
import { screen, W, E, S, K, H, M } from './pix.js';
import { athlete, BUILDS } from './athlete.js';
import { F } from './channels/globall.js';
import { head3 } from './heads3d.js';
import { ANIMALS } from '../content/packers.js';

const LOOKS = [{ skin: H, sleeve: W, suit: W, thigh: K, legs: W, shoes: K }, { skin: H, sleeve: K, suit: K, thigh: W, legs: K, shoes: K }];
export function modelSheet(build = 'globall') {
  let n = 0; const head = () => ({ head3: head3(ANIMALS[n++ % ANIMALS.length], { size: 1.35 }) }); // (each figure the next animal, its head in the round)
  const B = BUILDS[build] || BUILDS.globall, out = [], page = () => { const s = screen(160, 120); s.fill(E); s.rect(0, 100, 160, 20, M); out.push(s); return s; };
  const put = (s, pose, x, o = {}) => athlete(s, F[pose] || F.stand, LOOKS[o.dark ? 1 : 0], { x, y: 100, z: 2.6, build: B, pat: o.pat, accent: o.dark ? M : E, ...head(), ...o });
  let s = page(); [0, 0.6, 1.2, Math.PI / 2].forEach((yaw, i) => put(s, 'stand', 22 + i * 38, { yaw, pat: 'stripes' }));
  s = page(); [2.2, 2.8, -Math.PI / 2, -0.8].forEach((yaw, i) => put(s, 'stand', 22 + i * 38, { yaw, dark: true, pat: 'hoops' }));
  for (const row of [['r1', 'r2', 'r3', 'r4'], ['n1', 'strike', 'follow', 'tap'], ['kneel', 'slideBack', 'squat', 'sat'], ['head', 'leap', 'duck', 'hug'], ['step1', 'drop2', 'hold', 'brake']]) { s = page(); row.forEach((k, i) => put(s, k, 22 + i * 38, { dark: i % 2 === 1 })); }
  s = page(); ['wide', 'ready', 'crouch', 'fists'].forEach((k, i) => put(s, k, 22 + i * 38, { plane: 'front', pat: 'sash' }));
  s = page(); ['r1', 'r3', 'strike', 'kneel'].forEach((k, i) => put(s, k, 22 + i * 38, { yaw: 0.9, pitch: 0.3, dark: i % 2 === 1 }));
  s = page(); ['r1', 'r3', 'strike', 'leap'].forEach((k, i) => put(s, k, 22 + i * 38, { yaw: -2.3, pitch: 0.3, dark: i % 2 === 0, pat: 'halves' }));
  return out;
}
