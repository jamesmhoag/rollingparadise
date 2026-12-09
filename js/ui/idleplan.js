// A figure standing about, as a plan of acts (docs/ANIMATION.md AN-7, AN-8): each its own order and pace of them from a
// seed, never the same act twice running, one eased into the next. Shared by Kickball's fielders (kbmoves.js) and
// Grid Iron's players, sideline and officials (gridmoves.js); each sport says what its acts are and how each moves.

export const hsh = (n) => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
export const smooth = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
// a mix of two poses for the picture (w of b): the eleven points mixed, the rig's own pair carried for the rig to mix
export function mixOld(a, b, w) { if (w <= 0.001) return a; if (w >= 0.999) return b; const o = a.map((p, i) => [p[0] + (b[i][0] - p[0]) * w, p[1] + (b[i][1] - p[1]) * w]); o.free = true; o.pitch = (w < 0.5 ? a : b).pitch; o.pair = [a, b, w]; return o; }
// a plan: acts [[name, weight]], n of them in turn, each dur0 + durV × (0 … 1) seconds; kept by key
const PLANS = new Map();
export function planOf(key, seed, acts, { n = 14, dur0 = 2.2, durV = 2.6 } = {}) {
  let S = PLANS.get(key); if (S) return S;
  const tot = acts.reduce((a, x) => a + x[1], 0), list = []; let t = 0, prev = null;
  for (let i = 0; i < n; i++) { let r = hsh(seed * 13.1 + i * 7.7) * tot, act = acts[0][0]; for (const [a, w] of acts) { if ((r -= w) < 0) { act = a; break; } }
    if (act === prev) act = acts.find(([a]) => a !== prev)[0]; // (never the same act twice running)
    const dur = dur0 + durV * hsh(seed * 5.3 + i * 3.1); list.push({ t, act, dur }); t += dur; prev = act; }
  S = { list, period: t }; PLANS.set(key, S); if (PLANS.size > 600) PLANS.delete(PLANS.keys().next().value); return S;
}
// the plan played at sec: actAt(act, τ into it, his pace k) → a pose; the last act eased into this one over BL seconds
export function playPlan(S, sec, seed, actAt, BL = 0.5) {
  const k = 0.85 + 0.3 * hsh(seed * 2.9), t = (((sec * k) % S.period) + S.period) % S.period;
  let i = S.list.length - 1; while (i > 0 && S.list[i].t > t) i--;
  const cur = S.list[i], prev = S.list[(i + S.list.length - 1) % S.list.length], tau = t - cur.t, now = actAt(cur.act, tau, k);
  return { pose: tau < BL ? mixOld(actAt(prev.act, prev.dur + tau, k), now, smooth(tau / BL)) : now, act: cur.act };
}
