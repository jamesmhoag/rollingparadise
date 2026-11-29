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
import { load, three, body, renderGroup, inTwo } from './dice3d.js';
import { shade } from '../util.js';
import { unfold } from './thing.js';
import { SYMBOLS } from './symbols.js';
import { drinkModel } from './drink3d.js';

let T = null;
const U = 1 / 40; // scene units per px of a piece's own drawing: a wallet sits in the room about as large as a die

// ---------- outlines (px, y down, as the pieces are drawn) ----------
// an SVG path of M L Q C Z (absolute) as points
export function outline(d, seg = 7) {
  const out = [], tok = d.match(/[MLQCZ]|-?\d*\.?\d+/g) || []; let i = 0, cmd = '', x = 0, y = 0; const num = () => parseFloat(tok[i++]);
  const curve = (f) => { for (let k = 1; k <= seg; k++) out.push(f(k / seg)); [x, y] = out[out.length - 1]; };
  while (i < tok.length) {
    if (/[MLQCZ]/.test(tok[i])) { cmd = tok[i++]; if (cmd === 'Z') continue; }
    if (cmd === 'M' || cmd === 'L') { x = num(); y = num(); out.push([x, y]); cmd = 'L'; }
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
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.min(D[a], D[b], D[c], D[d]) < 0) continue;
      const here = ON[a] === ON[b] && ON[b] === ON[c] && ON[c] === ON[d] ? ON[a] : read((X[a] + X[d]) / 2, (Y[a] + Y[d]) / 2).on; if (here !== on) continue; /* (a cell on a seam: whichever panel its middle is on) */ if (side > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); }
    if (!idx.length) return null;
    return surface(pos, uvs, idx); };
  // the body is closed all round: both faces, and a rounded rim along each panel's outline. Every part of it is made
  // of points close together, so the whole can be folded (see folding) without a face cutting across the fold.
  const swells = (side) => face === 'both' || (side > 0 ? face === 'front' : face === 'back');
  panels.forEach((p, i) => { for (const side of [1, -1]) { if (!slab && !swells(side)) continue; const g = dome(side, i, swells(side)); if (g) parts[i].push(g); } if (slab) parts[i].push(rim(Ps[i], step)); });
  const hAt = (x, y, side) => { const r = read(x, -y); return swells(side) || r.all <= 0 ? r.h : under * Math.min(1, r.all / 6); };
  return { parts, zAt: (x, y) => top + hAt(x, y, 1), zBack: (x, y) => 2 * z - top - hAt(x, y, -1) };
}
// one panel: a pillow
const soft = (pts, o = {}) => { const S = sewn([{ pts }], o); return { geoms: S.parts[0], zAt: S.zAt, zBack: S.zBack }; };
// a part: geometry made of a material in a colour
const part = (S, mat, color) => { const g = new T.Group(); for (const geo of S.geoms || [S]) g.add(body(geo, mat, color)); return g; };
const lighter = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
// the thread a colour is sewn with: darker on a light piece, lighter on a dark one
const thread = (hex) => { if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#e9e2d0'; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? shade(hex, 0.6) : lighter(hex, 0.5); };
// A row of stitches along a line (px, y down), lying on a surface z(x, y): one geometry, each stitch a tiny bar.
// closed: the line runs back to its start · gap: px from stitch to stitch · under: it lies on the back of the piece
function stitches(pts, z, color, { closed = true, gap = 4.2, long = 2.3, thick = 0.5, under = false } = {}) {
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
      if (slider) { const sl = len * 0.72; g.add(m(new T.BoxGeometry(3.6 * k, 4.2 * k, 1.9 * k).translate(sl, s * 0.6 * k, 1.1)), m(new T.BoxGeometry(1.4 * k, 1.6 * k, 0.9 * k).translate(sl, -s * 1.6 * k, 2.1)));
        const tab = new T.BoxGeometry(2.4 * k, 6.4 * k, 0.55).translate(sl, -s * 5 * k, 2.3); g.add(m(tab), dark(disc(0.55 * k, 0.8).translate(sl, -s * 6.6 * k, 2.2))); }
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
function hang(rope, S, dt, turn) {
  const n = rope.nodes.length; if (!S.p) { S.p = rope.nodes.map((v) => v.clone()); S.q = rope.nodes.map((v) => v.clone()); }
  const M = flipY().multiply(new T.Matrix4().fromArray((turn || new DOMMatrix()).toFloat64Array())).multiply(flipY()), down = new T.Vector3(0, -1, 0).transformDirection(M.clone().invert());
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

// a closure: o: { x, flapY, flapOut (z of the outside it is on), flapIn (z of the inside under it), ontoY, ontoZ (where
// it closes onto, its outside), zips: [[x0, x1, y, z, edge, odd, slider], …] (a zip's halves) }
function closure(all, L, o) {
  const H = hardware(L.hardware), c = L.clasp, onto = o.ontoOut !== false; // (onto: on the outside of what it closes onto, or its inside)
  if (c === 'snap') all.add(H.cap(o.x, o.flapY, o.flapOut, true), H.stud(o.x, o.flapY, o.flapIn), H.socket(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'button') all.add(H.button(o.x, o.flapY, o.flapOut, true, thread(L.color)), H.socket(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'magnet') all.add(H.magnet(o.x, o.flapY, o.flapIn), H.magnet(o.x, o.ontoY, o.ontoZ, onto));
  else if (c === 'turnlock') all.add(H.turnlock(o.x, o.ontoY, o.ontoZ, onto), H.keeper(o.x, o.flapY, o.flapOut, true));
  // a zip in two halves, one on the edge of what closes and one on the edge it closes onto, meeting when it is shut
  else if (c === 'zip') for (const [x0, x1, y, z, edge, odd, slider] of o.zips) all.add(H.zipHalf(x0, x1, y, z, true, edge, odd, slider));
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
  const { all, lining, cash, sleeve, slots, stickOf, slitTops, slits, r, leafSheet, hinged } = K, W = 176, H = 68, F = 12;
  const S = leafSheet(-W / 2, -H / 2, W, H * 2 + F, ['y', -(H / 2 + F / 2), 7]);
  all.add(lining(plate0(rrect(-W / 2 + 3, -H / 2 + 3, W - 6, H * 2 + F - 6, Math.max(1, r - 2)), 0.15, 0.25, 70)), cash(-W / 2 + 9, -H / 2 - 4, W - 18), sleeve(-W / 2 + 4, W - 8, H, 60));
  // two columns of slits on each leaf: the passes on the back leaf, the cards on the front
  const half = W / 2, stick = stickOf(half) * 0.62, cols = (n) => [Math.ceil(n / 2), Math.floor(n / 2)];
  const leaf = (yHigh, yFoot, n, into, z0) => cols(n).forEach((m, c) => { if (m) all.add(slots(-W / 2 + c * half, half, yFoot, yHigh, m, into, slitTops(yHigh, yFoot, m, stick), stick, z0)); });
  leaf(-H / 2, H / 2, HOLD.passes, slits.passes, 0); leaf(H / 2 + F, H * 1.5 + F, HOLD.cards, slits.cards, 0);
  const far = H * 1.5 + F - 9, out = (y) => S.zBack(0, y) - 0.3;
  // (what it closes onto faces you on the back leaf's inside, above its slits: under the cap when it is shut)
  closure(all, L, { x: 0, flapY: far, flapOut: out(far), flapIn: 4.5, ontoY: -H / 2 + 9, ontoZ: 2.2, ontoOut: false, zips: [[-W / 2 + 1.5, W / 2 - 1.5, -H / 2 + 0.4, out(-H / 2 + 2), -1, false, false], [-W / 2 + 1.5, W / 2 - 1.5, H * 1.5 + F - 0.4, out(H * 1.5 + F - 2), 1, true, true]] });
  rivets(all, L, [[-W / 2 + 6, H / 2 + F + 6], [W / 2 - 6, H / 2 + F + 6], [-W / 2 + 6, H * 1.5 + F - 6], [W / 2 - 6, H * 1.5 + F - 6]], S.zBack);
  const fold = folding(all, [{ axis: 'y', from: -H / 2, len: F, sign: -1 }]);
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
  const leafSheet = (x0, y0, w, hgt, valley) => { const S = sheet(rrect(x0, y0, w, hgt, r), [valley]); all.add(skin(S));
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
    const fl = L.clasp === 'zip' ? H - wall : Math.max(L.flap * 1.5 + 30, caps ? H - wall * 0.45 + 10 : 0), yTop = -H / 2 - Ft - fl, yEnd = H / 2 + Fb + wall, tip = L.clasp === 'zip' ? 3 : Math.min(fl * 0.7, 34);
    const S = sheet(rrect(-W / 2, yTop, W, yEnd - yTop, [tip, tip, 3, 3]), [['y', H / 2 + Fb / 2, 6], ['y', -H / 2 - Ft / 2, 8]]); all.add(skin(S));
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
    closure(all, L, { x: 0, flapY: tipY, flapOut: out(tipY), flapIn: 0.5, ontoY, ontoZ: onWall ? out(ontoY) : 1.9 + (nP + nC) * 0.75, ontoOut: onWall, zips: [[-W / 2 + 1.5, W / 2 - 1.5, yTop + 0.4, out(yTop + 2), -1, false, false], [-W / 2 + 1.5, W / 2 - 1.5, yEnd - 0.4, out(yEnd - 2), 1, true, true]] });
    rivets(all, L, [[-W / 2 + 6, yEnd - 6], [W / 2 - 6, yEnd - 6], [-W / 2 + 6, H / 2 + Fb + 6], [W / 2 - 6, H / 2 + Fb + 6]], S.zBack);
    const fold = folding(all, [{ axis: 'y', from: -H / 2, len: Fb, sign: -1 }, { axis: 'y', from: H / 2, len: Ft, sign: 1 }]);
    // the gussets: a pleat of the lining at each side, between the back and the wall folded up in front of it (set after the fold: they do not fold)
    const deep = (2 * Fb) / Math.PI; for (const sx of [1, -1]) for (const half of [0, 1]) { const g = new T.BoxGeometry(0.5, wall - 3, deep * 0.62); g.rotateY(sx * (half ? -0.6 : 0.6)); all.add(set(g, 'silk', liningC, sx * (W / 2 - 3.2), H / 2 - wall / 2 + 1, deep * (half ? 0.74 : 0.26))); }
    adorn(all, L, { x: W / 2, y0: -H / 2 + 14, y1: -H / 2 + 40, side: 1, z: 8 });
    return { root, pose: (t) => fold([Math.PI, Math.PI * (1 - t) + 0.22 * t]), w: W, h: H, box: [-18, -Ft - fl - 16, W + (L.chain ? 34 : 24), H + 18 + (L.chain ? 20 : 0)], over: [[0, H - wall + 1, W, wall]], rest: [10, -14], emblem: [12, 8], slits }; }
  if (L.type === 'clutch') return clutchModel(L, HOLD, { all, lining, cash, sleeve, slots, stickOf, slitTops, slits, r, leafSheet, hinged });
  // a billfold: the two leaves are one sheet, folded down its middle
  const W = 118, H = 92, F = 14, S = leafSheet(-W / 2, -H / 2, W * 2 + F, H, ['x', W / 2 + F / 2, 7]);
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
  cuff: 'M3.5 40.4Q7.2 42.6 11.3 42L10.3 46.2Q6.4 47.4 2.9 44.4Z',
  torso: (hem) => `M23 7.6L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(hem + 23) / 2} 16.8 ${hem}Q32 ${hem + 2.4} 47.2 ${hem}Q45.4 ${(hem + 23) / 2} 46.7 23Q46.6 17 48.4 11.6L41 7.6Q32 4.4 23 7.6Z`,
  hem: (hem) => `M17 ${hem - 4.2}Q32 ${hem - 2.4} 47 ${hem - 4.2}L47.2 ${hem}Q32 ${hem + 2.4} 16.8 ${hem}Z`,
  lapel: 'M25.6 7.4Q23.4 8.2 22.4 9.6L20.6 16.2L24.4 17.4L23.4 19.2L32.6 24.4Q29 15 25.6 7.4Z',
  stand: 'M24 9.6Q23.4 5.4 25.4 4.4Q32 2.6 38.6 4.4Q40.6 5.4 40 9.6Q32 12.6 24 9.6Z',
  hood: 'M19.4 11.4C15.4 -5.6 48.6 -5.6 44.6 11.4Z', hoodIn: 'M23.4 10.6C21.6 -0.6 42.4 -0.6 40.6 10.6Z',
};
// One garment: its panels (fronts, sleeves, cuffs, hem band) sewn into one surface, front and back, with a seam where
// each meets the next and a row of stitching beside it; the collar, the pockets and the fastenings are sewn on top.
function jacketModel(L) {
  const hem = 52 + L.length, CX = 32, CY = (hem + 5) / 2, root = new T.Group(), all = new T.Group(); all.scale.setScalar(U); root.add(all);
  const O = (d) => outline(d).map(([x, y]) => [x - CX, y - CY]), C = (x, y) => [x - CX, y - CY], G = { grain: 0.05 }, small = { ...G, cells: 18, smooth: 1 };
  const trimC = L.trim.color || shade(L.color, 0.55), lining = L.lining || shade(L.color, 0.28), sew = thread(L.color), trim = (S) => part(S, L.trim.mat, trimC), cuffed = L.ribbed || !!L.trim.color;
  // the panels. The front is cut away at the neck (down to where the collar lets it open), and down the middle if worn open
  const open = L.collar === 'lapel' ? 24 : 9.8, gap = L.closure === 'open' ? 2.6 : 0;
  const neck = gap ? `L${CX + gap} ${hem + 2.3}L${CX + gap} ${open}L38.6 7.9` : 'L38.6 7.9';
  const front = O(`M25.4 7.9L15.6 11.6Q17.4 17 17.3 23Q18.6 ${(hem + 23) / 2} 16.8 ${hem}Q25 ${hem + 1.9} ${CX - gap} ${hem + 2.3}${gap ? `L${CX - gap} ${open}Z` : `Q40 ${hem + 1.9} 47.2 ${hem}Q45.4 ${(hem + 23) / 2} 46.7 23Q46.6 17 48.4 11.6${neck}L${CX} ${open}Z`}`);
  const sleeve = O(JACKET_CUT.sleeve), cuff = O(JACKET_CUT.cuff), band = O(JACKET_CUT.hem(hem)), torso = O(JACKET_CUT.torso(hem));
  const cloth = { mat: L.mat, color: L.color }, arm = { mat: L.sleeves.mat, color: L.sleeves.color, puff: 1.9, round: 4.4 }, rib = { mat: L.trim.mat, color: trimC };
  const panels = (body) => [...body.map((pts) => ({ pts, ...cloth, round: 12 })), { pts: sleeve, ...arm }, { pts: mirrored(sleeve), ...arm },
    ...(cuffed ? [{ pts: cuff, ...rib, puff: 2.1, round: 3 }, { pts: mirrored(cuff), ...rib, puff: 2.1, round: 3 }] : []), ...(L.ribbed ? [{ pts: band, ...rib, puff: 1.9, round: 2.8 }] : [])];
  const folds = (x, y) => 0.26 * Math.sin(x * 0.85 + y * 0.1) * Math.max(0, Math.min(1, -y / 12)) + (L.ribbed && y < -(hem - 4.6 - CY) ? 0.28 * Math.sin(x * 2.6) : 0);
  const placket = gap || L.closure === 'zip' ? [] : [{ pts: [C(33.4, open), C(33.6, hem + 2)], depth: 0.9, width: 0.55 }];
  const shape = { ...G, depth: 1.6, bevel: 0.8, puff: 2.3, seam: 0.35, cells: 66, smooth: 2, ripple: folds };
  const F = sewn(panels(gap ? [front, mirrored(front)] : [front]), { ...shape, grooves: placket }), B = sewn(panels([torso]), { ...shape, face: 'back', slab: false });
  for (const S of [F, B]) S.parts.forEach((geoms, i) => { const p = (S === F ? panels(gap ? [front, mirrored(front)] : [front]) : panels([torso]))[i]; all.add(part({ geoms }, p.mat, p.color)); });
  const zF = (x, y) => F.zAt(x - CX, y - CY), run = (pts, o) => stitches(pts.map(([x, y]) => C(x, y)), F.zAt, sew, { gap: 1.5, long: 0.85, thick: 0.2, closed: false, ...o });
  // the lining, seen through the neck (and down the front, worn open), with its label
  all.add(part(soft(torso.map(([x, y]) => [x * 0.9, y * 0.95]), { depth: 0.3, puff: 0, bevel: 0.1, z: -0.2, cells: 14, smooth: 0 }), L.mat, lining), part(soft(rrect(-1.8, 7.3 - CY, 3.6, 1.7, 0.3), { depth: 0.2, puff: 0, bevel: 0.08, z: 0.2, cells: 6, smooth: 0 }), 'paper', '#f1ede2'));
  // top-stitching: beside each armhole seam, round the hem, beside the front edge
  for (const s of [1, -1]) { const m = (pts) => (s > 0 ? pts : pts.map(([x, y]) => [64 - x, y]));
    all.add(run(m([[18.5, 12.6], [19.3, 17], [18.9, 22.4]])), run(m([[19, hem - (L.ribbed ? 5.4 : 1.6)], [25, hem - (L.ribbed ? 4.4 : 0.4)], [31, hem - (L.ribbed ? 3.9 : 0.1)]])));
    if (!cuffed) all.add(run(m([[4.1, 41.3], [7.2, 42.9], [10.6, 42.4]]))); }
  if (!gap) all.add(run([[34.5, open + 1], [34.7, hem + 0.6]]));
  // the collar
  const edge = (pts, zAt, o) => stitches(pts, zAt, thread(trimC), { gap: 1.5, long: 0.85, thick: 0.2, ...o });
  if (L.collar === 'lapel') for (const s of [1, -1]) { const lap = s > 0 ? O(JACKET_CUT.lapel) : mirrored(O(JACKET_CUT.lapel)), z0 = zF(24, 14) + 0.25, S = soft(lap, { ...small, cells: 30, depth: 0.45, puff: 0.7, bevel: 0.3, z: z0, round: 3.4 });
    all.add(trim(S), edge(lap.map(([x, y]) => [x * 0.94 + (s > 0 ? -0.35 : 0.35), y * 0.95 - 0.5]), S.zAt)); }
  else if (L.collar === 'stand') { const S = soft(O(JACKET_CUT.stand), { ...small, cells: 30, depth: 1.4, puff: 1.2, bevel: 0.6, z: 2.4, face: 'both', round: 3, ripple: L.ribbed ? (x) => 0.25 * Math.sin(x * 4) : null }); all.add(trim(S)); if (!L.ribbed) all.add(edge(O(JACKET_CUT.stand).map(([x, y]) => [x * 0.93, (y + CY - 7.4) * 0.8 + 7.4 - CY]), S.zAt)); }
  else if (L.collar === 'hood') { all.add(part(soft(O(JACKET_CUT.hood), { ...G, cells: 40, depth: 1.6, puff: 2.6, bevel: 0.8, z: -1.2, face: 'both', round: 8 }), L.mat, L.color), part(soft(O(JACKET_CUT.hoodIn), { depth: 0.3, puff: 0, bevel: 0.1, z: 0.6, cells: 12, smooth: 0 }), L.mat, lining));
    for (const s of [1, -1]) all.add(set(new T.CylinderGeometry(0.3, 0.3, 8, 8), 'canvas', '#f1ede2', -s * 2.6, 15.6 - CY, zF(CX - s * 2.6, 15.6) + 0.3), set(new T.SphereGeometry(0.65, 10, 8), 'metal', METAL, -s * 2.6, 19.8 - CY, zF(CX - s * 2.6, 19.8) + 0.5)); }
  else if (L.collar === 'crew') all.add(part(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(24.4 - CX, -(8.2 - CY), 2.2), new T.Vector3(0, -(15.6 - CY), 3.6), new T.Vector3(39.6 - CX, -(8.2 - CY), 2.2)), 24, 1.3, 10, false), L.trim.mat, trimC));
  // the fastening down the front
  if (L.closure === 'zip') { const tape = rrect(-1.5, open - CY, 3, hem - open + 1.6, 0.4), S = soft(tape, { ...small, depth: 0.2, puff: 0.15, bevel: 0.1, z: zF(CX, (open + hem) / 2) + 0.05, round: 1 }); all.add(trim(S));
    for (let y = open + 0.6; y < hem + 1; y += 0.9) all.add(set(new T.BoxGeometry(1.15, 0.45, 0.4), 'metal', METAL, 0, y - CY, zF(CX, y) + 0.35));
    all.add(set(new T.BoxGeometry(1.9, 2.3, 0.8), 'metal', METAL, 0, open + 1.7 - CY, zF(CX, open + 1.7) + 0.7), set(new T.BoxGeometry(1, 3, 0.45), 'metal', METAL, 0, open + 4.2 - CY, zF(CX, open + 4.2) + 0.8)); }
  if (L.closure === 'buttons') for (let i = 0; i < L.buttons; i++) { const y = open + 4 + (L.buttons > 1 ? (i * (hem - open - 10)) / (L.buttons - 1) : (hem - open) * 0.28), g = new T.CylinderGeometry(1.3, 1.3, 0.6, 20); g.rotateX(Math.PI / 2);
    all.add(set(g, 'plastic', L.buttonColor || '#f1e7c8', 31.3 - CX, y - CY, zF(31.3, y) + 0.3), stitches([C(30.8, y), C(31.8, y)], () => zF(31.3, y) + 0.62, sew, { closed: false, gap: 1, long: 0.9, thick: 0.18 })); }
  // pockets, as the style cuts them, each sewn on
  const py = Math.min(hem - 10, 38.5);
  for (let i = 0; i < L.pockets; i++) { const s = i ? -1 : 1, px = (x) => (s > 0 ? x : 64 - x), R = (x, y, w, h, rad) => { const q = rrect(x - CX, y - CY, w, h, rad); return s > 0 ? q : mirrored(q); }, z0 = (x, y) => zF(px(x), y) + 0.12;
    const sewOn = (q, o, mat, color) => { const S = soft(q, { ...small, ...o }); all.add(part(S, mat, color), stitches(q.map(([x, y]) => [x * 0.9 + (q[0][0] + q[Math.floor(q.length / 2)][0]) * 0.05, y * 0.8 + (q[0][1] + q[Math.floor(q.length / 2)][1]) * 0.1]), S.zAt, thread(color), { gap: 1.3, long: 0.75, thick: 0.18 })); };
    if (L.style === 'bomber') { const g = new T.BoxGeometry(7.6, 1, 0.5); g.rotateZ(s * 0.9); all.add(set(g, L.trim.mat, trimC, px(22) - CX, py + 1.4 - CY, z0(22, py + 1.4) + 0.2)); }
    else if (L.style === 'parka') { sewOn(R(19, py - 1, 8.4, 6.8, 1.2), { depth: 0.35, puff: 0.8, bevel: 0.25, z: z0(23, py + 2), round: 2.4 }, L.mat, L.color); sewOn(R(18.6, py - 1.6, 9.2, 2.6, 0.8), { depth: 0.3, puff: 0.45, bevel: 0.2, z: z0(23, py) + 0.9, round: 1.2 }, L.trim.mat, trimC); }
    else sewOn(R(19.2, py, 8.2, 2.6, 0.7), { depth: 0.3, puff: 0.45, bevel: 0.2, z: z0(23, py + 1), round: 1.2 }, L.trim.mat, trimC); }
  return { root, pose() {}, w: 64, h: hem + 5, box: [-9, -9, 73, hem + 14], over: [], rest: [7, -16] };
}

// ---------- a drink ----------
// (ui/drink3d.js: the vessel, what is in it and on it, and its life)

// ---------- a foil pack ----------
// A pillow of foil (its look's material: metal is foil), crimped shut top and bottom, a label printed across its front.
// The top crimp is torn off along a line, a strip at a time from the left: tear(p) (0 … 1) peels it back as far as
// the pull has gone; crinkle(c, phase) crumples the foil for a moment (the hand on it); fly(t) throws the torn strip away.
export const PACK_PX = { w: 62, h: 88, seal: 9 };
function packModel(L) {
  const { w: W, h: H, seal: S } = PACK_PX, root = new T.Group(), all = new T.Group(); all.scale.setScalar(U); root.add(all);
  // the creases a foil pack has from being made and handled (how many: its look's wrinkle)
  const crease = (x, y) => L.wrinkle * (0.55 * Math.sin(x * 0.61 + y * 0.23) * Math.sin(y * 0.37 - x * 0.11) + 0.35 * Math.sin(x * 1.7 - y * 1.1) * Math.cos(y * 0.9));
  const pillow = soft(rrect(-W / 2, -H / 2 + S - 1, W, H - 2 * S + 2, 2), { depth: 0.3, bevel: 0.3, puff: 2.3, face: 'both', under: 1.7, round: 13, cells: 56, smooth: 2, ripple: crease });
  const bag = part(pillow, L.mat, L.color); all.add(bag);
  // the crimps: flat seals pressed in ridges, their outer edge cut in a zigzag
  const zig = (y0, y1, outerTop, x0 = -W / 2, x1 = W / 2) => { const pts = [], n = Math.max(2, Math.round((x1 - x0) / 3)), dy = outerTop ? -1.2 : 1.2, oy = outerTop ? y0 : y1, iy = outerTop ? y1 : y0;
    for (let k = 0; k <= n; k++) pts.push([x0 + ((x1 - x0) * k) / n, oy + (k % 2 ? dy : 0)]); return outerTop ? [...pts, [x1, iy], [x0, iy]] : [[x0, iy], [x1, iy], ...pts.reverse()]; };
  const ridges = (x0, x1, y0, y1) => Array.from({ length: Math.floor((x1 - x0) / 2.2) }, (_, k) => ({ pts: [[x0 + 1.1 + k * 2.2, y0 + 0.5], [x0 + 1.1 + k * 2.2, y1 - 0.5]], depth: 0.35, width: 0.5 }));
  const crimp = (pts, x0, x1, y0, y1) => part(soft(pts, { depth: 0.5, bevel: 0.2, puff: 0.15, face: 'both', under: 0.15, cells: 30, smooth: 0, grooves: ridges(x0, x1, y0, y1) }), L.crimp.mat, L.crimp.color);
  all.add(crimp(zig(H / 2 - S, H / 2, false), -W / 2, W / 2, H / 2 - S, H / 2));
  // the top crimp in strips, each hinged on the tear line (y up: the line is at the top of the pillow)
  const N = 9, line = H / 2 - S, strips = [];
  for (let i = 0; i < N; i++) { const x0 = -W / 2 + (W * i) / N, x1 = -W / 2 + (W * (i + 1)) / N;
    const g = crimp(zig(-H / 2, -H / 2 + S, true, x0, x1), x0, x1, -H / 2, -H / 2 + S), hinge = new T.Group();
    g.position.y = -line; hinge.position.y = line; hinge.add(g); all.add(hinge); strips.push({ hinge, mid: (x0 + x1) / 2 }); }
  // the notch to tear it from, at the left of the tear line
  const notch = new T.Mesh(new T.CircleGeometry(1.4, 3), new T.MeshBasicMaterial({ color: L.tear })); notch.position.set(-W / 2 + 0.6, line - 0.6, pillow.zAt(-W / 2 + 3, -line + 1) + 0.1); notch.rotation.z = Math.PI; all.add(notch);
  // the print: over the whole front, bent to the pillow. Its pattern in two inks (the second lets the foil show through
  // as much as the look's `clear` says), and across it the label band with the set's name and its emblem.
  const PW = W, PH = H - 2 * S + 2, print = (() => { const g = new T.PlaneGeometry(PW, PH, 36, 50), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) P.setZ(k, pillow.zAt(P.getX(k), -P.getY(k)) + 0.12); g.computeVertexNormals(); return g; })();
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * PH / PW); const c = cv.getContext('2d'), cw = cv.width, chh = cv.height;
  const [ia, ib] = L.print.colors, mix = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const bandY = chh * 0.56, bandH = chh * 0.3;
  c.fillStyle = mix(ia, 1); c.fillRect(0, 0, cw, chh);
  const pat = L.print.pattern;
  // the pattern: cut out of the ground, then inked in the second colour (as clear as the look says: the foil shows there)
  const shapes = () => { if (pat === 'burst') { const cx = cw / 2, cy = bandY + bandH / 2, R = Math.hypot(cw, chh); for (let i = 0; i < 28; i += 2) { const a0 = (i / 28) * Math.PI * 2, a1 = ((i + 1) / 28) * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); c.fill(); } }
  else if (pat === 'stripes') { c.save(); c.translate(cw / 2, chh / 2); c.rotate(-0.6); for (let x = -chh * 1.5; x < chh * 1.5; x += 56) c.fillRect(x, -chh * 1.5, 26, chh * 3); c.restore(); }
  else if (pat === 'dots') { for (let y = 10, r = 0; y < chh; y += 26, r++) for (let x = (r % 2) * 13 + 10; x < cw; x += 26) { const k = 3 + 8 * (1 - Math.abs(y - bandY) / chh); c.beginPath(); c.arc(x, y, k, 0, 7); c.fill(); } }
  else if (pat === 'waves') { for (let y = -20; y < chh + 40; y += 44) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= cw; x += 8) c.lineTo(x, y + Math.sin(x / 40) * 12); c.lineTo(cw, y + 20); for (let x = cw; x >= 0; x -= 8) c.lineTo(x, y + 20 + Math.sin(x / 40) * 12); c.fill(); } }
  else if (pat === 'diamonds') { for (let y = 0, r = 0; y < chh + 40; y += 40, r++) for (let x = (r % 2) * 30; x < cw + 40; x += 60) { c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 14, y); c.lineTo(x, y + 18); c.lineTo(x - 14, y); c.fill(); } } };
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; shapes(); c.globalCompositeOperation = 'source-over'; c.fillStyle = mix(ib, 1 - L.print.clear * 0.85); shapes();
  // a glow behind the band, then the band, its emblem and the name
  const glow = c.createRadialGradient(cw / 2, bandY + bandH / 2, 4, cw / 2, bandY + bandH / 2, cw * 0.6); glow.addColorStop(0, 'rgba(255,255,255,.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = glow; c.fillRect(0, 0, cw, chh);
  c.fillStyle = L.label.color; c.fillRect(0, bandY, cw, bandH); c.fillStyle = mix(ia, 0.9); c.fillRect(0, bandY - 5, cw, 5); c.fillRect(0, bandY + bandH, cw, 5);
  const sym = SYMBOLS[L.symbol?.id], sz = chh * 0.24;
  if (sym) { c.save(); c.translate(cw / 2 - sz / 2, bandY - sz * 1.15); c.scale(sz / 24, sz / 24); c.lineWidth = 2.4; c.lineJoin = c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6; c.strokeStyle = L.symbol.color; c.stroke(new Path2D(sym.d)); for (const [x, y] of sym.dots || []) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fillStyle = L.symbol.color; c.fill(); } c.restore(); }
  c.fillStyle = L.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(bandH * 0.42)}px "Fredoka", "Trebuchet MS", sans-serif`; c.fillText((L.name || '').toUpperCase(), cw / 2, bandY + bandH / 2, cw * 0.9);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const printed = new T.Mesh(print, new T.MeshPhysicalMaterial({ map: tex, transparent: true, alphaTest: 0.02, roughness: 0.3, metalness: L.print.shine, clearcoat: 1, clearcoatRoughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 }));
  all.add(printed);
  // the foil as made, kept so a crinkle can be laid over it and taken off again
  const flat = []; for (const o of [bag, printed]) o.traverse((m) => { if (m.isMesh) flat.push({ g: m.geometry, p: m.geometry.attributes.position.array.slice() }); });
  const st = { tear: 0, fly: 0 };
  const place = () => strips.forEach(({ hinge }, i) => { const a = Math.max(0, Math.min(1, st.tear * N - i)), f = st.fly;
    hinge.rotation.set(-a * 2.4 - f * 1.4, f * 0.6, a * 0.25 + f * 0.9); hinge.position.set(f * 26, line + a * 1.5 + f * 40, a * 3 + f * 14); });
  return { root, w: W, h: H, unit: U, box: [-12, -18, W + 12, H + 8], rest: [-8, 16],
    tear(p) { st.tear = Math.max(st.tear, Math.min(1, p)); place(); },
    fly(t) { st.fly = t; place(); },
    crinkle(k, phase = 0) { for (const { g, p } of flat) { const P = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], d = k * (Math.sin(x * 0.9 + phase * 3.1) * Math.sin(y * 0.8 - phase * 2.3) + 0.6 * Math.sin((x + y) * 1.9 + phase * 5)) * 0.9;
        P[i] = x; P[i + 1] = y; P[i + 2] = z + d * Math.sign(z || 1); }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); } } };
}
// A pack on a canvas of its own, to be torn open: → { canvas, draw(turn), tear(p), crinkle(k, phase), fly(t) }, or null
// with no WebGL (ui/foilpack.js opens it without the body then).
export async function packStage(L, size) {
  try { await load(); T = three(); } catch { return null; }
  const M = packModel(L), dpr = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), ar = 1.45; cv.width = Math.round(size * dpr); cv.height = Math.round(size * ar * dpr);
  Object.assign(cv.style, { width: `${size}px`, height: `${Math.round(size * ar)}px` }); const cx = cv.getContext('2d');
  const half = (M.h / 2 + 14) * U, view = [-half / ar, -half, half / ar, half];
  let turn = new DOMMatrix().rotateSelf(...M.rest, 0);
  const draw = (m) => { if (m) turn = m; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(renderGroup(M.root, { w: cv.width, h: cv.height, view, turn }), 0, 0); };
  draw();
  return { canvas: cv, draw, tear: (p) => { M.tear(p); draw(); }, crinkle: (k, ph) => { M.crinkle(k, ph); draw(); }, fly: (t) => { M.fly(t); draw(); } };
}

// ---------- on the element ----------
const MODELS = new Map(), queue = []; let busy = false;
const modelOf = (spec) => { const key = `${spec.kind}|${JSON.stringify(spec.look)}|${spec.notes || 0}|${JSON.stringify(spec.slots || '')}`; if (!MODELS.has(key)) MODELS.set(key, spec.kind === 'wallet' ? withRope(walletModel(spec.look, spec.notes || 0, spec.slots)) : spec.kind === 'drink' ? drinkModel(spec.look, (spec.notes || 0) / 100) : jacketModel(spec.look)); return MODELS.get(key); };
// make these ready ahead of being shown (specs as embody takes): each is built, and drawn once so its shaders are compiled
// pace(ms, kind): what to wait on between pieces; each thing is made in two, built and then drawn (see dice3d.preload)
export async function prepare(specs, onProgress = () => {}, pace = () => new Promise((r) => setTimeout(r, 0))) { await load(); T = three(); let done = 0, took;
  await pace(undefined, 'gear');
  for (const spec of specs) {
    took = await inTwo(pace, 'gear', () => { const M = modelOf({ ...spec, notes: spec.notes ?? (spec.kind === 'drink' ? 100 : spec.look.type === 'clip' ? 1 : 0) }); M.pose(0); return { grp: M.root, flat: true }; }, (m) => renderGroup(m.grp, { w: 96, h: 96, view: [-3, -3, 3, 3] }));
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
    st.lean = [-y * 16, x * 24]; cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(draw); }, { passive: true });
  // in the hand (ui/spin.js): the body itself, turned freely
  // (a wallet comes up larger: open, what it holds must be read in it)
  el._look = (least) => { const size = Math.max(least, spec.kind === 'wallet' ? 400 : 250), px = Math.round(size * Math.min(2, devicePixelRatio || 1)), cv = document.createElement('canvas'); cv.width = cv.height = px; Object.assign(cv.style, { width: `${size}px`, height: `${size}px` });
    const cx = cv.getContext('2d'), wrap = document.createElement('div'); wrap.className = 'g3-look'; wrap.append(cv); let R = new DOMMatrix(), t = 0, want = 0, raf = 0, lifeUp = null, lastUp = 0;
    // shut, it fills the view; open, the view takes in all of it however it is turned
    // (a drink's view takes in its steam and its umbrella, over it)
    const near = (spec.kind === 'drink' ? Math.max(M.w / 2 - bx0, bx1 - M.w / 2, M.h / 2 - by0, by1 - M.h / 2) * 0.85 : Math.max(M.w, M.h) * 0.62 + 10) * u, far = Math.hypot(Math.max(M.w / 2 - bx0, bx1 - M.w / 2), Math.max(M.h / 2 - by0, by1 - M.h / 2)) * u;
    const paint = () => { const half = near + (far - near) * t; M.pose(t); if (M.frame) M.frame(lifeUp ||= M.state(), 0, R); cx.clearRect(0, 0, px, px); cx.drawImage(renderGroup(M.root, { w: px, h: px, view: [-half, -half, half, half], turn: R }), 0, 0); };
    const look = { el: wrap, size, name: spec.name, sub: spec.sub, start: new DOMMatrix().rotateSelf(-10, 24, 0), upright: spec.kind === 'drink' ? new DOMMatrix().rotateSelf(-12, 0, 0) : null, tilt: spec.kind === 'drink' ? [[-24, 42], [-18, 18]] : null, get matrix() { return R; }, setRotation(m) { R = m; paint(); } };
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
const NUDGE = 0.32, PULLED = 0.4; // how far a card pointed at rises, of its height · how wide one pulled out is, of the view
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
    Object.assign(x.hold.style, { left: `${ax}px`, top: `${y}px`, width: `${cw}px`, height: `${at.loose ? ch : Math.max(2, hem - y)}px`, overflow: at.loose ? 'visible' : 'hidden', zIndex: x === up ? 400 : 200 + Math.round(at.top) });
    el.style.transform = side ? `translate(0px, ${ew * s1}px) rotate(-90deg) scale(${s1})` : `scale(${s1})`; }; // on its side, the long way across the slit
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
