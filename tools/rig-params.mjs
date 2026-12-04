// The sport rig's parameters for review (docs/RIG.md): the joints, their parents, what each turns about, their ranges
// and rest; the bones and their lengths by build; the flesh. Written from js/ui/body.js itself, so the sheet is the rig.
//   node tools/rig-params.mjs > docs/RIG.md
import { SHARE, FULL, HANDS, LIMITS, REST, BODIES, bodyOf, fk, pose, H } from '../js/ui/body.js';
import { HEADS3, roundVolume, roundHeight } from '../js/ui/heads3d.js';
import { roundSize, HEAD_SIZE } from '../js/ui/channels/packing.js';

const M_UNIT = 1.8 / H; // (a 23-unit body 1.8 m tall: a unit about 7.8 cm)
const cm = (u) => `${(u * M_UNIT * 100).toFixed(1)}`;
const rng = (r) => `${r[0]} … ${r[1]}`;
const out = [];
const p = (...l) => out.push(...l);
// the articulating joints: name in the code, parent, the anatomy, the order its turns are applied in, and what each is
const JOINTS = [
  ['root', '—', 'the pelvis in the world (where the body is)', 'yaw · roll · tilt', { yaw: 'turned about the vertical (to its left +)', roll: 'dropped to one side (the left hip down, the right up +)', tilt: 'tipped forward (anterior tilt +)', 'x, y, z': 'where it stands; y set by the feet on the ground unless given' }],
  ['lumbar', 'root', 'the lower back, L5 to T12', 'twist · side · flex', { flex: 'bent forward +', side: 'bent to the right +', twist: 'the front turned to the left +' }],
  ['chest', 'lumbar', 'the thoracic spine, T12 to the sternal notch', 'twist · side · flex', null],
  ['neck', 'chest', 'the cervical spine, the notch to the skull', 'twist · side · flex', null],
  ['head', 'neck', 'the head on the atlas (nodding, tipping, turning)', 'twist · side · flex', null],
  ['clavL/R', 'chest', 'the collarbone and shoulder girdle (shrug, reach)', 'elev · prot', { elev: 'raised (shrugged) +', prot: 'brought forward (protracted) +' }],
  ['shoulderL/R', 'clav', 'the glenohumeral joint', 'flex · abd · rot', { flex: 'raised forward +, back −', abd: 'raised out to the side +', rot: 'turned in (internal) +' }],
  ['elbowL/R', 'shoulder', 'the elbow, a hinge', 'flex', { flex: 'bent +' }],
  ['foreL/R', 'elbow', 'the forearm turning (radius over ulna)', 'pron', { pron: 'palm turned down (pronated) +, up −' }],
  ['wristL/R', 'fore', 'the wrist', 'flex · dev', { flex: 'bent to the palm +', dev: 'tipped to the little finger (ulnar) +' }],
  ['handL/R', 'wrist', 'the fingers and thumb, by shape', 'a named shape', { shape: Object.keys(HANDS).join(', ') }],
  ['hipL/R', 'root', 'the hip joint (ball and socket)', 'flex · abd · rot', { flex: 'thigh forward +, back −', abd: 'out to the side +', rot: 'turned in (internal) +' }],
  ['kneeL/R', 'hip', 'the knee, a hinge', 'flex', { flex: 'bent +' }],
  ['ankleL/R', 'knee', 'the ankle and subtalar joint', 'flex · inv', { flex: 'toe up (dorsiflexed) +, pointed −', inv: 'sole turned in (inverted) +' }],
  ['toeL/R', 'ankle', 'the toes at the ball of the foot', 'up', { up: 'bent up +' }],
];
p('# The sport rig: joints, bones and parameters', '', '*Written from `js/ui/body.js` by `node tools/rig-params.mjs`, so it is always the rig as built.*', '');
p('## Space and units', '',
  '- **Axes:** body space, with x the way the body faces, y up and z to its right. The ground is at y = 0.',
  '- **Angles:** degrees. Zero is the joint straight and neutral (stood upright, arms at the sides, thumbs forward); the rest stance is a pose made of these angles, not a zero. Positive means the direction named in each row below. Each sign was checked by turning the joint and seeing which way the bones moved.',
  `- **Units:** a body is ${H} units tall, the same as the TV's figures. At 1.8 m, a unit is about ${(M_UNIT * 100).toFixed(1)} cm. The centimetre columns below assume that height (Hoops is ${BODIES.hoops.height} units, about ${(BODIES.hoops.height * M_UNIT).toFixed(2)} m).`,
  '- **Turns:** each joint turns in its parent\'s frame, applying its turns in the order listed (for example hip: flex, then abd, then rot). The left side mirrors the right, so the same numbers give the same motion on either side.', '');
