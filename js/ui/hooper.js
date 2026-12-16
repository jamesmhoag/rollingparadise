// The hooper: DribbleHoops' own athlete (docs/DRIBBLEHOOPS.md, DB-23 to DB-28). A basketball player is not a
// footballer drawn taller, so the body, the rig and the moves here are basketball's own; what was already solved is
// reused: the two-bone limb and the drawing in muscle, light and outline (ui/athlete.js), the heads (ui/heads3d.js).
//
// bodyOf(): a player's own body from their own numbers (height, position, hops, speed, rebounding, hands): how long
// in the leg, how wide a wingspan, how heavy, where the muscle is, how big a head on it. Proportions are from the
// measurements players are drafted on (wingspan about 1.06 of height, the reach about 1.33 of it).
// rigOf(): a pose → a skeleton. A pose here is in three dimensions from the start (the old figure's was a drawing
// seen from the side): where the hips are, how the trunk leans, bends and twists, where each foot and each hand goes
// (forward, up, out to its own side), where each elbow points. So a defender's stance is wide across the body, a
// shooter's elbow is under the ball with the other hand on its side, and a dribbler turns a shoulder to their marker.
// Feet are measured in leg lengths and hands in arm lengths, so every body makes the same move at its own size.
// move(): a named move at a moment → the pose, how the ball is held in it, and how far off the floor. Moves are keyed
// poses blended smoothly, not two drawings swapped. The jump shot is keyed to the measured one: knees to about 105° in
// the dip, the elbow folded to about 60° under the ball, the arm let go at about 55° up, on the way up, not at the top.
import { twoBone, armOf, across, add, mul, mixv as mid3, BUILDS } from './athlete.js';
import { vsub as sub, vcross as cross, vnorm as norm, clamp } from '../util.js';
import { runPoseM, stepRate } from './runcycle.js';
import { HIP as RC_HIP, NECK as RC_NECK, HB as RC_HB, HF as RC_HF, FB as RC_FB, FF as RC_FF } from './pix.js';

export const TALL = 25; // (every body stands this many units; the picture is scaled by its height in feet)
const BALL_FT = 0.4, KNEE = 0.5;

// ---------- the body ----------
const frac = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const LEAN_BY = { PG: -0.55, SG: -0.35, SF: -0.05, PF: 0.55, C: 0.9 }; // (how heavy each position is built)
const cache = new Map();
// p: a player of content/hoopteams.js (or anyone with a name, a number, a height and a position: a coach, a referee) → their build (ui/athlete.js's fields, and: ft, unit: feet a unit, left: left
// handed, headSize, jump: how high they get, feet)
export function bodyOf(p, plain = false) {
  const key = `${p.name}|${p.num}|${p.ft}|${plain}`; if (cache.has(key)) return cache.get(key);
  const sd = p.num * 7 + p.name.length * 13 + p.name.charCodeAt(0), r = (n) => frac(sd + n) - 0.5, H = TALL, G = BUILDS.hoops;
  // weight: by position, by what they do (a rebounder is heavier, a quick one lighter), and their own
  const bulk = clamp((LEAN_BY[p.pos] ?? 0) * 0.55 + ((p.reb ?? 0.5) - (p.spd ?? 0.5)) * 0.7 + r(1) * 0.7, -1, 1.2);
  const girth = (1 + 0.15 * bulk) * (6.6 / p.ft) ** 0.3, legs = 0.9 + 0.3 * (p.hops ?? 0.5) + 0.1 * bulk, upper = 0.94 + 0.16 * bulk + 0.12 * (p.reb ?? 0.5) + r(2) * 0.1;
  // length: the taller, the more of it is leg; a wingspan of their own
  const hipY = H * (0.532 + 0.014 * (p.ft - 6.6) + r(3) * 0.016), span = H * (1.06 + ((p.reb ?? 0.5) - 0.5) * 0.03 + ((p.hands ?? 0.5) - 0.5) * 0.02 + r(4) * 0.05);
  const headSize = clamp(1.3 * (6.45 / p.ft), 1.08, 1.42), shW = H * (0.094 + 0.012 * bulk + r(5) * 0.008), arm = (span - 2 * shW) / 2;
  const handR = G.handR * (1 + 0.1 * (p.hands ?? 0.5)), ankle = 0.95, neck = 2.05 + r(6) * 0.2;
  const B = { ...G, thigh: (hipY - ankle) * 0.505, shin: (hipY - ankle) * 0.495, ankle, foot: 2.75, torso: H - hipY - neck - 1.72 * headSize, neck, upper: arm * 0.423, fore: arm * 0.332, hand: (arm * 0.245 - handR) / 0.75,
    hipW: H * 0.047 * (1 + 0.12 * bulk), shW, shorts: 0.72, sock: 0.7, reach: 0.7,
    glute: G.glute * girth * legs, quad: G.quad * girth * legs, ham: G.ham * girth * legs, vast: G.vast * girth * legs, thighR: G.thighR * girth * (0.9 + 0.1 * legs), kneeR: G.kneeR * (0.95 + 0.05 * girth), calf: G.calf * girth * legs, shinR: G.shinR * girth, ankleR: G.ankleR,
    waistW: G.waistW * girth * (1 + 0.1 * Math.max(0, bulk)), waistR: G.waistR * girth * (1 + 0.12 * Math.max(0, bulk)), chestW: G.chestW * girth * upper * 0.98, chestR: G.chestR * girth * (0.9 + 0.1 * upper), delt: G.delt * girth * upper, bicep: G.bicep * girth * upper, tricep: G.tricep * girth * upper,
    upperR: G.upperR * girth * upper, elbowR: G.elbowR * (0.94 + 0.06 * girth), foreR: G.foreR * girth * (0.9 + 0.1 * upper), wristR: G.wristR, handR, neckR: G.neckR * girth * (0.95 + 0.1 * upper),
    ft: p.ft, unit: p.ft / H, left: frac(sd + 9) < 0.14, headSize, bulk, jump: 1.85 + 1.25 * (p.hops ?? 0.5), ballR: (BALL_FT * H) / p.ft };
  if (plain) { B.shorts = 1; B.sock = 0.02; } // (someone in a suit or a referee's stripes: long trousers)
  B.shot = shotOf(r); // (VD-2 a jump shot of their own)
  cache.set(key, B); return B;
}
// how high off the floor they must be for a hand to be over the rim (a dunk), in feet
export const rimUp = (B) => Math.max(0.6, 10.55 - (B.ankle + B.thigh + B.shin + B.torso - 0.35 + (B.upper + B.fore) * 0.8) * B.unit);

// ---------- the pose ----------
// hip: [forward, height (1: stood straight), to the right]; lean: the trunk forward (radians), bend: to the right,
// twist: the shoulders turned to the right of the hips; turn: the whole body turned to its right of the way it is
// heading; nod, look: the head down, and turned to the right; fL, fR: each foot [forward, up, out to its own side] in
// leg lengths, from under the hip; hL, hR: each hand [forward, up, out to its own side] in arm lengths, from its
// shoulder, as the chest faces; eL, eR: where each elbow points, likewise; kn: knees out; toe: toes out
const BASE = { hip: [0, 0.975, 0], lean: 0.05, bend: 0, twist: 0, turn: 0, nod: 0, look: 0, fL: [0, 0, 0.03], fR: [0, 0, 0.03], hL: [0.1, -0.96, 0.06], hR: [0.1, -0.96, 0.06], eL: [-0.6, -0.5, 0.5], eR: [-0.6, -0.5, 0.5], kn: 0.1, toe: 0.12 };
const mk = (o) => ({ ...BASE, ...o });
const mixN = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
export const mix = (a, b, t) => { const o = {}; for (const k of Object.keys(BASE)) o[k] = mixN(a[k], b[k], t); return o; };
const ease = (t) => t * t * (3 - 2 * t);
// keyed poses [[when, pose, thru?] …] at u. A key marked thru is passed through at speed rather than stopped at: the
// stretch into it does not slow at its end, the one out of it does not start slow (a jump shot's rise from the dip to
// the release is one push, as the reference has it; easing into every key makes it hitch at each one)
const inOut = (t, from, to) => (from && to ? t : from ? 1 - (1 - t) * (1 - t) * (1 + t) : to ? t * t * (2 - t) : ease(t));
const keyed = (K, u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return mix(K[i - 1][1], K[i][1], inOut((u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), !!K[i - 1][2], !!K[i][2])); return K[K.length - 1][1]; };
const flip = (p) => ({ ...p, hip: [p.hip[0], p.hip[1], -p.hip[2]], bend: -p.bend, twist: -p.twist, turn: -p.turn, look: -p.look, fL: p.fR, fR: p.fL, hL: p.hR, hR: p.hL, eL: p.eR, eR: p.eL });

