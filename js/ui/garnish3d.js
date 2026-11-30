// What goes on a drink and in it, as bodies (ui/drink3d.js builds the drink round them): on the rim or standing in
// it (a slice of lemon, lime, orange or cucumber, a wedge of pineapple, mint, a stalk of celery), things skewered on a
// cocktail pick, a plastic sword, a paper umbrella's pick or the straw (a cherry, an olive, a cherry tomato, a cocktail
// onion, a piece of cucumber), the same dropped loose in the drink (bit: drink3d heaps them, floating or sunk), and
// spice: fine grains on the bottom, sliding to the low side as the glass leans.
// Each is made of what it is (glossy skins, a pearl onion's layers, cut flesh, a pineapple's rind), its surface drawn
// as it is (lenticels, seeds, fibres, eyes, ribs, veins) and never its light. Units are the drink's drawing's px (y
// down; at() puts a body there).
import { three, body } from './dice3d.js';

let T = null;
const CY = 23; // (the drink's drawing is 46 tall: its middle, the model's 0)
export const at = (m, x, y, z = 0) => { m.position.set(x, -(y - CY), z); return m; }; // (toys3d puts its toys with it too)
// (a body set along the way from one point to another: its +y along it, its origin at the first)
const pointTo = (m, from, to) => { const d = new T.Vector3(to[0] - from[0], -(to[1] - from[1]), (to[2] || 0) - (from[2] || 0)).normalize(); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); m.position.set(from[0], -(from[1] - CY), from[2] || 0); return m; };

// ---------- surfaces ----------
const TEX = new Map();
// a canvas drawn once per key, as a colour map (wrapped, sRGB)
function tex(key, n, draw, repeat) {
  if (TEX.has(key)) return TEX.get(key); const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  draw(c, n, rnd); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (repeat) t.repeat.set(...repeat); TEX.set(key, t); return t;
}
const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString(), mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
// a skin: its colour, mottled a little darker and lighter, with fine pale lenticels
const skinTex = (base, freckles = 0.5) => tex(`skin${base}${freckles}`, 256, (c, n, rnd) => { c.fillStyle = base; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) { c.fillStyle = rnd() < 0.5 ? shade(base, 0.82) : mix(base, '#ffffff', 0.08); c.globalAlpha = 0.18; c.beginPath(); c.ellipse(rnd() * n, rnd() * n, 6 + rnd() * 18, 3 + rnd() * 10, rnd() * 3, 0, 7); c.fill(); }
  c.globalAlpha = 0.55 * freckles; c.fillStyle = mix(base, '#fff6d8', 0.55); for (let i = 0; i < 160; i++) { c.beginPath(); c.arc(rnd() * n, rnd() * n, 0.6 + rnd() * 0.9, 0, 7); c.fill(); } c.globalAlpha = 1; });
// a pearl onion: pale layers showing through each other, in fine lines from root to tip, greener at both ends
const onionTex = () => tex('onion', 256, (c, n, rnd) => { const g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, '#dfe3b4'); g.addColorStop(0.18, '#f4efdc'); g.addColorStop(0.82, '#f4efdc'); g.addColorStop(1, '#e6dcb2'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 40; i++) { const x = (i / 40) * n + rnd() * 3; c.strokeStyle = i % 2 ? 'rgba(206,196,150,.45)' : 'rgba(255,255,248,.5)'; c.lineWidth = 1 + rnd() * 1.5; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 4, n * 0.3, x - 4, n * 0.7, x, n); c.stroke(); } });
// a cucumber cut across: its dark skin, the pale ring under it, the flesh, and the seeds in their three soft lobes
const cucFace = (flesh) => tex(`cucf${flesh}`, 256, (c, n, rnd) => { const m = n / 2; c.fillStyle = '#2b521c'; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill(); c.fillStyle = '#7fae55'; c.beginPath(); c.arc(m, m, m - 7, 0, 7); c.fill();
  const g = c.createRadialGradient(m, m, 10, m, m, m - 10); g.addColorStop(0, mix(flesh, '#ffffff', 0.3)); g.addColorStop(1, flesh); c.fillStyle = g; c.beginPath(); c.arc(m, m, m - 10, 0, 7); c.fill();
  c.fillStyle = mix(flesh, '#f4fbe0', 0.55); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.ellipse(m + Math.cos(a) * 26, m + Math.sin(a) * 26, 30, 19, a, 0, 7); c.fill(); }
  c.fillStyle = '#f8f9e8'; for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const a = (k / 3) * Math.PI * 2 - Math.PI / 2, q = 14 + i * 11; c.beginPath(); c.ellipse(m + Math.cos(a) * q + Math.cos(a + 1.57) * (i % 2 ? 6 : -6), m + Math.sin(a) * q + Math.sin(a + 1.57) * (i % 2 ? 6 : -6), 4.5, 2.4, a, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 30; i++) { const a = rnd() * 7; c.beginPath(); c.moveTo(m + Math.cos(a) * 40, m + Math.sin(a) * 40); c.lineTo(m + Math.cos(a) * (m - 14), m + Math.sin(a) * (m - 14)); c.stroke(); } });
// a cucumber's skin: dark green, paler stripes down it and the pale points of its prickles
const cucRind = () => tex('cucr', 256, (c, n, rnd) => { c.fillStyle = '#2c5a1e'; c.fillRect(0, 0, n, n); for (let i = 0; i < 10; i++) { const x = (i / 10) * n + rnd() * 8; c.fillStyle = 'rgba(110,160,70,.45)'; c.fillRect(x, 0, 5 + rnd() * 6, n); }
  c.fillStyle = 'rgba(190,220,140,.7)'; for (let i = 0; i < 120; i++) { c.beginPath(); c.arc(rnd() * n, rnd() * n, 1 + rnd(), 0, 7); c.fill(); } });
