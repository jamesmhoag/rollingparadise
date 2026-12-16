// Kickball on the Sports Book's TV (docs/KICKBALL.md): draws a broadcast (sport/kickball.js) at any moment, in six
// tones of green at 160 × 120. Every roll is seen from behind the roller (the standard pitch shot: out in centre field,
// a little to one side); a ball kicked into play cuts to high in the stands behind home plate, the whole diamond below,
// following the ball and the runners, and to one close camera for the moment of it (the outfield for a catch, a base
// for a close throw, the fence for a dinger). The announcers' desk has the field behind it, bright and washed out.
// Everyone is one of the twelve animals. Everything here is a function of the moment, so the same second always draws
// the same picture.
import { dust } from '../impact.js';
import { printFor } from '../kitprint.js';
import { chromeOf, captionOf, tagWord, tagBox, sourceMark } from './chrome.js';
import { stinger, stingerAt, replayEdges } from '../station.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { W, E, S, K, H, M, lighter, darker, mix, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y, HB, HF, FB, FF, HIP, screen } from '../pix.js';
import { frame } from '../../sport/packing.js';
import { ANIMALS } from '../../content/packers.js';
import * as KB from '../../sport/kickball.js';
import * as BALL from '../../sport/ball.js';
import { TEAMS, ORDER } from '../../content/teams.js';
import { TUNING } from '../../content/tuning.js';
import { BUILDS } from '../athlete.js';
import { RIG, drawSport, gaitRun, warmSport } from '../sportbody.js';
import { umpPose, rollMove, kickMove, catchUpper, groundPose, throwMove, catcherPose, divePose, reactPose, trotUpper, idleAt, readyAt, fieldOld, reachOld, upOld, upSecs } from '../kbmoves.js';
import { commercial, anchors, hash, centred, studioShow, bottomLine, bigScreen } from './packing.js';
import { DIVE } from '../animstate.js';
import { reach, byHeight } from '../fit.js';
import { tire } from '../variety.js';
import { fanShot } from './highlights.js';
import { shotNote } from '../intents.js';
import { runPoseM, cycleM, PX_M } from '../runcycle.js';
import { F as GF, sides, sprite, closeBack, drawAt, playerManner, RUN, gait, RUN_FRAMES, cycle, flow, swing, runAlong, fromRest, runTo, ball as bigBall, card, spray, burst, rundown, callTimes, recText, asClips, deskNames, blob, callLine, verbPose } from './globall.js';
import { camera, onScreen } from '../pix3d.js';
import { miniPose, drawMini } from '../kbmini.js';
import { plateOf, kickerRoutine, kickerTake, kickerTail, kickerPose, KICK_END, KICK_HOME, MIN_T, TAKE_START, shifted, spaced } from '../kbplate.js';
import { ground, stood, lineHalf, crowd, cast as castOn, setHouse, houseOf, setLight, lightOf, HOUSE } from '../fieldcam.js';
import { fitWords, wrapLine } from '../fitwords.js';
import { portrait } from '../portrait.js';
import { playerSeason } from '../../sport/form.js';
import { drawLogo, drawLogoSmall } from '../marks.js';
import { RNG, clamp } from '../../util.js';
import { t } from '../../text.js';
import { lerp, mid, pose, washOut, scoreLine, teamStudio, studioMatch } from './teamgame.js';

const wave = (s, f, ph) => Math.sin(s * f + ph);
// the poses that are Kickball's own (the rest are Globall's, by name): facing right, feet at 0
export const P = {
  wind: pose('0,-19 0,-16 0,-9 -3,-13 -5,-9 4,-13 7,-10 -1,-5 -2,0 2,-5 3,0'), // the roller: the arm drawn back
  bowl: pose('0,-14 0,-12 0,-6 -3,-9 -4,-5 3,-7 4,-2 -3,-3 -5,0 3,-3 5,0'), // … down low, letting it go along the ground
  flick: pose('0,-17 0,-14 0,-8 -3,-11 -5,-8 4,-12 8,-12 -2,-4 -3,0 2,-4 4,0'), // … side-arm, for the spin
  skip: pose('0,-18 0,-15 0,-8 -3,-13 -4,-17 3,-12 4,-7 -2,-4 -3,0 2,-4 3,0'), // … from up high, for the bounce
  punch: pose('0,-19 0,-16 0,-9 -2,-12 -1,-9 4,-15 8,-15 1,-5 1,0 -1,-5 -1,0'), // the umpire's strike
  safe: pose('0,-18 0,-15 0,-9 -5,-13 -9,-12 5,-13 9,-12 2,-5 3,0 -2,-5 -3,0'), // … arms out flat
  reach: pose('2,-18 1,-15 0,-9 3,-14 7,-15 3,-13 7,-13 3,-5 5,0 -2,-5 -4,0'), // the stretch for a throw
  mitt: pose('0,-19 0,-16 0,-9 -2,-17 -1,-21 2,-17 1,-21 1,-5 1,0 -1,-5 -1,0'), // both hands up under a fly
  chestC: pose('0,-19 0,-16 0,-9 2,-14 4,-15 2,-14 4,-15 1,-5 1,0 -1,-5 -1,0'), // (FT-2, FT-5) a liner taken at the chest
  basket: pose('1,-17 1,-14 0,-8 2,-11 4,-10 2,-11 4,-10 1,-4 2,0 -2,-4 -2,0'), // … a short one taken low, at the waist, knees bent
  toss: pose('1,-19 1,-16 0,-9 -2,-13 -4,-15 4,-15 8,-13 1,-5 2,0 -1,-5 -3,0'), // a throw let go
  // (FT-7 a throw by how far: a short one flipped sidearm from low, a long one from deep stepped into on a crow hop, the
  // body thrown after it, the arm out at full stretch)
  flip: pose('1,-17 1,-14 0,-8 -2,-11 -2,-8 4,-11 8,-10 2,-4 3,0 -2,-4 -3,0'),
  heave: pose('3,-18 2,-15 0,-9 -2,-13 -5,-13 5,-14 9,-13 3,-5 6,0 -2,-5 -5,-1'),
  // a slide, feet first (from reference): dropped into, on the backside, the figure four (the lead leg straight along the
  // dirt for the base, its foot up; the other folded under its knee), the trunk upright leaning back a little, both hands
  // up in front off the dirt
  hook: pose('-4,-12 -3,-10 0,-2 -1,-7 2,-10 -2,-7 1,-11 3,-2 5,-1 5,-2 11,-1'),
  headfirst: pose('9,-4 6,-3 0,-2 9,-3 13,-3 10,-2 15,-1 -5,-2 -9,-3 -5,-1 -10,-1'), // a slide, head first: a hand out for the base, under the tag
  tag: pose('4,-14 3,-12 0,-8 3,-9 6,-5 4,-8 9,-4 3,-4 5,0 -2,-4 -4,0'), // the ball brought down on a runner
  ram: pose('6,-13 4,-12 0,-8 5,-9 8,-8 5,-8 9,-6 3,-4 5,0 -3,-4 -6,0'), // shoulder down, into the catcher
  flat: pose('-9,-3 -6,-3 0,-2 -6,-1 -9,0 -4,-4 -2,-6 4,-4 6,0 4,-2 9,-1'), // on their back in the dirt
  pump: pose('1,-19 1,-16 0,-9 -2,-13 -3,-10 3,-17 5,-22 2,-5 4,0 -2,-5 -4,-1'), // a fist up, on the run
  // the roller's finish, by delivery: the arm on up and the back leg across behind (a roll); the arm across the body and
  // the back leg kicked out (a spin)
  bowlEnd: pose('0,-17 0,-14 0,-7 -4,-11 -7,-8 3,-15 4,-21 -1,-3 3,0 2,-4 4,0'),
  spinEnd: pose('0,-16 0,-13 0,-7 -4,-10 -7,-12 2,-11 -5,-12 -4,-3 -8,-2 2,-3 3,0'),
  arms: pose('0,-19 0,-16 0,-9 -3,-17 -4,-22 3,-17 4,-22 1,-5 2,0 -1,-5 -2,0'), // both arms up
  clap: pose('0,-19 0,-16 0,-9 -3,-13 0,-14 3,-13 0,-14 1,-5 2,0 -1,-5 -2,0'), // hands together at the chest
  yes: pose('1,-18 1,-15 0,-9 -3,-12 -4,-9 4,-12 5,-8 2,-5 3,0 -2,-5 -3,0'), // a fist pulled down by the hip
  five: pose('1,-19 1,-16 0,-9 -2,-13 -3,-10 4,-18 7,-22 1,-5 2,0 -1,-5 -2,0'), // a hand up for a high five
  // down on the ball, both hands (from reference: the feet wide, the hips back and down, the back flat and the head over
  // the ball, the glove out in front on the dirt with the bare hand above it)
  scoop: pose('4,-11 3,-10 -1,-6 3,-7 6,-1 4,-7 6,-3 -4,-4 -5,0 3,-4 4,0'),
};
// (the plays on the dirt written on the sport rig, kbmoves.js: the hook slide sat down on the backside with the lead leg
// out along the ground to the bag, the head-first slide laid out with the hands out, the runner flat on their back, and
// the stretch at first, the bag foot back and the glove leg lunged out for the throw; the sticks stay for the old figure)
P.stretch = P.reach.slice(); // (a copy of the reach's sticks: the reach itself is also the tagger's set, which stays standing)
for (const [k, g] of [['hook', 'hook'], ['headfirst', 'headfirst'], ['flat', 'flat'], ['stretch', 'stretch']]) P[k].rig = groundPose(g);
// (the catcher behind the plate, kbmoves.js: the receiving crouch, low with the thighs near level and both hands out at
// the knees; down on a ball rolling in, both hands on the dirt; the sticks are the old figure's own)
// (the diving catch on the rig, kbmoves.js: off the push foot, laid out flat with the hands together out past the
// head, down on the chest with the ball held up; the sticks are the shared dive's)
// (the dinger's reactions on the rig, kbmoves.js; the sticks are the nearest old ones)
const RX = Object.fromEntries([['hips', GF.stand], ['headHands', GF.head], ['knees', GF.squat], ['leap', GF.leap], ['reachTop', GF.wallStand], ['sky', P.yes], ['watch', GF.lookUp]].map(([k, q]) => { const c = q.slice(); c.rig = reactPose(k); return [k, c]; }));
// a fielder's lay-out τ seconds from its act (the ball reached about 0.2 s in): off the push foot, through the air, down
// on the chest and held there a moment (DIVE_DOWN) before the get-up (kbmoves.js UPS.chest)
const DIVE_DOWN = 0.45, sm3 = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
const DIVE_HIT = 0.2; // (seconds into a dive its chest meets the ground: KDIVE.flight into .chest)
const diveAt = (tau) => (tau < 0.05 ? mix(KDIVE.launch, KDIVE.flight, sm3((tau + 0.12) / 0.17)) : tau < 0.3 ? mix(KDIVE.flight, KDIVE.chest, sm3((tau - 0.05) / 0.25)) : KDIVE.chest);
const KDIVE = Object.fromEntries(['launch', 'flight', 'chest'].map((k) => { const q = DIVE[k].slice(); q.rig = divePose(k); return [k, q]; }));
P.squat = GF.crouch.slice(); P.squat.rig = catcherPose('crouch'); P.cscoop = P.scoop.slice(); P.cscoop.rig = catcherPose('scoop');
for (const n of ['set', 'setB', 'setC', 'stand', 'standB', 'standC', 'punch', 'punchB', 'out', 'foul', 'point']) { P[`u_${n}`] = GF.stand.slice(); P[`u_${n}`].rig = umpPose(n); } // (the umpire's: kbmoves.js)
for (const n of ['crouchB', 'crouchC', 'sign', 'signB', 'target', 'targetB', 'targetC', 'pull', 'receive', 'meet', 'give', 'cradle', 'roomL', 'roomR']) { P[`c_${n}`] = GF.crouch.slice(); P[`c_${n}`].rig = catcherPose(n); } // (the catcher's routine: kbplate.js)
// (a throw on the rig, its stride taken off at the release: the body is where the scene has it as the ball leaves the
// hand; yaw: turned (degrees) to where it goes, against the way the figure faces)
const pinThrow = (m, tr, yaw = 0) => (t) => { const q = m(t), at = m(tr).rig.root, out = q.slice(); Object.assign(out, q); out.rig = { ...q.rig, root: { ...q.rig.root, yaw: (q.rig.root.yaw ?? 0) + yaw, x: q.rig.root.x - at.x, z: (q.rig.root.z ?? 0) - (at.z ?? 0) } }; return out; };
// the catcher's throw (released at tr: len how far, yaw where to), by their own hand
const catcherLeft = (sd, b) => man(sd, 1 - b.kt, idOf('C', 0, sd.c[1 - b.kt])).foot === 'L';
const catcherHand = (sd, b) => (catcherLeft(sd, b) ? 4 : 6); // (the figure's point the ball is held in once the hands part: the throwing hand)
const catcherThrow = (sd, b) => (tr, len, yaw = 0) => pinThrow(throwMove(tr, len, catcherLeft(sd, b) ? 'L' : 'R'), tr, yaw);
// The kick, square to the camera (it is kicked out at us). The kicking leg is the one drawn on the right; mirrored for the
// other foot. A step in; the other foot planted beside the ball, the kicking leg drawn back with the knee bent, the
// opposite arm out for balance; the thigh through first and the shin after it; the ball met with the leg all but
// straight; the leg on through and up across the body, the body up off the planted foot; down on the kicking foot.
const KICK = {
  step: pose('0,-19 0,-16 0,-9 -4,-13 -6,-10 4,-13 5,-9 -2,-4 -3,0 2,-5 3,-3'),
  plant: pose('0,-20 0,-17 0,-9 -6,-14 -10,-12 4,-14 7,-17 -2,-4 -3,0 3,-5 5,-8'),
  swing: pose('0,-19 0,-16 0,-9 -6,-14 -9,-11 4,-13 7,-14 -2,-4 -3,0 4,-5 4,-4'),
  meet: pose('0,-18 0,-15 0,-9 -5,-13 -7,-9 4,-13 6,-11 -2,-4 -3,0 2,-4 1,0'),
  through: pose('1,-20 1,-17 0,-10 -3,-14 1,-12 5,-14 9,-12 -2,-5 -3,0 1,-8 -2,-10'),
  high: pose('1,-21 1,-18 0,-11 -2,-15 2,-14 5,-15 9,-14 -2,-6 -3,0 0,-10 -4,-14'),
  land: pose('0,-18 0,-15 0,-8 -4,-12 -5,-8 4,-12 6,-9 -3,-4 -4,-2 2,-3 2,0'),
  // (the reference: a ball kept on the ground is kicked with the body over it, the leg stopping about hip height and no
  // hop off the plant foot; a bunt is a short push of the foot, the arms barely out)
  low: pose('0,-19 0,-16 0,-9 -4,-13 -6,-10 4,-13 7,-11 -2,-4 -3,0 1,-7 0,-8'),
  push: pose('0,-19 0,-16 0,-9 -3,-13 -4,-10 3,-13 4,-10 -2,-4 -3,0 2,-4 2,-1'),
};
// how each kind of kick is swung through, after the ball is met (s past contact, pose): an airborne one on up high with
// the hop (the reference's signature: the leg near chest height, the plant foot off the ground once); a liner or a
// slice not quite as high; a grounder short and low; a bunt only pushed. Each one at its own pace (AN-7: ±12%).
const FOLLOW = {
  air: [[0, KICK.meet], [0.1, KICK.through], [0.22, KICK.high], [0.4, KICK.land]],
  line: [[0, KICK.meet], [0.1, KICK.through], [0.2, mix(KICK.through, KICK.high, 0.6)], [0.36, KICK.land]],
  low: [[0, KICK.meet], [0.1, KICK.low], [0.26, KICK.low], [0.38, 'stand']],
  push: [[0, KICK.push], [0.18, KICK.push], [0.32, 'stand']],
};
const followOf = (kind) => (kind === 'grounder' ? FOLLOW.low : kind === 'bunt' ? FOLLOW.push : kind === 'liner' || kind === 'slice' ? FOLLOW.line : FOLLOW.air);
const HOPS = new Set(['fly', 'pop', 'liner', 'slice', undefined]); // (the kicks that come off the plant foot: the airborne ones, and a whiff)
// (the umpire: a light shirt over black, to stand out against the backstop)
const REF = { skin: H, sleeve: H, suit: H, thigh: K, legs: K, shoes: K };
// (the dugout, sat: four ways of sitting each one moves through at their own pace, leaning in on the knees, sat back,
// a hand to the face, a clap; up on their feet for their side: the cheers, each their own: AN-0)
const satAs = (dx, dy, hb, hf) => { const q = GF.sat.map((p) => p.slice()); q[0] = [q[0][0] + dx, q[0][1] + dy]; q[1] = [q[1][0] + dx * 0.6, q[1][1] + dy * 0.6]; if (hb) q[4] = hb; if (hf) q[6] = hf; return q; };
const SATS = [GF.sat, satAs(2, 1, [4, -4], [5, -3]), satAs(-1, -1, [3, -8], null), GF.satSlap, satAs(1, 0, [3, -6], [3, -6])];
const SAT = (n) => flow([0, 1, 2, 3, 4].map((i) => SATS[(i + n) % 5]), 0.7 + 0.25 * hash(n * 9));
// (WALK and TROT for a pose key that goes nowhere; anyone going somewhere walks or runs by the ground they cover:
// onFoot(xOf, scale), runcycle.js through globall.js runAlong)
const WALK = gait(30), TROT = gait(44), onFoot = (xOf, scale = 3.1, o = {}) => runAlong(xOf, { k: scale / 3.1, ...o }),
  // (a run that sets off at t0: its own clock started then, so its first frame does not work out the seconds stood still
  // before it, a third of a second at the cut)
  onFootFrom = (xOf, t0, scale, o) => { const r = onFoot((t) => xOf(t + t0), scale, o); return Object.assign((q) => r(q - t0), { along: r.along, rig: r.rig }); }, BOUNCE = swing('stand', 'ready2', 3), CHEER = swing(P.clap, P.arms, 3), YES = swing(P.arms, P.yes, 3);
const FIVE = (n) => flow([P.five, P.yes, P.five, P.arms].map((q, i, a) => a[(i + n) % a.length]), 1.6 + 0.3 * hash(n));
const DUG_UP = [CHEER, YES, flow([P.clap, P.arms, P.yes, P.arms], 2.2), flow([P.yes, P.clap, P.arms], 1.8)];
DUG_UP.push(flow([P.clap, P.yes, P.clap, P.arms, P.clap], 3.2), flow([P.arms, P.clap, P.arms, P.yes], 1.4), swing(P.yes, P.clap, 4)); // (a ball game's cheering: both arms up, a clap, a fist down by the hip; not a footballer's star jump and roar)

// ---------- the match's people ----------
// who: { teams: [two team indexes], records, forms }. The home side changes tone if both wear the same.
function people(who) {
  const sd = sides({ clubs: who.teams, records: who.records, forms: who.forms }, TEAMS); sd.ix = who.teams;
  sd.small = sd.tone.map((x) => (x === 'light' ? { suit: W, legs: H, head: M } : { suit: K, legs: S, head: E }));
  return sd;
}
const man = (sd, team, id) => KB.playerOf(sd.ix[team], id);
// (a ball player's uniform: trousers to the knee, socks up to them in the side's other tone, black cleats)
const UNIFORM = { light: { skin: H, sleeve: W, suit: W, thigh: H, legs: S, shoes: K }, dark: { skin: H, sleeve: K, suit: K, thigh: E, legs: W, shoes: K } };
const COACH_ID = -2; // (a base coach: the manager's own kind, not a player's)
// (VA-3 each player in their own manner, from their speed, arm and power: ui/variety.js)
const kit = (sd, team, id) => { const p = id === COACH_ID ? null : man(sd, team, id); return { side: team, id, look: UNIFORM[sd.tone[team]], pat: sd.pat[team], accent: sd.accent[team], print: p ? printFor(sd.c[team], p, sd.tone[team] === 'light') : null, animal: id === COACH_ID ? TEAMS[sd.ix[team]].manager : p.animal, build: 'kickball', manner: p ? tire(playerManner(p, { speed: p.spd, power: Math.min(1, p.pow / 1.1), bulk: Math.min(1, p.pow / 1.2) }), (sd.tired ?? 0) * (team === sd.ft && id === sd.rl ? 2.4 : 1)) : null }; }; // (VA-5 worn by the innings: the roller most)
const official = (animal) => ({ look: REF, animal, build: 'kickball' });
// who plays a position for the side in the field, with this roller on the strip
const idOf = (pos, rl, tm) => (pos === 'R' ? rl : tm.squad.findIndex((x) => x.pos === pos)); // (tm: the side's team: each fields its order its own way)
const short = (s) => fitWords(String(s).toUpperCase(), 18); // (whole words: A-4)
function callText(call, sd) {
  if (!call) return '';
  const tm = sd.c[call.team ?? 0], p = call.who != null && call.who >= 0 ? man(sd, call.team ?? 0, call.who) : null;
  return t(call.key, { name: p ? p.name : '', team: tm.name, code: tm.code, n: call.n ?? 0 });
}