// pose → the skeleton ui/athlete.js draws (the body's own space: x the way it is heading, y up, z to its right)
export function rigOf(B, p) {
  const L = B.thigh + B.shin, A = B.upper + B.fore, right = (a) => [-Math.sin(a), 0, Math.cos(a)];
  const spine = norm([Math.sin(p.lean) * Math.cos(p.bend), Math.cos(p.lean) * Math.cos(p.bend), Math.sin(p.bend)]);
  const latP = right(p.twist * -0.25), latC = across(right(p.twist * 0.75), spine, [0, 0, 1]), front = norm(cross(spine, latC));
  const pelvis = [p.hip[0] * L, p.hip[1] * (L + B.ankle), p.hip[2] * L], chest = add(pelvis, mul(spine, B.torso));
  // (the head stays up over a trunk that leans)
  const head = add(chest, mul(norm(add(add(mul(spine, 0.55), [0, 0.45, 0]), mul(front, Math.sin(p.nod) * 0.6))), B.neck));
  const legs = [[-1, p.fL], [1, p.fR]].map(([s, f]) => {
    const root = add(pelvis, mul(latP, s * B.hipW)), air = clamp((f[1] * L) / 2.4, 0, 1);
    const want = [f[0] * L, f[1] * L + B.ankle * (1 - air * 0.6), s * (B.hipW + f[2] * L)];
    const [knee, ankle] = twoBone(root, want, B.thigh, B.shin, [1, 0.15, s * (0.12 + p.kn)], KNEE), shin = norm(sub(ankle, knee));
    const out = p.toe * s, flat = [Math.cos(out), 0, Math.sin(out)], toe = norm(add(mul(norm(add(mul(shin, 0.75), mul(flat, 0.65))), air), mul(flat, 1 - air)));
    return { s, root, knee, ankle, toe, fore: across(sub(knee, mid3(root, ankle, 0.5)), norm(sub(knee, root)), [1, 0, 0]), air };
  });
  const base = sub(chest, mul(spine, 0.35)), frame = (v, s) => add(add(mul(front, v[0]), mul(spine, v[1])), mul(latC, s * v[2]));
  const arms = [[-1, p.hL, p.eL], [1, p.hR, p.eR]].map(([s, h, e]) => {
    const socket = add(base, mul(latC, s * B.shW)), want = add(socket, mul(frame(h, s), A)); want[1] = Math.max(want[1], B.handR); const far = sub(want, socket), fl = Math.hypot(...far);
    return armOf(B, s, add(socket, mul(norm(far), clamp(fl - A * 0.97, 0, B.reach))), want, frame(e, s), front); // (a long reach takes the shoulder with it)
  });
  const sk = { B, pelvis, chest, head, spine, latP, latC, front, legs, arms, base, look: p.look, nod: p.nod };
  if (p.turn) { // the whole of it turned on the spot
    const c = Math.cos(p.turn), s = Math.sin(p.turn), rot = (v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c], all = (o) => { for (const k of Object.keys(o)) if (Array.isArray(o[k]) && o[k].length === 3 && typeof o[k][0] === 'number') o[k] = rot(o[k]); };
    all(sk); legs.forEach(all); arms.forEach(all);
  }
  return sk;
}

