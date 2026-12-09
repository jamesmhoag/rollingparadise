// Grid Iron's moves on the rig as a model sheet (docs/ANIMATION.md, "Grid Iron: the catalog"): each pose from the side,
// three-quarter and front, at a size where the joints can be judged, before they go on the broadcast.
//   node tools/grid-sheet.mjs <out.png> [pose,pose,…] [z]
import { screen, W, E, S, K, H, M } from '../js/ui/pix.js';
import { BUILDS } from '../js/ui/athlete.js';
import { drawSport } from '../js/ui/sportbody.js';
import { head3 } from '../js/ui/heads3d.js';
import { GEAR } from '../js/ui/heads3d.js';
import { gridOld } from '../js/ui/gridmoves.js';
import { roundSize } from '../js/ui/channels/packing.js';
import { sheet } from './tv-shots.mjs';

const [out = 'grid-sheet.png', list = 'onL,onR,square,hips,knees,strap,gloveA,clapB,talkA,point,fold,behind,helmet,sitFwd,sitBack,sitDown', zS = '3.2'] = process.argv.slice(2);
const LOOK = { skin: H, sleeve: W, suit: W, thigh: H, legs: W, shoes: K }, z = +zS, frames = [];
for (const name of list.split(',')) { const s = screen(160, 110); s.fill(E); s.rect(0, 100, 160, 10, M); s.text(name.toUpperCase(), 3, 3, K);
  [0, 0.75, Math.PI / 2].forEach((yaw, i) => drawSport(s, gridOld(name), LOOK, { x: 28 + i * 52, y: 100, z, yaw, build: BUILDS.gridiron, head3: head3('yak', { size: roundSize('yak'), gear: GEAR.helmet(S, W) }), print: { num: 84, kin: 'YAK', tone: S } }));
  frames.push(s); }
sheet(frames, out, 4, 2);
console.log(frames.length, 'poses');