// ---------- the camera behind the roller ----------
// Out in centre field, a little to one side: the roller near and big with their back to us, the plate beyond with the
// kicker beside it, the catcher and the umpire behind, the backstop and the crowd behind them; the next kicker on deck.
const PLATE = [98, 71], HAND = [66, 108];
// The crowd is the home side's (the second team's). → what it is doing over a beat:
//   fill: how much of it is still there (it thins when the visitors are well ahead late, and leaves when they have won);
//   up: how much of it is on its feet (its own side's moments: a big kick, a double play, its roller going off);
//   clap: together, in time: its own booper up with runners on and the game tied or to be won back;
//   jeer: the other side's dinger or good play: nobody up, a grumble through it;
//   wave: in the seventh, a wave going round the park: where it is (0 … 1, left to right as we see it), or null.
function crowdOf(b, sec) {
  if (!b.score) return CALM;
  const lead = b.score[0] - b.score[1], fin = b.scene === 'final' || b.card === 'result', mine = b.cheer === 1;
  const fill = fin ? (b.team === 0 ? clamp(0.75 - (sec % 60) * 0.02, 0.25, 0.75) : 1) : b.inn >= 8 && lead >= 3 ? clamp(1 - (lead - 2) * 0.1 - (b.inn - 8) * 0.12, 0.45, 1) : 1;
  const urge = !fin && b.scene === 'roll' && b.kt === 1 && lead >= 0 && lead <= 3 && b.on.some((x) => x >= 0) && b.slot >= 2 && b.slot <= 4;
  const lap = sec % 14;
  return { fill, up: mine ? b.hype : 0, clap: urge && !mine, jeer: b.cheer === 0 && b.hype > 0.6, wave: b.inn === 7 && !fin && lap < 5 ? lap / 5 : null };
}
const CALM = { fill: 1, up: 0, clap: false, jeer: false, wave: null };
// one of the crowd: there or gone home, up or sat (r, r2: their own two numbers; at: where round the park, 0 … 1)
const fan = (cr, sec, r, r2, at) => { const there = r2 < cr.fill; return { there, up: there && ((cr.up > 0.5 && r < cr.up * 0.7 && wave(sec, 6 + r * 4, r * 9) > 0) || (cr.clap && r < 0.6 && wave(sec, 9, 0) > 0.2) || (cr.wave != null && Math.abs(at - cr.wave) < 0.07)), sour: there && cr.jeer && r < 0.35 && wave(sec, 2.5, r * 9) > 0 }; };
function rollBack(scr, sec, cr = CALM) {
  scr.fill(K);
  for (let row = 0; row < 5; row++) for (let n = 0; n < 28; n++) { // the crowd behind the plate: up for its side's moments, the wave through it, thinner when the game has gone
    const r = hash(row * 131 + n * 17 + 40), x = n * 6 + (row % 2) * 3 - 2, f = fan(cr, sec, r, hash(row * 57 + n * 91), n / 27), up = f.up; if (!f.there) continue;
    const c = r < 0.2 ? S : r < 0.42 ? M : r < 0.6 ? E : r < 0.82 ? H : W, y = 13 + row * 6 - (up ? 1 : 0);
    blob(scr, x, y, c);
  }
  scr.tone(0, 12, SW, 10, 2); scr.tone(0, 22, SW, 8, 1); // (the roof's shadow down the stand)
  scr.tone(0, 12, SW, 34, 1, (x, y) => x % 4 === 0 || y % 4 === 0); // (the backstop's netting)
  for (const x of [20, 60, 100, 140]) scr.rect(x, 12, 1, 34, M);
  scr.rect(0, 44, SW, 5, S); scr.rect(0, 44, SW, 1, H); // (the wall under it, its top in the light)
  for (let n = 0; n < 6; n++) { const x = n * 28 + 4, k = n % 3; scr.rect(x, 45, 22, 3, [W, M, H][k]); scr.rect(x + 3, 46, 12 + k * 2, 1, [S, W, K][k]); }
  scr.rect(0, 49, SW, SH - 49, E);
  for (let y = 49; y < SH; y++) for (let x = (y % 2) * 2; x < SW; x += 4) if (((x + y * 3) >> 3) % 2) scr.set(x, y, M); // (the grass, mown)
  scr.tone(0, 49, SW, 2, 1);
  scr.ellipse(PLATE[0], PLATE[1] + 1, 44, 12, H); scr.tone(PLATE[0] - 44, PLATE[1] + 9, 89, 5, 1, (x, y) => (x + y) % 2 === 0); // (the dirt round the plate)
  scr.line(PLATE[0] - 3, PLATE[1] + 1, -20, 104, W); scr.line(PLATE[0] + 3, PLATE[1] + 1, 190, 96, W); // (the lines out to first and third)
  scr.rect(PLATE[0] - 3, PLATE[1] - 1, 7, 2, W); scr.rect(PLATE[0] - 2, PLATE[1] + 1, 5, 1, W); scr.rect(PLATE[0] - 3, PLATE[1] + 2, 7, 1, E);
  scr.ellipse(HAND[0] - 10, 122, 48, 9, H); scr.rect(42, 116, 26, 2, W); scr.rect(42, 118, 26, 1, E); // (the roller's strip)
}
// where the kicker stands (a right-footer on our right of the plate, facing in), and how far off it the ball crosses
const kickSide = (p) => (p.foot === 'R' ? 1 : -1);
const lineX = (line, side) => PLATE[0] + (line - 2) * 3 * side;
// where across the strip the roller lets it go: the side the roll is headed for
const letGo = (e, side) => (e.line - 2) * 2.5 * side;
// the roll on its way in, u 0 … 1: straight along the ground, curving for a spin, hopping for a bounce. → [x, y, r, up]
// (FT-2 the swing's foot raised to meet a roll that arrives up off the dirt: h pose units)
const meetAt = (h) => (h < 0.3 ? KICK.swing : KICK.swing.map(([x, y], i) => (i === 10 ? [x + 0.3 * h, y - h] : i === 9 ? [x + 0.2 * h, y - h * 0.6] : i === 2 ? [x, y - h * 0.15] : [x, y])));
// (the new deliveries along the way: a backspin quick off the hand and braking on the dirt, a topspin skidding on, a
// knuckler wobbling side to side late)
function rolled(e, u, side) {
  const d = KB.DELIVERIES[e.del], v = d === 'back' ? Math.pow(u, 0.8) : d === 'top' ? Math.pow(u, 1.2) : u, f = (v * 2.2) / (1 + 1.2 * v), wob = d === 'knuckle' ? Math.sin(u * Math.PI * 3.5) * 3 * u * side : 0, x = lerp(HAND[0] + letGo(e, side), lineX(e.line, side), f) + wob, y = lerp(HAND[1], PLATE[1], f);
  // (VK-1 a bouncy roll arrives at its own point in a hop, from on the ground to up at the knee: the kick meets it there)
  const hp = 3 - 0.45 * hash(Math.round((e.time ?? 0) * 7) + (e.slot ?? 0) * 13), curl = e.del === 1 ? Math.sin(Math.PI * f) * 8 * side : 0, hop = e.del === 2 ? Math.abs(Math.sin(u * Math.PI * hp)) * 7 * (1 - 0.5 * u) : 0;
  return [x + curl, y, BALL_U * lerp(2.4, 1.3, f), hop]; // (its size as the roller and the kicker are drawn there: BALL_U a unit of each)
}
function smallBall(scr, x, y, r, up = 0, mo = null) {
  scr.toneEllipse(Math.round(x) + 1, Math.round(y) + Math.round(r), Math.round(r) + 1, 1, 1);
  if (mo) kbBall(scr, x, y - up, Math.max(1, r), mo); else bigBall(scr, Math.round(x), Math.round(y - up), Math.max(1, Math.round(r)));
}
// KB-60 the ball as a ball moves (Richard Williams' bouncing ball, The Animator's Survival Kit; the twelve principles):
// round at rest and in the hand; drawn longer along its way the faster it goes (stretch: the eye's smear at speed),
// as wide as it is long again as it slows at the top of its arc; flattened against the ground the frame it lands on
// a bounce and round again straight after (squash, the same amount of ball: wider as it is shorter), stretched up out
// of it; turning as it goes, its panels carried round by the ground it covers rolling and by the kick's spin in the
// air; a faint trail behind a fast one. mo: { vx, vy (pixels a frame on the picture), squash (0 … 1), spin (radians) }
function motionOfBall(a, b, c) { // ([x, y, r, up] a frame before, now, a frame after → mo)
  if (!b) return null; const pa = a ?? b, pc = c ?? b, vx = (pc[0] - pa[0]) / 2, vy = (pc[1] - (pc[3] ?? 0) - (pa[1] - (pa[3] ?? 0))) / 2;
  const up = b[3] ?? 0, land = a && c && up < 1.2 && (a[3] ?? 0) > up + 0.4 && (c[3] ?? 0) > up + 0.4; // (down on the ground between two frames off it: the bounce)
  return { vx, vy, squash: land ? 1 : 0, spin: (b[0] * 0.9 + b[1] * 0.6) / Math.max(1.5, b[2] ?? 2) };
}
function kbBall(scr, x, y, r, mo = {}) {
  const cx = Math.round(x), cy = Math.round(y); if (scr.note('ball', cx, cy)) return;
  const sp = Math.hypot(mo.vx ?? 0, mo.vy ?? 0), st = 1 + Math.min(0.6, Math.max(0, sp - 1) * 0.09), sq = mo.squash ?? 0;
  // (the axes: along the way it goes and across it; on a bounce, along the ground and up)
  let ang = sp > 0.3 ? Math.atan2(mo.vy, mo.vx) : 0, A = r * st, Bx = r / Math.sqrt(st);
  if (sq > 0) { ang = 0; A = r * (1 + 0.45 * sq); Bx = r * (1 - 0.35 * sq); }
  const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(Math.max(A, Bx)) + 2, fx = x - cx, fy = y - cy + (sq > 0 ? r - Bx : 0); // (squashed: its bottom kept on the ground)
  const inE = (i, j, a, b) => { const dx = i - fx, dy = j - fy, u = dx * c + dy * s, w = -dx * s + dy * c; return (u * u) / (a * a) + (w * w) / (b * b) <= 1; };
  // (a trail: where it was a frame ago, faint)
  if (sp > 3.5) for (let k = 1; k <= 2; k++) { const tx = Math.round(x - (mo.vx * k) / 2), ty = Math.round(y - (mo.vy * k) / 2); scr.tone(tx, ty, 1, 1, 1); }
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (inE(i, j, A + 0.85, Bx + 0.85)) scr.set(cx + i, cy + j, K);
  const sa = Math.cos(mo.spin ?? 0), sb = Math.sin(mo.spin ?? 0);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    if (!inE(i, j, A, Bx)) continue;
    const lo = (j - fy) > Bx * 0.35 || (i - fx) + (j - fy) > Math.max(A, Bx) * 0.9; scr.set(cx + i, cy + j, lo ? H : W); // (lit from above: the underside a shade down)
  }
  // (a panel's seam carried round: a dark mark on the near face, where the turn has it, gone round the back half the time)
  if (Math.max(A, Bx) >= 1.6) { const px = sa * A * 0.55, py = sb * Bx * 0.55; if (sa > -0.2) scr.set(cx + Math.round(fx + px * c - py * s), cy + Math.round(fy + px * s + py * c), M); }
}
const UMP = { set: BOUNCE, strike: P.punch, punch: swing(P.punch, 'whistle', 5), ball: 'stand', ball4: P.punch, foul: 'fists', out: 'whistle', up: 'whistle' };
// one frame of the roll camera. o: what everyone is doing (roller, kicker, ump: poses; ball: [x, y, r, up] or null;
// kx, ky: how far the kicker stands off the plate, and nearer us; kside: 1 or −1, the kicker side on and facing that
// way (else square to us, looking out at the roll); cx: where the catcher is; held: the catcher has the ball in hand)
function rollView(scr, b, sec, sd, cast, o) {
  const kt = b.kt, ft = 1 - kt, who = man(sd, kt, b.who), side = kickSide(who);
  rollBack(scr, sec, crowdOf(b, sec));
  drawAt(scr, o.ump ?? UMP[b.ump] ?? 'stand', o.ump ? o.s ?? sec : sec, PLATE[0] - side * 6, b.ump === 'ball4' ? -1 : 1, official(cast.ump), sec, { scale: 1.15, y: PLATE[1] - 15, big: 1, view: 'front', as: 'flexFront' });
  // (the ball in the catcher's hands drawn as part of them on the rig: BH-1; heldBy: in the one hand, the throwing one)
  const cprop = o.held && RIG.on ? { hand: o.heldBy === HF ? 'R' : o.heldBy === HB ? 'L' : 'both', r: BALL_U } : undefined;
  const cj = drawAt(scr, o.catcher || P.squat, o.s ?? sec, o.cx ?? PLATE[0], 1, kit(sd, ft, idOf('C', 0, sd.c[ft])), sec, { scale: 1, y: PLATE[1] - 5, big: 1, view: 'front', as: 'flexFront', prop: cprop });
  if (o.toC && cj) { const f = o.toC.f, hx = (cj[HB][0] + cj[HF][0]) / 2, hy = (cj[HB][1] + cj[HF][1]) / 2, a = o.toC.from; smallBall(scr, lerp(a[0], hx, f), lerp(a[1], hy - BALL_U, f), lerp(a[2], BALL_U, f), a[3] * (1 - f)); } // (on along the dirt past the plate and into the hands out to meet it: its size going from the kicker's scale to the catcher's, the ball held as the hands are drawn at that size, KB-56)
  if (o.held && !cprop) { const h = o.heldBy != null ? cj[o.heldBy] : null; smallBall(scr, h ? h[0] : Math.round((cj[4][0] + cj[6][0]) / 2), h ? h[1] - 1 : Math.min(cj[4][1], cj[6][1]) - 1, 2, 0); } // (heldBy: in the one hand, the throwing one once the hands part)
  if (o.ball && o.ball[4] !== 'near') smallBall(scr, ...o.ball.slice(0, 4), o.ball[5]);
  // (on the rig the kicker is drawn square to us throughout, turned on the rig itself (they face us, then turn for first),
  // the camera's slight look down: else turned to side on to run)
  if (o.kicker) drawAt(scr, o.kicker, o.s ?? sec, o.kat ?? PLATE[0] + side * (o.kx ?? 17), o.krig ? 1 : o.kside || -side, kit(sd, kt, b.who), sec, { scale: 1.3, y: PLATE[1] + 4 + (o.ky || 0), big: 1, lift: o.krig ? 0 : o.klift || 0, ground: o.kground, vary: o.krig ? undefined : o.kvary, ...(o.krig ? { view: 'front', as: 'flexFront', pitch: KICK_PITCH } : o.kside ? { as: o.kas || 'run' } : { view: 'front', as: 'flexFront' }) });
  if (o.extra) o.extra();
  if (o.roller !== null) { const rprop = o.inHand && RIG.on ? { hand: o.inHand, r: BALL_U } : undefined, rj = drawAt(scr, o.roller || 'hold', o.s ?? sec, o.rat ?? HAND[0] - 12, 1, kit(sd, ft, o.rid ?? b.rl), sec, { scale: 2.4, y: o.ry ?? 126, big: 2, lift: o.rlift || 0, view: 'back', as: 'flexBack', shadow: false, pitch: o.rpitch, prop: rprop });
    // (the ball in the roller's hands up to the release: both, then the rolling hand's; on the rig, drawn with them)
    if (o.inHand && rj && !rprop) { const h = o.inHand === 'both' ? [(rj[HB][0] + rj[HF][0]) / 2, (rj[HB][1] + rj[HF][1]) / 2] : rj[o.inHand === 'L' ? HB : HF]; smallBall(scr, h[0], h[1] + 1, 3, 0); } }
  if (o.ball && o.ball[4] === 'near') smallBall(scr, ...o.ball.slice(0, 4), o.ball[5]);
}
// The delivery is a bowler's: steps up the strip with the ball swinging back, down low on the front knee to let it go
// along the ground, and a finish. How quick the approach is the roll's speed; where across the strip it is let go is its
// line; the finish is the delivery (a roll: the arm on up, the back leg across behind; a spin: side-arm, the arm across
// the body and the leg kicked out; a bounce: let go from up high, and a hop).
// (the motion each delivery is let go with: the roll's, the spin's off the side, the bouncy's flick; the backspin, the
// topspin, the knuckler and the change all out of the roll's motion, the hand turned under, over, still, soft)
const DEL_MOVE = [0, 1, 2, 0, 0, 0, 0];
const RELEASE = [P.bowl, P.flick, P.skip], FINISH = [P.bowlEnd, P.spinEnd, P.bowl], APPROACH = [1.1, 0.9, 0.72];
// (the kick on the rig: its kind from the play's, the camera's look down on the plate, which way the kicker turns to run
// for first (to our left from out here), and the kicker placed so the kicking ankle is on the ball at contact)
const kickKind = (kk) => (kk === 'bunt' ? 'push' : kk === 'grounder' || kk === 'dribbler' ? 'low' : kk === 'liner' || kk === 'slice' ? 'line' : 'air');
const KICK_PITCH = 0.12, RUN_YAW = -90;
// (a body stood still on the rig, the base for an action done standing: the gaits' own stand)
const STILL = () => gaitRun(() => 0, { pxm: PX_M, pxu: 3.1 });
// (a kick's own seed, from the play (its kicker and the roll), so the roll camera and the call after it agree on its pace)
const kickSeed = (b) => (b.who ?? 0) * 7 + (b.e?.line ?? 0) * 3 + (b.e?.del ?? 0) * 11 + (b.e?.speed ?? 0) * 5 + (b.e?.time ?? 0) * 13;
const KANCHORS = new Map();
function kickAnchor(kmv, tc, foot, ball) {
  const key = `${tc},${foot},${ball[0].toFixed(1)},${(ball[1] - ball[3]).toFixed(1)}`; if (KANCHORS.has(key)) return KANCHORS.get(key);
  const j = drawSport(screen(SW, SH), kmv(tc), {}, { x: 0, y: 0, z: 1.3, dir: 1, plane: 'front', pitch: KICK_PITCH, build: BUILDS.kickball, dry: true }), a = j[foot === 'L' ? FB : FF];
  const out = [ball[0] - a[0], ball[1] - ball[3] - a[1] - (PLATE[1] + 4) + 1]; KANCHORS.set(key, out); if (KANCHORS.size > 400) KANCHORS.delete(KANCHORS.keys().next().value); return out;
}
// a throw on the rig at the play's time tt (g: the throw, from p.ball or p.back; its length by how far it goes, as FT-7's
// poses were picked), pinned where the fielder is when it is let go: the move's own stride taken off, so the body is where
// the play has them as the ball leaves the hand
function throwAt(g, tt, hand) {
  const len = Math.round(clamp((Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) - 25) / 110, 0, 1) * 10) / 10;
  return pinThrow(throwMove(g.t0, len, hand), g.t0)(tt);
}
// a run set off from where a move left the body (its hips' place on the ground), and turned (yaw, degrees) on the rig
function turned(run, from, yaw) {
  const at = from.rig.root;
  return Object.assign((t) => { const p = run(t); if (!p || !p.rig) return p; const q = p.slice(); Object.assign(q, p); q.rig = { ...p.rig, root: { ...p.rig.root, yaw: (p.rig.root.yaw ?? 0) + yaw, x: (p.rig.root.x ?? 0) + at.x, z: (p.rig.root.z ?? 0) + at.z } }; return q; }, { along: run.along, rig: true });
}
// (the roll camera looks down the strip from behind the roller, a little above them: what is further up it stands higher)
const ROLL_PITCH = 0.25;
// where the roller's rolling hand is at the release against where they are drawn from: so they are drawn with it on the
// spot the ball sets off from
const ANCHORS = new Map();
function rollAnchor(rig, w, hand) {
  if (ANCHORS.has(rig)) return ANCHORS.get(rig);
  const j = drawSport(screen(SW, SH), rig(w), {}, { x: 0, y: 0, z: 2.4, dir: 1, plane: 'back', pitch: ROLL_PITCH, build: BUILDS.kickball, dry: true }), h = j[hand === 'L' ? HB : HF], out = [h[0], h[1]];
  ANCHORS.set(rig, out); if (ANCHORS.size > 200) ANCHORS.delete(ANCHORS.keys().next().value); return out;
}
const sway = (q) => (wave(q, 2.2, 0) > 0.6 ? 'step1' : 'hold');
// (the at-bat on one clock, kbplate.js: the roller's whole routine as one move, every roll's line across the strip in
// body units (the roll camera's 2.4 pixels a unit), and where the figure is drawn from, fixed for the at-bat)
const BEAT_AT = new WeakMap(), PLATE_PX = 2.4;
function plateFor(b, sd) {
  const at = BEAT_AT.get(b); if (!at || !RIG.on) return null; const [B, i0] = at, i = b.kind === 'kickerup' && B[i0 + 1]?.kind === 'up' ? i0 + 1 : i0, side0 = (e) => kickSide(man(sd, e.kt, e.who));
  const tr = plateOf(B, i, sd, { zOf: (e) => letGo(e, side0(e)) / PLATE_PX }); if (!tr) return null;
  if (!tr.anchor) { const p0 = tr.pitches[0], first = B[tr.span[0]], e0 = B.slice(tr.span[0], tr.span[1] + 1).find((x) => x.kind === 'roll')?.e ?? first.e, j = drawSport(screen(SW, SH), tr.roller.at(p0 ? p0.tR : first.t), {}, { x: 0, y: 0, z: PLATE_PX, dir: 1, plane: 'back', pitch: ROLL_PITCH, build: BUILDS.kickball, dry: true }), h = j[tr.rollerHand === 'L' ? HB : HF];
    tr.anchor = [HAND[0] + letGo(e0, side0(e0)) - h[0], HAND[1] - h[1]]; }
  return tr;
}
// The catcher's at-bat on the same clock (AN-0): down in the crouch, the weight never still (three shapes in turn);
// the call given between the thighs; the target; down to the roll as it comes and both hands on it; pulled in; up and
// thrown back to the roller (the throw on the rig), and down again, set up on the next one's line while up
const CROUCHES = () => [P.squat, P.c_crouchB, P.c_crouchC];
function catcherPlan(tr, B, sd) {
  if (tr.catcher) return tr.catcher;
  const keys = [], holds = [[tr.t0, null]], cxs = [], [a, z] = tr.span, CR = CROUCHES(), acts = [];
  let t = tr.t0, n = 0; const idle = (to) => { while (t < to - 0.2) { keys.push([t, CR[n++ % 3]]); t += 0.38 + 0.22 * hash(n * 7 + Math.round(tr.t0)); } t = Math.max(t, to); };
  let line = null;
  // (KB-59 the catcher and the kicker give each other room: the catcher sets up no nearer the kicker than a body's width
  // (from where the kicker really stands for that ball, the plan's own pose), and leans away as the kicker loads)
  const kp = RIG.on ? kickerPlan(tr, B, sd) : null;
  // (where the kicker's hips come nearest the catcher's side through the swing, the step in included)
  const kHip = (b, side) => { const w = kp?.W.find((x) => x.b === b); if (!w) return null; let best = null;
    for (let T = w.w0; T <= w.tc + 0.45; T += 0.08) { const q = kp.at(T); if (!q) continue; const x = drawSport(screen(SW, SH), q, {}, { x: kp.anchor()[0], y: 0, z: 1.3, dir: 1, plane: 'front', pitch: KICK_PITCH, build: BUILDS.kickball, dry: true })[HIP][0]; best = best == null ? x : side > 0 ? Math.min(best, x) : Math.max(best, x); }
    return best; };
  const room = (lx, b, side) => { const k = kHip(b, side); return k == null ? lx : side > 0 ? Math.min(lx, k - ROOM_PX) : Math.max(lx, k + ROOM_PX); };
  for (let j = a; j <= z; j++) { const b = B[j]; if (b.kind !== 'roll') continue; const e = b.e, rel = b.t + b.wind, tc = rel + b.travel, side = kickSide(man(sd, b.kt, b.who)), lx = room(lineX(e.line, side), b, side), swings = !e.take && !e.steal, LEAN = side > 0 ? P.c_roomL : P.c_roomR;
    if (line == null) { line = lx; cxs.push([tr.t0, lx]); }
    if (e.steal) { idle(tc + 1.5); continue; } // (the throw down for a steal: rollBeat's own)
    // (the call: the fingers worked, two signs; the target, the hands and the weight never quite still)
    idle(rel - 1.5); const ts = Math.max(t, rel - 1.5); keys.push([ts, P.c_sign], [ts + MIN_T, P.c_signB], [ts + 2 * MIN_T, P.c_sign], [ts + 3 * MIN_T, P.c_crouchB]);
    const tEnd = swings ? Math.min(rel + b.travel * 0.6, tc - 0.5 - MIN_T) : rel + b.travel * 0.6;
    for (let q = 0, tt = rel - 0.6; tt < tEnd; q++, tt += MIN_T + 0.12 * hash(q + j * 5)) keys.push([tt, [P.c_target, P.c_targetB, P.c_targetC][q % 3]]); t = tEnd;
    // (the kicker loading up: the catcher sinks and leans away out of the leg's way (anticipation), held through the swing)
    if (swings) keys.push([tc - 0.5, LEAN], [tc + (e.res === 'miss' ? -0.12 : 0.22), LEAN]);
    const c = B[j + 1];
    if (e.res === 'play') { keys.push([tc + 0.6, P.c_pull], [tc + 1.0, P.c_crouchC]); t = tc + 1.0; continue; }
    if (e.res.startsWith('foul')) { keys.push([tc + 0.6, P.c_target], [tc + 1.0, P.c_crouchB]); t = tc + 1.0; continue; }
    // (a roll by: down on it, both hands, pulled in, up and back to the roller)
    // (KB-56 the catch, as the ball comes: read it (over to its side), the hands down to its path early (anticipation),
    // out at it, then give with it (the squash: hips down, hands back under), cradled, and up; all on the ball's own time)
    const tm = tc + CATCH_IN, tr0c = c?.kind === 'call' ? c.t + 0.98 : Infinity, up = Math.min(tm + 0.85, tr0c - 0.52);
    acts.push([tm - 0.8, up + 0.05]); if (!swings) keys.push([tm - 0.78, lx < PLATE[0] ? P.c_crouchB : P.c_crouchC], [tm - 0.42, P.c_receive]); keys.push([tm - 0.03, P.c_meet], /* (a miss: out of the lean straight down to meet it under the leg) */ [tm + 0.17, P.c_give], [Math.min(tm + 0.5, up - 0.2), P.c_cradle]); if (up - tm > 0.75) keys.push([up, P.c_pull]); holds.push([tm, 'both']);
    if (c?.kind === 'call') { const tr0 = c.t + 0.98, th = catcherThrow(sd, c)(tr0, 0); acts.push([tr0 - 0.5, tr0 + 0.38]); keys.push([tr0 - 0.5, th], [tr0 + 0.38, th], [tr0 + 0.85, P.c_crouchB]); holds.push([tr0 - 0.32, 'R'], [tr0, null]); t = tr0 + 0.85;
      const nx = B.slice(j + 1, z + 1).find((x) => x.kind === 'roll'); if (nx) { const s2 = kickSide(man(sd, nx.kt, nx.who)), l2 = room(lineX(nx.e.line, s2), nx, s2); cxs.push([tr0 - 0.4, line], [tr0 + 0.5, l2]); line = l2; } }
    else t = tc + 0.4;
  }
  idle(tr.t1);
  const cx = (T) => { let v = cxs[0]?.[1] ?? PLATE[0]; for (let i = 0; i < cxs.length; i++) { const [tt, x] = cxs[i], nx = cxs[i + 1]; if (T >= tt) v = nx && T < nx[0] ? lerp(x, nx[1], ((u) => u * u * (3 - 2 * u))(clamp((T - tt) / (nx[0] - tt), 0, 1))) : x; } return v; };
  const held = (T) => { let h = null; for (const [tt, v] of holds) { if (tt > T) break; h = v; } return h; };
  const sk = spaced(keys, acts); keys.length = 0; keys.push(...sk); // (no change of pose in under eight frames but a catch or a throw)
  const shifted = new Map(), keysAt = (t0) => { let k = shifted.get(t0); if (!k) { k = keys.map(([tt, q]) => [tt - t0, shiftFn(q, t0)]); shifted.set(t0, k); if (shifted.size > 40) shifted.delete(shifted.keys().next().value); } return k; };
  tr.catcher = { keysAt, cx, held }; return tr.catcher;
}
// the umpire's at-bat, on the same clock: stood between rolls (shifting about), set over the catcher for each roll, up
// for the call and its signal (the strike punched out, the out a fist up, a foul both arms up, ball four an arm to first)
function umpPlan(tr, B) {
  if (tr.ump) return tr.ump;
  const keys = [], [a, z] = tr.span; let t = tr.t0, n = 0;
  const idle = (to) => { while (t < to - 0.25) { keys.push([t, [P.u_stand, P.u_standB, P.u_standC][n++ % 3]]); t += 0.42 + 0.25 * hash(n * 3 + Math.round(tr.t0)); } t = Math.max(t, to); };
  if (B[a - 1]?.kind === 'kickerup') { const u = B[a - 1]; keys.push([u.t, P.u_stand], [u.t + MIN_T + 0.04, P.u_point], [u.t + 1.1, P.u_point]); t = u.t + 1.1 + MIN_T; }
  for (let j = a; j <= z; j++) { const b = B[j];
    if (b.kind === 'roll') { const rel = b.t + b.wind, tc = rel + b.travel; idle(rel - 0.9); for (let q = 0, tt = Math.max(t, rel - 0.9); tt < tc + 0.3; q++, tt += MIN_T + 0.03 + 0.15 * hash(q + j)) keys.push([tt, [P.u_set, P.u_setB, P.u_setC][q % 3]]); t = tc + 0.3; }
    else if (b.kind === 'call') { const c0 = Math.max(t, b.t + 0.1), sig = b.ump;
      const M8 = MIN_T, seq = sig === 'strike' || sig === 'punch' ? [[0, P.u_stand], [M8, P.u_punch], [2 * M8, P.u_punchB], sig === 'punch' ? [3 * M8, P.u_punch] : null, sig === 'punch' ? [4 * M8, P.u_punchB] : null, [(sig === 'punch' ? 5 : 3) * M8 + 0.1, P.u_stand]]
        : sig === 'foul' ? [[0, P.u_stand], [0.25, P.u_foul], [0.75, P.u_foul], [1.05, P.u_stand]] : sig === 'out' ? [[0, P.u_stand], [0.25, P.u_out], [0.8, P.u_out], [1.1, P.u_stand]]
        : sig === 'ball4' ? [[0, P.u_stand], [0.3, P.u_point], [0.9, P.u_point], [1.2, P.u_standB]] : [[0, P.u_stand], [0.4, P.u_standB], [0.8, P.u_stand]];
      for (const k of seq) if (k) keys.push([c0 + k[0], k[1]]); t = c0 + seq.filter(Boolean).at(-1)[0] + 0.2; }
  }
  idle(tr.t1);
  const sk = spaced(keys); keys.length = 0; keys.push(...sk);
  const shifted = new Map(); tr.ump = { keysAt: (t0) => { let k = shifted.get(t0); if (!k) { k = keys.map(([tt, q]) => [tt - t0, shiftFn(q, t0)]); shifted.set(t0, k); if (shifted.size > 40) shifted.delete(shifted.keys().next().value); } return k; } };
  return tr.ump;
}
// The kicker's at-bat on the same clock (AN-0): walked in to the box, the stance never still, each kick (or take) its
// own move, and between them the routine (kbplate.js kickerRoutine): back to the box, out of it a moment, in again.
// at(T) the pose; anchor(T) where the figure is drawn from (each kick's own spot, so the kicking foot meets the ball,
// moved over while they walk between kicks); win(T) the kick in progress, if one is
function kickerPlan(tr, B, sd) {
  if (tr.kicker) return tr.kicker;
  const [a, z] = tr.span, e0 = B[a].e, p = man(sd, e0.kt, e0.who), foot = p.foot === 'L' ? 'L' : 'R', side = kickSide(p), up = B[a].kind === 'up' ? B[a] : null;
  const W = []; for (let j = a; j <= z; j++) { const b = B[j]; if (b.kind !== 'roll') continue; const e = b.e, tc = b.t + b.wind + b.travel, at = rolled(e, 1, side), pace = 0.88 + 0.24 * hash(kickSeed(b) + 3), h = at[3] / 1.3 + 1.4;
    const kind = e.take ? 'take' : kickKind(e.play?.kind), real = kickMove(tc, e.take ? 'line' : kind, h, foot, pace), anchor = kickAnchor(real, tc, foot, at);
    // (a miss: the same kick a touch late and over the top of it, the foot through where the ball has just been)
    const mv = e.take ? kickerTake(tc, foot, pace) : e.res === 'miss' ? kickMove(tc + 0.08, 'air', h + 1.8, foot, pace) : real;
    W.push({ b, e, tc, pace, mv, anchor, w0: tc - (e.take ? TAKE_START : 0.62) * pace, w1: e.take ? tc + 1.2 : tc + (e.res === 'miss' ? 0.55 : 0.46) * pace + 0.1, from: e.take ? 'take' : e.res === 'miss' ? 'miss' : e.res.startsWith('foul') ? 'foul' : 'kick' }); }
  if (!W.length) return null;
  // (one place on the picture for the whole at-bat, the first kick's: where each other ball comes is met by moving the
  // body there on the ground (a shuffle across, steps in), never by sliding the picture. KP_X: picture pixels a foot
  // across at the plate's scale; the depth a pixel or less, left)
  const A = W[0].anchor, KP_X = 1.3; W.forEach((w) => { w.off = { dx: 0, dz: -(w.anchor[0] - A[0]) / KP_X }; w.mvS = shifted(w.mv, w.off); });
  // (in from their side's on-deck circle, walked on the ground to the box: the first moment of the at-bat on the rig)
  const walkT = W[0].w0 - (up ? up.t + 0.15 : 0) - (2 * MIN_T + 0.15) - 0.6 - 0.36 - 0.9, offPx = e0.kt === 0 ? 175 - A[0] : -15 - A[0], inPx = Math.sign(offPx) * Math.min(Math.abs(offPx), Math.max(16, 20 * walkT)); // (at a walk, 1.3 m/s: from off the picture if there is the time, else from nearer, already on their way in)
  const enter = up ? { dz: -inPx / KP_X } : null, t0 = up ? up.t + 0.15 : tr.t0, keys = [], X = MIN_T / 2;
  W.forEach((w, j) => { const prev = W[j - 1], s0 = prev ? prev.w1 : t0, kick = prev && prev.from !== 'take';
    const seg = kickerRoutine({ t0: s0, t1: w.w0, foot, from: prev ? prev.from : 'walk', at: kick ? KICK_END.at : !prev && enter ? kAt0(enter, foot) : undefined, feet: kick ? { K: KICK_END.K, S: KICK_END.S } : !prev && enter ? kFeet0(enter, foot) : undefined, yaw: kick ? 14 : !prev && enter ? (enter.dz * (foot === 'R' ? 1 : -1) > 0 ? 90 : -90) : undefined, off0: prev ? prev.off : null, off1: w.off, seed: j + (e0.slot ?? 0) * 7 + (e0.inn ?? 0) * 3, out: !!prev });
    // (each handed on to the next over eight frames, mixed: the routine into the kick's own stance, the kick's end into the routine)
    if (prev) keys.push([s0 + X, seg]); else keys.push([s0, seg]);
    keys.push([w.w0 - X, seg], [w.w0 + X, w.mvS], [w.w1 - X, w.mvS]); });
  // (the last: held in the kick's end, or, out of a take, the stance; the call's own moments after it)
  const last = W.at(-1), cb = B[B.indexOf(last.b) + 1], c0 = cb?.kind === 'call' ? cb.t - (cb.seen ? cb.since ?? 0 : 0) : null, t1 = last.w1 + X;
  // (the at-bat's end on the same clock, so the call's picture carries straight on from the roll's: struck out, head
  // down, hands to it, a scuff at the dirt, stepped round for the dugout and walked; walked, down to first; else stood
  // out of it. One move on the ground from the kick's own end (kbplate.js kickerTail, KB-60): no foot slides)
  const tail = shifted(kickerTail({ t0: last.w1 - X - 0.05, c0, foot, from: last.e.take ? 'take' : 'kick', end: c0 != null ? last.e.end : null }), last.off);
  keys.push([t1, tail]);
  const anchor = () => A;
  const shifted2 = new Map(), keysAt = (t0) => { let k = shifted2.get(t0); if (!k) { k = keys.map(([tt, q]) => [tt - t0, shiftFn(q, t0)]); shifted2.set(t0, k); if (shifted2.size > 40) shifted2.delete(shifted2.keys().next().value); } return k; };
  const mvFor = (b) => W.find((w) => w.b === b || w.b === b.src)?.mvS ?? null, offFor = (b) => W.find((w) => w.b === b || w.b === b.src)?.off ?? W.at(-1).off;
  tr.kicker = { keysAt, anchor, W, foot, t0, mvFor, offFor, last, at: (T) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= T) i++; return poseFn(keys[i][1], T); } };
  return tr.kicker;
}
// (where a kicker walking in from the side starts, in the kick's right-foot terms: off the picture by `dz`, and their feet)
const kAt0 = (en, foot) => [KICK_HOME[0], KICK_HOME[1] + en.dz * (foot === 'R' ? 1 : -1)];
const kFeet0 = (en, foot) => { const h = kAt0(en, foot); return { K: [h[0] + 0.15 * 12.8, h[1]], S: [h[0] - 0.15 * 12.8, h[1]] }; };
const poseFn = (q, T) => (typeof q === 'function' ? q(T) : q);
// (a move on the at-bat's clock, asked for in a beat's own time: the same function each time, kept, so a key held from
// one to the next is still seen as the same)
const SHIFTED = new WeakMap();
function shiftFn(q, t0) { if (typeof q !== 'function') return q; let m = SHIFTED.get(q); if (!m) SHIFTED.set(q, (m = new Map())); let f = m.get(t0); if (!f) { f = Object.assign((s) => q(s + t0), { rig: true }); m.set(t0, f); if (m.size > 30) m.delete(m.keys().next().value); } return f; }
const catcherOpts = (tr, b, s, sd, t0 = b.t) => { const c = catcherPlan(tr, BEAT_AT.get(b)?.[0] ?? [], sd), h = c.held(t0 + s); return { catcher: c.keysAt(t0), cx: c.cx(t0 + s), held: !!h, heldBy: h === 'R' ? catcherHand(sd, b) : null, ump: umpPlan(tr, BEAT_AT.get(b)?.[0] ?? []).keysAt(t0) }; };
function rollBeat(scr, b, k, sec, sd, cast) {
  const e = b.e, s = k * b.dur, w = b.wind, tc = w + b.travel, side = kickSide(man(sd, b.kt, b.who)), u = (s - w) / b.travel, A = Math.min(APPROACH[e.speed], w - 0.2);
  const fresh = b.newBall && w - A > 1.05; // (a new ball from the umpire first: thrown out from behind the catcher)
  // (on the sport rig, kbmoves.js: the approach up the strip, the stride, the release and the follow-through as one move,
  // its rolling hand put on the spot the ball sets off from; else the old figure's keys)
  const rh = man(sd, 1 - b.kt, b.rl).foot === 'L' ? 'L' : 'R', rig = RIG.on ? rollMove(w, A, Math.min(2, e.speed + (KB.DELIVERIES[e.del] === 'change' ? 1 : 0)) / 2, DEL_MOVE[e.del], rh) : null; // (a change: the fast one's motion)
  // (on the rig, one move from the start of the beat: ready on the strip with the ball in both hands, rocking, then the
  // approach and the delivery; a new ball first caught from the umpire, then into the move)
  const roller = rig ? [...(fresh ? [[0, 'ready'], [0.65, 'ready'], [0.8, P.mitt], [1.05, rig]] : [[0, rig]]), [w + 0.75, rig], [w + 1.05, 'ready']]
    : [[0, fresh ? 'ready' : sway], ...(fresh ? [[0.65, 'ready'], [0.8, P.mitt], [1, 'hold']] : []), [w - A, 'hold'], [w - A * 0.72, 'step1'], [w - A * 0.45, P.wind], [w - 0.12, P.wind], [w, RELEASE[DEL_MOVE[e.del]]], [w + 0.2, FINISH[DEL_MOVE[e.del]]], [w + 0.6, FINISH[DEL_MOVE[e.del]]], [w + 0.9, 'ready']];
  // (a ball kicked straight back and caught by the roller, as the simulation had it: in front of us, the ball coming
  // at them, up into the hands at its height, a leap for one over the head, then held)
  const pr = e.res === 'play' ? e.play : null, rc = pr && pr.by === 'R' && pr.res === 'caught' && pr.tf < 1.2 ? pr.tf : null, rh8 = rc != null ? clamp((pr.cut?.h ?? 4) / 8, 0, 1) : 0;
  if (rc != null) { const tC = tc + rc; for (let i = roller.length - 1; i > 0 && roller[i][0] > tC - 0.35; i--) roller.pop(); const take = byHeight(P.scoop, P.chestC, P.mitt, rh8); roller.push([tC - 0.32, 'ready'], [tC - 0.05, take], [tC + 0.7, take], [tC + 1, 'hold']); }
  const rleap = rc != null && pr.cut?.leap && s > tc + rc - 0.25 && s < tc + rc + 0.25 ? Math.round(Math.sin(((s - (tc + rc - 0.25)) / 0.5) * Math.PI) * 9) : 0;
  const adv = clamp((s - (w - A)) / A, 0, 1), hop = rleap || (e.del === 2 && s > w && s < w + 0.4 ? Math.round(Math.sin(((s - w) / 0.4) * Math.PI) * 4) : 0);
  const at0 = rig ? rollAnchor(rig, w, rh) : null, rat = rig ? HAND[0] + letGo(e, side) - at0[0] : HAND[0] - 12 + letGo(e, side) * adv;
  // the kicker, looking out at it: on their toes; two steps in, the plant, the swing, on through it and (in play) away for first
  const met = s - tc, play = e.res === 'play';
  let kgoX = null; // (on the rig: where the kicker is drawn from, so the run for first sets off from there)
  const kseed = kickSeed(b), pace = 0.88 + 0.24 * hash(kseed + 3), kk = e.play?.kind; // (AN-7: this kick's variant and pace)
  // (in play: off out of the follow-through and away for first from a standing start, the legs on the ground covered)
  const swingKeys = [[0, BOUNCE], [tc - 0.7, 'ready2'], [tc - 0.54, KICK.step], [tc - 0.38, 'step1'], [tc - 0.22, KICK.plant], [tc - 0.07, meetAt(rolled(e, 1, side)[3] / 1.3)], ...followOf(kk).map(([dt, p]) => [tc + dt * pace, p])];
  const tGo = Math.max(tc + 0.46, swingKeys[swingKeys.length - 1][0] + 0.06), katOf = (t) => (kgoX ?? PLATE[0] + side * 12) - fromRest(t - tGo, sprintPx(man(sd, b.kt, b.who), 1.3), 1.1); // (flat out for first, the slowest too: their own top speed, reached over a second)
  // (on the sport rig, kbmoves.js: the kick as one move, coming in at an angle and turned through the ball, the kicking
  // foot on the ball at contact; then turned for first and away; else the old figure's keys)
  const kfoot = man(sd, b.kt, b.who).foot === 'L' ? 'L' : 'R', kmv = RIG.on && !e.take ? kickMove(tc, kickKind(kk), rolled(e, 1, side)[3] / 1.3 + 1.4, kfoot, pace) : null;
  const kgo = kmv ? kickAnchor(kmv, tc, kfoot, rolled(e, 1, side)) : RIG.on && e.take ? kickAnchor(kickMove(tc, 'line', rolled(e, 1, side)[3] / 1.3 + 1.4, kfoot, pace), tc, kfoot, rolled(e, 1, side)) : null; if (kgo) kgoX = kgo[0]; // (a take: stood where the kick would have started)
  // (on the at-bat's clock the kick is met where the box was moved to for it: the same kick stood there, from the plan's one place on the picture)
  const trP = RIG.on ? plateFor(b, sd) : null, kpP = trP ? kickerPlan(trP, BEAT_AT.get(b)[0], sd) : null, kmvP = kpP && kmv ? shifted(kmv, kpP.offFor(b)) : kmv; if (kpP && kmv) kgoX = kpP.anchor()[0];
  const runK = kmvP && play ? turned(onFootFrom(katOf, tGo - 0.3, 1.3, { n: b.who ?? 0 }), kmvP(tGo), RUN_YAW) : null;
  // (on the rig the kicker is one move from the start of the beat: waiting in the stance, rocking from foot to foot,
  // straight into the step and the kick (or a take watched by), never a stand swapped for a move)
  const ktake = RIG.on && e.take ? kickMove(tc, 'take', 2, kfoot, pace) : null;
  const kicker = ktake ? [[0, ktake]] : e.take ? [[0, BOUNCE], [tc - 0.3, 'ready2'], [tc, 'stand']]
    : kmv ? [[0, kmv], ...(play ? [[tGo, kmv], [tGo + 0.25, runK]] : [])]
    : play ? [...swingKeys, [tGo, onFoot(katOf, 1.3, { n: b.who ?? 0 })]] : swingKeys;
  const inn = e.take ? 0 : clamp((s - (tc - 0.6)) / 0.5, 0, 1), kx = kgo ? (kgo[0] - PLATE[0]) * side : lerp(17, 12, inn), ky = kgo ? kgo[1] : lerp(-2, 1, inn);
  // (first base is to our left from out here; the hop off the plant foot only on a kick that came up off it)
  const hops = HOPS.has(kk), kat = play && s > tGo - 0.3 ? katOf(s) : undefined, klift = !e.take && hops && met > 0.06 && met < 0.06 + 0.3 * pace ? Math.round(Math.sin(((met - 0.06) / (0.3 * pace)) * Math.PI) * 2) : 0;
  // (the ball at any moment of the beat: its motion read off a frame either side, for how it is drawn, KB-60)
  const ballAtS = (sq) => { const u = (sq - w) / b.travel, met = sq - tc; let ball = u >= 0 && met <= 0 ? rolled(e, clamp(u, 0, 1), side) : null;
  if (play && met > 0) { // off the foot, out at us: up and over for one in the air, along the ground for the rest
    const f = met / KB.KICK_TAIL, p = e.play, at = rolled(e, 1, side), up = AIRY.has(p.kind) ? Math.sin(f * Math.PI * 0.5) * (p.kind === 'pop' ? 62 : 44) : 0;
    // (it leaves the foot from where the roll brought it, its size and its height off the ground as they were, and eases
    // into its flight over the first frames: never a jump at contact)
    const g = Math.min(1, f * 3), ge = g * g * (3 - 2 * g);
    ball = [at[0] - (p.th / 45) * 46 * f, at[1] + f * (up ? 26 : 50), lerp(at[2], 2 + f * 3.5, ge), up + at[3] * (1 - ge), 'near'];
    if (rc != null) { const g = clamp(met / rc, 0, 1); ball = g < 1 ? [lerp(at[0], rat, g), lerp(at[1], 126 - rh8 * 52, g), 2 + 3 * g, Math.sin(Math.PI * g) * 6, 'near'] : null; } // (back at the roller: into their hands)
  }
  return ball; };
  let ball = ballAtS(s); const ballM = ball ? motionOfBall(ballAtS(s - 1 / 24), ball, ballAtS(s + 1 / 24)) : null; if (ball) ball = [...ball.slice(0, 4), ball[4], ballM];
  const ump = fresh && s < 0.75 ? [[0, 'stand'], [0.12, P.wind], [0.3, P.toss], [0.6, 'stand']] : undefined;
  const thrown = fresh && s > 0.3 && s < 0.82 ? (() => { const f = (s - 0.3) / 0.52; return [lerp(PLATE[0] - side * 6, HAND[0], f), lerp(PLATE[1] - 30, HAND[1] - 14, f), 2 + 2 * f, Math.sin(Math.PI * f) * 12, 'near']; })() : null;
  // the catcher across to the line it is coming in on
  let cx = lerp(PLATE[0], lineX(e.line, side), clamp((u - 0.5) / 0.4, 0, 1));
  // a steal: the catcher has it, comes up out of the crouch and throws down to the base the runner is going for: to
  // second, over the roller's head and on past us; to third, away across to our right (first is to our left out here)
  let catcher = u > 0.75 && (e.take || e.res === 'miss') ? P.cscoop : P.squat, held = false, heldBy = null;
  if (e.steal && s > tc) { const cthrow = catcherThrow(sd, b), st = s - tc, f = clamp((st - 0.32) / 0.4, 0, 1), third = e.steal.from + 1 === 3;
    catcher = RIG.on ? [[0, P.cscoop], [tc + 0.1, P.cscoop], [tc + 0.12, cthrow(tc + 0.32, 0.6, third ? 70 : 0)], [tc + 0.75, cthrow(tc + 0.32, 0.6, third ? 70 : 0)], [tc + 1.1, 'stand']] : st < 0.12 ? P.scoop : st < 0.32 ? P.heave : 'stand'; held = st < 0.32; heldBy = RIG.on && st > 0.12 ? catcherHand(sd, b) : null; ball = null; // (on the rig: up out of the crouch into the throw down, turned to third for one there, kbmoves.js)
    if (f > 0 && f < 1) ball = third ? [lerp(cx, SW + 12, f), lerp(PLATE[1] - 10, PLATE[1] - 4, f), 2, Math.sin(Math.PI * f) * 8] : [lerp(cx, HAND[0] - 4, f), lerp(PLATE[1] - 10, 140, f), 2 + 4 * f, Math.sin(Math.PI * f) * 22, 'near']; }
  // (KB-47 the live feed seen closer: in the wait before a roll the director may be on the kicker or the roller, close,
  // for a stretch of it (b.closeAt): the same figure in the same move at the same moment, only the camera changed, and
  // back on the roll camera before the approach; no time added to the game)
  const ca = b.closeAt; if (ca && s >= ca.a && s < ca.b) {
    const rollerIn = ca.who === 'roller', who = rollerIn ? kit(sd, 1 - b.kt, b.rl) : kit(sd, b.kt, b.who), trc = plateFor(b, sd), kpc = !rollerIn && trc ? kickerPlan(trc, BEAT_AT.get(b)[0], sd) : null, keys = rollerIn ? (trc ? (q) => trc.roller.at(b.t + q) : roller) : kpc ? kpc.keysAt(b.t) : kicker;
    const hand = rollerIn && trc ? trc.roller.hand(b.t + s) : rollerIn && rig && s < w && (!fresh || s > 0.82) ? (s < w - A - 0.2 ? rh : 'both') : null;
    closeBack(scr, sec, b.hype, rollerIn ? 1 - b.kt : b.kt, sd, 0); dirt(scr, 100);
    drawAt(scr, keys, s, 80, 1, who, sec, { view: 'front', as: 'flexFront', vary: rig || kpc ? undefined : kseed, prop: hand && RIG.on ? { hand, r: BALL_U } : undefined, pitch: rollerIn ? undefined : KICK_PITCH });
    return;
  }
  const tr = rc == null ? plateFor(b, sd) : null; // (on one clock with the rest of the at-bat)
  // (AN-0 the catcher on the at-bat's clock; and a roll not kicked goes on past the plate into their hands)
  const kp = tr ? kickerPlan(tr, BEAT_AT.get(b)[0], sd) : null; // (the kicker on the at-bat's clock too)
  const kkeys = kp ? (play ? [...kp.keysAt(b.t).filter(([q]) => q < tGo - MIN_T / 2), [tGo - MIN_T / 2, kmvP], [tGo, kmvP], [tGo + MIN_T, runK]] : kp.keysAt(b.t)) : null, kanc = kp ? kp.anchor(b.t + s) : null;
  const co = tr && !e.steal ? catcherOpts(tr, b, s, sd) : null, toC = co && !play && !e.res.startsWith('foul') && met > 0 && met < CATCH_IN ? { from: rolled(e, 1, side), f: met / CATCH_IN } : null;
  if (co) { cx = co.cx; catcher = co.catcher; held = co.held; heldBy = co.heldBy; }
  const umpK = ump ?? co?.ump;
  rollView(scr, b, sec, sd, cast, { toC, roller: tr ? (q) => tr.roller.at(b.t + q) : roller, rat: tr ? tr.anchor[0] : rat, ry: tr ? tr.anchor[1] : rig ? HAND[1] - at0[1] : undefined, rpitch: rig ? ROLL_PITCH : undefined, inHand: tr ? tr.roller.hand(b.t + s) : rc != null && s >= tc + rc ? 'both' : rig && s < w && (!fresh || s > 0.82) ? (s < w - A - 0.2 && !(fresh && s < 1.2) ? rh : s < w - A * 0.55 ? 'both' : rh) : null, rlift: hop, kicker: kkeys ?? kicker, kx: kanc ? (kanc[0] - PLATE[0]) * side : kx, ky: kanc ? kanc[1] : ky, kat, klift, kvary: kkeys || (play && s > tGo) || e.take ? undefined : kseed, kside: play && s > tGo - 0.06 ? -1 : 0, krig: !!(kmv || ktake || kkeys), kground: play ? katOf : undefined, ump: umpK, s, cx, held, heldBy, ball: thrown || ball, catcher });
}
const AIRY = new Set(['fly', 'liner', 'pop', 'slice']);
// After a roll that was not put in play. A take or a miss: the catcher down on the ball (across to its line), up with it
// in hand, a step and a throw back to the roller, the kicker out of the box meanwhile. A foul: off the foot and away.
// The umpire's call. Struck out: the kicker hangs their head, kicks at the dirt and walks off.
function callBeat(scr, b, k, sec, sd, cast) {
  // (a foul followed out first: the kicker's time on since the contact, KB-48)
  const e = b.e, s = k * b.dur + (b.seen ? b.since ?? 0 : 0), side = kickSide(man(sd, b.kt, b.who)), at = rolled(e, 1, side), foul = e.res.startsWith('foul');
  const dir = foul ? Math.sign(e.play.th) || 1 : 0, gone = e.end === 'k' || e.end === 'walk' || e.end === 'out', kd = b.kt === 0 ? 1 : -1; // (kd: the way to their dugout, across the picture)
  let ball = null; const bt = b.t - (b.seen ? b.since ?? 0 : 0); // (the at-bat's clock: s runs on from the contact after a foul followed out, the clock does not)
  if (foul && !b.seen) { const f = s / 0.7; if (f < 1) ball = [at[0] - dir * f * 110, at[1] - f * 44 - Math.sin(Math.PI * f) * 10, 2 + f * 2, 0]; } // (seen: it has been followed out already, KB-48)
  else if (s > 1 && s < 1.5) { const f = (s - 1) / 0.5; ball = [lerp(at[0], HAND[0], f), lerp(PLATE[1] - 20, HAND[1] - 12, f), 2 + 2 * f, Math.sin(Math.PI * f) * 10, 'near']; }
  // (the kick's own follow-through, carried on from the roll camera: on the rig the same move from its contact, at the
  // same pace, held at its end)
  const kfoot = man(sd, b.kt, b.who).foot === 'L' ? 'L' : 'R', kmv = RIG.on && !e.take && e.play ? kickMove(0, kickKind(e.play.kind), at[3] / 1.3 + 1.4, kfoot, 0.88 + 0.24 * hash(kickSeed(b) + 3)) : null;
  const swung = kmv ? [[0, kmv], [0.5, kmv]] : followOf(e.play?.kind);
  const kicker = e.end === 'k' ? [...(e.take ? [[0, 'stand']] : swung), [0.8, 'head'], [1.25, 'head'], [1.4, KICK.swing], [1.55, KICK.meet], [1.8, 'stand']] // (… and a kick at the dirt)
    : e.take ? (gone ? [[0, 'stand'], [0.5, 'stand']] : [[0, 'stand'], [0.4, 'lookUp'], [1.1, BOUNCE]])
    : e.res === 'miss' ? [...swung, [0.7, 'brake'], [1.1, 'stand']] : [...swung, [0.8, e.end === 'out' ? 'head' : 'stand']];
  // out of the box while the ball goes back (so it is seen); away to first on ball four; off to the dugout, struck out
  // (… walking, from a standing start, the legs turned over by the ground covered)
  const kp0 = RIG.on && plateFor(b, sd) ? kickerPlan(plateFor(b, sd), BEAT_AT.get(b)[0], sd) : null, t0w = kp0 ? Infinity : e.end === 'k' ? 1.85 : e.end === 'walk' ? 0.5 : Infinity /* (on the rig the walk off is the plan's own, stepped: kickerTail) */, walks = s > t0w - 0.06;
  const out = !gone && !foul ? side * 9 * clamp((s - 0.3) / 0.3, 0, 1) * clamp((b.dur - 0.1 - s) / 0.3, 0, 1) : 0;
  const kg = kmv ? kickAnchor(kmv, 0, kfoot, at) : null; // (on the rig: drawn from where the roll camera had them)
  // (AN-0 on the at-bat's clock: the kicker's own routine through the call, from where the kick left them)
  const trK = plateFor(b, sd), kp = trK ? kickerPlan(trK, BEAT_AT.get(b)[0], sd) : null, kA = kp ? kp.anchor(bt + s) : null, kA0 = kp ? kp.anchor(bt + Math.min(s, Number.isFinite(t0w) ? t0w : s)) : null;
  const katOf = (t) => (kA0 ? kA0[0] : kg ? kg[0] : PLATE[0] + side * (e.take ? 17 : 12)) + (kp ? 0 : out) + (e.end === 'k' ? kd * fromRest(t - t0w, 40, 0.35) : e.end === 'walk' ? -fromRest(t - t0w, 30, 0.35) : 0), kat = katOf(s);
  // (the at-bat's end: struck out, head down, hands to it, a kick at the dirt, turned for the dugout; walked, turned for
  // first. Each pose its eight frames and more, stood where the box was moved to for the last ball)
  const kfoot2 = kp?.foot ?? kfoot, kO = (n, y) => shifted(kickerPose(n, kfoot2, y), kp?.last.off);
  const kickerK = !kp ? kicker : kp.keysAt(bt); // (the at-bat's end is the plan's own: kickerPlan)
  const offRun = Number.isFinite(t0w) ? onFootFrom(katOf, t0w - 0.3, 1.3, { n: b.who ?? 0, from: 'stand' }) : null, walkOff = offRun ? [...kickerK, [t0w, kp ? turned(offRun, kO('hang', 60), 0) : offRun]] : kickerK; // (walked off from where they stand, not from the box's middle)
  const held = !foul && s > 0.08 && s <= 1;
  const cthrow = catcherThrow(sd, b), heldBy = RIG.on && s > 0.66 ? catcherHand(sd, b) : null, catcher = foul ? P.squat : RIG.on ? [[0, P.cscoop], [0.35, P.cscoop], [0.55, cthrow(0.98, 0)], [1.38, cthrow(0.98, 0)], [1.55, 'ready'], [1.8, P.squat]] /* (on the rig: up off the ball into the throw back to the roller, kbmoves.js) */ : [[0, P.scoop], [0.35, P.scoop], [0.6, 'stand'], [0.8, P.wind], [0.98, P.toss], [1.25, 'ready'], [1.5, 'crouch']];
  const rKeys = foul ? 'ready' : [[0, 'ready'], [1.3, 'ready'], [1.45, P.mitt], [1.6, 'hold']], ca = b.closeAt;
  if (ca && s >= ca.a && s < ca.b) { // (KB-47 the same moment, closer: the kicker out of the box and back, or the roller taking the throw back)
    const rollerIn = ca.who === 'roller'; closeBack(scr, sec, b.hype, rollerIn ? 1 - b.kt : b.kt, sd, 0); dirt(scr, 100);
    const trc = rollerIn ? plateFor(b, sd) : null, rh2 = trc ? trc.roller.hand(bt + s) : s > 1.45 ? 'both' : null;
    drawAt(scr, trc ? (q) => trc.roller.at(bt + q) : rollerIn ? rKeys : kickerK, s, 80, 1, rollerIn ? kit(sd, 1 - b.kt, b.rl) : kit(sd, b.kt, b.who), sec, { view: 'front', as: 'flexFront', prop: rollerIn && RIG.on && rh2 ? { hand: rh2, r: BALL_U } : undefined, pitch: rollerIn || !(kmv || kp) ? undefined : KICK_PITCH });
    if (rollerIn && s > 1.0 && s < 1.45) { const f = (s - 1.0) / 0.45; bigBall(scr, Math.round(lerp(80 + 70, 84, f)), Math.round(lerp(40, FEET - 52, f) - Math.sin(Math.PI * f) * 10), BALL_PX); } // (the throw back, coming in to them)
    return;
  }
  const tr = plateFor(b, sd), co = tr && !e.steal ? catcherOpts(tr, b, s, sd, bt) : null;
  // (KB-56 the ball still on its way into the catcher's hands as the call's picture begins: the same way in as the roll's)
  const rb = (BEAT_AT.get(b)?.[0] ?? [])[(BEAT_AT.get(b)?.[1] ?? 0) - 1], tcP = rb?.kind === 'roll' && rb.e === e ? rb.t + rb.wind + rb.travel : null, metC = tcP != null ? bt + s - tcP : -1, toC2 = RIG.on && tcP != null && e.res !== 'play' && !foul && metC > 0 && metC < CATCH_IN ? { from: at, f: metC / CATCH_IN } : null;
  rollView(scr, b, sec, sd, cast, { roller: tr ? (q) => tr.roller.at(bt + q) : rKeys, ...(tr ? { rat: tr.anchor[0], ry: tr.anchor[1], rpitch: ROLL_PITCH, inHand: tr.roller.hand(bt + s) } : {}), kicker: walkOff, kat, ky: kA ? kA[1] : kg ? kg[1] : undefined, krig: !!kmv || !!kp, kside: walks ? (e.end === 'k' ? kd : -1) : 0, kas: 'stand', kground: walks ? katOf : undefined, s, ball, toC: toC2, ...(co || { catcher, held, heldBy, cx: foul ? PLATE[0] : lerp(lineX(e.line, side), PLATE[0], clamp((s - 1.1) / 0.3, 0, 1)) }) });
}
// a new kicker walks in from their side's dugout (off the picture) to the plate, and turns to face the roll; the umpire's "Kicker up!"
function upBeat(scr, b, k, sec, sd, cast) {
  // (at a walk, slowing into the box over the last step or two: the legs turned over by the ground covered)
  // (AN-0 on the at-bat's clock: walked in to where their stance is, and straight into it)
  const tr = plateFor(b, sd), kp = tr && b.kind === 'up' ? kickerPlan(tr, BEAT_AT.get(b)[0], sd) : null, a0 = kp ? kp.anchor(kp.t0) : null;
  const hipX = 0;
  const side = kickSide(man(sd, b.kt, b.who)), to = kp ? a0[0] + hipX : PLATE[0] + side * 17, s = k * b.dur, T = b.dur * 0.8, v = WALK_MS * pxPerM(1.3), from = to + (b.kt === 0 ? 1 : -1) * v * (T - 0.25), d = Math.abs(to - from), kx = (t) => from + Math.sign(to - from) * Math.min(d, runTo(t, v, T - 0.5, 0.5)); // (walked up at a walker's pace: the last steps into the box in shot)
  const there = s > T + 0.05, walk = onFoot(kx, 1.3, { n: b.who ?? 0 });
  const rl = tr ? { roller: (q) => tr.roller.at(b.t + q), rat: tr.anchor[0], ry: tr.anchor[1], rpitch: ROLL_PITCH, inHand: tr.roller.hand(b.t + s), ...catcherOpts(tr, b, s, sd) } : { roller: sway };
  // (on the rig the walk in is the at-bat's own: stepped on the ground from off the picture to the box, never a
  // walk drawn somewhere else and swapped for the stance)
  rollView(scr, b, sec, sd, cast, b.kind === 'kickerup' ? { kicker: null, s, ...rl } : kp ? { kicker: kp.keysAt(b.t), s, kat: a0[0], ky: a0[1], krig: true, kside: 0, ...rl }
    : { kicker: [[0, walk], [T, walk], [T + 0.2, BOUNCE]], s, kat: kx(s), kside: there ? 0 : Math.sign(to - from), kas: 'stand', kground: kx, ...rl });
}
// (shown again: the kick, off the end of its roll)
const AGAIN = new WeakMap(), againOf = (b) => { let o = AGAIN.get(b); if (!o) { o = { ...b.src, score: b.score, count: b.count }; const at = BEAT_AT.get(b.src); if (at) BEAT_AT.set(o, at); AGAIN.set(b, o); } return o; }; // (the same at-bat's clock: AN-0)
const kickAgain = (scr, b, k, sec, sd, cast) => rollBeat(scr, againOf(b), (b.from + k * (b.span ?? b.dur)) / b.src.dur, sec, sd, cast); // (span: the stretch of the roll shown, over the beat's time: slowed)
// a relief roller: the manager out to the strip and the roller away with their head down; then the new arm warming up
function changeBeat(scr, b, k, sec, sd, cast) {
  const s = k * b.dur, team = b.team, boss = { look: sd.look[team], animal: TEAMS[sd.ix[team]].manager, build: 'kickball' };
  if (b.phase === 'out') {
    // (the manager out at a walk; a word, the roller shifting, a hand out for the ball. Nobody storms off)
    const mxOf = (t) => 170 - Math.min(72, runTo(t, 72 / 1.35, 1.1, 0.5)), mx = mxOf(s), walk = onFoot(mxOf, 2, { n: 3 });
    rollView(scr, b, sec, sd, cast, { kicker: BOUNCE, rid: b.was, roller: s < 1.6 ? sway : swing('hold', 'step1', 1.5),
      extra: () => drawAt(scr, [[0, walk], [1.5, walk], [1.75, swing('hug', P.clap, 1.2)]], s, mx, -1, boss, sec, { scale: 2, y: 122, big: 2, ground: mxOf }) });
    return;
  }
  const f = (s - 1.7) / 0.7; // (the new arm, on the strip already: a roll to warm up)
  rollView(scr, b, sec, sd, cast, { kicker: BOUNCE, rid: b.now, roller: [[0, 'hold'], [1.2, 'hold'], [1.45, P.wind], [1.7, P.bowl], [2.1, 'ready']], s,
    ball: f > 0 && f < 1 ? [lerp(HAND[0], PLATE[0], f), lerp(HAND[1], PLATE[1] - 6, f), 4 - 2 * f, 0] : null, catcher: f > 0.9 ? 'ready' : P.squat });
}