// ---------- the moves ----------
const READY = mk({ hip: [0, 0.93, 0], lean: 0.14, fL: [0.04, 0, 0.07], fR: [-0.04, 0, 0.07], hL: [0.38, -0.3, -0.04], hR: [0.38, -0.3, -0.04], eL: [-0.3, -0.7, 0.6], eR: [-0.3, -0.7, 0.6] });
const STAND = mk({ hip: [0, 0.996, 0], lean: 0.02, hL: [0.12, -0.93, 0.1], hR: [0.12, -0.93, 0.1] });
const KNEES = mk({ hip: [-0.06, 0.86, 0], lean: 0.5, fL: [0, 0, 0.12], fR: [0, 0, 0.12], hL: [0.25, -0.78, 0.02], hR: [0.25, -0.78, 0.02], nod: -0.3 }); // (hands on knees: a breather)
const CALL = mk({ ...READY, hR: [0.4, 0.42, 0.12], eR: [0.2, -0.6, 0.7] }); // (a hand up for the ball)
// the ball in both hands at the hip, knees bent, a foot ahead: it can still be passed or shot (the dribble is gone)
const TRIPLE = mk({ hip: [0, 0.84, 0], lean: 0.26, twist: 0.25, fR: [0.16, 0, 0.09], fL: [-0.12, 0, 0.1], hR: [0.14, -0.5, 0], hL: [0.34, -0.42, -0.42], eR: [-0.8, -0.2, 0.5], eL: [-0.2, -0.5, 0.8], kn: 0.2 });
// the dribble kept from a marker: side on, the near arm a bar, the ball bounced low on the far hand
const PROTECT = mk({ hip: [0, 0.8, 0], lean: 0.2, turn: 1.05, look: -0.9, fL: [0, 0, 0.24], fR: [0, 0, 0.24], hL: [0.2, -0.22, 0.55], eL: [0, -1, 0.3], hR: [0.12, -0.62, 0.3], eR: [-0.7, -0.2, 0.6], kn: 0.3, toe: 0.25 });
const DRIBBLE = mk({ hip: [0, 0.92, 0], lean: 0.14, fL: [0.1, 0, 0.06], fR: [-0.08, 0, 0.08], hL: [0.3, -0.45, 0.2], eL: [-0.4, -0.5, 0.7], hR: [0.3, -0.6, 0.22], eR: [-0.7, -0.2, 0.6] });
// (the crossover, from slow-motion reference: the hard step to the ball's side, the stance twice the shoulders and the hips
// right down, the trunk well forward, the head and shoulders selling it that way, the ball out wide at the knee; then
// snapped across low in front to the other hand, and the body pushed off the outside foot the other way)
const JUKE = mk({ hip: [0, 0.69, 0.12], lean: 0.38, bend: 0.22, fL: [0.18, 0, 0.12], fR: [-0.08, 0, 0.56], hL: [0.32, -0.38, 0.48], eL: [-0.3, -0.5, 0.8], hR: [0.24, -0.76, 0.48], eR: [-0.7, -0.2, 0.6], kn: 0.36 });
// the defender's stance: wide and low, a hand at the ball and a hand in the passing lane, the head up
// (the defensive stance, from reference: the feet well wider than the shoulders, the hips down and the chest up, one hand
// out low at the ball, the other out wide to the side)
const STANCE = mk({ hip: [0, 0.72, 0], lean: 0.16, fL: [0, 0, 0.42], fR: [0, 0, 0.42], hL: [0.3, -0.15, 0.85], hR: [0.62, -0.5, 0.2], eL: [-0.2, -0.9, 0.3], eR: [-0.2, -0.8, 0.5], kn: 0.55, toe: 0.3 });
// on the ball: broken down in front of the carrier, the arms spread as wide as they go, palms out
const GUARD = mk({ hip: [0, 0.72, 0], lean: 0.26, fL: [0.06, 0, 0.4], fR: [-0.06, 0, 0.4], hL: [0.3, -0.18, 0.86], hR: [0.3, -0.18, 0.86], eL: [-0.2, -0.9, 0.3], eR: [-0.2, -0.9, 0.3], kn: 0.5, toe: 0.3 });
// closing out on a shooter: short choppy steps, the weight back, a hand high and a hand low
const CLOSE = mk({ hip: [-0.05, 0.8, 0], lean: 0.1, fL: [-0.12, 0, 0.22], fR: [0.2, 0, 0.18], hR: [0.3, 0.86, 0.1], hL: [0.3, -0.3, 0.7], kn: 0.3, toe: 0.2 });
const REACH = mk({ hip: [0.12, 0.72, 0], lean: 0.5, fL: [-0.2, 0, 0.3], fR: [0.34, 0, 0.16], hL: [0.2, -0.3, 0.7], hR: [0.93, -0.3, -0.1], kn: 0.3, toe: 0.2 });
const HAND = mk({ hip: [0, 0.975, 0], lean: 0, fL: [0, 0, 0.06], fR: [0, 0, 0.06], hR: [0.14, 0.97, 0], hL: [0.3, -0.1, 0.5], eL: [-0.2, -0.8, 0.5] }); // (a hand up to a shot)
const WALL = mk({ hip: [0, 0.975, 0], lean: 0, fL: [0, 0, 0.08], fR: [0, 0, 0.08], hR: [0.06, 0.98, 0.02], hL: [0.06, 0.98, 0.02] }); // (straight up, both)
const SCREEN = mk({ hip: [0, 0.9, 0], lean: 0.08, fL: [0, 0, 0.22], fR: [0, 0, 0.22], hR: [0.3, -0.62, -0.34], hL: [0.3, -0.68, -0.3], eR: [0, -0.3, 1], eL: [0, -0.3, 1], kn: 0.2 });
const BOX = mk({ hip: [-0.1, 0.78, 0], lean: 0.3, fL: [0, 0, 0.32], fR: [0, 0, 0.32], hL: [-0.1, -0.15, 0.85], hR: [-0.1, -0.15, 0.85], eL: [-0.5, -0.5, 0.5], eR: [-0.5, -0.5, 0.5], kn: 0.4, toe: 0.3 }); // (the body on a rebounder, arms out and back)
const DOWN = mk({ hip: [-0.25, 0.2, 0], lean: -0.3, fL: [0.6, 0, 0.1], fR: [0.72, 0, 0.04], hL: [-0.35, -0.7, 0.35], hR: [-0.35, -0.7, 0.35], eL: [-1, 0, 0.3], eR: [-1, 0, 0.3] }); // (sat on the floor: a charge taken)
const STUMBLE = mk({ hip: [0.1, 0.84, 0], lean: 0.42, fL: [-0.3, 0, 0.08], fR: [0.3, 0, 0.14], hL: [0.6, -0.3, 0.4], hR: [0.7, -0.5, 0.2] });
const CHIN = mk({ hip: [0, 0.86, 0], lean: 0.15, fL: [0, 0, 0.26], fR: [0, 0, 0.26], hR: [0.3, 0.02, -0.2], hL: [0.3, 0.02, -0.5], eR: [0, 0, 1], eL: [0, 0, 1], kn: 0.3 }); // (a rebound brought down: the ball under the chin, elbows out)
// the jump shot, the right hand's: the catch, the dip, the lift, the set point, the release, the follow through, the landing
const J0 = mk({ hip: [0, 0.9, 0], lean: 0.15, fR: [0.06, 0, 0.08], fL: [-0.03, 0, 0.08], hR: [0.3, -0.42, -0.12], hL: [0.32, -0.42, -0.42], eR: [-0.5, -0.5, 0.6], eL: [-0.3, -0.5, 0.8] });
const J1 = mk({ ...J0, hip: [-0.03, 0.8, 0], lean: 0.2, hR: [0.28, -0.6, -0.1], hL: [0.3, -0.6, -0.42] });
const J2 = mk({ ...J0, hip: [0, 0.9, 0], lean: 0.1, hR: [0.4, 0.08, -0.12], eR: [0.8, -0.6, 0.2], hL: [0.42, 0.06, -0.5], eL: [0.3, -0.7, 0.7] });
const J3 = mk({ ...J0, hip: [0, 0.975, 0], lean: 0.03, hR: [0.3, 0.6, -0.1], eR: [1, -0.15, 0.15], hL: [0.38, 0.52, -0.52], eL: [0.4, -0.5, 0.8], nod: 0.15 });
const J4 = mk({ ...J3, hR: [0.5, 0.84, -0.06], hL: [0.3, 0.5, -0.45], fL: [-0.04, 0.02, 0.07], fR: [0.05, 0.02, 0.07] });
const J5 = mk({ ...J4, hR: [0.56, 0.78, -0.06], hL: [0.28, 0.38, -0.38], fL: [0.02, 0.02, 0.07], fR: [0.1, 0.02, 0.07] });
const J6 = mk({ ...J0, hip: [0, 0.88, 0], lean: 0.12, hR: [0.5, 0.5, -0.04], eR: [0.6, -0.6, 0.4], hL: [0.26, 0.02, -0.2] });
// (the reference: the follow-through is held, the wrist snapped down, until the feet are back on the floor (the jump
// lands at about 0.64 of the clip), and only then do the arms come down as the knees take the landing)
const SHOT = [[0, J0], [0.14, J1], [0.24, J2, 1], [0.3, J3, 1], [0.36, J4, 1], [0.46, J5], [0.62, J5], [0.72, J6], [0.9, READY]];
// VD-2 a shooter's own jump shot, from their seed (r: −0.5 … 0.5 each): how deep the dip, how high the set point (a
// shot from the forehead or from over the head), quick or deliberate up to it, the release arm's angle, the guide hand
// wide or tucked, the follow-through held long or dropped early, a little hitch at the top for some. The release itself
// stays where it is (RELEASE.shot), so the ball always leaves on time.
const nudge = (P, o) => mk({ ...P, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(P[k]) ? P[k].map((x, i) => x + (v[i] || 0)) : P[k] + v])) });
function shotOf(r) {
  const dip = r(11) * 0.08, set = r(12) * 0.16, quick = r(13) * 0.04, arm = r(14) * 0.14, guide = r(15) * 0.16, hold = r(16), hitch = r(17) > 0.3;
  const j1 = nudge(J1, { hip: [0, -dip, 0] }), j2 = nudge(J2, { hR: [0, set * 0.5, 0] }), j3 = nudge(J3, { hR: [0, set, 0], hL: [0, set * 0.8, guide] }), j4 = nudge(J4, { hR: [arm, set * 0.5, 0], hL: [0, 0, guide] }), j5 = nudge(J5, { hR: [arm * 1.2, 0, 0] });
  return [[0, J0], [0.14 - quick, j1], [0.24 - quick, j2, 1], [0.3, j3, hitch ? 0 : 1], ...(hitch ? [[0.325, j3]] : []), [0.36, j4, 1], [0.46, j5], [0.62 + hold * 0.08, j5], [0.72 + hold * 0.06, J6], [0.9, READY]];
}
// the layup: the gather off the last dribble, the plant, the knee driven up and the ball laid up off one hand
const L0 = mk({ hip: [0, 0.86, 0], lean: 0.24, fL: [0.34, 0, 0.03], fR: [-0.3, 0.14, 0.03], hR: [0.2, -0.4, 0], hL: [0.32, -0.36, -0.4], eR: [-0.8, -0.2, 0.5] });
const L1 = mk({ hip: [0, 0.975, 0], lean: 0.1, twist: -0.15, fL: [-0.1, 0.02, 0.03], fR: [0.32, 0.52, 0.02], // (the reference: the drive knee up to the waist, the thigh near level, as the ball goes up)
  hR: [0.36, 0.3, -0.1], eR: [0.7, -0.6, 0.3], hL: [0.42, 0.2, -0.4], eL: [0.2, -0.7, 0.7] });
