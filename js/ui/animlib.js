// The animation library (build menu → Animations; docs/ANIMATION.md, AN-9): every animation the game draws its people
// and beasts with, gathered from the sports' own code into one list, so each can be played, stopped and stepped a
// frame at a time, on one body or more, at the speed the game plays it; and any one can be run into any other it can
// blend with, by the game's own blending, to judge the transition.
//
// Nothing here is a copy: each entry calls the same functions the broadcasts call (the strides and key poses of the
// close-ups, the rig's gaits and moves, Prize Packing's pairs and their chains, the hoopers' clips, the steeds' gaits,
// the high camera's small figures), so what the viewer shows is what goes on air.
//
// An entry: { id, sport, group, name, kind ('loop' | 'move' | 'still'), secs (one pass), rate (drawings a second, when
// the game steps through drawings; else every picture frame), onAir (false: drawn and kept, not used on air now),
// family (how it is drawn and what it can blend with), at(t) → its cast at t seconds, idAt(t) → the drawing or key
// shown, note, src (where it lives) }. Everything is sampled at the picture's own 24 frames a second (FPS).
// No DOM: the viewer (animviewer.js) and the tests draw it.
import { screen, K, W, E, H, M, S, HIP, mix } from './pix.js';
import { BUILDS } from './athlete.js';
import { drawSport, toOld } from './sportbody.js';
import { bodyOf as rigBody } from './body.js';
import { head3, GEAR } from './heads3d.js';
import { camera, outline } from './pix3d.js';
import { ANIMALS } from '../content/packers.js';
import { F as GF, flow, swing, BACKPEDAL, runAlong, fromRest, runTo, HEADWALK, aliveOf } from './channels/globall.js';
import { poseOf as trackPose, DIVE as DIVE0, WINDUPS } from './animstate.js';
import { divePose } from './kbmoves.js';
const DIVE = Object.fromEntries(['launch', 'flight', 'chest'].map((k) => { const q = DIVE0[k].slice(); q.rig = divePose(k); return [k, q]; })); // (as the close-ups draw it: globall.js)
import * as KB from './kbmoves.js';
import * as GM from './gridmoves.js';
import { gridPoseOf } from './channels/gridiron.js';
import { F as PF, PAIRS, placePair, WIGS, drawPair, packerFig, bridgedPair, bridgesIn, packStepped, roundSize, PACK_MID, PACK_Z, ATTEMPT, DWELL } from './channels/packing.js';
import { bodyOf as hoopBody, move as hoopMove, mix as hoopMix } from './hooper.js';
import { drawHooper } from './hooper-sheet.js';
import { HOOPS } from '../content/hoopteams.js';
import { steed, draw as drawSteed } from './steed.js';
import { KIND_IDS } from '../content/beasts.js';
import { SILKS } from '../content/jockeys.js';
import { miniPose, drawMini } from './kbmini.js';
import { dust } from './impact.js';
import { stepRate, PX_M } from './runcycle.js';
import { joints as qaJoints, minBlend, pathBlend, paceRatio } from './animqa.js';
import { pairJoints } from './channels/packing.js';

export const FPS = 24; // (the picture's frames a second, ui/tv.js: every animation is sampled at it)
export const SCR_W = 160, SCR_H = 120, GROUND_Y = 104; // (the viewer's picture: the TV's own size)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
const wrap = (t, n) => ((t % n) + n) % n;
const round2 = (x) => Math.round(x * 100) / 100;

// the bodies an animation can be shown on (the sport rig's builds), and who wears them
export const BUILD_KEYS = ['globall', 'kickball', 'gridiron', 'hoops', 'packing'];
export const LOOKS = [{ skin: H, sleeve: W, suit: W, thigh: H, legs: W, shoes: K }, { skin: H, sleeve: S, suit: S, thigh: W, legs: S, shoes: K }, { skin: H, sleeve: M, suit: M, thigh: K, legs: M, shoes: K }];
export { ANIMALS };

// ---------- the families: how each kind of animation is drawn, and how one blends into another ----------
// fig: the sports' figure (the eleven points, or a pose on the sport rig with them), drawn on the rig (drawSport) as the
// close-ups and the field cameras draw it. A cast item: { pose, dx (pose units from the middle), dir, build, prop, lift }
const figItem = (pose, o = {}) => ({ pose, dx: o.dx ?? 0, dir: o.dir ?? 1, build: o.build ?? null, prop: o.prop, lift: o.lift ?? 0, label: o.label, look: o.look });
const RIG_BODIES = new Map(); const rb = (k) => { if (!RIG_BODIES.has(k)) RIG_BODIES.set(k, rigBody(k)); return RIG_BODIES.get(k); };
const fromRig = (P, kind) => toOld(P, rb(kind), BUILDS[kind]); // (a pose written on the rig, as the eleven points with it on them)

// ---------- the entries ----------
let LIB = null;
export function library() { if (!LIB) LIB = build(); return LIB; }
export const entryById = (id) => library().byId.get(id);

function build() {
  const out = [];
  const add = (e) => { e.kind = e.kind || 'loop'; e.onAir = e.onAir !== false; e.secs = Math.max(1 / FPS, e.secs ?? 1); e.frames = Math.max(1, Math.round(e.secs * FPS)); out.push(e); return e; };
  closeUps(add); kickball(add); gridiron(add); packing(add); hoops(add); beasts(add); minis(add);
  return { entries: out, byId: new Map(out.map((e) => [e.id, e])), sports: [...new Set(out.map((e) => e.sport))] };
}

