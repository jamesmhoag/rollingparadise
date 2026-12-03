// Wallets, jackets and drinks as bodies, made of the materials (ui/dice3d.js): the very material a die of it has, in the same
// room and light, on the piece's own form. Nothing here knows a material by name: a part is a shape, and what it is
// made of is whatever its look says (content/finishes.js), so any material a die can be, a wallet or a jacket can be,
// and tuning a material once tunes it everywhere.
//
//   sewn()    the one way a part gets its form: outlines (in the px of the piece's own drawing) made into one padded
//             surface, each panel swelling toward its middle and meeting the next in a seam (one panel: a pillow)
//   folding() a sheet folded along lines: a wallet is one sheet, and opening it unfolds it
//   models    walletModel, jacketModel and drinkModel: the parts, and a pose (how far a wallet is unfolded)
//   embody()  puts a model on its element: a picture at rest, drawn live while it opens or turns under the pointer or
//             in the hand. What a wallet holds stays the real cards and passes, lying in the pockets of the picture.
// Without WebGL the drawn pieces (ui/gear.js) stand as they are.
import { load, three, body, renderGroup, inTwo, marked, symbolAt } from './dice3d.js';
import { shade } from '../util.js';
import { unfold } from './thing.js';
import { SYMBOLS } from './symbols.js';
import { drinkModel, VIEW_FROM } from './drink3d.js';
import { FINISHES } from '../content/finishes.js';
import { FONTS } from '../content/assets.js';
// a canvas font in one of the game's faces (content/assets.js), the fallback after it
const faceOf = (id, fallback) => `${FONTS[id] ? `"${FONTS[id].family}", ` : ''}${fallback}`;

let T = null;
const U = 1 / 40; // scene units per px of a piece's own drawing: a wallet sits in the room about as large as a die

// ---------- outlines (px, y down, as the pieces are drawn) ----------
// an SVG path of M L Q C Z (absolute) as points
export function outline(d, seg = 7) {
  const out = [], tok = d.match(/[MLHVQCZ]|-?\d*\.?\d+/g) || []; let i = 0, cmd = '', x = 0, y = 0; const num = () => parseFloat(tok[i++]);
  const curve = (f) => { for (let k = 1; k <= seg; k++) out.push(f(k / seg)); [x, y] = out[out.length - 1]; };
  while (i < tok.length) {
    if (/[MLHVQCZ]/.test(tok[i])) { cmd = tok[i++]; if (cmd === 'Z') continue; }
    if (cmd === 'M' || cmd === 'L') { x = num(); y = num(); out.push([x, y]); cmd = 'L'; }
    else if (cmd === 'H') { x = num(); out.push([x, y]); } else if (cmd === 'V') { y = num(); out.push([x, y]); } // (a line across, or down: the necktie's knot is drawn with one)
    else if (cmd === 'Q') { const [a, b, c, d2] = [num(), num(), num(), num()], x0 = x, y0 = y; curve((t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * a + t * t * c, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * b + t * t * d2]); }
    else if (cmd === 'C') { const [a, b, c, d2, e, f] = [num(), num(), num(), num(), num(), num()], x0 = x, y0 = y, B = (t, p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3; curve((t) => [B(t, x0, a, c, e), B(t, y0, b, d2, f)]); }
    else i++;
  }
  const [fx, fy] = out[0], [lx, ly] = out[out.length - 1]; if (Math.hypot(fx - lx, fy - ly) < 1e-6) out.pop();
  return out;
}
// a rounded rectangle; r: one radius, or [top-left, top-right, bottom-right, bottom-left]
export function rrect(x, y, w, h, r = 0) {
  const R = (Array.isArray(r) ? r : [r, r, r, r]).map((v) => Math.max(0, Math.min(v, w / 2, h / 2))), out = [];
  const arc = (cx, cy, rad, a0) => { if (rad < 0.05) return out.push([cx, cy]); for (let k = 0; k <= 5; k++) { const a = a0 + (k / 5) * Math.PI / 2; out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
  arc(x + R[0], y + R[0], R[0], Math.PI); arc(x + w - R[1], y + R[1], R[1], -Math.PI / 2); arc(x + w - R[2], y + h - R[2], R[2], 0); arc(x + R[3], y + h - R[3], R[3], Math.PI / 2);
  return out;
}
const mirrored = (pts, about = 0) => pts.map(([x, y]) => [2 * about - x, y]).reverse();

// ---------- the sewn body ----------
// The one way a part gets its form. Panels (outlines in the px of the piece's drawing, y down) lie side by side as
// one padded surface: each swells toward its own middle and they meet in seams, the way sewn cloth or leather does.
// A single panel is a pillow; several are a garment.
//   depth: the slab · bevel: how round its edge is · puff: how far a panel swells (a panel may give its own) ·
//   round: how far in from an edge the swell reaches (else half the width) · z: where the slab's middle lies ·
//   face: which side swells ('front', 'back', 'both') · under: how far the other side swells · seam: how far a seam stands above the edge (0: a deep valley) ·
//   ripple(x, y): folds added to the swell · grooves: [{ pts, depth, width }] lines pressed into it ·
//   grain: tiles per px · cells: how finely it is modelled · smooth: how far the swell is smoothed over · slab: false
//   gives only the swelling face (a second surface over the same panels), not a closed body
// → { parts: [the geometries of each panel], zAt(x, y): the front surface there, zBack(x, y): the back }
// a surface from its points, their place in the grain, and its triangles
const surface = (pos, uvs, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const up = (pts) => pts.map(([x, y]) => [x, -y]);
// every cell of a grid of points nx × ny cells, (nx + 1) to a row: its corners a, b (along), c, d (the next row)
const quads = (nx, ny, f) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; f(a, a + 1, c, c + 1); } };
// how far inside an outline a point is (less than 0: outside it)
const inside = (P) => (x, y) => { let inn = false, best = 1e9; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
  if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inn = !inn;
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return inn ? best : -best; };
const along = (P) => (x, y) => { let best = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return best; };
function sewn(panels, { depth = 3, puff = 2, bevel = 1, z = 0, face = 'front', round = null, seam = 0.5, ripple = null, grooves = [], grain = 0.04, cells = 42, smooth = 3, slab = true, under = 0 } = {}) {
  const Ps = panels.map((p) => up(p.pts)), cut = grooves.map((g) => ({ ...g, d: along(up(g.pts)) }));
  // (a point well outside a panel's box is far outside the panel: no need to measure)
  const sds = Ps.map((P) => { const f = inside(P), ax = Math.min(...P.map((p) => p[0])) - 6, bx = Math.max(...P.map((p) => p[0])) + 6, ay = Math.min(...P.map((p) => p[1])) - 6, by = Math.max(...P.map((p) => p[1])) + 6; return (x, y) => (x < ax || x > bx || y < ay || y > by ? -99 : f(x, y)); });
  const xs = Ps.flat().map((p) => p[0]), ys = Ps.flat().map((p) => p[1]), x0 = Math.min(...xs) - bevel, x1 = Math.max(...xs) + bevel, y0 = Math.min(...ys) - bevel, y1 = Math.max(...ys) + bevel;
  const reach = Ps.map((P, i) => panels[i].round ?? round ?? Math.min(Math.max(...P.map((p) => p[0])) - Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1])) - Math.min(...P.map((p) => p[1]))) / 2);
  // at a point: which panel it is on (a later panel lies over an earlier one), how far inside the whole it is, and its height
  const read = (x, y) => { let on = -1, all = -1e9; const s = sds.map((f) => f(x, y)); s.forEach((v, i) => { if (v > 0) on = i; if (v > all) all = v; });
    if (on < 0) { const e = Math.min(1, -all / bevel); return { on: s.indexOf(all), all, h: -bevel * (1 - Math.sqrt(1 - e * e)) }; }
    let d = all, near = -1, by = 1e9; s.forEach((v, i) => { if (i !== on && Math.abs(v) < by) { by = Math.abs(v); near = i; } }); d = Math.min(d, seam + by); // a seam: where another panel's edge runs
    const t = Math.min(1, d / reach[on]); let h = (panels[on].puff ?? puff) * Math.sin(t * Math.PI / 2) + (ripple ? ripple(x, y) * t : 0);
    for (const g of cut) h -= g.depth * Math.exp(-((g.d(x, y) / g.width) ** 2)) * Math.min(1, all / (g.width * 2));
    return { on, all, h, near, off: near < 0 ? 0 : s[near] }; };
  const top = z + depth / 2 + bevel, parts = panels.map(() => []);
  // the rim of an outline: its edge rounded over from one face to the other, in short lengths
  const rim = (P, most) => { const pts = [], area = P.reduce((t, [x, y], i) => t + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * y, 0), out = area > 0 ? 1 : -1;
    P.forEach(([ax, ay], i) => { const [bx, by] = P[(i + 1) % P.length], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / most)); for (let k = 0; k < m; k++) pts.push([ax + ((bx - ax) * k) / m, ay + ((by - ay) * k) / m]); });
    const A = 8, pos = [], uvs = [], idx = [], N = pts.length;
    pts.forEach(([x, y], i) => { const [px, py] = pts[(i + N - 1) % N], [qx, qy] = pts[(i + 1) % N], tx = qx - px, ty = qy - py, l = Math.hypot(tx, ty) || 1, nx2 = (out * ty) / l, ny2 = (-out * tx) / l;
      for (let a = 0; a <= A; a++) { const ang = (a / A - 0.5) * Math.PI, o = bevel * Math.cos(ang); pos.push(x + nx2 * o, y + ny2 * o, z + (a < A / 2 ? -1 : a > A / 2 ? 1 : 0) * (depth / 2) + bevel * Math.sin(ang)); uvs.push((x + y) * grain, (a / A) * grain * 4); } });
    for (let i = 0; i < N; i++) for (let a = 0; a < A; a++) { const p0 = i * (A + 1) + a, p1 = ((i + 1) % N) * (A + 1) + a; if (out > 0) idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1); else idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }
    return surface(pos, uvs, idx); };
  const step = Math.max(x1 - x0, y1 - y0) / cells, nx = Math.ceil((x1 - x0) / step), ny = Math.ceil((y1 - y0) / step), n = (nx + 1) * (ny + 1), D = new Float32Array(n), H = new Float32Array(n), ON = new Int8Array(n);
  const X = new Float32Array(n), Y = new Float32Array(n), at = (k) => [X[k], Y[k]]; // where grid point k is
  for (let k = 0; k < n; k++) { X[k] = x0 + (k % (nx + 1)) * step; Y[k] = y0 + Math.floor(k / (nx + 1)) * step; let r = read(X[k], Y[k]);
    // a point that falls beside a seam is moved onto it, so the seam runs clean through the surface and not in steps
    if (r.all > step && r.near >= 0 && Math.abs(r.off) < step * 0.5) { const f = sds[r.near], e = 0.2, gx = (f(X[k] + e, Y[k]) - f(X[k] - e, Y[k])) / (2 * e), gy = (f(X[k], Y[k] + e) - f(X[k], Y[k] - e)) / (2 * e), g2 = gx * gx + gy * gy || 1;
      X[k] -= (r.off * gx) / g2; Y[k] -= (r.off * gy) / g2; r = read(X[k], Y[k]); }
    // a point just outside the outline is drawn in onto it, so each face runs right out to its rim and nothing shows between
    if (r.all < 0 && r.all > -step * 1.5) { const f = (x, y) => Math.max(...sds.map((g) => g(x, y))), e = 0.2, gx = (f(X[k] + e, Y[k]) - f(X[k] - e, Y[k])) / (2 * e), gy = (f(X[k], Y[k] + e) - f(X[k], Y[k] - e)) / (2 * e), gl = Math.hypot(gx, gy) || 1;
      X[k] -= (r.all * gx) / gl; Y[k] -= (r.all * gy) / gl; const on = r.on; r = read(X[k], Y[k]); if (r.all < 0.05) r = { ...r, all: 0, h: 0, on: r.on < 0 ? on : r.on }; }
    D[k] = r.all; H[k] = r.h; ON[k] = r.on; }
  // smoothed over (the distance to an edge creases where two edges are as near: a pillow has no such creases), but never across a seam
  for (let pass = 0, B = new Float32Array(n); pass < smooth; pass++) { B.set(H);
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const k = j * (nx + 1) + i; if (D[k] <= 0.05) continue; let t = 0, c = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = k + a * (nx + 1) + b; if (ON[q] === ON[k]) { t += Math.max(0, B[q]); c++; } } H[k] = t / c; } }
  // one face of a panel: swelling, or flat (its edge rounded over either way)
  const dome = (side, on, swell) => { const pos = [], uvs = [], idx = [];
    for (let k = 0; k < n; k++) { const [x, y] = at(k), hgt = (swell || D[k] <= 0 ? H[k] : under * Math.min(1, D[k] / 6)) + 0.02; pos.push(x, y, side > 0 ? top + hgt : 2 * z - top - hgt); uvs.push(x * grain, y * grain); }
    quads(nx, ny, (a, b, c, d) => { if (Math.min(D[a], D[b], D[c], D[d]) < 0) return;
      const here = ON[a] === ON[b] && ON[b] === ON[c] && ON[c] === ON[d] ? ON[a] : read((X[a] + X[d]) / 2, (Y[a] + Y[d]) / 2).on; if (here !== on) return; /* (a cell on a seam: whichever panel its middle is on) */ if (side > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); });
    if (!idx.length) return null;
    return surface(pos, uvs, idx); };
  // the body is closed all round: both faces, and a rounded rim along each panel's outline. Every part of it is made
  // of points close together, so the whole can be folded (see folding) without a face cutting across the fold.
  const swells = (side) => face === 'both' || (side > 0 ? face === 'front' : face === 'back');
  panels.forEach((p, i) => { for (const side of [1, -1]) { if (!slab && !swells(side)) continue; const g = dome(side, i, swells(side)); if (g) { g.userData.inner = !swells(side); g.userData.side = side; parts[i].push(g); } } if (slab) parts[i].push(rim(Ps[i], step)); });
  const hAt = (x, y, side) => { const r = read(x, -y); return swells(side) || r.all <= 0 ? r.h : under * Math.min(1, r.all / 6); };
  return { parts, zAt: (x, y) => top + hAt(x, y, 1), zBack: (x, y) => 2 * z - top - hAt(x, y, -1) };
}
// one panel: a pillow
const soft = (pts, o = {}) => { const S = sewn([{ pts }], o); return { geoms: S.parts[0], zAt: S.zAt, zBack: S.zBack }; };
// a part: geometry made of a material in a colour (worn, while a worn piece is being made: see wear)
const part = (S, mat, color) => { const g = new T.Group(); for (const geo of S.geoms || [S]) { const b = body(geo, mat, color); if (WEAR.on) worn(b, geo, mat); g.add(b); } return g; };
// ---------- wear ----------
// A piece that has been used: rubbed pale and scuffed where it stands out and gets handled, its edges and seams (where
// the surface turns away), the tops of its swells (a wallet's knees, where what it holds pushes it out; a jacket's
// elbows and shoulders), fading in blotches and fine scratches rather than evenly. Worn hide goes paler and duller,
// worn cloth fades toward grey and goes fuzzy-matte. How worn each point is (the vertex's `wear`) comes from the shape:
// how far its surface turns from facing out, and how near it is to the top of its swell.
const WEAR = { on: false };
function wearOf(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, w = new Float32Array(n); let lo = Infinity, hi = -Infinity, nz = 0;
  for (let i = 0; i < n; i++) { const z = P.getZ(i); if (z < lo) lo = z; if (z > hi) hi = z; nz += N.getZ(i); }
  const span = hi - lo || 1, out = nz >= 0;
  for (let i = 0; i < n; i++) { const edge = 1 - Math.abs(N.getZ(i)), top = (out ? P.getZ(i) - lo : hi - P.getZ(i)) / span; w[i] = Math.min(1, Math.max(edge * 1.3, top ** 6 * 0.5)); }
  geo.setAttribute('wear', new T.Float32BufferAttribute(w, 1)); return geo;
}
const HIDES = ['leather', 'nappa', 'suede', 'croc', 'snake', 'dragon', 'vinyl', 'tape'];
function worn(grp, geo, mat) {
  if (!geo.attributes.normal || !geo.attributes.position) return; wearOf(geo); const hide = HIDES.includes(mat) ? 1 : 0, w = { amt: WEAR.amt ?? 0.5, fade: WEAR.fade ?? 0.75, scuff: WEAR.scuff ?? 0.5, tear: WEAR.tear ?? 0 };
  grp.traverse((m) => { if (!m.isMesh || !m.material || m.material.userData.worn) return; const M = m.material, prev = M.onBeforeCompile, key = M.customProgramCacheKey?.() || '';
    M.userData.worn = true;
    M.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
      sh.vertexShader = 'attribute float wear;\nvarying float vWear;\nvarying vec3 vWearAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = wear; vWearAt = position;');
      sh.fragmentShader = `varying float vWear;\nvarying vec3 vWearAt;
        float wh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        // (worn hardest at its stress points, its edges and seams and the tops of its swells, and from there less and
        // less to nothing in its hollows; over the open face of it only lightly: in blotches, streaks, scratches, scuffs)
        float wornHere() { float blot = wn(vWearAt * 0.11) * 0.55 + wn(vWearAt * 0.37) * 0.3 + wn(vWearAt * 1.3) * 0.15;
          float scratch = smoothstep(0.93, 1.0, abs(sin(dot(vWearAt.xy, vec2(0.83, 0.55)) * 1.7 + wn(vWearAt * 0.2) * 9.0))) * step(0.55, wn(vWearAt * 0.05 + 3.0));
          float zone = smoothstep(0.28, 0.78, wn(vWearAt * 0.035 + 7.0)), streak = wn(vec3(vWearAt.x * 0.5, vWearAt.y * 0.06, vWearAt.z * 0.5) + 3.0);
          float scuff = smoothstep(0.88, 0.95, wn(vWearAt * 0.8 + 11.0)) * zone;
          float stress = clamp(smoothstep(0.3, 0.85, vWear * mix(0.25, 1.6, zone) * (0.35 + 1.3 * W_AMT) + (blot - 0.5) * 0.9 + (streak - 0.5) * 0.5 * zone), 0.0, 1.0);
          float face = W_AMT * 0.18 * smoothstep(0.35, 0.8, blot);
          return clamp(max(stress, face) + (scratch * 0.5 * zone + scuff * 0.7) * W_SCUFF * (0.4 + W_AMT), 0.0, 1.0); }
        // (torn where it is most worn, and most stressed, in a ragged hole with its threads frayed round it)
        float tornHere(float k) { float at = W_TEAR * smoothstep(0.2, 0.65, vWear) * smoothstep(0.5, 0.95, k) * (0.5 + W_AMT); float rag = wn(vWearAt * 1.7) * 0.6 + wn(vWearAt * 6.0) * 0.4; return at - rag * 0.8; }
        ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float wornK = wornHere(); float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 faded = ${hide ? 'mix(diffuseColor.rgb * 1.5 + vec3(0.05, 0.035, 0.02), vec3(lum) * 1.3 + vec3(0.06, 0.045, 0.03), 0.3)' : 'mix(diffuseColor.rgb, vec3(lum) * 1.2 + vec3(0.06), 0.6)'};
          diffuseColor.rgb = mix(diffuseColor.rgb, faded, wornK * W_FADE);
          { float tn = tornHere(wornK); if (tn > 0.0) discard; diffuseColor.rgb = mix(diffuseColor.rgb, ${hide ? 'faded * 1.15' : 'vec3(0.93, 0.9, 0.84)'}, smoothstep(-0.12, 0.0, tn) * step(0.001, W_TEAR)); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, min(1.0, roughnessFactor + 0.4), wornK);')
        .replace('#include <normal_fragment_maps>', 'vec3 wornBase = normal;\n#include <normal_fragment_maps>\n normal = normalize(mix(normal, wornBase, wornK * 0.85));'); // (its grain rubbed smooth where it is worn)
      sh.fragmentShader = `#define W_AMT ${w.amt.toFixed(3)}\n#define W_FADE ${w.fade.toFixed(3)}\n#define W_SCUFF ${w.scuff.toFixed(3)}\n#define W_TEAR ${w.tear.toFixed(3)}\n` + sh.fragmentShader; };
    M.customProgramCacheKey = () => `${key}|worn${hide}|${w.amt}|${w.fade}|${w.scuff}|${w.tear}`; M.needsUpdate = true; });
}
const lighter = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
// the thread a colour is sewn with: darker on a light piece, lighter on a dark one
const thread = (hex) => { if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#e9e2d0'; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? shade(hex, 0.6) : lighter(hex, 0.5); };
// A row of stitches along a line (px, y down), lying on a surface z(x, y): one geometry, each stitch a tiny bar.
// closed: the line runs back to its start · gap: px from stitch to stitch · under: it lies on the back of the piece
// (a garment is sewn finer than a wallet, at its own scale: STITCH.k scales every stitch while it is made; a tuxedo shows none)
const STITCH = { k: 1, none: false };
function stitches(pts, z, color, { closed = true, gap = 4.2, long = 2.3, thick = 0.5, under = false } = {}) {
  if (STITCH.none) return new T.Group(); gap *= STITCH.k; long *= STITCH.k; thick *= STITCH.k;
  const box = new T.BoxGeometry(long, thick * 1.1, thick).toNonIndexed(), bp = box.attributes.position.array, bn = box.attributes.normal.array, pos = [], nor = [], n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, by - ay), m = Math.floor(len / gap), a = Math.atan2(-(by - ay), bx - ax), c = Math.cos(a), s = Math.sin(a);
    for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, zz = z(x, y) + (under ? -0.1 : 0.1);
      for (let v = 0; v < bp.length; v += 3) { pos.push(x + bp[v] * c - bp[v + 1] * s, -y + bp[v] * s + bp[v + 1] * c, zz + bp[v + 2]); nor.push(bn[v] * c - bn[v + 1] * s, bn[v] * s + bn[v + 1] * c, bn[v + 2]); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return body(g, 'canvas', color);
}
// a small solid thing set at a place: its geometry is moved there (so a fold carries it with the sheet it sits on)
const set = (geo, mat, color, x, y, z, scale = [1, 1, 1]) => { geo.scale(...scale); geo.translate(x, -y, z); return body(geo, mat, color); };

// ---------- folding ----------
// A sheet lies flat and is folded along lines: everything past a line (px, y up; `sign`: which side of it) is carried
// round an arc `len` long and on, rigidly, toward the viewer. → pose([angle of each fold]): the whole model, folded so
// (every geometry in `root`, from its flat shape each time, normals turned with it)
function folding(root, folds) {
  const geos = new Set(); root.traverse((m) => { if (m.isMesh) { geos.add(m.geometry); m.frustumCulled = false; } });
  const flat = [...geos].filter((g) => g.attributes.position && g.attributes.normal).map((g) => ({ g, p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice() }));
  return (angles) => { for (const { g, p, n } of flat) { const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { const v = [p[i], p[i + 1], p[i + 2]], w = [n[i], n[i + 1], n[i + 2]];
      folds.forEach((f, k) => { const th = angles[k], ax = f.axis === 'x' ? 0 : 1, u = f.sign * (v[ax] - f.from); if (u <= 0 || th < 1e-4) return;
        const r = f.len / th, phi = th * Math.min(1, u / f.len), c = Math.cos(phi), s = Math.sin(phi), z = v[2], past = Math.max(0, u - f.len), rho = r - (past ? 0 : z);
        v[ax] = f.from + f.sign * (past ? r * s + past * c - z * s : rho * s); v[2] = past ? r * (1 - c) + past * s + z * c : r - rho * c;
        const nu = f.sign * w[ax], nz = w[2]; w[ax] = f.sign * (nu * c - nz * s); w[2] = nu * s + nz * c; });
      P[i] = v[0]; P[i + 1] = v[1]; P[i + 2] = v[2]; N[i] = w[0]; N[i + 1] = w[1]; N[i + 2] = w[2]; }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; } };
}
// A sheet's grain, turned over past each fold (mirrored about the fold line), so a part that folds over shows its
// grain the right way up when it is shut (scales point down a flap, as they do down the back), not upside down.
function turnGrain(geoms, folds) {
  for (const g of geoms) { const P = g.attributes.position, UV = g.attributes.uv; if (!UV) continue; let k = 0;
    for (let i = 0; i < P.count && !k; i++) { const x = P.getX(i); if (Math.abs(x) > 1) k = UV.getX(i) / x; } if (!k) continue;
    for (let i = 0; i < P.count; i++) for (const f of folds) { const ax = f.axis === 'x' ? 0 : 1, p = ax ? P.getY(i) : P.getX(i); if (f.sign * (p - f.from) > 0) { if (ax) UV.setY(i, 2 * f.from * k - UV.getY(i)); else UV.setX(i, 2 * f.from * k - UV.getX(i)); } } }
}
const NOTE_GREENS = ['#8fbf86', '#a5cf9a', '#7fb07a', '#b4d8a6'];
const METAL = '#c9d0dc';

// ---------- hardware ----------
// What adorns a piece rather than being what it is made of: a snap (its cap, the socket it presses into, the stud
// under the cap), a sewn button, a magnet, a zip, a turn-lock clasp, a rivet, a chain of links that really interlink.
// Each is made of the look's hardware material and colour (any material) at its size. Built in px of the piece's
// drawing, facing +z (out: facing -z, the outside of a sheet that is folded over toward you), set at (x, y, z).
function hardware(H) {
  const k = H.size || 1, m = (g) => body(g, H.mat, H.color), dark = (g) => body(g, 'plastic', '#0b0b10');
  // (set into its geometry, not its group's transform: a sheet's folds carry geometry, so it goes round with what it is on)
  const place = (grp, x, y, z, out) => { const M = new T.Matrix4().makeTranslation(x, -y, z); if (out) M.multiply(new T.Matrix4().makeRotationX(Math.PI));
    const geos = new Set(); grp.traverse((m) => { if (m.isMesh) geos.add(m.geometry); }); for (const g of geos) g.applyMatrix4(M); return grp; };
  const disc = (r, t, seg = 40) => new T.CylinderGeometry(r, r, t, seg).rotateX(Math.PI / 2).translate(0, 0, t / 2);
  const ring = (r, t, z = 0) => new T.TorusGeometry(r, t, 12, 48).translate(0, 0, z);
  const dome = (r, hgt) => { const g = new T.SphereGeometry(r, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1, hgt / r); return g; };
  return {
    // the cap you see outside: a rolled rim and a low dome
    cap(x, y, z, out) { const g = new T.Group(), r = 4.4 * k; g.add(m(disc(r, 0.7)), m(ring(r - 0.25, 0.42, 0.7)), m(dome(r - 0.5, 1.7 * k).translate(0, 0, 0.7))); return place(g, x, y, z, out); },
    // the socket it presses into: a flange, a raised ring, the dark hole in its middle
    socket(x, y, z, out) { const g = new T.Group(), r = 4 * k; g.add(m(disc(r, 0.5)), m(ring(r * 0.55, 0.55 * k, 0.9)), dark(disc(r * 0.32, 0.6))); return place(g, x, y, z, out); },
    // the stud under the cap (inside the flap): a flange and a post with a lip
    stud(x, y, z, out) { const g = new T.Group(), r = 3.6 * k; g.add(m(disc(r, 0.45)), m(disc(r * 0.42, 1.6 * k)), m(ring(r * 0.42, 0.28, 1.5 * k))); return place(g, x, y, z, out); },
    // a sewn button: a dished disc, its rim, four holes, the thread crossed through them
    button(x, y, z, out, thread = '#e9e2d0') { const g = new T.Group(), r = 4.4 * k; g.add(m(disc(r, 1.1)), m(ring(r - 0.4, 0.55, 1.1)));
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(dark(disc(0.55, 1.3).translate(a * 1.25 * k, b * 1.25 * k, 0)));
      for (const sgn of [1, -1]) { const t = new T.BoxGeometry(3.6 * k, 0.4, 0.4); t.rotateZ(sgn * Math.PI / 4); t.translate(0, 0, 1.35); g.add(body(t, 'canvas', thread)); } return place(g, x, y, z, out); },
    magnet(x, y, z, out) { const g = new T.Group(), r = 4.6 * k; g.add(m(disc(r, 0.9)), m(ring(r - 0.3, 0.35, 0.9)), m(disc(r * 0.5, 1.2))); return place(g, x, y, z, out); },
    // a zip from x0 to x1: its tape, two rows of teeth meeting, the slider and its pull
    // one half of a zip, from x0 to x1 along an edge at y: its tape sewn along the edge, its teeth standing out past
    // it (toward `edge`: -1 up, 1 down, in the drawing), every other place so the other half's teeth go between them
    // (odd: this half takes the other places), stopped at both ends; with `slider`, the slider on its teeth and its pull
    zipHalf(x0, x1, y, z, out, edge, odd, slider) { const g = new T.Group(), len = x1 - x0, s = out ? edge : -edge, tw = 3.2 * k;
      g.add(body(new T.BoxGeometry(len, tw, 0.45).translate(len / 2, -s * tw / 2, 0.22), 'canvas', '#1c1c24'));
      const pitch = 1.2 * k, n = Math.floor(len / pitch);
      g.add(m(merged(Array.from({ length: n }, (_, i) => i % 2 === (odd ? 1 : 0) ? null : new T.BoxGeometry(0.95 * k, 1.7 * k, 1.0 * k).translate(i * pitch + 0.6, s * 0.55 * k, 0.6)).filter(Boolean))));
      for (const x of [0.5, len - 0.5]) g.add(m(new T.BoxGeometry(1.4 * k, 2.6 * k, 1.2 * k).translate(x, -s * 0.6 * k, 0.75)));
      // (the slider shut at the end it closes to, against the stop; its pull hangs free from the bridge on its back
      // (see pulls): a hidden mark of where that bridge is, which the folds carry, and the pull itself kept apart)
      if (slider) { const sl = len - 3.2 * k; g.add(m(new T.BoxGeometry(3.6 * k, 4.2 * k, 1.9 * k).translate(sl, s * 0.6 * k, 1.1)), m(new T.BoxGeometry(1.4 * k, 1.6 * k, 0.9 * k).translate(sl, -s * 1.6 * k, 2.1)));
        const hx = sl, hy = -s * 2.2 * k, hz = 2.3, mark = new T.BufferGeometry(); mark.setAttribute('position', new T.Float32BufferAttribute([hx, hy, hz, hx + 1, hy, hz, hx, hy - s, hz, hx, hy, hz + 1], 3)); mark.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(12), 3));
        const markMesh = new T.Mesh(mark, new T.MeshBasicMaterial()); markMesh.visible = false; g.add(markMesh);
        const tab = new T.Group(); tab.add(m(new T.BoxGeometry(2.4 * k, 6.4 * k, 0.55).translate(0, 3.4 * k, 0.3)), m(ring(0.75 * k, 0.32, 0).rotateY(Math.PI / 2).translate(0, 0.3 * k, 0.3)), dark(disc(0.55 * k, 0.8).translate(0, 5.2 * k, -0.1)));
        tab.matrixAutoUpdate = false; g.userData.pull = { mark, tab }; }
      return place(g, x0, y, z, out); },
    // a turn-lock: a plate, its knob, the bar across it
    turnlock(x, y, z, out) { const g = new T.Group(); g.add(m(new T.BoxGeometry(12 * k, 8 * k, 0.8).translate(0, 0, 0.4)), m(ring(5.2 * k, 0.45, 0.8)), m(disc(2.6 * k, 1.8)), m(new T.BoxGeometry(6.4 * k, 1.4 * k, 1).translate(0, 0, 2.2)));
      for (const sx of [-1, 1]) g.add(m(dome(0.8, 0.5).translate(sx * 4.6 * k, 0, 0.8))); return place(g, x, y, z, out); },
    // the plate a turn-lock's knob passes through, on the part it closes onto
    keeper(x, y, z, out) { const g = new T.Group(); g.add(m(new T.BoxGeometry(10 * k, 6 * k, 0.6).translate(0, 0, 0.3)), dark(new T.BoxGeometry(6.6 * k, 1.8 * k, 0.8).translate(0, 0, 0.4))); return place(g, x, y, z, out); },
    rivet(x, y, z, out) { const g = new T.Group(); g.add(m(dome(1.6 * k, 0.9 * k))); return place(g, x, y, z, out); },
  };
}
// several geometries as one (each with positions, normals and an index or none)
function merged(geos) {
  const pos = [], nrm = [], idx = []; let base = 0;
  for (const g of geos) { const P = g.attributes.position.array, N = g.attributes.normal.array; pos.push(...P); nrm.push(...N); const I = g.index ? g.index.array : [...Array(P.length / 3).keys()]; for (const i of I) idx.push(i + base); base += P.length / 3; }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); out.setIndex(idx); return out;
}
// A chain: oval links along a path (px [x, y, z] points, y down), each turned a quarter round from the last so they
// really pass through one another, from a D-ring at its first point to one at its last.
function chain(C, pts) {
  const g = new T.Group(), curve = new T.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new T.Vector3(x, -y, z)), false, 'centripetal');
  const R = 2.3, tube = 0.62, long = 1.55, pitch = 2 * (R * long - tube) - tube * 0.9, n = Math.max(4, Math.round(curve.getLength() / pitch));
  // each link its own piece, laid along the rope its ends hang from (see hang); the rope's nodes as first laid
  const links = Array.from({ length: n }, () => { const link = new T.TorusGeometry(R, tube, 16, 40); link.scale(long, 1, 1); const b = body(link, C.mat, C.color); g.add(b); return b; });
  for (const t of [0, 1]) { const p = curve.getPointAt(t), d = new T.TorusGeometry(3.4, 0.8, 14, 36, Math.PI * 1.3); d.rotateY(Math.PI / 2); d.translate(p.x, p.y, p.z); g.add(body(d, C.mat, C.color)); }
  const nodes = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n));
  g.userData.rope = { links, nodes, pitch, a: nodes[0].clone(), b: nodes[n].clone() };
  layLinks(g.userData.rope, nodes); return g;
}
// links laid along a rope's nodes, each between two, each turned a quarter from the last so they interlink
const Z_AXIS = { v: null };
function layLinks(rope, nodes) {
  const z = (Z_AXIS.v ||= new T.Vector3(0, 0, 1)), M = new T.Matrix4(), x = new T.Vector3(), y = new T.Vector3(), w = new T.Vector3();
  rope.links.forEach((link, i) => { const a = nodes[i], b = nodes[i + 1]; x.subVectors(b, a); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
    y.crossVectors(Math.abs(x.z) > 0.9 ? new T.Vector3(0, 1, 0) : z, x).normalize(); w.crossVectors(x, y);
    if (i % 2) M.makeBasis(x, w, y.clone().negate()); else M.makeBasis(x, y, w);
    link.quaternion.setFromRotationMatrix(M); link.position.addVectors(a, b).multiplyScalar(0.5); });
}
// A chain hangs: its ends held on their rings, its links fall with gravity (the room's down, as the piece is turned)
// and swing when it moves, settling as a chain does. state: its nodes, where they were; turn: the picture's turn.
const flipY = () => new T.Matrix4().makeScale(1, -1, 1);
// the room's down, in a model's own axes, as the picture turns it
const roomDown = (turn) => { const M = flipY().multiply(new T.Matrix4().fromArray((turn || new DOMMatrix()).toFloat64Array())).multiply(flipY()); return new T.Vector3(0, -1, 0).transformDirection(M.invert()); };
function hang(rope, S, dt, turn) {
  const n = rope.nodes.length; if (!S.p) { S.p = rope.nodes.map((v) => v.clone()); S.q = rope.nodes.map((v) => v.clone()); }
  const down = roomDown(turn);
  const steps = Math.max(1, Math.min(4, Math.ceil(dt / 0.016))), h = Math.min(dt, 0.064) / steps, G = 1400, tmp = new T.Vector3();
  for (let k = 0; k < steps; k++) {
    for (let i = 1; i < n - 1; i++) { const p = S.p[i], q = S.q[i]; tmp.copy(p); p.addScaledVector(tmp.clone().sub(q), 0.985).addScaledVector(down, G * h * h); q.copy(tmp); }
    S.p[0].copy(rope.a); S.p[n - 1].copy(rope.b);
    for (let it = 0; it < 14; it++) for (let i = 0; i + 1 < n; i++) { const a = S.p[i], b = S.p[i + 1], d = tmp.subVectors(b, a), len = d.length() || 1e-6, diff = (len - rope.pitch) / len;
      const fa = i === 0 ? 0 : i + 1 === n - 1 ? 1 : 0.5, fb = i + 1 === n - 1 ? 0 : i === 0 ? 1 : 0.5;
      a.addScaledVector(d, diff * fa); b.addScaledVector(d, -diff * fb); }
  }
  layLinks(rope, S.p);
}
// a model with a chain lives: it is drawn again while it is shown, its chain hanging and swinging (see hang)
function withRope(M) {
  let rope = null; M.root.traverse((o) => { if (o.userData?.rope) rope = o.userData.rope; }); if (!rope) return M;
  return { ...M, live: true, state: () => ({}), frame: (S, dt, turn) => hang(rope, S, dt, turn) };
}

