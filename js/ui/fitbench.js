// The fit bench (docs/VARIETY.md, FT-9): a move whose shape comes from the play (how far, how high, how close), drawn at
// a setting the lab's slider picks, or sweeping through all of them; under it the move at five settings side by side,
// so the blend can be judged at every one and seen never to snap. A developer view for tv.html: { draw(scr, sec), total }.
import { F, drawAt } from './channels/globall.js';
import { athlete } from './athlete.js';
import { bodyOf, rigOf, move, ballIn } from './hooper.js';
import { head3 } from './heads3d.js';
import { HOOPS } from '../content/hoopteams.js';
import { reach, byHeight } from './fit.js';
import { mix, K, M, W, E, H } from './pix.js';

const KIT = { look: { skin: 3, suit: 0, sleeve: 0, thigh: 2, legs: 0, shoes: 0 }, animal: 'fox' };
const LOOK = { skin: H, sleeve: H, suit: W, thigh: W, legs: W, shoes: K, bare: true };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a hooper's move at a setting: o(v) → the move's options
const hoop = (name, o) => ({ kind: 'hoop', name, o });
// a close-up figure's pose at a setting: (v) → [pose, a point to mark (pose units) or null]
const fig = (f) => ({ kind: 'fig', f });
export const FIT_MOVES = {
  'DribbleHoops: rebound, how high': hoop('rebound', (v) => ({ u: 0.56, high: v })),
  'DribbleHoops: catch, how high': hoop('catch', (v) => ({ high: v })),
  'DribbleHoops: pass, how far': hoop('pass', (v) => ({ u: 0.3, far: v })),
  'DribbleHoops: dribble, marker close': hoop('dribble', (v) => ({ press: v, v: 0 })),
  'Reach: both hands, low to high': fig((v) => { const t = [9, -2 - 26 * v]; return [reach(F.ready, 'both', t, { lean: 4 }), t]; }),
  'Reach: one hand, near to far': fig((v) => { const t = [5 + 14 * v, -12]; return [reach(F.stand, 'F', t, { lean: 4 }), t]; }),
  'Globall: first touch, ball height': fig((v) => [v < 0.33 ? mix(F.step1, F.thighTrap, v / 0.33) : v < 0.66 ? mix(F.thighTrap, F.chestTrap, (v - 0.33) / 0.33) : mix(F.chestTrap, F.head, (v - 0.66) / 0.34), null]),
  'Globall: kick, how far': fig((v) => [mix(F.tap, F.strike, v), null]),
  'Globall: header, ball low to high': fig((v) => [byHeight(F.crouchUp, F.leap, F.leap, v), null]),
};
const P0 = HOOPS[0].squad[4];
function hooper(scr, mv, v, x, y, z, sec) {
  const B = bodyOf(P0), m = move(B, mv.name, { sec, ...mv.o(v) }), sk = rigOf(B, m.pose), yy = y - Math.round(m.up * z), yaw = 0.35;
  athlete(scr, null, LOOK, { sk, build: B, x, y: yy, z: z * B.unit, yaw, pat: 'stripes', accent: E, head3: head3(P0.animal, { size: B.headSize }) });
  if (m.ball) { const q = ballIn(sk, m.ball), s = z * B.unit; scr.disc(Math.round(x + (q[0] * Math.cos(yaw) - q[2] * Math.sin(yaw)) * s), Math.round(yy + 1 - q[1] * s), Math.max(1, Math.round(z * 0.4)), M); }
}
function figure(scr, mv, v, x, y, scale, sec) {
  const [p, t] = mv.f(v); drawAt(scr, p, 0, x, 1, KIT, sec, { scale, y });
  if (t) scr.disc(Math.round(x + t[0] * scale), Math.round(y + t[1] * scale), Math.max(1, Math.round(scale)), W);
}
export function fitBench(o) { // o: { move, v (0 … 1, or −1 to sweep) } (live: the lab changes them)
  return {
    total: 3600,
    draw(scr, sec) {
      const mv = FIT_MOVES[o.move] || Object.values(FIT_MOVES)[0], v = o.v < 0 ? (1 - Math.cos(sec * 1.2)) / 2 : clamp(o.v, 0, 1);
      scr.fill(M);
      if (mv.kind === 'hoop') hooper(scr, mv, v, 80, 78, 7.5, sec); else figure(scr, mv, v, 80, 74, 2.4, sec);
      for (let i = 0; i < 5; i++) { const w = i / 4, x = 18 + i * 31; if (mv.kind === 'hoop') hooper(scr, mv, w, x, 116, 4, 0); else figure(scr, mv, w, x, 114, 0.95, 0); }
      scr.rect(0, 80, 160, 1, K);
      scr.text(`${o.move}`.toUpperCase().slice(0, 38), 2, 2, K, 1); scr.text(v.toFixed(2), 2, 10, K, 1);
    },
  };
}
