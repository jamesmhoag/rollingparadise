// The athlete: the body the team sports are played by on the Sports Book's TV (Globall, Kickball, DribbleHoops). The same eleven
// joints as the pix.js figure pose it, but the pose is only what the body is asked to do: it is put on a skeleton in
// three dimensions, with bones that keep their length and joints that bend as an athlete's do, and that skeleton is
// clothed in muscle and drawn from any side.
//
// rig(): a pose (eleven points, side on or square on) → a skeleton. Hands and feet are where the pose asks; the elbows
// and knees are solved for (two bones of fixed length to a target), so a limb never stretches or shrinks between
// poses, a knee only folds backward and never past straight, and a leg that the pose draws short is a leg bent toward
// or away from us. The shoulders turn against the hips with the swing of the arms and legs, as a runner's do.
// athlete(): the skeleton drawn. Every part is a run of spheres along a bone (the bone, then each muscle laid on it:
// glutes, quads and hamstrings, calves, deltoids, biceps and triceps, forearms; the trunk a slab from the hips in to the
// waist and out to the chest and shoulders), each sphere depth-tested, so the body covers itself as a body does from
// wherever it is seen. It is lit from above and the left in the six tones (a tone of shade under every form, a sheen on
// black), the limbs on the far side a tone down, a line of shadow where one part passes in front of another, and a
// black outline round the whole: the look of every figure on the TV (docs/SPORTS-TV.md, TV-11).
import { K, shadeOf, sheenOf, HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF, glyphOf } from './pix.js';
import { vsub as sub, vdot as dot, vcross as cross, vlen as len, vnorm as norm, clamp } from '../util.js';
import { idleTask } from './spare.js';

// ---------- the builds ----------
// A build, in the pose's own units (a figure about 23 tall): the bones, the widths, and how full each muscle is.
// Globall's: the legs carry it (full quads, hamstrings, glutes and calves; neither chunky nor thin), a lean trunk and
// arms. Kickball's: a ball player's, more in the shoulders, chest and arms, the legs strong but less so.
export const BUILDS = {
  globall: { thigh: 5.7, shin: 5.5, ankle: 0.9, foot: 2.6, torso: 6.4, neck: 2.3, upper: 3.4, fore: 3.1, hand: 0.9, hipW: 1.2, shW: 2.3,
    glute: 1.4, quad: 1.2, ham: 1.08, vast: 1.02, thighR: 1.28, kneeR: 0.86, calf: 0.98, shinR: 0.72, ankleR: 0.5, waistW: 0.98, waistR: 1.06, chestW: 1.58, chestR: 1.3, delt: 1.0, bicep: 0.7, tricep: 0.66, upperR: 0.68, elbowR: 0.56, foreR: 0.64, wristR: 0.46, handR: 0.66, neckR: 0.66 },
  kickball: { shorts: 0.94, sock: 0.03, thigh: 5.5, shin: 5.4, ankle: 0.9, foot: 2.6, torso: 6.6, neck: 2.3, upper: 3.5, fore: 3.2, hand: 0.9, hipW: 1.2, shW: 2.5,
    glute: 1.34, quad: 1.1, ham: 0.98, vast: 0.94, thighR: 1.2, kneeR: 0.84, calf: 0.88, shinR: 0.7, ankleR: 0.5, waistW: 1.04, waistR: 1.12, chestW: 1.74, chestR: 1.4, delt: 1.14, bicep: 0.82, tricep: 0.78, upperR: 0.76, elbowR: 0.6, foreR: 0.72, wristR: 0.5, handR: 0.7, neckR: 0.7 },
  // DribbleHoops': a basketball player's, long in the arm and the leg, lean, big hands (and drawn by each player's height)
  hoops: { thigh: 6.1, shin: 6, ankle: 0.9, foot: 2.7, torso: 6.2, neck: 2.3, upper: 3.8, fore: 3.5, hand: 1, hipW: 1.2, shW: 2.4,
    glute: 1.22, quad: 1.06, ham: 0.96, vast: 0.9, thighR: 1.16, kneeR: 0.84, calf: 0.87, shinR: 0.68, ankleR: 0.5, waistW: 0.97, waistR: 1.04, chestW: 1.62, chestR: 1.31, delt: 1.08, bicep: 0.74, tricep: 0.7, upperR: 0.69, elbowR: 0.57, foreR: 0.65, wristR: 0.47, handR: 0.72, neckR: 0.67 },
  // Grid Iron's (docs/GRIDIRON.md GT-4): a footballer padded up, the shoulder pads standing out broad under the jersey,
  // a big chest, strong legs
  gridiron: { thigh: 5.6, shin: 5.4, ankle: 0.9, foot: 2.7, torso: 6.5, neck: 2.2, upper: 3.5, fore: 3.2, hand: 0.95, hipW: 1.3, shW: 2.9,
    glute: 1.5, quad: 1.3, ham: 1.12, vast: 1.06, thighR: 1.36, kneeR: 0.9, calf: 1.0, shinR: 0.74, ankleR: 0.52, waistW: 1.12, waistR: 1.18, chestW: 2.0, chestR: 1.55, delt: 1.5, bicep: 0.82, tricep: 0.78, upperR: 0.78, elbowR: 0.6, foreR: 0.72, wristR: 0.5, handR: 0.7, neckR: 0.8 },
  // Prize Packing's: a wrestler's. Its poses are taken as drawn (legS, armS 1: every grip lands where it was put), so it
  // is short in the leg and long in the back; long arms and a shoulder that goes with a reach (reach), because the holds
  // were drawn reaching; stood, its legs are never quite straight: a crouch. A thick neck, heavy shoulders, arms and thighs
  packing: { thigh: 4.7, shin: 4.6, ankle: 0.7, foot: 2.3, torso: 7, neck: 2.7, upper: 4.0, fore: 3.7, hand: 0.6, hipW: 1.25, shW: 2.45, low: 0, snap: false, legS: 1, armS: 1, reach: 1,
    glute: 1.45, quad: 1.25, ham: 1.1, vast: 1.05, thighR: 1.35, kneeR: 0.9, calf: 0.95, shinR: 0.76, ankleR: 0.52, waistW: 1.15, waistR: 1.22, chestW: 1.8, chestR: 1.5, delt: 1.2, bicep: 0.9, tricep: 0.85, upperR: 0.8, elbowR: 0.62, foreR: 0.74, wristR: 0.5, handR: 0.7, neckR: 0.88 },
};
export const HEIGHT = 23; // (about how tall a build stands, in units)

