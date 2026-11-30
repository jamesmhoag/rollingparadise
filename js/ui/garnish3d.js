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
const at = (m, x, y, z = 0) => { m.position.set(x, -(y - CY), z); return m; };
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
const pineFlesh = (flesh) => tex(`pinef${flesh}`, 256, (c, n, rnd) => { c.fillStyle = flesh; c.fillRect(0, 0, n, n); const g = c.createRadialGradient(n / 2, n, 4, n / 2, n, n * 0.4); g.addColorStop(0, mix(flesh, '#fff8d8', 0.75)); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2, q0 = n * (0.1 + rnd() * 0.5), q1 = q0 + n * (0.08 + rnd() * 0.25); c.strokeStyle = rnd() < 0.5 ? shade(flesh, 0.86) : mix(flesh, '#ffffff', 0.25); c.globalAlpha = 0.5; c.lineWidth = 0.8 + rnd();
    c.beginPath(); c.moveTo(n / 2 + Math.cos(a) * q0, n + Math.sin(a) * q0); c.lineTo(n / 2 + Math.cos(a) * q1, n + Math.sin(a) * q1); c.stroke(); } c.globalAlpha = 1; }, [1 / 13, 1 / 13]);
// a pineapple's rind: its eyes in a diamond lattice, each a dark pit with a gold rim
const pineRind = () => tex('piner', 256, (c, n) => { c.fillStyle = '#7a5822'; c.fillRect(0, 0, n, n); const s = n / 6;
  for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const x = i * s + (j % 2 ? s / 2 : 0), y = j * s * 0.62; c.fillStyle = '#b88a35'; c.beginPath(); c.moveTo(x, y - s * 0.32); c.lineTo(x + s * 0.48, y); c.lineTo(x, y + s * 0.32); c.lineTo(x - s * 0.48, y); c.closePath(); c.fill();
    c.fillStyle = '#4a3410'; c.beginPath(); c.ellipse(x, y, s * 0.14, s * 0.1, 0, 0, 7); c.fill(); c.fillStyle = '#2a1c08'; c.beginPath(); c.arc(x, y, s * 0.05, 0, 7); c.fill(); } });
// celery: its ribs down its length, darker in their grooves
const celeryTex = (base) => tex(`cel${base}`, 256, (c, n, rnd) => { c.fillStyle = base; c.fillRect(0, 0, n, n); for (let i = 0; i < 16; i++) { const x = (i / 16) * n; c.fillStyle = shade(base, 0.78); c.fillRect(x, 0, 2 + rnd() * 2, n); c.fillStyle = mix(base, '#f4ffe0', 0.3); c.fillRect(x + 6, 0, 3, n); } }, [0.35, 0.06]);
// a leaf: its green, a pale midrib and veins off it (for a shape drawn in the unit square, its stalk at the bottom middle)
const leafTex = (base) => tex(`leaf${base}`, 256, (c, n) => { c.fillStyle = base; c.fillRect(0, 0, n, n); c.strokeStyle = mix(base, '#e8ffd0', 0.45); c.lineWidth = 4; c.beginPath(); c.moveTo(n / 2, n); c.lineTo(n / 2, 10); c.stroke(); c.lineWidth = 2;
  for (let i = 1; i < 7; i++) { const y = n - i * 34; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(n / 2, y); c.quadraticCurveTo(n / 2 + sx * 30, y - 14, n / 2 + sx * 90, y - 40); c.stroke(); } } });
// (the materials: a glossy skin, cut flesh (wet), a matte one)
const glossy = (map, o = {}) => new T.MeshPhysicalMaterial({ map, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, ...o });
const wet = (map, o = {}) => new T.MeshPhysicalMaterial({ map, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.3, sheen: 0.25, sheenColor: new T.Color(0xffffff), ...o });