// (the finish, from reference: stretched tall, the ball high in front of the forehead, the guide hand up on its side till
// the release; then that hand drops away out to the side to shield it, the shooting arm left up)
const L2 = mk({ ...L1, lean: 0.04, twist: -0.25, fL: [-0.14, 0.03, 0.03], fR: [0.26, 0.48, 0.02], hR: [0.3, 0.94, -0.05], hL: [0.34, 0.8, -0.18], eL: [0.2, -0.4, 0.8] });
const L2b = mk({ ...L2, hR: [0.34, 0.92, -0.05], hL: [0.42, 0.3, -0.4], eL: [-0.1, -0.7, 0.6] });
const L3 = mk({ ...L2b, fR: [0.12, 0.12, 0.03], hR: [0.36, 0.86, -0.05] });
const LAND = mk({ hip: [0, 0.84, 0], lean: 0.2, fL: [-0.1, 0, 0.1], fR: [0.12, 0, 0.1], hL: [0.3, -0.4, 0.2], hR: [0.3, -0.4, 0.2] });
const LAYUP = [[0.3, L0], [0.42, L1], [0.56, L2], [0.64, L2b], [0.74, L3], [0.92, LAND]];
// the dunk: up off the gather, the ball cocked back in one hand, thrown down through the rim, a moment on it
const D1 = mk({ hip: [0, 0.975, 0], lean: -0.08, fL: [-0.3, 0.2, 0.05], fR: [0.26, 0.46, 0.05], // (the take-off: the drive knee up in front, the other leg trailing; tucked after, D2)
  hR: [0.02, 0.92, -0.04], eR: [0.3, 0.2, 0.5], hL: [0.36, 0.2, -0.3], eL: [0, -0.8, 0.6] });
