// A drink as a body: its vessel turned on a lathe (a rounded lip, a thick glass base, a ceramic foot with its hollow
// underneath), what is in it, what is on it and in it, and how it lives: fizz rising, ice bobbing, the surface keeping
// level as the glass is turned and sloshing when it moves, a hot drink's steam rising and lingering where it rose
// when the cup moves on, every colour flowing through a chromatic drink with sparks drifting in it.
// Its look (content/finishes.js drinkLook) is made in Build mode's Gear maker. Units are the px of a drink's drawing
// (y down, 34 × 46), scaled into the room by UNIT; the model has no pose. → see drinkModel.
import { three, body, vesselBody, marked, heightNormals } from './dice3d.js';
import { garnish, bit, spiceGrains, marshmallows } from './garnish3d.js';
import { toy } from './toys3d.js';

let T = null;
const W = 34, H = 46, CY = H / 2, UNIT = 1 / 18;
// A drink is looked at from a little above (so what is on it and in it shows: latte art in a cup, the drink's top),
// the glass upright and the drink lying flat in it: the room's up is the glass's up when it is seen from there.
export const VIEW_FROM = 28;
// each: the outside from the foot to the lip (y down) · floor: where the hollow ends · wall: how thick it is ·
// handle: 'mug' or 'cup' · saucer: the saucer's profile (center underneath, out, round its rim, and back across its top)
const VESSELS = {
  tumbler: { out: [[0, 44], [9.4, 44], [10.1, 43.3], [10.5, 42], [12.6, 9]], floor: 39.6, wall: 1.05 },
  tall: { out: [[0, 44], [7.4, 44], [8.1, 43.3], [8.4, 42], [8.8, 28], [11.4, 5]], floor: 40, wall: 1 },
  mug: { out: [[0, 42.9], [8.6, 42.9], [9.2, 43.8], [10.4, 44], [11.2, 43], [11.4, 30], [11.2, 15]], floor: 40.8, wall: 1.5, handle: 'mug', headroom: 1.6 },
  cup: { out: [[0, 41.2], [3.7, 41.2], [4.2, 41.9], [5.5, 41.9], [6.7, 40.7], [11.6, 33.3], [13.6, 25.9]], floor: 39.6, wall: 1.15, handle: 'cup', headroom: 1.3,
    saucer: [[0, 42.8], [6.1, 42.8], [6.5, 43.6], [7.6, 43.7], [14.6, 42.7], [16.4, 41.1], [16.6, 40.4], [16.1, 40.1], [15.3, 40.4], [9.2, 41.5], [7.4, 41.95], [0, 41.95]] },
  goblet: { out: [[0, 44], [7.8, 44], [8.4, 43.2], [1.8, 41.6], [1.4, 31.5], [5.4, 27.6], [10.8, 19], [10.2, 6.5]], floor: 28.6, wall: 0.85 },
  coupe: { out: [[0, 44], [8.4, 44], [9, 43.2], [1.6, 41.6], [1.3, 26.5], [4.4, 23.4], [14.6, 13], [15.4, 10.6]], floor: 24.6, wall: 0.85 },
  martini: { out: [[0, 44], [8.4, 44], [9, 43.2], [1.6, 41.6], [1.2, 25], [2.4, 23.6], [16, 8]], floor: 23.2, wall: 0.85 },
  shot: { out: [[0, 44], [6.6, 44], [7.1, 43.3], [7.4, 40], [8.6, 21]], floor: 38.6, wall: 1.15 },
};
// a polyline with its corners eased (cut again each time), ends kept
const eased = (pts, times = 3) => { let P = pts; for (let k = 0; k < times; k++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1]; Q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; };
// (its grain laid on by size, not stretched over it: around it as many tiles as fit its widest girth, a whole number so
// they meet, and down it by the length of its profile, one UV for every GRAIN_PX of it)
const GRAIN_PX = 4.5;
const spun = (pts, around = 96) => { const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), -(y - CY))), around); g.computeVertexNormals();
  const n = pts.length, s = [0]; for (let j = 1; j < n; j++) s.push(s[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  const U = Math.max(1, Math.round((2 * Math.PI * Math.max(...pts.map(([r]) => r))) / GRAIN_PX)), UV = g.attributes.uv;
  for (let i = 0; i <= around; i++) for (let j = 0; j < n; j++) UV.setXY(i * n + j, (i / around) * U, s[j] / GRAIN_PX); return g; };
const at = (m, x, y, z = 0) => { m.position.set(x, -(y - CY), z); return m; };
const radiusAt = (out) => (y) => { for (let i = 0; i + 1 < out.length; i++) { const [r0, y0] = out[i], [r1, y1] = out[i + 1]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return out[out.length - 1][0]; };
// the vessel as one turned body: the outside up to the lip, rounded over the lip, and down the inside to its floor; and
// the drink filling it to its level, its top a shallow meniscus
function turned(V, fill) {
  const out = eased(V.out), lip = out[out.length - 1], rOut = radiusAt(out), bowl = out.filter(([, y]) => y < V.floor - 0.4);
  const half = V.wall / 2, roll = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [lip[0] - half + Math.cos(a) * half, lip[1] - Math.sin(a) * half * 0.9]; });
  const inner = [...bowl.map(([r, y]) => [Math.max(0.2, r - V.wall), y]).reverse(), [0, V.floor]];
  const vessel = spun([...out, ...roll.slice(1), ...inner.slice(1)]);
  // (full is near the top: a hot drink in a cup or a mug to just under its lip, a glass with room for what is on it)
  const rIn = (y) => rOut(y) - V.wall, level = V.floor - Math.max(0, Math.min(1, fill)) * (V.floor - lip[1] - (V.headroom ?? 3.2));
  const side = bowl.filter(([, y]) => y > level).map(([r, y]) => [Math.max(0.1, r - V.wall - 0.12), y]).sort((a, b) => b[1] - a[1]);
  const drink = fill > 0.01 ? spun([[0, V.floor - 0.12], ...side, [rIn(level) - 0.12, level], [rIn(level) * 0.82, level + 0.18], [rIn(level) * 0.4, level + 0.28], [0, level + 0.3]]) : null;
  return { vessel, outside: spun(out), drink, level, rIn, rOut, lip };
}
// a box with its edges and corners rounded (an ice cube)
function roundedBox(s, r, seg = 4) {
  const g = new T.BoxGeometry(s, s, s, seg * 2, seg * 2, seg * 2), P = g.attributes.position, h = s / 2 - r, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); c.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); v.sub(c).normalize().multiplyScalar(r).add(c); P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// a curve as a tube (a handle, a pick)
