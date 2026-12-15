// Grid Iron's own moves on the sport rig (docs/ANIMATION.md, "Grid Iron: the catalog"), as Kickball's are in
// kbmoves.js: poses written on the rig's joints (degrees), the hands put where they go by reaching (armTo), every pose
// set down on its lowest point, then handed to the field camera as the eleven points with the rig's own pose on them
// (toOld), so the TV's blends mix them on the rig.
//
// 1. STANDING ABOUT (61% of what is seen): a player between plays or on the sideline, as football players stand about
// (the catalog, item 1): the weight shifting from foot to foot, hands on the hips, bent over with the hands on the knees
// (more of it the more tired he is), a hand up to the chin strap, the gloves pulled tight, a clap, a word with the man
// beside him, a point at what comes next, arms folded (the sideline), the helmet in the hand (the sideline, bare). Each
// his own order and pace of them from a seed, never the same act twice running, one eased into the next over half a
// second (AN-7, AN-8). Officials and coaches have their own few (hands on the knees, arms behind the back, arms folded).
// 2. SITTING on the bench (14.6%): the thighs level, the feet flat, forearms on the knees or leaning back, the head
// down or up watching; shifting now and then.
import { pose, bodyOf, fk, armTo, held } from './body.js';
import { sited } from './bodyanim.js';
import { toOld } from './sportbody.js';
import { BUILDS } from './athlete.js';
import { hsh, smooth, mixOld, planOf, playPlan } from './idleplan.js';
import { mirrored, IDLE_SPECS, upOld, divePose } from './kbmoves.js';

const BODY = bodyOf('gridiron'), B = BUILDS.gridiron, M = BODY.L ? 23.5 / 1.85 : 12.7; // (body units a metre)
const sg = (s) => (s === 'R' ? 1 : -1);