const D2 = mk({ ...D1, lean: 0.12, hR: [0.56, 0.74, -0.04], fL: [-0.2, 0.2, 0.05], fR: [0.05, 0.22, 0.05], hL: [0.3, -0.2, 0.3] });
const D3 = mk({ ...D2, lean: -0.12, fL: [0.2, 0.08, 0.05], fR: [0.3, 0.12, 0.05] });
const DUNK = [[0.3, L0], [0.42, L1], [0.56, D1], [0.66, D2], [0.8, D3], [0.94, LAND]];
// AD-1 the dunks, not only the one: two hands from behind the head; the tomahawk (one hand cocked far back and whipped
// down); the power dunk off a juke (knees up, both hands, hung on the rim); the reverse (turned away in the air, thrown
// back over the head); the spin (a whole turn in the air, the ball at the chest); the long one, off one foot from out
// by the free-throw line in a stride; the alley-oop (both hands up to take it in the air, then thrown down)
const BOTH_UP = { hR: [-0.05, 0.95, -0.15], hL: [-0.05, 0.95, -0.15], eR: [0.3, 0.3, 0.6], eL: [0.3, 0.3, 0.6] }, BOTH_DOWN = { hR: [0.56, 0.74, -0.12], hL: [0.56, 0.74, -0.12] };
const TW1 = mk({ ...D1, ...BOTH_UP }), TW2 = mk({ ...D2, ...BOTH_DOWN }), TW3 = mk({ ...D3, hR: [0.5, 0.8, -0.12], hL: [0.5, 0.8, -0.12] });
const TO1 = mk({ ...D1, lean: -0.18, hR: [-0.45, 0.75, -0.05], eR: [0.2, 0.9, 0.3] }), TO2 = mk({ ...D2, lean: 0.2, hR: [0.62, 0.62, -0.04] });
const PW1 = mk({ ...D1, lean: 0.1, fL: [-0.1, 0.45, 0.22], fR: [0.12, 0.5, 0.22], hR: [0.3, 0, -0.3], hL: [0.3, 0, -0.3], kn: 0.5 }), PW2 = mk({ ...TW2, lean: 0.24, fL: [-0.05, 0.3, 0.2], fR: [0.1, 0.32, 0.2] }), PW3 = mk({ ...TW3, lean: -0.05, fL: [0.1, 0.05, 0.12], fR: [0.2, 0.06, 0.12] });
const RV1 = mk({ ...TW1, turn: Math.PI }), RV2 = mk({ ...TW1, turn: Math.PI, lean: -0.1, hR: [-0.5, 0.82, -0.1], hL: [-0.5, 0.82, -0.1] }), RVL = mk({ ...LAND, turn: Math.PI });
const SP1 = mk({ ...D1, turn: 0, hR: [0.3, 0, -0.3], hL: [0.3, 0, -0.3], fL: [-0.1, 0.3, 0.1], fR: [0.05, 0.34, 0.1] }), SP2 = mk({ ...SP1, turn: 2 * Math.PI }), SP3 = mk({ ...D2, turn: 2 * Math.PI }), SPL = mk({ ...LAND, turn: 2 * Math.PI });
const LG1 = mk({ ...L1, lean: 0.25, fL: [-0.42, 0.3, 0.05], fR: [0.36, 0.36, 0.05] });
const AL1 = mk({ ...D1, lean: -0.05, hR: [0.3, 0.98, -0.1], hL: [0.3, 0.98, -0.1], eR: [0.4, 0.2, 0.5], eL: [0.4, 0.2, 0.5] });
const DUNKS = {
  one: DUNK, two: [[0.3, L0], [0.42, L1], [0.56, TW1], [0.66, TW2], [0.8, TW3], [0.94, LAND]],
  tomahawk: [[0.3, L0], [0.42, L1], [0.56, TO1], [0.66, TO2], [0.8, D3], [0.94, LAND]],
  power: [[0.3, L0], [0.42, PW1], [0.58, PW1], [0.66, PW2], [0.84, PW3], [0.96, LAND]],
  reverse: [[0.3, L0], [0.42, L1], [0.58, RV1], [0.68, RV2], [0.82, RV2], [0.95, RVL]],
  spin: [[0.3, L0], [0.42, L1], [0.5, SP1], [0.64, SP2], [0.7, SP3], [0.82, mk({ ...D3, turn: 2 * Math.PI })], [0.95, SPL]],
  long: [[0.22, L0], [0.32, LG1], [0.56, D1], [0.68, D2], [0.82, D3], [0.95, LAND]],
  alley: [[0.3, mk({ ...READY, lean: 0.3 })], [0.42, L1], [0.52, AL1], [0.6, AL1], [0.68, TW2], [0.82, TW3], [0.95, LAND]],
};
// AD-5, AD-6 the other jumpers: pulled up off a run (a hop stop, both feet planted ahead, the run stopped dead, then up);
// the fadeaway (up and away from the defender, leaning back); the turnaround (back to the basket, a pivot round, then
// the fadeaway); the sky hook (side on to the rim, the far arm swept up over the head, the near one holding them off)
const STOP = mk({ hip: [-0.14, 0.84, 0], lean: -0.04, fL: [0.26, 0, 0.11], fR: [0.36, 0, 0.11], hR: [0.3, -0.45, -0.12], hL: [0.32, -0.45, -0.42], eR: [-0.5, -0.5, 0.6], eL: [-0.3, -0.5, 0.8], kn: 0.2 });
const fadeOf = (P, back) => mk({ ...P, hip: [P.hip[0] - back, P.hip[1], P.hip[2]], lean: P.lean - back * 1.1 });
const SHOTS = {
  pull: [[0, STOP], [0.12, STOP], [0.2, J1], [0.26, J2, 1], [0.31, J3, 1], [0.36, J4, 1], [0.46, J5], [0.62, J5], [0.72, J6], [0.9, READY]],
  fade: [[0, J0], [0.14, J1], [0.24, J2, 1], [0.3, fadeOf(J3, 0.16), 1], [0.36, fadeOf(J4, 0.22), 1], [0.46, fadeOf(J5, 0.26)], [0.62, fadeOf(J5, 0.28)], [0.72, fadeOf(J6, 0.32)], [0.9, READY]],
  turn: [[0, mk({ ...TRIPLE, turn: Math.PI })], [0.1, mk({ ...TRIPLE, turn: Math.PI })], [0.2, mk({ ...J1, turn: 0 })], [0.27, J2, 1], [0.31, fadeOf(J3, 0.14), 1], [0.37, fadeOf(J4, 0.2), 1], [0.46, fadeOf(J5, 0.24)], [0.62, fadeOf(J5, 0.26)], [0.72, fadeOf(J6, 0.28)], [0.9, READY]],
  hook: [[0, mk({ ...TRIPLE, turn: 1.25 })], [0.14, mk({ ...J1, turn: 1.25, hR: [0.1, -0.2, 0.9], eR: [0, -1, 0.2], hL: [0.5, 0.25, -0.6] })], [0.26, mk({ ...J3, turn: 1.25, lean: -0.1, bend: -0.25, hR: [0.08, 0.7, 0.62], eR: [0, 0, 1], hL: [0.55, 0.3, -0.7] })],
    [0.36, mk({ ...J4, turn: 1.25, lean: -0.1, bend: -0.3, hR: [0.02, 1, 0.1], eR: [0, 0.3, 1], hL: [0.55, 0.25, -0.7] })], [0.5, mk({ ...J5, turn: 1.25, bend: -0.2, hR: [-0.05, 0.92, -0.2], hL: [0.5, 0.1, -0.6] })], [0.7, mk({ ...J6, turn: 0.6 })], [0.9, READY]],
};
// A move's own clock, put onto the game's (AN, AD-2): the gather at o.gather and the take-off at o.take (fractions of the
// beat, from the distance the play has the player at); between and after, its keys in proportion. Without them, as is.
export function timed(K, u, o = {}) {
  if (o.take == null || o.gather == null || o.take <= o.gather) return u;
  const g0 = K[0][0], t0 = K[1][0], ug = clamp(o.gather, 0.02, 0.9), ut = clamp(o.take, ug + 0.02, 0.95);
  return u < ug ? (u * g0) / ug : u < ut ? g0 + ((u - ug) * (t0 - g0)) / (ut - ug) : t0 + ((u - ut) * (1 - t0)) / (1 - ut);
}
export const dunkKeys = (name, style) => (name === 'dunk' ? DUNKS[style] || DUNK : LAYUP);
// passes: from the chest (a step into it, the arms thrown straight), over the head (thrown in from out of bounds)
const P0 = mk({ hip: [0, 0.9, 0], lean: 0.12, fL: [0, 0, 0.1], fR: [0, 0, 0.1], hR: [0.28, -0.32, -0.2], hL: [0.28, -0.32, -0.2], eR: [-0.2, -0.3, 1], eL: [-0.2, -0.3, 1] });
const P1 = mk({ hip: [0.14, 0.86, 0], lean: 0.26, fL: [-0.2, 0, 0.1], fR: [0.34, 0, 0.06], hR: [0.95, -0.1, -0.14], hL: [0.95, -0.1, -0.14] });
const O0 = mk({ hip: [0, 0.96, 0], lean: -0.06, fL: [0, 0, 0.1], fR: [0, 0, 0.1], hR: [-0.05, 0.86, -0.16], hL: [-0.05, 0.86, -0.16], eR: [0.5, 0.3, 0.8], eL: [0.5, 0.3, 0.8] });
const O1 = mk({ hip: [0.1, 0.92, 0], lean: 0.2, fL: [-0.16, 0, 0.1], fR: [0.26, 0, 0.08], hR: [0.72, 0.56, -0.14], hL: [0.72, 0.56, -0.14] });
const P2 = mk({ ...P1, lean: 0.34, hR: [0.86, -0.42, -0.14], hL: [0.86, -0.42, -0.14] }); // (a bounce pass: pushed down at the floor)
// (FT-7 a pass by its length, o.far 0 … 1: a short one flicked off the chest, no step; a long one stepped into, the body
// through it, the arms out to full stretch and held after)
const P1S = mk({ hip: [0.05, 0.9, 0], lean: 0.16, fL: [0, 0, 0.1], fR: [0.12, 0, 0.08], hR: [0.7, -0.18, -0.14], hL: [0.7, -0.18, -0.14] });
const P1L = mk({ hip: [0.24, 0.83, 0], lean: 0.36, fL: [-0.32, 0.02, 0.1], fR: [0.48, 0, 0.06], hR: [1.02, -0.04, -0.14], hL: [1.02, -0.04, -0.14] });
const P0L = mk({ ...P0, hip: [-0.06, 0.88, 0], lean: 0.06, hR: [0.14, -0.26, -0.2], hL: [0.14, -0.26, -0.2] });
const byFar = (s, m, l, f) => (f < 0.5 ? mix(s, m, f / 0.5) : mix(m, l, (f - 0.5) / 0.5));
const CATCH = mk({ hip: [0, 0.9, 0], lean: 0.16, fL: [0.1, 0, 0.1], fR: [-0.06, 0, 0.1], hR: [0.8, -0.05, -0.16], hL: [0.8, -0.05, -0.16] });
// (FT-2 a catch at the height it comes in at: a bounce pass taken low at the hips, bent to it; a pass coming in high
// taken up by the face, the hands up and out)
const CATCH_LO = mk({ hip: [0, 0.82, 0], lean: 0.34, fL: [0.14, 0, 0.12], fR: [-0.08, 0, 0.12], hR: [0.74, -0.36, -0.15], hL: [0.74, -0.36, -0.15], kn: 0.3 });
const CATCH_HI = mk({ hip: [0, 0.94, 0], lean: 0.02, fL: [0.08, 0, 0.1], fR: [-0.04, 0, 0.1], hR: [0.62, 0.34, -0.16], hL: [0.62, 0.34, -0.16] });
// the rebound: down, up with both hands, the ball brought down under the chin
const R0 = mk({ hip: [0, 0.8, 0], lean: 0.18, fL: [0, 0, 0.2], fR: [0, 0, 0.2], hR: [0.3, 0.2, 0.1], hL: [0.3, 0.2, 0.1], eR: [0.2, -0.8, 0.5], eL: [0.2, -0.8, 0.5], kn: 0.3 });
const R1 = mk({ hip: [0, 0.975, 0], lean: 0, fL: [0, 0.02, 0.1], fR: [0, 0.02, 0.1], hR: [0.1, 0.97, -0.08], hL: [0.1, 0.97, -0.08], nod: 0.3 });
const REBOUND = [[0, R0], [0.3, R0], [0.46, R1], [0.62, R1], [0.86, CHIN]];
// off the court: sat on the bench (wiping down, drinking, leaning in), on a knee at the table, a hand up to a teammate,
// up with both fists; a coach's arms out, hands on head, a point
const SIT = mk({ hip: [0, 0.5, 0], lean: 0.1, fL: [0.46, 0, 0.05], fR: [0.46, 0, 0.05], hL: [0.36, -0.52, 0.02], hR: [0.36, -0.52, 0.02], kn: 0.15 });
const TOWEL = mk({ ...SIT, hR: [0.26, 0.36, -0.16], eR: [0.2, -0.6, 0.7], nod: 0.3 }), DRINK = mk({ ...SIT, lean: -0.05, hR: [0.32, 0.3, -0.12], eR: [0, -0.2, 1], nod: -0.25 });
const LEANIN = mk({ ...SIT, lean: 0.55, hL: [0.32, -0.5, -0.1], hR: [0.32, -0.5, -0.1], eL: [0.2, -0.6, 0.7], eR: [0.2, -0.6, 0.7] });
const KNEEL = mk({ hip: [0, 0.44, 0], lean: 0.12, fR: [0.32, 0, 0.05], fL: [-0.42, 0.02, 0.05], hR: [0.42, -0.42, -0.04], hL: [0.2, -0.7, 0.1] });
const SLAP = mk({ ...STAND, hR: [0.36, 0.6, 0.25], eR: [0.2, -0.5, 0.8] });
const CHEER = mk({ ...STAND, lean: -0.04, hL: [0.15, 0.9, 0.25], hR: [0.15, 0.9, 0.25], fL: [0, 0, 0.08], fR: [0, 0, 0.08] });
const WIDE = mk({ ...STAND, hL: [0.12, -0.15, 0.92], hR: [0.12, -0.15, 0.92] }), HEAD = mk({ ...STAND, lean: -0.05, hL: [0.05, 0.6, -0.2], hR: [0.05, 0.6, -0.2], eL: [0, 0.2, 1], eR: [0, 0.2, 1] });
const CLAP = mk({ ...SIT, lean: 0.2, hL: [0.5, 0.05, -0.5], hR: [0.5, 0.05, -0.5], eL: [0, -0.6, 0.8], eR: [0, -0.6, 0.8] }), FIST = mk({ ...STAND, lean: 0.06, hR: [0.3, 0.5, 0.15], eR: [0.3, -0.7, 0.6], hL: [0.2, -0.6, 0.2] }); // (a clap from the seat; one fist, pumped)
const HIP = [0, -0.52, 0.2], HIP_E = [-0.6, 0, 1], POINT = mk({ ...STAND, hR: [0.92, 0.1, 0.08], hL: HIP, eL: HIP_E });
const YELL = mk({ ...STAND, lean: 0.18, nod: -0.25, hR: [0.3, 0.8, -0.28], hL: [0.3, 0.8, -0.42], eR: [0.4, -0.2, 1], eL: [0.4, -0.2, 1] }); // (hands cupped at the mouth, leaning in to be heard)
const STCLAP = mk({ ...STAND, lean: 0.08, hL: [0.5, 0.05, -0.5], hR: [0.5, 0.05, -0.5], eL: [0, -0.6, 0.8], eR: [0, -0.6, 0.8] });
// the referee's signals: a basket (an arm straight up), a three (both), a foul (a fist up, the other arm at who did it), a
// charge (a hand behind the head), a blocking foul (hands on hips), a timeout (a T), the shot clock (a tap on the head),
// eight seconds (both hands out, fingers up)
const SIGNS = { sigTwo: { hR: [0.05, 0.98, 0.05] }, sigThree: { hR: [0.05, 0.98, 0.08], hL: [0.05, 0.98, 0.08] }, sigFoul: { hR: [0.05, 0.96, 0.05], hL: [0.92, 0, 0.1] }, sigCharge: { hR: [-0.1, 0.46, -0.25], eR: [0, 0.3, 1], hL: [0.92, 0, 0.1] },
  sigBlock: { hR: HIP, eR: HIP_E, hL: HIP, eL: HIP_E }, sigTime: { hR: [0.45, 0.2, -0.36], eR: [0, -0.5, 1], hL: [0.45, 0.02, -0.3], eL: [0, 0, 1] }, sigClock: { hR: [0.05, 0.6, -0.16], eR: [0.2, 0.2, 1] }, sigEight: { hR: [0.5, 0.5, 0.2], hL: [0.5, 0.5, 0.2] } };
