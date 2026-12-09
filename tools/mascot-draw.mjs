// The mascots drawn for this game (GT-6f, Kickball's): the views no icon set has (a head face on, id.front; a head side
// on, id.side; a whole body), built from plain shapes in a 512 box and written as outlines into js/content/logoart.js
// (each key replaced, or added at the end; everything else there is left as it is). Each drawing is a list of parts,
// [kind, shape…]: f the animal, d its light detail, o the animal's colour again over the detail (a nose on a muzzle),
// x cut out (an eye). A shape: C(x, y, r) a circle, E(x, y, rx, ry, turn°) an oval, P([[x, y] …]) a polygon,
// D('path') any outline, R(x, y, w, h, round) a box; S(shape) the shape and its mirror across the middle (a face's
// two eyes); fan(…) spikes round a centre (quills, a mane, a comb).
//   node tools/mascot-draw.mjs            → writes its drawings into js/content/logoart.js
import { readFileSync, writeFileSync } from 'node:fs';
import { parsePath } from '../js/content/vector.js';

const ring = (cx, cy, rx, ry, deg = 0, n = 40) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + x * c - y * s, cy + x * s + y * c]; }); };
const C = (x, y, r) => [ring(x, y, r, r, 0, Math.max(16, Math.min(48, Math.round(r / 2))))];
const E = (x, y, rx, ry, deg = 0) => [ring(x, y, rx, ry, deg, Math.max(16, Math.min(48, Math.round(Math.max(rx, ry) / 2))))];
const P = (pts) => [pts];
const D = (d) => parsePath(d, 10);
const R = (x, y, w, h, r = 0) => (r ? D(`M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`) : [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]]);
const mirror = (polys) => polys.map((p) => p.map(([x, y]) => [512 - x, y]));
const S = (polys) => [...polys, ...mirror(polys)];
const T = (polys, dx, dy) => polys.map((p) => p.map(([x, y]) => [x + dx, y + dy]));
// spikes round (cx, cy) from angle a0 to a1 (degrees, 0 = right, 90 = down): n of them, each from r0 out to r1, w wide
// at its foot (in degrees)
const fan = (cx, cy, a0, a1, n, r0, r1, w, wob = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * (n > 1 ? i / (n - 1) : 0.5)), L = r1 * (1 - wob * (i % 2)), rad = (q) => (q * Math.PI) / 180, at = (q, r) => [cx + r * Math.cos(rad(q)), cy + r * Math.sin(rad(q))];
  return [at(a - w / 2, r0), at(a, L), at(a + w / 2, r0), at(a, r0 * 0.6)]; });
// a shaggy edge: n round tufts on an oval (cx, cy, rx, ry) from angle a0 to a1, each r big
const tufts = (cx, cy, rx, ry, a0, a1, n, r) => Array.from({ length: n }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / Math.max(1, n - 1)) * Math.PI) / 180; return C(cx + rx * Math.cos(a), cy + ry * Math.sin(a), r)[0]; });
// a wing's long feathers: n of them from (cx, cy) out at angles a0 … a1, the first L long and each after a little
// shorter, each w thick
const feathers = (cx, cy, a0, a1, n, L, w) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1), l = L * (1 - 0.12 * i), r = (a * Math.PI) / 180; return E(cx + (Math.cos(r) * l) / 2, cy + (Math.sin(r) * l) / 2, l / 2, w, a)[0]; });
// a band along a path of points (a tail, a stalk, a cut line): w wide
const band = (pts, w) => { const L = [], Rr = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(pts.length - 1, i + 1)], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * (w / 2), ny = (dx / l) * (w / 2); L.push([pts[i][0] + nx, pts[i][1] + ny]); Rr.push([pts[i][0] - nx, pts[i][1] - ny]); } return [[...L, ...Rr.reverse()]]; };
// points along a quadratic or cubic curve
const curve = (...p) => Array.from({ length: 17 }, (_, i) => { const t = i / 16; if (p.length === 3) { const u = 1 - t; return [u * u * p[0][0] + 2 * u * t * p[1][0] + t * t * p[2][0], u * u * p[0][1] + 2 * u * t * p[1][1] + t * t * p[2][1]]; } const u = 1 - t; return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); });