const tube = (pts, rad, seg = 64) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new T.Vector3(x, -(y - CY), z)), false, 'centripetal'), seg, rad, 14, false);
// frost: rime in crystals and patches over a glass's outside, thicker toward its foot (as an alpha map, lathe uv: v up it)
let FROST = null;
function frostTex() {
  if (FROST) return FROST; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, N, N);
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) { const x = rnd() * N, y = rnd() * N, low = 1 - y / N, a = 0.06 + 0.5 * low * low * rnd(), r = 0.6 + rnd() * 2.6; c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillRect(x - r * 1.6, y - 0.3, r * 3.2, 0.6); }
  const g = c.createLinearGradient(0, N, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.7, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
  FROST = new T.CanvasTexture(cv); FROST.wrapS = T.RepeatWrapping; FROST.repeat.set(3, 1); return FROST;
}
// condensation: beads of water on the glass's outside below the drink's level, each a flattened clear drop lying on the
// wall; every few seconds one swells, runs down the glass and goes, and another forms
function beads(L, V, B, live, level) {
  const n = Math.round(30 + L.condense * 110), g = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: '#eef8ff', transparent: true, opacity: 0.42, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.6, specularIntensity: 1, depthWrite: false }), n), d = new T.Object3D();
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), top = level + 1, foot = V.floor - 0.6;
  const fresh = (b) => Object.assign(b, { a: rnd() * Math.PI * 2, y: top + rnd() * (foot - top), s: 0.25 + rnd() * rnd() * 0.75, run: 0 });
  const list = Array.from({ length: n }, () => fresh({})), out = (b) => B.rOut(b.y);
  const draw = () => { list.forEach((b, i) => { const r = out(b) + b.s * 0.25, x = Math.cos(b.a) * r, z = Math.sin(b.a) * r; d.position.set(x, -(b.y - CY), z); d.lookAt(x * 2, -(b.y - CY), z * 2);
    d.scale.set(b.s * (b.run ? 0.8 : 1), b.s * (b.run ? 1.7 : 1), b.s * 0.42); d.updateMatrix(); g.setMatrixAt(i, d.matrix); }); g.instanceMatrix.needsUpdate = true; };
  draw(); g.frustumCulled = false;
  live.bob.push((S, dt) => { S.drip = (S.drip ?? 1.5) - dt; if (S.drip <= 0) { S.drip = 2.5 + Math.random() * 4; const b = list[Math.floor(Math.random() * n)]; b.run = 1; b.s = Math.max(b.s, 0.7); }
    let moved = false; for (const b of list) if (b.run) { b.y += dt * (3 + b.run * 5); b.run += dt; moved = true; if (b.y > foot + 1) fresh(b); }
    if (moved) draw(); });
  return g;
}
// a wisp: a tall soft plume, round at its root and drawn up to a point, in its colour (steam: pale and soft all
// through; flame: white hot at its root, its colour along it, its tip dark and gone)
const WISPS = new Map();
// a glow's bloom: soft light spilling out past the glass, brightest just round it, gone further out (drawn added to
// what is behind it; faint over the drink itself, which its own light already fills)
let BLOOM = null;
// (how light a colour is: a light one glows with less added, or it would only go white)
// (the colour of its light: the drink's, deepened and as rich as it goes, so light added up builds the colour rather than white)
const glowTone = (c) => { const k = new T.Color(c), hsl = {}; k.getHSL(hsl); return k.setHSL(hsl.h, Math.min(1, hsl.s * 1.3 + 0.2), Math.min(0.5, hsl.l * 0.75)); };
const lumOf = (c) => { const k = new T.Color(c); return 0.3 * k.r + 0.59 * k.g + 0.11 * k.b; };
function bloomTex() {
  if (BLOOM) return BLOOM; const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(0.38, 'rgba(255,255,255,.12)'); g.addColorStop(0.52, 'rgba(255,255,255,.34)'); g.addColorStop(0.75, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  BLOOM = new T.CanvasTexture(cv); BLOOM.colorSpace = T.SRGBColorSpace; return BLOOM;
}
function wispTex(flame, color) {
  const key = `${flame}|${color}`; if (WISPS.has(key)) return WISPS.get(key);
  const w = 64, h = 160, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), col = new T.Color(color), rgb = (k, a) => `rgba(${Math.round(255 * Math.min(1, col.r + k))},${Math.round(255 * Math.min(1, col.g + k))},${Math.round(255 * Math.min(1, col.b + k))},${a})`;
  const shape = () => { c.beginPath(); c.moveTo(w / 2, 2); c.bezierCurveTo(w * 0.62, h * 0.3, w * 0.98, h * 0.62, w * 0.86, h * 0.84); c.bezierCurveTo(w * 0.74, h * 0.99, w * 0.26, h * 0.99, w * 0.14, h * 0.84); c.bezierCurveTo(w * 0.02, h * 0.62, w * 0.38, h * 0.3, w / 2, 2); c.closePath(); };
  c.filter = 'blur(5px)'; const g = c.createLinearGradient(0, h, 0, 0);
  if (flame) { g.addColorStop(0, 'rgba(255,255,245,.95)'); g.addColorStop(0.22, rgb(0.35, 0.95)); g.addColorStop(0.6, rgb(0, 0.75)); g.addColorStop(1, rgb(-0.3, 0)); }
  else { g.addColorStop(0, rgb(0.2, 0.15)); g.addColorStop(0.3, rgb(0.2, 0.7)); g.addColorStop(0.75, rgb(0.2, 0.35)); g.addColorStop(1, rgb(0.2, 0)); }
  c.fillStyle = g; shape(); c.fill();
  // (a hotter heart, low down, in a flame)
  if (flame) { const r = c.createRadialGradient(w / 2, h * 0.84, 1, w / 2, h * 0.8, w * 0.32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; WISPS.set(key, t); return t;
}
const flip = () => new T.Matrix4().makeScale(1, -1, 1);
// the turn a picture is drawn at (a DOMMatrix, as renderGroup takes it), as the model's own matrix
const turnOf = (m) => flip().multiply(new T.Matrix4().fromArray((m || new DOMMatrix()).toFloat64Array())).multiply(flip());

// → { root, pose(), w, h, unit, box, over, rest, state(), frame(state, dt, turn) }: frame lays the drink's life (its slosh,
// its fizz, its steam: in `state`, one for each place it is shown) over the model before a picture of it is drawn
// A smooth head takes the top of what is poured: the drink stands lower by its thickness, the head on it up to where
// the drink would have come (and never over the lip). → { th, fill } (the drink's own fill under it), or null.
function smoothHead(V, fill, L) {
  if (!L.foam || L.foamStyle !== 'smooth' || fill <= 0.01) return null; const B = turned(V, fill), room = V.floor - B.lip[1];
  const th = Math.min(0.7 + L.foam * 9, room * 0.6, Math.max(0.5, B.level - B.lip[1] + room * fill * 0.9));
  return { th, fill: Math.max(0.04, fill - th / room) };
}
export function drinkModel(L, fill) {
  T = three(); const root = new T.Group(), all = new T.Group(); all.scale.setScalar(UNIT); root.add(all);
  const V = VESSELS[L.vessel] || VESSELS.tumbler, head = smoothHead(V, fill, L), B = turned(V, head ? head.fill : fill), full = !!B.drink, lipR = B.lip[0], lipY = B.lip[1], level = B.level;
  const clear = (full && (L.liquid.mat === 'liquid' || ((L.liquid.mat === 'cream' || L.liquid.mat === 'syrup') && (L.liquid.alpha ?? 1) < 1))) || filmy(L); // (seen into: the glass a clear film round it; and any glass with its drink's film on the inside of it, the film seen through it, front and back)
  const brim = -(lipY + 1 - CY); // (the highest a tilted drink's surface goes: under the lip)
  const live = { bob: [], top: [] }; let flow = null, bubbles = null, sparks = null, surface = null, glow = null;
  // ---- what is in it (seen through the vessel) ----
  // (how high what is on the drink stands over its surface at a place on it: its head of foam, whipped cream; a
  // flame burns from the top of it, and marshmallows float on it)
  let crown = () => 0.15;
  if (full) {
    // a creamy or glossy drink with less of its colour is a fog of it in the glass (see creamy), only its shine on the
    // surface: you see into it as far as its colour lets you (all of it: not at all; none: clear through)
    const a = L.liquid.alpha ?? 1, thick = (L.liquid.mat === 'cream' || L.liquid.mat === 'syrup') && a < 1;
    const drink = body(B.drink, L.liquid.mat, a < 1 && !thick ? L.liquid.color + Math.round(a * 255).toString(16).padStart(2, '0') : L.liquid.color); all.add(drink); // (less of its colour: more clear)
    // cream in it (a milk tea): the drink becomes a milky fog in its glass: you see into it a little way (less the more
    // cream), what is in it fading into the cream the deeper it lies, the far side of it gone
    const milky = L.liquid.milk > 0 && L.liquid.mat === 'liquid';
    const fog = milky ? creamy(V, B, level, all, { tone: new T.Color(L.liquid.color).lerp(new T.Color(L.liquid.milkColor), 0.3 + 0.35 * L.liquid.milk), density: 3 / (2.5 + 32 * (1 - L.liquid.milk) ** 1.5) })
      : thick ? creamy(V, B, level, all, { tone: new T.Color(L.liquid.color), density: 0.75 * a ** 1.6 }) : null;
    if (milky) drink.traverse((m) => { if (m.isMesh) m.visible = false; });
    if (thick) drink.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); Object.assign(m.material, { transmission: 0, transparent: true, opacity: 0.1 + 0.3 * a, depthWrite: false }); } });
    if (fog) all.add(fog.wall);
    // a glowing drink: lit from within, brightest where there is most of it (its middle), its surface aglow
    if (L.glow) { glow = creamy(V, B, level, all, { tone: glowTone(L.liquid.color), density: 0.06 * (1.15 - lumOf(L.liquid.color)), glow: true }); all.add(glow.wall);
      drink.traverse((m) => { if (m.isMesh && m.material.emissive) { m.material = m.material.clone(); m.material.emissive.copy(glowTone(L.liquid.color)); m.material.emissiveIntensity = 1.1; } });
      // its light: lighting the glass and what is in it and on it from inside, and blooming past the glass round it
      const mid = (level + V.floor) / 2, R = B.rIn(mid), lamp = at(new T.PointLight(glow.tone, 3.4 * (1.2 - lumOf(L.liquid.color)), 0, 1.5), 0, mid); all.add(lamp); glow.lamp = lamp;
      const halo = at(new T.Sprite(new T.SpriteMaterial({ map: bloomTex(), color: glow.tone, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, depthTest: false })), 0, mid);
      halo.scale.set(R * 4.2, (V.floor - level) * 1.5 + R * 2.4, 1); halo.renderOrder = 20; all.add(halo); glow.halo = halo; }
    drink.traverse((m) => { if (m.material?.userData?.chromatic) flow = m.material; });
    // two colours, one over the other (a black and tan): the bottom colour rising into the top, as sharp as its blend says
    if (L.liquid.bottom) { const top = new T.Color(L.liquid.color), bot = new T.Color(L.liquid.bottom), P = B.drink.attributes.position, col = new Float32Array(P.count * 3), y0 = -(V.floor - CY), y1 = -(level - CY), soft = 0.08 + L.liquid.blend * 0.9;
      for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - y0) / Math.max(0.1, y1 - y0), k = T.MathUtils.smoothstep(t, 0.5 - soft / 2, 0.5 + soft / 2), c = bot.clone().lerp(top, k); col.set([c.r, c.g, c.b], i * 3); }
      B.drink.setAttribute('color', new T.BufferAttribute(col, 3));
      drink.traverse((m) => { if (!m.material) return; m.material = m.material.clone(); m.material.vertexColors = true; m.material.color.set(0xffffff); m.material.attenuationColor?.set(0xffffff); }); }
    // the drink as made, kept so a tilt can be laid over it: its top (cap) rides the tilted surface, and its sides
    // never stand above it (tilted, the drink is lower on one side of the glass, not painted up its wall)
    const P = B.drink.attributes.position, top = -(level + 0.32 - CY), cap = Uint8Array.from({ length: P.count }, (_, i) => (P.getY(i) >= top ? 1 : 0));
    surface = { P, cap, base: P.array.slice(), at: -(level - CY) };
    const r = B.rIn(level) - 0.4;
    if (L.liquid.top) { const g = new T.CylinderGeometry(r, B.rIn(level + 4) - 0.4, 4, 64); const m = at(body(g, 'cream', L.liquid.top), 0, level + 2.1); all.add(m); live.top.push(m); }
    // a head of foam: a low dome, its bubbles sitting in its surface, all of it one piece that rides the drink
    // or a smooth head: one even layer of fine foam across the glass, from a beer's thin head (a little foam) to a
    // cappuccino's thick one (a lot), its top just domed, in its own colour (latte art and sprinkles on its top)
    if (head) { const th = head.th, base = level, dome = 0.3 + th * 0.08, rb = B.rIn(base) - 0.4, rt = B.rIn(base - th) - 0.4;
      const prof = [[0, th + dome], [rt * 0.55, th + dome * 0.8], [rt * 0.9, th + dome * 0.3], [rt, th], [rb, 0.2], [rb * 0.98, 0], [0, 0]];
      const g = new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), 72), top0 = at(new T.Group(), 0, base + 0.2); top0.add(body(g, 'foam', L.foamColor));
      const top = new T.Group(); top.position.y = th; if (L.art) top.add(foamArt(L, rt, dome)); if (L.sprinkles) top.add(sprinkled(L, rt, dome)); top0.add(top);
      crown = (x, z) => th + 0.25 + dome * Math.max(0, 1 - (x * x + z * z) / (rt * rt)); all.add(top0); live.top.push(top0); }
    else if (L.foam) { const hgt = r * (0.25 + L.foam * 0.45), g = new T.SphereGeometry(r, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, hgt / r, 1); const head = at(new T.Group(), 0, level + 0.2); head.add(body(g, 'cream', L.foamColor));
      for (let i = 0; i < 11; i++) { const a = i * 2.4, q = r * (0.15 + 0.6 * ((i * 37) % 10) / 10), rad = 0.9 + (i % 3) * 0.45, b = body(new T.SphereGeometry(rad, 14, 10), 'cream', '#ffffff'); b.position.set(Math.cos(a) * q, hgt * Math.sqrt(Math.max(0, 1 - (q / r) ** 2)) - rad * 0.45, Math.sin(a) * q); head.add(b); }
      // drawn in the foam (latte art), sprinkled on it, and whipped cream piped on top
      if (L.art) head.add(foamArt(L, r, hgt)); if (L.sprinkles) head.add(sprinkled(L, r, hgt));
      crown = (x, z) => 0.2 + hgt * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r))); all.add(head); live.top.push(head); }
    if (L.whip) { const base = L.foam ? r * (0.25 + L.foam * 0.45) * 0.75 : 0, w = whipped(L, r, base), under = crown; at(w, 0, level + 0.1); all.add(w); live.top.push(w);
      crown = (x, z) => Math.max(under(x, z), base + r * 1.05 * Math.max(0, 1 - (Math.hypot(x, z) / (r * 0.72)) ** 1.25) + r * 0.2); }
    // marshmallows floating on it (on its foam, if it has a head): untoasted, browned or burnt
    if (L.marsh) { const m = marshmallows(L, r, crown); at(m, 0, level); all.add(m); live.top.push(m); }
    // boba: pearls in the bottom of it, drifting there and rolling to the low side as it tips
    if (L.boba) { const bb = boba(L, V, B, live, level); if (bb) all.add(bb); }
    // ice: rounded cubes, clear and crazed (seen through, the drink round them), floating: each pushed up against the
    // surface and out by the ones beside it, so more ice fills the drink from the top down (see heap)
    const iceTint = L.iceColor || '#' + new T.Color(L.liquid.mat === 'liquid' ? L.liquid.color : '#bfe6ff').lerp(new T.Color('#bfe6ff'), L.liquid.mat === 'liquid' ? 1 - (L.liquid.alpha ?? 1) : 0).lerp(new T.Color('#dff4ff'), 0.45).getHexString();
    // (what floats shares one heap: the ice and slices of cucumber dropped in; what sinks another: cherries, olives,
    // tomatoes, onions, settling with the boba's weight but in a heap of their own)
    const s = Math.min(5.4, r * 0.75), floats = [], sinks = [];
    for (let i = 0, n = fitting(L.ice, s * 0.6, V, B, level); i < n; i++) { const g = roundedBox(s, s * 0.22); g.rotateX(0.35 + i * 0.9); g.rotateY(0.6 * i + 0.3); floats.push({ m: body(g, 'ice', iceTint), r: s * 0.6 }); }
    for (const [k, n] of Object.entries(L.loose)) for (let i = 0; i < n; i++) { const b = bit(k, L, i, true); (k === 'cucumber' ? floats : sinks).push({ m: b, r: b.userData.r }); }
    for (const [list, up, key] of [[floats, true, 'ice'], [sinks, false, 'sunk']]) if (list.length) { for (const b of list) all.add(b.m);
      heap(list.map((b) => b.r), V, B, level, up, live, key, (P) => P.forEach((p, i) => at(list[i].m, p[0], p[1], p[2]))); }
    // spice: fine grains settled on the bottom, sliding to the low side as the glass leans
    if (L.spice > 0) all.add(spiceGrains(L, V, B, live));
    // a shot glass sunk in it, of another drink (its glass is seen by its lip: the drink in it shows through the one round it)
    if (L.inner && V.floor - lipY > 14) { const k = Math.min(0.5, (B.rIn(V.floor - 3) - 0.6) / 8.6), S = VESSELS.shot, I = turned(S, 0.85), g = new T.Group();
      const lipRing = new T.TorusGeometry(I.lip[0] - S.wall / 2, S.wall * 0.55, 10, 48); lipRing.rotateX(Math.PI / 2); g.add(body(I.drink, 'syrup', L.inner.color), at(body(lipRing, 'ice', '#e6f6ff'), 0, I.lip[1])); g.scale.setScalar(k); g.position.set(0, -(V.floor - CY) + (44 - CY) * k, 0); all.add(g); }
    // fizz: bubbles rising from the floor (each drawn where its state puts it)
    if (L.fizz) { bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: L.fizzColor, roughness: 0.05, metalness: 0.4, emissive: new T.Color(L.fizzColor).multiplyScalar(0.42) }), 34); bubbles.frustumCulled = false; all.add(bubbles); }
    // sparks of every colour, drifting round in it
    if (L.sparkle) { sparks = new T.InstancedMesh(new T.OctahedronGeometry(1.05), new T.MeshBasicMaterial({ color: 0xffffff }), 46); sparks.frustumCulled = false;
      for (let i = 0; i < 46; i++) sparks.setColorAt(i, new T.Color().setHSL((i * 0.137) % 1, 1, 0.68)); all.add(sparks); }
    // gems and coins dropped in: sunk, and going where gravity takes them as the glass tips
    if (L.gems || L.coins) all.add(dropped(L, V, B, live, clear));
    // a toy in it: a starfish on the floor, a diver in the middle, a duck on the surface
    if (L.toy) all.add(toy(L, V, B, live));
  }
  // ---- the vessel, and what is fixed to it ----
  // (a mark on its side, facing you: etched in the glass, or embossed, engraved or burnt into whatever it is made of)
  // (on the front of its outer wall, the middle of its height: what faces you and is as far out as the wall goes there)
  B.vessel.computeBoundingBox(); const bb = B.vessel.boundingBox, cupY = (bb.min.y + bb.max.y) / 2, markSize = (bb.max.x - bb.min.x) * 0.62, out = (x, y, z) => z > 0.35 * Math.hypot(x, z) && Math.hypot(x, z) > B.rIn(CY - y) + 0.1;
  all.add(marked(vesselBody(B.vessel, L.mat, L.color, clear, B.outside), L.mark, (x, y, z) => (out(x, y, z) ? [0.5 + x / markSize, 0.5 + (y - cupY) / markSize] : null)));
  // (a glowing drink lights its glass, if it is one you can see through: the light caught in the glass's walls, brightest where you look along them (its
  // edges, its lip) and beside the drink, fading up the glass above it)
  if (glow && ['glass', 'diamond', 'glimmering', 'swirling'].includes(L.mat)) { const G = { uTone: { value: glow.tone }, uK: { value: 0.75 * (1.2 - lumOf(L.liquid.mat === 'chromatic' ? '#c0c0c0' : L.liquid.color)) }, uLevel: { value: -(level - CY) }, uFloor: { value: -(V.floor - CY) } };
    const lit = new T.Mesh(B.vessel, new T.ShaderMaterial({ uniforms: G, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform vec3 uTone; uniform float uK; uniform float uLevel; uniform float uFloor; varying vec3 vN; varying vec3 vV; varying float vY;
        void main() { float along = 1.0 - abs(dot(normalize(vN), normalize(vV))), beside = vY < uLevel ? 1.0 : exp(-(vY - uLevel) / 6.0);
          gl_FragColor = vec4(uTone * uK * (0.1 + 0.9 * along * along) * (0.25 + 0.75 * beside), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    lit.renderOrder = 4; all.add(lit); glow.glass = lit; }
  if (L.rim) { const g = new T.TorusGeometry(lipR - V.wall * 0.5, V.wall * 0.56, 12, 96); g.rotateX(Math.PI / 2); all.add(at(body(g, L.rim.mat, L.rim.color), 0, lipY + 0.6)); }
  if (L.crust) all.add(crust(L.crust, L.crustColor, lipR, lipY, V.wall));
  // frost on it: a rime over its outside, thicker low down, in crystals and patches, thinning toward the lip
  if (L.frost > 0) { const g = B.outside.clone(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), q = Math.hypot(x, z) || 1; P.setX(i, x * (1 + 0.12 / q)); P.setZ(i, z * (1 + 0.12 / q)); }
    g.computeVertexNormals(); all.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: '#f2f8ff', roughness: 1, metalness: 0, transparent: true, depthWrite: false, alphaMap: frostTex(), opacity: Math.min(1, 0.35 + 0.75 * L.frost), side: T.FrontSide }))); }
  // beads of water condensed on a cold drink's glass, where the drink is behind it; now and then one runs down it
  if (L.condense > 0 && full) all.add(beads(L, V, B, live, level));
  // a sticky film of a thick drink left on the inside of the glass where it has been (residue)
  const film = residue(L, V, B, level, live); if (film) all.add(film);
  if (V.handle) all.add(vesselBody(handle(V.handle, B), L.mat, L.color, false));
  if (V.saucer) all.add(vesselBody(spun(eased(V.saucer, 2)), L.mat, L.color, false));
  // the straw, leaning; where it stands is told to the garnish (what is skewered on it is threaded on it)
  let straw = null; if (L.straw) { const len = H - 8, g = new T.CylinderGeometry(0.85, 0.85, len, 20); g.rotateZ(-0.24); straw = { cx: lipR * 0.3, cy: V.floor - 2 - len * 0.5 * Math.cos(0.24), z: -1.2, len, ang: 0.24 }; const sm = at(body(g, L.strawMat || 'plastic', L.straw), straw.cx, straw.cy, straw.z); all.add(sm);
    if (L.strawStripe) { const st = stripe(0.86, len, 2.4); st.rotateZ(-0.24); const band = body(st, L.strawMat || 'plastic', L.strawStripe); band.traverse((o) => o.material && (o.material.side = T.DoubleSide)); sm.add(band); } }
  if (L.garnish || L.pick) all.add(garnish(L, V, B, straw)); // (on the rim or standing in it, and what is skewered)
  // (everything in a creamy drink is seen through its cream: fogged by how much of it lies between it and you)
  if (full) { const fog = all.children.find((c) => c.userData.creamy && !c.userData.creamy.glow)?.userData.creamy;
    if (fog) all.traverse((m) => { if (m.isMesh && m.material && !m.userData.creamy && !m.material.isShaderMaterial && (m.material.isMeshStandardMaterial || m.material.isMeshPhysicalMaterial)) { m.material = fog.through(m.material); const prev = m.onBeforeRender; m.onBeforeRender = function (r, sc, cam, ...more) { fog.update(cam); prev.call(this, r, sc, cam, ...more); }; } }); }
  const box = [-12, L.steam ? -40 : L.pick === 'umbrella' || L.garnish === 'celery' ? -24 : -14, W + 12, H + 6];
  // ---- its life ----
  const state = () => ({ t: Math.random() * 10, s: [0, 0], v: [0, 0], bub: [], puffs: [], last: null, spawn: 0 });
  const inv = new T.Matrix4(), up = new T.Vector3(), dummy = new T.Object3D(); let roomUp = null;
  function frame(S, dt, turn) {
    dt = Math.min(0.1, dt); S.t += dt; const M = turnOf(turn); inv.copy(M).invert();
    // the surface keeps level in the room: the glass's turn tilts it against the glass, and a change of turn sets it rocking
    up.copy(roomUp ||= new T.Vector3(0, 1, 0).transformDirection(turnOf(new DOMMatrix().rotateSelf(-VIEW_FROM, 0, 0)))).transformDirection(inv); const tx = Math.max(-0.95, Math.min(0.95, -up.x / Math.max(0.3, up.y))), tz = Math.max(-0.95, Math.min(0.95, -up.z / Math.max(0.3, up.y)));
    if (L.slosh) { if (dt > 0) for (let k = 0; k < 2; k++) { const want = k ? tz : tx; S.v[k] += ((want - S.s[k]) * 70 - S.v[k] * 3.2) * dt; S.s[k] += S.v[k] * dt; } else if (!S.set) { S.s = [tx, tz]; S.set = true; } } else S.s = [tx, tz];
    const ripple = (x, z) => (L.fizz ? 0.12 : 0.05) * Math.sin(S.t * 2.6 + x * 0.6) * Math.cos(S.t * 2.1 + z * 0.5);
    if (surface) { const { P, cap, base, at: L0 } = surface;
      for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], lv = L0 + S.s[0] * x + S.s[1] * z;
        P.setY(i, cap[i] ? Math.min(brim, y - L0 + lv + ripple(x, z)) : Math.min(y, lv - 0.05)); }
      P.needsUpdate = true; B.drink.computeVertexNormals(); }
    // (what floats on it tilts with it: a head of foam sits on the surface, not through it)
    for (const m of live.top) { m.rotation.set(-Math.atan(S.s[1]), 0, Math.atan(S.s[0])); }
    S.up = [up.x, up.y, up.z]; for (const b of live.bob) b(S, dt);
    // a chromatic drink: white, then a tint rising through it, then white again, the tint a new colour each time round
    if (flow) { const w = 0.5 - 0.5 * Math.cos(S.t * 1.15), hue = (S.t * 0.05 + (S.hue ??= Math.random())) % 1, tint = new T.Color().setHSL(hue, 0.95, 0.56);
      flow.color.set(0xffffff).lerp(tint, w * 0.92); flow.emissive.set(0xffffff).lerp(tint, w).multiplyScalar(0.55 + 0.45 * w); flow.sheenColor.set(0xffffff).lerp(tint, 0.5 * w); if (glow) { glow.tone.copy(flow.emissive); glow.lamp.color.copy(glow.tone); glow.halo.material.color.copy(glow.tone); } }
    if (bubbles) { const list = S.bub; while (list.length < 34) list.push(newBubble(list.length === 0 ? 0 : Math.random()));
      list.forEach((q, i) => { q.y -= q.v * dt; q.x += Math.sin(S.t * 3 + q.ph) * dt * 0.6; if (q.y < level + 0.6) Object.assign(q, newBubble(0)); const R = Math.max(0.5, B.rIn(q.y) - 1.2), d = Math.hypot(q.x, q.z); if (d > R) { q.x *= R / d; q.z *= R / d; }
        dummy.position.set(q.x, -(q.y - CY), q.z); dummy.scale.setScalar(q.s); dummy.updateMatrix(); bubbles.setMatrixAt(i, dummy.matrix); }); bubbles.instanceMatrix.needsUpdate = true; }
    if (sparks) { for (let i = 0; i < 46; i++) { const a = S.t * (0.25 + (i % 5) * 0.06) + i * 2.4, y = level + 1.5 + (((i * 0.618 + S.t * 0.05) % 1) * (V.floor - level - 2.5)), R = Math.max(0.5, B.rIn(y) - 1.5) * (0.3 + ((i * 37) % 10) / 14);
      dummy.position.set(Math.cos(a) * R, -(y - CY), Math.sin(a) * R); dummy.rotation.set(S.t + i, S.t * 0.7, 0); dummy.scale.setScalar(0.45 + 0.55 * Math.abs(Math.sin(S.t * 3 + i))); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix); } sparks.instanceMatrix.needsUpdate = true; }
    if (L.steam && full) steam(S, dt, M, inv);
  }
  const newBubble = (y0) => { const y = V.floor - 1 - y0 * (V.floor - level - 2), a = Math.random() * 7, q = Math.random() * Math.max(0.5, B.rIn(y) - 1.5); return { x: Math.cos(a) * q, z: Math.sin(a) * q, y, v: 5 + Math.random() * 7, s: 0.22 + Math.random() * 0.3, ph: Math.random() * 7 }; };
  // steam: soft wisps, each a tall flame-like plume, slowly billowing up off the surface and away in the room (not with
  // the cup: turned away, the cup leaves them behind), swaying as they go and spreading as they fade. Or flame: tongues
  // standing on the surface (on the cup, wherever it is turned), flickering, burning bright at their roots, about as
  // tall as steam rises (steamStyle)
  const puffs = new T.Group(); root.add(puffs); const flame = L.steamStyle === 'flame', tex = wispTex(flame, L.steamColor), wv = new T.Vector3();
  const mat = new T.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0, blending: flame ? T.AdditiveBlending : T.NormalBlending });
  const tall = L.steamHeight ?? 1;
  function steam(S, dt, M, invM) {
    if (flame) { if (!S.puffs.length) for (let i = 0; i < 6; i++) { const a = i * 2.4, q = (i ? 0.25 + 0.5 * ((i * 37) % 10) / 10 : 0) * (B.rIn(level) - 2.5); const sp = new T.Sprite(mat.clone()); sp.center.set(0.5, 0.04); S.puffs.push({ x: Math.cos(a) * q, z: Math.sin(a) * q, ph: i * 1.9, big: i ? 0.55 + 0.3 * ((i * 53) % 10) / 10 : 1, sp }); }
      puffs.clear(); for (const f of S.puffs) { const fl = 0.78 + 0.16 * Math.sin(S.t * 9 + f.ph) + 0.1 * Math.sin(S.t * 17.3 + f.ph * 2) + 0.06 * Math.sin(S.t * 31 + f.ph);
        f.sp.position.set(f.x * UNIT, (-(level - CY) + crown(f.x, f.z) - 0.2 + S.s[0] * f.x + S.s[1] * f.z) * UNIT, f.z * UNIT); /* (burning from the top of what is on it, as it tilts) */ f.sp.scale.set(5 * UNIT * f.big * (1 + 0.08 * Math.sin(S.t * 7 + f.ph)), 30 * UNIT * tall * f.big * fl, 1); f.sp.material.rotation = 0.06 * Math.sin(S.t * 5 + f.ph); f.sp.material.opacity = 0.9; puffs.add(f.sp); }
      return; }
    S.spawn -= dt; if (S.spawn <= 0 && S.puffs.length < 9) { S.spawn = 0.45 + Math.random() * 0.35; const a = Math.random() * 7, q = Math.random() * (B.rIn(level) - 3);
      wv.set(Math.cos(a) * q * UNIT, -(level - 1 - CY) * UNIT, Math.sin(a) * q * UNIT).applyMatrix4(M); const sp = new T.Sprite(mat.clone()); sp.center.set(0.5, 0.1);
      S.puffs.push({ p: wv.clone(), age: 0, life: 3.8 + Math.random() * 1.8, dx: (Math.random() - 0.5) * 0.06, ph: Math.random() * 7, lean: (Math.random() - 0.5) * 0.5, sp }); }
    for (const f of S.puffs) { f.age += dt; f.p.y += dt * 0.16 * tall; f.p.x += f.dx * dt + Math.sin(f.age * 1.1 + f.ph) * dt * 0.03; }
    S.puffs = S.puffs.filter((f) => f.age < f.life);
    puffs.clear(); for (const f of S.puffs) { const k = f.age / f.life; f.sp.position.copy(f.p).applyMatrix4(invM);
      f.sp.scale.set((4 + k * 9) * UNIT * (1 + 0.15 * Math.sin(f.age * 1.7 + f.ph)), (12 + k * 14) * UNIT * tall, 1); f.sp.material.rotation = f.lean * k + 0.12 * Math.sin(f.age * 0.9 + f.ph);
      f.sp.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.42; puffs.add(f.sp); }
  }
  return { root, pose() {}, w: W, h: H, unit: UNIT, box, over: [], rest: [-VIEW_FROM, -16], live: !!(L.fizz || L.sparkle || L.steam || flow || (L.slosh && full) || live.bob.length), state, frame };
}
// a handle: a mug's a D from just under the lip to near the foot; a teacup's loops out from under its lip and down,
// and curls back in to meet the cup near its base
function handle(kind, B) {
  const r = (y) => B.rOut(y);
  if (kind === 'mug') { const a = 19, b = 37; return tube([[r(a) - 0.8, a], [r(a) + 3.6, a - 1.1], [r(a) + 7.2, a + 3.2], [r(a) + 7.4, b - 4.5], [r(b) + 3.4, b + 0.6], [r(b) - 0.8, b]], 1.5); }
  const a = 28.8, b = 37.6;
  return tube([[r(a) - 0.6, a], [r(a) + 2.8, a - 1.5], [r(a) + 5.6, a + 1.2], [r(a) + 5, a + 5.2], [r(b) + 3.4, b - 2.2], [r(b) - 0.2, b - 0.8], [r(b) + 1.1, b + 1.1], [r(b) + 2.5, b + 0.2], [r(b) + 1.8, b - 0.9]], 0.95, 96);
}
// salt, sugar or chili crusted round the lip, inside and out
function crust(kind, color, R, y, wall) {
  const n = 760, g = new T.InstancedMesh(new T.BoxGeometry(0.4, 0.4, 0.4), new T.MeshStandardMaterial({ roughness: kind === 'sugar' ? 0.1 : 0.55, metalness: kind === 'sugar' ? 0.3 : 0 }), n), d = new T.Object3D();
  // (its grains in its colour, every other one a shade lighter)
  const col = [color, '#' + new T.Color(color).lerp(new T.Color(0xffffff), 0.3).getHexString()];
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, out = (Math.random() - 0.35) * wall * 2.4, down = Math.random() ** 1.6 * 2.6;
    d.position.set(Math.cos(a) * (R - wall / 2 + out), -(y + down - 0.2 - CY), Math.sin(a) * (R - wall / 2 + out)); d.rotation.set(Math.random() * 3, Math.random() * 3, 0); d.scale.setScalar(0.5 + Math.random() * 0.9); d.updateMatrix();
    g.setMatrixAt(i, d.matrix); g.setColorAt(i, new T.Color(col[i % 2])); }
  g.frustumCulled = false; return g;
}
// latte art drawn in the foam's top: a swirl, a leaf (a rosetta), a heart, an infinity, a palm tree or a poker chip
function foamArt(L, r, hgt) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), m = 128;
  c.strokeStyle = c.fillStyle = L.artColor; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 15;
  const A = L.art;
  if (A === 'swirl') { c.beginPath(); for (let a = 0; a < Math.PI * 7; a += 0.05) { const q = 6 + a * 4.6; c.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); } c.stroke(); }
  if (A === 'leaf') { for (let i = 0; i < 7; i++) { const y = 54 + i * 22, w = 78 - i * 9; c.beginPath(); c.ellipse(m, y, w, 13, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(m, 30); c.lineTo(m, 226); c.stroke(); }
  if (A === 'heart') { c.beginPath(); c.moveTo(m, 200); c.bezierCurveTo(30, 140, 40, 50, m, 92); c.bezierCurveTo(216, 50, 226, 140, m, 200); c.fill(); }
  if (A === 'infinity') { c.lineWidth = 14; c.beginPath(); for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.04) { const d = 1 + Math.sin(t) ** 2; c.lineTo(m + (92 * Math.cos(t)) / d, m + (92 * Math.sin(t) * Math.cos(t)) / d); } c.stroke(); }
  if (A === 'palm') { c.lineWidth = 11; c.beginPath(); c.moveTo(m + 18, 220); c.quadraticCurveTo(m + 22, 140, m, 96); c.stroke(); c.lineWidth = 8;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; c.beginPath(); c.moveTo(m, 96); c.quadraticCurveTo(m + Math.cos(a) * 50, 96 + Math.sin(a) * 50 - 20, m + Math.cos(a) * 92, 96 + Math.sin(a) * 92 + 24); c.stroke(); } }
  if (A === 'chip') { c.lineWidth = 10; c.beginPath(); c.arc(m, m, 88, 0, 7); c.stroke(); c.beginPath(); c.arc(m, m, 52, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.fillRect(m + Math.cos(a) * 70 - 9, m + Math.sin(a) * 70 - 9, 18, 18); } }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; const s = r * 1.75, g = new T.PlaneGeometry(s, s, 24, 24); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, hgt * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r))) + 0.06); } g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}
