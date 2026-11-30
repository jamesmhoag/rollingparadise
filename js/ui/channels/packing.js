// Prize Packing on the Sports Book's TV: draws a broadcast (sport/packing.js) at any moment, in four colours at
// 160 × 120. Layers back to front: the back crowd under the lights, the announcers' desk, the mat with the packers and
// the referee, the front of the platform, the front crowd, and the sportscast overlay along the bottom.
// Everything here is a function of the moment, so the same second always draws the same picture.
import { W, E, S, K, TV_W as SW, TV_H as SH, place, mix, snap, figure, HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF, textWidth } from '../pix.js';
import { frame } from '../../sport/packing.js';
import { t } from '../../text.js';
import { PIPS } from '../../dice.js';

const GROUND = 84, MID = 80, Z = 1.5; // where the packers stand, the mat's middle, and how big people are drawn
const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
// ---------- one figure's poses, facing right, feet at 0 ----------
const F = {
  up: pose('0,-19 0,-16 0,-9 1,-12 2,-9 -1,-12 -1,-9 1,-5 2,0 -1,-5 -1,0'),
  stance: pose('4,-15 2,-13 -1,-8 4,-11 7,-12 3,-9 6,-8 2,-4 3,0 -3,-4 -4,0'),
  shake: pose('0,-19 0,-16 0,-9 1,-12 2,-9 2,-12 5,-12 1,-5 2,0 -1,-5 -1,0'),
  sit: pose('0,-15 0,-12 0,-6 1,-9 3,-12 -1,-9 1,-7 4,-6 4,0 3,-6 3,0'),
  lunge: pose('7,-9 5,-8 0,-7 8,-8 11,-7 7,-6 10,-5 2,-3 4,0 -4,-2 -6,0'),
  sprawl: pose('5,-10 3,-9 -3,-5 5,-6 7,-4 4,-5 6,-3 -6,-2 -9,0 -5,-1 -9,-1'),
  stagger: pose('-1,-17 -1,-15 0,-9 -3,-13 -5,-14 2,-12 4,-14 2,-5 3,0 -2,-4 -3,0'),
  hunch: pose('4,-14 2,-13 -1,-9 3,-10 4,-7 1,-10 3,-8 0,-5 1,0 -2,-5 -2,0'),
  wrap: pose('2,-16 1,-14 -1,-8 3,-11 5,-9 2,-10 5,-8 0,-4 1,0 -3,-4 -3,0'),
  single: pose('5,-8 3,-8 -1,-7 5,-6 7,-5 4,-5 7,-3 1,-2 -2,0 -4,-3 -5,0'),
  hop: pose('1,-19 1,-16 0,-9 2,-14 3,-17 -2,-14 -4,-15 3,-6 6,-5 0,-5 0,0'),
  fha: pose('2,-17 1,-15 -1,-9 4,-13 5,-10 3,-12 5,-11 1,-4 2,0 -3,-4 -3,0'),
  fhd: pose('3,-12 1,-12 -3,-10 2,-9 4,-8 0,-9 2,-6 -3,-5 -3,0 -5,-5 -6,0'),
  dra: pose('1,-17 0,-14 -2,-8 2,-13 5,-12 2,-11 5,-11 0,-4 1,0 -4,-4 -5,0'),
  drd: pose('1,-16 0,-14 -1,-8 3,-13 5,-12 -2,-11 -3,-8 0,-4 0,0 -3,-4 -3,0'),
  supa: pose('-2,-15 -1,-13 0,-8 2,-12 4,-12 1,-11 4,-11 2,-4 1,0 -1,-4 -2,0'),
  lifted: pose('5,-17 4,-15 1,-11 6,-15 8,-17 5,-13 7,-12 4,-7 6,-5 2,-6 3,-3'),
  hla: pose('2,-14 1,-12 -1,-7 3,-10 5,-8 3,-9 5,-9 1,-3 3,0 -3,-3 -4,0'),
  hld: pose('3,-9 1,-9 -2,-6 2,-6 4,-5 0,-6 1,-3 0,0 -3,0 -1,0 -4,-1'),
  wra: pose('0,-17 0,-15 -1,-9 2,-12 4,-11 1,-12 4,-12 0,-4 1,0 -3,-4 -3,0'),
  wrd: pose('5,-8 3,-8 -1,-7 2,-8 -1,-10 4,-5 6,-1 0,0 -3,0 -1,0 -4,-1'),
  back: pose('-9,-2 -6,-2 1,-2 -4,-5 -2,-7 -7,-4 -9,-6 4,-6 7,-2 5,-5 8,-1'),
  backArm: pose('-9,-2 -6,-2 1,-2 -5,-7 -5,-11 -7,-4 -9,-6 4,-6 7,-2 5,-5 8,-1'),
  slama: pose('-5,-6 -3,-5 4,-5 -6,-4 -8,-2 -4,-3 -6,-1 7,-3 10,0 8,-2 11,-1'),
  sqa: pose('-10,-9 -9,-7 -6,-4 -9,-4 -9,-2 -8,-5 -8,-2 -3,-1 0,0 -4,0 -1,-1'),
  arma: pose('-1,-12 -2,-10 -3,-4 -3,-12 -5,-12 -3,-11 -5,-11 -7,-3 -10,0 0,-3 2,0'),
  // the holds and their end states
  tripA: pose('2,-16 1,-14 -1,-8 3,-11 5,-9 2,-10 5,-8 -1,-4 -2,0 3,-4 6,-1'),
  tripD: pose('6,-13 4,-12 0,-8 6,-9 8,-6 5,-8 8,-5 1,-4 0,0 -1,-5 -4,-3'),
  flat: pose('9,-2 6,-2 -1,-2 7,-4 10,-4 6,-1 9,0 -4,-1 -8,-1 -4,0 -8,0'),
  ride: pose('4,-11 3,-9 -1,-6 4,-6 6,-3 3,-5 6,-3 1,-1 -3,0 0,0 -4,0'),
  nelsonA: pose('1,-17 1,-15 -1,-9 3,-12 4,-16 2,-11 4,-15 0,-4 1,0 -3,-4 -3,0'),
  nelsonD: pose('5,-15 3,-14 0,-9 4,-17 6,-19 1,-17 2,-20 1,-5 2,0 -1,-5 -1,0'),
  nelsonAk: pose('1,-13 1,-11 -1,-6 3,-10 4,-12 2,-9 4,-12 1,0 -3,0 0,-1 -4,0'),
  nelsonDk: pose('5,-10 3,-10 0,-6 3,-13 5,-15 1,-13 2,-15 1,0 -3,0 0,0 -4,-1'),
  crankA: pose('-1,-14 -1,-12 -2,-6 1,-10 3,-11 1,-9 3,-10 1,0 -3,0 -1,-3 -1,0'),
  crankD: pose('7,-3 5,-4 0,-6 2,-7 -1,-9 6,-1 9,0 0,0 -4,0 -1,0 -5,-1'),
  liftLeg: pose('0,-19 0,-16 -1,-9 3,-15 5,-17 2,-14 5,-16 0,-5 1,0 -3,-4 -4,0'),
  hopHigh: pose('-3,-18 -2,-15 0,-9 -4,-13 -7,-12 1,-13 3,-15 4,-12 7,-16 0,-5 0,0'),
  legPress: pose('4,-11 3,-9 -1,-5 4,-7 7,-6 3,-6 6,-4 1,0 -3,0 0,0 -4,0'),
  backLegsUp: pose('-9,-2 -6,-2 1,-2 -4,-5 -2,-7 -7,-4 -9,-6 3,-8 1,-12 5,-7 4,-12'),
  fireA: pose('1,-13 0,-12 -2,-7 2,-15 4,-16 1,-14 -2,-15 1,-3 3,0 -3,-3 -5,0'),
  carried: pose('-9,-17 -6,-16 3,-15 -8,-14 -10,-11 -6,-13 -7,-10 7,-16 10,-13 6,-14 9,-11'),
  rackA: pose('0,-18 0,-16 0,-9 2,-18 4,-20 1,-18 -2,-20 1,-5 2,0 -2,-5 -3,0'),
  racked: pose('-9,-19 -6,-20 2,-22 -9,-17 -11,-14 -7,-17 -8,-13 7,-21 10,-18 6,-20 9,-16'),
  chest: pose('-4,-6 -2,-6 5,-5 -5,-4 -7,-2 -3,-4 -5,-2 8,-2 11,0 9,-1 12,0'),
  cradleA: pose('3,-12 2,-10 -2,-7 5,-11 7,-11 4,-6 7,-4 1,-3 3,0 -3,-3 -5,0'),
  fhdLeg: pose('3,-12 1,-12 -3,-10 2,-9 4,-8 0,-9 2,-6 -3,-5 -3,0 1,-6 3,-4'),
  fhaReach: pose('4,-15 3,-13 -1,-8 6,-12 10,-6 4,-11 5,-9 1,-4 2,0 -3,-4 -3,0'),
  curled: pose('-6,-3 -4,-3 2,-2 -2,-6 0,-8 -4,-5 -1,-7 -1,-8 -4,-10 0,-7 -3,-9'),
  cradleHold: pose('-2,-12 -2,-10 -5,-5 -1,-8 1,-7 -2,-7 0,-5 -3,0 -7,0 -4,0 -8,-1'),
  crankStand: pose('3,-14 2,-12 -1,-7 4,-8 6,-5 3,-7 5,-4 1,-4 2,0 -3,-3 -4,0'),
  allFours: pose('7,-8 5,-8 -2,-7 5,-5 5,0 4,-4 4,0 -2,0 -6,0 -1,0 -5,-1'),
  halfA: pose('3,-13 2,-11 -1,-6 5,-9 8,-10 4,-8 7,-7 1,0 -3,0 0,-1 -4,0'),
  halfMat: pose('-3,-9 -3,-7 1,-5 -5,-6 -7,-4 -4,-5 -6,-7 2,0 5,0 3,0 6,-1'),
  inverted: pose('1,-6 1,-9 1,-17 3,-8 4,-4 -1,-8 -2,-5 3,-21 4,-25 0,-21 -1,-25'),
  pressSide: pose('1,-10 0,-8 -2,-4 1,-5 3,-3 0,-5 2,-2 -1,0 -5,0 -2,0 -6,-1'),
  barA: pose('1,-17 0,-15 -1,-8 3,-12 6,-11 3,-10 6,-9 0,-4 1,0 -3,-4 -4,0'),
  barD: pose('3,-10 1,-11 -3,-10 -1,-9 1,-6 4,-11 7,-11 -3,-5 -2,0 -5,-5 -6,0'),
  wrapSide: pose('1,-17 1,-15 -1,-9 4,-12 6,-10 3,-13 6,-14 0,-4 1,0 -3,-4 -3,0'),
  twist: pose('4,-17 3,-15 1,-9 1,-15 -1,-16 4,-12 6,-11 2,-5 3,0 0,-5 0,0'),
  buckle: pose('5,-12 4,-11 1,-7 1,-13 -1,-14 5,-8 7,-6 3,-3 2,0 0,-2 -2,0'),
  wrapTight: pose('2,-15 2,-13 -1,-8 4,-10 6,-8 3,-12 5,-14 1,-3 2,0 -3,-3 -4,0'),
  sweepA: pose('-1,-17 -1,-15 -1,-9 2,-13 5,-12 1,-12 4,-12 -2,-5 -3,0 3,-5 7,-2'),
  toppling: pose('-6,-14 -4,-13 0,-7 1,-12 4,-13 -6,-11 -9,-12 2,-3 4,-1 -1,-4 1,-6'),
  toss: pose('5,-13 3,-12 -1,-9 5,-15 6,-18 4,-12 6,-14 1,-4 2,0 -3,-4 -3,0'),
  thrown: pose('8,-7 6,-9 0,-15 7,-10 9,-7 5,-11 8,-12 -4,-19 -7,-22 -3,-17 -7,-19'),
  kneel: pose('0,-13 0,-10 -1,-4 1,-7 2,-4 -1,-7 1,-4 2,-1 -2,0 3,0 -2,-1'),
  uparm: pose('0,-19 0,-16 0,-9 1,-12 2,-9 1,-19 1,-23 1,-5 2,0 -1,-5 -1,0'),
  // the referee
  watch: pose('1,-16 0,-14 -1,-8 2,-11 3,-8 1,-11 2,-8 1,-4 2,0 -2,-4 -2,0'),
  rest: pose('0,-19 0,-16 0,-9 -1,-12 -2,-10 -1,-12 -2,-10 1,-5 2,0 -1,-5 -1,0'),
  signal: pose('0,-19 0,-16 0,-9 1,-12 2,-9 1,-18 1,-23 1,-5 2,0 -1,-5 -1,0'),
  point: pose('0,-19 0,-16 0,-9 1,-12 2,-9 4,-14 8,-15 1,-5 2,0 -1,-5 -1,0'),
  wave: pose('0,-19 0,-16 0,-9 3,-12 6,-11 3,-13 6,-14 1,-5 2,0 -1,-5 -1,0'),
  kneelRef: pose('3,-9 2,-7 0,-3 4,-5 6,-2 3,-5 5,-1 2,0 -1,0 3,0 -2,-1'),
};
// ---------- the pair's poses: the attacker on the left facing right (mirrored when the attacker is the right packer) ----------
// a, d: [figure pose, x, facing]; front: who is drawn over the other; wig: each one's idle
const PAIRS = {
  center: { a: ['up', -9, 1], d: ['up', 9, -1], wig: ['walk', 'walk'] },
  shake: { a: ['shake', -5, 1], d: ['shake', 5, -1], wig: ['breathe', 'breathe'] },
  stance: { a: ['stance', -7, 1], d: ['stance', 7, -1], wig: ['fight', 'fight'] },
  lunge: { a: ['lunge', -6, 1], d: ['stance', 6, -1], wig: ['fight', 'fight'] },
  block: { a: ['lunge', -6, 1], d: ['sprawl', 3, -1], front: 'd', wig: ['grind', 'grind'] },
  escape: { a: ['stagger', -9, 1], d: ['up', 6, -1], wig: ['breathe', 'breathe'] },
  'grip:waist': { a: ['wrap', -3, 1], d: ['hunch', 1, 1], wig: ['grind', 'struggle'] },
  'grip:leg': { a: ['single', -6, 1], d: ['hop', 5, -1], wig: ['grind', 'hop'] },
  'grip:head': { a: ['fha', -4, 1], d: ['fhd', 4, -1], wig: ['grind', 'struggle'] },
  'grip:arm': { a: ['dra', -5, 1], d: ['drd', 4, -1], wig: ['grind', 'struggle'] },
  // the holds (T2), by the grip they come from, and their end states: the pin or the submission, fought to the last
  'hold:suplex': { a: ['supa', -3, 1], d: ['lifted', -1, 1], front: 'd', wig: ['grind', 'kick'] },
  'end:suplex': { a: ['slama', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'hold:armlock': { a: ['wra', -4, 1], d: ['wrd', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'end:armlock': { a: ['crankA', -4, 1], d: ['crankD', 3, 1], wig: ['grind', 'struggle'] },
  'hold:trip': { a: ['tripA', -3, 1], d: ['tripD', 1, 1], wig: ['grind', 'kick'] },
  'end:trip': { a: ['ride', -2, 1], d: ['flat', 0, 1], wig: ['press', 'struggle'] },
  'hold:nelson': { a: ['nelsonA', -3, 1], d: ['nelsonD', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'end:nelson': { a: ['nelsonAk', -3, 1], d: ['nelsonDk', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'hold:leglift': { a: ['liftLeg', -5, 1], d: ['hopHigh', 5, -1], wig: ['grind', 'hop'] },
  'end:leglift': { a: ['legPress', 8, -1], d: ['backLegsUp', -2, 1], wig: ['press', 'bridge'] },
  'hold:fireman': { a: ['fireA', 0, 1], d: ['carried', 0, 1], wig: ['grind', 'kick'] },
  'end:fireman': { a: ['rackA', 0, 1], d: ['racked', 0, 1], wig: ['grind', 'kick'] },
  'hold:legslam': { a: ['supa', -3, 1], d: ['lifted', 2, -1], front: 'd', wig: ['grind', 'kick'] },
  'end:legslam': { a: ['chest', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'hold:legcrank': { a: ['cradleA', -5, 1], d: ['fhdLeg', 4, -1], wig: ['grind', 'hop'] },
  'end:legcrank': { a: ['crankStand', -6, 1], d: ['curled', 2, 1], wig: ['grind', 'struggle'] },
  'hold:headlock': { a: ['hla', -3, 1], d: ['hld', 4, -1], wig: ['grind', 'struggle'] },
  'end:headlock': { a: ['sqa', 2, 1], d: ['back', 2, 1], wig: ['grind', 'bridge'] },
  'hold:halfnelson': { a: ['halfA', -3, 1], d: ['allFours', 1, 1], wig: ['grind', 'struggle'] },
  'end:halfnelson': { a: ['halfMat', 2, 1], d: ['backArm', 2, 1], wig: ['grind', 'bridge'] },
  'hold:cradle': { a: ['fhaReach', -4, 1], d: ['fhdLeg', 4, -1], wig: ['grind', 'struggle'] },
  'end:cradle': { a: ['cradleHold', 2, 1], d: ['curled', 2, 1], wig: ['grind', 'struggle'] },
  'hold:frontslam': { a: ['supa', -3, 1], d: ['inverted', 1, 1], front: 'd', wig: ['grind', 'kick'] },
  'end:frontslam': { a: ['pressSide', -6, 1], d: ['back', 1, 1], wig: ['press', 'bridge'] },
  'hold:armbar': { a: ['barA', -5, 1], d: ['barD', 5, -1], wig: ['grind', 'struggle'] },
  'end:armbar': { a: ['arma', 2, 1], d: ['backArm', 2, 1], wig: ['grind', 'bridge'] },
  'hold:armwrap': { a: ['wrapSide', -3, 1], d: ['twist', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'end:armwrap': { a: ['wrapTight', -3, 1], d: ['buckle', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'hold:dragsweep': { a: ['sweepA', -5, 1], d: ['toppling', 4, -1], wig: ['grind', 'kick'] },
  'end:dragsweep': { a: ['slama', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'hold:headthrow': { a: ['toss', -2, 1], d: ['thrown', 2, 1], front: 'd', wig: ['grind', 'kick'] },
  'end:headthrow': { a: ['sqa', 2, 1], d: ['back', 2, 1], wig: ['press', 'bridge'] },
  win: { a: ['uparm', -6, 1], d: ['kneel', 10, -1], wig: ['breathe', 'breathe'] },
  // by their chairs (each packer at their own side, whoever attacks)
  corner: { home: true, a: ['up', 26, 1], d: ['up', 134, -1], wig: ['shift', 'shift'] },
  sit: { home: true, a: ['sit', 12, 1], d: ['sit', 148, -1], wig: ['drink', 'drink'] },
};
// the takedowns go through a lunge, and the walk to the chairs stands up first
const VIA = { corner: 'corner' };
const LOOKS = [{ skin: W, suit: K, legs: W, hair: K, shoes: K }, { skin: W, suit: E, legs: W, hair: K, shoes: K }];
const REF_LOOK = { skin: W, suit: W, legs: K, hair: K, shoes: K };

// ---------- idles: nobody is ever still ----------
const wave = (t, f, ph) => Math.sin(t * f + ph);
const shift = (j, idx, dx, dy) => { for (const i of idx) { j[i][0] += dx; j[i][1] += dy; } };
const ALL = [HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF], TOP = [HEAD, NECK, EB, HB, EF, HF], HANDS = [HB, HF], LEGS = [KB, FB, KF, FF];
const WIG = {
  breathe: (j, t, ph) => shift(j, [HEAD, NECK], 0, Math.round(wave(t, 2.2, ph) * 0.6)),
  walk: (j, t, ph) => { const s = wave(t, 9, ph) > 0 ? 1 : -1; j[FB][0] += s * 2; j[FF][0] -= s * 2; j[KB][0] += s; j[KF][0] -= s; shift(j, TOP, 0, s > 0 ? 0 : -1); j[HB][0] -= s; j[HF][0] += s; },
  fight: (j, t, ph, hype) => { shift(j, ALL, wave(t, 1.3, ph) * 1.6, wave(t, 3.1, ph) * 0.5); j[HB][0] += wave(t, 6 + hype * 4, ph) * 1.4; j[HF][1] += wave(t, 5.3, ph + 1) * 1.3; j[HEAD][0] += wave(t, 2.5, ph) * 0.6; },
  grind: (j, t, ph) => { shift(j, ALL, wave(t, 4, ph) * 0.9, 0); shift(j, HANDS, wave(t, 7, ph) * 0.6, wave(t, 5, ph) * 0.6); },
  struggle: (j, t, ph, hype) => { shift(j, [HIP, KB, KF, FB, FF], wave(t, 5 + hype * 3, ph) * 1.2, 0); shift(j, [HEAD, NECK], wave(t, 3.7, ph) * 0.8, wave(t, 4.4, ph) * 0.7); shift(j, HANDS, 0, wave(t, 8, ph) * 1.2); },
  hop: (j, t, ph) => { shift(j, ALL, 0, -Math.abs(wave(t, 7, ph)) * 2.2); shift(j, HANDS, wave(t, 9, ph) * 1.5, 0); },
  kick: (j, t, ph) => { j[FB][1] += wave(t, 9, ph) * 2; j[FF][1] += wave(t, 9, ph + 2) * 2; j[KB][1] += wave(t, 9, ph) * 0.8; shift(j, HANDS, 0, wave(t, 6, ph) * 1.2); },
  bridge: (j, t, ph, hype) => { const lift = Math.abs(wave(t, 2.6 + hype * 2, ph)) * (1 + hype); shift(j, [HIP, KB, KF], 0, -lift); shift(j, [FB, FF], wave(t, 8, ph) * 1.5, 0); shift(j, HANDS, wave(t, 7, ph) * 1, wave(t, 5, ph + 1) * 1.5); },
  press: (j, t, ph) => { shift(j, ALL, wave(t, 3.3, ph) * 0.6, wave(t, 2.1, ph) * 0.6); shift(j, HANDS, 0, wave(t, 6, ph) * 0.7); },
  shift: (j, t, ph) => { shift(j, ALL, Math.round(wave(t, 0.9, ph) * 1), 0); shift(j, [EB, HB], wave(t, 1.7, ph) * 1.5, wave(t, 1.7, ph + 1) * 1.5); j[HEAD][1] += wave(t, 2, ph) * 0.5; },
  drink: (j, t, ph) => { const up = wave(t, 0.6, ph) > 0.4; j[HB][1] += up ? -2 : 3; j[HB][0] += up ? -1 : 1; j[HEAD][1] += up ? 0 : 0.5; shift(j, LEGS, wave(t, 3, ph) * 0.6, 0); },
  slap: (j, t) => { const s = wave(t, 12, 0) > 0; j[HF][1] += s ? -6 : 0; j[EF][1] += s ? -3 : 0; },
  sweep: (j, t, ph) => { j[HF][0] += wave(t, 6, ph) * 2; j[HF][1] += wave(t, 6, ph + 1.6) * 2; },
};
const idle = (j, kind, t, ph, hype) => { const out = j.map((p) => p.slice()); (WIG[kind] || WIG.breathe)(out, t, ph, hype); return out; };

// ---------- placing the pair ----------
// → [packer 0's joints, packer 1's], who is in front, and each one's idle, for pose `key` with `att` attacking at mat x `cx`
function placePair(key, att, cx) {
  const P = PAIRS[key] || PAIRS.stance, flip = P.home ? 1 : att === 0 ? 1 : -1, x0 = P.home ? 0 : MID + cx;
  const at = ([fig, x, dir]) => place(F[fig], P.home ? x : x0 + x * flip * Z, GROUND, dir * flip, Z);
  const A = at(P.a), Dj = at(P.d), [wa, wd] = P.wig;
  const byPacker = P.home ? [A, Dj] : att === 0 ? [A, Dj] : [Dj, A], wig = P.home ? [wa, wd] : att === 0 ? [wa, wd] : [wd, wa];
  const front = P.home ? 1 : (P.front === 'd') === (att === 0) ? 1 : 0;
  return { j: byPacker, front, wig };
}
// how far a beat has moved its pose along: low-res, in steps of an eighth of a second
const STEP = 8;
const stepped = (k, dur) => Math.min(1, Math.floor(k * dur * STEP) / Math.max(1, dur * STEP - 1));
function transit(b, k) {
  if (b.kind === 'walk' || b.kind === 'move') return stepped(k, b.dur);
  return stepped(Math.min(1, (k * b.dur) / 0.45), 0.45);
}
// the packers at this moment
function packers(b, k, sec) {
  const from = placePair(b.from, b.attFrom, b.cxFrom ?? b.cx), to = placePair(b.pose, b.att, b.cx);
  let j;
  const via = b.kind === 'move' && b.ex?.res === 'takedown' ? 'lunge' : b.kind === 'corner' ? VIA.corner : null;
  if (via && b.kind === 'corner') { // walk back to the chair (2.5s), then sit
    const v = placePair(via, b.att, b.cx), w = stepped(Math.min(1, (k * b.dur) / 2.5), 2.5), s = stepped(Math.max(0, Math.min(1, (k * b.dur - 2.5) / 0.6)), 0.6);
    j = [0, 1].map((i) => (w < 1 ? mix(from.j[i], v.j[i], w) : mix(v.j[i], to.j[i], s)));
    return { j, front: to.front, wig: w < 1 ? ['walk', 'walk'] : to.wig };
  }
  const tk = transit(b, k);
  if (via) { const v = placePair(via, b.att, b.cxFrom ?? b.cx); j = [0, 1].map((i) => (tk < 0.5 ? mix(from.j[i], v.j[i], tk * 2) : mix(v.j[i], to.j[i], tk * 2 - 1))); }
  else j = [0, 1].map((i) => mix(from.j[i], to.j[i], tk));
  const walking = b.kind === 'walk' && tk < 1;
  return { j, front: tk < 0.5 ? from.front : to.front, wig: walking ? ['walk', 'walk'] : tk < 1 ? ['breathe', 'breathe'] : to.wig };
}

// ---------- the referee ----------
const REF_POSE = { idle: 'rest', watch: 'watch', start: 'point', block: 'wave', takedown: 'point', danger: 'point', escape: 'signal', points: 'signal', down: 'kneelRef', pin: 'kneelRef', close: 'watch', stop: 'wave', raise: 'signal' };
const REF_WIG = { watch: 'fight', block: 'sweep', danger: 'sweep', pin: 'slap', down: 'breathe', close: 'fight', stop: 'sweep' };
function refAt(pk, att, cx, sig) {
  if (pk === 'corner' || pk === 'sit' || pk === 'center' || pk === 'shake') return [MID, GROUND - 8, 1];
  if (sig === 'down' || sig === 'pin') { const side = att === 0 ? 1 : -1; return [MID + cx - 27 * side, GROUND - 2, side]; }
  if (sig === 'raise') return [MID + cx + (att === 0 ? 1 : -1), GROUND - 1, att === 0 ? -1 : 1];
  const side = att === 0 ? 1 : -1, near = sig === 'close' || sig === 'stop', x = MID + cx + side * (near ? 24 : 34); return [x, GROUND - (near ? 4 : 7), -side];
}
function referee(scr, b, k, sec, hype) {
  const [x0, y0, d0] = refAt(b.from, b.attFrom, b.cxFrom ?? b.cx, b.ref), [x1, y1, d1] = refAt(b.pose, b.att, b.cx, b.ref);
  const m = stepped(Math.min(1, (k * b.dur) / 0.8), 0.8), x = x0 + (x1 - x0) * m + wave(sec, 0.7, 2) * 1.5, y = y0 + (y1 - y0) * m;
  // the start: an arm up, then swept down between them; a signal held up, then back to watching
  let sig = b.ref; if (sig === 'start') sig = k < 0.5 ? 'points' : 'start';
  if ((sig === 'takedown' || sig === 'escape' || sig === 'danger') && k > 0.85) sig = 'watch';
  const dir = m < 1 ? d0 : d1, j = idle(place(F[REF_POSE[sig] || 'watch'], Math.round(x), Math.round(y), dir, Z), REF_WIG[sig] || 'breathe', sec, 1.3, hype);
  // pointing at who scored: the attacker's side
  if (sig === 'takedown' || sig === 'danger' || sig === 'points' && b.w != null) { const toward = (b.w === 0) === (x > MID + b.cx) ? -1 : 1; if (toward !== dir) for (const i of [EF, HF]) j[i][0] = j[NECK][0] + (j[NECK][0] - j[i][0]); }
  const fj = snap(j); figure(scr, fj, REF_LOOK, Z);
  // fingers up for the points
  if ((sig === 'escape' || sig === 'points') && b.pts) for (let i = 0; i < Math.min(4, b.pts); i++) scr.set(fj[HF][0] - 1 + i, fj[HF][1] - 2 - (i % 2), W);
  scr.rect(fj[HF][0] - 1, fj[HF][1], 2, 1, E); // (the wristband)
}

// ---------- the room ----------
const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) ^ (x >>> 16)) >>> 0) / 4294967296; };
function room(scr, sec, hype) {
  scr.fill(K);
  // the lights along the roof, and their haze
  for (let i = 0; i < 8; i++) { const x = 10 + i * 20; scr.rect(x, 1, 5, 2, W); scr.rect(x + 1, 3, 3, 1, E); }
  // the back crowd: rows of heads and shoulders, swaying, up on their feet and cheering as it gets loud
  for (let row = 0; row < 3; row++) for (let i = 0; i < 28; i++) {
    const n = row * 40 + i, r = hash(n), x = (i * 6 + row * 3 + Math.floor(r * 3)) % 168 - 4, by = 14 + row * 8;
    const up = hype > 0.35 + r * 0.6, bob = Math.round(wave(sec, 2 + r * 3 + hype * 6, r * 9) * (0.5 + hype * 1.5)) - (up ? 1 : 0);
    scr.rect(x - 2, by + bob, 5, 6, r > 0.5 ? S : row === 2 ? E : S); scr.rect(x - 1, by - 3 + bob, 3, 3, r > 0.45 + row * 0.12 - hype * 0.3 ? E : W);
    if (up && wave(sec, 5 + r * 4, r * 7) > -0.3) { scr.rect(x - 3, by - 5 + bob, 1, 3, W); scr.rect(x + 3, by - 5 + bob, 1, 3, W); }
  }
  scr.rect(0, 36, SW, 2, S);
}
// the announcers' desk with its two callers: chatting, leaning in, on their feet for the big ones
function desk(scr, sec, hype, beat) {
  for (const [i, x] of [[0, 68], [1, 92]]) {
    const lean = hype > 0.75 ? -3 : hype > 0.45 ? -1 : 0, turn = Math.round(wave(sec, 1.1 + i * 0.4, i * 3)), y = 33 + lean + Math.round(wave(sec, 2.5 + hype * 5, i) * 0.6);
    scr.rect(x - 3, y, 7, 7, i ? E : S); scr.disc(x + turn, y - 3, 2, W); scr.set(x + turn - 2 + i * 4, y - 3, K); // (a headset)
    const armUp = hype > 0.8 && wave(sec, 6, i * 2) > -0.2;
    if (armUp) { scr.rect(x - 4, y - 6, 1, 6, W); scr.rect(x + 4, y - 6, 1, 6, W); } else scr.rect(x + (wave(sec, 3, i) > 0 ? 3 : -4), y + 2, 2, 1, W); // (a hand talking)
  }
  scr.rect(58, 39, 44, 6, K); scr.rect(58, 39, 44, 1, W); scr.rect(59, 40, 42, 5, E); scr.text(t('tv.bug'), 74, 40, K);
  if (beat % 2) scr.set(61, 42, W);
}
// the mat on its platform: the protection area, the passivity ring, the centre circle and the two corners
function mat(scr) {
  for (let y = 45; y < 94; y++) { const f = (y - 45) / 49, x0 = Math.round(12 - 16 * f); scr.rect(x0, y, SW - x0 * 2, 1, S); }
  scr.rect(12, 45, 136, 1, E);
  scr.ellipse(MID, 73, 62, 18, E); scr.ellipse(MID, 73, 58, 16, S); scr.ellipse(MID, 73, 6, 2, E); scr.ellipse(MID, 73, 4, 1, S);
  for (let i = 0; i < 9; i++) { scr.rect(-4 + i, 85 + i, 12 - i, 1, K); scr.rect(139 + i, 46 + i, 10 - i, 1, E); } // red and blue corners, in black and evergreen
  // the platform's front edge
  scr.rect(0, 94, SW, 6, E); scr.rect(0, 95, SW, 1, W); scr.rect(0, 99, SW, 1, S);
}
// a chair and a water bottle by each packer's corner
function chairs(scr) {
  const y = GROUND - 9; // (the seat, where a sitting packer's hips are)
  for (const [x, d] of [[11, 1], [149, -1]]) { scr.rect(x - 5, y, 11, 2, K); scr.rect(x - 5 * d, y - 12, 2, 14, K); scr.rect(x - 4, y + 2, 1, 7, K); scr.rect(x + 4, y + 2, 1, 7, K); scr.rect(x + 8 * d, y + 3, 3, 6, W); scr.rect(x + 8 * d, y + 2, 3, 1, E); }
}
// the front crowd: dark heads and shoulders over the platform's edge, jumping on the big moments
function frontCrowd(scr, sec, hype) {
  for (let i = 0; i < 12; i++) {
    const r = hash(i + 500), x = i * 14 + Math.floor(r * 6) - 2, jump = Math.round(Math.max(0, wave(sec, 4 + r * 3 + hype * 4, r * 11)) * hype * 3), y = 103 - jump;
    scr.disc(x, y, 4, S); scr.rect(x - 7, y + 4, 15, 10, S); scr.rect(x - 2, y - 4, 4, 1, E); // (a rim of light off the mat)
    if (hype > 0.55 + r * 0.4) { scr.rect(x - 8, y - 6, 2, 9, S); scr.rect(x + 7, y - 6, 2, 9, S); }
  }
}

// ---------- the overlay ----------
const clockText = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const short = (name) => String(name).toUpperCase().slice(0, 11);
function callText(call, names) {
  if (!call) return '';
  const say = (table, id) => (id ? t(`packing.${table}.${id}`) : '');
  return t(call.key, { name: short(names[call.w] ?? ''), name2: short(names[call.w2] ?? ''), n: call.n, move: say('move', call.move), guard: say('guard', call.guard), part: say('part', call.part), hold: say('hold', call.hold) });
}
// the poses drawn for a key (the tests check every hold has both of its own)
export const hasPose = (key) => !!PAIRS[key];
function overlay(scr, f, names, sec) {
  const b = f.b, y = 108; scr.rect(0, y, SW, 12, K); scr.rect(0, y, SW, 1, E);
  // names and scores (a score just won blinks)
  let x = 2; const flash = b.kind === 'react' && b.pts && f.k < 0.6 && wave(sec, 18, 0) > 0;
  for (const i of [0, 1]) {
    scr.rect(x, y + 1, 2, 5, i ? E : W); x += 4;
    x += scr.text(short(names[i]), x, y + 1, W) + 3;
    const sc = String(b.score[i]), boxW = textWidth(sc) + 4, lit = flash && b.w === i; scr.rect(x, y + 1, boxW, 5, lit ? W : E); scr.text(sc, x + 2, y + 1, lit ? K : W); x += boxW + 5;
  }
  const right = b.scene === 'final' ? t('tv.final') : `${t('tv.round', { n: b.r + 1 })} ${clockText(f.clock)}`;
  scr.text(right, SW - 2 - textWidth(right), y + 1, W);
  // the call, held until the next one
  const line = callText(b.call, names).toUpperCase(), max = Math.floor((SW - 4) / 4); scr.text(line.length > max ? line.slice(0, max - 1) + '.' : line, 2, y + 7, W);
  // the network bug, live
  scr.rect(SW - 33, 4, 30, 7, K); scr.text(t('tv.bug'), SW - 31, 5, W); if (wave(sec, 4, 0) > -0.5) scr.rect(SW - 17, 6, 3, 3, W); scr.text(t('tv.live').slice(0, 1), SW - 12, 5, E);
}
// before the match: the title over the mat
function titleCard(scr, names) {
  const vs = `${short(names[0])} - ${short(names[1])}`, head = t('tuner.packing').toUpperCase(), w = Math.max(textWidth(vs), textWidth(head)) + 8;
  const x = Math.round((SW - w) / 2); scr.rect(x, 48, w, 17, K); scr.rect(x, 48, w, 1, W); scr.rect(x, 64, w, 1, E);
  scr.text(head, Math.round((SW - textWidth(head)) / 2), 51, W); scr.text(vs, Math.round((SW - textWidth(vs)) / 2), 58, E);
}
// the commercial break: a card, then one of the House's ads
function commercial(scr, b, k, sec) {
  const s = k * b.dur;
  if (s < 1.6) { scr.fill(K); const line = t('tv.ad.break').toUpperCase(); scr.text(line, Math.round((SW - textWidth(line)) / 2), 56, W); if (wave(sec, 5, 0) > 0) scr.rect(76, 66, 8, 1, E); return; }
  scr.fill(E); const head = t(`tv.ad.${b.ad}.head`).toUpperCase(), line = t(`tv.ad.${b.ad}.line`).toUpperCase(), cx = 80, cy = 40;
  scr.rect(0, 0, SW, 6, S); scr.rect(0, SH - 6, SW, 6, S);
  if (b.ad === 0) { // a cocktail, bubbling
    scr.line(cx - 12, cy - 12, cx, cy, W, 2); scr.line(cx + 12, cy - 12, cx, cy, W, 2); scr.rect(cx - 12, cy - 12, 25, 2, W); scr.rect(cx, cy, 2, 12, W); scr.rect(cx - 6, cy + 12, 14, 2, W);
    for (let i = 0; i < 3; i++) scr.set(cx - 4 + i * 4, cy - 4 - Math.floor((sec * 6 + i * 3) % 6), K); scr.disc(cx + 10, cy - 14, 3, S);
  } else if (b.ad === 1) { // a die, turning up a new face
    scr.rect(cx - 12, cy - 12, 25, 25, W); scr.rect(cx - 12, cy - 12, 25, 1, S); const face = 1 + (Math.floor(sec * 1.5) % 6);
    for (const [px, py] of PIPS[face]) scr.disc(cx + px * 7, cy + py * 7, 2, K);
  } else { // a chip, spinning
    const rx = Math.max(1, Math.round(Math.abs(Math.cos(sec * 2)) * 14)); scr.ellipse(cx, cy, rx, 14, W); if (rx > 4) { scr.ellipse(cx, cy, Math.max(1, rx - 4), 10, S); scr.ellipse(cx, cy, Math.max(1, rx - 7), 7, W); }
  }
  scr.text(head, Math.round((SW - textWidth(head, 2)) / 2), 66, K, 2); scr.text(line, Math.round((SW - textWidth(line)) / 2), 84, S);
  scr.rect(SW - 33, 9, 30, 7, K); scr.text(t('tv.bug'), SW - 31, 10, W);
}

// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in.
export function packingChannel(bc, names) {
  return {
    total: bc.total,
    draw(scr, sec) {
      const f = frame(bc, sec), b = f.b, k = f.k;
      if (b.scene === 'ad') return commercial(scr, b, k, sec);
      const hype = b.kind === 'react' || b.kind === 'end' || b.kind === 'endfight' ? b.hype * (1 - 0.35 * k) : b.hype;
      room(scr, sec, hype); desk(scr, sec, hype, Math.floor(sec * 2)); mat(scr); chairs(scr);
      const P = packers(b, k, sec);
      referee(scr, b, k, sec, hype); // (behind the packers, even down at the shoulders for a pin)
      const order = P.front === 1 ? [0, 1] : [1, 0];
      for (const i of order) figure(scr, snap(idle(P.j[i], P.wig[i], sec, i * 2.3 + 0.7, hype)), LOOKS[i], Z);
      frontCrowd(scr, sec, hype);
      if (b.scene === 'pre') titleCard(scr, names);
      overlay(scr, f, names, sec);
    },
  };
}
// a sport with no game on the TV yet: a test card in the four colours
export function testCard(sport) {
  return {
    total: Infinity,
    draw(scr, sec) {
      for (let i = 0; i < 4; i++) scr.rect(i * 40, 0, 40, 84, [W, E, S, K][i]);
      for (let i = 0; i < 8; i++) scr.rect(i * 20, 84, 20, 10, i % 2 ? K : W);
      scr.rect(30, 40, 100, 26, K); scr.rect(30, 40, 100, 1, W);
      const a = String(sport).toUpperCase(), b = t('tv.testcard').toUpperCase(); scr.text(a, Math.round((SW - textWidth(a)) / 2), 45, W); scr.text(b, Math.round((SW - textWidth(b)) / 2), 55, E);
      scr.rect(0, 94, SW, 26, K); scr.rect(Math.floor(sec * 30) % SW, 100, 12, 1, E); scr.text(t('tv.bug'), 4, 108, W);
    },
  };
}