// ---------- the camera high behind home plate ----------
// The field in perspective: home plate at the bottom, the bases, the outfield and its fence, the stands beyond. A place
// on the field (x to the first-base side, y out to centre) → the screen; the camera tips up and across to follow a ball.
const HY = 110, VK = 100, VD = 95, SCL = 1.35, TW = 228, TH = 152, PX = 34, PY = 28, STANDS = 9;
const proj = (x, y) => { const w = y / (y + VD); return [80 + x * SCL * (1 - w), HY - VK * w, 1 - w]; };
// where the field is dirt: round the plate, the roller's strip, the base paths and the infield's arc
const dirtAt = KB.onDirt;
let TEX = null, TEX_FOR = 0;
// The stands follow the park: beyond the outfield the rows run with the fence's curve, down the sides with the wall.
// For each seat: ROW (which row back), SEAT (which along it), and ROUND (where round the park, 0 … 255, left to right).
let ROW = null, SEAT = null, ROUND = null;
function texture(fence) {
  if (TEX && TEX_FOR === fence) return TEX;
  TEX = new Uint8Array(TW * TH); TEX_FOR = fence; ROW = new Uint8Array(TW * TH); SEAT = new Uint16Array(TW * TH); ROUND = new Uint8Array(TW * TH);
  const fy = new Float32Array(TW).fill(-1), wx = new Float32Array(TH).fill(-1), mid0 = PX + 80; let top = TH;
  for (let th = -46; th <= 46; th += 0.2) { const q = proj(...KB.polar(th, fence)), i = clamp(Math.round(q[0] + PX), 0, TW - 1); fy[i] = q[1] + PY - 5; top = Math.min(top, fy[i]); }
  { let l = fy.findIndex((v) => v >= 0), r = fy.findLastIndex((v) => v >= 0); for (let i = 0; i < TW; i++) if (fy[i] < 0) fy[i] = i < l ? fy[l] : i > r ? fy[r] : fy[i - 1]; }
  for (let y = -30; y < fence; y += 0.5) { const q = proj(40 + y, y), j = Math.round(q[1] + PY); if (j >= 0 && j < TH) wx[j] = q[0] + PX - mid0; } // (the wall down the first-base side; the other is its mirror)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const w = (HY - (j - PY)) / VK; let c = STANDS;
    if (w < 0.95) {
      const y = (VD * w) / (1 - w), sc = SCL * (1 - w), x = (i - PX - 80) / sc, a = Math.abs(x), r = Math.hypot(x, y);
      if (r <= fence && a - y <= 40) {
        const skin = dirtAt(x, y);
        c = Math.abs(a - y) < 0.7 / sc && y > 2 ? W : skin ? (hash(i * 31 + j * 977) < 0.06 ? E : H) : y < a ? M : r > fence - 8 ? ((i + j) % 2 ? H : E) : Math.floor(r / 17) % 2 ? E : (i + j) % 2 ? E : M;
      }
    }
    TEX[j * TW + i] = c;
    if (c === STANDS) { const q = j * TW + i, side = j > fy[i] && wx[j] >= 0, d = side ? Math.abs(i - mid0) - wx[j] : fy[i] - j;
      ROW[q] = Math.max(0, d) >> 1; SEAT[q] = side ? j >> 1 : i >> 1;
      ROUND[q] = side ? (i < mid0 ? 60 * (1 - (j - top) / (TH - top)) : 195 + 60 * ((j - top) / (TH - top))) : 60 + (135 * i) / TW; }
  }
  return TEX;
}
function park(scr, ox, oy, sec, hype, cr, sd, kt) {
  const fence = TUNING.kickball.fence, tex = texture(fence);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = clamp(x - ox + PX, 0, TW - 1), j = clamp(y - oy + PY, 0, TH - 1); let c = tex[j * TW + i];
    if (c === STANDS) { // the crowd, in twos: a head, the dark between the rows; an empty seat where someone has gone home
      const q = j * TW + i, row = ROW[q], seat = SEAT[q], r = hash(seat * 7 + row * 1931), f = fan(cr, sec, r, hash(seat * 13 + row * 71), ROUND[q] / 255);
      c = row % 3 === (f.up ? 1 : 0) ? K : !f.there ? S : r < 0.45 ? S : r < 0.75 ? M : r < 0.92 ? E : H; if (f.up && c !== K) c = cr.wave != null ? lighter(lighter(c)) : lighter(c); else if (f.sour && c !== K) c = S;
    }
    scr.px[y * SW + x] = c;
  }
  const at = (x, y) => { const p = proj(x, y); return [Math.round(p[0]) + ox, Math.round(p[1]) + oy]; };
  for (let th = -46; th <= 46; th += 1) { // the fence, its boards, the foul poles
    const [x, y] = at(...KB.polar(th, fence)), k = Math.floor((th + 46) / 8) % 3;
    scr.rect(x - 1, y - 5, 3, 5, k === 1 ? M : K); scr.rect(x - 1, y - 5, 3, 1, H); if (k === 1 && th % 2) scr.set(x, y - 3, W); if (Math.abs(th) === 46) scr.rect(x, y - 14, 1, 10, W);
  }
  for (const side of [-1, 1]) { // the dugouts, each side's on its own
    const [x, y] = at(side * 62, 6), mine = side < 0 ? 0 : 1;
    scr.rect(x - 11, y - 9, 22, 10, K); scr.rect(x - 12, y - 10, 24, 2, H); scr.rect(x - 11, y, 22, 1, S);
    for (let n = 0; n < 4; n++) { const up = kt === mine && hype > 0.8 && wave(sec, 7, n) > 0; scr.rect(x - 8 + n * 5, y - 5 - (up ? 1 : 0), 2, 2, sd.small[mine].suit === K ? M : W); scr.rect(x - 8 + n * 5, y - 3, 2, 2, sd.small[mine].suit === K ? S : H); }
  }
  for (const [i, bs] of KB.BASES.entries()) { const [x, y] = at(...bs); scr.rect(x - 1, y - 1, i ? 3 : 4, 2, W); scr.rect(x - 1, y + 1, i ? 3 : 4, 1, E); }
  { const [x, y] = at(...KB.STATION.R); scr.rect(x - 2, y, 5, 1, W); }
  return at;
}
// a ball along its path through a play, tt seconds in → [x, y, h]
// (real: the heights in feet the play had, for the cameras on the field; else the high camera's own, lower, so a fly
// stays in its picture)
function ballIn(p, tt, real = false) {
  let g = p.ball[0]; for (const x of p.ball) if (x.t0 <= tt) g = x;
  if (real && g.kind === 'air' && g.apex != null && tt <= g.t1) { const u = clamp((tt - g.t0) / Math.max(0.01, g.t1 - g.t0), 0, 1), U = u * g.u1, at = mid(g.a, g.b, u), e = clamp((u - 0.8) / 0.2, 0, 1);
    const h = 4 * g.apex * U * (1 - U) + g.h0 * (1 - U); return [at[0], at[1], g.hc != null ? lerp(h, g.hc, e * e * (3 - 2 * e)) : h]; }
  if (g.roll && tt <= g.t1) { // (BP-2: a ball down hops and rolls along the same path the play was decided on: sport/ball.js)
    const P = KB.rollOf(p.th, g.a, g.roll), [r, h] = BALL.at(P, tt - g.t0), [ux, uy] = KB.polar(p.th, 1);
    return [g.a[0] + ux * r, g.a[1] + uy * r, Math.max(0, h - BALL.BALLS.kickball.r)];
  }
  const u = clamp((tt - g.t0) / Math.max(0.01, g.t1 - g.t0), 0, 1), v = g.kind === 'ground' ? u * (1.6 - 0.6 * u) : u, at = mid(g.a, g.b, v);
  const h = g.kind === 'bounce' ? Math.abs(Math.sin(Math.PI * 2 * u)) * g.h * (1 - 0.6 * u) : Math.sin(Math.PI * u) * g.h;
  return [at[0], at[1], g.kind === 'carry' ? 1 : tt > g.t1 ? 1.2 : h + (g.kind === 'throw' ? 1.2 : 0)];
}
// where each fielder goes through a play: to the ball, to the base a throw is coming to, to their own base
const TRACKS = new WeakMap(), DUTY = { '1B': 1, '3B': 3, C: 0 }, T_PLANT = 0.25, INFIELD = new Set(['1B', '2B', 'SS', '3B', 'R']); // (T_PLANT: the tuner's plant, from the leap's start to its top)
// where a fielder stands to take a throw at a base: at first, a stride inside the bag, a foot on it, out of the runner's
// lane (they run through it: AK-4)
const onBag = (b) => (b === KB.BASES[1] || (b[0] === KB.BASES[1][0] && b[1] === KB.BASES[1][1]) ? [b[0] - 3.5, b[1] + 0.5] : b);
// KB-55 nobody in the field stands about while the ball is in play: a fielder the play does not send anywhere still goes
// where a fielder goes for that ball, at the pace that ball asks for (not always flat out): an outfielder backs up the one
// going for it or comes in behind a ground ball; an infielder shades over to the ball's side, or out toward a ball in the
// outfield as a relay; the catcher down the first-base line behind a throw there; the roller off the strip to back up.
// From when they read it (their own moment), eased up to speed and down to a stop, then turned to watch it.
const OF = new Set(['LF', 'CF', 'RF']);
function duty(p, out) {
  const L = p.land || p.at || p.held?.at || [0, 100], deep = Math.hypot(L[0], L[1]) > 95, ground = ['grounder', 'dribbler', 'bunt'].includes(p.kind);
  const pace = ground ? (deep ? 15 : 11) : p.kind === 'liner' || p.kind === 'slice' ? 14 : deep ? 11 : 8; // (feet a second: a jog for a routine fly, a run for a ball through)
  const end = (p.end || 4) + 0.05;
  for (const pos of ORDER) {
    const rec = p.track[pos]; if (!rec || rec.runs.length) continue;
    const st = KB.STATION[pos], toward = (f, cap) => { const d = [L[0] - st[0], L[1] - st[1]], l = Math.hypot(d[0], d[1]) || 1, m = Math.min(l * f, cap); return [st[0] + (d[0] / l) * m, st[1] + (d[1] / l) * m]; };
    const nearOF = OF.has(pos) && Math.hypot(L[0] - st[0], L[1] - st[1]) < 90;
    const to = OF.has(pos) ? (deep ? toward(nearOF ? 0.55 : 0.25, nearOF ? 60 : 30) : toward(0.3, 28)) // (behind the one going for it; in behind a ground ball)
      : pos === 'C' ? (ground ? [24, 14] : toward(0.08, 10)) // (down the first-base line behind the throw)
      : pos === 'R' ? (ground ? [18, 30] : toward(0.25, 30))
      : deep ? toward(0.35, 45) : toward(0.18, 12); // (out toward it as a relay; over to the ball's side)
    const n = ORDER.indexOf(pos), o = { top: pace * (0.85 + 0.3 * hash(n * 13 + Math.round(L[0]))), acc: 9 + 4 * hash(n * 7), delay: 0.28 + 0.3 * hash(n * 5 + Math.round(L[1])), bow: (hash(n * 3) - 0.5) * 6 };
    const wall = out[pos].wall; out[pos] = out[pos].map(([t]) => [t, lane(st, to, t, o).at]); out[pos].acts = rec.acts; out[pos].duty = true; if (wall) out[pos].wall = wall;
  }
}
function tracks(p) {
  if (TRACKS.has(p)) return TRACKS.get(p);
  // (a play the matchup engine played (sport/kbplay.js): every fielder where the simulation had them, their own speed
  // and first step, every tenth of a second; their leap at the wall, or their watching it go, from what they did)
  if (p.track) { const out = {};
    for (const pos of ORDER) { const rec = p.track[pos]; if (!rec) { out[pos] = [[0, KB.STATION[pos]]]; continue; } const keys = []; for (let t = 0; t <= (p.end || 4) + 0.05; t += 0.1) keys.push([t, KB.fielderAt(rec, t)]); out[pos] = keys; out[pos].acts = rec.acts;
      const lp = rec.acts.find((a) => a.act === 'leap' || (a.act === 'catch' && a.how === 'wall')), wt = rec.acts.find((a) => a.act === 'watch');
      if (lp || wt) out[pos].wall = { close: !!lp, t: (lp || wt).t + (lp ? T_PLANT : 0) }; }
    duty(p, out);
    TRACKS.set(p, out); return out; }
  const out = {}, bx = p.at?.[0] ?? p.land?.[0] ?? 0, aim = p.at || p.land || [0, 100];
  for (const pos of ORDER) out[pos] = [[0.3, KB.STATION[pos]]];
  if (p.at && p.by) out[p.by].push([p.tf, p.at]);
  for (const g of p.ball) if (g.kind === 'throw' && g.by) out[g.by].push([Math.max(g.t0, out[g.by].at(-1)[0] + 0.2), onBag(g.b)]);
  // a ball going out (AK-1): the outfielder nearest goes back to the wall for it. Only just over, they get there and
  // leap (and a robbed one is a catch, above); well over, they pull up short and turn to watch it go
  const gone = p.res === 'dinger' || p.res === 'gr2', far = gone ? Math.hypot(aim[0], aim[1]) : 0, fence = TUNING.kickball.fence;
  if (gone) { const wallMan = ['LF', 'CF', 'RF'].reduce((a, q) => (Math.hypot(KB.STATION[q][0] - aim[0], KB.STATION[q][1] - aim[1]) < Math.hypot(KB.STATION[a][0] - aim[0], KB.STATION[a][1] - aim[1]) ? q : a)), u = (fence - 2) / far;
    const wall = [aim[0] * u, aim[1] * u], close = far < fence + 12, stop = close ? wall : mid(KB.STATION[wallMan], wall, 0.55);
    out[wallMan].push([Math.max(0.6, (p.hang || 2) - (close ? 0.15 : 1.1)), stop]); out[wallMan].wall = { close, t: p.hang || 2 }; }
  for (const pos of ORDER) {
    if (out[pos].length > 1) continue;
    const st = KB.STATION[pos], to = DUTY[pos] != null ? onBag(KB.BASES[DUTY[pos]]) : pos === 'R' ? st : pos === KB.coverOf(2, p.by, bx) ? KB.BASES[2] : mid(st, aim, pos === 'SS' || pos === '2B' ? 0.45 : 0.3);
    out[pos].push([Math.min(2.4, (p.tf || 2) + 0.4), to]);
  }
  TRACKS.set(p, out); return out;
}
const along = (keys, tt) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= tt) i++; const a = keys[i], b = keys[i + 1]; return !b || tt <= a[0] ? a[1] : mid(a[1], b[1], clamp((tt - a[0]) / (b[0] - a[0]), 0, 1)); };
const DUGOUT = KB.DUGOUTS, COACH = { 1: [52, 30], 3: [-52, 30] }, DECK = [[-24, -4], [24, -4]];
// a runner as the high camera has them: the sprite for what they are doing (sport/kickball.js's runnerAt)
// (the field's own states as the high camera's small figures show them)
const FACE_BALL = new Set(['stand', 'jump', 'ready', 'watch', 'idle', 'target', 'swipe', 'show', 'stretch']);
// (a ball going out over them: the head back watching it go, then the hands on the hips (the 2D figure: stood))
const SMALL_RX = { gone: 'stand', hips: 'stand' };
const SMALL_OF = { ready: 'set', watch: 'stand', idle: 'stand', target: 'up', stretch: 'lunge', swipe: 'low', show: 'up', getup: 'low', ...SMALL_RX };
const SMALL = { kick: 'kick', stand: 'stand', hook: 'hook', dive: 'reach', charge: 'lunge', down: 'slide', slump: 'slump' }, PACE = { run: 8, trot: 5, walk: 4 };
// where everyone in the field is once a play is over: where it left them, then (back0 on) to where they throw the ball
// back from, and to their own places
function homeward(p, tr, pos, back0, tt) {
  if (back0 == null) return along(tr[pos], tt);
  const keys = [[back0, along(tr[pos], back0)]], push = (at, b) => keys.push([Math.max(back0 + at, keys.at(-1)[0] + 0.05), b]);
  for (const g of p.back) { if (g.by === pos && pos !== 'R') push(g.t1 - 0.1, g.b); if (g.from === pos) push(g.t0, g.a); }
  push(keys.at(-1)[0] - back0 + 1.5, KB.STATION[pos]);
  return along(keys, tt);
}
// the ball on its way back to the roller, tau seconds after it starts back → [x, y, h]
function ballBack(p, tau) {
  const g = p.back.findLast((x) => x.t0 <= tau); if (!g) return [...(p.back[0]?.a || p.held.at), 1.2];
  const u = clamp((tau - g.t0) / Math.max(0.01, g.t1 - g.t0), 0, 1), at = mid(g.a, g.b, u);
  return [at[0], at[1], 1.2 + Math.sin(Math.PI * u) * g.h];
}
const CATCH_IN = 0.14, ROOM_PX = 17; // (KB-59 a body's width between catcher and kicker, in picture pixels) // (KB-56 the ball on from the plate into the catcher's hands)
const STEPS = ['run1', 'runa', 'run2', 'runb'], step = (sec, n) => STEPS[Math.floor(sec * 12 + n * 2) % 4];
// (the high camera's semantic doings as flip books, for field3's old poses: a celebration's jumps, the arm round, the
// practice kick, the coach's both hands up, a hand out in the line)
const FLIPS = { bounce: [['knees', 'toes', 'jump', 'up', 'toes'], 8], wave: [['up', 'point', 'look', 'point'], 7], kickcycle: [['stand', 'shift', 'lunge', 'kick', 'poke', 'shift', 'look', 'stand'], 4.5, 0], hold2: [['jump'], 1], shake: [['point'], 1], stab: [['lunge'], 1], grab: [['jump'], 1] };
// (AN-40 one frame rate: a flip book's doings mixed one into the next every frame of 24, eased, never switched)
const flipPose = ([list, rate, off = 1], sec, n, m) => { const c = sec * rate + n * off, i = Math.floor(c), w = c - i, L = list.length; return L < 2 ? verbPose(list[0], sec, m) : mix(verbPose(list[((i % L) + L) % L], sec, m), verbPose(list[(((i + 1) % L) + L) % L], sec, m), w * w * (3 - 2 * w)); };
// Before the game (KB-18, KB-51): the side being introduced in the field at their places taking practice, the other
// kicking to them from the plate off a coach's rolls, the rest of that side by its dugout waiting a turn. Each kicker
// of the order in turn (b.n) gets the ball kicked to them: in to it at their own pace, it fielded (or caught, out
// there), held a moment and thrown across to first (first's own throws to the catcher's spot), and back in to the
// plate. The ball is on its way somewhere the whole time; everyone else stood about (never still) and up on their
// toes as it is kicked. → where the ball is
function practice(b, s, sec, sd, put, facing) {
  const ft = b.team, kt = 1 - ft, tm = sd.c[ft], me = tm.squad[b.n] ?? tm.squad[0], pos = me.pos, n = b.n, st = KB.STATION[pos];
  const tR = 0.45, tK = tR + 0.55, deep = OUTFIELD.has(pos), H = (q) => hash(n * 31 + ft * 7 + q); // (the roll in from the coach; the kick)
  const tgt = pos === 'C' ? [6 + H(1) * 6, 4] : [st[0] + (H(2) - 0.5) * (deep ? 26 : 14), st[1] + (deep ? (H(3) - 0.3) * 24 : (H(3) - 0.7) * 8)], fl = deep ? 1.7 + H(4) * 0.5 : pos === 'C' ? 1.4 : Math.hypot(tgt[0], tgt[1]) / 55; // (a fly out to the outfield, up for the catcher, a grounder to the infield)
  const tC = tK + fl, held = 0.3 + H(5) * 0.25, to = pos === '1B' ? KB.STATION.C : KB.STATION['1B'], tT = tC + held, tf = Math.hypot(to[0] - tgt[0], to[1] - tgt[1]) / (deep ? 75 : 85), tB = tT + tf;
  const back = pos === '1B' ? null : { a: to, b: [2, 4], t0: tB + 0.4, d: Math.hypot(to[0] - 2, to[1] - 4) / 45 };
  // (the side in the field: at their places, the one named going to it)
  for (const p0 of ORDER) { const id = idOf(p0, 8, tm), at0 = KB.STATION[p0], mine = id === b.n || p0 === pos, hp = id * 13 + ft * 100;
    if (mine) { const go = lane(at0, tgt, s, { ...paceOf(man(sd, ft, id).spd, hp), delay: tK + 0.18, bow: 2 }, id), home = lane(tgt, at0, s - tB - 0.6, { top: 5, acc: 4 }, id), at = s > tB + 0.6 ? home.at : go.at;
      const key = s < tK ? 'stand' : s < tC - 0.25 ? go.key ?? 'set' : s < tC + 0.15 ? (deep || pos === 'C' ? 'up' : 'low') : s < tT - 0.1 ? 'set' : s < tT + 0.2 ? 'point' : s < tB + 0.6 ? 'shift' : home.key ?? 'stand';
      put(at[0], at[1], key, s < tT + 0.2 && s > tC ? facing(at[0], to) : facing(at[0], s > tB + 0.6 ? at0 : [0, 0]), sd.small[ft], id); continue; }
    const recv = (p0 === '1B' && pos !== '1B') || (p0 === 'C' && pos === '1B'), ready = s > tK - 0.2 && s < tK + 0.6; // (everyone on their toes as it is kicked)
    const key = recv && s > tT - 0.3 && s < tB + 0.15 ? 'up' : recv && back && s > back.t0 - 0.2 && s < back.t0 + 0.15 ? 'point' : ready ? 'set' : 'stand';
    put(at0[0], at0[1], key, recv ? facing(at0[0], tgt) : facing(at0[0], [0, 0]), sd.small[ft], id); }
  // (the side kicking: one at the plate, a coach rolling from in front of the strip, the rest by their dugout)
  const kid = (n + 4) % 9, kx = KB.STATION.R; put(-3, -2, s > tK - 0.25 && s < tK + 0.25 ? 'kick' : s > tK - 0.5 && s < tK ? 'lunge' : s < tK + 0.7 ? 'poke' : 'stand', 1, sd.small[kt], kid);
  put(kx[0] - 2, kx[1] - 6, s < tR - 0.15 ? 'knees' : s < tR + 0.1 ? 'lunge' : 'stand', -1, sd.small[kt], COACH_ID);
  for (let i = 0; i < 6; i++) { const id = (kid + 1 + i) % 9, d = DUGOUT[kt]; put(d[0] + (kt ? -1 : 1) * (6 + i * 3.2), d[1] - 6 + (i % 2) * 3, i === 0 ? ['stand', 'shift', 'lunge', 'kick', 'poke', 'shift', 'look', 'stand'][Math.floor(sec * 4.5) % 8] : 'stand', kt ? -1 : 1, sd.small[kt], id); }
  // (the ball: rolled in, kicked, fielded and thrown, and back in)
  if (s < tR) return [kx[0] - 2, kx[1] - 6, 1.6];
  if (s < tK) { const u = (s - tR) / (tK - tR); return [lerp(kx[0] - 2, -1, u), lerp(kx[1] - 6, 0, u), 0.3 + Math.abs(Math.sin(u * 9)) * 0.4]; }
  if (s < tC) { const u = (s - tK) / fl; return [lerp(0, tgt[0], u), lerp(0, tgt[1], u), deep || pos === 'C' ? Math.sin(Math.PI * u) * (deep ? 26 : 30) + 1 : Math.abs(Math.sin(u * Math.PI * 3)) * 2 * (1 - u) + 0.3]; }
  const hand = (pt) => [pt[0], pt[1], 2.2];
  if (s < tT) return hand(tgt);
  if (s < tB) { const u = (s - tT) / tf; return [lerp(tgt[0], to[0], u), lerp(tgt[1], to[1], u), 2.2 + Math.sin(Math.PI * u) * (deep ? 9 : 3)]; }
  if (!back || s < back.t0) return hand(to);
  const u = clamp((s - back.t0) / back.d, 0, 1); return u < 1 ? [lerp(back.a[0], back.b[0], u), lerp(back.a[1], back.b[1], u), 2 + Math.sin(Math.PI * u) * 6] : [back.b[0], back.b[1], 0.3];
}
const OUTFIELD = new Set(['LF', 'CF', 'RF']);
// Stood about on the high camera: never one still drawing (AN-0). Each figure its own fidget, a drawing held a moment
// (0.4 to 0.85 s, its own length) then another: weight onto a leg, the head round, hands on the hips, arms folded, down
// on the knees, up on the toes.
const IDLE_SM = ['stand', 'shift', 'look', 'hips', 'fold', 'knees', 'toes'];
function idleSmall(sec, n) {
  const L = 0.4 + 0.45 * hash(n * 13 + 1), f = (sec + hash(n * 5 + 3) * 4) / L, i = Math.floor(f), at = (j) => Math.floor(hash(j * 7 + n * 31) * IDLE_SM.length);
  let a = at(i); if (a === at(i - 1)) a = (a + 1 + (n & 1)) % IDLE_SM.length; return IDLE_SM[a];
}
// On their way somewhere at their own pace (KB-52, "not robots on a line"): a start when they notice (delay), up to
// speed at a footballer's push (acc, feet a second a second) and never past their top (a jog, or a walk for some), easing
// to a stop at the end, on a bow off the straight line (bow, feet at the middle). The stride drawn from the ground
// covered (a frame every quarter stride), not the clock. → { at, d, v, done, key }
function lane(from, to, t, o, n = 0) {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), top = o.top, acc = o.acc ?? 9, ta = top / acc, da = 0.5 * acc * ta * ta, tt = Math.max(0, t - (o.delay ?? 0));
  let d, v; // (up to speed, along at it, down to a stop: or, too short a way for that, up and straight down again)
  if (L <= 2 * da) { const tp = Math.sqrt(L / acc); d = tt < tp ? 0.5 * acc * tt * tt : tt < 2 * tp ? L - 0.5 * acc * (2 * tp - tt) ** 2 : L; v = tt < tp ? acc * tt : tt < 2 * tp ? acc * (2 * tp - tt) : 0; }
  else { const tc = (L - 2 * da) / top; d = tt < ta ? 0.5 * acc * tt * tt : tt < ta + tc ? da + top * (tt - ta) : tt < 2 * ta + tc ? L - 0.5 * acc * (2 * ta + tc - tt) ** 2 : L; v = tt < ta ? acc * tt : tt < ta + tc ? top : tt < 2 * ta + tc ? acc * (2 * ta + tc - tt) : 0; }
  const u = L ? d / L : 1, nx = L ? -(to[1] - from[1]) / L : 0, ny = L ? (to[0] - from[0]) / L : 0, b = Math.sin(Math.PI * u) * (o.bow ?? 0);
  const at = [from[0] + (to[0] - from[0]) * u + nx * b, from[1] + (to[1] - from[1]) * u + ny * b], walk = v < 6.5;
  const key = v < 0.6 ? null : walk ? ['shift', 'run2', 'stand', 'runb'][Math.floor(d / 1.1 + n) % 4] : STEPS[Math.floor(d / 1.6 + n) % 4];
  return { at, d, v, done: d >= L - 1e-6, key };
}
// how long that takes from a start (up to top at acc, down again at the end)
function timeIn(from, to, top, acc) { const L = Math.hypot(to[0] - from[0], to[1] - from[1]), ta = top / acc; return L <= top * ta ? 2 * Math.sqrt(L / acc) : 2 * ta + (L - top * ta) / top; }
// a player's own way of going somewhere (by their speed on the PAST scale, and a few who walk it)
const paceOf = (spd, n, walker = false) => (walker || hash(n * 17 + 5) < 0.18 ? { top: 4.2 + 1.4 * hash(n * 3), acc: 5 } : { top: 9 + 5 * spd + 1.5 * hash(n * 7), acc: 8 + 4 * hash(n * 11) });

