// A side's badge (docs/BOOKIE.md, PO-8): the mark a graphic puts beside a side's name and its scores, the same
// everywhere it is shown. A shield in the side's kit (its shirt's tone, its pattern in the other) with its three
// letters across it; small, a roundel with its first letter. One place to draw it, so the teams' own logos (their
// animals and styled letters, to come) change it everywhere at once.
//   team: { code, kit: { shirt: 'light' | 'dark', pattern } } (a club, a team); h: its height in pixels (7 and up)
import { W, E, S, K, H, M, textWidth } from './pix.js';

export function badge(scr, x, y, h, team) {
  if (!team) return 0;
  const dark = team.kit?.shirt === 'dark', fill = dark ? K : W, trim = dark ? H : E, ink = dark ? W : K, pat = team.kit?.pattern, code = String(team.code || '').toUpperCase();
  if (h < 11) { // (a roundel: its first letter)
    const r = Math.floor(h / 2), cx = x + r, cy = y + r; scr.disc(cx, cy, r, trim); scr.disc(cx, cy, r - 1, fill); scr.text(code[0] || '', cx - 1, cy - 2, ink); return r * 2 + 1;
  }
  // (a shield: square shoulders, the sides drawn in to a point; its pattern under the letters; a rim in the other tone)
  const w = Math.max(textWidth(code) + 6, Math.round(h * 0.9)), body = Math.round(h * 0.62);
  const half = (yy) => (yy < body ? w / 2 : (w / 2) * (1 - (yy - body) / (h - body + 0.5)));
  for (let yy = 0; yy < h; yy++) { const hw = half(yy); if (hw < 0.5) continue; const x0 = Math.round(x + w / 2 - hw), x1 = Math.round(x + w / 2 + hw);
    scr.rect(x0, y + yy, x1 - x0, 1, trim);
    if (yy > 0 && yy < h - 1 && x1 - x0 > 2) for (let xx = x0 + 1; xx < x1 - 1; xx++) { const st = pat === 'stripes' ? Math.floor((xx - x) / 3) % 2 === 1 : pat === 'hoops' ? Math.floor(yy / 3) % 2 === 1 : pat === 'halves' ? xx > x + w / 2 : pat === 'sash' ? Math.abs((xx - x) - yy) < 2 : false; scr.set(xx, y + yy, st ? trim : fill); } }
  const ty = y + Math.round(body / 2) - 2, tw = textWidth(code); scr.rect(Math.round(x + (w - tw) / 2) - 1, ty - 1, tw + 2, 7, fill); scr.text(code, Math.round(x + (w - tw) / 2), ty, ink);
  return w;
}
void S; void M;