// ---- the poses (degrees on the rig's joints; facing +x, z to his right) ----
const STAND = {
  onL: { root: { roll: 7 }, spine: { flex: 5, side: -7 }, look: { flex: -4, side: 3 }, hip: { L: { flex: 6, abd: -3 }, R: { flex: 22, abd: 12, rot: 12 } }, knee: { L: { flex: 6 }, R: { flex: 32 } }, ankle: { L: { flex: 3 }, R: { flex: 16 } }, toe: { R: { up: 16 } }, clav: { L: { elev: -4 }, R: { elev: 4 } }, shoulder: { flex: 4, abd: 12 }, elbow: { flex: 22 }, hand: 'relaxed' },
  square: { root: { tilt: 12 }, spine: { flex: 5 }, look: { flex: -5 }, hip: { flex: 26, abd: 10 }, knee: { flex: 22 }, ankle: { flex: 10 }, shoulder: { flex: 8, abd: 14 }, elbow: { flex: 28 }, hand: 'relaxed' },
  hips: { root: { roll: 5 }, spine: { flex: -2, side: -4 }, look: { flex: -6, side: 2 }, hip: { L: { flex: 6, abd: 0 }, R: { flex: 18, abd: 12, rot: 10 } }, knee: { L: { flex: 6 }, R: { flex: 26 } }, ankle: { L: { flex: 3 }, R: { flex: 12 } }, toe: { R: { up: 12 } }, hand: 'fist' },
  refReady: { root: { tilt: 16 }, spine: { flex: 10 }, look: { flex: -24 }, hip: { flex: 52, abd: 10 }, knee: { flex: 40 }, ankle: { flex: 16 }, hand: 'open' }, // (an official in the play: knees soft, the hands on the thighs, the weight forward, watching)
  knees: { root: { tilt: 30 }, spine: { flex: 16 }, look: { flex: -30 }, hip: { flex: 80, abd: 12 }, knee: { flex: 76 }, ankle: { flex: 26 }, hand: 'open' },
  strap: { spine: { flex: 3 }, look: { flex: 2 }, hip: { flex: 4, abd: 7 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 } }, elbow: { L: { flex: 20 } }, hand: { L: 'relaxed', R: 'grip' } },
  gloveA: { spine: { flex: 10 }, look: { flex: 22 }, hip: { flex: 6, abd: 8 }, knee: { flex: 10 }, ankle: { flex: 5 }, hand: { L: 'open', R: 'grip' } },
  clapA: { spine: { flex: 2 }, look: { flex: -6 }, hip: { flex: 5, abd: 8 }, knee: { flex: 12 }, ankle: { flex: 6 }, hand: 'open' },
  point: { spine: { flex: 2, twist: -8 }, look: { flex: -4, twist: -20 }, hip: { flex: 4, abd: 8 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 }, R: { flex: 92, abd: 30 } }, elbow: { L: { flex: 22 }, R: { flex: 6 } }, hand: { L: 'relaxed', R: 'point' } },
  fold: { spine: { flex: -2 }, look: { flex: -4 }, hip: { flex: 3, abd: 8 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: 'relaxed' },
  behind: { spine: { flex: -1 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: 'relaxed' },
  helmet: { spine: { flex: 2 }, look: { flex: -4 }, hip: { flex: 4, abd: 8 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 } }, elbow: { L: { flex: 22 } }, hand: { L: 'relaxed', R: 'grip' } },
  // 3. the sideline's business. The band: the horn up to the mouth, the bell forward, marking time on the beat (a knee
  // up, then the other). The camera crew: the camera on the right shoulder, the eye to it, the left hand on the lens;
  // or down on one knee for the low shot. Cheering: claps (above), a fist pumped up, both arms up.
  hornA: { spine: { flex: -4 }, look: { flex: -6 }, hip: { L: { flex: 4, abd: 6 }, R: { flex: 34, abd: 6 } }, knee: { L: { flex: 6 }, R: { flex: 50 } }, ankle: { R: { flex: -14 } }, hand: 'grip' },
  cam: { spine: { flex: 6, twist: 6 }, look: { flex: 2 }, hip: { L: { flex: 18, abd: 8 }, R: { flex: 4, abd: 10 } }, knee: { L: { flex: 22 }, R: { flex: 12 } }, ankle: { L: { flex: 10 }, R: { flex: 6 } }, hand: { L: 'grip', R: 'grip' } },
  camLow: { root: { tilt: 8 }, spine: { flex: 10 }, look: { flex: 0 }, hip: { L: { flex: 86, abd: 8 }, R: { flex: -6, abd: 6 } }, knee: { L: { flex: 92 }, R: { flex: 96 } }, ankle: { L: { flex: 6 }, R: { flex: -30 } }, hand: { L: 'grip', R: 'grip' } },
  pump: { spine: { flex: -6 }, look: { flex: -16 }, hip: { flex: 5, abd: 8 }, knee: { flex: 14 }, ankle: { flex: 8 }, shoulder: { L: { flex: 10, abd: 14 }, R: { flex: 150, abd: 30 } }, elbow: { L: { flex: 30 }, R: { flex: 40 } }, hand: { L: 'fist', R: 'fist' } },
  pumpDown: { spine: { flex: 4 }, look: { flex: -4 }, hip: { flex: 8, abd: 8 }, knee: { flex: 20 }, ankle: { flex: 10 }, shoulder: { L: { flex: 10, abd: 14 }, R: { flex: 60, abd: 30 } }, elbow: { L: { flex: 30 }, R: { flex: 110 } }, hand: { L: 'fist', R: 'fist' } },
  armsUp: { spine: { flex: -8 }, look: { flex: -24 }, hip: { flex: 4, abd: 8 }, knee: { flex: 10 }, ankle: { flex: 6 }, shoulder: { flex: 168, abd: 22 }, elbow: { flex: 12 }, hand: 'spread' },
  // 4. THE STANCES (the catalog, item 4). Three-point: feet about shoulder width, the foot on the down hand's side back,
  // knees and waist bent until the thighs and the back are nearly level, the down hand an anchor (the offence's light,
  // the defence's leaning on it, the hips higher), the eyes up; four-point: both hands down. Two-point: upright, knees
  // and waist a little bent, weight off the heels (a receiver's outside foot back; a backer square and wide, the hands
  // up). A defensive back's: staggered, the chest and chin over the toes, the hands near the hips. The passer under the
  // centre (knees flexed, the hands under him) and in the gun (upright, the hands up for the ball).
  st3: { root: { tilt: 80 }, spine: { flex: 2 }, look: { flex: -76 }, hip: { L: { flex: 122, abd: 16 }, R: { flex: 104, abd: 12 } }, knee: { L: { flex: 112 }, R: { flex: 106 } }, ankle: { L: { flex: 30 }, R: { flex: 26 } }, toe: { R: { up: 34 } }, hand: { L: 'relaxed', R: 'spread' } },
  st3D: { root: { tilt: 84 }, spine: { flex: 0 }, look: { flex: -80 }, hip: { L: { flex: 112, abd: 16 }, R: { flex: 92, abd: 12 } }, knee: { L: { flex: 98 }, R: { flex: 86 } }, ankle: { L: { flex: 30 }, R: { flex: 22 } }, toe: { L: { up: 30 }, R: { up: 44 } }, hand: { L: 'fist', R: 'spread' } },
  st4: { root: { tilt: 86 }, spine: { flex: 0 }, look: { flex: -82 }, hip: { flex: 108, abd: 16 }, knee: { flex: 96 }, ankle: { flex: 26 }, toe: { up: 40 }, hand: 'spread' },
  st2WR: { root: { tilt: 26 }, spine: { flex: 14 }, look: { flex: -32 }, hip: { L: { flex: 42, abd: 6 }, R: { flex: -6, abd: 6 } }, knee: { L: { flex: 48 }, R: { flex: 26 } }, ankle: { L: { flex: 20 }, R: { flex: 10 } }, toe: { R: { up: 28 } }, shoulder: { L: { flex: 28, abd: 10 }, R: { flex: -10, abd: 10 } }, elbow: { flex: 70 }, hand: 'open' },
  st2LB: { root: { tilt: 30 }, spine: { flex: 14 }, look: { flex: -40 }, hip: { flex: 78, abd: 20 }, knee: { flex: 80 }, ankle: { flex: 30 }, toe: { up: 16 }, shoulder: { flex: 34, abd: 18 }, elbow: { flex: 84 }, hand: 'open' },
  stDB: { root: { tilt: 26 }, spine: { flex: 12 }, look: { flex: -32 }, hip: { L: { flex: 66, abd: 10 }, R: { flex: 40, abd: 10 } }, knee: { L: { flex: 70 }, R: { flex: 56 } }, ankle: { L: { flex: 28 }, R: { flex: 22 } }, toe: { up: 22 }, shoulder: { flex: 10, abd: 14 }, elbow: { flex: 60 }, hand: 'open' },
  under: { root: { tilt: 22 }, spine: { flex: 12 }, look: { flex: -32 }, hip: { flex: 70, abd: 16 }, knee: { flex: 68 }, ankle: { flex: 26 }, hand: 'open' },
  gun: { root: { tilt: 10 }, spine: { flex: 8 }, look: { flex: -12 }, hip: { flex: 16, abd: 12 }, knee: { flex: 24 }, ankle: { flex: 12 }, hand: 'spread' },
  // 6. THE HUDDLE: bent forward in the ring, the hands on the knees, the head up to the man calling it.
  huddle: { root: { tilt: 32 }, spine: { flex: 16 }, look: { flex: -40 }, hip: { flex: 82, abd: 12 }, knee: { flex: 72 }, ankle: { flex: 25 }, hand: 'open' },
  // 7. THE LINE (Coaches Insider, the elements of pass protection; USA Football's OL fundamentals). The pass set: feet
  // outside the hips, the knees over the ankles and bent, the hips down inside the knees, the chest up and square, the
  // chin tucked, the hands up ready to punch (elbows in, thumbs up). The run block: off the ball low, the hips under,
  // the back leg driving, the hands inside on the man's chest, the head up. The rush: low, one arm long into the
  // blocker's chest, the other ripping up under.
  olSet: { root: { tilt: 26 }, spine: { flex: 6 }, look: { flex: -24 }, hip: { L: { flex: 70, abd: 24 }, R: { flex: 60, abd: 22 } }, knee: { L: { flex: 80 }, R: { flex: 70 } }, ankle: { L: { flex: 30 }, R: { flex: 26 } }, hand: 'open' },
  drive: { root: { tilt: 48 }, spine: { flex: 2 }, look: { flex: -44 }, hip: { L: { flex: 22, abd: 14 }, R: { flex: 74, abd: 12 } }, knee: { L: { flex: 26 }, R: { flex: 76 } }, ankle: { L: { flex: 10 }, R: { flex: 30 } }, toe: { L: { up: 40 } }, hand: 'spread' },
  rush: { root: { tilt: 44 }, spine: { flex: 4, twist: -10 }, look: { flex: -40 }, hip: { L: { flex: 70, abd: 12 }, R: { flex: 18, abd: 12 } }, knee: { L: { flex: 72 }, R: { flex: 22 } }, ankle: { L: { flex: 28 }, R: { flex: 8 } }, toe: { R: { up: 42 } }, hand: { L: 'spread', R: 'fist' } },
  // 8. THE PASSER (VIQTORY's drops; Fleisig et al. 1996, passing against pitching: a shorter stride and a more upright
  // trunk than a pitch, the shoulder turning early, the elbow leading through cocking and release, less trunk and knee
  // bend after). The set: up, knees soft, the ball at the chest in both hands. Cocked: side on, the front foot out a
  // short stride, the weight back, the ball up behind the head with the elbow at shoulder height, the front arm out at
  // the target. The release: square, the hand ahead of and above the throwing shoulder, the front knee braced, the back
  // heel up, the front arm pulled in. The follow: the hand on down across the body, the back leg coming through.
  qbSet: { root: { tilt: 14 }, spine: { flex: 8 }, look: { flex: -14 }, hip: { L: { flex: 46, abd: 14 }, R: { flex: 38, abd: 14 } }, knee: { L: { flex: 48 }, R: { flex: 40 } }, ankle: { flex: 18 }, hand: 'spread' },
  cock: { root: { yaw: -30, tilt: 4 }, spine: { flex: -4, twist: -34 }, look: { flex: -6, twist: 50 }, hip: { L: { flex: 34, abd: 10 }, R: { flex: -14, abd: 10 } }, knee: { L: { flex: 18 }, R: { flex: 30 } }, ankle: { L: { flex: 6 }, R: { flex: 12 } }, hand: { L: 'open', R: 'spread' } },
  // (from slow-motion footage of an NFL passer, side on: the ball taken up to the ear with both hands still on it and
  // the front elbow high before the arm separates; the release high, the arm near straight up and forward, the front
  // arm tucked to the chest, the weight on the front foot; the follow down across to the far hip, the back foot off)
  load: { root: { yaw: -24, tilt: 6 }, spine: { flex: -2, twist: -26 }, look: { flex: -8, twist: 40 }, hip: { L: { flex: 26, abd: 10 }, R: { flex: -8, abd: 10 } }, knee: { L: { flex: 18 }, R: { flex: 26 } }, ankle: { L: { flex: 6 }, R: { flex: 10 } }, hand: 'spread' },
  release: { root: { yaw: 6, tilt: 12 }, spine: { flex: 14, twist: 14 }, look: { flex: -10, twist: -12 }, hip: { L: { flex: 34, abd: 10 }, R: { flex: -22, abd: 8 } }, knee: { L: { flex: 14 }, R: { flex: 26 } }, ankle: { L: { flex: 8 }, R: { flex: -18 } }, toe: { R: { up: 44 } }, hand: { L: 'fist', R: 'open' } },
  follow: { root: { yaw: 22, tilt: 22 }, spine: { flex: 22, twist: 20 }, look: { flex: -4, twist: -24 }, hip: { L: { flex: 40, abd: 10 }, R: { flex: -8, abd: 10 } }, knee: { L: { flex: 24 }, R: { flex: 40 } }, ankle: { L: { flex: 12 }, R: { flex: -30 } }, toe: { R: { up: 50 } }, hand: { L: 'fist', R: 'relaxed' } },
  // the holder on one knee, the hands out to the spot; the punter's leg up through the ball at full extension
  holdK: { root: { tilt: 14 }, spine: { flex: 22 }, look: { flex: -26 }, hip: { L: { flex: 92, abd: 10 }, R: { flex: -4, abd: 8 } }, knee: { L: { flex: 96 }, R: { flex: 112 } }, ankle: { L: { flex: 6 }, R: { flex: -40 } }, hand: 'spread' },
  punt: { root: { tilt: -14 }, spine: { flex: -6 }, look: { flex: -14 }, hip: { L: { flex: 4, abd: 8 }, R: { flex: 104, abd: 6 } }, knee: { L: { flex: 12 }, R: { flex: 8 } }, ankle: { L: { flex: -26 }, R: { flex: -44 } }, toe: { L: { up: 40 } }, shoulder: { L: { flex: 60, abd: 40 }, R: { flex: 20, abd: 50 } }, elbow: { flex: 20 }, hand: 'open' },
  // 9 and 12. THE BALL CARRIED and THE TACKLE (USA Football: the five fights, track, prepare, connect, accelerate,
  // finish; thigh and drive). The wrap: the shoulder on the runner's thigh, the head across and up, the hips through,
  // the arms ripped up and clamped round him, the feet driving.
  wrap: { root: { tilt: 56 }, spine: { flex: 4 }, look: { flex: -50 }, hip: { L: { flex: 18, abd: 10 }, R: { flex: 70, abd: 12 } }, knee: { L: { flex: 20 }, R: { flex: 70 } }, ankle: { L: { flex: 6 }, R: { flex: 30 } }, toe: { L: { up: 44 } }, hand: 'grip' },
  // 15. THE OFFICIALS (the NFL's guide to the signals): a first down (an arm straight out toward the goal), holding
  // (a hand gripping the other wrist at the chest), interference (both hands pushed out from the shoulders), a personal
  // foul (one wrist striking the other over the head), a face mask (a hand pulling down in front of the face)
  sigFirst: { spine: { flex: -2 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, shoulder: { L: { flex: 4, abd: 12 }, R: { flex: 92, abd: 4 } }, elbow: { L: { flex: 18 }, R: { flex: 2 } }, hand: { L: 'relaxed', R: 'point' } },
  sigHold: { spine: { flex: -2 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: { L: 'fist', R: 'grip' } },
  sigPush: { spine: { flex: 2 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 8 }, ankle: { flex: 4 }, hand: 'spread' },
  sigChop: { spine: { flex: -6 }, look: { flex: -10 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: { L: 'open', R: 'open' } },
  sigMask: { spine: { flex: -2 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, shoulder: { L: { flex: 4, abd: 12 } }, elbow: { L: { flex: 18 } }, hand: { L: 'relaxed', R: 'grip' } },
  // 16. CELEBRATIONS: the spike (the ball thrown down hard, the body over it), a finger to the sky
  spike: { root: { tilt: 26 }, spine: { flex: 26 }, look: { flex: 20 }, hip: { L: { flex: 44, abd: 8 }, R: { flex: 10, abd: 8 } }, knee: { L: { flex: 50 }, R: { flex: 18 } }, ankle: { L: { flex: 20 } }, shoulder: { L: { flex: -10, abd: 34 }, R: { flex: 34, abd: 8 } }, elbow: { L: { flex: 40 }, R: { flex: 2 } }, hand: { L: 'fist', R: 'open' } },
  sky: { spine: { flex: -6 }, look: { flex: -36 }, hip: { flex: 4, abd: 8 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 10, abd: 14 }, R: { flex: 174, abd: 8 } }, elbow: { L: { flex: 30 }, R: { flex: 4 } }, hand: { L: 'fist', R: 'point' } },
  // 12 and 13, with the ball: going down on it (tucked, both arms over it, curled to the chest on his side, the coaches'
  // "lower your head and finish with the ball"); reaching it out (laid out on the chest, the ball arm straight out ahead
  // past the head for the ground, the other arm down to break the fall); the tackler's dive (not a fielder's layout: the
  // shoulder leading, the head across and up, the arms reaching low round the legs, the body behind it)
  tuckDown: { root: { tilt: 88, roll: 30 }, spine: { flex: 30 }, look: { flex: 10 }, hip: { L: { flex: 70, abd: 8 }, R: { flex: 50, abd: 8 } }, knee: { L: { flex: 90 }, R: { flex: 70 } }, ankle: { flex: -20 }, hand: { L: 'grip', R: 'grip' } },
  reachOut: { root: { tilt: 88 }, spine: { flex: -16 }, look: { flex: -44 }, hip: { flex: -4, abd: 8 }, knee: { L: { flex: 30 }, R: { flex: 14 } }, ankle: { flex: -30 }, shoulder: { L: { flex: 60, abd: 30 }, R: { flex: 172, abd: 4 } }, elbow: { L: { flex: 60 }, R: { flex: 4 } }, hand: { L: 'open', R: 'grip' } },
  diveTackle: { root: { tilt: 70 }, spine: { flex: 10 }, look: { flex: -56 }, hip: { L: { flex: -6, abd: 6 }, R: { flex: 10, abd: 6 } }, knee: { L: { flex: 26 }, R: { flex: 40 } }, ankle: { flex: -24 }, hand: 'grip' },
  // the tackle, the runner's side of it: driven back (hit head on, the upper body folded over the man in him, the feet
  // going out from under him forward); pitched forward (taken from behind, the legs bound, the trunk going over ahead
  // of them, the free arm out to the grass); on his side (from the side: rolled over toward the ground, the near arm
  // going down to it); a trip (a foot caught behind, stumbling forward on the other, the hands reaching for the grass)
  rBack: { root: { tilt: -34 }, spine: { flex: 30 }, look: { flex: 20 }, hip: { L: { flex: 64, abd: 10 }, R: { flex: 40, abd: 10 } }, knee: { L: { flex: 40 }, R: { flex: 24 } }, ankle: { flex: -16 }, shoulder: { L: { flex: 40, abd: 40 }, R: { flex: 20, abd: 20 } }, elbow: { L: { flex: 30 }, R: { flex: 60 } }, hand: 'open' },
  rFwd: { root: { tilt: 58 }, spine: { flex: 8 }, look: { flex: -40 }, hip: { L: { flex: -6, abd: 2 }, R: { flex: 4, abd: 2 } }, knee: { L: { flex: 26 }, R: { flex: 40 } }, ankle: { flex: -24 }, shoulder: { L: { flex: 110, abd: 20 }, R: { flex: 40, abd: 14 } }, elbow: { L: { flex: 20 }, R: { flex: 90 } }, hand: { L: 'spread', R: 'grip' } },
  rSide: { root: { tilt: 30, roll: 54 }, spine: { flex: 14, side: 16 }, look: { flex: -10, side: -20 }, hip: { L: { flex: 40, abd: 6 }, R: { flex: 10, abd: 20 } }, knee: { L: { flex: 60 }, R: { flex: 20 } }, ankle: { flex: -10 }, shoulder: { L: { flex: 70, abd: 60 }, R: { flex: 30, abd: 10 } }, elbow: { L: { flex: 20 }, R: { flex: 80 } }, hand: { L: 'spread', R: 'grip' } },
  rStumble: { root: { tilt: 46 }, spine: { flex: 16 }, look: { flex: -30 }, hip: { L: { flex: 70, abd: 8 }, R: { flex: -30, abd: 6 } }, knee: { L: { flex: 70 }, R: { flex: 60 } }, ankle: { L: { flex: 20 }, R: { flex: -30 } }, shoulder: { flex: 100, abd: 20 }, elbow: { flex: 20 }, hand: 'spread' },
  // the tackler's side: from behind (the chest to his back, the arms round his waist, riding him down), the trip (flat on
  // the grass, an arm out at full stretch to the ankle)
  tBehind: { root: { tilt: 40 }, spine: { flex: 10 }, look: { flex: -30 }, hip: { L: { flex: 30, abd: 10 }, R: { flex: -6, abd: 10 } }, knee: { L: { flex: 40 }, R: { flex: 24 } }, ankle: { L: { flex: 16 }, R: { flex: -10 } }, toe: { R: { up: 40 } }, hand: 'grip' },
  tTrip: { root: { tilt: 88 }, spine: { flex: -12 }, look: { flex: -40 }, hip: { flex: -2, abd: 10 }, knee: { L: { flex: 20 }, R: { flex: 50 } }, ankle: { flex: -30 }, shoulder: { L: { flex: 170, abd: 6 }, R: { flex: 80, abd: 50 } }, elbow: { L: { flex: 4 }, R: { flex: 50 } }, hand: { L: 'grip', R: 'open' } },
  // the line's fight, by the four (MX: power, speed, agility, technique), each shoved through in rhythm with the whole
  // body: the bull rush (low, both hands driving into the chest, the back leg long), the dip and rip (the inside
  // shoulder dropped under the blocker's hands, the arm ripping up), the swim (the arm over the blocker's shoulder,
  // the hips turning past), the hand fight (the hands working at the blocker's wrists, square, the feet chopping); the
  // blocker's anchor (sat down into the bull rush, the hands locked out, the hips under)
  bull: { root: { tilt: 56 }, spine: { flex: 4 }, look: { flex: -50 }, hip: { L: { flex: 76, abd: 12 }, R: { flex: 12, abd: 10 } }, knee: { L: { flex: 74 }, R: { flex: 14 } }, ankle: { L: { flex: 28 }, R: { flex: 4 } }, toe: { R: { up: 44 } }, hand: 'spread' },
  rip: { root: { tilt: 50, yaw: 14 }, spine: { flex: 10, twist: 18, side: -10 }, look: { flex: -40 }, hip: { L: { flex: 70, abd: 12 }, R: { flex: 18, abd: 10 } }, knee: { L: { flex: 76 }, R: { flex: 22 } }, ankle: { L: { flex: 30 }, R: { flex: 6 } }, toe: { R: { up: 40 } }, hand: { L: 'fist', R: 'spread' } },
  swim: { root: { tilt: 34, yaw: -20 }, spine: { flex: 6, twist: -26 }, look: { flex: -30, twist: 20 }, hip: { L: { flex: 50, abd: 14 }, R: { flex: 20, abd: 12 } }, knee: { L: { flex: 56 }, R: { flex: 26 } }, ankle: { L: { flex: 22 } }, hand: 'open' },
  fight: { root: { tilt: 34 }, spine: { flex: 8 }, look: { flex: -30 }, hip: { L: { flex: 54, abd: 20 }, R: { flex: 44, abd: 18 } }, knee: { L: { flex: 62 }, R: { flex: 52 } }, ankle: { flex: 24 }, hand: 'grip' },
  anchor: { root: { tilt: 18 }, spine: { flex: 2 }, look: { flex: -16 }, hip: { L: { flex: 74, abd: 24 }, R: { flex: 60, abd: 22 } }, knee: { L: { flex: 86 }, R: { flex: 74 } }, ankle: { L: { flex: 30 }, R: { flex: 26 } }, hand: 'spread' },
  // sitting on the bench: the thighs level, the shins down to the grass, the feet flat; forward on the knees, or back
  // ---- the matchups' moves (GM-10 MX-7 the carry: pow the stiff arm, spd the burst, agi the spin, tec the cut; the
  // sack's agi swipe at the ball; the hurried throw; the catch adjusted by the move that gets him there). Footage: the
  // cut is a plant on the outside foot, the hips sunk under the shoulders and the shin angled in, the body leaning the
  // way he goes; the burst is the shin angle and a long drive, the ball high and tight; the spin is low, the free arm
  // round as he turns his back on the tackler; the swipe is the rusher's arm brought down over the passer's throwing
  // arm, at the ball; a throw with a man on him is let go falling away, the weight on the back foot ----
  plant: { root: { tilt: 26, roll: -16 }, spine: { flex: 12, side: -8 }, look: { flex: -26, side: 12 }, hip: { L: { flex: 44, abd: 32 }, R: { flex: 72, abd: 2 } }, knee: { L: { flex: 78 }, R: { flex: 98 } }, ankle: { L: { flex: 28 }, R: { flex: 8 } }, toe: { L: { up: 20 } }, shoulder: { L: { flex: 30, abd: 52 } }, elbow: { L: { flex: 46 } }, hand: { L: 'open', R: 'grip' } },
  burst: { root: { tilt: 36 }, spine: { flex: 6 }, look: { flex: -34 }, hip: { L: { flex: 84, abd: 4 }, R: { flex: -22, abd: 4 } }, knee: { L: { flex: 96 }, R: { flex: 16 } }, ankle: { L: { flex: 20 }, R: { flex: -34 } }, toe: { R: { up: 30 } }, shoulder: { L: { flex: 64, abd: 8 } }, elbow: { L: { flex: 88 } }, hand: { L: 'open', R: 'grip' } },
  spinA: { root: { tilt: 22 }, spine: { flex: 14, twist: 18 }, look: { flex: -16, twist: -30 }, hip: { L: { flex: 34, abd: 10 }, R: { flex: 56, abd: 30 } }, knee: { L: { flex: 56 }, R: { flex: 84 } }, ankle: { L: { flex: 24 }, R: { flex: -6 } }, toe: { L: { up: 24 } }, shoulder: { L: { flex: 20, abd: 82 } }, elbow: { L: { flex: 30 } }, hand: { L: 'open', R: 'grip' } },
  hurdle: { root: { tilt: 24 }, spine: { flex: 10 }, look: { flex: -30 }, hip: { L: { flex: 96, abd: 6 }, R: { flex: -18, abd: 6 } }, knee: { L: { flex: 22 }, R: { flex: 108 } }, ankle: { L: { flex: -10 }, R: { flex: -30 } }, shoulder: { L: { flex: 90, abd: 18 } }, elbow: { L: { flex: 20 } }, hand: { L: 'open', R: 'grip' } },
  swipeA: { root: { tilt: 28, yaw: 12 }, spine: { flex: 2, twist: 16, side: -6 }, look: { flex: -22 }, hip: { L: { flex: 60, abd: 10 }, R: { flex: -8, abd: 8 } }, knee: { L: { flex: 64 }, R: { flex: 20 } }, ankle: { L: { flex: 26 }, R: { flex: -20 } }, toe: { R: { up: 30 } }, hand: 'open' },
  swipeB: { root: { tilt: 40, yaw: -8 }, spine: { flex: 14, twist: -14, side: 4 }, look: { flex: -32 }, hip: { L: { flex: 66, abd: 10 }, R: { flex: 8, abd: 8 } }, knee: { L: { flex: 70 }, R: { flex: 26 } }, ankle: { L: { flex: 28 }, R: { flex: -12 } }, hand: 'open' },
  fade: { root: { yaw: 10, tilt: -14 }, spine: { flex: -10, twist: 10 }, look: { flex: -10, twist: -10 }, hip: { L: { flex: 30, abd: 12 }, R: { flex: 26, abd: 10 } }, knee: { L: { flex: 10 }, R: { flex: 40 } }, ankle: { L: { flex: -16 }, R: { flex: 22 } }, toe: { L: { up: 30 } }, hand: { L: 'open', R: 'grip' } },
  layout: { root: { tilt: 82 }, spine: { flex: -10 }, look: { flex: -60 }, hip: { L: { flex: -8, abd: 6 }, R: { flex: 6, abd: 6 } }, knee: { L: { flex: 14 }, R: { flex: 36 } }, ankle: { flex: -30 }, hand: 'spread' },
  twist: { root: { tilt: 6, yaw: 40 }, spine: { flex: -4, twist: 40 }, look: { flex: -24, twist: 60 }, hip: { L: { flex: 20, abd: 10 }, R: { flex: 4, abd: 10 } }, knee: { L: { flex: 34 }, R: { flex: 22 } }, ankle: { L: { flex: 12 }, R: { flex: 4 } }, hand: 'spread' },
  toes: { root: { tilt: 14, roll: 10 }, spine: { flex: 10, side: 6 }, look: { flex: -10 }, hip: { L: { flex: 10, abd: 2 }, R: { flex: 4, abd: 2 } }, knee: { L: { flex: 12 }, R: { flex: 8 } }, ankle: { flex: -36 }, toe: { up: 0 }, hand: 'spread' },
  // (AN-12 a hand up for a team-mate down: bent over him, the hand down to his; then sat back pulling him up)
  helpA: { root: { tilt: 44 }, spine: { flex: 34 }, look: { flex: 36 }, hip: { L: { flex: 74, abd: 12 }, R: { flex: 52, abd: 12 } }, knee: { L: { flex: 66 }, R: { flex: 40 } }, ankle: { L: { flex: 24 }, R: { flex: 14 } }, hand: { L: 'relaxed', R: 'grip' } },
  helpB: { root: { tilt: -8 }, spine: { flex: -6 }, look: { flex: 18 }, hip: { L: { flex: 30, abd: 10 }, R: { flex: 8, abd: 10 } }, knee: { L: { flex: 34 }, R: { flex: 18 } }, ankle: { L: { flex: 18 }, R: { flex: 6 } }, hand: { L: 'relaxed', R: 'grip' } },
  sitFwd: { root: { tilt: 18 }, spine: { flex: 22 }, look: { flex: -14 }, hip: { flex: 92, abd: 12 }, knee: { flex: 92 }, ankle: { flex: 2 }, hand: 'relaxed' },
  sitBack: { root: { tilt: -6 }, spine: { flex: -4 }, look: { flex: 2 }, hip: { L: { flex: 84, abd: 14 }, R: { flex: 70, abd: 10 } }, knee: { L: { flex: 92 }, R: { flex: 64 } }, ankle: { L: { flex: 2 }, R: { flex: -10 } }, shoulder: { flex: -12, abd: 18 }, elbow: { flex: 30 }, hand: 'relaxed' },
  sitDown: { root: { tilt: 22 }, spine: { flex: 30 }, look: { flex: 26 }, hip: { flex: 94, abd: 14 }, knee: { flex: 94 }, ankle: { flex: 2 }, hand: 'relaxed' },
};
// (the other side of a pose, and the poses that differ only in where the hands go)
STAND.onR = mirrored(STAND.onL); STAND.talkA = IDLE_SPECS.talkA; STAND.talkB = IDLE_SPECS.talkB; // (a word with the man beside him: as a fielder's)
 STAND.hornB = mirrored(STAND.hornA); STAND.gloveB = STAND.gloveA; STAND.clapB = STAND.clapA;
// the hands where they go, against the pose's own body
const REACH = {
  hips: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', -0.02, 0.08, sg(s) * 0.21), [-0.3, 0, sg(s)]), Q),
  knees: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, 0.03, 0.07, sg(s) * 0.02), [0, 0, sg(s)]), Q),
  refReady: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, -0.02, 0.16, sg(s) * 0.03), [0, 0, sg(s)]), Q),
  strap: (Q, J) => armTo(Q, BODY, 'R', at(J, 'head', 0.06, -0.12, 0.05), [0.2, -1, 0.8]),
  gloveA: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'pelvis', 0.28, 0.2, 0.02), [0, -0.6, -1]), BODY, 'R', at(J, 'pelvis', 0.28, 0.22, 0.06), [0, -0.6, 1]),
  gloveB: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'pelvis', 0.28, 0.2, 0.02), [0, -0.6, -1]), BODY, 'R', at(J, 'pelvis', 0.3, 0.24, 0.16), [0, -0.6, 1]),
  clapA: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.3, -0.12, sg(s) * 0.13), [0, -1, sg(s)]), Q),
  clapB: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.32, -0.12, sg(s) * 0.02), [0, -1, sg(s)]), Q),
  fold: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.2, -0.2, -sg(s) * 0.13), [0, -0.4, sg(s)]), Q),
  behind: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', -0.2, 0.06, sg(s) * 0.04), [-0.2, -0.3, sg(s)]), Q),
  helmet: (Q, J) => armTo(Q, BODY, 'R', at(J, 'pelvis', 0.02, 0.0, 0.3), [-0.2, -0.3, 1]),
  hornA: (Q, J) => horn(Q, J), hornB: (Q, J) => horn(Q, J),
  cam: (Q, J) => camera(Q, J), camLow: (Q, J) => camera(Q, J),
  st3: (Q, J) => armTo(armTo(Q, BODY, 'R', ground(J, 'shoulderR', 0.08, 0.02), [0.2, 0.6, 1]), BODY, 'L', at(J, 'kneeL', 0.05, 0.08, 0.02), [0, 0.2, -1]),
  st3D: (Q, J) => armTo(armTo(Q, BODY, 'R', ground(J, 'shoulderR', 0.2, 0.0), [0.2, 0.6, 1]), BODY, 'L', at(J, 'kneeL', 0.18, 0.12, 0.04), [0, 0.4, -1]),
  st4: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, ground(J, `shoulder${s}`, 0.12, 0.02 * sg(s)), [0.2, 0.6, sg(s)]), Q),
  under: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', 0.42, -0.1, sg(s) * 0.03), [0, -0.5, sg(s)]), Q),
  gun: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.3, -0.16, sg(s) * 0.09), [0, -1, sg(s)]), Q),
  stDB: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', 0.14, 0.12, sg(s) * 0.22), [0, -0.5, sg(s)]), Q),
  huddle: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, 0.05, 0.08, sg(s) * 0.02), [0, 0, sg(s)]), Q),
  olSet: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.26, -0.18, sg(s) * 0.11), [-0.2, -1, sg(s) * 0.4]), Q),
  drive: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.5, -0.02, sg(s) * 0.12), [-0.2, -1, sg(s) * 0.4]), Q),
  rush: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'notch', 0.6, 0.0, -0.04), [0, -1, -0.5]), BODY, 'R', at(J, 'notch', 0.32, 0.1, 0.14), [-0.3, -1, 1]),
  qbSet: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.22, -0.12, sg(s) * 0.05), [0, -1, sg(s)]), Q),
  cock: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', -0.18, 0.08, 0.24), [-0.2, -1, 1]), BODY, 'L', at(J, 'notch', 0.46, 0.04, -0.1), [0, -1, -1]),
  load: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', -0.06, 0.02, 0.2), [-0.2, -1, 1]), BODY, 'L', at(J, 'head', 0.0, -0.02, 0.12), [0.4, -0.3, -1]),
  release: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'shoulderR', 0.34, 0.46, -0.04), [0, -1, 1]), BODY, 'L', at(J, 'notch', 0.14, -0.2, -0.12), [0, -1, -1]),
  follow: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'pelvis', 0.32, 0.02, -0.3), [0, -0.3, 1]), BODY, 'L', at(J, 'notch', 0.08, -0.24, -0.18), [0, -1, -1]),
  holdK: (Q, J) => armTo(armTo(Q, BODY, 'R', ground(J, 'shoulderR', 0.34, 0.06), [0, 0.5, 1]), BODY, 'L', at(J, 'shoulderL', 0.42, -0.28, 0.12), [0, 0, -1]),
  wrap: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.5, -0.3, -sg(s) * 0.05), [0, -1, sg(s)]), Q),
  sigHold: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'notch', 0.26, -0.2, 0.0), [0, -1, -1]), BODY, 'R', at(J, 'notch', 0.26, -0.24, 0.04), [0, -1, 1]),
  sigPush: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `shoulder${s}`, 0.5, 0.0, 0.0), [0, -1, sg(s)]), Q),
  sigChop: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'crown', 0.06, 0.2, 0.02), [0, 0.3, -1]), BODY, 'R', at(J, 'crown', 0.08, 0.3, 0.08), [0, 0.3, 1]),
  sigMask: (Q, J) => armTo(Q, BODY, 'R', at(J, 'head', 0.24, -0.08, 0.02), [0, -1, 1]),
  tuckDown: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.12, -0.22, -sg(s) * 0.02), [0, -1, sg(s)]), Q),
  diveTackle: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.55, -0.26, sg(s) * 0.12), [0, 0.2, sg(s)]), Q),
  tBehind: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.42, -0.36, -sg(s) * 0.06), [0, -0.6, sg(s)]), Q),
  bull: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.55, 0.02, sg(s) * 0.14), [-0.2, -1, sg(s) * 0.4]), Q),
  rip: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'notch', 0.5, 0.06, -0.1), [0, -1, -0.5]), BODY, 'R', at(J, 'shoulderR', 0.3, 0.35, 0.05), [-0.5, 0, 1]),
  swim: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.36, 0.14, -0.06), [-0.6, 0.6, 1]), BODY, 'L', at(J, 'notch', 0.44, -0.04, -0.16), [0, -1, -1]),
  fight: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'notch', 0.46, -0.1, -0.02), [0, -1, -1]), BODY, 'R', at(J, 'notch', 0.4, -0.02, 0.16), [0, -1, 1]),
  anchor: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.56, -0.08, sg(s) * 0.13), [-0.2, -1, sg(s) * 0.4]), Q),
  plant: (Q, J) => tuck(Q, J), burst: (Q, J) => tuck(Q, J), spinA: (Q, J) => tuck(Q, J), hurdle: (Q, J) => tuck(Q, J),
  swipeA: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.14, 0.5, 0.1), [0.3, 0.6, 1]), BODY, 'L', at(J, 'notch', 0.44, -0.12, -0.1), [0, -1, -1]),
  swipeB: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'notch', 0.56, -0.3, -0.08), [0.4, -0.6, 1]), BODY, 'L', at(J, 'notch', 0.5, -0.06, -0.14), [0, -1, -1]),
  fade: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'shoulderR', 0.3, 0.44, -0.02), [0, -1, 1]), BODY, 'L', at(J, 'notch', 0.2, -0.18, -0.16), [0, -1, -1]),
  layout: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'head', 0.5, -0.02, sg(s) * 0.07), [0, -0.3, sg(s)]), Q),
  twist: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'head', -0.12, 0.2, 0.34 + sg(s) * 0.07), [0, -1, sg(s) * 0.3]), Q),
  toes: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.42, 0.04, 0.18 + sg(s) * 0.07), [0, -1, sg(s) * 0.3]), Q),
  helpA: (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'notch', 0.5, -0.62, 0.12), [0.2, 0.4, 1]), BODY, 'L', at(J, 'kneeL', 0.08, 0.1, 0.02), [0, 0, -1]),
  helpB: (Q, J) => armTo(Q, BODY, 'R', at(J, 'notch', 0.5, -0.5, 0.08), [0, -0.4, 1]),
  sitFwd: (Q, J) => onKnees(Q, J, 0.06, 0.05, 0.04), sitDown: (Q, J) => onKnees(Q, J, 0.12, -0.02, 0.08),
};
// (the ball arm: high and tight, the hand over the point at the chest, the elbow in over the back of it, Barkley's drill)
const tuck = (Q, J) => armTo(Q, BODY, 'R', at(J, 'notch', 0.12, -0.2, 0.12), [0, -1, 1]);
// (the forearms on the knees, sat)
const onKnees = (Q, J, dx, dy, dz) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, dx, dy, -sg(s) * dz), [0, -0.3, sg(s)]), Q);
// (a camera on the right shoulder, the left hand forward on the lens)
const camera = (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.02, -0.02, 0.17), [0, -1, 1]), BODY, 'L', at(J, 'head', 0.3, -0.06, 0.12), [0, -1, -1]);
// (a horn: both hands up in front of the mouth, the right on the valves a little ahead of the left)
const horn = (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.3, -0.08, 0.04), [0, -1, 1]), BODY, 'L', at(J, 'head', 0.22, -0.1, -0.04), [0, -1, -1]);
// (a point on the grass under a joint, d metres on ahead of it and to the side)
const ground = (J, j, fwd, side) => [J[j][0] + fwd * M, 0.03 * M, J[j][2] + side * M];
const at = (J, j, ...d) => J[j].map((v, i) => v + d[i] * M); // (a point d metres off a joint)
const RIGS = new Map(), OLDS = new Map();
// a pose by name on the rig, the hands placed; a sitting one set down on its seat (the bench's height) rather than its
// lowest point, the feet flat on the grass
export function gridPose(name) {
  let Q = RIGS.get(name); if (Q) return Q;
  Q = sited(pose(STAND[name]), BODY);
  if (REACH[name]) Q = REACH[name](Q, fk(Q, BODY).joints);
  Q = held(Q); RIGS.set(name, Q); return Q;
}
// as the field camera takes poses: the eleven points with the rig's own on them
export const gridOld = (name) => { let o = OLDS.get(name); if (!o) { o = toOld(gridPose(name), BODY, B); OLDS.set(name, o); } return o; };
const G = gridOld;