// a pineapple's flesh: its fibres running out from the core (at the wedge's point), paler there
// (drawn about the fruit's middle at the bottom middle of the canvas, 1 px of the canvas to 1/36 of a drink px: the
// wedge's own coordinates, so the fibres run out from its core and the ring of eyes' tips sits just in from its skin)
const pineFlesh = (flesh) => tex(`pinef${flesh}`, 512, (c, n, rnd) => { const ox = n / 2, oy = n, k = n / 14.2; c.fillStyle = flesh; c.fillRect(0, 0, n, n);
  const g = c.createRadialGradient(ox, oy, 0, ox, oy, k * 3.2); g.addColorStop(0, mix(flesh, '#fff6cf', 0.8)); g.addColorStop(1, 'rgba(255,246,207,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6, q0 = k * (1.2 + rnd() * 4.8), q1 = q0 + k * (0.4 + rnd() * 1.3); c.strokeStyle = rnd() < 0.55 ? shade(flesh, 0.8 + rnd() * 0.1) : mix(flesh, '#fffbe6', 0.3 + rnd() * 0.2);
    c.globalAlpha = 0.55; c.lineWidth = 0.7 + rnd() * 1.3; c.beginPath(); c.moveTo(ox + Math.cos(a) * q0, oy + Math.sin(a) * q0); c.lineTo(ox + Math.cos(a) * q1, oy + Math.sin(a) * q1); c.stroke(); }
  c.globalAlpha = 0.85; for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (i / 40 - 0.5) * 1.5 + (rnd() - 0.5) * 0.02, q = k * (5.85 + rnd() * 0.2); c.fillStyle = '#6a4a1c'; c.beginPath(); c.ellipse(ox + Math.cos(a) * q, oy + Math.sin(a) * q, 3.2, 2, a, 0, 7); c.fill(); }
  c.globalAlpha = 1; }, [1 / 14.2, 1 / 14.2]);
// a pineapple's rind: its eyes in a diamond lattice, each a dark pit with a gold rim
// (each eye a raised, many-sided boss, gold-green at its rim going brown, its spiky tip dark and sunk; the seams between)
const pineRind = () => tex('piner', 512, (c, n, rnd) => { c.fillStyle = '#3e2a10'; c.fillRect(0, 0, n, n); const s = n / 5;
  for (let j = -1; j < 10; j++) for (let i = -1; i < 7; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * s * 0.56, g = c.createRadialGradient(x, y - s * 0.08, s * 0.05, x, y, s * 0.46);
    g.addColorStop(0, '#d9b45a'); g.addColorStop(0.55, rnd() < 0.5 ? '#a8823a' : '#9a8a3a'); g.addColorStop(1, '#5a3e16'); c.fillStyle = g;
    c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; c.lineTo(x + Math.cos(a) * s * 0.46, y + Math.sin(a) * s * 0.33); } c.closePath(); c.fill();
    c.fillStyle = '#24170a'; c.beginPath(); c.moveTo(x, y + s * 0.02); c.lineTo(x - s * 0.08, y - s * 0.16); c.lineTo(x + s * 0.08, y - s * 0.16); c.closePath(); c.fill(); } });
// celery: its ribs down its length, darker in their grooves
const celeryTex = (base) => tex(`cel${base}`, 256, (c, n, rnd) => { c.fillStyle = base; c.fillRect(0, 0, n, n); for (let i = 0; i < 16; i++) { const x = (i / 16) * n; c.fillStyle = shade(base, 0.78); c.fillRect(x, 0, 2 + rnd() * 2, n); c.fillStyle = mix(base, '#f4ffe0', 0.3); c.fillRect(x + 6, 0, 3, n); } }, [0.35, 0.06]);
// a leaf: its green, a pale midrib and veins off it (for a shape drawn in the unit square, its stalk at the bottom middle)
const leafTex = (base) => tex(`leaf${base}`, 256, (c, n) => { c.fillStyle = base; c.fillRect(0, 0, n, n); c.strokeStyle = mix(base, '#e8ffd0', 0.45); c.lineWidth = 4; c.beginPath(); c.moveTo(n / 2, n); c.lineTo(n / 2, 10); c.stroke(); c.lineWidth = 2;
  for (let i = 1; i < 7; i++) { const y = n - i * 34; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(n / 2, y); c.quadraticCurveTo(n / 2 + sx * 30, y - 14, n / 2 + sx * 90, y - 40); c.stroke(); } } });
