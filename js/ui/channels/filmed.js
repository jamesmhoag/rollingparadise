// The House's own things filmed for the TV: the very bodies the game shows (gear3d's drinks, made of the materials,
// in the room and its light, ui/dice3d.js), placed in a shot and filmed through a camera, and the picture put through
// the TV: brought down to its 160×120 and read in its six tones, dithered. Nothing here draws a thing itself.
//   shoot(scr, cast, cam, u)  cast: [{ spec (as gear3d takes it, or a die: { die: { type, mat }, n }), at, turn (degrees)
//                             or m (a 3×3 turn), scale }], cam: { at, look, fov (degrees, up and down), floor };
//                             u the shot's second (what lives in a body, its fizz, its flame, goes on in step with it).
//                             → false until every body is made (its shot shows its set alone till then, and the bodies
//                             are made in the background), or without a renderer (the headless checks)
//                             A pack ({ pack: a look, n }) is torn by the item's act(model) as it is filmed, and made
//                             whole again (a fresh one) when its renew(model) says; a card ({ card: a trick's id, n });
//                             pose: how far a wallet is open (0 … 1); sway: a coat's cloth, [body, sleeves, tie] angles
//   prop(kind, ...)           a few plain things to stand them on or pour into them: the bar top, a pour
import { TV_W as SW, TV_H as SH, LADDER } from '../pix.js';
import { bay } from './adkit.js';
import * as D from '../../data.js';
import { FONTS } from '../../content/assets.js';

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
  if (spec.card) { const k = `card|${spec.card}|${spec.n || 0}`; if (!BODIES.has(k)) BODIES.set(k, { root: cardBody(spec.card) }); return BODIES.get(k); }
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
// a trick card as the House prints it: its type's colour along its top, the trick's art, its name in script, and the
// card's back on its back. → a body (two faces), one for each card in the shot
function cardBody(id) {
  const T = G.T, def = D.TRICKS[id] || {}, col = D.TYPES[def.type]?.color || '#b98bff', w = 256, h = 356;
  const face = (back) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), r = 22;
    c.beginPath(); c.roundRect(0, 0, w, h, r); c.clip(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, back ? '#5a3a9a' : '#3a2f6e'); g.addColorStop(1, back ? '#2a1a58' : '#1d1440'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (back) { c.strokeStyle = 'rgba(201,166,255,.5)'; c.lineWidth = 3; for (let y = -h; y < h * 2; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + w * 0.7); c.moveTo(0, y + w * 0.7); c.lineTo(w, y); c.stroke(); } c.strokeStyle = '#c9a6ff'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); }
    else { c.fillStyle = col; c.fillRect(0, 0, w, 22); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
      const cx = w / 2, cy = 128; c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 64, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 44, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `64px "${FONTS.script.family}"`; c.fillText(def.name || '', cx, 268, w - 24); c.fillStyle = col; c.font = `700 22px "${FONTS.display.family}"`; c.fillText(String(D.TYPES[def.type]?.name || '').toUpperCase(), cx, 316); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: 0.1, transparent: true }); };
  const geo = new T.PlaneGeometry(1.24, 1.72), root = new T.Group(), front = new T.Mesh(geo, face(false)), back = new T.Mesh(geo, face(true)); back.rotation.y = Math.PI; root.add(front, back); return root;
}
// ---------- props ----------
const PROPS = new Map();
export function prop(kind, color = '#ffffff') {
  if (!G) return null; const k = `${kind}|${color}`; if (PROPS.has(k)) return PROPS.get(k); const T = G.T; let root;
  if (kind === 'book') { // (your book of tricks, open: two leather boards, the pages on them, the spine between)
    root = new T.Group(); const leather = new T.MeshStandardMaterial({ color: 0x3a1f5e, roughness: 0.55, metalness: 0.1 }), paper = new T.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.85 }), gilt = new T.MeshStandardMaterial({ color: 0xe8c35a, roughness: 0.3, metalness: 0.9 });
    for (const sd of [-1, 1]) { const board = new T.Mesh(new T.BoxGeometry(3.05, 0.08, 3.95), leather); board.position.set(sd * 1.55, 0, 0); board.rotation.z = sd * 0.02; const pages = new T.Mesh(new T.BoxGeometry(2.85, 0.14, 3.75), paper); pages.position.set(sd * 1.5, 0.1, 0); pages.rotation.z = sd * 0.02; const edge = new T.Mesh(new T.BoxGeometry(2.95, 0.02, 0.05), gilt); edge.position.set(sd * 1.52, 0.06, 1.96); root.add(board, pages, edge); }
    const spine = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 3.95, 16), leather); spine.rotation.x = Math.PI / 2; spine.position.y = -0.04; root.add(spine); }
  else if (kind === 'slot') { root = new T.Mesh(new T.PlaneGeometry(1.24, 1.72), new T.MeshStandardMaterial({ color: 0xd8cdb2, roughness: 0.9 })); root.geometry.rotateX(-Math.PI / 2); } // (a slot in the book with no trick in it yet)
  else if (kind === 'rod') { root = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 60, 12), new T.MeshStandardMaterial({ color: 0xc9c2b0, roughness: 0.25, metalness: 0.9 })); root.geometry.rotateZ(Math.PI / 2); } // (a closet's rail, polished, running on and on)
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