// ---------- vectors ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mixv = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
// the part of a across b (a with what runs along b taken out), as a unit; `or` if nothing is left
export const across = (a, b, or) => { const p = sub(a, mul(b, dot(a, b))); return len(p) < 1e-4 ? or : norm(p); };

// Two bones to a target. The middle joint goes out toward `pole`; the reach is held between the limb at full stretch
// (never past straight) and folded as far as the joint goes (minAng: the least angle between the two bones). → [the
// middle joint, the end as reached]
export function twoBone(root, target, l1, l2, pole, minAng) {
  let v = sub(target, root), d = len(v); if (d < 1e-5) { v = [0, -1, 0]; d = 1; }
  const u = mul(v, 1 / d), reach = clamp(d, Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(minAng)), (l1 + l2) * 0.997);
  const a = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const out = across(pole, u, across([0, 0, 1], u, [1, 0, 0]));
  return [add(add(root, mul(u, a)), mul(out, h)), add(root, mul(u, reach))];
}

// An arm of build B on side s, from the shoulder at root to a hand at want, the elbow out toward pole: the two bones,
// the hand beyond the wrist, and which way the elbow folds (front: the way the chest faces)
export function armOf(B, s, root, want, pole, front) {
  const [elbow, wrist] = twoBone(root, want, B.upper, B.fore, pole, ELBOW_FOLD), fa = norm(sub(wrist, elbow));
  return { s, root, elbow, wrist, hand: add(wrist, mul(fa, B.hand * 0.75)), flex: across(sub(mixv(root, wrist, 0.5), elbow), norm(sub(elbow, root)), front) };
}

