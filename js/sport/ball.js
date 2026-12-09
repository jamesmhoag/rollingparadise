// One ball (docs/VARIETY.md, Stage B: BP-1 – BP-3), shared by every sport that has one, and by the sims as much as the
// drawing: where a ground ball hops and stops, a ball dropping short of a fielder, a miss off the iron. Deterministic:
// the same start, the same flight, so a sim and its broadcast agree, and a replay is the same.
//
// A ball goes along a line (r: how far along, from where it set off) and up (h); the sport turns that into its own
// world (a kick's direction, a shot's line). It flies under gravity, the air's drag and its spin (topspin dips it,
// backspin floats it); off a surface it keeps a share of its pace up (the surface's bounce, the ball's own) and loses
// some along (the surface's grip), its spin trading with its pace (topspin kicks on, backspin checks), each hop lower
// and shorter, then it rolls and slows to a stop by the surface. Units: the sport's own (feet in all of them so far),
// seconds; g is in feet a second a second.
export const G = 32;

// the balls: radius, the air's drag on it (per foot), how lively it is (×the surface's bounce), how much it holds its spin
export const BALLS = {
  kickball: { r: 0.42, drag: 0.0016, live: 1.12, spinKeep: 0.45, rolls: 0.3 }, // (a rubber playground ball: bouncy, light; it rolls on far further than the surfaces' roll (set for a football on a pitch): a 10" ball pumped hard on short grass or a dragged infield slows about 4–6 ft/s², as a match ball on the FIFA roll test does)
  globall: { r: 0.36, drag: 0.0009, live: 1, spinKeep: 0.55 },
  hoops: { r: 0.4, drag: 0.0006, live: 1.05, spinKeep: 0.5 },
};
// the surfaces: bounce (the share of the pace down kept up), grip (how much of the pace along a bounce takes), roll (how
// fast a rolling ball slows, ft/s²), bite (how much spin turns into pace off it)
export const SURFACES = {
  dirt: { bounce: 0.58, grip: 0.3, roll: 14, bite: 0.5 }, // (the infield: true, a little quick)
  grass: { bounce: 0.48, grip: 0.42, roll: 20, bite: 0.35 }, // (the outfield, the pitch)
  worn: { bounce: 0.4, grip: 0.5, roll: 21, bite: 0.3 }, // (a goalmouth, a base path's edge: dead)
  wood: { bounce: 0.76, grip: 0.18, roll: 3, bite: 0.6 }, // (hardwood)
  rim: { bounce: 0.55, grip: 0.25, roll: 0, bite: 0.4 },
  glass: { bounce: 0.62, grip: 0.12, roll: 0, bite: 0.2 },
  mat: { bounce: 0.2, grip: 0.7, roll: 30, bite: 0.1 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// A ball's path. o: { v: speed (ft/s), el: its angle up off the line (radians; negative: down, as a ball landing),
// spin: −1 (all backspin) … 1 (all topspin), ball: BALLS[…], surf: (r) → a SURFACES name (what is under it at r), h0: how
// high it starts, wall: an r it cannot pass (a fence, a board: it stops there, its height then kept as wallH), max: secs }
// → { t: [], r: [], h: [], hops: [{ t, r }] (each bounce), still: when it stopped hopping and rolled, stop: { t, r }, wallH }
export function path(o) {
  const B = o.ball || BALLS.kickball, dt = 1 / 120, surf = o.surf || (() => 'grass');
  let r = 0, h = o.h0 ?? B.r, vr = o.v * Math.cos(o.el || 0), vh = o.v * Math.sin(o.el || 0), spin = clamp(o.spin ?? 0, -1, 1), t = 0, rolling = false, still = null, wallH = null;
  const out = { t: [0], r: [0], h: [h], hops: [], still: null, stop: null, wallH: null };
  while (t < (o.max ?? 14)) {
    if (!rolling) {
      const sp = Math.hypot(vr, vh), dr = B.drag * sp;
      vr -= vr * dr * dt; vh -= (G * (1 + 0.25 * spin) + vh * dr) * dt; // (topspin pulls it down, backspin holds it up)
      r += vr * dt; h += vh * dt;
      if (h <= B.r && vh < 0) { // a bounce
        const S = SURFACES[surf(r)] || SURFACES.grass, down = -vh;
        vh = down * S.bounce * B.live * (1 - 0.18 * spin); // (topspin skids it on low; backspin sits it up)
        vr = Math.max(0, vr - S.grip * (1 + S.bounce) * down * 0.35 + spin * S.bite * down * 0.4); // (the grip takes pace along; the spin gives or takes)
        spin *= B.spinKeep; h = B.r; out.hops.push({ t, r });
        if (vh < 2.2) { rolling = true; vh = 0; still = t; }
      }
    } else { const S = SURFACES[surf(r)] || SURFACES.grass; vr = Math.max(0, vr - S.roll * (B.rolls ?? 1) * dt); r += vr * dt; }
    t += dt;
    if (o.wall != null && r >= o.wall) { r = o.wall; wallH = h; out.t.push(t); out.r.push(r); out.h.push(h); out.stop = { t, r }; break; }
    out.t.push(t); out.r.push(r); out.h.push(h);
    if (rolling && vr <= 0) { out.stop = { t, r }; break; }
  }
  out.still = still ?? t; out.stop ||= { t, r }; out.wallH = wallH;
  return out;
}
// where the ball is t seconds in → [r, h] (at rest once it has stopped)
export function at(P, t) {
  if (t <= 0) return [0, P.h[0]];
  const n = P.t.length; if (t >= P.t[n - 1]) return [P.r[n - 1], P.h[n - 1]];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.t[m] <= t) lo = m; else hi = m; }
  const u = (t - P.t[lo]) / (P.t[hi] - P.t[lo]); return [P.r[lo] + (P.r[hi] - P.r[lo]) * u, P.h[lo] + (P.h[hi] - P.h[lo]) * u];
}
// when it first gets r along (Infinity if it never does)
export function tAt(P, r) {
  const n = P.r.length; if (r <= 0) return 0; if (r > P.r[n - 1]) return Infinity;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.r[m] < r) lo = m; else hi = m; }
  const d = P.r[hi] - P.r[lo]; return P.t[lo] + (d > 0 ? ((r - P.r[lo]) / d) * (P.t[hi] - P.t[lo]) : 0);
}
// how it is bouncing at t: { rolling, phase: 0 … 1 through the hop it is in (0 just off the ground), rising, h }
export function hopAt(P, t) {
  const [, h] = at(P, t);
  if (t >= P.still) return { rolling: true, phase: 1, rising: false, h };
  let i = -1; while (i + 1 < P.hops.length && P.hops[i + 1].t <= t) i++;
  const t0 = i >= 0 ? P.hops[i].t : 0, t1 = i + 1 < P.hops.length ? P.hops[i + 1].t : P.still, phase = clamp((t - t0) / Math.max(1e-3, t1 - t0), 0, 1);
  return { rolling: false, phase, rising: phase < 0.5, h };
}
// how hard a ball is to take cleanly as it is at t (1: an ordinary roller): a short hop (just off the ground) is hard,
// an in-between hop (rising at the waist) the hardest, a long hop (coming down) easy, a roller easiest; and harder the
// faster it is still going
export function hardness(P, t) {
  const hp = hopAt(P, t), n = P.t.length, i = Math.min(n - 1, Math.max(1, Math.round(t * 120))), v = Math.abs(P.r[i] - P.r[i - 1]) * 120;
  const hop = hp.rolling ? 0.7 : hp.phase < 0.15 ? 1.7 : hp.phase < 0.5 ? 2.3 : 0.9;
  return hop * clamp(0.6 + v / 90, 0.6, 1.6);
}
// a path kept (the drawing asks for the same one many times a second): by its start, made once
const PATHS = new Map();
export function pathOf(o) {
  const key = `${o.v.toFixed(3)}|${(o.el || 0).toFixed(4)}|${(o.spin ?? 0).toFixed(3)}|${o.key || ''}|${o.wall ?? ''}|${o.h0 ?? ''}`;
  let P = PATHS.get(key); if (!P) { P = path(o); if (PATHS.size > 400) PATHS.clear(); PATHS.set(key, P); } return P;
}