// paces (metres a second): a walk to the plate or the dugout, a jog to first on ball four; a body's pixels a metre at a
// close-up's scale (23 units a 1.92 m body); a kicker's own top speed in pixels a second (the sim's run, feet a second)
const WALK_MS = 1.4, JOG_MS = 3.2, pxPerM = (scale) => (23 / 1.92) * scale, sprintPx = (p, scale) => (TUNING.kickball.runBase + TUNING.kickball.runSpd * (p?.spd ?? 0.5)) * 0.3048 * pxPerM(scale);
// each one's stride on the field at k: the ground they have covered (feet, the field's own) over the stride length at
// each moment's pace (runcycle.js), worked out a 24th of a second at a time from the start of the beat and kept. Each
// figure followed by its kit and number (in the order drawn); → per figure { ph, ms } (metres a second)
const STRIDES = new WeakMap();
function kbStrides(b, k, sec, sd, cast, opts, Anow) {
  const dur = Math.max(0.05, b.dur), sec0 = sec - k * dur, DT = 1 / 24, idOf2 = (A) => { const seen = new Map(); return A.map((a) => { const base = `${a.look === sd.small[0] ? 0 : a.look === sd.small[1] ? 1 : 'x'}:${a.id}`, n = seen.get(base) ?? 0; seen.set(base, n + 1); return `${base}#${n}`; }); };
  let c = STRIDES.get(b); if (!c || c.sec0 !== sec0) { c = { sec0, grid: [] }; STRIDES.set(b, c); }
  const n = Math.max(0, Math.ceil((k * dur) / DT)) + (opts.ahead ?? 0); // (and ahead: what they are about to do, KB-54's anticipation)
  while (c.grid.length <= n + 1) {
    const i = c.grid.length, A = fieldView(null, b, Math.min(1, (i * DT) / dur), sec0 + i * DT, sd, cast, { ...opts, dry: true }), ids = idOf2(A), prev = c.grid[i - 1], row = new Map();
    A.forEach((a, j) => { const q = prev?.get(ids[j]), dm = q ? Math.hypot(a.x - q.x, a.y - q.y) * 0.3048 : 0, ms = dm / DT; row.set(ids[j], { x: a.x, y: a.y, ph: (q?.ph ?? (j * 0.37) % 1) + (ms > 0.3 ? dm / cycleM(ms) : 0), ms, key: a.key, dir: a.dir, up: a.up ?? 0 }); });
    c.grid.push(row);
  }
  const f = (k * dur) / DT, i0 = Math.floor(f), w = f - i0, ids = idOf2(Anow);
  if (opts.motion) return ids.map((id) => motionOf(c.grid, i0, w, id));
  return ids.map((id) => { const a = c.grid[i0].get(id), z = c.grid[i0 + 1]?.get(id) ?? a; return a ? { ph: a.ph + (z.ph - a.ph) * w, ms: z.ms } : null; });
}
// KB-58 two out and the count full: the runners go with the roll (nothing to lose on a strike or a ball four), so on a
// foul they are already on their way: they see it go foul, plant hard and sit back on it, turn, and jog back to their
// bag. Feet a second on the field; times from the roll's release (rb: the roll beat).
const fullTwo = (b) => (b.outs ?? 0) === 2 && b.e && b.e.b === 3 && b.e.st === 2 && (b.on || []).some((id) => id >= 0);
function runOnFoul(b, s, put, sd, kt) {
  const at = BEAT_AT.get(b), rb = at ? at[0].slice(0, at[1]).findLast((x) => x.kind === 'roll' && x.e === b.e) : null, travel = rb?.travel ?? 1.1;
  const T = s + (b.off ?? 0) + travel, see = travel + 0.75; // (seconds since it was let go; they know it is foul once it lands foul or the umpire has it, a moment after the kick)
  (b.on || []).forEach((id, i) => { if (id < 0) return; const A = KB.BASES[i + 1], Bn = KB.BASES[(i + 2) % 4], u = [(Bn[0] - A[0]) / KB.BASE, (Bn[1] - A[1]) / KB.BASE], spd = 18 + 6 * (man(sd, kt, id).spd ?? 0.5), acc = 16;
    const out = (t) => { const ta = spd / acc; return t <= 0 ? 0 : t < ta ? 0.5 * acc * t * t : 0.5 * acc * ta * ta + spd * (t - ta); }, vAt = (t) => Math.min(spd, acc * Math.max(0, t));
    const v1 = vAt(see), x1 = out(see), dec = 30, tD = v1 / dec, far = x1 + (v1 * v1) / (2 * dec), back0 = see + tD + 0.2; // (the plant: hard, a few strides; a beat turned; then back)
    let d, key, dir = u[0] >= 0 ? 1 : -1;
    if (T < see) { d = out(T); key = T < 0.15 ? 'ready' : 'run'; }
    else if (T < see + tD) { const q = T - see; d = x1 + v1 * q - 0.5 * dec * q * q; key = 'run'; }
    else if (T < back0) { d = far; key = 'ready'; dir = -dir; }
    else { const w = lane([far, 0], [0, 0], T - back0, { top: 13, acc: 12 }); d = w.at[0]; key = w.done ? 'stand' : 'run'; dir = -dir; }
    put(A[0] + u[0] * d, A[1] + u[1] * d - 1, key, dir, sd.small[kt], id); });
}
// (KB-54) one figure's motion from the grid around row i0 (+w): its speed now, a moment ago and a moment on, the
// acceleration over the last half second, what it is doing (canonical: a run is a run, whatever drawing it had) and since
// when, what it was doing before, what it is about to do, and a turn under way. → the mini body's input (kbmini.js)
const IDLEK = new Set(['stand', 'idle', 'shift', 'look', 'hips', 'fold', 'knees', 'toes', 'watch0']);
const canonK = (r) => (!r ? null : r.ms > 0.35 && (STEPS.includes(r.key) || IDLEK.has(r.key) || r.key === 'run2' || r.key === 'runb') ? 'run' : STEPS.includes(r.key) ? 'stand' : IDLEK.has(r.key) ? 'stand' : r.key);
function motionOf(G, i0, w, id) {
  const at = (i) => G[Math.max(0, Math.min(G.length - 1, i))]?.get(id), a = at(i0), z = at(i0 + 1) ?? a; if (!a) return null;
  const ms = a.ms + (z.ms - a.ms) * w, key = canonK(a), DT = 1 / 24;
  let j = i0; while (j > 0 && canonK(at(j - 1)) === key && i0 - j < 48) j--; const s = (i0 - j + w) * DT, prevR = j > 0 ? at(j - 1) : null, prev = prevR && j > 0 ? canonK(prevR) : null;
  let jp = j - 1; while (jp > 0 && canonK(at(jp - 1)) === prev && j - jp < 48) jp--; const ps = (j - jp) * DT;
  const accH = []; for (let q = 0; q < 12; q++) { const r1 = at(i0 - q), r0 = at(i0 - q - 1); accH.push(r1 && r0 ? (r1.ms - r0.ms) / DT : 0); }
  let next = null, tn = null; for (let q = 1; q <= 8; q++) { const r = at(i0 + q), kq = canonK(r); if (r && kq !== key) { next = kq; tn = q * DT - w * DT; break; } }
  let msWas = 0; for (let q = 1; q <= 8; q++) msWas = Math.max(msWas, at(i0 - q)?.ms ?? 0); let stopS = null; if (ms <= 0.35) { for (let q = 0; q <= 8; q++) if ((at(i0 - q)?.ms ?? 0) > 0.35) { stopS = q * DT + w * DT; break; } }
  // (a turn: the way they face changed within the last quarter second: through the front, not flipped)
  let turn = 1; for (let q = 0; q <= 6; q++) { const r0 = at(i0 - q), r1 = at(i0 - q - 1); if (r0 && r1 && r0.dir !== r1.dir) { const u = clamp((q * DT + w * DT) / 0.25, 0, 1); turn = -Math.cos(u * Math.PI); break; } }
  return { key, s, prev, ps, ms, ph: a.ph + (z.ph - a.ph) * w, acc: accH[0], accH, next, tn, msNext: at(i0 + 6)?.ms ?? ms, msWas, stopS, turn, up: a.up };
}
// KB-60 the ball on the high camera: in the hands of whoever has it, from the take to the throw (it goes where the
// hands go: gathered at the chest, carried back with the arm, let go out in front), out of the hand into its throw
// and into the next pair of hands over the last frames of its way, never a jump from a hand to the ground under them;
// loose, drawn as it moves (kbBall): long along its way when quick, flat on the ground the frame it bounces, turning
function overheadBall(scr, b, p, live, tt, back0, ball, A, hands, sd, at, proj, opts) {
  const lift3 = (q) => { const bs = proj(q[0], q[1]); return q[2] * 1.5 * bs[2]; };
  const scrOf = (q) => { const [x, y] = at(q[0], q[1]); return [x, y - lift3(q)]; };
  const fielders = A.map((a, i) => ({ a, i })).filter(({ a, i }) => a.id >= 0 && hands[i] && a.look === sd.small[1 - b.kt]);
  const near = (q, d = 6) => fielders.map((f) => ({ ...f, d: Math.hypot(f.a.x - q[0], f.a.y - q[1]) })).filter((f) => f.d < d).sort((x, y) => x.d - y.d)[0] ?? null;
  const [gx, gy] = at(ball[0], ball[1]);
  let pos = scrOf(ball), mo = null, held = false;
  if (live && p) {
    const segs = back0 != null && tt >= back0 ? p.back.map((g) => ({ ...g, t0: g.t0 + back0, t1: g.t1 + back0 })) : p.ball, g = segs.findLast((x) => x.t0 <= tt + 1e-6);
    const loose = g && tt < g.t1 && !(g.kind === 'carry');
    const fnB = (q) => (back0 != null && q >= back0 ? ballBack(p, q - back0) : ballIn(p, Math.max(0, q), true));
    if (!loose) { const h = near(ball); if (h) { pos = hands[h.i]; held = true; } }
    else {
      const a0 = scrOf(fnB(tt - 1 / 24)), a2 = scrOf(fnB(tt + 1 / 24)), q0 = fnB(tt - 1 / 24), q2 = fnB(tt + 1 / 24);
      mo = motionOfBall([a0[0], a0[1], 1.5, 0], [pos[0], pos[1], 1.5, 0], [a2[0], a2[1], 1.5, 0]);
      const land = ball[2] < 0.5 && q0[2] > ball[2] + 0.25 && q2[2] > ball[2] + 0.25; mo.squash = land ? 1 : 0; mo.spin = (ball[0] * 0.9 + ball[1] * 0.6) / 0.42;
      // (out of the thrower's hand over its first frames, into the taker's over its last: eased, so it is never off a hand)
      const E = 0.16, fromH = g.kind === 'throw' || g.kind === 'ground' ? near(g.a, 7) : null, toH = (g.kind === 'throw' || g.kind === 'air') && g.b ? near(g.b, 7) : null;
      if (fromH && tt - g.t0 < E) { const u = (tt - g.t0) / E, e = u * u * (3 - 2 * u); pos = [hands[fromH.i][0] + (pos[0] - hands[fromH.i][0]) * e, hands[fromH.i][1] + (pos[1] - hands[fromH.i][1]) * e]; }
      if (toH && g.t1 - tt < E && g.t1 > tt && (g.kind === 'throw' || p.res === 'caught')) { const u = 1 - (g.t1 - tt) / E, e = u * u * (3 - 2 * u); pos = [pos[0] + (hands[toH.i][0] - pos[0]) * e, pos[1] + (hands[toH.i][1] - pos[1]) * e]; }
    }
  }
  // (the shade on the grass under it, smaller and fainter as it goes up; none in a hand, the player's own covers it)
  if (!held) { const up = gy - pos[1]; scr.tone(gx - 1, gy, up > 4 ? 2 : 3, 1, up > 1 ? 2 : 1); }
  kbBall(scr, pos[0], pos[1] - (held ? 0 : 1), held ? 1.1 : 1.35, mo ?? {});
}
function fieldView(scr, b, k, sec, sd, cast, opts = {}) {
  const kt = b.kt, ft = 1 - kt, e = b.e, p = b.p || (e?.play && !e.play.foul ? e.play : null), s = k * b.dur, A = [];
  const tt = b.pt ? lerp(b.pt[0], b.pt[1], k) : 0, live = b.kind === 'play' || b.kind === 'replay' || b.kind === 'settle' || b.kind === 'dash', back0 = b.kind === 'settle' ? b.back0 : null;
  const bounce = () => 'bounce', wave = () => 'wave'; // (up and down; an arm round and round: posed as such, KB-54 (kbmini.js), and in field3 by FLIPS) // (up and down: crouched, on the toes, off the ground, landing; an arm round and round)
  const put = (x, y, key, dir, look, id = -1, go = null) => A.push({ x, y, key, dir, look, id, go });
  const facing = (x, to) => (to[0] >= x ? 1 : -1);
  let ball = null;
  const stations = (team, rl, u = 1, from = null) => { for (const pos of ORDER) { const st = KB.STATION[pos], at = from ? mid(from, st, u) : st; put(at[0], at[1], u < 1 ? step(sec, pos.length) : 'stand', from ? facing(from[0], st) : 1, sd.small[team], idOf(pos, rl, sd.c[team])); } };
  const onBase = (on) => on.forEach((id, i) => { if (id >= 0) put(KB.BASES[i + 1][0], KB.BASES[i + 1][1] - 1, 'stand', 1, sd.small[kt], id); }); // (each runner their own self: AN-heads)
  if (live && p) {
    const tr = tracks(p), dug = DUGOUT[kt]; ball = back0 != null ? ballBack(p, tt - back0) : ballIn(p, tt, !!opts.cam3);
    for (const pos of ORDER) {
      const at = homeward(p, tr, pos, back0, tt), nx = homeward(p, tr, pos, back0, tt + 0.2), mv = Math.hypot(nx[0] - at[0], nx[1] - at[1]) > 0.4;
      const mine = pos === p.by, got = mine && Math.abs(tt - p.tf) < 0.35;
      // (a throw from here: the gather 0.45 s before it is let go to the follow-through 0.4 s after, kbmoves.js; its time
      // on the play's clock (a throw back in after the play, from when the ball started back))
      const tg = (back0 != null ? p.back.map((g) => ({ ...g, t0: g.t0 + back0 })) : []).concat(p.ball.filter((g) => g.kind === 'throw')).find((g) => g.from === pos && tt - g.t0 > -0.45 && tt - g.t0 < 0.4), thr = !!tg;
      const wall = tr[pos].wall, leap = wall && wall.close && Math.abs(tt - wall.t) < 0.3, watch = wall && !wall.close && tt > wall.t - 1.1; // (at the wall: the leap, or pulled up watching it go)
      // (a throw coming to them at a bag: the call it ends in says what they do with it: a tag (or the plate), down for
      // the swipe until the call and the ball shown after an out; else the stretch for it, a foot on the bag)
      const inc = p.ball.find((g) => g.kind === 'throw' && g.by === pos && tt > g.t0 - 1.6 && tt < g.t1 + 1.2), call = inc ? p.calls.find((c) => c.base === inc.to && c.t >= inc.t1 - 0.05 && c.t - inc.t1 < 0.8) : null;
      const tagging = !!call && (call.how === 'tag' || call.how === 'jar'), tEnd = inc ? (tagging ? call.t + 0.15 : inc.t1 + 0.15) : 0;
      const taking = inc && tt > inc.t1 - 0.55 && tt < tEnd ? inc : null, showing = inc && tagging && !call.safe && tt >= tEnd && tt < call.t + 1.1;
      const waiting = inc && !taking && !showing && !mv && tt < inc.t1; // (at the bag for it, a target: both hands up)
      // (a cut-off leap for a ball in the air over an infielder: up off the ground, their own leap, at its moment)
      const acts = tr[pos].acts || [], cl = !wall && acts.find((x) => x.act === 'leap'), cleap = cl && tt > cl.t - 0.05 && tt < cl.t + T_PLANT * 2 + 0.15;
      // (AN-12 laid out for it, on the ground or in the air: the launch, the flight, down on the chest, and up off it before
      // the throw, the belly push to a knee to the feet)
      const dv = (tr[pos].acts || []).find((x) => x.act === 'dive'), dtau = dv && back0 == null ? tt - dv.t : null, diving = dtau != null && dtau > -0.12 && dtau < DIVE_DOWN + upSecs('chest');
      const busy = diving ? (dtau < DIVE_DOWN || !RIG.on ? 'dive' : 'getup') : got ? (dv ? (p.res === 'caught' ? 'show' : 'watch') : p.dive ? 'dive' : p.res === 'caught' ? 'jump' : 'lunge') : leap || cleap ? 'jump' : watch && !mv ? (tt < wall.t + 0.7 ? 'gone' : 'hips') : taking ? (tagging ? 'swipe' : inc.to === 'cut' || inc.to === 'R' ? 'target' : 'stretch') : showing ? 'show' : waiting ? 'target' : null;
      // (not in it, standing: before they set off, the ready (the split step as it is kicked); in the play, watching it,
      // set; once it is over, standing about (FT-9))
      const go0 = p.track?.[pos]?.runs[0]?.t0 ?? Infinity, over = back0 != null || tt > p.end + 0.3;
      const still = over ? 'idle' : tt < Math.min(go0, 1.4) ? 'ready' : 'watch', other = busy ?? (mv ? step(sec, pos.length) : still);
      const lift = (who) => 1.2 + 1.6 * (man(sd, ft, who).sk?.catching?.pow ?? 0.5);
      const up = leap ? Math.max(0, Math.sin(clamp((tt - wall.t + 0.3) / 0.6, 0, 1) * Math.PI)) * lift(idOf(pos, e.rl, sd.c[ft])) : cleap ? Math.max(0, Math.sin(clamp((tt - cl.t + 0.05) / (T_PLANT * 2 + 0.2), 0, 1) * Math.PI)) * Math.min(lift(idOf(pos, e.rl, sd.c[ft])), Math.max(0.6, (cl.h ?? 8) - 6.4)) : 0; // (off the ground: their own leap, feet; at a cut-off, only as high as the ball needs)
      let key = thr && (tt - tg.t0 > -0.3 || !busy) ? 'point' : other; const id = idOf(pos, e.rl, sd.c[ft]);
      // (KB-55 the ball going by close to them, not theirs: a stab down at it as it skips past, a grab up at one over
      // them, from just before it comes to just after; their eyes on it after)
      let byDir = null;
      if (!mine && !busy && !thr && back0 == null && tt < (p.end ?? 9)) { let best = null; for (let q = tt - 0.35; q <= tt + 0.3; q += 0.05) { if (q < 0.15) continue; const bq = ballIn(p, q, !!opts.cam3), d = Math.hypot(bq[0] - at[0], bq[1] - at[1]); if (d < 7 && bq[2] < 9 && (!best || d < best.d)) best = { d, q, h: bq[2], x: bq[0] }; }
        if (best && tt > best.q - 0.25 && tt < best.q + 0.35) { key = best.h < 2.5 ? 'stab' : 'grab'; byDir = best.x >= at[0] ? 1 : -1; } }
      const toThrow = inc && (taking || waiting) ? [inc.a[0] - at[0], inc.a[1] - at[1]] : null;
      put(at[0], at[1], key, byDir ?? (mv ? facing(at[0], nx) : facing(at[0], [ball[0], 0])), sd.small[ft], id, key === 'point' ? [tg.b[0] - at[0], tg.b[1] - at[1]] : mv ? [nx[0] - at[0], nx[1] - at[1]] : toThrow && !tagging ? toThrow : wall && tt > wall.t - 0.6 ? [at[0], at[1]] : null); if (up) A.at(-1).up = up; // (at the wall: facing it; at a bag, the throw)
      // (FS-4 a short drift back under a ball in the air: a backpedal, square to the plate with the eyes on it; further, the
      // drop step and run with the head turned back to it)
      const rn = mv && back0 == null ? (tr[pos].runs || []).findLast((r) => r.t0 <= tt) : null, dr = rn ? [rn.b[0] - rn.a[0], rn.b[1] - rn.a[1]] : null, dl = dr ? Math.hypot(dr[0], dr[1]) : 0;
      const pedal = rn && rn.why === 'ball' && ['fly', 'pop', 'liner', 'slice'].includes(p.kind) && tt < (p.hang ?? 0) && dl > 1 && dl < 22 && (dr[0] * rn.a[0] + dr[1] * rn.a[1]) / (dl * (Math.hypot(rn.a[0], rn.a[1]) || 1)) > 0.6;
      { const a = A.at(-1); a.tau = tt; a.pos = pos; if (pedal) a.pedal = true; if (inc && inc.to === 'cut' && tt > inc.t1 + 0.12 && !thr && !mv) a.go = [-at[0], 45 - at[1]]; /* (the cut-off with it and no throw on: turned in, the runners checked) */ if (diving) { a.dive = dtau; if (dtau >= DIVE_DOWN) a.getup = { kind: 'chest', tau: dtau - DIVE_DOWN }; a.go = [dv.at[0] - at[0], dv.at[1] - at[1]]; if (Math.hypot(a.go[0], a.go[1]) < 1) a.go = [ball[0] - at[0], ball[1] - at[1]]; } a.infield = INFIELD.has(pos); a.seed = id * 7 + ft * 31 + pos.length;
        // (FS-3 taking it: the take on their record (a catch, a ground ball fielded, a throw taken at a bag), the arms and
        // the body going to where the ball is as it comes, from half a second before)
        const take = acts.find((x) => (x.act === 'catch' || x.act === 'field') && x.how !== 'wall' && tt > x.t - 0.55 && tt < x.t + 0.2) ?? (taking && !tagging ? { t: taking.t1, how: 'set', act: 'take' } : null);
        if (take) a.take = take; a.glove = man(sd, ft, id).foot === 'L' ? 'R' : 'L';
        if (taking && !tagging) a.stretchW = clamp((tt - (taking.t1 - 0.55)) / 0.4, 0, 1); /* (KB-57 the stretch out to the throw, from half a second before it gets there) */
        // (off from the ready: the first strides come out of the stance, over a quarter of a second)
        if (mv && tt - go0 < 0.25 && tt >= go0) a.rise = { w: (tt - go0) / 0.25, tau: go0 }; }
      // (the throw takes over from the fielding (the ball taken, a throw coming in) as the arm swings back for it: a throw
      // straight after taking the ball comes out of the taking from there, not cut in half-way through its cocking)
      if (key === 'point' && RIG.on) { const a = A.at(-1), tIn = tg.t0 - (busy ? 0.3 : 0.45), ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
        a.mv = throwAt(tg, tt, man(sd, ft, id).foot === 'L' ? 'L' : 'R'); a.hand = man(sd, ft, id).foot === 'L' ? 'L' : 'R'; a.cock = tt > tg.t0 - 0.3; // (the throw as a move on the rig, toward where it goes; the ball in its hand once the hands part)
        a.from = { key: other, w: Math.min(ease((tt - tIn) / 0.15), ease((tg.t0 + 0.4 - tt) / 0.15)) }; // (in from what they were doing over 0.15 s, out into what comes next)
        // (and turned with it: from the way they were running (or to the ball) round to where the throw goes)
        const un = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }, g0 = un(mv ? [nx[0] - at[0], nx[1] - at[1]] : [ball[0] - at[0], ball[1] - at[1]]), g1 = un(a.go), w = a.from.w;
        a.go = [g0[0] + (g1[0] - g0[0]) * w, g0[1] + (g1[1] - g0[1]) * w]; if (Math.hypot(a.go[0], a.go[1]) < 1e-3) a.go = g1; }
    }
    for (const r of p.runners) {
      const stay = b.win?.id === r.id, w = KB.runnerAt(p, r, tt, dug, stay); if (w.how === 'gone') continue;
      const a = KB.runnerAt(p, r, tt - 0.15, dug, stay).at, n = KB.runnerAt(p, r, tt + 0.15, dug, stay).at, d = [n[0] - a[0], n[1] - a[1]], mv = Math.hypot(d[0], d[1]) > 0.2, dir = mv ? (d[0] >= 0 ? 1 : -1) : w.at[0] < 0 ? -1 : 1;
      const done = back0 != null || tt > p.end + 0.3, onBag2 = !mv && r.end >= 1 && r.end <= 3 && w.how !== 'pump'; // (on a bag once it is over: standing about with the one there)
      const key = w.how === 'getup' ? (RIG.on ? 'getup' : w.up.tau < 0.4 ? SMALL[w.up.kind === 'hook' ? 'hook' : w.up.kind === 'back' ? 'down' : 'dive'] : 'stand') : SMALL[w.how] || (w.how === 'pump' ? (b.lifts?.[r.id] === 'add' ? 'up' : bounce(r.id)) : !mv ? (stay && r.home != null && tt > r.home ? bounce(r.id) : done && onBag2 ? 'idle' : 'stand') : STEPS[Math.floor(sec * PACE[w.how] * 1.5 + r.id * 2) % 4]);
      const lg = !mv && (w.how === 'getup' || SMALL[w.how] && w.how !== 'stand' && w.how !== 'kick') ? r.legs.findLast((g) => g.t0 <= tt) : null, way = lg ? [KB.BASES[lg.b % 4][0] - KB.BASES[lg.a % 4][0], KB.BASES[lg.b % 4][1] - KB.BASES[lg.a % 4][1]] : null; // (down and getting up: still facing the way they came in)
      put(w.at[0], w.at[1] - 1, key, key === 'reach' ? -(way ? (way[0] >= 0 ? 1 : -1) : dir) : way ? (way[0] >= 0 ? 1 : -1) : dir, sd.small[kt], r.id, mv ? d : way); A.at(-1).seed = r.id * 11 + kt * 17 + 101; if (w.up) A.at(-1).getup = w.up;
    }
    // the winning run: the bench out to the plate to meet it, at once if nothing can stop it, else once it is in
    if (b.win && !b.replay) { const from = b.win.sure ? Math.max(0.6, b.win.t - 3) : b.win.t + 0.4;
      for (let n = 0; n < 7 && tt > from; n++) { const u = clamp((tt - from - n * 0.12) / 2.2, 0, 1), to = [4 + Math.cos(n * 0.9) * 6, -5 + Math.sin(n * 0.9) * 4], at = mid(dug, to, u); put(at[0], at[1], u < 1 ? step(sec, n) : bounce(n), facing(at[0], to), sd.small[kt], (n + 3) % 8, u < 1 ? [to[0] - dug[0], to[1] - dug[1]] : null); } }
  } else if (b.move === 'celebrate') { // (PO-1: the winners out to the mound, jumping on each other; the others off to their dugout)
    const w = b.team, u = clamp(k * 1.4, 0, 1);
    ORDER.forEach((pos, n) => { const st = KB.STATION[pos], to = [Math.cos(n * 0.7) * 5, 30 + Math.sin(n * 0.7) * 4], at = mid(st, to, u); put(at[0], at[1], u < 1 ? step(sec, n) : bounce(n), facing(at[0], to), sd.small[w], idOf(pos, 8, sd.c[w])); });
    ORDER.forEach((pos, n) => { const st = KB.STATION[pos], at = mid(st, DUGOUT[1 - w], u * 0.8); put(at[0], at[1], u < 1 ? step(sec, n + 3) : 'stand', facing(at[0], DUGOUT[1 - w]), sd.small[1 - w], idOf(pos, 8, sd.c[1 - w])); });
  } else if (b.move === 'shake') { // after it all: the two sides in line past each other between the plate and the strip, a hand for everyone
    for (const team of [0, 1]) for (let n = 0; n < 9; n++) { const dirn = team ? -1 : 1, x = clamp(dirn * (-34 + s * 7 - n * 5), -34, 34), y = 48 + team * 3; if (Math.abs(x) < 34) put(x, y, 'shake', dirn, sd.small[team], n < 8 ? n : COACH_ID); else put(dirn * -(36 + n * 2.5), 46 + (n % 3) * 3, 'stand', dirn, sd.small[team], n < 8 ? n : COACH_ID); }
  } else if (b.move === 'practice') { ball = practice(b, s, sec, sd, put, facing);
  } else if (b.move === 'take') { // the home side out to their places: each when they go, at their own pace, on their own line (KB-52)
    ORDER.forEach((pos, n) => { const id = idOf(pos, 8, sd.c[1]), sn = 90 + n, from = [DUGOUT[1][0] - (n - 4) * 1.3, DUGOUT[1][1] + ((n * 5) % 3) - 1], to = KB.STATION[pos], dl = hash(sn * 3 + 2) * 1.1;
      const w = lane(from, to, s, { ...paceOf(man(sd, 1, id).spd, sn), delay: dl, bow: (hash(sn * 9) - 0.5) * 16 }, n);
      if (s > dl - 0.5) put(w.at[0], w.at[1], w.key ?? 'stand', w.done ? 1 : facing(w.at[0], to), sd.small[1], id); }); }
  else if (b.move === 'swap') { // one side in to its dugout, the other out to the field: each at their own pace, when they get going, on their own line
    const was = ft, now = kt, tr = p ? tracks(p) : null, t1 = p ? p.end + 2.1 : 0; // (from where the last play left them)
    const spot = (team, n) => [DUGOUT[team][0] + (n - 4) * 2.2 * (team ? -1 : 1) * 0.6, DUGOUT[team][1] + ((n * 5) % 3) - 1]; // (each to their own place along the dugout, not one point)
    ORDER.forEach((pos, n) => { const id = idOf(pos, b.rl, sd.c[was]), from = tr ? along(tr[pos], t1) : KB.STATION[pos], to = spot(was, n), sn = was * 40 + n;
      const w = lane(from, to, s, { ...paceOf(man(sd, was, id).spd, sn, pos === 'C'), delay: 0.15 + hash(sn * 3 + 1) * 1.2, bow: (hash(sn * 9) - 0.5) * 10 }, n);
      if (!w.done) put(w.at[0], w.at[1], w.key ?? 'stand', facing(w.at[0], to), sd.small[was], id); });
    for (const [n, r] of (p ? p.runners : []).entries()) { const w0 = KB.runnerAt(p, r, t1, DUGOUT[now]); if (w0.how === 'gone') continue; const to = spot(now, 6 + n), sn = now * 40 + 20 + n;
      const w = lane(w0.at, to, s, { ...paceOf(man(sd, now, r.id).spd, sn, true), delay: 0.3 + hash(sn) * 0.8, bow: (hash(sn * 9) - 0.5) * 6 }, n); if (!w.done) put(w.at[0], w.at[1], w.key ?? 'stand', facing(w.at[0], to), sd.small[now], r.id); }
    ORDER.forEach((pos, n) => { const id = idOf(pos, 8, sd.c[now]), from = spot(now, n), sn = now * 40 + 10 + n, to = [KB.STATION[pos][0] + (hash(sn) - 0.5) * 4, KB.STATION[pos][1] + (hash(sn * 2) - 0.5) * 4];
      const w = lane(from, to, s, { ...paceOf(man(sd, now, id).spd, sn), delay: 0.6 + hash(sn * 3 + 2) * 1.8, bow: (hash(sn * 9) - 0.5) * 14 }, n), out = s > (0.6 + hash(sn * 3 + 2) * 1.8) - 0.6; // (up out of the dugout a moment before)
      if (out) put(w.at[0], w.at[1], w.key ?? 'stand', w.done ? 1 : facing(w.at[0], to), sd.small[now], id); });
  } else if (b.move === 'relief') { // a change of roller: the new one in from the bullpen down the line, the ball handed over at the strip, the old one off to the dugout, the manager after
    const tm = b.team, R = KB.STATION.R, pen = [tm ? 96 : -96, 92], dug = DUGOUT[tm], inn = clamp(s / 3.4, 0, 1), off = clamp((s - 2) / 3, 0, 1), boss = clamp((s - 2.6) / 2.4, 0, 1);
    for (const pos of ORDER) if (pos !== 'R') put(KB.STATION[pos][0], KB.STATION[pos][1], 'stand', 1, sd.small[tm], idOf(pos, 8, sd.c[tm]));
    onBase(b.on);
    const a = mid(pen, [R[0] + 3, R[1] + 2], inn); put(a[0], a[1], inn < 1 ? step(sec, 1) : 'stand', facing(a[0], R), sd.small[tm], b.now);
    const o = mid(R, dug, off); put(o[0], o[1], off > 0 ? step(sec * 0.6, 2) : 'stand', facing(o[0], dug), sd.small[tm], b.was);
    const m = mid([R[0] - 4, R[1] - 1], dug, boss); put(m[0], m[1], boss > 0 ? step(sec * 0.6, 3) : s > 1.4 && s < 2 ? 'up' : 'stand', boss > 0 ? facing(m[0], dug) : 1, sd.small[tm], COACH_ID);
    ball = s < 1.7 ? [R[0], R[1], 1.5] : s < 3.4 ? [m[0], m[1], 2] : [a[0], a[1], 1.5]; // (in the roller's hand; the manager's; the new one's)
  } else {
    stations(ft, b.rl);
    if (b.move === 'walk') { // the kicker trots down to first, and everyone forced moves up
      const u = clamp((k * b.dur * JOG_MS * 3.28) / KB.BASE, 0, 1), ids = [e.who, ...e.on], was = [0, 1, 2, 3];
      ids.forEach((id, i) => { if (id < 0) return; const to = i === 0 ? 1 : e.after.on.indexOf(id) + 1 || 4, at = mid(KB.BASES[was[i]], KB.BASES[to % 4], to === was[i] ? 0 : u); put(at[0], at[1] - 1, to !== was[i] && u < 1 ? step(sec, i) : 'stand', 1, sd.small[kt], id); });
    } else if (b.move === 'foul' && fullTwo(b)) runOnFoul(b, s, put, sd, kt);
    else onBase(b.on);
    if (b.move === 'kback') { // struck out: the long walk back to the dugout, the ball back to the roller
      const from = [3, -2], d = Math.hypot(DUGOUT[kt][0] - from[0], DUGOUT[kt][1] - from[1]), at = mid(from, DUGOUT[kt], clamp((s * WALK_MS * 3.28) / d, 0, 1)); // (walked back, head down)
      put(at[0], at[1], step(sec * 0.6, 1), facing(at[0], DUGOUT[kt]), sd.small[kt], e.who);
      const f = clamp((s - 0.3) / 0.8, 0, 1), bb = mid(KB.STATION.C, KB.STATION.R, f); ball = [bb[0], bb[1], 1.2 + Math.sin(Math.PI * f) * 5];
    }
    if (b.move === 'foul') { // a foul: where it went. A ball boy out from the wall for it (or a fielder under it, caught)
      const fp = e.play, th = (fp.th * Math.PI) / 180, sn = Math.abs(Math.sin(th)), cs = Math.cos(th), r = clamp(Math.min(fp.d || 60, 30 / Math.max(0.05, sn - cs)), 28, 110), to = [Math.sin(th) * r, cs * r], sg = Math.sign(fp.th) || 1;
      const sf = s + (b.off ?? 0), f = clamp(sf / 1.1, 0, 1), bb = mid([0, 0], to, f), high = AIRY.has(fp.kind) ? 16 : 3; // (off: the shot cut to as it left the foot, KB-48)
      if (fp.res === 'caught') { const pos = ['C', sg > 0 ? '1B' : '3B', sg > 0 ? 'RF' : 'LF'].sort((a, c) => Math.hypot(KB.STATION[a][0] - to[0], KB.STATION[a][1] - to[1]) - Math.hypot(KB.STATION[c][0] - to[0], KB.STATION[c][1] - to[1]))[0], at = mid(KB.STATION[pos], to, f); put(at[0], at[1] + 1, f < 1 ? step(sec, 2) : 'jump', sg, sd.small[ft], idOf(pos, b.rl, sd.c[ft])); ball = f < 1 ? [bb[0], bb[1], 1.2 + Math.sin(Math.PI * f) * high] : [to[0], to[1], 4]; }
      else { // (the ball boy: off his stool as it comes down, out to it at a ball boy's run (no faster, KB-52), down for it, a moment, and back at a jog)
        const wall = [to[0] + sg * 14, to[1] - 14], go = lane(wall, to, sf, { top: 12, acc: 7, delay: 0.7, bow: 2 * sg }, 3), tIn = timeIn(wall, to, 12, 7) + 0.7, bk = lane(to, wall, sf - tIn - 0.55, { top: 8, acc: 5, bow: -2 * sg }, 1);
        const at = sf < tIn ? go.at : bk.at, key = sf < tIn ? go.key ?? 'stand' : sf < tIn + 0.55 ? (sf < tIn + 0.2 ? 'lunge' : sf < tIn + 0.4 ? 'knees' : 'stand') : bk.key ?? idleSmall(sec, 77);
        put(at[0], at[1] + 1, key, sf < tIn ? -sg : sf < tIn + 0.55 ? -sg : sg, { suit: H, legs: M, head: W });
        ball = sf >= tIn + 0.2 ? [at[0], at[1], 3] : [bb[0], bb[1], 1.2 + Math.sin(Math.PI * f) * high]; }
    }
  }
  // the umpire behind the plate, the base coaches in their boxes (windmilling a runner on, or both hands up), the kicker on deck
  // (a dinger: once it is over the fence the umpire raises an arm and twirls a finger, round and round, the runners home)
  const twirl = live && p && p.res === 'dinger' && tt >= (p.hang || 2) - 0.1;
  put(0, -11, twirl ? wave() : 'stand', 1, { suit: K, legs: K, head: H });
  if (!b.move || b.move === 'walk' || b.move === 'foul' || b.move === 'kback') {
    for (const c of [1, 3]) { const sig = live && p ? p.sig.filter((x) => x.coach === c && x.t <= tt && tt - x.t < 1.2).at(-1) : null; put(COACH[c][0], COACH[c][1], sig ? (sig.go ? wave(c) : 'hold2') : 'stand', c === 1 ? -1 : 1, sd.small[kt], COACH_ID); }
    put(DECK[kt][0], DECK[kt][1], 'kickcycle', // (practice kicks: the step, the leg through, back)
      kt ? -1 : 1, sd.small[kt], ((e?.slot ?? -1) + 1) % 9 === 8 ? 8 : ((e?.slot ?? -1) + 1) % 9); // (the kicker on deck, swinging a leg)
  }
  if (opts.dry) return A; // (only where everyone is: kbStrides, below)
  if (opts.cam3 && live && p && ball) { const PH = kbStrides(b, k, sec, sd, cast, opts, A); A.forEach((a, i) => { if (PH[i]) { a.ph = PH[i].ph; a.ms = PH[i].ms; } }); }
  b.__tt = tt; // (the play's clock for field3's camera)
  if (opts.cam3 && live && p && ball) return field3(scr, b, sec, sd, cast, A, ball, p, (d) => (back0 != null ? (tt - d >= back0 ? ballBack(p, tt - d - back0) : ballIn(p, tt - d, true)) : ballIn(p, Math.max(0, tt - d), true)), opts.close, opts.angle || 0); // (shown again: from another camera; a close camera on the play)
  // the camera follows the ball: across a little, and up when it is deep
  // (once a dinger is gone the shot follows the runners, the kicker on their trot, not the ball at the fence: b.follow)
  const me = b.follow === 'runners' && live && p ? p.runners.find((r) => r.id === e.who) : null, rw = me ? KB.runnerAt(p, me, tt) : null;
  const look = rw ? [rw.at[0], rw.at[1], 0] : ball, bs = look ? proj(look[0], look[1]) : [80, HY, 1], lift = look ? look[2] * 1.5 * bs[2] : 0;
  const ox = opts.still ? opts.shiftX ?? 0 : clamp(Math.round((80 - bs[0]) * 0.45), -30, 30), oy = opts.still ? 0 : clamp(Math.round((66 - (bs[1] - lift)) * 0.8), 0, 26);
  const at = park(scr, ox, oy, sec, b.hype, crowdOf(b, sec), sd, kt);
  if (b.sky) fireworks(scr, sec);
  // (each player and the ball noted where they are drawn: what the shot has in it, HL-12, ED-6)
  const teamOfLook = (look) => (look === sd.small[0] ? 0 : look === sd.small[1] ? 1 : -1);
  // (KB-54 every figure a body posed afresh each frame from how it is moving and what it is doing, kbmini.js)
  const hands = [], MO = kbStrides(b, k, sec, sd, cast, { ...opts, ahead: 9, motion: true }, A), order = A.map((a, i) => i).sort((i, j) => A[j].y - A[i].y);
  for (const i of order) { const a = A[i], [x, y] = at(a.x, a.y), tm = teamOfLook(a.look); if (tm >= 0 && scr.note('actor', x, y - 4, { side: tm, id: a.id })) continue;
    const mo = MO[i], seed = (a.seed ?? a.id * 7 + tm * 50 + 400) + (a.id < 0 ? Math.round(a.x) : 0), m = mo ? { ...mo, t: sec, seed, rel: a.rel } : { key: canonK({ key: a.key, ms: 0 }), s: 1, ms: 0, t: sec, seed };
    const { Pz, lift } = miniPose(m); drawMini(scr, Pz, x, y, a.dir, a.look, 0.5, mo?.turn ?? 1, lift);
    // (where the hands are drawn: the ball goes in them. The throwing hand once a throw is under way, else between both)
    const sx = a.dir * (mo?.turn ?? 1), hp = (j) => [x + Pz[j][0] * 0.5 * sx, y + (Pz[j][1] - lift) * 0.5], one = m.key === 'point' || m.key === 'cock';
    hands[i] = one ? hp(HF) : [(hp(HB)[0] + hp(HF)[0]) / 2, (hp(HB)[1] + hp(HF)[1]) / 2 - 0.5];
    if (b.move === 'practice' && a.id === b.n && tm === b.team) { const bob = Math.round(Math.sin(sec * 5) * 1), ty = y - 15 + bob; scr.rect(x - 2, ty, 5, 1, W); scr.rect(x - 1, ty + 1, 3, 1, W); scr.set(x, ty + 2, W); } } // (the one named on the card: a marker over them, bobbing)
  if (ball) overheadBall(scr, b, p, live, tt, back0, ball, A, hands, sd, at, proj, opts);
}

