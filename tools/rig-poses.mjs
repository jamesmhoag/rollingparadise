// The sport rig's starting poses (docs/ANIMATION.md, "Step 2: starting poses"): each key pose of a move family posed on
// the rig (js/ui/body.js) and measured back off its skeleton the way the reference studies measure a body (side on: a
// segment's angle from the vertical, forward positive; a joint's bend), each measure against the reference's range,
// the feet against the ground, the weight against the feet where the pose stands still; and drawn beside a figure made
// straight from the reference's own numbers (lines, not the rig), so the two can be judged by eye as well.
//   node tools/rig-poses.mjs [out.png] [build]     → the sheet, and the verdicts printed (and as markdown: --md)
import { screen, K, W, E, S, H as HT, M } from '../js/ui/pix.js';
import { pose, fk, draw, bodyOf, check } from '../js/ui/body.js';
import { measure, fit, POSES } from '../js/ui/gaitposes.js';
export { measure, fit, POSES };
const D = 180 / Math.PI, R = Math.PI / 180;
import { LOOK } from './rig-sheet.mjs';

export function judge(p, body) {
  const P = p.want ? fit(p.base, p.want, body, p.lift).P : pose(p.base), sk = fk(P, body), m = measure(sk), lines = [];
  let pass = true;
  // a joint the reference asks past its range (the angles fit asked for, before pose() holds them)
  const sp = p.want ? fit(p.base, p.want, body).spec : p.base, flat = {};
  for (const [j, v] of Object.entries(sp)) if (v && typeof v === 'object' && typeof v.L === 'object') { flat[`${j}L`] = v.L; flat[`${j}R`] = v.R; } else if (v && typeof v === 'object') { flat[`${j}L`] = v; flat[`${j}R`] = v; flat[j] = v; }
  const held = check(flat);
  for (const [k, [lo, hi]] of Object.entries(p.ref)) { const v = m[k], ok = v >= lo - 0.5 && v <= hi + 0.5; pass &&= ok; lines.push({ k, v, lo, hi, ok }); }
  // the feet: the one on the ground on it, the other off it; in flight, both off it
  const feet = [];
  for (const s of ['L', 'R']) {
    const on = p.still || (p.stance || '').includes(s), v = m[`low${s}`], ok = on ? Math.abs(v) < 0.35 : v > (p.clear ?? 0.25); /* (a swinging foot 2 cm and more off the ground; a walk's less) */
    feet.push({ k: `${s} foot ${on ? 'on the ground' : 'off the ground'}`, v, ok }); pass &&= ok;
  }
  // the weight: a still pose's centre of mass over its feet (the ready stance's over the front half of them)
  let bal = null;
  if (p.still) { const J = sk.joints, heel = Math.min(J.heelL[0], J.heelR[0]), toe = Math.max(J.toeL[0], J.toeR[0]), ball = (J.ballL[0] + J.ballR[0]) / 2, mid = (heel + toe) / 2;
    const lo = p.onBalls ? mid - 0.4 : heel, hi = p.onBalls ? ball + 0.3 : toe; bal = { v: m.com, lo, hi, ok: m.com >= lo && m.com <= hi }; pass &&= bal.ok; }
  // the knees over the feet, seen from in front: a knee inside its ankle is the knock-kneed (valgus) collapse every
  // coach corrects in a loaded stance, so a still pose with its knees bent holds them out over the feet
  if (p.still) for (const s of ['L', 'R']) { const J = sk.joints, k = Math.abs(J[`knee${s}`][2]), a = Math.abs(J[`ankle${s}`][2]), ok = m[`knee${s}`] < 15 || k >= a - 0.15; feet.push({ k: `${s} knee over the foot`, v: k - a, ok }); pass &&= ok; }
  return { P, sk, m, lines, feet, bal, held, pass: pass && held.length === 0 };
}
// the reference's figure straight from its numbers (side on, lines; the mid of each range), for the eye
function refFigure(s, p, body, x0, gy, z, o = {}) {
  const mid = (k, d) => (p.ref[k] ? (p.ref[k][0] + p.ref[k][1]) / 2 : d);
  const L = body.L, T = mid('trunk', 8) * R, st = p.stance || (p.still ? 'R' : null);
  const leg = (s, hip) => { const th = mid(`thigh${s}`, p.want?.thigh?.[s] ?? 0) * R, kn = mid(`knee${s}`, p.want?.knee?.[s] ?? 0) * R, knee = [hip[0] + L.thigh * Math.sin(th), hip[1] - L.thigh * Math.cos(th)], sh = th - kn, ank = [knee[0] + L.shin * Math.sin(sh), knee[1] - L.shin * Math.cos(sh)], fa = (mid(`foot${s}`, p.want?.foot?.[s] ?? 0)) * R, toe = [ank[0] - 0.4 * L.heel + (L.ball + L.toes) * Math.cos(fa), ank[1] - L.ankle + (L.ball + L.toes) * Math.sin(fa)]; return { knee, ank, toe, low: Math.min(ank[1] - L.ankle, toe[1]) }; };
  let hip = [0, 0]; const a = leg('L', hip), b = leg('R', hip), lift = st ? -(st === 'L' ? a.low : b.low) : -Math.min(a.low, b.low) + (p.lift ?? 0);
  const P = o.hipAt ? (v) => [o.hipAt[0] + v[0] * z, o.hipAt[1] - v[1] * z] : (v) => [x0 + v[0] * z, gy - (v[1] + lift) * z];
  const ln = (u, v, c, th = 2) => { const A = P(u), B = P(v); s.line(Math.round(A[0]), Math.round(A[1]), Math.round(B[0]), Math.round(B[1]), o.tone ?? c, o.th ?? th); };
  const neck = [hip[0] + (L.lumbar + L.chest) * Math.sin(T), hip[1] + (L.lumbar + L.chest) * Math.cos(T)], head = [neck[0] + 1.9 * Math.sin(T), neck[1] + 1.9 * Math.cos(T)];
  for (const [g, c] of [[a, E], [b, K]]) { ln(hip, g.knee, c); ln(g.knee, g.ank, c); ln(g.ank, g.toe, c); }
  ln(hip, neck, K, 3); if (!o.hipAt) s.disc(...P(head).map(Math.round), Math.round(1.1 * z), K);
  const sh = [neck[0] - 0.3, neck[1] - 0.8];
  for (const [side, c] of [['L', E], ['R', K]]) { const ua = mid(`arm${side}`, p.want?.arm?.[side] ?? 0) * R, el = mid(`elbow${side}`, p.want?.elbow?.[side] ?? 15) * R, e = [sh[0] + L.upper * Math.sin(ua), sh[1] - L.upper * Math.cos(ua)], fa = ua + el, w = [e[0] + L.fore * Math.sin(fa), e[1] - L.fore * Math.cos(fa)]; ln(sh, e, c); ln(e, w, c); }
}
const CW = 210, CH = 136;
// a pose's cell: the reference's figure from its numbers, the rig's pose, and the two laid over each other (the
// reference's lines in the lightest tone over the rig, hung from its pelvis)
export function cellOf(p, body, res) {
  const s = screen(CW, CH); s.fill(HT); const gy = CH - 10, z = 3.6; s.rect(0, gy + 1, CW, 9, M);
  refFigure(s, p, body, 30, gy, z);
  draw(s, res.P, LOOK, { x: 98, y: gy, z, yaw: 0, body });
  draw(s, res.P, LOOK, { x: 170, y: gy, z, yaw: 0, body }); const at = draw(s, res.P, LOOK, { x: 170, y: gy, z, yaw: 0, body, dry: true }).pelvis;
  refFigure(s, p, body, 0, gy, z, { hipAt: at, tone: W, th: 1 });
  const lab = p.name.toUpperCase(); s.rect(0, 0, lab.length * 4 + 3, 7, K); s.text(lab, 2, 1, W);
  s.rect(CW - 23, 0, 23, 7, res.pass ? W : K); s.text(res.pass ? 'PASS' : 'FAIL', CW - 21, 1, res.pass ? K : W);
  s.text('REF', 24, 9, K); s.text('RIG', 92, 9, K); s.text('BOTH', 162, 9, K);
  return s;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), md = process.argv.includes('--md');
  const [out = 'rig-poses.png', build = 'globall'] = args, body = bodyOf(build), cells = [], rows = [];
  for (const p of POSES) {
    const r = judge(p, body); cells.push(cellOf(p, body, r));
    const fmt = (l) => `${l.k} ${l.v.toFixed(1)}${l.lo != null ? ` [${l.lo.toFixed(0)}, ${l.hi.toFixed(0)}]` : ''}${l.ok ? '' : ' ✗'}`;
    rows.push(`${r.pass ? 'PASS' : 'FAIL'}  ${p.name} (${p.src}): ${r.lines.map(fmt).join(', ')}; ${r.feet.map((f) => `${f.k}${f.ok ? '' : ` ✗ (${f.v.toFixed(2)})`}`).join(', ')}${r.bal ? `; weight ${r.bal.v.toFixed(2)} in [${r.bal.lo.toFixed(2)}, ${r.bal.hi.toFixed(2)}]${r.bal.ok ? '' : ' ✗'}` : ''}${r.held.length ? `; past range: ${r.held.map((h) => `${h.joint}.${h.what} ${h.value.toFixed(0)}`).join(', ')}` : ''}`);
  }
  const cols = 3; while (cells.length % cols) { const s = screen(CW, CH); s.fill(M); cells.push(s); }
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(cells, out, cols, 4);
  console.log(md ? rows.map((r) => `- ${r}`).join('\n') : rows.join('\n'));
}