// ---------- the rig ----------
// What the poses were drawn to: a spine 7 long, a leg about 9.2, an arm about 7.
const SRC = { spine: 7, leg: 9.2, arm: 7 };
const KNEE_FOLD = 0.5, ELBOW_FOLD = 0.42; // (the least angle a knee and an elbow close to, radians: a heel to the thigh, a hand to the shoulder)
// pose: eleven [x, y] (y down, feet at 0), facing right if side on. plane: 'side' (the pose is seen from the side), or
// 'front' / 'back' (drawn square to us: its x runs across the body). → the skeleton, in the body's own space: x the
// way it faces, y up, z to its right; the ground at y 0.
export function rig(pose, plane = 'side', B = BUILDS.globall) {
  const p = pose.map(([x, y]) => [x, -y]), side = plane === 'side', fwd = [1, 0, 0];
  const lift = side ? (dx, dy) => [dx, dy, 0] : plane === 'front' ? (dx, dy) => [0, dy, -dx] : (dx, dy) => [0, dy, dx];
  const legS = B.legS ?? (B.thigh + B.shin + B.ankle) / SRC.leg, armS = B.armS ?? (B.upper + B.fore + B.hand * 0.5) / SRC.arm;
  // the pelvis: as high as the pose has it, for these legs (a body sat or knelt is nearer the ground than its size says)
  const hipY = p[HIP][1], pelvis = lift(p[HIP][0] * legS, Math.max(B.glute + 0.2, hipY * legS - clamp((6 - hipY) / 3, 0, 1) * (B.low ?? 1.4)));
  // the spine: the way the pose leans; drawn short square on, it is leaning toward us
  const sv = [p[NECK][0] - p[HIP][0], p[NECK][1] - p[HIP][1]], sl = Math.hypot(sv[0], sv[1]) || 1, lean = side ? 0 : Math.sqrt(Math.max(0, 1 - Math.min(1, sl / (SRC.spine * 0.93)) ** 2));
  const spine = norm(add(mul(lift(sv[0] / sl, sv[1] / sl), Math.sqrt(1 - lean * lean)), mul(fwd, lean))), torso = B.torso * (side ? clamp(sl / SRC.spine, 0.82, 1) : 1);
  const chest = add(pelvis, mul(spine, torso));
  const hv = [p[HEAD][0] - p[NECK][0], p[HEAD][1] - p[NECK][1]], hl = Math.hypot(hv[0], hv[1]) || 1;
  const head = add(chest, mul(norm(add(lift(hv[0] / hl, hv[1] / hl), mul(fwd, lean * 0.6))), B.neck));
  // the turn of the shoulders and the hips: the arm that swings forward brings its shoulder with it, the leg its hip
  const turnC = side ? clamp((p[HF][0] - p[HB][0]) / 9, -1, 1) * 0.42 : 0, turnP = side ? clamp((p[FF][0] - p[FB][0]) / 10, -1, 1) * 0.24 : 0;
  const latOf = (a) => across([Math.sin(a), 0, Math.cos(a)], spine, [0, 0, 1]), latP = latOf(turnP), latC = latOf(turnC), front = norm(cross(spine, latC));
  // which side of the body each limb is on: side on, the near one is the right; square on, by where the pose puts it
  const sides = (a, b, root) => { if (side) return [-1, 1]; const s = plane === 'front' ? -1 : 1, sa = Math.sign(p[a][0] - p[root][0]) * s, sb = Math.sign(p[b][0] - p[root][0]) * s; return sa && sb && sa !== sb ? [sa, sb] : sa && !sb ? [sa, -sa] : sb && !sa ? [-sb, sb] : [-s, s]; };
  // the legs: each foot where the pose puts it, under its own hip; the knee solved for, always on the front of the leg
  const legSide = sides(FB, FF, HIP), legs = [[KB, FB], [KF, FF]].map(([k, f], n) => {
    const s = legSide[n], root = add(pelvis, mul(latP, s * B.hipW));
    const sole = add(add([pelvis[0], 0, pelvis[2]], lift((p[f][0] - p[HIP][0]) * legS, p[f][1] * legS)), side ? mul(latP, s * B.hipW * 1.05) : [0, 0, s * 0.25]);
    // (a pose may say how a foot on the ground is pitched, pose.pitch [far, near] (radians, the heel up; ui/runcycle.js):
    // up on the ball of the foot pushing off, the ankle raised over it, the toe on the grass; or landing on the heel, toe
    // up. Then it is on the ground however high its ankle is: not in the air)
    const pt = pose.pitch ? pose.pitch[n] : null, air = pt != null ? 0 : clamp((sole[1] - 1.2) / 3, 0, 1), want = add(sole, [0, B.ankle * (1 - air), 0]);
    // (the front of the leg: a quarter turn from the way the leg runs, so a knee points forward standing, up sat down)
    const lv = [p[f][0] - p[HIP][0], p[f][1] - p[HIP][1]], ll = Math.hypot(lv[0], lv[1]) || 1, ahead = side ? lift(-lv[1] / ll, lv[0] / ll) : fwd;
    const hint = lift(p[k][0] - (p[HIP][0] + p[f][0]) / 2, p[k][1] - (p[HIP][1] + p[f][1]) / 2);
    let pole = add(len(hint) > 0.5 ? norm(hint) : ahead, mul(latP, s * 0.12)); if (dot(pole, ahead) < 0.15) pole = add(ahead, mul(latP, s * 0.12));
    if (!side) pole = add(pole, mul(fwd, 1.2)); // (square on, a bent knee comes toward us as well as out)
    const [knee, ankle] = twoBone(root, want, B.thigh, B.shin, pole, KNEE_FOLD), shin = norm(sub(ankle, knee));
    // the foot: flat and pointing ahead on the ground; off it, or with the shin laid down, pointed along the shin
    const flat = norm([front[0], 0, front[2]]), along = clamp(Math.max(air, 1 - Math.abs(shin[1]) * 1.6), 0, 1);
    const toe = pt != null ? norm(add(mul(flat, Math.cos(pt)), [0, -Math.sin(pt), 0])) : norm(add(mul(norm(add(mul(shin, 0.75), mul(front, 0.65))), along), mul(flat, 1 - along)));
    return { s, root, knee, ankle, toe, fore: across(sub(knee, mixv(root, ankle, 0.5)), norm(sub(knee, root)), ahead), air };
  });
  // the arms: each hand where the pose puts it, by its own shoulder (the two together when the pose brings them
  // together, as round a ball); the elbow solved for, out and back where the pose does not say
  const base = sub(chest, mul(spine, 0.35)), together = side && Math.hypot(p[HF][0] - p[HB][0], p[HF][1] - p[HB][1]) <= 1.6 && (p[HF][1] > p[HIP][1] + 1.5 || Math.abs(p[HF][0] - p[NECK][0]) > 2.4);
  const armSide = sides(HB, HF, NECK), arms = [[EB, HB], [EF, HF]].map(([e, hd], n) => {
    const s = armSide[n], socket = add(base, mul(latC, s * B.shW));
    const want = add(add(base, lift((p[hd][0] - p[NECK][0]) * armS, (p[hd][1] - p[NECK][1]) * armS)), side ? mul(latC, s * B.shW * (together ? 0.22 : 0.95)) : [0, 0, 0]);
    const hint = lift(p[e][0] - (p[NECK][0] + p[hd][0]) / 2, p[e][1] - (p[NECK][1] + p[hd][1]) / 2);
    const pole = len(hint) > 0.4 ? add(norm(hint), mul(latC, s * 0.4)) : add(add(mul(spine, -0.6), mul(front, -0.6)), mul(latC, s * 0.5));
    // (a long reach takes the shoulder with it, a little)
    const far = sub(want, socket), root = add(socket, mul(norm(far), clamp(len(far) - (B.upper + B.fore) * 0.97, 0, B.reach ?? 0.6)));
    return armOf(B, s, root, want, pole, front);
  });
  const sk = { B, pelvis, chest, head, spine, latP, latC, front, legs, arms, base };
  // stood, knelt or sat on the ground in the pose: the lowest of the body is put on it
  // (not a pose that puts itself on the ground, pose.free: a run's, both feet off it between steps, or a planted foot
  // up on its toes; set down by its lowest point it would hop and its feet would skate)
  if (B.snap !== false && !pose.free && Math.min(...p.map((q) => q[1])) < 1.2) {
    let low = pelvis[1] - B.glute - 0.3;
    for (const g of legs) low = Math.min(low, g.knee[1] - B.kneeR, g.ankle[1] - B.ankle, g.ankle[1] + g.toe[1] * B.foot * 0.8 - 0.45);
    const up = [0, -low, 0], lifted = (o) => { for (const k of Object.keys(o)) if (Array.isArray(o[k]) && o[k].length === 3 && !['spine', 'latP', 'latC', 'front', 'toe', 'fore', 'flex'].includes(k)) o[k] = add(o[k], up); };
    lifted(sk); legs.forEach(lifted); arms.forEach(lifted);
  }
  return sk;
}