// ---------- the bits: a cherry, an olive, a cherry tomato, a cocktail onion, a piece of cucumber ----------
// Each upright (+y up), its middle at its origin; userData.r: about how round it is (for a heap), .len: how long it is
// along +y (for a skewer).
export function bit(kind, L, i = 0) {
  T = three(); const g = new T.Group();
  if (kind === 'cherry') { const r = 1.7, s = new T.SphereGeometry(r, 36, 26); s.scale(1, 0.92, 1); g.add(new T.Mesh(s, glossy(skinTex('#8c0a1c', 0.3), { roughness: 0.16 })));
    const stem = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, r * 0.8, 0), new T.Vector3(0.3, r + 1.4, 0.1), new T.Vector3(1.2, r + 3, 0.4)]), 16, 0.13, 8); g.add(new T.Mesh(stem, new T.MeshStandardMaterial({ color: '#5b3a1c', roughness: 0.7 })));
    Object.assign(g.userData, { r: r * 0.95, len: 2 * r }); }
  if (kind === 'tomato') { const r = 1.9, s = new T.SphereGeometry(r, 36, 26); s.scale(1, 0.86, 1); g.add(new T.Mesh(s, glossy(skinTex('#d4291a', 0.2), { roughness: 0.2 })));
    const leafM = new T.MeshStandardMaterial({ color: '#3f7a2a', roughness: 0.6, side: T.DoubleSide }); for (let k = 0; k < 5; k++) { const l = new T.SphereGeometry(0.9, 10, 6); l.scale(1, 0.12, 0.34); l.translate(0.8, 0, 0); const m = new T.Mesh(l, leafM); m.position.y = r * 0.84; m.rotation.set(0, (k / 5) * Math.PI * 2 + i, -0.35); g.add(m); }
    const nub = new T.CylinderGeometry(0.14, 0.18, 0.7, 8); nub.translate(0, r * 0.86 + 0.35, 0); g.add(new T.Mesh(nub, leafM)); Object.assign(g.userData, { r: r * 0.92, len: 2 * r * 0.86 }); }
  if (kind === 'onion') { const r = 1.35, P = [[0, -r * 1.02], [r * 0.5, -r * 0.92], [r * 0.9, -r * 0.45], [r, 0.05], [r * 0.85, r * 0.55], [r * 0.45, r * 1.0], [r * 0.12, r * 1.32], [0, r * 1.42]];
    const s = new T.LatheGeometry(new T.SplineCurve(P.map(([x, y]) => new T.Vector2(x, y))).getPoints(28), 36); s.computeVertexNormals();
    g.add(new T.Mesh(s, new T.MeshPhysicalMaterial({ map: onionTex(), roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new T.Color('#ffffff'), transmission: 0.15, thickness: 1 }))); Object.assign(g.userData, { r: r * 1.05, len: r * 2.4 }); }
  if (kind === 'olive') { const s = new T.SphereGeometry(1.5, 30, 22); s.scale(1, 1.3, 1); g.add(new T.Mesh(s, glossy(skinTex('#6f8f2e', 0.2), { roughness: 0.3 })));
    const pim = new T.SphereGeometry(0.62, 14, 10); pim.scale(1, 0.6, 1); pim.translate(0, 1.82, 0); g.add(new T.Mesh(pim, wet(skinTex('#d8341f', 0)))); Object.assign(g.userData, { r: 1.6, len: 3.9 }); }
  if (kind === 'cucumber') { const r = 2.2, s = new T.CylinderGeometry(r, r, 0.9, 40); g.add(new T.Mesh(s, [wet(cucRind()), wet(cucFace('#cfeaa2')), wet(cucFace('#cfeaa2'))])); g.rotation.set(0.18 * Math.sin(i * 2.1), i * 1.3, 0.14 * Math.cos(i * 1.7)); Object.assign(g.userData, { r: r * 0.8, len: 0.9 }); }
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
  const slice = (face, rind, rad = 4.6) => { const m = new T.Mesh(new T.CylinderGeometry(rad, rad, 0.8, 48), [wet(rind), wet(face), wet(face)]); m.rotation.set(Math.PI / 2, 0.5, 0.5); return at(m, R - 0.5, y - 1.2, 0); };
  if (FRUIT[L.garnish]) { const flesh = L.garnishColor, rindC = mix(flesh, FRUIT[L.garnish][1], 0.5); g.add(slice(fruitFace(flesh, shade(rindC, 0.85)), skinTex(shade(rindC, 0.85), 0.8))); }
  if (L.garnish === 'cucumber') g.add(slice(cucFace(L.garnishColor), cucRind(), 4.2));
  if (L.garnish === 'pineapple') g.add(pineapple(L.garnishColor, R, y));
  if (L.garnish === 'mint') for (let i = 0; i < 6; i++) { const leaf = new T.SphereGeometry(2, 16, 10); leaf.scale(1, 0.25, 0.55); const m = at(body(leaf, 'velvet', i % 2 ? L.garnishColor : mix(L.garnishColor, '#ffffff', 0.2)), R * 0.35 + Math.cos(i * 1.7) * 2, y - 1.5 - (i % 3) * 1.2, Math.sin(i * 1.7) * 2); m.rotation.set(i, i * 0.7, 0.6 + i * 0.3); g.add(m); }
  if (L.garnish === 'celery') g.add(celery(L.garnishColor, [-R * 0.25, Math.min(V.floor - 2, dip + 6), -1.5], [-R - 2.5, y - 13, 0.5]));
  if (L.pick) g.add(skewer(L, R, y, dip, straw));
  return g;
}
const FRUIT = { lemon: ['#ffe45c', '#f2c200'], lime: ['#a7e26a', '#3c9a2e'], orange: ['#ffad45', '#f07a12'] };
function fruitFace(flesh, rind) {
  return tex(`fruit${flesh}${rind}`, 128, (c) => { const m = 64; c.fillStyle = rind; c.beginPath(); c.arc(m, m, 63, 0, 7); c.fill(); c.fillStyle = '#fbf6e4'; c.beginPath(); c.arc(m, m, 56, 0, 7); c.fill();
    for (let i = 0; i < 10; i++) { const a0 = (i / 10) * Math.PI * 2 + 0.05, a1 = ((i + 1) / 10) * Math.PI * 2 - 0.05; c.fillStyle = flesh; c.beginPath(); c.moveTo(m + Math.cos((a0 + a1) / 2) * 6, m + Math.sin((a0 + a1) / 2) * 6); c.arc(m, m, 52, a0, a1); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 14 + (i * 7) % 34; c.fillRect(m + Math.cos(a) * q, m + Math.sin(a) * q, 2, 4); } });
}
// a wedge of pineapple notched onto the rim: its point (the core) down inside the glass, its rind up and out, a leaf
// of its crown left on it
function pineapple(flesh, R, y) {
  const Rw = 6.6, half = 0.42, sh = new T.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, Rw, Math.PI / 2 - half, Math.PI / 2 + half, false); sh.lineTo(0, 0);
  const w = new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2, curveSegments: 28 }); w.translate(0, 0, -1.5);
  const g = new T.Group(); g.add(new T.Mesh(w, wet(pineFlesh(flesh), { clearcoat: 0.6, sheen: 0 })));
  const rind = new T.CylinderGeometry(Rw + 0.24, Rw + 0.24, 3.35, 28, 1, true, Math.PI - half, 2 * half); rind.rotateX(Math.PI / 2); g.add(new T.Mesh(rind, new T.MeshStandardMaterial({ map: pineRind(), roughness: 0.75, side: T.DoubleSide })));
  for (const [a, k] of [[-0.25, 1], [0.1, 0.8]]) { const l = new T.ConeGeometry(0.45, 5.5 * k, 6); l.scale(1, 1, 0.25); l.translate(0, 2.75 * k, 0); const m = new T.Mesh(l, new T.MeshStandardMaterial({ color: '#4f8a3a', roughness: 0.55 })); m.position.set(Math.sin(a) * Rw, Math.cos(a) * Rw, 0); m.rotation.z = -a - 0.3; g.add(m); }
  g.rotation.set(0, -0.75, -0.6); return at(g, R - 1.6, y + 2.4, 0.6); // (turned a little, its rind showing as well as its face)
}
// a stalk of celery stood in the drink, leaning on the rim: its ribbed U of a stalk, and its leaves left on at the top
function celery(color, foot, top) {
  const len = Math.hypot(top[0] - foot[0], top[1] - foot[1], (top[2] || 0) - (foot[2] || 0)), sh = new T.Shape();
  sh.absellipse(0, 0, 1.5, 1.05, Math.PI + 0.2, 2 * Math.PI - 0.2, false); sh.absellipse(0, -0.25, 0.95, 0.55, -0.35, -Math.PI + 0.35, true); sh.closePath();
  const st = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 18 }); st.rotateX(-Math.PI / 2);
  const g = new T.Group(); g.add(new T.Mesh(st, wet(celeryTex(color), { clearcoat: 0.35, roughness: 0.45 })));
  const leaf = new T.Shape(); leaf.moveTo(0.5, 0); leaf.quadraticCurveTo(0.2, 0.25, 0.05, 0.55); leaf.quadraticCurveTo(0.2, 0.62, 0.3, 0.6); leaf.quadraticCurveTo(0.25, 0.85, 0.5, 1); leaf.quadraticCurveTo(0.75, 0.85, 0.7, 0.6);
  leaf.quadraticCurveTo(0.8, 0.62, 0.95, 0.55); leaf.quadraticCurveTo(0.8, 0.25, 0.5, 0); const lg = new T.ShapeGeometry(leaf, 10); lg.translate(-0.5, 0, 0);
  const leafM = new T.MeshPhysicalMaterial({ map: leafTex(mix(color, '#2f7d22', 0.55)), roughness: 0.5, sheen: 0.3, side: T.DoubleSide }), stemM = new T.MeshStandardMaterial({ color: mix(color, '#ffffff', 0.15), roughness: 0.5 });
  for (let k = 0; k < 4; k++) { const a = -0.9 + k * 0.6, s = new T.Group(), sl = 2.6 + (k % 2) * 1.2, stem = new T.CylinderGeometry(0.12, 0.16, sl, 6); stem.translate(0, sl / 2, 0); s.add(new T.Mesh(stem, stemM));
    for (let j = 0; j < 3; j++) { const m = new T.Mesh(lg, leafM); m.scale.setScalar(3.1 - j * 0.5); m.position.y = sl - 0.2 - j * 0.9; m.rotation.set(0.35 * (j - 1), j * 2.1 + k, (j - 1) * 0.6); s.add(m); }
    s.position.set(0, len, 0); s.rotation.set(0.25 * Math.sin(k * 1.9), k * 1.4, a); g.add(s); }
  return pointTo(g, foot, top);
}
// what is skewered, on what: a cocktail pick, a plastic sword (in its colour), a paper umbrella's pick, or the straw.
// The bits go on it from the top, one after another, their middles on its line.
function skewer(L, R, y, dip, straw) {
  const g = new T.Group(), bits = L.skewer.filter(Boolean).map((k, i) => bit(k, L, i)), wood = new T.MeshPhysicalMaterial({ color: '#e3cf9f', roughness: 0.6, sheen: 0.3 });
  const plastic = new T.MeshPhysicalMaterial({ color: L.pickColor, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
  let from, to, start = 2;
  if (L.pick === 'straw' && straw) { const s = Math.sin(straw.ang), c = Math.cos(straw.ang), top = [straw.cx + (s * straw.len) / 2, straw.cy - (c * straw.len) / 2, straw.z];
    from = top; to = [straw.cx, straw.cy, straw.z]; const used = bits.reduce((a, b) => a + b.userData.len + 0.2, 0); start = Math.max(1.5, (y - 1 - top[1]) / c - used); }
  else { from = [R * 0.85, y - 11, 1.4]; to = [R * 0.05, dip, 0];
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), shaft = new T.Group();
    if (L.pick === 'pick') { const p = new T.CylinderGeometry(0.2, 0.14, len, 10); p.translate(0, len / 2, 0); shaft.add(new T.Mesh(p, wood)); const knot = new T.SphereGeometry(0.55, 14, 10); shaft.add(new T.Mesh(knot, wood)); start = 1.6; }
    if (L.pick === 'sword') { const hilt = new T.CylinderGeometry(0.42, 0.42, 3.2, 12); hilt.translate(0, 1.6, 0); const pom = new T.SphereGeometry(0.62, 14, 10), guard = new T.BoxGeometry(3.2, 0.5, 0.7); guard.translate(0, 3.45, 0);
      const bl = new T.Shape(); bl.moveTo(-0.42, 0); bl.lineTo(0.42, 0); bl.lineTo(0.28, len - 5.2); bl.lineTo(0, len - 3.7); bl.lineTo(-0.28, len - 5.2); bl.closePath(); const blade = new T.ExtrudeGeometry(bl, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); blade.translate(0, 3.7, -0.11);
      for (const geo of [hilt, pom, guard, blade]) shaft.add(new T.Mesh(geo, plastic)); start = 5.2; }
    if (L.pick === 'umbrella') { const u = new T.Group(), cone = new T.ConeGeometry(7.2, 3, 24, 1, true); cone.translate(0, -1.5, 0); cone.rotateX(Math.PI); /* (its point at the pick's top, open below it) */ const paper = body(cone, 'paper', L.pickColor); paper.traverse((m) => { if (m.material) m.material.side = T.DoubleSide; }); u.add(paper);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rib = new T.CylinderGeometry(0.12, 0.12, 7.4, 5); rib.translate(0, 3.7, 0); const m = new T.Mesh(rib, wood); m.rotation.set(0, -a, -(Math.PI / 2 - 0.38)); m.position.y = -0.2; u.add(m); }
      const p = new T.CylinderGeometry(0.24, 0.24, len, 10); p.translate(0, len / 2, 0); u.add(new T.Mesh(p, wood), new T.Mesh(new T.SphereGeometry(0.45, 10, 8), wood)); shaft.add(u); start = 6.5; }
    g.add(pointTo(shaft, from, to)); }
  // (the bits, threaded on from the top)
  const line = new T.Group(); let d = start; for (const b of bits) { const h2 = b.userData.len / 2; d += h2; b.position.y = d; b.rotation.x = Math.PI; line.add(b); d += h2 + 0.2; }
  g.add(pointTo(line, from, to)); return g;
}