// A zip's pull hangs from its slider's bridge and swings: lifted off the sheet and round toward the room's down (as
// the piece is turned), swaying a little side to side, settling. It is not folded with the sheet; it follows the mark
// the folds carry (where the bridge is and which way the sheet faces there), after every pose.
// state: each pull's lift (a: 0 lying on the sheet, away from the teeth) and sway (b), and how fast each is changing
function swing(pulls, S, dt, turn) {
  const down = roomDown(turn);
  // (new: let it settle first, so it is first seen hanging as it would)
  const fresh = !S.zip; S.zip ||= pulls.map(() => ({ a: 0.06, b: 0, va: 0, vb: 0 }));
  const P = new T.Vector3(), EX = new T.Vector3(), EY = new T.Vector3(), EZ = new T.Vector3(), d = new T.Vector3(), da = new T.Vector3(), db = new T.Vector3(), side = new T.Vector3(), B = new T.Matrix4();
  pulls.forEach((pl, i) => { const q = pl.mark.attributes.position.array, st = S.zip[i]; P.fromArray(q, 0); EX.fromArray(q, 3).sub(P).normalize(); EY.fromArray(q, 6).sub(P); EY.addScaledVector(EX, -EY.dot(EX)).normalize(); EZ.crossVectors(EX, EY);
    if (EZ.dot(new T.Vector3().fromArray(q, 9).sub(P)) < 0) EZ.negate();
    const steps = fresh ? 90 : Math.max(1, Math.min(6, Math.ceil(dt / 0.012))), h = fresh ? 0.02 : Math.min(dt, 0.08) / steps;
    // (which way the pull points, lifted a and swayed b: and, a quarter on in each, which way it moves as each grows)
    const dir = (out, a, b) => out.copy(EY).multiplyScalar(Math.cos(b)).addScaledVector(EX, Math.sin(b)).multiplyScalar(Math.cos(a)).addScaledVector(EZ, Math.sin(a));
    for (let k = 0; k < steps; k++) { dir(da, st.a + Math.PI / 2, st.b); dir(db, 0, st.b + Math.PI / 2).multiplyScalar(Math.cos(st.a));
      st.va += (38 * da.dot(down) - 2.2 * st.va) * h; st.vb += (30 * db.dot(down) - 9 * st.b - 2.6 * st.vb) * h; st.a += st.va * h; st.b += st.vb * h;
      if (st.a < 0.06) { st.a = 0.06; st.va = Math.max(0, st.va) * 0.3; } if (st.a > Math.PI - 0.35) { st.a = Math.PI - 0.35; st.va = Math.min(0, st.va) * 0.3; }
      if (Math.abs(st.b) > 0.85) { st.b = Math.sign(st.b) * 0.85; st.vb *= -0.3; } }
    dir(d, st.a, st.b); dir(side, 0, st.b + Math.PI / 2);
    B.makeBasis(side, d, new T.Vector3().crossVectors(side, d)); B.setPosition(P); pl.tab.matrix.copy(B); pl.tab.matrixWorldNeedsUpdate = true; });
}
// a model with a zip's pull: the pulls set apart from the folds (in a group at the same scale), and the model lives
function withPulls(M) {
  let all = null; M.root.traverse((o) => { if (o.userData?.pulls) all = o; }); if (!all) return M;
  const pulls = all.userData.pulls, free = new T.Group(); free.scale.copy(all.scale); for (const pl of pulls) free.add(pl.tab); M.root.add(free);
  const before = M.frame, state = M.state || (() => ({}));
  return { ...M, live: true, state, frame: (S, dt, turn) => { if (before) before(S, dt, turn); swing(pulls, S, dt, turn); } };
}