// Each surface's relief, from its own drawing: a height map (its light parts standing, its dark parts sunk: pores,
// pits, seeds, fibres, grooves), softened a little, read as a bump map by its material, so the room's light falls on
// the surface's own shape and nothing is painted on.
const RELIEF = new Map();
function relief(t, invert = false) {
  const key = t.uuid + invert; if (RELIEF.has(key)) return RELIEF.get(key); const src = t.image, n = src.width, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d');
  c.filter = 'grayscale(1) blur(0.6px)'; c.drawImage(src, 0, 0); c.filter = 'none'; if (invert) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, n, n); }
  const b = new T.CanvasTexture(cv); b.wrapS = b.wrapT = T.RepeatWrapping; b.repeat.copy(t.repeat); b.offset.copy(t.offset); RELIEF.set(key, b); return b;
}
// A leaf as a shape in the unit square (its stalk at the bottom middle): ovate, its edge toothed (teeth: how many a
// side), or three-lobed (a celery leaflet). Lightly cupped and wrinkled along its veins. → its geometry
const LEAVES = new Map();
function leafGeo(kind = 'ovate', teeth = 9) {
  const key = kind + teeth; if (LEAVES.has(key)) return LEAVES.get(key); const pts = [], N = 90;
  for (let k = 0; k <= N; k++) { const t = k / N, a = Math.PI * t; let w = Math.sin(a) ** 0.85 * (kind === 'lobed' ? 0.42 * (1 + 0.55 * Math.max(0, Math.sin(t * Math.PI * 3 - 0.6))) : 0.42 * (1 - 0.25 * t));
    w *= 1 - 0.09 * Math.max(0, Math.sin(t * Math.PI * teeth * 2)) ** 2; pts.push([0.5 + w * (k <= N ? 1 : 1), t]); }
  const sh = new T.Shape(); sh.moveTo(0.5, 0); for (const [x, yy] of pts) sh.lineTo(x, yy); for (let k = pts.length - 1; k >= 0; k--) sh.lineTo(1 - pts[k][0], pts[k][1]); sh.closePath();
  const g = new T.ShapeGeometry(sh, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) - 0.5, yy = P.getY(i); P.setZ(i, 0.12 * x * x * 4 + 0.03 * Math.sin(yy * 22 + Math.abs(x) * 30) * Math.abs(x) * 2); }
  g.translate(-0.5, 0, 0); g.computeVertexNormals(); LEAVES.set(key, g); return g;
}
const leafMat = (color) => { const t = leafTex(color); return new T.MeshPhysicalMaterial({ map: t, bumpMap: relief(t), bumpScale: 0.9, roughness: 0.55, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new T.Color(mix(color, '#ffffff', 0.4)), transmission: 0.12, thickness: 0.3, attenuationColor: new T.Color(color), side: T.DoubleSide }); };
// (the materials: a glossy skin, cut flesh (wet, and a little of the light let into it), each with its relief)
const glossy = (map, o = {}, bump = 0.6) => new T.MeshPhysicalMaterial({ map, bumpMap: relief(map), bumpScale: bump, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
const wet = (map, o = {}, bump = 0.8) => new T.MeshPhysicalMaterial({ map, bumpMap: relief(map), bumpScale: bump, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, sheen: 0.2, sheenColor: new T.Color(0xffffff), ...o });
// (flesh cut open on the rim: juice in it, the light let a little way in and coloured by it)
const juicy = (map, tint, o = {}) => wet(map, { transmission: 0.3, thickness: 1.2, attenuationColor: new T.Color(tint), attenuationDistance: 2.5, ior: 1.36, ...o }, 1.1);

// ---------- the bits: a cherry, an olive, a cherry tomato, a cocktail onion, a piece of cucumber ----------
// Each upright (+y up), its middle at its origin; userData.r: about how round it is (for a heap), .len: how long it is
// along +y (for a skewer).
// in: it is loose in the drink (then its skin lets no light through: nothing that does shows inside a drink); out of
// the drink a skin lets a little light into it, coloured by what is under it, as fruit and vegetables do.
export function bit(kind, L, i = 0, inDrink = false) {
  T = three(); const g = new T.Group(), lit = (tint, k = 0.18) => (inDrink ? {} : { transmission: k, thickness: 1.5, attenuationColor: new T.Color(tint), attenuationDistance: 1.8, ior: 1.38 });
  // (a round fruit's skin pulled in round its stem: a dimple at the top, and a soft crease down one side)
  const dimpled = (s, r, deep, crease = 0) => { const P = s.attributes.position, v = new T.Vector3(); for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k); const q = Math.hypot(v.x, v.z) / r, top = Math.max(0, v.y / r);
      v.y -= deep * r * Math.exp(-((q / 0.32) ** 2)) * top; if (crease) v.multiplyScalar(1 - crease * Math.exp(-((Math.atan2(v.z, v.x) / 0.18) ** 2))); P.setXYZ(k, v.x, v.y, v.z); } s.computeVertexNormals(); return s; };
  if (kind === 'cherry') { const r = 1.7, s = dimpled(new T.SphereGeometry(r, 48, 36), r, 0.28, 0.03); s.scale(1, 0.94, 1); g.add(new T.Mesh(s, glossy(skinTex('#7a0716', 0.25), { roughness: 0.3, clearcoatRoughness: 0.04, sheen: 0.15, sheenColor: new T.Color('#ff5a6a'), ...lit('#b0102a', 0.12) }, 0.25)));
    const stem = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, r * 0.8, 0), new T.Vector3(0.3, r + 1.4, 0.1), new T.Vector3(1.2, r + 3, 0.4)]), 16, 0.13, 8); g.add(new T.Mesh(stem, new T.MeshStandardMaterial({ color: '#5b3a1c', roughness: 0.7 })));
    Object.assign(g.userData, { r: r * 0.95, len: 2 * r }); }
  if (kind === 'tomato') { const r = 2.5, s = dimpled(new T.SphereGeometry(r, 48, 36), r, 0.18); s.scale(1, 0.86, 1); g.add(new T.Mesh(s, glossy(skinTex('#cf2617', 0.15), { roughness: 0.28, clearcoatRoughness: 0.05, ...lit('#e8401c') }, 0.2)));
    const leafM = new T.MeshPhysicalMaterial({ map: leafTex('#3f7a2a'), bumpMap: relief(leafTex('#3f7a2a')), bumpScale: 0.6, roughness: 0.7, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new T.Color('#a8d890'), side: T.DoubleSide }); for (let k = 0; k < 5; k++) { const l = new T.SphereGeometry(1.1, 12, 8); l.scale(1, 0.12, 0.34); l.translate(1, 0, 0); const m = new T.Mesh(l, leafM); m.position.y = r * 0.84; m.rotation.set(0, (k / 5) * Math.PI * 2 + i, -0.35); g.add(m); }
    const nub = new T.CylinderGeometry(0.14, 0.18, 0.7, 8); nub.translate(0, r * 0.86 + 0.35, 0); g.add(new T.Mesh(nub, leafM)); Object.assign(g.userData, { r: r * 0.92, len: 2 * r * 0.86 }); }
  if (kind === 'onion') { const r = 1.8, P = [[0, -r * 1.02], [r * 0.5, -r * 0.92], [r * 0.9, -r * 0.45], [r, 0.05], [r * 0.85, r * 0.55], [r * 0.45, r * 1.0], [r * 0.12, r * 1.32], [0, r * 1.42]];
    const s = new T.LatheGeometry(new T.SplineCurve(P.map(([x, y]) => new T.Vector2(x, y))).getPoints(28), 36); s.computeVertexNormals();
    g.add(new T.Mesh(s, new T.MeshPhysicalMaterial({ map: onionTex(), bumpMap: relief(onionTex()), bumpScale: 0.5, roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.15, sheen: 0.7, sheenColor: new T.Color('#ffffff'), ...lit('#f4efd8', 0.3) }))); Object.assign(g.userData, { r: r * 1.05, len: r * 2.4 }); }
  if (kind === 'olive') { const s = new T.SphereGeometry(1.9, 30, 22); s.scale(1, 1.3, 1); g.add(new T.Mesh(s, glossy(skinTex('#6f8f2e', 0.2), { roughness: 0.34, clearcoatRoughness: 0.1, ...lit('#8aa83a', 0.1) }, 0.3)));
    const pim = new T.SphereGeometry(0.78, 14, 10); pim.scale(1, 0.6, 1); pim.translate(0, 2.3, 0); g.add(new T.Mesh(pim, wet(skinTex('#d8341f', 0)))); Object.assign(g.userData, { r: 2, len: 4.9 }); }
  if (kind === 'cucumber') { const r = 3.2, s = new T.CylinderGeometry(r, r, 0.42, 48), face = wet(cucFace('#cfeaa2'), lit('#cfeaa2', 0.3)); g.add(new T.Mesh(s, [wet(cucRind()), face, face])); g.rotation.set(0.18 * Math.sin(i * 2.1), i * 1.3, 0.14 * Math.cos(i * 1.7)); Object.assign(g.userData, { r: r * 0.8, len: 0.42 }); }
  // (all of them larger than life, to read at a drink's size)
  const big = 1.3; g.children.forEach((c) => c.scale.multiplyScalar(big)); g.userData.r *= big; g.userData.len *= big;
  return g;
}