const STILL = { yell: YELL, stclap: STCLAP, guard: GUARD, close: CLOSE, clap: CLAP, fist: FIST, sit: SIT, towel: TOWEL, drink: DRINK, leanin: LEANIN, kneel: KNEEL, slap: SLAP, cheer: CHEER, wide: WIDE, head: HEAD, point: POINT, ...Object.fromEntries(Object.entries(SIGNS).map(([k, o]) => [k, mk({ ...STAND, ...o })])), stand: STAND, ready: READY, knees: KNEES, call: CALL, triple: TRIPLE, juke: JUKE, stance: STANCE, reach: REACH, hand: HAND, wall: WALL, screen: SCREEN, box: BOX, down: DOWN, stumble: STUMBLE, chin: CHIN, catch: CATCH };
const hump = (u) => Math.sin(Math.PI * clamp(u, 0, 1));
export const RELEASE = { shot: 0.36, layup: 0.6, dunk: 0.66, pass: 0.14, bounce: 0.14, over: 0.2 }; // (when the ball leaves the hand in each)

// running, by how fast (feet a second): the run from reference (ui/runcycle.js, the same one the other sports run), at
// this body's own leg length: the step rate and the time a foot is down by the speed, the planted foot moving back
// under the body at exactly its pace (no skating), the knees, the thighs, the lean and the arms by phase. A pose unit
// there is a ninth of the leg from the hip to the floor (the rig's thigh, shin and ankle); the turn of the shoulders
// against the stride is this rig's own.
function runAt(B, sec, v, n) {
  const L = B.thigh + B.shin, LA = L + B.ankle, x = Math.max(0, v) * 0.3048, um = 9 / (LA * B.unit * 0.3048), ph = (sec * stepRate(Math.max(0.05, x))) / 2 + n * 0.37;
  const P = runPoseM(x, ph, { um }), k = LA / 9, hard = clamp(v / 18, 0.2, 1);
  const foot = (j) => [(P[j][0] - P[RC_HIP][0]) * k / L, Math.max(0, -P[j][1]) * k / L, 0.02];
  const arm = B.upper + B.fore, hand = (j) => [(P[j][0] - P[RC_NECK][0]) * (arm / 7.3) / arm, -(P[j][1] - P[RC_NECK][1]) / 7.3, 0.1];
  const lean = Math.atan2(P[RC_NECK][0] - P[RC_HIP][0], P[RC_HIP][1] - P[RC_NECK][1]);
  return { ph: ph * 2 * Math.PI, pose: mk({ hip: [0, -P[RC_HIP][1] / 9, 0], lean, twist: 0.22 * hard * Math.cos(ph * 2 * Math.PI), fL: foot(RC_FB), fR: foot(RC_FF), hL: hand(RC_HB), hR: hand(RC_HF), eL: [-1, -0.2, 0.3], eR: [-1, -0.2, 0.3], kn: 0.02, toe: 0.02 }) };
}
// a bounce of the ball under the right hand: b 0 (on the floor) … 1 (in the hand)
const bounced = (p, b, drop = 0.24) => ({ pose: { ...p, hR: [p.hR[0], p.hR[1] - drop * (1 - clamp(b * 1.5, 0, 1)), p.hR[2]] }, ball: { on: 'R', bounce: b, drop: drop * (1 - clamp(b * 1.5, 0, 1)) } });