// ---- Globall and Kickball close-ups: the big figures (channels/globall.js F), drawn on the sport rig ----
function closeUps(add) {
  const sport = 'Close-ups (Globall, Kickball)', src = 'js/ui/channels/globall.js';
  const one = (pose, o = {}) => [figItem(pose, o)];
  // the strides in eight drawings, each mixed into the next at every frame (AN-40)
  const STRIDES = [['r', 'Run stride', 15, true, 'The highlights\' runners (verbPose), eight drawings, 15 a second, each mixed into the next every frame.'], ['n', 'Arms-back sprint', 18, false, 'The cartoon sprint\'s drawings (SPRINT_FRAMES). On air the sprint is now the rig\'s gait with the arms swept back.'],
    ['w', 'Walk stride', 10, false, 'Drawn, not on air: the walk is now the rig\'s gait.'], ['j', 'Jog stride', 12, false, 'Drawn, not on air: the jog is now the rig\'s gait.'], ['p', 'Sprint stride', 18, false, 'Drawn, not on air: the sprint is now the rig\'s gait.'],
    ['b', 'Backpedal', 10, true, 'BACKPEDAL: the eight drawings at 10 a second, each mixed into the next.']];
  for (const [k, name, rate, onAir, note] of STRIDES) {
    const frames = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${k}${n}`), f = k === 'b' ? BACKPEDAL : flow(frames, rate); // (AN-40: the drawings mixed one into the next every frame of 24, as the game now plays them)
    add({ id: `cu/stride/${k}`, sport, group: 'Strides (8 drawings)', name, secs: 8 / rate, seamless: true, onAir, family: 'fig', note, src,
      at: (t) => one(f(t)), idAt: (t) => { const c = wrap(t * rate, 8), i = Math.floor(c); return `${frames[i]}→${frames[(i + 1) % 8]} ${Math.round((c - i) * 100)}%`; } });
  }
  // the runs by speed: the rig's gaits (walk, jog, run, sprint), each foot held on its spot of the ground
  const GAITS = [['walk', 1.3], ['jog', 3.5], ['run', 5], ['sprint', 9]];
  for (const [g, ms] of GAITS) {
    const v = ms * PX_M, stride = 2 / stepRate(ms), warm = stride * 4, run = runAlong((t) => v * t);
    add({ id: `cu/gait/${g}`, sport, group: 'Runs on the rig (by speed)', name: `${g[0].toUpperCase()}${g.slice(1)} at ${ms} m/s`, secs: stride, seamless: true, family: 'fig', note: `One stride (${round2(stride)} s, ${Math.round(stepRate(ms) * 60)} steps a minute). Every run on air is these four mixed by the speed the play gives (runAlong → gaitRun).`, src: 'js/ui/sportbody.js gaitRun, js/ui/gaits.js',
      at: (t) => one(run(warm + wrap(t, stride))), idAt: (t) => `stride ${Math.round((wrap(t, stride) / stride) * 100)}%` });
  }
  { const v = 9 * PX_M, stride = 2 / stepRate(9), run = runAlong((t) => v * t, { back: true });
    add({ id: 'cu/gait/armsback', sport, group: 'Runs on the rig (by speed)', name: 'Celebrating sprint, arms back', secs: stride, family: 'fig', note: 'The sprint with both arms flung back (a scorer\'s run).', src: 'js/ui/sportbody.js gaitRun (o.back)', at: (t) => one(run(stride * 4 + wrap(t, stride))), idAt: (t) => `stride ${Math.round((wrap(t, stride) / stride) * 100)}%` }); }
  // starts and stops: transitions the game makes as animations of their own
  for (const [ms, label] of [[5, 'run'], [9, 'sprint']]) {
    const v = ms * PX_M, go = runAlong((t) => fromRest(t, v, 0.9)), stop = runAlong((t) => runTo(t, v, 0.6, 0.9));
    add({ id: `cu/start/${label}`, sport, group: 'Starts and stops', name: `Start: standing into a ${label}`, kind: 'move', secs: 2.2, family: 'fig', note: `Off from standing, up to ${ms} m/s over 0.9 s (fromRest), the feet set off where they stand.`, src, at: (t) => one(go(t)), idAt: (t) => `${round2(Math.min(ms, (ms * t) / 0.9))} m/s` });
    add({ id: `cu/stop/${label}`, sport, group: 'Starts and stops', name: `Stop: a ${label} pulled up`, kind: 'move', secs: 2.2, family: 'fig', note: `At ${ms} m/s, pulled up over 0.9 s from 0.6 s in (runTo).`, src, at: (t) => one(stop(t)), idAt: (t) => (t < 0.6 ? `${ms} m/s` : t < 1.5 ? 'pulling up' : 'stood') });
  }
  add({ id: 'cu/headwalk', sport, group: 'Runs on the rig (by speed)', name: 'Walk off, hands on head', secs: 2 / stepRate(14 / PX_M), family: 'fig', note: 'HEADWALK: the walk\'s legs under the hands-on-head upper body (a miss).', src, at: (t) => one(HEADWALK(t + 4)), idAt: () => 'hw1 over the walk' });
  // the two-pose swings (AN-0: eased through the poses between, never a flip)
  const SWINGS = [['stand', 'ready2', 3, 'On their toes, waiting (kickers, players at a restart)'], ['ready2', 'ready', 2, 'Set and ready'], ['crouch', 'ready', 4, 'The keeper bouncing in the set'], ['roar2', 'roar1', 4, 'The roar'], ['wide2', 'wide', 3, 'Arms wide'], ['duckPump', 'duck', 4, 'Duck and pump at the flag'], ['sat', 'satSlap', 2.5, 'Sat, slapping the grass'], ['hold', 'step1', 1.5, 'Holding the ball, stepping']];
  for (const [a, b, rate, name] of SWINGS) { const f = swing(a, b, rate); add({ id: `cu/swing/${a}-${b}`, sport, group: 'Swings (two poses, eased)', name: `${name} (${a} ↔ ${b})`, secs: 2 / rate * 2, family: 'fig', note: `swing('${a}', '${b}', ${rate}): across and back ${rate / 2} times a second, each beat its own reach (AN-7).`, src, at: (t) => one(f(t)), idAt: (t) => { const x = wrap(t * rate, 2); return x < 1 ? `${b} → ${a}` : `${a} → ${b}`; } }); }
  // the dive out of a sprint (AN-26), on the state animator, with its own blends
  { const v = 8 * PX_M, run = runAlong((t) => v * t), track = [{ pose: (s) => run(s), at: 0 }, { pose: DIVE.launch, at: 0.9, blend: 0.1, windup: { secs: 0.12, kind: 'dip' } }, { pose: DIVE.flight, at: 1.05, blend: 0.12 }, { pose: DIVE.chest, at: 1.35, blend: 0.12, settle: 0.15 }];
    add({ id: 'cu/dive', sport, group: 'Moves (state animator)', name: 'Dive out of a sprint', kind: 'move', secs: 2.4, family: 'fig', note: 'AN-26 on animstate.js: the sprint, a dip, launched, laid out, down on the chest with a settle.', src: 'js/ui/animstate.js DIVE', at: (t) => one(trackPose(track, t, GF)), idAt: (t) => (t < 0.78 ? 'sprint' : t < 0.9 ? 'windup: dip' : t < 1.05 ? 'launch' : t < 1.35 ? 'flight' : 'chest') }); }
  // every key pose of the big figures
  for (const k of Object.keys(GF).filter((k) => !/^[rnwjpb][1-8]$/.test(k)).sort()) add({ id: `cu/pose/${k}`, sport, group: 'Key poses', name: k, kind: 'still', secs: 1 / FPS, family: 'fig', note: 'A key pose: the close-ups\' moves are timed keys between these (keyed(), the state animator).', src: `${src} F.${k}`, at: () => one(GF[k]), idAt: () => k });
}

// ---- Kickball on the rig (kbmoves.js): the roll, the kick, the throw, catches, slides, get-ups, the plate ----
function kickball(add) {
  const sport = 'Kickball', src = 'js/ui/kbmoves.js', B = BUILDS.kickball, one = (pose, o = {}) => [figItem(pose, { build: 'kickball', ...o })];
  const keyName = (list, t) => { let n = list[0][1]; for (const [k, name] of list) if (t >= k) n = name; return n; };
  // the roll: three deliveries at three paces (the approach's length by pace, kbplate APPROACH)
  const DELS = ['roll', 'spin', 'bounce'], PACES = [['slow', 0, 1.1], ['medium', 0.5, 0.9], ['fast', 1, 0.72]];
  for (let del = 0; del < 3; del++) for (const [pn, k, A] of PACES) {
    const w = A + 1.2, mv = KB.rollMove(w, A, k, del), keys = [[0, 'ready, rocking'], [w - A - 0.05, 'set'], [w - 0.75 * A, 'push'], [w - 0.5 * A, 'drop'], [w - 0.2, 'top'], [w - 0.08, 'down'], [w, 'release'], [w + 0.28, 'through'], [w + 0.7, 'after']];
    add({ id: `kb/roll/${DELS[del]}/${pn}`, sport, group: 'The roll', name: `${DELS[del][0].toUpperCase()}${DELS[del].slice(1)}, ${pn}`, kind: 'move', secs: w + 1.1, family: 'fig', note: `rollMove: ready on the strip, a ${A} s approach, let go at ${round2(w)} s, the follow-through. The ball is in the rolling hand until the release.`, src: `${src} rollMove`,
      at: (t) => one(mv(t), { prop: t < w ? { shape: 'ball', hand: 'R', m: 1.53 } : undefined }), idAt: (t) => keyName(keys, t), keys });
  }
  // the kick: four kinds (and left-footed)
  for (const [kind, label] of [['air', 'In the air (fly, pop)'], ['line', 'Liner, slice'], ['low', 'Grounder'], ['push', 'Bunt']]) for (const foot of ['R', 'L']) {
    const tc = KB.KICK_START + 1.4, mv = KB.kickMove(tc, kind, 1.6, foot), keys = [[0, 'ready, rocking'], [tc - KB.KICK_START, 'step in'], [tc - 0.25, 'plant'], [tc - 0.12, 'cock'], [tc, 'contact'], [tc + 0.2, 'follow-through'], [tc + 0.5, 'down, away']];
    add({ id: `kb/kick/${kind}/${foot}`, sport, group: 'The kick', name: `${label}${foot === 'L' ? ', left foot' : ''}`, kind: 'move', secs: tc + 1, family: 'fig', note: `kickMove: the ready stance rocking, the step in at 35°, the plant, the tension arc, contact at ${round2(tc)} s, the follow-through by kind.`, src: `${src} kickMove`, at: (t) => one(mv(t)), idAt: (t) => keyName(keys, t), keys });
  }
  // the throw, a flip to a heave
  for (const [len, label] of [[0.2, 'Flip'], [0.5, 'Across the infield'], [1, 'Heave']]) for (const hand of ['R', 'L']) {
    const tr = KB.THROW_START + 0.3, mv = KB.throwMove(tr, len, hand), keys = [[0, 'gather'], [tr - KB.THROW_START, 'side-on'], [tr - 0.18, 'front foot lands'], [tr, 'release'], [tr + 0.2, 'on over']];
    add({ id: `kb/throw/${len}/${hand}`, sport, group: 'Throws', name: `${label}${hand === 'L' ? ', left hand' : ''}`, kind: 'move', secs: tr + 0.9, family: 'fig', note: 'throwMove: the gather, side-on, the stride, the release square to the target, on over; the feet turned with the hips.', src: `${src} throwMove`,
      at: (t) => one(mv(t), { prop: t < tr ? { shape: 'ball', hand, m: 1.53 } : undefined }), idAt: (t) => keyName(keys, t), keys });
  }
  // catches on the run: the run pulled up under it, the arms up into its way, the give, pulled in
  for (const [h, label] of [[1, 'overhead'], [0.5, 'at the chest'], [0, 'basket, at the belly']]) {
    const v = 4.5 * PX_M * 0.3, at = 1.4, run = runAlong((t) => runTo(t, v, 0.4, 1.0), { k: 0.3 }), f = KB.catchUpper(run, at, h);
    add({ id: `kb/catch/${h}`, sport, group: 'Catches', name: `Fly caught on the run, ${label}`, kind: 'move', secs: 2.6, family: 'fig', note: 'catchUpper: a layer over the run (its feet its own), up into the ball\'s way, the give, pulled in to the chest, held.', src: `${src} catchUpper`,
      at: (t) => one(f(t), { prop: t >= at ? { shape: 'ball', hand: 'both', m: 1.53 } : undefined }), idAt: (t) => (t < at - 0.45 ? 'run' : t < at - 0.15 ? 'reach' : t < at + 0.1 ? 'take' : t < at + 0.5 ? 'pull in' : 'held') });
  }
  // the celebration over the trot
  for (const kind of ['sky', 'pump', 'clap', 'five']) { const v = 3 * PX_M, run = runAlong((t) => v * t), f = KB.trotUpper(run, 1, kind), stride = 2 / stepRate(3);
    add({ id: `kb/trot/${kind}`, sport, group: 'The dinger trot', name: `Trot with a celebration: ${kind}`, kind: 'move', secs: 2.4, family: 'fig', note: 'trotUpper: a layer over the trot, the legs keep trotting.', src: `${src} trotUpper`, at: (t) => one(f(t + stride * 3)), idAt: (t) => (t < 0.75 ? 'trot' : t < 1.7 ? kind : 'trot') }); }
  // the ready and the split step; standing about
  for (const inf of [true, false]) add({ id: `kb/ready/${inf ? 'in' : 'out'}`, sport, group: 'Fielders', name: `${inf ? 'Infielder' : 'Outfielder'}: ready, the split step`, kind: 'move', secs: 1.4, family: 'fig', note: 'readyAt: the athletic stance, down into the split step as the foot meets the ball, back up out of it.', src: `${src} readyAt`, at: (t) => one(KB.readyAt(t - 0.4, inf)), idAt: (t) => (t < 0.4 ? 'ready' : t < 0.52 ? 'split' : t < 0.77 ? 'up out of it' : 'ready') });
  for (const seed of [1, 2, 3]) add({ id: `kb/idle/${seed}`, sport, group: 'Between the plays', name: `Standing about (player ${seed})`, secs: 24, family: 'fig', note: 'idleAt: each one\'s own order and pace of acts (weight shifts, a fist in the glove, dirt scraped, hands on knees, a word, hands on hips), each eased into the next over half a second.', src: `${src} idleAt`, at: (t) => one(KB.idleAt(t, seed).pose ?? KB.idleAt(t, seed)), idAt: (t) => String(KB.idleAt(t, seed).act ?? '') });
  // the ways up (transitions as animations: down to standing)
  for (const kind of Object.keys(KB.UPS)) { const secs = KB.upSecs(kind), keys = KB.UPS[kind].map(([n, at]) => [at, n]);
    add({ id: `kb/up/${kind}`, sport, group: 'Down and up', name: `Getting up: ${kind}`, kind: 'move', secs: secs + 0.6, family: 'fig', note: `upOld: from lying (${KB.UPS[kind][0][0]}) through ${keys.slice(1, -1).map((k) => k[1]).join(', ') || 'the kneel'} to standing in ${secs} s, the hips over the same spot.`, src: `${src} UPS, upOld`, at: (t) => one(KB.upOld(kind, Math.min(secs, t))), idAt: (t) => { let n = keys[0][1]; for (const [at, k] of keys) if (t >= at) n = k; return n; }, keys }); }
  // the poses written on the rig
  const TABLES = [['catcher', 'The catcher', KB.catcherPose], ['umpire', 'The umpire', KB.umpPose], ['dive', 'The diving catch', KB.divePose], ['react', 'Reactions', KB.reactPose], ['field', 'Fielders', KB.fieldPose], ['idle', 'Between the plays', KB.idlePose], ['ground', 'Slides and the ground', KB.groundPose], ['up', 'Down and up', KB.upPose]];
  for (const [tb, group, f] of TABLES) for (const name of KB.KB_POSE_NAMES[tb]) {
    let p = null; try { p = fromRig(f(name), 'kickball'); } catch { continue; }
    add({ id: `kb/pose/${tb}/${name}`, sport, group: `${group}: key poses`, name, kind: 'still', secs: 1 / FPS, family: 'fig', note: 'Written on the rig (a key the moves blend between).', src: `${src} ${tb}`, at: () => one(p), idAt: () => name });
  }
}

// ---- Grid Iron: its poses on the rig, the standing about, the moves of the matchups, tackles (two men) ----
function gridiron(add) {
  const sport = 'Grid Iron', src = 'js/ui/gridmoves.js', one = (pose, o = {}) => [figItem(pose, { build: 'gridiron', ...o })], ball = { shape: 'football', hand: 'R', how: 'tuck', m: 12.7 };
  for (const [who, label] of [['player', 'A player between plays'], ['side', 'On the sideline'], ['staff', 'A coach or trainer'], ['ref', 'An official'], ['bench', 'Sat on the bench']]) for (const tired of [0, 1]) {
    if (tired && who !== 'player') continue;
    add({ id: `gi/stand/${who}${tired ? '/tired' : ''}`, sport, group: 'Standing about', name: `${label}${tired ? ', tired' : ''}`, secs: 30, family: 'fig', note: 'standAt: his own plan of acts, each eased in over half a second, a breath and a sway always under it.', src: `${src} standAt`, at: (t) => one(GM.standAt(t, 3, who, tired).pose ?? GM.standAt(t, 3, who, tired)), idAt: (t) => String(GM.standAt(t, 3, who, tired).act ?? '') });
  }
  add({ id: 'gi/band', sport, group: 'The sideline', name: 'The band, marking time', secs: 1, family: 'fig', note: 'bandAt: two beats a second, the horn up.', src: `${src} bandAt`, at: (t) => one(GM.bandAt(t, 1)), idAt: (t) => (wrap(t * 2, 2) < 1 ? 'hornA → hornB' : 'hornB → hornA') });
  add({ id: 'gi/crew', sport, group: 'The sideline', name: 'Camera crew, tracking', secs: 9, family: 'fig', note: 'crewAt: the camera on the shoulder, the weight shifting with the play.', src: `${src} crewAt`, at: (t) => one(GM.crewAt(t, 1)), idAt: () => 'cam' });
  add({ id: 'gi/cheer', sport, group: 'The sideline', name: 'Cheering', secs: 9.6, family: 'fig', note: 'cheerAt: claps on the beat, a fist pumped, both arms up, one after another by his seed.', src: `${src} cheerAt`, at: (t) => one(GM.cheerAt(t, 2)), idAt: (t) => `act ${Math.floor(t / 2.4) + 1}` });
  for (const back of [true, false]) add({ id: `gi/up/${back ? 'back' : 'chest'}`, sport, group: 'Down and up', name: `Up off the ${back ? 'back' : 'chest'}`, kind: 'move', secs: KB.upSecs(back ? 'back' : 'chest') + 0.6, family: 'fig', note: 'upFrom: through the kneel, never in a frame (GA-7).', src: `${src} upFrom`, at: (t) => one(GM.upFrom(back, t)), idAt: (t) => `${round2(t)} s up` });
  for (const [h, label] of [[0.5, 'low'], [1.2, 'at the chest'], [2.1, 'over the head']]) add({ id: `gi/catch/${h}`, sport, group: 'The catch', name: `Catch ${label}`, kind: 'still', secs: 1 / FPS, family: 'fig', note: 'catchAt: both hands to the ball\'s real point, the body by its height.', src: `${src} catchAt`, at: () => one(GM.catchAt(0.5, h), { prop: { shape: 'football', hand: 'both', m: 12.7 } }), idAt: () => label });
  // the matchups' moves (GA-6), through their time as the broadcast plays them (tools/grid-seq.mjs)
  const MOVES = [['cut', 'Cut (technique)', (u) => ['run', { ball: true, mv: { k: 'plant', u } }, 7]], ['burst', 'Burst (speed)', (u) => ['run', { ball: true, mv: { k: 'burst', u } }, 8]], ['spin', 'Spin (agility)', (u) => ['run', { ball: true, mv: { k: 'spin', u } }, 5]],
    ['hurdle', 'Hurdle', (u) => ['run', { ball: true, mv: { k: 'hurdle', u } }, 7]], ['stiff', 'Stiff arm (power)', (u) => ['run', { ball: true, stiff: u > 0.25 && u < 0.75, mv: { k: 'stiff', u } }, 6]], ['swipe', 'Swipe at the arm', (u) => ['run', { swipe: u }, 3]],
    ['throw', 'The pass', (u) => ['throw', { u, far: 0.6 }, 0]], ['hurried', 'Hurried throw', (u) => ['throw', { hurried: true, u, far: 0.6 }, 0]], ['catchSpd', 'Catch, laid out (speed)', (u) => ['catch', { adj: { m: 'spd', u }, target: [4, -12] }, 0]],
    ['catchAgi', 'Catch over the shoulder (agility)', (u) => ['catch', { adj: { m: 'agi', u }, target: [4, -12] }, 0]], ['catchTec', 'Catch, toes in (technique)', (u) => ['catch', { adj: { m: 'tec', u }, target: [4, -12] }, 0]], ['getupChest', 'Get up (chest)', (u) => ['getup', { gu: u, ek: 'pile' }, 0]], ['getupBack', 'Get up (back)', (u) => ['getup', { gu: u, ek: 'down', tk: 1 }, 0]]];
  for (const [id, name, f] of MOVES) { const secs = id.startsWith('getup') ? 1.2 : id === 'throw' || id === 'hurried' ? 1.1 : 0.65 + 0.35;
    add({ id: `gi/move/${id}`, sport, group: 'The matchups\' moves', name, kind: 'move', secs, family: 'fig', note: 'gridPoseOf: the move the sim\'s matchup picked, eased in and out over its own time, laid over what he is doing.', src: 'js/ui/channels/gridiron.js poseOf',
      at: (t) => { const u = clamp(t / secs, 0, 1), [key, o, v] = f(u); return one(gridPoseOf(key, o, v, u * 3), { prop: o.ball ? ball : undefined }); }, idAt: (t) => `u ${round2(clamp(t / secs, 0, 1))}` }); }
  // the run with the ball, by speed
  for (const v of [3, 6, 9]) { const ms = v * 0.9144, stride = 2 / stepRate(ms) ;
    add({ id: `gi/run/${v}`, sport, group: 'Runs', name: `Carrying it at ${v} yd/s`, secs: stride, runMs: ms, family: 'fig', note: 'The run from reference by the ground covered, the ball tucked high and tight.', src: 'js/ui/channels/gridiron.js poseOf(\'run\')', at: (t) => one(gridPoseOf('run', { ball: true }, v, (v * (t + stride * 3)) ), { prop: ball }), idAt: (t) => `stride ${Math.round((wrap(t, stride) / stride) * 100)}%` }); }
  // tackles: two men, posed together by how the tackle came (GM-36), placed by the viewer (in a game the play places them)
  const TACKLES = [['back', 'high', 'Head on: driven back over', 2.6, -1], ['fwd', 'behind', 'From behind: pitched forward', -2.2, 1], ['over', 'low', 'Legs taken low: over the top', 2.4, -1], ['side', 'high', 'From the side: rolled onto his side', 2.6, -1], ['spin', 'high', 'Spun down', 2.6, -1], ['trip', 'trip', 'Tripped', -2.6, 1], ['bounce', 'bounce', 'Even pads: bounced off', 2.8, -1]];
  for (const [rk, tk, name, tx, tdir] of TACKLES) {
    const secs = 1.6, rider = (t) => { const u = clamp(t / 0.6, 0, 1); return gridPoseOf(t < 0.6 ? 'tumble' : 'down', { tkl: { role: 'r', kind: rk, u } }, 6, t * 2); }, hitter = (t) => { const u = clamp(t / 0.6, 0, 1); return gridPoseOf(t < 0.6 ? 'tumble' : 'down', { tkl: { role: 't', kind: tk, u } }, 6, t * 2); };
    add({ id: `gi/tackle/${rk}`, sport, group: 'Tackles (two men)', name, kind: 'move', secs, figures: 2, family: 'fig', note: 'tackleOf: the runner\'s fall and the tackler\'s hit, both from the tackle\'s direction, height and kind; drawn into one layer as one unit (AN-30, AN-31). The viewer stands them a step apart; on air the play places them.', src: 'js/ui/channels/gridiron.js tackleOf',
      at: (t) => [figItem(rider(t), { build: 'gridiron', dx: -1.5, dir: 1, label: 'runner', prop: t < 0.6 ? ball : undefined }), figItem(hitter(t), { build: 'gridiron', dx: tx, dir: tdir, label: 'tackler', look: 1 })], idAt: (t) => (t < 0.6 ? `hit ${Math.round((t / 0.6) * 100)}%` : 'down') });
  }
  add({ id: 'gi/help', sport, group: 'Tackles (two men)', name: 'Helped up', kind: 'move', secs: 1.4, figures: 2, family: 'fig', note: 'GA-7: a team-mate bends, takes the hand and pulls as the other comes up, the two moving as one.', src: 'js/ui/channels/gridiron.js poseOf(\'help\')',
    at: (t) => { const u = clamp(t / 1.2, 0, 1); return [figItem(gridPoseOf('getup', { gu: u, ek: 'down', tk: 1 }, 0), { build: 'gridiron', dx: -2, dir: 1 }), figItem(gridPoseOf('help', { gu: u }, 0), { build: 'gridiron', dx: 4, dir: -1, look: 1 })]; }, idAt: (t) => `up ${Math.round(clamp(t / 1.2, 0, 1) * 100)}%` });
  add({ id: 'gi/block', sport, group: 'Tackles (two men)', name: 'The line: pass set against the bull rush', secs: 1.2, figures: 2, family: 'fig', note: 'The pass blocker sits into his anchor as the rusher drives (GA-8: each man in his own rhythm).', src: `${src} olSet, anchor, bull`,
    at: (t) => { const w = 0.5 - 0.5 * Math.cos((t / 1.2) * Math.PI * 2); return [figItem(mix(GM.gridOld('olSet'), GM.gridOld('anchor'), w), { build: 'gridiron', dx: -2.6, dir: 1 }), figItem(mix(GM.gridOld('bull'), GM.gridOld('rush'), 1 - w), { build: 'gridiron', dx: 2.6, dir: -1, look: 1 })]; }, idAt: () => 'olSet/anchor vs bull/rush' });
  for (const name of GM.GRID_POSE_NAMES) add({ id: `gi/pose/${name}`, sport, group: 'Key poses', name, kind: 'still', secs: 1 / FPS, family: 'fig', note: 'Written on the rig, the hands placed (gridPose).', src: `${src} STAND.${name}`, at: () => one(GM.gridOld(name)), idAt: () => name });
}

// ---- Prize Packing: two packers drawn as one (the pair poses), their idles, the holds' chains ----
// pair: a cast item { P } (a pair state for drawPair); blends by the bout's own in-betweens (bridgedPair: up off the
// back by sitting up, rolling over the shoulder, turning round through square on)
const pairItem = (P) => ({ P });
function packing(add) {
  const sport = 'Prize Packing', src = 'js/ui/channels/packing.js';
  for (const key of Object.keys(PAIRS)) {
    const P0 = PAIRS[key]; if (P0.final || P0.home) continue; // (the stands and the chairs: the wide shots, set across the whole mat)
    const base = placePair(key, 0, 0), group = key.includes(':') ? `Holds: ${key.split(':')[0]}` : 'Pair poses';
    add({ id: `pk/pair/${key}`, sport, group, name: key, secs: 4, figures: 2, family: 'pair', note: `${P0.a[0]} with ${P0.d[0]}; idles: ${P0.wig.join(' / ')}${P0.front === 'd' ? '; the defender in front' : ''}. Drawn in one depth pass, the grips put on the other's body (AN-30, AN-31). Plays as long as the beat; shown 4 s at a time.`, src: `${src} PAIRS['${key}']`,
      at: () => [pairItem({ ...base, wig: P0.wig })], idAt: () => `${P0.a[0]} + ${P0.d[0]}`, pairKey: key });
  }
  // the holds as they go on: the grip, up through the air, held, the end, each stretch through the bout's in-betweens
  const HOLDS = [...new Set(Object.keys(PAIRS).filter((k) => k.startsWith('hold:')).map((k) => k.slice(5)))];
  for (const h of HOLDS) {
    const chain = ['stance', `air:${h}`, `top:${h}`, `hold:${h}`, `end:${h}`].filter((k) => PAIRS[k]), states = chain.map((k) => ({ ...placePair(k, 0, 0), key: k, wig: PAIRS[k].wig }));
    const dur = chain.slice(1).map((k) => (k.startsWith('air:') ? ATTEMPT.slam / 2 : k.startsWith('top:') ? ATTEMPT.slam / 4 : k.startsWith('hold:') ? ATTEMPT.on : ATTEMPT.on) + DWELL);
    const starts = []; let acc = 0.6; for (const d of dur) { starts.push(acc); acc += d; }
    const secs = acc + 0.8;
    add({ id: `pk/chain/${h}`, sport, group: 'Holds: the whole move', name: `${h}: ${chain.join(' → ')}`, kind: 'move', secs, figures: 2, family: 'pair', note: `The hold going on as a bout plays it: each change ${chain.length - 1 > 1 ? 'in its own time' : ''} through the in-betweens (bridgedPair), stepped a 24th at a time along an eased curve (AN-2), then held ${DWELL} s.`, src: `${src} packers() chain`,
      at: (t) => { let i = 0; while (i < starts.length && t >= starts[i]) i++; if (i === 0) return [pairItem(states[0])]; const d = dur[i - 1] - DWELL, u = packStepped(clamp((t - starts[i - 1]) / d, 0, 1), d), A = states[i - 1], Bs = states[i];
        if (u >= 1) return [pairItem(Bs)]; const T = bridgedPair(A, Bs, u, 3); return [pairItem({ ...T, wig: Bs.wig, wigFrom: [A.wig, u], front: Bs.front, wrap: Bs.wrap })]; },
      idAt: (t) => { let i = 0; while (i < starts.length && t >= starts[i]) i++; return i === 0 ? chain[0] : t < starts[i - 1] + dur[i - 1] - DWELL ? `${chain[i - 1]} → ${chain[i]}` : chain[i]; } });
  }
  // each idle (the packers' moving holds), on the figure it plays on
  for (const wig of WIGS) { const pk = Object.keys(PAIRS).find((k) => PAIRS[k].wig.includes(wig) && !PAIRS[k].final), fig = pk ? PAIRS[pk].a[0] && PAIRS[pk].wig[0] === wig ? PAIRS[pk].a[0] : PAIRS[pk].d[0] : 'up';
    add({ id: `pk/idle/${wig}`, sport, group: 'Idles (one packer)', name: `${wig} (on ${fig})`, secs: 4, family: 'pair', note: 'An idle laid over a packer\'s pose, at their own tempo; it never stops (AN-8).', src: `${src} WIG.${wig}`, at: () => [pairItem(packerFig(fig, 0, 1, wig))], idAt: () => wig }); }
  for (const k of Object.keys(PF)) add({ id: `pk/pose/${k}`, sport, group: 'Key poses (one packer)', name: k, kind: 'still', secs: 1 / FPS, family: 'pair', note: 'A packer\'s drawing; the pairs are made of two of these.', src: `${src} F.${k}`, at: () => [pairItem(packerFig(k, 0, 1))], idAt: () => k });
}

