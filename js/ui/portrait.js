// A player's portrait (docs/BROADCAST-POLISH.md, A-10): the one head shot every graphic uses for a player, whatever
// sport and wherever it is shown (the player of the game, the pregame's key players and their warm-up box, the
// introductions' cards, the big screens either side of the desk). Not a drawing: the player themselves, as the game
// draws them (ui/athlete.js's body in their sport's build, their side's kit and pattern, their own animal's head in the
// round from ui/heads3d.js, the twelve), stood, seen from the chest up, three-quarters on, lit as the studio lights them.
// So a player looks the same on every card as on the field. Drawn into a box of its own (clipped to it) on any screen.
import { screen, W, E, S, K, H, M, HEAD, textWidth } from './pix.js';
import { athlete, rig, BUILDS } from './athlete.js';
import { head3, HEADS3, roundHeight } from './heads3d.js';
import { roundSize } from './channels/packing.js';

// how a side's kit dresses a player, by sport: light or dark shirts; DribbleHoops' singlets; Prize Packing's singlet in
// the corner's tone
const LOOKS = {
  light: { skin: H, sleeve: W, suit: W, thigh: K, legs: W, shoes: K },
  dark: { skin: H, sleeve: K, suit: K, thigh: W, legs: K, shoes: K },
};
const HOOPS = { light: { skin: H, sleeve: H, suit: W, thigh: W, legs: W, shoes: K, bare: true }, dark: { skin: H, sleeve: H, suit: K, thigh: K, legs: W, shoes: W, bare: true } };
const ACCENT = { light: E, dark: M };
const BUILD_OF = { globall: 'globall', kickball: 'kickball', dribblehoops: 'hoops', gridiron: 'gridiron', packing: 'packing' };
// a figure stood easy (the pose's own units, side on: head, neck, hip, the arms, the legs), the arms a little away
const STAND = [[0, -19], [0, -16], [0, -9], [-1, -12], [-2, -9], [1, -12], [2, -9], [1, -5], [1, 0], [-1, -5], [-1, 0]];
const STAND_SK = new Map();
const skOf = (build) => { if (!STAND_SK.has(build)) STAND_SK.set(build, rig(STAND, 'side', BUILDS[build] || BUILDS.globall)); return STAND_SK.get(build); };
const BOX = new Map();
// how far the top of an animal's round head is over the top of its neck (heads3d's own units)
const TOPS = new Map();
const topOf = (animal) => { if (!TOPS.has(animal)) { let hi = -Infinity; for (const pt of HEADS3[animal] || HEADS3.owl) { const pts = pt[0][0] === 's' ? [[pt[1], pt[2]]] : [[pt[1], pt[3]], [pt[2], pt[4]]]; for (const [c, r] of pts) hi = Math.max(hi, c[1] + r); } TOPS.set(animal, hi); } return TOPS.get(animal); };
const boxOf = (w, h) => { const k = `${w}x${h}`; if (!BOX.has(k)) BOX.set(k, screen(w, h)); return BOX.get(k); };

// The look and kit a player is drawn in: p: { animal, kit: { shirt, pattern }, sport }
export function portraitLook(p) {
  const dark = p.kit?.shirt === 'dark' ? 'dark' : 'light', hoops = p.sport === 'dribblehoops';
  return { look: (hoops ? HOOPS : LOOKS)[dark], pat: p.kit?.pattern || 'plain', accent: ACCENT[dark], dark: dark === 'dark' };
}
// p: { animal, num, kit, sport, name }; the box: x, y, w wide, h high; sec: the moment (a breath, a glance); o: { bg:
// the tone behind (a studio's backdrop, by default its bands of light), turn: which way they are turned (1 to the right
// of the picture, −1 to the left), plain: no number on the shirt }
export function portrait(scr, x, y, w, h, p, sec = 0, o = {}) {
  const box = boxOf(w, h), { look, pat, accent, dark } = portraitLook(p), build = BUILD_OF[p.sport] || 'globall', B = BUILDS[build];
  // (behind them: the studio's backdrop, dark with a band of light across it, out of focus)
  box.fill(o.bg ?? S); if (o.bg == null) { for (let yy = 0; yy < h; yy += 5) box.rect(0, yy, w, 2, M); box.tone(0, Math.round(h * 0.15), w, Math.max(2, Math.round(h * 0.1)), -1); }
  // (the size: the head and the shoulders fill the box, the chest down to its bottom edge, the same in any box; a tall
  // head, the emu's neck or the yak's horns, brought down a little so all of it is in, its top just under the box's)
  const animal = p.animal || 'owl', hs = roundSize(animal), headU = roundHeight(animal) * hs, sk = skOf(build), dir = o.turn ?? 1;
  const z = Math.min(h / 10.5, (h * 0.56) / headU), breath = Math.sin(sec * 2.1) * 0.12, glance = Math.sin(sec * 0.7 + (p.num ?? 0)) * 0.35;
  const at = { sk, build: B, x: Math.round(w / 2 - dir * z * 0.3), y: 0, z, dir, yaw: 0.95, plane: 'side', pat, accent, head3: head3(animal, { turn: glance * 0.6 - 0.2, nod: 0.05, size: hs }) };
  const hy = athlete(box, null, look, { ...at, dry: true })[HEAD][1], top = hy - (topOf(animal) - 1.9) * hs * z; // (where the head's top comes, stood on row 0)
  athlete(box, null, look, { ...at, y: Math.round(h * 0.05 - top + breath * z) });
  // (the number on the chest, in the shirt's own contrast)
  if (p.num != null && !o.plain) { const n = String(p.num), sc = h >= 56 ? 2 : 1, nw = textWidth(n, sc); box.text(n, Math.round(w / 2 - nw / 2 + dir * z * 0.6), h - 5 * sc - Math.max(1, Math.round(h * 0.06)), dark ? W : K, sc); }
  for (let yy = 0; yy < h; yy++) { const sy = y + yy; if (sy < 0 || sy >= scr.h) continue; for (let xx = 0; xx < w; xx++) { const sx = x + xx; if (sx >= 0 && sx < scr.w) scr.px[sy * scr.w + sx] = box.px[yy * w + xx]; } }
}
// the portrait framed: a line round the box (the graphics' white rule), the portrait inside it
export function framedPortrait(scr, x, y, w, h, p, sec = 0, o = {}) { scr.rect(x - 1, y - 1, w + 2, h + 2, o.rule ?? W); portrait(scr, x, y, w, h, p, sec, o); }
