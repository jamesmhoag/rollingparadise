// Prize Packing on the Sports Book's TV: draws a broadcast (sport/packing.js) at any moment, in six tones of green at
// 160 × 120. Layers back to front: the back crowd under the lights, the announcers' desk, the mat with the packers and
// the referee, the front of the platform, the front crowd, and the sportscast overlay along the bottom.
// Everything here is a function of the moment, so the same second always draws the same picture.
import { emblem, logo, lockupSize, stinger, stingerAt, replayEdges } from '../station.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { W, E, S, K, H, M, darker, shadeOf, TV_W as SW, TV_H as SH, place, mix, snap, figure, HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF, textWidth, screen, SAFE_X, SAFE_Y } from '../pix.js';
import { athlete, unplace, BUILDS } from '../athlete.js';
import { landed, dust } from '../impact.js';
import { head3, roundHeight, roundVolume } from '../heads3d.js';
import { frame, AD_SECS, ADS, script, broadcast, highlights, PARTS, OVER_SHOULDER, PAST } from '../../sport/packing.js';
import { ANIMALS, PACKERS, classOf, rivalsOf } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { costly } from './soon.js';
import { todayRecs } from '../../today.js';
import { t } from '../../text.js';
import { commercial } from './ads.js';
import { mannerOf, assign, jitter, styled, lagOf } from '../variety.js';
import { reach } from '../fit.js';
import { portrait } from '../portrait.js';
import { fitWords } from '../fitwords.js';