// a closure: o: { x, flapY, flapOut (z of the outside it is on), flapIn (z of the inside under it), ontoY, ontoZ (where
// it closes onto, its outside), zips: [[x0, x1, y, z, edge, odd, slider], …] (a zip's halves) }
function closure(all, L, o) {
  const H = hardware(L.hardware), c = L.clasp, onto = o.ontoOut !== false; // (onto: on the outside of what it closes onto, or its inside)
  if (c === 'snap') all.add(H.cap(o.x, o.flapY, o.flapOut, true), H.stud(o.x, o.flapY, o.flapIn), H.socket(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'button') all.add(H.button(o.x, o.flapY, o.flapOut, true, thread(L.color)), H.socket(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'magnet') all.add(H.magnet(o.x, o.flapY, o.flapIn), H.magnet(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'turnlock') all.add(H.turnlock(o.x, o.ontoY, o.ontoZ, onto), H.keeper(o.x, o.flapY, o.flapOut, true));
  // a zip in two halves, one on the edge of what closes and one on the edge it closes onto, meeting when it is shut
  else if (c === 'tape' && o.tape) tapeStrip(all, L, o.W, o.tape);
  else if (c === 'zip') for (const [x0, x1, y, z, edge, odd, slider] of o.zips) { const half = H.zipHalf(x0, x1, y, z, true, edge, odd, slider); all.add(half); if (half.userData.pull) (all.userData.pulls ||= []).push(half.userData.pull); }
}
// A strip of tape over a seam: stuck on the outside along the edge of what closes (y, px), reaching `ext` px past it
// (toward dir: -1 up, 1 down) where it lay stuck on what that closes onto. Past the edge it lies on that, at lie(x, o)
// (o px past the edge, in the closing piece's own z: what it closes over, as it lies when shut), or, with `curl`, wraps over the edge and back down the far side, `curl`
// px across. It is cloth tape: silver outside, its sticky side grey with grime and fluff. Its torn ends are ragged.
const TAPE = { ext: 11, on: 9 };
function grid(x0, x1, y0, y1, nx, ny, at, outward) {
  const pos = [], uvs = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, [x, y, z] = at(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, u, v); pos.push(x, -y, z); uvs.push(x * 0.05, y * 0.05); }
  quads(nx, ny, (a, b, c, d) => { if (outward) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); });
  return surface(pos, uvs, idx);
}
function tapeStrip(all, L, W, t) {
  const tape = L.hardware.mat === 'metal' ? 'tape' : L.hardware.mat, color = L.hardware.color, grime = shade(color, 0.55), x0 = -W / 2 + 6, x1 = W / 2 - 6;
  const rag = (y, side) => side * (1.6 * Math.sin(y * 1.7) + 1.1 * Math.sin(y * 4.3 + 1) + 0.8 * Math.sin(y * 9.1));
  // (s: px along the strip from its far end on the closing piece; past the edge it bends as its kind says)
  const along = (s, x, lift) => { const o = s - TAPE.on, z0 = t.z - 0.25 + lift;
    if (o <= 0) return [x, t.y + t.dir * o, t.zAt(x, t.y + t.dir * o) - 0.25 + lift];
    if (t.curl) { const r = t.curl / 2, half = Math.PI * r; if (o < half) { const a = o / r; return [x, t.y + t.dir * r * Math.sin(a), z0 + r * (1 - Math.cos(a))]; } return [x, t.y - t.dir * (o - half), z0 + 2 * r]; }
    const k = Math.min(1, o / 8), z1 = t.lie(x, o) - 0.25 + lift; return [x, t.y + t.dir * o, z0 + (z1 - z0) * k * k * (3 - 2 * k)]; };
  const span = TAPE.on + TAPE.ext + (t.curl ? Math.PI * t.curl / 2 : 0);
  const at = (lift) => (x, s, u) => { const yy = s, ends = u < 0.5 ? rag(yy, -1) : rag(yy, 1); return along(s, x + ends * (u < 0.02 || u > 0.98 ? 1 : 0), lift); };
  // (its rows run the way dir does: up the drawing, they run against the grid's, which turns its faces round)
  // (thick: its coating stands 0.7 px off its sticky side, and its edges are walls between the two, torn ends and all)
  const nx = 24, ny = 28, outer = grid(x0, x1, 0, span, nx, ny, at(-0.5), t.dir > 0), inner = grid(x0, x1, 0, span, nx, ny, at(0.2), t.dir < 0), side = body(edges(outer, inner, nx, ny), tape, shade(color, 0.8));
  side.traverse((m) => { if (m.isMesh) m.material.side = T.DoubleSide; });
  all.add(body(outer, tape, color), body(inner, 'canvas', grime), side);
  // where it lay: a film of grimy glue, in blotches, on what it was stuck to (seen when it is lifted)
  const [r0, r1] = t.residue, g = grid(x0 - 1, x1 + 1, r0, r1, 20, 6, (x, y) => [x, y, t.ontoZ(x, y)], t.ontoOut), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 21) / 20, Math.floor(i / 21) / 6); all.add(residue(g));
}
// the walls round the edge of a thick strip: between the edge of one grid of points and the same edge of another
function edges(a, b, nx, ny) {
  const ring = []; for (let i = 0; i <= nx; i++) ring.push(i); for (let j = 1; j <= ny; j++) ring.push(j * (nx + 1) + nx); for (let i = nx - 1; i >= 0; i--) ring.push(ny * (nx + 1) + i); for (let j = ny - 1; j > 0; j--) ring.push(j * (nx + 1));
  const A = a.attributes.position, B = b.attributes.position, pos = [], idx = [];
  ring.forEach((v) => pos.push(A.getX(v), A.getY(v), A.getZ(v), B.getX(v), B.getY(v), B.getZ(v)));
  for (let k = 0; k < ring.length; k++) { const p = k * 2, q = ((k + 1) % ring.length) * 2; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  return surface(pos, new Array((pos.length / 3) * 2).fill(0), idx);
}
let GLUE = null;
function residue(geo) {
  if (!GLUE) { const W = 512, H = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H);
    const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (rnd(i, j) * (1 - sx) + rnd(i + 1, j) * sx) * (1 - sy) + (rnd(i, j + 1) * (1 - sx) + rnd(i + 1, j + 1) * sx) * sy; };
    // (the glue stays in patches, thinning out in streaks where the tape pulled; dirt and lint caught in it)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = noise(x / 22, y / 14) * 0.55 + noise(x / 7, y / 5) * 0.3 + noise(x / 2.5, y / 2.5) * 0.15, streak = noise(x / 3, y / 40), speck = rnd(x, y) > 0.985 ? 1 : 0, i = (y * W + x) * 4;
      const a = Math.max(0, Math.min(1, (n - 0.38) * 3)) * (0.55 + 0.45 * streak), dirt = 0.7 + 0.3 * noise(x / 4, y / 4) - speck * 0.45;
      img.data[i] = 128 * dirt; img.data[i + 1] = 112 * dirt; img.data[i + 2] = 84 * dirt; img.data[i + 3] = Math.max(a, speck * 0.9) * 225; }
    cx.putImageData(img, 0, 0); GLUE = new T.CanvasTexture(cv); GLUE.colorSpace = T.SRGBColorSpace; }
  const m = new T.Mesh(geo, new T.MeshPhysicalMaterial({ map: GLUE, transparent: true, depthWrite: false, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.renderOrder = 1; return m;
}
// what adorns it beside its closure: a chain from a ring at its side (o.x, from y0 to y1, hanging out on o.side), rivets
// (after the folds are set: it hangs from the side that does not fold, and sags below it as far as its length says)
function adorn(all, L, o) {
  // (its rings just off the side and in front of whatever folds over that side, so it hangs clear of it)
  if (!L.chain) return; const n = L.chain.links, out = 8 + n * 0.25, sag = 6 + n * 1.1, sx = o.side, z = o.z ?? 3;
  all.add(chain(L.chain, [[o.x + sx * 4, o.y0, z], [o.x + sx * out, o.y0 + sag * 0.5, z + 1], [o.x + sx * out * 0.9, o.y1 + sag, z + 2], [o.x + sx * 4, o.y1, z]]));
}
// rivets on the outside of what shows when it is shut (before the folds are set: they go round with it)
function rivets(all, L, corners, zOut) { if (!L.rivets) return; const H = hardware({ ...L.hardware, size: L.hardware.size * 0.9 }); for (const [x, y] of corners) all.add(H.rivet(x, y, zOut(x, y) - 0.2, true)); }
// A clutch: long and low, one sheet hinged along its long bottom edge so it opens like a bun. Open, the back leaf holds
// the passes and the front leaf (folded down toward you) the cards, two columns of slits on each. Its closure is on the
// front leaf's outside at its far edge, closing onto the back leaf's inside at its top.
function clutchModel(L, HOLD, K) {
  const { all, lining, cash, sleeve, slots, stickOf, slitTops, slits, r, leafSheet, hinged, markOut } = K, W = 176, H = 68, F = 12;
  const S = leafSheet(-W / 2, -H / 2, W, H * 2 + F, ['y', -(H / 2 + F / 2), 7]); markOut(S, 0, H + F, 52, [-1, -1]);
  all.add(lining(plate0(rrect(-W / 2 + 3, -H / 2 + 3, W - 6, H * 2 + F - 6, Math.max(1, r - 2)), 0.15, 0.25, 70)), cash(-W / 2 + 9, -H / 2 - 4, W - 18), sleeve(-W / 2 + 4, W - 8, H, 60));
  // two columns of slits on each leaf: the passes on the back leaf, the cards on the front
  const half = W / 2, stick = stickOf(half) * 0.62, cols = (n) => [Math.ceil(n / 2), Math.floor(n / 2)];
  const leaf = (yHigh, yFoot, n, into, z0) => cols(n).forEach((m, c) => { if (m) all.add(slots(-W / 2 + c * half, half, yFoot, yHigh, m, into, slitTops(yHigh, yFoot, m, stick), stick, z0)); });
  leaf(-H / 2, H / 2, HOLD.passes, slits.passes, 0); leaf(H / 2 + F, H * 1.5 + F, HOLD.cards, slits.cards, 0);
  for (const at of slits.cards) at.down = true; // (the front leaf folds down toward you: its cards lie on their sides turned the other way, as the leaf is)
  const far = H * 1.5 + F - 9, out = (y) => S.zBack(0, y) - 0.3;
  // (what it closes onto faces you on the back leaf's inside, above its slits: under the cap when it is shut)
  closure(all, L, { x: 0, flapY: far, flapOut: out(far), flapIn: 4.5, ontoY: -H / 2 + 9, ontoZ: 2.2, ontoOut: false, W,
    tape: { y: H * 1.5 + F, dir: 1, z: out(H * 1.5 + F), zAt: (x, y) => S.zBack(x, y) - 0.3, curl: (2 * F) / Math.PI - 2 * out(H * 1.5 + F) + 0.5, residue: [-H / 2 + 0.5, -H / 2 + TAPE.ext + 1], ontoZ: (x, y) => S.zBack(x, y) - 0.12, ontoOut: true },
    zips: [[-W / 2 + 1.5, W / 2 - 1.5, -H / 2 + 0.4, out(-H / 2 + 2), -1, false, false], [-W / 2 + 1.5, W / 2 - 1.5, H * 1.5 + F - 0.4, out(H * 1.5 + F - 2), 1, true, true]] });
  rivets(all, L, [[-W / 2 + 6, H / 2 + F + 6], [W / 2 - 6, H / 2 + F + 6], [-W / 2 + 6, H * 1.5 + F - 6], [W / 2 - 6, H * 1.5 + F - 6]], S.zBack);
  const folds = [{ axis: 'y', from: -H / 2, len: F, sign: -1 }]; turnGrain(S.geoms, folds); const fold = folding(all, folds);
  return hinged({ W, H, F, fold, chainY: [8, 30], box: [W + 18, H * 2 + F + 20], over: [[0, H / 2, W, H / 2], [0, H * 1.5 + F, W, H / 2]], rest: [14, -10] });
}
const plate0 = (pts, z, thick, cells) => soft(pts, { depth: thick, bevel: thick * 0.4, puff: 0, z, cells, smooth: 0 });

// ---------- a wallet ----------
// One sheet of what it is made of, padded, stitched round its edge, and folded: a billfold in half, a pouch up from
// the bottom with its flap down over the front, a clip back on itself round the wad. Opening it unfolds the sheet.
// → { root, pose(t) (0 shut … 1 open), box: [x0, y0, x1, y1] the px it needs round its face (0, 0 its top left), w, h,
//     over: the px rectangles of its face that lie over what it holds (pockets, the clip's arm), rest: its turn when
//     shut, gutter: px between a billfold's leaves when it lies open }
// HOLD: how many it holds { cards, passes }: one slit for each, cards on one side and passes on the other (a billfold: a
// leaf each; a clasped pouch: a column each across its back). → also slits: { cards, passes }, each [{ x0, x1, top }] (px,
// y down, about the model's middle): where a card stands in its slit when it is held up open (ui/spin.js)
function walletModel(L, notes, HOLD = { cards: 3, passes: 1 }) {
  const root = new T.Group(), all = new T.Group(); all.scale.setScalar(U); root.add(all);
  const liningC = L.lining || shade(L.color, 0.3), sew = thread(L.color), r = L.round;
  const skin = (S) => part(S, L.mat, L.color), pocket = (S) => part(S, L.pocket.mat, L.pocket.color), lining = (S) => part(S, 'silk', liningC);
  // The sheet. Outside and lining are sewn together round the edge, so it is thin at its edge and swells from there:
  // well on the outside (the back of it as it lies open), a little on the inside; a valley where each fold will be.
  // Its inside lies at z 0.
  const sheet = (pts, valleys, o = {}) => soft(pts, { depth: 0.5, bevel: 0.55, z: -0.8, puff: 2.9, under: 0, face: 'back', round: 16, cells: 72, ripple: (x, y) => -valleys.reduce((t, [axis, at, wide]) => t + 3.1 * Math.exp(-((((axis === 'x' ? x : y) - at) / wide) ** 2)), 0), ...o });
  // a flat piece of something, lying at z
  const plate = (pts, z, thick = 0.3, o = {}) => soft(pts, { depth: thick, bevel: thick * 0.4, puff: 0, z, cells: 10, smooth: 0, ...o });
  const hem = (x0, x1, y, zAt, color) => stitches([[x0, y], [x1, y]], zAt, thread(color), { closed: false });
  const cash = (x, y, w) => { const g = new T.Group(); for (let i = 0; i < notes; i++) g.add(part(plate(rrect(x + i * 3, y + i * 1.3, w - i * 5, 30, 1.5), 0.55 + i * 0.3, 0.22), 'paper', NOTE_GREENS[i])); return g; };
  // the long pocket behind everything, for the cash: a piece of the lining from just under the top edge down, hemmed along its top
  const sleeve = (x, w, H, cells) => { const g = new T.Group(), P = plate(rrect(x, -H / 2 + 8, w, H - 10, 2), 0.95, 0.3, { cells }); g.add(lining(P), hem(x + 3, x + w - 3, -H / 2 + 10.4, P.zAt, liningC)); return g; };
  // card slits: pockets one over the next like shingles, each hemmed along its top, from the first slit down to the
  // leaf's foot. n of them, as many as it holds, spaced so each card's top stands clear of the next (STEP px, less when
  // many must fit); each slit's mouth a dark line where the pocket opens, so it reads as a place a card goes.
  // A card lies on its side in its slit, long way across; `stick` is how much of it stands above the slit's hem. The
  // top slit is set so its card's top edge comes just below the fold (yHigh); the rest step down from it, closer
  // together when many must fit above the foot.
  const SLIT = { step: 13, low: 18, aspect: 0.72, stand: 0.34 }, stickOf = (W) => (W - 12) * SLIT.aspect * SLIT.stand;
  const slitTops = (yHigh, yFoot, n, stick) => { const y0 = yHigh + 3 + stick, step = n > 1 ? Math.min(SLIT.step, (yFoot - SLIT.low - y0) / (n - 1)) : 0; return Array.from({ length: n }, (_, i) => y0 + i * step); };
  const slits = { cards: [], passes: [] };
  // (tops: where each slit's hem runs, top first; z0: how many pockets already lie behind these, higher on the panel)
  const slots = (x, W, yFoot, yHigh, n, into, tops = null, stick = stickOf(W), z0 = 0) => { const g = new T.Group(); tops ||= slitTops(yHigh, yFoot, n, stick);
    tops.forEach((top, j) => { const i = j + z0, P = soft(rrect(x + 3, top, W - 6, yFoot - 2 - top, [1.5, 1.5, 3, 3]), { depth: 0.3, bevel: 0.3, puff: 1.1, z: 1.5 + i * 0.75, round: 9, cells: 26 });
      g.add(part(plate(rrect(x + 5, top - 1.3, W - 10, 1.8, 0.8), 1.35 + i * 0.75, 0.12), 'silk', '#07060a')); // the mouth: the dark of the slit, just above the hem
      g.add(pocket(P), hem(x + 6, x + W - 6, top + 2.2, P.zAt, L.pocket.color)); into.push({ x0: x + 6, x1: x + W - 6, top, stick }); });
    return g; };
  // one sheet for a wallet that folds in two (a billfold, a clutch): its outside, stitched round, w × hgt from the top left leaf
  // a mark on the outside (look.mark: see dice3d marked), centred at (cx, cy) px, size px across; flip: how the part
  // it is on is turned over when shut ([-1, 1]: side to side; [-1, -1]: end over end), so it reads the right way then
  const markOut = (S, cx, cy, size, flip) => marked(S.skin, L.mark, (x, y, z, nx, ny, nz) => (nz < -0.3 ? [0.5 + (flip[0] * (x - cx)) / size, 0.5 + (flip[1] * (y + cy)) / size] : null));
  const leafSheet = (x0, y0, w, hgt, valley) => { const S = sheet(rrect(x0, y0, w, hgt, r), [valley]); S.skin = skin(S); all.add(S.skin);
    if (L.stitch) all.add(stitches(rrect(x0 + 2.6, y0 + 2.6, w - 5.2, hgt - 5.2, Math.max(1, r - 2)), S.zBack, sew, { under: true })); return S; };
  // what such a wallet is, once its sheet is folded: its chain from its first leaf's left edge, and how it is shown
  const hinged = (o) => { adorn(all, L, { x: -o.W / 2, y0: -o.H / 2 + o.chainY[0], y1: -o.H / 2 + o.chainY[1], side: -1 });
    return { root, pose: (t) => o.fold([Math.PI * (1 - t)]), w: o.W, h: o.H, box: [L.chain ? -32 : -18, -22, ...o.box], over: o.over, rest: o.rest, emblem: [o.W - 27, o.H - 27], gutter: o.F, slits }; };
  if (L.type === 'clip') { const W = 150, H = 86, arm = H - 12, F = 17, wide = 20, top = -H / 2 + 2; // a strip bent back on itself: one arm under the wad, the bend at the top, the other arm over everything
    // the wad under the arm: only when the look has one (look.wad), made of whatever it says
    if (L.wad) for (let i = 0; i < Math.max(1, notes); i++) all.add(part(soft(rrect(-W / 2 + 2 + i * 1.5, -H / 2 + 16 + i * 2, W - 4 - i * 3, H - 16 - i * 3.5, 5), { depth: 0.8, puff: 0.9, bevel: 0.5, z: 1.9 + i * 1.5, face: 'both', cells: 24 }), L.wad.mat, shade(L.wad.color, 1 - i * 0.08)));
    all.add(skin(soft(rrect(-wide / 2, top - F - arm, wide, arm * 2 + F, [9, 9, 6, 6]), { depth: 1, bevel: 0.6, z: -1.1, puff: 0.5, face: 'back', round: 6, cells: 90 })));
    folding(all, [{ axis: 'y', from: -top, len: F, sign: 1 }])([Math.PI]);
    // held up, what it holds is fanned over the wad, one over the next with its top showing, as slits would hold them
    // held up, what it holds lies on its side under the arm, one over the next a step lower, its top showing as in a slit
    const FAN = 13, fan = (n, y0) => Array.from({ length: n }, (_, i) => ({ x0: -W * 0.34, x1: W * 0.34, top: y0 + i * FAN, stick: 0, loose: true }));
    slits.cards = fan(HOLD.cards, -H / 2 + 6); slits.passes = fan(HOLD.passes, -H / 2 + 6 + HOLD.cards * FAN); // the cards, then the passes
    return { root, pose() {}, w: W, h: H, box: [-14, -20, W + 14, H + 14], over: [[W / 2 - wide / 2 + 0.5, -20, wide - 1, arm + 26]], rest: [0, 0], flat: true, slits }; }
  // (a flap that snaps, buttons, clings or locks shut comes down far enough to close low on the wall in front, below the
  // slits; a zipped one is square, its zip running the width of its edge from side to side)
  if (L.type === 'clasped') { const W = 138, H = 92, wall = 46, Fb = 12, Ft = 23, caps = ['snap', 'button', 'magnet', 'turnlock'].includes(L.clasp);
    const square = L.clasp === 'zip' || L.clasp === 'tape', fl = square ? H - wall : Math.max(L.flap * 1.5 + 30, caps ? H - wall * 0.45 + 10 : 0), yTop = -H / 2 - Ft - fl, yEnd = H / 2 + Fb + wall, tip = square ? 3 : Math.min(fl * 0.7, 34);
    const S = sheet(rrect(-W / 2, yTop, W, yEnd - yTop, [tip, tip, 3, 3]), [['y', H / 2 + Fb / 2, 6], ['y', -H / 2 - Ft / 2, 8]]); S.skin = skin(S); all.add(S.skin);
    markOut(S, 0, (yTop - H / 2 - Ft) / 2, Math.min(W * 0.5, fl * 0.8), [-1, -1]);
    if (L.stitch) all.add(stitches(rrect(-W / 2 + 2.6, yTop + 2.6, W - 5.2, yEnd - yTop - 5.2, [tip - 2, tip - 2, 2, 2]), S.zBack, sew, { under: true }));
    // inside: lined from the flap's tip to the wall's top, a hemmed pocket across the back for the cash, and slots for cards
    all.add(lining(plate(rrect(-W / 2 + 3, yTop + 3, W - 6, yEnd - yTop - 6, [tip - 2, tip - 2, 2, 2]), 0.15, 0.25, { cells: 70 })), cash(-W / 2 + 9, -H / 2 - 4, W - 18));
    all.add(sleeve(-W / 2 + 4, W - 8, H, 20));
    // across its back, slits the full width: the passes nearest the seam it folds on, the cards at the bottom, the
    // lowest just above the wall folded up in front. Each stands less far out of its slit than in a billfold (the back
    // is short), and the cards' slits close up when many must fit between the passes and the wall.
    const stick = stickOf(W) * 0.55, wallTop = H / 2 - wall, nP = HOLD.passes, nC = HOLD.cards;
    const pTops = Array.from({ length: nP }, (_, i) => -H / 2 + 3 + stick + i * SLIT.step), lo = pTops[nP - 1] + 8, hi = wallTop - 2;
    const stepC = nC > 1 ? Math.max(4, Math.min(SLIT.step, (hi - lo) / (nC - 1))) : 0, cTops = Array.from({ length: nC }, (_, i) => hi - stepC * (nC - 1 - i));
    all.add(slots(-W / 2, W, H / 2, 0, nP, slits.passes, pTops, stick), slots(-W / 2, W, H / 2, 0, nC, slits.cards, cTops, stick, nP));
    // the closure: on the flap's outside near its tip, and what it closes onto on the wall it comes down over (seen when
    // it is open, under where the flap lay); a snap's stud is inside the flap, under its cap
    // (where the cap comes down, shut: on the wall folded up in front when the flap reaches it, its socket on the wall's
    // outside; else on the pocketed front inside, above what is in it)
    const out = (y) => S.zBack(0, y) - 0.3, tipY = yTop + 10, land = -H - tipY - Ft, onWall = land >= H / 2 - wall + 5, ontoY = onWall ? H + Fb - land : land;
    closure(all, L, { x: 0, flapY: tipY, flapOut: out(tipY), flapIn: 0.5, ontoY, ontoZ: onWall ? out(ontoY) : 1.9 + (nP + nC) * 0.75, ontoOut: onWall, W,
      tape: { y: yTop, dir: -1, z: out(yTop), zAt: (x, y) => S.zBack(x, y) - 0.3, lie: (x, o) => (2 * (Ft - Fb)) / Math.PI + S.zBack(x, yEnd - o) - 0.12, residue: [yEnd - TAPE.ext - 1, yEnd - 0.5], ontoZ: (x, y) => S.zBack(x, y) - 0.12, ontoOut: true },
      zips: [[-W / 2 + 1.5, W / 2 - 1.5, yTop + 0.4, out(yTop + 2), -1, false, false], [-W / 2 + 1.5, W / 2 - 1.5, yEnd - 0.4, out(yEnd - 2), 1, true, true]] });
    rivets(all, L, [[-W / 2 + 6, yEnd - 6], [W / 2 - 6, yEnd - 6], [-W / 2 + 6, H / 2 + Fb + 6], [W / 2 - 6, H / 2 + Fb + 6]], S.zBack);
    const folds = [{ axis: 'y', from: -H / 2, len: Fb, sign: -1 }, { axis: 'y', from: H / 2, len: Ft, sign: 1 }]; turnGrain(S.geoms, folds); const fold = folding(all, folds);
    // the gussets: a pleat of the lining at each side, between the back and the wall folded up in front of it (set after the fold: they do not fold)
    const deep = (2 * Fb) / Math.PI; for (const sx of [1, -1]) for (const half of [0, 1]) { const g = new T.BoxGeometry(0.5, wall - 3, deep * 0.62); g.rotateY(sx * (half ? -0.6 : 0.6)); all.add(set(g, 'silk', liningC, sx * (W / 2 - 3.2), H / 2 - wall / 2 + 1, deep * (half ? 0.74 : 0.26))); }
    adorn(all, L, { x: W / 2, y0: -H / 2 + 14, y1: -H / 2 + 40, side: 1, z: 8 });
    return { root, pose: (t) => fold([Math.PI, Math.PI * (1 - t) + 0.22 * t]), w: W, h: H, box: [-18, -Ft - fl - 16, W + (L.chain ? 34 : 24), H + 18 + (L.chain ? 20 : 0)], over: [[0, H - wall + 1, W, wall]], rest: [10, -14], emblem: [12, 8], slits }; }
  if (L.type === 'clutch') return clutchModel(L, HOLD, { all, lining, cash, sleeve, slots, stickOf, slitTops, slits, r, leafSheet, hinged, markOut });
  // a billfold: the two leaves are one sheet, folded down its middle
  const W = 118, H = 92, F = 14, S = leafSheet(-W / 2, -H / 2, W * 2 + F, H, ['x', W / 2 + F / 2, 7]); markOut(S, W + F, 0, 62, [-1, 1]);
  // inside: lined all over; behind everything the long pocket for the cash, hemmed along its top; on each leaf three card slots
  all.add(lining(plate(rrect(-W / 2 + 3, -H / 2 + 3, W * 2 + F - 6, H - 6, Math.max(1, r - 2)), 0.15, 0.25, { cells: 80 })), cash(-W / 2 + 9, -H / 2 - 4, W - 18));
  all.add(sleeve(-W / 2 + 4, W * 2 + F - 8, H, 80));
  all.add(slots(-W / 2, W, H / 2, -H / 2, HOLD.cards, slits.cards), slots(W / 2 + F, W, H / 2, -H / 2, HOLD.passes, slits.passes)); // the cards on one leaf, the passes on the other
  rivets(all, L, [[W / 2 + F + 6, -H / 2 + 6], [W * 1.5 + F - 6, -H / 2 + 6], [W / 2 + F + 6, H / 2 - 6], [W * 1.5 + F - 6, H / 2 - 6]], S.zBack);
  const fold = folding(all, [{ axis: 'x', from: W / 2, len: F, sign: 1 }]);
  return hinged({ W, H, F, fold, chainY: [14, 40], box: [W * 2 + F + 18, H + 20], over: [[0, 46, W, 46], [W + F, 46, W, 46]], rest: [10, -14] });
}

// ---------- a jacket ----------
// the shapes a jacket is cut from (px of its own drawing, 64 wide; hem: how long it is). ui/gear.js draws the same ones.
export const JACKET_CUT = {
  sleeve: 'M17.2 10.6C11.5 11.6 7.6 16 6.6 23L2.9 44.4Q6.4 47.4 10.3 46.2L14.2 29.5Q15.6 25.6 17.4 22.6Z',
  // the sleeve from behind: the under sleeve and the back of the top sleeve, its outline the front's (the two are sewn edge to edge), the elbow's fullness in its swell
  sleeveBack: 'M17.2 10.6C11.5 11.6 7.6 16 6.6 23L2.9 44.4Q6.4 47.4 10.3 46.2L14.2 29.5Q15.6 25.6 17.4 22.6Z',
  // the back: cut higher at the neck than the front (straight across, under the collar), square at the hem
  back: (hem) => `M25.4 7.9L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(hem + 23) / 2} 16.8 ${hem}Q32 ${hem + 0.9} 47.2 ${hem}Q45.4 ${(hem + 23) / 2} 46.7 23Q46.6 17 48.4 11.6L38.6 7.9Q32 5.2 25.4 7.9Z`, // (the shoulder seams are the front's: only the neck between them rises)
  cuff: 'M3.5 40.4Q7.2 42.6 11.3 42L10.3 46.2Q6.4 47.4 2.9 44.4Z',
  // a tailcoat's back: one cut from the collar down to the waist and on into two long tails, split up the middle
  // a tailcoat's back: the body down to the waist seam, and from the waist two long tails, split up the middle (the
  // body's sides run on into the tails' outer edges, curving back behind the legs)
  tails: (hem, tail, waist) => `M25.4 7.9L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(waist + 23) / 2} 17.6 ${waist}Q18.4 ${hem + tail * 0.35} 29 ${hem + tail}L31.3 ${hem + tail - 6}L32 ${waist + 6}L32.7 ${hem + tail - 6}L35 ${hem + tail}Q45.6 ${hem + tail * 0.35} 46.4 ${waist}Q45.4 ${(waist + 23) / 2} 46.7 23Q46.6 17 48.4 11.6L38.6 7.9Q32 5.2 25.4 7.9Z`, // (its sides down to the waist are the front's: sewn edge to edge, nothing of its inside showing past the front)
  torso: (hem) => `M23 7.6L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(hem + 23) / 2} 16.8 ${hem}Q32 ${hem + 2.4} 47.2 ${hem}Q45.4 ${(hem + 23) / 2} 46.7 23Q46.6 17 48.4 11.6L41 7.6Q32 4.4 23 7.6Z`,
  hem: (hem) => `M17 ${hem - 4.2}Q32 ${hem - 2.4} 47 ${hem - 4.2}L47.2 ${hem}Q32 ${hem + 2.4} 16.8 ${hem}Z`,
  lapel: 'M25.6 7.4Q23.4 8.2 22.4 9.6L20.6 16.2L24.4 17.4L23.4 19.2L32.6 24.4Q29 15 25.6 7.4Z',
  // a shawl collar: one smooth roll from the back of the neck down to the button, no notch (a tuxedo's, in satin)
  shawl: 'M25.6 6.8Q20.4 9 20.8 17Q22.6 25 31.8 30.6L32.4 27.6Q25.8 22 25 15.6Q25 10.4 27.8 8.2Z',
  stand: 'M24 9.6Q23.4 5.4 25.4 4.4Q32 2.6 38.6 4.4Q40.6 5.4 40 9.6Q32 12.6 24 9.6Z',
  hood: 'M19.4 11.4C15.4 -5.6 48.6 -5.6 44.6 11.4Z', hoodIn: 'M23.4 10.6C21.6 -0.6 42.4 -0.6 40.6 10.6Z',
};
// One garment: its panels (fronts, sleeves, cuffs, hem band) sewn into one surface, front and back, with a seam where
// each meets the next and a row of stitching beside it; the collar, the pockets and the fastenings are sewn on top.
// A sleeve's cuff, cut from the sleeve: all of it within `depth` px of the sleeve's end, measured up the arm (u). → its
// outline and the line it is cut along (both px of the drawing).
const ARM_UP = (() => { const l = Math.hypot(3.8, 19); return [3.8 / l, -19 / l]; })();
function cuffOf(depth) {
  const P = outline(JACKET_CUT.sleeve), d = (p) => p[0] * ARM_UP[0] + p[1] * ARM_UP[1], lim = Math.min(d([2.9, 44.4]), d([10.3, 46.2])) + depth, out = [], cut = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], da = d(a) - lim, db = d(b) - lim; if (da <= 0) out.push(a);
    if (da * db < 0) { const t = da / (da - db), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(q); cut.push(q); } });
  return { pts: out, cut: cut.sort((a, b) => a[0] - b[0]), lim, d };
}
// A torn-off sleeve's armhole: threads of the cloth left hanging from the edge where it tore, pale as a weave's weft
// shows (m: this side's mirror; the armhole runs from the shoulder down to the underarm)
function frayed(m, ply, color, CY) {
  const g = new T.Group(), A = [15.6, 11.6], Q = [17.4, 17], E = [17.3, 23], CX = 32; let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pale = '#' + new T.Color(color).lerp(new T.Color('#f1ede2'), 0.55).getHexString();
  for (let i = 0; i < 34; i++) { const t = i / 33, u = 1 - t, x = u * u * A[0] + 2 * u * t * Q[0] + t * t * E[0], y = u * u * A[1] + 2 * u * t * Q[1] + t * t * E[1], [X] = m([[x, y]])[0], len = 0.5 + rnd() * 1.3;
    const geo = new T.CylinderGeometry(0.06, 0.05, len, 4); geo.translate(0, len / 2, 0); const th = body(geo, 'canvas', i % 3 ? pale : color), out = X < CX ? 1 : -1;
    th.rotation.z = out * (Math.PI / 2 + (rnd() - 0.5) * 1.1) + (rnd() - 0.5) * 0.4; th.rotation.x = (rnd() - 0.5) * 0.8; th.position.set(X - CX + out * 0.1, -(y - CY), (rnd() - 0.5) * ply); g.add(th); }
  return g;
}
function jacketModel(L) { STITCH.k = 0.5; STITCH.none = L.style === 'tux'; try { return jacketBuild(L); } finally { STITCH.k = 1; STITCH.none = false; } }
function jacketBuild(L) {
  const hem = 52 + L.length, CX = 32, CY = (hem + 5) / 2, root = new T.Group(), all = new T.Group(); all.scale.setScalar(U); root.add(all);
  const O = (d) => outline(d).map(([x, y]) => [x - CX, y - CY]), C = (x, y) => [x - CX, y - CY], G = { grain: 0.45 }, small = { ...G, cells: 18, smooth: 1 }; // (its material's grain at a garment's scale: a wallet, 118 px of its own drawing at 0.04, would just about go in one of its pockets, 8 px of this one's)
  const trimC = L.trim.color || shade(L.color, 0.55), lining = L.lining || shade(L.color, 0.28), sew = thread(L.color), trim = (S) => part(S, L.trim.mat, trimC), cuffed = L.cuff !== 'none';
  // The cut, as a tailor cuts it: the front and the back are different pieces. The front is cut away at the neck (down
  // to where the collar lets it open) and down the middle if worn open; a blazer's front edges curve away below the
  // last button (its quarters); a tailcoat's front stops at the waist, cut straight across. The back is cut higher at
  // the neck, straight across under the collar, with a seam down its middle (opening into a vent above the hem) and a
  // side-back seam curving down from each armhole; a tailcoat's back has a waist seam and runs on into its tails. The
  // sleeve is two pieces: from behind it is fuller at the elbow, with the seam between them running down to the cuff
  // (and, on tailored cuts, buttons above it).
  const S0 = L.style, tailored = S0 === 'blazer' || S0 === 'coat' || S0 === 'tux';
  const open = L.collar === 'lapel' ? 24 : L.collar === 'shawl' ? 28 : 9.8, gap = L.closure === 'open' ? 2.6 : 0;
  const tail = S0 === 'tux' ? 22 : 0, waist = 35, fh = tail ? waist : hem, sx = fh < hem ? 17.6 : 16.8, quarters = S0 === 'blazer';
  const foot = gap ? (quarters ? `Q24 ${fh + 1.9} ${CX - gap - 3} ${fh + 1.6}Q${CX - gap} ${fh + 1} ${CX - gap} ${fh - 3}` : `Q25 ${fh + 1.9} ${CX - gap} ${fh + 2.3}`)
    : quarters ? `Q24 ${fh + 1.9} ${CX - 5} ${fh + 1.7}Q${CX - 0.9} ${fh + 1.2} ${CX} ${fh - 3.6}Q${CX + 0.9} ${fh + 1.2} ${CX + 5} ${fh + 1.7}Q40 ${fh + 1.9} ${64 - sx} ${fh}` : `Q25 ${fh + 1.9} ${CX} ${fh + 2.3}Q39 ${fh + 1.9} ${64 - sx} ${fh}`;
  const front = O(`M25.4 7.9L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(fh + 23) / 2} ${sx} ${fh}${foot}${gap ? `L${CX - gap} ${open}Z` : `Q45.4 ${(fh + 23) / 2} 46.7 23Q46.6 17 48.4 11.6L38.6 7.9L${CX} ${open}Z`}`);
  const CF = cuffOf(L.cuffDepth || 3), cuff = CF.pts.map(([x, y]) => [x - CX, y - CY]);
  const sleeve = O(JACKET_CUT.sleeve), sleeveB = O(JACKET_CUT.sleeveBack), band = O(JACKET_CUT.hem(hem)), torso = O(JACKET_CUT.torso(hem)), back = O(tail ? JACKET_CUT.tails(hem, tail, waist) : JACKET_CUT.back(hem));
  const cloth = { mat: L.mat, color: L.color }, arm = { mat: L.sleeves.mat, color: L.sleeves.color, puff: 1.9, round: 4.4 };
  // (sleeveless: the sleeves torn off, the body's armholes left bare)
  const bare = !!L.sleeveless, panels = (body, sl = sleeve) => [...body.map((pts) => ({ pts, ...cloth, round: 12 })), ...(bare ? [] : [{ pts: sl, ...arm }, { pts: mirrored(sl), ...arm }])];
  // the seams of each side, as creases (polylines, px of the drawing; each mirrored to the other side)
  const both = (pts) => [pts, pts.map(([x, y]) => [64 - x, y])], crease = (pts, depth = 0.7, width = 0.75) => ({ pts: pts.map(([x, y]) => C(x, y)), depth, width });
  const vent = S0 === 'coat' ? 16 : S0 === 'blazer' ? 11 : 0;
  const backSeams = [
    ...(tailored ? [crease([[32, 6.2], [32, tail ? waist : hem - vent]]), ...both([[18.6, 19], [20.6, 27], [21.8, tail ? waist : hem]]).map((q) => crease(q)),
      ...both([[13.6, 13.2], [10.8, 22], [8.6, 32], [7.1, 41], [6.6, 45.6]]).map((q) => crease(q, 0.4, 0.34))] : []),
    ...(vent ? [crease([[32.7, hem - vent], [32.7, hem + 1]], 1, 0.8)] : []), ...(tail ? [crease([[17.6, waist], [46.4, waist]], 0.55, 0.4)] : []),
    ...(S0 === 'parka' ? [crease([[16, 15.2], [48, 15.2]], 0.5, 0.4)] : [])];
  const frontSeams = tailored ? both([[24.6, open > 20 ? open + 1 : 23.5], [24.3, Math.min(fh, 38.5) - 1.5]]).map((q) => crease(q, 0.35, 0.32)) : [];
  const folds = (x, y) => 0.26 * Math.sin(x * 0.85 + y * 0.1) * Math.max(0, Math.min(1, -y / 12));
  // A puffer is quilted: stitched across in channels a hand apart (round the body, across the sleeves), each channel
  // filled out and round between its seams.
  const puffer = S0 === 'puffer', SP = 5.2, baffle = (x, y) => 0.95 * Math.abs(Math.sin((Math.PI * (y + CY - 11)) / SP)) - 0.5;
  const channels = puffer ? Array.from({ length: Math.floor((hem - 12) / SP) }, (_, i) => crease([[1, 11 + SP * (i + 1)], [63, 11 + SP * (i + 1)]], 1.1, 0.9)) : [];
  const placket = gap || L.closure === 'zip' ? [] : [{ pts: [C(33.4, open), C(33.6, quarters ? fh - 4 : fh + 2)], depth: 0.9, width: 0.55 }];
  // front and back meet at their edges (round the sleeves, down the sides) as thin as what it is made of: two layers of
  // it sewn together, not a slab between them
  const ply = Math.max(0.4, (FINISHES[L.mat]?.thick || 1.6) * 0.32) * (puffer ? 1.8 : 1), shape = { ...G, depth: ply * 0.25, bevel: ply * 0.375, puff: puffer ? 3.6 : 2.3, seam: 0.35, cells: puffer ? 130 : 100, smooth: 2, ripple: puffer ? baffle : folds };
  // (the back is its own cut: a tailcoat's runs on into its tails, closed all round where it hangs below the front)
  // (each is closed all round, so where one runs past the other, its inside shows: the back's above the front's neck and below a cutaway front, the front's beside the back)
  const PF = panels(gap ? [front, mirrored(front)] : [front]), PB = panels([back], sleeveB);
  const F = sewn(PF, { ...shape, grooves: [...placket, ...frontSeams, ...channels] }), B = sewn(PB, { ...shape, face: 'back', grooves: [...backSeams, ...channels] });
  // (the inside of each piece, where it shows past the other, is its lining, not the cloth)
  // (the lining: what it is made of, in its colour, its pattern printed on it)
  const lined = (S) => printSilk(part(S, L.liningMat, lining), L.liningPattern, lining, L.liningInk, 0.1); // (printed large across it)
  // (under the arms the back's inside can show past the front, where the sleeve meets the body: there it is the
  // back's own cloth, as its edge turns in to the side seam, not its lining)
  const underArm = (g) => { const I = g.index, P = g.attributes.position; if (!I) return [g, null]; const keep = [], side = [];
    for (let t = 0; t < I.count; t += 3) { let x = 0, y = 0; for (let k = 0; k < 3; k++) { x += P.getX(I.getX(t + k)) / 3; y += P.getY(I.getX(t + k)) / 3; }
      (Math.abs(x) > 12.5 && y < -(16 - CY) && y > -(36 - CY) ? side : keep).push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); }
    if (!side.length) return [g, null]; const a2 = g.clone(), b2 = g.clone(); a2.setIndex(keep); b2.setIndex(side); a2.userData = { ...g.userData }; b2.userData = { ...g.userData }; return [a2, b2]; };
  for (const [S, P] of [[F, PF], [B, PB]]) S.parts.forEach((geoms, i) => { const out = geoms.filter((g) => !g.userData.inner); let inn = geoms.filter((g) => g.userData.inner);
    if (S === B) { const split = inn.map(underArm); inn = split.map(([k]) => k); out.push(...split.map(([, sd]) => sd).filter(Boolean)); }
    all.add(part({ geoms: out }, P[i].mat, P[i].color)); if (inn.length) all.add(lined({ geoms: inn })); });
  // A cuff and a ribbed hem are bands of their own, made fine, wrapped round the sleeve's end and the body's foot,
  // standing proud of what they cover with a clean edge where they meet it: knit ribbing (ribs running along the
  // sleeve, round the body), a band of the trim, or the sleeve's own cloth turned back on itself, a layer thicker.
  const proud = ply * 0.5 + (L.cuff === 'turn' ? 0.35 : 0.25), wider = (pts, k) => { const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; return pts.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]); };
  const ribs = (a, b, along, gapR) => { const out = [], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gapR)); for (let i = 1; i < n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push({ pts: [C(p[0] - along[0] * 0.6, p[1] - along[1] * 0.6), C(p[0] + along[0] * 9, p[1] + along[1] * 9)], depth: 0.34, width: 0.26 }); } return out; };
  if (cuffed && !bare && CF.cut.length > 1) for (const s of [1, -1]) { const flip = (q) => (s > 0 ? q : mirrored(q)), [a, b] = CF.cut, m = (p) => (s > 0 ? p : [64 - p[0], p[1]]);
    const grooves = L.cuff === 'rib' ? ribs(m(a), m(b), [-ARM_UP[0] * s, -ARM_UP[1]], 0.8) : [], S = soft(flip(wider(cuff, 1.07)), { ...G, cells: 72, depth: proud * 2 - 0.6, bevel: 0.3, puff: 1.9 + (L.cuff === 'turn' ? 0.45 : 0.3), face: 'both', round: 1.1, smooth: 1, grooves }); // (it rises steep from its edge: a band, standing clear of the sleeve all the way to its top)
    all.add(L.cuff === 'turn' ? part(S, L.sleeves.mat, L.sleeves.color) : trim(S)); }
  if (L.ribbed) { const S = soft(wider(band, 1.02), { ...G, cells: 170, depth: proud * 2 - 0.6, bevel: 0.3, puff: 2.3, face: 'both', round: 1.2, smooth: 1, grooves: ribs([17, hem - 2], [47, hem - 2], [0, 1], 0.9) }); all.add(trim(S)); }
  const zF = (x, y) => F.zAt(x - CX, y - CY), run = (pts, o) => stitches(pts.map(([x, y]) => C(x, y)), F.zAt, sew, { gap: 1.5, long: 0.85, thick: 0.2, closed: false, ...o });
  // the lining, seen through the neck (and down the front, worn open), with its label
  all.add(lined(soft(torso.map(([x, y]) => [x * 0.9, y * 0.95]), { ...G, depth: 0.2, puff: 0, bevel: 0.08, z: -ply / 2 + 0.15, cells: 14, smooth: 0 })), part(soft(rrect(-1.8, 7.3 - CY, 3.6, 1.7, 0.3), { depth: 0.2, puff: 0, bevel: 0.08, z: 0.2, cells: 6, smooth: 0 }), 'paper', '#f1ede2'));
  // top-stitching: beside each armhole seam, round the hem, beside the front edge
  for (const s of [1, -1]) { const m = (pts) => (s > 0 ? pts : pts.map(([x, y]) => [64 - x, y]));
    all.add(run(m([[18.5, 12.6], [19.3, 17], [18.9, 22.4]])), run(m([[19, fh - (L.ribbed ? 5.4 : 1.6)], [25, fh - (L.ribbed ? 4.4 : 0.4)], [quarters ? 26.5 : 31, fh - (L.ribbed ? 3.9 : 0.1)]])));
    if (bare) all.add(L.torn ? frayed(m, ply, L.color, CY) : run(m([[15.9, 12.4], [17, 17], [16.6, 22.4]]))); // (torn off: threads hanging; or hemmed, stitched round)
    else if (!cuffed) all.add(run(m([[4.1, 41.3], [7.2, 42.9], [10.6, 42.4]])));
    else if (L.cuff === 'band' && CF.cut.length > 1) all.add(run(m(CF.cut.map(([x, y]) => [x - ARM_UP[0] * 0.7, y - ARM_UP[1] * 0.7]))));
    // a tailored sleeve's buttons, on the back of it above the cuff, along the seam (none under a cuff)
    if (tailored && !cuffed && !bare) for (let i = 0; i < (tail ? 4 : 3); i++) { const y = 43.6 - i * 1.6, x = 6.9 + i * 0.22, X = s > 0 ? x : 64 - x, g = new T.CylinderGeometry(0.62, 0.62, 0.4, 14); g.rotateX(Math.PI / 2);
      all.add(set(g, 'plastic', L.buttonColor || shade(L.color, 0.6), X - CX, y - CY, B.zBack(X - CX, y - CY) - 0.2)); } }
  if (!gap) all.add(run([[34.5, open + 1], [34.7, quarters ? fh - 4 : fh + 0.6]]));
  // the collar
  const edge = (pts, zAt, o) => stitches(pts, zAt, thread(trimC), { gap: 1.5, long: 0.85, thick: 0.2, ...o });
  // (worn open, each lapel rolls open with its front: turned out about the top of the roll, its edge following the open front's)
  const rolled = (pts) => { if (!gap) return pts; const [px, py] = C(25.6, 7.4), a = L.collar === 'shawl' ? 0.14 : 0.18, c = Math.cos(a), sn = Math.sin(a); return pts.map(([x, y]) => [px + (x - px) * c - (y - py) * sn, py + (x - px) * sn + (y - py) * c]); };
  if (L.collar === 'lapel' || L.collar === 'shawl') for (const s of [1, -1]) { const lap = s > 0 ? rolled(O(JACKET_CUT[L.collar])) : mirrored(rolled(O(JACKET_CUT[L.collar]))), z0 = zF(24, 14) + 0.25, S = soft(lap, { ...small, cells: 30, depth: 0.45, puff: 0.7, bevel: 0.3, z: z0, round: 3.4 });
    all.add(trim(S), edge(lap.map(([x, y]) => [x * 0.94 + (s > 0 ? -0.35 : 0.35), y * 0.95 - 0.5]), S.zAt)); }
  else if (L.collar === 'stand') { const S = soft(O(JACKET_CUT.stand), { ...small, cells: 30, depth: 1.4, puff: 1.2, bevel: 0.6, z: 2.4, face: 'both', round: 3, ripple: L.ribbed ? (x) => 0.25 * Math.sin(x * 4) : null }); all.add(trim(S)); if (!L.ribbed) all.add(edge(O(JACKET_CUT.stand).map(([x, y]) => [x * 0.93, (y + CY - 7.4) * 0.8 + 7.4 - CY]), S.zAt)); }
  else if (L.collar === 'hood') { all.add(part(soft(O(JACKET_CUT.hood), { ...G, cells: 40, depth: 1.6, puff: 2.6, bevel: 0.8, z: -1.2, face: 'both', round: 8 }), L.mat, L.color), part(soft(O(JACKET_CUT.hoodIn), { depth: 0.3, puff: 0, bevel: 0.1, z: 0.6, cells: 12, smooth: 0 }), L.mat, lining));
    for (const s of [1, -1]) all.add(set(new T.CylinderGeometry(0.3, 0.3, 8, 8), 'canvas', '#f1ede2', -s * 2.6, 15.6 - CY, zF(CX - s * 2.6, 15.6) + 0.3), set(new T.SphereGeometry(0.65, 10, 8), 'metal', METAL, -s * 2.6, 19.8 - CY, zF(CX - s * 2.6, 19.8) + 0.5)); }
  else if (L.collar === 'crew') all.add(part(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(24.4 - CX, -(8.2 - CY), 2.2), new T.Vector3(0, -(15.6 - CY), 3.6), new T.Vector3(39.6 - CX, -(8.2 - CY), 2.2)), 24, 1.3, 10, false), L.trim.mat, trimC));
  // the fastening down the front
  if (L.closure === 'zip') { const tape = rrect(-1.5, open - CY, 3, fh - open + 1.6, 0.4), S = soft(tape, { ...small, depth: 0.2, puff: 0.15, bevel: 0.1, z: zF(CX, (open + hem) / 2) + 0.05, round: 1 }); all.add(trim(S));
    for (let y = open + 0.6; y < fh + 1; y += 0.9) all.add(set(new T.BoxGeometry(1.15, 0.45, 0.4), 'metal', METAL, 0, y - CY, zF(CX, y) + 0.35));
    all.add(set(new T.BoxGeometry(1.9, 2.3, 0.8), 'metal', METAL, 0, open + 1.7 - CY, zF(CX, open + 1.7) + 0.7), set(new T.BoxGeometry(1, 3, 0.45), 'metal', METAL, 0, open + 4.2 - CY, zF(CX, open + 4.2) + 0.8)); }
  if (L.closure === 'buttons') for (let i = 0; i < L.buttons; i++) { const y = open + 4 + (L.buttons > 1 ? (i * (fh - open - 10)) / (L.buttons - 1) : (fh - open) * 0.28), g = new T.CylinderGeometry(1.3, 1.3, 0.6, 20); g.rotateX(Math.PI / 2);
    all.add(set(g, 'plastic', L.buttonColor || '#f1e7c8', 31.3 - CX, y - CY, zF(31.3, y) + 0.3), stitches([C(30.8, y), C(31.8, y)], () => zF(31.3, y) + 0.62, sew, { closed: false, gap: 1, long: 0.9, thick: 0.18 })); }
  // pockets, as the style cuts them, each sewn on
  const py = Math.min(hem - 10, 38.5);
  for (let i = 0; i < (py < fh - 4 ? L.pockets : 0); i++) { const s = i ? -1 : 1, px = (x) => (s > 0 ? x : 64 - x), R = (x, y, w, h, rad) => { const q = rrect(x - CX, y - CY, w, h, rad); return s > 0 ? q : mirrored(q); }, z0 = (x, y) => zF(px(x), y) + 0.12;
    const sewOn = (q, o, mat, color) => { const S = soft(q, { ...small, ...o }); all.add(part(S, mat, color), stitches(q.map(([x, y]) => [x * 0.9 + (q[0][0] + q[Math.floor(q.length / 2)][0]) * 0.05, y * 0.8 + (q[0][1] + q[Math.floor(q.length / 2)][1]) * 0.1]), S.zAt, thread(color), { gap: 1.3, long: 0.75, thick: 0.18 })); };
    if (L.style === 'bomber') { const g = new T.BoxGeometry(7.6, 1, 0.5); g.rotateZ(s * 0.9); all.add(set(g, L.trim.mat, trimC, px(22) - CX, py + 1.4 - CY, z0(22, py + 1.4) + 0.2)); }
    else if (L.style === 'parka') { sewOn(R(19, py - 1, 8.4, 6.8, 1.2), { depth: 0.35, puff: 0.8, bevel: 0.25, z: z0(23, py + 2), round: 2.4 }, L.mat, L.color); sewOn(R(18.6, py - 1.6, 9.2, 2.6, 0.8), { depth: 0.3, puff: 0.45, bevel: 0.2, z: z0(23, py) + 0.9, round: 1.2 }, L.trim.mat, trimC); }
    else sewOn(R(19.2, py, 8.2, 2.6, 0.7), { depth: 0.3, puff: 0.45, bevel: 0.2, z: z0(23, py + 1), round: 1.2 }, L.trim.mat, trimC); }
  dressed(all, L, { O, C, CX, CY, open, zF, small, hem: Math.min(hem, fh + 5), gap, ply });
  // a tuxedo's cufflinks (its tails are the back's own cut, above)
  if (tail && !bare) { for (const s of [1, -1]) { const x = s > 0 ? 6.9 : 64 - 6.9, y = 43.6, g = new T.CylinderGeometry(0.95, 0.95, 0.5, 18); g.rotateX(Math.PI / 2); all.add(set(g, 'metal', '#e3c46a', x - CX, y - CY, zF(x, y) + 0.45)); } }
  jacketWork(all, L, F, B, CX, CY);
  return { root, pose() {}, w: 64, h: hem + 5, box: [-9, -9, 73, hem + 14 + tail], over: [], rest: [7, -16], sway: hangs(root, (CY - 4) * U, (hem + tail - 4) * U, { from: 15.3 * U, len: 13.7 * U, y: (CY - 15) * U }, { y: (CY - 10) * U, len: (hem - 15) * U }), drape: drapeOf(L.mat), drapes: { arm: drapeOf(L.sleeves.mat), tie: drapeOf('silk') } };
}

