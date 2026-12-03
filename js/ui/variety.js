// Variety (docs/VARIETY.md, Stage V): no two the same under like conditions. Shared by every sport, its actors, officials
// and extras. No DOM, deterministic: everything is worked out from a seed, so a replay or a scrub picks the same.
//
// - a manner of one's own (VA-3): each actor's tempo, size, carriage, flair and temper, from their numbers and their seed,
//   the same every time they appear, so a packer or a player is recognisable by how they move;
// - a bank picked from (VA-1, VA-2, VA-4): one of a move's ways, never the one the same actor did last, none more than its
//   share, weighted by the moment and the manner. A broadcast's picks are made once, in the order its beats come
//   (assign()), and kept, so the picture at any moment is the same however it is reached;
// - each time a little different (VA-2): the tempo, the size, the lead side, a lean, by its own seed;
// - an 11-joint pose (pix.js) made bigger or smaller, more upright or more hunched, by the manner and the jitter.
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';

export { hashN, hashS, mannerOf, jitter, chooser, assign, spread } from '../variety.js';
// an 11-joint pose made bigger or smaller (k: 1 as drawn) about the body: the arms from the neck, the legs from the
// hips, the feet kept on the ground where they were on it
export function sized(P, k) {
  if (k === 1) return P;
  const o = P.map((p) => p.slice()), nk = P[NECK], hp = P[HIP];
  for (const i of [EB, HB, EF, HF]) { o[i][0] = nk[0] + (P[i][0] - nk[0]) * k; o[i][1] = nk[1] + (P[i][1] - nk[1]) * k; }
  for (const i of [KB, FB, KF, FF]) o[i][0] = hp[0] + (P[i][0] - hp[0]) * k;
  return o;
}
// … carried more upright (c > 0: the head and chest up and back) or hunched (c < 0: forward and down), the hips and feet
// where they were. u: picture units a pose unit (1 for a pose as drawn; a placed pose's scale). Facing: dir.
export function carried(P, c, u = 1, dir = 1) {
  if (!c) return P;
  const o = P.map((p) => p.slice()), up = (P[NECK][1] - P[HIP][1]) < -3 * u; if (!up) return o; // (only a body that is up off the mat)
  for (const i of [HEAD, NECK, EB, HB, EF, HF]) { o[i][0] -= c * (i === HEAD ? 0.9 : 0.6) * u * dir; o[i][1] -= c * (i === HEAD ? 0.5 : 0.3) * u; }
  return o;
}
// a pose as an actor of this manner does it, this time: sized by their size and the jitter, carried by their carriage
export const styled = (P, m, j = null, u = 1, dir = 1) => carried(sized(P, (1 + 0.08 * (m?.size ?? 0)) * (j?.size ?? 1)), 0.8 * (m?.carriage ?? 0), u, dir);