const GROUND = 86, MID = 80, Z = 1.8; // where the packers stand, the mat's middle, and how big people are drawn
const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
// ---------- one figure's poses, facing right, feet at 0 ----------
export const F = {
  up: pose('0,-19 0,-16 0,-9 1,-12 2,-9 -1,-12 -1,-9 1,-5 2,0 -1,-5 -1,0'),
  stance: pose('4,-15 2,-13 -1,-8 4,-11 7,-12 3,-9 6,-8 2,-4 3,0 -3,-4 -4,0'),
  shake: pose('0,-19 0,-16 0,-9 1,-12 2,-9 2,-12 5,-12 1,-5 2,0 -1,-5 -1,0'),
  sit: pose('0,-15 0,-12 0,-6 1,-9 3,-12 -1,-9 1,-7 4,-6 4,0 3,-6 3,0'),
  lunge: pose('7,-9 5,-8 0,-7 8,-8 11,-7 7,-6 10,-5 2,-3 4,0 -4,-2 -6,0'),
  // (the reference's double leg: before the shot, the level change: the hips dropped sharply, the back flat and the head
  // up, the hands low in front; then the penetration step, the lunge)
  levelA: pose('6,-12 4,-11 -1,-6 5,-8 8,-7 4,-7 7,-5 3,-3 4,0 -3,-3 -5,0'),
  // (the vertical suplex at its top: the one lifting arched back under the other, held upside down straight up)
  supArch: pose('-3,-17 -2,-15 0,-9 -1,-18 0,-21 -2,-18 -1,-21 2,-5 2,0 -1,-5 -2,0'),
  vertical: pose('1,-14 1,-17 1,-25 3,-16 4,-12 -1,-16 -2,-13 2,-30 2,-35 0,-30 0,-35'),
  // (VP-2 the other ways in to a takedown: a single leg, the knee down and both arms round one leg; an ankle pick, bent
  // in at the waist and a hand reaching low; a collar tie, standing close with a hand behind the neck; the snap-down out
  // of it, sat back and pulling the head down; the duck under the arm, low and to the side)
  singleA: pose('6,-9 4,-8 0,-6 7,-6 9,-3 6,-5 8,-3 2,-3 3,0 -3,-1 -6,0'),
  // (the single leg, from reference: after the shot, up off the knee with the leg trapped high between the arms, the head
  // tight to their hip; they hop on the other foot, a hand on the shooter's back, until it is run through or tripped)
  singleUp: pose('4,-14 3,-12 -1,-8 5,-10 7,-9 5,-9 7,-8 2,-4 3,0 -3,-4 -5,0'),
  hopped: pose('1,-19 0,-16 0,-9 -3,-13 -6,-11 -1,-13 -4,-10 -2,-5 -6,-8 1,-5 1,0'),
  pickA: pose('6,-13 4,-12 0,-8 6,-6 9,-2 4,-10 7,-11 3,-4 5,0 -3,-4 -4,0'),
  tieA: pose('3,-17 2,-15 -1,-9 5,-14 8,-16 3,-12 6,-11 1,-4 2,0 -3,-4 -3,0'),
  snapA: pose('1,-15 0,-13 -2,-8 3,-10 6,-8 2,-9 5,-7 1,-4 2,0 -4,-4 -5,0'),
  duckA: pose('5,-11 3,-10 0,-7 4,-12 6,-15 3,-8 6,-7 2,-3 3,0 -3,-4 -5,0'),
  // (the sprawl, from reference: the hands down on the mat under straight arms, the legs shot back long and wide onto the
  // toes, the hips dropped heavy, the chest and the head kept up)
  sprawl: pose('6,-9 4,-7 -3,-4 5,-4 5,0 4,-4 4,0 -7,-2 -11,0 -7,-1 -11,-1'),
  stagger: pose('-1,-17 -1,-15 0,-9 -3,-13 -5,-14 2,-12 4,-14 2,-5 3,0 -2,-4 -3,0'),
  wrap: pose('2,-16 1,-14 -1,-8 3,-11 5,-9 2,-10 5,-8 0,-4 1,0 -3,-4 -3,0'),
  hop: pose('1,-19 1,-16 0,-9 2,-14 3,-17 -2,-14 -4,-15 3,-6 6,-5 0,-5 0,0'),
  fha: pose('2,-17 1,-15 -1,-9 4,-14 5,-11 3,-13 6,-11 1,-4 2,0 -3,-4 -3,0'),
  fhd: pose('3,-14 1,-13 -3,-10 2,-10 4,-8 0,-10 2,-7 -3,-5 -3,0 -5,-5 -6,0'),
  supa: pose('-2,-15 -1,-13 0,-8 2,-12 4,-12 1,-11 4,-11 2,-4 1,0 -1,-4 -2,0'),
  lifted: pose('5,-17 4,-15 1,-11 6,-15 8,-17 5,-13 7,-12 4,-7 6,-5 2,-6 3,-3'),
  hla: pose('1,-17 1,-15 -1,-9 4,-14 6,-12 3,-13 5,-11 1,-4 2,0 -3,-4 -3,0'),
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
  crankA: pose('-1,-14 -1,-12 -2,-6 1,-9 2,-7 1,-8 2,-6 1,0 -3,0 -1,-3 -1,0'),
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
  fhdLeg: pose('3,-14 1,-13 -3,-10 2,-10 4,-8 0,-10 2,-7 -3,-5 -3,0 1,-6 3,-4'),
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
  backUp: pose('-8,-5 -6,-4 1,-2 -6,-1 -8,0 -5,-2 -7,0 4,-6 7,-1 5,-5 8,0'),
  flatArm: pose('9,-2 6,-2 -1,-2 3,-4 0,-7 6,-1 9,0 -4,-1 -8,-1 -4,0 -8,0'),
  flatNelson: pose('8,-3 6,-3 -1,-2 6,-6 8,-7 5,-5 7,-6 -4,-1 -8,-1 -4,0 -8,0'),
  rideNelson: pose('4,-11 3,-9 -1,-6 6,-8 8,-5 5,-7 8,-6 1,-1 -3,0 0,0 -4,0'),
  armaLie: pose('-1,-3 -2,-3 -5,-2 -4,-7 -5,-11 -3,-6 -5,-10 -8,-5 -9,-9 -1,-5 1,-8'),
  fhdLow: pose('4,-13 2,-12 -2,-8 3,-9 5,-7 1,-9 3,-6 -1,-4 0,0 -4,-3 -5,0'),
  base: pose('1,-16 1,-14 0,-8 2,-11 -1,-9 1,-10 -2,-8 4,-5 7,-1 3,-4 6,0'),
  legDart: pose('5,-14 3,-13 -1,-8 5,-10 7,-8 4,-9 7,-7 2,-4 3,0 -3,-4 -5,0'),
  snared: pose('4,-15 2,-14 -1,-9 3,-11 5,-9 2,-10 4,-8 -4,-5 -8,-1 3,-7 2,-3'),
  // the break: the attacker loses the grip and lurches forward off balance; the defender drives away low, hands out
  stumble: pose('8,-11 6,-10 0,-7 7,-7 10,-5 6,-6 9,-3 4,-3 7,0 -3,-3 -6,0'),
  pushoff: pose('-3,-14 -2,-12 0,-7 3,-11 7,-11 3,-10 7,-10 3,-4 4,0 -3,-3 -6,0'),
  // escapes, bigger: the attacker sprawls forward onto a hand; the escaper bursts away past the recovery, limbs flung
  sprawlFwd: pose('10,-7 8,-7 1,-6 9,-3 11,0 8,-3 10,0 4,-2 7,0 -3,-3 -7,0'),
  // a roll: tucked up in a ball (rolled whole along the mat, see breakOut)
  tuck: pose('3,-6 1,-7 -3,-4 2,-5 3,-3 2,-4 4,-2 1,-7 -1,-1 2,-6 0,-1'),
  burst: pose('-5,-14 -4,-12 -1,-7 -1,-14 3,-17 -6,-11 -9,-14 1,-4 3,0 -5,-4 -9,-2'),
  // the end: the winner square to the stands (front, then back: drawn square on, see pix.js figure), fists up either
  // side of the head; the loser slumped, then sat with head in hands
  flexFront: pose('0,-19 0,-16 0,-9 -5,-14 -5,-18 5,-14 5,-18 -2,-5 -3,0 2,-5 3,0'),
  flexBack: pose('0,-19 0,-16 0,-9 -5,-14 -5,-18 5,-14 5,-18 -2,-5 -3,0 2,-5 3,0'),
  raiseLow: pose('0,-19 0,-16 0,-9 1,-12 2,-9 2,-12 4,-9 1,-5 2,0 -1,-5 -1,0'), // (the wrist taken, before the arm goes up)
  slump: pose('2,-16 1,-14 0,-8 1,-11 1,-7 0,-11 0,-7 0,-4 1,0 -1,-4 -1,0'),
  sitHead: pose('2,-12 1,-11 0,-6 3,-8 3,-11 2,-8 2,-11 4,-6 4,0 3,-6 3,0'),
  // the ankle lock (from the trip): A kneels at D's feet with the ankle in both hands, D flat on the front with the
  // leg bent up; then A sits back on the mat cranking it, D's leg pulled straight up into A's arms
  ankleA: pose('1,-13 1,-10 -1,-4 3,-8 4,-5 3,-8 5,-5 2,-1 -2,0 3,0 -2,-1'),
  flatLegUp: pose('9,-2 6,-2 -1,-2 7,-4 10,-4 6,-1 9,0 -4,-1 -8,-1 -5,0 -7,-5'),
  ankleSit: pose('-4,-10 -3,-8 0,-2 -1,-6 2,-7 0,-6 2,-8 4,-3 8,-1 4,-4 8,-2'),
  flatLegOut: pose('9,-2 6,-2 -1,-2 7,-4 10,-4 6,-1 9,0 -4,-1 -8,-1 -5,-2 -8,-6'),
  // the in-between postures (bridges: getting up off the mat and going down to it, see bridgePath): sat up on the mat,
  // hands behind; pushed up off the chest; up on one knee
  // (the sit-out, from reference: first up off the knees onto the outside foot, the hands posted on the mat; then the hips
  // shot out forward to sit, the legs out in front and the hands back, out from under the top man)
  postUp: pose('5,-9 4,-8 -1,-7 3,-5 4,0 4,-5 6,0 -3,-1 -6,0 2,-6 3,0'),
  sitUp: pose('2,-11 1,-8 -1,-2 -2,-5 -4,0 -1,-5 -3,0 3,-5 6,0 4,-4 7,0'),
  pushUp: pose('8,-8 6,-7 -1,-3 6,-4 7,0 5,-4 6,0 -4,-1 -8,0 -4,0 -8,-1'),
  kneelUp: pose('1,-15 1,-12 0,-6 2,-9 3,-7 1,-9 3,-6 -2,-1 -4,0 3,-5 4,0'),
  kneel: pose('0,-13 0,-10 -1,-4 1,-7 2,-4 -1,-7 1,-4 2,-1 -2,0 3,0 -2,-1'),
  uparm: pose('0,-19 0,-16 0,-9 1,-12 2,-9 1,-19 1,-23 1,-5 2,0 -1,-5 -1,0'),
  // an announcer at the studio desk (the legs under it)
  talk: pose('0,-19 0,-16 0,-9 2,-11 5,-9 2,-11 6,-9 1,-5 2,0 -1,-5 -1,0'),
  // the referee
  watch: pose('1,-16 0,-14 -1,-8 2,-11 3,-8 1,-11 2,-8 1,-4 2,0 -2,-4 -2,0'),
  rest: pose('0,-19 0,-16 0,-9 -1,-12 -2,-10 -1,-12 -2,-10 1,-5 2,0 -1,-5 -1,0'),
  signal: pose('0,-19 0,-16 0,-9 -1,-14 -3,-12 1,-18 1,-23 1,-5 2,0 -1,-5 -1,0'),
  point: pose('0,-19 0,-16 0,-9 -1,-13 -3,-10 4,-14 8,-15 1,-5 2,0 -1,-5 -1,0'),
  wave: pose('0,-19 0,-16 0,-9 -1,-14 -3,-15 3,-13 6,-14 1,-5 2,0 -1,-5 -1,0'),
  kneelRef: pose('3,-9 2,-7 0,-3 4,-5 6,-2 3,-5 5,-1 2,0 -1,0 3,0 -2,-1'),
  refLow: pose('2,-13 1,-11 -1,-6 2,-8 3,-4 1,-8 4,-2 1,-3 2,0 -3,-3 -3,0'),
  refFold: pose('0,-19 0,-16 0,-9 2,-13 -1,-12 -2,-13 1,-12 1,-5 2,0 -1,-5 -1,0'),
  refHips: pose('0,-19 0,-16 0,-9 -2,-12 0,-10 2,-12 0,-10 1,-5 2,0 -1,-5 -1,0'), // (hands on hips)
  refCrouch: pose('2,-14 1,-12 -1,-7 3,-9 4,-6 2,-9 3,-6 2,-3 3,0 -2,-4 -3,0'), // (down on his haunches, close in)
};
// ---------- the pair's poses: the attacker on the left facing right (mirrored when the attacker is the right packer) ----------
// a, d: [figure pose, x, facing, and the head's facing when it differs]; front: who is drawn over the other; wig: each one's idle
export const PAIRS = {
  center: { a: ['up', -9, 1], d: ['up', 9, -1], wig: ['walk', 'walk'] },
  shake: { a: ['shake', -5, 1], d: ['shake', 5, -1], wig: ['breathe', 'breathe'] },
  // apart: both crouched and hand fighting, a step apart (after the handshake and after every break); stance: closed in
  apart: { a: ['stance', -15, 1], d: ['stance', 15, -1], wig: ['fight', 'fight'] },
  stance: { a: ['stance', -7, 1], d: ['stance', 7, -1], wig: ['fight', 'fight'] },
  lunge: { a: ['lunge', -6, 1], d: ['stance', 6, -1], wig: ['fight', 'fight'] },
  level: { a: ['levelA', -8, 1], d: ['stance', 7, -1], wig: ['fight', 'fight'] }, // (the level change before a shot)
  single: { a: ['singleA', -5, 1], d: ['snared', 4, -1], wig: ['grind', 'hop'] },
  singleUp: { a: ['singleUp', -4, 1], d: ['hopped', 5, -1], wig: ['grind', 'hop'] },
  pick: { a: ['pickA', -5, 1], d: ['stance', 6, -1], wig: ['grind', 'fight'] },
  tie: { a: ['tieA', -5, 1], d: ['tieA', 5, -1], wig: ['grind', 'grind'] },
  snap: { a: ['snapA', -5, 1], d: ['fhd', 4, -1], wig: ['grind', 'struggle'] },
  duck: { a: ['duckA', -2, 1], d: ['stance', 5, -1], wig: ['grind', 'fight'] },
  stare: { a: ['up', -4, 1], d: ['up', 4, -1], wig: ['breathe', 'breathe'] }, // (nose to nose before the handshake)
  block: { a: ['lunge', -6, 1], d: ['sprawl', 3, -1], front: 'd', wig: ['grind', 'grind'] },
  // the break from a hold or a blocked shot, with the momentum: the escaper away and still going the way they broke
  // (arms flung back); the attacker sprawled forward after them (out their own side), or on the way they were going
  // as the escaper goes past and across (escapeX: the sides changed); nobody stands up
  escape: { a: ['sprawlFwd', -2, 1], d: ['burst', 14, 1], wig: ['grind', 'fight'] },
  escapeX: { a: ['sprawlFwd', -2, -1], d: ['burst', 14, 1], wig: ['grind', 'fight'] },
  'grip:waist': { a: ['wrap', -3, 1], d: ['base', 1, 1], front: 'd', wig: ['grind', 'struggle'] },
  'grip:leg': { a: ['legDart', -4, 1], d: ['snared', 4, -1], wig: ['grind', 'struggle'] },
  'grip:head': { a: ['fha', -4, 1], d: ['fhd', 4, -1], wig: ['grind', 'struggle'] },
  'grip:arm': { a: ['wrap', -3, 1], d: ['base', 1, 1], front: 'd', wig: ['grind', 'struggle'] },
  // the holds (T2), by the grip they come from, and their end states: the pin or the submission, fought to the last.
  // A pin's hold is on the mat: a slam goes up through the air (its air: pose, on the way) and lands there. A
  // submission can be held standing (the fireman's rack, the standing arm wrap) but most go to the mat.
  'air:suplex': { a: ['supa', -3, 1], d: ['lifted', -1, 1], front: 'd', wig: ['grind', 'kick'] },
  'top:suplex': { a: ['supArch', -3, 1], d: ['vertical', -2, 1], front: 'd', wig: ['grind', 'kick'] }, // (straight up, held a moment, before the fall)
  'hold:suplex': { a: ['pressSide', -6, 1], d: ['backUp', 1, 1], wig: ['press', 'bridge'] },
  'end:suplex': { a: ['slama', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'hold:armlock': { a: ['crankA', -2, 1], d: ['flatArm', 0, 1], wig: ['grind', 'struggle'] },
  'end:armlock': { a: ['ride', -3, 1], d: ['flatArm', 1, 1], wig: ['press', 'struggle'] },
  'air:trip': { a: ['tripA', -3, 1], d: ['tripD', 1, 1], wig: ['grind', 'kick'] },
  'hold:trip': { a: ['ankleA', -6, 1], d: ['flatLegUp', 4, 1], wig: ['grind', 'struggle'] },
  'end:trip': { a: ['ankleSit', -6, 1], d: ['flatLegOut', 4, 1], wig: ['press', 'struggle'] },
  'hold:nelson': { a: ['nelsonAk', -3, 1], d: ['nelsonDk', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'end:nelson': { a: ['rideNelson', -2, 1], d: ['flatNelson', 0, 1], wig: ['press', 'struggle'] },
  'air:leglift': { a: ['liftLeg', -5, 1], d: ['hopHigh', 5, -1], wig: ['grind', 'hop'] },
  'hold:leglift': { a: ['crankStand', 7, -1], d: ['backLegsUp', -2, 1], wig: ['grind', 'bridge'] },
  'end:leglift': { a: ['legPress', 8, -1], d: ['backLegsUp', -2, 1], wig: ['press', 'bridge'] },
  'hold:fireman': { a: ['fireA', 0, 1], d: ['carried', 0, 1], wig: ['grind', 'kick'] },
  'end:fireman': { a: ['rackA', 0, 1], d: ['racked', 0, 1], wig: ['grind', 'kick'] },
  'air:legslam': { a: ['supa', -3, 1], d: ['lifted', 2, -1], front: 'd', wig: ['grind', 'kick'] },
  'hold:legslam': { a: ['ride', -2, 1], d: ['backUp', 0, 1], wig: ['press', 'bridge'] },
  'end:legslam': { a: ['chest', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'hold:legcrank': { a: ['crankStand', -6, 1], d: ['curled', 2, 1], wig: ['grind', 'struggle'] },
  'end:legcrank': { a: ['legPress', 8, -1], d: ['curled', 0, 1], wig: ['press', 'struggle'] },
  'hold:headlock': { a: ['hla', -3, 1], d: ['fhdLow', 3, -1], wig: ['grind', 'struggle'] },
  'end:headlock': { a: ['slama', 2, 1], d: ['back', 2, 1], wig: ['press', 'bridge'] }, // (a pin: across the chest, the head locked)
  'hold:halfnelson': { a: ['halfA', -3, 1], d: ['allFours', 1, 1], wig: ['grind', 'struggle'] },
  'end:halfnelson': { a: ['halfMat', 2, 1], d: ['backArm', 2, 1], wig: ['grind', 'bridge'] },
  'hold:cradle': { a: ['cradleHold', 2, 1], d: ['curled', 2, 1], wig: ['grind', 'struggle'] },
  'end:cradle': { a: ['slama', 0, 1], d: ['curled', 0, 1], wig: ['press', 'struggle'] },
  'air:frontslam': { a: ['supa', -3, 1], d: ['inverted', 1, 1], front: 'd', wig: ['grind', 'kick'] },
  'hold:frontslam': { a: ['sqa', 2, 1], d: ['backUp', 2, 1], wig: ['press', 'bridge'] },
  'end:frontslam': { a: ['pressSide', -6, 1], d: ['back', 1, 1], wig: ['press', 'bridge'] },
  'hold:armbar': { a: ['arma', 2, 1], d: ['backArm', 2, 1], wig: ['grind', 'bridge'] },
  'end:armbar': { a: ['armaLie', 2, 1], d: ['backArm', 2, 1], wig: ['press', 'struggle'] },
  'hold:armwrap': { a: ['wrapSide', -3, 1], d: ['twist', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'end:armwrap': { a: ['wrapTight', -3, 1], d: ['buckle', 0, 1], front: 'd', wig: ['grind', 'struggle'] },
  'air:dragsweep': { a: ['sweepA', -4, 1], d: ['toppling', 3, 1], wig: ['grind', 'kick'] }, // (from behind: tipped back over the sweeping leg)
  'hold:dragsweep': { a: ['halfMat', 2, 1], d: ['backUp', 2, 1], wig: ['press', 'bridge'] },
  'end:dragsweep': { a: ['slama', 0, 1], d: ['back', 0, 1], wig: ['press', 'bridge'] },
  'air:headthrow': { a: ['toss', -2, 1], d: ['thrown', 2, 1], front: 'd', wig: ['grind', 'kick'] },
  'hold:headthrow': { a: ['pressSide', -4, 1], d: ['backUp', 1, 1], wig: ['press', 'bridge'] },
  'end:headthrow': { a: ['sqa', 2, 1], d: ['back', 2, 1], wig: ['press', 'bridge'] },
  // the end (a: the winner): the arm raised beside the beaten one; then flexing to the stands, the loser at the chair
  raiseLow: { a: ['raiseLow', -11, 1], d: ['slump', 14, -1], wig: ['breathe', 'breathe'] },
  raise: { a: ['uparm', -11, 1], d: ['slump', 14, -1], wig: ['breathe', 'breathe'] },
  flex: { final: true, a: ['flexFront'], d: ['slump', 26, 136], wig: ['pump', 'walk'] },
  flexback: { final: true, a: ['flexBack'], d: ['sitHead', 12, 148], wig: ['pump', 'sob'] },
  // by their chairs (each packer at their own side, whoever attacks)
  corner: { home: true, a: ['up', 26, 1], d: ['up', 134, -1], wig: ['shift', 'shift'] },
  sit: { home: true, a: ['sit', 12, 1], d: ['sit', 148, -1], wig: ['drink', 'drink'] },
  out: { home: true, a: ['up', -100, 1], d: ['up', 260, -1], wig: ['breathe', 'breathe'] }, // (both still back in the tunnels, before the entrances)
  enter0: { home: true, a: ['sit', 12, 1], d: ['up', 260, -1], wig: ['drink', 'breathe'] }, // (the first in and sat, the second still to come)
};
// the takedowns go through a lunge, and the walk to the chairs stands up first
const VIA = { corner: 'corner' };
// both packers in black singlets: their heads tell them apart
const LOOK = { skin: W, suit: K, legs: W, shoes: K, bare: true };
// (as athletes, the second packer's skin is a tone down, so two bodies locked together can be told apart limb by limb)
const LOOKS = [LOOK, { ...LOOK, skin: H, legs: H }];
const REF_LOOK = { skin: H, suit: W, legs: K, shoes: K };

// ---------- idles: nobody is ever still ----------
const wave = (t, f, ph) => Math.sin(t * f + ph);
const shift = (j, idx, dx, dy) => { for (const i of idx) { j[i][0] += dx; j[i][1] += dy; } };
const ALL = [HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF], TOP = [HEAD, NECK, EB, HB, EF, HF], HANDS = [HB, HF], LEGS = [KB, FB, KF, FF];
// a smooth pulse: 0 below `at`, rising quickly but smoothly to 1 (in place of an on/off switch)
const pulse = (w, at) => { const u = Math.max(0, Math.min(1, (w - at) * 4)); return u * u * (3 - 2 * u); };
const WIG = {
  breathe: (j, t, ph, hype, m) => { const k = m?.tired ?? 0, b = wave(t, 2.2 + 1.6 * k, ph); shift(j, [HEAD, NECK], 0, b * (0.6 + 1.4 * k)); shift(j, [EB, EF], 0, b * 0.35); j[HB][0] += wave(t, 2.9, ph + 1.1) * 0.4; j[HF][0] += wave(t, 2.9, ph + 1.1 + Math.PI / 2) * 0.4; shift(j, [HB, HF], 0, b * 0.2); }, // (AN-41 not stepped by whole pixels; the shoulders and hands carried with it, a hand drifting on its own: never a held frame)
  walk: (j, t, ph) => { const s = Math.max(-1, Math.min(1, wave(t, 9, ph) * 2.2)); j[FB][0] += s * 2; j[FF][0] -= s * 2; j[KB][0] += s; j[KF][0] -= s; shift(j, TOP, 0, -(1 - s) / 2); j[HB][0] -= s; j[HF][0] += s; }, // (each step swung through, not switched)
  // hand fighting (AP-4): the sway and the hands, and every second or so one of the fight's moves, eased in and out of
  // it, picked fresh each time: a swipe at the other's hands, a collar tie, wrist control, a level change, a snap down
  // hand fighting (AP-4, VP-1): the sway and the hands, and every second or so one of the fight's moves, eased in and
  // out of it, picked fresh each time from eleven: a swipe, a collar tie, wrist control, a level change, a snap down,
  // an underhook, a two-on-one, a head fake, a push forward, a circling step, a post on the head. Which ones by the
  // packer's temper (m: their manner): a fiery one presses, swipes and snaps; a calm one circles, controls and fakes;
  // and the fiery one edges in on the other through it
  fight: (j, t, ph, hype, m) => { const tp = m?.temper ?? 0; shift(j, ALL, wave(t, 1.3, ph) * 1.6 + tp * 1.2 * (0.6 + 0.4 * wave(t, 0.4, ph)), wave(t, 3.1, ph) * 0.5); j[HB][0] += wave(t, 6 + hype * 4, ph) * 1.4; j[HF][1] += wave(t, 5.3, ph + 1) * 1.3; j[HEAD][0] += wave(t, 2.5, ph) * 0.6;
    const span = 1.15 - 0.2 * Math.max(0, tp), n = Math.floor((t + ph * 3) / span), u = ((t + ph * 3) / span) % 1, w = Math.sin(Math.PI * Math.min(1, u / 0.7)) ** 2;
    const HOT = [3, 2, 1, 1, 3, 2, 1, 0.5, 3, 0.4, 2], COOL = [1, 2, 3, 2, 0.6, 1, 2.5, 3, 0.4, 3, 0.6], wt = HOT.map((x, i) => Math.max(0.05, x * (1 + tp) + COOL[i] * (1 - tp)) / 2), tot = wt.reduce((a, x) => a + x, 0);
    let r = hash(n * 7 + Math.round(ph * 10)) * (tot + 1.2), mv = 0; while (mv < 11 && r >= wt[mv]) { r -= wt[mv]; mv++; } // (mv 11: nothing this time)
    if (mv === 0) { j[HF][0] += 4 * w; j[HF][1] -= 1 * w; j[EF][0] += 2 * w; } // (a swipe)
    else if (mv === 1) { j[HF][0] += 3 * w; j[HF][1] -= 4 * w; j[EF][1] -= 2 * w; } // (a collar tie)
    else if (mv === 2) { j[HB][0] += 3 * w; j[HF][0] += 2 * w; j[HB][1] += 1 * w; } // (wrist control)
    else if (mv === 3) { shift(j, [HEAD, NECK, EB, HB, EF, HF, HIP], 0, 2.5 * w); j[KB][1] += w; j[KF][1] += w; } // (a level change)
    else if (mv === 4) { j[HF][1] += 3 * w; j[HB][1] += 2 * w; shift(j, [HEAD, NECK], 1 * w, 1 * w); } // (a snap down)
    else if (mv === 5) { j[HB][0] += 4 * w; j[HB][1] -= 3 * w; j[EB][0] += 2 * w; shift(j, [HEAD, NECK], 1.5 * w, 0); } // (an underhook, the head in tight)
    else if (mv === 6) { j[HB][0] += 3 * w; j[HF][0] += 3 * w; j[HB][1] += 2 * w; j[HF][1] += 2 * w; shift(j, [HEAD, NECK, HIP], 1 * w, 0.5 * w); } // (a two-on-one, both hands on one wrist)
    else if (mv === 7) { shift(j, [HEAD, NECK], 1.5 * w, 1.5 * w); shift(j, [HIP], 0.5 * w, 1 * w); } // (a head fake, as if to shoot)
    else if (mv === 8) { shift(j, ALL, 2 * w, 0); j[HF][0] += 2 * w; j[HB][0] += 2 * w; } // (a push forward, both hands into the chest)
    else if (mv === 9) { const d = Math.sin(t * 2 + ph) > 0 ? 1 : -1; j[FB][0] += 2 * w * d; j[FF][0] -= 1.5 * w * d; shift(j, [HIP, NECK, HEAD], -1 * w, 0); } // (a circling step, giving ground)
    else if (mv === 10) { j[HF][0] += 4 * w; j[HF][1] -= 6 * w; j[EF][1] -= 3 * w; shift(j, [HEAD, NECK], -0.5 * w, 0); } }, // (a hand posted on the head)
  // ways of resetting after a break (AP-3), before the crouch: shaking the arms out, a hand wiped across the face, a slap
  // of the thigh, a roll of the neck, a step round
  shakeout: (j, t, ph) => { shift(j, [HB, HF], wave(t, 16, ph) * 1.2, 4 + wave(t, 13, ph) * 1); shift(j, [EB, EF], 0, 2); shift(j, [HEAD, NECK], 0, 1); },
  wipe: (j, t, ph) => { const u = (wave(t, 2.4, ph) + 1) / 2; j[HF][0] = j[HF][0] + (j[HEAD][0] - j[HF][0]) * u * 0.8; j[HF][1] = j[HF][1] + (j[HEAD][1] + 2 - j[HF][1]) * u * 0.8; j[EF][1] -= u * 2; },
  slapthigh: (j, t, ph) => { const s = pulse(wave(t, 7, ph), 0.3); j[HF][0] += ((j[KF][0] + j[HIP][0]) / 2 - j[HF][0]) * s; j[HF][1] += ((j[KF][1] + j[HIP][1]) / 2 - j[HF][1]) * s; shift(j, [HEAD, NECK], 0, s); },
  neckroll: (j, t, ph) => { j[HEAD][0] += wave(t, 3.2, ph) * 1.6; j[HEAD][1] += wave(t, 3.2, ph + 1.57) * 1.1; },
  circle: (j, t, ph) => { const d = wave(t, 1.6, ph) * 3; shift(j, ALL, d, 0); j[FB][0] += wave(t, 6, ph) * 1.5; j[FF][0] -= wave(t, 6, ph) * 1.5; },
  grind: (j, t, ph) => { shift(j, ALL, wave(t, 4, ph) * 0.9, 0); shift(j, HANDS, wave(t, 7, ph) * 0.6, wave(t, 5, ph) * 0.6); },
  struggle: (j, t, ph, hype) => { shift(j, [HIP, KB, KF, FB, FF], wave(t, 5 + hype * 3, ph) * 1.2, 0); shift(j, [HEAD, NECK], wave(t, 3.7, ph) * 0.8, wave(t, 4.4, ph) * 0.7); shift(j, HANDS, 0, wave(t, 8, ph) * 1.2); },
  hop: (j, t, ph) => { shift(j, ALL, 0, -Math.abs(wave(t, 7, ph)) * 2.2); shift(j, HANDS, wave(t, 9, ph) * 1.5, 0); },
  kick: (j, t, ph) => { j[FB][1] += wave(t, 9, ph) * 2; j[FF][1] += wave(t, 9, ph + 2) * 2; j[KB][1] += wave(t, 9, ph) * 0.8; shift(j, HANDS, 0, wave(t, 6, ph) * 1.2); },
  bridge: (j, t, ph, hype) => { const lift = Math.abs(wave(t, 2.6 + hype * 2, ph)) * (1 + hype); shift(j, [HIP, KB, KF], 0, -lift); shift(j, [FB, FF], wave(t, 8, ph) * 1.5, 0); shift(j, HANDS, wave(t, 7, ph) * 1, wave(t, 5, ph + 1) * 1.5); },
  press: (j, t, ph) => { shift(j, ALL, wave(t, 3.3, ph) * 0.6, wave(t, 2.1, ph) * 0.6); shift(j, HANDS, 0, wave(t, 6, ph) * 0.7); },
  shift: (j, t, ph) => { shift(j, ALL, wave(t, 0.9, ph) * 1, 0); shift(j, [EB, HB], wave(t, 1.7, ph) * 1.5, wave(t, 1.7, ph + 1) * 1.5); j[HEAD][1] += wave(t, 2, ph) * 0.5; },
  drink: (j, t, ph) => { const up = pulse(wave(t, 0.6, ph), 0.4); j[HB][1] += 3 - 5 * up; j[HB][0] += 1 - 2 * up; j[HEAD][1] += 0.5 * (1 - up); shift(j, LEGS, wave(t, 3, ph) * 0.6, 0); },
  pump: (j, t) => { const up = pulse(wave(t, 5, 0), 0); for (const i of [HB, HF]) j[i][1] -= 2 * up; for (const i of [EB, EF]) j[i][1] -= up; shift(j, ALL, 0, -up); }, // (both fists together)
  sob: (j, t, ph) => shift(j, [HEAD, NECK, EB, HB, EF, HF], 0, pulse(wave(t, 7, ph), 0)),
  slap: (j, t) => { const s = pulse(wave(t, 12, 0), 0); j[HF][1] -= 6 * s; j[EF][1] -= 3 * s; },
  sweep: (j, t, ph) => { j[HF][0] += wave(t, 6, ph) * 2; j[HF][1] += wave(t, 6, ph + 1.6) * 2; },
  // (VP-5, VP-8 the moments round the wrestling, from boxing's and the show's: an arm out pointing to the crowd; slapping
  // the chest; the arms flung wide, roaring; a strut, chest up and slow; bowed, both arms out to the house; at the
  // stare-down a bounce on the toes, the head cocked, the chin up and the chest out, a look away; in the corner leant back
  // with the arms out along the chair, elbows on the knees with the head down, breathing hard)
  point: (j, t, ph) => { const u = (wave(t, 1.1, ph) + 1) / 2; j[HF] = [j[NECK][0] + 6, j[NECK][1] - 5 - 2 * u]; j[EF] = [j[NECK][0] + 3, j[NECK][1] - 2]; shift(j, [HEAD], 0.5, -0.5); },
  chest: (j, t, ph) => { const u = Math.max(-1, Math.min(1, wave(t, 6, ph) * 1.4)) /* (AN-43 the slaps no faster than an elbow folds) */, wr = Math.max(0, u), wl = Math.max(0, -u); // (one hand then the other, each swung to the chest and back)
    const to = (h, e, w, dx) => { j[h] = [j[h][0] + (j[NECK][0] + dx - j[h][0]) * w, j[h][1] + (j[NECK][1] + 2 - j[h][1]) * w]; j[e] = [j[e][0] + (j[NECK][0] + 3 - j[e][0]) * w, j[e][1] + (j[NECK][1] + 3 - j[e][1]) * w]; };
    to(HF, EF, wr, 1); to(HB, EB, wl, 0); shift(j, [HEAD, NECK], 0, -wr); },
  wide: (j, t, ph) => { const u = 0.6 + 0.4 * Math.abs(wave(t, 3, ph)); j[HB] = [j[NECK][0] - 7 * u, j[NECK][1] - 4]; j[HF] = [j[NECK][0] + 7 * u, j[NECK][1] - 4]; j[EB] = [j[NECK][0] - 4, j[NECK][1] - 1]; j[EF] = [j[NECK][0] + 4, j[NECK][1] - 1]; shift(j, [HEAD], -0.5, -1); },
  strut: (j, t, ph) => { WIG.walk(j, t * 0.7, ph); shift(j, [HEAD, NECK, EB, EF, HB, HF], -0.6, -0.8); shift(j, [HB, HF], 0, 1); },
  bow: (j, t, ph) => { const u = (wave(t, 0.9, ph) + 1) / 2; shift(j, [HEAD, NECK], 2 * u, 2.5 * u); j[HB] = [j[NECK][0] - 6, j[NECK][1] + 1]; j[HF] = [j[NECK][0] + 6, j[NECK][1] + 1]; },
  bounce: (j, t, ph) => { shift(j, ALL, 0, -Math.abs(wave(t, 9, ph)) * 1.4); shift(j, HANDS, 0, wave(t, 9, ph) * 0.8); },
  cock: (j, t, ph) => { j[HEAD][0] += 0.8; j[HEAD][1] += 0.6 + wave(t, 1.5, ph) * 0.3; WIG.breathe(j, t, ph); },
  chinup: (j, t, ph) => { shift(j, [HEAD, NECK, EB, EF], -0.8, -0.8); shift(j, [HB, HF], 0, 1); WIG.breathe(j, t, ph); },
  lookaway: (j, t, ph) => { j[HEAD][0] -= 1.5 * Math.max(0, wave(t, 0.8, ph)); WIG.breathe(j, t, ph); },
  leanback: (j, t, ph) => { shift(j, [HEAD, NECK], -2, 0.5); j[HB] = [j[NECK][0] - 6, j[NECK][1] + 2]; j[HF] = [j[NECK][0] + 3, j[NECK][1] + 4]; WIG.breathe(j, t, ph); },
  headdown: (j, t, ph) => { shift(j, [HEAD, NECK], 2.5, 2.5); j[HB] = [j[KB][0], j[KB][1] - 1]; j[HF] = [j[KF][0], j[KF][1] - 1]; j[EB] = [j[NECK][0] + 1, j[NECK][1] + 4]; j[EF] = [j[NECK][0] + 2, j[NECK][1] + 4]; },
  puff: (j, t, ph) => { shift(j, [HEAD, NECK, EB, EF, HB, HF], 0, -Math.abs(wave(t, 4.5, ph)) * 0.9); },
};
const RESETS = ['shakeout', 'wipe', 'slapthigh', 'neckroll', 'circle', 'breathe'];
// (AN-42 under every idle a moving hold: a gesture that holds (a fist up, a hand on the thigh, the head down) still
// breathes and drifts, so no frame of it is the frame before)
const alive = (j, t, ph) => { const b = wave(t, 2.4, ph + 0.4), d = wave(t, 1.1, ph + 2.2); shift(j, [HEAD, NECK], 0.3 * d, 0.5 * b); shift(j, [EB, EF], 0, 0.25 * b); j[HB][0] += 0.45 * wave(t, 2.9, ph + 0.9); j[HF][0] += 0.45 * wave(t, 2.9, ph + 0.9 + Math.PI / 2); /* (the hands a quarter beat apart: one always moving) */ j[HB][1] += 0.3 * wave(t, 2.1, ph); j[HF][1] += 0.3 * wave(t, 1.7, ph + 1); };
const idle = (j, kind, t, ph, hype, m = null) => { const out = j.map((p) => p.slice()); (WIG[kind] || WIG.breathe)(out, t, ph, hype, m); if (kind !== 'breathe') alive(out, t, ph); return out; };

// ---------- variety (docs/VARIETY.md: Stage V, and Prize Packing's VP lines) ----------
// Each bout's picks are made once, in the order of its beats (variety.js assign()), and kept on the beats, so a replay
// shows the same: which way a takedown goes in, how a suplex is done, how each packer resets after a break, makes their
// entrance, stares the other down, sits in the corner and celebrates, and how the referee watches. Never the same way
// twice running for one packer, none over its share. And each packer's manner, from their numbers (VA-3).
const VARIED = new WeakMap(); // beat → its picks, and the bout's { m: the two manners, lb: the two weights }
export const picksOf = (b) => VARIED.get(b); // (for the tests: a beat's picks)
// VP-2 the ways in to a takedown, each a run of stops before the grip: the double leg (the level dropped, then the shot),
// the single leg, the ankle pick, the snap-down out of a collar tie, the duck under the arm; liked by the grip it lands in
const SHOT_WAYS = [[['level', 0.22], ['lunge', 0.5]], [['level', 0.18], ['single', 0.36], ['singleUp', 0.56]], [['pick', 0.45]], [['tie', 0.25], ['snap', 0.52]], [['tie', 0.22], ['duck', 0.5]]];
const SHOT_LIKES = { leg: [3, 3, 2, 0.3, 0.4], head: [0.5, 0.3, 0.3, 4, 1], waist: [1.5, 0.6, 0.3, 0.6, 3], arm: [1, 0.5, 0.3, 0.8, 3] };
// VP-3 the suplex's ways: the vertical (up, held straight up a moment, over); the quick one (straight over); the delayed
// one, held up for the house (a showy packer's); a short one, lifted only so far; a high one, up quick and dropped from the top
const SUPLEX_WAYS = [(a, t) => [[a, 0.28], [t, 0.46], [t, 0.6]], (a) => [[a, 0.5]], (a, t) => [[a, 0.2], [t, 0.34], [t, 0.74]], (a) => [[a, 0.36], [a, 0.56]], (a, t) => [[a, 0.22], [t, 0.36], [t, 0.48]]];
// VP-5, VP-8 the moments round it: the entrance (walking in, strutting, pumping the fists, pointing to the house,
// slapping the chest), the stare-down (still, bouncing, the head cocked, chin up, looking away), the corner between
// rounds (a drink, the face wiped, leant back, head down, blowing hard), the winner's celebration; EX-1 the referee watching
const ENTRANCES = ['walk', 'strut', 'pump', 'point', 'chest'], STARES = ['breathe', 'bounce', 'cock', 'chinup', 'lookaway'], CORNER = ['drink', 'wipe', 'leanback', 'headdown', 'puff'];
const CELEBRATE = ['pump', 'wide', 'point', 'chest', 'bow'], REF_WATCH = ['watch', 'refLow', 'refFold', 'refHips', 'refCrouch'];
const STYLED = new Set(['up', 'stance', 'shake', 'flexFront', 'flexBack', 'uparm', 'raiseLow', 'slump', 'tieA']); // (shown in each packer's own manner: the bodies standing on their own)
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function varietyOf(bc, who) {
  const bout = { m: [], lb: [] };
  for (const i of [0, 1]) {
    const p = PACKERS.find((x) => x.name === who.names[i]), heavy = p ? cl((p.lb - 130) / 160, 0, 1) : 0.5; bout.lb[i] = p?.lb ?? 180;
    bout.m[i] = mannerOf(`packer:${who.names[i]}`, { bulk: heavy, power: heavy, speed: 1 - heavy, confidence: p && (p.w || p.l) ? (p.w || 0) / Math.max(1, (p.w || 0) + (p.l || 0)) : 0.5, /* (no record kept on the packer since BW-2: neutral, never NaN, or every pick weighted by it falls to the first) */ form: cl(0.5 + (who.streaks?.[i] || 0) / 10, 0, 1) });
  }
  const fl = (i) => bout.m[i].flair, showy = (i, plainAt) => (n) => (plainAt.includes(n) ? 1.2 - 0.8 * fl(i) : 1 + 0.8 * fl(i));
  let corner = null;
  // VA-5 tired shows: each packer's fatigue (0 … 1) climbs through a round with the work (the one shooting or holding,
  // and the one held and fighting it, more), and comes down at the chairs between rounds, never all the way
  const tired = [0, 0], FIGHT = new Set(['engage', 'idle', 'move', 'react', 'endfight', 'end', 'ready', 'bell', 'reset', 'apart']);
  assign(bc.beats, bc.match?.seed ?? 7, (b, pick) => {
    const o = { bout, j: jitter(Math.round(b.t * 10) + 3) }, e = b.ex, t0 = tired.slice();
    if (FIGHT.has(b.kind)) for (const i of [0, 1]) { const working = b.att === i && (b.kind === 'move' || b.kind === 'idle'), fighting = b.kind === 'endfight'; tired[i] = cl(tired[i] + b.dur * (0.002 + (working ? 0.003 : 0) + (fighting ? 0.005 : 0)) * (1 - 0.3 * (bout.m[i].tempo ?? 0)), 0, 1); }
    if (b.kind === 'corner') for (const i of [0, 1]) tired[i] *= 0.55;
    o.tired = [t0, tired.slice()];
    if (b.kind === 'move' && e?.res === 'takedown') o.shot = pick(`p${e.att}`, 'shot', SHOT_WAYS.length, SHOT_LIKES[PARTS[e.move]]);
    if (b.kind === 'move' && e?.res === 'hold' && e.hold === 'suplex') o.suplex = pick(`p${e.att}`, 'suplex', SUPLEX_WAYS.length, [1.5, 1.2, 0.4 + 2 * Math.max(0, fl(e.att)), 1, 1]);
    if (b.kind === 'react' && b.pose === 'apart') o.reset = [0, 1].map((i) => pick(`p${i}`, 'reset', RESETS.length));
    if (b.kind === 'entrance') o.entrance = pick(`p${b.w}`, 'entrance', ENTRANCES.length, showy(b.w, [0]));
    if (b.kind === 'shake') o.stare = [0, 1].map((i) => pick(`p${i}`, 'stare', STARES.length, showy(i, [0, 4])));
    if (b.kind === 'corner') corner = [0, 1].map((i) => pick(`p${i}`, 'corner', CORNER.length));
    if (b.kind === 'corner' || b.kind === 'roundstats') o.corner = corner;
    if (b.kind === 'end' && b.ref === 'stop') o.tap = pick(`p${1 - b.att}`, 'tap', 3);
    if (b.kind === 'flex' || b.kind === 'flexback') o.cel = pick(`p${b.att}`, 'celebrate', CELEBRATE.length, showy(b.att, [0]));
    o.ref = pick('ref', 'watch', REF_WATCH.length);
    VARIED.set(b, o); return o;
  });
  return bout;
}
// BC-29 where on the mat each beat is, past the sport's own place (cx): a grip taken from behind (the waist, the arm) is
// the attacker going round behind the one grabbed, who stays where they were, so the pair is placed on from there (the
// shift) until they come apart again (a reset, a break settled, the walk out, the chairs). SHIFT: beat → [shift at its
// start, at its end]. And the move before each reset (BEFORE), for the break it starts from.
const SHIFT = new WeakMap(), BEFORE = new WeakMap(), RESET = new Set(['walk', 'corner', 'ready', 'shake', 'pre', 'intro', 'entrance', 'result', 'flex', 'flexback']);
export const cxFrom = (b) => (b.cxFrom ?? b.cx) + (SHIFT.get(b)?.[0] ?? 0), cxTo = (b) => b.cx + (SHIFT.get(b)?.[1] ?? 0);
export function shiftsOf(bc) {
  let shift = 0, prev = null;
  for (const b of bc.beats) {
    const s0 = shift;
    if (b.kind === 'move' && b.ex?.res === 'takedown' && b.swap !== b.swapFrom) { // (stays put: the attacker goes round)
      const d = 1 - b.att, f = placePair(b.from, b.attFrom, (b.cxFrom ?? b.cx) + s0, b.swapFrom), t = placePair(b.pose, b.att, b.cx, b.swap);
      shift = cl(f.j[d][HIP][0] - t.j[d][HIP][0], -26 - b.cx, 26 - b.cx);
    } else if (b.kind === 'react' && prev && isEscape(prev)) { // (settling apart about where the break left them, not back to the sport's place)
      BEFORE.set(b, prev); const E = escEnd(prev), ap = placePair(b.pose, b.att, b.cx, b.swap), mid = (P) => (P.j[0][HIP][0] + P.j[1][HIP][0]) / 2;
      shift = cl(mid(E) - mid(ap), -26 - b.cx, 26 - b.cx);
    } else if (RESET.has(b.kind)) shift = 0; // (back to the sport's place: the walk out, the chairs)
    SHIFT.set(b, [s0, shift]); prev = b;
  }
}
// the idles of this moment as the bout's picks have them (laid over packers()' own)
function variedWigs(b, k, P) {
  const V = VARIED.get(b); if (!V) return P.wig;
  const wig = P.wig.slice(), s = k * b.dur;
  if (b.kind === 'react' && b.pose === 'apart' && V.reset && s > 0.35 && s < b.dur - 0.25) for (const i of [0, 1]) wig[i] = RESETS[V.reset[i]];
  if (b.kind === 'entrance' && V.entrance != null && wig[b.w] !== 'breathe') { const way = ENTRANCES[V.entrance], u = s / Math.max(0.1, b.dur - 1.7); wig[b.w] = u >= 1 ? wig[b.w] : way === 'strut' ? 'strut' : way === 'walk' ? 'walk' : u > 0.35 && u < 0.65 ? way : 'walk'; }
  if ((b.kind === 'corner' && s > 3.2) || b.kind === 'roundstats') if (V.corner) for (const i of [0, 1]) wig[i] = CORNER[V.corner[i]];
  if ((b.kind === 'flex' || b.kind === 'flexback') && V.cel != null && s > 0.45) wig[b.att] = CELEBRATE[V.cel];
  return wig;
}
// each packer's joints at this moment: their idle, at their own tempo, in their own manner (VA-2, VA-3)
// fade: [the idle each was in before, how far into the new one (0 … 1)] while one idle gives way to another: the two
// mixed, so a gesture or a reset is eased in and out, never switched on
function bodies(b, P, sec, hype, fade = null) {
  const V0 = VARIED.get(b), k = cl((sec - b.t) / Math.max(0.01, b.dur), 0, 1);
  // (VA-5 the more tired, the lower the carriage and the harder the breathing)
  const m = (V0?.bout.m || [null, null]).map((x, i) => { const f = V0?.tired ? V0.tired[0][i] + (V0.tired[1][i] - V0.tired[0][i]) * k : 0; return f > 0.02 ? { ...(x || {}), carriage: (x?.carriage ?? 0) - 1.1 * f, tired: f } : x; });
  return [0, 1].map((i) => { const tempo = 1 + 0.15 * (m[i]?.tempo ?? 0), at = (w) => idle(P.j[i], w, sec * tempo, i * 2.3 + 0.7, hype, m[i]);
    const j = fade && fade[0][i] !== P.wig[i] && fade[1][i] < 1 ? mix(at(fade[0][i]), at(P.wig[i]), ease(fade[1][i])) : at(P.wig[i]);
    return m[i] && STYLED.has(P.fig[i]) ? styled(j, m[i], null, Z, P.dir[i]) : j; }); // (AN-41 not snapped to the pixel: a slow idle snapped holds still for frames, then jumps a pixel)
}

// FT-3 the grips landing: a packer in a hold has each hand that is near the other's body (the neck, the head, an elbow,
// the waist, a knee) put on it, the arm's lengths kept, so a grip is on them whatever the two bodies' sizes, manners and
// idles have done to where the drawn hand was. (Only figures that hold someone, from the grips, holds and ends.)
const GRIPPING = new Set(Object.entries(PAIRS).filter(([k]) => /^(grip|hold|end|air|top):|^(tie|snap|single|pick)$/.test(k)).flatMap(([k, P]) => (k === 'tie' ? [P.a[0], P.d[0]] : [P.a[0]])));
const ON = [NECK, HEAD, EB, EF, HIP, KB, KF];
function gripped(P, J) {
  return J.map((mine, i) => {
    const gw = P.grip ? P.grip[i] : GRIPPING.has(P.fig?.[i]) ? 1 : 0; if (gw <= 0) return mine; // (P.grip: how far each has hold, eased through a blend: AN-43)
    const them = J[1 - i]; let out = mine;
    for (const [hand, side] of [[HB, 'B'], [HF, 'F']]) {
      // (AN-41 the spot taken is the near joints weighed by how near each is, not the nearest one alone: as the idles move
      // them, the nearest flicked from one joint to the next and the arm jittered between them)
      const R = 3.2 * Z; let wx = 0, wy = 0, ws = 0, bd = Infinity;
      for (const n of ON) { const d = Math.hypot(them[n][0] - out[hand][0], them[n][1] - out[hand][1]); bd = Math.min(bd, d); if (d >= R) continue; const w = (1 - d / R) ** 4; wx += them[n][0] * w; wy += them[n][1] * w; ws += w; }
      if (ws > 0 && bd > 0.6) { const k = gw * Math.min(1, (R - bd) / (0.25 * R)), at = [wx / ws, wy / ws]; out = reach(out, side, [out[hand][0] + (at[0] - out[hand][0]) * k, out[hand][1] + (at[1] - out[hand][1]) * k], { lean: 0 }); }
    }
    return out;
  });
}
// ---------- placing the pair ----------
// → [packer 0's joints, packer 1's], who is in front, and each one's idle, for pose `key` with `att` attacking at mat x `cx`
export function placePair(key, att, cx, swap = false) {
  const P = PAIRS[key] || PAIRS.stance;
  if (P.final) { // the winner (att) in the middle facing the stands; the loser by their own chair
    const w = att, l = 1 - w, j = [], fig = [], dir = [], wig = [];
    j[w] = place(F[P.a[0]], MID, GROUND, 1, Z); fig[w] = P.a[0]; dir[w] = 1; wig[w] = P.wig[0];
    j[l] = place(F[P.d[0]], P.d[1 + l], GROUND, l === 0 ? (P.d[0] === 'sitHead' ? 1 : -1) : (P.d[0] === 'sitHead' ? -1 : 1), Z); fig[l] = P.d[0]; dir[l] = (l === 0 ? -1 : 1) * (P.d[0] === 'sitHead' ? -1 : 1); wig[l] = P.wig[1];
    return { j, front: w, wig, fig, dir };
  }
  const flip = P.home ? 1 : (att === 0 ? 1 : -1) * (swap ? -1 : 1), x0 = P.home ? 0 : MID + cx;
  const at = ([fig, x, dir]) => place(F[fig], P.home ? x : x0 + x * flip * Z, GROUND, dir * flip, Z);
  const A = at(P.a), Dj = at(P.d), [wa, wd] = P.wig, mine = (x, y) => (P.home || att === 0 ? [x, y] : [y, x]);
  const front = P.home ? 1 : (P.front === 'd') === (att === 0) ? 1 : 0;
  // (and each packer's figure and the way it faces, for its head)
  // (the head always faces the way its body does; the attacker's near arm over the defender, when the defender is in front)
  return { j: mine(A, Dj), front, wig: mine(wa, wd), fig: mine(P.a[0], P.d[0]), dir: mine(P.a[2] * flip, P.d[2] * flip), wrap: P.front === 'd' && !P.home ? att : null };
}
// how far a beat has moved its pose along: in steps of a twenty-fourth of a second (it was an eighth: more in-between
// frames now, the same timing and the same places)
const STEP = 24;
const ease = (t) => t * t * (3 - 2 * t);
// (the steps stay low-res, but are taken along an eased curve: slow out of the old pose, quick through the middle, slow into the new: AN-2)
const stepped = (k, dur) => ease(Math.min(1, Math.floor(k * dur * STEP + 1e-6) / Math.max(1, dur * STEP - 1))); // (AN-41 the 1e-6: a frame landing a hair under its step by rounding held the last frame, then jumped two)
// A figure turning round (AN-5): never mirrored in a frame. The first half it turns from facing one way to square on to
// us, the pose blending toward the new one in its own body; at square on it is handed to the new facing; the second half
// it turns on round into it. j0, j1: the figure's joints before and after, d0, d1 their facings; u how far through.
// → { j, dir, turn } (turn: how far it is turned toward us, for person())
const mirrorAt = (J) => { const cx = J[HIP][0]; return J.map(([x, y]) => [2 * cx - x, y]); };
export function turning(j0, j1, d0, d1, u) {
  if (d0 === d1 || u <= 0 || u >= 1) return { j: mix(j0, j1, u), dir: u >= 0.5 ? d1 : d0, turn: 0 };
  const sq = Math.sin(Math.PI * u) * (Math.PI / 2); // (0 → square on → 0)
  return u < 0.5 ? { j: mix(j0, mirrorAt(j1), u), dir: d0, turn: sq } : { j: mix(mirrorAt(j0), j1, u), dir: d1, turn: sq };
}
// both packers from pair pose A to B (u: how far), each turning round where their facing changes (AN-5) → a result's j, dir, turn
const turnPair = (A, B, u, only = [0, 1]) => { const T = [0, 1].map((i) => (only.includes(i) ? turning(A.j[i], B.j[i], A.dir[i], B.dir[i], u) : { j: mix(A.j[i], B.j[i], u), dir: (u < 0.5 ? A : B).dir[i], turn: 0 })); return { j: T.map((t) => t.j), dir: T.map((t) => t.dir), turn: T.map((t) => t.turn) }; };
// ---------- in between: the frames between two poses (AN-1, AN-2, on the mat) ----------
// Every figure is in one posture, by its drawing: in the air, on its back, on its front, low (sat on the mat, across
// another, down on the chest, tucked), on its knees (kneeling, on all fours), crouched, or standing. A blend between
// postures more than a step apart goes through the ones between, as a body does: up off the back by sitting up, or
// rolling back over the shoulder onto all fours; up off the front by pushing up; up off the knees one knee at a time;
// and down the same ways in reverse. Which way is picked from the two poses (the way the body travels: a roll is over
// the shoulder the head is on, toward where it is going) and the beat's seed, so a get-up is not the same each time.
const LEVEL = { back: 1, front: 1, low: 2, knees: 3, crouch: 4, stand: 5 };
const BRIDGE = { tuck: 1.5, backUp: 1.2, sitUp: 2, pushUp: 2, allFours: 3, kneel: 3, kneelUp: 3.5 }; // (each bridge's level)
export function posture(fig) {
  if (/^tuck/.test(fig)) return 'low';
  const p = F[fig] || F.stance, hip = p[HIP][1], feet = Math.min(p[FB][1], p[FF][1]), kn = Math.max(p[KB][1], p[KF][1]);
  if (hip <= -12 || (feet < -3 && hip < -10)) return 'air';
  if (LIE[fig] === 'up') return hip > -4 ? 'back' : 'low';
  if (LIE[fig] === 'down') return hip > -3 ? 'front' : 'low';
  if (hip > -4 || (hip > -4.6 && kn < -1.5)) return 'low';
  if (kn > -1.5 && hip > -8) return 'knees';
  return hip > -8.5 || p[NECK][1] > -13 ? 'crouch' : 'stand';
}
// the bridge figures from fig0 (posture c0) to fig1: way +1 if the body travels the way fig0 faces, -1 behind it
export function bridgeFigs(fig0, fig1, way, seed) {
  const c0 = posture(fig0), c1 = posture(fig1);
  if (c0 === 'air' || c1 === 'air' || c0 === c1) return [];
  if (LEVEL[c0] === 1 && LEVEL[c1] === 1) return ['tuck']; // (back to front, or front to back: a roll)
  const up = LEVEL[c1] > LEVEL[c0], [lowFig, lowC] = up ? [fig0, c0] : [fig1, c1], lo = LEVEL[lowC], hi = Math.max(LEVEL[c0], LEVEL[c1]);
  if (hi - lo < 2) return [];
  const pick = (ways) => ways[Math.floor(hash(seed) * ways.length) % ways.length];
  // (the way up from the low one; down is the same, backwards)
  const chain = lowC === 'back' ? ((up ? way : -way) < 0 ? ['tuck', 'allFours', 'kneelUp'] : pick([['sitUp', 'kneelUp'], ['sitUp', 'kneel', 'kneelUp'], ['backUp', 'sitUp', 'kneelUp']]))
    : lowC === 'front' ? pick([['pushUp', 'allFours', 'kneelUp'], ['pushUp', 'kneelUp'], ['pushUp', 'kneel', 'kneelUp']])
    : lowC === 'low' ? (LIE[lowFig] === 'down' ? pick([['allFours', 'kneelUp'], ['pushUp', 'kneelUp']]) : pick([['sitUp', 'kneelUp'], ['kneel', 'kneelUp']]))
    : pick([['kneelUp'], ['kneel', 'kneelUp']]);
  const keep = chain.filter((f) => BRIDGE[f] > lo && BRIDGE[f] < hi);
  return up ? keep : keep.reverse();
}
// one figure along a run of key poses ({ j, dir, fig }), at u: at an even speed through the keys (each stretch timed by
// how far the body moves in it), turning round where the facing changes (AN-5)
const keyDist = (a, b) => { const B = a.dir === b.dir ? b.j : mirrorAt(b.j); let d = 0; for (let n = 0; n < 11; n++) d += Math.hypot(a.j[n][0] - B[n][0], a.j[n][1] - B[n][1]); return Math.max(0.5, d / 11); };
function along(keys, u) {
  if (keys.length === 2) { const T = turning(keys[0].j, keys[1].j, keys[0].dir, keys[1].dir, u); return { ...T, fig: (u < 0.5 ? keys[0] : keys[1]).fig }; }
  const len = keys.slice(1).map((k, n) => keyDist(keys[n], k)), all = len.reduce((a, x) => a + x, 0);
  let at = u * all, n = 0; while (n < len.length - 1 && at > len[n]) { at -= len[n]; n++; }
  const v = Math.max(0, Math.min(1, at / len[n])), T = turning(keys[n].j, keys[n + 1].j, keys[n].dir, keys[n + 1].dir, v);
  return { ...T, fig: (v < 0.5 ? keys[n] : keys[n + 1]).fig };
}
// one figure from (j0, d0, f0) to (j1, d1, f1), through its bridges → the keys
function bridgeKeys(j0, d0, f0, j1, d1, f1, seed) {
  const x0 = j0[HIP][0], x1 = j1[HIP][0], way = Math.sign(x1 - x0) * d0 || 1, figs = bridgeFigs(f0, f1, way, seed), n = figs.length;
  const mid = figs.map((f, i) => { const x = x0 + ((x1 - x0) * (i + 1)) / (n + 1), dir = i < n / 2 ? d0 : d1; return { j: place(F[f], x, GROUND, dir, Z), dir, fig: f }; });
  return [{ j: j0, dir: d0, fig: f0 }, ...mid, { j: j1, dir: d1, fig: f1 }];
}
// both packers from pair pose A to B, each through their own bridges → { j, dir, turn, fig }
function bridgedPair(A, B, u, seed = 0, only = [0, 1]) {
  const T = [0, 1].map((i) => (only.includes(i) ? along(bridgeKeys(A.j[i], A.dir[i], A.fig[i], B.j[i], B.dir[i], B.fig[i], seed + i * 17), u) : { j: mix(A.j[i], B.j[i], u), dir: (u < 0.5 ? A : B).dir[i], turn: 0, fig: (u < 0.5 ? A : B).fig[i] }));
  return { j: T.map((t) => t.j), dir: T.map((t) => t.dir), turn: T.map((t) => t.turn), fig: T.map((t) => t.fig), grip: [0, 1].map((i) => (GRIPPING.has(A.fig[i]) ? 1 - u : 0) + (GRIPPING.has(B.fig[i]) ? u : 0)) }; // (the grips let go and taken eased with it, never switched with the figure)
}
const seedOf = (b) => Math.round(b.t * 7.3) + (b.ex?.i ?? 0);
// how far a beat's blend has got; a blend with in-betweens to go through takes longer (a third of a second each, as
// long as the beat allows): getting up off the back is not done in the time it takes to shift a grip
function transit(b, k, extra = 0) {
  if (b.kind === 'walk' || b.kind === 'move') return stepped(k, b.dur);
  const secs = Math.min(b.dur, (b.kind === 'react' ? 1.1 : 0.45) + 0.32 * extra); // (recovering from a break takes a while)
  return stepped(Math.min(1, (k * b.dur) / secs), secs);
}
const bridgesIn = (A, B) => Math.max(...[0, 1].map((i) => bridgeFigs(A.fig[i], B.fig[i], Math.sign(B.j[i][HIP][0] - A.j[i][HIP][0]) * A.dir[i] || 1, 0).length));
// who wears which face (BC-24): in a hold going on, held, and fought out at the finish, the one held in agony and the
// one holding straining; in a hold being escaped or reversed, the same until the break. → [mood of 0, mood of 1]
export function moodsOf(b, k) {
  const e = b.ex, set = (a) => { const m = [null, null]; m[a] = 'strain'; m[1 - a] = 'agony'; return m; };
  if (b.kind === 'endfight' || b.kind === 'end') return set(b.att);
  if (b.kind === 'idle' && /^(hold|end):/.test(String(b.pose))) return set(b.att);
  if (b.kind === 'move' && e && (e.res === 'hold' || e.res === 'finish') && k > 0.4) return set(e.att);
  if (b.kind === 'move' && e && e.depth > 0 && (e.res === 'escape' || e.res === 'reverse') && k > 0.2 && k < 0.45) return set(e.att);
  return [null, null];
}
// the packers at this moment
function packers(b, k, sec) {
  const before = BEFORE.get(b), from = before && b.from !== before.from && isEscape(before) ? escEnd(before) : placePair(b.from, b.attFrom, cxFrom(b), b.swapFrom), to = placePair(b.pose, b.att, cxTo(b), b.swap);
  let j;
  if (b.kind === 'walk' && b.from === 'sit') { // up off the chair, then out to the middle
    const v = placePair('corner', b.att, b.cx), s = k * b.dur, u = stepped(Math.min(1, s / 0.5), 0.5), w = stepped(Math.max(0, Math.min(1, (s - 0.5) / (b.dur - 0.5))), b.dur - 0.5);
    const T = u < 1 ? turnPair(from, v, u) : turnPair(v, to, w);
    return { ...T, front: to.front, wig: u < 1 ? ['breathe', 'breathe'] : ['walk', 'walk'], fig: u < 0.5 ? from.fig : to.fig };
  }
  if (b.kind === 'entrance') { // BC-25 in from the tunnel in the robe, down the aisle to the chair (a fist up to the crowd on the way), turned and sat
    const w = b.w, s = k * b.dur, walk = b.dur - 1.7, x0 = from.j[w][HIP][0], chair = to.j[w][HIP][0], way = Math.sign(chair - x0) || 1, stop = chair - way * 5;
    const u = stepped(Math.min(1, s / walk), walk), v = stepped(Math.max(0, Math.min(1, (s - walk - 0.3) / 0.9)), 0.9), at = place(F.up, x0 + (stop - x0) * u, GROUND, way, Z);
    const j = from.j.slice(), dir = from.dir.slice(), turn = [0, 0], fig = from.fig.slice(), wig = from.wig.slice();
    if (s < walk) { j[w] = at; dir[w] = way; fig[w] = 'up'; wig[w] = u > 0.45 && u < 0.65 ? 'pump' : 'walk'; }
    else { const T = turning(at, to.j[w], way, to.dir[w], v); j[w] = T.j; dir[w] = T.dir; turn[w] = T.turn; fig[w] = v < 0.5 ? 'up' : to.fig[w]; wig[w] = v < 1 ? 'breathe' : to.wig[w]; }
    return { j, dir, turn, fig, wig, front: to.front };
  }
  if (b.kind === 'shake') { // VP-8 boxing's stare-down first: in nose to nose, held, then back a step for the handshake
    const st = placePair('stare', b.att, b.cx), s = k * b.dur, u = stepped(Math.min(1, s / 0.35), 0.35), v = stepped(cl((s - b.dur * 0.5) / 0.4, 0, 1), 0.4);
    const T = v <= 0 ? turnPair(from, st, u) : turnPair(st, to, v), V = VARIED.get(b);
    return { ...T, front: to.front, wig: v >= 1 ? to.wig : u >= 1 && v <= 0 && V?.stare ? V.stare.map((n) => STARES[n]) : ['breathe', 'breathe'], fig: v < 0.5 ? st.fig : to.fig };
  }
  if (b.kind === 'result') { // up off the mat beside the referee, the wrist taken, then the arm raised
    const lo = placePair('raiseLow', b.att, b.cx, b.swap), s = k * b.dur, a = stepped(Math.min(1, s / 0.9), 0.9), r = stepped(Math.max(0, Math.min(1, (s - 1.1) / 0.5)), 0.5); // (up off the mat through its in-betweens)
    const T = a < 1 ? bridgedPair(from, lo, a, seedOf(b)) : bridgedPair(lo, to, r, seedOf(b));
    return { ...T, front: to.front, wig: to.wig };
  }
  if (b.kind === 'flex' || b.kind === 'flexback') { // the winner turns quickly; the loser trudges to the chair (or sits)
    const w = b.att, fast = stepped(Math.min(1, (k * b.dur) / 0.45), 0.45), slow = b.kind === 'flex' ? stepped(Math.min(1, (k * b.dur) / 2.8), 2.8) : stepped(Math.min(1, (k * b.dur) / 0.6), 0.6);
    const at = (i) => (i === w ? fast : slow);
    const T = [0, 1].map((i) => turning(from.j[i], to.j[i], from.dir[i], to.dir[i], at(i)));
    return { j: T.map((x) => x.j), front: w, wig: [0, 1].map((i) => (i !== w && b.kind === 'flex' && slow < 1 ? 'walk' : to.wig[i])), fig: [0, 1].map((i) => (at(i) >= 0.5 ? to.fig : from.fig)[i]), dir: T.map((x) => x.dir), turn: T.map((x) => x.turn) };
  }
  if (b.kind === 'circle') return circleOut(b, k, from, to);
  if (b.kind === 'ringout') return ringOut(b, k, from, to);
  if (b.kind === 'recenter') return recenter(b, k, from, to);
  if (isEscape(b)) return breakOut(b, k, from, to);
  if (b.kind === 'move' && b.ex?.res === 'takedown' && b.swap !== b.swapFrom) return roundBehind(b, k, from, to);
  if (b.kind === 'move' && b.ex?.res === 'reverse') return reverseOut(b, k, from, to);
  const air = b.kind === 'move' && b.ex?.res === 'hold' && PAIRS[`air:${b.ex.hold}`] ? `air:${b.ex.hold}` : null; // (a slam: up, then down)
  const via = b.kind === 'move' && b.ex?.res === 'takedown' ? 'lunge' : air || (b.kind === 'corner' ? VIA.corner : null), split = 0.5;
  if (via && b.kind === 'corner') { // walk back to the chair (2.5s), facing the way they walk, then turn and sit
    const v = placePair(via, b.att, b.cx), w = stepped(Math.min(1, (k * b.dur) / 2.5), 2.5), s = stepped(Math.max(0, Math.min(1, (k * b.dur - 2.5) / 0.6)), 0.6);
    const way = [0, 1].map((i) => Math.sign(v.j[i][HIP][0] - from.j[i][HIP][0]) || v.dir[i]), walkTo = [0, 1].map((i) => place(F.up, v.j[i][HIP][0], GROUND, way[i], Z));
    j = [0, 1].map((i) => (w < 1 ? mix(from.j[i], walkTo[i], w) : mix(walkTo[i], to.j[i], s)));
    const dir = w < 1 || s < 0.5 ? way.slice() : to.dir.slice(), turn = [0, 0];
    if (w >= 1) for (const i of [0, 1]) if (way[i] !== to.dir[i]) { const T = turning(walkTo[i], to.j[i], way[i], to.dir[i], s); j[i] = T.j; dir[i] = T.dir; turn[i] = T.turn; } // (turned round to sit)
    return { j, front: to.front, wig: w < 1 ? ['walk', 'walk'] : to.wig, fig: w < 1 || s < 0.5 ? v.fig : to.fig, dir, turn };
  }
  const tk = transit(b, k, via ? 0 : bridgesIn(from, to));
  let viaT = null;
  if (via) {
    // the stops on the way, each [pair pose, how far through the beat it is reached]: a takedown, as the reference's
    // double leg, drops its level first and then shoots; a slam with a top (the vertical suplex) is lifted, held
    // straight up a moment, then falls; any other slam goes up and down
    const top = air && PAIRS[`top:${b.ex.hold}`] ? `top:${b.ex.hold}` : null, V = VARIED.get(b);
    const chain = b.ex?.res === 'takedown' ? SHOT_WAYS[V?.shot ?? 0] : top ? (b.ex.hold === 'suplex' ? SUPLEX_WAYS[V?.suplex ?? 0](air, top) : [[air, 0.28], [top, 0.46], [top, 0.6]])
      : [[via, air && V ? 0.42 + 0.16 * (V.j.tempo - 0.85) / 0.3 : split]]; // (a slam up and down, at its own pace)
    const frames = [from, ...chain.map(([key]) => placePair(key, b.att, cxFrom(b), b.swapFrom)), to], times = [0, ...chain.map(([, u]) => u), 1];
    if (air && V) { // FT-8 a heavier one is lifted lower (a lighter one higher), by how much heavier than the one lifting
      const d = 1 - b.att, drop = cl((V.bout.lb[d] / V.bout.lb[b.att] - 1) * 14, -3, 7);
      chain.forEach(([key], n) => { if (/^(air|top):/.test(key)) frames[n + 1] = { ...frames[n + 1], j: frames[n + 1].j.map((J, i) => (i === d ? J.map(([x, y]) => [x, y + drop]) : J)) }; });
    }
    let n = 0; while (n < times.length - 2 && tk >= times[n + 1]) n++;
    viaT = bridgedPair(frames[n], frames[n + 1], Math.min(1, (tk - times[n]) / (times[n + 1] - times[n])), seedOf(b) + n * 5); j = viaT.j;
  }
  else { viaT = bridgedPair(from, to, tk, seedOf(b)); j = viaT.j; } // (every blend through its in-betweens)
  const walking = b.kind === 'walk' && tk < 1;
  const late = tk >= 0.5, dir = viaT.dir.slice(), turn = viaT.turn.slice();
  if (b.kind === 'react' && b.pose === 'apart') { // (reset after a break, each their own way, laid over the blend into the crouch: AP-3)
    const s = k * b.dur;
    if (s > 0.35 && s < b.dur - 0.25) return { j, front: to.front, wig: [0, 1].map((i) => RESETS[Math.floor(hash(Math.round(b.t * 10) * 3 + i) * RESETS.length)]), fig: viaT.fig, dir, turn, wrap: to.wrap };
  }
  return { j, front: late ? to.front : from.front, wig: walking ? ['walk', 'walk'] : tk < 1 ? ['breathe', 'breathe'] : to.wig, fig: viaT.fig, dir, turn, wrap: late ? to.wrap : from.wrap };
}

// A break (BC-17): what was being done happens first (the grab lands; the hold goes on, a slam up and down onto the
// mat; the hold goes deeper), then the escaper breaks out with their momentum: from the mat, a roll over the shoulder
// (to the far side or out their own); from up over the shoulder, over and down the far side; standing, ducking through
// to the far side or driving out forward. The attacker, losing it, sprawls after them.
const TUCK_R = 4;
const rolled = (J, cx, cy, th) => { const c = Math.cos(th), s = Math.sin(th); return J.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const tuckFig = (th) => ['tuck', 'tuckD', 'tuckF', 'tuckU'][Math.round(((th % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 2)) % 4];
// The first part of a break or a reversal: the move going on, as it would (the grab lands; the hold goes on, a slam up
// and down; the hold goes deeper), from the attacker `a`, in time to `held` of the beat. → { vias, tk, done } (done:
// the pair at that moment, while it is still going on; else null)
function moveOn(b, k, from, a, held, times1, times2) {
  const e = b.ex, keys = e.depth === 0 ? [`grip:${PARTS[e.move]}`] : e.depth === 1 ? [PAIRS[`air:${e.hold}`] ? `air:${e.hold}` : null, `hold:${e.hold}`].filter(Boolean) : [`end:${e.hold}`];
  const vias = keys.map((key) => placePair(key, a, cxFrom(b), b.swapFrom)), tk = stepped(k, b.dur), frames = [from, ...vias], times = vias.length === 1 ? times1 : times2;
  if (tk >= held) return { vias, tk, done: null };
  let n = 0; while (n < times.length - 1 && times[n + 1] <= tk) n++;
  const A = frames[n], Bf = frames[Math.min(n + 1, frames.length - 1)], u = n + 1 < times.length ? Math.min(1, (tk - times[n]) / (times[n + 1] - times[n])) : 1, P = u < 0.5 ? A : Bf;
  return { vias, tk, done: { ...bridgedPair(A, Bf, u, seedOf(b) + n), front: P.front, wig: Bf.wig, wrap: P.wrap } };
}
// An escape (BC-17), in order: the attacker's move played out to its end, in its own time (as long as it takes when it
// lands: ATTEMPT), and held there a moment; then the defender's escape from that spot, with the momentum, one of the
// ways that fits where they are (picked by the seed): standing, driving out or ducking through, or spinning out; on the
// back, rolling back over the shoulder, or shrimping out along the mat and sitting up; face down or on the knees,
// sitting out (sitting through, turned away) and up, standing up out of it a knee at a time, or rolling; carried over
// the shoulders (the fireman's rack), tumbling off over the back and rolling out. Each way ends in its own place (BC-28:
// escEnd), not one pose for all: low and moving away from a standing escape, coming up off a knee from the mat. The
// attacker reacts at the same time, losing it: stumbling forward from standing, down on the hands from the mat, dropped
// to a knee as the weight goes off the shoulders.
export const ESCAPES = { stand: ['drive', 'spin'], back: ['roll', 'shrimp'], front: ['sitout', 'standup', 'roll'], knees: ['sitout', 'standup'], low: ['roll', 'standup'], crouch: ['drive', 'spin'], air: ['drive'] };
export const ATTEMPT = { grab: 0.6, on: 0.8, slam: 1.3 }, DWELL = 0.3; // (seconds: a grab landing, a hold going on or deeper, a slam up and down; then held)
export const isEscape = (b) => b.kind === 'move' && (b.ex?.res === 'block' || (b.ex?.res === 'escape' && b.ex.depth > 0));
const attemptKeys = (e) => (e.depth === 0 ? [`grip:${PARTS[e.move]}`] : e.depth === 1 ? [PAIRS[`air:${e.hold}`] ? `air:${e.hold}` : null, `hold:${e.hold}`].filter(Boolean) : [`end:${e.hold}`]);
const attemptSecs = (e) => { const n = attemptKeys(e).length; return e.depth === 0 ? ATTEMPT.grab : n > 1 ? ATTEMPT.slam : ATTEMPT.on; };
const attemptTimes = (b) => { const e = b.ex, s = attemptSecs(e), n = attemptKeys(e).length; return n > 1 ? [0, (s * 0.55) / b.dur, s / b.dur] : [0, s / b.dur]; };
export function escapeWay(b, fig) { if (OVER_SHOULDER.has(b.ex?.hold) && b.ex.depth > 0) return 'tumble'; const w = ESCAPES[posture(fig)] || ['drive']; return w[Math.floor(hash(seedOf(b) * 5 + 2) * w.length) % w.length]; }
const lastOf = (b) => placePair(attemptKeys(b.ex).at(-1), b.att, cxFrom(b), b.swapFrom);
// (CR-4 out of a grab by the element answered with: out of the arm, powered (or sped) out, untwisting it on the way down
// and turned to face; out of the leg, the leg driven back and the grabber twisted away as they switch places; out of the
// waist or the head, a sprawl or the ways the body allows)
const howOf = (b, last) => (b.ex.depth === 0 ? ({ arm: 'untwist', leg: 'switch', waist: 'sprawl' }[PARTS[b.ex.move]] || escapeWay(b, last.fig[1 - b.att])) : escapeWay(b, last.fig[1 - b.att]));
// where a break ends (BC-28): the escaper by their way out, the attacker by how they lost it; where the reset starts from
export function escEnd(b) {
  const a = b.att, d = 1 - a, last = lastOf(b), to = placePair(b.pose, b.att, cxTo(b), b.swap), how = howOf(b, last);
  const x0 = last.j[d][HIP][0], way = Math.sign(to.j[d][HIP][0] - x0) || to.dir[d], xd = x0 + way * (how === 'tumble' ? 22 : 18), xa = last.j[a][HIP][0] + way * 3;
  const fd = ['roll', 'shrimp', 'tumble'].includes(how) ? 'kneelUp' : 'stance', down = !['crouch', 'stand', 'air'].includes(posture(last.fig[a]));
  const fa = OVER_SHOULDER.has(b.ex.hold) && b.ex.depth > 0 ? 'kneel' : down ? 'allFours' : 'stagger', da = fa === 'stagger' ? way : last.dir[a];
  const j = [], fig = [], dir = []; j[d] = place(F[fd], xd, GROUND, way, Z); fig[d] = fd; dir[d] = way; j[a] = place(F[fa], xa, GROUND, da, Z); fig[a] = fa; dir[a] = da;
  return { j, fig, dir, front: d, wig: ['fight', 'fight'].map((w, i) => (i === a && fa !== 'stagger' ? 'breathe' : w)), wrap: null, how };
}
export function breakOut(b, k, from, to0) {
  const e = b.ex, d = 1 - b.att, a = b.att, times = attemptTimes(b), held = Math.min(0.7, times.at(-1) + DWELL / b.dur); // (the move at its end, held, until here; then the escape)
  const { vias, tk, done } = moveOn(b, k, from, a, held, times, times); if (done) return done;
  const last = vias.at(-1), u = (tk - held) / (1 - held), j = [], fig = [], dir = [], to = escEnd(b), how = to.how;
  const turn = [0, 0], TA = along(bridgeKeys(last.j[a], last.dir[a], last.fig[a], to.j[a], to.dir[a], to.fig[a], seedOf(b)), u); j[a] = TA.j; dir[a] = TA.dir; turn[a] = TA.turn; fig[a] = TA.fig; // (the attacker, losing it, at the same time, through their in-betweens)
  const x0 = last.j[d][HIP][0], x1 = to.j[d][HIP][0], way = to.dir[d];
  const at = (f, r, dr) => ({ j: place(F[f], x0 + (x1 - x0) * r, GROUND, dr, Z), dir: dr, fig: f }), end = { j: to.j[d], dir: to.dir[d], fig: to.fig[d] }, start = { j: last.j[d], dir: last.dir[d], fig: last.fig[d] };
  const cy = GROUND - TUCK_R * Z, ball = (x, y, th) => rolled(place(F.tuck, x, y + TUCK_R * Z, way, Z), x, y, th);
  if (how === 'roll') { // tucked (to 0.2), rolled along the mat (to 0.8), and up (to the end)
    fig[d] = u < 0.5 ? last.fig[d] : to.fig[d]; dir[d] = way;
    if (u < 0.2) { j[d] = mix(last.j[d], ball(x0, cy, 0), u / 0.2); fig[d] = 'tuck'; }
    else if (u < 0.8) { const r = (u - 0.2) / 0.6, th = 2 * Math.PI * r; j[d] = ball(x0 + (x1 - x0) * r, cy, th * way); fig[d] = tuckFig(th); }
    else j[d] = mix(ball(x1, cy, 0), to.j[d], (u - 0.8) / 0.2);
  } else if (how === 'tumble') { // off the shoulders over the back, head first, falling as it turns (to 0.4), rolled out along the mat (to 0.8), and up
    const sy = last.j[d][HIP][1], xm = x0 + (x1 - x0) * 0.35; dir[d] = way;
    if (u < 0.12) { j[d] = mix(last.j[d], ball(x0, sy, 0), u / 0.12); fig[d] = 'tuck'; }
    else if (u < 0.4) { const r = (u - 0.12) / 0.28, th = Math.PI * r; j[d] = ball(x0 + (xm - x0) * r, sy + (cy - sy) * r * r, th * way); fig[d] = tuckFig(th); }
    else if (u < 0.8) { const r = (u - 0.4) / 0.4, th = Math.PI + Math.PI * r; j[d] = ball(xm + (x1 - xm) * r, cy, th * way); fig[d] = tuckFig(th); }
    else { j[d] = mix(ball(x1, cy, 0), to.j[d], (u - 0.8) / 0.2); fig[d] = u < 0.9 ? 'tuck' : to.fig[d]; }
  } else {
    // the escaper's own key poses for the way out, then through them at an even speed
    const keys = how === 'shrimp' ? [start, { ...start, j: start.j.map(([x, y]) => [x + (x1 - x0) * 0.3, y]) }, at('sitUp', 0.5, way), end]
      : how === 'sitout' ? [start, at('postUp', 0.14, way), at('sitUp', 0.32, way), at('kneelUp', 0.62, way), end]
      : how === 'standup' ? [start, at('kneel', 0.1, last.dir[d]), at('kneelUp', 0.45, way), end]
      : how === 'sprawl' ? [start, at('sprawl', 0.12, last.dir[d]), at('sprawl', 0.22, last.dir[d]), at('kneelUp', 0.6, last.dir[d]), end]
      : how === 'untwist' ? [start, at('kneel', 0.06, last.dir[d]), at('kneel', 0.2, -last.dir[d]), at('kneelUp', 0.55, -last.dir[d]), end]
      : how === 'switch' ? [start, at('legDart', 0.1, last.dir[d]), at('stance', 0.3, last.dir[d]), at('burst', 0.65, way), end]
      : bridgeKeys(last.j[d], last.dir[d], last.fig[d], to.j[d], to.dir[d], to.fig[d], seedOf(b) + 3);
    const TD = along(keys, u); dir[d] = TD.dir; turn[d] = TD.turn; fig[d] = TD.fig; // (round as they go, never flipped)
    const arc = Math.sin(Math.PI * u), across = b.swap !== b.swapFrom, up = how === 'drive' && across ? -3 : 0; // (ducking under)
    j[d] = TD.j.map(([x, y]) => [x + (how === 'spin' ? arc * 4 * way : 0), y - arc * up]);
    if (how === 'spin') turn[d] = Math.max(turn[d], (arc * Math.PI) / 2); // (spun out, turned toward us on the way)
    if (how === 'switch') turn[a] = Math.max(turn[a], (arc * Math.PI) / 2); // (the grabber twisted away as they pass)
  }
  return { j, front: to.front, wig: u < 1 ? ['breathe', 'breathe'] : to.wig, fig, dir, turn, wrap: null, how };
}
// BC-29 a grip from behind (the waist, the arm), taken: the one grabbed stays where they are, sinking into their base,
// while the attacker shoots in and goes round behind them (behind them on the way, turning through the angles between),
// then locks it on
function roundBehind(b, k, from, to) {
  const a = b.att, d = 1 - a, tk = stepped(k, b.dur), u = ease(cl(tk / 0.75, 0, 1)), lock = cl((tk - 0.75) / 0.25, 0, 1);
  const x0 = from.j[a][HIP][0], x1 = to.j[a][HIP][0], low = place(F.lunge, x0 + (x1 - x0) * 0.35, GROUND, from.dir[a], Z), j = [], dir = [], fig = [], turn = [0, 0];
  const T = u < 0.35 ? bridgedPair(from, { ...from, j: from.j.map((J, i) => (i === a ? low : J)), fig: from.fig.map((f, i) => (i === a ? 'lunge' : f)) }, u / 0.35, seedOf(b)) : null;
  if (T) { j[a] = T.j[a]; dir[a] = from.dir[a]; fig[a] = u < 0.18 ? from.fig[a] : 'lunge'; } // (in low)
  else { const R = turning(low, to.j[a], from.dir[a], to.dir[a], (u - 0.35) / 0.65); j[a] = R.j.map(([x, y]) => [x, y - Math.sin(Math.PI * (u - 0.35) / 0.65) * 2]); dir[a] = R.dir; turn[a] = R.turn; fig[a] = u < 0.7 ? 'lunge' : to.fig[a]; } // (round behind)
  j[d] = mix(from.j[d], to.j[d], ease(cl(tk / 0.9, 0, 1))); dir[d] = from.dir[d]; fig[d] = tk < 0.5 ? from.fig[d] : to.fig[d]; // (sunk into the base, where they stood, never turned)
  if (lock > 0) j[a] = mix(j[a], to.j[a], lock);
  return { j, dir, turn, fig, front: d, wig: tk < 1 ? ['breathe', 'struggle'] : to.wig, wrap: tk > 0.75 ? to.wrap : null };
}

// A reversal (BC-21), in order: the attacker's move played out to its end and held there a moment; then the reverser
// turns it, from that spot to the start of their own move (a shot, for a grab; their grip, for a hold), both bodies
// through their in-betweens; then their move played out (a slam up and down) into their grip or hold on the one who
// was attacking. The turn is one of the ways that fits: standing, ducking under the arm and coming up behind (when
// they end the other side of the attacker), swinging wide round behind, or pivoting the attacker down and round them
// (when they stay their side); on the mat, coming over the top, or bridging up and turning in underneath.
export const TURN = 0.9; // (seconds: the reverser turning it to the start of their own move)
export function reverseOut(b, k, from, to) {
  const e = b.ex, a = e.att, r = 1 - a, times = attemptTimes(b), held = times.at(-1) + DWELL / b.dur, { vias, tk, done } = moveOn(b, k, from, a, held, times, times); if (done) return done; // (the move to its end, in its own time, held)
  const last = vias.at(-1), turned = Math.min(0.8, held + TURN / b.dur), rev = (key) => placePair(key, r, cxTo(b), b.swap);
  const start = rev(e.rev === 2 ? `grip:${PARTS[e.route]}` : 'lunge'), own = [start, ...(e.rev === 2 && PAIRS[`air:${e.revHold}`] ? [rev(`air:${e.revHold}`)] : []), to];
  if (tk >= turned) { // (their own move, played out)
    const v = ease((tk - turned) / (1 - turned)) * (own.length - 1), n = Math.min(own.length - 2, Math.floor(v)), w = v - n, P = w < 0.5 ? own[n] : own[n + 1];
    return { ...bridgedPair(own[n], own[n + 1], w, seedOf(b) + 9 + n), front: P.front, wig: w < 1 ? ['grind', 'grind'] : to.wig, wrap: P.wrap };
  }
  const u = ease((tk - held) / (turned - held)), T = bridgedPair(last, start, u, seedOf(b)), arc = Math.sin(Math.PI * u);
  const up = (f) => ['crouch', 'stand'].includes(posture(f)), side = (P) => Math.sign(P.j[r][HIP][0] - P.j[a][HIP][0]);
  const ways = up(last.fig[r]) ? (side(last) !== side(start) ? ['duck', 'spin'] : ['pivot', 'spin']) : ['over', 'bridge'];
  const how = e.depth === 0 ? COUNTER_WAY[e.route] : ways[Math.floor(hash(seedOf(b) * 3 + 1) * ways.length) % ways.length], away = side(T) || 1;
  if (how === 'duck') T.j[r] = T.j[r].map(([x, y]) => [x, y + arc * (y < GROUND - 6 * Z ? 4 : 1)]); // (head and shoulders down under the arm)
  else if (how === 'spin') { T.j[r] = T.j[r].map(([x, y]) => [x + arc * 5 * away, y - arc * 2]); T.turn[r] = Math.max(T.turn[r], (arc * Math.PI) / 2); } // (swung wide round, turned toward us on the way)
  else if (how === 'pivot') { T.j[a] = T.j[a].map(([x, y]) => [x, y + arc * 3]); T.turn[a] = Math.max(T.turn[a], (arc * Math.PI) / 2); } // (the attacker dragged down and round)
  else if (how === 'over') T.j[r] = T.j[r].map(([x, y]) => [x, y - arc * 5]); // (over the top)
  else if (how === 'sitdrop') { // (CR-3 technique against the arm: the butt dropped to the mat, legs out, taking the head down on the way)
    const sat = place(F.sitUp, T.j[r][HIP][0], GROUND, T.dir[r], Z), drop = Math.sin(Math.PI * Math.min(1, u * 1.3));
    T.j[r] = mix(T.j[r], sat, drop * 0.85); T.j[a] = T.j[a].map(([x, y]) => [x + away * -drop * 2, y + drop * 4]);
  }
  else { for (const n of [HIP, KB, KF]) T.j[r][n] = [T.j[r][n][0], T.j[r][n][1] - arc * 5]; T.j[a] = T.j[a].map(([x, y]) => [x, y - arc * 2]); } // (a bridge: the hips up under them, turning in)
  return { ...T, how, front: u < 0.5 ? last.front : start.front, wig: ['grind', 'grind'], wrap: u < 0.5 ? last.wrap : start.wrap };
}

// CR-3 a counter of a grab, by the element it is countered with: technique sits through and takes the head; power
// drives the leg back and pulls the grabber's waist round past; speed spins round behind for the leg; agility ducks
// under and binds the arm
const COUNTER_WAY = ['pivot', 'spin', 'sitdrop', 'duck']; // (by the part countered through: waist, leg, head, arm)

// ---------- AN-26 keyed motion: anticipation, squash and stretch, follow-through ----------
// A figure keyed in time: each key { t (0 … 1 of the beat), fig, x (its hips' place), dir, sq (squash < 1 < stretch,
// about the feet, the body widening as it squashes so its volume reads as kept), dy (off the mat), lean (the top of the
// body pushed the way it faces, px) }. Between keys it eases (slow out, slow in) and turns round rather than flipping.
function shaped(fig, x, dir, sq = 1, dy = 0, lean = 0) {
  const J = place(F[fig] || F.stance, x, GROUND, dir, Z), hx = J[HIP][0], wide = 1 + (1 - sq) * 0.6;
  return J.map(([px, py], n) => [hx + (px - hx) * wide + (TOP.includes(n) ? lean * dir : 0), GROUND + (py - GROUND) * sq - dy]);
}
function keyed(keys, u) {
  let n = 0; while (n < keys.length - 2 && u >= keys[n + 1].t) n++;
  const A = keys[n], B = keys[n + 1], v = ease(cl((u - A.t) / Math.max(1e-6, B.t - A.t), 0, 1)), jA = A.j || shaped(A.fig, A.x, A.dir, A.sq, A.dy, A.lean), jB = B.j || shaped(B.fig, B.x, B.dir, B.sq, B.dy, B.lean);
  return { ...turning(jA, jB, A.dir, B.dir, v), fig: v < 0.5 ? A.fig : B.fig };
}
// both packers by their keys → a pair at u
const keyedPair = (K, u, o = {}) => { const T = K.map((ks) => keyed(ks, u)); return { j: T.map((x) => x.j), dir: T.map((x) => x.dir), turn: T.map((x, i) => Math.max(x.turn, o.turn?.[i] ?? 0)), fig: T.map((x) => x.fig), front: o.front ?? 1, wig: o.wig || ['fight', 'fight'], wrap: null }; };
const hipX = (P, i) => P.j[i][HIP][0];
// CR-2 circling (phase 0), an exchange: each packer moves the way they picked, from where they were to where the match
// has them. Speed darts in (sunk back first, stretched through, carried past and settled); agility springs back (crouched,
// up off the mat, landing heavy); power sinks low and stays there, weight down; technique steps round (up the mat and
// turned toward us on the way, the two circling each other). Both speed run right past each other and turn; the one who
// takes the aggression does it bigger.
export function circleOut(b, k, from, to) {
  const c = b.circ || { c: [-1, -1] }, u = stepped(k, b.dur), K = [], turn = [0, 0];
  for (const i of [0, 1]) {
    const el = c.c[i], x0 = hipX(from, i), x1 = hipX(to, i), d0 = from.dir[i], d1 = to.dir[i], big = c.w === i ? 1.35 : 1, mid = (x0 + x1) / 2;
    const S = (t, fig, x, dir, sq = 1, dy = 0, lean = 0) => ({ t, fig, x, dir, sq, dy, lean });
    if (el === 1) K[i] = d0 !== d1 // (speed: in; both speed, right past and round)
      ? [S(0, 'stance', x0, d0), S(0.15, 'stance', x0 - d0 * 1.5, d0, 0.86), S(0.45, 'legDart', mid, d0, 1.08, 0, 2), S(0.7, 'stance', x1 + d0 * 3, d0, 0.9, 0, 1), S(1, 'stance', x1, d1)]
      : [S(0, 'stance', x0, d0), S(0.18, 'stance', x0 - d0 * 1.5 * big, d0, 0.86), S(0.48, 'legDart', mid + d0 * 2 * big, d0, 1.08, 0, 2 * big), S(0.75, 'stance', x1 + d0 * 1.5, d0, 0.92, 0, 1), S(1, 'stance', x1, d1)];
    else if (el === 3) K[i] = [S(0, 'stance', x0, d0), S(0.2, 'stance', x0 + d0, d0, 0.8 / big, 0, 1), S(0.45, 'stance', mid, d0, 1.1, 3 * big), S(0.68, 'stance', x1 - d0 * 1.5, d0, 0.84), S(1, 'stance', x1, d1)];
    else if (el === 0) K[i] = [S(0, 'stance', x0, d0), S(0.18, 'stance', x0, d0, 1.04), S(0.5, 'levelA', mid, d0, 0.88), S(0.8, 'levelA', x1, d1, 0.9 / big), S(1, 'stance', x1, d1, 0.94)];
    else if (el === 2) { K[i] = [S(0, 'stance', x0, d0), S(0.2, 'stance', x0, d0, 0.94), S(0.55, 'stance', mid, d0, 1, 2.5), S(0.82, 'stance', x1, d1, 0.95, 0.5), S(1, 'stance', x1, d1)]; turn[i] = Math.sin(Math.PI * u) * (Math.PI / 2); }
    else K[i] = [S(0, 'stance', x0, d0), S(0.35, 'stance', mid, d0, 0.94), S(0.7, 'stance', x1, d1, 1.02), S(1, 'stance', x1, d1)]; // (called in: a shuffle in)
  }
  // (crossing, one passes in front: the one going right)
  const front = Math.sign(hipX(to, 0) - hipX(from, 0)) === 1 ? 0 : 1;
  return keyedPair(K, u, { turn, front: from.dir[0] !== to.dir[0] ? front : to.front, wig: u < 1 ? ['breathe', 'breathe'] : to.wig });
}
// OR-2 backed out of the ring: the one going out back over the line, losing balance (arms flung, the body thrown back
// past the feet), caught, and back in their crouch at the edge; the other comes up tall, the arm out to the referee
export function ringOut(b, k, from, to) {
  const w = b.att, o = 1 - w, u = stepped(k, b.dur), xw = hipX(from, w), xo = hipX(from, o), dw = from.dir[w], dO = from.dir[o], back = -dw;
  const S = (t, fig, x, dir, sq = 1, dy = 0, lean = 0) => ({ t, fig, x, dir, sq, dy, lean }), K = [];
  K[w] = [S(0, 'stance', xw, dw), S(0.12, 'stance', xw - back, dw, 0.9, 0, 2), S(0.35, 'stagger', xw + back * 7, dw, 1.05, 0, -3), S(0.55, 'stagger', xw + back * 10, dw, 0.94, 0, -1), S(0.8, 'up', xw + back * 8, dw), S(1, 'stance', hipX(to, w), to.dir[w])];
  K[o] = [S(0, 'stance', xo, dO), S(0.2, 'stance', xo, dO, 0.9), S(0.45, 'up', xo + dO * 2, dO, 1.03), S(0.8, 'up', xo + dO * 2, dO), S(1, 'stance', hipX(to, o), to.dir[o])];
  return keyedPair(K, u, { front: from.front, wig: [w === 0 ? 'breathe' : 'breathe', 'breathe'].map((x, i) => (u > 0.45 && u < 0.85 && i === o ? 'pump' : x)) });
}
// OR-3 back to the middle: up out of the crouch, walked back, and down into it again apart
export function recenter(b, k, from, to) {
  const u = stepped(k, b.dur), K = [0, 1].map((i) => { const x0 = hipX(from, i), x1 = hipX(to, i), way = Math.sign(x1 - x0) || from.dir[i];
    return [{ t: 0, fig: 'stance', x: x0, dir: from.dir[i] }, { t: 0.18, fig: 'up', x: x0, dir: way }, { t: 0.78, fig: 'up', x: x1, dir: way }, { t: 0.9, fig: 'stance', x: x1, dir: to.dir[i], sq: 0.92 }, { t: 1, fig: 'stance', x: x1, dir: to.dir[i] }]; });
  return keyedPair(K, u, { front: to.front, wig: u > 0.18 && u < 0.78 ? ['walk', 'walk'] : ['breathe', 'breathe'] });
}

// ---------- MR-3 the pair turned on the mat ----------
// The match is wrestled all round the ring, not along one line: the pair's middle anywhere in it (cx across, cz back
// into the picture) and the line between them at any angle th (0: side on, as every pose is drawn). Each pose is
// worked out side on, then turned: each body put where it is on the turned line (nearer or further across, higher up
// the picture the further back it is) and turned with it, so the two face each other, grip, throw and break out along
// it, whichever way it lies. The mat is a circle seen from above the near side: DEPTH is how flat it looks.
export const DEPTH = 18 / 62;
// Nothing is ever cut from one place to another: a beat that ends side on by the chairs or at the stands (the walk back
// between rounds, the celebration) starts where the match left them and turns them round to it as they go, over its
// first stretch (TURN_HOME seconds).
const TURN_HOME = 1.2;
export function worldOf(b, k) {
  if (!['match', 'final'].includes(b.scene)) return null;
  const fresh = PAIRS[b.from]?.home || PAIRS[b.from]?.final || b.from === 'out', home = PAIRS[b.pose]?.home || PAIRS[b.pose]?.final;
  if (fresh && home) return null;
  if (home) { const u = stepped(cl((k * b.dur) / Math.min(TURN_HOME, b.dur), 0, 1), Math.min(TURN_HOME, b.dur)); return { th: (b.thFrom ?? 0) * (1 - u), cz: (b.czFrom ?? 0) * (1 - u) }; }
  const u = stepped(k, b.dur), th0 = fresh ? b.th ?? 0 : b.thFrom ?? 0, cz0 = fresh ? b.cz ?? 0 : b.czFrom ?? 0;
  return { th: th0 + ((b.th ?? 0) - th0) * u, cz: cz0 + ((b.cz ?? 0) - cz0) * u };
}
// AG-2 a spin (an agility play): the body turned all the way round on the spot over the middle of the beat, eased in
// and out, ending as it began (a whole turn), the feet stepping it round
export const spinOf = (b, k, i) => { const s = b.spin?.[i]; if (!s) return 0; const u = cl((stepped(k, b.dur) - 0.15) / 0.7, 0, 1); return s * ease(u); };
// AG-3 turning on the feet: a body turning (the pair's line swinging round, or a spin) steps round it, a foot up at a
// time, two steps a quarter turn; only standing or crouched (on the mat they turn as they lie)
function stepRound(J, fig, turned) {
  if (!['stand', 'crouch'].includes(posture(fig)) || Math.abs(turned) < 0.05) return J;
  const ph = turned * 4, lift = 2.2 * Z / 1.8, b = Math.max(0, Math.sin(ph)) * lift, f = Math.max(0, -Math.sin(ph)) * lift;
  return J.map(([x, y], n) => [x, y - (n === FB ? b : n === KB ? b * 0.5 : n === FF ? f : n === KF ? f * 0.5 : 0)]);
}
// → each body's joints moved to its place, its ground line, how far back it is and how far it is turned
export function onMat(J, W) {
  if (!W || (Math.abs(W.th) < 1e-3 && Math.abs(W.cz) < 1e-3)) return { J, gy: [GROUND, GROUND], back: [0, 0], spin: [0, 0] };
  const mx = (J[0][HIP][0] + J[1][HIP][0]) / 2, c = Math.cos(W.th), s = Math.sin(W.th), out = { J: [], gy: [], back: [], spin: [] };
  for (const i of [0, 1]) {
    const dx = J[i][HIP][0] - mx, back = dx * s + W.cz, ox = mx + dx * c - J[i][HIP][0], oy = -back * DEPTH;
    out.J[i] = J[i].map(([x, y]) => [x + ox, y + oy]); out.gy[i] = GROUND + oy; out.back[i] = back; out.spin[i] = W.th;
  }
  return out;
}

// ---------- the people of the mat, as athletes ----------
// One of them drawn (ui/athlete.js) from joints placed on the mat's own picture (gy: the ground they stand on there),
// facing dir. fig: their figure's name (how the head sits; a figure square to the camera). cam: the camera, if it is
// not the main one (a close camera, the replays': { zoom, yaw, pitch, cx: the place along the mat it is on, gy: where
// the mat's line comes in its picture }): everyone is drawn bigger about that place, and turned as the camera has gone
// round them. o: { turn: turned toward us on their own (the referee, three-quarters on), near: stood nearer us }.
// A head side on is its drawing; square on, or seen from round the side, it is in the round. → the joints as drawn
function person(scr, J, gy, dir, look, animal, fig, sec, cam, o = {}) {
  const far = cam?.far ? -1 : 1; dir *= far; // (from the far side of the mat: left for right)
  const hx = J[HIP][0], sq = SQUARE[fig], zoom = cam?.zoom ?? 1, th = cam?.yaw ?? 0, off = cam ? (hx - cam.cx) * far : 0, depth = off * Math.sin(th) / Z + (o.near || 0);
  const x = cam ? 80 + (off * Math.cos(th) + (o.near || 0) * Math.sin(th) * Z) * zoom : hx, y = cam ? cam.gy + (gy - GROUND) * zoom + depth * Math.sin(cam.pitch) * Z * zoom : gy;
  if (o.side != null) { const up = (gy - J[HIP][1]) * zoom; const gone = scr.note('actor', Math.round(x), Math.round(y - up), { side: o.side }); scr.note('part', Math.round(x), Math.round(y - up * 2.1), { side: o.side }); if (gone) o = { ...o, only: [] }; } // (the hip and about the head: HL-12)
  const z = Z * zoom, yaw = sq ? undefined : dir * th + (o.turn || 0) + -(o.spin || 0) * dir, round = sq || Math.abs(yaw) > 0.25, shade = HEAD_LOOK.style === 'shade';
  const head = round ? { head3: head3(animal, { turn: sq ? Math.sin(sec * 1.3) * 0.5 : -(o.turn || 0) * 0.6, size: roundSize(animal) }) } : { head: (Jr) => { const px = headFor(animal, Jr, dir, fig, sec, headScale(z, animal), o.mood); return shade ? shaded(px) : px; } };
  return athlete(scr, unplace(J, hx, gy, dir * far, Z), look, { x: Math.round(x), y: Math.round(y), z, dir, plane: sq, yaw, pitch: cam?.pitch || 0, build: o.build || BUILDS.packing, only: o.only, near: o.depth || 0, hold: o.hold, join: o.join, ...head });
}
// The cameras (BC-18). The main one is side on to the mat, wide. A hold put on is watched from closer; the fight at
// the end, the pin or the tap, from close in; and a highlight in the studio show from a camera on the far side of the
// mat (everything left for right), closer than the main one. → null for the main camera
// The far arena camera (BC-24): from the back of the hall, the platform small in the middle of the picture, the stands
// round it: the entrances, the walk out, the walk back to the chairs, and now and then a shoot at neutral. The pin and the
// tap (BC-24) cut in again, to the two faces: the held one's agony, the holder's strain.
const WIDE = { zoom: 0.5, gy: 70 }, ENTRANCE_WIDE = 0.3; // (P1 the share of an entrance on the wide before the camera goes with them)
// ED-1 the cutaways between rounds: the hall wide first (both back to their chairs), each corner close, the house
export const CORNER_BANK = ['wide', 'p0', 'house', 'p1'];
export const wideShot = (b) => ['entrance', 'walk', 'corner'].includes(b.kind) || (b.kind === 'idle' && ['stance', 'apart'].includes(b.pose) && hash(Math.round(b.t * 10)) < 0.35);
export const faceShot = (b, k) => (b.kind === 'endfight' ? k > 0.3 && k < 0.78 : b.kind === 'end' ? k < 0.45 : false);
function cameraFor(b, replay, cx, J = null, k = 0) {
  const at = (zoom, gy, far = false) => ({ zoom, yaw: 0, pitch: 0, gy, cx, far });
  // P3 the end: in on the held one's face and the holder's, and (for the tap) the held one's free hand: the frame
  // takes in all three, as close as they allow
  if (b.kind === 'end' && J && faceShot(b, k)) {
    const pts = [J[1 - b.att][HEAD], J[b.att][HEAD], J[1 - b.att][HF]], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) - 6, y1 = Math.max(...ys) + 3, zoom = Math.max(1.3, Math.min(2.7, 120 / (x1 - x0 + 16), 78 / (y1 - y0 + 8)));
    return { zoom, yaw: 0, pitch: 0, gy: Math.round(62 - ((y0 + y1) / 2 - GROUND) * zoom), cx: (x0 + x1) / 2, far: replay };
  }
  if ((b.kind === 'endfight' || b.kind === 'end') && J && faceShot(b, k)) { // (in on the two heads)
    const d = J[1 - b.att][HEAD], a = J[b.att][HEAD], hx = d[0] * 0.6 + a[0] * 0.4, hy = d[1] * 0.65 + a[1] * 0.35, zoom = Math.min(2.7, 56 / (Math.abs(a[1] - d[1]) + 18), 120 / (Math.abs(a[0] - d[0]) + 30)); // (on the held one's face, the holder's in with it, as close as both allow)
    return { zoom, yaw: 0, pitch: 0, gy: Math.round(56 - (hy - GROUND) * zoom), cx: hx, far: replay };
  }
  if (b.kind === 'endfight' || b.kind === 'end') return at(1.85, 102, replay);
  if (b.kind === 'corner' && !replay && J) { // ED-1 between rounds: the hall wide, then each corner close, and the house
    const sh = shotIn(stopPlan(b.dur, CORNER_BANK, Math.round(b.t * 10)), k * b.dur).name;
    if (sh === 'p0' || sh === 'p1') { const i = sh === 'p0' ? 0 : 1; return { zoom: 2.3, yaw: 0, pitch: 0, gy: 104, cx: J[i][HIP][0] + (J[i][HIP][0] < MID ? 6 : -6), far: false }; }
    if (sh === 'house') return { zoom: 1.5, yaw: 0, pitch: 0, gy: 158, cx: MID + 20, far: true, house: true };
  }
  // P1 the entrance: the hall wide as they come out of the tunnel, then the camera with them down the aisle, close (the
  // robe, the face, the fist to the crowd), framed to the side away from their card
  if (b.kind === 'entrance' && J && k > ENTRANCE_WIDE) { const z = 2.1, hx = J[b.w][HIP][0]; return { zoom: z, yaw: 0, pitch: 0, gy: 106, cx: hx - (b.w ? 28 : -28) / z, far: false }; }
  // P5 the end of it close: the arm raised, the winner and the referee holding the wrist up (once it is up); the winner
  // celebrating; then the loser in his corner, the chair and the walk to it
  if (J && b.scene === 'final' && b.att != null) {
    const w = b.att, l = 1 - w, hx = (i) => J[i][HIP][0];
    if (b.kind === 'result' && k > 0.35) return { zoom: 1.6, yaw: 0, pitch: 0, gy: 102, cx: (hx(w) + (J[2]?.[HIP]?.[0] ?? hx(w))) / 2, far: false };
    if (b.kind === 'flex') return { zoom: 2.4, yaw: 0, pitch: 0, gy: 108, cx: hx(w), far: false };
    if (b.kind === 'flexback') return { zoom: 2.3, yaw: 0, pitch: 0, gy: 104, cx: hx(l) + (hx(l) < MID ? 6 : -6), far: false };
  }
  if (wideShot(b)) return { zoom: WIDE.zoom, yaw: 0, pitch: 0, gy: WIDE.gy, cx: MID, far: replay, wide: true };
  if (b.scene === 'pre' || b.scene === 'final') return null;
  if (replay && ['idle', 'move', 'react'].includes(b.kind)) return at(1.4, 99, true);
  if (b.kind === 'idle' && String(b.pose).startsWith('hold:')) return at(1.45, 100);
  return null;
}
// the hall and the mat as a close camera has them: the crowd soft in the dark beyond, the mat filling the floor
function closeRoom(scr, sec, hype, cam) {
  const X = (x) => Math.round(80 + (x - cam.cx) * (cam.far ? -1 : 1) * cam.zoom), Y = (y) => Math.round(cam.gy + (y - GROUND) * cam.zoom), top = Y(45);
  scr.fill(K);
  for (let row = 0; row < 7; row++) for (let n = -2; n < 36; n++) { // (the crowd, out of focus: nearer rows lower and lighter, sliding as the camera moves)
    const r = hash(row * 733 + n * 29 + 11), x = Math.round(n * 6 + (row % 2) * 3 - ((cam.cx * 0.3) % 6)), up = hype > 0.6 && r < hype * 0.6 && wave(sec, 6 + r * 4, r * 9) > 0, y = top - 44 + row * 6 - (up ? 1 : 0), c = r < 0.3 ? S : r < 0.62 ? M : r < 0.9 ? E : H;
    scr.rect(x, y + 1, 4, 4, row < 3 ? darker(c) : c); scr.rect(x + 1, y, 2, 1, row < 3 ? darker(c) : c);
  }
  scr.rect(0, top - 3, SW, 3, S); scr.rect(0, top, SW, SH - top, S); scr.rect(0, top, SW, 1, M);
  const cx = X(MID), cy = Y(73), z = cam.zoom, rx = Math.round(62 * z * Math.cos(cam.yaw)), ry = Math.round(18 * z);
  scr.ellipse(cx, cy, rx, ry, E); scr.ellipse(cx, cy, rx - Math.round(4 * z), ry - Math.round(2 * z), M);
  scr.relight(0, top, SW - 1, SH - 1, (x, y) => { const d = ((x - cx) * (x - cx)) / (46 * 46 * z * z) + ((y - cy) * (y - cy)) / (11.5 * 11.5 * z * z); return d < 0.55 ? -1 : d < 0.8 && (x + y) % 2 === 0 ? -1 : 0; });
  scr.ellipse(cx, cy, Math.round(6 * z), Math.round(2 * z), H); scr.ellipse(cx, cy, Math.round(4 * z), Math.round(z), E);
}

// The hall from the far camera: the roof's lights and the big screen hung over the ring, the stands all round rising into
// the dark, the tunnels each side, the platform small in the middle of the floor in its pool of light, and the front rows
// in shadow under the picture. spot: where a light follows someone in (an entrance), across the picture.
function arenaRoom(scr, sec, hype, cam, spot = null) {
  const X = (x) => Math.round(80 + (x - cam.cx) * (cam.far ? -1 : 1) * cam.zoom), Y = (y) => Math.round(cam.gy + (y - GROUND) * cam.zoom), z = cam.zoom, floor = Y(45) - 2;
  scr.fill(K);
  for (let x = 0; x < SW; x += 10) scr.line(x, 0, x + 5, 5, S, 1); scr.rect(0, 5, SW, 1, S); // (the roof's trusses)
  for (let i = 0; i < 9; i++) { const x = 8 + i * 18; scr.rect(x, 6, 3, 1, i % 2 ? H : W); } // (the lights along it)
  scr.rect(70, 7, 20, 9, S); scr.rect(71, 8, 18, 7, M); scr.rect(72, 9, 7, 5, wave(sec, 1.3, 0) > 0 ? E : H); scr.rect(81, 9, 7, 5, wave(sec, 1.3, 2) > 0 ? H : E); scr.rect(79, 5, 2, 2, S); // (the big screen over the ring)
  for (let row = 0; row < 8; row++) { // the stands: rows of the crowd rising into the dark, the near ones lit by the ring
    const y = 18 + row * 4, c = row < 2 ? S : row < 5 ? M : E;
    scr.rect(0, y + 3, SW, 1, row < 3 ? K : S);
    for (let n = 0; n < 54; n++) { const r = hash(row * 97 + n * 13), x = n * 3 + (row % 2), up = hype > 0.4 + r * 0.5 && wave(sec, 3 + r * 4, r * 9) > 0; scr.set(x, y + 1 - (up ? 1 : 0), r < 0.5 ? c : darker(c)); scr.set(x, y + 2, darker(c)); }
  }
  for (const side of [-1, 1]) { const tx = side < 0 ? 4 : SW - 12; scr.rect(tx, floor - 12, 8, 12, S); scr.rect(tx + 1, floor - 11, 6, 11, M); scr.rect(tx + 2, floor - 10, 4, 10, E); } // (the tunnels, lit from inside)
  scr.rect(0, floor, SW, SH - floor, S); scr.tone(0, floor + 20, SW, SH - floor - 20, 1, (x, y) => (x + y) % 2 === 0); // (the floor of the hall)
  for (let y = 45; y < 94; y++) { const f = (y - 45) / 49, x0 = 12 - 16 * f; scr.rect(X(x0), Y(y), Math.round((SW - x0 * 2) * z), 1, S); } // the platform
  scr.rect(X(-4), Y(94), Math.round(168 * z), Math.max(2, Math.round(6 * z)), E); scr.rect(X(-4), Y(94), Math.round(168 * z), 1, W);
  const cx = X(MID), cy = Y(73); scr.ellipse(cx, cy, Math.round(62 * z), Math.round(18 * z), E); scr.ellipse(cx, cy, Math.round(58 * z), Math.round(16 * z), M); scr.ellipse(cx, cy, 3, 1, H);
  scr.relight(cx - 40, cy - 14, cx + 40, cy + 14, (x, y) => { const d = ((x - cx) * (x - cx)) / (34 * 34 * z * z) + ((y - cy) * (y - cy)) / (10 * 10 * z * z); return d < 0.6 ? -1 : d < 1 && (x + y) % 2 === 0 ? -1 : 0; }); // (its pool of light)
  for (const x of [11, 149]) { const cx0 = X(x), cy0 = Y(GROUND - 9); scr.rect(cx0 - 3, cy0, 7, 1, K); scr.rect(cx0 - 3, cy0 + 1, 1, 4, K); scr.rect(cx0 + 3, cy0 + 1, 1, 4, K); scr.rect(x < MID ? cx0 - 3 : cx0 + 3, cy0 - 6, 1, 6, K); } // (the two chairs, at their corners)
  if (spot != null) scr.relight(0, 7, SW - 1, floor + 6, (x, y) => (Math.abs(x - spot) < 2 + (y - 7) * 0.2 && (x + y) % 2 === 0 ? -1 : 0)); // (the light following them in)
  for (let n = 0; n < 40; n++) { const r = hash(n * 31 + 5), x = n * 4 + Math.floor(r * 3), y = 96 + Math.floor(r * 3) - (hype > 0.5 + r * 0.5 && wave(sec, 4 + r * 3, r * 7) > 0 ? 1 : 0); scr.rect(x, y, 3, 3, K); scr.set(x + 1, y - 1, K); scr.set(x + 1, y - 1 + (r < 0.5 ? 0 : 1), S); } // (the front rows, in shadow)
}

// Robes for the entrances (BC-25): each packer comes out in a robe, their own colour, and keeps it on in the chair until
// the walk out; then it hangs on the chair back. ROBES[i]: [robe, trim].
const ROBES = [[M, W], [E, S]];
export const robed = (b) => ['entrance', 'pre', 'intro'].includes(b.kind);
const robeLook = (i) => ({ ...LOOKS[i], suit: ROBES[i][0], sleeve: ROBES[i][0], thigh: ROBES[i][0] });
// the skirt of the robe from the hips to below the knees, the belt, the lapel (J: where the joints came out on the picture)
// sway: how far the hem is left behind the walk (VA-7), in picture pixels
function robeOver(scr, J, i, zs, sway = 0) {
  const [robe, trim] = ROBES[i], kn = [(J[KB][0] + J[KF][0]) / 2, (J[KB][1] + J[KF][1]) / 2], hip = J[HIP], hem = [hip[0] + (kn[0] - hip[0]) * 1.25 + sway, hip[1] + (kn[1] - hip[1]) * 1.25 - Math.abs(sway) * 0.3];
  const band = (c, grow) => { const n = Math.max(4, Math.round(Math.hypot(hem[0] - hip[0], hem[1] - hip[1]))); for (let q = 0; q <= n; q++) { const f = q / n; scr.disc(Math.round(hip[0] + (hem[0] - hip[0]) * f), Math.round(hip[1] + (hem[1] - hip[1]) * f), Math.max(1, Math.round((1.3 + 0.4 * f) * zs)) + grow, c); } };
  band(K, 1); band(robe, 0);
  const w = [Math.round(hip[0] + (J[NECK][0] - hip[0]) * 0.25), Math.round(hip[1] + (J[NECK][1] - hip[1]) * 0.25)], r = Math.max(1, Math.round(1.6 * zs));
  scr.rect(w[0] - r, w[1], r * 2 + 1, Math.max(1, Math.round(zs / 2)), trim); // (the belt)
  scr.line(Math.round(J[NECK][0]), Math.round(J[NECK][1]), w[0], w[1], trim, 1); // (the lapel)
}

// ---------- the referee ----------
const REF_POSE = { out: 'point', idle: 'rest', watch: 'watch', start: 'point', block: 'wave', takedown: 'point', danger: 'point', escape: 'signal', points: 'signal', down: 'kneelRef', pin: 'kneelRef', close: 'watch', stop: 'wave', raise: 'signal' };
const REF_WIG = { watch: 'fight', block: 'sweep', danger: 'sweep', pin: 'slap', down: 'breathe', close: 'fight', stop: 'sweep' };
function refAt(pk, att, cx, sig, swap) {
  if (pk === 'corner' || pk === 'sit' || pk === 'center' || pk === 'shake') return [MID, GROUND - 8, 1];
  if (pk === 'flex' || pk === 'flexback') return [MID + (att === 0 ? -34 : 34), GROUND - 8, att === 0 ? 1 : -1]; // (aside, away from the loser's chair)
  const s1 = (att === 0 ? 1 : -1) * (swap ? -1 : 1);
  if (sig === 'down' || sig === 'pin') return [MID + cx - 27 * s1, GROUND - 2, s1];
  if (sig === 'raise') return [MID + cx + 4 * s1, GROUND - 1, -s1]; // (between the two, the winner's wrist in hand)
  const side = s1, near = sig === 'close' || sig === 'stop', x = MID + cx + side * (near ? 24 : 34); return [x, GROUND - (near ? 4 : 7), -side];
}
function referee(scr, b, k, sec, hype, animal, wrist, cam, J = null) {
  const [x0, y0, d0] = refAt(b.from, b.attFrom, b.cxFrom ?? b.cx, b.ref, b.swapFrom), [x1, y1, d1] = refAt(b.pose, b.att, b.cx, b.ref, b.swap);
  const m = stepped(Math.min(1, (k * b.dur) / 0.8), 0.8), x = x0 + (x1 - x0) * m + wave(sec, 0.7, 2) * 1.5, y = y0 + (y1 - y0) * m;
  // P2 never in the way of the pair: whatever the pair has spread to (a throw in the air, a body flat out), he stands
  // clear of them on his side, a step beyond the nearest of their limbs, unless his job puts him with them (down at the
  // shoulders for a pin, the winner's wrist in his hand)
  const clear = (xx) => { if (!J || ['down', 'pin', 'raise'].includes(b.ref) || ['corner', 'sit', 'center', 'shake'].includes(b.pose)) return xx;
    let lo = Infinity, hi = -Infinity; for (const P of J) for (const q of P) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); }
    const mid = (lo + hi) / 2, gap = 9; return xx >= mid ? Math.max(xx, hi + gap) : Math.min(xx, lo - gap); };
  // the start: an arm up, then swept down between them; a signal held up, then back to watching
  let sig = b.ref; if (sig === 'start') sig = k < 0.5 ? 'points' : 'start';
  if ((sig === 'takedown' || sig === 'escape' || sig === 'danger') && k > 0.85) sig = 'watch';
  // AP-5 never a swap: each signal eased in from watching over a quarter second and, once given, eased back; while
  // watching, one of several ways of it (bent with hands on knees, low with a hand down, upright with arms folded), and
  // stepping round the pair to keep a view; a change of side is a turn, not a flip
  const pName = REF_POSE[sig] || 'watch', watching = pName === 'watch' || pName === 'rest', s0 = k * b.dur;
  const wv = REF_WATCH[VARIED.get(b)?.ref ?? Math.floor(hash(Math.round(b.t * 10) + 7) * 3)], base = F[watching ? (pName === 'rest' ? 'rest' : wv) : 'watch'];
  const inW = watching ? 1 : ease(Math.min(1, s0 / 0.25)), body = watching ? base : mix(base, F[pName], inW);
  const circ = watching && b.kind !== 'pre' ? Math.sin(sec * 0.45 + b.t) * 7 : 0, xc = Math.round(clear(x + circ));
  const T = turning(place(body, xc, Math.round(y), d0, Z), place(body, xc, Math.round(y), d1, Z), d0, d1, d0 === d1 ? 1 : m), dir = T.dir;
  const j = idle(T.j, REF_WIG[sig] || 'breathe', sec, 1.3, hype);
  // pointing at who scored: the attacker's side
  if (sig === 'takedown' || sig === 'danger' || sig === 'points' && b.w != null) { const toward = (b.w === 0) === (x > MID + b.cx) ? -1 : 1; if (toward !== dir) for (const i of [EF, HF]) j[i][0] = j[NECK][0] + (j[NECK][0] - j[i][0]); }
  // the raise: the winner's wrist in the referee's hand, low and then up with it
  if (wrist && b.kind === 'result' && k * b.dur > 0.6) { j[HF] = [wrist[0], wrist[1] + 1]; j[EF] = [(j[NECK][0] + wrist[0]) / 2, Math.min(j[NECK][1] + 2, (j[NECK][1] + wrist[1]) / 2)]; }
  // three-quarters on to the camera, so both arms show in a call
  const fj = person(scr, j, Math.round(y), dir, REF_LOOK, animal, REF_POSE[sig], sec, cam, { turn: 0.6 + T.turn, build: BUILDS.kickball });
  // fingers up for the points
  if ((sig === 'takedown' || sig === 'danger' || sig === 'escape' || sig === 'points') && b.pts) for (let i = 0; i < Math.min(4, b.pts); i++) scr.set(fj[HF][0] - 1 + i, fj[HF][1] - 2 - (i % 2), W);
  scr.rect(fj[HF][0] - 1, fj[HF][1], 2, 1, E); // (the wristband)
}

// ---------- the heads ----------
// Everyone is one of the twelve animals, and the head is part of the body (pix.js figure draws and outlines it). Each
// is a side profile facing right, its snout or beak in front: w e s its colours, k a detail (an eye, a mouth), at the
// anchor [x, y] (where it sits on the head joint). Shapes first: each one should read as its animal from its outline.
const HEADS = {
  owl: { at: [4, 6], art: ['...ss.....', '..ssss....', '.ssseeee..', 'ssseewwe..', 'sseewkkwe.', 'sseewkkwe.', 'ssseewwwww', 'sssseeeww.', '.ssseeew..', '..sssee...'] },
  hog: { at: [3, 4], art: ['.ee.........', 'eeeww.......', '.ewwwwww....', 'wwwwkwwwwwwe', 'wwwwwwwwwwke', 'wwwwwwwwwwwe', '.wwwwwwwww..', '..wwwww.....'] },
  fox: { at: [3, 5], art: ['.e..e.......', '.ee.ee......', '.eeeee......', 'eeeeeee.....', 'eeeekeeee...', 'eeeeeeeeeeek', 'wwwwwwwwww..', '.wwwwww.....'] },
  ant: { at: [4, 6], art: ['....e...e..', '.....e...e.', '....e...e..', '..eeeee....', '.eeeeeee...', 'seeweeeee..', 'sseeeeeeee.', '.sseeeek.e.', '..sss..ee..'] },
  yak: { at: [5, 7], art: ['w.....w......', 'w.....w......', '.w.....w.....', '..weeeeew....', '.eeeeeeeee...', 'eeeeeeeeeee..', 'ssseeeeeesss.', 'sssssssssseee', 'ssssssssseeek', '.s.s.sssssee.'] }, // (two thin horns, the far one behind; the whole top of the head mid green, down over the eyes)
  emu: { at: [2, 8], art: ['.sss......', 'seees.....', 'eewewww...', 'eeeeewww..', '.eee......', '..ee......', '..ee......', '..ee......', '.ee.......', 'ee........'] }, // (a small nub of neck, curving back)
  olm: { at: [5, 5], art: ['...e.e.wwwww....', '....e.wwwwwwwww.', '..weewwwwewwwwww', '.ww.ewwwwwwwwwww', '.wwe.wwwwwwwwww.', '.ww.............', '.ww.............'] }, // (the flat snout, a tint-green eye; the neck from behind the frill, rounded over the top and straight down to a nub)
  eel: { at: [4, 8], art: ['.........eee....', '.......eeesee...', '.....eeseesee...', '...eeseseseee...', '..eeseseeseee...', '.eessssssssss...', '.sssssssssssks..', 'eeesssssssswsss.', 'eeessssssskwkwkk', 'eeessssssssssws.', 'ee..............'] }, // (the moray: the fan over the head, its rays running in to the face; one tooth up, one down, outside the closed mouth; the lower jaw straight back into the neck)
  cod: { at: [5, 6], art: ['ee............', 'eee...........', '.eee..........', '.eeeeeeeew....', '.eeeeeeewkwe..', 'eeesseeeewee..', 'eeeeseeeeeeekk', 'weeeseeeeeewk.', 'wwwwswwwwwwk..', '.wwwwwwwwk....', '.........w....'] },
  bat: { at: [4, 6], art: ['.ss.........', 'sess........', 'seess.......', '.sesss....s.', '.sssss....s.', 'sssssssss.s.', 'sssswssssss.', 'sssssssssss.', '.ssssssss...', '..sssss.....'] }, // (after a leaf-nosed bat: the big ear behind, the long snout, the nose leaf standing up)
  asp: { at: [4, 6], art: ['..sssss....', '.ssssssss.e', '.ssssssws.e', 'sssssssssss', 'sseeekkkkk.', 'sse.eeeew..', 'sse.....w..'] }, // (a short straight neck)
  fly: { at: [4, 5], art: ['k..k.k.....', '.k.k.k.....', '..keeek....', '.ssewewe...', 'sesewewew..', 'esewewewe..', 'sesewewew..', '.ssewewe...', '..seeesss..', '.......ss..', '.......ss..'] },
};
const INK = { k: K, w: W, e: E, s: S, h: H, m: M };
// How heads are finished: 'outline', a black line all round, like the bodies; or 'shade', no outline, lit from above,
// the lower edge of each head one tone darker (black only where the dark green is already the edge). The TV lab
// switches between them.
export const HEAD_LOOK = { style: 'outline' };
const DARKER = { [W]: H, [H]: E, [E]: M, [M]: S, [S]: K, [K]: K };
function shaded(px) {
  const at = new Set(px.map(([x, y]) => `${x},${y}`));
  return px.map(([x, y, c]) => (c !== K && !at.has(`${x},${y + 1}`) ? [x, y, DARKER[c]] : [x, y, c]));
}
// a head's pixels [dx, dy, colour] facing right, from its anchor; and smaller copies for the crowd (each cell of the
// small one takes the colour most of its square has)
const cache = new Map();
// a head's pixels made smaller: each cell of the small one takes the colour most of its square has
function shrunk(full, scale) {
  const cells = new Map(); for (const [x, y, c] of full) { const k = `${Math.floor(x * scale)},${Math.floor(y * scale)}`, m = cells.get(k) || {}; m[c] = (m[c] || 0) + 1; cells.set(k, m); }
  return [...cells].map(([k, m]) => { const [x, y] = k.split(',').map(Number), n = Object.values(m).reduce((a, b) => a + b, 0), c = Object.entries(m).filter(([cc]) => +cc !== K && (+cc !== W || m[W] > n * 0.6)).sort((p, q) => q[1] - p[1])[0]; return c ? [x, y, +c[0]] : null; }).filter(Boolean);
}
function pixelsOf(animal, scale = 1) {
  const key = `${animal}:${scale}`; if (cache.has(key)) return cache.get(key);
  const H = HEADS[animal] || HEADS.owl, full = [];
  H.art.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') full.push([x - H.at[0], y - H.at[1], INK[row[x]]]); });
  const out = scale < 1 ? shrunk(full, scale) : full;
  cache.set(key, out); return out;
}
// how each figure that is down holds its head: on its back the face is up, on its front the face is down, upside down
// in the air it is flipped. Everyone else, bent over or upright, looks straight ahead the way the body faces.
const LIE = { back: 'up', backArm: 'up', backLegsUp: 'up', backUp: 'up', curled: 'up', racked: 'up', armaLie: 'up',
  flat: 'down', flatLegUp: 'down', flatLegOut: 'down', flatArm: 'down', flatNelson: 'down', slama: 'down', chest: 'down', sprawl: 'down', carried: 'down', inverted: 'flip', thrown: 'flip', vertical: 'flip',
  flexFront: 'front', flexBack: 'back', slump: 'bow', sitHead: 'bow', tuckD: 'down', tuckF: 'flip', tuckU: 'up' }; // (tuck…: a roll, a quarter turn at a time)
// Where each head meets its neck: a point in its art (the back of the jaw, or the end of its neck nub). The head is put
// on the body there, halfway up the body's own neck (from the shoulders to the head joint), so it sits on the neck the
// way the body is bent: on top when upright, out in front when crouched, beyond the shoulders lying down.
const NECKS = { owl: [3, 9], hog: [3, 7], fox: [2, 7], ant: [3, 8], yak: [3, 9], emu: [1, 9], olm: [2, 6], eel: [1, 10], cod: [3, 9], bat: [3, 9], asp: [1, 6], fly: [3, 8] };
// a head at twice the size for the close-ups: each pixel becomes four, the corners of every diagonal edge rounded off
// (the EPX rule: a corner takes its two neighbours' colour when they agree), so a snout or an ear is a slope, not a stair
const BIG = new Map(), MID_SIZE = new Map();
// a doubled head at three-quarters: most of each cell's colour, but a cell that holds any of the head's black (an eye, a
// nostril, a mouth) keeps it, so the face survives the smaller size
function midSize(px, scale) {
  const dark = new Set(px.filter((p) => p[2] === K).map(([x, y]) => `${Math.floor(x * scale)},${Math.floor(y * scale)}`));
  const out = shrunk(px.filter((p) => p[2] !== K), scale), seen = new Set(out.map(([x, y]) => `${x},${y}`));
  return [...out.map(([x, y, c]) => (dark.has(`${x},${y}`) ? [x, y, K] : [x, y, c])), ...[...dark].filter((k) => !seen.has(k)).map((k) => [...k.split(',').map(Number), K])];
}
const bounds = (px) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of px) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
function doubled(animal, px) { // (animal: the cache's key, the animal and its mood)
  if (BIG.has(animal)) return BIG.get(animal);
  const at = new Map(px.map(([x, y, c]) => [`${x},${y}`, c])), g = (x, y) => at.get(`${x},${y}`) ?? -1, out = [];
  const [x0, y0, x1, y1] = bounds(px);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1);
    const q = [C === A && C !== D && A !== B ? A : P, A === B && A !== C && B !== D ? B : P, D === C && D !== B && C !== A ? C : P, B === D && B !== A && D !== C ? D : P];
    q.forEach((c, n) => { if (c >= 0 && !(c === K && P !== K)) out.push([x * 2 + (n & 1), y * 2 + (n >> 1), c]); else if (P >= 0 && c === K) out.push([x * 2 + (n & 1), y * 2 + (n >> 1), P]); });
  }
  BIG.set(animal, out); return out;
}
// A drawn head at any size (docs: animation AN-10): s pixels to each pixel of the drawing, in steps of an eighth so it
// follows the camera's zoom smoothly. Under 1 the drawing brought down; up to 2 the doubled drawing brought down (its
// eye and dark details kept); past 2 the doubled drawing blown up, each of its pixels taking the cells it covers.
function scaledHead(animal, px, s) {
  const q = Math.max(0.5, Math.round(s * 8) / 8); if (q === 1) return px;
  const key = `${animal}:${q}`; if (MID_SIZE.has(key)) return MID_SIZE.get(key);
  let out;
  if (q < 1) out = midSize(px, q);
  else { const D = doubled(animal, px); out = q === 2 ? D : q < 2 ? midSize(D, q / 2) : blownUp(D, q / 2); }
  MID_SIZE.set(key, out); return out;
}
function blownUp(px, f) {
  const at = new Map(px.map(([x, y, c]) => [`${x},${y}`, c])), out = [];
  const [x0, y0, x1, y1] = bounds(px);
  for (let ty = Math.floor(y0 * f); ty < Math.ceil((y1 + 1) * f); ty++) for (let tx = Math.floor(x0 * f); tx < Math.ceil((x1 + 1) * f); tx++) { const c = at.get(`${Math.floor(tx / f)},${Math.floor(ty / f)}`); if (c !== undefined) out.push([tx, ty, c]); }
  return out;
}
// One size for every head (AN-10, AN-11): every animal's head holds the same amount, HEAD_SIZE.volume cubic units of
// the body's (heads3d roundVolume: what its parts fill above the neck), not the same height or the same box, so a long
// flat head (the eel, the cod, the olm) and a tall round one (the owl) read as one size, and a small one on a long neck
// (the emu) is not shrunk by its neck. That holds at whatever zoom the body is drawn, and the same whether it is the
// drawing, side on, or in the round: roundSize(animal) is the size to give heads3d's head3; headScale(z, animal) the
// drawing's pixels per pixel at zoom z, so the drawing stands as tall as the head in the round.
export const HEAD_SIZE = { volume: 32 };
export const roundSize = (animal) => Math.cbrt(HEAD_SIZE.volume / roundVolume(animal));
export const headScale = (z, animal = 'owl') => (z * roundHeight(animal) * roundSize(animal)) / (HEADS[animal] || HEADS.owl).art.length;
// Faces under strain (BC-24): where each drawing's eye and mouth are (in its art), and the two looks. In agony (the one
// held, in a hold and at the finish): the eye screwed shut, the brow kinked up, the mouth open, a tear running and sweat
// flying off; straining (the one holding): the eye fixed under a brow drawn down hard, the teeth gritted, sweat off the
// top of the head. ph: which frame of the sweat and the tear (they run).
export const FACES = { owl: { eye: [6, 4], mouth: [8, 7] }, hog: { eye: [4, 3], mouth: [9, 5] }, fox: { eye: [4, 4], mouth: [9, 6] }, ant: { eye: [3, 5], mouth: [7, 7] },
  yak: { eye: [8, 5], mouth: [11, 9] }, emu: { eye: [2, 2], mouth: [6, 3] }, olm: { eye: [9, 2], mouth: [13, 4] }, eel: { eye: [12, 6], mouth: [12, 8] },
  cod: { eye: [9, 4], mouth: [12, 7] }, bat: { eye: [4, 6], mouth: [9, 7] }, asp: { eye: [7, 2], mouth: [8, 4] }, fly: { eye: [5, 4], mouth: [6, 8] } };
export const MOODS = ['agony', 'strain'];
const MOOD_PX = new Map();
function moodPixels(animal, mood, ph) {
  const key = `${animal}|${mood}|${ph}`; if (MOOD_PX.has(key)) return MOOD_PX.get(key);
  const H = HEADS[animal] || HEADS.owl, F = FACES[animal] || FACES.owl, at = new Map(pixelsOf(animal).map(([x, y, c]) => [`${x + H.at[0]},${y + H.at[1]}`, c]));
  const get = (x, y) => at.get(`${x},${y}`), put = (x, y, c) => at.set(`${x},${y}`, c), on = (x, y, c) => { if (get(x, y) !== undefined) put(x, y, c); };
  const [ex, ey] = F.eye, [mx, my] = F.mouth, skin = [get(ex - 1, ey + 1), get(ex - 2, ey), get(ex, ey + 2), E].find((c) => c !== undefined && c !== K && c !== W);
  for (let y = ey - 1; y <= ey + 1; y++) for (let x = ex - 1; x <= ex + 1; x++) on(x, y, skin); // (the eye, opened out of the drawing)
  const xs = [...at.keys()].map((k) => k.split(',').map(Number)), top = Math.min(...xs.map((q) => q[1])), back = Math.min(...xs.map((q) => q[0]));
  if (mood === 'agony') {
    on(ex - 1, ey, K); on(ex, ey, K); on(ex + 1, ey, K); on(ex - 1, ey - 1, K); // (screwed shut, the brow kinked up at the back)
    on(mx - 1, my, K); on(mx, my, K); on(mx - 1, my + 1, K); on(mx, my + 1, K); // (the mouth open)
    on(ex, ey + 1 + (ph % 2), W); // (a tear, running)
    put(back - 2 - ph, top + 2 + ph, W); // (sweat flying off the back of the head)
  } else {
    on(ex, ey, K); on(ex - 1, ey - 2, K); on(ex, ey - 1, K); on(ex + 1, ey - 1, K); // (the eye fixed under a brow drawn down)
    on(mx - 1, my, W); on(mx, my, W); on(mx - 1, my + 1, K); on(mx, my + 1, K); on(mx + 1, my, K); // (the teeth gritted)
    put(back + 2, top - 2 - (ph % 2), W); // (sweat off the top of the head)
  }
  const out = [...at].map(([k, c]) => { const [x, y] = k.split(',').map(Number); return [x - H.at[0], y - H.at[1], c]; });
  MOOD_PX.set(key, out); return out;
}
export function headFor(animal, j, dir, fig, sec = 0, big = 1, mood = null) {
  const H = HEADS[animal] || HEADS.owl, n = NECKS[animal] || [H.at[0], H.at[1] + 3], nx = n[0] - H.at[0], ny = n[1] - H.at[1];
  const ph = Math.floor(sec * 6) % 3, key = mood ? `${animal}|${mood}|${ph}` : animal;
  let px = (mood ? moodPixels(animal, mood, ph) : pixelsOf(animal)).map(([x, y, c]) => [x - nx, y - ny, c]); // (from the neck point)
  px = scaledHead(key, px, big); // (any size: from the drawing, or the doubled drawing brought down or up)
  const lie = LIE[fig], toward = j[NECK][0] < j[HIP][0] ? -1 : 1; // (which way the top of the head points, lying down)
  const ox = Math.round((j[NECK][0] - j[HEAD][0]) * 0.5), oy = Math.round((j[NECK][1] - j[HEAD][1]) * 0.5), at = (x, y, c) => [x + ox, y + oy, c];
  if (lie === 'up') return px.map(([x, y, c]) => (toward < 0 ? at(y, -x, c) : at(-y, -x, c)));
  if (lie === 'down') return px.map(([x, y, c]) => (toward < 0 ? at(y, x, c) : at(-y, x, c)));
  if (lie === 'flip') return px.map(([x, y, c]) => at(x * dir, -y, c));
  // square to the stands, front or back: no face-on heads; the head turns to look along the stands, one side, then the other
  const look = Math.sin(sec * 1.3) > 0 ? 1 : -1;
  if (lie === 'front') return px.map(([x, y, c]) => at(x * look, y, c));
  if (lie === 'back') return px.map(([x, y, c]) => at(x * look, y, DARKER[c])); // (from behind: the head a tone darker, away from the lights)
  if (lie === 'bow') return px.map(([x, y, c]) => at(x * dir + 2 * dir, y + 3, c)); // (head hung)
  return px.map(([x, y, c]) => at(x * dir, y, c));
}
export const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) ^ (x >>> 16)) >>> 0) / 4294967296; };
export const animalAt = (r) => ANIMALS[Math.floor(r * ANIMALS.length) % ANIMALS.length];
// a small head in the crowd, facing left or right (outlined when it is near the camera)
// an animal's head drawn big (each pixel a square of side k), outlined: a player's close-up (docs/BOOKIE.md, DK-4)
export function bigHead(scr, x, y, animal, k = 3, dir = 1) {
  const px = pixelsOf(animal);
  for (const [dx, dy, c] of px) if (c !== K) scr.rect(x + dx * dir * k - 1, y + dy * k - 1, k + 2, k + 2, K);
  for (const [dx, dy, c] of px) scr.rect(x + dx * dir * k, y + dy * k, k, k, c);
}
export function crowdHead(scr, x, y, animal, dir, scale, outline) {
  const px = pixelsOf(animal, scale);
  if (outline) for (const [dx, dy, c] of px) if (c !== K) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) scr.set(x + dx * dir + ox, y + dy + oy, K);
  for (const [dx, dy, c] of px) scr.set(x + dx * dir, y + dy, c);
}