// ---------- cloth that hangs ----------
// A garment hangs from the hanger at its shoulders. Turned or tilted, the shoulders go first and what hangs below them
// is left behind and catches up: tilted forward, the hem trails back, swings past and settles; twisted, the shoulders
// twist and the rest follows round. It bends while it lags (the further down, the further behind: a curve, not a board
// pivoting) and lies flat again once it settles. Every mesh of the model is bent by one lag, three small angles in the
// garment's own frame (x: forward and back, y: twist, z: side to side), each point turned about the hanger by the
// lag times how far down the garment it hangs. → { set(x, y, z), lag }: the lag is set before each drawing.
// How freely a material bends, from the softest (silk, fur, suede, velvet) to glass and metal, which do not bend at all;
// leather and snakeskin about halfway.
const DRAPE = { silk: 1, fur: 1, suede: 1, velvet: 1, wool: 0.8, denim: 0.7, canvas: 0.7, vinyl: 0.45, leather: 0.5, nappa: 0.65, snake: 0.5, croc: 0.4, dragon: 0.35, tape: 0.35, paper: 0.3, plastic: 0.12, bone: 0.08, glass: 0, metal: 0, diamond: 0, sparkling: 0.1, glimmering: 0.1, swirling: 0.1 };
const drapeOf = (mat) => DRAPE[mat] ?? (FINISHES[mat]?.kind === 'cloth' ? 0.7 : 0);
// Each part hangs as its own cloth does, from where it hangs: the body from the hanger, each sleeve from its armhole
// (its lag on top of the body's, nothing at the seam, all of it at the cuff), and a tie worn over an open coat from
// its knot. arm: { from, len, y } (how far out the armhole seam is, how far on to the cuff, the height to turn it
// about); tie: { y, len }. → { set(body, arm, tie) }: three lags, each three small angles, set before each drawing.
const BEND = `vec3 hangBend(vec3 q, vec3 a) { float c, s;
  c = cos(a.y); s = sin(a.y); q.xz = vec2(q.x * c + q.z * s, -q.x * s + q.z * c);
  c = cos(a.x); s = sin(a.x); q.yz = vec2(q.y * c - q.z * s, q.y * s + q.z * c);
  c = cos(a.z); s = sin(a.z); q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); return q; }`;