p('## Joints', '', '| Joint | Parent | What it is | Turns (in order) | Each turn | Range (°) | Rest (°) |', '| --- | --- | --- | --- | --- | --- | --- |');
for (const [name, parent, what, order, axes] of JOINTS) {
  const base = name.replace('L/R', ''), lim = LIMITS[base], rest = REST[base] || REST[base === 'root' ? 'root' : base];
  const ax = axes || JOINTS[1][4];
  const keys = Object.keys(ax);
  keys.forEach((k, i) => p(`| ${i ? '' : `**${name}**`} | ${i ? '' : parent} | ${i ? '' : what} | ${i ? '' : order} | ${k}: ${ax[k]} | ${lim?.[k] ? rng(lim[k]) : base === 'root' ? 'free' : base === 'hand' ? '—' : ''} | ${base === 'hand' ? REST.hand : rest?.[k] ?? (k === 'x, y, z' ? '0, ground, 0' : '')} |`));
}
p('', 'The spine and the look can be posed as a whole:',
  '- `spine: { flex, side, twist }` is shared out between the lower back and the chest as a real back bends: 55% of a forward bend in the lower back, half of a side bend, and a quarter of a twist (most turning happens in the chest).',
  '- `look: { flex, side, twist }` is split evenly between the neck and the head.', '');
p('Each hand shape gives each finger\'s bend at its knuckle and its middle joint (radians; index, middle, ring, little), how far the fingers fan apart, and the thumb\'s swing across the palm. Close up (5 px a unit and more) the four fingers are drawn apart; smaller, as two pairs.', '');
p('| Shape | Knuckles | Middle joints | Fan | Thumb |', '| --- | --- | --- | --- | --- |'); for (const [k, v] of Object.entries(HANDS)) p(`| ${k} | ${v.k.join(', ')} | ${v.m.join(', ')} | ${v.fan} | ${v.thumb} |`);
p('', '## Landmarks (points on the bones, not joints that turn)', '',
  '| Point | Where |', '| --- | --- |',
  '| pelvis | the root: the middle between the hip joints |', '| l5 | the base of the lower back, a little above and behind the hips |', '| t12 | the top of the lower back, the base of the chest |',
  '| notch | the sternal notch: the neck\'s root, where the collarbones meet |', '| skull | the base of the skull, the top of the neck: where an animal head is set |', '| head, crown | the middle and the top of the (placeholder) head |',
  '| heel, ball, toe (L/R) | the heel, the ball of the foot (where the toes bend), the toe tip |', '| knuckles (L/R) | the end of the palm, where the fingers bend |', '');