// ---------- the room ----------
// VP-6, ST-1 the hall on the night: from the bout's seed and its billing. How many lights in the roof and where (six to
// nine), how full the house is (the packers' wins between them: a big card full, a small one with empty seats in
// blocks), who is sat where (a seat's face from the bout, not the seat). The hall is still the hall.
export function hallOf(bc, who) {
  const seed = (bc.match?.seed ?? 7) >>> 0, r = (n) => hash(seed * 0.013 + n * 17.7), n = 6 + Math.floor(r(1) * 4), lights = [];
  for (let i = 0; i < n; i++) lights.push(Math.round(6 + (i + 0.5) * (150 / n) + (r(10 + i) - 0.5) * 6));
  const wins = [0, 1].reduce((a, i) => a + (PACKERS.find((p) => p.name === who.names[i])?.w ?? 10), 0);
  return { seed, lights, full: cl(0.55 + wins / 80 + (r(2) - 0.5) * 0.15, 0.55, 1), faces: Math.floor(r(3) * 4000), block: 3 + Math.floor(r(4) * 4) };
}
function room(scr, sec, hype, hall = null, hypeAt = null, ax = MID, lit = false) {
  scr.fill(K);
  // the back crowd, every animal in the house: rows of heads and shoulders, swaying, up on their feet as it gets loud.
  // The back rows are up in the dark of the hall, the front rows catch the light off the mat. ST-5: each its own person,
  // a reaction reaching the far seats a moment after the near ones (from where the pair are); empty seats in blocks.
  for (let row = 0; row < 4; row++) for (let i = 0; i < 28; i++) {
    const n = row * 40 + i + (hall?.faces ?? 0), r = hash(n), x = (i * 6 + row * 3 + Math.floor(r * 3)) % 168 - 4, by = 12 + row * 8;
    if (hall && hash(Math.floor(i / hall.block) * 7 + row * 131 + hall.seed * 0.01) > hall.full) { scr.rect(x - 2, by + 2, 5, 4, S); scr.rect(x - 2, by + 2, 5, 1, M); continue; } // (an empty seat: its back)
    const hv = hypeAt ? hypeAt(sec - Math.abs(x - ax) / 110 - r * 0.15) : hype;
    const up = hv > 0.35 + r * 0.6, bob = Math.round(wave(sec, 2 + r * 3 + hv * 6, r * 9) * (0.5 + hv * 1.5)) - (up ? 1 : 0);
    const coat = r > 0.66 ? S : r > 0.33 ? M : row >= 2 ? E : M;
    scr.rect(x - 2, by + bob, 5, 6, coat); scr.rect(x - 2, by + bob, 5, 1, darker(coat, -1)); scr.rect(x + 2, by + 1 + bob, 1, 5, darker(coat)); // (shoulders lit from above, the far side of each in shade)
    crowdHead(scr, x, by - 2 + bob, animalAt(hash(n + 7)), hash(n + 3) > 0.5 ? 1 : -1, 0.45, false);
    if (up && wave(sec, 5 + r * 4, r * 7) > -0.3) { scr.rect(x - 3, by - 5 + bob, 1, 3, H); scr.rect(x + 3, by - 5 + bob, 1, 3, E); }
  }
  scr.tone(0, 4, SW, 12, lit ? 1 : 2); if (!lit) scr.tone(0, 16, SW, 8, 1); scr.tone(0, 24, SW, 4, 1, (x, y) => (x + y) % 2 === 0); // (the hall's dark, falling off toward the mat; the house lights up for the result)
  // ST-4 the flashes from the stands on the big moments: one or two, then many, each a frame
  if (hype > 0.72) { const f = Math.floor(sec * 12), many = Math.round((hype - 0.7) * 30); for (let i = 0; i < many; i++) { const q = hash(f * 31 + i * 7.7); if (q < 0.55) continue; const fx = Math.floor(hash(f * 13 + i) * SW), fy = 9 + Math.floor(hash(f * 17 + i * 3) * 32); scr.set(fx, fy, W); if (q > 0.85) { scr.set(fx - 1, fy, H); scr.set(fx + 1, fy, H); scr.set(fx, fy - 1, H); scr.set(fx, fy + 1, H); } } }
  // the lights along the roof (this hall's: VP-6), each with its haze and a cone of light down through the hall's air
  for (const x of hall?.lights ?? [10, 30, 50, 70, 90, 110, 130, 150]) {
    scr.relight(x - 9, 3, x + 13, 40, (px, py) => { const half = 1.5 + (py - 3) * 0.24, dx = Math.abs(px - (x + 2)); return dx <= half && (px + py * 2 + Math.floor(sec * 3)) % (py < 14 ? 3 : 5) === 0 ? -1 : 0; });
    scr.rect(x - 1, 0, 7, 1, S); scr.rect(x, 1, 5, 2, W); scr.rect(x + 1, 3, 3, 1, H); scr.set(x - 1, 2, M); scr.set(x + 5, 2, M); scr.rect(x, 4, 5, 1, M);
  }
  scr.rect(0, 43, SW, 1, M); scr.rect(0, 44, SW, 1, S);
}
// the mat on its platform: the protection area, the passivity ring, the centre circle and the two corners. The lights
// are on the middle of it: a pool of light there, falling off to the edges, and a shadow under each packer.
function mat(scr) {
  for (let y = 45; y < 94; y++) { const f = (y - 45) / 49, x0 = Math.round(12 - 16 * f); scr.rect(x0, y, SW - x0 * 2, 1, S); }
  scr.rect(12, 45, 136, 1, M);
  scr.ellipse(MID, 73, 62, 18, E); scr.ellipse(MID, 73, 58, 16, M);
  // the pool of light: the middle of the mat a tone up, its edge dithered out
  scr.relight(MID - 50, 60, MID + 50, 87, (x, y) => { const d = ((x - MID) * (x - MID)) / (46 * 46) + ((y - 73) * (y - 73)) / (11.5 * 11.5); return d < 0.55 ? -1 : d < 0.8 && (x + y) % 2 === 0 ? -1 : d < 1 && (x + y * 2) % 4 === 0 ? -1 : 0; });
  scr.ellipse(MID, 73, 6, 2, H); scr.ellipse(MID, 73, 4, 1, E);
  for (let i = 0; i < 9; i++) { scr.rect(-4 + i, 85 + i, 12 - i, 1, K); scr.rect(139 + i, 46 + i, 10 - i, 1, E); if (i < 8) scr.set(139 + i, 46 + i, H); } // red and blue corners, in black and tint green
  // the platform's front edge: its lip catching the light, the skirt below falling into shadow
  scr.rect(0, 94, SW, 6, E); scr.rect(0, 94, SW, 1, H); scr.rect(0, 95, SW, 1, W); scr.rect(0, 97, SW, 2, M); scr.rect(0, 99, SW, 1, S);
  for (let x = 6; x < SW; x += 16) scr.rect(x, 96, 1, 3, M); // (the skirt's panels)
}
// the shadow a packer throws on the mat, under where they stand or lie
function matShadow(scr, j, gy = GROUND) {
  let x0 = Infinity, x1 = -Infinity; for (const i of [HIP, FB, FF, KB, KF]) { x0 = Math.min(x0, j[i][0]); x1 = Math.max(x1, j[i][0]); }
  scr.toneEllipse(Math.round((x0 + x1) / 2), Math.round(gy) + 1, Math.round((x1 - x0) / 2) + 5, 2, 1);
}
// a chair and a water bottle by each packer's corner
function chairs(scr, robes = false) {
  const y = GROUND - 9; // (the seat, where a sitting packer's hips are)
  for (const [x, d] of [[11, 1], [149, -1]]) { scr.toneEllipse(x, y + 9, 8, 1, 1); scr.rect(x - 5, y, 11, 2, K); scr.rect(x - 5, y, 11, 1, S); scr.rect(x - 5 * d, y - 12, 2, 14, K); scr.rect(x - 5 * d + (d > 0 ? 1 : 0), y - 12, 1, 12, S); scr.rect(x - 4, y + 2, 1, 7, K); scr.rect(x + 4, y + 2, 1, 7, K); scr.rect(x + 8 * d, y + 3, 3, 6, W); scr.rect(x + 8 * d + 2, y + 3, 1, 6, H); scr.rect(x + 8 * d, y + 5, 3, 2, E); scr.rect(x + 8 * d, y + 2, 3, 1, M); }
  if (robes) for (const [x, d, i] of [[11, 1, 0], [149, -1, 1]]) { const bx = x - 5 * d - (d > 0 ? 1 : 0), by = GROUND - 22; scr.rect(bx - 1, by - 1, 4, 13, K); scr.rect(bx, by, 2, 11, ROBES[i][0]); scr.rect(bx, by + 4, 2, 1, ROBES[i][1]); } // (each robe hung over its chair back)
}
// the chairs as a close camera has them (a corner close between rounds): the seat, its back, its legs
function chairsAt(scr, cam) {
  const z = cam.zoom, X = (x) => Math.round(80 + (x - cam.cx) * (cam.far ? -1 : 1) * z), Y = (y) => Math.round(cam.gy + (y - GROUND) * z), r = (x0, y0, w, h, c) => scr.rect(X(x0), Y(y0), Math.max(1, Math.round(w * z)), Math.max(1, Math.round(h * z)), c);
  for (const [x, d] of [[11, 1], [149, -1]]) { const y = GROUND - 9;
    scr.toneEllipse(X(x), Y(GROUND), Math.round(8 * z), Math.max(1, Math.round(z)), 1);
    r(x - 5, y, 11, 2, K); r(x - 5, y, 11, 0.7, S); r(x - 5 * d - (d > 0 ? 0 : 1), y - 12, 2, 14, K); r(x - 5 * d - (d > 0 ? 0 : 1) + 0.6, y - 12, 0.8, 12, S); r(x - 4, y + 2, 1, 7, K); r(x + 4, y + 2, 1, 7, K); }
}
// the front crowd: dark heads and shoulders over the platform's edge, every animal, jumping on the big moments (a gap
// in the middle for the desk)
function frontCrowd(scr, sec, hype, hall = null, hypeAt = null, ax = MID) {
  for (let i = 0; i < 12; i++) {
    const r = hash(i + 500 + (hall?.faces ?? 0)), x = i * 14 + Math.floor(r * 6) - 2; if (x > 50 && x < 110) continue;
    const hv = hypeAt ? hypeAt(sec - Math.abs(x - ax) / 110 - r * 0.1) : hype;
    const jump = Math.round(Math.max(0, wave(sec, 4 + r * 3 + hv * 4, r * 11)) * hv * 3), y = 103 - jump;
    scr.rect(x - 7, y + 4, 15, 10, S); scr.rect(x - 6, y + 4, 13, 1, M); scr.rect(x - 7, y + 5, 1, 9, K); // (shoulders from behind: the mat's light along the top of them)
    const hp = headPixels(animalAt(hash(i + 900 + (hall?.faces ?? 0))), 0.6), hd = hash(i + 77) > 0.5 ? 1 : -1; for (const [dx, dy] of hp) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) scr.set(x + dx * hd + ox, y + dy + oy, K);
    for (const [dx, dy, c] of hp) scr.set(x + dx * hd, y + dy, darker(c, c === K ? 0 : 1)); // (heads against the light: a tone down)
    if (hv > 0.55 + r * 0.4) { scr.rect(x - 8, y - 6, 2, 9, S); scr.rect(x + 7, y - 6, 2, 9, S); scr.rect(x - 8, y - 6, 2, 1, M); scr.rect(x + 7, y - 6, 2, 1, M); }
  }
}
// the announcers' desk at the front, turned to the mat: past it the action, in front of it the two callers from
// behind, sat on the status bar. Leaning in as it heats up, on their feet with their arms up for the big ones.
function desk(scr, sec, hype, cast) {
  scr.rect(52, 91, 56, 9, K); scr.rect(52, 91, 56, 1, H); scr.rect(52, 92, 56, 1, M); scr.rect(60, 93, 10, 5, S); scr.rect(90, 93, 10, 5, S); scr.rect(60, 93, 10, 1, M); scr.rect(90, 93, 10, 1, M); // (the desk, and the backs of its monitors)
  for (const mx of [59, 89]) scr.tone(mx - 1, 89, 12, 2, -1, (x, y) => (x + y) % 2 === 0); // (their screens' glow on the desk top)
  for (const [i, x] of [[0, 68], [1, 92]]) {
    const up = hype > 0.8 && wave(sec, 5, i * 2) > -0.3, y = 96 - (up ? 3 : hype > 0.45 ? 1 : 0) + Math.round(wave(sec, 2.5 + hype * 5, i) * 0.5);
    scr.rect(x - 7, y + 4, 15, 9, K); scr.rect(x - 6, y + 5, 13, 8, i ? E : S); scr.rect(x - 6, y + 5, 13, 1, i ? H : M); scr.rect(x + 5, y + 6, 2, 7, i ? M : K); scr.rect(x, y + 6, 1, 7, i ? M : K); // (shoulders, from behind: a jacket's seam, the light on top)
    crowdHead(scr, x + Math.round(wave(sec, 0.9 + i * 0.5, i * 3)), y - 1, cast.desk[i], wave(sec, 0.4, i * 2) > 0.6 ? (i ? 1 : -1) : i ? -1 : 1, 1, true); // (facing the mat, turning to each other to talk)
    if (up) { scr.rect(x - 8, y - 4, 2, 8, W); scr.rect(x + 7, y - 4, 2, 8, W); scr.rect(x - 7, y - 4, 1, 8, H); scr.rect(x + 8, y - 4, 1, 8, H); } else { const hx2 = x + (wave(sec, 3, i) > 0 ? 6 : -8); scr.rect(hx2, y + 5, 3, 2, W); scr.rect(hx2, y + 6, 3, 1, H); } // (a hand talking)
  }
}