// ---------- spice ----------
// fine grains on the bottom: the spice's colour, with black pepper, salt and paprika in it; they slide to the low side
// as the glass leans (piling up a little there) and back as it rights
export function spiceGrains(L, V, B, live) {
  T = three(); const n = Math.round(40 + 260 * L.spice), m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshPhysicalMaterial({ roughness: 0.75, sheen: 0.2 }), n), d = new T.Object3D();
  const R0 = Math.max(0.5, B.rIn(V.floor - 0.4) - 0.6), pal = [L.spiceColor, shade(L.spiceColor, 0.6), '#1b1511', '#f2ede0', '#c4441c'];
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = Array.from({ length: n }, (_, i) => { const a = rnd() * 7, q = Math.sqrt(rnd()) * R0; m.setColorAt(i, new T.Color(pal[i % 7 < 3 ? 0 : i % 7 < 4 ? 1 : i % 7 < 5 ? 2 : i % 7 < 6 ? 3 : 4])); return { x: Math.cos(a) * q, z: Math.sin(a) * q, s: 0.13 + rnd() * 0.17, h: rnd() * 0.35, rot: [rnd() * 6, rnd() * 6, rnd() * 6] }; });
  const draw = (ox, oz) => { const mag = Math.min(1, Math.hypot(ox, oz) / R0); base.forEach((b, i) => { let x = b.x * (1 - mag * 0.55) + ox, z = b.z * (1 - mag * 0.55) + oz; const q = Math.hypot(x, z); if (q > R0) { x *= R0 / q; z *= R0 / q; }
    const pile = mag * 0.9 * Math.max(0, (x * ox + z * oz) / Math.max(1e-6, Math.hypot(ox, oz) * R0)); d.position.set(x, -(V.floor - 0.2 - b.h - pile - CY), z); d.rotation.set(...b.rot); d.scale.setScalar(b.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; };
  draw(0, 0); m.frustumCulled = false;
  live.bob.push((S, dt) => { const st = (S.spice ||= { x: 0, z: 0 }), [ux, , uz] = S.up || [0, 1, 0], k = Math.min(1, dt * 3); st.x += (-ux * R0 * 1.4 - st.x) * k; st.z += (-uz * R0 * 1.4 - st.z) * k; draw(st.x, st.z); });
  return m;
}

// ---------- on the rim, standing in it, skewered ----------
// straw: where the straw stands ({ cx, cy, z, len, ang }: its middle, its length and its lean), for what is threaded on it
export function garnish(L, V, B, straw) {
  T = three(); const g = new T.Group(), R = B.lip[0], y = B.lip[1], dip = B.drink ? B.level + 4 : V.floor - 3;
  // a slice of fruit or cucumber cut onto the rim: a disc, its faces the cut flesh, its edge the rind
  const slice = (face, rind, tint, rad = 6.2) => { const m = new T.Mesh(new T.CylinderGeometry(rad, rad, 0.45, 64), [glossy(rind, { roughness: 0.4, clearcoat: 0.6 }, 1.2), juicy(face, tint), juicy(face, tint)]); m.rotation.set(Math.PI / 2, 0.5, 0.5); return at(m, R - 0.5, y - 2, 0); };
  if (FRUIT[L.garnish]) { const flesh = L.garnishColor, rindC = shade(mix(flesh, FRUIT[L.garnish][1], 0.5), 0.85); g.add(slice(fruitFace(flesh, rindC), skinTex(rindC, 0.8), flesh)); }
  if (L.garnish === 'cucumber') g.add(slice(cucFace(L.garnishColor), cucRind(), L.garnishColor, 6.6));
  if (L.garnish === 'pineapple') g.add(pineapple(L.garnishColor, R, y));
  if (L.garnish === 'mint') g.add(mint(L.garnishColor, [R * 0.3, y + 3, 0.6], [R * 0.45, y - 11, 1.2]));
  if (L.garnish === 'celery') g.add(celery(L.garnishColor, [R * 0.05, dip + 2 + L.reach * Math.max(0, V.floor - 3.2 - dip), -1.5], [-R * 0.95, y - 6, 0.5])); // (reaching that far toward the bottom, all the way standing on it, as a straw does)
  if (L.pick) g.add(skewer(L, V, R, y, dip, straw));
  return g;
}
const FRUIT = { lemon: ['#ffe45c', '#f2c200'], lime: ['#a7e26a', '#3c9a2e'], orange: ['#ffad45', '#f07a12'] };
// A citrus slice's cut face: the zest (its pores), the white pith, and the segments, each packed with juice vesicles
// (small teardrops pointing to the middle, each a little lighter or deeper) between thin white membranes, round a
// white core
function fruitFace(flesh, rind) {
  return tex(`fruit${flesh}${rind}`, 512, (c, n, rnd) => { const m = n / 2, R = m - 2; c.fillStyle = rind; c.beginPath(); c.arc(m, m, R, 0, 7); c.fill();
    c.fillStyle = shade(rind, 0.8); for (let i = 0; i < 260; i++) { const a = rnd() * 7, q = R - 2 - rnd() * 9; c.beginPath(); c.arc(m + Math.cos(a) * q, m + Math.sin(a) * q, 0.8 + rnd(), 0, 7); c.fill(); }
    c.fillStyle = '#f7f1dc'; c.beginPath(); c.arc(m, m, R - 13, 0, 7); c.fill(); const N = 10, inner = R - 22;
    for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2 + 0.035, a1 = ((i + 1) / N) * Math.PI * 2 - 0.035; c.save(); c.beginPath(); c.moveTo(m + Math.cos((a0 + a1) / 2) * 14, m + Math.sin((a0 + a1) / 2) * 14); c.arc(m, m, inner, a0, a1); c.closePath(); c.clip();
      c.fillStyle = flesh; c.fill();
      for (let k = 0; k < 150; k++) { const a = a0 + rnd() * (a1 - a0), q = 18 + rnd() * (inner - 20), L2 = 7 + rnd() * 12; c.fillStyle = rnd() < 0.5 ? mix(flesh, '#ffffff', 0.22 + rnd() * 0.15) : shade(flesh, 0.86 + rnd() * 0.08); c.globalAlpha = 0.75;
        c.beginPath(); c.ellipse(m + Math.cos(a) * q, m + Math.sin(a) * q, L2 / 2, 2 + rnd() * 1.6, a, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.restore(); }
    c.fillStyle = '#f7f1dc'; c.beginPath(); c.arc(m, m, 15, 0, 7); c.fill(); });
}
// A wedge of pineapple, cut from a ring of the fruit and notched onto the rim: its flesh (translucent gold, its fibres
// running out from where the core was cut away, a ring of the eyes' brown tips in it near the skin), the skin round
// its outside edge in its lattice of eyes, the core's end cut flat at its point (which hangs inside the glass)
function pineapple(flesh, R, y) {
  const Rw = 8.6, Rc = 1.7, half = 0.34, Rr = Rw + 0.6, D = 1.5, sh = new T.Shape(); sh.absarc(0, 0, Rw, Math.PI / 2 - half, Math.PI / 2 + half, false); sh.absarc(0, 0, Rc, Math.PI / 2 + half, Math.PI / 2 - half, true); sh.closePath();
  const w = new T.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 32 }); w.translate(0, 0, -D / 2);
  const g = new T.Group(), fl = pineFlesh(flesh); fl.offset.set(0.5, 0); g.add(new T.Mesh(w, juicy(fl, flesh, { clearcoat: 0.8, transmission: 0.1 })));
  // (the skin: a band round the outside, its edges where it was cut showing its pale inner layer)
  const band = new T.Shape(); band.absarc(0, 0, Rr, Math.PI / 2 - half, Math.PI / 2 + half, false); band.absarc(0, 0, Rw - 0.05, Math.PI / 2 + half, Math.PI / 2 - half, true); band.closePath();
  const bg = new T.ExtrudeGeometry(band, { depth: D, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 32 }); bg.translate(0, 0, -D / 2);
  g.add(new T.Mesh(bg, new T.MeshPhysicalMaterial({ color: '#c99a4a', roughness: 0.6, bumpMap: relief(fl), bumpScale: 0.6 })));
  const skin = new T.CylinderGeometry(Rr + 0.16, Rr + 0.16, D + 0.22, 40, 1, true, Math.PI - half, 2 * half); skin.rotateX(Math.PI / 2); const rt = pineRind();
  g.add(new T.Mesh(skin, new T.MeshPhysicalMaterial({ map: rt, bumpMap: relief(rt), bumpScale: 2.2, roughness: 0.78, sheen: 0.2, sheenColor: new T.Color('#e8c070'), side: T.DoubleSide })));
  g.rotation.set(0, -0.4, -0.6); return at(g, R - 1.8, y + 3, 0.6); // (turned a little, its skin showing as well as its face)
}
// A stalk of celery stood in the drink (from the bottom, as a straw stands, leaning on the rim): its ribbed U of a
// stalk, and at its top, as a celery stalk is, it splits into thinner stalks, and each of those again, branching like a
// little tree, a toothed three-lobed leaflet at every split and at the end of every stalk.
function celery(color, foot, top) {
  const len = Math.hypot(top[0] - foot[0], top[1] - foot[1], (top[2] || 0) - (foot[2] || 0)), sh = new T.Shape();
  sh.absellipse(0, 0, 1.5, 1.05, Math.PI + 0.2, 2 * Math.PI - 0.2, false); sh.absellipse(0, -0.25, 0.95, 0.55, -0.35, -Math.PI + 0.35, true); sh.closePath();
  const st = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 18 }); st.rotateX(-Math.PI / 2);
  const g = new T.Group(); g.add(new T.Mesh(st, wet(celeryTex(color), { clearcoat: 0.35, roughness: 0.45, transmission: 0.1, thickness: 1, attenuationColor: new T.Color(color) })));
  const leafM = leafMat(mix(color, '#2f7d22', 0.55)), stemM = wet(celeryTex(mix(color, '#ffffff', 0.15)), { roughness: 0.5 }, 0.3), lg = leafGeo('lobed', 5);
  const leaflet = (parent, at2, scale, rot) => { const m = new T.Mesh(lg, leafM); m.scale.setScalar(scale); m.position.y = at2; m.rotation.set(...rot); parent.add(m); };
  // (a stalk from here, of this length and thickness, splitting into n at its end, depth more times)
  const branch = (parent, sl, th, depth, seed) => { const s0 = new T.Group(), geo = new T.CylinderGeometry(th * 0.75, th, sl, 8); geo.translate(0, sl / 2, 0); s0.add(new T.Mesh(geo, stemM)); parent.add(s0);
    if (!depth) { leaflet(s0, sl - 0.1, 3.4, [0.3, seed, 0]); leaflet(s0, sl * 0.75, 2.6, [-0.7, seed + 2, 0.8]); leaflet(s0, sl * 0.75, 2.6, [-0.7, seed + 5, -0.8]); return s0; }
    const n = depth > 1 ? 3 : 2; for (let k = 0; k < n; k++) { const c = new T.Group(); c.position.y = sl; c.rotation.set(0.35 * Math.sin(seed + k * 2.1), seed + k * ((Math.PI * 2) / n), (k - (n - 1) / 2) * 0.75 + 0.12); s0.add(c); branch(c, sl * 0.9, th * 0.62, depth - 1, seed + k * 1.7 + 1); }
    leaflet(s0, sl, 2.2, [0.5, seed + 1, 0]); return s0; }
  const crown = new T.Group(); crown.position.y = len; g.add(crown); branch(crown, 5, 0.75, 2, 0.4);
  return pointTo(g, foot, top);
}
// A sprig of mint, stood in the drink at the rim: its square stem, pairs of leaves along it, each pair turned a
// quarter from the one below, toothed and veined, smaller toward its tip, where the newest leaves stand up together.
function mint(color, foot, top) {
  const g = new T.Group(), len = Math.hypot(top[0] - foot[0], top[1] - foot[1]), stem = new T.BoxGeometry(0.28, len, 0.28); stem.translate(0, len / 2, 0);
  g.add(new T.Mesh(stem, new T.MeshStandardMaterial({ color: mix(color, '#6a4a3a', 0.35), roughness: 0.6 })));
  const leafM = leafMat(color), lg = leafGeo('ovate', 9);
  for (let n = 0; n < 5; n++) { const yy = len * (0.3 + n * 0.16), size = 6 - n * 0.8; for (const side of [-1, 1]) { const m = new T.Mesh(lg, leafM); m.scale.setScalar(size); m.position.y = yy; m.rotation.set(side * (1.0 - n * 0.12), (n % 2) * (Math.PI / 2), 0); g.add(m); } }
  for (let k = 0; k < 3; k++) { const m = new T.Mesh(lg, leafM); m.scale.setScalar(2.4); m.position.y = len; m.rotation.set(0.25, (k / 3) * Math.PI * 2, 0); g.add(m); }
  return pointTo(g, foot, top);
}
// A cocktail sword, as they are moulded, in one of three: a broadsword (a ball of a pommel, a ringed grip, a
// cross-guard whose arms curl back in scrolls, and a broad flat blade, diamond across with a ridge down it); a rapier
// (a long needle of a blade, a wire-wrapped grip, long straight quillons, a knuckle-bow sweeping from the guard to the
// pommel and swept rings round the blade's root); or a cutlass (a curved single-edged blade under a broad D of a guard).
// Its +y runs down it from the pommel (len: from the pommel to the tip). → its parts
function sword(len, made, style = 'broad') {
  const parts = [], V3 = (x, y, z = 0) => new T.Vector3(x, y, z), tube = (pts, r, seg = 30) => made(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 8));
  const pommel = new T.SphereGeometry(style === 'rapier' ? 0.5 : 0.55, 18, 14); if (style === 'rapier') pommel.scale(1, 1.25, 1); parts.push(made(pommel));
  // (the grip: ringed, or wound with wire)
  const grip = []; for (let k = 0; k <= 40; k++) { const t = k / 40; grip.push(new T.Vector2(0.28 - 0.04 * Math.sin(t * Math.PI) + (style === 'rapier' ? 0.03 * Math.abs(Math.sin(t * Math.PI * 14)) : 0.05 * Math.abs(Math.sin(t * Math.PI * 5))), 0.45 + t * 2.5)); }
  parts.push(made(new T.LatheGeometry(grip, 16)));
  // (the blade, its profile from the guard down: half-width at each length; diamond across, or one edge and a back)
  const blade = (top, wide, bend = 0, single = false) => { const prof = [new T.Vector2(0, top), new T.Vector2(wide, top)]; for (let k = 1; k <= 30; k++) { const t = k / 30; prof.push(new T.Vector2(wide * (1 - t) ** (single ? 0.6 : 0.9) * (t < 0.05 ? 1 : 1 - 0.04 * t) + 0.02, top + 0.25 + t * (len - top - 0.25))); }
    let geo = new T.LatheGeometry(prof, 4, 0, Math.PI * 2); geo.scale(1, 1, single ? 0.22 : 0.3); geo = geo.toNonIndexed();
    if (bend) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const t = Math.max(0, (P.getY(i) - top) / (len - top)); P.setX(i, P.getX(i) + bend * t * t); } }
    geo.computeVertexNormals(); return made(geo); };
  if (style === 'rapier') {
    parts.push(tube([V3(-2.1, 3.15), V3(0, 3.15), V3(2.1, 3.15)], 0.13, 8), made(new T.SphereGeometry(0.2, 10, 8).translate(-2.1, 3.15, 0)), made(new T.SphereGeometry(0.2, 10, 8).translate(2.1, 3.15, 0))); // (the quillons, knobbed)
    parts.push(tube([V3(0.3, 3.15), V3(1.1, 2.6), V3(1.25, 1.4), V3(0.85, 0.35), V3(0.2, 0.05)], 0.12)); // (the knuckle-bow, from the guard round to the pommel)
    for (const z of [-1, 1]) parts.push(tube([V3(-0.7, 3.2, 0), V3(-0.55, 3.9, z * 0.55), V3(0, 4.15, z * 0.7), V3(0.55, 3.9, z * 0.55), V3(0.7, 3.2, 0)], 0.1)); // (the swept rings)
    parts.push(blade(3.4, 0.38));
  } else if (style === 'cutlass') {
    const D = new T.Shape(); D.moveTo(-1.3, 0); D.quadraticCurveTo(-1.6, -1.5, -0.2, -2.9); D.lineTo(0.3, -2.9); D.quadraticCurveTo(-0.9, -1.5, -0.7, 0); D.closePath();
    const dg = new T.ExtrudeGeometry(D, { depth: 0.25, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); dg.translate(0, 3.2, -0.12); parts.push(made(dg)); // (the D of a guard, its broad face round the knuckles)
    const shell = new T.SphereGeometry(1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.4); shell.scale(1, 0.4, 0.75); shell.rotateX(Math.PI); shell.translate(0, 3.25, 0); parts.push(made(shell));
    parts.push(blade(3.4, 0.75, 1.6, true));
  } else {
    const arm = (s) => tube([V3(0, 3.15), V3(s * 0.9, 3.1), V3(s * 1.65, 3.25), V3(s * 1.95, 3.7), V3(s * 1.7, 4.05), V3(s * 1.4, 3.8)], 0.2);
    const boss = new T.SphereGeometry(0.42, 14, 10); boss.scale(1.3, 0.9, 0.8); boss.translate(0, 3.15, 0); parts.push(arm(1), arm(-1), made(boss), blade(3.45, 1.0));
  }
  return parts;
}
// what is skewered, on what: a cocktail pick, a plastic sword (in its colour), a paper umbrella's pick, or the straw.
// The bits go on it from the top, one after another, their middles on its line.
function skewer(L, V, R, y, dip, straw) {
  const g = new T.Group(), bits = L.skewer.filter(Boolean).map((k, i) => bit(k, L, i)), wood = new T.MeshPhysicalMaterial({ color: '#e3cf9f', roughness: 0.6, sheen: 0.3 });
  let from, to, start = 2;
  if (L.pick === 'straw' && straw) { const s = Math.sin(straw.ang), c = Math.cos(straw.ang), top = [straw.cx + (s * straw.len) / 2, straw.cy - (c * straw.len) / 2, straw.z];
    from = top; to = [straw.cx, straw.cy, straw.z]; const used = bits.reduce((a, b) => a + b.userData.len + 0.2, 0); start = Math.max(1.5, (y - 1 - top[1]) / c - used); }
  else { from = [R * 0.85, y - 11, 1.4]; to = [R * 0.05, L.pick === 'sword' ? dip + L.reach * Math.max(0, V.floor - 1 - dip) : dip, 0]; // (a sword reaches that far down toward the bottom: further in a deep glass)
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), shaft = new T.Group();
    // (a pick and a sword are of what they are set to be made of, in their colour: a wooden pick, a plastic sword, or gold, glass...)
    const made = (geo) => body(geo, L.pickMat || (L.pick === 'pick' ? 'bone' : 'plastic'), L.pickColor);
    if (L.pick === 'pick') { const p = new T.CylinderGeometry(0.2, 0.12, len, 10); p.translate(0, len / 2, 0); shaft.add(made(p)); const knot = new T.TorusGeometry(0.45, 0.16, 8, 18); knot.translate(0, -0.35, 0); shaft.add(made(knot), made(new T.SphereGeometry(0.3, 10, 8))); start = 1.6; }
    if (L.pick === 'sword') shaft.add(...sword(len, made, L.swordStyle)), start = 5.4;
    if (L.pick === 'umbrella') { const u = new T.Group(), cone = new T.ConeGeometry(7.2, 3, 24, 1, true); cone.translate(0, -1.5, 0); cone.rotateX(Math.PI); /* (its point at the pick's top, open below it) */ const paper = body(cone, 'paper', L.pickColor); paper.traverse((m) => { if (m.material) m.material.side = T.DoubleSide; }); u.add(paper);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rib = new T.CylinderGeometry(0.12, 0.12, 7.4, 5); rib.translate(0, 3.7, 0); const m = new T.Mesh(rib, wood); m.rotation.set(0, -a, -(Math.PI / 2 - 0.38)); m.position.y = -0.2; u.add(m); }
      const p = new T.CylinderGeometry(0.24, 0.24, len, 10); p.translate(0, len / 2, 0); u.add(new T.Mesh(p, wood), new T.Mesh(new T.SphereGeometry(0.45, 10, 8), wood)); shaft.add(u); start = 6.5; }
    g.add(pointTo(shaft, from, to)); }
  // (the bits, threaded on from the top)
  const line = new T.Group(); let d = start; for (const b of bits) { const h2 = b.userData.len / 2; d += h2; b.position.y = d; b.rotation.x = Math.PI; line.add(b); d += h2 + 0.2; }
  g.add(pointTo(line, from, to)); return g;
}