// ---- standing about: the acts, by who he is ----
// (each [act, weight]; tired: hands on the knees and on the hips the more, late in a game)
const ACTS = {
  player: [['sway', 4], ['hips', 2], ['knees', 1], ['strap', 1.2], ['glove', 1.2], ['clap', 1], ['talk', 1.5], ['point', 0.8]],
  side: [['sway', 4], ['hips', 1.5], ['fold', 2], ['clap', 1.2], ['talk', 2], ['helmet', 1.5], ['point', 0.6]],
  staff: [['sway', 4], ['fold', 2.5], ['behind', 2], ['hips', 1], ['talk', 1.5], ['point', 0.5]],
  ref: [['sway', 3], ['behind', 2], ['knees', 1.2], ['hips', 1], ['fold', 0.6]],
  bench: [['sitFwd', 3], ['sitBack', 2], ['sitDown', 1.2]],
};
// one act at τ seconds into it (k: his own pace, 0.85 … 1.15); every one breathes (a small sway under it, AN-8)
function actAt(act, tau, k, seed) {
  const sway = 0.5 + 0.5 * Math.sin(tau * 0.8 * k + seed * 2.1), base = mixOld(G('onL'), G('onR'), smooth(sway));
  if (act === 'sway') return base;
  if (act === 'clap') { const c = tau < 1.8 ? 0.5 - 0.5 * Math.cos(tau * Math.PI * 2 * 2.2 * k) : 0; return mixOld(G('clapA'), G('clapB'), c); }
  if (act === 'glove') return mixOld(G('gloveA'), G('gloveB'), smooth(0.5 + 0.5 * Math.sin(tau * 4.2 * k)));
  if (act === 'talk') return mixOld(G('talkA'), G('talkB'), smooth(0.5 + 0.5 * Math.sin(tau * 3.1 * k + seed)));
  if (act === 'knees') return mixOld(G('knees'), G('square'), 0.06 + 0.06 * Math.sin(tau * 1.6 * k)); // (breathing hard, bent over)
  if (act === 'sitFwd' || act === 'sitBack' || act === 'sitDown') return mixOld(G(act), G(act === 'sitBack' ? 'sitFwd' : 'sitBack'), 0.04 + 0.04 * Math.sin(tau * 0.7 * k));
  return mixOld(G(act), base, 0.1 + 0.08 * Math.sin(tau * 0.8 * k)); // (hips, strap, point, fold, behind, helmet: held, the weight still shifting a little under it)
}
// a man standing about at sec → { pose, act }: his act, eased into from the last over half a second.
// who: 'player' (on the field between plays), 'side' (a player on the sideline), 'staff' (a coach, a trainer),
// 'ref' (an official), 'bench' (sat on the bench); tired: 0 … 1 (late in the game, a long drive)
export function standAt(sec, seed, who = 'player', tired = 0) {
  const w = ACTS[who] ? who : 'player', tr = Math.round(Math.max(0, Math.min(1, tired)) * 4) / 4, acts = ACTS[w].map(([a, x]) => [a, a === 'knees' || a === 'hips' ? x * (1 + 3 * tr) : x]);
  const S = planOf(`gi:${w}:${seed}:${tr}`, seed, acts, w === 'bench' ? { n: 16, dur0: 4, durV: 5 } : { n: 16, dur0: 2.2, durV: 2.8 });
  return playPlan(S, sec, seed, (act, tau, k) => actAt(act, tau, k, seed), w === 'bench' ? 0.9 : 0.5);
}
export const STAND_ACTS = ACTS;