// ---------- the overlay ----------
const clockText = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const short = (name) => fitWords(String(name).toUpperCase(), 11); // (whole words: A-4)
const rec = (r) => (r ? `${r[0]}-${r[1]}` : '');
function callText(call, who) {
  if (!call) return '';
  const say = (table, id) => (id ? t(`packing.${table}.${id}`) : '');
  return t(call.key, { name: short(who.names[call.w] ?? ''), name2: short(who.names[call.w2] ?? ''), n: call.n, move: say('move', call.move), guard: say('guard', call.guard), part: say('part', call.part), hold: say('hold', call.hold) });
}
// the poses drawn for a key (the tests check every hold has both of its own)
export const hasPose = (key) => !!PAIRS[key];
// whether either packer stands upright in a pose (only before the match, at the chairs, and at the end)
export const upright = (key) => [PAIRS[key]?.a?.[0], PAIRS[key]?.d?.[0]].some((f) => ['up', 'shake', 'uparm', 'stagger', 'slump', 'flexFront', 'flexBack'].includes(f));
// (for the lab and the checks: a head's pixels, facing right)
export const headPixels = (animal, scale = 1) => pixelsOf(animal, scale);
// (too long for the safe area: whole words, shortened as a graphic shortens them, never a word cut: ui/fitwords.js)
export const centred = (scr, str, y, c) => { let s = String(str); if (textWidth(s) > SW - SAFE_X * 2) s = fitWords(s, Math.floor((SW - SAFE_X * 2 + 1) / 4)); return scr.text(s, Math.round((SW - textWidth(s)) / 2), y, c); };
// the status bar: each packer's name at their edge of the screen (a little in from it), their scores inward beside the
// round and clock in the middle, brighter than the names; under it the play-by-play, centred (before the match, it
// turns over to their lifetime records)
function overlay(scr, f, who, sec, replay) {
  // (A-8 a call is up for CALL_HOLD seconds after it is made, then the strip is clear: a finished move is not left up)
  const callT = f.callT ?? -Infinity;
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const b = f.b, y = SH - SAFE_Y - 14; scr.rect(0, y, SW, SH - y, K); scr.rect(0, y, SW, 1, E); scr.rect(0, y - 1, SW, 1, S); // (its words inside the safe area, BC-23)
  const flash = b.kind === 'react' && b.pts && f.k < 0.6 && wave(sec, 18, 0) > 0, mid = b.scene === 'final' ? t('tv.final') : `${t('tv.round', { n: b.r + 1 })} ${clockText(f.clock)}`, half = Math.ceil(textWidth(mid) / 2) + 4, EDGE = SAFE_X;
  for (const i of [0, 1]) {
    const sc = String(b.score[i]), boxW = textWidth(sc) + 4, lit = flash && b.w === i, bx = i ? MID + half : MID - half - boxW;
    scr.rect(bx, y + 1, boxW, 5, lit ? E : W); scr.text(sc, bx + 2, y + 1, lit ? W : K); // (the score: dark on light, the brightest thing on the bar)
    const room = Math.floor(((i ? SW - EDGE - (bx + boxW + 3) : bx - 3 - EDGE) + 1) / 4), name = fitWords(short(who.names[i]), Math.max(0, room));
    scr.text(name, i ? SW - EDGE - textWidth(name) : EDGE, y + 1, H);
  }
  centred(scr, mid, y + 1, W);
  const pre = b.scene === 'pre' && Math.floor(sec / 3) % 2 === 1;
  const line = (pre ? t('tv.call.records', { name: short(who.names[0]), rec: rec(who.records[0]), name2: short(who.names[1]), rec2: rec(who.records[1]) }) : (sec - callT < CALL_HOLD ? callText(b.call, who) : '')).toUpperCase();
  centred(scr, line, y + 7, pre ? H : W); // (whole words, shortened to fit: centred)
  // live
  if (replay) { const r = t('tv.replay').toUpperCase(); scr.text(r, SW - SAFE_X - textWidth(r), SAFE_Y, W); return; }
  const lv = t('tv.live').toUpperCase(), lx = SW - SAFE_X - textWidth(lv); if (wave(sec, 4, 0) > -0.5) scr.disc(lx - 4, SAFE_Y + 2, 1, W); scr.text(lv, lx, SAFE_Y, W);
}
// before the match: the title over the mat, the two packers, their animals, lifetime records and streaks (W3: three
// straight wins, L2: two straight losses)
function titleCard(scr, who) {
  const streak = (n) => (n > 0 ? t('tv.streak.won', { n }) : n < 0 ? t('tv.streak.lost', { n: -n }) : '');
  const line = (i) => `${short(who.names[i])} - ${t(`packing.animal.${who.animals[i]}`).toUpperCase()} ${rec(who.records[i])} ${streak(who.streaks[i] || 0)}`.trim();
  // (between the two chairs: it never covers the packers sat in them)
  const me = sizeOf(who.names[0]), cls = me ? t(`packing.class.${classOf(me)}`).toUpperCase() : null; // (the weight class they wrestle at)
  const lines = [[t('tuner.packing').toUpperCase(), W], cls ? [cls, M] : null, [line(0), H], [t('tv.vs').toUpperCase(), M], [line(1), H]].filter(Boolean);
  const w = Math.min(104, Math.max(...lines.map(([l]) => textWidth(l))) + 10), x = Math.round((SW - w) / 2), h = lines.length * 6 + 5;
  scr.tone(x + 2, 49, w, h, 1); scr.rect(x, 47, w, h, K); scr.rect(x, 47, w, 1, W); scr.rect(x, 48, w, 1, M); scr.rect(x, 46 + h, w, 1, E); // (a shadow under the card)
  lines.forEach(([l, c], i) => centred(scr, l, 50 + i * 6, c));
}
// the commercial breaks (ui/channels/ads.js): the card, then three of the House's spots
export { commercial };

// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { names, animals,
// records } of the two packers (records: their lifetime [wins, losses] before the match).
const SQUARE = { flexFront: 'front', flexBack: 'back' }; // (figures drawn square to the camera)
export function packingChannel(bc, who, { replay = false, cams = replay } = {}) { // (cams: the replay's cameras; replay with cams off: a replay in the match's own)
  const cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'] };
  who = { names: who.names, animals: who.names.map((n, i) => who.animals?.[i] || animalAt(hash(String(n).length * 31 + i))), records: who.records || [], streaks: who.streaks || [] };
  varietyOf(bc, who); shiftsOf(bc); const hall = hallOf(bc, who);
  // (how loud the house was at a moment: the crowd's reaction reaches the far seats a little after the near ones)
  const hypeAt = (t) => { const f = frame(bc, Math.max(0, t)), b = f.b; return b.kind === 'react' || b.kind === 'end' || b.kind === 'endfight' ? b.hype * (1 - 0.35 * f.k) : b.hype; };
  // each packer's idle at a moment, and how one gave way to the next: the idle they had FADE seconds before, and how far
  // into the new one they are now (found by halving the time between)
  const FADE = 0.3, wigAt = (t) => { const f = frame(bc, Math.max(0, t)), P0 = packers(f.b, f.k, t); return variedWigs(f.b, f.k, P0); };
  const wigFade = (sec, now) => {
    const was = wigAt(sec - FADE); if (was[0] === now[0] && was[1] === now[1]) return null;
    const into = [0, 1].map((i) => { if (was[i] === now[i]) return 1; let lo = sec - FADE, hi = sec; for (let n = 0; n < 5; n++) { const m = (lo + hi) / 2; if (wigAt(m)[i] === now[i]) hi = m; else lo = m; } return (sec - hi) / FADE; });
    return [was, into];
  };
  // (impact.js: each packer's hips frame by frame, remembered, to find when one came down onto the mat from up off it, a
  // takedown or a slam: how long ago and how hard. The heights of the last frames only, worked out once each)
  const HIPS = new Map(), hipsAt = (f) => { let h = HIPS.get(f); if (!h) { const t = f / 24, fr = frame(bc, t), P = packers(fr.b, fr.k, t); h = [0, 1].map((i) => GROUND - P.j[i][HIP][1]); if (HIPS.size > 400) HIPS.delete(HIPS.keys().next().value); HIPS.set(f, h); } return h; };
  const landing = (sec, i) => { const f0 = Math.floor(sec * 24 + 1e-6); for (let d = 0; d < 19; d++) { const f = f0 - d, h = hipsAt(f)[i], hp = hipsAt(f - 1)[i]; if (!(h < 5 * Z && hp >= 5 * Z)) continue; let hi = hp, n = 1; for (let q = 2; q <= 10; q++) { const x = hipsAt(f - q)[i]; if (x > hi) { hi = x; n = q; } } if (hi < 8 * Z) return null; return { t: (f0 - f) / 24 + (sec * 24 - f0) / 24, v: Math.min(9, ((hi - h) / Z) * (1.8 / 19) / (n / 24) * 1.4) }; } return null; };
  // the mat at `sec` (rep: seen again, marked Replay; far: from the replay's cameras)
  const matAt = (scr, sec, rep, far = rep) => {
    const f = frame(bc, sec), b = f.b, k = f.k; f.callT = callStart(bc, f.i);
    const hype = b.kind === 'react' || b.kind === 'end' || b.kind === 'endfight' ? b.hype * (1 - 0.35 * k) : b.hype;
    const P = packers(b, k, sec); P.wig = variedWigs(b, k, P);
    const order = P.front === 1 ? [0, 1] : [1, 0];
    const J = gripped(P, bodies(b, P, sec, hype, wigFade(sec, P.wig)));
    const lands = [0, 1].map((i) => landing(sec, i)); lands.forEach((L, i) => { if (L) J[i] = landed(J[i], L.t, L.v, 0.5, Z, GROUND); }); // (down on the mat with their weight: squashed, rebounding, the limbs flung on and back)
    const mood = moodsOf(b, k), V = VARIED.get(b), tapping = b.kind === 'end' && b.ref === 'stop' && V?.tap != null;
    if (b.kind === 'endfight' || (b.kind === 'end' && k < 0.6 && !tapping)) { // (the held one struggling under it: hands and feet thrashing, a beat apart)
      const d = 1 - b.att; J[d] = J[d].map((p, n) => ([HB, HF, FB, FF].includes(n) ? [p[0] + 1.1 * Math.sin(sec * 13 + n * 1.7), p[1] - 0.9 * Math.max(0, Math.sin(sec * 10.5 + n * 2.3))] : p)); // (AN-41 thrashing on smooth curves of its own, each limb out of step, not a pixel flicked back and forth)
    }
    if (tapping) { // VP-8 MMA's tap: the held one's free hand, quick on the mat, or on the holder, or frantic; then still
      const d = 1 - b.att, rate = [6, 7, 11][V.tap], taps = [3, 2, 6][V.tap], s = k * b.dur;
      if (s < taps / rate) { const ph = (s * rate) % 1, lift = ph < 0.5 ? ph * 2 : (1 - ph) * 2, at = V.tap === 1 ? J[b.att][HIP] : [J[d][HF][0], GROUND];
        J[d][HF] = [Math.round(J[d][HF][0] + (at[0] - J[d][HF][0]) * 0.8), Math.round(at[1] - 1 - lift * 4)]; }
    }
    const Wd = worldOf(b, k), M = onMat(J, Wd); for (const i of [0, 1]) J[i] = M.J[i]; // (MR-3 turned to where they are on the ring)
    for (const i of [0, 1]) { const sp = spinOf(b, k, i), turned = sp + (Wd ? Wd.th - (b.thFrom ?? Wd.th) : 0); M.spin[i] += sp; J[i] = stepRound(J[i], P.fig[i], turned); } // (AG-2, AG-3)
    if (Math.abs(M.back[0] - M.back[1]) > 4) order.sort((p, q) => M.back[q] - M.back[p]); // (the one further back drawn first)
    const cam = cameraFor(b, far, (J[0][HIP][0] + J[1][HIP][0]) / 2, J, k);
    const zs = Z * (cam?.zoom ?? 1), sx = (x) => (cam ? 80 + (x - cam.cx) * (cam.far ? -1 : 1) * cam.zoom : x);
    if (cam?.wide) arenaRoom(scr, sec, hype, cam, b.kind === 'entrance' ? Math.round(sx(J[b.w][HIP][0])) : null);
    else if (cam) { closeRoom(scr, sec, hype, cam); if (b.kind === 'corner') chairsAt(scr, cam); } else { room(scr, sec, hype, hall, hypeAt, (J[0][HIP][0] + J[1][HIP][0]) / 2, b.scene === 'final'); mat(scr); chairs(scr, !robed(b)); }
    if (b.scene !== 'pre' && b.scene !== 'entrance' && !cam?.house) referee(scr, b, k, sec, hype, cast.ref, J[b.att]?.[HF], cam, J); // (not while the title card is up: he would stand behind it; behind the packers, even down at the shoulders for a pin)
    if (!cam) for (const i of [0, 1]) matShadow(scr, J[i], M.gy[i]);
    else for (const i of [0, 1]) { const lo = Math.min(J[i][HIP][0], J[i][FB][0], J[i][FF][0]), hi = Math.max(J[i][HIP][0], J[i][FB][0], J[i][FF][0]); scr.toneEllipse(Math.round(80 + ((lo + hi) / 2 - cam.cx) * (cam.far ? -1 : 1) * cam.zoom), cam.gy + 1, Math.round(((hi - lo) / 2 + 5) * cam.zoom), Math.round(2 * cam.zoom), 1); }
    const robe = robed(b), look = (i) => (robe ? robeLook(i) : LOOKS[i]), shown = [];
    if (!cam?.house) order.forEach((i, n) => { shown[i] = person(scr, J[i], M.gy[i], P.dir[i], look(i), who.animals[i], P.fig[i], sec, cam, { near: n ? 0.9 : -0.9, depth: n ? 0.9 : -0.9, hold: !n, join: !!n, turn: P.turn?.[i] || 0, spin: M.spin[i], side: i, mood: mood[i] }); });
    // (VA-7 the robe's hem trailing the walk down the aisle and swinging on when they stop: where the hips were a moment ago)
    const hipX = (i) => (t) => { const g = frame(bc, t); return g.b === b ? packers(g.b, g.k, t).j[i][HIP][0] : J[i][HIP][0]; };
    const sway = (i) => (b.kind === 'entrance' ? Math.max(-3 * zs, Math.min(3 * zs, lagOf(hipX(i), sec, 1.3) * 3 * (zs / Z) * (cam?.far ? -1 : 1))) : 0);
    if (robe) for (const i of order) { robeOver(scr, shown[i], i, zs, sway(i)); person(scr, J[i], M.gy[i], P.dir[i], look(i), who.animals[i], P.fig[i], sec, cam, { only: [24, 25], turn: P.turn?.[i] || 0, spin: M.spin[i] }); } // (the robe's skirt, then the near arm over it) // (each the way its body faces: in a stance, each other; the two drawn as one, so where they hold each other their limbs pass in front of and behind each other as bodies do: AN-30, AN-31)
    if (P.wrap != null) { const a = P.wrap; person(scr, J[a], M.gy[a], P.dir[a], LOOKS[a], who.animals[a], P.fig[a], sec, cam, { near: -0.9, only: [24, 25], spin: M.spin[a] }); } // (holding from behind: the near arm round the front)
    if (!cam?.house) lands.forEach((L, i) => { if (L) dust(scr, Math.round(sx(J[i][HIP][0])), Math.round(cam ? cam.gy + (M.gy[i] - GROUND) * cam.zoom : M.gy[i]), L.t, L.v, zs, 'mat', i + Math.round(b.t)); }); // (the mat slapped where they came down)
    if (!cam) frontCrowd(scr, sec, hype, hall, hypeAt, (J[0][HIP][0] + J[1][HIP][0]) / 2);
    if (b.scene === 'pre') titleCard(scr, who);
    if (b.kind === 'entrance') packerCard(scr, who, b.w, b.w ? SAFE_X : SW - SAFE_X - cardWidth(who, b.w), 14); // (their card, on the side they are not walking in)
    if (!cam) desk(scr, sec, hype, cast);
    overlay(scr, f, who, sec, rep);
  };
  // (BR-2, ED-4 the station's stinger over every cut into and out of a round's moments again)
  const edges = replay ? [] : replayEdges(bc.beats, (b) => b.scene === 'replay');
  const live = (scr, sec) => {
      const f = frame(bc, sec), b = f.b, k = f.k; f.callT = callStart(bc, f.i);
      if (b.scene === 'ad') return commercial(scr, b, k, sec);
      if (b.scene === 'intro' || b.scene === 'stats') return closeUps(scr, f, who, sec);
      if (b.scene === 'desk') return roundDesk(scr, b, k * b.dur, sec, cast, who);
      if (b.scene === 'replay') { // the round winner's moments, again
        matAt(scr, b.src[0] + (b.src[1] - b.src[0]) * k, true);
        const h = t('tv.round.hl', { n: b.rs.r + 1 }).toUpperCase(); scr.rect(0, 0, textWidth(h) + 6, 9, K); scr.text(h, 3, 2, W); return;
      }
      matAt(scr, sec, replay, cams);
  };
  return { total: bc.total, draw(scr, sec) { live(scr, sec); const u = stingerAt(edges, sec); if (u != null) stinger(scr, u); } };
}
// A close camera on the packers in their chairs (BC-19): before the match, one and then the other, big at one side of
// the picture with their card at the other (name, animal, record and streak, height and weight); between rounds, both
// at once, either side of the round's stats.
const sizeOf = (name) => PACKERS.find((p) => p.name === name);
const CALL_HOLD = 5;
// when the call a beat shows was made: the first beat back that carries it (A-8)
export function callStart(bc, i) { const B = bc.beats; let j = i; while (j > 0 && B[j - 1].call === B[i].call) j--; return B[j].t; }
function closeUps(scr, f, who, sec) {
  const b = f.b, k = f.k, P = packers(b, k, sec); P.wig = variedWigs(b, k, P); const J = gripped(P, bodies(b, P, sec, b.hype));
  const intro = b.scene === 'intro', ws = intro ? [b.w] : [0, 1], zoom = intro ? 2.5 : 2.1, off = intro ? 14 : 24;
  const camOf = (i) => ({ zoom, yaw: 0, pitch: 0, gy: 122, cx: J[i][HIP][0] + (i ? -off : off), far: false });
  closeRoom(scr, sec, b.hype, camOf(ws[0]));
  for (const i of ws) { // (the chair under them)
    const c = camOf(i), x = Math.round(80 + (J[i][HIP][0] - c.cx) * zoom), y = Math.round(c.gy + (J[i][HIP][1] - GROUND) * zoom) + 3, half = Math.round(5 * zoom);
    scr.rect(x - half - 1, y - 1, half * 2 + 3, 5, K); scr.rect(x - half, y, half * 2 + 1, 3, M); scr.rect(x - half, y, half * 2 + 1, 1, E);
    for (const lx of [x - half + 1, x + half - 2]) { scr.rect(lx - 1, y + 3, 4, SH, K); scr.rect(lx, y + 3, 2, SH, S); }
  }
  const robe = robed(b);
  for (const i of ws) { const c = camOf(i), shown = person(scr, J[i], GROUND, P.dir[i], robe ? robeLook(i) : LOOKS[i], who.animals[i], P.fig[i], sec, c, { turn: P.turn?.[i] || 0, side: i });
    if (robe) { robeOver(scr, shown, i, Z * zoom); person(scr, J[i], GROUND, P.dir[i], robeLook(i), who.animals[i], P.fig[i], sec, c, { only: [24, 25], turn: P.turn?.[i] || 0 }); } }
  if (intro) packerCard(scr, who, b.w, b.w ? 6 : SW - 6 - cardWidth(who, b.w), 30); // the card
  else statsPanel(scr, b.rs, b.score, who);
  overlay(scr, f, who, sec, false);
}
// a packer's card (BC-4, BC-25): name, animal, record and streak, weight class, height and weight
function cardLines(who, i) {
  const me = sizeOf(who.names[i]), streak = (n) => (n > 0 ? t('tv.streak.won', { n }) : n < 0 ? t('tv.streak.lost', { n: -n }) : '');
  return [[short(who.names[i]), W], [t(`packing.animal.${who.animals[i]}`).toUpperCase(), H], [`${rec(who.records[i])} ${streak(who.streaks[i] || 0)}`.trim(), W], me ? [t(`packing.class.${classOf(me)}`).toUpperCase(), M] : null, me ? [t('tv.size', { ft: Math.floor(me.h / 12), in: me.h % 12, lb: me.lb }), H] : null, me?.past ? [PAST.map((el, k) => `${t(`packing.el.short.${el}`)[0]}${me.past[k]}`).join(' '), W] : null].filter((l) => l && l[0]); // (PA-3 the PAST stats: P A S T, one to ten)
}
const cardWidth = (who, i) => Math.max(...cardLines(who, i).map(([l]) => textWidth(l))) + 10;
function packerCard(scr, who, i, x, y) {
  const lines = cardLines(who, i), w = cardWidth(who, i);
  scr.tone(x + 2, y + 2, w, lines.length * 8 + 5, 1); scr.rect(x, y, w, lines.length * 8 + 5, K); scr.rect(x, y, w, 1, W); scr.rect(x, y + 1, w, 1, M);
  lines.forEach(([l, c], n) => scr.text(l, x + 5, y + 5 + n * 8, c));
}
// the round's stats between the two close-ups: each packer's points, takedowns, holds put on and escapes in it, the
// match score, and who won the round
function statsPanel(scr, R, total, who) {
  const x = 52, w = 56, rows = [['tv.stat.pts', R.pts], ['tv.stat.td', R.td], ['tv.stat.holds', R.holds], ['tv.stat.esc', R.esc], ['tv.stat.rev', R.rev || [0, 0]], ['tv.stat.match', total]];
  scr.tone(x + 2, 18, w, 80, 1); scr.rect(x, 16, w, 80, K); scr.rect(x, 16, w, 1, W); scr.rect(x, 17, w, 1, M);
  const mid = (str, y, c) => scr.text(str, x + Math.round((w - textWidth(str)) / 2), y, c);
  mid(t('tv.stat.round', { n: R.r + 1 }).toUpperCase(), 20, W);
  rows.forEach(([key, v], n) => { const y = 28 + n * 8; mid(t(key).toUpperCase().slice(0, 9), y, M); scr.text(String(v[0]), x + 2, y, W); const r = String(v[1]); scr.text(r, x + w - 1 - textWidth(r), y, W); if (n === rows.length - 1) scr.rect(x + 2, y - 2, w - 4, 1, S); });
  const end = R.winner == null ? [t('tv.stat.even', { n: R.r + 1 }).toUpperCase()] : [t('tv.stat.to', { n: R.r + 1, name: '' }).toUpperCase().trim(), short(who.names[R.winner])];
  end.forEach((l, n) => mid(l.slice(0, 13), 78 + n * 7, n ? W : H));
}
// the desk on the round just gone: the two announcers, the round on the screen behind them, and their word on it, then
// on where the match stands
function roundDesk(scr, b, s, sec, cast, who) {
  const R = b.rs, n = R.r + 1, [a, c] = R.pts, win = R.winner, name = win == null ? '' : short(who.names[win]);
  studioSet(scr, s, sec, cast.desk, [t('tv.stat.round', { n }), win == null ? t('tv.stat.even', { n: '' }).trim() : name]);
  const hi = Math.max(a, c), lo = Math.min(a, c), [ta, tb] = b.total, lead = ta === tb ? null : ta > tb ? 0 : 1;
  const line = s < b.dur / 2
    ? t(win == null || a === c ? 'tv.desk.round.even' : hi - lo >= 6 ? 'tv.desk.round.big' : 'tv.desk.round.close', { n, name, a: hi, b: lo })
    : lead == null ? t('tv.desk.round.tied', { n, a: ta, b: tb }) : t('tv.desk.round.lead', { n, name: short(who.names[lead]), a: Math.max(ta, tb), b: Math.min(ta, tb) });
  bottomLine(scr, line);
}
// a sport with no game on the TV yet: a test card in the six tones
export function testCard(sport) {
  return {
    total: Infinity,
    draw(scr, sec) {
      for (let i = 0; i < 6; i++) scr.rect(Math.round(i * 26.67), 0, 27, 84, [W, H, E, M, S, K][i]);
      for (let x = 0; x < SW; x++) scr.rect(x, 78, 1, 6, [W, H, E, M, S, K][Math.min(5, Math.floor(x / 26.67 + ((x + 1) % 2) * 0.5))]); // (a ramp: each tone dithered into the next)
      for (let i = 0; i < 8; i++) scr.rect(i * 20, 84, 20, 10, i % 2 ? K : W);
      scr.rect(30, 40, 100, 26, K); scr.rect(30, 40, 100, 1, W);
      scr.rect(30, 41, 100, 1, M); centred(scr, String(sport).toUpperCase(), 45, W); centred(scr, t('tv.testcard').toUpperCase(), 55, H);
      scr.rect(0, 94, SW, 26, K); scr.rect(Math.floor(sec * 30) % SW, 100, 12, 1, E); scr.text(t('tv.bug'), 4, 108, W);
    },
  };
}