// ---- the drawings ----
const ART = {
  // a head face on: the long snout down the middle, the small round ears, the eyes either side of the snout's root
  'anteater.front': [
    ['f', E(256, 175, 128, 98), S(C(146, 98, 38)), D('M190 200C204 300 236 410 238 466L274 466C276 410 308 300 322 200Z'), C(256, 466, 20)],
    ['d', S(C(146, 98, 18))],
    ['x', S(E(198, 178, 13, 16)), E(256, 476, 9, 6), band(curve([214, 232], [256, 256], [298, 232]), 8)],
  ],
  // the round face, the small ears, the muzzle, the nose on it and the two front teeth below
  'beaver.front': [
    ['f', E(256, 245, 152, 146), S(C(136, 118, 42)), S(P([[110, 300], [76, 330], [118, 334]]))],
    ['d', S(C(136, 118, 21)), E(256, 330, 104, 64), R(222, 376, 68, 70, 10)],
    ['o', E(256, 302, 34, 24), band(curve([256, 318], [256, 340], [256, 352]), 7)],
    ['x', S(E(194, 222, 16, 19)), R(252, 380, 8, 66)],
  ],
  // the bushy tail curled up behind, the round head, the small tufted ears, the puffed cheeks, the light muzzle, the teeth
  'squirrel.front': [
    ['f', band(curve([330, 420], [470, 420], [500, 200], [420, 60]), 92), C(400, 60, 62), E(236, 290, 118, 122), S(C(150, 340, 66)).slice(0, 1), C(322, 340, 66), E(170, 168, 30, 44, -18), E(302, 168, 30, 44, 18), P([[160, 130], [150, 70], [176, 124]]), P([[312, 130], [322, 70], [296, 124]])],
    ['x', band(curve([344, 380], [440, 360], [450, 220], [400, 120]), 10)],
    ['d', E(170, 172, 14, 24, -18), E(302, 172, 14, 24, 18), E(236, 368, 78, 58), R(220, 392, 32, 38, 6)],
    ['o', P([[214, 324], [258, 324], [236, 350]]), R(234, 392, 4, 38)],
    ['x', E(186, 262, 16, 20), E(286, 262, 16, 20)],
  ],
  // the short thick spines round the top, the light face coming to a point, the dark nose and eyes on it
  'hedgehog.front': [
    ['f', fan(256, 300, 168, 372, 27, 150, 238, 16, 0.12), C(256, 290, 168), S(C(160, 214, 28))],
    ['d', D('M256 168C350 168 384 250 360 316C344 360 300 396 256 448C212 396 168 360 152 316C128 250 162 168 256 168Z')],
    ['o', C(256, 440, 24), S(C(212, 296, 15))],
    ['x', S(C(216, 290, 5))],
  ],
  // the long quills fanned up behind, the dark face, the light muzzle and the blunt nose
  'porcupine.front': [
    ['f', fan(256, 330, 176, 364, 21, 100, 250, 9, 0.2), E(256, 330, 136, 124), S(C(150, 250, 28))],
    ['d', E(256, 382, 72, 52), ...fan(256, 330, 176, 364, 21, 200, 250, 4, 0.2).map((q) => [q])],
    ['o', E(256, 356, 30, 20)],
    ['x', S(C(200, 300, 15)), band(curve([222, 400], [256, 414], [290, 400]), 6)],
  ],
  // the shaggy round head, the light face, the dark bands through the eyes, the smile
  'sloth.front': [
    ['f', E(256, 262, 170, 152), tufts(256, 262, 160, 142, 160, 380, 15, 26)],
    ['d', E(256, 282, 128, 108)],
    ['o', S(E(192, 262, 60, 24, 22)), E(256, 316, 28, 19), band(curve([214, 346], [256, 372], [298, 346]), 8)],
    ['x', S(C(186, 258, 10))],
  ],
  // the armoured head, the big ears, the long snout
  'armadillo.front': [
    ['f', D('M146 120Q256 76 366 120L334 330Q256 382 178 330Z'), S(E(132, 108, 40, 78, -28)), D('M218 330L294 330L278 458Q256 478 234 458Z')],
    ['d', S(E(132, 112, 18, 46, -28))],
    ['x', band(curve([160, 168], [256, 140], [352, 168]), 9), band(curve([168, 216], [256, 192], [344, 216]), 9), band(curve([176, 262], [256, 240], [336, 262]), 9), S(C(204, 306, 12)), E(256, 462, 10, 6)],
  ],
  // the round dark head, the light eye-patches, the great bill coming straight out, its dark tip
  'toucan.front': [
    ['f', C(256, 196, 132), R(198, 280, 116, 60, 20)],
    ['d', S(E(182, 196, 54, 66)), D('M176 236Q256 206 336 236Q326 420 256 494Q186 420 176 236Z')],
    ['o', D('M218 422Q256 440 294 422Q280 466 256 494Q232 466 218 422Z'), R(252, 244, 8, 172, 4), S(C(184, 192, 17))],
    ['x', S(C(190, 186, 5))],
  ],
  // face on: the round head on its small shoulders, the wing tips up behind, the bright throat, the needle bill
  'hummingbird.front': [
    ['f', S(feathers(222, 268, 204, 246, 5, 230, 26)), C(256, 200, 84), D('M196 250Q256 226 316 250Q326 380 256 446Q186 380 196 250Z'), P([[236, 430], [216, 500], [256, 470], [296, 500], [276, 430]])],
    ['d', D('M190 254Q256 230 322 254Q312 318 256 336Q200 318 190 254Z')],
    ['o', P([[246, 214], [266, 214], [258, 504], [254, 504]])],
    ['x', S(C(220, 190, 13)), S(C(223, 187, 4))],
  ],
  // the round head, the wide flat bill, the white collar
  'duck.front': [
    ['f', C(256, 206, 142), R(192, 320, 128, 150, 30)],
    ['d', E(256, 334, 108, 50), D('M214 250Q256 232 298 250L304 326L208 326Z'), R(192, 412, 128, 18)],
    ['o', S(E(236, 298, 7, 13)), band(curve([166, 344], [256, 370], [346, 344]), 7)],
    ['x', S(C(186, 186, 17))],
  ],
  // the small head on its long neck, the bill bent down and dark at its end
  'flamingo.front': [
    ['f', C(256, 170, 96), D('M222 240Q206 390 240 500L292 500Q270 390 290 240Z')],
    ['d', D('M206 180Q256 154 306 180Q324 270 290 330Q272 360 256 380Q240 360 222 330Q188 270 206 180Z')],
    ['o', D('M214 276Q256 296 298 276Q290 320 276 346Q264 370 256 380Q248 370 236 346Q222 320 214 276Z')],
    ['x', S(C(196, 150, 13)), band(curve([210, 276], [256, 296], [302, 276]), 5)],
  ],
  // the tall comb, the round head, the beak and the wattle, the hackles round the neck
  'rooster.front': [
    ['f', E(256, 244, 106, 118), fan(256, 250, 58, 122, 9, 90, 250, 16, 0.14), S(D('M160 280Q120 380 150 470Q176 390 200 330Z'))],
    ['d', P([[190, 160], [192, 64], [222, 116], [238, 38], [262, 104], [286, 44], [300, 116], [326, 76], [322, 160]]), P([[222, 256], [290, 256], [256, 322]]), S(E(240, 352, 20, 38))],
    ['x', S(C(206, 224, 16)), band([[256, 256], [256, 300]], 4), S(band(curve([214, 380], [226, 430], [240, 470]), 6))],
  ],
  // the dome of the shell behind, the head out from under it, the front legs
  'tortoise.front': [
    ['f', D('M56 340Q58 96 256 84Q454 96 456 340Z'), R(36, 316, 440, 46, 22), S(E(124, 420, 48, 64))],
    ['x', band(curve([150, 300], [140, 220], [196, 150]), 9), band(curve([362, 300], [372, 220], [316, 150]), 9), band([[196, 150], [256, 128], [316, 150]], 9), band([[196, 222], [256, 204], [316, 222]], 9), band([[256, 128], [256, 204]], 9), S(band([[128, 410], [128, 470]], 6))],
    ['d', E(256, 340, 84, 92), R(206, 340, 100, 130, 30)],
    ['o', S(C(224, 318, 13)), band(curve([222, 372], [256, 360], [290, 372]), 7)],
  ],
  // the shell behind with its spiral, the soft head below, the eyes up on their stalks
  'snail.front': [
    ['f', C(256, 196, 172)],
    ['x', band(Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * Math.PI * 4.2, r = 18 + 128 * t; return [256 + r * Math.cos(a), 196 + r * Math.sin(a)]; }), 18)],
    ['d', E(256, 398, 124, 92), S(band(curve([222, 340], [204, 260], [178, 176]), 22)), S(C(176, 170, 28))],
    ['o', S(C(176, 168, 13)), band(curve([216, 418], [256, 440], [296, 418]), 8)],
  ],
  // the rounded head coming on, the short beak, the fins out to the sides, the light jaw
  'dolphin.front': [
    ['f', D('M256 56Q404 66 412 250Q412 392 256 424Q100 392 100 250Q108 66 256 56Z'), S(D('M140 320Q54 372 26 456Q112 432 180 368Z'))],
    ['d', E(256, 352, 98, 62)],
    ['o', band(curve([196, 350], [256, 384], [316, 350]), 8)],
    ['x', S(E(150, 246, 13, 10)), C(256, 108, 11)],
  ],
  // the shaggy dome, the small hairy ears, the trunk, the tusks curling out and up
  'mammoth.front': [
    ['f', D('M110 250Q100 70 256 54Q412 70 402 250Q392 330 300 330L212 330Q120 330 110 250Z'), fan(256, 150, 205, 335, 9, 96, 140, 16), S(E(104, 236, 62, 92, 12)), D('M222 270Q214 400 236 470Q256 504 276 470Q298 400 290 270Z')],
    ['d', S(D('M218 328Q118 384 132 486Q150 420 238 364Z'))],
    ['x', S(C(204, 236, 11)), band([[226, 120], [230, 160]], 6), band([[256, 112], [256, 156]], 6), band([[286, 120], [282, 160]], 6), S(band(curve([96, 190], [92, 236], [110, 292]), 6))],
  ],
  // the dark cap and back of the head, the light face, the small beak, the dark eyes
  'penguin.front': [
    ['f', C(256, 196, 132), E(256, 360, 128, 150), S(D('M146 300Q70 360 64 450Q112 420 150 380Z'))],
    ['d', S(C(222, 236, 58)), D('M168 254Q256 330 344 254Q376 380 256 500Q136 380 168 254Z')],
    ['o', D('M228 262L284 262L256 304Z'), S(C(222, 214, 13))],
    ['x', S(C(225, 210, 4))],
  ],
  // the lion whole, side on, walking: the mane round the head, the snout out in front, the tail with its tuft
  'lion': [
    ['f', fan(150, 216, 0, 360, 22, 92, 128, 18, 0.15), C(150, 216, 100), E(66, 240, 56, 42), E(300, 276, 150, 74), R(96, 300, 44, 154, 18), R(150, 300, 44, 150, 18), R(368, 290, 44, 160, 18), R(418, 280, 44, 166, 18),
      band(curve([440, 250], [500, 260], [490, 160], [452, 128]), 16), E(448, 124, 26, 34, -30), C(176, 134, 24)],
    ['x', band(curve([118, 124], [196, 152], [196, 280], [126, 318]), 10), C(86, 214, 9), band(curve([20, 258], [50, 270], [80, 260]), 6), band([[140, 300], [140, 452]], 8), band([[412, 300], [412, 452]], 8)],
  ],
  // the panda whole, side on, walking: dark legs and shoulders, the light body and head, the dark ears and eye patch
  'panda': [
    ['f', E(290, 262, 176, 106), C(110, 216, 84), C(78, 140, 28), C(150, 140, 28), R(120, 300, 70, 150, 26), R(200, 300, 66, 140, 26), R(348, 300, 66, 140, 26), R(420, 290, 70, 154, 26), E(36, 240, 30, 24)],
    ['d', C(110, 214, 74), E(34, 238, 22, 18), E(334, 240, 130, 82), C(462, 214, 22)],
    ['o', E(90, 204, 26, 19, -30), C(20, 234, 10)],
    ['x', C(94, 200, 7), band([[200, 320], [200, 444]], 8), band([[420, 310], [420, 444]], 8)],
  ],
  // the beaver's head side on: the round head, the blunt snout, the small ear, the teeth
  'beaver.side': [
    ['f', E(240, 262, 176, 150), E(392, 302, 86, 76), C(176, 140, 36)],
    ['d', C(176, 140, 17), E(404, 330, 58, 44), R(372, 360, 44, 66, 8)],
    ['o', E(452, 300, 22, 18)],
    ['x', C(306, 226, 16), band(curve([220, 330], [270, 360], [326, 340]), 7), R(392, 362, 5, 64)],
  ],
  // the tortoise's head side on: out from under the shell's rim on its neck, the hooked beak
  'tortoise.side': [
    ['f', D('M0 60Q150 60 204 250Q216 300 200 350L0 350Z'), R(0, 340, 240, 52, 24), band(curve([180, 380], [250, 370], [300, 300]), 96), E(360, 244, 126, 92), D('M440 220Q500 250 486 296L440 300Z')],
    ['x', band(curve([0, 340], [120, 340], [236, 340]), 10), band(curve([110, 70], [140, 200], [120, 340]), 10), band(curve([0, 200], [80, 190], [180, 200]), 10), C(392, 214, 16), band(curve([400, 290], [450, 300], [488, 296]), 6), band(curve([250, 330], [258, 360], [252, 400]), 6)],
  ],
  // the squirrel's head side on: the tail curled up behind, the tufted ear, the cheek, the muzzle and nose
  'squirrel.side': [
    ['f', band(curve([200, 440], [40, 430], [10, 180], [130, 60]), 96), C(150, 70, 60), E(290, 286, 140, 122), E(410, 312, 66, 58), P([[228, 190], [208, 52], [244, 90], [278, 176]])],
    ['x', band(curve([170, 380], [70, 360], [60, 200], [120, 120]), 10)],
    ['d', E(398, 334, 58, 42), P([[236, 176], [222, 96], [262, 168]])],
    ['o', C(460, 312, 16)],
    ['x', E(340, 256, 16, 19), band(curve([360, 366], [380, 376], [400, 370]), 6)],
  ],
  // the hedgehog's head side on: the spines behind, the light face to the long nose, the dark eye
  'hedgehog.side': [
    ['f', fan(210, 300, 130, 330, 21, 120, 230, 14, 0.12), C(210, 300, 150), D('M200 170Q340 170 400 250L484 330Q492 352 466 356L330 410Q200 420 160 330Z')],
    ['d', D('M240 196Q340 196 392 262L470 334Q476 346 462 348L330 392Q240 396 220 320Q216 250 240 196Z')],
    ['o', C(470, 336, 18), C(330, 262, 15), C(256, 200, 22)],
    ['x', C(334, 258, 5)],
  ],
  // the armadillo's head side on: the plated head and its bands, the tall ear, the long snout
  'armadillo.side': [
    ['f', D('M100 170Q290 130 370 220L480 318Q494 344 466 352L360 334Q240 392 120 350Q70 260 100 170Z'), E(170, 110, 40, 84, -18)],
    ['d', E(170, 116, 18, 54, -18)],
    ['x', band(curve([150, 176], [130, 260], [150, 348]), 10), band(curve([196, 166], [178, 260], [196, 368]), 10), C(316, 236, 13), E(472, 336, 7, 5)],
  ],
  // the porcupine's head side on: the quills fanned behind, light at their tips, the blunt snout, the nose
  'porcupine.side': [
    ['f', fan(220, 300, 140, 300, 15, 110, 270, 9, 0.18), E(300, 300, 150, 120), E(424, 324, 62, 56), C(262, 196, 26)],
    ['d', ...fan(220, 300, 140, 300, 15, 214, 270, 4, 0.18).map((q) => [q]), E(430, 338, 50, 38)],
    ['o', C(470, 318, 17)],
    ['x', C(360, 270, 14), band(curve([400, 372], [420, 380], [444, 374]), 6)],
  ],
  // the octopus side on: the great head leaning back, the eye, the arms curling under
  'octopus.side': [
    ['f', E(220, 190, 160, 138, -24), E(310, 316, 112, 86), band(curve([230, 360], [150, 440], [60, 420], [80, 360]), 44), band(curve([300, 380], [280, 470], [200, 500], [170, 450]), 44), band(curve([380, 360], [430, 450], [500, 440], [480, 380]), 44), band(curve([340, 380], [370, 480], [320, 510]), 40)],
    ['d', E(334, 300, 44, 34)],
    ['o', E(340, 300, 26, 10)],
    ['x', band(curve([150, 300], [220, 330], [300, 250]), 8), C(84, 390, 14), C(186, 452, 14), C(476, 400, 14)],
  ],
  // the snail side on: the shell and its spiral, the soft body up into the head, the eyes on their stalks
  'snail.side': [
    ['f', C(200, 230, 166)],
    ['x', band(Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * Math.PI * 4.2, r = 16 + 124 * t; return [200 + r * Math.cos(a), 230 + r * Math.sin(a)]; }), 18)],
    ['d', D('M30 430L400 430Q470 430 460 350L440 250Q420 210 390 240L370 330Q340 390 40 392Z'), band(curve([420, 250], [416, 160], [380, 90]), 22), band(curve([440, 262], [470, 180], [470, 110]), 22), C(378, 86, 26), C(470, 104, 26)],
    ['o', C(384, 84, 12), C(476, 102, 12)],
    ['x', band(curve([400, 330], [430, 340], [452, 326]), 6)],
  ],
  // the penguin's head side on: the dark cap, the light cheek and throat, the long beak, the eye
  'penguin.side': [
    ['f', E(240, 250, 160, 150), R(120, 300, 220, 200, 40), D('M370 210L496 250Q500 262 488 266L372 290Z')],
    ['d', D('M250 250Q330 240 360 300Q350 400 270 500L180 500Q210 380 250 250Z')],
    ['o', C(316, 208, 16)],
    ['x', C(320, 204, 5), band([[380, 254], [470, 258]], 5)],
  ],
  // the Hi-Los' mark: the high card's arrow up and the low card's down, side by side
  'th.hilo': [
    ['f', P([[60, 230], [170, 60], [280, 230], [215, 230], [215, 470], [125, 470], [125, 230]]), P([[232, 282], [342, 452], [452, 282], [387, 282], [387, 42], [297, 42], [297, 282]])],
    ['x', band([[170, 330], [170, 430]], 16), band([[342, 70], [342, 170]], 16)],
  ],
  // the otter's head face on: the broad flat head, the small round ears, the light muzzle and whiskered cheeks, the nose
  'otter.front': [
    ['f', E(256, 236, 170, 140), S(C(110, 150, 30)), E(256, 380, 120, 90)],
    ['d', S(C(110, 150, 14)), S(E(208, 300, 66, 52)), E(256, 380, 70, 60)],
    ['o', E(256, 276, 34, 22), band(curve([256, 296], [256, 318], [240, 330]), 6), band(curve([256, 296], [256, 318], [272, 330]), 6)],
    ['x', S(C(186, 222, 17)), S(band(curve([140, 300], [180, 296], [200, 300]), 4)), S(band(curve([140, 322], [180, 316], [200, 314]), 4))],
  ],
  // the otter's head side on: the long low head, the small ear, the blunt whiskered muzzle, the neck going down
  'otter.side': [
    ['f', E(250, 250, 180, 120), E(400, 286, 84, 66), C(170, 150, 30), R(90, 260, 200, 230, 70)],
    ['d', C(170, 150, 13), E(406, 316, 64, 40), D('M200 330Q300 330 360 340L290 500L150 500Z')],
    ['o', E(470, 270, 22, 17)],
    ['x', C(320, 232, 15), band(curve([380, 312], [420, 300], [450, 304]), 4), band(curve([380, 328], [420, 322], [450, 330]), 4)],
  ],
  // the koala's head side on: the great round furry ear, the big nose, the eye
  'koala.side': [
    ['f', E(270, 290, 158, 146), C(346, 150, 92), tufts(346, 150, 92, 92, 190, 420, 11, 22), D('M120 196Q52 214 56 300Q64 384 150 376Q190 330 176 246Z')],
    ['d', C(340, 150, 52)],
    ['x', C(198, 252, 13), band(curve([120, 380], [170, 398], [220, 384]), 7)],
  ],
  // the sloth's head side on: the round head, the band through the eye, the snub nose
  'sloth.side': [
    ['f', E(270, 260, 168, 150), tufts(276, 260, 160, 142, 200, 470, 14, 26), E(110, 290, 46, 40)],
    ['d', D('M106 200Q170 140 260 170Q320 250 280 350Q190 400 110 350Q60 280 106 200Z')],
    ['o', E(196, 248, 76, 26, 10), E(86, 284, 26, 20)],
    ['x', C(170, 246, 10), band(curve([96, 326], [130, 346], [166, 336]), 7)],
  ],
};
// ---- written out: each part's outlines turned one way (so overlapping shapes join under nonzero), to whole units ----
const area = (p) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
const out = {};
for (const [id, parts] of Object.entries(ART)) {
  out[id] = { box: [512, 512], by: 'rp', parts: parts.map(([k, ...shapes]) => [shapes.flat().filter((p) => p.length >= 3).map((p) => (area(p) < 0 ? p.slice().reverse() : p)).map((p) => `M${p.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')}Z`).join(''), k]) };
}
const file = new URL('../js/content/logoart.js', import.meta.url); let src = readFileSync(file, 'utf8');
for (const [k, v] of Object.entries(out)) { const line = `  '${k}': ${JSON.stringify(v)},`, re = new RegExp(`\\n  '${k.replace('.', '\\.')}': \\{.*\\},\\n`);
  if (re.test(src)) src = src.replace(re, () => `\n${line}\n`); else { const end = src.lastIndexOf('\n};'); src = `${src.slice(0, end)}\n${line}${src.slice(end)}`; } }
writeFileSync(file, src);
console.log(Object.keys(out).length, 'drawings');
