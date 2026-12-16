// The hooper's model sheet (tools/tv-shots.mjs model hoopers out.png): a starting five stood side by side at their own
// heights, from the front, the side and behind; then every move, a few moments of each, with the ball where the hands
// have it. So the bodies and the moves can be judged on their own.
import { screen, W, E, K, H, M, S } from './pix.js';
import { athlete } from './athlete.js';
import { bodyOf, rigOf, move, ballIn } from './hooper.js';
import { head3 } from './heads3d.js';
import { HOOPS } from '../content/hoopteams.js';

const LOOKS = [{ skin: H, sleeve: H, suit: W, thigh: W, legs: W, shoes: K, bare: true }, { skin: H, sleeve: H, suit: K, thigh: K, legs: W, shoes: W, bare: true }];
const SUITED = { skin: H, sleeve: S, suit: S, thigh: S, legs: S, shoes: K }, GROUND = 104;
// one hooper on a page: p: the player, name and o: the move (hooper.js move()), x: where, yaw, zoom: pixels a foot
function put(s, p, name, o, x, yaw, zoom, dark, plain = false) {
  const B = bodyOf(p, plain); drawHooper(s, B, move(B, name, o), p.animal, x, GROUND, yaw, zoom, plain ? SUITED : LOOKS[dark ? 1 : 0], dark ? 'plain' : 'stripes');
}
// a hooper's move at a moment (m: move()'s { pose, ball, up }) drawn stood on the ground line gy, the ball in or out of the hands
// (also the build menu's animation viewer, animlib.js)
export function drawHooper(s, B, m, animal, x, gy, yaw, zoom, look = LOOKS[0], pat = 'stripes') {
  const sk = rigOf(B, m.pose), z = zoom * B.unit, y = gy - Math.round(m.up * zoom);
  const at = (v) => [x + (v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw)) * z, y + 1 - v[1] * z, v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];
  const b = m.ball ? ballIn(sk, m.ball) : null, q = b && at(b), behind = q && q[2] < at(sk.pelvis)[2] - 0.5;
  const ball = () => { if (!q) return; const r = Math.max(1, Math.round(B.ballR * z)); s.disc(Math.round(q[0]), Math.round(q[1]), r + 1, K); s.disc(Math.round(q[0]), Math.round(q[1]), r, M); };
  if (behind) ball();
  athlete(s, null, look, { sk, build: B, x: Math.round(x), y, z, yaw, pat, accent: E, head3: head3(animal, { turn: sk.look * (B.left ? -1 : 1), nod: sk.nod, size: B.headSize }) });
  if (!behind) ball();
}
export function hooperSheet(team = 0) {
  const squad = HOOPS[team].squad, out = [], page = (label) => { const s = screen(160, 120); s.fill(E); s.rect(0, GROUND + 1, 160, 20, S); s.text(label.toUpperCase(), 2, 2, K); out.push(s); return s; };
  // the five, at their own heights: from the front, side on, from behind; then the bench
  for (const [label, yaw, from] of [['the five', Math.PI / 2, 0], ['side on', 0, 0], ['from behind', -2.2, 0], ['the bench', Math.PI / 2, 5], ['the bench, side on', 0.5, 5]]) { const s = page(label); for (let i = 0; i < 5; i++) put(s, squad[from + i], 'stand', {}, 18 + i * 31, yaw, 12.5, from > 0); }
  // the moves: four moments of each to a page, by a guard, a wing and a big in turn
  const strip = (label, name, us, who, yaw, o = {}) => { const s = page(label); us.forEach((u, i) => put(s, squad[who], name, { ...o, u, sec: o.sec != null ? o.sec + u : u * 0.45 }, 22 + i * 38, yaw, 10.5, i % 2 === 1)); };
  strip('jump shot 1', 'shot', [0, 0.14, 0.24, 0.3], 1, 0.35); strip('jump shot 2', 'shot', [0.36, 0.48, 0.6, 0.8], 1, 0.35); strip('jump shot, front', 'shot', [0.14, 0.3, 0.36, 0.48], 6, 1.3);
  strip('free throw', 'ft', [0.1, 0.3, 0.36, 0.5], 4, 0.2);
  strip('layup 1', 'layup', [0.1, 0.3, 0.42, 0.5], 0, 0.3, { v: 15 }); strip('layup 2', 'layup', [0.56, 0.62, 0.74, 0.92], 0, 0.3, { v: 15 });
  strip('dunk', 'dunk', [0.42, 0.56, 0.66, 0.8], 2, 0.3, { v: 15, top: 2.6 });
  // (the animation pass: every dunk, the other jumpers, the break)
  for (const st of ['two', 'tomahawk', 'power', 'reverse', 'spin', 'long', 'alley']) strip(`dunk: ${st}`, 'dunk', [0.42, 0.56, 0.66, 0.8], 2, 0.3, { v: 15, top: 2.6, style: st });
  for (const st of ['pull', 'fade', 'turn', 'hook']) strip(`shot: ${st}`, 'shot', [0.05, 0.2, 0.31, 0.48], 3, 0.35, { style: st });
  strip('fast break', 'push', [0, 0.12, 0.24, 0.36], 0, 0.3, { v: 20, sec: 0 });
  strip('run', 'run', [0, 0.12, 0.24, 0.36], 2, 0.2, { v: 19, sec: 0 }); strip('jog', 'run', [0, 0.2, 0.4, 0.6], 4, 0.2, { v: 7, sec: 0 });
  strip('dribble', 'dribble', [0, 0.12, 0.24, 0.36], 0, 0.4, { v: 14, sec: 0 }); strip('dribble, stood', 'dribble', [0, 0.1, 0.2, 0.3], 0, 1.1, { v: 0, sec: 0 });
  strip('protect', 'protect', [0, 0.1, 0.2, 0.3], 5, 0.3, { sec: 0 }); strip('protect, front', 'protect', [0, 0.1, 0.2, 0.3], 0, Math.PI / 2, { sec: 0 });
  strip('juke', 'juke', [0.1, 0.4, 0.6, 0.8], 1, Math.PI / 2, { sec: 0 });
  strip('defence: slide', 'slide', [0, 0.15, 0.3, 0.45], 3, Math.PI / 2, { v: 4, sec: 0 }); strip('defence: slide, side', 'slide', [0, 0.15, 0.3, 0.45], 1, 0.3, { v: 4, sec: 0 });
  strip('pass', 'pass', [0, 0.14, 0.3, 0.7], 0, 0.25); strip('thrown in', 'over', [0, 0.1, 0.2, 0.4], 2, 0.25);
  strip('rebound', 'rebound', [0.2, 0.46, 0.6, 0.9], 4, 0.6);
  let s = page('stills 1'); ['triple', 'reach', 'hand', 'wall'].forEach((k, i) => put(s, squad[i], k, {}, 22 + i * 38, 0.4, 10.5, i % 2 === 1));
  s = page('stills 2'); ['screen', 'box', 'down', 'catch'].forEach((k, i) => put(s, squad[(i + 2) % 5], k, {}, 22 + i * 38, 0.4, 10.5, i % 2 === 1));
  s = page('stills 3'); ['ready', 'knees', 'call', 'stumble'].forEach((k, i) => put(s, squad[(i + 1) % 5], k, {}, 22 + i * 38, 0.9, 10.5, i % 2 === 1));
  strip('crossover', 'juke', [0.2, 0.4, 0.55, 0.8], 0, Math.PI / 2, { sec: 0 }); strip('bounce pass', 'bounce', [0, 0.14, 0.3, 0.7], 5, 0.25);
  // off the court: the bench, a change, the coach, the referee's signals (in the body of someone not in kit)
  const suit = bodyOfSuit(), stills = (label, names, who, yaw, plain) => { const s2 = page(label); names.forEach((k, i) => put(s2, plain ? suit : squad[(who + i) % 10], k, { sec: i }, 22 + i * 38, yaw, 10.5, i % 2 === 1, plain)); };
  strip('defence: on the ball', 'guard', [0, 0.2, 0.4, 0.6], 0, Math.PI / 2, { sec: 0 }); strip('defence: giving ground', 'retreat', [0, 0.1, 0.2, 0.3], 2, 0.4, { v: 6, sec: 0 }); stills('defence: closing out; a clap, a fist', ['close', 'close', 'clap', 'fist'], 3, 0.6);
  stills('the bench', ['sit', 'towel', 'drink', 'leanin'], 5, 0.7); stills('a change, a cheer', ['kneel', 'slap', 'cheer', 'box'], 5, 0.5);
  stills('the coach', ['point', 'wide', 'head', 'knees'], 0, 1, true); stills('signals 1', ['sigTwo', 'sigThree', 'sigFoul', 'sigCharge'], 0, 1.2, true); stills('signals 2', ['sigBlock', 'sigTime', 'sigClock', 'sigEight'], 0, 1.2, true);
  return out;
}
const bodyOfSuit = () => ({ name: 'referee', num: 0, ft: 6.2, pos: 'SF', animal: 'owl' });
