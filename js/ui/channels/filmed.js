// The House's own things filmed for the TV: the very bodies the game shows (gear3d's drinks, made of the materials,
// in the room and its light, ui/dice3d.js), placed in a shot and filmed through a camera, and the picture put through
// the TV: brought down to its 160×120 and read in its six tones, dithered. Nothing here draws a thing itself.
//   shoot(scr, cast, cam, u)  cast: [{ spec (as gear3d takes it, or a die: { die: { type, mat }, n }), at, turn (degrees)
//                             or m (a 3×3 turn), scale }], cam: { at, look, fov (degrees, up and down), floor };
//                             u the shot's second (what lives in a body, its fizz, its flame, goes on in step with it).
//                             → false until every body is made (its shot shows its set alone till then, and the bodies
//                             are made in the background), or without a renderer (the headless checks)
//   prop(kind, ...)           a few plain things to stand them on or pour into them: the bar top, a pour
import { TV_W as SW, TV_H as SH, LADDER } from '../pix.js';
import { bay } from './adkit.js';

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
  if (spec.die) { const k = `die|${spec.die.type}|${spec.die.mat}|${spec.n || 0}`; if (!BODIES.has(k)) BODIES.set(k, { root: G.D3.dieBody({ type: spec.die.type, mat: spec.die.mat, up: [] }) }); return BODIES.get(k); }
  const k = keyOf(spec); if (BODIES.has(k)) return BODIES.get(k);
  BODIES.set(k, null); G.G3.modelFor(spec).then((M) => BODIES.set(k, M)).catch(() => BODIES.delete(k)); return null;
}
// ---------- props ----------
const PROPS = new Map();
export function prop(kind, color = '#ffffff') {
  if (!G) return null; const k = `${kind}|${color}`; if (PROPS.has(k)) return PROPS.get(k); const T = G.T; let root;
  if (kind === 'bar') { root = new T.Mesh(new T.PlaneGeometry(30, 12), new T.MeshStandardMaterial({ color: 0x2a1f36, roughness: 0.22, metalness: 0.55 })); root.geometry.rotateX(-Math.PI / 2); }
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
  for (const c of cast) { const M = c.root ? { root: c.root } : bodyFor(c.spec); if (!M) { ready = false; continue; } items.push({ ...c, M }); }
  if (!ready) return false;
  for (const it of items) { // (its life, in step with the shot: fizz rising, a flame flickering)
    const M = it.M; if (!M.frame || !M.live) continue; const k = keyOf(it.spec), L = LIFE.get(k) || { S: M.state(), u: -1 }; LIFE.set(k, L);
    const dt = L.u < 0 || u < L.u || u - L.u > 0.5 ? 1 / 12 : u - L.u; L.u = u; M.frame(L.S, dt, new DOMMatrix().rotateSelf(-28, it.turn?.[1] || 0, 0));
  }
  toTV(scr, G.D3.filmGroups(items.map((it) => ({ root: it.M.root, at: it.at, turn: it.turn, m: it.m, scale: it.scale })), { w: FW, h: FH, ...cam }));
  return true;
}
// whether the bodies can be filmed at all here (a renderer, a page)
export const canFilm = () => (want(), !failed && typeof document !== 'undefined');