function hangs(root, top, len, arm, tie) {
  const U2 = { uLag: { value: new T.Vector3() }, uArm: { value: new T.Vector3() }, uTie: { value: new T.Vector3() }, uSwayTop: { value: top }, uSwayLen: { value: Math.max(1e-3, len) },
    uArmFrom: { value: arm.from }, uArmLen: { value: arm.len }, uArmY: { value: arm.y }, uTieY: { value: tie.y }, uTieLen: { value: Math.max(1e-3, tie.len) }, uSwayInv: { value: new T.Matrix4() }, uSwayFwd: { value: new T.Matrix4() } };
  root.traverse((m) => { if (!m.isMesh || !m.material) return; const base = m.material, mt = base.clone(), prev = base.onBeforeCompile, key = base.customProgramCacheKey?.bind(base);
    let own = null; for (let n = m; n && !own; n = n.parent) own = n.userData?.hang || null; const isTie = { value: own === 'tie' ? 1 : 0 };
    mt.onBeforeCompile = (sh, r) => { prev?.call(mt, sh, r); Object.assign(sh.uniforms, U2, { uIsTie: isTie });
      sh.vertexShader = `uniform vec3 uLag; uniform vec3 uArm; uniform vec3 uTie; uniform float uSwayTop; uniform float uSwayLen; uniform float uArmFrom; uniform float uArmLen; uniform float uArmY;
uniform float uTieY; uniform float uTieLen; uniform float uIsTie; uniform mat4 uSwayInv; uniform mat4 uSwayFwd;\n${BEND}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 lp0 = (uSwayInv * modelMatrix * vec4(transformed, 1.0)).xyz, lp = lp0;
          float wa = clamp((abs(lp.x) - uArmFrom) / uArmLen, 0.0, 1.0); if (wa > 0.0) { vec3 pv = vec3(sign(lp.x) * uArmFrom, uArmY, 0.0); lp = pv + hangBend(lp - pv, uArm * wa); }
          if (uIsTie > 0.5) { vec3 pv = vec3(0.0, uTieY, lp0.z); lp = pv + hangBend(lp - pv, uTie * clamp((uTieY - lp.y) / uTieLen, 0.0, 1.0)); }
          vec3 pv = vec3(0.0, uSwayTop, 0.0); lp = pv + hangBend(lp - pv, uLag * pow(clamp((uSwayTop - lp.y) / uSwayLen, 0.0, 1.0), 1.25));
          transformed += inverse(mat3(modelMatrix)) * (mat3(uSwayFwd) * (lp - lp0)); }`); };
    mt.customProgramCacheKey = () => `${key ? key() : ''}|hang${isTie.value}`; m.material = mt;
    m.onBeforeRender = () => { U2.uSwayFwd.value.copy(root.matrixWorld); U2.uSwayInv.value.copy(root.matrixWorld).invert(); }; });
  return { set: (b, a, t) => { U2.uLag.value.set(...b); U2.uArm.value.set(...a); U2.uTie.value.set(...t); } };
}
// The lags themselves: three springs to each part (forward and back, twist, side to side), each part on its own
// material's: a softer material is left further behind, on a softer spring, and swings longer; one that does not bend
// never lags. kick(turn): the piece was turned to this (a DOMMatrix, CSS's axes): what hangs is left behind by the
// turn (in its own frame), then springs after it, passes and settles; turned over in a rush, it twists after. push(d):
// the piece is carried toward you (d > 0: held up close) or away (d < 0: put back on the wall) in a rush: what hangs
// trails behind, then swings past and settles. draw(): drawn again for each step until all is still.
const turn3 = (m) => { const S = flipY(); return S.clone().multiply(new T.Matrix4().fromArray(m.toFloat64Array())).multiply(S); };
function swinging(M, draw) {
  if (!M.sway) return null;
  const spring = (dr) => ({ dr, a: [0, 0, 0], v: [0, 0, 0], k: 26 + 110 * (1 - dr), c: 2.2 + 7 * (1 - dr), gain: dr > 0 ? 0.25 + 0.75 * dr : 0, cap: dr > 0 ? 0.1 + 0.45 * dr : 0 });
  const D = M.drapes || {}, P = { body: spring(M.drape ?? 1), arm: spring(D.arm ?? M.drape ?? 1), tie: spring(D.tie ?? 1) }, all = Object.values(P);
  if (all.every((p) => p.dr <= 0)) return null; let last = null, raf = 0, at = 0;
  const show = () => { const b = P.body.a; M.sway.set(b, P.arm.a.map((x, i) => x - b[i]), P.tie.a.map((x, i) => x - b[i])); };
  const tick = (now) => { const dt = Math.min(0.04, (now - (at || now)) / 1000) || 0.016; at = now; let left = 0;
    for (const p of all) for (let i = 0; i < 3; i++) { p.v[i] += (-p.k * p.a[i] - p.c * p.v[i]) * dt; p.a[i] = Math.max(-p.cap * 1.6, Math.min(p.cap * 1.6, p.a[i] + p.v[i] * dt)); left += Math.abs(p.a[i]) + Math.abs(p.v[i]) * 0.1; }
    show(); draw(); if (left > 0.0008) raf = requestAnimationFrame(tick); else { raf = 0; at = 0; for (const p of all) { p.a = [0, 0, 0]; p.v = [0, 0, 0]; } show(); draw(); } };
  const go = () => { if (!raf) { at = 0; raf = requestAnimationFrame(tick); } };
  return {
    kick(turn) { if (still()) return; const now = turn3(turn);
      if (last) { const e = last.clone().invert().multiply(now).elements, R = (r, c) => e[c * 4 + r], w = [(R(2, 1) - R(1, 2)) / 2, (R(0, 2) - R(2, 0)) / 2, (R(1, 0) - R(0, 1)) / 2];
        for (const p of all) for (let i = 0; i < 3; i++) p.a[i] = Math.max(-p.cap, Math.min(p.cap, p.a[i] - w[i] * p.gain)); }
      last = now; go(); },
    push(d) { if (still()) return; const v = new T.Vector3(0, 0, d).applyMatrix4(new T.Matrix4().extractRotation(last || new T.Matrix4()).invert());
      for (const p of all) { const w = Math.sqrt(p.k) * p.cap * 0.9; p.v[0] += v.z * w; p.v[2] -= v.x * w; } go(); },
  };
}
// ---------- raised work: letters, patches, embroidery ----------
// A shape drawn on a canvas (its mask: w × h texels, each 0 … 1) raised off a garment: each texel stands as high as
// it is far in from the shape's edge, rounded over `r` texels to its full height `hgt`, so a letter is domed like
// chenille and a patch is flat with a rolled edge. It is laid on the surface zAt(x, y) (px, y down, about the piece's
// middle) with its top left at (x0, y0), k px a texel. back: on the back of the piece, facing away from you; mirror:
// drawn the other way round (what is read from behind: the piece is turned over to see it).
function maskOf(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); draw(cx);
  const d = cx.getImageData(0, 0, w, h).data, m = new Float32Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; return m; }