// ---- DribbleHoops: the hooper's clips and stills (hooper.js move()) ----
// hoop: a cast item { B, m: the move at that moment, dx (feet) }
function hoops(add) {
  const sport = 'DribbleHoops', src = 'js/ui/hooper.js', P = HOOPS[0].squad[2], B = hoopBody(P), item = (m) => [{ B, m, who: P }];
  const CLIP = (id, name, mv, secs, o = {}, note = '') => add({ id: `dh/${id}`, sport, group: o.group || 'Clips', name, kind: 'move', secs, family: 'hoop', note: `${note}move('${mv}'): a clip from 0 to 1 through its beat; on air its beat's length sets its speed (shown here at ${secs} s).`, src: `${src} move`,
    at: (t) => item(hoopMove(B, mv, { ...o, u: clamp(t / secs, 0, 1), sec: t })), idAt: (t) => `u ${round2(clamp(t / secs, 0, 1))}` });
  CLIP('shot', 'Jump shot', 'shot', 1.2); CLIP('ft', 'Free throw', 'ft', 1.6); CLIP('layup', 'Layup', 'layup', 1.4, { v: 15 }); CLIP('dunk', 'Dunk', 'dunk', 1.5, { v: 15, top: 2.6 });
  for (const st of ['two', 'tomahawk', 'power', 'reverse', 'spin', 'long', 'alley']) CLIP(`dunk/${st}`, `Dunk: ${st}`, 'dunk', 1.5, { v: 15, top: 2.6, style: st, group: 'Dunks' });
  for (const st of ['pull', 'fade', 'turn', 'hook']) CLIP(`shot/${st}`, `Shot: ${st}`, 'shot', 1.2, { style: st, group: 'Shots from the post' });
  CLIP('pass', 'Pass', 'pass', 0.9); CLIP('bounce', 'Bounce pass', 'bounce', 0.9); CLIP('over', 'Thrown in, over the head', 'over', 1); CLIP('rebound', 'Rebound', 'rebound', 1.2); CLIP('juke', 'Juke, the crossover', 'juke', 1.1);
  // the loops by speed
  const LOOP = (id, name, mv, o, secs, note) => add({ id: `dh/${id}`, sport, group: 'Runs and the dribble', name, secs, family: 'hoop', note, src: `${src} move('${mv}')`, at: (t) => item(hoopMove(B, mv, { ...o, sec: t })), idAt: (t) => `${round2(t)} s` });
  for (const [v, label] of [[7, 'Jog'], [14, 'Run'], [19, 'Sprint']]) { const ms = v * 0.3048, stride = 2 / stepRate(ms); LOOP(`run/${v}`, `${label} at ${v} ft/s`, 'run', { v }, stride, `One stride (${round2(stride)} s): the run from reference at the hooper's leg length.`); }
  LOOP('push', 'Fast break, the ball pushed ahead', 'push', { v: 20 }, 2 / stepRate(20 * 0.3048) * 2, 'AD-8: the sprint leaning well forward, the ball bounced far out ahead.');
  LOOP('dribble', 'Dribble on the move', 'dribble', { v: 14 }, 2 / stepRate(14 * 0.3048) * 2, 'A bounce every two steps, out ahead on the right hand.');
  LOOP('dribble0', 'Dribble, stood', 'dribble', { v: 0 }, 1.2, 'The ball bounced stood, the marker off.');
  LOOP('protect', 'Protect', 'protect', {}, 1.2, 'Side on to the marker, the arm out as a bar, the ball low on the far hand.');
  LOOP('slide', 'Defence: the slide', 'slide', { v: 4 }, 1.2, 'AD-7: the feet wide, never closing.');
  LOOP('guard', 'Defence: on the ball', 'guard', {}, 1.6, 'Hands busy, one high, one low, mirroring the ball.');
  LOOP('retreat', 'Defence: giving ground', 'retreat', { v: 6 }, 1.2, 'Backing off as the carrier comes.');
  for (const k of ['triple', 'reach', 'hand', 'wall', 'screen', 'box', 'down', 'catch', 'ready', 'knees', 'call', 'stumble', 'close', 'clap', 'fist', 'sit', 'towel', 'drink', 'leanin', 'kneel', 'slap', 'cheer', 'point', 'wide', 'head', 'sigTwo', 'sigThree', 'sigFoul', 'sigCharge', 'sigBlock', 'sigTime', 'sigClock', 'sigEight']) {
    let m; try { m = hoopMove(B, k, { sec: 0 }); } catch { continue; } if (!m?.pose) continue;
    add({ id: `dh/pose/${k}`, sport, group: 'Stills', name: k, kind: 'still', secs: 1 / FPS, family: 'hoop', note: 'A held pose (the bench, the coach, the referee\'s signals, set plays).', src: `${src} STILL.${k}`, at: () => item(m), idAt: () => k });
  }
}