// ---------- marshmallows ----------
// Marshmallows floating on the drink (on its head, if it has one, lying where it stands: crown(x, z), px over the
// surface): soft cylinders with rounded edges, dusted, untoasted; or toasted, browned most over their tops and round
// their edges, blistered; or burnt, a black crust, cracked, the white showing in its cracks.
const TOAST = { raw: ['#fbf7ee', '#f1ebdd', 0], browned: ['#f0e2c4', '#b8732c', 0.55], burnt: ['#e9dcc0', '#1c120c', 1] };
const toastTex = (how) => tex(`toast${how}`, 256, (c, n, rnd) => { const [pale, dark, k] = TOAST[how] || TOAST.raw, g = c.createLinearGradient(0, n, 0, 0);
  // (v runs up the profile: the bottom, the side, the top edge, the top)
  g.addColorStop(0, pale); g.addColorStop(0.3, mix(pale, dark, k * 0.25)); g.addColorStop(0.62, mix(pale, dark, k * 0.85)); g.addColorStop(0.75, dark); g.addColorStop(1, mix(pale, dark, k * 0.9)); c.fillStyle = g; c.fillRect(0, 0, n, n);
  if (k) for (let i = 0; i < 160; i++) { const y = n * (rnd() * 0.55), x = rnd() * n; c.fillStyle = rnd() < 0.5 ? mix(dark, '#000000', 0.25) : mix(pale, dark, 0.3); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(x, y, 3 + rnd() * 9, 2 + rnd() * 5, rnd() * 3, 0, 7); c.fill(); } // (blisters)
  if (k >= 1) { c.globalAlpha = 0.9; c.strokeStyle = pale; c.lineWidth = 1.2; for (let i = 0; i < 26; i++) { let x = rnd() * n, y = rnd() * n * 0.5; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 22; y += (rnd() - 0.3) * 14; c.lineTo(x, y); } c.stroke(); } } // (cracks)
  c.globalAlpha = 0.35; c.fillStyle = '#ffffff'; for (let i = 0; i < 300; i++) { c.fillRect(rnd() * n, n * (0.4 + rnd() * 0.6), 1, 1); } c.globalAlpha = 1; }); // (the dusting, where it is still pale)