// bones
const builds = Object.keys(BODIES), Ls = builds.map((b) => bodyOf(b).L), sk = fk(pose(), bodyOf('globall'));
p('## Bones and their lengths', '', `Lengths are shares of the body's height, from the standard segment tables (Winter, after Dempster and Drillis & Contini). Each build multiplies them (Hoops: longer limbs). Shown in units, with cm for the Globall body at 1.8 m.`, '');
p(`| Bone | From → to | Share of height | ${builds.join(' | ')} | cm (Globall) |`, `| --- | --- | --- | ${builds.map(() => '---').join(' | ')} | --- |`);
const FROM = { thigh: 'hip → knee', shin: 'knee → ankle', ankle: 'ankle joint → sole', heel: 'ankle → heel (back)', ball: 'ankle → ball (forward)', toes: 'ball → toe tip', hipHalf: 'pelvis → each hip joint (sideways)', lumbar: 'l5 → t12', chest: 't12 → notch', neck: 'notch → skull', head: 'skull → crown (×0.82)', clav: 'notch → shoulder point', upper: 'shoulder → elbow', fore: 'elbow → wrist', palm: 'wrist → knuckles', fingers: 'knuckles → fingertips' };
for (const k of Object.keys(SHARE)) p(`| ${k} | ${FROM[k] ?? ''} | ${SHARE[k]} | ${Ls.map((L) => L[k].toFixed(2)).join(' | ')} | ${cm(Ls[0][k])} |`);
p('', `The shoulder joint sits 0.85 units under the end of the collarbone (inside the deltoid). At rest the Globall body has its hip joints ${(sk.joints.hipR[1] / H).toFixed(2)} of the height up, its shoulders ${(sk.joints.shoulderR[1] / H).toFixed(2)}, and its crown ${(sk.joints.crown[1] / H).toFixed(2)}.`, '');
p('## Flesh: widths and muscles, by build', '', 'All in units, as radii (half-widths) unless marked across. The trunk\'s W values are half its breadth side to side; its R values are its depth front to back. Each build overrides only what differs from the base.', '');
const ROLE = { glute: 'glutes', quad: 'quads (rectus femoris)', vast: 'vastus lateralis and medialis', ham: 'hamstrings', add: 'adductors', thighR: 'thigh core', kneeR: 'knee', calf: 'calf (gastrocnemius heads)', sol: 'soleus', shinR: 'shin core', ankleR: 'ankle', footR: 'foot/boot', hipW: 'hips (across, half)', waistW: 'waist (across, half)', waistR: 'waist (depth)', ribW: 'ribs (across, half)', ribR: 'ribs (depth)', chestW: 'chest (across, half)', chestR: 'chest (depth)', pec: 'pecs', lat: 'lats', trap: 'traps', abs: 'abs', delt: 'deltoid', bicep: 'biceps', tricep: 'triceps', upperR: 'upper arm core', elbowR: 'elbow', foreR: 'forearm', wristR: 'wrist', palmR: 'palm', fingerR: 'fingers', neckR: 'neck', headR: 'placeholder head' };
const Fs = builds.map((b) => bodyOf(b).F);
p(`| Part | What | ${builds.join(' | ')} |`, `| --- | --- | ${builds.map(() => '---').join(' | ')} |`);
for (const k of Object.keys(FULL)) p(`| ${k} | ${ROLE[k] ?? ''} | ${Fs.map((F, i) => (BODIES[builds[i]].full[k] != null ? `**${F[k]}**` : `${F[k]}`)).join(' | ')} |`);
p('', 'Bold marks a build\'s own value.', '');
p('## Squash and stretch', '', '`pose.stretch[bone]` scales a bone\'s length (lumbar, chest, neck, clav, thighL/R, shinL/R, upperL/R, foreL/R). The flesh on it thins by 1/√k, so the bone reads as keeping its volume.', '');
p('## Heads', '', 'The twelve animals\' heads (`js/ui/heads3d.js`: owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly) are set on the skull point. Their axes are the head joint\'s own, so they nod, tip and turn with `neck` and `head`.', '',
  `Every head holds the same volume: ${HEAD_SIZE.volume} cubic units, counting what its parts fill above the top of the neck (so an emu\'s or an asp\'s neck and an olm\'s nub count as neck, not head). A long, flat head and a tall, round one read as one size. The side-on drawings are scaled to stand as tall as their head in the round. The sheet: \`node tools/rig-sheet.mjs out.png heads\`.`, '');
p('| Head | Volume at size 1 | Size | Height in the round (units) |', '| --- | --- | --- | --- |');
for (const a of Object.keys(HEADS3)) p(`| ${a} | ${roundVolume(a).toFixed(1)} | ${roundSize(a).toFixed(2)} | ${(roundHeight(a) * roundSize(a)).toFixed(1)} |`);
p('');
p('## Simplifications, for review', '',
  '- **The spine is two pieces** (lower back and chest), plus the neck and head. There are no separate vertebrae: a bend is shared between the two pieces.',
  '- **No separate shoulder blade.** The collarbone (`clav`) carries the whole shoulder girdle, raising and bringing it forward. Raising the arm above the shoulder does not yet lift the girdle by itself; it has to be posed. A real shoulder does this automatically: about 1° of shoulder-blade turn for every 2° of arm raise.',
  '- **The knee is a pure hinge,** with no turn of the shin. The elbow is a hinge plus the forearm\'s turn.',
  '- **The foot is one piece plus the toes,** bending at the ball. There is no midfoot.',
  '- **The fingers are shapes** (per-finger bends, fan and thumb), not posed joint by joint.',
  '- **The pelvis is rigid.** A hip drop is the root\'s roll.',
  '- **Ranges are per axis,** not coupled. In a real body, how far the hip flexes depends on the knee (the hamstrings stop a straight-legged kick sooner); the rig doesn\'t model that yet.',
  '- **The trunk\'s flesh** is rows of rounded sections along the two spine pieces, so the waist bends and twists between the ribs and the hips.', '');
console.log(out.join('\n'));