// ---- Beast Racing: every kind of beast with its jockey, through its gaits (steed.js) ----
// steed: a cast item { kind, o } (steed()'s options at that moment)
const RATE = { stand: 0.5, walk: 1, run: 1.2 + 4 * 0.28, drive: 1.2 + 5 * 0.28, tire: 1.2 + 3 * 0.28, pull: 1.2 + 2 * 0.28 }; // (strides a second, channels/beastrace.js: run 1.2 + 0.28 a length a second)
function beasts(add) {
  const sport = 'Beast Racing', src = 'js/ui/steed.js';
  KIND_IDS.forEach((kind, n) => {
    for (const gait of ['run', 'drive', 'tire', 'pull', 'walk', 'stand']) { const rate = RATE[gait], jockey = { silks: SILKS[n % SILKS.length], animal: ANIMALS[n % ANIMALS.length], pose: gait === 'walk' || gait === 'stand' || gait === 'pull' ? 'sit' : gait === 'drive' ? 'drive' : 'crouch' };
      add({ id: `br/${kind}/${gait}`, sport, group: kind, name: `${kind}: ${gait}`, secs: 1 / rate, family: 'steed', note: `steed('${kind}', { gait: '${gait}' }): one stride at ${round2(rate)} strides a second (the race's rate at a typical pace).`, src,
        at: (t) => [{ kind, o: { phase: wrap(t * rate, 1), gait, jockey } }], idAt: (t) => `phase ${round2(wrap(t * rate, 1))}` }); }
    const rate = RATE.run, jockey = { silks: SILKS[n % SILKS.length], animal: ANIMALS[n % ANIMALS.length], pose: 'crouch' };
    add({ id: `br/${kind}/gate`, sport, group: kind, name: `${kind}: the gate break`, kind: 'move', secs: 3, family: 'steed', note: 'Out of the stalls: short choppy strides, settling into the gallop by three and a half lengths (brk).', src, at: (t) => [{ kind, o: { phase: wrap(t * rate, 1), gait: 'run', brk: clamp(t / 2.4, 0, 1), jockey } }], idAt: (t) => `break ${Math.round(clamp(t / 2.4, 0, 1) * 100)}%` });
    add({ id: `br/${kind}/flourish`, sport, group: kind, name: `${kind}: the winner's circle`, secs: 2, family: 'steed', note: 'The beast\'s own flourish, garlanded, the jockey\'s arm up.', src, at: (t) => [{ kind, o: { phase: wrap(t * 0.5, 1), gait: 'stand', flourish: true, garland: true, jockey: { ...jockey, pose: 'win' } } }], idAt: () => 'flourish' });
  });
}