// A move at a moment. name: one of the stills, or a clip ('shot', 'ft', 'layup', 'dunk', 'pass', 'over', 'rebound',
// 'bounce' (a pass off the floor), 'run', 'dribble', 'drive', 'protect', 'juke', 'slide', 'retreat', 'guard', 'idle'); o: { u: how far through a clip, sec: the time, v: speed in
// feet a second, n: a number of their own (so no two move as one), side: which way a slide goes (−1 left, 1 right), top:
// how high a clip's jump goes, in feet }. → { pose, ball: how the ball is held ({ on: 'R' | 'both', … }) or null, up: feet off the floor }
export function move(B, name, o = {}) {
  let u = o.u ?? 0; const sec = o.sec ?? 0, n = o.n ?? 0, v = o.v ?? 0; let pose, ball = null, up = 0;
  if (name === 'shot' || name === 'ft') { pose = keyed(name === 'shot' && SHOTS[o.style] ? SHOTS[o.style] : B.shot || SHOT, u); ball = u < RELEASE.shot ? (o.style === 'hook' ? { on: 'palm', w: clamp((u - 0.12) / 0.1, 0, 1) } : { on: 'set', w: clamp((u - (o.style === 'pull' ? 0.24 : 0.2)) / 0.1, 0, 1) }) : null; up = name === 'ft' ? 0 : (o.top ?? 0.5 * B.jump) * hump((u - 0.27) / 0.37); if (name === 'ft') pose = { ...pose, fL: [-0.03, 0, 0.08], fR: [0.06, 0, 0.08] }; }
  else if (name === 'layup' || name === 'dunk') {
    // (AD-2: off a break they take off at full speed, the run carried into the jump; the long one leaves earlier. With a
    // take-off from the game (o.gather, o.take: how far through the beat they pick it up and leave the floor, from the
    // distance the play has them at), the move's own gather and take-off are put there: further out, a longer flight)
    const K = name === 'dunk' ? DUNKS[o.style] || DUNK : LAYUP, fast = o.style === 'long' || o.brk;
    u = timed(K, u, o); const g0 = K[0][0];
    if (u < g0) { const r = runAt(B, sec, Math.max(v, fast ? 18 : 12), n), b = bounced(mix(r.pose, DRIBBLE, 0.3), Math.abs(Math.sin(r.ph / 2))); pose = mix(b.pose, K[0][1], ease(clamp((u - g0 + 0.1) / 0.1, 0, 1))); ball = u < g0 - 0.06 ? b.ball : { on: 'both' }; }
    else { pose = keyed(K, u); ball = u < RELEASE[name] ? (u < 0.42 || o.style === 'two' || o.style === 'power' || o.style === 'reverse' || o.style === 'alley' ? { on: 'both' } : { on: 'palm', w: clamp((u - 0.42) / 0.08, 0, 1) }) : null; }
    const lift = o.style === 'long' ? 0.3 : 0.38;
    up = (o.top ?? (name === 'dunk' ? rimUp(B) * (o.style === 'spin' || o.style === 'reverse' ? 1.08 : 1) : 0.75 * B.jump)) * (1 + 0.18 * clamp(((o.reach || 0) - 6) / 9, 0, 1)) * hump((u - lift) / (0.9 - lift));
  }
  else if (name === 'pass' || name === 'bounce') { const f = clamp(o.far ?? 0.5, 0, 1), out = name === 'pass' ? byFar(P1S, P1, P1L, f) : byFar(mix(P1S, P2, 0.6), P2, mix(P2, P1L, 0.35), f); pose = keyed([[0, f > 0.5 ? mix(P0, P0L, (f - 0.5) * 2) : P0], [RELEASE.pass, out], [0.38 + 0.14 * f, out], [0.8, READY]], u); ball = u < RELEASE.pass ? { on: 'both' } : null; }
  else if (name === 'over') { pose = keyed([[0, O0], [RELEASE.over, O1], [0.5, O1], [0.85, READY]], u); ball = u < RELEASE.over ? { on: 'both' } : null; }
  else if (name === 'held') { pose = O0; ball = { on: 'both' }; }
  else if (name === 'rebound' || name === 'tip') {
    // (FT-2 o.high, 0 … 1: how high it is taken; a long carom come down to them is met at the chest off a little hop, one
    // straight off the rim snatched at the top of the jump)
    const hi = name === 'rebound' ? clamp(o.high ?? 1, 0, 1) : 1, top = hi < 1 ? mix(CATCH, R1, hi) : R1;
    pose = keyed(hi < 1 ? [[0, R0], [0.3, R0], [0.46, top], [0.62, top], [0.86, CHIN]] : REBOUND, u); if (name === 'tip') pose = mix(pose, HAND, clamp((u - 0.3) / 0.15, 0, 1) * (u < 0.7 ? 1 : 0)); ball = name === 'rebound' && u >= 0.54 ? { on: 'both' } : null; up = (o.top ?? B.jump * (0.25 + 0.75 * hi)) * hump((u - 0.32) / 0.46); }
  else if (name === 'run') pose = runAt(B, sec, v, n).pose;
  else if (name === 'push') { // AD-8 a fast break: the sprint, leaning well forward, the ball pushed far out ahead on the bounce and run onto
    const r = runAt(B, sec, Math.max(v, 16), n); ({ pose, ball } = bounced({ ...r.pose, lean: r.pose.lean + 0.22, hR: [0.72, -0.48, 0.18], eR: [-0.5, -0.3, 0.6] }, Math.abs(Math.sin(r.ph / 4)), 0.3)); ball.ahead = 0.9;
  }
  else if (name === 'dribble' || name === 'drive') { // the ball bounced once to every two steps, out ahead on the right hand
    // (VD-1 o.press, 0 … 1: how close the marker is; the nearer, the more side on to them with the arm out as a bar, the
    // ball bounced lower and quicker on the far hand, toward the protect stance)
    const pr = clamp(o.press ?? 0, 0, 1);
    if (v < 2) ({ pose, ball } = bounced(pr > 0 ? mix(DRIBBLE, PROTECT, pr) : DRIBBLE, Math.abs(Math.sin(sec * (7.5 + 4 * pr) + n)), 0.24 * (1 - 0.45 * pr)));
    else { const r = runAt(B, sec, v, n); ({ pose, ball } = bounced({ ...r.pose, lean: r.pose.lean + (name === 'drive' ? 0.14 : 0) + 0.1 * pr, turn: (r.pose.turn || 0) + 0.5 * pr, hR: [0.42 - 0.2 * pr, -0.56 - 0.08 * pr, 0.2 + 0.1 * pr], eR: [-0.7, -0.2, 0.6] }, Math.abs(Math.sin(r.ph / 2)), 0.24 * (1 - 0.4 * pr))); }
  }
  // (a juke: the weight thrown one way and then the other, and the ball crossed over low in front from one hand to the other)
  // (the juke: the sell held, the cross quick)
  else if (name === 'juke') { const w = ease(clamp((u - 0.36) / 0.22, 0, 1)); ({ pose, ball } = bounced(mix(JUKE, flip(JUKE), w), w > 0 && w < 1 ? 1 : Math.abs(Math.sin(sec * 8.5 + n)), 0.2)); ball.cross = w; }
  // DB-36 the spin: the back turned to the marker, a full turn round them, the ball pulled round low on the far hand
  else if (name === 'spin') { const w = ease(clamp((u - 0.12) / 0.62, 0, 1)); ({ pose, ball } = bounced({ ...PROTECT, turn: PROTECT.turn + w * 2 * Math.PI, look: -0.9 * (1 - w) }, w > 0 && w < 1 ? 0.75 : Math.abs(Math.sin(sec * 8.5 + n)), 0.2)); }
  // … the quick side step: a hop to the side on both feet, the ball held in both hands through it
  else if (name === 'sidestep') { const w = clamp((u - 0.15) / 0.45, 0, 1); pose = mix(TRIPLE, mk({ ...TRIPLE, hip: [0, 0.8, 0], lean: 0.2, fL: [0.02, 0, 0.16], fR: [0.02, 0, 0.16] }), hump(w)); ball = { on: 'both' }; up = 0.35 * hump(w); }
  // … and the defender it beat: the weight thrown to the side of the fake, a lunge that way with a hand reaching where the
  // ball was, on the wrong foot, then the turn to recover (fall: a hand down to the floor)
  else if (name === 'bite') {
    const sd = (o.side ?? 1) * (B.left ? -1 : 1), L = mk({ ...REACH, hip: [0.04, 0.68, 0.2 * sd], lean: 0.42, bend: -0.3 * sd, fL: sd > 0 ? [0.05, 0, 0.18] : [-0.05, 0, 0.5], fR: sd > 0 ? [-0.05, 0, 0.5] : [0.05, 0, 0.18], hR: [0.6, -0.4, 0.55 * sd], hL: [0.3, -0.3, 0.6 * sd], kn: 0.4 });
    const F = mk({ ...L, hip: [0.08, 0.5, 0.3 * sd], lean: 0.62, hL: [0.5, -0.9, 0.5 * sd], hR: [0.3, -0.2, 0.7 * sd] });
    pose = keyed(o.fall ? [[0, GUARD], [0.3, L], [0.55, F], [0.8, F], [1, STANCE]] : [[0, GUARD], [0.3, L], [0.7, L], [1, STANCE]], u);
  }
  // DB-36 stopped: the run pulled up into a jump stop, the ball up into both hands, a pivot looking for the pass
  else if (name === 'jumpstop') { pose = keyed([[0, DRIBBLE], [0.25, STOP], [0.55, TRIPLE], [1, mk({ ...TRIPLE, turn: 0.7 })]], u); ball = u < 0.18 ? bounced(DRIBBLE, 0.6).ball : { on: 'both' }; }
  else if (name === 'protect') ({ pose, ball } = bounced(PROTECT, Math.abs(Math.sin(sec * 8.5 + n)), 0.2));
  else if (name === 'slide') { // the stance, shuffled: the lead foot out, the trail foot after it, never crossed
    const ps = sec * (4 + v * 0.5) + n, s = o.side ?? 1, lead = [0, 0.05 * Math.max(0, Math.cos(ps)), 0.42 + 0.13 * Math.sin(ps)], trail = [0, 0.05 * Math.max(0, Math.cos(ps - 1.3)), 0.42 - 0.13 * Math.sin(ps - 1.3)];
    pose = { ...STANCE, hip: [0, 0.72 + 0.015 * Math.sin(ps * 2), 0.03 * s * Math.sin(ps)], fR: s > 0 ? lead : trail, fL: s > 0 ? trail : lead };
  }
  else if (name === 'retreat') { // giving ground in front of a carrier: backwards, low, the arms out, ready to go up
    const ps = sec * (5 + v * 0.35) + n, foot = (a) => { const sn = Math.sin(a), c = Math.cos(a); return [-0.2 * c, sn < 0 ? 0.07 * -sn : 0, 0.2]; };
    pose = { ...GUARD, hip: [-0.04, 0.76 + 0.015 * Math.cos(ps * 2), 0], lean: 0.12, fL: foot(ps), fR: foot(ps + Math.PI), hL: [0.3, -0.05 + 0.05 * Math.sin(ps), 0.8], hR: [0.36, 0.2 - 0.05 * Math.sin(ps), 0.6] };
  }
  else if (name === 'guard') { // (AD-7 never still: the feet chopping under them, the weight shifting with the ball; one hand high and one low, trading, and now and then a swipe at it)
    const ch = sec * 11 + n, sw = Math.max(0, Math.sin(sec * 1.7 + n * 2.3)) ** 6, hi = Math.sin(sec * 2.1 + n);
    pose = { ...GUARD, hip: [0, 0.72 + 0.012 * Math.sin(ch), 0.05 * Math.sin(sec * 2.3 + n)], fL: [0.06, 0.05 * Math.max(0, Math.sin(ch)), 0.4 + 0.04 * Math.sin(sec * 2.3 + n)], fR: [-0.06, 0.05 * Math.max(0, Math.sin(ch + Math.PI)), 0.4 - 0.04 * Math.sin(sec * 2.3 + n)],
      hL: [0.3 + 0.2 * sw, -0.18 + 0.3 * hi, 0.86 - 0.5 * sw], hR: [0.3, -0.18 - 0.3 * hi, 0.86] }; }
  else if (name === 'clap') { const c = 0.5 + 0.5 * Math.sin(sec * 11 + n); pose = { ...CLAP, hL: [0.5, 0.05, -0.5 + 0.3 * c], hR: [0.5, 0.05, -0.5 + 0.3 * c] }; }
  else if (name === 'fist') { const c = Math.max(0, Math.sin(sec * 9 + n)); pose = { ...FIST, hR: [0.3, 0.42 + 0.3 * c, 0.15] }; }
  else if (name === 'gestures' && o.seq) { // AD-10 a coach's run of gestures: each eased into from the last and held, a little life in each
    const m = o.seq.length, x = clamp(u, 0, 0.999) * m, i = Math.floor(x), f = x - i, from = STILL[o.seq[Math.max(0, i - 1)]] || STAND, to = STILL[o.seq[i]] || STAND;
    pose = i === 0 ? mix(STAND, to, ease(clamp(f / 0.25, 0, 1))) : mix(from, to, ease(clamp(f / 0.3, 0, 1)));
    if (o.seq[i] === 'point' || o.seq[i] === 'yell') pose = { ...pose, hR: [pose.hR[0], pose.hR[1] + 0.06 * Math.sin(sec * 9 + n), pose.hR[2]], lean: pose.lean + 0.04 * Math.sin(sec * 7) };
    if (o.seq[i] === 'stclap') { const c = 0.5 + 0.5 * Math.sin(sec * 11 + n); pose = { ...pose, hL: [0.5, 0.05, -0.5 + 0.3 * c], hR: [0.5, 0.05, -0.5 + 0.3 * c] }; }
  }
  else if (name === 'idle') pose = mix(READY, STAND, 0.5 + 0.5 * Math.sin(sec * 1.3 + n * 1.7));
  else if (name === 'triple') { pose = TRIPLE; ball = { on: 'both' }; }
  else if (name === 'chin') { pose = CHIN; ball = { on: 'both' }; }
  else if (name === 'catch' && o.high != null) { const h = clamp(o.high, 0, 1); pose = h < 0.5 ? mix(CATCH_LO, CATCH, h / 0.5) : mix(CATCH, CATCH_HI, (h - 0.5) / 0.5); }
  else pose = STILL[name] || READY;
  // (arms: another move's arms over this one's legs: the referee signalling, or carrying the ball, on the run)
  if (o.arms && STILL[o.arms]) { const a = STILL[o.arms]; pose = { ...pose, hL: a.hL, hR: a.hR, eL: a.eL, eR: a.eR }; if (o.arms === 'chin' || o.arms === 'catch') ball = { on: 'both' }; }
  // AN-42 never still: under every move a moving hold (the free hands a quarter beat apart, so one is always moving, and a
  // nod of the head), by the game's clock: a stood dribble or a held pose was the same frame over and over
  if (o.sec != null && pose) { const k = 2 * Math.PI * 0.45 * sec + n, wob = (h, a) => (h ? [h[0] + 0.012 * Math.sin(a), h[1] + 0.01 * Math.cos(a), h[2]] : h); // (each hand round a small circle: never at rest
    pose = { ...pose, nod: (pose.nod ?? 0) + 0.03 * Math.sin(k * 0.7 + 1.1), hL: ball?.on === 'both' ? pose.hL : wob(pose.hL, k), hR: ball ? pose.hR : wob(pose.hR, k + 1.6), lean: (pose.lean ?? 0) + 0.012 * Math.sin(k * 0.6) }; }
  return { pose: B.left ? flip(pose) : pose, ball, up };
}