// ---------- before a bet: the studio show ----------
// Highlights from around the league (any escape from a grip or a hold, any hold put on, any finish), the two
// announcers on the studio set between them, and the commercials: highlights, the desk, a break, the desk, highlights,
// round and round. seed: which matches and which announcers.
const ANNC = { skin: E, suit: M, legs: K, shoes: K, sleeve: M }; // (dark jackets, a white collar and a tie under the head)
function studio(scr, s, sec, cast, line, shot = null) {
  studioSet(scr, s, sec, cast, t('tuner.packing').split(' '), shot);
  bottomLine(scr, t(`tv.studio.${line}`, { a: t(`packing.animal.${cast[0]}`), b: t(`packing.animal.${cast[1]}`) }));
}
// The studio set (docs/BOOKIE.md, DK-1 … DK-3): the back wall of screens, the show's big screen between the two at the
// desk, and the anchors. On the big screen: a picture of the game being talked about when the show has one (shot:
// (screen, sec) → draws a full picture, shown there small, a frame off the game's own broadcast), else the show's
// words (two lines at most). Also the Paradise Sports post-game desk (ui/channels/highlights.js).
// A-6 the desk's framings, a segment each (by when it began, so each segment holds one): the two-shot; a single on
// whoever is talking, the camera in on them, the anchor drawn at that size (not the picture blown up), cut from one to
// the other as the talk passes; and over the shoulder of one, onto the big screen and what is on it
export const DESK_FRAMES = ['two', 'single', 'two', 'screen', 'single'];
export function deskFrame(s, sec) { return DESK_FRAMES[Math.floor(hash(Math.round((sec - s) * 4) * 7 + 3) * DESK_FRAMES.length) % DESK_FRAMES.length]; }
export function studioSet(scr, s, sec, cast, lines, shot = null, o = {}) {
  scr.fill(K);
  studioWall(scr, sec, o);
  const fr = o.frame ?? deskFrame(s, sec);
  if (fr === 'screen') { // (over the shoulder: the screen big, the nearer anchor's back and shoulder dark in the corner)
    bigScreen(scr, sec, lines, shot, { x: 30, y: 8, w: 116, h: 66 });
    scr.rect(0, 78, SW, SH - 78, M); scr.rect(0, 78, SW, 1, W); scr.tone(0, 96, SW, SH - 96, 1);
    scr.ellipse(26, 84, 13, 14, K); scr.ellipse(26, 120, 40, 22, K); scr.rect(13, 96, 27, 10, K); scr.rect(18, 79, 6, 3, S); // (his head and shoulders from behind, the studio light on his hair)
    return;
  }
  bigScreen(scr, sec, lines, shot);
  if (fr === 'single') { const talker = Math.floor(s / 3.2) % 2; anchors(scr, s, sec, cast, t('tv.bug').toUpperCase(), 86, { k: 1.7, fx: talker ? 116 : 44, ox: talker ? 102 : 58 }); return; }
  anchors(scr, s, sec, cast, t('tv.bug').toUpperCase());
}
// the big screen: 72 × 40 between the anchors (twice the old one), framed, its glow on the wall and the floor under it
const BIG_SCREEN = { x: 44, y: 5, w: 72, h: 42 };
export function bigScreen(scr, sec, lines = [], shot = null, at = BIG_SCREEN) {
  const { x, y, w, h } = at;
  scr.rect(x - 2, y - 2, w + 4, h + 4, K); scr.rect(x - 1, y - 1, w + 2, h + 2, S); scr.rect(x, y, w, h, M);
  if (shot && inset(scr, shot, sec, x, y, w, h)) { scr.rect(x, y, w, 1, H); }
  else { scr.rect(x, y, w, h, E); scr.rect(x, y, w, 1, H); scr.rect(x, y + h - 6, w, 6, M); lines.slice(0, 2).forEach((l, i) => centred(scr, fitWords(String(l).toUpperCase(), 16), y + 12 + i * 9, W)); }
  scr.tone(x - 4, y + h + 2, w + 8, 3, -1, (px, py) => (px + py) % 2 === 0);
}
// a full picture drawn small into a rectangle of the screen (every n-th pixel of it), → whether it drew
const OFF = screen(SW, SH);
export function inset(scr, draw, sec, x, y, w, h) {
  try { OFF.fill(K); draw(OFF, sec); } catch { return false; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) scr.set(x + i, y + j, OFF.px[Math.floor((j * SH) / h) * SW + Math.floor((i * SW) / w)]);
  return true;
}
// The studio's back wall (DK-1; SS-1 … SS-4): a few screens, composed. Dark panelled wall with a cove of light along
// its top; the main screen behind the desk (bigScreen); a screen set into the wall either side of it, each showing what
// the segment is about (o.faces: up to two { animal, num, kit, label }: the athletes close up; without them the
// station's emblem, lit); the screens' light on the wall round them and on the floor under them. Still: nothing on it
// flickers or runs. o.faces' labels name who is on them.
export function studioWall(scr, sec, o = {}) {
  scr.rect(0, 0, SW, 80, K);
  // the wall: tall panels, their seams catching the cove light at the top and falling away into the dark
  for (let x = 9; x < SW; x += 22) { scr.rect(x, 0, 1, 70, S); scr.rect(x, 0, 1, 14, M); }
  scr.rect(0, 0, SW, 1, H); scr.rect(0, 1, SW, 1, E); scr.tone(0, 2, SW, 4, -1, (x, y) => (x + y) % 2 === 0);
  // the side screens, each in a lit frame, their light spilling onto the wall round them
  const faces = o.faces || [];
  for (const [i, x] of [[0, 3], [1, 127]]) {
    const y = 10, w = 30, h = 34;
    scr.tone(x - 3, y - 3, w + 6, h + 6, -1, (px, py) => (px + py) % 2 === 0 && (px < x || px >= x + w || py < y || py >= y + h));
    scr.rect(x - 1, y - 1, w + 2, h + 2, S); scr.rect(x - 1, y - 1, w + 2, 1, H);
    const f = faces[i];
    if (o.bare) scr.rect(x, y, w, h, K);
    else if (f) { FACE.fill(K); screenFace(FACE, 0, 0, w, h, f, sec); for (let j = 0; j < h; j++) for (let q = 0; q < w; q++) scr.set(x + q, y + j, FACE.px[j * FACE.w + q]);
      if (f.label) { const l = fitWords(String(f.label).toUpperCase(), 9), lw = textWidth(l), bw = Math.max(w + 2, lw + 6), bx = x - 1 - Math.round((bw - w - 2) / 2); scr.rect(bx, y + h + 2, bw, 8, K); scr.rect(bx, y + h + 2, 2, 8, W); scr.text(l, bx + Math.round((bw - lw) / 2) + 1, y + h + 3, W); } } // (the name whole: the plate as wide as it needs, A-4)
    else { scr.rect(x, y, w, h, K); for (let yy = y; yy < y + h; yy += 4) scr.rect(x, yy, w, 1, S); emblem(scr, x + Math.round(w / 2), y + 15, 7, { sec }); }
    // (the screen's light on the floor under it)
    scr.tone(x + 2, 72, w - 4, 3, -1, (px, py) => (px + py) % 2 === 0);
  }
  // the floor: dark and polished, the line where it meets the wall
  scr.rect(0, 70, SW, 10, S); scr.rect(0, 70, SW, 1, M);
}
const FACE = screen(30, 34);
// an athlete close up on a studio screen (SS-2): their portrait (ui/portrait.js), the one every graphic uses, the
// screen's scan over it
export function screenFace(scr, x, y, w, hgt, p, sec) {
  portrait(scr, x, y, w, hgt, p, sec);
  for (let yy = y + 1; yy < y + hgt; yy += 3) scr.tone(x, yy, w, 1, 1, (px) => px % 2 === 0); // (the scan lines)
}
// the studio's line along the bottom (also Globall's desk)
export function bottomLine(scr, text) { scr.rect(0, 105, SW, 15, K); scr.rect(0, 105, SW, 1, E); scr.rect(0, 106, SW, 1, S); centred(scr, String(text).toUpperCase().slice(0, 39), 109, W); }
// The two announcers at the desk, three-quarters on to the camera and turned to each other (whoever is talking talks
// with a hand), the desk over their laps with its name on the front. Also FastCar's Paradise Sports desk.
// view: { k (how much bigger), fx (the x on the desk the camera is in on: the anchor), ox (where that comes
// on the picture) }: the desk seen closer, everything drawn at that size, the head where a single has it (A-6)
export function anchors(scr, s, sec, cast, label, labelY = 86, view = null) {
  const talker = Math.floor(s / 3.2) % 2, k = view?.k ?? 1, TX = (x) => (view ? Math.round(view.ox + (x - view.fx) * k) : x), TY = (y) => (view ? Math.round(42 + (y - 43) * k) : y), r = (n) => Math.max(1, Math.round(n * k));
  for (const i of [0, 1]) {
    const dir = i ? -1 : 1, j = place(F.talk, i ? 116 : 44, 100, dir, 3), on = talker === i;
    // turned to the camera, the tie forward: the near arm from the outer shoulder, its elbow at the side and the forearm
    // across onto the desk; the inner arm from the inner shoulder, out past the chest to the desk (the talker's
    // gestures with it, to the other)
    const [nx0, ny0] = j[NECK];
    j[EF] = [nx0 - dir * 10, ny0 + 12]; j[HF] = [nx0 - dir * 4, ny0 + 22];
    j[EB] = [nx0 + dir * 8, ny0 + 13]; j[HB] = [nx0 + dir * 15, ny0 + 20];
    // AP-6 each line its own gesture, eased in at its start and out at its end: the talker points across at the screen
    // behind, opens both hands, counts a point off with a hand up, chops the desk, or just talks with the inner hand; the
    // listener nods, leans back laughing, leans in on the desk, or turns to the camera
    const seg = Math.floor(s / 3.2), f = (s / 3.2) % 1, w = ease(Math.min(1, f / 0.14, (1 - f) / 0.14)), g = Math.floor(hash(seg * 5 + i * 17) * 5), lean = (dx) => shift(j, [HEAD, NECK, EB, HB, EF, HF], Math.round(dx * dir * w), 0);
    if (on) {
      j[HB][0] += Math.round(wave(sec, 5, i) * 2) * dir; j[HB][1] += Math.round(wave(sec, 3.7, i) * 2) - 1;
      if (g === 0) { j[HB][0] += Math.round(10 * w) * dir; j[HB][1] -= Math.round(12 * w); j[EB][1] -= Math.round(5 * w); } // (pointing to the screen)
      else if (g === 1) { j[HB][0] += Math.round(4 * w) * dir; j[HB][1] -= Math.round(5 * w); j[HF][0] -= Math.round(5 * w) * dir; j[HF][1] -= Math.round(6 * w); } // (both hands open)
      else if (g === 2) { j[HB][1] -= Math.round(14 * w); j[EB][1] -= Math.round(6 * w); } // (a hand up, counting it off)
      else if (g === 3) { j[HB][1] += Math.round((Math.abs(wave(sec, 2.6, i)) * 4 - 3) * w); lean(1); } // (chopping the desk)
    } else {
      j[HF][0] += Math.round(wave(sec, 2.1, i)) * dir; // (the near hand taps the desk)
      if (g === 1) { lean(-2); shift(j, [HEAD], 0, -Math.round(w)); } // (leaning back, laughing)
      else if (g === 2) lean(2); // (leaning in on the desk)
    }
    shift(j, [HEAD], 0, on ? Math.round(wave(sec, 7, i)) : g === 0 && wave(sec, 2.4, i) > 0.3 ? 1 : 0); // (talking, or nodding along)
    const fj = snap(view ? j.map(([x, y]) => [TX(x), TY(y)]) : j);
    if (view && (fj[NECK][0] < -40 || fj[NECK][0] > SW + 40)) continue; // (the other one, out of this picture)
    const [nx, ny] = fj[NECK], collar = (c) => { scr.rect(nx - r(4), ny + 1, r(9), r(4), c); }; // (drawn under the head: the head sits in the collar)
    figure(scr, fj, ANNC, r(3), [], true, { kind: 'three', dir, open: true }); collar(W); scr.rect(nx - r(4), ny + r(4), r(9), 1, H); scr.rect(nx - r(1), ny + r(3), r(3), r(9), E); scr.rect(nx + r(1), ny + r(3), r(1), r(9), S); scr.line(nx - r(5), ny + 2, nx - r(2), ny + r(11), S, 1); scr.line(nx + r(5), ny + 2, nx + r(2), ny + r(11), S, 1); // (the collar, the tie, the jacket's lapels) // (no head of the body's own: the animal's goes on below)
    const hp = headFor(cast[i], fj, dir, 'talk', sec, view ? Math.round(2 * k) : 2), [hx, hy] = fj[HEAD];
    for (const [dx, dy, c] of hp) if (c !== K) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) scr.set(hx + dx + ox, hy + dy + oy, K);
    const has = new Set(hp.map(([dx, dy]) => `${dx},${dy}`));
    for (const [dx, dy, c] of hp) scr.set(hx + dx, hy + dy, c !== K && !has.has(`${dx},${dy + 1}`) ? shadeOf(c) : c); // (lit from above: the underside of the head a tone down)
  }
  // the desk: its top catching the studio lights, its front falling into shadow toward the floor, the name set into it
  { const R = (x, y, w, h, c) => scr.rect(TX(x), TY(y), Math.max(1, TX(x + w) - TX(x)), Math.max(1, TY(y + h) - TY(y)), c), T = (x, y, w, h, n, pat) => scr.tone(TX(x), TY(y), TX(x + w) - TX(x), TY(y + h) - TY(y), n, pat);
    R(14, 76, 132, 32, M); R(14, 76, 132, 2, W); R(14, 78, 132, 1, H); R(14, 79, 132, 1, E);
    T(14, 96, 132, 12, 1); T(14, 92, 132, 4, 1, (x, y) => (x + y) % 2 === 0); R(14, 80, 2, 28, S); R(144, 80, 2, 28, S);
    if (view) return; } // (close in, the desk's front fills the foot of the picture: no logo cut in half)
  // (BR-1 the station's logo set into the desk front, lit)
  void label; const L = lockupSize('mid'); logo(scr, Math.round((SW - L.w) / 2), labelY - 8, 'mid');
}
const STUDIO_LINES = 4;
// A studio show, round and round, from its segments: build({ add, adBreak, talk }) lays them out (clips: { kind: 'hl',
// dur, from, ch }, a channel from a moment); mark(scr) labels a clip as highlights; desk(scr, into, sec, line) draws the
// desk. Also Globall's.
export function studioShow(rng, build, mark, desk) {
  const segs = []; let at = 0, ads = [], line = 0;
  const add = (o) => { o.t = at; at += o.dur; segs.push(o); };
  const adBreak = () => { if (ads.length < 3) ads = rng.shuffle([...Array(ADS).keys()]); add({ kind: 'ad', dur: AD_SECS, ads: ads.splice(0, 3) }); };
  const talk = () => add({ kind: 'talk', dur: 8 + rng.next() * 3, line: line++ % STUDIO_LINES });
  build({ add, adBreak, talk });
  const total = at;
  return {
    total: Infinity, segs,
    draw(scr, sec) {
      const s = ((sec % total) + total) % total; let lo = 0; while (lo < segs.length - 1 && segs[lo + 1].t <= s) lo++;
      const g = segs[lo], into = s - g.t;
      if (g.kind === 'hl') { g.ch.draw(scr, g.from + into);
        // (HL-16 a play from the league's library: who made it, on a strip of its own along the bottom over the game's
        // own call, the side's name let go before the player's if it is too long; the mark beside it)
        if (g.label) { const room = Math.floor((SW - SAFE_X * 2 - textWidth(t('tv.highlights')) - 10) / 4), full = String(g.label).toUpperCase(), l = full.length <= room ? full : fitWords(full.split(', ')[0], room), y = SH - SAFE_Y - 6; scr.rect(0, y - 3, SW, SH - y + 3, K); scr.rect(0, y - 3, SW, 1, E); scr.text(l, SAFE_X, y, W); }
        return mark(scr); }
      if (g.kind === 'ad') return commercial(scr, g, into / g.dur, sec);
      // (the desk's big screen: the clip they are talking about, the one just shown or the next, looping, DK-5)
      let c = null; for (let i = lo - 1; i >= 0 && !c; i--) if (segs[i].kind === 'hl') c = segs[i]; c ||= segs.find((x) => x.kind === 'hl');
      desk(scr, into, sec, g.line, c ? (s2, s3) => c.ch.draw(s2, c.from + (s3 % Math.max(0.5, c.dur))) : null);
    },
  };
}
export function studioChannel(seed) {
  const rng = new RNG(seed >>> 0);
  const cast = [ANIMALS[rng.int(ANIMALS.length)], ANIMALS[rng.int(ANIMALS.length)]];
  // the clips: a couple from each of the league's bouts today, as they were wrestled (today.js); never a bout made up
  // for the show
  const reel = [], real = rng.shuffle(todayRecs('packing')); let at = 0;
  const fill = (n) => {
    while (reel.length < n && at < real.length) {
      const rec = real[at++], bc = rec.cut || costly(`studio:${rec.key}`, () => broadcast(rec.match));
      const ch = packingChannel(bc, rec.who, { replay: true });
      const hl = highlights(bc); for (let i = 0; i < 2 && hl.length; i++) { const c = hl.splice(rng.int(hl.length), 1)[0]; reel.push({ kind: 'hl', dur: c.t1 - c.t0, from: c.t0, ch }); }
    }
  };
  const show = studioShow(rng, ({ add, adBreak, talk }) => {
    for (let c = 0; c < 6; c++) { fill(3); for (const x of reel.splice(0, 3)) add(x); talk(); adBreak(); talk(); fill(2); for (const x of reel.splice(0, 2)) add(x); }
  }, (scr) => { const h = t('tv.highlights').toUpperCase(); scr.rect(0, 0, SAFE_X + textWidth(h) + 3, SAFE_Y + 7, K); scr.text(h, SAFE_X, SAFE_Y, W); }, (scr, into, sec, line, shot) => studio(scr, into, sec, cast, line, shot));
  return { ...show, cast };
}
export const packersAt = (b, k, sec = 0) => packers(b, k, sec); // (for the checks: the pair at a moment of a beat)
// (for the checks: where the two are drawn at a moment of a beat, turned on the ring: their hips and how they face)
export const onRingAt = (b, k, sec = 0) => { const P = packers(b, k, sec), W = worldOf(b, k), M = onMat(P.j, W); return { hips: M.J.map((J) => J[HIP]), th: W?.th ?? 0, spin: [0, 1].map((i) => M.spin[i] + spinOf(b, k, i)) }; };