// ---- 3. the sideline's business ----
// the band: marking time on the beat (two beats a second, each his own phase near the others'), the horn up
export function bandAt(sec, seed) { const ph = sec * 2 + hsh(seed) * 0.15, u = 0.5 - 0.5 * Math.cos(ph * Math.PI); return mixOld(G('hornA'), G('hornB'), smooth(u)); }
// the camera crew: the camera on the shoulder, tracking (a step's weight shift as the play goes), or down on a knee
export function crewAt(sec, seed) { const low = hsh(seed * 3.7) < 0.4; return low ? G('camLow') : mixOld(G('cam'), G('onL'), 0.08 + 0.06 * Math.sin(sec * 0.7 + seed)); }
// cheering: claps on the beat, a fist pumped, both arms up, one after another by his seed
export function cheerAt(sec, seed) {
  const k = 0.9 + 0.2 * hsh(seed * 1.3), t = sec * k + hsh(seed) * 9, slot = Math.floor(t / 2.4), tau = t - slot * 2.4, act = ['clap', 'pump', 'clap', 'arms'][Math.floor(hsh(seed * 7 + slot) * 4)];
  const pose = (a, u) => (a === 'clap' ? mixOld(G('clapA'), G('clapB'), 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 2.2)) : a === 'pump' ? mixOld(G('pumpDown'), G('pump'), smooth(0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 1.4))) : mixOld(G('armsUp'), G('square'), 0.1 + 0.1 * Math.sin(u * 5)));
  // (AN-43 each act eased in from where the last one left the body over half a second, not from a stood pose it was
  // never in: the hands jumped to the side at every change)
  const was = slot > 0 ? ['clap', 'pump', 'clap', 'arms'][Math.floor(hsh(seed * 7 + slot - 1) * 4)] : null, now = pose(act, tau);
  return tau < 0.5 && was ? mixOld(pose(was, 2.4 + tau), now, smooth(tau / 0.5)) : now;
}