// ---------- the drawing ----------
// A layer the size of the picture: for every pixel the depth of what is nearest there, its tone, how the light falls
// on it (a band: lit, plain, in shade) and which part of the body it is.
const EMPTY = 255, FLAT = 64, HEADP = 1, TORSO = 2;
let LW = 0, LH = 0, DEP, TON, BND, PRT, bx0, by0, bx1, by1, ONLY = null, PB = 0, FAR = [], ZG = 2.6, SOFT = null, HARD = null; // (PB: the figure's part numbers start here, when several share a layer; FAR: the far parts of all of them) // (ONLY: the parts to draw, when only some are wanted)
function layer(w, h) { FAR = []; if (LW !== w || LH !== h) { LW = w; LH = h; DEP = new Float32Array(w * h); TON = new Uint8Array(w * h).fill(EMPTY); BND = new Int8Array(w * h); PRT = new Uint8Array(w * h); } bx0 = w; by0 = h; bx1 = -1; by1 = -1; }
const LX = -0.42, LY = -0.74, LZ = 0.52; // (the light: from above and the left, a little toward us)
// one sphere: centre and radius in pixels, depth toward us. tone: a tone, or (nx, ny, nz) → a tone (a kit's pattern)
function ball(cx, cy, cd, r, tone, part) {
  const rr = Math.max(r, 0.62), r2 = rr * rr, x0 = Math.max(0, Math.floor(cx - rr)), x1 = Math.min(LW - 1, Math.ceil(cx + rr)), y0 = Math.max(0, Math.floor(cy - rr)), y1 = Math.min(LH - 1, Math.ceil(cy + rr)), fn = typeof tone === 'function';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = r2 - dx * dx - dy * dy; if (q < 0) continue;
    const hgt = Math.sqrt(q), d = cd + hgt, i = y * LW + x; if (ONLY && !ONLY.has(part)) continue; if (TON[i] !== EMPTY && d <= DEP[i]) continue;
    const nx = dx / rr, ny = dy / rr, nz = hgt / rr, lam = nx * LX + ny * LY + nz * LZ;
    DEP[i] = d; TON[i] = fn ? tone(nx, ny, nz) : tone; PRT[i] = part + PB; BND[i] = rr < 1.25 ? 0 : lam > 0.6 ? 1 : lam < 0.04 ? -1 : 0;
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
}