// ---------- the replays' cameras ----------
// A play shown again is not seen from high behind home: another camera has it (KB-22). A dinger from low behind the
// plate, the ball going away over the fence; a play at the plate from down the third-base line; a catch in the
// outfield from the fence, looking in; anything else from beside the first-base dugout. The field is drawn as that
// camera sees it (ui/fieldcam.js) and everyone on it is an athlete at a distance, turned as the camera sees them.
const FT = 6.3 / 23; // (a body unit, in the field's own)
// the ball: a 10-inch kickball, its radius in feet and in a body's units, the same at every camera and in every hand
const BALL_FT = 5 / 12, BALL_U = BALL_FT / FT, BALL_PX = Math.round(BALL_U * 3.1); // (BALL_PX: in pixels on a close-up's figure, drawn at its body's 3.1 a unit)
const UM_KB = 1 / (((BUILDS.kickball.thigh + BUILDS.kickball.shin + BUILDS.kickball.ankle) / 9.2) * FT * 0.3048); // (pose units a metre along a kicker's legs on the field)
function fieldTone(fence) {
  return (x, z, fp, vx, vz, se) => {
    const y = -z, a = Math.abs(x), r = Math.hypot(x, y); if (r > fence || a - y > 40) return -1;
    if (y > 2 && Math.abs(a - y) < 1.41 * lineHalf(fp, vx, vz, se, Math.SQRT1_2 * Math.sign(x || 1), Math.SQRT1_2, 0.35)) return W; // (the foul lines)
    for (const [bx, by] of KB.BASES) if (Math.abs(x - bx) < 1.6 && Math.abs(y - by) < 1.6) return W;
    if (dirtAt(x, y)) return hash(Math.floor(x * 2) * 31 + Math.floor(y * 2) * 977) < 0.05 ? E : H;
    return y < a ? M : r > fence - 8 ? H : Math.floor(r / 17) % 2 ? E : M; // (foul ground, the warning track, the outfield mown in rings)
  };
}
// what is round the field: the outfield fence and its boards, the stands over it and along the foul sides
const STAND = { gap: 8, rake: 3 / 1.8, rise: 1.8 }; // (feet: the walkway behind the wall, a row's depth over its rise, and its rise)
function parkBeyond(fence, sd, sec, hype, cheer) {
  return (ox, oy, oz, dx, dy, dz, px, py, k) => {
    let best = Infinity, along = 0, wall = 0;
    const qa = dx * dx + dz * dz, qb = 2 * (ox * dx + oz * dz), qc = ox * ox + oz * oz - fence * fence, disc = qb * qb - 4 * qa * qc;
    if (qa > 1e-9 && disc >= 0) { const t = (-qb + Math.sqrt(disc)) / (2 * qa), x = ox + dx * t, y = -(oz + dz * t); if (t > 0 && Math.abs(x) - y <= 41) { best = t; along = Math.atan2(x, y) * fence; wall = 1; } }
    for (const sgn of [1, -1]) { const den = sgn * dx + dz; if (Math.abs(den) < 1e-9) continue; const t = (40 - (sgn * ox + oz)) / den, x = ox + dx * t, y = -(oz + dz * t); if (t > 0 && t < best && sgn * x >= 0 && Math.hypot(x, y) <= fence + 1) { best = t; along = sgn * 400 + y; wall = 2; } }
    if (best === Infinity) return K;
    const h = oy + dy * best, end = along < 0 ? 0 : 1; if (h < 0) return S;
    if (wall === 1 && h < 8) { const n = Math.floor(along / 22), f = along / 22 - n; return h > 7 ? H : f < 0.03 ? S : ((n % 3) + 3) % 3 === 1 ? (h > 2.5 && h < 5.5 && f > 0.2 && f < 0.8 ? W : M) : K; } // (the fence, its boards)
    if (wall === 2 && h < 4) return h > 3.2 ? H : S;
    // (the stands: not painted on the wall but raked back from it, a row (3 ft deep, 1.8 up) behind the last, starting a
    // walkway behind the wall's top; the ray is followed on until it meets them, so the faces are as far off as their
    // seats and shrink up the stand, and a camera close to the wall looks up at them, not into a wall of heads)
    const top = wall === 1 ? 8 : 4, back = (y) => STAND.gap + Math.max(0, y - top) * STAND.rake, sg = Math.sign(ox + dx * best) || 1;
    const over = (t) => (wall === 1 ? Math.hypot(ox + dx * t, oz + dz * t) - fence : (sg * (ox + dx * t) + (oz + dz * t) - 40) * Math.SQRT1_2) - back(oy + dy * t);
    let lo = best, hi = best + 4; for (let n = 0; n < 40 && over(hi) < 0; n++) hi += 4 + n * 2;
    if (over(hi) < 0) return K;
    for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2; if (over(m) < 0) lo = m; else hi = m; }
    const ts = hi, hs = oy + dy * ts; if (hs < top || hs > 70) return hs < top ? S : K;
    const xs = ox + dx * ts, ys = -(oz + dz * ts), al = wall === 1 ? Math.atan2(xs, ys) * fence : Math.sign(xs) * 400 + ys, row = (hs - top) / STAND.rise;
    // (how many seats one pixel covers: across, its width at that distance; up the stand, that over how square on to the
    // rake the ray meets it (a low camera sees the rows edge on, many to a pixel): whichever is more, so a far stand is a
    // speckle fixed to its seats, never a moiré of rows sampled a pixel apart)
    const ux = wall === 1 ? xs / (Math.hypot(xs, ys) || 1) : sg * Math.SQRT1_2, uz = wall === 1 ? -ys / (Math.hypot(xs, ys) || 1) : Math.SQRT1_2, nl = Math.hypot(1, 1 / STAND.rake);
    const graze = Math.abs((-(dx * ux + dz * uz) / STAND.rake + dy) / nl) / (Math.hypot(dx, dy, dz) || 1), foot = (ts * k) / 3.2, seats = Math.max(foot / 0.85, foot / (0.95 * Math.max(0.12, graze)));
    const c = crowd(al / 3.2, row * 0.95, seats > 0.7 && seats, px, py, sd.tone[end] === 'light', (r) => (cheer === end || hype > 0.85) && r < hype * 0.6, sec);
    return row > 14 ? darker(c) : c;
  };
}
const ballT = (b) => b.__tt ?? 0;
// The close cameras on the play as the simulation had it (docs/ANIMATION.md, "Kickball: replays on the simulation"):
// a camera put where a director would put one for what happened, low and long-lensed, the bag or the wall or the catch
// in the shot, and the simulated players drawn there as they were. kind: the broadcast's close camera.
//   base, home: off the base path the runner comes in on, on its outer side, a little past the bag: the runner in at
//     the camera's left, the bag, the fielder on it; the plate from up the third-base side
//   trot: off the base path at the bag they round, the camera turning with the kicker
//   fence: in front of the wall and to the side, the outfielder going back into the shot, the wall, the ball over it
//   catch: from the infield side of where it was caught, a little off its line
//   roller, getball: behind the plate on the strip, long lens
const unitOf = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }, P3 = (xy, h = 0) => [xy[0], h, -xy[1]];
function closeCam(kind, b, p, tt, A = null) {
  const legNormal = (a, bb) => [(bb[1] - a[1]) / KB.BASE, -(bb[0] - a[0]) / KB.BASE];
  if (kind === 'base' || kind === 'home' || kind === 'trot') {
    const base = kind === 'home' ? 4 : kind === 'trot' ? b.base : b.c?.base ?? 1, B = KB.BASES[base % 4], A0 = KB.BASES[base - 1], u = unitOf([B[0] - A0[0], B[1] - A0[1]]), n = legNormal(A0, B);
    if (kind === 'trot') { const r = p.runners.find((x) => x.id === b.id), at = r ? KB.runnerAt(p, r, tt).at : B; return camera(P3([B[0] + n[0] * 30 + u[0] * 6, B[1] + n[1] * 30 + u[1] * 6], 5), P3(at, 3), 0.55); }
    // (in front of the bag and off the path, the runner coming at the lens and the bag between them and us; or, if
    // someone not in the play stands in that line, the other side of the path, or behind the bag: the clear one)
    const look = [B[0] - u[0] * 7, B[1] - u[1] * 7], spots = [[22, 20], [-22, 20], [22, -16]].map(([a, c]) => [B[0] + n[0] * a + u[0] * c, B[1] + n[1] * a + u[1] * c]);
    const blocking = (cam) => (A || []).filter((q) => { if (q.look === A.kickLook) return false; /* (the runners are the play) */ const dx = q.x - cam[0], dy = q.y - cam[1], d = Math.hypot(dx, dy), bx = B[0] - cam[0], by = B[1] - cam[1], db = Math.hypot(bx, by); return d > 3 && d < db - 3 && (dx * bx + dy * by) / (d * db) > Math.cos(0.32) && Math.hypot(q.x - B[0], q.y - B[1]) > 5; }).length;
    const at = spots.reduce((best, cam) => (blocking(cam) < blocking(best) ? cam : best), spots[0]);
    return camera(P3(at, 5), P3(look, 2.5), 0.56);
  }
  if (kind === 'fence') { const W = p.wall?.at || p.land || [0, 180], rad = unitOf(W), tan = [rad[1], -rad[0]], s = (p.th ?? 0) >= 0 ? 1 : -1;
    // (back far enough to have the ball in as it comes over the wall at its height (p.wall.h), tilted up to it as it
    // comes, and down onto the wall and the fielder once it is over)
    // (the fielder kept in at the foot of the picture, the ball in its top half as it comes: the lens wider for a high one)
    const hx = clamp(p.wall?.h ?? 8, 6.5, 40), cross = p.res === 'dinger' ? p.hang - 0.15 : p.wall?.t ?? p.hang ?? 3, bh = clamp(ballIn(p, Math.min(tt, cross), true)[2], 6.5, hx + 6), e = clamp((tt - cross - 0.25) / 0.8, 0, 1), top = tt < cross + 0.25 ? bh : lerp(hx, 6.5, e * e * (3 - 2 * e)), back = 40 + Math.max(0, hx - 10) * 0.6;
    return camera(P3([W[0] - rad[0] * back + tan[0] * 18 * s, W[1] - rad[1] * back + tan[1] * 18 * s], 4), P3([W[0] - rad[0] * 4, W[1] - rad[1] * 4], 3 + top * 0.6), clamp(Math.atan(top / back) * 2.6, 0.6, 1.25)); }
  if (kind === 'catch') { const S = p.at || p.land || [0, 120], rad = unitOf(S), tan = [rad[1], -rad[0]];
    return camera(P3([S[0] - rad[0] * 34 + tan[0] * 12, S[1] - rad[1] * 34 + tan[1] * 12], 4.5), P3(S, 4), 0.55); }
  // (between the plays: on the bag the lead runner stands on (else second), from outside it in foul ground or the
  // outfield grass, low and long: the runner and the baseman there standing about, the infield behind them)
  if (kind === 'between') { const lead = p.runners.filter((r) => r.end >= 1 && r.end <= 3).reduce((m, r) => Math.max(m, r.end), 0) || 2, B = KB.BASES[lead], out = unitOf(lead === 2 ? [0, 1] : [B[0], B[1] - KB.BASES[2][1] / 2]), side = lead === 1 ? -1 : 1, tn = [out[1] * side, -out[0] * side];
    return camera(P3([B[0] + out[0] * 34 + tn[0] * 10, B[1] + out[1] * 34 + tn[1] * 10], 5.5), P3([B[0] - out[0] * 6, B[1] - out[1] * 6], 3), 0.62); }
  return camera([0, 4.5, 16], [0, 4, -40], 0.42); // (roller, getball: the strip from behind the plate)
}
// CC-7 the ground kept in the picture: a camera following a high ball tilts up only so far that the ground under the ball
// (where the players are) stays at or under the middle of the frame; above that the lens widens to keep the ball (up to 1.2), and past
// that the ball goes out of the top before the players go out of the bottom. Never a picture of empty sky.
export function reframe(c, ball3) {
  const d = Math.max(1, Math.hypot(c.f[0], c.f[2])), at = c.at, fov0 = 2 * Math.atan(c.w / 2 / c.F), dist = 40, flat = [c.f[0] / d, c.f[2] / d];
  const under = ball3 ? Math.max(15, Math.hypot(ball3[0] - at[0], ball3[2] - at[2])) : 60; // (the ground under the ball: where the play is)
  let pitch = Math.atan2(c.f[1], d), F = fov0; const g = Math.atan2(-at[1], under);
  if (ball3) { const bd = Math.max(1, Math.hypot(ball3[0] - at[0], ball3[2] - at[2])), bt = Math.atan2(ball3[1] - at[1], bd); if (bt > pitch + F / 2 - 0.08 * F) { F = Math.min(1.2, Math.max(F, (bt - g) / 0.7)); pitch = Math.min(pitch, bt - F / 2 + 0.08 * F); } }
  pitch = Math.min(pitch, g + F * 0.1);
  if (pitch >= Math.atan2(c.f[1], d) - 1e-6 && F === fov0) return c;
  return camera(at, [at[0] + flat[0] * dist, at[1] + Math.tan(pitch) * dist, at[2] + flat[1] * dist], F);
}
function field3(scr, b, sec, sd, cast, A, ball, p, ballBefore = null, close = null, alt = 0) { // (alt: HL-14 the play's other angle: the other side of the field, a dinger's next camera)
  // (CC-4 aimed at where the ball has been over the last moment, not this frame: the camera follows, never jerks)
  const seen = ballBefore ? [0, 0.1, 0.2, 0.3, 0.4].map((d) => (d ? ballBefore(d) : ball)).filter(Boolean) : [ball], am = [seen.reduce((a2, q) => a2 + q[0], 0) / seen.length, seen.reduce((a2, q) => a2 + q[1], 0) / seen.length];
  const amH = seen.reduce((a2, q) => a2 + q[2], 0) / seen.length; // (and up with it: a fly is sixty feet up at the top)
  const fence = TUNING.kickball.fence, bw = [ball[0], -ball[1]], aw = [am[0], -am[1]], toward = (to, f) => [lerp(aw[0], to[0], f), 3 + Math.max(0, amH - 3) * (1 - f) * 0.85, lerp(aw[1], -to[1], f)];
  const side = (hash(Math.round(p.end * 100) + b.inn * 7) < 0.5 ? -1 : 1) * (alt ? -1 : 1);
  // (a dinger, from one of three angles by the play (b.angle): low behind the plate, the ball going away; from the
  // stand behind the wall, the ball and the outfielder coming at us; down the line, the flight across the picture. Once
  // it is over, the camera eases down onto the outfielder at the wall, not on to the seats the ball has gone into)
  const land = p.land || [0, fence], wallAt = [land[0] * (fence - 4) / Math.hypot(land[0], land[1]), 2, -land[1] * (fence - 4) / Math.hypot(land[0], land[1])];
  // (settled on the outfielder nearest where it went out, if one is near it: the camera comes down onto someone)
  const of = A.filter((q) => q.id >= 0 && q.look !== sd.small[b.kt] && Math.hypot(q.x - land[0], q.y - land[1]) < 90).sort((q1, q2) => Math.hypot(q1.x - land[0], q1.y - land[1]) - Math.hypot(q2.x - land[0], q2.y - land[1]))[0], lw = of ? [of.x, 3, -of.y] : wallAt;
  const gone = p.res === 'dinger' ? clamp((ballT(b) - (p.hang - 0.3)) / 0.8, 0, 1) : 0, settle = (q) => [lerp(q[0], lw[0], gone), lerp(q[1], lw[1], gone), lerp(q[2], lw[2], gone)];
  const ang0 = (b.angle ?? 0) === 2 ? 0 : b.angle ?? 0, ang = alt ? (ang0 ? 0 : 1) : ang0, ls = land[0] < 0 ? -1 : 1; // (not down the line: from there a dinger's flight is a picture of the stands)
  const CLEAR = close ? 40 : 12; // (the people round the edges kept out of a close camera's lens: the base umpires, the coaches, the kids)
  A.kickLook = sd.small[b.kt]; let c = close ? closeCam(close, b, p, ballT(b), A) : p.res === 'dinger' ? (ang === 1 ? camera([land[0] * 1.03, 7, -land[1] * 1.03], settle(toward([0, 30], 0.5)), 0.62) // (from just over the wall, in the front row)
      : ang === 2 ? camera([ls * 78, 12, -48], settle(toward([0, 80], 0.3)), 0.6) // (down the line)
      : camera([side * 14, 13, 30], settle(toward([0, 120], 0.35)), 0.66)) // (behind the plate, up over the catcher)
    : p.calls.some((x) => x.base === 4) ? camera([-40, 5, -14], toward([0, 0], 0.6), 0.6) // (down the third-base line, on the plate)
    : (!(p.dive || p.res === 'caught') && Math.hypot(...(p.at || p.land || [0, 0])) > 130) || Math.abs((p.at || p.land || [0, 0])[0]) > 100 ? camera([side * 10, 9, 34], toward([0, 80], 0), 0.34) // (a deep ball not caught, or anything out in a corner, where the fence camera cannot see it: high behind the plate on a long lens, tight on the ball and the chase; nothing passes close by it)
    : (p.dive || p.res === 'caught') && Math.hypot(...(p.at || p.land || [0, 0])) > 90 ? camera([clamp(ball[0] * 0.5, -60, 60), 12, -(fence - 6)], toward([0, 60], 0.25), 0.5) // (from the outfield fence, looking in: a catch out there; one in by the plate or the infield, from beside a dugout, below)
    : camera([side * 62, 6, -10], toward([0, 62], 0.5), 0.62); // (beside a dugout)
  c = reframe(c, [ball[0], ball[2], -ball[1]]);
  ground(scr, c, fieldTone(fence), parkBeyond(fence, sd, sec, b.hype, b.cheer));
  const list = castOn(scr, c), teamOf = (look) => (look === sd.small[0] ? 0 : look === sd.small[1] ? 1 : -1);
  // (the ball in someone's hands, not in the air or on the ground: between the play's paths (caught, picked up, gathered
  // for a throw), drawn as part of whoever has it, the fingers over it, never seen through them (BH-1))
  const ballAt3 = (u) => ballIn(p, u, true), tt0 = ballT(b), back0 = b.kind === 'settle' ? b.back0 : null, segs = back0 != null && tt0 >= back0 ? p.back.map((g) => [g.t0 + back0, g.t1 + back0]) : p.ball.map((g) => [g.t0, g.t1]);
  const loose = segs.some(([a0, a1]) => tt0 >= a0 - 0.02 && tt0 < a1) || (back0 == null && p.res === 'dinger');
  const holder = loose ? null : A.filter((q) => q.id >= 0 && teamOf(q.look) === 1 - b.kt).map((q) => ({ q, d: Math.hypot(q.x - ball[0], q.y - ball[1]) })).filter((x) => x.d < 6).sort((x, y) => x.d - y.d)[0]?.q ?? null;
  for (const a of A) {
    const team = teamOf(a.look), x = a.x, z = -a.y, s = onScreen(c, [x, 0, z]); if (!s) continue;
    if (team >= 0 && scr.note('actor', s[0], s[1] - 6, { side: team, id: a.id, animal: kit(sd, team, a.id >= 0 || a.id === COACH_ID ? a.id : 0).animal })) continue;
    const who = team < 0 ? official(cast.ump) : kit(sd, team, a.id >= 0 || a.id === COACH_ID ? a.id : 0), go0 = a.go ? [a.go[0], -a.go[1]] : FACE_BALL.has(a.key) ? [bw[0] - x, bw[1] - z] : [a.dir, 0], go = a.pedal ? [-go0[0], -go0[1]] : go0; // (backpedalling: facing in, the way they came from)
    // (FT-2, VK-2 a fielder taking the ball close by, a grounder or a throw coming in: the hands where the ball is, down in
    // the dirt for one rolling, at the waist or the chest for one on the hop, up for one bounding high)
    const nearOf = (key) => team >= 0 && team !== b.kt && a.id >= 0 && (key === 'lunge' || key === 'jump') && Math.hypot(ball[0] - x, ball[1] - a.y) < 6, h = clamp((ball[2] - 1.3) / 5, 0, 1);
    // (FT-7 the throw by its length: the throw that starts nearest them)
    const thr = a.key === 'point' ? p.back?.filter((g) => g.kind === 'throw').sort((g1, g2) => Math.hypot(g1.a[0] - x, g1.a[1] - a.y) - Math.hypot(g2.a[0] - x, g2.a[1] - a.y))[0] : null, tf = thr ? clamp((Math.hypot(thr.b[0] - thr.a[0], thr.b[1] - thr.a[1]) - 25) / 110, 0, 1) : 0.5;
    // (the pose a key gives them; a throw on the rig (a.mv) eased in over the pose they were in before it and out into the
    // one after (a.from: that key and how far the throw has taken over), so a fielder running or taking the ball goes into
    // the throw and out of it, not in one frame)
    // (FT-9 the field's own states on the rig (kbmoves.js): the ready and the split step as it is kicked (the catcher in
    // the crouch), set and watching it, a target at the bag, the stretch, the swipe and the ball shown, standing about
    // once it is over; a leap for a ball over the head)
    const idle = (key) => (key === 'idle' ? idleAt(sec, a.seed ?? a.id) : null);
    const poseFor = (key) => key === 'getup' && a.getup ? upOld(a.getup.kind, a.getup.tau) : key === 'dive' && a.dive != null ? diveAt(a.dive) : nearOf(key) ? byHeight(P.scoop, P.chestC, P.mitt, h) : key === 'point' ? byHeight(P.flip, P.toss, P.heave, tf) : key === 'hook' ? P.hook : key === 'reach' ? P.headfirst
      : key === 'jump' && a.id >= 0 && team !== b.kt ? (a.up ? fieldOld('leapUp') : P.mitt)
      : key === 'ready' ? (a.pos === 'C' ? P.squat : readyAt(a.tau, a.infield)) : key === 'watch' ? fieldOld('readyOF') : key === 'idle' ? idleNow.pose
      : key === 'target' || key === 'swipe' || key === 'show' ? fieldOld(key) : key === 'stretch' ? P.stretch : key === 'gone' ? RX.watch : key === 'hips' || key === 'slump' ? RX.hips
      : FLIPS[key] ? flipPose(FLIPS[key], sec, a.id + team * 9, a.id + team * 9 + 20)
      : STEPS.includes(key) && a.ph != null ? runPoseM(a.pedal ? Math.min(a.ms, 4.5) : a.ms, a.pedal ? ((-a.ph % 1) + 1) % 1 : a.ph, { um: UM_KB }) : verbPose(key, sec, a.id + team * 9 + 20); // (a run: the stride from the ground they cover, kbStrides)
    const idleNow = idle(a.key) || idle(a.from?.key);
    let pose = a.mv ? (a.from && a.from.w < 1 ? mix(poseFor(a.from.key), a.mv, a.from.w) : a.mv) : poseFor(a.key);
    if (a.rise && a.rise.w < 1) pose = mix(readyAt(a.rise.tau, a.infield), pose, a.rise.w * a.rise.w * (3 - 2 * a.rise.w)); // (out of the stance into the first strides)
    // (standing about, talking: turned to the nearest of the others standing about, eyes on them, not the ball)
    let eyes = bw, face = go;
    if (idleNow && (idleNow.act === 'talk' || idleNow.act === 'mouth')) { const o = A.filter((q) => q !== a && (q.key === 'idle' || q.key === 'watch' || q.key === 'stand') && Math.hypot(q.x - x, q.y - a.y) < 30).sort((q1, q2) => Math.hypot(q1.x - x, q1.y - a.y) - Math.hypot(q2.x - x, q2.y - a.y))[0];
      if (o) { eyes = [o.x, -o.y]; face = [o.x - x, -o.y - z]; } }
    // (FS-3 the arms and the body to the ball, wherever it is against them: ahead, up, to a side; eased in over the half
    // second before it comes and held as it is taken; the ball's place frozen once it is in the hands)
    // (KB-57 at the bag on a force the take is the stretch: out from the bag along the throw, the glove out at it to get it
    // early, eased into from the target over eight frames and more; never a reach up from standing)
    if (a.key === 'stretch' && a.stretchW != null) pose = mix(fieldOld('target'), P.stretch, ((u) => u * u * (3 - 2 * u))(a.stretchW));
    else if (a.take && RIG.on && !a.mv && a.key !== 'dive' && a.take.how !== 'dive') { const bb = ballAt3(Math.min(tt0, a.take.t)), l = Math.hypot(face[0], face[1]) || 1, ux = face[0] / l, uz = face[1] / l, dx = bb[0] - x, dz = -bb[1] - z;
      const rel = [Math.max(0.15, (dx * ux + dz * uz) * 0.3048), bb[2] * 0.3048, (dx * -uz + dz * ux) * 0.3048], w = clamp((tt0 - (a.take.t - 0.5)) / 0.4, 0, 1);
      if (w > 0) pose = mix(pose, reachOld(rel, a.glove), w * w * (3 - 2 * w)); }
    const prop = a === holder && RIG.on ? { hand: a.mv && a.cock ? a.hand : 'both', r: BALL_U } : undefined;
    // (weight.js on the field as on the other sports' (15 December, the owner: "players look rigid ... runs have little
    // to no lean"): the lean of the pace on a run, by the stride it is at; a dive coming down onto the grass (§4), the dust
    // thrown up where it lands)
    const runs = STEPS.includes(a.key) && a.ph != null && !a.pedal, v = runs ? a.ms ?? 0 : 0, landT = a.key === 'dive' && a.dive != null ? a.dive - DIVE_HIT : -1;
    const wt = { m: 0.5, run: runs, v, dist: runs ? (a.ph * Math.max(1.4, 0.36 * v + 0.9)) / 0.9144 : 0, ...(landT >= 0 && landT < 0.8 ? { land: { t: landT, v: 5.5 } } : {}) };
    list.add(s[2], () => stood(scr, c, x, z, face, FT, pose, who.look, { lookAt: eyes, animal: who.animal, pat: who.pat, accent: who.accent, print: who.print, build: BUILDS.kickball, rig: true, up: a.up || 0, prop, wt }));
    if (landT >= 0 && landT < 0.75) { const px = (c.F * FT) / s[2]; list.add(s[2] - 0.01, () => dust(scr, s[0], s[1], landT, 5.5, px, dirtAt(x, a.y) ? 'dirt' : 'grass', a.id + team * 9)); }
  }
  // ST-6 the edges alive: a ball kid down in foul ground off each line, crouched, up on their feet as the ball comes their
  // way; photographers knelt either side behind the plate, lenses swinging after the ball each at their own speed
  const seed = Math.round(HOUSE.seed * 10), who = (n) => EDGE_ANIMALS[Math.floor(hash(seed * 7 + n * 13) * EDGE_ANIMALS.length)];
  const put = (x, z, heading, pose, look, n, u = FT) => { if (Math.hypot(x - c.at[0], z - c.at[2]) < CLEAR) return; const s = onScreen(c, [x, 0, z]); if (s) list.add(s[2], () => stood(scr, c, x, z, heading, u, pose, look, { animal: who(n), build: BUILDS.kickball, rig: true })); };
  for (const sx of [-1, 1]) { const x = sx * 74, y = 44, near = Math.hypot(ball[0] - x, ball[1] - y) < 30; put(x, -y, [bw[0] - x, bw[1] + y], near ? P.chestC : verbPose('low', sec, 60 + sx), KIDS, 60 + sx, FT * 0.78); }
  for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, x = sx * (24 + (i >> 1) * 9), y = -7 + (i >> 1) * 4, lag = 0.5 + hash(seed + i * 5) * 0.8; put(x, -y, [bw[0] + Math.sin(sec * lag + i) * 8 - x, bw[1] + y], verbPose('low', sec, 70 + i), PRESS, 70 + i); }
  // (VK-5 the base coaches, in their boxes beyond first and third in foul ground: third's coach windmilling the runners
  // round while the ball is deep in the outfield, both arms up to hold them once it is back in the infield; first's
  // watching it, hands on knees; each turned to the play)
  { const deep = ball[1] > 95, wind = swing('wide2', 'wide', 4)(sec); // (AN-40 swung through, never flipped)
    for (const [n, x, y] of [[0, -KB.BASES[1][0] - 12, KB.BASES[3][1] - 4], [1, KB.BASES[1][0] + 12, KB.BASES[1][1] - 4]]) { const s3 = onScreen(c, [x, 0, -y]); if (s3 && Math.hypot(x - c.at[0], -y - c.at[2]) >= CLEAR) list.add(s3[2], () => stood(scr, c, x, -y, n ? [bw[0] - x, bw[1] + y] : [1, 0.3], FT, n ? GF.ready2 : deep ? wind : ball[1] > 40 ? GF.fists : GF.stand, COACHED, { animal: n ? 'yak' : 'hog', lookAt: bw, build: BUILDS.kickball, rig: true })); } }
  // (EX-1 the base umpires: one in foul ground off first, one behind second, set with the hands on the knees, eyes on the
  // ball; up and turned to it once it is past them)
  for (const [n, x, y] of [[0, KB.BASES[1][0] + 9, KB.BASES[1][1] - 4], [1, 10, KB.BASES[2][1] + 12]]) { const s2 = onScreen(c, [x, 0, -y]); if (s2 && Math.hypot(x - c.at[0], -y - c.at[2]) >= CLEAR) list.add(s2[2], () => stood(scr, c, x, -y, [bw[0] - x, bw[1] + y], FT, ball[1] > y + 10 ? GF.stand : GF.ready2, REF, { animal: n ? 'owl' : 'emu', lookAt: bw, build: BUILDS.kickball, rig: true })); }
  const outOfPark = p.res === 'dinger' && p.d && ballT(b) > p.hang - 0.15; // (over the fence and on into the seats, until it comes down among them)
  // (KB-60 drawn as it moves: its way on the picture read off a frame either side, kbBall)
  const scr3 = (q) => (q ? onScreen(c, [q[0], q[2] + 0.8, -q[1]]) : null), bA = ballBefore ? ballBefore(1 / 24) : null, bC = ballBefore ? ballBefore(-1 / 24) : null;
  if (!outOfPark && !(holder && RIG.on)) list.ball([bw[0], ball[2] + 0.8, bw[1]], BALL_FT, (x, y, r) => { const a = scr3(bA), cc = scr3(bC), mo = a && cc ? { vx: (cc[0] - a[0]) / 2, vy: (cc[1] - a[1]) / 2, squash: ball[2] < 0.5 && bA[2] > ball[2] + 0.25 && bC[2] > ball[2] + 0.25 ? 1 : 0, spin: (ball[0] * 0.9 + ball[1] * 0.6) / 0.42 } : null; if (mo) kbBall(scr, x, y, r, mo); else bigBall(scr, x, y, r); }); list.flush(); // (a 10-inch ball at every camera; in someone's hands, drawn with them)
}
const EDGE_ANIMALS = ['owl', 'hog', 'fox', 'yak', 'emu', 'cod', 'bat', 'ant'];
const COACHED = { skin: H, sleeve: K, suit: S, thigh: K, legs: K, shoes: K };
const PRESS = { skin: H, sleeve: K, suit: S, thigh: K, legs: K, shoes: K }, KIDS = { skin: H, sleeve: M, suit: M, thigh: K, legs: H, shoes: K };

