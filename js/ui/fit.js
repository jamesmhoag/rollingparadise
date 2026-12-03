// The fit (docs/VARIETY.md, Stage F): a pose shaped by where its target is, not drawn once for every case. For the
// close-ups' 11-joint poses (pix.js), facing right, feet at 0, y up negative. No DOM, deterministic.
//
// reach(): a hand (or both) put on a target by a two-bone solve from the shoulder, the arm's own lengths kept, the elbow
// bending the way it bent; a target out of reach leans the body toward it first, then the arm points at it at full stretch
// (FT-3). byHeight(): one of a move's poses, blended between the ones drawn for low, middle and high (FT-2, FT-5).
// eyesOn(): the head turned toward what matters (VA-6), as far as a neck turns. strideTo(): the phase to run a gait at so that a chosen foot is coming down at a chosen moment (FT-4).
import { HEAD, NECK, EB, HB, EF, HF, mix } from './pix.js';

const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// one arm (elbow e, hand h) from shoulder s to target t: the elbow on the side it was
function arm(P, s, e, h, t) {
  const u = len(P[s], P[e]) || 3, f = len(P[e], P[h]) || 3, d = Math.max(0.3, Math.min(len(P[s], t), (u + f) * 0.98));
  const ang = Math.atan2(t[1] - P[s][1], t[0] - P[s][0]), cosA = (u * u + d * d - f * f) / (2 * u * d), A = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const side = Math.sign((P[h][0] - P[s][0]) * (P[e][1] - P[s][1]) - (P[h][1] - P[s][1]) * (P[e][0] - P[s][0])) || 1; // (which way the elbow bends)
  const ea = ang + side * A, E = [P[s][0] + Math.cos(ea) * u, P[s][1] + Math.sin(ea) * u];
  const hd = Math.atan2(t[1] - E[1], t[0] - E[0]); return [E, [E[0] + Math.cos(hd) * f, E[1] + Math.sin(hd) * f]];
}
// hands: 'B', 'F' or 'both' (a two-handed catch: the hands a little apart round it); o.lean: how far the body may lean
// toward a target out of reach (pose units, default 3)
export function reach(P, hands, target, o = {}) {
  const out = P.map((p) => p.slice()), sh = [out[NECK][0], out[NECK][1] + 0.8], tot = len(P[NECK], P[EF]) + len(P[EF], P[HF]);
  const short = len(sh, target) - tot * 0.96;
  if (short > 0) { const k = Math.min(o.lean ?? 3, short) / Math.max(1e-6, len(sh, target)), dx = (target[0] - sh[0]) * k, dy = (target[1] - sh[1]) * k; for (const i of [HEAD, NECK, EB, HB, EF, HF]) { out[i][0] += dx; out[i][1] += dy * 0.6; } }
  const s = NECK, put = (e, h, t) => { const [E, H] = arm(out, s, e, h, t); out[e] = E; out[h] = H; };
  if (hands === 'B' || hands === 'both') put(EB, HB, hands === 'both' ? [target[0] - 0.6, target[1] + 0.3] : target);
  if (hands === 'F' || hands === 'both') put(EF, HF, hands === 'both' ? [target[0] + 0.6, target[1] + 0.3] : target);
  return out;
}
// a pose blended by height h (0 low … 1 high) between the ones drawn for low, middle and high
export const byHeight = (lo, mid, hi, h) => (h <= 0.5 ? mix(lo, mid, Math.max(0, h) / 0.5) : mix(mid, hi, Math.min(1, (h - 0.5) / 0.5)));
// FT-4 a gait's phase offset (gaitPose's n, which shifts the stride by 0.37 of a cycle a unit) so that at `t` seconds,
// running at v over strides of `stride` pixels, the stride is at `at` (0: the one foot coming down, 0.5: the other)
export const strideTo = (v, t, stride, at = 0) => { const x = (v * t) / stride; return ((((at - x) % 1) + 1) % 1) / 0.37; };
// VA-6 the head tilted about the neck toward a target t (pose units), at most `max` radians off the way the pose holds it,
// by k of the way; a target behind them is left alone (they would turn, not crane). The caller gives a target from a
// moment before for the head's lag.
export function eyesOn(P, t, k = 1, max = 0.55) {
  const n = P[NECK], h = P[HEAD], L = len(n, h); if (!t || L < 0.5) return P;
  const a = Math.atan2(h[1] - n[1], h[0] - n[0]), b = Math.atan2(t[1] - n[1], t[0] - n[0]);
  let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  if (Math.abs(d) > 2.2) return P;
  const g = a + Math.max(-max, Math.min(max, d * k)), out = P.slice(); out[HEAD] = [n[0] + Math.cos(g) * L, n[1] + Math.sin(g) * L]; return out;
}