// ---- Kickball's high camera: the small stick figures (kbmini.js), posed afresh every frame ----
// mini: a cast item { m } (miniPose's moment)
function minis(add) {
  const sport = 'Kickball high camera', src = 'js/ui/kbmini.js';
  const KEYS = ['stand', 'hips', 'fold', 'knees', 'ready', 'watch', 'low', 'up', 'chest', 'tuck', 'show', 'gather', 'cock', 'release', 'through', 'stretch', 'tag', 'dive', 'chestDown', 'hook', 'flat', 'getup', 'kickBack', 'kickHit', 'kickThru', 'arms', 'clap', 'pump', 'head', 'slump', 'lookUp', 'roll', 'jump', 'point', 'reach', 'lunge', 'slide', 'stab', 'grab'];
  for (const key of KEYS) add({ id: `mini/${key}`, sport, group: 'Doings', name: key, secs: 2, family: 'mini', note: 'miniPose: the doing at its moment, with the breath and weight under it (about ten pixels tall on air).', src: `${src} miniPose`, at: (t) => [{ m: { key, s: t, t, seed: 3 } }], idAt: () => key });
  for (const ms of [1.3, 3.5, 6, 9]) { const stride = 2 / stepRate(ms); add({ id: `mini/run/${ms}`, sport, group: 'Runs', name: `Run at ${ms} m/s`, secs: stride, seamless: true, family: 'mini', note: 'The run from reference by the ground covered, the arms wider than life.', src: `${src} miniPose`, at: (t) => [{ m: { key: 'run', s: t, t, seed: 3, ms, ph: wrap(t / stride, 1) } }], idAt: (t) => `stride ${Math.round(wrap(t / stride, 1) * 100)}%` }); }
}

