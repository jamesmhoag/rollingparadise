// Framing round the graphics (docs/BROADCAST-POLISH.md, A-13): the broadcast's graphics stay where they are, the way a
// network's do; the camera operator frames the play clear of them. composeAround() takes a camera and who is in the
// shot and, when one of them would be under a graphic band (the bug along the top, the bar or the call's strip along
// the bottom), pitches the camera just enough to bring them out from under it: a figure's head clear of the top band,
// its middle (its head, in a close-up) clear of the bottom one. It moves as they move, so it never jumps; one already
// cut by the picture's own edge is past it, not under a graphic, and is left alone. When both bands are crowded it
// does nothing (the shot is too tight to be helped by an aim; open it out instead).
import { camera, onScreen } from './pix3d.js';

// the camera pitched by a (radians; > 0: down, the picture's contents going up)
export function tilt(c, a) {
  if (!a) return c;
  const ca = Math.cos(a), sa = Math.sin(a), f = [0, 1, 2].map((i) => c.f[i] * ca - c.u[i] * sa), fov = 2 * Math.atan(c.w / 2 / c.F);
  const t = camera(c.at, [c.at[0] + f[0] * 10, c.at[1] + f[1] * 10, c.at[2] + f[2] * 10], fov, c.w, c.h);
  for (const k of Object.keys(c)) if (!(k in t)) t[k] = c[k];
  return t;
}
// figs: [{ foot: [x, y, z] (the world), tall (their height in the world) }]; o: { top (the first row clear of the top
// band), bot (the last row clear of the bottom band), close (a figure this many pixels tall is a close-up: its head is
// what must be clear), max (the most it may turn, radians) }
export function composeAround(c, figs, o = {}) {
  const top = o.top ?? 0, bot = o.bot ?? c.h, close = o.close ?? 40, max = o.max ?? 0.12;
  const span = (cam) => {
    let lo = Infinity, hi = -Infinity;
    for (const g of figs) {
      const f = onScreen(cam, g.foot); if (!f || f[0] < 0 || f[0] >= cam.w) continue;
      const h = (cam.F * g.tall) / f[2], head = f[1] - h, mid = h > close ? head + h * 0.08 : f[1] - h * 0.5;
      if (head >= -3 && head < cam.h) lo = Math.min(lo, head);
      if (mid <= cam.h + 3 && mid >= 0) hi = Math.max(hi, mid);
    }
    return [lo, hi];
  };
  const [lo, hi] = span(c); if (lo >= top && hi <= bot) return c;
  if (lo < top && hi > bot) return c;
  // (a pixel of the picture is about 1/F of a radian: aim by what is over, then once more by what is left)
  let a = 0;
  for (let n = 0; n < 3; n++) { const [l, h] = span(tilt(c, a)); const need = l < top ? -(top - l + 0.5) : h > bot ? h - bot + 0.5 : 0; if (!need) break; a = Math.max(-max, Math.min(max, a + need / c.F)); }
  const t = tilt(c, a), [l2, h2] = span(t); if ((lo < top && h2 > bot) || (hi > bot && l2 < top)) return c; // (fixing one band broke the other: leave it)
  // (and never at the cost of anyone in the picture: a figure that was in it, any of it, stays in it, as much of it)
  const shown = (cam) => figs.reduce((n, g) => { const f = onScreen(cam, g.foot); if (!f || f[0] < 0 || f[0] >= cam.w) return n; const head = f[1] - (cam.F * g.tall) / f[2]; return n + Math.max(0, Math.min(cam.h, f[1]) - Math.max(0, head)); }, 0);
  if (shown(t) < shown(c) * 0.97) return c;
  return t;
}