// how far each texel is from the other side of the mask's edge (inside: to the outside; outside, with out: to the inside)
function distOf(m, w, h, out = false) {
  const D = new Float32Array(w * h), big = 1e6, inn = (i) => (out ? m[i] <= 0.5 : m[i] > 0.5);
  for (let i = 0; i < D.length; i++) D[i] = inn(i) ? big : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? (out ? big : 0) : D[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!D[i]) continue; D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!D[i]) continue; D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  return D;
}
// a mask grown out by e texels (the felt a chenille letter is sewn to, showing round it)
const grown = (m, w, h, e) => { const D = distOf(m, w, h, true), g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = m[i] > 0.5 || D[i] <= e ? 1 : 0; return g; };
function stamp(m, w, h, { x0, y0, k, zAt, hgt, r = 3, back = false, mirror = false, lift = 0.05 }) {
  const D = distOf(m, w, h), inside = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j * w + i] > 0.5, Dat = (i, j) => (i >= 0 && j >= 0 && i < w && j < h ? D[j * w + i] : 0);
  const pos = [], uvs = [], idx = [], vid = new Int32Array((w + 1) * (h + 1)).fill(-1);
  const vert = (i, j) => { const q = j * (w + 1) + i; if (vid[q] >= 0) return vid[q];
    const d = (Dat(i - 1, j - 1) + Dat(i, j - 1) + Dat(i - 1, j) + Dat(i, j)) / 4, t = Math.min(1, d / r), up = hgt * Math.sqrt(t * (2 - t));
    const x = x0 + (mirror ? w - i : i) * k, y = y0 + j * k, z = zAt(x, y); pos.push(x, -y, back ? z - lift - up : z + lift + up); uvs.push(x * 0.05, y * 0.05); return (vid[q] = pos.length / 3 - 1); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(i, j)) { const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); idx.push(a, d, b, a, c, d); }
  if (!idx.length) return null; const g = surface(pos, uvs, idx), N = g.attributes.normal; let nz = 0; for (let i = 0; i < N.count; i++) nz += N.getZ(i);
  // (facing the way it should: out of the front, or out of the back)
  if (nz < 0 !== back) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); }
  return g;
}
// letters drawn round an arc (a rocker: arching up, or down), in a bold face
function arcText(cx, text, X, Y, R, up, size, font) { cx.save(); cx.font = `900 ${size}px ${faceOf(font, '"Arial Black", Impact, "Helvetica Neue", sans-serif')}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const chars = [...text], widths = chars.map((c) => cx.measureText(c).width + size * 0.06), total = widths.reduce((a, b) => a + b, 0); let a = -total / 2 / R;
  for (let i = 0; i < chars.length; i++) { const da = widths[i] / R, mid = a + da / 2; cx.save(); if (up) { cx.translate(X + R * Math.sin(mid), Y - R * Math.cos(mid)); cx.rotate(mid); } else { cx.translate(X + R * Math.sin(mid), Y + R * Math.cos(mid)); cx.rotate(-mid); } cx.fillText(chars[i], 0, 0); cx.restore(); a += da; }
  cx.restore(); }
// What is worn with it: a shirt front in the open neck (pleated, with studs), a bow tie or a necktie at the collar, a
// square of silk in the breast pocket (a tuxedo has all three; any jacket may).
function dressed(all, L, { O, C, CX, CY, open, zF, small, hem, gap, ply }) {
  const flat = (pts, z, o = {}) => soft(pts, { depth: 0.3, puff: 0.5, bevel: 0.15, z, cells: 24, smooth: 1, ...o });
  // the shirt front: a bib, as worn under a tuxedo, its top in the neck and its foot rounded; worn closed only its top
  // shows in the open neck, worn open all of it fills the front down to the waist. Pleated, with studs down it; in its
  // own colour and of its own stuff.
  if (L.shirt) { const end = gap ? hem - 6 : open + 1.5, pleats = [-2.4, -1.2, 1.2, 2.4].map((dx) => ({ pts: [C(32 + dx, 9.6), C(32 + dx * 0.8, end - 2)], depth: 0.25, width: 0.3 }));
    const bib = gap ? O(`M24.2 7.2L39.8 7.2Q38.6 ${(7.2 + end) / 2} 37.8 ${end - 3}Q32 ${end + 2} 26.2 ${end - 3}Q25.4 ${(7.2 + end) / 2} 24.2 7.2Z`) : [C(24.2, 7.2), C(39.8, 7.2), C(32.8, end), C(31.2, end)];
    all.add(part(flat(bib, gap ? -(ply || 0.5) / 2 + 0.35 : 0.45, { grooves: pleats, cells: 40 }), L.shirtMat, L.shirt));
    for (let y = 15; y < (gap ? end - 3 : open - 2); y += 4.5) all.add(set(new T.SphereGeometry(0.42, 12, 8), 'plastic', '#0b0b0d', 0, y - CY, (gap ? -(ply || 0.5) / 2 + 0.35 : 0.45) + 0.75)); }
  const tie = L.tieColor, silk = (S, color, pattern, ink) => printSilk(part(S, 'silk', color), pattern, color, ink), tied = (S) => silk(S, tie, L.tiePattern, L.tieInk);
  if (L.tie === 'bow') { const lobe = O('M32 10.2Q29 7.2 27.4 7.8Q26.6 10.2 27.4 12.6Q29 13.2 32 10.2Z');
    all.add(tied(flat(lobe, 1.5, { puff: 0.9, round: 2 })), tied(flat(mirrored(lobe), 1.5, { puff: 0.9, round: 2 })), tied(flat(rrect(30.9 - CX, 8.9 - CY, 2.2, 2.6, 0.7), 1.9, { puff: 0.7 }))); }
  else if (L.tie === 'long') all.add(tied(flat(O(`M30.9 8.6H33.1L33.4 11L32.9 11.6L34.4 ${open - 3}L32 ${open + 0.4}L29.6 ${open - 3}L31.1 11.6L30.6 11Z`), 1.3, { puff: 0.7, round: 1.6 })));
  // a long tie: from the knot down to the waist. Under a closed coat it is tucked in (inside it, over the shirt: it shows
  // in the open neck, and more of it as the piece is turned); a coat worn open shows it all, lying over the front
  else if (L.tie === 'longtie') { const end = hem - 5, top = !gap ? 1.3 : Math.max(1.3, ...[12, 18, 24, 30, 36, 42, end].filter((y) => y <= end).flatMap((y) => [29, 32, 35].map((x) => zF(x, y) + 0.5)));
    const blade = O(`M30.9 8.6H33.1L33.4 11L32.9 11.6L35.1 ${end - 3}L32 ${end + 0.6}L28.9 ${end - 3}L31.1 11.6L30.6 11Z`);
    const b = tied(soft(blade, { depth: 0.3, puff: 0.6, bevel: 0.15, cells: 40, smooth: 1, round: 1.6, z: top })); if (gap) b.userData.hang = 'tie'; // (hanging free over an open coat, it swings on its own from the knot)
    all.add(b, tied(flat(rrect(30.7 - CX, 8.6 - CY, 2.6, 2.4, 0.6), top + 0.2, { puff: 0.8 }))); }
  // (the square: in the breast pocket on the left of the chest, unless a letter is there)
  // (the pocket sits on the chest clear of the lapel: a shawl lapel is wider, so the pocket goes further out and narrower)
  if (L.square && !L.letter) { const z = (x, y) => zF(x, y) + 0.35, P = L.collar === 'shawl' ? { x: 41.9, w: 4.4, y: 22.4 } : L.collar === 'lapel' ? { x: 38.6, w: 5.4, y: 21.3 } : { x: 37.4, w: 6, y: 21.3 };
    const k = P.w / 6, mx = P.x + P.w / 2, sq = O('M38.2 22L39.2 18.4L40.5 20.2L41.7 18L42.9 21.8Z').map(([x, y]) => [(x + CX - 40.4) * k + mx - CX, y + P.y - 21.3]);
    all.add(silk(soft(sq, { ...small, depth: 0.25, puff: 0.6, bevel: 0.12, z: z(mx, P.y - 0.8), round: 1.2 }), L.square, L.squarePattern, L.squareInk),
      part(soft(rrect(P.x - CX, P.y - CY, P.w, 1.2, 0.3), { ...small, depth: 0.25, puff: 0.2, bevel: 0.1, z: z(mx, P.y + 0.5) + 0.15 }), L.trim.mat, L.trim.color || L.color)); }
}
// A tie or a pocket square printed with its pattern: the silk keeps its own sheen and weave, and takes a printed map of
// its colour with the pattern inked over it in the second colour (tiled across the piece). Plain silk stays as it is.
const SILK_PRINTS = new Map();
function silkPrint(pattern, ground, ink) {
  const key = pattern + ground + ink; if (SILK_PRINTS.has(key)) return SILK_PRINTS.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = ground; c.fillRect(0, 0, 128, 128); c.fillStyle = ink; c.strokeStyle = ink;
  if (pattern === 'stripes') { c.lineWidth = 9; for (let x = -128; x < 256; x += 42) { c.beginPath(); c.moveTo(x, 128); c.lineTo(x + 128, 0); c.stroke(); } c.lineWidth = 3; for (let x = -110; x < 256; x += 42) { c.beginPath(); c.moveTo(x, 128); c.lineTo(x + 128, 0); c.stroke(); } }
  else if (pattern === 'dots') { for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]].slice(0, 2).concat([[0, 0], [128, 0], [0, 128], [128, 128], [64, 64]])) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } }
  else if (pattern === 'checks') { c.globalAlpha = 0.55; for (let i = 0; i < 128; i += 32) { c.fillRect(i, 0, 16, 128); c.fillRect(0, i, 128, 16); } c.globalAlpha = 1; for (let i = 0; i < 128; i += 32) for (let j = 0; j < 128; j += 32) c.fillRect(i, j, 16, 16); }
  else if (pattern === 'diamonds') { for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) { c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 10, y); c.lineTo(x, y + 14); c.lineTo(x - 10, y); c.closePath(); c.fill(); } }
  else if (pattern === 'paisley') { const drop = (x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.arc(0, 0, r, Math.PI * 0.1, Math.PI * 1.6); c.quadraticCurveTo(r * 1.6, -r * 1.7, r * 2.2, -r * 2.4); c.quadraticCurveTo(r * 1.4, -r * 0.6, r * Math.cos(Math.PI * 0.1), r * Math.sin(Math.PI * 0.1)); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, r * 0.45, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; c.restore(); };
    drop(36, 52, 13, 0.4); drop(98, 104, 13, 2.5); drop(100, 30, 8, -0.9); drop(30, 112, 7, 1.6); }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(4, 4); tex.anisotropy = 4; SILK_PRINTS.set(key, tex); return tex;
}
function printSilk(g, pattern, ground, ink, k = 1) { // (k: how many more times across it the print repeats; under 1, larger)
  if (!pattern || pattern === 'plain') return g; let tex = silkPrint(pattern, ground, ink); if (k !== 1) { tex = tex.clone(); tex.repeat.set(4 * k, 4 * k); tex.needsUpdate = true; }
  g.traverse((m) => { if (!m.isMesh || !m.material) return; const mm = m.material.clone(); mm.map = tex; mm.color = new T.Color('#ffffff'); mm.needsUpdate = true; m.material = mm; });
  return g;
}
// Patches sewn on, embroidered: a round one, a shield, a bar, a hexagon, a star, each its own colours and its own
// symbol, in order: high on each sleeve, on the chest, low on each sleeve, at the shoulders of the back, low on the
// back (the more the wearer has done, the more there are: look.badges). Where the jacket already carries something
// (lapels over the chest, elbow patches, a letter, a back patch) that place is passed over.
const BADGE_INKS = [['#1b2a6b', '#f2c230'], ['#f4efe2', '#c8102e'], ['#0f5132', '#f4efe2'], ['#2b2b33', '#ff5fa8'], ['#c8102e', '#f4efe2'], ['#f2c230', '#1b2a6b'], ['#3a1d5c', '#7ee0ff'], ['#e8e2d4', '#1d1d22'], ['#123a52', '#ffad45'], ['#5a1a1a', '#f2c230']];
const BADGE_SYMS = ['star5', 'die6', 'spade', 'crown', 'heart', 'diamond', 'club', 'skull', 'sparkle', 'target'];
function badges(all, L, F, B, CX, CY, lay, K) {
  if (!L.badges) return; const lapels = L.collar === 'lapel' || L.collar === 'shawl';
  const arms = !L.sleeveless; // (no sleeves, no patches on them)
  const spots = [...(arms ? [[12.3, 19.5, 0], [51.7, 19.5, 0]] : []), ...(lapels || L.letter ? [] : [[24.8, 21, 0]]), ...(L.elbows || !arms ? [] : [[9.2, 33, 0], [54.8, 33, 0]]), ...(lapels ? [[41.2, 31, 0]] : [[24.8, 29.5, 0]]),
    ...(L.patch ? [] : [[23, 15, 1], [41, 15, 1], [32, Math.min(46.5, 52 + L.length - 7.5), 1]])].slice(0, L.badges);
  spots.forEach(([cx, cy, back], i) => { const sz = 5.6, w = Math.round(sz * K), h = w, [ground, ink] = BADGE_INKS[i % BADGE_INKS.length], shape = i % 5;
    const path = (c) => { c.beginPath(); const r = w * 0.45, m = w / 2;
      if (shape === 0) c.arc(m, m, r, 0, Math.PI * 2);
      else if (shape === 1) { c.moveTo(m - r, m - r * 0.85); c.lineTo(m + r, m - r * 0.85); c.lineTo(m + r, m); c.quadraticCurveTo(m + r * 0.9, m + r * 0.7, m, m + r); c.quadraticCurveTo(m - r * 0.9, m + r * 0.7, m - r, m); c.closePath(); }
      else if (shape === 2) c.roundRect(m - r, m - r * 0.62, 2 * r, 1.24 * r, r * 0.25);
      else for (let k = 0; k <= (shape === 3 ? 6 : 10); k++) { const n = shape === 3 ? 6 : 10, a = -Math.PI / 2 + (k / n) * Math.PI * 2, rr = shape === 4 && k % 2 ? r * 0.55 : r; if (k) c.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); else c.moveTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); }
      c.closePath(); };
    const zs = back ? (x, y) => B.zBack(x, y) : (x, y) => F.zAt(x, y), o = { x0: cx - sz / 2 - CX, y0: cy - sz / 2 - CY, zAt: zs, back: !!back, mirror: !!back };
    lay(maskOf(w, h, (c) => { path(c); c.fill(); }), w, h, { ...o, hgt: 0.28, r: 2 }, 'canvas', ground);
    lay(maskOf(w, h, (c) => { path(c); c.lineWidth = w * 0.09; c.stroke(); }), w, h, { ...o, hgt: 0.45, r: 2, lift: 0.08 }, 'silk', ink);
    lay(maskOf(w, h, (c) => symbolAt(c, BADGE_SYMS[i % BADGE_SYMS.length], w / 2, h / 2 + (shape === 1 ? -w * 0.05 : 0), w * (shape === 2 ? 0.5 : 0.56))), w, h, { ...o, hgt: 0.3, r: 1.5, lift: 0.26 }, 'silk', ink); });
}
// What a jacket can carry beside its cut: leather patches at the elbows (on the back of each sleeve); a letter on the
// chest, chenille on a felt edge in a second colour, as a letterman's jacket has; and on the back a club's patch, a
// rocker arching over the top with its words, its symbol in the middle and a rocker under it, embroidered on a patch
// with a rolled edge, as a biker's jacket has (turn the jacket over to see the back).
function jacketWork(all, L, F, B, CX, CY) {
  const zF = (x, y) => F.zAt(x - CX, y - CY), zB = (x, y) => B.zBack(x - CX, y - CY), K = 8;
  const lay = (m, w, h, o, mat, color) => { const g = stamp(m, w, h, { k: 1 / K, ...o }); if (g) all.add(part(g, mat, color)); };
  badges(all, L, F, B, CX, CY, lay, K);
  // the elbows: a big oval of leather over the outside of each sleeve at the elbow, so it wraps round the sleeve's
  // edge: part of it on the front and part on the back, clipped to the sleeve, stitched round where it shows
  if (L.elbows && !L.sleeveless) { const pw = 11, ph = 16, ex = 6.2, ey = 31, w = pw * K, h = ph * K, x0 = ex - pw / 2, y0 = ey - ph / 2, sleeve = outline(JACKET_CUT.sleeve);
    const oval = (c) => { c.scale(K, K); c.translate(-x0, -y0); c.clip(new Path2D(JACKET_CUT.sleeve)); c.translate(ex, ey); c.rotate(0.2); c.beginPath(); c.ellipse(0, 0, pw * 0.42, ph * 0.46, 0, 0, Math.PI * 2); c.fill(); };
    const m = maskOf(w, h, oval), inSleeve = (x, y) => { let inn = false; for (let i = 0, j = sleeve.length - 1; i < sleeve.length; j = i++) { const [xi, yi] = sleeve[i], [xj, yj] = sleeve[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inn = !inn; } return inn; };
    for (const s of [1, -1]) for (const back of [false, true]) { const zs = back ? zB : zF, X0 = s > 0 ? x0 : 64 - x0 - pw;
      lay(m, w, h, { x0: X0 - CX, y0: y0 - CY, zAt: (x, y) => zs(x + CX, y + CY), hgt: 0.55, r: 9, back, mirror: s < 0 }, L.elbows.mat, L.elbows.color);
      // (the stitches: round the oval, a run at a time where it lies on the sleeve)
      const runs = [[]]; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, px = Math.cos(a) * pw * 0.36, py = Math.sin(a) * ph * 0.4, x = ex + px * Math.cos(0.2) - py * Math.sin(0.2), y = ey + px * Math.sin(0.2) + py * Math.cos(0.2);
        if (inSleeve(x, y) && inSleeve(x + 0.8, y) && inSleeve(x - 0.8, y)) runs[runs.length - 1].push([(s > 0 ? x : 64 - x) - CX, y - CY]); else if (runs[runs.length - 1].length) runs.push([]); }
      for (const run of runs) if (run.length > 1) all.add(stitches(run, (x, y) => zs(x + CX, y + CY) + (back ? -0.62 : 0.62), thread(L.elbows.color), { gap: 1.2, long: 0.7, thick: 0.18, closed: false, under: back })); } }
  // the letter: on the left of the chest (your right, facing it), on its felt
  if (L.letter) { const w = 10 * K, h = 11 * K, cx0 = 40.2, cy0 = L.collar === 'lapel' ? 30.5 : 20.8, n = L.letter.text.length, size = h * (n > 1 ? 0.78 / Math.sqrt(n) : 0.92);
    const m = maskOf(w, h, (c) => { c.font = `900 ${size}px ${faceOf(L.letter.font, 'Georgia, "Times New Roman", serif')}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = size * 0.08; c.lineJoin = 'round'; c.fillText(L.letter.text, w / 2, h / 2 + size * 0.04); c.strokeText(L.letter.text, w / 2, h / 2 + size * 0.04); });
    const o = { x0: cx0 - w / K / 2 - CX, y0: cy0 - h / K / 2 - CY, zAt: (x, y) => zF(x + CX, y + CY) };
    lay(grown(m, w, h, 4.5), w, h, { ...o, hgt: 0.25, r: 2 }, 'wool', L.letter.edge); lay(m, w, h, { ...o, hgt: 0.7, r: 5, lift: 0.2 }, L.letter.mat, L.letter.color); }
  // the back patch: rockers over and under, the symbol between, on a patch with a rolled edge; read from behind
  if (L.patch) { const P = L.patch, w = 26 * K, h = 32 * K, cx0 = 32, top = 11.5, X = w / 2, R1 = 26 * K, R2 = 26 * K, yTop = 0.5 * K, band = 5.2 * K, a = 0.46;
    const shapes = (c, kind) => { // kind: 'base' the patch cloth, 'edge' its rolled border, 'ink' the embroidery
      const rocker = (up, y) => { const Rr = up ? R1 : R2, Cy = up ? y + Rr : y - Rr; c.beginPath();
        if (up) { c.arc(X, Cy, Rr, -Math.PI / 2 - a, -Math.PI / 2 + a); c.arc(X, Cy, Rr - band, -Math.PI / 2 + a, -Math.PI / 2 - a, true); } else { c.arc(X, Cy, Rr, Math.PI / 2 + a, Math.PI / 2 - a, true); c.arc(X, Cy, Rr - band, Math.PI / 2 - a, Math.PI / 2 + a); }
        c.closePath(); return { Cy, Rr }; };
      const parts = [];
      if (P.top) parts.push(['top', true, yTop]); if (P.bottom) parts.push(['bottom', false, h - K * 0.5]);
      for (const [k, up, y] of parts) { const { Cy, Rr } = rocker(up, y); if (kind === 'base') c.fill(); else if (kind === 'edge') { c.lineWidth = 0.9 * K; c.stroke(); } else arcText(c, P[k], X, Cy, Rr - band / 2, up, Math.min(band * 0.62, (2 * (Rr - band / 2) * Math.sin(a) * 0.9) / Math.max(1, P[k].length * 0.74)), P.font); }
      if (P.symbol) { const sy = h / 2 + (P.top ? 0 : -2 * K) + (P.bottom ? 0 : 2 * K), r = 7.2 * K; c.beginPath(); c.arc(X, sy, r, 0, Math.PI * 2);
        if (kind === 'base') c.fill(); else if (kind === 'edge') { c.lineWidth = 0.9 * K; c.stroke(); } else symbolAt(c, P.symbol, X, sy, r * 1.45); } };
    const o = { x0: cx0 - w / K / 2 - CX, y0: top - CY, zAt: (x, y) => zB(x + CX, y + CY), back: true, mirror: true };
    lay(maskOf(w, h, (c) => shapes(c, 'base')), w, h, { ...o, hgt: 0.3, r: 2 }, 'canvas', P.color);
    lay(maskOf(w, h, (c) => shapes(c, 'edge')), w, h, { ...o, hgt: 0.55, r: 3, lift: 0.1 }, 'silk', P.edge);
    lay(maskOf(w, h, (c) => shapes(c, 'ink')), w, h, { ...o, hgt: 0.32, r: 1.5, lift: 0.32 }, 'silk', P.ink); }
}

// ---------- a drink ----------
// (ui/drink3d.js: the vessel, what is in it and on it, and its life)