export function marshmallows(L, r, crown) {
  T = three(); const g = new T.Group(), n = L.marsh, R0 = 1.8, H0 = 2.3, how = L.marshToast, map = toastTex(how);
  const prof = [[0, 0], [R0 * 0.82, 0], [R0, H0 * 0.16], [R0, H0 * 0.82], [R0 * 0.84, H0], [0, H0]].map(([x, y]) => new T.Vector2(x, y)), geo = new T.LatheGeometry(new T.SplineCurve(prof).getPoints(24), 32); geo.computeVertexNormals();
  const mat = new T.MeshPhysicalMaterial({ map, bumpMap: relief(map), bumpScale: how === 'burnt' ? 1.6 : 0.8, roughness: how === 'burnt' ? 0.75 : 0.88, sheen: how === 'raw' ? 0.8 : 0.3, sheenColor: new T.Color('#ffffff'), clearcoat: how === 'browned' ? 0.4 : 0, clearcoatRoughness: 0.5 });
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + 0.4, q = Math.min(r - R0 - 0.4, (i ? 1.2 + 1.6 * Math.sqrt(i) : 0) + 0.3), x = Math.cos(a) * q, z = Math.sin(a) * q, m = new T.Mesh(geo, mat);
    m.position.set(x, crown(x, z) - H0 * 0.35, z); m.rotation.set(0.25 * Math.sin(i * 1.7), i * 0.9, (i % 2 ? 1.35 : 0.2) * (i % 3 ? 1 : -1)); g.add(m); } // (bobbing at all angles: some upright, some on their sides)
  return g;
}