// ---- 13. DOWN AND UP (the catalog, item 13) ----
// Lying is written on the rig, never converted from sticks (a body lying down converted from eleven points cannot say
// which way up it is: Kickball's lesson). On the back (driven over head on, the shoulder tackle), on the chest (wrapped
// and taken down, from behind, the dive at the legs, the pile), laid out in the air (the dive at the legs, the runner
// tumbling over); and up through the kneel, the ways up Kickball's runners and fielders use (kbmoves.js UPS: off the
// back sat up and over a knee, off the chest pushed up to hands and knees, a foot through to the kneel).
const LIE = new Map();
const lieRig = (name) => name === 'fly' ? divePose('flight') : name === 'launch' ? divePose('launch') : null;
export function lieOld(name) {
  let o = LIE.get(name); if (o) return o;
  o = name === 'back' ? upOld('back', 0) : name === 'chest' ? upOld('chest', 0) : name === 'kneelUp' ? upOld('chest', 0.5) : name === 'sitUp' ? upOld('back', 0.3) : toOld(lieRig(name), bodyOf('kickball'), BUILDS.kickball);
  LIE.set(name, o); return o;
}
// a man getting up, τ seconds in, the way he lies (on his back or his chest)
export const upFrom = (back, tau) => upOld(back ? 'back' : 'chest', tau);