// sprinkles on the foam: in one colour, or every colour
function sprinkled(L, r, hgt) {
  const n = 70, g = new T.InstancedMesh(new T.CapsuleGeometry(0.28, 1.1, 3, 6), new T.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8 }), n), d = new T.Object3D();
  for (let i = 0; i < n; i++) { const a = i * 2.39996, q = r * 0.85 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * q, z = Math.sin(a) * q;
    d.position.set(x, hgt * Math.sqrt(Math.max(0, 1 - (q * q) / (r * r))) + 0.25, z); d.rotation.set(Math.PI / 2, 0, i * 1.7); d.updateMatrix(); g.setMatrixAt(i, d.matrix);
    g.setColorAt(i, L.sprinkles === 'rainbow' ? new T.Color().setHSL((i * 0.618) % 1, 0.85, 0.6) : new T.Color(L.sprinkleColor)); }
  g.frustumCulled = false; return g;
}
// how whipped cream's surface takes the light: matte (dry, airy), satin, or shiny (fresh from the can)
const WHIP_FINISH = { matte: { roughness: 0.85, clearcoat: 0, sheen: 0.6 }, satin: { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, sheen: 0.5 }, shiny: { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5 } };
// The fine ridges a can's star tip leaves along whipped cream: sixteen round it (u along, v round), twisting a little as
// it comes out, each ridge rounded, the grooves between them sharp. → a normal map (made once)
const pipedNormals = () => heightNormals('piped', (u, v) => { const t = (((v * 16 + u * 0.75) % 1) + 1) % 1; return Math.sin(Math.PI * t) ** 0.5 + 0.06 * Math.sin((u * 5 + v * 64) * Math.PI * 2); }, 5);
// whipped cream piped on top: a ridged swirl, round and round and up to its peak (sprinkles on it if there is no foam)
function whipped(L, r, base) {
  const g = new T.Group(), turns = 3, R0 = r * 0.72, peak = r * 1.05, pts = [];
  for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * turns * Math.PI * 2, q = R0 * (1 - t) ** 0.8; pts.push(new T.Vector3(Math.cos(a) * q, base + t * peak, Math.sin(a) * q)); }
  const RS = 48, tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 240, r * 0.2, RS, false), P = tube.attributes.position, N = tube.attributes.normal;
  // (its ridges: the can's star tip, eight deep flutes pressed along it; the finer ridges between them are in its normal map)
  for (let i = 0; i < P.count; i++) { const k = 0.09 * Math.cos(((i % (RS + 1)) / RS) * Math.PI * 2 * 8); P.setXYZ(i, P.getX(i) + N.getX(i) * r * 0.2 * k, P.getY(i) + N.getY(i) * r * 0.2 * k, P.getZ(i) + N.getZ(i) * r * 0.2 * k); }
  tube.computeVertexNormals(); const UV = tube.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setX(i, UV.getX(i) * 40); // (along it: the ridges' twist repeating)
  const tipG = new T.ConeGeometry(r * 0.2, r * 0.35, RS); tipG.translate(0, base + peak + r * 0.15, 0);
  const F = WHIP_FINISH[L.whipFinish] || WHIP_FINISH.satin, nm = pipedNormals();
  for (const geo of [tube, tipG]) { const b = body(geo, 'cream', L.whipColor); b.traverse((o) => { if (!o.material) return; Object.assign(o.material, F, { normalMap: nm, normalScale: new T.Vector2(0.9, 0.9) }); o.material.needsUpdate = true; }); g.add(b); }
  if (L.sprinkles && !L.foam) g.add(sprinkled(L, R0, peak * 0.6).translateY(base));
  return g;
}
// A heap of round things in the drink (boba, ice), moved by a few steps of a simple physics each frame, in the drink's
// own frame with gravity coming from the room: each keeps its last step's motion (damped), knocks into the others and
// is kept in the glass. Sinking ones settle on the floor; floating ones rise against the surface (which keeps level as
// the glass turns), their tops just out of it, and are pushed out toward the glass and down by the ones beside them,
// so a lot of them fill the drink from the top down. As many as fit (their share of the drink). Positions are in the
// drawing's frame (y down); draw(P) puts them there. rads: each one's size (as round), so things of all sizes share one heap.
// (how many of that size fit: up to half the drink)
const fitting = (want, rad, V, B, level) => { let v = 0; for (let y = level; y < V.floor; y += 0.5) v += Math.PI * Math.max(0, B.rIn(y) - 0.3) ** 2 * 0.5; return Math.min(want, Math.floor((0.5 * v) / ((4 / 3) * Math.PI * rad ** 3))); };
function heap(rads, V, B, level, float, live, key, draw) {
  const n = rads.length; if (n < 1) return 0; const G = 60;
  const inside = (p, rad, up) => { const floor = V.floor - rad - 0.15; if (p[1] > floor) p[1] = floor;
    if (float) { const [ux, uy, uz] = up, hi = rad * 0.9, h = ux * p[0] + uy * (level - p[1]) + uz * p[2]; if (h > hi) { const e = h - hi; p[0] -= ux * e; p[1] += uy * e; p[2] -= uz * e; } } // (never out of the drink altogether)
    else if (p[1] < level + rad) p[1] = level + rad;
    const R = Math.max(0.2, B.rIn(Math.max(level, p[1])) - rad - 0.25), q = Math.hypot(p[0], p[2]); if (q > R) { p[0] *= R / q; p[2] *= R / q; } };
  // (what floats is buoyed: pushed up by as much drink as it holds under, pulled down by its weight; ice is nine
  // tenths as heavy as the drink, so it rides with a tenth of itself out, lower when another is on it, bobbing)
  const step = (P, Q, up, h) => { const [ux, uy, uz] = up;
    for (let i = 0; i < n; i++) { const p = P[i], q = Q[i], v = [(p[0] - q[0]) * Math.exp(-3 * h), (p[1] - q[1]) * Math.exp(-3 * h), (p[2] - q[2]) * Math.exp(-3 * h)];
      let k = 1; if (float) { const r = rads[i], ht = ux * p[0] + uy * (level - p[1]) + uz * p[2], under = Math.max(0, Math.min(1, 0.5 - ht / (2 * r))); k = under / 0.9 - 1; } // (k: up, as a share of its weight)
      const g = float ? [ux * G * k, -uy * G * k, uz * G * k] : [-ux * G, uy * G, -uz * G];
      Q[i] = p.slice(); for (let a = 0; a < 3; a++) p[a] += v[a] + g[a] * 0.8 * h * h; }
    for (let it = 0; it < 3; it++) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = P[i], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz), k = (rads[i] + rads[j]) * 0.98;
        if (d < k && d > 1e-6) { const m = (k - d) / d / 2; a[0] -= dx * m; a[1] -= dy * m; a[2] -= dz * m; b[0] += dx * m; b[1] += dy * m; b[2] += dz * m; } }
      P.forEach((p, i) => inside(p, rads[i], up)); } };
  // (poured in and settled before it is first shown)
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P0 = rads.map((rad) => { const y = level + rad + rnd() * Math.max(0, V.floor - level - 2 * rad), a = rnd() * 7, q = rnd() * Math.max(0.2, B.rIn(y) - rad - 0.3); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
  { const Q = P0.map((p) => p.slice()); for (let i = 0; i < 360; i++) step(P0, Q, [0, 1, 0], 1 / 60); }
  draw(P0);
  live.bob.push((S, dt) => { const st = (S[key] ||= { P: P0.map((p) => p.slice()), Q: P0.map((p) => p.slice()) });
    const steps = Math.max(1, Math.min(4, Math.round(dt * 120))); for (let i = 0; i < steps; i++) step(st.P, st.Q, S.up || [0, 1, 0], Math.min(dt, 1 / 30) / steps); draw(st.P); });
  return n;
}
// Residue: a drink leaves a film of itself on the inside of the glass wherever it has been. Each sip leaves a ring
// where it stood before it: smooth all round, rising a little at the front, where it ran up the glass as it was tipped
// to the drinker. As it sloshes, the highest it reaches at each place round the glass is kept, and that edge dries
// into a rim too. Every edge is a band, thickest at its top, with drips run down from it, as thick. Below the highest
// edge the film is light, thinning to bare glass, the further the thinner the drink (look.residue, 0 to 1: how thick
// a film it leaves). It is never more solid than the drink itself (a clear drink leaves a clear wet film), save that a
// head or cream leaves its own (filmOf). Grains in the drink (spice) are caught in it as specks. What it has left is
// kept for each drink (by its look) between drawings, sips and refills.
const FILM_N = 48;
// (the film's colour and how solid it can be at its thickest: as solid as the drink is, or its head or cream)
function filmOf(L) {
  const lq = L.liquid, tone = new T.Color(L.foam > 0 ? L.foamColor : lq.color);
  if (L.foam > 0) return { tone, a: 0.8 };
  if (lq.milk > 0 && lq.mat === 'liquid') return { tone: tone.lerp(new T.Color(lq.milkColor), 0.3 + 0.35 * lq.milk), a: 0.3 + 0.55 * lq.milk };
  if (lq.mat === 'liquid') return { tone: tone.lerp(new T.Color(0xffffff), 0.35 * (1 - (lq.alpha ?? 1))), a: 0.16 + 0.34 * (lq.alpha ?? 1) };
  return { tone, a: lq.mat === 'chromatic' ? 0.45 : 0.25 + 0.6 * (lq.alpha ?? 1) };
}
const filmy = (L) => L.residue > 0;
// (what each drink has left on its glass, kept between drawings and between sips, by its look: the highest it has
// reached at each place round the glass, the rings it left where it stood before each sip, and where it stands now)
// A stripe spiralling round a straw: a band half as wide as its pitch (pitch: how far along it one turn of it goes),
// laid just over the straw's surface, its ends trimmed square with the straw's. → its geometry
function stripe(r, len, pitch) {
  const N = Math.ceil((len / pitch) * 48) + 1, w = pitch / 2, pos = [], nor = [], idx = [];
  for (let i = 0; i < N; i++) { const t = i / (N - 1), a = t * (len / pitch) * Math.PI * 2, y = -len / 2 - w + t * (len + w);
    for (const dy of [0, w]) pos.push(r * Math.cos(a), Math.max(-len / 2, Math.min(len / 2, y + dy)), r * Math.sin(a)), nor.push(Math.cos(a), 0, Math.sin(a)); }
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(pos.map((_, i) => 0).slice(0, (pos.length / 3) * 2), 2)); g.setIndex(idx); return g;
}
const FILMS = new Map(), RINGS = 8;
function residue(L, V, B, level, live) {
  if (!filmy(L)) return null;
  const { tone, a: solid } = filmOf(L), speck = L.spice ? new T.Color(L.spiceColor) : null, key = JSON.stringify(L), L0 = -(level - CY), R = Math.max(0.5, B.rIn(level) - 0.06);
  const fullAt = V.floor - (V.floor - B.lip[1] - (V.headroom ?? 3.2)), top = Math.max(B.lip[1] + 0.8, fullAt - 4), pts = [];
  // (first seen part drunk: a ring where it stood full; each sip since: a ring where it stood before it, the glass
  // having been tipped a little toward the drinker, so each ring rises a little at the front, smooth all round)
  let F = FILMS.get(key); if (!F) { F = { hw: new Float32Array(FILM_N).fill(L0), rings: fullAt < level - 0.5 ? [-(fullAt - CY)] : [], last: level }; FILMS.set(key, F); }
  if (level > F.last + 0.3 && !F.rings.some((y) => Math.abs(y + (F.last - CY)) < 0.5)) F.rings = [...F.rings, -(F.last - CY)].slice(-RINGS); F.last = level; // (the same drink seen full elsewhere leaves no second ring)
  for (let i = 0; i < FILM_N; i++) F.hw[i] = Math.max(F.hw[i], L0);
  for (let y = V.floor - 0.2; y > top; y -= 0.5) pts.push(new T.Vector2(Math.max(0.1, B.rIn(y) - 0.06), -(y - CY)));
  pts.push(new T.Vector2(Math.max(0.1, B.rIn(top) - 0.06), -(top - CY)));
  const rings = new Float32Array(RINGS).fill(-1e4); F.rings.forEach((y, k) => { rings[k] = y; });
  const U = { uHW: { value: F.hw }, uRings: { value: rings }, uTilt: { value: 0.08 * R }, uSurf: { value: new T.Vector3(L0, 0, 0) }, uTone: { value: tone }, uA: { value: solid }, uThick: { value: L.residue },
    uSpeck: { value: speck || new T.Color() }, uSpeckOn: { value: speck ? 1 : 0 } };
  const m = new T.Mesh(new T.LatheGeometry(pts, FILM_N * 2), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uHW[${FILM_N}]; uniform float uRings[${RINGS}]; uniform float uTilt; uniform vec3 uSurf; uniform vec3 uTone; uniform float uA; uniform float uThick; uniform vec3 uSpeck; uniform float uSpeckOn; varying vec3 vP;
      float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      // (an edge it dried into: a smooth band, thickest at its top, with drips run down from it here and there, each its
      // own length, ending in a bead; k: which edge, so each has drips of its own)
      float edgeAt(float dr, float a, float k) { if (dr < -0.02) return 0.0;
        float band = smoothstep(-0.02, 0.06, dr) * exp(-max(0.0, dr - 0.18) / (0.18 + 0.35 * uThick));
        float K = 44.0, u = (a / 6.2831853 + 0.5) * K + k * 0.37, c = floor(u) + k * 61.0, len = (0.6 + hash(c + 7.0) * 4.5) * (0.35 + uThick), drip = 0.0;
        if (hash(c) > 0.5 && dr < len) { float w = 0.13 + 0.06 * uThick + 0.09 * smoothstep(len - 0.8, len, dr), x = fract(u) - 0.5 + 0.1 * sin(dr * 0.9 + c); drip = smoothstep(w, w * 0.55, abs(x)) * smoothstep(len, len - 0.15, dr); }
        return max(band, drip); }
      void main() { float a = atan(vP.z, vP.x), f = (a / 6.2831853 + 0.5) * ${FILM_N}.0; int i = int(floor(f)) % ${FILM_N}, j = (i + 1) % ${FILM_N};
        float hw = mix(uHW[i], uHW[j], fract(f)), surf = uSurf.x + uSurf.y * vP.x + uSurf.z * vP.z, d = hw - vP.y, above = vP.y - surf;
        if (above < 0.05 || d < 0.0) discard;
        // (the highest it has sloshed to is an edge too; then each ring it left as it was drunk)
        float rim = edgeAt(d, a, 0.0); for (int k = 0; k < ${RINGS}; k++) { if (uRings[k] < -1e3) continue; rim = max(rim, 0.85 * edgeAt(uRings[k] + uTilt * sin(a) - vP.y, a, float(k + 1))); }
        float sheet = uThick * exp(-d / (0.6 + uThick * 6.0));
        float alpha = uA * max(rim, sheet * 0.8) * smoothstep(0.0, 0.3, above);
        vec3 col = uTone * (0.82 + 0.18 * rim);
        // (grains caught in it)
        if (uSpeckOn > 0.5) { float g = hash(floor(a * 70.0) + floor(vP.y * 3.0) * 131.0); if (g > 0.9 && alpha > 0.03) { col = uSpeck; alpha = max(alpha, 0.85 * smoothstep(0.0, 0.2, alpha + sheet)); } }
        if (alpha < 0.01) discard; gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = 2;
  // (as it sloshes: the highest the surface has reached at each place round the glass, kept)
  live.bob.push((S) => { const s0 = S.s[0], s1 = S.s[1], hw = F.hw;
    for (let i = 0; i < FILM_N; i++) { const a = (i / FILM_N - 0.5) * Math.PI * 2, h = L0 + (s0 * Math.cos(a) + s1 * Math.sin(a)) * R; if (h > hw[i]) hw[i] = h; }
    U.uSurf.value.set(L0, s0, s1); });
  return m;
}
// boba: tapioca pearls, each a translucent shell round a dark heart of its colour. They sink, fall where gravity takes
// them as the glass is turned, knock into each other and the glass and settle (a few steps of a simple physics each
// frame, in the drink's own frame, gravity coming from the room). As many as fit in the drink.
function boba(L, V, B, live, level) {
  const rad = 1.3, n = fitting(L.boba, rad, V, B, level); if (n < 1) return null; // (as many as fit)
  const grp = new T.Group(), sphere = new T.SphereGeometry(1, 18, 14);
  const shell = new T.InstancedMesh(sphere, new T.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.55, depthWrite: false, envMapIntensity: 1.4 }), n);
  const core = new T.InstancedMesh(sphere, new T.MeshPhysicalMaterial({ roughness: 0.35, envMapIntensity: 0.6 }), n);
  for (let i = 0; i < n; i++) { const c = L.bobaMix ? new T.Color().setHSL((i * 0.618 + 0.1) % 1, 0.7, 0.42) : new T.Color(L.bobaColor).multiplyScalar(0.9 + 0.2 * ((i * 37) % 10) / 10);
    shell.setColorAt(i, c.clone().lerp(new T.Color(0xffffff), 0.12)); core.setColorAt(i, c.clone().multiplyScalar(0.3)); }
  shell.frustumCulled = core.frustumCulled = false; shell.renderOrder = 3; grp.add(core, shell);
  const d = new T.Object3D();
  heap(Array(n).fill(rad), V, B, level, false, live, 'boba', (P) => { P.forEach((p, i) => { d.position.set(p[0], -(p[1] - CY), p[2]); d.scale.setScalar(rad); d.updateMatrix(); shell.setMatrixAt(i, d.matrix); d.scale.setScalar(rad * 0.66); d.updateMatrix(); core.setMatrixAt(i, d.matrix); });
    shell.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = true; });
  return grp;
}
// Cream in the drink, as a fog filling it: how much of it light passes through on the way to you decides how much of
// the cream's tone you see. For a point in the drink that is the way from it, toward you, out of the drink (through
// its side, taken as round with its radius at that height, or up through its top); you see clearly through a few px
// of it (fewer the more cream there is) and nothing past a few times that. The drink itself is drawn as its far side
// with as much cream over it as there is drink in front of it, so it is thin at its edges and dense in the middle; and
// everything in it (pearls, ice, the straw) is fogged by its own depth in it. The same fog is a creamy or glossy drink
// with less of its colour (its own colour the tone), and, added to what is behind it rather than over it, a glowing
// drink's light (brightest through its middle). What lies against the glass (the first px of it) shows as it is; the
// drink itself is never thinner than a few px of it, where it is seen through only a sliver (under its surface at the
// far side), so it does not show the dark behind the glass there. → { wall, through(material), update, glow, tone }
function creamy(V, B, level, all, { tone, density, glow = false }) {
  const U = { uV2L: { value: new T.Matrix4() }, uDir: { value: new T.Vector3(0, 0, -1) }, uLevel: { value: -(level - CY) }, uFloor: { value: -(V.floor - CY) }, uR0: { value: B.rIn(V.floor - 0.6) - 0.2 }, uR1: { value: B.rIn(level) - 0.2 }, uDensity: { value: density }, uTone: { value: tone } };
  const GLSL = `uniform mat4 uV2L; uniform vec3 uDir; uniform float uLevel; uniform float uFloor; uniform float uR0; uniform float uR1; uniform float uDensity; uniform vec3 uTone;
    float creamPath(vec3 p) { vec3 e = -uDir; if (p.y > uLevel + 0.01 || p.y < uFloor - 0.6) return 0.0; float R = mix(uR0, uR1, clamp((p.y - uFloor) / max(0.1, uLevel - uFloor), 0.0, 1.0));
      float r2 = dot(p.xz, p.xz); if (r2 > R * R * 1.02) return 0.0; float a = dot(e.xz, e.xz), b = 2.0 * dot(p.xz, e.xz), c = min(0.0, r2 - R * R);
      float tc = a > 1e-6 ? (-b + sqrt(max(0.0, b * b - 4.0 * a * c))) / (2.0 * a) : 1e9; float tt = e.y > 1e-5 ? (uLevel - p.y) / e.y : 1e9; return max(0.0, min(tc, tt)); }`;
  // (worked out from where it is drawn: the camera's view to the drink's own frame, and which way the view looks there)
  const update = (cam) => { U.uV2L.value.copy(cam.matrixWorldInverse).multiply(all.matrixWorld).invert(); U.uDir.value.set(0, 0, -1).transformDirection(U.uV2L.value); };
  const wall = new T.Mesh(B.drink, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: glow ? false : true, side: T.BackSide, // (drawn first of what is seen through, it hides the glass's far side behind it) ...(glow ? { blending: T.AdditiveBlending } : {}),
    vertexShader: 'varying vec3 vView; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vView = v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: `${GLSL}\nvarying vec3 vView; void main() { vec3 p = (uV2L * vec4(vView, 1.0)).xyz; p.xz *= 0.985; float f = 1.0 - exp(-max(creamPath(p), 3.0) * uDensity); gl_FragColor = vec4(uTone, f);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); // (in the same colour space as what it is drawn with: lit things' colours are converted on their way out, so must this be)
  wall.renderOrder = -1; wall.onBeforeRender = (r, sc, cam) => update(cam);
  const through = (mt) => { const m2 = mt.clone(), prev = mt.onBeforeCompile; m2.onBeforeCompile = (sh, r) => { prev?.call(m2, sh, r); Object.assign(sh.uniforms, U);
      sh.fragmentShader = `${GLSL}\n` + sh.fragmentShader.replace('#include <tonemapping_fragment>', `{ float f = 1.0 - exp(-max(0.0, creamPath((uV2L * vec4(-vViewPosition, 1.0)).xyz) - 0.9) * uDensity); gl_FragColor.rgb = mix(gl_FragColor.rgb, uTone, f); gl_FragColor.a = mix(gl_FragColor.a, 1.0, f); }
        #include <tonemapping_fragment>`); }; // (before its colour is converted on the way out, as the fog's own is)
    m2.customProgramCacheKey = () => `${mt.customProgramCacheKey?.() || ''}|cream`; return m2; };
  const out = { wall, through, update, glow, tone: U.uTone.value }; wall.userData.creamy = out; return out;
}
// a cut gem: a brilliant, its table, crown, girdle and pavilion, each facet flat
function gemGeo(r) { const g = new T.LatheGeometry([[0.01, -r * 0.86], [r, 0], [r, r * 0.06], [r * 0.56, r * 0.42], [0.01, r * 0.42]].map(([x, y]) => new T.Vector2(x, y)), 8).toNonIndexed(); g.computeVertexNormals(); return g; }
// Gems and coins dropped in sink to the bottom and lie there; tip the glass and they go with gravity, a gem rolling over
// and over, a coin sliding, up a curved bowl as far as the tip takes them and back down, never through the glass or
// one another. In a drink you cannot see through they are still shown, dimmed, as if glimpsed through it.
function dropped(L, V, B, live, clear) {
  const g = new T.Group(), rnd = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1, items = [];
  // where a thing of radius r rests at distance q from the middle: on the floor, or up the inside of the bowl
  const rest = (q, r) => { if (q + r * 0.7 <= B.rIn(V.floor - 0.4)) return V.floor - r * 0.5;
    for (let y = V.floor - 0.4; y > B.level; y -= 0.25) if (B.rIn(y) - r * 0.7 >= q) return y - r * 0.5; return B.level - r * 0.5; };
  // how far out it can go: up the inside only while the inside is shallow enough to climb (a tumbler's wall it cannot)
  const reach = (r) => { let q = 0; while (q < 40 && Math.abs(rest(q + 0.5, r) - rest(q, r)) / 0.5 < 1.1 && rest(q + 0.5, r) > B.level + r) q += 0.5; return Math.max(0.2, q); };
  const REACH = new Map(), reachOf = (r) => (REACH.has(r) ? REACH.get(r) : REACH.set(r, reach(r)).get(r));
  const show = (o) => { if (clear) return o; o.traverse((m) => { if (m.material) { m.material = m.material.clone(); Object.assign(m.material, { depthTest: false, transparent: true, opacity: 0.62 }); m.renderOrder = 6; } }); return o; };
  const add = (o, r, roll, i) => { const a = i * 2.4 + 0.7, q = Math.min(reachOf(r), Math.max(0, B.rIn(V.floor - 1) - r) * (0.2 + 0.6 * rnd(i, 9))); g.add(show(o)); items.push({ o, r, roll, p0: [Math.cos(a) * q, Math.sin(a) * q] }); };
  for (let i = 0; i < L.gems; i++) { const r = Math.min(3.2, B.rIn(V.floor - 2) * 0.55), m = body(gemGeo(r), 'gem', L.gemColor); m.rotation.set(0.5 + rnd(i, 3), rnd(i, 4) * 6, 0.4 * rnd(i, 5)); add(m, r, true, i); }
  for (let i = 0; i < L.coins; i++) { const r = Math.min(3.1, B.rIn(V.floor - 1) * 0.5), coin = new T.Group();
    coin.add(body(new T.CylinderGeometry(r, r, 0.55, 40), 'metal', L.coinColor), body(new T.TorusGeometry(r - 0.25, 0.22, 8, 40).rotateX(Math.PI / 2).translate(0, 0.28, 0), 'metal', L.coinColor), body(new T.CylinderGeometry(r * 0.45, r * 0.45, 0.7, 6), 'metal', L.coinColor));
    coin.rotation.set((rnd(i, 1) - 0.5) * 0.5, rnd(i, 2) * 6, (rnd(i, 6) - 0.5) * 0.5); add(coin, r, false, i + 3); }
  const G = 140, axis = new T.Vector3(), q = new T.Quaternion();
  live.bob.push((S, dt) => {
    const st = (S.drop ||= items.map((it) => ({ p: [...it.p0], v: [0, 0], q: it.o.quaternion.clone() }))), [ux, uy, uz] = S.up || [0, 1, 0];
    items.forEach((it, i) => { const s = st[i], [x, z] = s.p, d = Math.hypot(x, z), out = d > 1e-4 ? [x / d, z / d] : [0, 0];
      // gravity along the floor, and back down the bowl's side (its climb over a little way out)
      const climb = (rest(d + 0.5, it.r) - rest(d, it.r)) / 0.5, ax = -ux * G + out[0] * climb * uy * G, az = -uz * G + out[1] * climb * uy * G, drag = Math.exp(-dt * (it.roll ? 1.6 : 3.2));
      s.v = [(s.v[0] + ax * dt) * drag, (s.v[1] + az * dt) * drag]; s.p = [x + s.v[0] * dt, z + s.v[1] * dt];
      const n = Math.hypot(...s.p), lim = reachOf(it.r); if (n > lim) { s.p = s.p.map((c) => (c * lim) / n); const k = (s.v[0] * s.p[0] + s.v[1] * s.p[1]) / lim; if (k > 0) s.v = [s.v[0] - (k * s.p[0]) / lim, s.v[1] - (k * s.p[1]) / lim]; }
      // a gem rolls as far as it goes
      const sp = Math.hypot(...s.v) * dt; if (it.roll && sp > 1e-4) { axis.set(s.v[1], 0, -s.v[0]).normalize(); s.q.premultiply(q.setFromAxisAngle(axis, sp / it.r)); } });
    // (and none passes through another)
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = st[i], b = st[j], dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], d = Math.hypot(dx, dz) || 1e-3, m = (items[i].r + items[j].r) * 0.85;
      if (d < m) { const push = (m - d) / 2; a.p = [a.p[0] - (dx / d) * push, a.p[1] - (dz / d) * push]; b.p = [b.p[0] + (dx / d) * push, b.p[1] + (dz / d) * push]; } }
    items.forEach((it, i) => { const s = st[i]; at(it.o, s.p[0], rest(Math.hypot(...s.p), it.r), s.p[1]); it.o.quaternion.copy(s.q); });
  });
  return g;
}
