// The House's own things filmed for the TV: the very bodies the game shows (gear3d's drinks, made of the materials,
// in the room and its light, ui/dice3d.js), placed in a shot and filmed through a camera, and the picture put through
// the TV: brought down to its 160×120 and read in its six tones, dithered. Nothing here draws a thing itself.
//   shoot(scr, cast, cam, u)  cast: [{ spec (as gear3d takes it, or a die: { die: { type, mat }, n }), at, turn (degrees)
//                             or m (a 3×3 turn), scale }], cam: { at, look, fov (degrees, up and down), floor };
//                             u the shot's second (what lives in a body, its fizz, its flame, goes on in step with it).
//                             → false until every body is made (its shot shows its set alone till then, and the bodies
//                             are made in the background), or without a renderer (the headless checks)
//                             A pack ({ pack: a look, n }) is torn by the item's act(model) as it is filmed, and made
//                             whole again (a fresh one) when its renew(model) says; a trick's card ({ card: a trick, n }),
//                             or a piece of the page ({ page: key, make, w }), as the game itself draws it;
//                             pose: how far a wallet is open (0 … 1); sway: a coat's cloth, [body, sleeves, tie] angles
//   prop(kind, ...)           a few plain things to stand them on or pour into them: the bar top, a pour
import { TV_W as SW, TV_H as SH, LADDER } from '../pix.js';
import { bay } from './adkit.js';
import { domPicture } from '../domshot.js';
import { trickCard } from '../trickcard.js';