// ---- 11. THE CATCH (USA Football, coaching the receiver: at the chest or above, the hands shot out with the elbows
// tucked, thumbs and forefingers in a diamond, the arms out so the ball stays in sight; below the chest, a basket with
// the pinkies together, attacking it with the hands, the knees bent for a low one; over the head, up for it) ----
const CATCH_BODY = {
  lo: { root: { tilt: 44 }, spine: { flex: 22 }, look: { flex: 20 }, hip: { L: { flex: 84, abd: 12 }, R: { flex: 50, abd: 12 } }, knee: { L: { flex: 92 }, R: { flex: 64 } }, ankle: { L: { flex: 30 }, R: { flex: 20 } }, toe: { R: { up: 30 } }, hand: 'spread' },
  mid: { root: { tilt: 10 }, spine: { flex: 6 }, look: { flex: -4 }, hip: { L: { flex: 24, abd: 8 }, R: { flex: 8, abd: 8 } }, knee: { L: { flex: 26 }, R: { flex: 16 } }, ankle: { L: { flex: 10 }, R: { flex: 6 } }, hand: 'spread' },
  hi: { root: { tilt: -2 }, spine: { flex: -10 }, look: { flex: -40 }, hip: { flex: 6, abd: 8 }, knee: { flex: 8 }, ankle: { flex: -24 }, toe: { up: 40 }, hand: 'spread' },
};
const CATCHES = new Map();
// a catch at fwd metres ahead of him and h metres up (the ball's real point): the body by the height, both hands to it
export function catchAt(fwd, h) {
  const qf = Math.round(Math.max(0.2, Math.min(0.75, fwd)) * 10) / 10, qh = Math.round(Math.max(0.15, Math.min(2.5, h)) * 10) / 10, key = `${qf}:${qh}`;
  let o = CATCHES.get(key); if (o) return o;
  let Q = sited(pose(CATCH_BODY[qh < 0.85 ? 'lo' : qh < 1.7 ? 'mid' : 'hi']), BODY); const J = fk(Q, BODY).joints;
  const tgt = [J.pelvis[0] + qf * M, qh * M, J.pelvis[2]], hiBall = qh >= 1.1; // (above the chest: thumbs in, the elbows down and in; below: the pinkies together, the elbows out)
  for (const s2 of ['L', 'R']) Q = armTo(Q, BODY, s2, [tgt[0] - 0.04 * M, tgt[1], tgt[2] + sg(s2) * 0.07 * M], hiBall ? [0, -1, sg(s2) * 0.3] : [0, -0.3, sg(s2)]);
  o = toOld(held(Q), BODY, B); CATCHES.set(key, o); if (CATCHES.size > 300) CATCHES.delete(CATCHES.keys().next().value); return o;
}
// (for the build menu's animation viewer: every pose written here, by name)
export const GRID_POSE_NAMES = Object.keys(STAND);