// ---------- a foil pack ----------
// A pillow of foil (its look's material: metal is foil), crimped shut top and bottom, a label printed across its front.
// Torn open where it is taken hold of: tear(x, y) tears a seam down from the top at x toward (x, y), the narrower side
// folding back off it; rip(t) pulls it the rest of the way open.
export const PACK_PX = { w: 62, h: 88, seal: 9 };
// A foil pack's wear: how creased it is, and where. hw, hh: half its pillow's width and height (px; y up). Seeded by
// its look, so each set is creased its own way and stays so. → { h(x, y): the creases' height }
function foilField(L, hw, hh) {
  let seed = 7; for (const ch of `${L.name}|${L.color}`) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const hash = (i, j, k = 0) => { let h = (i * 374761393 + j * 668265263 + (seed + k * 2246822519) * 3266489917) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, k = 0) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(i, j, k), b = hash(i + 1, j, k), c = hash(i, j + 1, k), d = hash(i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const ridge = (x, y, k) => 1 - Math.abs(2 * noise(x, y, k) - 1); // (a crease: sharp along a line, the noise's middle)
  const W = L.wrinkle, corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => ({ x: sx * hw, y: sy * hh, sx, sy, off: 5 + hash(i, 1, 9) * 6, tw: (hash(i, 2, 9) - 0.5) * 0.5 }));
  // how worked the foil is at a point: patches of it smooth and patches crumpled; the corners and the crimped ends most
  const worked = (x, y) => { const patch = Math.max(0, Math.min(1, (noise(x * 0.06 + 3, y * 0.06 - 2, 1) - 0.35) * 2.6)), end = Math.exp(-(hh - Math.abs(y)) / 5);
    const corner = Math.max(...corners.map((c) => Math.exp(-Math.hypot(x - c.x, y - c.y) / 10))); return Math.min(1.4, 0.35 * patch + 0.9 * corner + 0.55 * end); };
  const h = (x, y) => { if (!W) return 0; let z = 0;
    // a big fold across each corner (a line at about 45°, where the corner was bent over), and a fan of small creases there
    for (const c of corners) { const dx = (x - c.x) * -c.sx, dy = (y - c.y) * -c.sy, d = (dx + dy) / Math.SQRT2 - c.off + c.tw * (dx - dy), near = Math.exp(-Math.hypot(dx, dy) / 12);
      z += 1.4 * Math.exp(-((d / 1.3) ** 2)) * near; z += 0.4 * Math.sin(Math.atan2(dy, dx) * 15 + noise(x * 0.2, y * 0.2, 3) * 5) * Math.exp(-Math.hypot(dx, dy) / 6); }
    // puckers along the crimps: small folds running into them, the foil gathered there
    const end = Math.exp(-(hh - Math.abs(y)) / 3.5); z += 0.45 * end * Math.sin(x * 1.25 + noise(x * 0.3, y > 0 ? 1 : 5, 4) * 4);
    // a few long creases where it was bent, and a fine crumple only where it is worked
    z += 0.9 * Math.max(0, ridge(x * 0.05 + y * 0.03, y * 0.07, 5) - 0.82) * 5 * Math.max(0.3, worked(x, y));
    z += 0.18 * (noise(x * 0.55, y * 0.55, 6) - 0.5) * worked(x, y);
    return W * z; };
  return { h, noise };
}
function packModel(L) {
  const { w: W, h: H, seal: S } = PACK_PX, root = new T.Group(), all = new T.Group(); all.scale.setScalar(U); root.add(all);
  // the creases a foil pack has from being made and handled (how many: its look's wrinkle), as wear has them: not a
  // pattern over all of it but where the foil was worked. Smooth in places; a big fold or two across each corner, and
  // a fan of small ones there; puckered along the crimps, where it is gathered; a few long creases where it was
  // bent.
  const FOIL = foilField(L, W / 2, H / 2 - S), crease = (x, y) => FOIL.h(x, y);
  const pillow = soft(rrect(-W / 2, -H / 2 + S - 1, W, H - 2 * S + 2, 2), { depth: 0.3, bevel: 0.3, puff: 2.3, face: 'both', under: 1.7, round: 13, cells: 96, smooth: 1, ripple: crease });
  const bag = part(pillow, L.mat, L.color); all.add(bag);
  // the crimps: flat seals pressed in ridges, their outer edge cut in a zigzag (modelled finely: a ridge every 2.2 px)
  const zig = (y0, y1, outerTop, x0 = -W / 2, x1 = W / 2) => { const pts = [], n = Math.max(2, Math.round((x1 - x0) / 3)), dy = outerTop ? -1.2 : 1.2, oy = outerTop ? y0 : y1, iy = outerTop ? y1 : y0;
    for (let k = 0; k <= n; k++) pts.push([x0 + ((x1 - x0) * k) / n, oy + (k % 2 ? dy : 0)]); return outerTop ? [...pts, [x1, iy], [x0, iy]] : [[x0, iy], [x1, iy], ...pts.reverse()]; };
  const ridges = (x0, x1, y0, y1) => Array.from({ length: Math.floor((x1 - x0) / 2.2) }, (_, k) => ({ pts: [[x0 + 1.1 + k * 2.2, y0 + 0.5], [x0 + 1.1 + k * 2.2, y1 - 0.5]], depth: 0.35, width: 0.5 }));
  const crimp = (pts, x0, x1, y0, y1) => part(soft(pts, { depth: 0.5, bevel: 0.2, puff: 0.15, face: 'both', under: 0.15, cells: Math.ceil((x1 - x0) / 0.22), smooth: 0, grooves: ridges(x0, x1, y0, y1) }), L.crimp.mat, L.crimp.color);
  const bottomCrimp = crimp(zig(H / 2 - S, H / 2, false), -W / 2, W / 2, H / 2 - S, H / 2); all.add(bottomCrimp);
  const line = H / 2 - S; let tops = [crimp(zig(-H / 2, -H / 2 + S, true), -W / 2, W / 2, -H / 2, -H / 2 + S)]; all.add(tops[0]);
  // the print: over the whole front, bent to the pillow. Its pattern in two inks (the second lets the foil show through
  // as much as the look's `clear` says), and across it the label band with the set's name and its emblem.
  const PW = W, PH = H - 2 * S + 2, print = (() => { const g = new T.PlaneGeometry(PW, PH, 96, 136), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) P.setZ(k, pillow.zAt(P.getX(k), -P.getY(k)) + 0.12); g.computeVertexNormals(); return g; })();
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * PH / PW); const c = cv.getContext('2d'), cw = cv.width, chh = cv.height;
  const [ia, ib] = L.print.colors, mix = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const bandY = chh * 0.56, bandH = chh * 0.3;
  // (a colour may run into another across the pack: the ground from its ink into its fade, the pattern likewise, at the look's angle)
  const run = (from, to, a) => { if (!to) return mix(from, a); const an = (L.print.angle || 0) * Math.PI / 180, dx = Math.cos(an) * cw / 2, dy = Math.sin(an) * chh / 2, g = c.createLinearGradient(cw / 2 - dx, chh / 2 - dy, cw / 2 + dx, chh / 2 + dy); g.addColorStop(0, mix(from, a)); g.addColorStop(1, mix(to, a)); return g; };
  c.fillStyle = run(ia, L.print.fade, 1); c.fillRect(0, 0, cw, chh);
  const pat = L.print.pattern;
  // the pattern: cut out of the ground, then inked in the second colour (as clear as the look says: the foil shows there)
  const shapes = () => { if (pat === 'burst') { const cx = cw / 2, cy = bandY + bandH / 2, R = Math.hypot(cw, chh); for (let i = 0; i < 28; i += 2) { const a0 = (i / 28) * Math.PI * 2, a1 = ((i + 1) / 28) * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); c.fill(); } }
  else if (pat === 'stripes') { c.save(); c.translate(cw / 2, chh / 2); c.rotate(-0.6); for (let x = -chh * 1.5; x < chh * 1.5; x += 56) c.fillRect(x, -chh * 1.5, 26, chh * 3); c.restore(); }
  else if (pat === 'dots') { for (let y = 10, r = 0; y < chh; y += 26, r++) for (let x = (r % 2) * 13 + 10; x < cw; x += 26) { const k = 3 + 8 * (1 - Math.abs(y - bandY) / chh); c.beginPath(); c.arc(x, y, k, 0, 7); c.fill(); } }
  else if (pat === 'waves') { for (let y = -20; y < chh + 40; y += 44) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= cw; x += 8) c.lineTo(x, y + Math.sin(x / 40) * 12); c.lineTo(cw, y + 20); for (let x = cw; x >= 0; x -= 8) c.lineTo(x, y + 20 + Math.sin(x / 40) * 12); c.fill(); } }
  else if (pat === 'diamonds') { for (let y = 0, r = 0; y < chh + 40; y += 40, r++) for (let x = (r % 2) * 30; x < cw + 40; x += 60) { c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 14, y); c.lineTo(x, y + 18); c.lineTo(x - 14, y); c.fill(); } } };
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; shapes(); c.globalCompositeOperation = 'source-over'; c.fillStyle = run(ib, L.print.inkFade, 1 - L.print.clear * 0.85); shapes();
  // a glow behind the band, then the band, its emblem and the name
  const glow = c.createRadialGradient(cw / 2, bandY + bandH / 2, 4, cw / 2, bandY + bandH / 2, cw * 0.6); glow.addColorStop(0, 'rgba(255,255,255,.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = glow; c.fillRect(0, 0, cw, chh);
  c.fillStyle = L.label.color; c.fillRect(0, bandY, cw, bandH); c.fillStyle = mix(ia, 0.9); c.fillRect(0, bandY - 5, cw, 5); c.fillRect(0, bandY + bandH, cw, 5);
  const sym = SYMBOLS[L.symbol?.id], sz = chh * 0.24 * (L.symbol?.size ?? 1); // (as big as the look says, where it says: moved from over the band by x, y)
  if (sym) { c.save(); c.translate(cw / 2 - sz / 2 + (L.symbol.x || 0) * cw * 0.42, bandY - chh * 0.24 * 1.15 + (chh * 0.24 - sz) / 2 + (L.symbol.y || 0) * chh * 0.45); c.scale(sz / 24, sz / 24); c.lineWidth = 2.4; c.lineJoin = c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6; c.strokeStyle = L.symbol.color; c.stroke(new Path2D(sym.d)); for (const [x, y] of sym.dots || []) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fillStyle = L.symbol.color; c.fill(); } c.restore(); }
  c.fillStyle = L.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(bandH * 0.42)}px ${faceOf(L.font, '"Fredoka", "Trebuchet MS", sans-serif')}`; c.fillText((L.name || '').toUpperCase(), cw / 2, bandY + bandH / 2, cw * 0.9);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const printed = new T.Mesh(print, new T.MeshPhysicalMaterial({ map: tex, transparent: true, alphaTest: 0.02, roughness: 0.3, metalness: L.print.shine, clearcoat: 1, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }));
  all.add(printed);
  // Torn open. A tear runs down from the top where it is started, following the hand as it is pulled down; the
  // narrower side of the face comes away from the wider and folds back off it like a sheet: bent round over a short
  // radius along a line from the end of the tear out to the side, the rest of it carried round flat, the foil
  // crinkling only in that bend (and lifting a little along the torn edge of the side that stays). The front is cut
  // apart along the tear (each triangle goes with the side its middle is on). Inside, the foil's own silver, and the
  // top trick lying in it: drawn behind the canvas (ui/foilpack.js, the Gear maker), seen through a card-shaped hole
  // that writes nothing and keeps the back of the pack from being drawn there.
  const silver = new T.MeshPhysicalMaterial({ color: '#a7adb8', metalness: 0.85, roughness: 0.42, side: T.BackSide, envMapIntensity: 0.7 }); // (the foil's inside: dull silver)
  const tearable = (mesh) => { const g0 = mesh.geometry, g = g0.index ? g0.toNonIndexed() : g0.clone(); mesh.geometry = g; return { g, orig: g0.index ? Uint32Array.from(g0.index.array) : Uint32Array.from({ length: g0.attributes.position.count }, (_, i) => i), base: g.attributes.position.array.slice(), n: g0.attributes.position.count }; };
  const bagMeshes = []; bag.traverse((m) => { if (m.isMesh) bagMeshes.push(m); });
  const sheets = [...bagMeshes.map(tearable), tearable(printed)];
  for (const m of bagMeshes) bag.add(new T.Mesh(m.geometry, silver));
  const cardW = W * 0.8, cardH = Math.min(cardW * 1.39, (H - 2 * S) * 0.92), hole = new T.Mesh(new T.ShapeGeometry((() => { const sh = new T.Shape(), r = 2.5, x = -cardW / 2, y = -cardH / 2;
    sh.moveTo(x + r, y); sh.lineTo(x + cardW - r, y); sh.quadraticCurveTo(x + cardW, y, x + cardW, y + r); sh.lineTo(x + cardW, y + cardH - r); sh.quadraticCurveTo(x + cardW, y + cardH, x + cardW - r, y + cardH);
    sh.lineTo(x + r, y + cardH); sh.quadraticCurveTo(x, y + cardH, x, y + cardH - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; })()),
    new T.MeshBasicMaterial({ blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.ZeroFactor, side: T.DoubleSide }));
  hole.position.z = -0.4; hole.renderOrder = -10; all.add(hole);
  const top = line + 0.5, bottom = -H / 2 + S, st = { x0: null, path: [], theta: 0, away: 0 };
  const pathX = (y) => { const P = st.path; if (y >= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (y >= P[i][1]) { const [ax, ay] = P[i - 1], [bx, by] = P[i]; return bx + ((ax - bx) * (y - by)) / (ay - by || 1); } return P[P.length - 1][0]; };
  const fold = (s = st.x0 >= 0 ? 1 : -1) => { const P = st.path, [ex, ey] = P[P.length - 1], bx = s * W / 2, by = ey + (top - ey) * 0.3, ul = Math.hypot(bx - ex, by - ey) || 1, u = [(bx - ex) / ul, (by - ey) / ul];
    let n = [-u[1], u[0]]; if (n[0] * (s * W / 2 - ex) + n[1] * (top - ey) < 0) n = [-n[0], -n[1]]; return { ex, ey, s, u, n }; };
  // (bent over round the hinge F by th: a point at x, y, z of the flat face, out as where it goes; crinkled only in the bend)
  const bend = (F, th, x, y, z, out, o) => { const r = 2.6, arc = r * th, rx = x - F.ex, ry = y - F.ey, d = rx * F.n[0] + ry * F.n[1], al = rx * F.u[0] + ry * F.u[1]; if (d <= 0 || th <= 0) { out[o] = x; out[o + 1] = y; out[o + 2] = z; return; }
    const a = Math.min(d / r, th), nd = d <= arc ? r * Math.sin(a) : r * Math.sin(th) + (d - arc) * Math.cos(th), nz = d <= arc ? r * (1 - Math.cos(a)) : r * (1 - Math.cos(th)) + (d - arc) * Math.sin(th);
    const k = z + (d < arc ? 0.4 * (th / Math.PI) * Math.sin((Math.PI * d) / arc) * Math.sin(al * 1.45 + FOIL.h(al * 3, d * 3) * 2.5) : 0);
    out[o] = F.ex + F.u[0] * al + F.n[0] * (nd - Math.sin(a) * k); out[o + 1] = F.ey + F.u[1] * al + F.n[1] * (nd - Math.sin(a) * k); out[o + 2] = nz + Math.cos(a) * k; };
  // Both faces tear: the front's flap folds forward off it, the back's backward (the pack opening like a mouth, nothing
  // left behind the trick on that side). Done (away), the side left crumples up and folds over too, the other way.
  const shape = () => { if (!st.path.length) return; const F = fold(), F2 = st.away > 0 ? fold(-F.s) : null, th = st.theta;
    const sideOf = (x, y) => (y > F.ey - 0.01 && (x - pathX(y)) * F.s > 0 ? 1 : 0);
    const move = (x, y, z, side, out, o, back = false) => { if (back) z = -z;
      if (st.away > 0) z += st.away * 1.5 * (FOIL.noise(x * 0.32, y * 0.32, 11) - 0.5) + st.away * 0.6 * (FOIL.noise(x * 0.9, y * 0.9, 12) - 0.5); // (crumpled as it goes)
      if (side) bend(F, th, x, y, z, out, o);
      else { const dx = Math.abs(x - pathX(y)); if (y > F.ey) z += 0.45 * Math.exp(-dx / 1.4) * Math.min(1, (y - F.ey) / 3); if (F2) bend(F2, st.away * Math.PI * 0.75, x, y, z, out, o); else { out[o] = x; out[o + 1] = y; out[o + 2] = z; } }
      if (back) out[o + 2] = -out[o + 2]; };
    for (const T0 of sheets) { const P = T0.g.attributes.position.array, B0 = T0.base, N = new Float32Array(T0.n * 12), side = new Uint8Array(B0.length / 9);
      for (let t = 0; t < side.length; t++) { const i = t * 9, bk = B0[i + 2] + B0[i + 5] + B0[i + 8] < 0, sd = sideOf((B0[i] + B0[i + 3] + B0[i + 6]) / 3, (B0[i + 1] + B0[i + 4] + B0[i + 7]) / 3) + (bk ? 2 : 0); side[t] = sd;
        for (let v = 0; v < 9; v += 3) move(B0[i + v], B0[i + v + 1], B0[i + v + 2], sd & 1, P, i + v, bk);
        const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
        for (let v = 0; v < 3; v++) { const q = (T0.orig[t * 3 + v] * 4 + sd) * 3; N[q] += cx; N[q + 1] += cy; N[q + 2] += cz; } }
      const NA = T0.g.attributes.normal.array; for (let t = 0; t < side.length; t++) for (let v = 0; v < 3; v++) { const q = (T0.orig[t * 3 + v] * 4 + side[t]) * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1, o = (t * 3 + v) * 3; NA[o] = N[q] / l; NA[o + 1] = N[q + 1] / l; NA[o + 2] = N[q + 2] / l; }
      T0.g.attributes.position.needsUpdate = T0.g.attributes.normal.needsUpdate = true; T0.g.computeBoundingSphere(); }
    // (the top crimp: cut in two where the tear starts, the flap's half going with the flap; away, the rest go with the rest)
    const crimps = [[tops[F.s > 0 ? 1 : 0], 1], ...(st.away > 0 ? [[tops[F.s > 0 ? 0 : 1], 0], [bottomCrimp, 0]] : [])];
    for (const [cr, sd] of crimps) cr?.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, B0 = (m.userData.base ||= g.attributes.position.array.slice()), P = g.attributes.position.array; for (let i = 0; i < B0.length; i += 3) move(B0[i], B0[i + 1], B0[i + 2], sd, P, i, B0[i + 2] < 0); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }); };
  // how far it is torn: 0 (not yet) to 1 (down to the bottom crimp)
  const progress = () => (st.path.length ? Math.max(0, Math.min(1, (top - st.path[st.path.length - 1][1]) / (top - bottom))) : 0);
  return { root, w: W, h: H, unit: U, box: [-12, -18, W + 12, H + 8], rest: [-8, 16], card: [cardW, cardH],
    // tear(x, y): torn from the top at x (the first time) down toward (x, y), px of the pack, y up → how far it is torn
    tear(x, y) { if (st.x0 == null) { st.x0 = Math.max(-W / 2 + 6, Math.min(W / 2 - 6, x)); st.path = [[st.x0, H / 2 + 1]]; all.remove(tops[0]); const c0 = st.x0;
        tops = [crimp(zig(-H / 2, -H / 2 + S, true, -W / 2, c0), -W / 2, c0, -H / 2, -H / 2 + S), crimp(zig(-H / 2, -H / 2 + S, true, c0, W / 2), c0, W / 2, -H / 2, -H / 2 + S)]; all.add(...tops); }
      const P = st.path, [lx, ly] = P[P.length - 1], ny = Math.max(bottom, Math.min(ly - 0.8, y)); if (ny < ly - 0.79) { const nx = Math.max(-W / 2 + 4, Math.min(W / 2 - 4, lx + Math.max(-0.7, Math.min(0.7, (x - lx) / Math.max(1, ly - ny))) * (ly - ny))); P.push([nx, ny]); }
      st.theta = Math.max(st.theta, Math.min(Math.PI * 0.8, 0.7 + progress() * 2.6)); shape(); return progress(); },
    // rip(t): pulled the rest of the way open (0 to 1): the flap folded right back off it
    rip(t) { if (!st.path.length) this.tear(st.x0 ?? W / 4, top); st.theta = Math.max(st.theta, Math.PI * (0.8 + 0.2 * t)); shape(); },
    // away(t): done with, the rest of it crumpling up and folding over (0 to 1); the card's hole closes (the trick is out)
    away(t) { if (!st.path.length) this.rip(1); st.away = t; hole.visible = t <= 0; shape(); },
    torn: () => progress() };
}
// A pack on a canvas of its own, to be torn open: → { canvas, draw(turn), tearAt(nx, ny): torn toward that point of the
// canvas (0 to 1 across and down it) → how far it is torn, rip(t), away(t): crumpled up, done with, inside }, or null with no WebGL (ui/foilpack.js opens
// it without the body then). inside: what is in it, as the page draws it behind the canvas (css px a px of the pack's,
// the card's width and height there, and its turn as it is drawn).
export async function packStage(L, size) {
  try { await load(); T = three(); } catch { return null; }
  const M = packModel(L), dpr = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), ar = 1.45; cv.width = Math.round(size * dpr); cv.height = Math.round(size * ar * dpr);
  Object.assign(cv.style, { width: `${size}px`, height: `${Math.round(size * ar)}px` }); const cx = cv.getContext('2d');
  const half = (M.h / 2 + 14) * U, view = [-half / ar, -half, half / ar, half];
  let turn = new DOMMatrix().rotateSelf(...M.rest, 0);
  const st = { onDraw: null }, draw = (m) => { if (m) turn = m; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(renderGroup(M.root, { w: cv.width, h: cv.height, view, turn }), 0, 0); st.onDraw?.(turn); };
  draw();
  const toPack = (nx, ny) => [((nx - 0.5) * 2 * half) / ar / U, ((0.5 - ny) * 2 * half) / U];
  return { canvas: cv, draw, tearAt: (nx, ny) => { const f = M.tear(...toPack(nx, ny)); draw(); return f; }, rip: (t) => { M.rip(t); draw(); }, away: (t) => { M.away(t); draw(); }, torn: () => M.torn(),
    inside: { k: (size * ar) / (2 * (M.h / 2 + 14)), w: M.card[0], h: M.card[1], onDraw: (f) => { st.onDraw = f; f(turn); } } };
}

// ---------- on the element ----------
// How big a piece comes up when it is held up close: always the same, whatever it was on its shelf or the wall (larger
// than it is anywhere there), within the screen. (A wallet opens out round this; a drink's view takes in its steam.)
const HELD = { wallet: 420, jacket: 560, drink: 360 };
const MODELS = new Map(), queue = []; let busy = false;
const keyOf = (spec) => `${spec.kind}|${JSON.stringify(spec.look)}|${spec.notes || 0}|${JSON.stringify(spec.slots || '')}`;
const modelOf = (spec) => { const key = keyOf(spec); WEAR.on = spec.kind !== 'drink' && spec.look?.wear > 0; Object.assign(WEAR, { amt: +spec.look?.wear || 0, fade: spec.look?.wearFade ?? 0.75, scuff: spec.look?.wearScuff ?? 0.5, tear: spec.look?.wearTear ?? 0 }); if (!MODELS.has(key)) MODELS.set(key, spec.kind === 'wallet' ? withPulls(withRope(walletModel(spec.look, spec.notes || 0, spec.slots))) : spec.kind === 'drink' ? drinkModel(spec.look, (spec.notes || 0) / 100) : jacketModel(spec.look)); WEAR.on = false; return MODELS.get(key); };
// make these ready ahead of being shown (specs as embody takes): each is built, and drawn once so its shaders are compiled
// pace(ms, kind): what to wait on between pieces; each thing is made in two, built and then drawn (see dice3d.preload)
// a model as embody makes it (made once for its spec, then the same one): for a look at it outside the page's own (tests)
// a foil pack of its own (to be torn: each a fresh one), for filming (ui/channels/filmed.js)
export function packBody(L) { T = three(); return packModel(L); }
export async function modelFor(spec) { await load(); T = three(); return modelOf(spec); }
export async function prepare(specs, onProgress = () => {}, pace = () => new Promise((r) => setTimeout(r, 0))) { await load(); T = three(); let done = 0, took;
  await pace(undefined, 'gear');
  for (const spec of specs) {
    // (a foil pack is made fresh each time it is shown, as it is torn: one is made and drawn here only so its shaders are ready;
    // a model already made is skipped)
    const key = keyOf({ ...spec, notes: spec.notes ?? (spec.kind === 'drink' ? 100 : spec.look.type === 'clip' ? 1 : 0) }); if (spec.kind !== 'pack' && MODELS.has(key)) { onProgress(++done / specs.length); continue; }
    took = await inTwo(pace, 'gear', () => { const M = spec.kind === 'pack' ? packModel(spec.look) : modelOf({ ...spec, notes: spec.notes ?? (spec.kind === 'drink' ? 100 : spec.look.type === 'clip' ? 1 : 0) }); M.pose?.(0); if (M.frame) M.frame(M.state(), 0, null); return { grp: M.root, flat: true }; }, (m) => renderGroup(m.grp, { w: 96, h: 96, view: [-3, -3, 3, 3] }));
    onProgress(++done / specs.length); await pace(took, 'gear'); } }
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// spec: { kind: 'wallet' | 'jacket' | 'drink', look, notes (a wallet's cash notes; how full a drink is, of 100), name, sub,
// pinned(): is it kept open }. face: the drawn piece
// (it keeps its place and what it holds; its own drawing gives way to the body). el: the thing it is held as.
export function embody(el, face, spec) { if (typeof document === 'undefined') return; queue.push([el, face, spec, 0]); if (!busy) { busy = true; requestAnimationFrame(pump); } }
async function pump() {
  try { await load(); T = three(); } catch { queue.length = 0; busy = false; return; }
  const start = performance.now();
  while (queue.length && performance.now() - start < 14) { const job = queue.shift(), [el, face, spec] = job;
    if (!el.isConnected || !face.getBoundingClientRect().width) { if (++job[3] < 600) queue.push(job); break; } // not on the page yet: its turn comes round again
    try { dress(el, face, spec); } catch (e) { console.error('gear3d', spec.kind, e); } }
  if (queue.length) requestAnimationFrame(pump); else busy = false;
}
function dress(el, face, spec) {
  const M = modelOf(spec);
  const [bx0, by0, bx1, by1] = M.box, bw = bx1 - bx0, bh = by1 - by0, k = Math.min(1100 / Math.max(bw, bh), (face.getBoundingClientRect().width / M.w) * Math.min(2, devicePixelRatio || 1) * 1.15);
  const canvasAt = (cls) => { const cv = document.createElement('canvas'); cv.width = Math.round(bw * k); cv.height = Math.round(bh * k); cv.className = cls; Object.assign(cv.style, { left: `${bx0}px`, top: `${by0}px`, width: `${bw}px`, height: `${bh}px` }); return cv; };
  const under = canvasAt('g3-under'), over = canvasAt('g3-over'), ux = under.getContext('2d'), ox = over.getContext('2d');
  const u = M.unit || U, view = [(bx0 - M.w / 2) * u, -(by1 - M.h / 2) * u, (bx1 - M.w / 2) * u, -(by0 - M.h / 2) * u];
  const st = { t: 0, want: 0, raf: 0, lean: null, hover: false };
  // one picture: the model as it is at t (how far open), turned as it rests (less so the further open: open, it lies flat)
  const draw = () => { const [rx, ry] = st.lean || M.rest, e = 1 - st.t, turn = new DOMMatrix().rotateSelf(e * rx, e * ry, 0);
    M.pose(st.t); if (M.frame) { const now = performance.now(); M.frame(st.life ||= M.state(), st.at ? (now - st.at) / 1000 : 0, turn); st.at = now; } /* a drink's life (its slosh, fizz, steam) */ ux.clearRect(0, 0, under.width, under.height); ux.drawImage(renderGroup(M.root, { w: under.width, h: under.height, view, turn }), 0, 0);
    const shown = st.t >= 1 || !!M.flat; ox.clearRect(0, 0, over.width, over.height);
    if (shown) for (const [x, y, w, h] of M.over) { const a = [(x - bx0) * k, (y - by0) * k, w * k, h * k]; ox.drawImage(under, ...a, ...a); } // what lies over the things it holds
    face.classList.toggle('shown', shown); face.classList.toggle('shut', st.t <= 0 && !M.flat); };
  const run = () => { cancelAnimationFrame(st.raf); let last = performance.now();
    const tick = (now) => { const d = (now - last) / 420; last = now; st.t = st.want > st.t ? Math.min(st.want, st.t + d) : Math.max(st.want, st.t - d); draw(); if (st.t !== st.want && el.isConnected) st.raf = requestAnimationFrame(tick); };
    if (still()) { st.t = st.want; draw(); } else st.raf = requestAnimationFrame(tick); };
  // (a wallet looked into in the hand stays shut where it lies)
  const aim = () => { const want = !M.flat && spec.kind === 'wallet' && ((st.hover && !spec.still) || spec.pinned?.()) ? 1 : 0; if (want !== st.want) { st.want = want; run(); } };
  face.querySelector(':scope > .g3-under')?.remove(); face.querySelector(':scope > .g3-over')?.remove(); face.prepend(under); face.append(over);
  face.classList.add('g3d'); el.classList.add('g3d', 'th-still');
  if (M.emblem) face.style.setProperty('--g3-ex', `${M.emblem[0]}px`), face.style.setProperty('--g3-ey', `${M.emblem[1]}px`);
  face.style.setProperty('--g3-gutter', `${M.gutter || 0}px`);
  el.addEventListener('pointerenter', () => { st.hover = true; aim(); }); el.addEventListener('pointerleave', () => { st.hover = false; st.lean = null; aim(); if (spec.kind !== 'wallet') draw(); });
  el.addEventListener('click', () => requestAnimationFrame(aim));
  // a jacket or a drink turns toward the pointer on it, as a card leans
  if (spec.kind !== 'wallet') el.addEventListener('pointermove', (ev) => { const r = el.getBoundingClientRect(); if (!r.width || still()) return; const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
    st.lean = spec.kind === 'drink' ? [M.rest[0] - y * 16, x * 24] : [-y * 16, x * 24]; /* (a drink keeps being seen from above as it leans) */ swing?.kick(new DOMMatrix().rotateSelf(st.lean[0], st.lean[1], 0)); cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(draw); }, { passive: true });
  const swing = spec.kind === 'jacket' ? swinging(M, draw) : null; // on its shelf too: leaning toward the pointer, it swings a little and settles
  // in the hand (ui/spin.js): the body itself, turned freely
  // (a wallet comes up larger: open, what it holds must be read in it)
  el._look = (least) => { const room = Math.min(innerWidth || 1e4, innerHeight || 1e4) * 0.8, size = Math.round(Math.min(room, Math.max(least, HELD[spec.kind] || 300))), px = Math.round(size * Math.min(2, devicePixelRatio || 1)), cv = document.createElement('canvas'); cv.width = cv.height = px; Object.assign(cv.style, { width: `${size}px`, height: `${size}px` });
    const cx = cv.getContext('2d'), wrap = document.createElement('div'); wrap.className = 'g3-look'; wrap.append(cv); let R = new DOMMatrix(), t = 0, want = 0, raf = 0, lifeUp = null, lastUp = 0;
    // shut, it fills the view; open, the view takes in all of it however it is turned
    // (a drink's view takes in its steam and its umbrella, over it)
    const near = (spec.kind === 'drink' ? Math.max(M.w / 2 - bx0, bx1 - M.w / 2, M.h / 2 - by0, by1 - M.h / 2) * 0.85 : Math.max(M.w, M.h) * 0.62 + 10) * u, far = Math.hypot(Math.max(M.w / 2 - bx0, bx1 - M.w / 2), Math.max(M.h / 2 - by0, by1 - M.h / 2)) * u;
    const paint = () => { const half = near + (far - near) * t; M.pose(t); if (M.frame) M.frame(lifeUp ||= M.state(), 0, R); cx.clearRect(0, 0, px, px); cx.drawImage(renderGroup(M.root, { w: px, h: px, view: [-half, -half, half, half], turn: R }), 0, 0); };
    const look = { el: wrap, size, name: spec.name, sub: spec.sub, start: new DOMMatrix().rotateSelf(-10, 24, 0), upright: spec.kind === 'drink' ? new DOMMatrix().rotateSelf(-VIEW_FROM, 0, 0) : null, tilt: spec.kind === 'drink' ? [[-24, 42], [-18, 18]] : null, get matrix() { return R; }, setRotation(m) { R = m; swing?.kick(m); paint(); }, lift(d) { swing?.push(d); } };
    const swing = spec.kind === 'jacket' ? swinging(M, () => paint()) : null; // cloth swings as it is turned in the hand, and settles
    if (spec.kind === 'wallet') return walletLook3d(look, M, spec, { wrap, cv, cx, size, u, near, bx0, by0, bx1, by1 });
    Object.assign(wrap.style, { width: `${size}px`, height: `${size}px` }); // (the view takes up its room, so its name is under it)
    if (M.live) alive(wrap, () => { if (M.frame) { const now = performance.now(); M.frame(lifeUp ||= M.state(), lastUp ? (now - lastUp) / 1000 : 0, R); lastUp = now; } paint(); });
    return look; };
  aim(); draw();
  if (M.live) alive(el, draw);
}
// Things that live (a drink fizzing, steaming, sloshing) are drawn again a few times a second while they are on the
// screen; a few at a time, the ones you are pointing at or holding first.
const LIVE = new Set(); let liveRaf = 0, liveAt = 0, liveTurn = 0;
const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { for (const e of es) e.target._onScreen = e.isIntersecting; }) : null;
function alive(el, draw) {
  const job = { el, draw }; LIVE.add(job); if (seen) seen.observe(el); else el._onScreen = true;
  if (!liveRaf && !still()) liveRaf = requestAnimationFrame(tickLive);
}
function tickLive(now) {
  liveRaf = 0; if (!LIVE.size) return; liveRaf = requestAnimationFrame(tickLive); if (now - liveAt < 40) return; liveAt = now;
  const on = [...LIVE].filter((j) => { if (!j.el.isConnected) { LIVE.delete(j); seen?.unobserve(j.el); return false; } return j.el._onScreen; });
  const first = on.filter((j) => j.el.closest('.spin-view') || j.el.matches(':hover')), rest = on.filter((j) => !first.includes(j)), n = Math.min(rest.length, 6);
  for (const j of first) j.draw();
  for (let i = 0; i < n; i++) rest[(liveTurn + i) % rest.length].draw(); liveTurn += n;
}

// ---------- a wallet held up close (ui/spin.js) ----------
// It comes up at a size to read, and stays at that size: opening it does not shrink it to fit, the view grows round it
// instead (spin.js keeps it on the screen). A click opens it, or shuts it again (a clip, which has no inside, lays out
// what it holds), and it stays held up either way until a right click puts it down. Open, it turns face on and holds
// still, and the very cards and passes you carry lie on their sides in its slits, one each (cards on one side,
// passes on the other), each slit lower than the last so every top shows; a clip lays them one over the next under
// its arm the same way. Point at one and it rises a little out of its slit, still on its side; click it and it comes
// out, upright and larger, over the wallet (which stays where it is); a right click puts it back. When the wallet is
// put down, each goes back where it was.
const NUDGE = 0.78, PULLED = 0.4; // how far a card pointed at pulls up out of its slit (at its own size, in its own place among the others), of its height · how wide one pulled out is, of the view
const CARD_PX = [52, 72], SHOW = 0.34; // a card's size (as css/style.css .gcard draws it), and how much of one stands out of its slit
function walletLook3d(look, M, spec, V) {
  const { wrap, cv, cx, size, u, near } = V, k = size / (2 * near), dpr = Math.min(2, devicePixelRatio || 1);
  // the view: a square round it shut; open (face on), all of the opened wallet as well, at the same scale
  const open = [(V.bx0 - M.w / 2) * u, -(V.by1 - M.h / 2) * u, (V.bx1 - M.w / 2) * u, -(V.by0 - M.h / 2) * u];
  const full = [Math.min(-near, open[0]), Math.min(-near, open[1]), Math.max(near, open[2]), Math.max(near, open[3])];
  let t = 0, want = 0, raf = 0, life = null, lastAt = 0;
  const viewAt = (q) => [-near, -near, near, near].map((v, i) => v + (full[i] - v) * q);
  const paint = () => { const [x0, y0, x1, y1] = viewAt(t), w = (x1 - x0) * k, hgt = (y1 - y0) * k, pw = Math.round(w * dpr), ph = Math.round(hgt * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    Object.assign(cv.style, { position: 'absolute', left: `${(x0 + near) * k}px`, top: `${(near - y1) * k}px`, width: `${w}px`, height: `${hgt}px` });
    M.pose(t); if (M.frame) { const now = performance.now(); M.frame(life ||= M.state(), lastAt ? (now - lastAt) / 1000 : 0, R); lastAt = now; } cx.clearRect(0, 0, pw, ph); cx.drawImage(renderGroup(M.root, { w: pw, h: ph, view: [x0, y0, x1, y1], turn: R }), 0, 0); look.reflow?.(); };
  if (M.live) alive(wrap, () => paint());
  Object.assign(wrap.style, { width: `${size}px`, height: `${size}px` });
  let R = new DOMMatrix(); Object.defineProperty(look, 'matrix', { get: () => R }); look.setRotation = (m) => { R = m; paint(); };
  const run = (w, done) => { want = w; wrap.closest('.spin-view')?.classList.toggle('opened', w === 1); cancelAnimationFrame(raf); let last = performance.now();
    const tick = (now) => { const d = (now - last) / 420; last = now; t = want > t ? Math.min(want, t + d) : Math.max(want, t - d); paint(); if (t !== want && wrap.isConnected) raf = requestAnimationFrame(tick); else done?.(); }; raf = requestAnimationFrame(tick); };
  look.canvas = cv;

  // what it holds, each in a holder that shows only what stands above its slit's hem
  const P = (mx, my) => [(mx * u + near) * k, (my * u + near) * k]; // model px → px of the view (fixed scale: exact face on)
  const held = spec.held?.() || { cards: [], passes: [] }, shelf = document.createElement('div'); shelf.className = 'g3-held'; wrap.append(shelf);
  const items = [...held.cards.map((el, i) => ({ el, at: M.slits?.cards[i] })), ...held.passes.map((el, i) => ({ el, at: M.slits?.passes[i] }))].filter((x) => x.el && x.at);
  const homes = new Map(); let showing = false, out = null, up = null;
  // (every card and pass at one scale in a wallet: a card's long side across its slit's width, so a pass (as long) is
  // drawn at the card's scale too, whatever is measured where; and each sits as far down in its slit as any other,
  // SHOW of its height standing above the hem)
  const lay = (x, i) => { const { el, at } = x, wide = el.classList.contains('wide') || !!el.querySelector?.('.gcard.wide'), ew = wide ? CARD_PX[1] : CARD_PX[0], eh = wide ? CARD_PX[0] : CARD_PX[1], side = eh > ew, long = side ? eh : ew, short = side ? ew : eh;
    if (el === out) { const w = size * PULLED, s2 = w / ew; Object.assign(x.hold.style, { left: `${(size - w) / 2}px`, top: `${size * 0.04}px`, width: `${w}px`, height: `${eh * s2}px`, overflow: 'visible', zIndex: 500 });
      el.style.transform = `scale(${s2})`; return; } // out of its slit: upright, larger, over the wallet
    const [ax] = P(at.x0, 0), [bx] = P(at.x1, 0), cw = bx - ax, s1 = cw / long, ch = short * s1, rise = x === up ? ch * NUDGE : 0;
    const [, hem] = P(0, at.top + 2.2), y = hem - ch * SHOW - rise;
    Object.assign(x.hold.style, { left: `${ax}px`, top: `${y}px`, width: `${cw}px`, height: `${at.loose ? ch : Math.max(2, hem - y)}px`, overflow: at.loose ? 'visible' : 'hidden', zIndex: 200 + Math.round(at.top) });
    el.style.transform = !side ? `scale(${s1})` : at.down ? `translate(${eh * s1}px, 0px) rotate(90deg) scale(${s1})` : `translate(0px, ${ew * s1}px) rotate(-90deg) scale(${s1})`; }; // on its side, the long way across the slit (turned down on a leaf that folds down)
  const place = () => items.forEach(lay);
  const show = (on) => { showing = on; shelf.classList.toggle('on', on); if (!on) { out = up = null; return; }
    for (const x of items) { const { el } = x; if (homes.has(el)) continue;
      homes.set(el, { parent: el.parentNode, next: el.nextSibling, style: el.getAttribute('style') });
      x.hold = document.createElement('div'); x.hold.className = 'slit-hold'; el.classList.add('in-slit'); x.hold.append(el); shelf.append(x.hold);
      x.hold.addEventListener('pointerenter', () => { if (out) return; up = x; place(); });
      x.hold.addEventListener('pointerleave', () => { if (up === x) { up = null; place(); } });
      // a click on one in its slit pulls it out to look at; once out, a click is its own (a card's, say)
      x.hold.addEventListener('click', (ev) => { if (out === el) { if (el._thing?.o.fold) { ev.stopPropagation(); unfold(el.firstChild, !el.firstChild.classList.contains('unfolded')); } return; } // (a note pulled out: a click opens it, or folds it)
        ev.stopPropagation(); ev.preventDefault(); out = el; up = null; el.classList.add('pulled'); place(); }, true); }
    place(); };
  look.click = () => { if (M.flat) { if (!showing) look.setRotation(new DOMMatrix()); return show(!showing); } // a clip: face on, and lay out what it holds (or gather it again)
    if (t > 0.5) { show(false); run(0); } else { look.setRotation(new DOMMatrix()); run(1, () => show(true)); } }; // open: face on, then what it holds into its slits
  look.locked = () => showing; // open (or laid out), it holds still
  look.back = () => { if (!out) return false; out.classList.remove('pulled'); if (out._thing?.o.fold) unfold(out.firstChild, false); out = null; place(); return true; }; // a right click puts a pulled card back in its slit (a note folded again)
  look.close = () => { for (const [el, h0] of homes) { el.classList.remove('in-slit', 'pulled'); if (h0.style == null) el.removeAttribute('style'); else el.setAttribute('style', h0.style); h0.parent?.insertBefore(el, h0.next?.parentNode === h0.parent ? h0.next : null); }
    homes.clear(); shelf.replaceChildren(); };
  paint(); return look;
}