// ---------- the close cameras ----------
const FEET = 114;
// the dirt of the infield, over a close-up's grass: a base on it, the line running through
function dirt(scr, bx) {
  for (let y = 54; y < SH; y++) for (let x = 0; x < SW; x++) scr.px[y * SW + x] = hash(x * 53 + y * 911) < 0.05 ? E : (x + y) % 2 && y < 58 ? E : H;
  scr.tone(0, 54, SW, 2, 1); scr.rect(0, FEET - 2, SW, 1, W);
  scr.rect(bx - 6, FEET - 3, 13, 4, W); scr.rect(bx - 6, FEET + 1, 13, 1, E); scr.rect(bx + 6, FEET - 2, 1, 4, H);
}
// the side's bench, out and jumping round the plate (from: when they get there)
function mob(scr, s, sec, sd, team, from, skip) {
  // (in at a run, pulling up at their places: the strides the ground they cover; then square on, jumping)
  [[3, 58, 0], [6, 132, 1], [1, 34, 2], [5, 152, 3]].forEach(([id, x, n]) => { if (id === skip) id = 7;
    const t0 = from + n * 0.15, side = x < 100 ? -1 : 1, pxOf = (t) => x + side * 90 - side * runTo(clamp(t - t0, 0, 1.1), 90 / 0.85, 0.6, 0.5), px = pxOf(s), u = clamp((s - t0) / 1.1, 0, 1);
    drawAt(scr, u < 1 ? onFoot(pxOf, 3.1, { n: id }) : CHEER, u < 1 ? s : s + n * 0.3, px, -side, kit(sd, team, id), sec, u < 1 ? { as: 'run', ground: pxOf } : { view: 'front', as: 'flexFront', lift: Math.round(Math.max(0, wave(sec, 8, n * 1.7)) * 8) }); });
}
// A close play at a base: the runner in from the left, the fielder on the bag, the umpire's call behind. At first the
// kicker runs through the bag. Anywhere else they slide: feet first on a force or ahead of the throw (one foot out for
// the base, the other knee up), head first under a tag (a hand out for it, the ball coming down on them). At the plate
// with the catcher holding the ball and no force, no slide: shoulder down and into them, the ball jarred loose or not.
const SLIDE_SECS = 0.55; // (how long a slide lasts before the bag: AK-2)
function baseCam(scr, b, k, sec, sd, cast) {
  const c = b.c, e = b.e, kt = e.kt, ft = 1 - kt, s = k * b.dur, at = b.at - b.pt[0] + 0.0001, safe = !!c.safe, home = c.base === 4, first = c.base === 1 && c.how === 'force';
  const me = kit(sd, kt, c.id), them = kit(sd, ft, idOf(home ? 'C' : KB.coverOf(c.base, null, 0), e.rl, sd.c[ft])), v = 78, x0 = 96 - v * at, called = s > at + (c.charge ? 0.5 : 0.25);
  closeBack(scr, sec, b.hype, b.cheer, sd, 0); dirt(scr, 100);
  drawAt(scr, called ? (safe ? P.safe : 'whistle') : 'ready2', s, 140, -1, official(cast.ump), sec, { scale: 2, y: FEET - 20, big: 1, view: called ? 'front' : null, as: called ? 'flexFront' : 'stand', vary: Math.round(b.t * 10) }); // (AN-7: the call made one of three ways)
  const won = b.win && safe && !b.replay ? at + 0.7 : null;
  if (c.charge) { // the catcher has it, set in front of the plate; the runner does not slide
    const hit = s >= at, q = s - at, back = hit ? Math.min(safe ? 30 : 6, q * 50) : 0;
    const holds = !safe || !hit, fj = drawAt(scr, [[0, 'crouch'], [at, 'crouch'], [at + 0.15, safe ? 'land' : 'crouch'], [at + 0.7, safe ? 'sat' : 'hold']], s, 106 + back, -1, them, sec, { as: safe && hit ? 'sitHead' : 'stand', prop: holds && RIG.on ? { hand: 'both', r: BALL_U } : undefined });
    if (holds && !RIG.on) bigBall(scr, fj[6][0], fj[6][1], BALL_PX); else if (!holds && q < 1.2) bigBall(scr, Math.round(112 + q * 46), Math.round(88 - Math.sin(Math.min(1, q / 1.1) * Math.PI) * 44 + q * 22), BALL_PX); // (… or it is out of their hands and away)
    const rxOf = (t) => (t >= at ? (safe ? 92 + Math.min(8, Math.max(0, t - at - 0.5) * 16) : 92 - Math.min(12, (t - at) * 40)) : Math.min(92, x0 + v * t)), rx = rxOf(s), RUN = onFoot(rxOf, 3.1, { n: c.id }); // (in at a run, the strides the ground covered)
    drawAt(scr, safe ? [[0, RUN], [at - 0.25, RUN], [at - 0.1, P.ram], [at + 0.3, P.ram], [at + 0.55, 'step1'], [at + 0.9, P.pump], [at + 1.4, YES]] : [[0, RUN], [at - 0.25, RUN], [at - 0.1, P.ram], [at + 0.12, P.ram], [at + 0.4, P.flat]], s, rx, 1, me, sec, { as: !safe && q > 0.3 ? 'slideBack' : hit && q < 0.9 ? 'flat' : 'run', ground: rxOf });
    burst(scr, 100, FEET - 26, q / 0.4);
    if (won != null) mob(scr, s, sec, sd, kt, won, c.id);
    return;
  }
  // the throw: in before the runner if they are out (well before, for a tag), after if they are safe (but waiting, if they got in under it)
  const tag = c.how === 'tag', slide = first ? null : KB.slideOf(c, c.id), tb = at + (c.under ? -0.2 : safe ? 0.22 : tag ? -0.3 : -0.12), f = clamp((s - (tb - 0.5)) / 0.5, 0, 1);
  // the runner, drawn (draw) or only worked out: where their lead foot or hand is, for the tag to go to (FT-3)
  const runnerAt = (draw) => {
    // down a stride out, and in: the foot (or the hand) on the base as it is called
    // (the slide starts a couple of body lengths out and carries them in, slowing from the run's speed to the bag as it
    // is called: AK-2)
    const dive = slide === 'dive', reach = dive ? 15 : 11, end = 100 - reach, ls = SLIDE_SECS, ta = at - 0.05, ts = ta - ls, xs = end - (v * ls) / 2;
    const x = s < ts ? xs - v * (ts - s) : end - (end - xs) * (1 - Math.min(1, (s - ts) / ls)) ** 2, down = s > ts;
    // (by state, animstate.js: running at their own pace; down into the slide the moment they are a slide's length out from
    // the bag (a shoulder dipped into it, the planted foot left where it was); into the hook or the hand out; and up as it
    // is called, a different way each time)
    const xRun = (t) => xs - v * (ts - t), slideLen = 100 - xs;
    const anim = [{ pose: gait(v) },
      { pose: dive ? P.ram : 'drop', when: (t) => 100 - xRun(t) <= slideLen + 0.01, blend: 0.1, windup: { secs: 0.12, kind: 'dip' }, plant: true },
      { pose: dive ? P.headfirst : P.hook, after: 0.12, blend: 0.12 },
      { pose: safe ? (dive && won == null ? 'kneel' : won != null ? P.arms : P.yes) : 'squat', at: at + 0.9, blend: 0.4, settle: 0.12, vary: c.id * 7 + Math.round(at * 10) }];
    const up = at + 0.9, j = drawAt(scr, anim, s, x, 1, me, sec, { as: down && s < up + 0.2 ? (dive ? 'flat' : 'slideBack') : 'run', xAt: (t) => (t < ts ? xRun(t) : end - (end - xs) * (1 - Math.min(1, (t - ts) / ls)) ** 2), draw });
    return { j, down, ta };
};
  // (at first: a foot on the inside of the bag, out of the runner's lane, and stretched out for the throw early: AK-4.
  // A tag: set at the bag, the throw taken, the tag swiped down at the runner, braced for them coming in: AK-5)
  // (FT-3 the tag goes to where the runner's lead foot, or the hand of a head-first slide, is coming in)
  const tagging = tag && !first && s > Math.max(tb + 0.1, at - 0.2) && s < at + 0.5, rj = tagging ? runnerAt(false).j : null, tagAt = rj ? (slide === 'dive' ? rj[6] : rj[10]) : null;
  const fj = drawAt(scr, tag ? [[0, 'ready'], [tb - 0.3, P.reach], [tb + 0.05, P.reach], [Math.max(tb + 0.15, at - 0.12), P.tag], [at + 0.6, P.tag], [at + 0.9, 'stand']] : first ? [[0, 'ready'], [tb - 0.55, 'ready'], [tb - 0.3, P.stretch], [tb + 0.35, P.stretch], [tb + 0.7, 'stand']] : [[0, 'ready'], [tb - 0.3, P.reach], [tb + 0.3, P.reach], [tb + 0.6, 'stand']], s, first ? 118 : 115, -1, them, sec, { as: 'stand', y: first ? FEET - 3 : undefined, hand: tagAt ? [tagAt[0], tagAt[1] - 1, 'F'] : null, prop: s >= tb && RIG.on ? { hand: tag ? 'R' : 'both', r: BALL_U } : undefined });
  if (s > tb - 0.5 && s < tb) bigBall(scr, Math.round(lerp(170, fj[6][0], f)), Math.round(lerp(40, fj[6][1], f) - Math.sin(Math.PI * f) * 6), BALL_PX);
  else if (s >= tb && !RIG.on) bigBall(scr, fj[6][0], fj[6][1], BALL_PX);
  if (first) { // through the bag at a run, safe or out; then easing up beyond it (they need not stop on it)
    const xOf = (t) => (t - at < 0.15 ? x0 + v * t : x0 + v * (at + 0.15) + v * 0.9 * (1 - Math.exp(-(t - at - 0.15) / 0.9))), /* (on at the same pace, then easing: no jump where one gives way to the other) */ x = xOf(s), run = onFoot(xOf, 3.1, { n: c.id }); // (easing up in strides, the legs the ground covered, to a stand)
    drawAt(scr, [[0, run], [at + 1.6, run], [at + 1.9, safe ? 'stand' : 'head']], s, x, 1, me, sec, { as: s - at > 1.6 ? 'stand' : 'run', ground: xOf }); return;
  }
  const { j, down, ta } = runnerAt(true);
  if (down && s < ta + 0.2) spray(scr, j[2][0] - 4, s, 1);
  if (won != null) mob(scr, s, sec, sd, kt, won, c.id);
}
// A run across the plate with nobody to stop it (b.id: whose; b.at: when). They run across and pump a fist: one fist on
// the way by for a run that adds on, up off the ground and roaring for one that ties it or takes the lead. A dinger is
// trotted home. The run that wins the game: the bench is there round the plate (out at once, nothing can stop it), and
// they trot in, jump and stomp on it.
function homeCam(scr, b, k, sec, sd) {
  const e = b.e, kt = e.kt, s = k * b.dur, at = b.at - b.pt[0], lift = b.lifts[b.id], trot = KB.homeHow(e.play, e.play.runners.find((r) => r.id === b.id)) === 'trot', win = lift === 'win', big = win || lift === 'lead' || lift === 'tie';
  const v = trot || win ? 44 : 78, q = s - at, me = kit(sd, kt, b.id);
  // (where they are along the ground at t: in at their pace, then over the plate and on, easing (or, the winner, the
  // leap onto it); the strides the ground covered)
  const xWin = (t) => { const r = t - at; return r < -0.35 ? 100 + v * (r + 0.35) - 14 : r < 0 ? lerp(86, 100, (r + 0.35) / 0.35) : 100; };
  const xOn = (t) => { const r = t - at; return r < 0 ? 100 + v * r : 100 + (big ? 22 * (1 - (1 - Math.min(1, r / 0.6)) ** 2) : trot ? 40 * r : 20 * r + 58 * Math.min(r, 0.7) * (1 - Math.min(r, 0.7) / 1.4)); };
  const go = onFoot(win ? xWin : xOn, 3.1, { n: b.id });
  closeBack(scr, sec, b.hype, kt, sd, 0); dirt(scr, 100);
  if (win) { // … the leap onto the plate, and everyone on them
    const x = xWin(s), up = q > -0.35 && q < 0 ? Math.round(Math.sin(((q + 0.35) / 0.35) * Math.PI) * 14) : q > 0.5 ? Math.round(Math.max(0, wave(sec, 8, 0)) * 8) : 0;
    mob(scr, s + 9, sec, sd, kt, 0, b.id);
    drawAt(scr, [[0, go], [at - 0.4, go], [at - 0.3, 'leap'], [at - 0.05, 'leap'], [at + 0.05, 'land'], [at + 0.45, 'land'], [at + 0.6, CHEER]], s, x, 1, me, sec, { lift: up, view: q > 0.5 ? 'front' : null, as: q > 0.5 ? 'flexFront' : 'run', ground: xWin });
    burst(scr, 100, FEET - 4, q / 0.35); if (q > 0 && q < 0.4) spray(scr, 100, s, 1), spray(scr, 100, s, -1);
    return;
  }
  // (a team-mate waiting behind the plate: the next kicker, a hand out)
  drawAt(scr, q > 0.85 && big ? P.five : q > 0.2 && big ? CHEER : 'ready2', s, 146, -1, kit(sd, kt, (b.id + 4) % 8), sec, { as: 'stand', lift: q > 0.2 && big ? Math.round(Math.max(0, wave(sec, 8, 1)) * 5) : 0 });
  const x = xOn(s);
  const anim = big ? [[0, go], [at, go], [at + 0.15, P.pump], [at + 0.35, P.arms], [at + 0.7, P.arms], [at + 0.85, P.five], [at + 1.3, P.five]] : [[0, go], [at - 0.05, go], [at + 0.1, P.pump], [at + 0.6, P.pump], [at + 0.8, go]];
  drawAt(scr, anim, s, x, 1, me, sec, { as: 'run', ground: xOn, lift: big && q > 0.3 && q < 0.75 ? Math.round(Math.sin(((q - 0.3) / 0.45) * Math.PI) * (lift === 'lead' ? 12 : 8)) : 0 });
  if (lift === 'lead') burst(scr, 122, FEET - 30, (q - 0.3) / 0.45);
}
// while the ball is on its way back: the roller on the strip, taking the throw in (from the side it comes from)
function getBall(scr, b, k, sec, sd) {
  const e = b.e, s = k * b.dur, ft = 1 - e.kt, pl = b.p || e.play, fr = pl.back?.at(-1)?.a ?? (b.from && KB.STATION[b.from]) ?? pl.held.at, side = fr[0] < 0 ? -1 : 1, at = clamp(b.inAt ?? 0.95, 0.3, b.dur - 0.4), f = clamp(s / at, 0, 1); // (inAt: when the throw gets to them, on the game's own clock, KB-49)
  closeBack(scr, sec, b.hype, -1, sd, 0); scr.rect(62, FEET + 1, 36, 2, W); scr.rect(62, FEET + 3, 36, 1, E);
  // (FT-2, FT-3 the throw by how far it came: a long one from the outfield looped high and dropping in at the waist, a
  // short one from the infield flat to the chest; the roller's hands go to where it comes in)
  const far = clamp(Math.hypot(fr[0], fr[1] - 30) / 90, 0, 1), h = clamp(0.62 - 0.4 * far + (hash(Math.round(fr[0] * 7 + fr[1] * 13)) - 0.5) * 0.2, 0.1, 0.9);
  const take = reach(byHeight(P.basket, P.chestC, P.mitt, h), 'both', [3.5, -(10 + 12 * h)]);
  // (on the rig: stood, the catch's arms over it at the throw's height, and held in at the chest after, kbmoves.js)
  const keys = RIG.on ? [[0, catchUpper(STILL(), at, h)]] : [[0, 'ready2'], [at - 0.4, 'ready2'], [at - 0.15, take], [at + 0.15, take], [at + 0.45, 'hold'], [at + 0.9, 'stand']], me = kit(sd, ft, e.rl);
  const j = drawAt(scr, keys, s, 80, side, me, sec, { as: 'stand', draw: false });
  const hx = Math.round((j[4][0] + j[6][0]) / 2), hy = Math.min(j[4][1], j[6][1]) - 2, ballAt = (u) => [lerp(80 + side * 96, hx, u), lerp(34 - 14 * far, hy, u) - Math.sin(Math.PI * u) * (8 + 22 * far)];
  const caught = f >= 1 && RIG.on; // (taken: in the hands, drawn with them)
  drawAt(scr, keys, s, 80, side, me, sec, { as: 'stand', eyes: f < 1 ? ballAt(clamp((s - 0.08) / at, 0, 1)) : null, prop: caught ? { hand: 'both', r: BALL_U } : undefined }); // (VA-6 watching it in)
  if (!caught) { const [bx, by] = ballAt(f); bigBall(scr, Math.round(bx), Math.round(by), BALL_PX); }
}
// … or the next kicker, on their way to the plate
function nextUp(scr, b, k, sec, sd) {
  const s = k * b.dur, kt = b.e.kt;
  // (the camera panning with them as they walk up, both pulling up together: they walk the ground they cover)
  const pan = 14 * runTo(s, 1, 1.15, 0.5), gx = (t) => 60 + 32 * runTo(t, 1, 1.15, 0.5), walk = onFoot(gx, 3.1, { n: b.next.who });
  closeBack(scr, sec, b.hype, kt, sd, pan);
  drawAt(scr, [[0, walk], [1.35, walk], [1.55, 'ready2'], [1.8, 'fists']], s, gx(s) - pan, 1, kit(sd, kt, b.next.who), sec, { as: 'stand', ground: gx });
}
// a fly run down in the outfield: under it, hands up, in; or the dive
// (an outfield close-up's moment: the play, how far into the shot we are, and when the ball comes down in it)
const deepShot = (b, k) => ({ e: b.e, p: b.e.play, s: k * b.dur, at: b.e.play.hang - b.pt[0], ft: 1 - b.e.kt });
// FT-2, FT-3, FT-5 a catch shaped by how the ball is coming down: a pop or a fly dropping steeply taken overhead, a slice at
// the shoulder, a liner flat at the chest, one that has dropped short at the waist; the hands put where the ball is
const CATCH_H = { pop: 1, fly: 0.9, slice: 0.65, liner: 0.4 };
const catchPose = (p) => { const h = p.hard ? 0.1 : CATCH_H[p.kind] ?? 0.8; return reach(byHeight(P.basket, P.chestC, P.mitt, h), 'both', [3.5, -(10 + 12 * h)]); };
function catchCam(scr, b, k, sec, sd) {
  const { e, p, s, at, ft } = deepShot(b, k), who = kit(sd, ft, idOf(p.by, e.rl, sd.c[ft]));
  // (the fielder at a sprint, the camera running with them: out of it into the catch, pulling up (or the dive); the strides
  // the ground they cover. A fly run down is run down flat out, 4 to 5 m/s at this scale)
  const V = 180, xOf = (t) => 40 + (p.dive ? V * Math.min(t, at) + Math.max(0, Math.min(t - at, 0.45)) * V * 0.35 : runTo(t, V, at - 0.3, 0.3)), x = xOf(s), pan = Math.max(0, x - 70), run = onFoot(xOf, 3.1, { n: 5 });
  closeBack(scr, sec, b.hype, ft, sd, pan);
  // (AN-26 the dive out of the sprint, by state: launched off the last stride, laid out reaching for it, down on the chest
  // sliding with it, then up a knee at a time; a catch on the run pulls up hard into it, the stop's lean back first)
  const anim = p.dive ? [{ pose: run }, { pose: KDIVE.launch, at: at - 0.24, blend: 0.08, windup: { secs: 0.1, kind: 'dip' }, plant: true }, { pose: KDIVE.flight, after: 0.12, blend: 0.1 }, { pose: KDIVE.chest, at: at + 0.18, blend: 0.16 }, { pose: 'upKnee', at: at + 0.75, blend: 0.3 }, { pose: 'kneel', after: 0.3, blend: 0.25 }]
    : RIG.on ? [[0, catchUpper(run, at, p.hard ? 0.1 : CATCH_H[p.kind] ?? 0.8)]] // (on the rig: run down and pulled up under it, the arms catching it over the legs, kbmoves.js)
    : [{ pose: run }, { pose: 'brake', at: at - 0.05, blend: 0.14, windup: { secs: 0.1, kind: 'leanBack' }, plant: true }, { pose: catchPose(p), after: 0.18, blend: 0.12 }, { pose: 'hold', at: at + 0.6, blend: 0.25, settle: 0.1 }];
  const o = { as: p.dive && s > at - 0.12 && s < at + 0.7 ? 'flat' : 'run', lift: p.dive && s > at - 0.12 && s < at + 0.1 ? 8 : 0 };
  // (VA-6 drawn once to find the hands, then again watching the ball all the way in, the head a moment behind it)
  const j = drawAt(scr, anim, s, x - pan, 1, who, sec, { ...o, draw: false });
  const f = clamp(s / at, 0, 1), hx = (j[4][0] + j[6][0]) / 2, hy = Math.min(j[4][1], j[6][1]) - 2, fl = clamp((s - 0.08) / at, 0, 1);
  drawAt(scr, anim, s, x - pan, 1, who, sec, { ...o, eyes: s < at + 0.1 ? [lerp(hx - 30, hx, fl), lerp(-10, hy, fl * fl)] : null });
  bigBall(scr, Math.round(s < at ? lerp(hx - 30, hx, f) : hx), Math.round(s < at ? lerp(-10, hy, f * f) : hy), BALL_PX);
}
// A dinger at the wall (docs/ANIMATION.md, "Kickball: the dinger"), side on, the wall at the end of the warning track on
// the side of the field it went to (left field from the other side: the picture mirrored). By how far over it went
// (b.how, the broadcast's): just over, the outfielder at a sprint, planted at the wall and up with the glove over the
// top of it, the ball over the glove by a hand (or into it: a robbed dinger, b.how 'rob'); further, back to the wall in
// time to put a hand on it and look up as it goes over the top; way out, pulled up short on the track, watching it go.
// Then what they do about it, by the seed: slumped over the knees, hands on the head, hands on the hips; a robbed one
// comes down with the glove up, the ball in it.
const WALL_X = 132, WALL_H = 38; // (the wall's face, and how tall it stands in the picture: about 1.3 m at this size)
function fenceCam(scr, b, k, sec, sd) {
  const { e, p, s, at, ft } = deepShot(b, k), how = b.how || 'wall', rob = how === 'rob', seed = Math.floor(b.t * 7) % 12;
  const side = p.th < -6 ? -1 : p.th > 6 ? 1 : seed % 2 ? 1 : -1, X = (x) => (side > 0 ? x : SW - x), dir = side;
  const who = kit(sd, ft, idOf(p.th < -15 ? 'LF' : p.th > 15 ? 'RF' : 'CF', 0, sd.c[ft])), SC = 1.8, V = 110;
  // (where they stop: at the wall for one just over (the plant before the leap), a hand on it for one further, well
  // short of it for one way out; how they get there: at a sprint, easing over the last 0.3 s)
  const stop = how === 'gone' ? WALL_X - 46 : how === 'wall' ? WALL_X - 9 : WALL_X - 13, tStop = how === 'gone' ? at - 0.5 : how === 'wall' ? at - 0.3 : at - 0.3;
  const far = runTo(9, V, tStop, 0.3), xOf = (t) => stop - far + runTo(Math.max(0, t), V, tStop, 0.3), x = xOf(s), run = onFoot((t) => X(xOf(t)), SC, { n: 6 });
  closeBack(scr, sec, b.hype, ft, sd, 0);
  // (the warning track up to the wall, the wall's padded face and its cap, the boards along it)
  for (let y = FEET - 6; y < SH; y++) for (let xx = 0; xx < SW; xx++) if ((side > 0 ? xx > WALL_X - 60 : xx < SW - WALL_X + 60) && hash(xx * 37 + y * 101) < 0.5) scr.set(xx, y, hash(xx * 7 + y) < 0.3 ? E : H);
  const wx = side > 0 ? X(WALL_X) : X(WALL_X) - 9; scr.rect(wx, FEET - WALL_H, 10, WALL_H + 2, S); scr.rect(wx, FEET - WALL_H - 2, 10, 2, H);
  for (let y = FEET - WALL_H + 4; y < FEET; y += 9) scr.rect(wx + 1, y, 8, 1, M);
  scr.rect(side > 0 ? wx + 10 : 0, FEET - WALL_H - 26, side > 0 ? SW - wx - 10 : wx, WALL_H + 28, K); // (beyond it: the stand's dark)
  for (let n = 0; n < 9; n++) blob(scr, (side > 0 ? wx + 14 : 6) + (n % 3) * 8, FEET - WALL_H - 20 + Math.floor(n / 3) * 7 - (Math.sin(sec * 6 + n) > 0.4 ? 1 : 0), [W, H, E][n % 3]); // (the fans over the wall, up for it)
  // (what they do: by the kind, then the aftermath by the seed)
  const after = rob ? CHEER : [RX.knees, RX.headHands, RX.hips][seed % 3], q = s - at;
  const anim = how === 'gone' ? [[0, run], [tStop - 0.1, run], [tStop + 0.15, RX.watch], [at + 0.7, RX.watch], [at + 1.0, after]]
    : how === 'wall' ? [[0, run], [tStop - 0.1, run], [tStop + 0.1, RX.reachTop], [at + 0.6, RX.reachTop], [at + 0.95, after]]
    : [[0, run], [at - 0.32, run], [at - 0.24, RX.leap], [at + 0.18, RX.leap], [at + 0.36, RX.reachTop], [at + 0.8, RX.reachTop], [at + 1.1, after]];
  const up = how === 'leap' || rob ? Math.round(Math.max(0, Math.sin(clamp((q + 0.26) / 0.48, 0, 1) * Math.PI)) * 13) : 0;
  const o = { as: 'run', ground: (t) => X(xOf(t)), scale: SC, lift: up };
  const j = drawAt(scr, anim, s, X(x), dir, who, sec, { ...o, draw: false }), glove = j[4][1] < j[6][1] ? j[4] : j[6];
  // (the ball: in from high on the field side, over the top of the wall at the moment; just over the glove for a leap, in
  // it for a robbed one, well over for the others; out into the stand)
  const overBy = rob ? 0 : how === 'leap' ? 5 : how === 'wall' ? 22 : 40, f = s / at, topY = (how === 'leap' || rob ? glove[1] : FEET - WALL_H - 10) - overBy;
  drawAt(scr, anim, s, X(x), dir, who, sec, { ...o, eyes: f < 1.3 ? [X(lerp(-20, WALL_X, Math.min(1, f))), lerp(-20, topY, Math.min(1, f))] : null });
  if (rob && q > 0) bigBall(scr, glove[0], glove[1] - 2, BALL_PX);
  else if (f < 1.6) { const bx = X(lerp(-20, WALL_X, f)), by = f < 1 ? lerp(-20, topY, 1 - (1 - f) ** 2) : topY + (f - 1) * (f - 1) * 40; bigBall(scr, Math.round(bx), Math.round(by), f > 1.1 ? BALL_PX - 2 : BALL_PX); }
}
// The kicker close up on their trot, side on, round the base the broadcast picked (b.base), the camera running with
// them; at the bag their own celebration (kbmoves.js trotUpper): a finger at the sky, a fist pumped, a clap, the base
// coach's hand slapped at third, or nothing at all, head down
function trotCam(scr, b, k, sec, sd) {
  const e = b.e, kt = e.kt, s = k * b.dur, at = b.at - b.pt[0], me = kit(sd, kt, b.id), seed = Math.floor(b.t * 13) % 10, V = 120;
  const kind = b.base === 3 && seed % 5 < 3 ? 'five' : ['sky', 'pump', 'clap', 'none', 'sky'][seed % 5];
  const xOf = (t) => 100 + V * (t - at), x = xOf(s), pan = x - 76, run = onFoot(xOf, 3.1, { n: b.id });
  closeBack(scr, sec, b.hype, kt, sd, pan); dirt(scr, Math.round(100 - pan)); // (the ground pans with the camera, as the catch's: the feet held on it)
  if (kind === 'five') drawAt(scr, s > at - 0.4 && s < at + 0.6 ? P.five : 'ready2', s, Math.round(150 - pan), -1, kit(sd, kt, COACH_ID), sec, { as: 'stand' });
  drawAt(scr, [[0, RIG.on ? trotUpper(run, at, kind) : run]], s, x - pan, 1, me, sec, { as: 'run' });
}
// The roller on the strip as the kicker goes round, square on (from behind the plate), the outfield behind: their own
// way of taking it, by the seed: turned to watch it go then hands on the hips; hands on the head; bent over the knees,
// then up; or hands on the hips, a look up at the scoreboard, then the hands to the head. Never held still
function rollerCam(scr, b, k, sec, sd) {
  const e = b.e, ft = 1 - e.kt, s = k * b.dur, seed = Math.floor(b.t * 11) % 4, me = kit(sd, ft, e.rl);
  closeBack(scr, sec, 0.3, ft, sd, 0); dirt(scr, -99);
  // (AN-0 a beat of each, on through the next: watching it go, the hands to the head, down on the knees, on the hips)
  const anim = [[[0, RX.watch], [0.5, RX.headHands], [0.95, RX.watch], [1.35, RX.hips], [1.9, RX.knees], [2.4, RX.hips]], [[0, RX.headHands], [0.55, RX.knees], [1.0, RX.headHands], [1.5, RX.hips], [2.0, RX.watch]], [[0, RX.knees], [0.5, RX.hips], [0.9, RX.knees], [1.45, RX.headHands], [1.95, RX.hips]], [[0, RX.hips], [0.45, RX.watch], [0.95, RX.hips], [1.4, RX.watch], [1.85, RX.headHands], [2.3, RX.hips]]][seed]; // (the last: a look up at the board, then the hands to the head)
  drawAt(scr, anim, s, 80, 1, me, sec, { view: 'front', as: 'flexFront', vary: seed });
}
// The kicking side's fans for a dinger, up and roaring (or the other side's, silent and shaking their heads)
function fansCam(scr, b, k, sec) { fanShot(scr, sec, { seed: Math.round(b.t), side: b.e.kt, mood: Math.floor(b.t * 3) % 4 ? 'cheer' : 'jeer', tag: false }); }
// the dugout: the side on its bench, the manager at the rail; up and out for a dinger
// KB-49 on the live game (b.w0: the play's own clock when the shot starts): who is on the bench now and what they are
// doing: the kicking side's nine less whoever is on a base or at the plate, a runner home walking in a few seconds after
// crossing (and the hands out for them), the outs walked back; the fielding side's rollers not rolling, round the
// manager. Up off it for what has just happened for them, settling as it gets further off; sat for the other side.
export function benchNow(b, k) {
  const team = b.team, p = b.e?.play, w = b.w0 + k * b.dur, kicking = team === b.e.kt, IN = 4.5; // (IN: from the plate to the bench)
  if (!kicking) return { ids: [8, 9, 10].filter((i) => i !== b.e.rl), five: new Set(), up: false };
  const out = new Set([...(b.on || []).filter((x) => x >= 0), b.who]), five = new Set();
  for (const r of p?.runners || []) { const at = r.end === 4 ? r.home : r.out ? r.out.t : null; if (at == null) continue; if (w < at + IN) out.add(r.id); else { out.delete(r.id); if (r.end === 4 && w < at + IN + 3) five.add(r.id); } }
  const ago = w - (p?.end ?? 0), good = p && (p.res === 'dinger' || p.runs > 0 || p.took >= 2);
  return { ids: Array.from({ length: 9 }, (_, i) => i).filter((i) => !out.has(i)), five, up: good && ago < 10 };
}
function dugout(scr, b, k, sec, sd) {
  const live = b.e?.play && b.w0 != null ? benchNow(b, k) : null, team = b.team, s = k * b.dur, up = live ? live.up || live.five.size > 0 : b.hype > 0.8;
  scr.fill(K); scr.rect(0, 12, SW, 10, S); scr.rect(0, 22, SW, 2, H); scr.rect(0, 24, SW, 1, M); // (the roof and its edge)
  for (let x = 6; x < SW; x += 38) scr.rect(x, 24, 3, 60, S);
  scr.rect(0, 84, SW, 5, M); scr.rect(0, 84, SW, 1, H); // (the bench)
  scr.rect(0, 100, SW, 20, E); scr.rect(0, 100, SW, 1, H); scr.tone(0, 101, SW, 3, 1);
  // (A-7 up for a dinger each their own way and time: a cheer, a yes, a clap, the arms; and their own variant of it)
  const ids = live ? (live.ids.length ? live.ids : [b.e.rl]).slice(0, 5) : [3, 5, 6, 7, 1], five = live?.five ?? new Set();
  ids.forEach((id, n) => drawAt(scr, five.has(id) ? FIVE(n) : up && live && team !== b.e.kt ? SAT(n + 2) : up ? DUG_UP[(n * 3 + (b.t | 0)) % DUG_UP.length] : SAT(n), s + n * 0.37 + hash(id * 5 + (b.t | 0)) * 0.6, 20 + n * 26, 1, kit(sd, team, id), sec, { scale: 1.9, y: up ? 98 : 92, big: 1, view: up ? 'front' : null, as: up ? 'flexFront' : 'stand', lift: up && n % 3 !== 1 ? Math.round(Math.max(0, wave(sec, 6 + n, n * 1.3)) * (4 + (n % 2) * 3)) : 0, shadow: false, vary: id * 7 + n }));
  scr.rect(0, 94, SW, 2, W); scr.rect(0, 96, SW, 1, H); for (let x = 12; x < SW; x += 30) scr.rect(x, 94, 2, 12, H); // (the rail)
  drawAt(scr, up ? CHEER : BOSS, s + hash(b.t | 0) * 3, 140, -1, { look: sd.look[team], animal: TEAMS[sd.ix[team]].manager, build: 'kickball' }, sec, { scale: 2.2, y: 116, big: 2, view: up ? 'front' : null, as: up ? 'flexFront' : 'stand' });
}
const BOSS = flow(['hug', 'stand', 'ready2', P.clap, 'stand', 'hug', 'ready2'], 0.55); // (the manager at the rail: arms folded, down, leant on it, a clap, never still: AN-0)
const JUMP_SECS = 2.4; // (how long the winners are seen close up, before the handshakes)
// fireworks over the stands: the home side has won
function fireworks(scr, sec) {
  for (let n = 0; n < 3; n++) { const q = sec / 1.3 + n * 0.37, i = Math.floor(q), f = q - i, cx = 20 + hash(i * 17 + n * 5) * 120, cy = 8 + hash(i * 29 + n * 3) * 18, r = f * 13;
    if (f < 0.12) { scr.set(Math.round(cx), Math.round(cy + (0.12 - f) * 90), W); continue; }
    for (let a = 0; a < 12; a++) { const x = Math.round(cx + Math.cos(a * 0.524) * r), y = Math.round(cy + Math.sin(a * 0.524) * r * 0.8 + f * f * 6); scr.set(x, y, f < 0.6 ? W : f < 0.85 ? H : E); if (f < 0.5) scr.set(Math.round(cx + Math.cos(a * 0.524) * r * 0.55), Math.round(cy + Math.sin(a * 0.524) * r * 0.45), H); } }
}
// the end: the winners out and jumping, square to the camera; a loser sat on the grass behind
function finalUp(scr, b, k, sec, sd) {
  const w = b.team, l = 1 - w;
  closeBack(scr, sec, 1, w, sd, 0);
  drawAt(scr, 'sat', sec, 134, -1, kit(sd, l, 2), sec, { scale: 2.2, y: FEET - 14, as: 'sitHead' });
  for (const [id, x, ph] of [[3, 44, 0], [0, 90, 1.7]]) drawAt(scr, (q) => (Math.sin(q * 7 + ph) > 0 ? P.arms : P.clap), sec, x, 1, kit(sd, w, id), sec, { lift: Math.round(Math.max(0, Math.sin(sec * 7 + ph)) * 10), view: 'front', as: 'flexFront' });
}
const CLOSE3 = new Set(['base', 'home', 'trot', 'fence', 'catch']); // (the close cameras drawn on the simulation in 3D)
// (a bench through a dinger's trot, as the reference cuts to both dugouts: the kicking side's up off it, the other's sat still)
const benchUp = (scr, b, k, sec, sd) => dugout(scr, { ...b, team: b.e.kt, hype: 1, cheer: b.e.kt, w0: b.pt?.[0] }, k, sec, sd), benchDown = (scr, b, k, sec, sd) => dugout(scr, { ...b, team: 1 - b.e.kt, hype: 0.1, cheer: b.e.kt, w0: b.pt?.[0] }, k, sec, sd); // (KB-49 on the play's own clock)
const CLOSE = { catch: catchCam, fence: fenceCam, base: baseCam, home: homeCam, getball: getBall, nextup: nextUp, trot: trotCam, roller: rollerCam, fans: fansCam, bench: benchUp, benchOther: benchDown };
function closeUp(scr, b, k, sec, sd, cast) { return CLOSE[b.cam](scr, b, k, sec, sd, cast); }

