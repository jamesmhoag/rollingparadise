// GT-4c, GT-4d a player's shirt print, for any sport's figure: his number and his kind (or the club's name), cut in the
// club's own face or the TV's letters as the club's kit says, the club's mark (its mascot bare, in the TV's greens),
// the tone that stands off the shirt and the one for an outline, where it all goes (team.kit.print) and the pattern's
// repeat (scale, width). Made once a player and kit (the same object every frame).
import { W, S, M, H } from './pix.js';
import { logoMask, logoSpec, faceOf, wordShape } from '../content/gridlogos.js';
import { toneOfPart } from './marks.js';

const PRINTS = new Map(), MARKS = new Map();
// the club's mark as a function of where on it a point is (0 … 1 across and down) → its tone or null
const markOf = (team) => { const k = team.key ?? team.code; if (!MARKS.has(k)) MARKS.set(k, (u, v) => { if (u < 0 || v < 0 || u >= 1 || v >= 1) return null; const g = logoMask(logoSpec(team), 8, { bare: true })[Math.floor(v * 8) * 8 + Math.floor(u * 8)]; return g ? toneOfPart(team, g) : null; }); return MARKS.get(k); };
// team: its club; p: the player ({ num, animal }); light: his shirt the light one
export function printFor(team, p, light) {
  if (!team || !p) return null; const kit = team.kit || {}, L = kit.print || {}, kin = String(p.animal || '').toUpperCase().slice(0, 3), nick = String(team.nick || '').toUpperCase();
  const key = `${team.key ?? team.code}:${team.code}:${nick}:${p.num}:${p.animal}:${light ? 1 : 0}:${JSON.stringify(kit)}`; let o = PRINTS.get(key); if (o) return o;
  const face = L.face === 'tv' ? null : L.face && L.face !== 'club' ? L.face : faceOf(team.key ?? team.code), shape = (str) => (face && str ? wordShape(str, face) : null);
  o = { num: p.num, kin, nick, tone: light ? S : W, edge: light ? M : H, mark: markOf(team), kinShape: shape(kin), nickShape: L.name === 'nick' ? shape(nick) : null, numShape: p.num != null ? shape(String(p.num)) : null, layout: L, scale: kit.scale ?? 1, width: kit.width ?? 1 };
  PRINTS.set(key, o); if (PRINTS.size > 600) PRINTS.delete(PRINTS.keys().next().value); return o;
}