let G = null, asked = false, failed = false;
const BODIES = new Map(), LIFE = new Map();
const keyOf = (spec) => JSON.stringify(spec);
// the TV's cameras (ui/pix3d.js) measure their angle across; a film camera's is up and down: → degrees
export const vfov = (across) => (2 * Math.atan(Math.tan(across / 2) * (SH / SW)) * 180) / Math.PI;
function want() {
  if (asked || typeof document === 'undefined') return; asked = true;
  Promise.all([import('../gear3d.js'), import('../dice3d.js')]).then(async ([G3, D3]) => { await D3.load(); G = { G3, D3, T: D3.three() }; }).catch(() => { failed = true; });
}
// a body for its spec: made once (in the background), null till it is. A die ({ die: { type, mat }, n }) is the game's
// own die, the nth copy of it in the shot
function bodyFor(spec) {
  if (spec.pack) return packFor(spec);
  if (spec.card || spec.page) return pictureFor(spec);
  if (spec.die) { const k = `die|${spec.die.type}|${spec.die.mat}|${spec.n || 0}`; if (!BODIES.has(k)) BODIES.set(k, { root: G.D3.dieBody({ type: spec.die.type, mat: spec.die.mat, up: [] }) }); return BODIES.get(k); }
  const k = keyOf(spec); if (BODIES.has(k)) return BODIES.get(k);
  BODIES.set(k, null); G.G3.modelFor(spec).then((M) => BODIES.set(k, M)).catch(() => BODIES.delete(k)); return null;
}
// A foil pack ({ pack: its look, n }) is torn as it is filmed, so it cannot be torn back: each is one of a pair, the
// spare made in the background, swapped in when the shot wants it whole again (renew)
const PACKS = new Map();
function packFor(spec, renew = false) {
  const k = `pack|${spec.pack.name}|${spec.n || 0}`; let P = PACKS.get(k);
  const make = () => setTimeout(() => { try { P.spare = G.G3.packBody(spec.pack); } catch { /* no renderer */ } }, 0);
  if (!P) { P = { cur: null, spare: null }; PACKS.set(k, P); setTimeout(() => { try { P.cur = G.G3.packBody(spec.pack); } catch { P.failed = true; /* no renderer */ } make(); }, 0); return null; }
  if (renew && P.spare) { P.cur = P.spare; P.spare = null; make(); }
  return P.cur;
}
// A trick's card as the game prints it (ui/trickcard.js trickCard), or a piece of the game's page (spec.page: a key,
// spec.make: → the element, the Book as the game lists it), taken as a picture (ui/domshot.js) and put on a card of its
// own proportions, `spec.w` wide (a card 1.1): the very card, not a copy of it. Made in the background, once each.
function pictureFor(spec) {
  const k = spec.card ? `card|${spec.card.id}|${spec.card.foil ? 'f' : ''}${spec.card.rar || ''}|${spec.n || 0}` : `page|${spec.page}`; if (BODIES.has(k)) return BODIES.get(k);
  BODIES.set(k, null);
  domPicture(spec.card ? trickCard(spec.card, '') : spec.make()).then((cv) => { if (!cv) { BODIES.delete(k); return; }
    const T = G.T, map = new T.CanvasTexture(cv), w = spec.w ?? 1.1; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const root = new T.Mesh(new T.PlaneGeometry(w, (w * cv.height) / cv.width), new T.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.08, transparent: true }));
    BODIES.set(k, { root }); }).catch(() => BODIES.delete(k));
  return null;
}
// ---------- props ----------
const PROPS = new Map();
export function prop(kind, color = '#ffffff') {
  if (!G) return null; const k = `${kind}|${color}`; if (PROPS.has(k)) return PROPS.get(k); const T = G.T; let root;
  if (kind === 'rod') { root = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 60, 12), new T.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.25, metalness: 0.9 })); root.geometry.rotateZ(Math.PI / 2); } // (a closet's rail, polished, running on and on)
  else if (kind === 'bar') { root = new T.Mesh(new T.PlaneGeometry(30, 12), new T.MeshStandardMaterial({ color: 0x2a1f36, roughness: 0.22, metalness: 0.55 })); root.geometry.rotateX(-Math.PI / 2); }
  else { const g = new T.CylinderGeometry(0.055, 0.075, 1, 16); g.translate(0, -0.5, 0); root = new T.Mesh(g, new T.MeshStandardMaterial({ color, emissive: new T.Color(color).multiplyScalar(0.35), roughness: 0.1, metalness: 0, transparent: true, opacity: 0.9 })); } // (a pour: a column of the drink, its top at the item's place, one unit long: scaled to its fall)
  PROPS.set(k, root); return root;
}
// ---------- the TV pass ----------
const FW = SW * 2, FH = SH * 2; let small = null;
function toTV(scr, canvas) {
  if (!small) { const c = document.createElement('canvas'); c.width = SW; c.height = SH; small = c.getContext('2d', { willReadFrequently: true }); small.imageSmoothingQuality = 'high'; }
  small.clearRect(0, 0, SW, SH); small.drawImage(canvas, 0, 0, SW, SH); const d = small.getImageData(0, 0, SW, SH).data;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = y * SW + x, a = d[i * 4 + 3] / 255, b = bay(x, y); if (a < 0.06 || (a < 0.7 && b > a / 0.7)) continue; // (where the picture is see-through, what is behind it shows, dithered in)
    const l = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255 / Math.max(0.25, a);
    scr.px[i] = LADDER[Math.max(0, Math.min(5, Math.floor((1 - Math.min(1, l) ** 1.25) * 5.8 + b)))];
  }
}
// ---------- a shot ----------
export function shoot(scr, cast, cam, u) {
  want(); if (!G || failed) return false;
  const items = []; let ready = true;
  for (const c of cast) { let M = c.root ? { root: c.root } : bodyFor(c.spec); if (M && c.renew?.(M)) M = packFor(c.spec, true); if (!M) { ready = false; continue; } items.push({ ...c, M }); }
  for (const it of items) it.act?.(it.M); // (what is done to it in the shot: a pack torn, crumpled up)
  if (!ready) return false;
  for (const it of items) { // (its life, in step with the shot: fizz rising, a flame flickering)
    const M = it.M; if (!M.frame || !M.live) continue; const k = keyOf(it.spec), L = LIFE.get(k) || { S: M.state(), u: -1 }; LIFE.set(k, L);
    const dt = L.u < 0 || u < L.u || u - L.u > 0.5 ? 1 / 12 : u - L.u; L.u = u; M.frame(L.S, dt, it.spec?.kind === 'drink' ? new DOMMatrix().rotateSelf(-28, it.turn?.[1] || 0, 0) : new DOMMatrix().rotateSelf(...(it.turn || [0, 0, 0])));
  }
  for (const it of items) { if (it.pose != null) it.M.pose?.(it.pose); if (it.sway) it.M.sway?.set(...it.sway); } // (a wallet opened so far; a coat's cloth swung so: [its body, its sleeves, its tie] as the shot moves it)
  toTV(scr, G.D3.filmGroups(items.map((it) => ({ root: it.M.root, at: it.at, turn: it.turn, m: it.m, scale: it.scale })), { w: FW, h: FH, ...cam }));
  for (const it of items) { if (it.sway) it.M.sway?.set([0, 0, 0], [0, 0, 0], [0, 0, 0]); if (it.pose != null) it.M.pose?.(0); } // (left as the shop shows it)
  return true;
}
// whether the bodies can be filmed at all here (a renderer, a page)
export const canFilm = () => (want(), !failed && typeof document !== 'undefined');
// whether nothing asked to be filmed is still loading (a shot drawn now is the shot as it will stay: TV-16's reels)
export const filmedIdle = () => !asked || failed || typeof document === 'undefined' || (!!G && [...BODIES.values()].every((b) => b !== null) && [...PACKS.values()].every((p) => p.cur || p.failed));