// ---------- the bar, the cards, the desk ----------
// The score box, top left (A-13: in the main and roll cameras the bottom corners are where the plate, the on-deck
// circle and the coaches' boxes are; the top corners are stands and sky, nothing in play is ever there): three rows of
// one width, stacked. The two sides and their runs (the side kicking
// brighter); the inning (an arrow up for the top, down for the bottom) and the count (balls–strikes); the outs and a
// diamond with the occupied bases lit; along the bottom edge, the roller's arm. Not over a card (the two sides, a
// kicking order, the result).
const BOX_H = 32, BOX_X = SAFE_X - 1, BOX_Y = SAFE_Y - 1; // (inside the safe area, BC-23)
function scoreBox(scr, b, sd) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const BOX_W = Math.max(...b.score) > 9 ? 59 : 53, half = (BOX_W + 1) / 2, x0 = BOX_X, y0 = BOX_Y, x1 = x0 + BOX_W, // (wider once a side is in double figures)
     fin = b.scene === 'final' || b.card === 'result';
  scr.rect(x0, y0, BOX_W, BOX_H, K); scr.rect(x0, y0 + 9, BOX_W, 1, S); scr.rect(x0, y0 + 19, BOX_W, 1, S);
  // the score: each side its half
  for (const i of [0, 1]) { const s = String(b.score[i]), w = textWidth(s) + 3, hx = x0 + i * half, code = sd.c[i].code; drawLogoSmall(scr, sd.c[i], hx + 1, y0 + 3); scr.text(code, hx + 8, y0 + 2, b.kt === i ? W : H); scr.rect(hx + half - 1 - w, y0 + 1, w, 7, i ? M : E); scr.text(s, hx + half + 1 - w, y0 + 2, W); }
  if (fin) { centredIn(scr, t('tv.kb.final').toUpperCase(), x0, BOX_W, y0 + 12, W); }
  else { // the inning, the count
    for (let n = 0; n < 3; n++) scr.rect(x0 + 5 - n, b.half ? y0 + 16 - n : y0 + 12 + n, 1 + n * 2, 1, W);
    scr.text(String(b.inn), x0 + 10, y0 + 12, W);
    const c = `${b.count[0]}-${b.count[1]}`; scr.text(c, x1 - 3 - textWidth(c), y0 + 12, W);
  }
  // the outs; the diamond: second at the top, third to the left, first to the right
  for (let n = 0; n < 3; n++) { scr.rect(x0 + 3 + n * 5, y0 + 23, 3, 3, n < b.outs ? W : S); if (n >= b.outs) scr.set(x0 + 4 + n * 5, y0 + 24, K); }
  for (const [i, dx, dy] of [[1, 5, 0], [2, 0, 3], [0, 10, 3]]) { const on = b.on[i] >= 0, bx = x1 - 17 + dx, by = y0 + 21 + dy; scr.set(bx + 1, by, on ? W : M); scr.rect(bx, by + 1, 3, 1, on ? W : M); scr.set(bx + 1, by + 2, on ? W : M); if (on) scr.set(bx + 1, by + 1, H); }
  scr.rect(x0 + 1, y0 + BOX_H - 3, BOX_W - 2, 2, S); scr.rect(x0 + 1, y0 + BOX_H - 3, Math.round((BOX_W - 2) * clamp(b.arm, 0, 1)), 2, b.arm < 0.35 ? H : W); // (the arm)
}
const centredIn = (scr, s, x, w, y, c) => scr.text(s, x + Math.round((w - textWidth(s)) / 2), y, c);
// Over the picture: the score box, the call along the top beside it for a few seconds after it is made (two lines at a
// word when it is long), Live or Replay under the box.
// ---------- the graphics on the kickers (KB-50, as a ball game's broadcast has them) ----------
// Each kicker's line today before each time up: { ab, h, hr, rbi, bb, k, pa, last } (last: how the last time up went).
// From the game's own rolls, the same count as the box score's (sport/stats.js kickballStats).
function gameLines(m) {
  const E = m?.ev || [], out = new Map(), cur = new Map();
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.act !== 'roll') continue; const key = `${e.kt}:${e.who}`, L = cur.get(key) ?? { ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, k: 0, pa: 0, last: null };
    out.set(e, { ...L });
    let next = e.after; for (let j = i + 1; !next && j < E.length; j++) if (E[j].score) next = E[j]; next ||= m;
    const runs = (next.score?.[e.kt] ?? e.score[e.kt]) - e.score[e.kt], res = e.play?.res ?? e.res;
    let what = null;
    if (e.st === 2 && (res === 'miss' || res === 'called')) { L.k++; L.ab++; what = 'k'; }
    else if (e.b === 3 && res === 'ball') { L.bb++; what = 'bb'; }
    else if (res === 'dinger' || (res === 'hit' && (next.on || []).includes(e.who))) { L.h++; L.ab++; if (res === 'dinger') L.hr++; what = res === 'dinger' ? 'hr' : 'h'; }
    else if (res === 'caught' || res === 'hit') { L.ab++; what = 'out'; }
    if (runs > 0) L.rbi += runs; if (what) { L.pa++; L.last = what; } cur.set(key, L);
  }
  return out;
}
const avgOf = (x) => (x?.ab ? (x.h / x.ab).toFixed(3).replace(/^0/, '') : '---');
// a kicker's season: this season's line, or last season's before they have played this one ({ gp, tot, last })
function seasonOf(sd, team, id) { const p = man(sd, team, id); return { p, s: sd.season?.[team]?.[p.name] ?? playerSeason('kickball', sd.ix[team], p.name, null) }; }
// the season in a few words: ".234 AVG  23 H  3 HR  12 RBI" (the home runs only when there are some)
const seasonWords = (x, rbi = true) => [`${avgOf(x)} AVG`, `${x.h || 0} H`, ...(x.hr ? [`${x.hr} HR`] : []), ...(rbi && x.rbi ? [`${x.rbi} RBI`] : [])];
// today's: "1-FOR-2  HR  2 RBI"
const todayWords = (L) => [`${L.h}-FOR-${L.ab}`, ...(L.hr ? [L.hr > 1 ? `${L.hr} HR` : 'HR'] : []), ...(L.rbi ? [`${L.rbi} RBI`] : []), ...(L.bb ? [L.bb > 1 ? `${L.bb} BB` : 'BB'] : []), ...(L.k ? [L.k > 1 ? `${L.k} K` : 'K'] : [])];
const backOut = (u) => { const c = 1.9; u = clamp(u, 0, 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // (in past where it stops and back: the overshoot)
const outIn = (u) => clamp(u, 0, 1) ** 2;
// the typed-on reveal: a line's letters in over a moment, the newest a block of light (anticipation for the read)
function typeOn(scr, str, x, y, u, c) { const n = Math.floor(clamp(u, 0, 1) * (str.length + 1)); if (n <= 0) return; scr.text(str.slice(0, n), x, y, c); if (n <= str.length) scr.rect(x + textWidth(str.slice(0, n)) + 1, y, 3, 5, W); }
// Where the kickers' graphics go: top right, beside the score box and under the call (A-13). On the roll camera that
// is the stand behind the plate (the roller is big along the bottom, the kicker and the catcher in the middle); on
// the high camera it is the stand beyond the outfield.
const GX = BOX_X + 55, GY = SAFE_Y + 9, GW = SW - SAFE_X - GX;
// words in a line no wider than w (the first ones that fit)
const fitLine = (words, w) => { const out = []; let x = 0; for (const wd of words) { const n = textWidth(wd) + (out.length ? 5 : 0); if (x + n > w) break; out.push(wd); x += n; } return out; };
// The kicker coming up: their card in from the right past its place and back (overshoot), their portrait, number,
// name (typed on) and place in the field; the first time up their season, later in the game how today has gone and
// the season's average. Out again at the end. s: into the beat, d: its length. extra(x, y): more on its first line.
function kickerThird(scr, sd, team, id, L, first, s, d, extra = null) {
  const { p, s: S } = seasonOf(sd, team, id), w = GW, h = 24, off = (1 - backOut((s - 0.15) / 0.45)) * (w + 8) + outIn((s - (d - 0.4)) / 0.35) * (w + 8), x0 = GX + Math.round(off), y0 = GY;
  if (x0 >= SW) return;
  const kt = sd.c[team], dark = sd.tone[team] === 'dark', tx = x0 + 19;
  scr.rect(x0, y0, w, h, K); scr.rect(x0, y0, w, 1, W); scr.rect(tx, y0 + 8, w - 21, 1, S);
  portrait(scr, x0 + 1, y0 + 2, 16, h - 3, { sport: 'kickball', animal: p.animal, num: p.num, kit: { ...kt.kit, shirt: dark ? 'dark' : 'light' } }, s, { plain: true });
  const pop = s > 0.5 && s < 0.62 ? 1 : 0; // (the number lands with a hop)
  scr.text(String(p.num), tx, y0 + 2 - pop, W); const nx = tx + textWidth(String(p.num)) + 4;
  typeOn(scr, p.name.toUpperCase().slice(0, 10), nx, y0 + 2, (s - 0.35) / 0.35, W); scr.text(p.pos, x0 + w - 2 - textWidth(p.pos), y0 + 2, H);
  if (extra) extra(x0, y0);
  const head = (first ? (S.last ? t('tv.kb.lt.last') : t('tv.kb.lt.season')) : t('tv.kb.lt.today')).toUpperCase(), words = fitLine(first || !L ? seasonWords(S.tot) : [...todayWords(L), `${avgOf(S.tot)}`], w - 21);
  typeOn(scr, head, tx, y0 + 10, (s - 0.6) / 0.25, H);
  let x = tx; words.forEach((wd, i) => { const u = (s - 0.85 - i * 0.16) / 0.2; if (u > 0) { const up = u < 1 ? Math.round((1 - u) * 3) : 0; scr.text(wd, x, y0 + 17 + up, W); } x += textWidth(wd) + 5; }); // (each figure up into place in turn)
}
// Between the halves: who is due up for the side coming in to kick, the next three, each with the season's average,
// hits and home runs (if any). Down from the top in place, rows in one after another, back up together at the end.
function dueUp(scr, sd, team, ids, s, d) {
  const w = GW, rows = ids.length, h = 9 + rows * 6, x0 = GX, y0 = GY - Math.round(outIn((s - (d - 0.5)) / 0.4) * (h + GY) + (1 - backOut((s - 0.5) / 0.45)) * (h + GY));
  if (s < 0.5 || y0 + h <= 0) return;
  const T = sd.c[team], cols = [x0 + w - 42, x0 + w - 20, x0 + w - 3]; // (the season's average, hits and home runs, right-aligned in their columns)
  const right = (str, x, y, c) => scr.text(str, x - textWidth(str), y, c);
  scr.rect(x0, y0, w, h, K); scr.rect(x0, y0 + h - 1, w, 1, W); drawLogoSmall(scr, T, x0 + 2, y0 + 2); scr.text(t('tv.kb.dueUp').toUpperCase(), x0 + 10, y0 + 2, W);
  ['AVG', 'H', 'HR'].forEach((c, i) => right(c, cols[i], y0 + 2, H));
  ids.forEach((id, i) => { const u = (s - 0.9 - i * 0.3) / 0.3; if (u <= 0) return; const { p, s: S } = seasonOf(sd, team, id), y = y0 + 8 + i * 6, dx = Math.round((1 - backOut(u)) * 16);
    scr.text(`${p.num} ${p.name.toUpperCase()}`.slice(0, 11), x0 + 3 + dx, y, W);
    const x = S.tot; right(avgOf(x), cols[0] + dx, y, W); right(String(x.h || 0), cols[1] + dx, y, W); if (x.hr) right(String(x.hr), cols[2] + dx, y, W); });
}
// who kicks in order from a slot for a side (whoever was last in that slot, from the game's rolls; else that slot)
function orderFrom(B, i, team, slot, n = 3) {
  const by = new Map(); for (let j = i; j < B.length && by.size < 9; j++) { const e = B[j].e; if (e && e.kt === team && e.who != null && !by.has(e.slot)) by.set(e.slot, e.who); }
  return Array.from({ length: n }, (_, k) => { const sl = (slot + k) % 9; return by.get(sl) ?? sl; });
}
// Pregame (KB-51): the lineup card itself, walked through. The side's card down the left (its mark and name, the nine
// in order, each with the place they play), over the live picture of the side at practice (moved over for it); the
// light on the one being named slides down the card to them (past and back), and their row opens to their season (or
// last season's) line. The card comes in at the first of the nine and goes at the last; on the field a marker over the
// one named, who gets the next ball (fieldView practice).
const CARD_X = SAFE_X, CARD_W = 50;
function orderCard(scr, sd, b, s) {
  const team = b.team, T = sd.c[team], n = b.n, row = 7, y0 = SAFE_Y + 10;
  const inU = n === 0 ? (s - 0.1) / 0.5 : 1, outU = n === 8 ? (s - (b.dur - 0.45)) / 0.4 : 0, x0 = CARD_X + Math.round((backOut(inU) - 1) * (CARD_W + 6) - outIn(outU) * (CARD_W + 6));
  if (x0 + CARD_W < 0) return;
  const h = 10 + 9 * row + 7; scr.rect(x0, y0, CARD_W, h, K); scr.rect(x0, y0, CARD_W, 1, W); scr.rect(x0, y0 + h - 1, CARD_W, 1, W);
  drawLogoSmall(scr, T, x0 + 2, y0 + 2); scr.text(T.code, x0 + 10, y0 + 2, W);
  const k = n ? backOut(Math.min(1, s / 0.5)) : 1, lit = lerp(Math.max(0, n - 1), n, k), yOf = (i) => y0 + 10 + i * row + (i > lit ? 7 * clamp(k, 0, 1) * (i > n ? 1 : 0) : 0);
  scr.rect(x0 + 1, Math.round(y0 + 10 + lit * row) - 1, CARD_W - 2, row + Math.round(7 * clamp(k, 0, 1)), S); // (the light, and the row opened for their line)
  T.squad.forEach((p, i) => { const y = Math.round(yOf(i)), c = i === n ? W : i < n ? H : M; scr.text(String(i + 1), x0 + 2, y, c); scr.text(p.name.toUpperCase().slice(0, 7), x0 + 8, y, c); scr.text(p.pos, x0 + CARD_W - 2 - textWidth(p.pos), y, c); });
  const me = T.squad[n]; if (me) { const { s: S0 } = seasonOf(sd, team, n), line = `${avgOf(S0.tot)} ${S0.tot.h || 0}H${S0.tot.hr ? ` ${S0.tot.hr}HR` : ''}`; typeOn(scr, line.slice(0, 12), x0 + 8, Math.round(y0 + 10 + n * row + row), (s - 0.45) / 0.4, H); }
}
function bar(scr, f, sd, sec, replay, callT) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const b = f.b, C = chromeOf(scr), boxed = b.scene !== 'card' && b.kind !== 'lineup' && C?.bug !== false; if (boxed) scoreBox(scr, b, sd); // (HL-17 a highlight's use of the overlay)
  const text = (captionOf(C) || callLine(callText(b.call, sd), sec, callT, b)).replace(/\n/g, ' ');
  if (text) { // (the call: a band of its own along the top, right of the box)
    const x0 = boxed ? BOX_X + 52 : 0, x1 = SW, max = Math.floor((x1 - x0 - SAFE_X - 3) / 4), lines = wrapLine(text, max).split('\n');
    scr.rect(x0, 0, x1 - x0, SAFE_Y + 6 + (lines.length - 1) * 7, K); scr.rect(x0, SAFE_Y + 6 + (lines.length - 1) * 7, x1 - x0, 1, S);
    lines.forEach((l, i) => scr.text(l, Math.round((x0 + x1 - SAFE_X + 2 - textWidth(l)) / 2), SAFE_Y + i * 7, W));
  }
  const sk = f.k * b.dur;
  if (!C && !b.replay && !replay) { // (the graphics on the kickers: live only)
    if (b.kind === 'lineup' && b.move === 'practice') orderCard(scr, sd, b, sk);
    else if (b.kind === 'up' && b.e) kickerThird(scr, sd, b.e.kt, b.e.who, sd.today?.get(b.e), !!b.first, sk, b.dur);
    else if (b.kind === 'swap') { const at = BEAT_AT.get(b), up = at ? at[0].slice(at[1] + 1).find((x) => x.kind === 'up' && x.e) : null; if (up) dueUp(scr, sd, up.e.kt, orderFrom(at[0], at[1] + 1, up.e.kt, up.e.slot), sk, b.dur); }
    else if ((b.kind === 'roll' || b.kind === 'call') && b.e && b.scene === 'roll') { // (the one kicking, along the bottom while they are up: today's line, or the season's average the first time)
      const { p, s: S } = seasonOf(sd, b.e.kt, b.e.who), L = sd.today?.get(b.e), line = `${p.num} ${p.name.toUpperCase()}  ${L && L.pa ? `${L.h}-${L.ab}` : `${avgOf(S.tot)}`}`, w = textWidth(line) + 6, x = SW - SAFE_X - w;
      scr.rect(x, GY, w, 8, K); scr.rect(x + w - 1, GY, 1, 8, W); scr.text(line, x + 3, GY + 2, W); }
  }
  const rp = replay || b.replay || !!C, tag = tagWord(C) || (rp ? t('tv.replay') : t('tv.live')).toUpperCase();
  const ty = boxed ? BOX_Y + BOX_H + 1 : SH - SAFE_Y - 7, tw = tagBox(scr, sec, tag, BOX_X, ty, !rp); sourceMark(scr, C, BOX_X + tw, ty, 'right');
}
// the announcers at their desk, the field behind them bright and washed out, the players still to be made out
function desk(scr, b, k, sec, sd, cast, line, shot = null) {
  fieldView(scr, { ...b, move: b.move || null, kind: 'desk', e: null, pt: null }, k, sec, sd, cast, { still: true });
  washOut(scr); if (shot) bigScreen(scr, sec, [], shot); // (the studio show: its clip on a big screen behind them, DK-5)
  anchors(scr, k * b.dur, sec, cast.desk, t('tv.bug').toUpperCase()); bottomLine(scr, line);
}

// ED-1 the change of sides' cutaways: the field first (one side in, the other out), then the dugout they come in to,
// the stand behind the plate, the other dugout
export const SWAP_BANK = ['swap', 'dugout', 'stand', 'other'];
const ROLL = { roll: rollBeat, call: callBeat, up: upBeat, kickerup: upBeat, replay: kickAgain };
// The channel for one match: draw(scr, sec) paints the broadcast at `sec` seconds in. who: { teams, records, forms }.
export function kickballChannel(bc, who, { replay = false, cams = replay, angle = 0 } = {}) {
  warmSport(BUILDS.kickball); // (its runs made ready in the TV's spare time, sportbody.js)
  const sd = people(who), m = bc.match, cast = bc.cast || { ump: 'owl', desk: ['hog', 'fox'] };
  sd.season = who.season ?? null; sd.today = gameLines(m); // (KB-50 the kickers' lines for the graphics)
  bc.beats.forEach((b, i) => BEAT_AT.set(b, [bc.beats, i])); // (the plate's at-bat a beat is in: kbplate.js)
  const calls = callTimes(bc), house = houseOf(bc.match?.seed ?? 1, bc.finale ? 1 : 0); const light = lightOf(bc.match?.seed ?? 1);
  // (BR-2, ED-4 the station's stinger over every cut into and out of a replay)
  const edges = replay ? [] : replayEdges(bc.beats, (b) => b.replay);
  return {
    total: bc.total, finale: bc.finale,
    chrome(scr, sec) { if (scr.clean) return; const f = frame(bc, sec); if (f.b.scene !== 'ad') bar(scr, f, sd, sec, true, -Infinity); }, // (HL-17 the interface alone)
    draw(scr, sec) {
      setHouse(house); setLight(light);
      const f = frame(bc, sec), { b, k } = f;
      if (scr.notes) { // (A-11 the shot's intent: the first noted is the shot)
        const bank = b.kind === 'swap' ? shotIn(stopPlan(b.dur, SWAP_BANK, Math.round(b.t * 10)), k * b.dur).name : null;
        const ca = b.closeAt, sk = k * b.dur, onClose = ca && (b.kind === 'roll' || b.kind === 'call') && sk >= ca.a && sk < ca.b;
        shotNote(scr, b.scene === 'ad' ? 'ad' : bank ? ({ swap: 'field', dugout: 'dugout', other: 'dugout', stand: 'fans' }[bank]) : onClose ? `close:${ca.who}Wait` : b.scene === 'roll' ? 'roll' : b.scene === 'close' ? `close:${b.cam || b.close}` : b.scene === 'desk' ? 'booth' : b.scene); }
      if (b.scene === 'ad') return commercial(scr, b, k, sec);
      sd.tired = Math.min(1, Math.max(0, ((b.inn ?? 1) - 1) / 9)) * 0.3; sd.ft = b.kt != null ? 1 - b.kt : null; sd.rl = b.e?.rl ?? b.rl; // (VA-5 how far into the match)
      if (b.scene === 'roll') ROLL[b.kind](scr, b, k, sec, sd, cast);
      else if (b.kind === 'swap') { // ED-1 between the halves of an inning: the sides changing over, cut with the dugouts and the stand
        const sh = shotIn(stopPlan(b.dur, SWAP_BANK, Math.round(b.t * 10)), k * b.dur), team = 1 - (b.kt ?? 0);
        if (sh.name === 'dugout' || sh.name === 'other') dugout(scr, { ...b, team: sh.name === 'dugout' ? team : 1 - team, hype: 0.3 }, sh.k, sec, sd);
        else if (sh.name === 'stand') fanShot(scr, sec, { seed: Math.round(b.t), side: 1, mood: b.cheer === 1 ? 'cheer' : 'clap', tag: false }); // (the fans close in the stand behind the plate, standing and stretching: A-9, the crowd shot framed on the crowd)
        else fieldView(scr, b, k, sec, sd, cast, { cam3: cams || !!b.replay, angle });
      }
      else if (b.scene === 'field') fieldView(scr, b, k, sec, sd, cast, { still: b.kind === 'lineup', shiftX: b.kind === 'lineup' ? 30 : 0, cam3: cams || !!b.replay || (RIG.on && b.kind === 'settle' && !b.retire), close: !cams && !b.replay && b.kind === 'settle' && !b.retire ? 'between' : undefined, angle }); // (after a play, the infield between the plays, close: FT-9)
      else if (b.scene === 'close' && RIG.on && CLOSE3.has(b.cam) && b.e?.play && !b.e.play.foul && b.pt) fieldView(scr, b, k, sec, sd, cast, { cam3: true, close: b.cam }); // (the close cameras on the simulated play)
      else if (b.scene === 'close') closeUp(scr, b, k, sec, sd, cast);
      else if (b.scene === 'change') changeBeat(scr, b, k, sec, sd, cast);
      else if (b.scene === 'dugout') dugout(scr, b, k, sec, sd);
      else if (b.scene === 'final' && b.wide && k * b.dur < b.wide) fieldView(scr, { ...b, move: 'celebrate', kind: 'final', e: null, pt: null }, (k * b.dur) / b.wide, sec, sd, cast, { still: true });
      else if (b.scene === 'final' && k * b.dur < (b.wide || 0) + JUMP_SECS) finalUp(scr, { ...b, dur: JUMP_SECS }, (k * b.dur - (b.wide || 0)) / JUMP_SECS, sec, sd);
      else if (b.scene === 'final') { const d = b.dur - (b.wide || 0) - JUMP_SECS; fieldView(scr, { ...b, move: 'shake', kind: 'final', e: null, pt: null, sky: b.home, dur: d }, (k * b.dur - (b.wide || 0) - JUMP_SECS) / d, sec, sd, cast, { still: true }); }
      else if (b.scene === 'desk') desk(scr, b, k, sec, sd, cast, scoreLine(sd, b));
      else { // a card over the empty field: the two sides, a kicking order, the result
        fieldView(scr, { ...b, move: 'card', e: null }, k, sec, sd, cast, { still: true });
        if (b.card === 'pre') { const pad = (x) => `    ${x}    `, C = card(scr, [t('tuner.kickball').toUpperCase(), pad(short(sd.c[0].name)), recText(sd, 0), t('tv.vs').toUpperCase(), pad(short(sd.c[1].name)), recText(sd, 1)]); for (const i of [0, 1]) { const y = C.lineY(i ? 4 : 1) - 2; drawLogo(scr, sd.c[i], C.x + 5, y); drawLogo(scr, sd.c[i], C.x + C.w - 16, y); } } // (KC-1 each side's mark either side of its name)
        else if (b.card === 'lineup') card(scr, [short(sd.c[b.team].name), ...sd.c[b.team].squad.map((p, i) => `${i + 1} ${p.name.toUpperCase().padEnd(10)} ${p.pos.padStart(2)}`)]);
        else card(scr, [t('tv.kb.final').toUpperCase(), scoreLine(sd, b), ...(m.innings > TUNING.kickball.innings ? [t('tv.kb.extras', { n: m.innings }).toUpperCase()] : []), t('tv.kb.call.wins', { team: short(sd.c[b.team].name) }).toUpperCase()]);
      }
      if (b.scene !== 'desk' && !(b.scene === 'card' && b.card !== 'pre')) bar(scr, f, sd, sec, replay, calls[f.i]); // (A-3 the desk and the full cards carry the score: no box or LIVE over them)
      const u = stingerAt(edges, sec); if (u != null) stinger(scr, u);
    },
  };
}

// ---------- before a bet: the studio show ----------
// Highlights from other matches around the league (dingers, double plays, plays at the plate; marked Highlights,
// Replay), the two announcers at the desk, and the commercials, round and round, as Prize Packing's (KB-17).
export function kickballStudio(seed) {
  let sd = null; const still = { kt: 0, rl: 8, on: [-1, -1, -1], hype: 0.3, cheer: -1, dur: 10 };
  return teamStudio(seed, TEAMS.length, studioMatch(KB, kickballChannel, 'kickball'),
    (scr, into, sec, line, cast, home, shot) => { sd ||= people({ teams: home }); desk(scr, still, into / still.dur, sec, sd, cast, t(`tv.kb.studio.${line}`, deskNames(cast.desk)), shot); });
}