// ---------- drawing a cast ----------
// the weight the game puts under a figure as it draws it (weight.js): Grid Iron's every man, his heft and his moving
// hold; the close-ups' moving hold (AN-42, channels/globall.js aliveOf)
const landWt = (w, pose) => (pose?.land ? { ...w, land: pose.land } : w); // (impact.js: down with its weight)
const wtOf = (e, build, t, n) => (build === 'gridiron' ? { m: 0.5, breath: t + n * 1.37, run: e.id.includes('/run/'), v: e.runMs ?? 0, dist: ((e.runMs ?? 0) / 0.9144) * (t + 3) } : aliveOf(ANIMALS[2 + n], t, e.id));
// the figures' joints as drawn, not rounded to the pixel, in pose units (y up negative, the ground at 0): what the
// animation checks judge (animqa.js), the moving hold and the rig's own mixing in them
const QA_Z = 8, QA_SCR = { w: 1, h: 1, note: () => false };
export function castJoints(e, cast, t) {
  return cast.map((it, n) => { const build = it.build || 'globall', P = drawSport(QA_SCR, it.pose, LOOKS[0], { x: 0, y: 0, z: QA_Z, dir: 1, build: BUILDS[build], dry: true, exact: true, wt: landWt(wtOf(e, build, t, n), it.pose) });
    return P.map(([x, y]) => [(x / QA_Z) * it.dir + it.dx, y / QA_Z - (it.lift || 0)]); });
}
// view: { builds: [key …] (the bodies to show a 'fig' animation on, side by side: null keeps each one's own),
// animal, yaw (0 side on), zoom (× the game's size), follow (the camera on the body), ground, ghost }
const GAME_Z = { fig: 3.1, pair: 1.8, hoop: 10.5, mini: 0.5 }; // (pixels a unit as the close-ups, the mat, the court, the high camera draw them)
// The cameras an animation can be seen through, at the size and with the drawing each game camera uses (measured off the
// broadcasts: a figure's height on the picture, median over a match): the close-ups' bodies on the rig; the far cameras'
// small figures posed afresh every frame (kbmini.js); Grid Iron's field cameras, the rig drawn small.
export const CAMERAS = {
  close: { name: 'Close-up (the close cameras)' },
  glpitch: { name: 'Globall pitch camera (9 px tall)', mini: 9 / 19 },
  kbhigh: { name: 'Kickball high camera (10 px tall)', mini: 0.5 },
  // (and from the game camera's own angle, as the broadcasts' are: the main camera high in the stands at the 50, about 15°
  // down onto the field and side on to the play; the end zone's 16 m up behind the play, about 18° down, the play coming at
  // it or going away (turned a quarter); the low camera at the field's level)
  gimain: { name: 'Grid Iron main camera (6 px tall, 15° down, side on)', z: 6.1 / 19, pitch: 0.26 },
  giend: { name: 'Grid Iron end zone camera (13 px tall, 18° down, end on)', z: 13.3 / 19, pitch: 0.31, yaw: Math.PI / 2 },
  gilow: { name: 'Grid Iron low sideline camera (16 px tall, at field level)', z: 15.9 / 19, pitch: 0.05 },
};
export function camerasFor(e) {
  if (e.family === 'mini') return ['kbhigh', 'close'];
  if (e.family !== 'fig') return ['close'];
  return e.sport === 'Grid Iron' ? ['close', 'gimain', 'giend', 'gilow'] : e.sport === 'Kickball' ? ['close', 'kbhigh'] : ['close', 'glpitch', 'kbhigh'];
}
export function drawCast(scr, e, cast, t, view = {}) {
  const zoom = view.zoom ?? 1, gy = GROUND_Y;
  if (e.family === 'steed') return drawSteedCast(scr, cast[0], zoom, view);
  if (e.family === 'pair') return drawPairCast(scr, cast[0], t, zoom, view);
  if (e.family === 'hoop') return drawHoopCast(scr, cast, zoom, view);
  if (e.family === 'mini') return drawMiniCast(scr, cast, zoom, view);
  // fig: every figure, on each body asked for (several bodies: side by side, the first figure's)
  const cam = CAMERAS[view.cam] || CAMERAS.close, builds = cam.mini || !view.builds?.length ? [null] : view.builds, z = (cam.z ?? GAME_Z.fig) * zoom * (builds.length > 1 ? 0.75 : 1), lanes = builds.length;
  if (cam.mini) { // (the far cameras' small figures: the same animation, posed as they pose theirs, at their size)
    const k = cam.mini * zoom, hip0 = cast[0].pose[HIP][0] * cast[0].dir + cast[0].dx, shift = view.follow !== false ? -hip0 * k : 0;
    for (const [n, it] of cast.entries()) drawMini(scr, it.pose, Math.round(scr.w / 2 + shift + it.dx * k), gy - Math.round((it.lift || 0) * k), it.dir, n ? { legs: S, suit: K, head: H, hand: H } : { legs: S, suit: W, head: H, hand: H }, k, view.yaw ? Math.cos(view.yaw) : 1, 0);
    return { shift, z: k };
  }
  const hip0 = cast[0].pose[HIP][0] * cast[0].dir + cast[0].dx, follow = view.follow !== false, out = [];
  builds.forEach((bk, li) => {
    const cx = (scr.w * (li + 0.5)) / lanes, shift = follow ? -hip0 * z : 0;
    if (lanes > 1) scr.text((bk || 'own').toUpperCase(), Math.round(cx - 10), 3, K);
    for (const [n, it] of cast.entries()) {
      const build = bk || it.build || 'globall', B = BUILDS[build], animal = view.animal || ANIMALS[2], gear = build === 'gridiron' ? GEAR.helmet(n ? K : S, W) : null;
      const x = Math.round(cx + shift + it.dx * z);
      out.push(drawSport(scr, it.pose, LOOKS[it.look ?? n % LOOKS.length], { x, y: gy - Math.round((it.lift || 0) * z), z, dir: it.dir, yaw: view.yaw || cam.yaw ? ((view.yaw || 0) + (cam.yaw || 0)) * it.dir : undefined, pitch: cam.pitch, build: B, head3: head3(n ? ANIMALS[(ANIMALS.indexOf(animal) + 5) % ANIMALS.length] : animal, { size: roundSize(animal), gear }), prop: it.prop, wt: landWt(wtOf(e, build, t, n), it.pose) }));
      if (it.pose.land) dust(scr, Math.round(x + it.pose[HIP][0] * z * it.dir), gy, it.pose.land.t, it.pose.land.v, z, build === 'kickball' ? 'dirt' : 'grass', n);
    }
  });
  return { shift: follow ? -hip0 * z : 0, z };
}
function drawPairCast(scr, it, t, zoom, view) {
  const P = it.P, J = P.j, xs = J.flatMap((j) => [j[HIP][0]]), cx = view.follow === false ? PACK_MID : xs.reduce((a, x) => a + x, 0) / xs.length, z = zoom * 1.6;
  drawPair(scr, P, t, { zoom: z, cx, gy: GROUND_Y, yaw: view.yaw || 0, pitch: 0 }, [view.animal || ANIMALS[2], ANIMALS[(ANIMALS.indexOf(view.animal || ANIMALS[2]) + 5) % ANIMALS.length]]);
  return { shift: -(cx - PACK_MID) * z, z: PACK_Z * z };
}
function drawHoopCast(scr, cast, zoom, view) {
  const z0 = GAME_Z.hoop * zoom * 0.85;
  for (const [n, { B, m, who }] of cast.entries()) drawHooper(scr, B, m, view.animal || who.animal, scr.w / 2, GROUND_Y, view.yaw ?? 0.35, z0, { skin: H, sleeve: H, suit: n ? K : W, thigh: n ? K : W, legs: W, shoes: K, bare: true });
  return { shift: 0, z: z0 };
}
function drawSteedCast(scr, it, zoom, view) {
  const ang = view.yaw ?? 0, dist = 2.6 / zoom, mark = new Uint8Array(scr.w * scr.h);
  const c = camera([Math.sin(ang) * dist, 0.7, dist * Math.cos(ang)], [0, 0.45, 0], 0.9, scr.w, scr.h);
  const d = drawSteed(scr, c, steed(it.kind, it.o), [0, 0, 0], [1, 0, 0], mark); outline(scr, mark, d.box);
  return { shift: 0, z: 0 };
}
function drawMiniCast(scr, cast, zoom, view) {
  const k = GAME_Z.mini * zoom * (view.cam === 'close' ? 4 : 1), out = { shift: 0, z: k };
  for (const { m } of cast) { const { Pz, lift } = miniPose(m); drawMini(scr, Pz, scr.w / 2, GROUND_Y, 1, { legs: S, suit: W, head: H, hand: H }, k, view.yaw ? Math.cos(view.yaw) : 1, lift); }
  return out;
}