// where the ball is in a skeleton's hands, in the body's own space (ball: move()'s; the body left handed or not)
export function ballIn(sk, ball) {
  const B = sk.B, R = sk.arms[B.left ? 0 : 1].hand, Lh = sk.arms[B.left ? 1 : 0].hand, r = B.ballR, both = mid3(R, Lh, 0.5);
  if (ball.on === 'both') return add(both, mul(sk.front, r * 0.5));
  if (ball.on === 'set') return mid3(add(both, mul(sk.front, r * 0.5)), add(R, [0, r * 0.75, 0]), ball.w); // (from between the hands to sat on the shooting hand)
  if (ball.on === 'palm') return mid3(add(both, mul(sk.front, r * 0.5)), add(R, [0, r * 0.8, 0]), ball.w);
  // bounced: under the hand, from the floor up into it
  const top = R[1] + ball.drop * (B.upper + B.fore) - r * 0.8, under = [R[0] + (ball.ahead || 0) * (B.upper + B.fore) * (1 - ball.bounce), r + (top - r) * ball.bounce, R[2]]; // (ahead: pushed out in front, a break's)
  if (!ball.cross) return under;
  // crossed over: from under one hand, off the floor in front, up into the other
  const to = [Lh[0], Lh[1] - r * 0.8, Lh[2]], q = mid3(under, to, ball.cross), dip = Math.sin(Math.PI * ball.cross); return [q[0] + B.ballR * dip, q[1] * (1 - dip) + r * dip, q[2]];
}