// ---------- for the build menu's animation viewer (ui/animlib.js) ----------
// The pair as the broadcast draws it, one depth pass for the two (AN-31): P a pair state ({ j, dir, fig, wig, front,
// wrap, turn }, as placePair or bridgedPair give it), its idles played at sec, the hands put on the other where they
// grip (gripped), at a camera on the mat ({ zoom, cx, gy }, about the picture's middle). animals: the two heads.
export const WIGS = Object.keys(WIG);
// (a figure's joints at sec under its idle; P.wigFrom: [the idles it is coming out of, how far into the new ones 0 … 1]: the
// two mixed, as the bout eases one idle into the next (wigFade), never switched)
const idled = (P, i, sec, ph, hype) => { const at = (w) => (w ? idle(P.j[i], w, sec, ph, hype) : P.j[i]); const k = P.wigFrom?.[1] ?? 1, was = P.wigFrom?.[0]?.[i] ?? null, now = P.wig?.[i] ?? null; return P.wigFrom && was !== now && k < 1 ? mix(at(was), at(now), ease(Math.max(0, k))) : at(now); };
export function drawPair(scr, P, sec, cam, animals = ['fox', 'owl'], hype = 0.3) {
  if (P.single) { const j = idled(P, 0, sec, 0.7, hype); return [person(scr, j, GROUND, P.dir[0], LOOKS[0], animals[0], P.fig[0], sec, cam, { turn: P.turn?.[0] || 0 })]; }
  const J = gripped(P, [0, 1].map((i) => idled(P, i, sec, i * 2.3 + 0.7, hype)));
  const order = P.front === 1 ? [0, 1] : [1, 0];
  order.forEach((i, n) => person(scr, J[i], GROUND, P.dir[i], LOOKS[i], animals[i], P.fig[i], sec, cam, { near: n ? 0.9 : -0.9, depth: n ? 0.9 : -0.9, hold: !n, join: !!n, turn: P.turn?.[i] || 0 }));
  if (P.wrap != null) { const a = P.wrap; person(scr, J[a], GROUND, P.dir[a], LOOKS[a], animals[a], P.fig[a], sec, cam, { near: -0.9, only: [24, 25] }); }
  return J;
}
// a single packer figure (a pose of F) placed on the mat at x, facing dir, playing an idle
export const packerFig = (fig, x, dir, wig = null) => ({ single: true, j: [place(F[fig] || F.up, MID + x, GROUND, dir, Z)], dir: [dir], fig: [fig], wig: wig ? [wig] : null });
export { bridgedPair, bridgesIn, stepped as packStepped, GROUND as PACK_GROUND, MID as PACK_MID, Z as PACK_Z };
// (… and the two packers' joints at sec, as drawPair would place them: for the animation checks)
export function pairJoints(P, sec, hype = 0.3) {
  if (P.single) return [idled(P, 0, sec, 0.7, hype)];
  return gripped(P, [0, 1].map((i) => idled(P, i, sec, i * 2.3 + 0.7, hype)));
}