// ---------- transitions: one animation run into another, by the game's own blending ----------
// families that blend, and how (the defaults are the game's: AN-2 timed by the size of the move)
export const BLENDS = {
  fig: { how: 'The close-ups\' state animator (animstate.js): the new move blended out of the pose the body is actually in, eased; optional wind-up and settle (AN-1, AN-2, AN-6). On the rig the blend is mixed joint by joint, a planted foot stepped.', secs: 0.18, windups: Object.keys(WINDUPS) },
  pair: { how: 'The bout\'s in-betweens (bridgedPair): each packer through the postures between (up off the back by sitting up, rolling over, a knee at a time), turning round through square on (AN-5), stepped a 24th at a time along an eased curve.', secs: 0.45 },
  hoop: { how: 'The hooper\'s keys eased one into the next (keyed()); here the two moves\' poses eased across.', secs: 0.2 },
  mini: { how: 'The high camera\'s own: one doing into the next eased over eight frames at least (MINI_BLEND).', secs: 8 / 24 + 0.005 },
  steed: { how: 'The race changes gait at a frame; the stride\'s phase carries on through it.', secs: 0 },
};
// a sensible blend time for A → B (AN-2: the further the body goes, the longer)
function gameBlend(a, b) {
  if (a.family === 'pair') { const A = a.at(0)[0].P, B = b.at(0)[0].P; try { return round2(0.45 + 0.32 * bridgesIn(A, B)); } catch { return 0.45; } }
  if (a.family !== 'fig') return BLENDS[a.family]?.secs ?? 0.2;
  const p = a.at(a.secs)[0].pose, q = b.at(0)[0].pose; let d = 0; for (let i = 0; i < 11; i++) d += Math.hypot(p[i][0] - q[i][0], p[i][1] - q[i][1]); d /= 11;
  return d < 1.5 ? 0.12 : d < 4 ? 0.25 : 0.4;
}
// AN-43 the shortest a blend from a's end into b's start (and back) can take with every joint within a body's speed:
// on the joints as drawn, along the way the blend really goes (Packing's through its in-betweens)
function needBlend(a, b) {
  const endOf = (e) => (e.kind === 'still' ? 0 : e.secs - 1e-6);
  const one = (x, y) => {
    if (x.family === 'pair') { const A = x.at(endOf(x))[0].P, B = y.at(0)[0].P, path = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, T = A.single ? null : bridgedPair(A, B, u, 7), P = A.single ? { ...B, j: [mix(A.j[0], B.j[0], u)] } : { ...T, wig: null }; path.push(pairJoints(P, 0).map((J) => J.map(([px, py]) => [px / PACK_Z, py / PACK_Z]))); }
      return Math.max(...path[0].map((_, k) => pathBlend(path.map((f) => f[k])))); }
    const ja = qaJoints(x, x.at(endOf(x)), endOf(x)), jb = qaJoints(y, y.at(0), 0); if (!ja || !jb) return 0;
    return Math.max(0, ...ja.slice(0, jb.length).map((f, k) => minBlend(f.p, jb[k].p, f.m, -1.6)));
  };
  try { return round2(Math.max(one(a, b), one(b, a))); } catch { return 0; }
}
// the blend's time: the game's own (AN-2, by how far the body goes), never shorter than a body needs (AN-43)
export function blendInfo(a, b) { const game = gameBlend(a, b), need = needBlend(a, b); return { game, need, secs: round2(Math.max(game, need)), fixed: a.family === 'mini' || a.family === 'steed' }; }
export const blendSecs = (a, b) => blendInfo(a, b).secs;
// the timeline of a transition: A for nA passes, into B, B for nB passes, (back: into A again). → { total, segs, at(t), idAt(t) }
// AN-43 a blend timed so that nothing in it goes faster than a body can: tried at the time asked for, measured on the
// joints as drawn through the frames it covers, and lengthened by as much as the fastest joint overshot its limit, until
// none does (or no faster than the two animations themselves already go)
export function transition(a, b, o = {}) {
  const info = blendInfo(a, b), base = info.fixed ? info.game : Math.max(o.blend ?? info.secs, info.need);
  let tr = makeTransition(a, b, o, base);
  if (info.fixed || a.family === 'steed') return tr;
  const own = Math.max(1, ownRatio(a, Math.max(0, a.secs - 0.3), a.secs), ownRatio(b, 0, Math.min(b.secs, base + 0.3)));
  for (let k = 0; k < 4; k++) {
    const f0 = Math.round(tr.segs[1].t * FPS), f1 = Math.min(tr.frames - 1, f0 + Math.ceil(tr.blend * FPS) + 1), r = paceRatio({ ...a, at: tr.at }, f0, f1);
    if (r <= own * 1.02) break;
    tr = makeTransition(a, b, o, round2(tr.blend * Math.min(3, (r / own) * 1.1)));
  }
  return tr;
}
const ownRatio = (e, t0, t1) => (e.kind === 'still' ? 0 : paceRatio(e, Math.floor(t0 * FPS), Math.max(Math.floor(t0 * FPS) + 1, Math.floor(t1 * FPS))));
function makeTransition(a, b, o, bl0) {
  const nA = o.nA ?? 2, nB = o.nB ?? 2, bl = bl0, back = !!o.back, passA = a.kind === 'still' ? 0.75 : a.secs, passB = b.kind === 'still' ? 0.75 : b.secs;
  const tB = passA * nA, tA2 = tB + passB * nB, total = back ? tA2 + passA * nA : tA2;
  const segs = [{ t: 0, label: `${a.name}` }, { t: tB, label: `into ${b.name} (${bl} s)` }, ...(back ? [{ t: tA2, label: `back into ${a.name}` }] : [])];
  // (AN-1 from where the body is: at the moment it hands over, A is at the end of its pass, not back at its start; and B
  // set down where A has got to, not back where it began (a move that travels up the strip blends on from there))
  const endA = a.kind === 'still' ? 0 : a.secs - 1e-6, endB = b.kind === 'still' ? 0 : b.secs - 1e-6;
  const pass = (e, t, end, n) => (e.kind === 'still' ? 0 : t >= e.secs * n - 1e-9 ? end : wrap(t, e.secs));
  const hipX = (c) => c[0].pose[HIP][0] * c[0].dir + c[0].dx, moved = (c, d) => (d ? c.map((it) => ({ ...it, pose: slid(it.pose, d * it.dir, it.build) })) : c);
  const dB = a.family === 'fig' ? hipX(a.at(endA)) - hipX(b.at(0)) : 0, dA2 = a.family === 'fig' ? hipX(b.at(endB)) + dB - hipX(a.at(0)) : 0;
  const castA = (t, d = 0) => moved(a.at(pass(a, t, endA, nA)), d), castB = (t) => moved(b.at(pass(b, t, endB, nB)), dB);
  let at;
  if (a.family === 'fig') {
    const n = Math.min(a.at(0).length, b.at(0).length);
    const tracks = Array.from({ length: n }, (_, i) => [{ pose: (s) => castA(s)[i].pose, at: 0 }, { pose: (s) => castB(s - tB)[i].pose, at: tB, blend: bl, windup: o.windup ? { secs: 0.15, kind: o.windup } : undefined, settle: o.settle || undefined }, ...(back ? [{ pose: (s) => castA(s - tA2, dA2)[i].pose, at: tA2, blend: bl }] : [])]);
    at = (t) => { const ca = t < tB ? castA(t) : castA(t - tA2, dA2), cb = castB(t - tB); return tracks.map((tr, i) => ({ ...(t < tB ? ca[i] : back && t >= tA2 ? ca[i] : cb[i]), pose: trackPose(tr, t, GF), build: a.at(0)[i].build ?? b.at(0)[i].build })); }; // (one body all through: A's)
  } else if (a.family === 'pair') {
    const go = (A, B, t0, t) => { const u = packStepped(clamp((t - t0) / Math.max(0.01, bl), 0, 1), bl); if (u >= 1) return B; if (A.single) { const two = (X) => ({ ...X, j: [X.j[0], X.j[0]], dir: [X.dir[0], X.dir[0]], fig: [X.fig[0], X.fig[0]] }), T = bridgedPair(two(A), two(B), u, 7, [0]); return { single: true, j: [T.j[0]], dir: [T.dir[0]], fig: [T.fig[0]], turn: [T.turn[0]], wig: B.wig, wigFrom: [A.wig || [null], u] }; }
      const T = bridgedPair(A, B, u, 7); return { ...T, wig: B.wig, wigFrom: [A.wig || [null, null], u], front: B.front, wrap: B.wrap }; }; // (the idles eased one into the other with the bodies)
    const pa = (t) => castA(t)[0].P, pb = (t) => castB(t)[0].P;
    at = (t) => [pairItem(t < tB ? pa(t) : back && t >= tA2 ? go(pb(t - tB), pa(t - tA2), tA2, t) : go(pa(tB), pb(t - tB), tB, t))];
  } else if (a.family === 'hoop') {
    const go = (A, B, t0, t) => { const w = ease((t - t0) / Math.max(0.01, bl)); if (w >= 1) return B; return { ...B, m: { pose: hoopMix(A.m.pose, B.m.pose, w), up: A.m.up + (B.m.up - A.m.up) * w, ball: (w < 0.5 ? A : B).m.ball } }; };
    at = (t) => [t < tB ? castA(t)[0] : back && t >= tA2 ? go(castB(t - tB)[0], castA(t - tA2)[0], tA2, t) : go(castA(tB)[0], castB(t - tB)[0], tB, t)];
  } else if (a.family === 'mini') {
    at = (t) => { if (t < tB) return castA(t); const m = castB(t - tB)[0].m, pm = castA(tB)[0].m; if (back && t >= tA2) { const m2 = castA(t - tA2)[0].m; return [{ m: { ...m2, prev: m.key, ps: m.s } }]; } return [{ m: { ...m, prev: pm.key, ps: pm.s ?? tB } }]; };
  } else at = (t) => (t < tB || (back && t >= tA2) ? castA(t) : castB(t - tB)); // (steed: the gait changes at a frame; the phase carries on)
  const idAt = (t) => (t < tB ? `A ${a.idAt(wrap(t, a.secs))}` : t < tB + bl ? `blend ${Math.round(((t - tB) / Math.max(0.01, bl)) * 100)}% → B ${b.idAt(wrap(t - tB, b.secs))}` : back && t >= tA2 ? (t < tA2 + bl ? `blend back ${Math.round(((t - tA2) / bl) * 100)}% → A` : `A ${a.idAt(wrap(t - tA2, a.secs))}`) : `B ${b.idAt(wrap(t - tB, b.secs))}`);
  return { total, segs, at, idAt, blend: bl, frames: Math.round(total * FPS), family: a.family };
}
// a figure's pose slid along the ground by dx pose units, its own rig pose with it (and each side of a mix)
function slid(p, dx, build = 'globall') {
  if (!p || !dx) return p; const B = BUILDS[build] || BUILDS.globall, legS = B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2;
  const q = p.map(([x, y]) => [x + dx, y]); for (const k of ['free', 'pitch', 'touch']) if (p[k] !== undefined) q[k] = p[k];
  if (p.hold) q.hold = p.hold.map((h) => (h == null ? h : h + dx));
  if (p.rig) { const R = p.rig; q.rig = { ...R, root: { ...R.root, x: (R.root?.x ?? 0) + dx * legS }, downs: R.downs ? Object.fromEntries(Object.entries(R.downs).map(([k, h]) => [k, Array.isArray(h) ? [h[0] + dx * legS, ...h.slice(1)] : h])) : R.downs }; }
  if (p.pair) q.pair = [slid(p.pair[0], dx, build), slid(p.pair[1], dx, build), p.pair[2]];
  return q;
}
// what an animation can be run into: the same family, and for the figures the same number of people
export function canBlend(a, b) {
  if (!a || !b || a === b || a.family !== b.family) return false;
  if (a.family === 'steed') return a.group === b.group; // (the same beast, another gait)
  if (a.family === 'fig') return (a.figures ?? 1) === (b.figures ?? 1); // (one man into one, a pair into a pair)
  if (a.family === 'pair') return !!a.at(0)[0].P.single === !!b.at(0)[0].P.single;
  return true;
}

// a frame of an animation drawn on its own picture (for the viewer, the filmstrip and the tests)
export function frameOf(e, t, view = {}, scr = screen(SCR_W, SCR_H)) {
  scr.fill(E); scr.rect(0, GROUND_Y + 1, scr.w, SCR_H - GROUND_Y - 1, M);
  const cast = e.at(t), st = drawCast(scr, e, cast, t, view);
  if (view.ground !== false && e.family !== 'steed') { const step = Math.max(6, Math.round((st.z || 3) * 4)), off = Math.round(st.shift || 0); for (let x = wrap(off, step); x < scr.w; x += step) scr.rect(x, GROUND_Y + 2, 1, 2, S); }
  return scr;
}