// (a word's outlines cut into bands across, each band the edges that reach into it, so a point asks only the edges at
// its own height whether they wind round it, not every edge of every letter: the same answer, a pixel at a time)
const BANDS = 48, BANDED = new WeakMap();
function bandsOf(W) {
  let E = BANDED.get(W); if (E) return E;
  const step = Math.max(1e-6, (W.b[3] - W.b[1]) / BANDS), at = Array.from({ length: BANDS }, () => []);
  for (const p of W.polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j];
    const lo = Math.max(0, Math.floor((Math.min(yi, yj) - W.b[1]) / step) - 1), hi = Math.min(BANDS - 1, Math.floor((Math.max(yi, yj) - W.b[1]) / step) + 1);
    for (let q = lo; q <= hi; q++) at[q].push(xi, yi, xj, yj); }
  E = { step, at }; BANDED.set(W, E); return E;
}
// GT-4c the shirt's print as a function of where on the shirt a pixel is: (across, down, facing: + the front) → its
// tone, or null for the shirt's own. P: { num, kin, tone, mark }; len0: the trunk's length (the measure of it all). The
// old figure and the sport rig (body.js) both print with it.
// A player's print baked onto his own shirt: the printer's answer laid out once on a grid over the shirt (across and down
// it in the trunk's lengths, back and front), so drawing him reads his texture rather than working out, a pixel at a
// time, what his shirt says and where. Every print scales with the trunk's length, so one texture serves him at every
// size and in every pose. Baked in the TV's spare time (bakePrint, spare.js) a few rows a slice; until it is done the
// print is worked out as it always was. 96 texels to the trunk's length: under a pixel even in the closest shot.
const TEX_RES = 96, TEX_U = 0.8, TEX_V0 = -0.15, TEX_V1 = 1.1, TEX_NU = Math.ceil(2 * TEX_U * TEX_RES) + 1, TEX_NV = Math.ceil((TEX_V1 - TEX_V0) * TEX_RES) + 1, NONE = 255;
const TEXTURES = new WeakMap(), JOBS = new WeakMap(), BAKING = new WeakSet();
// bake P's texture: now (ms Infinity) or a slice at a time (ms: this slice's budget) → done
export function bakePrint(P, ms = Infinity) {
  if (TEXTURES.has(P)) return true;
  let job = JOBS.get(P); if (!job) JOBS.set(P, (job = { row: 0, px: new Uint8Array(TEX_NU * TEX_NV * 2), ev: printerOf(P, 1) }));
  const t0 = Date.now();
  while (job.row < TEX_NV) { const v = TEX_V0 + job.row / TEX_RES, base = job.row * TEX_NU;
    for (let i = 0; i < TEX_NU; i++) { const u = -TEX_U + i / TEX_RES, b = job.ev(u, v, -1), f = job.ev(u, v, 1); job.px[base + i] = b ?? NONE; job.px[TEX_NU * TEX_NV + base + i] = f ?? NONE; }
    job.row++; if (Date.now() - t0 > ms) return false; }
  TEXTURES.set(P, job.px); JOBS.delete(P); return true;
}
// a print to be drawn soon: its texture made in the spare time ahead
export const bakeSoon = (P) => { if (P && !TEXTURES.has(P) && !BAKING.has(P)) { BAKING.add(P); idleTask(P, (ms) => bakePrint(P, ms), true); } };
export function printer(P, len0) {
  const tex = TEXTURES.get(P);
  if (tex) { const k = TEX_RES / len0, back = 0, front = TEX_NU * TEX_NV;
    return (u, v, facing) => { if (facing >= -0.15 && facing <= 0.15) return null; const i = Math.round(u * k + TEX_U * TEX_RES), j = Math.round(v * k - TEX_V0 * TEX_RES); if (i < 0 || j < 0 || i >= TEX_NU || j >= TEX_NV) return null; const c = tex[(facing < 0 ? back : front) + j * TEX_NU + i]; return c === NONE ? null : c; }; }
  bakeSoon(P); return printerOf(P, len0);
}
function printerOf(P, len0) {
  const word = (str, u, v, x0, y0, h) => { const px = h / 5, w = (str.length * 4 - 1) * px, a = (u - x0 + w / 2) / px, b = (v - y0) / px; if (a < 0 || b < 0 || b >= 5 || a >= str.length * 4 - 1) return false; const c = Math.floor(a), ch = str[Math.floor(c / 4)], bit = c % 4; return bit !== 3 && ((+glyphOf(ch)[Math.floor(b)]) >> (2 - bit)) & 1; };
  // (in the team's own face where the shirt has it (P.kinShape, P.numShape: outlines with capitals 1 high, centred),
  // else the TV's 3 × 5 letters; a point is in a word if the outlines wind round it)
  const inWord = (W, u, v, cy, h, wMax) => { const k = Math.min(h, wMax / Math.max(0.01, W.b[2] - W.b[0])), x = u / k, y = (v - cy) / k; if (x < W.b[0] || x > W.b[2] || y < W.b[1] || y > W.b[3]) return false;
    const E = bandsOf(W), band = E.at[Math.min(BANDS - 1, Math.max(0, Math.floor((y - W.b[1]) / E.step)))];
    let w = 0; for (let n = 0; n < band.length; n += 4) { const xi = band[n], yi = band[n + 1], xj = band[n + 2], yj = band[n + 3]; if ((yi <= y) !== (yj <= y)) { const xc = xi + ((y - yi) * (xj - xi)) / (yj - yi); if (xc > x) w += yj > yi ? 1 : -1; } } return w !== 0; };
  // GT-4d where it all goes is the club's kit's (P.layout: kits.js PRINT_DEFAULTS): the name across the back (his kind,
  // or the club's name) at its height and size, arched if asked; the number under it; on the front the number and the
  // mark where the kit puts them; each outlined in the side's accent if asked
  const Lo = { nameAt: 0.13, nameSize: 0.18, nameArc: 0, name: 'kin', back: 'num', backAt: 0.5, backSize: 0.36, front: 'chest', frontAt: 0.38, frontSize: 0.28, mark: 'left', markAt: 0.7, markSize: 0.16, ...(P.layout || {}) };
  const nameW = Lo.name === 'nick' ? P.nickShape : Lo.name === 'kin' ? P.kinShape : null, nameS = Lo.name === 'nick' ? P.nick : Lo.name === 'kin' ? P.kin : null;
  // (a word at its centre-line cy and height h: the face's outlines where the shirt has them, else the 3 × 5 letters)
  const has = (which, u, v, cy, h) => { const W = which === 'name' ? nameW : P.numShape, str = which === 'name' ? nameS : P.num;
    if (W) return inWord(W, u, v, cy, h, len0 * 0.7); return str != null && str !== '' && word(String(str), u, v, 0, cy - h * 0.5, h * (which === 'name' ? 0.7 : 0.95)); };
  const ink = (which, u, v, cy, h) => (has(which, u, v, cy, h) ? P.tone : Lo.outline && P.edge != null && has(which, u, v, cy, h * 1.22) ? P.edge : null);
  const arch = (u) => Lo.nameArc * len0 * 0.14 * (1 - Math.min(1, (u / (len0 * 0.42)) ** 2)); // (how much higher the name is in the middle)
  const side = (at) => (at === 'left' ? -1 : at === 'right' ? 1 : 0) * len0 * 0.2;
  return (u, v, facing) => {
    if (facing < -0.15) { if (Lo.name !== 'none') { const t = ink('name', u, v, len0 * Lo.nameAt - arch(u), len0 * Lo.nameSize); if (t != null) return t; } if (Lo.back !== 'none') { const t = ink('num', u, v, len0 * Lo.backAt, len0 * Lo.backSize); if (t != null) return t; } } // (the name up high across the shoulders as a nameplate; the number bold under it, clear of the hem)
    else if (facing > 0.15) { const uf = -u, mc = -side(Lo.mark), ms = len0 * Lo.markSize; /* (seen from the front the shirt's across runs the other way) */
      if (P.mark && Lo.mark !== 'none' && Math.abs(uf + mc) < ms / 2 && v > len0 * Lo.markAt - ms / 2 && v < len0 * Lo.markAt + ms / 2) { const t = P.mark((uf + mc) / ms + 0.5, (v - len0 * Lo.markAt + ms / 2) / ms); if (t != null) return t; }
      if (Lo.front !== 'none') { const t = ink('num', uf - side(Lo.front), v, len0 * Lo.frontAt, len0 * Lo.frontSize * (Lo.front === 'chest' ? 1 : 0.6)); if (t != null) return t; } }
    return null; };
}
// GT-4d a kit's pattern: is this place on the shirt (across u, down v from the collar, in the trunk's lengths len0;
// facing: + the front) in the accent? scale: how big its repeat; width: how broad its bands
export function patternAt(pat, u, v, len0, facing, scale = 1, width = 1) {
  const m = (a, n) => ((a % n) + n) % n;
  switch (pat) {
    case 'stripes': return m(u + 20, 2.1 * scale) < 1.05 * scale * width;
    case 'pinstripes': return m(u + 20, 1.3 * scale) < 0.24 * width;
    case 'hoops': return m(v, 2.4 * scale) < 1.2 * scale * width;
    case 'halves': return u < 0;
    case 'sash': return Math.abs(u - (v - len0 * 0.45) * 0.75 * Math.sign(facing || 1)) < 0.95 * scale * width;
    case 'chevron': { const d = v - Math.abs(u) * 0.75 - len0 * 0.18 * scale; return d > 0 && d < 0.9 * scale * width; }
    case 'yoke': return v < len0 * 0.24 * scale * width;
    case 'panels': return Math.abs(u) > len0 * (0.44 - 0.1 * (width - 1)) / scale;
    case 'band': return v > len0 * 0.3 * scale && v < len0 * (0.3 * scale + 0.16 * width);
    default: return false;
  }
}
// look: { skin, sleeve, suit, thigh, legs, shoes, bare: a singlet } (pix.js figure's); o: { x, y: where the pose's own (0, 0) is on the
// picture (the ground under it); z: pixels a unit; dir: 1, or −1 mirrored; plane: how the pose was drawn (rig);
// yaw: how the body is turned to us (0 side on facing right, a quarter turn to face us, minus that to turn its back;
// by default as the pose was drawn), pitch: how far above it we look down from; build; head: (the head, neck and hip
// on the picture) → the head's pixels [dx, dy, tone] about the head joint (an animal's, in profile), or
// head3: a head built of spheres (heads3d.js), turned with the body; pat, accent: the kit's pattern on the shirt;
// headTurn: the head turned on the neck (radians); only: the parts to draw and no others (by their numbers: the arms
// 20, 21 far and 24, 25 near; the legs 10–12 and 14–16; 1 the head, 2 the trunk). → where the joints came out on the picture.
export function athlete(scr, pose, look, o = {}) {
  const B = o.build || BUILDS.globall, sk = o.sk || rig(pose, o.plane || 'side', B), z = o.z ?? 2.6, dir = o.dir ?? 1;
  const yaw = o.yaw ?? (o.plane === 'front' ? Math.PI / 2 : o.plane === 'back' ? -Math.PI / 2 : 0), ph = o.pitch || 0;
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(ph), sp = Math.sin(ph), ax = o.x ?? 80, ay = (o.y ?? 100) + 1;
  // a point of the body on the picture: [x, y, depth toward us], and a direction likewise
  const turn = (v) => { const d = v[0] * sy_ + v[2] * cy_; return [dir * (v[0] * cy_ - v[2] * sy_), -(v[1] * cp - d * sp), d * cp + v[1] * sp]; };
  const dz = (o.near || 0) * z, pr = (v) => { const t = turn(v); return [ax + t[0] * z, ay + t[1] * z, t[2] * z + dz]; }; // (near: the whole figure that much nearer us, in units)
  // where the old figure's joints are, for whoever hangs something on them (a ball in the hands, spray off a knee)
  const out = []; out[HEAD] = pr(sk.head); out[NECK] = pr(sk.chest); out[HIP] = pr(sk.pelvis);
  [[EB, HB], [EF, HF]].forEach(([e, hd], n) => { out[e] = pr(sk.arms[n].elbow); out[hd] = pr(sk.arms[n].hand); });
  [[KB, FB], [KF, FF]].forEach(([k, f], n) => { out[k] = pr(sk.legs[n].knee); out[f] = pr(sk.legs[n].ankle); });
  const joints = out.map((q) => [Math.round(q[0]), Math.round(q[1])]);
  if (o.dry) return joints; // (only where the joints come out)
  if (!o.join || LW !== scr.w || LH !== scr.h) layer(scr.w, scr.h); ONLY = o.only ? new Set(o.only) : null; PB = o.join ? 32 : 0; // (join: drawn into the layer the last figure held, as one with it: AN-31)
  const dot3 = (v, n) => v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  const { sph, run } = strokes(pr, z);
  // a muscle on a bone a → b: from t0 to t1 along it, pushed out to one side (off), swelling to r in its belly
  const muscle = (a, b, t0, t1, off, d0, d1, r0, r1, tone, part) => run(add(mixv(a, b, t0), mul(off, d0)), add(mixv(a, b, t1), mul(off, d1)), r0, r1, tone, part);
  const skin = look.skin, shorts = look.thigh ?? look.suit, socks = look.legs, boots = look.shoes ?? K, sleeve = look.sleeve ?? skin, depth0 = pr(mixv(sk.pelvis, sk.chest, 0.6))[2];
  const far = []; // (parts on the far side of the body from us: a tone down, flat)
  // ----- the legs -----
  sk.legs.forEach((g, n) => {
    const up = 10 + n * 4, lo = up + 1, bt = up + 2, th = norm(sub(g.knee, g.root)), sh = norm(sub(g.ankle, g.knee)), aft = mul(g.fore, -1);
    if (pr(g.root)[2] - depth0 < -0.5 * z && Math.abs(cy_) > 0.3) far[up] = far[lo] = far[bt] = true;
    const cuff = mixv(g.root, g.knee, 0.56);
    sph(add(add(g.root, mul(aft, 0.55)), mul(th, 0.2)), B.glute, shorts, up); // (the buttock)
    run(g.root, cuff, B.thighR * 1.06, B.thighR * 0.95, shorts, up); run(cuff, g.knee, B.thighR * 0.9, B.kneeR, skin, up);
    muscle(g.root, g.knee, 0.1, 0.5, g.fore, 0.3, 0.38, B.quad * 0.92, B.quad, shorts, up); muscle(g.root, g.knee, 0.52, 0.86, g.fore, 0.34, 0.14, B.quad * 0.94, B.kneeR * 0.92, skin, up); // (the quad, down to over the knee)
    muscle(g.root, g.knee, 0.12, 0.52, aft, 0.3, 0.3, B.ham, B.ham * 0.94, shorts, up); muscle(g.root, g.knee, 0.54, 0.84, aft, 0.26, 0.12, B.ham * 0.9, B.kneeR * 0.85, skin, up); // (the hamstring)
    const outer = norm(cross(th, g.fore)), out = mul(outer, dot(outer, sk.latP) * g.s < 0 ? -1 : 1);
    muscle(g.root, g.knee, 0.14, 0.5, out, 0.3, 0.36, B.vast * 0.95, B.vast, shorts, up); muscle(g.root, g.knee, 0.52, 0.82, out, 0.32, 0.12, B.vast * 0.92, B.kneeR * 0.85, skin, up); // (the outer sweep of the thigh)
    if (B.shorts) run(g.root, mixv(g.root, g.knee, B.shorts), B.thighR * 1.14 + B.quad * 0.2, B.thighR * 1.06 + B.quad * 0.2, shorts, up); // (long shorts: cloth hanging off the thigh, down toward the knee)
    const sfore = across(g.fore, sh, g.fore), saft = mul(sfore, -1), sockAt = B.sock ?? 0.12, top = mixv(g.knee, g.ankle, sockAt), calf = sockAt > 0.4 ? skin : socks;
    run(g.knee, top, B.kneeR, sockAt > 0.4 ? B.ankleR * 1.15 : B.shinR, skin, lo); run(top, g.ankle, sockAt > 0.4 ? B.ankleR * 1.25 : B.shinR, B.ankleR, socks, lo);
    muscle(g.knee, g.ankle, 0.1, 0.34, saft, 0.2, 0.34, B.calf * 0.8, B.calf, calf, lo); muscle(g.knee, g.ankle, 0.34, 0.68, saft, 0.34, 0.1, B.calf, B.ankleR * 1.05, calf, lo); // (the calf: high, and in to the ankle)
    for (const w of [1, -0.8]) muscle(g.knee, g.ankle, 0.12, 0.36, mul(out, w), 0.16, 0.26, B.calf * 0.72, B.calf * 0.8, calf, lo); // (… its two heads, either side)
    // the boot: from the heel behind the ankle to the toe
    const heel = add(add(g.ankle, mul(g.toe, -0.55)), [0, -B.ankle * 0.45 * (1 - g.air), 0]);
    run(heel, add(heel, mul(g.toe, B.foot * 0.55)), 0.56, 0.6, boots, bt); run(add(heel, mul(g.toe, B.foot * 0.55)), add(heel, mul(g.toe, B.foot)), 0.6, 0.42, boots, bt);
  });
  // ----- the trunk: rows of spheres across it, from the hips in to the waist and out to the chest and the shoulders -----
  const rows = [[0, B.hipW * 0.95, B.thighR * 1.02, -0.1, 0], [0.16, B.hipW * 0.92, B.waistR * 1.04, -0.05, 0], [0.36, B.waistW, B.waistR, 0, 0.5], [0.62, B.chestW * 0.94, B.chestR * 0.97, 0.12, 1], [0.8, B.chestW, B.chestR, 0.2, 1], [0.95, B.shW * 0.82, B.chestR * 0.72, 0.02, 1]];
  const U = turn(sk.latC), V = turn(mul(sk.spine, -1)), Wd = turn(sk.front), len0 = len(sub(sk.chest, sk.pelvis));
  const kit = o.pat && o.pat !== 'plain' && o.accent != null ? o.pat : null;
  // GT-4c the shirt's print (o.print: { num, kin, tone, mark }): on the back the three letters of his kind across the
  // shoulders as a nameplate and his number big under them, in the middle of the back; on the front the number on the chest and the club's mark under it at his left (the head
  // hides the collar).
  // In the shirt's own (across, down) measure, so it turns and bends with him; the letters the TV's own 3 × 5 font.
  const pr0 = o.print && (o.print.num != null || o.print.kin), printAt = pr0 ? printer(o.print, len0) : null;
  const rowAt = (f) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= f) i++; const a = rows[i], b = rows[i + 1], t = clamp((f - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => v + (b[k] - v) * t); };
  const steps = Math.max(4, Math.ceil(len0 * z * 0.9));
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * 0.95, [, hw, r, push, tw] = rowAt(f), c = add(mixv(sk.pelvis, sk.chest, f), mul(sk.front, push)), lat = norm(mixv(sk.latP, sk.latC, tw)), n = Math.max(2, Math.ceil(hw * 2 * z * 0.8));
    const cloth = f < 0.2 ? shorts : look.suit, v0 = (1 - f) * len0;
    for (let k = 0; k <= n; k++) {
      const u0 = (k / n * 2 - 1) * hw, q = pr(add(c, mul(lat, u0)));
      // (the kit's pattern, by where on the shirt this pixel is: across it, down it)
      const strap = look.bare && f > 0.64 && !(Math.abs(u0) > hw * 0.34 && Math.abs(u0) < hw * 0.78) && (f > 0.74 || Math.abs(u0) >= hw * 0.78); // (a singlet: the shoulders and the top of the chest bare, a strap over each)
      const tone = strap ? skin : (kit || pr0) && cloth === look.suit ? (nx, ny, nz) => { const nn = [nx, ny, nz], u = u0 + r * dot3(U, nn), v = v0 + r * dot3(V, nn);
        if (pr0) { const p = printAt(u, v, dot3(Wd, nn)); if (p != null) return p; }
        return kit && patternAt(kit, u, v, len0, dot3(Wd, nn), o.print?.scale, o.print?.width) ? o.accent : cloth; } : cloth;
      ball(q[0], q[1], q[2], r * z, tone, TORSO);
    }
  }
  run(sk.chest, mixv(sk.chest, sk.head, 0.55), B.neckR * 1.1, B.neckR, o.neck ?? skin, TORSO); // (the neck)
  // ----- the arms -----
  sk.arms.forEach((g, n) => {
    const up = 20 + n * 4, lo = up + 1, ua = norm(sub(g.elbow, g.root)), back = mul(g.flex, -1);
    if (pr(g.root)[2] - depth0 < -0.9 * z && Math.abs(cy_) > 0.3) far[up] = far[lo] = true;
    const cuff = mixv(g.root, g.elbow, 0.6);
    sph(add(g.root, mul(ua, 0.25)), B.delt, sleeve, up); // (the deltoid, capping the shoulder)
    run(g.root, cuff, B.upperR * 1.05, B.upperR, sleeve, up); run(cuff, g.elbow, B.upperR * 0.95, B.elbowR, skin, up);
    muscle(g.root, g.elbow, 0.25, 0.58, g.flex, 0.16, 0.2, B.bicep * 0.9, B.bicep, sleeve, up); muscle(g.root, g.elbow, 0.6, 0.85, g.flex, 0.18, 0.08, B.bicep * 0.92, B.elbowR, skin, up); // (the bicep)
    muscle(g.root, g.elbow, 0.2, 0.58, back, 0.16, 0.2, B.tricep, B.tricep * 0.95, sleeve, up); muscle(g.root, g.elbow, 0.6, 0.88, back, 0.18, 0.06, B.tricep * 0.88, B.elbowR, skin, up); // (the tricep)
    run(g.elbow, mixv(g.elbow, g.wrist, 0.3), B.elbowR, B.foreR, skin, lo); run(mixv(g.elbow, g.wrist, 0.3), g.wrist, B.foreR, B.wristR, skin, lo); // (the forearm, full below the elbow)
    sph(g.hand, B.handR, look.glove ?? skin, lo);
  });
  // ----- the head -----
  const hp = out[HEAD];
  if (o.head3) o.head3({ sk, turn, pr, z, ball, part: HEADP, yaw, dir });
  else if (ONLY && !ONLY.has(HEADP)) { /* (not wanted) */ }
  else if (o.head) { const hx = Math.round(hp[0]), hy = Math.round(hp[1]); for (const [dx, dy, c] of o.head(joints)) { const x = hx + dx, y = hy + dy; if (x < 0 || y < 0 || x >= LW || y >= LH) continue; const i = y * LW + x; if (TON[i] !== EMPTY && DEP[i] > hp[2] + 1.2 * z) continue; DEP[i] = hp[2] + 1.2 * z; TON[i] = c; PRT[i] = HEADP + PB; BND[i] = c === K ? 0 : -2; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
  else sph(sk.head, 1.5, skin, HEADP);
  far.forEach((v, k) => { if (v) FAR[k + PB] = true; }); PB = 0;
  if (o.hold) { ONLY = null; return joints; } // (held: another figure is drawn into the same layer before it goes onto the picture)
  ZG = z;
  paint(scr);
  return joints;
}
// The layer onto the picture: the light, the line of shadow where one part crosses another, the outline (shared with
// body.js, which draws into the same layer)
export function paint(scr) {
  if (bx1 >= bx0) {
    const gap = 0.75 * ZG;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * LW + x; let c = TON[i]; if (c === EMPTY) continue;
      const part = PRT[i], band = BND[i];
      if (FAR[part]) c = shadeOf(c) | FLAT;
      else if (band === -2) { if (y === LH - 1 || TON[i + LW] === EMPTY) c = shadeOf(c); } // (a drawn head: shade along its under edge only)
      else {
        // (the part in front, up and to the left, throws a line of shadow here)
        let cast = false; for (const off of [-LW - 1, -1, -LW]) { const t = i + off; if (t >= 0 && x > 0 && TON[t] !== EMPTY && PRT[t] !== part && DEP[t] - DEP[i] > (HARD && HARD(PRT[t], part) ? gap * 0.15 : gap) && !(PRT[t] % 32 === HEADP && part % 32 === TORSO) && !(SOFT && SOFT(PRT[t], part))) { cast = true; break; } }
        c = cast || band < 0 ? shadeOf(c) : band > 0 ? sheenOf(c) : c;
        // (black on black: the edge of the nearer part catches the light instead)
        if (c === K) for (const off of [LW + 1, 1, LW]) { const t = i + off; if (t < LW * LH && TON[t] !== EMPTY && PRT[t] !== part && DEP[i] - DEP[t] > gap && (TON[t] & 7) === K) { c = sheenOf(K); break; } }
      }
      scr.px[i] = c & 7;
    }
    for (let y = Math.max(0, by0 - 1); y <= Math.min(LH - 1, by1 + 1); y++) for (let x = Math.max(0, bx0 - 1); x <= Math.min(LW - 1, bx1 + 1); x++) {
      const i = y * LW + x; if (TON[i] !== EMPTY) continue;
      if ((x > 0 && TON[i - 1] !== EMPTY) || (x < LW - 1 && TON[i + 1] !== EMPTY) || (y > 0 && TON[i - LW] !== EMPTY) || (y < LH - 1 && TON[i + LW] !== EMPTY)) scr.px[i] = K;
    }
    for (let y = by0; y <= by1; y++) TON.fill(EMPTY, y * LW + bx0, y * LW + bx1 + 1);
  }
  ONLY = null; SOFT = null; HARD = null;
}
// (for body.js: a fresh layer the size of the picture, a sphere into it, the far parts marked, the scale for the shadow
// line's gap, which pairs of parts meet without a line of shadow between them, soft(a, b), and which always show one
// where the first is in front of the second at all, hard(front, back): a limb across the body, however close to it)
// a sphere at a body-space point, and a run of spheres from a to b with the radius going from ra to rb, through a
// projection pr (body space to the picture's x, y and depth) at z pixels a unit (shared with the sport rig, body.js)
export function strokes(pr, z, den = 1.3) {
  return { sph: (c, r, tone, part) => { const q = pr(c); ball(q[0], q[1], q[2], r * z, tone, part); },
    run: (a, b, ra, rb, tone, part) => { const p = pr(a), q = pr(b), n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * den)); for (let i = 0; i <= n; i++) { const t = i / n; ball(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, (ra + (rb - ra) * t) * z, tone, part); } } };
}
export const draw3 = { paint: (scr) => paint(scr), layer: (w, h) => layer(w, h), ball: (...a) => ball(...a), far: (k) => { FAR[k] = true; }, scale: (z) => { ZG = z; }, soft: (f) => { SOFT = f; }, hard: (f) => { HARD = f; } };
// joints placed on the picture (pix.js place(): z pixels a unit, facing dir, about (ax, gy)) → the pose they are of
export const unplace = (J, ax, gy, dir, z) => J.map(([x, y]) => [((x - ax) * dir) / z, (y - gy) / z]);
