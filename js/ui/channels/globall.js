// Globall on the Sports Book's TV (docs/GLOBALL.md): draws a broadcast (sport/globall.js) at any moment, in six
// tones of green at 160 × 120. The stadium camera, locked high in the main stand, slides along to follow the ball goal to goal:
// the far stand and its boards, the pitch in perspective with the 22 small players round the ball, the near crowd, and
// the broadcast bar along the top. Close-ups for the celebrations, the frustration and the goalkeeper's punt; a closer
// view for each kick-off; the shootout from behind the kicker; and, for a goal shown again in the studio show, a camera
// somewhere else in the ground. Everyone is one of the twelve animals, and an athlete (ui/athlete.js).
// Everything here is a function of the moment, so the same second always draws the same picture.
import { chromeOf, captionOf, tagWord, tagBox, sourceMark } from './chrome.js';
import { printFor } from '../kitprint.js';
import { RIG, drawSport, gaitRun } from '../sportbody.js';
import { stinger, stingerAt, replayEdges, logo, lockupSize } from '../station.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { poseOf as trackPose, DIVE as DIVE0, variant } from '../animstate.js';
import { divePose } from '../kbmoves.js';
// (the dive's poses with their bodies written on the rig, as Kickball's are: converted from the eleven points, a body laid
// out on the ground could not tell which way up it was, and came down arched up off the grass with an arm in the air)
const DIVE = Object.fromEntries(['launch', 'flight', 'chest'].map((k) => { const q = DIVE0[k].slice(); q.rig = divePose(k); return [k, q]; }));
import { minBlend } from '../animcheck.js';
import { mannerOf, styled, tire, tiredAt, keep } from '../variety.js';
import { runPose, runPoseM, runner, cycleLen, cycleM, FOOT, PX_M, stepRate } from '../runcycle.js';
import { miniPose, drawMini } from '../kbmini.js';
import { landed, dust } from '../impact.js';
import { strideTo, reach as reachTo, eyesOn } from '../fit.js';
import { followTrackAhead, liveliness } from '../follow.js';
import { W, E, S, K, H, M, HEAD, NECK, KB, KF, EB, EF, darker, TV_W as SW, TV_H as SH, mix, textWidth, HIP, HB, HF, FB, FF, screen, SAFE_X, SAFE_Y } from '../pix.js';
import { athlete, rig, BUILDS } from '../athlete.js';
import { head3 } from '../heads3d.js';
import { camera, onScreen, line3, line3 as draw3, poly, shadowFill } from '../pix3d.js';
import { ground, stood, lineHalf, crowd, cast, HOUSE, emptySeat, setHouse, houseOf, LIGHT, setLight, lightOf } from '../fieldcam.js';
import { frame } from '../../sport/packing.js';
import { ANIMALS } from '../../content/packers.js';
import * as GL from '../../sport/globall.js';
import { CLUBS } from '../../content/clubs.js';
import { commercial, anchors, headFor, headScale, roundSize, hash, animalAt, crowdHead, centred, studioShow, bottomLine, studioWall, bigScreen } from './packing.js';
import { RNG, clamp } from '../../util.js';
import { wrapLine, fitWords } from '../fitwords.js';
import { shotNote, seen } from '../intents.js';
import { LIBRARY } from './libhook.js';
export const wrapCall = (line, max = CALL_MAX) => wrapLine(line, max);
import { costly } from './soon.js';
import { todayRecs } from '../../today.js';
import { drawFlag } from '../flag.js';
import { SEASON0 } from '../../content/season0.js';
import { t } from '../../text.js';

const wave = (s, f, ph) => Math.sin(s * f + ph);
const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
// A running stride as eight poses (name1 … name8) from the four of one foot's step (contact, down, passing, up), each
// 'head neck hip | arm A | arm B | leg A | leg B'; the second step is the first with A and B swapped. (fixed: the arms
// held as they are, both back, through both steps)
const stride = (name, steps, fixed = false) => {
  const out = {}, parts = steps.map((st) => st.split('|').map((g) => pose(g.trim())));
  parts.forEach(([body, aA, aB, lA, lB], i) => { out[`${name}${i + 1}`] = [...body, ...aA, ...aB, ...lA, ...lB]; out[`${name}${i + 5}`] = [...body, ...(fixed ? aA : aB), ...(fixed ? aB : aA), ...lB, ...lA]; });
  return out;
};
// ---------- the big figures (close-ups, kick-offs, the shootout): poses facing right, feet at 0 ----------
export const F = {
  stand: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 1,-12 1,-9 1,-5 1,0 -1,-5 -1,0'),
  run1: pose('2,-18 1,-16 0,-9 -2,-13 -4,-10 3,-13 5,-15 3,-5 5,-2 -2,-5 -4,-1'),
  run2: pose('2,-18 1,-16 0,-9 3,-13 5,-15 -2,-13 -4,-10 -2,-5 -4,-1 3,-5 5,-2'),
  ...stride('r', [ // the run, a stride in eight frames (four a foot, the other four the same with the legs and arms swapped):
    '4,-19 3,-16 0,-9 | 4,-13 6,-11 | -1,-13 -4,-11 | -2,-5 -5,-3 | 3,-5 5,0', // contact: the front foot reaching down, heel first, the back foot just off
    '4,-18 3,-15 0,-8 | 3,-12 5,-10 | -1,-12 -3,-10 | -2,-4 -6,-3 | 2,-4 1,0', // down: the weight on it, the knee bent, the back heel kicking up behind
    '4,-19 3,-16 0,-9 | 1,-13 2,-10 | 0,-13 -2,-10 | 2,-6 -1,-4 | 0,-5 -1,0', // passing: the swinging knee coming through under the hips, the foot tucked high
    '4,-20 3,-17 0,-10 | -1,-14 -4,-12 | 4,-14 6,-12 | 4,-7 4,-3 | -1,-6 -4,-2', // up: pushed off, both feet off the grass, the knee driving forward
  ]),
  ...stride('n', [ // the arms-back sprint: leant right over, both arms straight out behind, the same stride under it
    '7,-16 5,-14 0,-8 | -1,-13 -6,-13 | -2,-12 -7,-11 | -2,-4 -5,-2 | 3,-4 5,0',
    '7,-15 5,-13 0,-7 | -1,-12 -6,-12 | -2,-11 -7,-10 | -2,-3 -6,-3 | 2,-3 1,0',
    '7,-16 5,-14 0,-8 | -1,-13 -6,-13 | -2,-12 -7,-11 | 2,-5 -1,-3 | 0,-4 -1,0',
    '7,-17 5,-15 0,-9 | -1,-14 -6,-14 | -2,-13 -7,-12 | 4,-6 4,-2 | -1,-6 -4,-2',
  ], true),
  // (the animation pass, AN-20 – AN-27) the other gaits, by the same four keys of a step: the walk (upright, the arms
  // hanging and swinging a little, a foot always down), the jog (a short low stride, the arms bent and loose), and the
  // sprint (leant well over, the knee driven high, the arms pumping hard and straight)
  ...stride('w', [
    '1,-19 1,-16 0,-9 | 1,-12 2,-9 | -1,-12 -2,-9 | -1,-5 -3,0 | 2,-5 3,0',
    '1,-19 1,-16 0,-9 | 0,-12 1,-9 | 0,-12 -1,-9 | -1,-5 -2,0 | 1,-5 2,-1',
    '1,-20 1,-17 0,-10 | -1,-13 -1,-10 | 1,-13 1,-10 | 0,-5 0,0 | 1,-6 0,-2',
    '1,-20 1,-17 0,-10 | -1,-13 -2,-10 | 1,-13 2,-10 | 2,-5 3,-1 | -1,-5 -2,0',
  ]),
  ...stride('j', [
    '3,-19 2,-16 0,-9 | 3,-12 5,-11 | -1,-12 -3,-11 | -1,-5 -3,-2 | 2,-5 4,0',
    '3,-18 2,-15 0,-8 | 2,-12 4,-11 | -1,-12 -2,-11 | -1,-4 -4,-2 | 1,-4 1,0',
    '3,-19 2,-16 0,-9 | 1,-12 2,-10 | 0,-12 -1,-10 | 1,-6 0,-3 | 0,-5 -1,0',
    '3,-19 2,-16 0,-9 | -1,-13 -3,-11 | 3,-13 5,-12 | 3,-6 3,-2 | -1,-5 -3,-2',
  ]),
  ...stride('p', [
    '6,-18 4,-15 0,-9 | 5,-14 6,-17 | -2,-13 -6,-11 | -3,-5 -7,-3 | 3,-5 6,0',
    '6,-17 4,-14 0,-8 | 4,-13 5,-16 | -2,-12 -5,-10 | -3,-4 -8,-4 | 2,-4 2,0',
    '6,-18 4,-15 0,-9 | 1,-13 2,-10 | 0,-13 -2,-10 | 3,-7 1,-4 | 0,-5 -1,0',
    '6,-19 4,-16 0,-10 | -2,-14 -6,-12 | 5,-15 6,-18 | 6,-8 6,-4 | -2,-6 -6,-3',
  ]),
  // backpedalling: upright, a little sat back, short steps behind; the start's drive (low, leant over, the arms pumping);
  // the stop (planted, leant back against it, arms out); the cut (the outside foot planted wide, the hips low, leaning in)
  ...stride('b', [
    '-1,-18 -1,-15 0,-8 | 2,-12 4,-11 | -2,-12 -3,-10 | -2,-4 -4,0 | 2,-4 1,-1',
    '-1,-18 -1,-15 0,-8 | 1,-12 3,-11 | -1,-12 -2,-10 | -1,-4 -3,0 | 1,-4 1,-2',
    '-1,-19 -1,-16 0,-9 | 0,-12 1,-10 | 0,-12 -1,-10 | 0,-5 0,-1 | 0,-5 -1,0',
    '-1,-19 -1,-16 0,-9 | -2,-12 -3,-10 | 2,-12 4,-11 | 1,-5 2,-2 | -2,-5 -3,0',
  ]),
  drive: pose('7,-15 5,-13 0,-7 6,-11 7,-14 -2,-10 -5,-8 4,-5 5,0 -3,-4 -7,-3'),
  brake: pose('-2,-18 -2,-15 0,-8 3,-12 6,-12 -3,-12 -6,-11 3,-4 6,0 -2,-4 -2,0'),
  cut: pose('3,-16 2,-13 0,-7 3,-10 6,-8 -2,-10 -4,-12 3,-4 2,0 -3,-4 -7,0'),
  // walking off with both hands on the head
  hw1: pose('0,-18 0,-15 0,-8 -3,-16 -1,-19 3,-16 1,-19 -1,-4 -2,0 1,-4 2,0'),
  hw2: pose('0,-19 0,-16 0,-9 -3,-17 -1,-20 3,-17 1,-20 1,-5 1,0 -1,-5 -1,0'),
  // the knee slide: dropping, down on the knees, leant back with the arms flung wide, then the roar
  drop: pose('4,-15 3,-12 0,-6 3,-10 6,-9 2,-9 5,-8 3,-3 0,-1 4,-2 1,0'),
  kneel: pose('1,-15 1,-12 0,-5 -1,-9 -1,-6 2,-9 2,-6 4,-1 -2,0 5,-1 -1,0'),
  slideBack: pose('-4,-14 -2,-11 0,-5 -5,-14 -7,-17 1,-14 3,-18 4,-1 -2,0 5,-1 -1,0'),
  roar1: pose('2,-15 1,-12 0,-5 -2,-10 0,-12 3,-10 4,-12 4,-1 -2,0 5,-1 -1,0'),
  roar2: pose('1,-15 1,-12 0,-5 -2,-14 -2,-18 3,-14 3,-18 4,-1 -2,0 5,-1 -1,0'),
  // pulling up; the crouch under the corner flag, one hand on the pole, the other fist pumping
  brake: pose('-1,-19 -1,-16 0,-9 2,-13 4,-12 -2,-12 -3,-10 2,-5 4,-1 -2,-4 -1,0'),
  duck: pose('3,-12 2,-10 -1,-5 4,-13 6,-16 3,-8 5,-7 3,-6 3,0 4,-5 4,0'),
  duckPump: pose('3,-12 2,-10 -1,-5 4,-13 6,-16 1,-12 1,-15 3,-6 3,0 4,-5 4,0'),
  // the leap with both fists, and square on with the arms out wide, roaring
  crouchUp: pose('3,-15 2,-12 0,-6 3,-10 4,-7 2,-9 4,-6 3,-3 1,0 4,-3 2,0'),
  leap: pose('1,-20 1,-17 0,-10 -1,-16 -1,-21 2,-16 2,-21 2,-6 1,-2 -1,-6 -2,-2'),
  land: pose('2,-16 2,-13 0,-7 -2,-11 -4,-9 3,-11 5,-9 3,-4 2,0 -2,-4 -2,0'),
  wide: pose('0,-19 0,-16 0,-9 -5,-15 -5,-19 5,-15 5,-19 -2,-5 -3,0 2,-5 3,0'),
  wide2: pose('0,-19 0,-16 0,-9 -6,-13 -8,-15 6,-13 8,-15 -2,-5 -3,0 2,-5 3,0'),
  hug: pose('3,-18 2,-15 0,-9 5,-14 9,-13 5,-13 9,-12 1,-5 2,0 -1,-5 -2,0'),
  // gutted: hands on the head, the crouch with hands on knees, looking up; sat in the goal slapping the grass
  head: pose('0,-19 0,-16 0,-9 -3,-17 -1,-21 3,-17 1,-21 1,-5 1,0 -1,-5 -1,0'),
  squat: pose('3,-10 2,-9 -2,-5 1,-7 3,-4 2,-7 4,-4 2,-3 3,0 -1,-3 0,0'),
  lookUp: pose('-1,-19 0,-16 0,-9 -2,-12 -1,-9 2,-12 1,-9 1,-5 1,0 -1,-5 -1,0'),
  sat: pose('1,-12 1,-9 0,-3 3,-6 5,-3 2,-6 4,-2 5,-2 8,0 4,-1 7,0'),
  satSlap: pose('1,-12 1,-9 0,-3 3,-6 5,-3 2,-9 3,-12 5,-2 8,0 4,-1 7,0'),
  // the punt: the ball held, two steps, released, the swing through, the follow-through
  hold: pose('0,-19 0,-16 0,-9 2,-13 3,-11 2,-12 3,-11 1,-5 1,0 -1,-5 -1,0'),
  step1: pose('1,-19 1,-16 0,-9 3,-13 5,-12 3,-12 5,-11 -2,-5 -4,-1 2,-5 4,0'),
  step2: pose('1,-19 1,-16 0,-9 3,-13 5,-12 3,-12 5,-11 2,-5 4,0 -2,-5 -4,-1'),
  drop2: pose('0,-19 0,-16 0,-9 -3,-13 -6,-13 3,-13 6,-14 1,-5 2,0 -2,-5 -4,-2'),
  strike: pose('-1,-19 -1,-16 0,-9 -4,-13 -7,-14 3,-14 6,-16 0,-5 0,0 4,-8 8,-10'),
  follow: pose('-3,-18 -2,-15 0,-9 -5,-13 -8,-12 2,-15 4,-18 0,-5 1,0 3,-11 5,-17'),
  // a shot off the grass, with the body in it: the last stride lands the plant foot beside the ball, the body leant
  // back over it and the kicking leg drawn right back, heel high, the arms out wide for balance; then over the ball,
  // the plant knee giving, the leg whipping through low; then the follow-through high across, up on the toe of the
  // plant foot, the arms swinging against it
  backswing: pose('-1,-18 -1,-15 -1,-9 3,-13 6,-12 -4,-14 -7,-13 2,-5 2,0 -3,-6 -7,-9'),
  // (the reference: the knee leads. The thigh swings through to under the hips while the shin still trails behind it,
  // heel up; only then does the shin snap straight into the ball. A leg swung through as one stiff piece looks weak.)
  kneeDrive: pose('1,-18 0,-15 0,-9 3,-13 6,-13 -4,-14 -8,-13 2,-5 2,0 2,-5 -3,-5'),
  contact: pose('2,-17 1,-14 0,-8 4,-12 7,-13 -4,-13 -8,-14 2,-4 1,0 3,-6 6,-2'),
  through: pose('0,-20 0,-17 0,-10 -3,-14 -6,-12 3,-15 6,-17 0,-5 -1,-1 4,-11 7,-16'),
  // a low, driven shot's finish: the body kept over the ball, the leg stopping about hip height, up on the plant toe
  followLow: pose('1,-18 1,-15 0,-9 -4,-13 -7,-12 3,-14 6,-15 0,-5 1,-1 4,-8 8,-9'),
  // the kick-off: up on the toes, the referee's whistle and arm, the tap back
  ready2: pose('0,-18 0,-15 0,-8 -2,-11 -1,-8 2,-11 3,-8 1,-4 2,0 -1,-4 -2,0'),
  whistle: pose('0,-19 0,-16 0,-9 -1,-17 -1,-22 2,-14 2,-18 1,-5 1,0 -1,-5 -1,0'),
  tap: pose('1,-19 1,-16 0,-9 -2,-12 -3,-9 2,-12 3,-9 1,-5 1,0 0,-4 -4,-2'),
  // the shootout's goalkeeper
  fists: pose('0,-19 0,-16 0,-9 -2,-15 -2,-20 2,-15 2,-20 1,-5 2,0 -1,-5 -2,0'),
  // G5 the referee's card held straight up over his head; the assistant's flag the same
  cardUp: pose('0,-19 0,-16 0,-9 -1,-12 -1,-9 1,-23 1,-28 1,-5 1,0 -1,-5 -1,0'),
  // G1 the throw-in: the ball up behind the head in both hands, rocked back on the heels; then over and out
  throwUp: pose('-1,-19 -1,-16 0,-9 -3,-19 -2,-22 -1,-19 -1,-22 1,-5 2,0 -1,-5 -2,0'),
  throwOut: pose('1,-19 1,-16 0,-9 3,-18 6,-20 3,-17 6,-19 1,-5 2,0 -1,-5 -3,0'),
  // the wall: stood shoulder to shoulder, hands crossed in front of themselves
  wallStand: pose('0,-19 0,-16 0,-9 -1,-12 1,-8 1,-12 -1,-8 1,-5 1,0 -1,-5 -1,0'),
  ready: pose('0,-18 0,-15 0,-8 -4,-12 -7,-11 4,-12 7,-11 -3,-4 -4,0 3,-4 4,0'),
  // (the dive, from slow-motion reference: laid out on the side and tilted up toward the ball, both arms past the head to
  // it, the head between them; the far leg kicked up bent at the knee, the push leg trailing straight down and back)
  dive: pose('10,-11 7,-10 0,-8 11,-12 15,-13 11,-11 15,-11 -4,-7 -8,-5 -3,-12 -7,-14'),
  crouch: pose('0,-13 0,-11 0,-6 -3,-8 -4,-4 3,-8 4,-4 -3,-3 -4,0 3,-3 4,0'),
  // brought down: going over forward, arms out to break the fall, a leg taken away behind; then sprawled on the grass
  tumble: pose('7,-11 5,-10 0,-9 7,-7 9,-4 6,-8 9,-6 -3,-11 -6,-14 -1,-6 -2,-2'),
  // (down on the side, the hip and the lower forearm taking it, not the belly, the top leg still up as it comes down)
  sprawl: pose('9,-5 7,-5 0,-5 8,-3 11,-2 7,-4 10,-3 -4,-4 -8,-3 -3,-7 -6,-9'),
  // the animation pass (docs/ANIMATION.md): the low diving header, flat out with the head leading and the arms back; the
  // leaping volley, laid back in the air, the foot up through it; a foot stuck out to turn it in; the bicycle kick, back to
  // goal and upside down, the foot over the head; up off the grass a knee at a time; a flinch, hands to the face
  diveHead: pose('11,-6 8,-6 0,-6 4,-4 1,-3 4,-5 1,-4 -4,-7 -8,-8 -4,-6 -8,-6'),
  volley: pose('-3,-19 -2,-16 0,-9 -5,-13 -8,-11 2,-14 5,-16 -2,-5 -4,-1 5,-10 9,-13'),
  poke: pose('-1,-18 -1,-15 0,-8 -4,-12 -6,-10 3,-12 6,-11 -1,-4 -2,0 5,-4 9,-2'),
  bicycle: pose('-6,-7 -4,-8 1,-10 -3,-6 -6,-4 0,-7 -2,-4 5,-13 7,-16 -1,-15 -4,-19'),
  upKnee: pose('3,-12 2,-10 -1,-5 3,-7 5,-3 2,-8 4,-4 -1,-2 -3,0 3,-3 4,0'),
  flinch: pose('-1,-18 -1,-15 0,-8 1,-14 2,-17 1,-13 1,-17 -1,-4 -2,0 1,-4 2,0'),
  tipOver: pose('0,-19 0,-16 0,-9 -2,-15 -2,-20 1,-17 1,-23 1,-5 2,0 -1,-5 -2,0'),
  // (VG: two more ways of celebrating: a finger to the lips at the other side's fans, the other hand cupped at the ear;
  // down on one knee pointing both hands at the sky)
  shush: pose('0,-19 0,-16 0,-9 -3,-15 -3,-18 2,-14 1,-17 -2,-5 -3,0 2,-5 3,0'),
  kneelSky: pose('0,-15 0,-12 0,-5 -1,-16 -2,-21 1,-16 2,-21 4,-1 -2,0 5,-1 -1,0'),
};
// how each pose holds its head (packing.js headFor): face down diving, bowed when down, square on looking along
const HEAD_AS = { dive: 'flat', ready: 'flexFront', crouch: 'flexFront' };
// (the kits: shirt and sleeves, shorts on the thighs, socks on the shins, black boots; the arms the animal's own tone)
const LOOKS = { light: { skin: H, sleeve: W, suit: W, thigh: K, legs: W, shoes: K }, dark: { skin: H, sleeve: K, suit: K, thigh: W, legs: K, shoes: K } };
const ACCENT = { light: E, dark: M };
const keeperLook = (tone) => ({ skin: H, glove: W, sleeve: H, suit: H, thigh: tone === 'light' ? K : W, legs: H, shoes: K }); // (AG-3: bright: the gloves white, the jersey the light tint, hooped in black, so he is like neither side)
const REF = { skin: H, sleeve: K, suit: K, thigh: K, legs: K, shoes: K };

// One athlete on the picture (ui/athlete.js): a pose with its own (0, 0) at (x, y), facing dir, z pixels a unit, in a
// look, with its animal's head. o: { plane: 'front' or 'back' for a pose drawn square to the camera; as: how the head
// sits (packing.js headFor); big: the head's size; pat, accent: the kit's pattern; build; shadow; floor }. The kit's
// pattern is on the shirt itself, so it turns and folds with the body. → where the joints came out (pix.js's eleven)
// AN-42 nobody is ever still: the breath and the drift of weight.js's moving hold under every pose the close-ups draw,
// the body above the hips only (the legs are the pose's: a planted foot stays where it is), each animal on its own phase
const aliveOf = (animal, sec, as = '') => ({ breath: sec + ((ANIMALS.indexOf(animal) + 1) * 1.37 + String(as).length * 0.61), run: true, m: 0.45 });
export { aliveOf };
function actor(scr, pose, x, y, dir, z, look, animal, sec, o = {}) {
  const build = BUILDS[o.build] || BUILDS.globall, sk = rig(pose, o.plane || 'side', build);
  // (side on, the head is its drawing, in profile; square to the camera it is in the round, face or back of the head to
  // us, looking a little along the stands one way and then the other)
  const round = o.plane === 'front' || o.plane === 'back' || Math.abs(o.turn || 0) > 0.25, heads = round ? { head3: head3(animal, { turn: Math.sin(sec * 1.3 + x) * 0.5, size: roundSize(animal) }) } : { head: (J) => headFor(animal, J, dir, o.as || 'stand', sec, headScale(z, animal)) }; // (one size against the body at every zoom, either way it faces: AN-10, AN-11)
  // (the sport rig, sportbody.js: the same pose on the anatomical body, its animal's head in the round at every angle)
  const draw = RIG.on ? drawSport : athlete, hd = RIG.on ? { head3: head3(animal, { turn: round ? Math.sin(sec * 1.3 + x) * 0.5 : 0, size: roundSize(animal) }), head3size: roundSize(animal) } : heads;
  const ld = pose?.land; if (ld && !RIG.on) pose = landed(pose, ld.t, ld.v); // (impact.js: down on the ground with its weight)
  const at = { x: Math.round(x), y: Math.round(y), z, dir, plane: o.plane, pitch: o.pitch, build, sk, pat: o.pat, accent: o.accent, print: o.print, prop: o.prop, ...hd, wt: RIG.on ? (ld ? { ...(o.wt ?? aliveOf(animal, sec, o.as)), land: ld } : o.wt ?? aliveOf(animal, sec, o.as)) : undefined }; // (AN-42 a moving hold under every pose: weight.js §9) // (prop: a ball held, drawn with the hands; pitch: the camera looking down on them, so what is further off stands higher)
  const j = draw(scr, pose, look, { ...at, dry: true });
  if (o.draw === false) return j; // (only where the pose puts its joints)
  if (o.shadow !== false) { const fx0 = Math.min(j[FB][0], j[FF][0], j[HIP][0]), fx1 = Math.max(j[FB][0], j[FF][0], j[HIP][0]); const lx = LIGHT.side * LIGHT.len * 9 * z * Math.abs(LIGHT.sx); scr.toneEllipse(Math.round((fx0 + fx1) / 2 + 2 + lx * 0.5), Math.min(SH - 2, (o.floor ?? Math.round(y)) + 1), Math.round((fx1 - fx0) / 2 + 2.2 * z + Math.abs(lx) * 0.5), Math.max(1, Math.round(z * 0.6)), 1); } // (their shadow on the grass: ST-3 drawn out the way the sun throws it)
  const out = draw(scr, pose, look, at);
  if (ld && o.draw !== false) dust(scr, Math.round(x + pose[HIP][0] * z * dir), Math.round(o.floor ?? y), ld.t, ld.v, z, o.ground ?? (build === BUILDS.kickball ? 'dirt' : 'grass'), Math.round(x)); // (the ground thrown up where it hit)
  return out;
}
// one big figure of the shootout: a pose from the table (or o.pose) at (x, y)
function big(scr, key, x, y, dir, z, look, animal, sec, o = {}) {
  seen(scr, 'actor', x, y - z * 9); // (the review's target: a player close up, A-2)
  return actor(scr, o.pose || F[key], x, y, dir, z, look, animal, sec, { ...o, plane: o.view, as: HEAD_AS[key] || key, shadow: false });
}
const bob = (key, sec, ph, amp = 1) => { const j = F[key].map((p) => p.slice()); for (const i of [HB, HF]) j[i][1] += wave(sec, 6, ph) * amp; return j; }; // (not rounded: a joint moved by whole units jumps, AN-41)

// ---------- the match's people: kits, names, heads ----------
// who: { clubs: [two club indexes], records, forms }. The away club changes into the other tone if both play in the same.
// (also Kickball's two teams: list, the league they come from)
export function sides(who, list = CLUBS) {
  const c = who.clubs.map((i) => list[i] || list[0]), tone = [c[0].kit.shirt, c[1].kit.shirt === c[0].kit.shirt ? (c[0].kit.shirt === 'light' ? 'dark' : 'light') : c[1].kit.shirt];
  return { c, tone, look: tone.map((x) => LOOKS[x]), pat: c.map((x) => x.kit.pattern), accent: tone.map((x) => ACCENT[x]), records: who.records || [], forms: who.forms || [], seasons: who.seasons || null };
}
// who is in place i now (sd.on: the beat's, GL-1: a substitute in his man's place), and a squad member by his own index
const playerOf = (sd, team, i) => { const q = sd.c[team].squad; return q[sd.on?.[team]?.[i] ?? i] || q[0]; };
const isKeeper = (sd, team, sq) => (sd.c[team].squad[sq]?.pos ?? (sq === 0 ? 'GK' : '')) === 'GK';
function kitSq(sd, team, sq) { const gk = isKeeper(sd, team, sq); return { side: team, id: sq, look: gk ? keeperLook(sd.tone[team]) : sd.look[team], pat: gk ? 'hoops' : sd.pat[team], accent: gk ? K : sd.accent[team], print: gk ? null : printFor(sd.c[team], sd.c[team].squad[sq] || sd.c[team].squad[0], sd.tone[team] === 'light'), animal: (sd.c[team].squad[sq] || sd.c[team].squad[0]).animal }; }
const lookOf = (sd, team, i) => (i === 0 ? keeperLook(sd.tone[team]) : sd.look[team]);
const short = (s) => fitWords(String(s).toUpperCase(), 18); // (whole words: A-4)
function callText(call, sd) {
  if (!call) return '';
  const club = sd.c[call.team ?? 0], p = call.off != null ? club.squad[call.off] : call.who != null && call.who >= 0 ? playerOf(sd, call.team ?? 0, call.who) : null;
  return t(call.key, { name: p ? p.name : '', name2: call.on != null ? club.squad[call.on]?.name ?? '' : '', team: club.name, code: club.code, n: call.n });
}

// ---------- the stadium camera ----------
// The pitch, 100 long and 1 across (far touchline 0, near 1), seen from high in the main stand: rows nearer the
// camera are lower and wider. The camera slides along to follow the ball (cam: the pitch x at the middle of the screen).
const FAR_Y = 36, NEAR_Y = 104, PXU = 3.1;
const rowY = (wy) => FAR_Y + (NEAR_Y - FAR_Y) * (wy * 0.85 + 0.15 * wy * wy);
const scaleAt = (wy) => 0.62 + 0.5 * wy;
const P = (wx, wy, cam) => { const sc = scaleAt(wy); return [80 + (wx - cam) * PXU * sc, rowY(wy), sc]; };
const ROWS = (() => { const r = []; for (let y = FAR_Y; y <= NEAR_Y; y++) { let lo = 0, hi = 1; for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (rowY(m) < y) lo = m; else hi = m; } r.push([y, (lo + hi) / 2]); } return r; })();
const camFor = (bx) => clamp(bx, 24, 76);
const seg = (scr, a, b, cam, c = W) => { const p = P(a[0], a[1], cam), q = P(b[0], b[1], cam); scr.line(Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), c); };
const path = (scr, pts, cam) => { for (let i = 1; i < pts.length; i++) seg(scr, pts[i - 1], pts[i], cam); };
const arc = (cx, cy, r, a0, a1) => Array.from({ length: 17 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 16; return [cx + Math.cos(a) * r, cy + (Math.sin(a) * r) / 65]; });

// The afternoon sun is behind the main stand (the camera's): its roof throws a shadow across the far stand's crowd and
// down onto the far side of the pitch, its edge running at a slant across the grass. Everything under it is a tone
// darker: the crowd, the boards, the grass and its lines, the players who run into it.
const shadeEdge = (wx) => (0.3 - wx * 0.0022) * (0.55 + 0.45 * LIGHT.len); // (how far down the pitch the shadow reaches, at each place along it: further late in the day, ST-3)
const SHADE_ROW = ROWS.map(([y, wy]) => [y, wy]);
function standShade(scr, cam) {
  scr.tone(0, 12, SW, FAR_Y - 12, 1); // (the far stand, under the roof's shadow)
  for (const [y, wy] of SHADE_ROW) {
    if (wy > 0.34) break;
    const sc = scaleAt(wy);
    scr.relight(0, y, SW - 1, y, (x) => { const wx = cam + (x - 80) / (PXU * sc), e = shadeEdge(wx); return wy < e - 0.012 ? 1 : wy < e && (x + y) % 2 === 0 ? 1 : 0; });
  }
}
// the far stand: rows of heads, each end its own club's colours, on their feet when their side is on the attack; the
// roof over it, its front edge in the sun and its girders, and the dark of the stand's back wall under it
function farStand(scr, cam, sec, hype, cheer, sd) {
  scr.rect(0, 11, SW, FAR_Y - 11, K);
  for (let row = 0; row < 6; row++) scr.rect(0, 28 - row * 3 + 1, SW, 1, S); // (the steps the rows stand on)
  for (let row = 0; row < 6; row++) for (let i = 0; i < 120; i++) {
    const wx = -30 + i * 1.35 + (row % 2) * 0.6, sc = 0.5 - row * 0.025, x = Math.round(80 + (wx - cam) * PXU * sc); if (x < 0 || x >= SW) continue;
    const r = hash(row * 300 + i), end = awayEnd(wx), up = (cheer === end && r < 0.4 + hype * 0.5) || hype > 0.8 + r * 0.3, jeer = !up && end === 0 && cheer === 1 && r < 0.75;
    const club = sd.tone[end] === 'light' ? (r > 0.55 ? W : H) : r > 0.55 ? E : M;
    const y = 28 - row * 3 - (up && wave(sec, 7 + r * 5, r * 9) > 0 ? 1 : 0), c = r < 0.14 ? S : r < 0.24 ? M : club;
    if (jeer) { scr.set(x + (wave(sec, 11 + r * 6, r * 7) > 0 ? 1 : -1), y - 1, K); } // (on their feet, fists shaking at it)
    scr.set(x, y, c); if (r > 0.6) scr.set(x + 1, y, c); if (r > 0.3) scr.set(x, y + 1, darker(c, 2)); // (a head, and the shoulders under it)
  }
  // the roof: a dark underside, girders down to the stand, its front edge bright
  scr.rect(0, 11, SW, 3, S); scr.rect(0, 11, SW, 1, M);
  for (let i = -3; i < 14; i++) { const x = Math.round(80 + (i * 10 - cam) * PXU * 0.42); scr.rect(x, 12, 1, 5, M); scr.set(x + 1, 13, M); scr.set(x - 1, 13, M); }
  // the boards along the far touchline, the House's advertisers in panels: each its own ground and a block of lettering
  for (let i = -4; i < 14; i++) {
    const a = P(i * 9, 0, cam), b = P(i * 9 + 9, 0, cam), x0 = Math.round(a[0]), x1 = Math.round(b[0]), k = ((i % 4) + 4) % 4, bg = [W, M, H, S][k], ink = [M, W, S, H][k];
    scr.rect(x0, FAR_Y - 5, x1 - x0, 4, bg); scr.rect(x0, FAR_Y - 5, x1 - x0, 1, darker(bg, -1)); scr.rect(x1 - 1, FAR_Y - 5, 1, 4, K);
    scr.rect(x0 + 2, FAR_Y - 3, Math.max(0, x1 - x0 - 5), 1, ink); if (k % 2) scr.rect(x0 + 2, FAR_Y - 4, 2, 1, ink);
  }
  scr.rect(0, FAR_Y - 1, SW, 1, K);
}
// the pitch: mown in bands across it, light and dark turn about, the surround darker; the lines; a strip of shadow at
// the foot of the boards
const BANDS = 16;
function pitch(scr, cam) {
  for (const [y, wy] of ROWS) {
    const sc = scaleAt(wy), l = Math.round(P(0, wy, cam)[0]), r = Math.round(P(100, wy, cam)[0]);
    scr.rect(0, y, SW, 1, S);
    for (let n = 0; n < BANDS; n++) { const xa = Math.max(l, Math.round(80 + ((n * 100) / BANDS - cam) * PXU * sc)), xb = Math.min(r, Math.round(80 + (((n + 1) * 100) / BANDS - cam) * PXU * sc)); if (xb > xa && xa < SW && xb > 0) scr.rect(xa, y, xb - xa, 1, n % 2 ? M : E); }
    // (the surround: worn grass and the track round it, a little lighter by the touchlines)
    if (l > 0) scr.rect(Math.max(0, l - 3), y, Math.min(3, l), 1, M); if (r < SW) scr.rect(r, y, 3, 1, M);
  }
  scr.tone(0, FAR_Y, SW, 2, 1); // (the boards' shadow)
  path(scr, [[0, 0], [100, 0], [100, 1], [0, 1], [0, 0]], cam); seg(scr, [50, 0], [50, 1], cam);
  path(scr, arc(50, 0.5, 9, 0, Math.PI * 2), cam);
  for (const g of [0, 100]) {
    const d = g ? -1 : 1, x = (n) => g + d * n;
    path(scr, [[g, 0.2], [x(16), 0.2], [x(16), 0.8], [g, 0.8]], cam); path(scr, [[g, 0.37], [x(5.5), 0.37], [x(5.5), 0.63], [g, 0.63]], cam);
    const s = P(x(11), 0.5, cam); scr.set(Math.round(s[0]), Math.round(s[1]), W);
    path(scr, arc(x(11), 0.5, 9, g ? Math.PI - 0.93 : -0.93, g ? Math.PI + 0.93 : 0.93), cam);
    for (const wy of [0, 1]) { const f = P(g, wy, cam); scr.rect(Math.round(f[0]), Math.round(f[1]) - 4, 1, 4, W); scr.rect(Math.round(f[0]) + d, Math.round(f[1]) - 4, 2 * d, 2, H); scr.set(Math.round(f[0]) + 1, Math.round(f[1]), S); } // (the corner flags)
  }
}
// A goal on its line, as the main stand sees it: a frame you can see into. The posts and the bar white; the net
// behind as cords (the far side, the back and the roof slanting down to the stanchions), the inside a tone darker, and
// the near side's cords over it all; the back stanchions and the ground bar in shade.
const GOAL_H = 10.5, GOAL_DEEP = 2.6, BACK_UP = 0.55, POSTS = [0.444, 0.556];
const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const inQuad = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4], c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
function shadeQuad(scr, q, n) { const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); scr.relight(Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys)), (x, y) => (inQuad(q, x + 0.5, y + 0.5) ? n : 0)); }
// the cords of a panel of net (q: its corners in order), a mesh apart each way
const MESH = 3; // (pixels between cords: the net's mesh, however near or far the goal)
function cords(scr, q, c, thin = false) {
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), nu = Math.max(1, Math.round(Math.max(len(q[0], q[1]), len(q[3], q[2])) / MESH)), nv = Math.max(1, Math.round(Math.max(len(q[0], q[3]), len(q[1], q[2])) / MESH));
  const cord = (a, b) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n); if (!thin || (x + y) % 2 === 0) scr.set(x, y, c); } };
  for (let i = 0; i <= nu; i++) cord(lerp2(q[0], q[1], i / nu), lerp2(q[3], q[2], i / nu));
  for (let j = 0; j <= nv; j++) cord(lerp2(q[0], q[3], j / nv), lerp2(q[1], q[2], j / nv));
}
function goal(scr, g, cam) {
  const d = g ? 1 : -1, at = (x, wy, up) => { const p = P(x, wy, cam); return [p[0], p[1] - up * GOAL_H * p[2]]; };
  const [y0, y1] = POSTS, bx = g + d * GOAL_DEEP;
  const G0 = at(g, y0, 0), F0 = at(g, y0, 1), G1 = at(g, y1, 0), F1 = at(g, y1, 1), C0 = at(bx, y0, 0), B0 = at(bx, y0, BACK_UP), C1 = at(bx, y1, 0), B1 = at(bx, y1, BACK_UP);
  const far = [G0, F0, B0, C0], back = [C0, B0, B1, C1], roof = [F0, F1, B1, B0], near = [G1, F1, B1, C1];
  seen(scr, 'goal', (G0[0] + G1[0] + F0[0] + F1[0]) / 4, (G0[1] + G1[1] + F0[1] + F1[1]) / 4); // (the goalmouth: what a graphic must keep off, A-13)
  // inside the goal, in the net's shade; then the far side, the back and the roof
  for (const q of [far, back, roof]) shadeQuad(scr, q, 1);
  cords(scr, far, M); cords(scr, back, M); cords(scr, roof, H, true); // (the cords nearer the camera see-through: every other knot)
  scr.line(Math.round(C0[0]), Math.round(C0[1]), Math.round(B0[0]), Math.round(B0[1]), S); scr.line(Math.round(C0[0]), Math.round(C0[1]), Math.round(C1[0]), Math.round(C1[1]), S); // (the back stanchion, the ground bar)
  // the near side's cords over everything behind them, its stanchion
  cords(scr, near, W, true); scr.line(Math.round(C1[0]), Math.round(C1[1]), Math.round(B1[0]), Math.round(B1[1]), H);
  // the frame: the far post, the bar, the near post nearest of all (a pixel of shadow at its foot)
  scr.line(Math.round(G0[0]), Math.round(G0[1]), Math.round(F0[0]), Math.round(F0[1]), H);
  scr.line(Math.round(F0[0]), Math.round(F0[1]), Math.round(F1[0]), Math.round(F1[1]), W);
  scr.line(Math.round(G1[0]), Math.round(G1[1]), Math.round(F1[0]), Math.round(F1[1]), W); scr.rect(Math.round(G1[0]) + 1, Math.round(G1[1]), 3, 1, S);
}
// The ground is the first club's: its fans fill it, but for the visitors' corner of the far stand at the right-hand end
// (0 home, 1 the visitors). The home crowd is up for its side's moments and on its feet jeering the other side's.
const awayEnd = (wx) => (wx > 84 && wx < 106 ? 1 : 0);
// the near crowd along the bottom, in silhouette, up for the big moments, jeering the visitors'
function nearCrowd(scr, cam, sec, hype, cheer) {
  scr.rect(0, 105, SW, 15, K); scr.rect(0, 105, SW, 1, S); scr.tone(0, 103, SW, 2, 1, (x, y) => (x + y) % 2 === 0);
  for (let i = 0; i < 40; i++) {
    const wx = -20 + i * 3.6, x = Math.round(80 + (wx - cam) * PXU * 1.25), r = hash(i + 4100); if (x < -4 || x > SW + 4) continue;
    const jump = (cheer === 0 || hype > 0.85) && r < 0.3 + hype * 0.6 ? Math.round(Math.max(0, wave(sec, 5 + r * 3, r * 7)) * 3) : 0, jeer = cheer === 1 && hype <= 0.85 && r < 0.7;
    scr.rect(x - 4, 111 - jump, 9, 9, S); scr.rect(x - 3, 111 - jump, 7, 1, M); scr.rect(x + 4, 112 - jump, 1, 8, K); crowdHead(scr, x, 108 - jump, animalAt(hash(i + 77)), r > 0.5 ? 1 : -1, 0.5, false);
    if (jeer) { const sh = wave(sec, 9 + r * 4, r * 5) > 0 ? 1 : 0; for (const d of [-1, 1]) { scr.rect(x + d * 5, 105 - sh, 1, 5, S); scr.rect(x + d * 5 - (d < 0 ? 1 : 0), 104 - sh, 2, 2, M); } } // (fists up and shaking)
  }
}

// The small players of the stadium view, a few pixels each: h head, s shirt, p shorts, k boots and legs. Each drawn
// with its feet at the anchor, facing right (mirrored to face left).
export const SPR = {
  stand: ['.hh.', '.hh.', 'ssss', 'ssss', '.ss.', '.pp.', '.k.k', '.k.k', '.k.k'],
  // (stood about, never one still drawing (AN-0): the weight on one leg, the head round, hands on the hips, down on the knees, up on the toes)
  shift: ['.hh.', '.hh.', 'ssss', 'ssss', '.ss.', '.pp.', '.kk.', '.k.k', '.k.k'], look: ['..hh', '..hh', 'ssss', 'ssss', '.ss.', '.pp.', '.k.k', '.k.k', '.k.k'],
  hips: ['..hh..', '..hh..', '.ssss.', 's.ss.s', '.ssss.', '..pp..', '..k.k.', '..k.k.', '..k.k.'], knees: ['.hh.', '.hhs', 'ssss', 'ss.s', '.pp.', 'k..k', 'k..k', 'k..k'],
  toes: ['.hh.', '.hh.', 'ssss', 'ssss', '.ss.', '.pp.', '.k.k', '.k.k', '.k.k', '..k.'], fold: ['.hh.', '.hh.', 'ssss', 'ssss', 'ssss', '.pp.', '.k.k', '.k.k', '.k.k'],
  run1: ['..hh', '..hh', '.sss', 'ssss', '.ss.', '.pp.', '.k.k', 'k..k', 'k...'],
  run2: ['..hh', '..hh', '.sss', 'sss.', '.ss.', '.pp.', '.kk.', '.kk.', '..k.'],
  runa: ['..hh', '..hh', '.sss', 'ssss', '.ss.', '.pp.', '.kk.', '.k.k', 'k..k'], runb: ['..hh', '..hh', '.sss', '.sss', '.ss.', '.pp.', '.kk.', '..kk', '..k.'], // (the strides between: one foot coming through, the other pushing off)
  kick: ['.hh..', '.hh..', 'sss..', 'sss..', '.ss..', '.pp..', '.k.k.', '.k..k', '.k...'],
  slide: ['.......', 'hh.....', 'hh.....', 'ssssppk', '.....kk'],
  stumble: ['.......', '..hh...', '..hhss.', '.sssss.', '..spp..', '.k...k.', 'k.....k'],
  low: ['......', '.hh...', '.hhss.', 'sssss.', '.spp..', 'k...k.', 'k...k.'],
  poke: ['.hh....', '.hh....', 'sss....', 'sss....', '.ss....', '.pp....', '.k.kkk.', 'k......'],
  lunge: ['.hh...', '.hh...', 'sss...', '.ss...', '.ss...', '.pp...', '.k..k.', '.k...k', 'k.....'],
  jump: ['s.hh.s', 's.hh.s', '.ssss.', '..ss..', '..ss..', '..pp..', '..kk..', '.k..k.', '......', '......'],
  dive: ['hh......', 'hhsssppk', '.......k'],
  point: ['.hh..', '.hhss', 'ssss.', 'ssss.', '.ss..', '.pp..', '.kk..', '.kk..', '.kk..'],
  up: ['...s', '.hhs', '.hhs', 'ssss', 'ssss', '.ss.', '.pp.', '.kk.', '.kk.', '.kk.'],
  set: ['..hh..', '..hh..', 's.ss.s', '.ssss.', '..ss..', '..pp..', '.k..k.', '.k..k.', 'k....k'], // (a goalkeeper on his toes: arms out wide and low, legs apart)
  trap: ['.hh..', '.hh..', 'ssss.', '.sss.', '.ss..', '.pp..', '.k.k.', '.k..k', '.k...'], // (stood on the ball, a foot on it: the man on it, stopped)
  hook: ['........', 'hh...k..', 'hhs.pk..', '.sssppkk'], // (a slide, feet first: one foot out for the base, the other knee up)
  reach: ['.hh......', 'shhsssppk', '........k'], // (a slide, head first: a hand out for the base)
};
// AN-40, AN-0 the pitch camera's figures (about 9 pixels tall) posed afresh every frame as Kickball's high camera poses
// its own (kbmini.js): the run by the ground it covers, the arms wider than life, each doing eased in from the last over
// eight frames at least, a breath under every one; no longer two drawings flicked at 6 or 7 a second. Each figure's
// doing and stride are remembered from frame to frame (per channel, by who it is), so a change blends and a stride runs on.
const FAR_KEY = { stand: 'stand', shift: 'stand', look: 'watch', hips: 'hips', knees: 'knees', toes: 'up', fold: 'fold', kick: 'kickThru', slide: 'slide', stumble: 'lunge', low: 'low', poke: 'stab', lunge: 'lunge', jump: 'jump', dive: 'dive', point: 'point', up: 'arms', set: 'ready', trap: 'stand', hook: 'hook', reach: 'reach' };
const FARS = new WeakMap(), FAR_K = 9 / 19;
export function farFigure(scr, owner, id, key, x, y, dir, look, sec, ms = 0, ph = null) {
  const run = /^run/.test(key), k = run ? 'run' : FAR_KEY[key] || 'stand', v = run ? Math.max(ms || 0, 3) : 0;
  let all = FARS.get(owner); if (!all) FARS.set(owner, (all = new Map()));
  let st = all.get(id); if (!st || sec < st.at - 0.05 || sec - st.at > 1) st = { key: k, since: sec, prev: null, ps: 0, ph: (hash(id.length * 7 + (id.charCodeAt(id.length - 1) || 0)) % 1), at: sec };
  if (st.key !== k) st = { ...st, key: k, since: sec, prev: st.key, ps: sec - st.since };
  if (ph == null && v) st.ph = (st.ph + ((sec - st.at) * stepRate(v)) / 2) % 1; // (the stride run on by the time since the last frame at this pace)
  st.at = sec; all.set(id, st);
  const m = { key: k, s: sec - st.since, t: sec, seed: id.length * 3 + (id.charCodeAt(0) || 0), ms: v, ph: ph ?? st.ph, prev: st.prev === 'run' ? null : st.prev, ps: st.ps };
  const { Pz, lift } = miniPose(m), x0 = Math.round(x), y0 = Math.round(y);
  scr.tone(x0 - 2, y0, 5, 1, 1); // (a shadow on the grass)
  drawMini(scr, Pz, x0, y0, dir, { legs: look.legs, suit: look.suit, head: look.head ?? M, hand: look.head ?? M }, FAR_K, 1, lift);
}
// (outlined in black, a pixel out, like every figure on the TV)
export function sprite(scr, key, x, y, dir, look) {
  const rows = SPR[key], w = rows[0].length, x0 = Math.round(x - w / 2), y0 = Math.round(y) - rows.length + 1, col = { h: look.head ?? M, s: look.suit, p: look.legs, k: K };
  const each = (f) => rows.forEach((row, r) => { for (let c = 0; c < w; c++) { const ch = row[dir < 0 ? w - 1 - c : c]; if (ch !== '.') f(x0 + c, y0 + r, col[ch]); } });
  scr.tone(x0 + 1, Math.round(y), w + 1, 1, 1); scr.tone(x0 + 2, Math.round(y) + 1, w - 1, 1, 1); // (a shadow on the grass, toward the camera and away from the sun)
  each((px, py, c) => { if (c !== K) { scr.set(px - 1, py, K); scr.set(px + 1, py, K); scr.set(px, py - 1, K); } }); // (the legs are their own outline)
  each((px, py, c) => scr.set(px, py, c));
}
// (at this size a kit is one tone, shirt and shorts: the light side white, the dark side black; the goalkeepers dark green)
const smallLook = (sd, team, i) => (i === 0 ? { suit: M, legs: S, head: H } : sd.tone[team] === 'light' ? { suit: W, legs: H, head: M } : { suit: K, legs: S, head: E });

// Where everyone is at the start or end of a play: each side in its shape round the ball, the carrier on it, the
// marker goal side of them. ball: [x, y] on the pitch; st: { team, who, mk }; ph: the phase.
function layout(ball, st, ph, L = [GL.DEFAULT, GL.DEFAULT]) {
  const out = [];
  for (const team of [0, 1]) {
    const right = GL.attacksRight(team, ph), bx = right ? ball[0] : 100 - ball[0], by = right ? ball[1] : 1 - ball[1], att = st ? st.team === team : team === 0;
    for (let i = 0; i < 11; i++) {
      let [x, y] = GL.homeOf(i, bx, by, att, L[team]); // (each side in its own formation, each player by their own measure)
      if (st && att && st.who === i) { x = bx - 1.2; y = by; }
      if (st && !att && st.mk === i) { x = bx - 2.2; y = by + 0.03; } // (goal side of the carrier)
      out.push(right ? [x, y] : [100 - x, 1 - y]);
    }
  }
  return out;
}
// Where everyone goes for a restart, the ball on its spot (pitch coordinates), the side taking it `team` (who: the
// taker): kind 'goalkick' or 'hold' (the goalkeeper's ball: his defenders out wide of the box, the other side back out
// of it, its forwards paired off with his midfielders), 'free' (the other side ten yards off the ball), 'wall' (a free
// kick near the box: a wall ten yards off on the line to goal, the attackers along the edge of the box, the goalkeeper
// on his line), 'pen' (the kicker and the goalkeeper, everyone else outside the box), 'corner' (the attackers in the box,
// the defenders marking them, the taker at the flag), 'throw' (in shape round the ball). → 22 [x, y], with .wall: the
// men in the wall.
const TEN = 9.2; // (ten yards, in units)
function setLayout(kind, spot, team, who, ph, L, wall = 0) {
  const R = GL.attacksRight(team, ph), fr = (x, y) => (R ? [x, y] : [100 - x, 1 - y]), [bx, by] = fr(spot[0], spot[1]), D = 1 - team, out = Array(22);
  if (kind === 'throw' || !L) return Object.assign(layout(spot, { team, who, mk: -1 }, ph, L), { wall: [] });
  // (x, y in that side's own frame)
  const put = (side, i, x, y) => { const p = side === team ? fr(x, y) : fr(100 - x, 1 - y); out[side * 11 + i] = [p[0], clamp(p[1], 0.02, 0.98)]; };
  const at = (side, i, x, y, att) => GL.homeOf(i, side === team ? x : 100 - x, side === team ? y : 1 - y, att, L[side]); // (a place in the shape, the ball at (x, y) in the taker's frame)
  // (whoever is too near the ball stands off it, ten yards)
  const off = (x, y, side) => { const tx = side === team ? x : 100 - x, ty = side === team ? y : 1 - y, dx = tx - bx, dy = (ty - by) * 60, d = Math.hypot(dx, dy); if (d >= TEN) return [x, y]; const k = TEN / (d || 1), nx = bx + (d ? dx : -1) * k, ny = by + (d ? dy : 0) * k / 60; return side === team ? [nx, ny] : [100 - nx, 1 - ny]; };
  const walls = [];
  if (kind === 'goalkick' || kind === 'hold') {
    for (let i = 0; i < 11; i++) {
      if (i === 0) { put(team, 0, kind === 'goalkick' ? bx - 1.2 : bx, by); continue; }
      let [x, y] = at(team, i, 28, 0.5, true); if (L[team].roles[i] === 'df') { x = Math.max(x, 19); y = 0.5 + (y - 0.5) * 1.4; } put(team, i, x, y);
    }
    const mids = L[team].mf.map((i) => fr(...out[team * 11 + i])); // (his midfielders, in his frame)
    L[D].fw.forEach((i, j) => { const m = mids[j % mids.length] || [40, 0.5]; put(D, i, 100 - m[0] + 1.5, 1 - m[1] + (j % 2 ? 0.05 : -0.05)); }); // (paired off with his midfielders)
    for (let i = 0; i < 11; i++) if (!L[D].fw.includes(i)) { const [x, y] = at(D, i, 28, 0.5, false); put(D, i, Math.min(x, 80), y); }
  } else if (kind === 'pen') {
    for (const side of [team, D]) for (let i = 0; i < 11; i++) {
      if (side === team && i === who) { put(team, i, bx - 1.4, by); continue; }
      if (side === D && i === 0) { put(D, 0, 0.7, 0.5); continue; }
      let [x, y] = at(side, i, 70, 0.5, side === team); if (side === team) x = Math.min(x, 81); else x = Math.max(x, 19); // (outside the box, behind the ball)
      const tx = side === team ? x : 100 - x; if (Math.hypot(tx - bx, ((side === team ? y : 1 - y) - by) * 60) < TEN) { if (side === team) x = bx - TEN; else x = 100 - bx + TEN; }
      put(side, i, x, y);
    }
  } else if (kind === 'corner') {
    const SLOTS = [[94, 0.42], [92, 0.57], [89, 0.47], [95, 0.6], [87, 0.36], [90, 0.66], [86, 0.53], [93, 0.47], [88, 0.6]], box = [];
    let n = 0, back = 0;
    for (let i = 1; i < 11; i++) {
      if (i === who) { put(team, i, Math.min(100.4, bx + 0.8), by < 0.5 ? -0.01 : 1.01); continue; }
      if (L[team].roles[i] === 'df') { put(team, i, back < 2 ? 50 + back * 3 : 62, back % 2 ? 0.36 : 0.64); back++; continue; }
      const sl = SLOTS[n++ % SLOTS.length]; box.push(sl); put(team, i, sl[0], sl[1]);
    }
    put(team, 0, 12, 0.5);
    let k = 0;
    for (let i = 0; i < 11; i++) {
      if (i === 0) { put(D, 0, 0.8, 0.5); continue; }
      if (L[D].roles[i] === 'fw') { put(D, i, 42, k++ % 2 ? 0.4 : 0.62); continue; } // (up for the break)
      const a = box[k++ % Math.max(1, box.length)] || [90, 0.5]; put(D, i, 100 - a[0] - 1.6, 1 - a[1] + 0.02); // (goal side of a man in the box)
    }
  } else { // 'free' and 'wall'
    for (let i = 0; i < 11; i++) { const [x, y] = at(team, i, bx, by, true); put(team, i, x, y); }
    put(team, who, bx - 1.4, by);
    for (let i = 0; i < 11; i++) { const [x, y] = at(D, i, bx, by, false); put(D, i, x, y); }
    if (kind === 'wall') {
      // the wall: ten yards off on the line from the ball to the middle of the goal, shoulder to shoulder
      const dx = 100 - bx, dy = (0.5 - by) * 60, l = Math.hypot(dx, dy) || 1, cx = bx + (dx / l) * TEN, cy = by + ((dy / l) * TEN) / 60, px = -dy / l, py = dx / l;
      const pool = [...Array(10).keys()].map((j) => j + 1).filter((i) => !L[D].off?.has(i)).sort((a, c) => { const pa = out[D * 11 + a], pc = out[D * 11 + c], q = fr(...pa), r = fr(...pc); return Math.hypot(q[0] - cx, (q[1] - cy) * 60) - Math.hypot(r[0] - cx, (r[1] - cy) * 60); });
      pool.slice(0, wall).forEach((i, j) => { const o = (j - (wall - 1) / 2) * 1.25; put(D, i, 100 - (cx + px * o), 1 - (cy + (py * o) / 60)); walls.push(D * 11 + i); });
      // the attackers along the edge of the box; the rest of the defence goal side of them
      let k = 0; const edge = [];
      for (let i = 1; i < 11; i++) if (i !== who && L[team].roles[i] !== 'df') { const y = 0.32 + ((k++ * 0.37) % 0.4); edge.push([84 + (k % 3), y]); put(team, i, 84 + (k % 3), y); }
      let e = 0; for (let i = 1; i < 11; i++) if (!walls.includes(D * 11 + i)) { const a = edge[e++ % Math.max(1, edge.length)] || [88, 0.5]; put(D, i, 100 - a[0] - 1.8, 1 - a[1]); }
      put(D, 0, 0.8, 0.5 + (by - 0.5) * 0.1);
    }
    // nobody of the other side within ten yards of the ball
    for (let i = 1; i < 11; i++) { if (walls.includes(D * 11 + i)) continue; const q = fr(...out[D * 11 + i]), p = off(100 - q[0], 1 - q[1], D); put(D, i, p[0], p[1]); }
  }
  return Object.assign(out, { wall: walls });
}
// Smooth motion through the plays: every player's place at the start and end of each beat (layout) are keys, joined
// by a curve whose speed carries on from one play into the next (a Hermite curve, its slopes from the keys either
// side), so nobody stops dead at the end of a play and starts again: a mark won or lost runs straight on into the next.
const hermite = (p0, p1, m0, m1, u, d) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * d * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * d * m1; };
function curve(key, prev, next, n, u, dur) {
  const a = key.A[n], b = key.B[n], slope = (from, to, span) => [(to[0] - from[0]) / span, (to[1] - from[1]) / span];
  const m0 = prev ? slope(prev.A[n], b, prev.dur + dur) : slope(a, b, dur), m1 = next ? slope(a, next.B[n], dur + next.dur) : slope(a, b, dur);
  return [hermite(a[0], b[0], m0[0], m1[0], u, dur), hermite(a[1], b[1], m0[1], m1[1], u, dur)];
}
// GV-1 where the sim had everyone at a moment of a play (its match clock): along its track, between the snapshots
const flatOf = (P) => (ArrayBuffer.isView(P) ? Array.from({ length: 22 }, (_, n) => [P[2 * n] / 300, P[2 * n + 1] / 30000]) : [...P[0], ...P[1]].map((q) => [q[0], q[1]])); // (a track's step comes packed: x, y for each of the twenty-two)
function simAt(e, c) {
  if (!e.pos) return null; if (!e.pos0) return flatOf(e.pos);
  const seq = [[e.c0, e.pos0], ...(e.trk || []), [e.c1, e.pos]], at = clamp(c, e.c0, e.c1);
  let k = 1; while (k < seq.length - 1 && seq[k][0] < at) k++;
  const [t0, P0] = seq[k - 1], [t1, P1] = seq[k], u = t1 > t0 ? clamp((at - t0) / (t1 - t0), 0, 1) : 1, a = flatOf(P0), z = flatOf(P1);
  return a.map((p, n) => [p[0] + (z[n][0] - p[0]) * u, p[1] + (z[n][1] - p[1]) * u]);
}
// the keys of a broadcast's beats on the pitch, and which beats run on from one another
const DRIBBLE = new Set(['run', 'face', 'loose', 'kickoff']);
function keysOf(bc) {
  let last = null; const L = GL.lineups(bc.match), BB = bc.beats;
  return BB.map((b, i) => {
    // (BC-31 a close-up, a cut to a player, a replay in the match's time: cameras on the one game, which goes on through
    // them: everyone carried on from where the last play left them, never reset; live: the broadcast says so)
    if ((b.scene !== 'pitch' && b.scene !== 'kickoff' && !b.live) || !b.ball) return (last = null);
    if (b.kind === 'restart' && last?.set) return (last = { ...last, A: last.B, B: last.to, dur: b.dur }); // (the set-up's close-up: the rest of the set-up, the taker over the ball)
    if (!b.e || b.kind === 'goalreact' || (b.scene !== 'pitch' && b.scene !== 'kickoff')) return last && { ...last, A: last.B, dur: b.dur, dribble: false }; // (a whistle, a goal sinking in, a camera elsewhere: everyone where the last play left them)
    const s0 = b.e.s0, s1 = b.e.s1 || s0, ends = [[b.ball[0], b.ball[1]], [b.ball[2], b.ball[3]]];
    if (b.kind === 'setup') { // a restart set up: from where the last play left everyone to the restart's shape
      const tk = { ...(b.set === 'hold' ? s1 : s0), mk: -1 }, B = setLayout(b.set, ends[1], tk.team, tk.who, b.ph, L, b.wall), A = simAt(b.e, b.clock[0]) ?? (last ? last.B : layout(ends[0], tk, b.ph, L)); // (GV-1 from where the sim had them as it went dead)
      // (its close-up after it is the rest of the same set-up: the shape reached over both, part way at the cut)
      const rc = BB[i + 1]?.kind === 'restart' && Math.abs(b.t + b.dur - BB[i + 1].t) < 1e-6 ? BB[i + 1].dur : 0, w = b.dur / (b.dur + rc), mid = rc ? A.map((a, n) => [a[0] + (B[n][0] - a[0]) * w, a[1] + (B[n][1] - a[1]) * w]) : B;
      return (last = { L, st: [tk, tk], A, B: Object.assign(mid, { wall: B.wall }), to: B, dur: b.dur, ball: ends, dribble: false, set: b.set, wall: B.wall });
    }
    // (a restart's kick starts from its shape)
    // (GE-23 where the sim had everyone, when it says: the play's own start and end, the cameras playing the match)
    const simA = simAt(b.e, b.clock[0]), simB = simAt(b.e, b.clock[1]);
    const A = b.from ? setLayout(b.from, ends[0], s0.team, s0.who, b.ph, L, b.e.wall) : simA ?? layout(ends[0], s0, b.ph, L);
    // (after a shot the shape is taken from in front of the goal, not where the ball went: nobody follows it into the net)
    return (last = { L, st: [s0, s1], A, B: simB ?? layout(b.kind === 'shot' ? [clamp(ends[1][0], 9, 91), ends[1][1]] : ends[1], s1, b.ph, L), dur: b.dur, ball: ends, dribble: DRIBBLE.has(b.kind) && !['pass', 'intercept'].includes(b.e.res), wall: A.wall || [] });
  });
}
// the players at a moment of a beat (ctx: its key and the ones either side), each one's sprite and facing; the verbs
// on top: the kick, the sidestep, the slide, the poke, the dive
// Nobody moves as one: each player reacts to the play a moment late, by their own measure (the lineup's traits: lag, in
// seconds), and wanders a little round their place (roam), so a line bends and straightens as the ball moves and no two
// players start, turn or stop together. The man on the ball, his marker and whoever the ball is going to are on time:
// their lag fades away as the play comes to them and back in as it leaves.
function players(b, k, sec, ballNow, ctx) {
  if (ctx.mo && ctx.i != null) return ctx.mo.at(ctx.i, k, sec).ps;
  const e = b.e, s0 = e?.s0 || b.s0, ph = b.ph, { key, prev, next, prev2 } = ctx;
  const inPlay = (st, team, i) => !!st && ((st.team === team && st.who === i) || (st.team !== team && st.mk === i));
  const at = (n, u) => {
    const team = n < 11 ? 0 : 1, i = n % 11, tr = key.L?.[team].trait[i], [a0, a1] = key.st || [];
    const free = (inPlay(a0, team, i) ? 0 : 1) * (1 - u) + (inPlay(a1, team, i) ? 0 : 1) * u, tt = u * key.dur - (tr ? tr.lag * free : 0);
    if (tt < 0 && prev && prev.A.length === key.A.length) return curve(prev, prev2, key, n, clamp(1 + tt / prev.dur, 0, 1), prev.dur);
    return curve(key, prev, next, n, clamp(tt / key.dur, 0, 1), key.dur);
  };
  return key.A.map((_, n) => {
    const team = n < 11 ? 0 : 1, i = n % 11, p = at(n, k), q = at(n, k + 0.06), speed = Math.hypot(q[0] - p[0], (q[1] - p[1]) * 60) / (0.06 * key.dur);
    const [a0, a1] = key.st || [], roam = (key.L?.[team].trait[i].roam ?? 0.3) * ((inPlay(a0, team, i) ? 0 : 1) * (1 - k) + (inPlay(a1, team, i) ? 0 : 1) * k);
    let x = p[0] + wave(sec, 0.7, n) * 0.35 + wave(sec, 0.21 + (n % 7) * 0.023, n * 3.1) * 1.1 * roam, y = p[1] + wave(sec, 0.5, n * 1.7) * 0.006 + wave(sec, 0.17 + (n % 5) * 0.031, n * 5.3) * 0.012 * roam;
    const f = Math.floor(sec * (speed > 6 ? 10 : 7) + n) % 2;
    let spr = speed > 1.5 ? (f ? 'run1' : 'run2') : 'stand', dir = Math.abs(q[0] - p[0]) > 0.05 ? Math.sign(q[0] - p[0]) : Math.sign(ballNow[0] - x) || 1;
    const carrier = s0 && s0.team === team && s0.who === i, marker = s0 && s0.team !== team && s0.mk === i;
    // (the faceoff is decided the moment the mark is made, and its move starts straight away: the kick of a pass, the
    // sidestep of a juke, the slide of a tackle through the ball and past the carrier, who stumbles on)
    const passing = ['pass', 'back', 'goalkick', 'corner', 'kickoff', 'shot', 'roll', 'free'].includes(b.kind) || (e?.act === 'face' && ['pass', 'intercept', 'offside'].includes(e.res));
    if (carrier) { dir = GL.attacksRight(team, ph) ? 1 : -1; if (passing && k < 0.2) spr = e?.header ? 'jump' : 'kick'; if (b.kind === 'throwin' && k < 0.3) spr = 'up'; /* (the throw, both arms over the head) */ }
    if (carrier && e?.act === 'face' && e.res === 'dodged') y += Math.sin(Math.PI * Math.min(1, k * 1.6)) * 0.05 * (y < 0.5 ? 1 : -1);
    if (carrier && e?.res === 'tackled' && k > 0.15 && k < 0.85) spr = 'stumble';
    if (marker && e?.act === 'face') { dir = GL.attacksRight(team, ph) ? 1 : -1; if (e.m === 'tackle' && k < 0.7) spr = 'slide'; else if (e.m === 'poke' && k < 0.5) spr = 'lunge'; }
    if (e?.by === i && team !== s0?.team && k > 0.4) spr = 'lunge';
    if (i === 0 && b.kind === 'shot' && team !== e?.team && e?.dive && k > 0.42) { spr = 'dive'; y += (ballNow[1] - y) * 0.7; }
    if (b.kind === 'goalreact') ({ x, y, spr, dir } = reaction(e, team, i, x, y, k, sec, ph, ballNow, at(key.A.findIndex((_, m) => (m < 11 ? 0 : 1) === e.team && m % 11 === e.who), 1)));
    return { team, i, x, y, key: spr, dir, ms: speed * 1.05, go: speed > 1.5 ? [(q[0] - p[0]) * 1.05, (q[1] - p[1]) * 68] : null };
  });
}
// A goal, the moment after, still on the stadium camera: the scorer wheels away toward the near touchline with their
// arms up, the nearest teammates run to them and the rest have their arms in the air; the side scored on sinks (one
// down on the grass, one turned away), and the goalkeeper is still finishing the dive they made, then down in the goal.
function reaction(e, team, i, x, y, k, sec, ph, ballNow, scorer) {
  const fwd = GL.attacksRight(e.team, ph) ? 1 : -1, r = hash(team * 40 + i * 7 + e.c0), hop = Math.floor(sec * 8 + i) % 2;
  if (team === e.team) {
    const away = [scorer[0] - fwd * 9 * k, scorer[1] + (0.96 - scorer[1]) * 0.45 * k];
    if (i === e.who) return { x: away[0], y: away[1], spr: hop ? 'up' : 'run1', dir: -fwd };
    const near = Math.hypot(x - scorer[0], (y - scorer[1]) * 60) < 26;
    if (near) return { x: x + (away[0] - x) * 0.7 * k, y: y + (away[1] - y) * 0.7 * k, spr: hop ? 'run1' : 'run2', dir: Math.sign(away[0] - x) || 1 };
    return { x, y, spr: hop && r < 0.8 ? 'jump' : 'up', dir: fwd };
  }
  if (i === 0) return { x, y: y + (ballNow[1] - y) * 0.7, spr: e.dive && k < 0.45 ? 'dive' : 'slide', dir: fwd };
  return { x, y, spr: r < 0.25 && k > 0.3 ? 'slide' : r < 0.55 ? 'stumble' : 'stand', dir: r < 0.5 ? -fwd : fwd };
}
// ---------- how the 22 move on the stadium camera ----------
// Everyone on the pitch moves as a body does: up to a top speed, getting there and pulling up over a stride or two (a
// jog to hold the shape, a sprint for whoever the play is about: the man going to the ball, the marker closing in). So
// a side that has just lost the ball gets back only as fast as legs allow, and the new man on the ball does not wait
// for them. Each player holds a place in their side's shape through the play (the curve through its keys, above) and,
// without the ball, picks up the attacker nearest that place, goal side of him (zone marking), never straying more
// than a tether from it. The man on the ball is on it: knocking it ahead and running onto it at speed, holding it
// close under a mark. The marker comes in at whatever angle he was coming from and stays at that angle; a faceoff
// starts with both low over the ball, the carrier between his marker and it, and then its move plays out where the ball
// was: a tackle slides through that spot and on (with the ball if it won it, without if the ball had gone), a poke
// lunges at it and, missed, leaves the poker off balance.
// Worked out a frame at a time (MOVE_FPS a second of screen) from the first play after a cut, the same every time.
const BALL_CARRY = 30; // (metres a second at the most for a ball kept at a man's feet, shielded or knocked on: a dribble's touch, not a pass)
const SLIDE_SECS = 0.7; // (a slide lasts as long as the sim has him committed to it: glsim.js's lunge, down 0.7 s)
const BALL_GLIDE = 20; // (metres a second a ball comes on to a new man at, from where it was)
const MOVE_FPS = 15, V_JOG = 6, V_SPRINT = 10.5, ACC = 30, YU = 62, ZONE = 14, TETHER = 9, BOX = 0.35;
export const BOX_OUT = BOX;
const TOUCHES = 1.7; // (a dribbler's touches a second, at a run) // (how far into a faceoff the box-out lasts before its move: ballAt holds the ball till then)
const PINNED_RATE = 14, MARK_GAP = 2.4, GOAL_SIDE = 0.5, CURVE_IN = 0.3; // (CURVE_IN: how hard a marker curves his run to come in goal side) // (GOAL_SIDE: how fast a marker works round goal side of his man, radians a second)
const _gs = 0; // (how far off the carrier a marker stands: two bodies, not one) // (how quickly a man the play puts somewhere gets there: a stride, not a jump)
// the curve through a beat's keys for player n at u, each reacting a moment late by their own measure (lag)
function baseAt(ctx, n, u) {
  const { key, prev, next, prev2 } = ctx, team = n < 11 ? 0 : 1, i = n % 11, tr = key.L?.[team].trait[i], [a0, a1] = key.st || [];
  const inPlay = (st) => !!st && ((st.team === team && st.who === i) || (st.team !== team && st.mk === i));
  const free = (inPlay(a0) ? 0 : 1) * (1 - u) + (inPlay(a1) ? 0 : 1) * u, tt = u * key.dur - (tr ? tr.lag * free : 0);
  if (tt < 0 && prev && prev.A.length === key.A.length) return curve(prev, prev2, key, n, clamp(1 + tt / prev.dur, 0, 1), prev.dur);
  return curve(key, prev, next, n, clamp(tt / key.dur, 0, 1), key.dur);
}
const PASSY = new Set(['pass', 'back', 'goalkick', 'throwin', 'free', 'roll', 'corner', 'shot', 'out', 'flight', 'settle', 'clear', 'fkcross', 'kickoff']); // (a clearance and a free kick crossed in are kicks: struck, and in the air; the kickoff is a pass)
// One beat's frames, run on from the state the last one left (st: { x, y, vx, vy, ang, down } per player, y in pitch
// units ×YU), or from everyone at their places. → frames: per frame each player's x, y (pitch), sprite and facing, and
// the ball as drawn (it differs from the camera's ball in a dribble and a box-out).
function beatFrames(b, ctx, st, ball0 = null) {
  const N = Math.max(1, Math.ceil(b.dur * MOVE_FPS)), dt = b.dur / N, e = b.e, s0 = e?.s0, s1 = e?.s1 || s0, off = b.off || [[], []];
  const gone = (n) => off[n < 11 ? 0 : 1].includes(n % 11), id = (team, who) => (team == null || who == null || who < 0 ? -1 : team * 11 + who);
  const c0 = s0 ? id(s0.team, s0.who) : -1, m0 = s0 && s0.mk >= 0 ? id(1 - s0.team, s0.mk) : -1;
  const handed = s1 && s0 && (s1.team !== s0.team || s1.who !== s0.who), r = handed ? id(s1.team, s1.who) : -1;
  const m1 = s1 && s1.mk >= 0 ? id(1 - s1.team, s1.mk) : -1, defTeam = s0 ? 1 - s0.team : -1;
  const face = e?.act === 'face' && b.scene === 'pitch', passy = (b.live && b.scene !== 'pitch' && b.scene !== 'kickoff') || PASSY.has(b.kind) || (face && ['pass', 'intercept', 'offside', 'poked'].includes(e.res)) || b.kind === 'back';
  const loose = b.kind === 'loose', card = b.kind === 'card' || b.kind === 'booking' || b.kind === 'whistled', react = b.kind === 'goalreact' || (b.live && b.kind === 'celebrate'), shot = b.kind === 'shot', setup = b.kind === 'setup' || b.kind === 'restart';
  // (a setup: the taker, and the goalkeeper who shouts at his wall; a kick at a wall: the men in it)
  const taker = setup ? (b.set === 'hold' ? id(s1.team, s1.who) : c0) : -1, yeller = setup && b.set === 'wall' ? id(1 - s0.team, 0) : -1, wallMen = new Set(ctx.key?.wall || []);
  const kickAt = face ? BOX : 0, kickEnd = kickAt + 0.18;
  const ballP = (u) => ballAt(b, clamp(u, 0, 1), ctx);
  // TV-24 (GB-18, GB-24) a play on the pitch is drawn where the sim had everyone, moment by moment: one second of the
  // match a second on the screen, everyone along the track he ran, so nobody is drawn anywhere he did not run to, nor
  // faster. The picture's own business (the sprite, the slide, the kick) is drawn on him there. A set-up, a booking and
  // a goal's reaction too: the sim walks everyone through those as well, so they are drawn where it has them.
  // (a close-up after a play, the flag up for an offside, runs on past the play's end into the next one's time: the next
  // play's track then has everyone, where the sim had them in those seconds)
  const nx = ctx.nextE, eS = e && b.clock && e.c1 < b.clock[1] - 1e-6 && nx?.pos && nx.c0 <= b.clock[0] + 1e-6 && nx.c1 >= b.clock[1] - 1e-6 ? nx : e;
  const simE = eS?.pos && b.clock && b.clock[1] > b.clock[0] && (b.scene === 'pitch' || b.scene === 'kickoff' || b.live) ? eS : null;
  const simAtU = (u) => simAt(simE, b.clock[0] + clamp(u, 0, 1) * (b.clock[1] - b.clock[0]));
  const frames = [], k0 = ballP(0), f0off = ball0 ? [ball0[0] - k0[0], ball0[1] - k0[1]] : null; let prevBall = ball0, boxBall = null;
  if (!st) st = Array.from({ length: 22 }, (_, n) => { const p = simE ? simAtU(0)[n] : baseAt(ctx, n, 0); return { x: p[0], y: p[1] * YU, vx: 0, vy: 0, ang: null, down: 0 }; });
  for (const p of st) p.slid = false; // (one slide a play: a man who has slid is up and running again, not sliding again)
  // where the slide or the poke goes: from where the marker stands at the box-out's end, through where the ball was
  const scorer = react ? id(e.team, e.who) : -1;
  for (let f = 0; f <= N; f++) {
    const u = f / N, P = ballP(u), Pn = ballP(u + 0.04), bdx = Pn[0] - P[0], bdy = (Pn[1] - P[1]) * YU, bsp = Math.hypot(bdx, bdy) / (0.04 * b.dur), bl = Math.hypot(bdx, bdy) || 1;
    const bdir = bsp > 0.5 ? [bdx / bl, bdy / bl] : [s0 ? (GL.attacksRight(s0.team, b.ph) ? 1 : -1) : 1, 0];
    let ball = [P[0], P[1], P[2]];
    // the frame as it stands
    const row = st.map((p, n) => ({ team: n < 11 ? 0 : 1, i: n % 11, x: p.x, y: p.y / YU, vx: p.vx, vy: p.vy, key: p.key || 'stand', dir: p.dir || 1, gone: gone(n), yell: !!p.yell, ph: p.ph ?? (n * 0.37) % 1 }));
    // the marker's angle in a faceoff (where he came in from), set as it starts
    if (face && m0 >= 0 && c0 >= 0 && st[m0].ang == null) st[m0].ang = Math.atan2(st[m0].y - P[1] * YU, st[m0].x - P[0]);
    const mAng = m0 >= 0 ? (simE && c0 >= 0 && Math.hypot(st[m0].x - st[c0].x, st[m0].y - st[c0].y) > 0.05 ? Math.atan2(st[m0].y - st[c0].y, st[m0].x - st[c0].x) : st[m0].ang ?? Math.atan2(0.3, GL.attacksRight(defTeam, b.ph) ? -1 : 1)) : 0, md = [Math.cos(mAng), Math.sin(mAng)]; // (under the sim: the way his marker really is from him)
    if (face && c0 >= 0 && m0 >= 0 && u < BOX) { const w = simE ? 1 : Math.min(1, (u / BOX) * 2), cx = P[0] + (st[c0].x - P[0]) * w, cy = P[1] + (st[c0].y / YU - P[1]) * w; ball = [cx - md[0] * 0.7, cy - (md[1] * 0.7) / YU, 0]; } // (under the sim: at his feet from the first frame, where he has it) // (drawn in to his feet, shielded: on the far side of the carrier from his marker)
    else if (!passy && !loose && c0 >= 0 && bsp > 3) { // (knocked ahead, run onto: from his foot at one touch to his foot at the next, quick off the boot and slowing, so it always runs on ahead of him and never back)
      const tt = (b.t + u * b.dur) * TOUCHES, k0 = Math.floor(tt), q = 1 - Math.pow(1 - (tt - k0), 2.5), A0 = ballP((k0 / TOUCHES - b.t) / b.dur), A1 = ballP(((k0 + 1) / TOUCHES - b.t) / b.dur);
      ball = [A0[0] + (A1[0] - A0[0]) * q, A0[1] + (A1[1] - A0[1]) * q, 0];
    }
    const held = simE && c0 >= 0 && !passy && !loose && !(face && u < BOX) && b.kind !== 'shot';
    if (simE && face && u >= BOX && boxBall) { const w = clamp((u - BOX) / (1 - BOX), 0, 1), K = ballP(BOX); ball = [ball[0] + (boxBall[0] - K[0]) * (1 - w), ball[1] + (boxBall[1] - K[1]) * (1 - w), ball[2]]; }
    else if (!held && !(simE && face && u < BOX) && ball0 && f0off) ball = [ball[0] + f0off[0] * (1 - u), ball[1] + f0off[1] * (1 - u), ball[2]]; // (TV-24 the ball goes on from where the last beat left it: struck, knocked or deflected from there, never jumping)
    if (held) { // (running with it: at his feet, a touch ahead, as the sim carries it; a ball that came to him from elsewhere gets there at a ball's pace first, never jumping)
      // (GB-26 at a run he knocks it on ahead and runs onto it: at each touch it leaves his foot for where his foot will be
      // at the next, quick off the boot and slowing, so it runs on ahead of him and never back; the sim says where he will be)
      const span = b.clock[1] - b.clock[0], clk = b.clock[0] + u * span, footAt = (c) => { const uu = (c - b.clock[0]) / span, a = simAtU(uu)[c0], z = simAtU(uu + 0.12 / span)[c0], dx = z[0] - a[0], dy = (z[1] - a[1]) * YU, l = Math.hypot(dx, dy); return l > 0.05 ? [a[0] + (dx / l) * 0.6, a[1] + (dy / l) * 0.6 / YU] : [a[0], a[1]]; };
      const c = st[c0], v = Math.hypot(c.vx, c.vy), tt = clk * TOUCHES, k0 = Math.floor(tt), q = 1 - Math.pow(1 - (tt - k0), 2.5);
      const feet = v > 3 ? ((A, Z) => [A[0] + (Z[0] - A[0]) * q, A[1] + (Z[1] - A[1]) * q, 0])(footAt(k0 / TOUCHES), footAt((k0 + 1) / TOUCHES)) : [c.x + (v > 0.5 ? (c.vx / v) * 0.6 : 0), (c.y + (v > 0.5 ? (c.vy / v) * 0.6 : 0)) / YU, 0];
      if (v > 0.5) { const ux = c.vx / v, uy = c.vy / v, a = (feet[0] - c.x) * ux + (feet[1] * YU - c.y) * uy; if (a < 0.3) { feet[0] += ux * (0.3 - a); feet[1] += (uy * (0.3 - a)) / YU; } } // (on a turn the ball comes round with him, dragged back under his sole: never left behind the way he is going)
      { const a0 = simAtU(u)[c0], a1 = simAtU(u + 0.1 / span)[c0], wx = a1[0] - a0[0], wy = (a1[1] - a0[1]) * YU, wl = Math.hypot(wx, wy), rx = feet[0] - c.x, ry = feet[1] * YU - c.y, a2 = wl > 0.05 ? (rx * wx + ry * wy) / wl : 0; // (about to turn right round: the ball pulled in under him first, so it is never left behind the way he goes next)
        if (a2 < -0.1) { const k = 0.1 / -a2; feet[0] = c.x + rx * k; feet[1] = (c.y + ry * k) / YU; } }
      const gap = ball0 ? Math.hypot(ball0[0] - feet[0], (ball0[1] - feet[1]) * YU) : 0, ub = gap > 0.8 ? Math.min(1, gap / BALL_GLIDE / b.dur) : 0, w = ub > 0 ? clamp(u / ub, 0, 1) : 1;
      ball = w < 1 ? [ball0[0] + (feet[0] - ball0[0]) * w, ball0[1] + (feet[1] - ball0[1]) * w, 0] : feet; }
    // (TV-24 a ball at a man's feet, shielded, knocked on or loose moves as a ball can: from where it was a frame ago at a
    // ball's pace at the most, never snapped from one man's foot to the other side of him; a pass or a shot flies as struck)
    if (simE && f === 0 && ball0) ball = [ball0[0], ball0[1], ball0[2] ?? 0]; // (the same moment as the last play's end: the ball where it was)
    else if (simE && prevBall && (!passy || (face && u <= BOX)) && b.kind !== 'shot') { const dx = ball[0] - prevBall[0], dy = (ball[1] - prevBall[1]) * YU, l = Math.hypot(dx, dy), cap = BALL_CARRY * dt; if (l > cap) ball = [prevBall[0] + (dx * cap) / l, prevBall[1] + ((dy * cap) / l) / YU, ball[2]]; }
    prevBall = ball; if (simE && face && u < BOX) boxBall = ball; // (where the ball was as the box-out ends: the pass or the knock goes from there)
    frames.push({ row, ball });
    if (f === N) break;
    // the step to the next frame
    const u1 = (f + 1) / N, Q = ballP(u1), tgt = [];
    // (each wanders a little round his place, by his own measure: roam; the tether below holds him to it)
    const now = b.t + u1 * b.dur;
    for (let n = 0; n < 22; n++) { const p = baseAt(ctx, n, u1), rm = ctx.key.L?.[n < 11 ? 0 : 1].trait[n % 11].roam ?? 0.3; tgt.push([p[0] + Math.sin(now * (0.21 + (n % 7) * 0.023) + n * 3.1) * 1.6 * rm, (p[1] + Math.sin(now * (0.17 + (n % 5) * 0.031) + n * 5.3) * 0.018 * rm) * YU]); }
    // zone marking: the side without the ball picks up the attacker nearest each place, goal side of him, on a tether
    if (defTeam >= 0) for (let n = defTeam * 11 + 1; n < defTeam * 11 + 11; n++) {
      if (n === m0 || n === m1 || gone(n)) continue;
      let best = -1, bd = ZONE; for (let a = (1 - defTeam) * 11 + 1; a < (1 - defTeam) * 11 + 11; a++) { if (gone(a)) continue; const d = Math.hypot(st[a].x - tgt[n][0], st[a].y - tgt[n][1]); if (d < bd) { bd = d; best = a; } }
      if (best < 0) continue;
      const own = GL.attacksRight(defTeam, b.ph) ? -1 : 1, gx = st[best].x + own * 2.2, gy = st[best].y + (tgt[n][1] - st[best].y) * 0.25;
      let ox = (gx - tgt[n][0]) * 0.6, oy = (gy - tgt[n][1]) * 0.6; const ol = Math.hypot(ox, oy); if (ol > TETHER) { ox *= TETHER / ol; oy *= TETHER / ol; }
      tgt[n] = [tgt[n][0] + ox, tgt[n][1] + oy];
    }
    // (put where the play puts him: there within a stride, but never faster than a flat-out sprint, GB-24)
    const pin = (n, x, y, key, dir) => {
      const p = st[n], k = Math.min(1, dt * PINNED_RATE); let dx = (x - p.x) * k, dy = (y * YU - p.y) * k; const l = Math.hypot(dx, dy), cap = V_SPRINT * dt;
      if (l > cap) { dx *= cap / l; dy *= cap / l; }
      p.x += dx; p.y += dy; p.vx = dx / dt; p.vy = dy / dt; const sp = Math.hypot(p.vx, p.vy); if (sp > V_SPRINT) { p.vx *= V_SPRINT / sp; p.vy *= V_SPRINT / sp; }
      p.key = key; if (dir) p.dir = dir;
    };
    const run = (n, tx, ty, vmax) => {
      const p = st[n], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), want = Math.min(vmax, d * 3.2), wx = d > 1e-6 ? (dx / d) * want : 0, wy = d > 1e-6 ? (dy / d) * want : 0;
      let ax = (wx - p.vx) / dt, ay = (wy - p.vy) / dt; const al = Math.hypot(ax, ay); if (al > ACC) { ax *= ACC / al; ay *= ACC / al; }
      p.vx += ax * dt; p.vy += ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const sp = Math.hypot(p.vx, p.vy); p.key = sp > 1.4 ? 'run' : 'stand'; p.dir = Math.abs(p.vx) > 0.4 ? Math.sign(p.vx) : Math.sign(Q[0] - p.x) || p.dir || 1;
    };
    const fwd = (team) => (GL.attacksRight(team, b.ph) ? 1 : -1), was = st.map((p) => [p.x, p.y]);
    for (let n = 0; n < 22; n++) {
      if (gone(n)) continue;
      const p = st[n], team = n < 11 ? 0 : 1, i = n % 11;
      if (p.slide) { // a slide tackle runs its course in one direction at the pace he went into it, across plays if need be
        const sl = p.slide; sl.t += dt; const v = clamp(sl.t / sl.T, 0, 1), nx = sl.sx + (sl.ex - sl.sx) * v, ny = sl.sy + (sl.ey - sl.sy) * v;
        p.vx = (nx - p.x) / dt; p.vy = (ny - p.y) / dt; p.x = nx; p.y = ny; p.key = 'slide'; p.dir = Math.sign(sl.ex - sl.sx) || p.dir;
        if (v >= 1) { p.slide = null; if (!sl.won) { p.down = 0.45; p.downKey = 'slide'; } p.vx = p.vy = 0; }
        continue;
      }
      if (p.down > 0) { p.down -= dt; p.vx *= 0.6; p.vy *= 0.6; p.x += p.vx * dt; p.y += p.vy * dt; p.key = p.down > 0.18 ? p.downKey : 'low'; continue; } // (down after a slide, or off balance)
      p.yell = false;
      if (setup) { // a restart set up: the taker to the ball (the goalkeeper carries his), everyone to his place in its shape, the far ones at a run
        const goal = ctx.key.B[n], d = Math.hypot(goal[0] - p.x, goal[1] * YU - p.y);
        if (n === taker && b.set === 'hold') { pin(n, Q[0] - fwd(team) * 0.2, Q[1], Math.hypot(Q[0] - P[0], (Q[1] - P[1]) * YU) > 0.05 ? 'run' : 'stand', fwd(team)); continue; }
        run(n, goal[0], goal[1] * YU, d > 10 ? V_SPRINT * 0.85 : V_JOG);
        if (n === taker && d < 1.2) { p.key = b.set === 'throw' ? 'up' : 'stand'; p.dir = fwd(team); } // (stood over it; a throw, the ball up over the head)
        if (n === yeller && d < 4) { p.key = Math.floor((b.t + u1 * b.dur) * 5) % 2 ? 'up' : 'point'; p.dir = Math.sign(Q[0] - p.x) || 1; p.yell = true; } // (on at his wall: it is never right)
        continue;
      }
      if (react) { // a goal, the moment after: the old reaction, run to
        const sc = st[scorer] ? [st[scorer].x, st[scorer].y / YU] : [Q[0], Q[1]], rr = reaction(e, team, i, tgt[n][0], tgt[n][1] / YU, b.kind === 'goalreact' ? u1 : 1, b.t + u1 * b.dur, b.ph, Q, b.kind === 'goalreact' ? sc : (ctx.sc ??= sc));
        run(n, rr.x, rr.y * YU, V_SPRINT); p.key = rr.spr; p.dir = rr.dir; continue;
      }
      if (card) { // the foul: the man fouled down, the one who did it stood over him, everyone easing to a stop
        if (n === c0) { pin(n, Q[0], Q[1], b.kind === 'card' && u1 < 0.55 ? 'slide' : 'low', fwd(team)); continue; }
        if (n === m0) { pin(n, Q[0] - md[0] * -1.6, Q[1] + (md[1] * 1.6) / YU, 'stand', -fwd(team)); continue; }
        run(n, tgt[n][0], tgt[n][1], V_JOG * 0.5); continue;
      }
      if (n === c0 && face) { // the man on the ball under a mark: low over it, then his move
        if (u1 < BOX) { pin(n, Q[0] + md[0] * 0.35, Q[1] + (md[1] * 0.35) / YU, 'low', fwd(team)); continue; }
        if (e.res === 'tackled') { p.down = 0.35; p.downKey = 'stumble'; continue; }
        if (e.res === 'poked') { p.down = 0.3; p.downKey = 'stumble'; continue; }
        if (passy) { if (u1 < kickEnd) { const K = ballP(BOX); pin(n, K[0], K[1], 'kick', fwd(team)); continue; } run(n, tgt[n][0], tgt[n][1], V_JOG); continue; } // (he strikes it where it was, and the ball goes)
        pin(n, Q[0] - bdir[0] * 0.5, Q[1] - (bdir[1] * 0.5) / YU, bsp > 3 ? 'run' : 'low', fwd(team)); continue;
      }
      if (simE === e && e.lunge && n === e.lunge[4]) { // (GB-27 under the sim: the slide is his lunge, when the sim has it, along the line it has him on; then down a moment, then up)
        const ck = b.clock[0] + u1 * (b.clock[1] - b.clock[0]), [l0, lT] = e.lunge;
        if (ck >= l0 && ck <= l0 + lT + 0.45) { const a = simAt(e, l0)[n], z = simAt(e, l0 + lT)[n]; p.key = 'slide'; p.dir = Math.sign(z[0] - a[0]) || p.dir || 1; p.ang = null; p.slid = true; continue; }
        run(n, tgt[n][0], tgt[n][1], V_SPRINT); continue; }
      if (n === m0 && face) { // the marker: in at his angle, low; then his move, where the ball was
        // (he keeps the angle he came in at, and works his way round goal side of his man as the mark goes on)
        if (p.ang != null) { const goal = fwd(1 - team) > 0 ? 0 : Math.PI; let d = goal - p.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); p.ang += clamp(d, -GOAL_SIDE * dt, GOAL_SIDE * dt); }
        if (u1 < BOX && !(simE && e.m === 'tackle')) { const w = Math.sin((b.t + u1 * b.dur) * 9) * 0.25, a = (p.ang ?? mAng) + w; pin(n, Q[0] + Math.cos(a) * MARK_GAP, Q[1] + (Math.sin(a) * MARK_GAP) / YU, 'low', -fwd(1 - team)); continue; }
        if (simE === e && e.m === 'tackle' && e.lunge) { run(n, tgt[n][0], tgt[n][1], V_SPRINT); continue; } // (under the sim the slide is the one who lunged, below: the marker is where the sim has him)
        if (e.m === 'tackle' && !p.slide && !p.slid) { p.slid = true; // the slide: through where the ball was and on (with the ball if it won it; down on the grass if it had gone); under the sim, from the play's first moment, as the sim lunges (glsim.js)
          const B0 = ballP(BOX), sx = p.x, sy = p.y, dx = B0[0] - sx, dy = B0[1] * YU - sy, l = Math.hypot(dx, dy) || 1, ex = B0[0] + (dx / l) * 3.2, ey = B0[1] * YU + (dy / l) * 3.2;
          p.slide = { sx, sy, ex, ey, t: 0, T: Math.min(SLIDE_SECS, Math.hypot(ex - sx, ey - sy) / Math.max(V_JOG, Math.min(V_SPRINT, Math.hypot(p.vx, p.vy)))), won: e.res === 'tackled' }; /* (a slide goes one way, at the pace he was running: never quicker than his legs had him, GB-24, GB-27) */ p.ang = null; p.key = 'slide'; continue;
        }
        if (e.m === 'tackle') { run(n, tgt[n][0], tgt[n][1], V_SPRINT); continue; } // (slid already: up and after it, where the sim has him)
        if (e.m === 'poke') {
          const v = (u1 - BOX) / 0.2, B0 = ballP(BOX);
          if (v < 1) { pin(n, p.x / 1 + (B0[0] - p.x) * 0.35, (p.y + (B0[1] * YU - p.y) * 0.35) / YU, 'poke', Math.sign(B0[0] - p.x) || p.dir); continue; }
          if (e.res !== 'poked') { p.down = 0.3; p.downKey = 'stumble'; p.vx = (B0[0] - p.x) * 2; p.vy = (B0[1] * YU - p.y) * 2; p.ang = null; continue; } // (missed: off balance)
          p.ang = null; run(n, Q[0], Q[1] * YU, V_SPRINT); continue; // (after the ball he knocked away)
        }
        // the chase: with him, at his angle
        if (n === m1) { const a = p.ang ?? mAng; pin(n, Q[0] + Math.cos(a) * MARK_GAP, Q[1] + (Math.sin(a) * MARK_GAP) / YU, 'low', -fwd(1 - team)); continue; }
        p.ang = null; run(n, tgt[n][0], tgt[n][1], V_JOG); continue;
      }
      if (n === c0 && !passy && !loose) { pin(n, Q[0] - bdir[0] * 0.6, Q[1] - (bdir[1] * 0.6) / YU, bsp > 1.5 ? 'run' : 'trap', Math.sign(bdir[0]) || fwd(team)); continue; } // (running with it; stopped, a foot on it)
      if (n === c0 && passy && u1 < kickAt + 0.18) { pin(n, b.ball[0], b.ball[1], b.kind === 'throwin' ? 'up' : e?.header ? 'jump' : 'kick', fwd(team)); continue; } // (the kick, the throw, the header: where it was struck from, as the ball goes)
      if (n === r || (loose && n === r)) { // whoever the ball is going to: there as it arrives
        const E = loose ? [Q[0], Q[1]] : [b.ball[2], b.ball[3]];
        if (u1 > 0.82 && !loose) { pin(n, E[0], E[1], 'run'); continue; }
        run(n, E[0], E[1] * YU, V_SPRINT); continue;
      }
      if (n === m1 && n !== m0) { // the marker closing in, from wherever he is: he stops at the angle he came at
        // (he curves his run to come in goal side if he can, so he arrives where his run and the goal between them put him)
        const E = [b.ball[2], b.ball[3] * YU], l = Math.hypot(p.x - E[0], p.y - E[1]) || 1, g = fwd(1 - team) * CURVE_IN, dx = (p.x - E[0]) / l + g, dy = (p.y - E[1]) / l, k = Math.hypot(dx, dy) || 1;
        p.ang = Math.atan2(dy, dx); run(n, E[0] + (dx / k) * MARK_GAP, E[1] + (dy / k) * MARK_GAP, V_SPRINT); continue;
      }
      if (shot && i === 0 && team !== e.team && e.dive && u1 > 0.42) { run(n, tgt[n][0], Q[1] * YU, V_SPRINT); p.key = 'dive'; continue; }
      if (wallMen.has(n) && shot && u1 < 0.45) { pin(n, ctx.key.A[n][0], ctx.key.A[n][1], u1 > 0.05 && u1 < 0.35 ? 'jump' : 'stand', -fwd(1 - team)); continue; } // (the wall goes up as it is struck)
      if (loose && team !== s1?.team) { // the nearest of the other side goes for a loose ball too
        let near = true; for (let a = team * 11 + 1; a < team * 11 + 11; a++) if (a !== n && !gone(a) && Math.hypot(st[a].x - Q[0], st[a].y - Q[1] * YU) < Math.hypot(p.x - Q[0], p.y - Q[1] * YU)) { near = false; break; }
        if (near && i) { run(n, Q[0], Q[1] * YU, V_SPRINT); continue; }
      }
      run(n, tgt[n][0], tgt[n][1], V_JOG);
    }
    if (simE) { const S = simAtU(u1); st.forEach((p, n) => { if (gone(n)) return; const [x0, y0] = was[n]; p.x = S[n][0]; p.y = S[n][1] * YU; p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt; if (p.slide) { p.slide.sx = p.slide.ex = p.x; p.slide.sy = p.slide.ey = p.y; } }); } // (the slide's sprite, on him where the sim has him)
    // (and whatever the play asks, nobody covers more ground in a step than a flat-out sprint: GB-24, a slide tackle included)
    st.forEach((p, n) => { const [x0, y0] = was[n], dx = p.x - x0, dy = p.y - y0, l = Math.hypot(dx, dy), cap = V_SPRINT * dt; if (l > cap) { p.x = x0 + (dx * cap) / l; p.y = y0 + (dy * cap) / l; p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt; }
      // (the stride's phase: the ground covered, metres, over the stride length at this pace, runcycle.js; so a man's legs
      // turn over with the ground he covers and a foot down stays down)
      const dm = Math.hypot((p.x - x0) * 1.05, ((p.y - y0) / YU) * PW), ms = dm / dt; p.ph = (p.ph ?? (n * 0.37) % 1) + (ms > 0.3 ? dm / cycleM(ms) : 0); });
  }
  return { frames, end: st, ballEnd: frames.at(-1)?.ball ?? null };
}
// whether beat a runs straight on into beat b (no cut between them: a highlight keeps only some of a match's beats), and a
// beat's keys with those either side it runs on from and into
const joined = (B, a, b) => !!B[a] && !!B[b] && Math.abs(B[a].t + B[a].dur - B[b].t) < 1e-6;
const ctxOf = (B, keys, i) => {
  const prev = joined(B, i - 1, i) ? keys[i - 1] : null;
  return { key: keys[i], prev, next: joined(B, i, i + 1) ? keys[i + 1] : null, prev2: prev && joined(B, i - 2, i - 1) ? keys[i - 2] : null, nextE: B[i + 1]?.e };
};
// A broadcast's movement, worked out beat by beat as the picture needs it, from the first play after each cut.
function motion(bc, keys) {
  // (every beat's end is kept, so the next carries on from it; its frames only for the last few beats drawn: a match in
  // real time is an hour and more of them, TV-24, and nobody needs the frames of a play long gone)
  const B = bc.beats, done = new Map(), framed = [], KEEP = 12;
  const runStart = (i) => { let s = i; while (s > i - RUN_IN && s > 0 && keys[s - 1] && joined(B, s - 1, s)) s--; return s; }; // (back to where the stretch of play began, or a highlight's run-in at the most: everyone is where the sim has him anyway, TV-24; the run-in is for the ball and a man down)
  const keep = (j, r) => { done.set(j, r); framed.push(j); while (framed.length > KEEP) { const o = framed.shift(); const d = done.get(o); if (d && o !== j) d.frames = null; } };
  const work = (i) => {
    if (done.get(i)?.frames) return done.get(i);
    const s = runStart(i); let st = null, j = s;
    let bl = null; for (let n = i - 1; n >= s; n--) if (done.has(n)) { st = done.get(n).end.map((p) => ({ ...p })); bl = done.get(n).ballEnd; j = n + 1; break; }
    for (; j <= i; j++) { if (j < i && done.has(j)) { st = done.get(j).end.map((p) => ({ ...p })); bl = done.get(j).ballEnd; continue; }
      if (j > 0 && ((B[j].scene === 'pitch' && B[j - 1].scene !== 'pitch' && B[j - 1].scene !== 'kickoff' && !B[j - 1].live) || (B[j].kind === 'kickoff' && B[j].ph !== B[j - 1].ph))) { st = null; bl = null; } /* (a new period's kickoff: the teams changed ends in the break, which the broadcast cuts) */ // (back on the stadium from a close-up is a cut: everyone where the sim has him by then, not run there in sight)
      const r = beatFrames(B[j], ctxOf(B, keys, j), st, bl); keep(j, r); st = r.end.map((p) => ({ ...p })); bl = r.ballEnd; }
    return done.get(i);
  };
  return {
    // everyone at k through beat i: { ps (as players() gives them), ball (as drawn) }
    at(i, k, sec) {
      const { frames } = work(i), fN = frames.length - 1, fx = clamp(k, 0, 1) * fN, f0 = Math.floor(fx), f1 = Math.min(fN, f0 + 1), w = fx - f0, A = frames[f0], Z = frames[f1], near = w < 0.5 ? A : Z;
      const ps = [];
      A.row.forEach((a, n) => {
        if (a.gone) return; const z = Z.row[n], x = a.x + (z.x - a.x) * w, y = a.y + (z.y - a.y) * w, sp = Math.hypot(z.vx, z.vy), nk = near.row[n].key;
        const key = nk === 'run' ? (Math.floor(sec * (sp > 7 ? 10 : 7) + n) % 2 ? 'run1' : 'run2') : nk;
        ps.push({ team: a.team, i: a.i, x, y, key, dir: near.row[n].dir, go: sp > 1.4 ? [z.vx * 0.06, z.vy * 0.06 * (68 / YU)] : null, yell: near.row[n].yell, ph: a.ph + (z.ph - a.ph) * w, ms: Math.hypot(z.vx * 1.05, (z.vy / YU) * PW) });
      });
      return { ps, ball: [A.ball[0] + (Z.ball[0] - A.ball[0]) * w, A.ball[1] + (Z.ball[1] - A.ball[1]) * w, A.ball[2] + (Z.ball[2] - A.ball[2]) * w] };
    },
  };
}
// (for the tests: a broadcast's movement, and the speeds it moves at)
export const movement = (bc) => motion(bc, keysOf(bc));
export const SPEEDS = { jog: V_JOG, sprint: V_SPRINT, yu: YU, fps: MOVE_FPS };
// the referee: following play, a little behind it and nearer the camera; a signal for set pieces and the whistle
function referee(scr, ballNow, b, cam, sec) {
  const booking = b.ref === 'yellow' || b.ref === 'red', x = ballNow[0] + (booking ? 3 : b.ball[2] > b.ball[0] ? -7 : 7), y = clamp(ballNow[1] + (booking ? 0.06 : 0.18), 0.05, 0.95), p = P(x, y, cam);
  farFigure(scr, REF, 'ref', b.ref === 'whistle' || booking ? 'up' : b.ref === 'point' ? 'point' : 'run1', p[0], p[1], ballNow[0] > x ? 1 : -1, REF, sec, 4); // (AN-40: posed every frame, not two drawings flicked)
  // the card held up over his head: yellow the palest tone, red the darkest, edged so either reads on the grass
  if (booking) { const cx = Math.round(p[0]) + 1, cy = Math.round(p[1]) - 15; scr.rect(cx - 1, cy - 1, 5, 6, b.ref === 'yellow' ? K : W); scr.rect(cx, cy, 3, 4, b.ref === 'yellow' ? W : K); }
}
// the ball: a white dot on the grass, up off its shadow in the air
// A goal: the ball flies to the line, then the net takes the pace off it: it sinks into the back of the net and drops,
// rolling a touch back out. A dribble runs on smoothly from the play before into the next (ctx: the beats' keys).
const NET_AT = 0.6, GOAL_UP = 4.2;
function ballAt(b, k, ctx) {
  const [x0, y0, x1, y1, h] = b.ball, u = b.kind === 'settle' ? 1 : k;
  if (b.kind === 'goalreact') return [b.line + (x1 - b.line) * 0.85, y1, 0]; // (where the net left it)
  if (b.net) {
    const lx = b.line, ly = y0 + (y1 - y0) * ((lx - x0) / (x1 - x0)), hl = (1 - (b.up ?? 0.5)) * GOAL_UP;
    if (u < NET_AT) { const f = u / NET_AT; return [x0 + (lx - x0) * f, y0 + (ly - y0) * f, hl * f + (h || 0) * 0.5 * Math.sin(Math.PI * f)]; }
    const v = (u - NET_AT) / (1 - NET_AT), deep = 1 - Math.pow(1 - Math.min(1, v * 1.6), 3), back = v > 0.7 ? (v - 0.7) * 0.5 : 0;
    return [lx + (x1 - lx) * (deep - back), ly + (y1 - ly) * deep, hl * Math.pow(Math.max(0, 1 - v * 1.4), 2)];
  }
  const key = ctx?.key;
  let uu = u;
  if (b.kind === 'setup') { const f = b.set === 'hold' ? u : 1 - Math.pow(1 - u, 3); return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, b.set === 'hold' ? 1.3 : 0]; } // (rolled to its spot, easing to a stop; the goalkeeper's in his hands)
  if (b.e?.act === 'face') { uu = clamp((u - BOX_OUT) / (1 - BOX_OUT), 0, 1); if (!key?.dribble) return flown(b.ball, uu); } // (held close through the box-out)
  if (key?.dribble) { // (the ball at the carrier's feet, touched on ahead)
    const sl = (ka) => [(ka.ball[1][0] - ka.ball[0][0]) / ka.dur, (ka.ball[1][1] - ka.ball[0][1]) / ka.dur];
    const m0 = ctx.prev?.dribble ? sl(ctx.prev).map((v, i) => (v + sl(key)[i]) / 2) : sl(key), m1 = ctx.next?.dribble ? sl(ctx.next).map((v, i) => (v + sl(key)[i]) / 2) : sl(key);
    const [a, c] = key.ball; return [hermite(a[0], c[0], m0[0], m1[0], uu, key.dur), hermite(a[1], c[1], m0[1], m1[1], uu, key.dur), 0];
  }
  return flown(b.ball, u);
}
// A ball on its way: along the grass it slows as it goes (a quarter of the pace it set off with left as it arrives); in the air it keeps
// its pace across the ground and only rises and falls (gravity)
const SLOWS = 0.6;
function flown([x0, y0, x1, y1, h], u) {
  u = clamp(u, 0, 1); const air = (h || 0) > 1.5, f = air ? u : u * (1 + SLOWS) - SLOWS * u * u;
  return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, (h || 0) * 4 * u * (1 - u)];
}
// the net over a ball in it: the mesh drawn in front of the ball, bulging out behind it
function inNet(scr, bp, b, cam) {
  const d = b.line ? 1 : -1, past = (bp[0] - b.line) * d; if (past <= 0) return;
  const p = P(bp[0], bp[1], cam), x = Math.round(p[0]), y = Math.round(p[1] - bp[2] * 2.2 * p[2]);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 9 && (((x + i) % 3 + 3) % 3 === 0 || ((y + j) % 3 + 3) % 3 === 0)) scr.set(x + i, y + j, H); // (the cords in front of it)
  for (let j = -3; j <= 3; j++) { const o = 4 + (Math.abs(j) < 2 ? 1 : Math.abs(j) < 3 ? 0 : -1); scr.set(x + d * o, y + j, W); if (j % 2 === 0) scr.set(x + d * (o - 1), y + j, H); } // (the net bulging out behind it)
}
// the ball's shadow on the grass, under it wherever it is (drawn before the players, who stand on it): dark and round
// on the ground, smaller and fainter the higher the ball goes, so a ball in the air can be followed by it
function ballShadow(scr, bp, cam) {
  const p = P(bp[0], bp[1], cam), x = Math.round(p[0]) + 1, y = Math.round(p[1]), hi = bp[2] > 3;
  scr.tone(x - 2, y, 5, 1, 1); scr.tone(x - 1, y, 3, 1, hi ? 1 : 2); if (!hi) scr.tone(x - 1, y + 1, 3, 1, 1);
}
function drawBall(scr, bp, cam) {
  const p = P(bp[0], bp[1], cam), x = Math.round(p[0]), y = Math.round(p[1]), up = Math.round(bp[2] * 2.2 * p[2]); if (scr.note('ball', x, y - up)) return;
  scr.rect(x - 2, y - 1 - up, 4, 2, K); scr.rect(x - 1, y - 2 - up, 2, 4, K); scr.rect(x - 1, y - 1 - up, 2, 2, W); scr.set(x, y - up, H);
}
// a goalkeeper on at his wall: the shout, in marks over his head
function shout(scr, x, y, sec) { if (Math.floor(sec * 6) % 3 === 2) return; const sx = Math.round(x) + 3, sy = Math.round(y) - 15; scr.rect(sx - 1, sy - 1, 3, 6, K); scr.rect(sx, sy, 1, 3, W); scr.set(sx, sy + 4, W); }
// (a free kick at a wall, or a penalty, set up: the camera eases a little toward the goal, to have the wall and the
// goalkeeper in the picture, and keeps there as it is struck)
const SET_LOOK = 12;
const lookAhead = (b, k) => { const set = b.kind === 'setup' && (b.set === 'wall' || b.set === 'pen') ? Math.min(1, k / 0.4) : b.from === 'wall' ? 1 : 0; return set ? set * SET_LOOK * (GL.attacksRight(b.e.s0.team, b.ph) ? 1 : -1) : 0; };
function stadium(scr, b, k, sec, sd, opts = {}) {
  shotNote(scr, 'stadium');
  const ctx = opts.ctx, bp = opts.ball || (b.ball ? ballAt(b, k, ctx) : [50, 0.5, 0]), cam = opts.cam ?? camFor(bp[0] + (b.e ? lookAhead(b, k) : 0));
  farStand(scr, cam, sec, b.hype, b.cheer, sd); pitch(scr, cam);
  goal(scr, 0, cam); goal(scr, 100, cam);
  const mv = !opts.players && ctx?.key && ctx.mo ? ctx.mo.at(ctx.i, k, sec) : null;
  const ps = opts.players || (mv ? mv.ps : ctx?.key ? players(b, k, sec, bp, ctx) : []), drawn = mv ? mv.ball : bp;
  const ref = opts.noRef ? null : { ref: true, y: clamp(bp[1] + 0.18, 0.05, 0.95) };
  // the ball's shadow on the grass first; then everyone and the ball, the furthest first, so whoever stands between the
  // camera and the ball hides it
  ballShadow(scr, drawn, cam);
  for (const pl of [...ps, ...(ref ? [ref] : []), { ball: true, y: drawn[1] + 1e-3 }].sort((a, c) => a.y - c.y)) {
    if (pl.ball) { drawBall(scr, drawn, cam); continue; }
    if (pl.ref) { referee(scr, bp, b.ball ? b : { ...b, ball: [bp[0], bp[1], bp[0], bp[1]] }, cam, sec); continue; }
    const p = P(pl.x, pl.y, cam); if (scr.note('actor', p[0], p[1] - 4, { side: pl.team, id: pl.i, gk: pl.i === 0 })) continue; farFigure(scr, sd, `${pl.team}.${pl.i}`, pl.i === 0 && pl.key === 'stand' ? 'set' : pl.key, p[0], p[1], pl.dir, smallLook(sd, pl.team, pl.i), sec, pl.ms, pl.ph); // (a goalkeeper stood is set, arms out wide)
    if (pl.yell) shout(scr, p[0], p[1], sec);
  }
  if (b.net) inNet(scr, bp, b, cam);
  standShade(scr, cam);
  nearCrowd(scr, cam, sec, b.hype, b.cheer);
}
// ---------- the highlights' cameras ----------
// A goal shown again in the studio show is not seen from the main stand: a camera somewhere else in the ground takes
// it (GB-23): high behind the goal the attack is coming at, low by a corner flag, or low on the touchline level with
// the box, turning to keep the ball. The pitch is drawn as that camera sees it and the 22 are athletes at a distance
// (ui/fieldcam.js): small enough to be suggestions, but bodies, turned as the camera sees them, their heads in the round.
const PL = 105, PW = 68, UNIT = 1.86 / 23, BEHIND = 15, SIDE = 9; // (the pitch in metres, a body unit in metres, the room round the pitch)
const UM_FIELD = 1 / (((BUILDS.globall.thigh + BUILDS.globall.shin + BUILDS.globall.ankle) / 9.2) * UNIT); // (pose units a metre along a player's legs on the field, runcycle.js)
const SEGS = [[0, 0, PL, 0], [0, PW, PL, PW], [0, 0, 0, PW], [PL, 0, PL, PW], [PL / 2, 0, PL / 2, PW], ...[0, PL].flatMap((g) => { const d = g ? -1 : 1; return [[g, 13.85, g + d * 16.5, 13.85], [g, 54.15, g + d * 16.5, 54.15], [g + d * 16.5, 13.85, g + d * 16.5, 54.15], [g, 24.85, g + d * 5.5, 24.85], [g, 43.15, g + d * 5.5, 43.15], [g + d * 5.5, 24.85, g + d * 5.5, 43.15]]; })];
function pitchTone(x, z, fp, vx, vz, se) {
  if (x < -BEHIND || x > PL + BEHIND || z < -SIDE || z > PW + SIDE) return -1;
  if (x < -0.3 || x > PL + 0.3 || z < -0.3 || z > PW + 0.3) return x < -3 || x > PL + 3 || z < -3 || z > PW + 3 ? S : M; // (the surround, and the track beyond it)
  const hx = lineHalf(fp, vx, vz, se, 1, 0), hz = lineHalf(fp, vx, vz, se, 0, 1); // (for a line along z, and one along x)
  for (const [x0, z0, x1, z1] of SEGS) { const wx = x0 === x1 ? hx : 0.05, wz = z0 === z1 ? hz : 0.05; if (x >= Math.min(x0, x1) - wx && x <= Math.max(x0, x1) + wx && z >= Math.min(z0, z1) - wz && z <= Math.max(z0, z1) + wz) return W; }
  const ring = (cx, r) => { const rx = x - cx, rz = z - PW / 2, d = Math.hypot(rx, rz) || 1; return Math.abs(d - r) < lineHalf(fp, vx, vz, se, rx / d, rz / d); };
  if (ring(PL / 2, 9.15)) return W;
  for (const g of [0, PL]) { const d = g ? -1 : 1, sx = g + d * 11; if (Math.hypot(x - sx, z - PW / 2) < Math.max(0.2, fp * 0.6)) return W; if ((x - g) * d > 16.5 && ring(sx, 9.15)) return W; }
  return Math.floor(x / (PL / BANDS)) % 2 ? M : E; // (mown in bands)
}
// what stands round the pitch: the boards, then the crowd rising row on row, each end its own club's, and the dark under the roof
function standsTone(sd, sec, hype, cheer) {
  return (ox, oy, oz, dx, dy, dz, px, py, k) => {
    let best = Infinity, along = 0, end = 0;
    for (const [axis, v] of [[0, -BEHIND], [0, PL + BEHIND], [2, -SIDE], [2, PW + SIDE]]) {
      const o = axis ? oz : ox, d = axis ? dz : dx; if (Math.abs(d) < 1e-9) continue;
      const t = (v - o) / d; if (t <= 0 || t >= best) continue;
      const a = axis ? ox + dx * t : oz + dz * t; if (a < (axis ? -BEHIND : -SIDE) - 0.5 || a > (axis ? PL + BEHIND : PW + SIDE) + 0.5) continue;
      best = t; along = a + axis * 300 + v; end = (axis ? a : v) < PL / 2 ? 0 : 1;
    }
    if (best === Infinity) return K;
    const h = oy + dy * best; if (h < 0) return S;
    if (h < 1) { const n = Math.floor(along / 6), k = ((n % 4) + 4) % 4, f = along / 6 - n; return f < 0.04 ? K : h > 0.3 && h < 0.7 && f > 0.15 && f < 0.75 ? [M, W, S, H][k] : [W, M, H, S][k]; } // (the boards)
    if (h < 1.25) return K;
    if (h > 15) return h < 15.6 ? M : K; // (the roof's edge, the dark over it)
    const c = crowd(along, h, best * k > 0.2 && (best * k) / 0.85, px, py, sd.tone[end] === 'light', (r) => (cheer === end && r < 0.4 + hype * 0.5) || hype > 0.8 + r * 0.3, sec);
    return h > 7 ? darker(c, 1) : c; // (deeper under the roof)
  };
}
// where the highlight's camera stands for an attack on goal g (0 or 100), by the shot it is of
function fieldCamera(bp, seed, g, angle = 0) { // (angle: HL-14 the play's other angle, the next camera round the goal)
  const gx = g ? PL : 0, out = g ? 1 : -1, r = hash(Math.floor(seed * 13) + 11), flip = hash(Math.floor(seed * 13) + 29) < 0.5, bx = bp[0] * 1.05, bz = bp[1] * PW;
  // (each framed on the ball and the feet round it, it's football: aimed at the grass a little above the ball, lenses long)
  const FOOT = 0.45, look = [bx * 0.72 + gx * 0.28, FOOT, bz * 0.8 + (PW / 2) * 0.2];
  // (play away from the goal: low on the touchline, level with it and keeping with it, on the long lens)
  if (Math.abs(bx - gx) > 32) return angle ? camera([bx - out * 11, 2.4, bz > PW / 2 ? PW + 9 : -9], [bx, FOOT, bz], 0.3) /* (the other angle: low on the touchline nearer the ball, close and behind the play) */ : camera([bx - out * 8, 5, PW + 18], [bx, FOOT, bz], 0.32);
  const cams = [
    () => camera([gx + out * 12, 6.5, PW / 2 + (flip ? -14 : 14)], look, 0.4), // (behind the goal, up on the stand's front rows)
    () => camera([gx + out * 3, 1.9, flip ? PW + 3 : -3], [bx * 0.85 + gx * 0.15, FOOT, bz * 0.85 + (PW / 2) * 0.15], 0.34), // (low, by a corner flag, on a long lens)
    () => camera([gx - out * 19, 2.6, PW + 6], [bx * 0.85 + gx * 0.15, FOOT, bz], 0.36), // (low on the touchline, level with the box)
  ], spots = [[gx + out * 12, PW / 2 + (flip ? -14 : 14)], [gx + out * 3, flip ? PW + 3 : -3], [gx - out * 19, PW + 6]];
  // (the seed's pick, unless the ball is right by that camera, as at a corner by its flag: then the next one)
  let n = ((r < 0.4 ? 0 : r < 0.7 ? 1 : 2) + angle) % 3; for (let i = 0; i < 3 && Math.hypot(spots[n][0] - bx, spots[n][1] - bz) < 28; i++) n = (n + 1) % 3;
  return Math.hypot(spots[n][0] - bx, spots[n][1] - bz) < 28 ? camera([bx - out * 14, 5, PW + 18], [bx, FOOT, bz], 0.34) : cams[n](); // (all too near it: back up the touchline)
}
// A goal as the camera sees it, netted as the stadium camera's and the view from behind it are: the net's inside in
// shade, then its cords (a mesh of about 40 cm) over the roof running back from the bar, the back dropping to the
// ground two metres behind the line and the two sides; the stanchions; the posts and the bar in white.
const NET_ROOF = [1.1, 2.2], NET_DEEP = 2, CORD = 0.4;
// ball: where the ball is (world [x, y up, z]) when it is in this net: the cords round it pushed back, the net bellying
// out behind it and springing back (give: how far, metres)
function goal3(scr, c, g, ball = null, give = 0) {
  const gx = g ? PL : 0, d = g ? 1 : -1, z0 = PW / 2 - 3.66, z1 = PW / 2 + 3.66, at = (x, y, z) => [gx + d * x, y, z];
  const bend = (p) => { const r = Math.hypot(p[1] - ball[1], p[2] - ball[2]), k = Math.max(0, 1 - r / 1.3); return [p[0] + d * give * k * k, p[1], p[2]]; };
  const line3 = (scr_, c_, a, b, col) => { if (!ball || !give) return draw3(scr_, c_, a, b, col); let p = bend(a); for (let i = 1; i <= 6; i++) { const q = bend([a[0] + ((b[0] - a[0]) * i) / 6, a[1] + ((b[1] - a[1]) * i) / 6, a[2] + ((b[2] - a[2]) * i) / 6]); draw3(scr_, c_, p, q, col); p = q; } };
  const prof = [[0, 2.44], NET_ROOF, [NET_DEEP, 0]], len = prof.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - prof[i][0], p[1] - prof[i][1]), 0);
  const along = (u) => { let r = u * len; for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (r <= l || i === prof.length - 1) { const k = Math.min(1, r / l); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } r -= l; } return prof.at(-1); };
  const side = (z) => [at(0, 0, z), at(0, 2.44, z), at(...NET_ROOF, z), at(NET_DEEP, 0, z)];
  const dim = shadowFill(scr, 1);
  poly(scr, c, [at(0, 2.44, z0), at(0, 2.44, z1), at(...NET_ROOF, z1), at(...NET_ROOF, z0)], dim); poly(scr, c, [at(...NET_ROOF, z0), at(...NET_ROOF, z1), at(NET_DEEP, 0, z1), at(NET_DEEP, 0, z0)], dim);
  for (const z of [z0, z1]) poly(scr, c, side(z), dim);
  // the cords: across the roof and the back, and down them; on the sides, upright and level
  const nz = Math.round((z1 - z0) / CORD), nu = Math.round(len / CORD);
  for (let n = 0; n <= nz; n++) { const z = z0 + ((z1 - z0) * n) / nz; for (let i = 1; i < prof.length; i++) line3(scr, c, at(...prof[i - 1], z), at(...prof[i], z), M); }
  for (let n = 1; n <= nu; n++) { const [x, y] = along(n / nu); line3(scr, c, at(x, y, z0), at(x, y, z1), M); }
  for (const z of [z0, z1]) {
    for (let x = CORD; x < NET_DEEP; x += CORD) { const top = x <= NET_ROOF[0] ? 2.44 + (NET_ROOF[1] - 2.44) * (x / NET_ROOF[0]) : NET_ROOF[1] * (1 - (x - NET_ROOF[0]) / (NET_DEEP - NET_ROOF[0])); line3(scr, c, at(x, 0, z), at(x, top, z), H); }
    for (let y = CORD; y < 2.44; y += CORD) { const back = y <= NET_ROOF[1] ? NET_ROOF[0] + (NET_DEEP - NET_ROOF[0]) * (1 - y / NET_ROOF[1]) : NET_ROOF[0] * (2.44 - y) / (2.44 - NET_ROOF[1]); line3(scr, c, at(0, y, z), at(back, y, z), H); }
    line3(scr, c, at(...NET_ROOF, z), at(NET_DEEP, 0, z), S); line3(scr, c, at(0, 2.44, z), at(...NET_ROOF, z), S); // (the stanchions)
  }
  line3(scr, c, at(NET_DEEP, 0, z0), at(NET_DEEP, 0, z1), S);
  for (const z of [z0, z1]) line3(scr, c, at(0, 0, z), at(0, 2.44, z), W);
  line3(scr, c, at(0, 2.44, z0), at(0, 2.44, z1), W);
}
// a small player's verb as a pose for the athlete (n: who, so no two run in step)
const HL_RUN = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `r${n}`);
// (the slide tackle: down on one hip, the leading leg out along the grass)
// (from reference: down low on the hip and side, the lead leg straight along the grass at the ball, the trailing one
// folded under; a hand down behind to hold them up, the other arm up for balance, the head up)
// (the throw-in, from reference: the ball taken back behind the head, the back arched, the weight on the back foot;
// then whipped over from the waist, the arms following through down, the trailing toe dragged on the line)
F.throwBack = pose('-2,-19 -2,-16 0,-9 -2,-17 -4,-20 -1,-17 -3,-20 2,-5 3,0 -2,-5 -3,0');
F.throwOver = pose('5,-16 4,-13 0,-9 6,-12 9,-9 6,-11 9,-8 3,-5 4,0 -3,-5 -6,-1');
// (VG-1 the first touch by the ball's height: on the thigh, the knee lifted to it level, the arms out for balance; on the
// chest, leant back with the chest pushed out to cushion it, the arms wide)
F.thighTrap = pose('0,-19 0,-16 0,-9 -3,-13 -5,-11 3,-13 5,-12 4,-9 4,-5 -1,-5 -1,0');
F.chestTrap = pose('-2,-19 -1,-16 0,-9 -4,-14 -7,-13 2,-14 5,-14 1,-5 1,0 -1,-5 -2,0');
F.tackle = pose('-7,-6 -5,-5 0,-3 -5,-3 -6,0 -3,-7 -1,-9 3,-4 1,0 5,-1 10,-1');
// (one frame rate for everything, AN-40: the stride's drawings mixed one into the next every frame of 24, and the stand
// swung through the poses between, never flipped)
const HL_FLOW = (rate) => flow(HL_RUN, rate), STAND_SWING = (q) => swing('stand', 'ready2', 2)(q);
export const verbPose = (key, sec, n) => (key === 'run1' || key === 'run2' ? HL_FLOW(15)(sec + (n * 3.4) / 15) : key === 'stand' ? STAND_SWING(sec + n * 0.3)
  : F[{ kick: 'strike', jump: 'leap', slide: 'tackle', stumble: 'land', lunge: 'tap', poke: 'tap', low: 'crouch', dive: 'dive', point: 'whistle', up: 'fists', set: 'ready', trap: 'step1' }[key]] || F.stand);
// opt (BC-31, the cameras on the live game): cam, a camera of its own in place of the highlight's; poses, a Map of
// player (team × 11 + i) to { pose, x, z, heading, up } where a close-up has him doing something of his own; ref, the
// referee's { x, z, pose, heading } (false: none); ball, where the ball is ([x, y, z] metres); extra(c), drawn last
function fieldCam(scr, b, k, sec, sd, ctx, shot, opt = {}) {
  shotNote(scr, 'field');
  const bp = b.ball ? ballAt(b, k, ctx) : [50, 0.5, 0], g = shot?.line ?? (b.e?.s0 ? (GL.attacksRight(b.e.s0.team, b.ph) ? 100 : 0) : b.ball && b.ball[2] < b.ball[0] ? 0 : 100);
  // (CC-4 the camera aimed where the ball has been over the last moment, not this frame: it follows, never jerks)
  const lag = b.ball ? [0.1, 0.2, 0.3, 0.4].map((d) => ballAt(b, Math.max(0, k - d / Math.max(0.5, b.dur || 1)), ctx)).reduce((a2, q) => [a2[0] + q[0] / 5, a2[1] + q[1] / 5, 0], [bp[0] / 5, bp[1] / 5, 0]) : bp;
  const c = opt.cam || fieldCamera(lag, (shot?.e?.c0 ?? b.clock?.[0] ?? 0) + (opt.alt || 0), g, opt.angle || 0);
  ground(scr, c, pitchTone, standsTone(sd, sec, b.hype, b.cheer));
  const behind = (gg) => (gg ? c.at[0] > PL : c.at[0] < 0), list = cast(scr, c);
  // (a goal going in: the net gives behind the ball, most as it hits, springing back)
  const inNet = b.net && Math.abs(bp[0] - g) < 4 && (g ? bp[0] > 100 : bp[0] < 0), give = inNet ? 0.7 * (0.6 + 0.4 * Math.cos(Math.min(1, k * 1.3) * Math.PI * 3)) * (b.kind === 'goalreact' ? Math.max(0.2, 1 - k) : 1) : 0;
  for (const gg of [0, 100]) if (!behind(gg)) goal3(scr, c, gg, inNet && gg === g ? [bp[0] * 1.05, Math.max(0.11, bp[2] * 0.4), bp[1] * PW] : null, gg === g ? give : 0);
  const bw = [bp[0] * 1.05, bp[1] * PW], seenAt = []; // (A-2 who is in the picture, for the review: noted, never hidden)
  for (const pl of ctx?.key ? players(b, k, sec, bp, ctx) : []) {
    const ov = opt.poses?.get(pl.team * 11 + pl.i);
    if (ov) { const x = ov.x ?? pl.x * 1.05, z = ov.z ?? pl.y * PW, s = onScreen(c, [x, 0, z]); if (s) seenAt.push(onScreen(c, [x, 1, z])); if (s) list.add(s[2], () => stood(scr, c, x, z, ov.heading || [pl.dir, 0], UNIT, ov.pose, lookOf(sd, pl.team, pl.i), { lookAt: ov.lookAt || bw, animal: playerOf(sd, pl.team, pl.i).animal, pat: pl.i ? sd.pat[pl.team] : null, accent: sd.accent[pl.team], up: ov.up || 0 })); continue; }
    const x = pl.x * 1.05, z = pl.y * PW, look = lookOf(sd, pl.team, pl.i), heading = pl.key === 'dive' ? [0, Math.sign(bw[1] - z) || 1] : pl.go || (pl.key === 'stand' ? [bw[0] - x, bw[1] - z] : [pl.dir, 0]);
    // (FT-7 a kick by how far it goes: a short pass a side-foot touch, a long ball the whole strike)
    // (VG-1 taking a ball that is off the grass: by its height, from the foot to the thigh, the chest and the head)
    const bh = bp[2] * 0.44 + 0.12, recv = pl.i !== 0 && pl.key !== 'kick' && pl.key !== 'dive' && pl.key !== 'jump' && bh > 0.28 && Math.hypot(x - bw[0], z - bw[1]) < 1.6;
    const rp = recv ? (bh < 0.65 ? mix(F.step1, F.thighTrap, clamp((bh - 0.28) / 0.37, 0, 1)) : bh < 1.15 ? mix(F.thighTrap, F.chestTrap, (bh - 0.65) / 0.5) : mix(F.chestTrap, F.head, clamp((bh - 1.15) / 0.45, 0, 1))) : null;
    // (the throw-in: back behind the head, then whipped over and through, over the first third of the beat)
    const tp = b.kind === 'throwin' && pl.key === 'up' ? (k < 0.12 ? F.throwBack : mix(F.throwBack, F.throwOver, clamp((k - 0.12) / 0.14, 0, 1))) : null;
    const kd = pl.key === 'kick' && b.ball ? Math.hypot((b.ball[2] - b.ball[0]) * 1.05, ((b.ball[3] ?? b.ball[1]) - b.ball[1]) * PW) : 30, kp = pl.key === 'kick' ? mix(F.tap, F.strike, clamp((kd - 12) / 22, 0, 1)) : null;
    const s = onScreen(c, [x, 0, z]); if (s) seenAt.push(onScreen(c, [x, 1, z])); if (s) list.add(s[2], () => stood(scr, c, x, z, heading, UNIT, tp || rp || kp || ((pl.key === 'run1' || pl.key === 'run2') && pl.ph != null ? runPoseM(pl.ms, pl.ph, { um: UM_FIELD }) : verbPose(pl.i === 0 && pl.key === 'stand' ? 'set' : pl.key, sec, pl.team * 11 + pl.i)), look, { lookAt: bw, animal: playerOf(sd, pl.team, pl.i).animal, pat: pl.i ? sd.pat[pl.team] : null, accent: sd.accent[pl.team], up: pl.key === 'jump' ? 0.5 : 0 }));
  }
  if (opt.ref) { const r = opt.ref, s = onScreen(c, [r.x, 0, r.z]); if (s) list.add(s[2], () => stood(scr, c, r.x, r.z, r.heading, UNIT, r.pose, REF, { animal: sd.ref, lookAt: r.lookAt })); }
  else if (opt.ref !== false && !opt.cam) { const x = bw[0] + (b.ball && b.ball[2] > b.ball[0] ? -7 : 7), z = clamp(bp[1] + 0.18, 0.05, 0.95) * PW, s = onScreen(c, [x, 0, z]); // (the referee, as on the stadium camera)
    if (s) list.add(s[2], () => stood(scr, c, x, z, [bw[0] - x, bw[1] - z], UNIT, b.ref === 'whistle' || b.ref === 'point' ? F.whistle : HL_FLOW(13)(sec), REF, { animal: sd.ref })); }
  edges(scr, c, list, bw, sec, sd);
  officials(scr, c, list, b, k, sec, ctx, !!opt.ref || opt.ref === false, opt.liner);
  const bl = opt.ball || [bw[0], bp[2] * 0.44 + 0.12, bw[1]]; if (bl !== 'none') list.ball(bl, 0.17, (x, y, r) => ball(scr, x, y, r)); list.flush();
  for (const gg of [0, 100]) if (behind(gg)) goal3(scr, c, gg);
  if (opt.extra) opt.extra(c);
  if (scr.notes) { for (const q of seenAt) if (q && q[0] >= 0 && q[0] < SW && q[1] >= 0 && q[1] < SH) seen(scr, 'actor', q[0], q[1]); const q = onScreen(c, bl === 'none' ? [bw[0], 0.2, bw[1]] : bl); if (q && q[0] >= 0 && q[0] < SW && q[1] >= 0 && q[1] < SH) seen(scr, 'ball', q[0], q[1]); }
}
// ---------- BC-31 the close-ups: cameras on the live game ----------
// A close-up is not a picture of its own: it is another camera on the game that is going on, at the same moment, with
// everyone where the game has them (motion(), carried through the cut). The camera stands on the main stand's side, as
// the stadium camera does (the same left and right), at head height, on a long lens framed on whoever the shot is of;
// what they do in it (the referee's card, the taker over the ball, the shooter's hands on his head, the scorer's knee
// slide) is put on that player where he is, and the rest go on as the game has them.
const LIVE_CLOSE = new Set(['restart', 'booking', 'whistled', 'flagged', 'gutted', 'head', 'squat', 'punt', 'corner', 'punch', 'sub', ...GL.CELEBRATIONS]);
export const isLiveClose = (b) => !!b.live && b.scene === 'close' && LIVE_CLOSE.has(b.close);
// a camera framed on world points pts ([x, z] metres): from the main stand's side (dz toward it), at head height, the
// lens long enough that they fill the picture (wide: how many metres across at the least)
function frameOn(pts, o = {}) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  // (from well back, 24 metres and more, as a broadcast's long lens is: whoever passes nearer the camera is bigger, not a
  // wall across the glass; and never from behind a goal line, the net between)
  const span = Math.max(0, ...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cz))) * 2, hw = Math.max(o.wide ?? 1.7, span * 0.62 + 1.1), d = o.dist ?? 26 + span * 1.2, h = o.h ?? 4;
  // (o.others: everyone else on the pitch, [x, z]: of the camera spots along the stand's front, the one with the fewest
  // of them nearer the lens across the middle of the picture, as an operator moves to see past a man in the way;
  // nearest the one asked for)
  const spot = (sd) => [clamp(cx + sd * d * 0.25, 4, PL - 4), h, cz + d], look = [cx, o.lookY ?? 1.2, cz], want = o.side ?? 0; // (aimed a little over their middle: the score and the call are along the top)
  const inWay = (at) => { const ld = Math.hypot(look[0] - at[0], look[2] - at[2]), ux = (look[0] - at[0]) / ld, uz = (look[2] - at[2]) / ld; let n = 0;
    for (const q of o.others || []) { const vx = q[0] - at[0], vz = q[1] - at[2], along = vx * ux + vz * uz, off = Math.abs(vx * uz - vz * ux); if (along > 2 && along < ld - 2.5 && off < hw * (along / ld) * 0.9 + 0.5) n++; } return n; };
  let best = spot(want), bn = inWay(best);
  for (const sd of [want - 0.7, want + 0.7, want - 1.4, want + 1.4, want - 2.2, want + 2.2]) { if (!bn) break; const a = spot(sd), n = inWay(a); if (n < bn) { best = a; bn = n; } }
  return camera(best, look, 2 * Math.atan(hw / Math.hypot(best[0] - look[0], best[2] - look[2])));
}
// from behind a man at (x, z) looking at a point on the pitch (the box from the corner flag, the goal from a free kick)
function behindOf(x, z, tx, tz, back = 6, h = 2, fov = 0.62) { const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz) || 1; return camera([x - (dx / l) * back, h, z - (dz / l) * back], [tx, 1, tz], fov); }
const posed = (keys, s) => keyed(keys, s);
function liveClose(scr, b, k, sec, sd, ctx) {
  shotNote(scr, `close:${GL.CELEBRATIONS.includes(b.close) ? 'celebrate' : ['head', 'squat', 'gutted'].includes(b.close) ? 'gutted' : b.close}`);
  const mv = ctx.mo.at(ctx.i, k, sec), s = k * b.dur, D = Math.max(0.5, b.dur), poses = new Map(), id = (team, i) => team * 11 + i;
  const W3 = (team, i) => { const p = mv.ps.find((q) => q.team === team && q.i === i); return p ? [p.x * 1.05, p.y * PW] : [mv.ball[0] * 1.05, mv.ball[1] * PW]; };
  const bw = [mv.ball[0] * 1.05, mv.ball[1] * PW], fwdOf = (team) => (GL.attacksRight(team, b.ph) ? 1 : -1), drift = Math.sin(sec * 0.4) * 0.3;
  let cam = null, ref = false, ballAt3 = null, extra = null, liner = null;
  const others = (pts) => mv.ps.map((q) => [q.x * 1.05, q.y * PW]).filter((q) => !pts.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4));
  const framed = (pts, o = {}) => frameOn(pts, { ...o, others: others(pts) });
  const put = (team, i, pose, o = {}) => { const [x, z] = W3(team, i); poses.set(id(team, i), { pose, x: o.x ?? x, z: o.z ?? z, heading: o.heading, up: o.up, lookAt: o.lookAt }); return [o.x ?? x, o.z ?? z]; };
  if (b.close === 'restart') {
    const f = fwdOf(b.team), who = b.who ?? 0, [x, z] = W3(b.team, who);
    if (b.set === 'goalkick') {
      put(b.team, who, posed([[0, 'hold'], [0.32 * D, 'squat'], [0.55 * D, 'squat'], [0.72 * D, 'stand'], [0.85 * D, 'step1']], s), { heading: [f, 0] });
      ballAt3 = k < 0.42 ? [x + f * 0.32, 0.95 - Math.min(1, k / 0.42) * 0.3, z] : [bw[0], 0.12, bw[1]];
      cam = framed([[x, z], [bw[0], bw[1]]], { side: -f, wide: 2.2 });
    } else if (b.set === 'throw') {
      const up = k < 0.95; put(b.team, who, posed([[0, 'stand'], [0.25 * D, 'throwUp'], [0.8 * D, 'throwUp'], [0.95 * D, 'throwOut']], s), { heading: [0, z < PW / 2 ? 1 : -1] });
      ballAt3 = up && k > 0.2 ? [x, 2.25, z] : up ? [x, 1.2, z] : [x + f * 2, 2.4, z + (z < PW / 2 ? 3 : -3)];
      cam = framed([[x, z]], { wide: 2.4, side: f });
    } else if (b.set === 'wall') { // from behind the taker, the wall and the goalkeeper beyond him
      const gx = fwdOf(b.team) > 0 ? PL : 0; put(b.team, who, posed([[0, 'stand'], [0.4 * D, 'ready2'], [0.75 * D, 'stand']], s), { heading: [gx - x, PW / 2 - z] });
      cam = behindOf(bw[0], bw[1], gx, PW / 2, 5.5, 1.8, 0.55);
    } else { put(b.team, who, posed([[0, 'stand'], [0.4 * D, 'ready2'], [0.75 * D, 'stand']], s), { heading: [f, 0] }); cam = framed([[x, z], bw], { wide: 2, side: -f }); }
  } else if (b.close === 'booking' || b.close === 'whistled') {
    const [ox, oz] = W3(b.team, b.who ?? 4), on = b.onTeam != null ? W3(b.onTeam, b.on ?? 9) : [ox + 1.5, oz], side = ox < PL / 2 ? 1 : -1, rx = ox + side * 1.9, rz = oz + 0.5;
    if (b.close === 'booking') put(b.team, b.who ?? 4, F[b.card === 'yellow' ? 'head' : 'wide'], { heading: [rx - ox, rz - oz], lookAt: [rx, rz] });
    else { put(b.team, b.who ?? 4, F.wide, { heading: [rx - ox, rz - oz], lookAt: [rx, rz] }); if (b.onTeam != null) put(b.onTeam, b.on ?? 9, F.sprawl, { heading: [-side, 0] }); }
    ref = { x: rx, z: rz, heading: [ox - rx, oz - rz], pose: posed([[0, 'stand'], [0.18 * D, b.close === 'booking' ? 'cardUp' : 'whistle']], s), lookAt: [ox, oz] };
    if (b.close === 'booking' && k > 0.16) extra = (c) => { const p = onScreen(c, [rx - side * 0.12, 2.2, rz + 0.1]), q = onScreen(c, [rx - side * 0.12, 2.42, rz + 0.1]); if (!p || !q) return; const h = Math.max(3, Math.round(p[1] - q[1])), w = Math.max(2, Math.round(h * 0.7)), x0 = Math.round(p[0] - w / 2), y0 = Math.round(q[1]), red = b.card !== 'yellow';
      scr.rect(x0 - 1, y0 - 1, w + 2, h + 2, K); scr.rect(x0, y0, w, h, red ? M : W); if (red && w > 2) scr.rect(x0 + 1, y0 + 1, w - 2, h - 2, S); };
    cam = framed([[ox, oz], [rx, rz], ...(b.close === 'whistled' ? [on] : [])], { side: -side * 0.6 });
  } else if (b.close === 'flagged') { // the assistant on the far touchline, square on, his flag up
    const [px] = W3(b.team, b.who ?? 9), ax = clamp(px, 2, PL - 2), lz = -1.2;
    liner = { x: ax, z: lz, pose: posed([[0, 'stand'], [0.18 * D, 'cardUp']], s) };
    extra = (c) => { const me = onScreen(c, [ax, 1, lz]); if (me) seen(scr, 'actor', me[0], me[1], { official: true }); const p = onScreen(c, [ax + 0.15, 2.05, lz]), q = onScreen(c, [ax + 0.15, 2.35, lz]); if (!p || !q || k <= 0.15) return; const h = Math.max(3, Math.round(p[1] - q[1])), w = Math.round(h * 1.1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) scr.set(Math.round(q[0]) + x, Math.round(q[1]) + y, (Math.floor((x * 3) / w) + Math.floor((y * 2) / h)) % 2 ? K : W); scr.rect(Math.round(q[0]), Math.round(q[1]), 1, h + 3, H); };
    cam = camera([ax + drift, 2.1, 24], [ax, 1.45, lz], 2 * Math.atan(2.6 / 25));
  } else if (b.close === 'gutted') { // a goal against: the goalkeeper sat in his goal slapping the grass, a defender off, hands on head
    const [kx, kz] = W3(b.team, 0), [dx, dz] = W3(b.team, 3); put(b.team, 0, posed([[0, swing('sat', 'satSlap', 2.5)]], s), { heading: [kx < PL / 2 ? 1 : -1, 0] });
    put(b.team, 3, F.head, { heading: [kx < PL / 2 ? 1 : -1, 0.3] });
    cam = framed([[kx, kz], [dx, dz]].filter((p, n) => !n || Math.hypot(p[0] - kx, p[1] - kz) < 12), { side: kx < PL / 2 ? 2.4 : -2.4, h: 2.5 });
  } else if (b.close === 'head' || b.close === 'squat') { // a miss: the shooter pulls up, hands on his head, crouches, looks up
    const who = b.who ?? 9, [x, z] = W3(b.team, who), f = fwdOf(b.team);
    put(b.team, who, posed([[0, 'brake'], [0.25, 'head'], [Math.min(2, D * 0.55), 'head'], [Math.min(2.4, D * 0.68), 'squat'], [Math.min(3.2, D * 0.88), 'squat'], [Math.min(3.5, D * 0.97), 'lookUp']], s), { heading: [s > D * 0.6 ? -f : f, 0.4] });
    cam = framed([[x, z]], { side: -f * 0.9 });
  } else if (GL.CELEBRATIONS.includes(b.close)) { // the scorer, where his run has taken him, into his celebration
    const who = b.who ?? 9, [x, z] = W3(b.team, who), f = fwdOf(b.team);
    const end = { slide: [[0.9, 'drop'], [1.05, 'kneel'], [1.35, 'slideBack'], [1.9, swing('roar2', 'roar1', 4)]], naruto: [[D - 1.3, 'stand'], [D - 1.1, 'wide']], flag: [[1.6, swing('duckPump', 'duck', 4)]], shush: [[1.2, 'brake'], [1.4, 'shush']], knee: [[0.9, 'drop'], [1.15, 'kneel'], [1.5, 'kneelSky']] }[b.close] || [[0.8, 'crouchUp'], [0.92, 'leap'], [1.4, 'leap'], [1.5, 'land'], [1.7, 'wide']];
    if (s >= end[0][0]) { const lift = b.close === 'fists' && s > 0.92 && s < 1.45 ? Math.sin(((s - 0.92) / 0.53) * Math.PI) * 0.55 : 0; put(b.team, who, posed(end, s), { heading: s > end.at(-1)[0] ? [0, 1] : [-f, 0.4], up: lift }); }
    const mates = mv.ps.filter((q) => q.team === b.team && q.i !== who && Math.hypot(q.x * 1.05 - x, q.y * PW - z) < 7).slice(0, 2).map((q) => [q.x * 1.05, q.y * PW]);
    cam = framed([[x, z], ...mates], { side: f * 0.5, wide: 2.1, lookY: 1.1, h: 3 });
    const bk = (s - (end.at(-1)[0] - 0.1)) / 0.5; if (bk > 0 && bk < 1) extra = (c) => { const p = onScreen(c, [x, 1.4, z]); if (p) burst(scr, p[0], p[1], bk); };
  } else if (b.close === 'punt') { // the goalkeeper's punt, ball in his hands
    const [x, z] = W3(b.team, 0), f = fwdOf(b.team);
    put(b.team, 0, posed([[0, 'hold'], [0.15 * D, 'step1'], [0.3 * D, 'step2'], [0.45 * D, 'drop2'], [0.55 * D, 'strike'], [0.68 * D, 'follow']], s), { heading: [f, 0] });
    ballAt3 = k < 0.45 ? [x + f * 0.35, 1.05, z] : k < 0.55 ? [x + f * 0.5, 1.05 - ((k - 0.45) / 0.1) * 0.8, z] : [x + f * (0.6 + (k - 0.55) * D * 22), 0.3 + (k - 0.55) * D * 14, z];
    cam = framed([[x, z]], { side: -f * 0.6, wide: 2.2 });
  } else if (b.close === 'corner') { // from behind the taker at the flag: his run-up and the kick, the box beyond
    const gx = mv.ball[0] > 50 ? PL : 0, box = [gx + (gx ? -11 : 11), PW / 2], hit = D * 0.7, start = hit * 0.4, dx = box[0] - bw[0], dz = box[1] - bw[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
    const run = clamp((s - start) / (hit - start), 0, 1), back = 3.4 * (1 - run) + 0.35;
    put(b.team, b.who ?? 7, s > hit + 0.3 ? F.follow : s > hit + 0.08 ? F.through : s > hit - 0.05 ? F.contact : s > start ? verbPose('run1', sec, 7) : F.stand, { x: bw[0] - ux * back, z: bw[1] - uz * back, heading: [ux, uz] });
    ballAt3 = s < hit ? [bw[0], 0.12, bw[1]] : [bw[0] + ux * (s - hit) * 22, 0.12 + (s - hit) * 7, bw[1] + uz * (s - hit) * 22];
    cam = behindOf(bw[0], bw[1], box[0], box[1], 7.5, 2.1, 0.75);
  } else if (b.close === 'punch') { // the goalkeeper up through them, punching it clear
    const [x, z] = W3(b.team, 0), f = fwdOf(b.team), lift = Math.max(0, Math.sin(clamp((k - 0.3) / 0.6, 0, 1) * Math.PI)) * 0.6;
    put(b.team, 0, posed([[0, 'ready'], [0.25 * D, 'crouchUp'], [0.4 * D, 'leap'], [0.8 * D, 'leap'], [0.95 * D, 'land']], s), { heading: [f, 0], up: lift });
    ballAt3 = k < 0.55 ? [x - f * (0.55 - k) * 8, 2.6, z] : [x + f * (k - 0.55) * 20, 2.6 + (k - 0.55) * 6, z];
    cam = framed([[x, z]], { side: f * 2.4, wide: 2.6, lookY: 1.4, h: 2.5 }); // (from out in front of the goal, not along its side netting)
  } else if (b.close === 'sub') { // the fourth official at halfway, the board up; the numbers off and on
    const x = PL / 2, z = PW + 1.6, g0 = b.subs?.[0]; cam = camera([x - 3 + drift, 1.7, z + 9], [x, 1.5, z], 2 * Math.atan(2 / 9));
    extra = (c) => { const p = onScreen(c, [x - 0.4, 2.0, z]), q = onScreen(c, [x + 0.4, 2.5, z]); if (!p || !q) return; const x0 = Math.round(Math.min(p[0], q[0])), y0 = Math.round(q[1]), w = Math.round(Math.abs(q[0] - p[0])), h = Math.round(p[1] - q[1]);
      scr.rect(x0 - 1, y0 - 1, w + 2, h + 2, K); scr.rect(x0, y0, w, h, S); const num = (i) => String(sd.c[b.team].squad[i]?.num ?? i);
      if (g0) { scr.text(num(g0.off), x0 + 2, y0 + 1, W); scr.text(num(g0.on), x0 + 2, y0 + Math.max(7, Math.round(h / 2)), H); } };
    ref = { x, z, heading: [0, -1], pose: F.cardUp, lookAt: [x, PW / 2] };
  }
  if (!cam) cam = framed([bw]);
  fieldCam(scr, { ...b, ref: 'run' }, k, sec, sd, ctx, null, { cam, poses, ref, ball: ballAt3 || undefined, extra, liner });
}
// a camera close on a faceoff as it happens (closeAt on the play: G4), the two of them low, the grass and the crowd
function duelClose(scr, b, k, sec, sd, ctx) {
  shotNote(scr, 'close:duel');
  const mv = ctx.mo.at(ctx.i, k, sec), s0 = b.e.s0, pts = mv.ps.filter((q) => (q.team === s0.team && q.i === s0.who) || (q.team !== s0.team && q.i === s0.mk)).map((q) => [q.x * 1.05, q.y * PW]);
  if (!pts.length) pts.push([mv.ball[0] * 1.05, mv.ball[1] * PW]);
  fieldCam(scr, b, k, sec, sd, ctx, null, { cam: frameOn(pts, { others: mv.ps.map((q) => [q.x * 1.05, q.y * PW]).filter((q) => !pts.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4)), wide: 2.6, h: 1.8, lookY: 0.7, side: Math.round(b.t * 10) % 2 ? 0.5 : -0.5 }), ref: false });
}

// ED-1 half time's cutaways: the whistle on the stadium camera, then the fans at each end, the players into the tunnel
export const HT_BANK = ['whistle', 'home', 'tunnel', 'away'];
// an end's fans: from on the pitch by the penalty spot, looking up past the goal into the stand behind it (the
// photographers and stewards along its front), easing slowly along it
function endStand(scr, b, sec, sd, end, u) {
  shotNote(scr, 'endStand');
  // (A-9 framed on the fans: the stand fills the top two thirds, the goal's crossbar and the photographers along the
  // bottom, a longer lens than the stadium's)
  const gx = end ? PL : 0, out = end ? 1 : -1, z = PW / 2 + (u - 0.5) * 6, c = camera([gx - out * 12, 1.6, z], [gx + out * 30, 9.5, z + 6], 0.6);
  ground(scr, c, pitchTone, standsTone(sd, sec, Math.max(0.35, b.hype ?? 0), end === 1 ? 1 : 0));
  const list = cast(scr, c); edges(scr, c, list, [gx, PW / 2], sec, sd); list.flush(); goal3(scr, c, gx);
  seen(scr, 'crowd', 80, 30); // (the shot's target: the end's fans)
}
// ST-6 the edges of the pitch, alive: photographers knelt in a row behind each goal line, their lenses swinging after the
// ball (a quick one or a slow one); ball kids stood along the touchlines, shifting their weight, watching it; stewards
// along the front of the stands, hi-vis, their backs to the play, facing the crowd. Where each one is and who they are
// from the ground's seed (HOUSE), the same all match.
const EDGE_ANIMALS = ['owl', 'hog', 'fox', 'yak', 'emu', 'cod', 'bat', 'ant'];
// EX-1 the officials, moving with the play: the referee on the diagonal, about twelve metres off the ball and a beat
// behind it (where the ball was a moment ago, weighted to the past), running when the play moves and stood watching it
// when it settles; an assistant on each touchline, each keeping level with the ball in their own half. Black kit,
// eyes on the ball.
const OFFICIAL = { skin: H, sleeve: K, suit: K, thigh: K, legs: K, shoes: K };
function officials(scr, c, list, b, k, sec, ctx, noRef = false, liner = null) {
  if (!b.ball) return;
  const per = Math.max(0.5, b.dur || 2), ballW = (kk) => { const p = ballAt(b, clamp(kk, 0, 1), ctx); return [p[0] * 1.05, p[1] * PW]; };
  // (where the referee is at kk: the diagonal spot off the ball, from where the ball was over the last second)
  const refAt = (kk) => { let x = 0, z = 0, w = 0; for (let i = 0; i < 6; i++) { const q = ballW(kk - (i * 0.2) / per), wt = 1 + i * 0.4; x += q[0] * wt; z += q[1] * wt; w += wt; } x /= w; z /= w; return [clamp(x - 9 * Math.sign(x - PL / 2 || 1), 4, PL - 4), clamp(z + (z < PW / 2 ? 11 : -11), 3, PW - 3)]; };
  const r0 = refAt(k), r1 = refAt(k - 0.1 / per), v = Math.hypot(r0[0] - r1[0], r0[1] - r1[1]) / 0.1, bw = ballW(k);
  const put = (x, z, heading, P, n) => { if (Math.hypot(x - c.at[0], z - c.at[2]) < 10) return; const s = onScreen(c, [x, 0, z]); if (s) list.add(s[2], () => stood(scr, c, x, z, heading, UNIT, P, OFFICIAL, { animal: n ? 'owl' : 'hog', lookAt: bw })); };
  if (!noRef) put(r0[0], r0[1], v > 1.5 ? [r0[0] - r1[0], r0[1] - r1[1]] : [bw[0] - r0[0], bw[1] - r0[1]], v > 1.5 ? verbPose('run1', sec * Math.min(1.4, v / 4), 31) : F.stand, 0);
  for (const [side, z] of [[1, -1.2], [0, PW + 1.2]]) { // (the assistants: one each half, along a touchline)
    const ax = (kk) => clamp(ballW(kk)[0], side ? PL / 2 : 2, side ? PL - 2 : PL / 2), a0 = ax(k), av = Math.abs(a0 - ax(k - 0.1 / per)) / 0.1;
    if (liner && liner.z === z) { put(liner.x, z, [0, 1], liner.pose, 1 + side); continue; } // (BC-31 the one with his flag up, held there)
    put(a0, z, av > 1.2 ? [Math.sign(a0 - ax(k - 0.1 / per)) || 1, 0] : [bw[0] - a0, bw[1] - z], av > 1.2 ? verbPose('run1', sec, 40 + side) : F.stand, 1 + side); }
}
const PRESS = { skin: H, sleeve: K, suit: S, thigh: K, legs: K, shoes: K }, KIDS = { skin: H, sleeve: M, suit: M, thigh: K, legs: H, shoes: K }, VIS = { skin: H, sleeve: W, suit: W, thigh: K, legs: K, shoes: K };
function edges(scr, c, list, bw, sec, sd) {
  const seed = Math.round(HOUSE.seed * 10) + 7, who = (n) => EDGE_ANIMALS[Math.floor(hash(seed + n * 13) * EDGE_ANIMALS.length)];
  // (none right under the lens to block it)
  const put = (x, z, heading, P, look, n, u = UNIT) => { if (Math.hypot(x - c.at[0], z - c.at[2]) < 10) return; const s = onScreen(c, [x, 0, z]); if (s) list.add(s[2], () => stood(scr, c, x, z, heading, u, P, look, { animal: who(n) })); };
  for (const g of [0, 1]) for (let i = 0; i < 7; i++) { // (the photographers, either side of the goal, none in front of it)
    const n = g * 20 + i, zz = PW / 2 + (i < 3 ? -1 : 1) * (6.5 + (i % 4) * 3.4 + hash(seed + n) * 1.6), x = g ? PL + 3.2 + hash(seed + n * 3) * 0.8 : -3.2 - hash(seed + n * 3) * 0.8;
    const lag = 0.6 + hash(seed + n * 5) * 0.8, aim = [bw[0] + Math.sin(sec * lag + n) * 3 - x, bw[1] - zz]; // (each following it at their own speed)
    put(x, zz, aim, F.crouch, PRESS, n); }
  for (const [x, z] of [[18, -2.2], [PL / 2 + 8, -2.2], [PL - 18, -2.2], [26, PW + 2.2], [PL - 26, PW + 2.2]]) { const n = Math.round(x * 3 + z); // (the ball kids)
    put(x, z, [bw[0] - x, bw[1] - z], Math.floor(sec * 0.7 + hash(seed + n) * 9) % 3 ? F.stand : F.ready2, KIDS, n, UNIT * 0.74); }
  for (let i = 0; i < 6; i++) { const x = 8 + i * (PL - 16) / 5 + (hash(seed + i * 7) - 0.5) * 6, z = i % 2 ? PW + SIDE - 1.6 : -SIDE + 1.6; // (the stewards, facing the stands)
    put(x, z, [0, i % 2 ? 1 : -1], F.stand, VIS, 40 + i); }
}
// everyone in their places for the kick-off (and the walk out to them from the tunnel)
const lineUp = (ph, kickTeam, L) => layout([50, 0.5], { team: kickTeam, who: (L?.[kickTeam] ?? GL.DEFAULT).fw.at(-1), mk: -1 }, ph, L).map(([x, y], n) => ({ team: n < 11 ? 0 : 1, i: n % 11, x, y, key: 'stand', dir: GL.attacksRight(n < 11 ? 0 : 1, ph) ? 1 : -1 }));

// ---------- the close-ups ----------
// A close-up is a tracking shot, as a broadcast's handheld camera runs with a scorer: the crowd, the boards and the mown
// stripes slide past behind as the camera travels (pan: how far it has gone, in pixels), and settle when it stops.
// The players are athletes drawn big in full kit (ui/athlete.js), animated a frame at a time (four-frame running cycles,
// keyframed moves between poses at twelve frames a second), in the manner of a football cartoon (Captain Tsubasa):
// speed lines streaming past behind a runner, an impact burst on the big moments, gloom lines and a bead of sweat
// over the gutted.
const BODY = 3.1, FEET = 115;
// speed lines: the background streams away behind a runner (v: how fast, pixels a second)
function speedLines(scr, s, v) {
  if (v <= 0) return;
  scr.tone(0, 12, SW, 42, 1, (x, y) => (x + y) % 2 === 0);
  for (let i = 0; i < 22; i++) {
    const r = hash(i * 17 + 3), y = 12 + Math.floor(r * 100), len = 14 + Math.floor(hash(i + 40) * 44), x = (((Math.floor(hash(i + 90) * 600 - s * v * 2.4)) % 220) + 220) % 220 - 40;
    scr.rect(x, y, len, 1, r < 0.5 ? W : H); if (r > 0.7) scr.rect(x + 4, y + 1, len - 8, 1, M);
  }
}
// an impact burst: rays out from a point, for the big moment
export function burst(scr, cx, cy, k) {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + hash(i) * 0.2, r0 = 12 + k * 14, r1 = r0 + 30 + hash(i + 9) * 40;
    scr.line(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0), Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1), i % 2 ? W : H);
  }
}
// gloom: dark lines hanging over a gutted player's head, and a bead of sweat
function gloom(scr, j, sec) {
  const [hx, hy] = j[HEAD];
  for (let i = -3; i <= 3; i++) { const x = hx + i * 3, top = hy - 24 + Math.round(hash(i + 20) * 5); for (let y = top; y < hy - 9; y += 1) if ((y + Math.floor(sec * 6)) % 4) { scr.set(x, y, K); scr.set(x + 1, y, i % 2 ? M : S); } }
  const sx = hx + 9, sy = hy - 6 + (Math.floor(sec * 2) % 2); scr.set(sx, sy - 1, W); scr.rect(sx - 1, sy, 3, 2, W); scr.set(sx, sy + 2, H); scr.set(sx + 1, sy + 1, H);
}
// one of a crowd out of focus: a soft blob, rounded on top, darker under (Kickball's too)
export function blob(scr, x, y, c) { scr.rect(x, y + 1, 4, 4, c); scr.rect(x + 1, y, 2, 1, c); scr.rect(x, y + 4, 4, 1, darker(c)); }
// (pan: how far the camera has panned, in pixels of the grass the players stand on, FEET: the ground under the players'
// feet moves with it exactly, as everything placed at x - pan does, so a foot on it stays on it; the boards and the stand
// behind, further off, move less, and the nearer grass more: PAR)
export const PAR = (y) => (0.8 + ((y - 55) / 65) * 0.7) / (0.8 + ((FEET - 55) / 65) * 0.7);
export function closeBack(scr, sec, hype, cheer, sd, pan = 0) {
  scr.fill(S); scr.groundPan = pan; pan /= 0.8 + ((FEET - 55) / 65) * 0.7; // (below: the grass at row y moves pan × (0.8 + …), 1 at the feet)
  // the crowd, out of focus behind the player (soft blobs of colour, the near end's club colours), up on the big
  // moments; the rows higher up the stand are deeper under the roof, darker
  const cp = pan * 0.45, c0 = Math.floor(cp / 5) - 2;
  for (let row = 0; row < 6; row++) for (let n = c0; n < c0 + 36; n++) {
    if (emptySeat(row, Math.floor(n / 4))) { blob(scr, Math.round(n * 5 + (row % 2) * 2 - cp), 13 + row * 6, S); continue; } // (ST-1 an empty seat)
    const r = hash(row * 997 + n * 31 + 900 + HOUSE.seed), x = Math.round(n * 5 + (row % 2) * 2 - cp), end = r < 0.5 ? 0 : 1, up = (cheer === end && r < 0.3 + hype * 0.5) || hype > 0.85 + r * 0.2;
    const y = 13 + row * 6 - (up && wave(sec, 6 + r * 4, r * 8) > 0 ? 1 : 0), tone = sd.tone[end];
    const c = r < 0.22 ? K : r < 0.4 ? M : r < 0.55 ? E : tone === 'light' ? (r > 0.8 ? W : H) : r > 0.8 ? E : K;
    blob(scr, x, y, c);
    if (r > 0.9) scr.rect(x + 1, y - 1, 2, 1, W);
  }
  scr.tone(0, 12, SW, 8, 2); scr.tone(0, 20, SW, 6, 1); scr.tone(0, 26, SW, 4, 1, (x, y) => (x + y) % 2 === 0); // (the roof's shadow down the stand)
  scr.rect(0, 43, SW, 3, K); scr.rect(0, 43, SW, 1, S);
  // the boards: each panel its own ground, a block of lettering and a mark, their top edge in the light
  const b0 = Math.floor(pan / 30) - 1;
  for (let n = b0; n < b0 + 7; n++) {
    const x = Math.round(n * 30 - pan), r = hash(n + 300), k = Math.floor(r * 4), bg = [W, K, H, M][k], ink = [S, E, K, W][k];
    scr.rect(x, 46, 29, 7, bg); scr.rect(x, 46, 29, 1, k === 1 ? S : darker(bg, -1)); scr.rect(x, 52, 29, 1, darker(bg));
    scr.rect(x + 3, 48, 17 + Math.round(r * 6), 3, ink); scr.rect(x + 3, 50, 17 + Math.round(r * 6), 1, darker(ink)); if (r > 0.7) scr.disc(x + 24, 49, 1, bg === W ? K : W);
    scr.rect(x + 29, 46, 1, 7, K);
  }
  scr.rect(0, 53, SW, 1, K); scr.rect(0, 54, SW, SH - 54, E);
  // the grass: mown in bands, light and dark turn about, nearer rows sliding faster (a floor seen at an angle); the
  // boards' shadow along the far edge of it
  for (let y = 54; y < SH; y++) { const par = 0.8 + ((y - 55) / 65) * 0.7, w = 14 + (y - 55) * 0.3, o = pan * par; for (let x = 0; x < SW; x++) { const band = ((Math.floor((x + o) / w) % 2) + 2) % 2, f = (x + o) / w - Math.floor((x + o) / w); scr.px[y * SW + x] = band ? (f < 0.08 && (x + y) % 2 ? E : M) : E; } }
  scr.tone(0, 54, SW, 2, 1); scr.tone(0, 56, SW, 2, 1, (x, y) => (x + y) % 2 === 0);
  for (let i = 0; i < 26; i++) { const r = hash(i * 13 + 5), y = 60 + Math.floor(r * 56), x = ((Math.floor(hash(i + 70) * 400 - pan * (0.8 + ((y - 55) / 65) * 0.7)) % 200) + 200) % 200 - 20; scr.set(x, y, H); scr.set(x + 1, y - 1, H); } // (blades catching the sun)
}
// a pose from the table, or as given; a run of frames by time; keyframes eased between, a frame at a time
// (a name the table does not have stands the player up rather than stopping the picture; tests/globall.mjs draws every close-up through)
const poseOf = (p, s) => (typeof p === 'string' ? F[p] || F.stand : typeof p === 'function' ? poseOf(p(s), s) : p);
export const cycle = (frames, rate) => (s) => frames[((Math.floor(s * rate) % frames.length) + frames.length) % frames.length];
// (a stride's eight frames at 15 a second, the sprint's at 18: low-frame, but every pose of the step is there)
export const RUN_FRAMES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `r${n}`), SPRINT_FRAMES = RUN_FRAMES.map((r) => r.replace('r', 'n'));
// AN-20, AN-21 the run by speed: v in pixels a second at the close-ups' scale (runcycle.js: about 41 a metre on the
// grass). Walk, jog, run and sprint are one cycle from reference (the step rate, the time a foot is down, the angles at
// touchdown, mid-stance and toe-off by the speed), turned over by the ground covered, so the foot that is down stays on
// its spot of ground while the body passes over it. gait(v) is a pose key like RUN (a function of the seconds into a
// shot); a run whose speed changes between keys (gait(85) to gait(60)) turns over by the ground it covers on the way
// (keyed(), gaitChain()); runAlong(xOf) runs at the speed the scene moves the runner, so it never skates.
const strideLen = (v) => cycleLen(Math.max(1, v));
export { strideLen };
export function gaitPose(v, dist, n = 0) { return runPose(Math.max(0, v), dist / strideLen(v) + n * 0.37); }
export const gait = (v, n = 0) => Object.assign((s) => gaitPose(v, v * s, n), { gaitV: v, gaitN: n });
// the phase of a run whose speed is v(t) (pixels a second, at a body k times the close-ups' size), from t0 at phase p0:
// the ground covered over each moment's stride length
const DT = 1 / 96;
function phaseAlong(vAt, t0, p0, t, k = 1) {
  let ph = p0; for (let q = t0; q < t - 1e-9; q += DT) { const h = Math.min(DT, t - q), v = Math.max(0, vAt(q + h / 2)) / k; ph += (v * h) / strideLen(v); }
  return ph;
}
// a run at the speed the scene moves the runner: xOf(t) where they are along the ground (pixels at the close-ups' scale;
// o.k the body's size against the close-ups', o.n their own offset in the stride, o.vOf(t) a speed of its own)
export function runAlong(xOf, o = {}) {
  const k = o.k ?? 1, vAt = o.vOf ?? ((t) => Math.abs(xOf(t + 0.01) - xOf(t - 0.01)) / 0.02); // (either way along the ground)
  // (the sport rig, sportbody.js: the gaits, walk, jog, run or sprint, by the speed on the picture (k times the body's
  // size, k times the pixels a metre), each foot held on its spot of the ground)
  if (RIG.on) return gaitRun(vAt, { pxm: PX_M * k, pxu: BODY * k, phi0: (o.n ?? 0) * 0.37, back: o.back });
  const at = runner(vAt, { k, p0: (o.n ?? 0) * 0.37, from: o.from ? poseOf(o.from, 0) : null }); // (each foot held on its spot of ground however the speed changes; o.from: the pose it sets off out of)
  return Object.assign(o.back ? (s) => armsBack(at(s), s) : at, { along: true });
}
// the keys round key i that are runs one after another (gait(v) keys), and the pose at s: the speed eased from one key's
// to the next, the stride turned over by the ground covered from the first of them
function gaitChain(keys, i, s) {
  const isG = (j) => keys[j] && typeof keys[j][1] === 'function' && keys[j][1].gaitV != null;
  let a = i; while (a > 0 && isG(a - 1)) a--;
  const vAt = (t) => { let j = a; while (isG(j + 1) && keys[j + 1][0] <= t) j++; const k0 = keys[j], k1 = keys[j + 1]; if (!isG(j + 1)) return k0[1].gaitV; const u = clamp((t - k0[0]) / (k1[0] - k0[0]), 0, 1); return k0[1].gaitV + (k1[1].gaitV - k0[1].gaitV) * u * u * (3 - 2 * u); };
  const g = keys[a][1], t0 = keys[a][0], p0 = (g.gaitV * t0) / strideLen(g.gaitV) + g.gaitN * 0.37;
  if (RIG.on) return gaitRun((t) => vAt(t0 + t), { pxm: PX_M, pxu: BODY, phi0: g.gaitN * 0.37 })(s - t0); // (the sport rig's gaits, from the first of them)
  return runner(vAt, { t0, p0 })(s);
}
export const BACKPEDAL = (s) => mix(F[`b${(Math.floor(s * 10) % 8) + 1}`], F[`b${((Math.floor(s * 10) + 1) % 8) + 1}`], (s * 10) % 1);
// (the pose a key names, or the pose itself)
const asPose = (p) => (typeof p === 'string' ? F[p] || F.stand : p);
// a swing between two poses at `rate` (a on the odd counts, b on the even, held a moment at each), eased through the
// poses between, in place of flipping from one drawing to the other
// (AN-0 never a flip between two drawings: each way across is eased, carries a touch past the pose it goes to and
// settles back (AN-6), and each beat of it goes its own distance (AN-7: 85 … 100%), so it never holds at either end)
// (AN-43 never faster than a body can make it: the beat no quicker than every joint can get across, at its speed limit)
export const swing = (b, a, rate0) => { const need = minBlend(asPose(b), asPose(a)) * 1.35, rate = need > 0 ? Math.min(rate0, 1 / need) : rate0; return (q) => {
  const c = q * rate, n = Math.floor(c / 2), x = ((c % 2) + 2) % 2, amp = 0.85 + 0.15 * hash(n * 7 + 3), lo = 0.08 * hash(n * 11 + 5);
  const go = (u) => { const v = Math.max(0, Math.min(1, u)); const e = v * v * (3 - 2 * v); return e + 0.14 * Math.sin(Math.PI * Math.min(1, v * 1.25)) * (v > 0.6 ? 1 : v / 0.6); };
  const w = x < 1 ? lo + (amp - lo) * go(x) : amp - (amp - lo) * go(x - 1) /* (AN-41 the whole beat moving: it turns at an instant, never held a few frames at the end) */, A = asPose(b), B = asPose(a), k = Math.max(-0.1, Math.min(1.1, w));
  return stepped(A, B, mix(A, B, k), Math.max(0, Math.min(1, k))); }; }; // (a foot that is somewhere else in the other pose is stepped there)
// a run of frames at `rate` a second, each mixed into the next (in place of cycle(), which steps from one to the next)
// (through the drawings on a curve, not from one to the next in straight lines: a straight mix turns every joint's path a
// corner at each drawing, and a joint drawn a pixel off on the grid in one drawing and back in the next shook frame to
// frame: AN-44 jitter. A cycle of drawings is a wave: each joint's path through them is taken apart into its waves once
// a cycle, twice, three times (fourier) and put back together without the fastest, the drawing-to-drawing shake (a stride
// has nothing that quick in it), so every joint goes round its cycle on a smooth path, slow in and out of its ends)
export const flow = (frames, rate) => { const n = frames.length, at = (k) => asPose(frames[((k % n) + n) % n]), P = frames.map(asPose);
  if (n < 6 || P.some((x) => x.rig || x.pair)) return (s) => { const f = s * rate, i = Math.floor(f); return mix(at(i), at(i + 1), f - i); };
  const Hn = Math.min(3, Math.floor((n - 1) / 2) - (n % 2 ? 0 : 1) + 1), C = P[0].map((_, j) => [0, 1].map((c) => { const out = []; for (let h = 0; h < Hn; h++) { let re = 0, im = 0; P.forEach((x, k) => { re += x[j][c] * Math.cos((2 * Math.PI * h * k) / n); im += x[j][c] * Math.sin((2 * Math.PI * h * k) / n); }); out.push([(re * (h ? 2 : 1)) / n, (im * (h ? 2 : 1)) / n]); } return out; }));
  return (s) => { const f = s * rate; return C.map((xy) => xy.map((hs) => hs.reduce((v, [re, im], h) => v + re * Math.cos((2 * Math.PI * h * f) / n) + im * Math.sin((2 * Math.PI * h * f) / n), 0))); }; };
// the arms-back sprint (the celebration, a cartoon's run): the same stride under it, the trunk leant right over and both
// arms held straight out behind, swinging a little with it
export function armsBack(p, s = 0) {
  const o = p.map((q) => q.slice()), hip = p[HIP], lean = 24 * (Math.PI / 180), rot = (q) => { const dx = q[0] - hip[0], dy = q[1] - hip[1]; return [hip[0] + dx * Math.cos(lean) - dy * Math.sin(lean), hip[1] + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
  o[HEAD] = rot(p[HEAD]); o[NECK] = rot(p[NECK]);
  for (const [e, h, ph] of [[3, 4, 0], [5, 6, Math.PI]]) { const a = (-80 + 4 * Math.sin(s * 14 + ph)) * (Math.PI / 180), n = o[NECK]; o[e] = [n[0] + 4 * Math.sin(a), n[1] + 4 * Math.cos(a)]; o[h] = [o[e][0] + 3.3 * Math.sin(a - 0.05), o[e][1] + 3.3 * Math.cos(a - 0.05)]; }
  return keep(p, o);
}
// a run's legs (and so its feet on the ground) under another move's head, trunk and arms, set on the run's hips
export function upper(run, pose) {
  const o = run.map((q) => q.slice()), dx = run[HIP][0] - pose[HIP][0], dy = run[HIP][1] - pose[HIP][1];
  for (const j of [HEAD, NECK, 3, 4, 5, 6]) o[j] = [pose[j][0] + dx, pose[j][1] + dy];
  return keep(run, o);
}
export const RUN = gait(72), SPRINT = (s) => armsBack(gaitPose(95, 95 * s), s), HEADWALK = (s) => upper(gaitPose(14, 14 * s), F.hw1); // (HEADWALK: a slow walk off, hands on the head)
// (keys timed from the moment of contact, in a beat shorter than they allow, can come out of order: each is kept no
// earlier than the one before it)
const ORDERED = new WeakMap();
const ordered = (keys) => { let o = ORDERED.get(keys); if (o) return o; o = keys; for (let i = 1; i < keys.length; i++) if (keys[i][0] < keys[i - 1][0]) { o = []; let t = -Infinity; for (const [kt, p] of keys) { t = Math.max(t, kt); o.push([t, p]); } break; } ORDERED.set(keys, o); return o; };
function keyed(keys0, s, g = null) {
  const keys = ordered(keys0), q = globalThis.__animSmooth ? s : Math.floor(s * 24) / 24; /* (__animSmooth: for the checks, the blend between the frames too) */ let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= q) i++;
  const isG = (j) => keys[j] && typeof keys[j][1] === 'function' && keys[j][1].gaitV != null, at = (j, t = s) => (isG(j) ? gaitChain(keys, j, t) : poseOf(keys[j][1], t)); // (a run at the moment itself, where the runner is: s, not the frame's start)
  const [t0] = keys[i], nx = keys[i + 1]; if (!nx) return at(i);
  if (isG(i) && isG(i + 1)) return gaitChain(keys, i, s); // (a run changing speed: one run, not two mixed)
  const held = keys[i][1] === nx[1]; // (a move held from one key to the next: itself; feet still held below if the body is still going)
  if (held && (!g || at(i).free)) return at(i);
  const u = held ? 1 : nx[0] > t0 ? clamp((q - t0) / (nx[0] - t0), 0, 1) : 1, w = u * u * (3 - 2 * u), a = at(i), b = held ? a : at(i + 1), m = held ? a.map((p) => p.slice()) : stepped(a, b, mix(a, b, w), w); // (eased out of one and into the next: AN-2)
  // (out of a run into a move, and on through the moves after it, the feet that are down stay on their spots of ground
  // (g.ground: where the body is along it, pixels; g.pxu: pixels a pose unit) while the body carries on over them; a
  // foot the move lifts leaves its spot as the move lifts it; once the body has stopped, a foot steps (lifted) to where
  // the move puts it: no skating into a pose, nor in one)
  if (!g || b.free) return m;
  let j = i; while (j >= 0 && !(typeof keys[j][1] === 'function' && at(j, keys[j][0]).free)) j--;
  if (j < 0 || j < i - 3) return m;
  const speed = (t) => Math.abs(g.ground(t + 0.03) - g.ground(t - 0.03)) / 0.06, tr0 = keys[j][0], tr1 = keys[j + 1][0], moving = speed(nx[0]) > 12, pitch = [null, null]; // (moving: still going at this blend's end, so the next one holds on; stopped by then, it steps in this one)
  if (i > j && speed(t0) <= 12) return m; // (stopped before this move began: the feet stepped into the last one already)
  for (const [k, f, n] of [[KB, FB, 0], [KF, FF, 1]]) {
    // (each foot from when it is down: at the blend's start, or when the run would have put it down since; a foot still
    // in the air comes down where the move puts it)
    // (or, coming down in the blend, from where it lands)
    let tl = null, a0 = null;
    const tEnd = Math.min(s, tr1), times = []; for (let t = Math.max(tr0, tEnd - 0.25); t < tEnd; t += 1 / 48) times.push(t); times.push(tEnd);
    for (const t of times) {
      const p = at(j, t); if (p.pitch?.[n] != null) { tl = t; a0 = p; break; }
      const wt = clamp((Math.floor(t * 24) / 24 - tr0) / (tr1 - tr0), 0, 1), e = wt * wt * (3 - 2 * wt), bt = at(j + 1, t), y = p[f][1] + (bt[f][1] - p[f][1]) * e;
      if (e > 0 && y > -0.15) { tl = t; a0 = mix(p, bt, e); a0[f] = [a0[f][0], 0]; a0.pitch = [0, 0]; break; }
    }
    if (tl == null) continue;
    if (b[f][1] < -0.3 && w > 0.02) { m[f] = [m[f][0], a0[f][1] + (b[f][1] - a0[f][1]) * Math.sqrt(w)]; const l1 = Math.hypot(m[k][0] - m[HIP][0], m[k][1] - m[HIP][1]), l2 = Math.hypot(m[f][0] - m[k][0], m[f][1] - m[k][1]); m[k] = kneeTo(m[HIP], m[f], l1, l2); continue; } // (the move lifts it: it goes up with the move at once, off the grass, not along it)
    // (held by the point it holds the ground with, the ball of the foot, rolling flat as the move takes it; once the
    // body has stopped, in the last of a blend, a small step, the foot lifted, into where the move has it)
    const span = i === j ? w : 1, shift = (g.dir * (g.ground(s) - g.ground(tl))) / g.pxu, p0 = a0.pitch[n], pn = p0 * (1 - span), ball = a0[f][0] + FOOT * Math.cos(Math.max(0, p0)) - shift, ax = ball - FOOT * Math.cos(Math.max(0, pn)), ay = -FOOT * Math.sin(Math.max(0, pn));
    const r = moving ? 0 : clamp((w - 0.6) / 0.4, 0, 1), d = Math.abs(b[f][0] - ax), ft = [ax + (b[f][0] - ax) * r, ay + (b[f][1] - ay) * r - (d > 0.3 ? Math.min(1.5, 0.4 + d * 0.5) * Math.sqrt(Math.sin(Math.PI * r)) : 0)];
    const l1 = Math.hypot(m[k][0] - m[HIP][0], m[k][1] - m[HIP][1]), l2 = Math.hypot(m[f][0] - m[k][0], m[f][1] - m[k][1]);
    m[f] = ft; m[k] = kneeTo(m[HIP], ft, l1, l2); pitch[n] = r > 0 ? null : pn; // (stepping, it is off the ground)
  }
  if (pitch[0] != null || pitch[1] != null) m.pitch = pitch;
  return m;
}
// (a foot on the ground in both poses but in different places is stepped there, lifted on the way, not slid along the
// grass; its knee bent to lift it)
function stepped(a, b, m, w) {
  if (a.free || b.free || w <= 0 || w >= 1) return m;
  for (const [k, f] of [[KB, FB], [KF, FF]]) {
    const onA = a[f][1] >= -0.3, onB = b[f][1] >= -0.3, dx = b[f][0] - a[f][0]; if (Math.abs(dx) < 0.3 || (!onA && !onB)) continue;
    const l1 = Math.hypot(m[k][0] - m[HIP][0], m[k][1] - m[HIP][1]), l2 = Math.hypot(m[f][0] - m[k][0], m[f][1] - m[k][1]);
    // (lifted first, carried across, put down: along only while it is up. Coming down into the move from the air, it gets
    // there before it lands; going up into it from the ground, it is up before it goes)
    const lo = onA ? 0.15 : 0, hi = onB ? 0.85 : 1, wx = clamp((w - lo) / (hi - lo), 0, 1), ex = wx * wx * (3 - 2 * wx), lift = onA && onB ? Math.min(1.5, 0.4 + Math.abs(dx) * 0.5) * Math.sqrt(Math.sin(Math.PI * w)) : 0;
    m[f] = [a[f][0] + dx * ex, m[f][1] - lift]; m[k] = kneeTo(m[HIP], m[f], l1, l2);
  }
  return m;
}
// (a knee for a hip and a foot, two bones, bent forward; a foot out of reach is reached toward)
function kneeTo(h, f, l1, l2) {
  const dx = f[0] - h[0], dy = f[1] - h[1], d = clamp(Math.hypot(dx, dy), 1e-6, l1 + l2 - 1e-6), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), base = Math.atan2(dy, dx), t = base - Math.acos(c);
  return [h[0] + l1 * Math.cos(t), h[1] + l1 * Math.sin(t)];
}
// how far a runner starting from rest at t 0 has gone at t, up to speed v over ta seconds (an even push), then on at it
export const fromRest = (t, v, ta) => (t <= 0 ? 0 : t < ta ? (0.5 * v * t * t) / ta : v * (t - ta / 2));
// where a runner is along a run that slows to a stop: v px a second until t1, then easing to rest over `stop` seconds
export const runTo = (s, v, t1, stop) => (s < t1 ? v * s : v * t1 + v * Math.min(stop, s - t1) * (1 - Math.min(stop, s - t1) / (2 * stop)));
// a club's player in a close-up: their team's look and pattern
// VA-3 each player's manner (ui/variety.js): from their name and number, a forward's showier and a defender's plainer
const FLAIR = { FW: 0.85, MF: 0.55, DF: 0.3, GK: 0.35 };
export const playerManner = (p, nums = {}) => mannerOf(`player:${p.name}:${p.num}`, { form: FLAIR[p.pos] ?? 0.5, ...nums });
function kitOf(sd, team, i) { const p = playerOf(sd, team, i); return { side: team, id: i, look: lookOf(sd, team, i), pat: i ? sd.pat[team] : 'hoops', accent: i ? sd.accent[team] : K, print: i ? printFor(sd.c[team], p, sd.tone[team] === 'light') : null, animal: p.animal, manner: tire(playerManner(p), (sd.tired ?? 0) * (i ? 1 : 0.4)) }; } // (VA-5 worn by the match: a keeper less)
// (a pose unit along the legs, in the build's own units: athlete.js rig's legS)
const legOf = (b) => { const B = BUILDS[b] || BUILDS.globall; return B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2; };
const isKeys = (a) => Array.isArray(a) && Array.isArray(a[0]) && typeof a[0][1] !== 'number';
export function drawAt(scr, anim, s, x, dir, kit, sec, o = {}) {
  // (a track of states, animstate.js: each blended out of what the body is doing when it begins, triggered by the play)
  const p0 = Array.isArray(anim) && anim[0] && anim[0].pose !== undefined ? trackPose(anim, s, F, { x: o.xAt, dir, scale: o.scale ?? BODY }) : isKeys(anim) ? keyed(anim, s, o.ground ? { ground: o.ground, dir, pxu: (o.scale ?? BODY) * legOf(kit.build) } : null) : poseOf(anim, s);
  const p1 = o.vary != null ? variant(p0, o.vary) : p0; // (AN-7: one of the move's three)
  const p2 = kit.manner && o.style !== false ? styled(p1, kit.manner) : p1; // (VA-3: in their own manner: their reach, how upright they carry themselves)
  // (VA-6 o.eyes: a point on the picture they look at, the ball or whoever; turned to it in the pose's own units)
  // (FT-3 o.hand: [x, y, 'B' | 'F' | 'both'], a point on the picture a hand is put on, the arm's lengths kept)
  const sc = o.scale ?? BODY, toP = (q) => [((q[0] - x) / sc) * dir, (q[1] - ((o.y ?? FEET) - (o.lift || 0))) / sc], p3 = o.hand ? reachTo(p2, o.hand[2] || 'F', toP(o.hand), { lean: 2 }) : p2, p = keep(p0, o.eyes ? eyesOn(p3, toP(o.eyes)) : p3);
  // (a pose on the sport rig (a run's own, or a mix with one in it) kept through the finishing touches, which go onto the
  // rig as such: the manner's carriage and reach, the head nodded as eyesOn turned it, a hand put on its point)
  if (p0 && (p0.rig || p0.pair) && !p.rig && !p.pair) {
    if (p0.rig) { p.rig = p0.rig; p.hold = p0.hold; } else p.pair = p0.pair;
    const m = kit.manner && o.style !== false ? kit.manner : null, ang = (q) => Math.atan2(q[HEAD][1] - q[NECK][1], q[HEAD][0] - q[NECK][0]);
    const nod = o.eyes ? ang(p) - ang(p3) : 0;
    p.touch = { size: m ? 1 + 0.08 * (m.size ?? 0) : 1, carriage: m ? 0.8 * (m.carriage ?? 0) : 0, nod, hand: o.hand ? { side: o.hand[2] || 'F', at: toP(o.hand) } : null };
  }
  // (for the checks, tools/anim-slide.mjs: every figure drawn, its pose and where, and the ground's pan under it)
  if (scr.poseLog && o.draw !== false) scr.poseLog.push({ pose: p, x, y: (o.y ?? FEET) - (o.lift || 0), row: o.y ?? FEET, lift: o.lift || 0, ...(globalThis.__poseStack ? { at: new Error().stack.split('\n')[2] } : {}), dir, scale: sc, build: kit.build || 'globall', id: kit.id, side: kit.side, as: o.as, view: o.view || 'side', pan: scr.groundPan ?? 0 });
  if (kit.side != null && o.draw !== false && scr.note('actor', x, (o.y ?? FEET) - (o.lift || 0) - (o.scale ?? BODY) * 9, { side: kit.side, id: kit.id, gk: kit.id === 0 && kit.pat === 'hoops', animal: kit.animal })) return actor(scr, p, x, (o.y ?? FEET) - (o.lift || 0), dir, o.scale ?? BODY, kit.look, kit.animal, sec, { ...o, draw: false }); // (left out for the camera check: its joints, nothing drawn)
  const J = actor(scr, p, x, (o.y ?? FEET) - (o.lift || 0), dir, o.scale ?? BODY, kit.look, kit.animal, sec, { ...o, plane: o.view, pat: kit.pat, accent: kit.accent, print: kit.print, build: kit.build, floor: o.floor ?? (o.lift ? o.y ?? FEET : undefined) });
  if (scr.poseLog && o.draw !== false && scr.poseLog.length) scr.poseLog[scr.poseLog.length - 1].joints = J; // (as drawn, for tools/anim-states.mjs)
  return J;
}
// spray off the grass behind a knee slide
export function spray(scr, x, s, dir) { for (let i = 0; i < 9; i++) { const r = hash(i * 7 + Math.floor(s * 12)), px = x - dir * (4 + r * 16), py = FEET - 1 - Math.round(hash(i + 50 + Math.floor(s * 12)) * 7); scr.set(Math.round(px), py, r < 0.35 ? W : r < 0.7 ? H : M); } }

// The celebrations: run in with the camera, then the knee slide (dropping onto the knees, sliding, leaning back with the
// arms flung wide, then roaring with fists), the arms-back sprint, the duck under the corner flag, or the leap with
// both fists; teammates arrive and pile on. The scorer runs to the right; the camera follows.
function celebrate(scr, b, s, sec, sd) {
  const team = b.team, who = b.who ?? 9, me = kitOf(sd, team, who), m1 = kitOf(sd, team, who === 10 ? 9 : 10), m2 = kitOf(sd, team, 7), D = b.dur;
  // each way of celebrating: where the scorer is at t (xOf), his moves (keys), when he stops going anywhere (still),
  // the camera's pan; v: the speed lines; bk: how far through the impact burst
  // (the run in at a footballer's celebrating sprint, five to six metres a second (runcycle.js: about 41 pixels a metre),
  // the camera panning with him; the legs turned over by the ground he covers: runAlong)
  let xOf, keys, still, panOf = () => 0, v = 0, bk = 0, opts = () => ({}), extra = null, flagAt = null;
  if (b.close === 'slide') {
    const V = 220; v = s < 1.2 ? V : s < 2 ? V * (2 - s) : 0; bk = (s - 1.3) / 0.55; still = 2.3;
    xOf = (t) => 44 + runTo(t, V, 1.2, 1.1); panOf = (q) => Math.max(0, xOf(q) - 70 - Math.min(1, Math.max(0, q - 1.2) / 1.1) * 25);
    const run = runAlong(xOf, { n: who });
    // (the last stride run right into the drop: from the moment the knees go down it is a slide on them, on purpose)
    keys = [[0, run], [1.15, run], [1.3, 'drop'], [1.45, 'kneel'], [1.75, 'slideBack'], [2.3, 'slideBack'], [2.5, swing('roar2', 'roar1', 4)]];
    const vr = s > 2.3 ? who * 7 + Math.round(b.t) : undefined; // (AN-7: the roar at the end one of three ways)
    opts = (t) => ({ as: t > 1.15 ? 'slideBack' : 'run', vary: vr });
    extra = (j, t) => { if (t > 1.35 && t < 2.3) spray(scr, j[FB][0], t, 1); };
  } else if (b.close === 'naruto') {
    const V = 250, stop = D - 1.3; v = s < stop ? V : 0; bk = (s - (D - 0.35)) / 0.5; still = stop + 0.9;
    xOf = (t) => runTo(t, V, stop, 1.1); panOf = (q) => xOf(q) - 78 + Math.sin(q * 2) * 3;
    const run = runAlong(xOf, { n: who, back: true });
    keys = [[0, run], [stop + 0.75, run], [stop + 0.95, 'stand'], [stop + 1.15, 'wide']]; // (pulls up, the last steps short and quick, turns to the stand, arms out)
    opts = (t) => ({ view: t > stop + 1 ? 'front' : null, as: t > stop + 1 ? 'flexFront' : 'run' });
  } else if (b.close === 'flag') {
    // to the corner flag at a run, ducking under it, then round it, pumping the fist, and stopped beside it
    const V = 200; v = s < 1.2 ? V : 0; bk = (s - 1.75) / 0.45; still = D - 0.5;
    const flagW = V * 1.3 + V * 0.25 + 18, R = 15, round = (t) => (t - 1.75) * 3.6; // (the flag, and the circle round it: radius in pixels, its angle at t)
    xOf = (t) => (t < 1.75 ? runTo(t, V, 1.3, 0.5) : t < still ? flagW + R * Math.cos(round(t)) : flagW + R * Math.cos(round(still)));
    panOf = (q) => Math.min(runTo(q, V, 1.3, 0.5) - 55, flagW - 114); flagAt = flagW - panOf(s); // (the camera stops with the flag in the picture, him round it)
    const circling = (t) => t >= 1.75 && t < still, run = runAlong(xOf, { n: who });
    // (slowing in strides to the flag and ducking under it on the move: the run's legs, the duck's head and shoulders)
    const ducking = (t) => upper(run(t), F.duck);
    keys = [[0, run], [1.55, run], [1.64, ducking], [1.72, ducking], [1.8, run], [still, run], [still + 0.15, swing('duckPump', 'duck', 4)]];
    opts = (t) => { const a = round(Math.min(t, still)), z = circling(t) ? Math.sin(a) : 0; return { as: t < 1.75 ? 'duck' : 'run', y: FEET + Math.round(z * 5), scale: BODY * (1 + z * 0.12), dir: circling(t) ? (-Math.sin(a) >= 0 ? 1 : -1) : 1, behind: z < 0 }; };
  } else if (b.close === 'shush') { // to the other side's fans at a run, pulled up, turned square to them: a finger to the lips, held
    const V = 190; v = s < 1 ? V : 0; bk = (s - 1.3) / 0.5; still = 1.45;
    xOf = (t) => runTo(t, V, 1, 0.45); panOf = (q) => Math.min(xOf(q), V) - 60;
    const run = runAlong(xOf, { n: who });
    keys = [[0, run], [1.3, run], [1.45, 'brake'], [1.65, 'shush'], [D, 'shush']]; // (pulled up in short steps, planted, then square to them)
    opts = (t) => ({ view: t > 1.55 ? 'front' : null, as: t > 1.55 ? 'flexFront' : 'run', vary: t > 1.55 ? who * 7 + Math.round(b.t) : undefined });
  } else if (b.close === 'knee') { // a run, sliding down onto one knee, both hands pointing at the sky
    const V = 210; v = s < 1.1 ? V : s < 1.6 ? V * (1.6 - s) * 2 : 0; bk = (s - 1.4) / 0.5; still = 1.9;
    xOf = (t) => 40 + runTo(t, V, 1.1, 0.6); panOf = (q) => Math.max(0, xOf(q) - 72);
    const run = runAlong(xOf, { n: who });
    keys = [[0, run], [1.05, run], [1.25, 'drop'], [1.5, 'kneel'], [1.8, 'kneelSky'], [D, 'kneelSky']];
    opts = (t) => ({ as: t > 1.05 ? 'slideBack' : 'run', vary: t > 1.8 ? who * 7 + Math.round(b.t) : undefined });
    extra = (j, t) => { if (t > 1.25 && t < 1.7) spray(scr, j[FB][0], t, 1); };
  } else { // the leap: up with both fists, down, and square to the camera, arms wide, roaring
    const V = 190; v = s < 1 ? V : 0; bk = (s - 1.15) / 0.5; still = 1.75;
    xOf = (t) => runTo(t, V, 1, 0.4); panOf = (q) => Math.min(xOf(q), V) - 60;
    const run = runAlong(xOf, { n: who });
    keys = [[0, run], [0.98, run], [1.08, 'crouchUp'], [1.2, 'leap'], [1.65, 'leap'], [1.75, 'land'], [1.95, 'wide'], [2.4, swing('wide2', 'wide', 3)]]; // (off the last stride into the take-off: a plant and up)
    opts = (t) => ({ lift: Math.round(t > 1.05 && t < 1.7 ? Math.sin(((t - 1.05) / 0.65) * Math.PI) * 16 : 0), view: t > 1.9 ? 'front' : null, as: t > 1.9 ? 'flexFront' : 'run', vary: t > 1.9 ? who * 7 + Math.round(b.t) : undefined });
  }
  const x = xOf(s), pan = panOf(s);
  closeBack(scr, sec, b.hype, team, sd, pan); speedLines(scr, s, v * 0.4); burst(scr, x - pan, FEET - 45, bk);
  // the flag (its fold in shade), drawn after the scorer when he is round behind it
  // (BP-7 the pole brushed as they duck under it: it whips over and back on its spring and settles, the flag with it)
  const flag = () => { if (flagAt == null) return; const fx = Math.round(flagAt), q = s - 1.68, sway = q > 0 ? 5 * Math.exp(-q * 2.6) * Math.sin(q * 13) : 0, off = (y) => Math.round(sway * (1 - (y - (FEET - 52)) / 53));
    scr.toneEllipse(fx + 4, FEET + 1, 6, 1, 1); for (let y = FEET - 52; y <= FEET; y++) { const o = off(y); scr.rect(fx + o, y, 2, 1, W); scr.set(fx + o + 2, y, H); scr.set(fx + o + 3, y, K); }
    for (let i = 0; i < 9; i++) { const o = off(FEET - 51 + i), fw = 11 - i + Math.round(wave(sec, 7, i * 0.5) * 1.5) - Math.round(sway * 0.4); scr.rect(fx + 3 + o, FEET - 51 + i, Math.max(1, fw), 1, i % 2 ? E : W); scr.rect(fx + 3 + o + Math.max(0, fw - 3), FEET - 51 + i, Math.max(1, Math.min(3, fw)), 1, i % 2 ? M : H); } };
  // The teammates, behind the camera's subject (smaller, further off): they do what the scorer does a moment after him
  // and a few strides back, so they run when he runs, sprint arms back when he does, slide in when he slides; when he
  // stops they catch up, then one leans in to grab him and the other stands arms wide. (Their strides turned over by the
  // ground they cover, on the grass a little further off than his: it pans a little slower there, PAR.)
  const v0 = (xOf(0.02) - xOf(0)) / 0.02, mateStill = b.close === 'flag' ? 1.75 : still; // (round the flag he goes on his own: they wait at it)
  for (const [mate, gap, lagPx, hug] of [[m2, 52, 38, false], [m1, 22, 21, true]]) {
    const lag = lagPx / Math.max(60, v0), mxOf = (q) => { const t = q - lag; return (t < 0 ? xOf(0) - (0 - t) * v0 : xOf(Math.min(t, mateStill))) - panOf(q) - gap * (1 - 0.3 * clamp((t - mateStill) / 0.5, 0, 1)); };
    const t = s - lag, there = s > still + lag + 0.5, mx = mxOf(s), o = opts(Math.min(t, still)); // (there: from half a second after he stops)
    if (mx < -30) continue;
    const par = PAR(FEET - 12), mv = (q) => ((mxOf(q + 0.01) - mxOf(q - 0.01)) + par * (panOf(q + 0.01) - panOf(q - 0.01))) / 0.02;
    const mateRun = runAlong(null, { k: 0.72, n: who + gap, vOf: (q) => Math.abs(mv(q)), back: b.close === 'naruto' });
    // (their own moves in the scene's time: running in; in a knee-slide celebration down on their knees with him, a
    // moment after him; then, half a second after he stops, eased into the hug or the arms wide, the feet held where they
    // came down, and from the knees eased up into it)
    const thereAt = still + lag + 0.5, gm = (q) => mxOf(q) + par * panOf(q), slid = keys.some(([, p]) => p === 'slideBack'), target = hug ? 'hug' : swing('wide2', 'wide', 3);
    const own = slid ? [[0, mateRun], ...keys.filter(([kt]) => kt <= still).map(([kt, p]) => [kt + lag, typeof p === 'function' && p.along ? mateRun : p])] : [[0, mateRun]];
    const last = own[own.length - 1][1], anim = [...own, [thereAt, last], [thereAt + (slid ? 0.45 : 0.3), target]];
    drawAt(scr, anim, s, mx, 1, mate, sec, { scale: BODY * 0.72, y: FEET - 12, big: 1, as: slid && !there ? o.as || 'run' : 'run', view: there && !hug && s > thereAt + 0.2 ? 'front' : there ? null : slid ? o.view ?? null : null, ground: gm }); // (they do not leap: they are running in)
  }
  const o = opts(s);
  if (!o.behind) flag();
  const j = drawAt(scr, keys, s, x - pan, o.dir ?? 1, me, sec, { ...o, dir: undefined, behind: undefined, ground: xOf });
  if (o.behind) flag();
  if (extra) extra(j, s);
}
// Gutted: a miss, the shooter pulls up with both hands on the head, turns away and crouches, then looks up; a goal
// against, the goalkeeper sat in the goal slapping the grass while a defender walks off with hands on head.
function gutted(scr, b, s, sec, sd) {
  const team = b.team;
  closeBack(scr, sec, b.hype, b.cheer, sd, 0);
  if (b.close === 'gutted') {
    // (the goal behind them: a post, the net)
    scr.tone(101, 31, 59, FEET - 31, 1, (x, y) => (x + y) % 2 === 0); // (seen through the net: everything behind it dimmed)
    for (let y = 30; y < FEET; y += 4) scr.rect(100, y, 60, 1, M); for (let x2 = 102; x2 < SW; x2 += 4) scr.rect(x2, 30, 1, FEET - 30, M);
    scr.rect(98, 28, 3, FEET - 27, W); scr.rect(100, 31, 1, FEET - 30, H); scr.rect(98, 28, SW - 98, 3, W); scr.rect(101, 30, SW - 101, 1, H); scr.toneEllipse(104, FEET + 1, 8, 1, 1);
    const kj = drawAt(scr, swing('sat', 'satSlap', 2.5), s, 112, -1, kitOf(sd, team, 0), sec, { as: 'sat' });
    const dx = (t) => 76 - t * 14, walk = runAlong(dx, { k: 0.95, n: 3 }), dj = drawAt(scr, (t) => upper(walk(t), F.hw1), s, dx(s), -1, kitOf(sd, team, 3), sec, { scale: BODY * 0.95, y: FEET - 3, as: 'head' }); // (walking off, slow, the hands on the head)
    gloom(scr, kj, sec); gloom(scr, dj, sec + 1);
    return;
  }
  // (pulling up in strides from a jog, then the hands to the head: the run carried on through the slowing, the feet
  // held where they land)
  const me = kitOf(sd, team, b.who ?? 9), xOf = (t) => 30 + runTo(t, 60, 0.4, 0.5), x = xOf(s), turned = s > 2.2, run = runAlong(xOf, { n: b.who ?? 9 });
  const keys = [[0, run], [0.62, run], [0.85, 'brake'], [1.0, 'head'], [2.0, 'head'], [2.4, 'squat'], [3.2, 'squat'], [3.5, 'lookUp']];
  speedLines(scr, s, s < 0.4 ? 60 : 0);
  const j = drawAt(scr, keys, s, x, turned ? -1 : 1, me, sec, { as: s > 2.3 && s < 3.4 ? 'sitHead' : 'stand', ground: xOf });
  if (s > 0.8) gloom(scr, j, sec);
}
// the goalkeeper's punt: ball in both hands, two steps, the drop, the swing through, the follow-through high
function punt(scr, b, s, sec, sd) {
  closeBack(scr, sec, b.hype, -1, sd, 0);
  const D = Math.max(1, b.dur), k = s / D, kit = kitOf(sd, b.team, 0), x = 52 + Math.min(1, k / 0.45) * 22;
  const keys = [[0, 'hold'], [0.15 * D, 'step1'], [0.3 * D, 'step2'], [0.45 * D, 'drop2'], [0.55 * D, 'strike'], [0.68 * D, 'follow']];
  burst(scr, x + 16, FEET - 26, (k - 0.55) / 0.3);
  const j = drawAt(scr, keys, s, x, 1, kit, sec);
  const held = k < 0.45, bx = held ? (j[HB][0] + j[HF][0]) / 2 + 3 : k < 0.55 ? j[FF][0] + 2 : j[FF][0] + (k - 0.55) * D * 180, by = held ? (j[HB][1] + j[HF][1]) / 2 : k < 0.55 ? j[HF][1] + (k - 0.45) * 160 : j[FF][1] - (k - 0.55) * D * 170;
  if (k > 0.56 && by > 2) for (let i = 1; i < 6; i++) scr.line(Math.round(bx - i * 5), Math.round(by + i * 4.7), Math.round(bx - i * 5 - 3), Math.round(by + i * 4.7 + 3), i % 2 ? W : H); // (its trail)
  if (by > 2) ball(scr, Math.round(bx), Math.round(by), k > 0.56 ? 3 : 2);
}
// The goal again, close on the strike (a replay), in the cartoon's manner: the run on to it with the speed lines
// streaming, the wind-up, and the burst as it is hit, the ball away with a trail. how: 'shot' (the swing through it),
// 'header' (up to meet a ball coming across, the head snapped through it) or 'tap' (a foot stuck out to turn it in);
// fed: the ball came from a pass (along the grass) or a corner (through the air), else it is at their own feet.
function strike(scr, b, s, sec, sd) {
  const D = b.dur, hit = Math.min(D - 0.3, 0.75), me = kitOf(sd, b.team, b.who ?? 9), how = b.how, x = 34 + Math.min(s, hit + 0.15) * 56, pan = Math.max(0, x - 62), px = x - pan, since = s - hit;
  closeBack(scr, sec, b.hype, b.cheer, sd, pan); speedLines(scr, s, since < 0.15 ? 90 : 0);
  // (AG-1 headers: jumping, the low diving one, up in traffic on a corner; AG-7, AG-8, AG-12 the volley, a foot stuck
  // out to turn it in, the bicycle kick with the back to goal)
  const head = how === 'header' || how === 'traffic' || how === 'dive', back = how === 'bicycle' ? -1 : 1;
  // (the run-in to the ball, at its pace: 56 pixels a second; FT-4 its strides timed so the plant foot is coming down as
  // the plant begins, 16 pixels out, not wherever the stride happened to be)
  const RUNIN = gait(56, strideTo(56, hit - 16 / 56, strideLen(56), 0.5));
  // (by state, animstate.js, each triggered by how far the ball's meeting point is: a jumping header leaves the grass a
  // stride and a half out, sunk into it first; a diving one goes out of the sprint further out still, flat and reaching,
  // down on the chest and up a knee at a time; a strike's leg is drawn back as the ball comes; landings carry through)
  const out = (px2) => (t) => (hit - t) * 56 <= px2, vary = (b.who ?? 9) * 13 + Math.round(b.t * 10), low = (b.up ?? 0.5) > 0.72; // (low: struck low and hard, see the ball's rise below)
  // (FT-2 a header met at the height the cross comes in at: from just over the head, a little spring off the grass, to
  // one hung up high, a full leap taken off further out and held a beat longer; in traffic they go up higher still)
  const hh = clamp(hash(vary * 7 + 3) + (how === 'traffic' ? 0.25 : 0), 0, 1), spring = 7 + 17 * hh;
  const tracks = {
    header: [{ pose: RUNIN }, { pose: 'leap', when: out(12 + 9 * hh), blend: 0.14, windup: { secs: 0.18, kind: 'crouch' }, plant: true }, { pose: 'land', at: hit + 0.38, blend: 0.14, settle: 0.14 }, { pose: 'stand', after: 0.35, blend: 0.3, vary }],
    dive: [{ pose: RUNIN }, { pose: DIVE.launch, when: out(24), blend: 0.08, windup: { secs: 0.1, kind: 'dip' }, plant: true }, { pose: 'diveHead', after: 0.14, blend: 0.1 }, { pose: DIVE.chest, at: hit + 0.38, blend: 0.14 }, { pose: 'upKnee', after: 0.5, blend: 0.3 }, { pose: 'crouchUp', after: 0.32, blend: 0.25 }],
    volley: [{ pose: RUNIN }, { pose: 'leap', when: out(16), blend: 0.12, windup: { secs: 0.16, kind: 'crouch' }, plant: true }, { pose: 'volley', at: hit, blend: 0.08, windup: { secs: 0.1, kind: 'drawBack' } }, { pose: 'land', at: hit + 0.45, blend: 0.14, settle: 0.12 }],
    // (the swing as the reference has it: drawn back, the knee driven through with the shin trailing, the shin snapped
    // into the ball, then a follow-through two to three times as long as the swing; a low driven shot finishes lower)
    shot: [{ pose: RUNIN }, { pose: 'step2', when: out(16), blend: 0.1, plant: true }, { pose: 'backswing', after: 0.12, blend: 0.07 }, { pose: 'kneeDrive', at: hit - 0.06, blend: 0.05, windup: { secs: 0.05, kind: 'drawBack' } }, { pose: 'contact', at: hit, blend: 0.05 }, { pose: 'through', after: 0.12, blend: 0.1 }, { pose: low ? 'followLow' : 'follow', after: 0.3, blend: 0.2, settle: 0.15, vary }],
  };
  tracks.traffic = tracks.header;
  const keys = tracks[how] ? tracks[how] : how === 'header' || how === 'traffic' ? [[0, RUNIN], [hit - 0.36, 'crouchUp'], [hit - 0.16, 'leap'], [hit + 0.3, 'leap'], [hit + 0.45, 'land']]
    : how === 'dive' ? [[0, RUNIN], [hit - 0.3, 'crouchUp'], [hit - 0.1, 'diveHead'], [hit + 0.35, 'diveHead'], [hit + 0.55, 'sprawl'], [hit + 0.9, 'upKnee']]
    : how === 'volley' ? [[0, RUNIN], [hit - 0.32, 'crouchUp'], [hit - 0.12, 'leap'], [hit, 'volley'], [hit + 0.3, 'volley'], [hit + 0.5, 'land']]
    : how === 'redirect' ? [[0, RUNIN], [hit - 0.2, 'step1'], [hit - 0.05, 'poke'], [hit + 0.35, 'poke'], [hit + 0.55, RUNIN]]
    : how === 'bicycle' ? [[0, 'ready2'], [hit - 0.3, 'crouchUp'], [hit - 0.12, 'leap'], [hit - 0.02, 'bicycle'], [hit + 0.3, 'bicycle'], [hit + 0.55, 'sprawl']]
    : how === 'tap' ? [[0, RUNIN], [hit - 0.14, 'step1'], [hit + 0.3, 'step1'], [hit + 0.45, RUNIN]] : [[0, RUNIN], [hit - 0.3, 'step2'], [hit - 0.14, 'backswing'], [hit - 0.06, 'kneeDrive'], [hit, 'contact'], [hit + 0.12, 'through'], [hit + 0.4, low ? 'followLow' : 'follow']];
  const hop = (h, w = 0.7, from = 0.3) => Math.round(Math.sin(clamp((s - (hit - from)) / w, 0, 1) * Math.PI) * h);
  const air = how === 'header' || how === 'traffic' ? hop(spring, 0.55 + 0.25 * hh, 0.22 + 0.12 * hh) : how === 'dive' ? hop(7, 0.55, 0.2) : how === 'volley' ? hop(14) : how === 'bicycle' ? hop(20, 0.75) : 0;
  // headers in traffic: two of the other side up with them, one each side, a beat behind
  if (how === 'traffic') for (const [dx, lag] of [[-17, 0.06], [18, 0.12]]) { const dk = kitOf(sd, 1 - b.team, dx < 0 ? 3 : 4); drawAt(scr, [[0, RUN], [hit - 0.36 + lag, 'crouchUp'], [hit - 0.16 + lag, 'leap'], [hit + 0.3, 'leap'], [hit + 0.45, 'land']], s, px + dx, dx < 0 ? 1 : -1, dk, sec, { lift: Math.round(hop(spring * 0.85, 0.6, 0.3 - lag) * 0.9), as: 'run' }); }
  // where it is met: the head, or the boot
  const xAt = (t) => 34 + Math.min(t, hit + 0.15) * 56 - pan; // (where they are at t, on this frame's picture)
  const j = drawAt(scr, keys, s, px, back, me, sec, { lift: air, as: how === 'dive' ? 'flat' : 'run', draw: false, xAt });
  const at = head ? [j[HEAD][0] + 7, j[HEAD][1] - 2] : how === 'bicycle' || how === 'volley' ? [j[FF][0] + 4, j[FF][1] - 2] : [j[FF][0] + 5, FEET - 4];
  let bx, by, r = 3;
  if (since < 0) { // on its way to them: across from a corner, along the grass from a pass, or run on to at their feet
    const f = clamp(s / hit, 0, 1), from = b.fed === 'corner' || head || how === 'volley' || how === 'bicycle' ? [at[0] - 96, at[1] - 44] : b.fed === 'pass' || how === 'redirect' ? [at[0] - 110, FEET - 4] : [at[0] + 10 * (1 - f), FEET - 4];
    bx = from[0] + (at[0] - from[0]) * f; by = from[1] + (at[1] - from[1]) * f - (from[1] < FEET - 10 ? Math.sin(Math.PI * f) * 10 : 0);
  } else { // struck: away toward the goal, low or rising by where it is aimed
    const rise = how === 'tap' || how === 'redirect' ? 6 : head ? -30 : how === 'bicycle' ? -10 : 30 + (1 - (b.up ?? 0.5)) * 110; bx = at[0] + since * 330; by = at[1] - since * rise; r = 3 + Math.min(2, since * 5);
    for (let i = 1; i < 7; i++) scr.line(Math.round(bx - i * 7), Math.round(by + (i * 7 * rise) / 330), Math.round(bx - i * 7 - 4), Math.round(by + ((i * 7 + 4) * rise) / 330), i % 2 ? W : H); // (its trail)
  }
  burst(scr, at[0], at[1], since / 0.32);
  drawAt(scr, keys, s, px, back, me, sec, { lift: air, as: how === 'dive' ? 'flat' : 'run', xAt, eyes: since < 0.06 ? [bx, by] : null }); // (VA-6 eyes on the ball till it is struck)
  if (by > -6 && bx < SW + 8) ball(scr, Math.round(bx), Math.round(by), Math.round(r));
}
// a ball seen close: white, a panel or two, its underside in shade
export function ball(scr, x, y, r) {
  if (scr.note('ball', x, y)) return;
  scr.disc(x, y, r + 1, K); scr.disc(x, y, r, W);
  // (BP-5 its panels turned by how far it has come across the picture, so a moving ball is seen rolling and spinning;
  // the shade underneath stays put, lit from above)
  const ang = (x * 0.9 + y * 0.5) / Math.max(1.5, r), ca = Math.cos(ang), sa = Math.sin(ang), dot = (i, j, c) => scr.set(x + Math.round(i * ca - j * sa), y + Math.round(i * sa + j * ca), c);
  if (r >= 2) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.8 && (j >= r - (r > 3 ? 1 : 0) || i + j >= r + 1)) scr.set(x + i, y + j, H); dot(-1, 0, M); if (r > 3) { dot(1, -2, M); dot(-2, 2, M); dot(0, 0, K); } }
  else scr.set(x, y + 1, H);
}
// G1 a restart close up, before the wide picture of everyone going to their places (b.set): the goalkeeper bringing the
// ball to the edge of the goal box and bending to put it down, then stepping back from it, the goal behind him; the
// thrower at the line with it up behind his head, rocking back, two teammates beyond waiting; the free kick's taker
// stood over the ball looking up, and at one in range the wall lined up between him and the goal, shoulder to
// shoulder, hands crossed. Facing the way the restart goes (b.team's way); the side alternates with the moment, so a
// match's restarts are not all one picture.
function restartView(scr, b, s, sec, sd) {
  // (the camera drifting slowly one way: everyone and everything on the grass placed on it, X, so they stay where they
  // stand while the picture moves past)
  const D = Math.max(0.5, b.dur), k = s / D, flip = (Math.round(b.t * 10) & 1) ? -1 : 1, pan = s * 6 * flip, X = (x) => (flip > 0 ? x : SW - x) - pan;
  closeBack(scr, sec, b.hype, -1, sd, pan);
  const kit = kitOf(sd, b.team, b.who ?? 0);
  if (b.set === 'goalkick') {
    goalFront(scr, X(flip > 0 ? 12 : 12 + 70) - (flip > 0 ? 0 : 0), 30, 66, 60);
    const keys = [[0, 'hold'], [0.32 * D, 'squat'], [0.55 * D, 'squat'], [0.72 * D, 'stand'], [0.85 * D, 'step1']], x = X(84), j = drawAt(scr, keys, s, x, flip, kit, sec); // (the ball put down, stood, a step back from it)
    const placed = k > 0.42, bx = placed ? X(96) : (j[HB][0] + j[HF][0]) / 2 + 3 * flip, by = placed ? FEET - 3 : (j[HB][1] + j[HF][1]) / 2;
    ball(scr, Math.round(bx), Math.round(by), 3);
    return;
  }
  if (b.set === 'throw') {
    for (const [n, x0] of [[0, 128], [1, 146]]) drawAt(scr, 'stand', s, X(x0 - n * 4), -flip, kitOf(sd, b.team, [5, 8][n]), sec, { scale: BODY * 0.55, y: FEET - 30 });
    scr.rect(0, FEET + 1, SW, 1, W); // (the touchline under his feet)
    const keys = [[0, 'stand'], [0.25 * D, 'throwUp'], [0.8 * D, 'throwUp'], [0.95 * D, 'throwOut']], x = X(60), j = drawAt(scr, keys, s, x, flip, kit, sec);
    const up = k < 0.95, bx = up ? (j[HB][0] + j[HF][0]) / 2 : X(100), by = up ? Math.min(j[HB][1], j[HF][1]) - 3 : FEET - 46;
    if (k > 0.2) ball(scr, Math.round(bx), Math.round(by), 3); else ball(scr, Math.round((j[HB][0] + j[HF][0]) / 2), Math.round((j[HB][1] + j[HF][1]) / 2), 3);
    return;
  }
  // a free kick: the wall first (further off, smaller), then the taker over the ball
  if (b.set === 'wall') { const ws = Math.max(3, Math.min(5, b.wall?.length || 4)); for (let n = 0; n < ws; n++) drawAt(scr, ['wallStand', 'hold', 'wallStand', 'fists', 'hold'][(n + Math.round(b.t)) % 5], s + n * 0.13, X(112 + n * 9 + (n % 2)), -flip, kitOf(sd, 1 - b.team, [2, 3, 4, 6, 7][n]), sec, { scale: BODY * (0.6 + 0.04 * ((n * 7 + Math.round(b.t)) % 3)), y: FEET - 22 - (n % 2), vary: n % 3 }); } // (each his own way: X-7)
  const keys = [[0, 'stand'], [0.4 * D, 'ready2'], [0.75 * D, 'stand']], x = X(52), j = drawAt(scr, keys, s, x, flip, kit, sec);
  void j; ball(scr, X(64), FEET - 3, 3);
}
// G5 the officials close up. booking: the referee side on, the card held straight up at the man booked, who stands
// with his hands on his head (or his arms out wide at a red); the card the colour it is, held still. flagged: the
// assistant on the touchline, square on, his flag straight up, the line chalked under him. whistled: the referee,
// whistle to his mouth, the man fouled down on the grass behind and the man who did it with his arms out.
function officialView(scr, b, s, sec, sd) {
  const D = Math.max(0.5, b.dur), k = s / D, flip = (Math.round(b.t * 10) & 1) ? -1 : 1, X = (x) => (flip > 0 ? x : SW - x), ref = { look: REF, animal: sd.ref };
  closeBack(scr, sec, b.hype, b.cheer ?? -1, sd, 0);
  if (b.close === 'flagged') {
    scr.rect(0, FEET + 1, SW, 1, W);
    const j = drawAt(scr, [[0, 'stand'], [0.18 * D, 'cardUp']], s, X(80), flip, ref, sec, { view: 'front', as: 'flexFront' }); seen(scr, 'actor', X(80), FEET - BODY * 9, { official: true }); // (the shot is of him: A-11)
    if (k > 0.15) { const hx = Math.round(j[HF][0]), hy = Math.round(j[HF][1]); for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) scr.set(hx + (flip > 0 ? x : -x), hy - 7 + y, (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? K : W); scr.rect(hx, hy - 7, 1, 9, H); } // (the flag: chequered, on its stick)
    return;
  }
  const off = kitOf(sd, b.team, b.who ?? 4), on = b.onTeam != null ? kitOf(sd, b.onTeam, b.on ?? 9) : null;
  if (b.close === 'booking') {
    const red = b.card !== 'yellow';
    drawAt(scr, red ? 'wide' : 'head', s, X(104), -flip, off, sec);
    const j = drawAt(scr, [[0, 'stand'], [0.2 * D, 'cardUp']], s, X(58), flip, ref, sec);
    if (k > 0.18) { const hx = Math.round(j[HF][0]) - 2, hy = Math.round(j[HF][1]) - 9; scr.rect(hx - 1, hy - 1, 7, 10, K); scr.rect(hx, hy, 5, 8, red ? M : W); if (red) scr.rect(hx + 1, hy + 1, 3, 6, S); } // (the card: yellow the brightest, red a deep one)
    return;
  }
  // whistled
  if (on) drawAt(scr, 'sprawl', s, X(112), flip, on, sec);
  drawAt(scr, 'wide', s, X(86), -flip, off, sec, { scale: BODY * 0.92 });
  drawAt(scr, [[0, 'stand'], [0.15 * D, 'whistle']], s, X(46), flip, ref, sec);
}
// the picture turned left for right (and what it noted with it, from note n0 on)
function mirrored(scr, n0 = 0) {
  for (let y = 0; y < SH; y++) { const row = scr.px.subarray(y * SW, (y + 1) * SW); row.reverse(); }
  if (scr.notes) for (let i = n0; i < scr.notes.length; i++) if (scr.notes[i].x >= 0) scr.notes[i].x = SW - 1 - scr.notes[i].x;
}
function closeUp(scr, b, k, sec, sd) {
  shotNote(scr, `close:${GL.CELEBRATIONS.includes(b.close) ? 'celebrate' : ['head', 'squat', 'gutted'].includes(b.close) ? 'gutted' : b.close}`);
  const s = k * b.dur;
  if (b.close === 'corner') return cornerView(scr, b, k, sec, sd);
  if (b.close === 'restart') return restartView(scr, b, s, sec, sd);
  if (b.close === 'booking' || b.close === 'flagged' || b.close === 'whistled') return officialView(scr, b, s, sec, sd);
  if (b.close === 'punt') return punt(scr, b, s, sec, sd);
  if (b.close === 'save') return saveReplay(scr, b, s, sec, sd);
  if (b.close === 'foul') return foulReplay(scr, b, s, sec, sd);
  if (b.close === 'strike') return strike(scr, b, s, sec, sd);
  if (b.close === 'gutted' || b.close === 'head' || b.close === 'squat') return gutted(scr, b, s, sec, sd);
  // (G4 the tackle seen from either side, by the moment: the same duel the other way round, not one picture twelve times)
  if (b.close === 'duel') { const n0 = scr.notes ? scr.notes.length : 0; duel(scr, b, s, sec, sd); if (Math.round(b.t * 10) % 2) mirrored(scr, n0); return; }
  if (b.close === 'punch') return punchClear(scr, b, s, sec, sd);
  if (b.close === 'blocked') return blockedReplay(scr, b, s, sec, sd);
  if (b.close === 'tunnel') return tunnelView(scr, b, s, sec, sd);
  if (b.close === 'anthem') return anthemView(scr, b, k, sec, sd);
  if (b.close === 'sub') return subView(scr, b, s, sec, sd);
  celebrate(scr, b, s, sec, sd);
}
// ---------- the walk-out, the anthems, the introductions (GB-38, GB-39) and the substitutions (GL-1) ----------
// Out of the tunnel: side on, the camera walking with them, the two sides in two lines (the visitors beyond), the
// referee leading; the tunnel's lamps go by overhead and the mouth of it, the light of the pitch, comes up to meet them.
function tunnelView(scr, b, s, sec, sd) {
  const v = 22, pan = v * s, D = b.dur;
  scr.fill(K);
  scr.rect(0, 6, SW, 2, S); scr.rect(0, 90, SW, 30, M); scr.rect(0, 90, SW, 1, S); // (the ceiling's edge, the floor)
  for (let n = Math.floor(pan / 46) - 1; n < Math.floor(pan / 46) + 5; n++) { const x = Math.round(n * 46 - pan * 0.9); scr.rect(x, 8, 14, 2, H); scr.rect(x + 2, 10, 10, 1, E); scr.toneEllipse(x + 7, 91, 9, 1, 1); } // (lamps; their pools on the floor)
  const mouth = Math.round(SW + 30 - (s / D) * 70); // (the light at the end, coming up)
  if (mouth < SW) { scr.rect(mouth, 12, SW - mouth, 78, H); scr.rect(mouth + 4, 14, SW - mouth, 70, W); for (let y = 30; y < 60; y += 6) scr.rect(mouth + 6, y, SW, 2, H); scr.rect(mouth, 82, SW - mouth, 8, E); }
  const walk = (team, n, kit, far) => {
    const x = Math.round(118 - n * 27 + (far ? 13 : 0) + Math.sin(sec * 1.3 + n) * 1.2);
    if (x < -20 || x > SW + 20) return;
    drawAt(scr, gait(v + (far ? 1 : 0), n * 0.41 + team * 0.2), s, x, 1, kit, sec, { scale: far ? BODY * 0.5 : BODY * 0.6, y: far ? FEET - 22 : FEET - 8, as: 'run' });
  };
  for (let n = 0; n < 6; n++) walk(1, n, kitOf(sd, 1, n === 0 ? 0 : 11 - n), true);
  drawAt(scr, gait(v, 0.3), s, 148, 1, { look: REF, animal: sd.ref }, sec, { scale: BODY * 0.6, y: FEET - 8 });
  for (let n = 0; n < 6; n++) walk(0, n, kitOf(sd, 0, n === 0 ? 0 : 11 - n), false);
}
// The anthem: a club's eleven in a line, square to the camera, the camera going slowly along them; behind them, up over
// the crowd, the league's flag flying from its pole (ui/flag.js)
function anthemView(scr, b, k, sec, sd) {
  const team = b.team, gap = 25, span = 10 * gap + 24, pan = (span - SW) * (team ? k : 1 - k);
  closeBack(scr, sec, 0.25, team, sd, pan);
  drawFlag(scr, 26, 5, 108, 44, sec + b.t * 3.7, { poleTo: 88 });
  for (let i = 0; i < 11; i++) {
    const x = Math.round(12 + i * gap - pan), sway = Math.sin(sec * 0.9 + i * 1.7) * 0.6;
    if (x < -14 || x > SW + 14) continue;
    drawAt(scr, 'stand', sec, x + Math.round(sway), 1, kitOf(sd, team, i), sec, { scale: BODY * 0.74, view: 'front', as: 'flexFront' });
  }
}
// The board up by the touchline, the numbers off (a dimmer tone, the arrow down) and on (bright, the arrow up), one
// pair after another; the man coming off walks over, the man going on jogs out past him
function subView(scr, b, s, sec, sd) {
  const D = b.dur, subs = b.subs || [], i = Math.min(subs.length - 1, Math.floor((s / D) * subs.length)), g = subs[i] || { off: 1, on: 12 }, team = b.team, q = sd.c[team].squad;
  const u = ((s / D) * subs.length) % 1;
  closeBack(scr, sec, 0.2, -1, sd, 0);
  drawAt(scr, 'wide', s, 126, 1, { look: REF, animal: sd.ref }, sec, { scale: BODY * 0.9, view: 'front', as: 'flexFront' }); // (the fourth official, the board up over his head)
  const bx = 109, by = 22; scr.rect(bx, by, 34, 24, K); scr.rect(bx, by, 34, 1, H); scr.rect(bx, by + 23, 34, 1, H); scr.rect(bx, by, 1, 24, H); scr.rect(bx + 33, by, 1, 24, H);
  const num = (n, y, c, up) => { const str = String(n); scr.text(str, bx + 31 - textWidth(str, 2), y, c, 2); for (let r = 0; r < 4; r++) scr.rect(bx + 5 - r, y + (up ? r : 3 - r) + 2, 1 + r * 2, 1, c); };
  num(q[g.off]?.num ?? '', by + 2, H, false); num(q[g.on]?.num ?? '', by + 12, W, true);
  // (each pair in its own time, lt: the one coming off walking over, the one going on stood, then away at a jog, picking
  // up speed over his first steps; each with his legs turned over by the ground he covers)
  const per = D / Math.max(1, subs.length), lt = u * per, offX = (t) => 26 + (t / per) * 44, onV = 150 / per, onX = (t) => 96 - fromRest(t - 0.4 * per, onV, 0.5);
  drawAt(scr, runAlong(offX, { k: 0.95, n: g.off }), lt, offX(lt), 1, kitSq(sd, team, g.off), sec, { scale: BODY * 0.95, ground: offX });
  drawAt(scr, [[0, 'stand'], [0.4 * per - 0.06, 'stand'], [0.4 * per, runAlong(onX, { k: 0.95, n: g.on, from: 'stand' })]], lt, onX(lt), -1, kitSq(sd, team, g.on), sec, { scale: BODY * 0.95, as: 'run', ground: onX });
}
// a player's season so far (the season before the House kept count and every match since, as the match kicked off)
const seasonOf = (sd, team, name) => sd.seasons?.[team]?.[name] ?? SEASON0.players[sd.c[team].name]?.[name] ?? {};
// what each place is judged by, in the order it is read out (label key, the value from the season's line)
const INTRO_STATS = {
  fw: [['goals', (x) => x.goals || 0], ['assists', (x) => x.assists || 0], ['shots', (x) => `${x.shots || 0}/${x.on || 0}`], ['pens', (x) => `${x.pg || 0}/${x.pt || 0}`]],
  mf: [['goals', (x) => x.goals || 0], ['assists', (x) => x.assists || 0], ['keyPasses', (x) => x.key || 0], ['tackles', (x) => x.tackles || 0]],
  df: [['defences', (x) => (x.tackles || 0) + (x.ints || 0) + (x.blocks || 0) + (x.clears || 0)], ['tackles', (x) => x.tackles || 0], ['blocks', (x) => x.blocks || 0], ['pensGiven', (x) => x.pc || 0]],
  gk: [['saves', (x) => x.saves || 0], ['cleanSheets', (x) => x.cs || 0], ['conceded', (x) => x.gc || 0], ['pensSaved', (x) => x.ps || 0]],
};
export const introLines = (role, x) => [['apps', `${x.gp || 0}${x.sub ? ` (${x.sub})` : ''}`], ['mins', x.min || 0], ...INTRO_STATS[role].map(([k, f]) => [k, f(x)]), ['cards', `${x.yc || 0}/${x.rc || 0}`]];
// The introductions (GB-39): a side's formation, then each of its eleven, forwards back to the goalkeeper, with his
// number, place and season
function introView(scr, b, k, sec, sd, LU) {
  shotNote(scr, b.kind === 'formation' ? 'formation' : 'intro');
  const team = b.team, club = sd.c[team], L = LU[team], s = k * b.dur, light = sd.tone[team] === 'light';
  scr.fill(K); studioWall(scr, sec);
  const plate = (y, h) => { scr.tone(4, y + 1, SW - 6, h, 1); scr.rect(3, y, SW - 6, h, K); scr.rect(3, y, SW - 6, 1, W); scr.rect(3, y + h - 1, SW - 6, 1, E); };
  if (b.kind === 'formation') {
    plate(SAFE_Y, 13); scr.text(club.code, 7, SAFE_Y + 4, W); centred(scr, short(club.name), SAFE_Y + 4, H); scr.text(L.id, SW - 7 - textWidth(L.id), SAFE_Y + 4, W);
    const px0 = 32, px1 = 128, py0 = 21, py1 = 107; scr.rect(px0, py0, px1 - px0, py1 - py0, M);
    for (let y = py0; y < py1; y += 10) scr.rect(px0, y, px1 - px0, 5, E);
    scr.rect(px0, py0, px1 - px0, 1, W); scr.rect(px0, py1 - 1, px1 - px0, 1, W); scr.rect(px0, py0, 1, py1 - py0, W); scr.rect(px1 - 1, py0, 1, py1 - py0, W);
    scr.rect(px0, py0, px1 - px0, 1, W); scr.rect(64, py1 - 16, 32, 1, W); scr.rect(64, py1 - 16, 1, 16, W); scr.rect(95, py1 - 16, 1, 16, W); // (our half, our box at the foot)
    const order = GL.introOrder(L).reverse(); // (goalkeeper first, up to the forwards)
    order.forEach((i, n) => {
      if (s < 0.2 + n * 0.12) return;
      const [hx, hy] = L.home[i], x = Math.round(px0 + hy * (px1 - px0)), y = Math.round(py1 - 7 - ((hx - 4) / 58) * (py1 - py0 - 14)), str = String(playerOf(sd, team, i).num);
      scr.disc(x, y, 5, light || i === 0 ? K : W); scr.disc(x, y, 4, i === 0 ? H : light ? W : K);
      scr.text(str, x - Math.floor(textWidth(str) / 2), y - 2, i === 0 || light ? K : W);
    });
    return;
  }
  const i = b.who, p = playerOf(sd, team, i), role = L.roles[i], x = seasonOf(sd, team, p.name), into = Math.min(1, s / 0.3);
  drawAt(scr, 'stand', sec, Math.round(-20 + into * 58), 1, kitOf(sd, team, i), sec, { scale: BODY * 1.05, view: 'front', as: 'flexFront' });
  const x0 = 82, w = SW - x0 - 4; scr.tone(x0 + 2, SAFE_Y + 1, w, 104, 1); scr.rect(x0, SAFE_Y, w, 104, K); scr.rect(x0, SAFE_Y, w, 1, W); scr.rect(x0, SAFE_Y + 103, w, 1, E);
  const nm = String(p.num); scr.text(nm, x0 + 4, SAFE_Y + 4, W, 3); scr.text(club.code, x0 + w - 4 - textWidth(club.code), SAFE_Y + 4, H);
  scr.text(p.name.toUpperCase(), x0 + 4, SAFE_Y + 22, W); scr.text(t(`tv.gl.role.${role}`).toUpperCase(), x0 + 4, SAFE_Y + 29, H);
  scr.rect(x0 + 3, SAFE_Y + 36, w - 6, 1, S); scr.text(t('tv.gl.intro.season').toUpperCase(), x0 + 4, SAFE_Y + 39, E);
  introLines(role, x).forEach(([key, val], r) => {
    const y = SAFE_Y + 47 + r * 7, v = String(val), lead = r === 2; // (what the place is judged by, first and brightest)
    if (r % 2) scr.rect(x0 + 2, y - 1, w - 4, 7, S);
    scr.text(t(`tv.gl.intro.${key}`).toUpperCase(), x0 + 4, y, lead ? W : H); scr.text(v, x0 + w - 4 - textWidth(v), y, W);
  });
}
// the end: the winners jumping and hugging, square to the camera; a loser sat on the grass behind, head down
function finalUp(scr, b, k, sec, sd) {
  const s = k * b.dur, w = b.team, l = 1 - w;
  closeBack(scr, sec, 1, w, sd, 0);
  drawAt(scr, 'sat', s, 132, -1, kitOf(sd, l, 9), sec, { scale: BODY * 0.8, y: FEET - 14, as: 'sitHead' });
  for (const [i, x, ph] of [[10, 46, 0], [9, 92, 1.7]]) {
    const hop = Math.max(0, Math.sin(sec * 7 + ph)) * 10;
    drawAt(scr, (q) => (Math.sin(q * 7 + ph) > 0 ? 'leap' : 'wide'), sec, x, 1, kitOf(sd, w, i), sec, { lift: Math.round(hop), view: 'front', as: 'flexFront', scale: i === 9 ? BODY : BODY * 0.9 });
  }
}
// The kick-off, closer: the centre circle, the referee blows and signals, the forward taps it back to a midfielder
// running onto it, and the other side starts to close in.
function kickoffView(scr, b, k, sec, sd) {
  const s = k * b.dur, kt = b.e.s0.team, ot = 1 - kt, kd = GL.attacksRight(kt, b.ph) ? 1 : -1, at = (n) => 80 + kd * n;
  const whistle = 0.25 * b.dur, tap = 0.45 * b.dur, sc = 1.7;
  closeBack(scr, sec, b.hype, -1, sd, 0);
  { const keep = new Uint8Array(scr.px); scr.ellipse(80, 100, 64, 13, W); for (let y = 86; y < SH; y++) for (let x = 14; x < 146; x++) { const d = ((x - 80) * (x - 80)) / (63 * 63) + ((y - 100) * (y - 100)) / (12 * 12); if (d < 1) scr.px[y * SW + x] = keep[y * SW + x]; } } // (the centre circle, the mown grass through it)
  scr.line(80, 54, 80, 119, W); scr.rect(78, 54, 5, 1, W);
  // the back of the picture: the others in their places, closing in once it is played
  const go = Math.max(0, s - tap);
  for (const [team, i, n, y] of [[kt, 2, -70, 76], [kt, 7, -46, 78], [ot, 3, 72, 76], [ot, 6, 48, 78], [ot, 5, 24, 80]]) {
    // (the other side's, once it is played, away toward the ball from a standing start, their strides the ground they
    // cover at their size: runAlong)
    const d = team === kt ? kd : -kd, xOf = (t) => at(n) - (team === ot ? kd * fromRest(t - tap, 22, 0.5) : 0), keysOf = team === ot ? [[0, (q) => swing('stand', 'ready2', 2)(q + i / 2)], [tap - 0.06, 'stand'], [tap, runAlong(xOf, { k: 1.15 / BODY, n: i, from: 'stand' })]] : (q) => swing('stand', 'ready2', 2)(q + i / 2);
    drawAt(scr, keysOf, s, xOf(s), d, kitOf(sd, team, i), sec, { scale: 1.15, y, big: 1, ground: xOf });
  }
  // the referee: whistle to the mouth, an arm up, and away
  drawAt(scr, s > whistle && s < tap + 0.4 ? 'whistle' : 'stand', s, at(-12), kd, { look: REF, animal: sd.ref }, sec, { scale: 1.3, y: 84, big: 1 });
  // the kickers: up on their toes, the tap back, the midfielder onto it
  const mxOf = (t) => at(-34) + kd * fromRest(t - tap, 30, 0.4), mx = mxOf(s), bx = s < tap ? 80 : 80 - kd * Math.min(30, (s - tap) * 46);
  drawAt(scr, [[0, swing('stand', 'ready2', 3)], [tap - 0.06, 'stand'], [tap, runAlong(mxOf, { k: sc / BODY, n: 6, from: 'stand' })]], s, mx, kd, kitOf(sd, kt, 6), sec, { scale: sc, big: 1, y: 112, ground: mxOf });
  drawAt(scr, s < tap - 0.15 ? swing('stand', 'ready2', 3) : s < tap + 0.35 ? 'tap' : 'stand', s, at(-6), kd, kitOf(sd, kt, 9), sec, { scale: sc + 0.1, big: 1, y: 116 });
  scr.toneEllipse(Math.round(bx) + 1, 114, 3, 1, 1); ball(scr, Math.round(bx), 112, 1);
}
// A shot again from behind the net (a replay): the ball comes in from where it was struck (a shot from the shooter's
// left comes from our right), nearer and sooner the closer in it was hit; the goalkeeper, on the line beyond the mesh,
// makes the play they chose, right or wrong; and the ball goes into the net, which balloons toward us, swallows its pace
// and lets it drop; or, a miss, off the post or the bar and away (b.bonk), or past the frame.
// a place in the goal mouth from behind it: across (0 the shooter's left post … 1 their right) and up (0 the bar … 1
// the ground)
const mouth = (a, up) => [154 - a * 148, 14 + up * 98];
function netView(scr, b, k, sec, sd) {
  shotNote(scr, 'netcam');
  const e = b.e, s = k * b.dur, y0 = e.s0?.y ?? 0.5, near = clamp(1 - (100 - (e.s0?.x ?? 80)) / 30, 0, 1), goal = e.res === 'goal';
  const hit = Math.min(b.dur * 0.6, 0.35 + (1 - near) * 0.45), after = s - hit, side = b.side ?? 1;
  let [ta, tu] = GL.targetAt(e.target, side);
  if (!goal && b.bonk) { if (e.target === 'over') tu = -0.06; else ta = side ? 1.03 : -0.03; } // (onto the woodwork)
  // (in off the woodwork: onto the inside of the post nearest the target, or the underside of the bar for a high one,
  // and down and in from there a moment later)
  const inOff = goal && b.bonk, wood = inOff ? (tu < 0.3 ? mouth(clamp(ta, 0.08, 0.92), -0.02) : mouth(ta < 0.5 ? -0.01 : 1.01, tu)) : null, OFF = 0.12;
  const [ix, iy] = mouth(ta, tu), from = [clamp(80 + (0.5 - y0) * 300, -20, 180), 58 + near * 16];
  const shake = b.bonk && after > 0 && after < 0.3 ? (Math.floor(after * 24) % 2 ? 1 : -1) : 0, ag = inOff ? after - OFF : after; // (ag: since it went into the net)
  closeBack(scr, sec, b.hype, b.cheer, sd, 0);
  scr.rect(0, 54, SW, 1, W); // (the goal line, far side)
  scr.tone(6, 10, 148, 108, 1, (x, y) => (x + y * 3) % 4 === 0); // (the far side seen through the mesh: the goalkeeper and the ball, on the line, are left clear)
  // the bulge: how far the net is pushed out at the point it was hit, springing back
  const amp = !goal || ag < 0 ? 0 : 12 * Math.exp(-ag * 2.2) * Math.cos(ag * 4.5) + 4 * Math.exp(-ag * 0.8);
  const shift = (x, y) => { const dx = x - ix, dy = y - iy, d = Math.hypot(dx, dy) + 1, f = amp * Math.exp(-(d * d) / 650); return [x + (dx / d) * f, y + (dy / d) * f + f * 0.4]; };
  // the ball: from the shooter, far off and small, growing as it comes; then into the net, down, and a little roll back
  // out; or back off the woodwork the way it came; or on past the frame
  const fly = clamp(s / hit, 0, 1), arc = Math.sin(Math.PI * fly) * (e.header ? 3 : 7) * (1 - near * 0.6);
  const aim = wood || [ix, iy];
  let bx = from[0] + (aim[0] - from[0]) * fly, by = from[1] + (aim[1] - from[1]) * fly - arc, r = 1 + near * 1.5 + fly * fly * (4.5 - near * 1.5), where = fly < 0.8 ? 'far' : 'mid';
  if (inOff && after > 0 && ag < 0) { const v = after / OFF; bx = wood[0] + (ix - wood[0]) * v; by = wood[1] + (iy - wood[1]) * v; r = 6; where = 'mid'; }
  else if (ag > 0 && goal) { const after = ag, fall = Math.min(1, after / 0.6); by = iy + (108 - iy) * fall * fall; bx = ix + (80 - ix) * Math.max(0, after - 0.6) * 0.15; r = 6 - Math.min(2, Math.max(0, after - 0.6) * 2); where = 'net'; }
  else if (after > 0 && b.bonk) { const v = Math.min(1, after / 0.7); bx = ix + (from[0] - ix) * 0.45 * v + (e.target === 'over' ? 0 : (ix < 80 ? 1 : -1) * 22 * v); by = iy + (e.target === 'over' ? -26 * Math.sin(Math.PI * v) : 0) + (100 - iy) * v * v * (e.target === 'over' ? 0.2 : 0.8); r = 6 - 3.5 * v; where = 'far'; }
  else if (after > 0) { const v = 1 + after / hit; bx = from[0] + (ix - from[0]) * v; by = from[1] + (iy - from[1]) * v; r = 6 + after * 6; where = 'net'; }
  const put = () => ball(scr, Math.round(bx), Math.round(by), Math.max(1, Math.round(r)));
  if (where === 'far') put();
  // the goalkeeper: set on the line, then away to the target they picked as it is struck (a miss, they go the ball's way);
  // down where the dive leaves them
  if (e.open) drawAt(scr, 'dive', s, from[0] < 80 ? 104 : 56, from[0] < 80 ? -1 : 1, kitOf(sd, 1 - e.team, 0), sec, { scale: 1.3, big: 1, y: 72, as: 'flat' }); // (out and beaten: still down where the scorer went round them)
  else {
    const pick = e.dive || (e.target === 'over' ? 'high' : 'lowPost'), [da, du] = GL.targetAt(pick, side), [dx, dy] = mouth(da, du), kit = kitOf(sd, 1 - e.team, 0);
    const go = clamp((s - (hit - 0.3)) / 0.34, 0, 1), dir = dx < 80 ? -1 : 1, o = { scale: 2.5, big: 2, shadow: false };
    if (go <= 0) drawAt(scr, swing('crouch', 'ready', 4), s, 80, 1, kit, sec, { ...o, y: 114, view: 'back', as: 'flexBack' });
    else if (pick === 'high') drawAt(scr, 'fists', s, 80, 1, kit, sec, { ...o, y: 114, lift: Math.round(Math.sin(Math.PI * Math.min(1, (s - (hit - 0.3)) / 0.8)) * 16), view: 'back', as: 'flexBack' });
    else if (pick === 'legs') drawAt(scr, go < 1 ? 'crouch' : 'squat', s, 80, 1, kit, sec, { ...o, y: 114, view: 'back', as: 'flexBack' });
    else { const land = clamp((after - 0.15) / 0.3, 0, 1), top = Math.min(110, dy + 18); drawAt(scr, 'dive', s, 80 + dir * go * clamp(Math.abs(dx - 80) * 0.7, 16, 46), dir, kit, sec, { ...o, y: Math.round(114 + (top - 114) * go * (1 - land)), as: 'flat' }); }
  }
  if (where === 'mid') put();
  if (b.bonk) burst(scr, Math.round((wood || [ix])[0]), Math.round((wood || [0, iy])[1]), after / 0.3);
  // the net, nearest the camera: a mesh of cords, pushed out where the ball hit it
  if (goal && ag >= 0) { const [x, y] = shift(ix, iy); scr.toneEllipse(Math.round(x), Math.round(y) + 2, Math.round(7 + amp), Math.round(5 + amp * 0.6), 1); scr.toneEllipse(Math.round(x), Math.round(y) + 2, Math.round(4 + amp), Math.round(3 + amp * 0.6), 1); } // (the pocket the ball makes: deeper, darker)
  for (let gy = 12; gy <= 116; gy += 8) for (let gx = 6; gx <= 154; gx += 1) { const [x, y] = shift(gx, gy); scr.set(Math.round(x), Math.round(y), gx % 2 ? H : W); }
  for (let gx = 6; gx <= 154; gx += 8) for (let gy = 12; gy <= 116; gy += 1) { const [x, y] = shift(gx, gy); scr.set(Math.round(x), Math.round(y), gy % 2 ? H : W); }
  if (where === 'net') { const [x, y] = goal ? shift(bx, by) : [bx, by]; ball(scr, Math.round(x), Math.round(y), Math.max(1, Math.round(r))); }
  // the frame: the posts and the bar, from behind (shaking where the ball has just come off it)
  const q = shake;
  scr.rect(2 + q, 6, 4, 112, W); scr.rect(154 + q, 6, 4, 112, W); scr.rect(2, 6 + q, 156, 4, W); scr.rect(6, 9 + q, 148, 1, H); scr.rect(6, 10 + q, 148, 1, M); scr.rect(5 + q, 10, 1, 108, H); scr.rect(157 + q, 10, 1, 108, H); // (the frame, round: the light on top of the bar, its underside and the posts' far sides in shade)
}
// the shootout: from behind the kicker, the goalkeeper head on in the goal
// a goal seen head on (its mouth x, y, w wide and h high): the back of the net in the dark, its floor catching some light,
// the cords, the posts and the bar, their shadow on the grass
function goalFront(scr, x, y, w, h) {
  scr.rect(x, y, w + 1, h, K); scr.tone(x, y + h - 14, w + 1, 14, -1, (a, c) => (a + c) % 2 === 0); scr.rect(x, y + h - 6, w + 1, 6, S);
  for (let yy = y + 2; yy < y + h; yy += 4) scr.rect(x + 1, yy, w - 1, 1, yy > y + h - 16 ? M : S); for (let xx = x + 3; xx < x + w; xx += 4) scr.rect(xx, y + 1, 1, h - 1, S);
  scr.rect(x - 2, y - 2, w + 5, 3, W); scr.rect(x + 1, y, w - 1, 1, H); scr.rect(x - 2, y - 2, 3, h + 3, W); scr.rect(x + w, y - 2, 3, h + 3, W); scr.rect(x, y + 1, 1, h, H); scr.rect(x + w + 2, y + 1, 1, h, H); scr.tone(x - 5, y + h + 1, w + 12, 2, 1);
}
// A save again, close (a replay): the goalkeeper head on in his goal, set, loading, then the dive full stretch to the
// ball (up for a high one, down for one at his legs); the ball coming at him from the shooter, growing; the burst as it
// meets his gloves. Caught: clutched as he comes down. Parried: away off his hands, wide of the post.
function saveReplay(scr, b, s, sec, sd) {
  if (b.e && (b.e.snap || b.e.finish === 'redirect') && b.e.res === 'caught') return smother(scr, b, s, sec, sd);
  const D = b.dur, hit = Math.min(D * 0.55, 1.1), e = b.e, gt = b.team, kl = keeperLook(sd.tone[gt]), ka = playerOf(sd, gt, 0).animal;
  closeBack(scr, sec, b.hype, b.cheer, sd, 0); goalFront(scr, 12, 24, 136, 80);
  const [ta, tu] = GL.targetAt(e.target, b.side ?? 0), tx = 12 + ta * 136, ty = 24 + tu * 80, d = tx < 80 ? -1 : 1, go = clamp((s - (hit - 0.15)) / 0.3, 0, 1), after = s - hit;
  const side = e.target === 'high' || e.target === 'legs', pose = s < hit - 0.3 ? 'ready' : s < hit - 0.15 ? 'crouch' : e.target === 'high' ? (e.res === 'parried' ? 'tipOver' : 'fists') : e.target === 'legs' ? 'crouch' : after > 0.5 ? (e.res === 'caught' ? 'hold' : 'sprawl') : 'dive';
  // (the dive: launched from where he stands so that his gloves arrive at the ball, then down to the grass; up for a high one)
  const reach = [d * 14 * 2.6, -11 * 2.6], fall = clamp((after - 0.5) / 0.3, 0, 1), at = [tx - reach[0], ty - reach[1]];
  const kx = Math.round(side ? 80 : 80 + (at[0] - 80) * go), ky = Math.round(pose === 'fists' ? 104 - Math.sin(clamp((s - (hit - 0.15)) / 0.75, 0, 1) * Math.PI) * 14 : side || s < hit - 0.15 ? 104 : at[1] + (104 - at[1]) * (1 - go) + (104 - at[1]) * fall);
  const sideOn = pose === 'dive' || pose === 'sprawl' || pose === 'hold'; // (up off the grass with it clutched to his chest, side on)
  // (FT-6 the give: a hard shot held rocks him back into his goal a moment, the ball pulled into the body with it; a soft
  // one is taken with still hands)
  const give = e.res === 'caught' && after > 0 ? clamp(((e.pace ?? 60) - 50) / 45, 0, 1) * Math.sin(Math.PI * clamp(after / 0.35, 0, 1)) : 0;
  // FT-3 from the moment he goes for it until it is gone or gathered, the gloves are where the ball is: up for a high one,
  // down at the shins for one at his legs, out at full stretch at the end of a dive (the pose bent to meet it)
  const meet = s > hit - 0.15 && (after < 0.45 || e.res === 'caught') && pose !== 'hold' && pose !== 'sprawl', dirK = sideOn ? d : 1;
  const P0 = pose === 'ready' ? bob('ready', sec, 0, 1) : F[pose], tgt = [((tx - kx) / 2.6) * dirK, (ty - ky) / 2.6], Pm = eyesOn(meet ? reachTo(P0, 'both', tgt, { lean: 4 }) : P0, s < hit + 0.1 ? tgt : null); // (VA-6 the eyes on where it is going)
  const kj = big(scr, pose, kx, Math.round(ky - give * 3), dirK, 2.6, kl, ka, sec, { view: sideOn ? null : 'front', pose: give > 0 ? Pm.map(([x, y], i) => (i === HB || i === HF ? [x * (1 - 0.3 * give), y + 1.5 * give] : [x, y])) : Pm });
  // the ball: from the shooter toward the camera's side of the goal, growing; then held (in his gloves), or away off his hands
  const gl = [(kj[HB][0] + kj[HF][0]) / 2, Math.min(kj[HB][1], kj[HF][1])];
  // (spilled: not pushed wide but dropped, down off the gloves in front of goal and bobbling there, loose: BP-4)
  const spilt = (a) => { const t1 = 0.32, g = 104; if (a < t1) return [tx - d * a * 30, ty + (g - ty) * (a / t1) ** 2]; const q = a - t1; return [tx - d * (t1 * 30 + q * 18), g - Math.abs(Math.sin(q * 8)) * 12 * Math.exp(-q * 2.5)]; };
  const f = clamp(s / hit, 0, 1), held = pose === 'hold' ? [kx + d * 7, ky - 32] : meet ? gl : side ? [kx, ky - 30] : [kx + reach[0], ky + reach[1]], bx = after < 0 ? 80 + (tx - 80) * f : e.res === 'caught' ? held[0] : e.spill ? spilt(after)[0] : tx + d * after * 150, by = after < 0 ? 118 + (ty - 118) * f - Math.sin(Math.PI * f) * 10 : e.res === 'caught' ? held[1] : e.spill ? spilt(after)[1] : ty - after * 70;
  if (after < 0) for (let i = 1; i < 5; i++) { const q = Math.max(0, f - i * 0.05); scr.set(Math.round(80 + (tx - 80) * q), Math.round(118 + (ty - 118) * q - Math.sin(Math.PI * q) * 10), i % 2 ? W : H); } // (its trail)
  burst(scr, tx, ty, after / 0.3);
  if (bx > -6 && bx < SW + 6) ball(scr, Math.round(bx), Math.round(by), Math.max(1, Math.round(1 + f * 3)));
}
// A faceoff close up (AG-4, AG-5, AG-6), side on and running with them: the carrier across the picture with it at
// their feet, the marker in from the other way. Tackled: the slide through the ball, the carrier over it and down, then
// both up off the grass a knee at a time (never popped back up), the tackler away with it. Poked: a leg reached in and the
// ball toed away, both turning to chase it. Dodged: the step-over, the marker's weight thrown the wrong way, and the
// carrier away past them while they recover.
function duel(scr, b, s, sec, sd) {
  const D = b.dur, hit = Math.min(D * 0.45, 0.9), on = kitOf(sd, b.team, b.who ?? 9), by = kitOf(sd, 1 - b.team, b.by ?? 4), m = b.m, after = s - hit;
  // (each on the grass at a footballer's pace, the camera running with the man on the ball and pulling up after the
  // contact, so a man down on the grass stays where he went down: g*(t) where each is on the grass (pixels), screen
  // = g - pan. The carrier on it at 3 m/s or so, the marker coming in at under 2, jockeying)
  const Vc = 130, Vm = 70, Pv = Vc * 0.7, panOf = (t) => runTo(t, Pv, hit, 0.5), pan = panOf(s), P = panOf(hit), at = (x) => x + P; // (at: a place on the screen at the contact, on the grass)
  closeBack(scr, sec, b.hype, b.cheer, sd, pan); speedLines(scr, s, after < 0 ? 60 : 0);
  // (the marker arriving at his place by t1, slowing over the last quarter second; there at the contact at x)
  const arrive = (x, t1) => { const dt = Math.max(0.05, t1 - 0.25), tot = Vm * dt + Vm * 0.125; return (t) => at(x) + tot - runTo(t, Vm, dt, 0.25); };
  if (m === 'tackled') {
    // (the carrier on until the contact, then over the ball and down; the tackler in at a run and into the slide the
    // moment the man is a slide's length away, through, up a knee at a time, and away with it)
    const cg = (t) => (t < hit ? at(74) - Vc * (hit - t) : at(74) + Math.min(0.3, t - hit) * 30 * (1 - Math.min(0.3, t - hit) / 0.6));
    const tg = (t) => (t < hit ? at(98) + Vm * (hit - t) : at(98) - 20 * (1 - Math.pow(1 - clamp((t - hit) / 0.3, 0, 1), 2)) + fromRest(t - hit - 1.1, 120, 0.4));
    const crun = runAlong(cg, { n: 9 }), trun = runAlong(tg, { n: 4 });
    const ckeys = [[0, crun], [hit, crun], [hit + 0.06, 'tumble'], [hit + 0.4, 'sprawl'], [hit + 0.9, 'sprawl'], [hit + 1.2, 'upKnee'], [hit + 1.5, 'crouchUp'], [hit + 1.8, 'stand']];
    const gapAt = (t) => tg(t) - cg(t);
    const tkeys = [{ pose: trun }, { pose: 'tackle', when: (t) => gapAt(t) <= 26, blend: 0.12, windup: { secs: 0.12, kind: 'dip' }, plant: true }, { pose: 'upKnee', at: hit + 0.8, blend: 0.3 }, { pose: 'crouchUp', after: 0.25, blend: 0.22 }, { pose: 'drive', after: 0.15, blend: 0.12 }, { pose: trun, after: 0.25, blend: 0.2 }];
    const tx = tg(s) - pan, cx = cg(s) - pan, bx = after < 0 ? cx + 9 : Math.max(tx - 12, at(74) - pan + 9 - after * 40);
    drawAt(scr, ckeys, s, cx, 1, on, sec, { as: after > 0 && after < 1.2 ? 'flat' : 'run', ground: cg });
    if (s > hit - 0.4 && s < hit + 0.5) spray(scr, Math.round(tx) - 6, s, -1);
    drawAt(scr, tkeys, s, tx, after > 1.1 ? 1 : -1, by, sec, { as: s > hit - 0.4 && after < 0.8 ? 'tackle' : 'run' });
    burst(scr, at(86) - pan, FEET - 8, after / 0.3); ball(scr, Math.round(bx), FEET - 4, 3);
  } else if (m === 'poked') {
    // (the carrier checked by the poke: pulled up, cut, and after it; the marker in, set, the leg reached in, then round
    // after it too)
    const cg = (t) => at(74) - Vc * Math.max(0, hit - t) + (t > hit ? Vc * Math.min(0.25, t - hit) * (1 - Math.min(0.25, t - hit) / 0.5) : 0) + fromRest(t - hit - 0.5, 130, 0.35);
    const mg0 = arrive(98, hit - 0.2), mg = (t) => mg0(t) + fromRest(t - hit - 0.5, 130, 0.35);
    const crun = runAlong(cg, { n: 9 }), mrun = runAlong(mg, { n: 4 });
    const tkeys = [[0, mrun], [hit - 0.3, mrun], [hit - 0.2, 'ready'], [hit - 0.05, 'poke'], [hit + 0.3, 'poke'], [hit + 0.45, 'cut'], [hit + 0.6, 'drive'], [hit + 0.75, mrun]], ckeys = [[0, crun], [hit + 0.15, crun], [hit + 0.3, 'brake'], [hit + 0.5, 'cut'], [hit + 0.65, 'drive'], [hit + 0.8, crun]];
    const turn = after > 0.45, bx = after < 0 ? cg(s) - pan + 9 : at(83) - pan + after * 70, bh = after < 0 ? 0 : Math.sin(Math.min(1, after / 0.6) * Math.PI) * 6;
    drawAt(scr, ckeys, s, cg(s) - pan, 1, on, sec, { as: 'run', ground: cg });
    drawAt(scr, tkeys, s, mg(s) - pan, turn ? 1 : -1, by, sec, { as: 'run', ground: mg });
    burst(scr, at(84) - pan, FEET - 4, after / 0.25); ball(scr, Math.round(bx), Math.round(FEET - 4 - bh), 3);
  } else { // dodged: the step-over, and away
    // (the carrier slowing into the step-over, the marker set and sold the wrong way, the carrier away past him)
    const t1 = Math.max(0.05, hit - 0.45), gone = (t) => runTo(Math.min(t, hit), Vc, t1, 0.3), cg = (t) => at(74) - (gone(hit) - gone(t)) + fromRest(t - hit, 160, 0.45);
    const mg = arrive(98, hit - 0.15), sway = after > -0.2 && after < 0.6 ? Math.sin(clamp((after + 0.2) / 0.8, 0, 1) * Math.PI) * 9 : 0;
    const crun = runAlong(cg, { n: 9 }), mrun = runAlong(mg, { n: 4 });
    const ckeys = [[0, crun], [hit - 0.3, crun], [hit - 0.22, 'step1'], [hit - 0.1, 'step2'], [hit + 0.05, 'cut'], [hit + 0.22, 'drive'], [hit + 0.4, crun]];
    const tkeys = [[0, mrun], [hit - 0.25, mrun], [hit - 0.12, 'ready'], [hit + 0.1, 'tumble'], [hit + 0.45, 'crouchUp'], [hit + 0.8, 'stand']];
    drawAt(scr, tkeys, s, mg(s) - pan - sway, -1, by, sec, { as: after > -0.2 && after < 0.6 ? 'flat' : 'run', ground: mg }); // (the weight thrown the wrong way (the sway: the body over the feet, falling), then back after them)
    const px = cg(s) - pan; drawAt(scr, ckeys, s, px, 1, on, sec, { as: 'run', ground: cg }); ball(scr, Math.round(px + 9 + Math.sin(s * 14) * 2), FEET - 4, 3);
  }
}
// The keeper off his line on a corner (AG-2): out through the crowd in the box, up off one foot above them with both
// fists, the ball punched away high, and down among them
function punchClear(scr, b, s, sec, sd) {
  const hit = 0.75, after = s - hit, kl = keeperLook(sd.tone[b.team]), ka = playerOf(sd, b.team, 0).animal;
  closeBack(scr, sec, b.hype, b.cheer, sd, 0);
  for (const [x, i, lag] of [[48, 3, 0.1], [112, 9, 0.18]]) { const atk = i === 9, kt = kitOf(sd, atk ? 1 - b.team : b.team, i); drawAt(scr, [[0, 'ready2'], [hit - 0.35 + lag, 'crouchUp'], [hit - 0.12 + lag, 'leap'], [hit + 0.3, 'leap'], [hit + 0.5, 'land']], s, x, atk ? -1 : 1, kt, sec, { lift: Math.round(Math.sin(clamp((s - hit + 0.3 - lag) / 0.7, 0, 1) * Math.PI) * 12), as: 'run' }); }
  const kx = Math.round(70 + Math.min(1, s / hit) * 12), lift = Math.round(Math.sin(clamp((s - hit + 0.32) / 0.8, 0, 1) * Math.PI) * 22);
  const pose = s < hit - 0.35 ? RUN : s < hit - 0.15 ? 'crouchUp' : after < 0.35 ? 'fists' : 'land';
  big(scr, pose === RUN ? 'ready' : pose, kx, FEET - lift, 1, 2.6, kl, ka, sec, { view: pose === 'fists' ? 'front' : null });
  const top = [kx, FEET - lift - 64], f = clamp(s / hit, 0, 1), bx = after < 0 ? -10 + (top[0] + 10) * f : top[0] + after * 60, by = after < 0 ? 10 + (top[1] - 10) * f : top[1] - after * 90 + after * after * 60;
  burst(scr, top[0], top[1], after / 0.3); if (by > -6 && bx < SW + 6) ball(scr, Math.round(bx), Math.round(by), 3);
}
// A shot blocked, again close (AG-10): struck at the defender, who turns away from it, hands to the face, and it hits him
function blockedReplay(scr, b, s, sec, sd) {
  const D = b.dur, hit = Math.min(D * 0.5, 0.8), me = kitOf(sd, 1 - b.team, b.who ?? 4), after = s - hit;
  closeBack(scr, sec, b.hype, b.cheer, sd, 0);
  const keys = [[0, 'ready'], [hit - 0.18, 'flinch'], [hit + 0.15, 'flinch'], [hit + 0.25, 'tumble'], [hit + 0.6, 'squat'], [hit + 1, 'head']];
  const j = drawAt(scr, keys, s, 92, -1, me, sec, { as: 'run' }), at = [j[NECK][0] - 2, j[NECK][1] + 4];
  const f = clamp(s / hit, 0, 1), bx = after < 0 ? 10 + (at[0] - 10) * f : at[0] - after * 120, by = after < 0 ? FEET - 6 + (at[1] - FEET + 6) * f : at[1] - after * 30 + after * after * 160;
  burst(scr, at[0], at[1], after / 0.3); if (by < SH && bx > -6) ball(scr, Math.round(bx), Math.round(by), 3);
}
// A shot from close in, smothered (AG-2): the keeper off his line at the striker, growing as he comes, then down flat
// and sideways at the striker's feet, the ball gathered in to his chest
function smother(scr, b, s, sec, sd) {
  const D = b.dur, hit = Math.min(D * 0.55, 1.0), after = s - hit, gt = b.team, kl = keeperLook(sd.tone[gt]), ka = playerOf(sd, gt, 0).animal;
  closeBack(scr, sec, b.hype, b.cheer, sd, 0); goalFront(scr, 12, 24, 136, 80);
  const come = clamp(s / hit, 0, 1), z = 1.9 + come * 0.9, pose = s < hit - 0.2 ? 'ready' : after < 0.45 ? 'dive' : 'hold', d = (Math.round(b.t * 10) & 1) ? 1 : -1;
  const kx = Math.round(80 + (pose === 'ready' ? 0 : d * 10 * clamp((s - hit + 0.2) / 0.3, 0, 1))), ky = Math.round(96 + come * 14);
  big(scr, pose === 'ready' ? 'crouch' : pose, kx, ky, pose === 'ready' ? 1 : d, z, kl, ka, sec, { view: pose === 'ready' ? 'front' : null, pose: pose === 'ready' ? bob('crouch', sec, 0, 1) : undefined });
  const bx = after < 0 ? 80 + d * 18 * come : kx + d * 12, by = after < 0 ? 118 - come * 4 : ky - 18;
  burst(scr, Math.round(bx), Math.round(by), after / 0.3); ball(scr, Math.round(bx), Math.round(by), 3);
}
// A foul again, close (a replay), side on and running with them: the man on the ball across the picture with it at his
// feet, the defender coming in from the other way, then the slide along the grass with the spray off it (or, a poke, the
// lunge), through the ball and the man's legs, the burst at the contact; the man going over and sprawled, the ball loose.
function foulReplay(scr, b, s, sec, sd) {
  const D = b.dur, hit = Math.min(D * 0.55, 1.1), on = kitOf(sd, b.onTeam, b.on ?? 9), by = kitOf(sd, b.team, b.who ?? 4), poke = b.m === 'poke', after = s - hit;
  // (on the grass at a footballer's pace, the camera running with the man on the ball and pulling up after the contact,
  // as the duels are: g*(t) where each is on the grass, screen = g - pan. The defender in at a sprint and into the slide
  // a slide's length out (or, a poke, pulled up short and the leg reached in))
  const Vc = 130, Vd = 170, Pv = Vc * 0.7, panOf = (t) => runTo(t, Pv, hit, 0.5), pan = panOf(s), P = panOf(hit), at = (x) => x + P, hx = 78;
  closeBack(scr, sec, b.hype, b.cheer, sd, pan); speedLines(scr, s, after < 0 ? 70 : 0);
  const cg = (t) => (t < hit ? at(74) - Vc * (hit - t) : at(74) + 14 * (1 - Math.pow(1 - clamp((t - hit) / 0.4, 0, 1), 2)));
  const start = Math.max(0, hit - (poke ? 0.2 : 0.45)), slideV = (136 - hx) / Math.max(0.05, hit - start);
  const tg = poke ? (() => { const t1 = Math.max(0.05, start - 0.3), tot = Vd * t1 + Vd * 0.15; return (t) => at(hx + 14) + tot - runTo(Math.min(t, start), Vd, t1, 0.3); })()
    : (t) => (t < start ? at(136) + Vd * (start - t) : t < hit ? at(136) - slideV * (t - start) : at(hx) - 22 * (1 - Math.pow(1 - clamp((t - hit) / 0.4, 0, 1), 2)));
  const crun = runAlong(cg, { n: b.on ?? 9 }), trun = runAlong(tg, { n: b.who ?? 4 });
  const tkeys = poke ? [[0, trun], [start, trun], [start + 0.08, 'tap'], [hit + 0.3, 'tap'], [hit + 0.5, 'stand']] : [[0, trun], [start - 0.06, trun], [start + 0.06, 'tackle'], [hit + 0.6, 'tackle'], [hit + 0.8, 'land']];
  const ckeys = [[0, crun], [hit, crun], [hit + 0.06, 'tumble'], [hit + 0.4, 'sprawl']];
  const cx = cg(s) - pan, tx = tg(s) - pan, bx = after < 0 ? cx + 9 : at(hx) - pan + 9 - after * 110, bh = after < 0 ? 0 : Math.sin(Math.min(1, after / 0.5) * Math.PI) * 18;
  drawAt(scr, ckeys, s, cx, 1, on, sec, { as: after > 0 ? 'flat' : 'run', ground: cg });
  if (!poke && s > start && s < hit + 0.6) spray(scr, Math.round(tx) - 6, s, -1);
  drawAt(scr, tkeys, s, tx, -1, by, sec, { as: !poke && s > start - 0.06 ? 'tackle' : 'run', ground: tg });
  burst(scr, at(hx + 4) - pan, FEET - 10, after / 0.3);
  ball(scr, Math.round(bx), Math.round(FEET - 4 - bh), 3);
}
function pensView(scr, b, k, sec, sd) {
  shotNote(scr, 'pens');
  closeBack(scr, sec, b.hype, b.cheer, sd);
  const e = b.e, kt = e.team, gt = 1 - kt, s = k * b.dur, res = b.kind === 'penRes' || b.kind === 'spotRes', strike = res || s > 1.7, fly = res ? 1 : clamp((s - 1.7) / 0.5, 0, 1);
  goalFront(scr, 34, 40, 92, 52);
  scr.rect(60, 112, 41, 1, W); scr.disc(80, 113, 1, W);
  const side = e.n % 2, [ta, tu] = GL.targetAt(e.target, side), [da, du] = GL.targetAt(e.dive, side);
  const tx = 34 + ta * 92, ty = 40 + tu * 52, dx = 34 + da * 92, dy = 40 + du * 52;
  // (the time through the kick and its result: the strike at 1.7 s, the ball there by 2.2; the result picture follows the 4.6 s kick)
  const tt = res ? 4.6 + s : s, after = tt - 2.2, saved = e.res === 'saved', goal = e.res === 'goal';
  // the goalkeeper: ready on the line, then the dive at the kick; down on the grass after it; then, beaten, sat slapping
  // the grass, or, his save, up with his fists
  const kl = keeperLook(sd.tone[gt]), ka = playerOf(sd, gt, 0).animal, dived = strike && fly > 0.2, d = dx < 80 ? -1 : 1, down = clamp((after - 0.15) / 0.25, 0, 1);
  if (!dived) big(scr, 'ready', 80, 92, 1, 1.9, kl, ka, sec, { view: 'front', pose: bob('ready', sec, 0, 1) });
  else if (after > 0.9) big(scr, saved ? 'fists' : 'sat', saved ? 80 + d * 18 : 80 + d * 20, saved ? 92 : 93, saved ? 1 : d, 1.9, kl, ka, sec, saved ? { view: 'front' } : { pose: swing('sat', 'satSlap', 4)(sec) });
  else if (e.dive === 'high') big(scr, after > 0.25 ? 'land' : 'fists', 80, 88 + Math.round(down * 4), 1, 1.9, kl, ka, sec, { view: 'front' });
  else if (e.dive === 'legs') big(scr, 'crouch', 80, 92, 1, 1.9, kl, ka, sec, { view: 'front' });
  else { const y0 = Math.max(60, dy + 6); big(scr, after > 0.4 ? 'sprawl' : 'dive', Math.round(80 + d * 18), Math.round(y0 + (94 - y0) * down), d, 1.9, kl, ka, sec); }
  // the ball: on the spot, then to its target; in the net it drops to the floor of the net and rolls a touch; saved, away
  // off his hands and down; wide or over, on away
  const bx = 80 + (tx - 80) * fly, by = 113 + (ty - 113) * fly - Math.sin(Math.PI * fly) * 8, a2 = Math.max(0, after);
  const out = !res ? [bx, by] : goal ? [bx + Math.min(a2, 0.5) * 6 * (bx < 80 ? -1 : 1), Math.min(88, by + a2 * a2 * 160) - (a2 > 0.35 ? Math.round(Math.abs(Math.sin(a2 * 9)) * 3 * Math.max(0, 1 - a2)) : 0)]
    : saved ? [bx + (bx < 80 ? -1 : 1) * (14 + a2 * 60), by + 10 + a2 * a2 * 120] : [bx + (bx < 80 ? -1 : 1) * a2 * 70, by - a2 * 40];
  if (out[1] < 125 && out[0] > -4 && out[0] < SW + 4) ball(scr, Math.round(out[0]), Math.round(out[1]), 1 + Math.round((1 - fly) * 1.5));
  if (goal && res && a2 < 0.6) { for (let i = -3; i <= 3; i++) scr.set(Math.round(bx) + i, Math.round(by) + 4 + Math.round(Math.abs(i) * 0.5 * (1 - a2)), H); } // (the net bellying under it)
  // the kicker from behind: the run-up, the plant and the leg drawn back, the strike with his weight through it, the
  // follow-through; then, as he sees it go (he knows a good one, and which way the goalkeeper went), round to us with
  // his arms up and away, or his hands to his head
  const kp = playerOf(sd, kt, e.who), look = lookOf(sd, kt, e.who), kx = Math.round(strike ? 76 + Math.min(1, Math.max(0, tt - 1.7) / 0.3) * 3 : 54 + Math.min(1, s / 1.6) * 22), ky = 140;
  const knows = tt > 1.95 + (goal ? 0 : 0.2), opts = { pat: e.who ? sd.pat[kt] : null, accent: sd.accent[kt] };
  if (knows && goal) big(scr, 'stand', kx - d * Math.round(Math.min(1, (tt - 1.95) / 0.9) * 62), ky - 4, 1, 3, look, kp.animal, sec, { ...opts, view: 'front', pose: swing('roar2', 'roar1', 4)(sec) }); // (away from where the goalkeeper went, roaring)
  else if (knows) big(scr, 'stand', kx, ky, 1, 3, look, kp.animal, sec, { ...opts, view: 'back', pose: F.head });
  else big(scr, 'stand', kx, ky, 1, 3, look, kp.animal, sec, { ...opts, view: 'back', pose: tt < 1.5 ? F[RUN(sec)] : tt < 1.7 ? mix(F.step2, F.backswing, clamp((tt - 1.5) / 0.12, 0, 1)) : tt < 1.78 ? F.contact : tt < 1.88 ? F.through : F.follow });
}

// ---------- the bar and the cards ----------
// the match clock: minutes and seconds since the kick-off (on past the half's time in stoppage), ET in extra time
// the match clock with the period it is in: 1ST 23:12, 2ND 67:12, ET1 97:00, ET2 112:30; PENS in the shootout
const mmss = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n) % 60).padStart(2, '0')}`;
const clockOf = (b, f) => (b.ph > 3 ? t('tv.gl.pens') : `${t(`tv.gl.period.${b.ph}`)} ${mmss(Math.floor(GL.phaseBase(b.ph) + Math.max(0, f.clock)))}`);
// The match display, stacked in the top left-hand corner: the score on top, the home club first (BUR 1-0 PAR), the
// period and the clock under it (2ND 67:12), with the stoppage beside it once it is called (a minute before the half's
// time is up) and on through it; in the shootout, each side's kicks under that. The calls run along the bottom; LIVE
// (or REPLAY) in the top right.
// a call as the screen shows it, for a few seconds after it is made: in capitals, whole words; one too long for the
// screen's width goes onto a second line (lines joined by a newline, drawn by callStrip), the second shortened as a
// graphic shortens (ui/fitwords.js) if it is too long as well; never a word cut (A-4). '' once it has gone (Kickball's,
// DribbleHoops' and Grid Iron's too)
export const CALL_MAX = Math.floor((SW - SAFE_X * 2 + 1) / 4);
export function callLine(text, sec, callT, b, hold = 4) {
  const line = String(text).toUpperCase();
  return line && sec >= callT && sec - callT < hold && b.scene !== 'ad' ? wrapCall(line) : '';
}
// the call's strip: one line or two, centred, on a dark band. at: 'bottom' (its last line at row y, the band down to
// the bottom edge and up over the lines), 'top' (its first line at row y, the band from the top edge), 'over' (a band
// of its own from row y, growing up for a second line: over DribbleHoops' bar)
export function callStrip(scr, str, y, at = 'bottom') {
  const lines = String(str).split('\n'), n = lines.length, gap = 7;
  if (at === 'top') { scr.rect(0, 0, SW, y + 7 + (n - 1) * gap, K); scr.rect(0, y + 7 + (n - 1) * gap, SW, 1, S); lines.forEach((l, i) => centred(scr, l, y + i * gap, W)); return; }
  if (at === 'under') { scr.tone(0, y - 2, SW, 10 + (n - 1) * gap, 1); scr.rect(0, y - 2, SW, 8 + (n - 1) * gap, K); scr.rect(0, y + 6 + (n - 1) * gap, SW, 1, M); lines.forEach((l, i) => centred(scr, l, y + i * gap, W)); return; } // (a band of its own from row y down: under the bug)
  if (at === 'over') { const y0 = y - (n - 1) * gap; scr.rect(0, y0, SW, 8 + (n - 1) * gap, K); lines.forEach((l, i) => centred(scr, l, y0 + 2 + i * gap, W)); return; }
  const y0 = y - (n - 1) * gap; scr.tone(0, y0 - 4, SW, SH - y0 + 4, 1); scr.rect(0, y0 - 2, SW, SH - y0 + 2, K); scr.rect(0, y0 - 2, SW, 1, M); lines.forEach((l, i) => centred(scr, l, y0 + i * gap, W));
}
function bar(scr, f, sd, stop, sec, replay, callT) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const b = f.b, sc = b.score, top = `${sd.c[0].code} ${sc[0]}-${sc[1]} ${sd.c[1].code}`, C = chromeOf(scr); // (HL-17 a highlight's use of the overlay: chrome.js)
  const fin = b.scene === 'final' || (b.scene === 'card' && b.card === 'result');
  const ht = b.kind === 'whistle' && b.ph === 0 && f.k > 0.5 || (b.scene === 'desk' && b.kind === 'desk');
  let clk = fin ? t('tv.gl.ft') : ht ? t('tv.gl.ht') : clockOf(b, f);
  if (!fin && !ht && b.ph < 4 && f.clock >= GL.phaseLen(b.ph) - 60 && stop[b.ph]) clk += ` +${stop[b.ph]}`;
  const pens = b.ph > 3, marks = pens ? Math.max(5, ...(b.pens || [[], []]).map((p) => p.length)) : 0;
  // (the box's words inside the safe area, BC-23)
  const w = Math.max(textWidth(top), textWidth(clk), pens ? 14 + marks * 5 : 0) + 6, x = SAFE_X - 3, y = SAFE_Y - 2, h = pens ? 30 : 17;
  if (C?.bug !== false) { scr.tone(x + 1, y + 1, w, h, 1); scr.rect(x, y, w, h, K); scr.rect(x, y, w, 1, M); scr.rect(x, y + 8, w, 1, S);
  scr.text(top, x + w - 3 - textWidth(top), y + 2, W);
  scr.text(clk, x + w - 3 - textWidth(clk), y + 10, clk.includes('+') ? W : H); }
  if (pens && C?.bug !== false) for (const team of [0, 1]) {
    const row = y + 18 + team * 6; scr.text(sd.c[team].code.slice(0, 1), x + 3, row, H);
    (b.pens?.[team] || []).forEach((g, i) => { const mx = x + 10 + i * 5; scr.rect(mx, row, 4, 4, g ? W : M); if (!g) scr.line(mx, row, mx + 3, row + 3, K); });
  }
  // the call along the bottom, for a few seconds after it is made; in the shots framed low (the penalty from behind
  // the taker, the kick-off on the centre spot, the close cameras on the ball at the feet), where the ball is at the
  // foot of the picture, a band under the bug instead (A-13: never over the ball)
  const str = captionOf(C) || callLine(callText(b.call, sd), sec, callT, b), low = b.scene === 'pens' || b.scene === 'kickoff' || (b.scene === 'close' && b.close !== 'sub'); // (G6 not the substitutions: the board is up there)
  const cy = SH - SAFE_Y - 6; if (str) { if (low) callStrip(scr, str, y + h + 3, 'under'); else callStrip(scr, str, cy); }
  // live (or a replay, in the highlights)
  const rp = replay || !!C, tag = tagWord(C) || (rp ? t('tv.replay') : t('tv.live')).toUpperCase(), tx = SW - SAFE_X - textWidth(tag) - (rp ? 3 : 9) - (C?.tag === 'classic' ? 6 : 0);
  tagBox(scr, sec, tag, tx, SAFE_Y - 2, !rp); sourceMark(scr, C, tx, SAFE_Y - 2);
}
// where a mark goes beside the REPLAY tag in the top corner (its box's left edge)
const tagMark = (h) => SW - SAFE_X - textWidth(t('tv.replay').toUpperCase()) - 3 - 4 - (textWidth(h) + 6);
export function card(scr, lines) {
  // (BR-4 every card in the station's family: the logo in a band across its top, the lines under it)
  const L = lockupSize('small'), top = L.h + 2, w = Math.min(152, Math.max(L.w + 10, ...lines.map((l) => textWidth(l))) + 12), x = Math.round((SW - w) / 2), h = top + lines.length * 7 + 6, y = Math.round(60 - h / 2);
  scr.tone(x + 2, y + 2, w, h, 1); scr.rect(x, y, w, h, K); scr.rect(x, y, w, 1, W); scr.rect(x, y + 1, w, 1, M); scr.rect(x, y + h - 1, w, 1, E);
  logo(scr, Math.round((SW - L.w) / 2), y + 2, 'small'); scr.rect(x + 4, y + top, w - 8, 1, S);
  lines.forEach((l, i) => centred(scr, l, y + top + 4 + i * 7, i === 0 ? W : H));
  return { x, y, w, h, lineY: (i) => y + top + 4 + i * 7 }; // (where it is, for what goes on it: a team's mark by its name)
}
// (the cards, the calls' timing and the studio's clips are Kickball's too)
export const recText = (sd, i) => { const r = sd.records[i], f = sd.forms[i] ?? 0; return `${r ? `W${r[0]} L${r[1]}` : ''} ${t('tv.gl.form', { n: f > 0 ? `+${f}` : f })}`.trim(); };
function desk(scr, s, sec, cast, line, shot = null) {
  shotNote(scr, 'desk');
  scr.fill(K);
  studioWall(scr, sec);
  if (shot) { bigScreen(scr, sec, [], shot); anchors(scr, s, sec, cast, t('tv.bug').toUpperCase()); bottomLine(scr, line); return; } // (the studio show: its clip on the big screen, DK-5)
  scr.rect(58, 9, 45, 51, K); // (the studio's screen)
  scr.ellipse(80, 30, 18, 18, E); scr.relight(62, 12, 98, 48, (x, y) => { const dx = (x - 80) / 18, dy = (y - 30) / 18, d = dx * dx + dy * dy; if (d > 1) return 0; const l = dx * -0.5 + dy * -0.6; return l > 0.42 ? -1 : l < -0.45 ? 1 : l < -0.25 && (x + y) % 2 ? 1 : 0; }); // (the globe: lit from the upper left, its far side in shade)
  for (const ry of [6, 12]) for (let a = 0; a < 80; a++) { const x = Math.round(80 + Math.cos((a / 80) * 6.2832) * 18), y = Math.round(30 + Math.sin((a / 80) * 6.2832) * ry); scr.set(x, y, S); } scr.rect(62, 30, 37, 1, S); scr.rect(80, 12, 1, 37, S); for (let a = 0; a < 60; a++) { const x = Math.round(80 + Math.cos((a / 60) * 6.2832) * 9), y = Math.round(30 + Math.sin((a / 60) * 6.2832) * 18); scr.set(x, y, S); }
  const words = t('tuner.globall').toUpperCase(); scr.text(words, Math.round((SW - textWidth(words)) / 2), 52, W);
  anchors(scr, s, sec, cast, t('tv.bug').toUpperCase()); bottomLine(scr, line);
}

// The match's numbers with the announcers (at half time, at the end of normal time, after extra time and at the end):
// the board up on the studio's wall, the two at the desk under it. Home club on the left.
const STAT_ROWS = [['poss', (a) => a.poss], ['shots', (a) => a.shots], ['onTarget', (a) => a.onTarget], ['offTarget', (a) => a.shots - a.onTarget], ['saves', (a) => a.saves], ['passes', (a) => `${a.passesMade}/${a.passes}`],
  ['tackles', (a) => a.tackles], ['corners', (a) => a.corners], ['fouls', (a) => a.fouls], ['yellow', (a) => a.yellow], ['red', (a) => a.red], ['offsides', (a) => a.offsides]];
const STAT_PAGE = 6; // (rows a page: the board turns over halfway through)
export const statRows = (st) => STAT_ROWS.map(([k, f]) => [t(`tv.gl.stat.${k}`), String(f(st[0])), String(f(st[1]))]);
const DESK_DROP = 17;
function statsView(scr, b, k, sec, sd, cast, m) {
  shotNote(scr, 'stats');
  scr.fill(K); studioWall(scr, sec);
  const st = b.stats || GL.statsOf([]), x0 = 6, w = SW - 12, y0 = 2, h = 47, page = k < 0.5 ? 0 : 1;
  scr.tone(x0 + 2, y0 + 2, w, h, 1); scr.rect(x0, y0, w, h, K); scr.rect(x0, y0, w, 1, W); scr.rect(x0, y0 + 1, w, 1, M); scr.rect(x0, y0 + h - 1, w, 1, E);
  // the title and the score along the top, each club's code over its column
  const pens = b.title === 'pens' && m.pens ? ` (${m.pens[0]}-${m.pens[1]})` : '', head = `${t(`tv.gl.statsTitle.${b.title}`)} ${b.score[0]}-${b.score[1]}${pens}`.toUpperCase();
  scr.text(sd.c[0].code, x0 + 4, y0 + 4, W); scr.text(sd.c[1].code, x0 + w - 4 - textWidth(sd.c[1].code), y0 + 4, W); centred(scr, head, y0 + 4, H);
  scr.rect(x0 + 3, y0 + 10, w - 6, 1, S);
  statRows(st).slice(page * STAT_PAGE, (page + 1) * STAT_PAGE).forEach(([label, a, c], r) => {
    const y = y0 + 13 + r * 6;
    if (r % 2) scr.rect(x0 + 2, y - 1, w - 4, 7, S); // (every other row a tone up, to read across)
    scr.text(a, x0 + 4, y, W); scr.text(c, x0 + w - 4 - textWidth(c), y, W); centred(scr, label.toUpperCase(), y, H);
  });
  // the two at the desk in front of the board, the desk lower in the picture than at the desk's own shot so the board's
  // rows stand clear over their heads
  const pane = screen(SW, SH); pane.px.fill(255); anchors(pane, k * b.dur, sec, cast, '');
  for (let y = 0; y < SH - DESK_DROP; y++) for (let x = 0; x < SW; x++) { const c = pane.px[y * SW + x]; if (c !== 255) scr.px[(y + DESK_DROP) * SW + x] = c; }
  bottomLine(scr, b.team == null || !sd.c[b.team] ? t(`tv.gl.statsLine.${b.title}`) : t(`tv.gl.won.${m.end}`, { team: sd.c[b.team].name })); // (at the end, who won and how; a league match drawn: the stats' line, GC-7)
}
// Back from the break, before play: the score up big, the time and what comes next (the second half, extra time, penalties)
function updateView(scr, b, k, sec, sd, LU, m) {
  shotNote(scr, 'update');
  const kick = b.next === 4 ? m.first : b.next % 2 === 0 ? m.first : 1 - m.first;
  stadium(scr, b, k, sec, sd, { ball: [50, 0.5, 0], cam: 50, players: lineUp(b.next < 4 ? b.next : 0, kick, LU), noRef: false });
  const x0 = 16, w = SW - 32, y0 = 30, h = 52;
  scr.tone(x0 + 3, y0 + 3, w, h, 2); scr.rect(x0, y0, w, h, K); scr.rect(x0, y0, w, 2, W); scr.rect(x0, y0 + 2, w, 1, M); scr.rect(x0, y0 + h - 2, w, 2, E);
  centred(scr, t(`tv.gl.update.${b.next}`).toUpperCase(), y0 + 6, H);
  const a = String(b.score[0]), c = String(b.score[1]), mid = SW / 2;
  scr.text(sd.c[0].code, x0 + 6, y0 + 20, W, 2); scr.text(sd.c[1].code, x0 + w - 6 - textWidth(sd.c[1].code, 2), y0 + 20, W, 2);
  scr.text(a, Math.round(mid - 7 - textWidth(a, 3)), y0 + 17, W, 3); scr.rect(Math.round(mid) - 3, y0 + 23, 5, 2, H); scr.text(c, Math.round(mid + 6), y0 + 17, W, 3);
  const clk = b.next === 1 ? `${t('tv.gl.ht')} 45:00` : b.next === 2 ? `${t('tv.gl.ft')} 90:00` : `${t('tv.gl.aet').toUpperCase()} 120:00`;
  centred(scr, clk.toUpperCase(), y0 + 40, H);
}
// A corner, from behind the taker at the flag: the goal line running away to the goal, the box full, and the taker's
// run-up and kick, the ball away toward the box at the end of it (when the picture goes back to the stadium camera)
function cornerView(scr, b, k, sec, sd) {
  const s = k * b.dur, D = b.dur, kt = b.team, dt = 1 - kt, hit = D * 0.7, flip = (b.side ?? 0) > 0.5 ? -1 : 1, X = (x) => Math.round(flip > 0 ? x : SW - 1 - x);
  closeBack(scr, sec, b.hype, b.cheer, sd, 0);
  // the goal line from the flag at our feet away to the goal; the box's lines off it; the goal, the net behind it
  for (let i = 0; i <= 60; i++) { const u = i / 60; scr.rect(X(14 + u * 104), Math.round(118 - u * 62), 2, 1, W); }
  scr.line(X(97), 68, X(64), 71, W); scr.line(X(112), 59, X(96), 60, W);
  const g0 = X(116), g1 = X(142), gl = Math.min(g0, g1), gw = Math.abs(g1 - g0);
  scr.tone(gl + 1, 33, gw - 1, 24, 1, (x, y) => (x + y) % 2 === 0); for (let y = 35; y < 57; y += 3) scr.rect(gl + 1, y, gw - 1, 1, M);
  scr.rect(g0, 31, 2, 26, W); scr.rect(g1, 33, 1, 24, H); scr.rect(gl, 31, gw + 1, 2, W);
  // the box, crowded: attackers and defenders jostling in front of the goal, the goalkeeper on his line
  drawAt(scr, swing('ready2', 'ready', 2), s, X(129), -flip, kitOf(sd, dt, 0), sec, { scale: 0.62, y: 57, big: 1 });
  for (let n = 0; n < 10; n++) { const team = n % 2 ? dt : kt, i = n % 2 ? 2 + (n >> 1) : 6 + (n >> 1) % 5, x = X(84 + ((n * 9) % 46) + Math.round(wave(sec, 2 + n * 0.3, n) * 2)), y = 59 + ((n * 3) % 9); drawAt(scr, (q) => swing('stand', 'ready2', 3)(q + n / 3), s, x, -flip, kitOf(sd, team, i), sec, { scale: 0.55, y, big: 1 }); }
  // the flag
  const fx = X(10); scr.rect(fx, 74, 2, 45, W); scr.rect(fx + 2, 74, 1, 45, K); for (let i = 0; i < 8; i++) { const fw = 10 - i + Math.round(wave(sec, 7, i * 0.5) * 1.5); scr.rect(flip > 0 ? fx + 3 : fx - fw, 75 + i, fw, 1, i % 2 ? E : W); }
  // the taker from behind: the run-up, the strike, the follow-through; the ball on the arc, then away into the box
  // (VG-4 each corner its own way: 0 an arm raised to the box, then the long run; 1 a short, quick run from close; 2 a
  // pause stood over it, then a wide angled run in. And swung in toward goal or out away from it)
  const way = Math.floor(hash(Math.round(b.t * 10) * 7 + (b.who ?? 0) * 13) * 3), start = way === 1 ? hit * 0.55 : way === 0 ? hit * 0.38 : hit * 0.25, len = way === 1 ? 13 : way === 2 ? 30 : 26;
  const run = clamp((s - start) / Math.max(0.2, hit - start), 0, 1), kx = X(60 - len + run * len - (way === 2 ? (1 - run) * 8 : 0)), kicked = s > hit - 0.05, still = s < start;
  const pose = s > hit + 0.3 ? F.follow : s > hit + 0.08 ? F.through : kicked ? F.contact : s > hit - 0.2 ? mix(F.step2, F.backswing, clamp((s - (hit - 0.2)) / 0.12, 0, 1)) : still ? (way === 0 && s > start * 0.25 ? F.wide2 : F.stand) : F[RUN(s)];
  const bx = X(66), by = 114, f = clamp((s - hit) / Math.max(0.2, D - hit), 0, 1);
  if (!kicked) { scr.toneEllipse(bx + 1, by + 3, 3, 1, 1); ball(scr, bx, by, 2); }
  big(scr, 'stand', kx, 119, flip, 2.3, lookOf(sd, kt, b.who), playerOf(sd, kt, b.who).animal, sec, { view: 'back', pose, pat: b.who ? sd.pat[kt] : null, accent: sd.accent[kt] });
  if (kicked) { const tx = X(104), ty = 50, px = bx + (tx - bx) * f + Math.sin(Math.PI * f) * (hash(Math.round(b.t * 10) + 3) < 0.5 ? 10 : -10) * flip, py = by + (ty - by) * f - Math.sin(Math.PI * f) * 34; burst(scr, bx, by - 2, (s - hit) / 0.3); for (let i = 1; i < 5 && f > 0.05; i++) { const q = Math.max(0, f - i * 0.03); scr.set(Math.round(bx + (tx - bx) * q), Math.round(by + (ty - by) * q - Math.sin(Math.PI * q) * 34), i % 2 ? W : H); } ball(scr, Math.round(px), Math.round(py), Math.max(1, Math.round(2 - f * 1.5))); }
}
// when each beat's call was made (the line under the bar shows for a few seconds after)
export const callTimes = (bc) => { let callT = 0; return bc.beats.map((b, i) => { if (i === 0 || b.call !== bc.beats[i - 1].call) callT = b.t; return callT; }); };
// the card before a match: the game, the two sides and how each comes in
export const preCard = (scr, sd, title) => card(scr, [title.toUpperCase(), short(sd.c[0].name), recText(sd, 0), t('tv.vs').toUpperCase(), short(sd.c[1].name), recText(sd, 1)]);
// highlights as the studio show's clips, off one match's channel; the two at the desk, by name
// A studio show plays a few seconds of each of a dozen matches: it keeps those seconds, not the matches. cutTo(): a
// broadcast cut down to the beats its clips play (and a run-in before each, so where everyone stands and how long a call
// has been up come out as in the whole match), without the match's plays; the beats keep their times, so a clip is found
// in it as in the whole. (A whole Globall match held for every clip was some 38 MB a studio show.)
// (The run-in goes back at least to where that stretch of play began, after the last cut: everyone's movement is worked
// out from there, motion() above.)
export const RUN_IN = 10;
// the live picture in the corner under a replay: a third the size, above the calls
export const INSET = { w: 53, h: 40, y: 66 };
const onPitch = (b) => b.scene === 'pitch' && !!b.ball;
export function cutTo(bc, cs) {
  const B = bc.beats, keep = new Set(), at = (sec) => { let i = 0; while (i < B.length - 1 && B[i + 1].t <= sec) i++; return i; };
  const from = (i) => Math.max(0, i - RUN_IN); // (a few plays before it: everyone is where the sim had him anyway (TV-24), so a clip needs only enough before it for the ball and a slide under way) // (back to where its run of play began: everyone moves on from there as they did)
  for (const c of cs) for (let i = from(at(c.t0)); i <= Math.min(B.length - 1, at(c.t1) + 1); i++) keep.add(i);
  return { ...bc, beats: [...keep].sort((a, b) => a - b).map((i) => B[i]), match: { ...bc.match, ev: null } };
}
export const asClips = (cs, bc, make) => { if (!cs.length) return []; const ch = make(cutTo(bc, cs)); return cs.map((c) => ({ kind: 'hl', dur: c.t1 - c.t0, from: c.t0, ch })); };
export const deskNames = (cast) => ({ a: t(`packing.animal.${cast[0]}`), b: t(`packing.animal.${cast[1]}`) });
const VIEWS = { ad: (scr, b, k, sec) => commercial(scr, b, k, sec), close: closeUp, final: finalUp, kickoff: kickoffView, pens: pensView, net: netView };
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { clubs, records, forms }.
export function globallChannel(bc, who, { replay = false, cams = replay, angle = 0 } = {}) {
  const sd = sides(who), m = bc.match, cast = bc.cast || { ref: 'owl', desk: ['hog', 'fox'] }; sd.ref = cast.ref;
  const calls = callTimes(bc);
  const keys = keysOf(bc), mo = motion(bc, keys), ctxAt = (i) => ({ ...ctxOf(bc.beats, keys, i), mo, i }), LU = GL.lineups(m);
  // (the shot a beat of a highlight belongs to: its own, or the one it leads up to; the highlight's camera is chosen by it)
  const shotOf = (i) => { const B = bc.beats; for (const n of [i, i + 1, i - 1, i + 2]) if (B[n]?.kind === 'shot') return B[n]; return null; };
  // (again: the picture is a moment shown again, after a break, marked Replay)
  // (again: the picture is a moment shown again, marked Replay; field: from the replay's cameras in the ground)
  // (BC-31 a moment of the game again, from a camera in the ground: the game as it was, slowed by speed; from: its
  // first moment (broadcast seconds), s into the replay; fopt: the camera's own, fieldCam's opt)
  const again3 = (scr, from, s, speed, fopt) => paint(scr, from + s * speed, true, true, true, fopt);
  const shotBefore = (i) => { for (let n = i; n >= Math.max(0, i - 12); n--) if (bc.beats[n].kind === 'shot') return bc.beats[n]; return null; };
  const paint = (scr, sec, again, field = false, bare = false, fopt = null) => {
      const f = frame(bc, sec), { b, k } = f, view = VIEWS[b.scene];
      const live = !again && ctxAt(f.i).key; // (BC-31 a camera on the game going on)
      if (live && isLiveClose(b)) { sd.on = b.on; sd.tired = b.ph != null ? tiredAt(b.ph, f.clock) : 0; liveClose(scr, b, k, sec, sd, ctxAt(f.i)); if (!bare) bar(scr, f, sd, m.stop, sec, replay, calls[f.i]); return; }
      if (live && b.closeAt && k >= b.closeAt.a && k < b.closeAt.b) { sd.on = b.on; duelClose(scr, b, k, sec, sd, ctxAt(f.i)); if (!bare) bar(scr, f, sd, m.stop, sec, replay, calls[f.i]); return; }
      if (live && b.scene === 'kickoff' && k < 0.32) { sd.on = b.on; const mv = ctxAt(f.i).mo.at(f.i, k, sec); shotNote(scr, 'kickoff'); fieldCam(scr, b, k, sec, sd, ctxAt(f.i), null, { cam: frameOn([[52.5, PW / 2], ...mv.ps.filter((q) => Math.hypot(q.x - 50, (q.y - 0.5) * 65) < 6).map((q) => [q.x * 1.05, q.y * PW])], { wide: 3.2, h: 1.3 }), ref: false }); if (!bare) bar(scr, f, sd, m.stop, sec, replay, calls[f.i]); return; }
      if (live && b.scene === 'kickoff') { sd.on = b.on; stadium(scr, b, k, sec, sd, { ctx: ctxAt(f.i), cam: aimAt(sec) }); if (!bare) bar(scr, f, sd, m.stop, sec, replay, calls[f.i]); return; } // (then out to the stadium camera as it is played)
      if (b.live && b.replay && (b.close === 'strike' || b.scene === 'net')) { // (BC-31 the goal again, and the shot from behind the net: the game as it was, not a drawing of it)
        const sh = shotBefore(f.i);
        if (sh) {
          const s = k * b.dur, gx = sh.line ? PL : 0, out = sh.line ? 1 : -1;
          if (b.close === 'strike') again3(scr, Math.max(sh.t - 0.8, sh.t + sh.dur * 0.15 - b.dur * 0.5 * 0.55), s, 0.5, { alt: 1.7 });
          else again3(scr, sh.t + sh.dur * (sh.net ? 0.6 : 1) - b.dur * (sh.net ? 0.6 : 0.8) * 0.75, s, sh.net ? 0.6 : 0.8, { cam: camera([gx + out * 6, 1.5, PW / 2 + (sh.side ? 1.5 : -1.5)], [gx - out * 16, 0.9, PW / 2 + (sh.side ? -1 : 1)], 1.15), ref: false });
          shotNote(scr, b.scene === 'net' ? 'net' : 'close:strike');
          if (!bare) bar(scr, f, sd, m.stop, sec, true, calls[f.i]); return;
        }
      }
      { const own = { slowmo: 'slowmo', recap: 'recap', final: 'final', kickoff: 'kickoff', card: 'card', pre: 'card', ad: 'ad' }[b.scene]; if (own) shotNote(scr, own); } // (A-11 the shot's intent: the first one noted is the shot)
      sd.on = b.on; // (who is in each place now: GL-1)
      sd.tired = b.ph != null && f.clock != null ? tiredAt(b.ph, f.clock) : 0; // (VA-5 how far into the match: how worn everyone is)
      if (b.scene === 'intro') { introView(scr, b, k, sec, sd, LU); if (b.kind === 'formation') bottomLine(scr, callText(b.call, sd)); return; }
      if (b.scene === 'slowmo') { // a goal again, slowed: cued to a moment before the shot, held there, then the ball on its way slowly, from a camera in the ground
        paint(scr, b.from + Math.max(0, k * b.dur - b.hold) * b.speed, true, true); const h = t('tv.hl.slowmo').toUpperCase(), x = tagMark(h); scr.rect(x, SAFE_Y - 2, textWidth(h) + 6, 9, K); scr.text(h, x + 3, SAFE_Y, H); return;
      }
      if (b.scene === 'recap') { paint(scr, b.from + k * b.dur, true); const h = t('tv.gl.thisMatch').toUpperCase(), x = tagMark(h); scr.rect(x, SAFE_Y - 2, textWidth(h) + 6, 9, K); scr.text(h, x + 3, SAFE_Y, H); return; }
      if (b.scene === 'stats') { statsView(scr, b, k, sec, sd, cast.desk, m); return; }
      if (b.scene === 'update') { updateView(scr, b, k, sec, sd, LU, m); bar(scr, f, sd, m.stop, sec, false, Infinity); return; }
      if (b.scene === 'final' && b.wide && k * b.dur < b.wide) { // (PO-1: the stadium camera first, the winners running together)
        const into = k * b.dur, u = Math.min(1, into / (b.wide * 0.8)), hub = [b.team === 0 ? 62 : 38, 0.5];
        const ps = lineUp(0, m.first, LU).map((p) => { if (p.team !== b.team) return { ...p, key: 'stand' }; const to = [hub[0] + (hash(p.i * 13 + 5) - 0.5) * 7, hub[1] + (hash(p.i * 7 + 2) - 0.5) * 0.18]; /* (G7 a pile of them, each his own way in: not a ring) */ return { ...p, x: p.x + (to[0] - p.x) * u, y: p.y + (to[1] - p.y) * u, key: u < 1 ? (Math.floor(sec * 8 + p.i) % 2 ? 'run1' : 'run2') : Math.floor(sec * 5 + p.i) % 2 ? 'run1' : 'stand', dir: to[0] >= p.x ? 1 : -1 }; });
        stadium(scr, b, k, sec, sd, { ball: [50, 0.5, 0], cam: hub[0], players: ps }); bar(scr, f, sd, m.stop, sec, false, calls[f.i]); return;
      }
      if (b.scene === 'final' && b.wide) { const into = k * b.dur - b.wide, d = b.dur - b.wide; view(scr, { ...b, dur: d }, into / d, sec, sd); }
      else if (view && !(again && field && b.scene === 'close' && ctxAt(f.i).key)) { view(scr, b, k, sec, sd); if (b.scene === 'ad') return; } // (a camera on the game, shown again: from the ground's cameras, not the close-up's)
      else if (b.scene === 'desk') { desk(scr, k * b.dur, sec, cast.desk, `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`); return; } // (A-3 the studio: no score bug or LIVE over it, its own line carries the score)
      else if (b.scene === 'pre' || b.scene === 'walk' || b.scene === 'card') {
        // (GB-38: out of the tunnel to a line by halfway, the home side on the left; after the anthems and the introductions,
        // from the line to their places)
        const kick = m.first, lined = lineUp(0, kick, LU), u = b.scene === 'walk' ? Math.min(1, k * 1.15) : 1, row = (p) => [p.team ? 51.5 + p.i * 2.2 : 48.5 - p.i * 2.2, 0.6];
        const ps = b.scene === 'card' ? [] : lined.map((p) => { const [a, z] = b.line ? [[50 + (p.team ? 1.5 : -1.5), 1.02], row(p)] : [row(p), [p.x, p.y]], d = Math.min(1, u * (b.line ? 1 : 1)), moving = d < 1;
          return { ...p, x: a[0] + (z[0] - a[0]) * d, y: a[1] + (z[1] - a[1]) * d, key: moving ? (Math.floor(sec * (b.line ? 5 : 8) + p.i) % 2 ? 'run1' : 'run2') : 'stand', dir: b.line ? (z[0] >= a[0] ? 1 : -1) : p.dir }; });
        stadium(scr, b, k, sec, sd, { ball: [50, 0.5, 0], cam: 50, players: ps, noRef: b.scene === 'card' });
        if (b.scene === 'pre') preCard(scr, sd, t('tuner.globall'));
        if (b.scene === 'card') {
          const score = `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`;
          if (b.card === 'result') card(scr, [t('tv.gl.fulltime').toUpperCase(), score, ...(m.pens ? [t('tv.gl.onPens', { a: m.pens[0], b: m.pens[1] }).toUpperCase()] : m.end === 'et' ? [t('tv.gl.aet').toUpperCase()] : []), t('tv.gl.won.reg', { team: short(sd.c[b.team].name) }).toUpperCase()]);
          else card(scr, [t(`tv.gl.card.${b.card}`).toUpperCase(), score]);
          return; // (A-3 a full-screen card carries the score itself: no bug or LIVE over it)
        }
      } else if (!again && !cams && b.kind === 'whistle' && b.ph % 2 === 0) { // ED-1 half time: the whistle, then cut away
        const sh = shotIn(stopPlan(b.dur, HT_BANK, Math.round(b.t * 10)), k * b.dur), pl = stopPlan(b.dur, HT_BANK, Math.round(b.t * 10))[sh.n], len = pl.t1 - pl.t0;
        if (sh.name === 'tunnel') { shotNote(scr, 'close:tunnel'); tunnelView(scr, { ...b, dur: len }, sh.k * len, sec, sd); }
        else if (sh.name === 'home' || sh.name === 'away') endStand(scr, b, sec, sd, sh.name === 'home' ? 1 : 0, sh.k);
        else stadium(scr, b, k, sec, sd, { ctx: ctxAt(f.i), cam: aimAt(sec) });
      } else if (cams || field) fieldCam(scr, b, k, sec, sd, ctxAt(f.i), shotOf(f.i), fopt || { angle }); // (a highlight: from another camera)
      else stadium(scr, b, k, sec, sd, { ctx: ctxAt(f.i), cam: aimAt(sec) });
      if (!bare) bar(scr, f, sd, m.stop, sec, replay || again || !!b.replay, calls[f.i]); // (a goal again, after its celebration, is marked Replay too)
  };
  // A replay over live play (GB-37): the moment again close up, marked Replay, the match going on under it in a small
  // live picture in the bottom right-hand corner; the match display runs on with the live clock.
  const overs = replay || cams ? [] : bc.overlays || [], under = screen(SW, SH);
  const over = (scr, sec, o) => {
    if (scr.clean) return paint(scr, sec, false); // (a classic's picture: the play itself, not the replay over it, HL-14)
    sd.on = o.on;
    { // (BC-31 the save, the block, the foul again: the game as it was then, from a camera in the ground, slowed)
      const B = bc.beats; let si = -1; B.forEach((b, i) => { if (b.e === o.e && b.scene === 'pitch') si = i; }); const src = B[si];
      if (src) { const key = src.t + src.dur * (o.kind === 'foul' ? 0.4 : 0.88), win = o.dur * 0.5; again3(scr, key - win * 0.6, sec - o.t0, 0.5, { alt: 0.9 }); shotNote(scr, `close:${o.close}`); }
      else closeUp(scr, o, (sec - o.t0) / o.dur, sec, sd);
    }
    under.fill(K); paint(under, sec, false, false, true); sd.on = o.on;
    const x0 = SW - INSET.w - 3, y0 = INSET.y;
    scr.rect(x0 - 1, y0 - 1, INSET.w + 2, INSET.h + 2, W);
    for (let y = 0; y < INSET.h; y++) for (let x = 0; x < INSET.w; x++) scr.set(x0 + x, y0 + y, under.px[Math.min(SH - 1, y * 3 + 1) * SW + Math.min(SW - 1, x * 3 + 1)]);
    const tag = t('tv.live').toUpperCase(), tw = textWidth(tag) + 9; scr.rect(x0, y0, tw, 7, K); if (wave(sec, 4, 0) > -0.5) scr.disc(x0 + 3, y0 + 3, 1, W); scr.text(tag, x0 + 7, y0 + 1, W);
    const f = frame(bc, sec); bar(scr, { ...f, b: { ...f.b, call: o.call } }, sd, m.stop, sec, true, o.t0);
  };
  const overAt = (sec) => overs.find((o) => sec >= o.t0 && sec < o.t1);
  // where the ball is on the picture at sec (the highlights' close-ups frame on it and the feet round it), or null
  const focus = (sec) => {
    const f = frame(bc, sec), { b, k } = f; if (b.scene !== 'pitch' || !b.ball || cams) return null;
    const ctx = ctxAt(f.i), bp = ballAt(b, k, ctx), mv = ctx.key ? ctx.mo.at(f.i, k, sec) : null, d = mv ? mv.ball : bp, p = P(d[0], d[1], aimAt(sec));
    return [p[0], p[1]];
  };
  // CC-1, CC-2 the stadium camera holds: where it aims along the pitch, from where play has been, with a dead zone round
  // the ball and eased moves (ui/follow.js); worked out the first time it is wanted
  let track = null;
  // where the ball is drawn (the movement's: at the carrier's feet in a dribble, in flight on a pass)
  const ballNowAt = (sec) => { const f = frame(bc, sec), { b, k } = f; if (b.scene !== 'pitch' || !b.ball) return null; const c = ctxAt(f.i), mv = c?.key && c.mo ? c.mo.at(f.i, k, sec) : null; return [(mv ? mv.ball : ballAt(b, k, c))[0], b]; };
  const playAt = (sec) => { const now = ballNowAt(sec); if (!now) return null; const [x, b] = now, f = frame(bc, sec); return x + (b.e ? lookAhead(b, f.k) : 0); };
  // CC-3 the camera knows where the ball is going (the match is played already): it aims a little ahead of it, at where
  // it will be LEAD seconds on, and its dead zone shrinks as the ball speeds up (a long ball, a shot: with it at once;
  // a dribble: the calm of the dead zone)
  const LEAD = 0.5, ahead = (sec) => { const a = playAt(sec), z = playAt(sec + LEAD); return a == null ? null : z == null ? a : a + (z - a) * 0.6; };
  const deadAt = (sec) => { const a = playAt(sec), z = playAt(sec + 0.2); if (a == null || z == null) return null; const v = Math.abs(z - a) / 0.2; return clamp(9 - (v - 6) * 0.5, 2.5, 9); };
  const aimAt = (sec) => (track || (track = followTrackAhead(ahead, 0, bc.total, { dead: 9, deadAt, vmax: 32, acc: 30, lo: 24, hi: 76 })))(sec); // (CC-2 eased: up to its pace and down again by acc; worked out as far as the moment asked, the rest as it is reached)
  const house = houseOf(bc.match?.seed ?? 1, bc.finale ? 1 : 0); const light = lightOf(bc.match?.seed ?? 1, [0, -1]); // (ST-3 the sun behind the main stand: the shadows fall toward the far side)
  // (BR-2, ED-4 the station's stinger over every cut into and out of a replay: one over live play, or a goal again)
  const edges = replay || cams ? [] : [...overs.flatMap((o) => [o.t0, o.t1]), ...replayEdges(bc.beats, (b) => b.replay || b.scene === 'slowmo')].sort((a, b) => a - b);
  return { total: bc.total, finale: bc.finale, aimAt, playAt, aimTarget: ahead, deadAt, /* (CC-3: what the camera aims at and its dead zone, for the checks) */ draw: (scr, sec) => { setHouse(house); setLight(light); const o = overAt(sec); if (o) over(scr, sec, o); else paint(scr, sec, false); const u = scr.clean ? null : stingerAt(edges, sec); if (u != null) stinger(scr, u); }, focus, overAt,
    chrome: (scr, sec) => { if (scr.clean) return; const f = frame(bc, sec); if (f.b.scene === 'ad') return; bar(scr, f, sd, m.stop, sec, true, -Infinity); } }; // (HL-17 the interface alone, over a picture drawn by someone else)
}

// ---------- before a bet: the studio show ----------
// A studio show's running order (clips(n): n highlights). Also Kickball's.
// (HL-16 sport: each block leads with the league's own top plays, two of three, the less aired first; the matches made
// up for the show fill in when the library is short)
export const rundown = (clips, sport = null) => ({ add, adBreak, talk }) => { for (let c = 0; c < 4; c++) { const lib = sport ? LIBRARY.clips(sport, 2) : []; for (const x of [...lib, ...clips(3 - lib.length)]) add(x); talk(); adBreak(); talk(); } };
// Goals from other matches around the league (marked Highlights, Replay), the two announcers at the desk, and the
// commercials, round and round, as Prize Packing's (docs/GLOBALL.md, GB-9). seed: which matches and which announcers.
export function globallStudio(seed) {
  const rng = new RNG(seed >>> 0), cast = [rng.pick(ANIMALS), rng.pick(ANIMALS)];
  // (today's matches, at home and abroad, as they were played (today.js): never a match made up for the show)
  const real = rng.shuffle(todayRecs('globall')); let at = 0;
  const goals = (n) => {
    const out = [];
    while (out.length < n && at < real.length) {
      const rec = real[at++], [a, b] = rec.who?.clubs || [0, 1], bc = rec.cut || costly(`studio:${rec.key}`, () => GL.broadcast(rec.match)); // (today's, cut when it was played: derive.js)
      // (a match's goals, two at most, and one of its bookings, free kicks or corners)
      const all = rec.hl || GL.highlights(bc), set = all.filter((c) => c.kind !== 'goal'), cs = [...all.filter((c) => c.kind === 'goal').slice(0, 2), ...(set.length ? [set[rng.int(set.length)]] : [])].sort((x, y) => x.t0 - y.t0);
      out.push(...asClips(cs, bc, (cut) => globallChannel(cut, { clubs: [a, b] }, { replay: true })));
    }
    return out;
  };
  const show = studioShow(rng, rundown(goals, 'globall'),
    (scr) => { const h = t('tv.highlights').toUpperCase(), x0 = tagMark(h); scr.rect(x0, SAFE_Y - 2, textWidth(h) + 6, 9, K); scr.text(h, x0 + 3, SAFE_Y, H); },
    (scr, into, sec, line, shot) => desk(scr, into, sec, cast, t(`tv.gl.studio.${line}`, deskNames(cast)), shot));
  return { ...show, cast };
}
// (for the tests: the restarts' shapes, and a ball's way through the air or along the grass)
export { setLayout as restartShape, flown };
