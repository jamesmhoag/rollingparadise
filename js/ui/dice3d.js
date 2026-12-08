// Dice, rendered for real (WebGL, three.js). Every die the game shows (in the Pouch, on the Roll, on a trick, spun in
// your hand, thrown across the table) is the same model and the same material, only nearer or farther:
//
//   the model    the die's solid (solid.js geometry) with every edge and corner rounded: a sphere swept round a
//                slightly smaller solid, so the faces stay perfectly flat and the edges turn smoothly. How round
//                depends on the shape and the material (a diamond is cut sharp, bone is worn soft)
//   the faces    pips (on a d6) or numbers, sunken into each face: a height map turned into a normal map, the recess
//                filled with ink and frosted, its rim catching the light
//   materials    physically based, lit by a small neon room (the reflections) and a warm key light:
//                  plastic     glossy, clear-coated, a little soft at the edges
//                  glass       clear, refracting what is behind it, tinted through its depth
//                  metal       polished, mirroring the room
//                  sparkling   glitter: metal flakes, each its own tiny mirror, under a clear coat
//                  glimmering  clear glass with a light at its heart: a glow, rays and sparks, under a film of shifting colour
//                  swirling    cool clear glass with a brush stroke of coloured glass bleeding through it, turning slowly
//                  diamond     cut sharp, high index, splitting light into colour (dispersion), glinting
//                  bone        warm ivory, a little worn
//
// Static dice (dieEl) are rendered once per look and size and cached as images; a die in motion (solidEl) is
// rendered live each frame from the rotation the animation gives it. If WebGL isn't available the CSS dice stay.
import { geometry, d4Rest, d4Corners, tTurn, tApply } from './solid.js';
import { shade } from './dicemaps.js';
import { facesOf, faceValue, matOf, PIPS } from '../dice.js';
import * as D from '../data.js';
import { SYMBOLS } from './symbols.js';
import { vsub as sub, vdot as dot, vcross as cross, vnorm as nrm } from '../util.js';

let T = null, Convex = null, ready = null, R3 = null;
export const available = () => !!R3;
// load three.js and set up the renderer (once, on first use)
export function load() {
  if (ready) return ready;
  ready = (async () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') throw new Error('no DOM');
    T = await import('../vendor/three/three.module.min.js');
    Convex = (await import('../vendor/three/addons/ConvexGeometry.js')).ConvexGeometry;
    R3 = init();
  })().catch((e) => { ready = Promise.reject(e); ready.catch(() => {}); throw e; });
  ready.catch(() => {});
  return ready;
}

// ---------- the renderer, the room and the lights ----------
function init() {
  const canvas = document.createElement('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 0.1, 50); camera.position.set(0, 0, 5.6); camera.lookAt(0, 0, 0);
  // the room the dice reflect: dark, with a warm softbox overhead and neon strips round it (pink, cyan, gold)
  const room = new T.Scene(); room.add(new T.Mesh(new T.BoxGeometry(12, 12, 12), new T.MeshBasicMaterial({ color: 0x3d3150, side: T.BackSide })));
  const panel = (w, hgt, color, k, pos, look) => { const m = new T.Mesh(new T.PlaneGeometry(w, hgt), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(...look); room.add(m); };
  panel(7, 4, 0xfff3e2, 6, [-1.5, 5.5, 2], [0, 0, 0]);    // the softbox overhead, a little to the left
  panel(10, 6, 0x9a8ab4, 2.6, [0, 0, -5.8], [0, 0, 0]);    // a dim wall behind (what clear dice see through themselves)
  panel(4, 6, 0xffe6cf, 2.5, [-5.5, 1, 3], [0, 0, 0]);  // a broad window of light to one side
  panel(0.35, 6, 0xff5fd2, 5, [-5.8, 0, -1], [0, 0, 0]);  // neon strips
  panel(0.35, 6, 0x5fe8ff, 5, [5.8, 0.5, 1], [0, 0, 0]);
  panel(6, 0.3, 0xffc65f, 4, [0, -5.8, -2], [0, 0, 0]);
  panel(12, 11, 0x8c7fa6, 2.4, [0, 0, 5.9], [0, 0, 0]); // a broad soft light behind you: what a polished face turned to you shows
  panel(2, 2, 0xffffff, 9, [3, 3, 5.5], [0, 0, 0]);       // a small hard light: the glint in every polished face
  panel(1.2, 1.2, 0xbfd8ff, 7, [-4, -2, 5], [0, 0, 0]);
  // the rest of the club: a carpet's warm glow underfoot, a row of marquee bulbs, neon signs on the walls, a bar's lit
  // shelves, so whatever is polished has somewhere to be (metal, glass, a glossy hide all show it)
  panel(12, 12, 0x5a2048, 1.2, [0, -5.95, 0], [0, 0, 0]);
  for (let i = 0; i < 14; i++) panel(0.32, 0.32, 0xffd7a0, 11, [-5.2 + i * 0.8, 4.7, -5.7], [0, 0, 0]);
  panel(3.2, 0.22, 0xff4fc8, 6, [-3, 3.2, -5.8], [0, 0, 0]); panel(0.22, 2.2, 0xff4fc8, 6, [-4.5, 2.2, -5.8], [0, 0, 0]);
  panel(2.6, 0.22, 0x4ff0ff, 6, [3.2, 2.4, -5.8], [0, 0, 0]); panel(0.22, 1.8, 0x9b6bff, 6, [5.8, 2.6, -3], [0, 0, 0]);
  for (let i = 0; i < 3; i++) panel(4.5, 0.12, 0xffb35a, 5, [0.5, -1.4 + i * 0.9, -5.85], [0, 0, 0]);
  panel(1.4, 0.6, 0x5fe8ff, 7, [5.8, -2.2, 2.5], [0, 0, 0]); panel(1.2, 0.5, 0xff6fd8, 7, [-5.8, -2.6, 2], [0, 0, 0]);
  const pmrem = new T.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room, 0.015).texture;
  const key = new T.DirectionalLight(0xfff0dc, 2.3); key.position.set(-2.2, 3.2, 4); scene.add(key);
  const rim = new T.DirectionalLight(0x9fd4ff, 0.9); rim.position.set(3, -1.5, -2.5); scene.add(rim);
  return { renderer, scene, camera, canvas };
}

// ---------- the model ----------
const ROUND = { d4: 0.075, d6: 0.11, d8: 0.08, d10: 0.075, d12: 0.07, d20: 0.06 };
const ROUND_MAT = { diamond: 0.3, metal: 0.75, glass: 0.85, bone: 1.35, plastic: 1 };
const fib = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const DIRS = fib(110);
// each face's own axes (as solid.js: u along it, v down it), its centre, and how far its corners reach
function faceFrames(type) {
  return geometry(type).map((f) => { const n = f.n, top = Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, -1, 0], u = nrm(cross(n, top)), v = cross(n, u);
    const c = f.pts.reduce((a, p) => [a[0] + p[0] / f.pts.length, a[1] + p[1] / f.pts.length, a[2] + p[2] / f.pts.length], [0, 0, 0]);
    const R = Math.max(...f.pts.map((p) => Math.hypot(...sub(p, c))));
    // the inscribed radius: the nearest edge to the centre
    const ins = Math.min(...f.pts.map((p, i) => { const q = f.pts[(i + 1) % f.pts.length], e = sub(q, p), t = Math.max(0, Math.min(1, dot(sub(c, p), e) / dot(e, e))); return Math.hypot(...sub(c, [p[0] + e[0] * t, p[1] + e[1] * t, p[2] + e[2] * t])); }));
    return { n, u, v, c, R, ins, d: dot(c, n) }; });
}
const GEOS = new Map();
function roundedGeometry(type, mat) {
  const key = `${type}|${mat}`; if (GEOS.has(key)) return GEOS.get(key);
  const faces = geometry(type), F = faceFrames(type), r = (ROUND[type] || 0.08) * (ROUND_MAT[mat] ?? 1), dmin = Math.min(...F.map((f) => f.d)), s = (dmin - r) / dmin;
  const verts = []; for (const f of faces) for (const p of f.pts) if (!verts.some((q) => Math.hypot(...sub(p, q)) < 1e-6)) verts.push(p);
  const pts = [], origin = new Map(), k3 = (p) => p.map((x) => x.toFixed(5)).join(',');
  for (const v of verts) {
    const c = v.map((x) => x * s), own = F.filter((f) => faces[F.indexOf(f)].pts.some((p) => Math.hypot(...sub(p, v)) < 1e-6)).map((f) => f.n);
    for (const dir of [...own, ...DIRS.filter((d0) => own.some((n) => dot(d0, n) > 0.05))]) { const p = [c[0] + dir[0] * r, c[1] + dir[1] * r, c[2] + dir[2] * r]; pts.push(new T.Vector3(...p)); origin.set(k3(p), c); }
  }
  const g = new Convex(pts), pos = g.attributes.position, nAttr = g.attributes.normal, n = pos.count, uv = new Float32Array(n * 2), atlas = atlasLayout(F.length);
  const P = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)];
  for (let tri = 0; tri < n; tri += 3) {
    const a = P(tri), b = P(tri + 1), c = P(tri + 2), tn = nrm(cross(sub(b, a), sub(c, a)));
    const fi = F.findIndex((f) => dot(f.n, tn) > 0.9995);
    for (let j = 0; j < 3; j++) {
      const i = tri + j, p = P(i);
      if (fi >= 0) { // a flat face: its own normal, and its tile of the atlas
        const f = F[fi], la = dot(sub(p, f.c), f.u), lb = dot(sub(p, f.c), f.v), [tu, tv] = atlas.tile(fi);
        const x = (tu + 0.5 + la / (2 * f.R) * 0.98) / atlas.G, y = (tv + 0.5 + lb / (2 * f.R) * 0.98) / atlas.G;
        uv[i * 2] = x; uv[i * 2 + 1] = 1 - y; nAttr.setXYZ(i, ...f.n);
      } else { // the rounded edges and corners: smooth, from the sphere they were swept with
        const o = origin.get(k3(p)) || [0, 0, 0], d0 = nrm(sub(p, o)); nAttr.setXYZ(i, ...d0);
        const [tu, tv] = atlas.tile(F.length); uv[i * 2] = (tu + 0.5) / atlas.G; uv[i * 2 + 1] = 1 - (tv + 0.5) / atlas.G;
      }
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  // CSS's axes (y down) to three's (y up): mirror y, and turn the triangles round so they still face outward
  g.scale(1, -1, 1); const idx = []; for (let i = 0; i < n; i += 3) idx.push(i, i + 2, i + 1); g.setIndex(idx);
  const out = { g, F, atlas, s }; GEOS.set(key, out); return out;
}
// the atlas: one tile per face, and a plain tile for the edges
function atlasLayout(nFaces) { const G = Math.ceil(Math.sqrt(nFaces + 1)); return { G, tile: (i) => [i % G, Math.floor(i / G)] }; }

// ---------- the faces: labels sunken into each one ----------
// `paint`: on a die you can see through, the pips and numbers are filled with opaque white paint (a clear recess in
// clear glass cannot be read once the die is rolled): the paint blocks the light through it and glows a little.
const LOOK = {
  plastic: { ink: '#1b1622', round: 1 }, glass: { ink: '#ffffff', frost: true, paint: true }, metal: { ink: '#14161c' }, sparkling: { ink: '#2a1a05', flakes: 0.9 },
  glimmering: { ink: '#ffffff', frost: true, flakes: 0.12, paint: true }, swirling: { ink: '#ffffff', frost: true, paint: true }, diamond: { ink: '#ffffff', frost: true, paint: true }, bone: { ink: '#4a3420', grain: true },
};
export const CLEAR = Object.keys(LOOK).filter((k) => LOOK[k].paint); // the see-through materials
const MAPS = new Map();
// A die's face maps are made in three steps, so that the long one (shade: a pass over every pixel of five 1024px
// maps, in dicemaps.js) can be done on another thread when a die is made ready ahead of need (faceMapsAhead, from
// preload) and the page stays free; made on demand (faceMaps) the three run one after another here.
// 1. engrave: the labels drawn on the atlas, and softened: the recess as a height map
function engrave(type, mat, labels, F, atlas) {
  const S = 1024, tile = S / atlas.G, look = LOOK[mat] || LOOK.plastic;
  const hc = document.createElement('canvas'); hc.width = hc.height = S; const hx = hc.getContext('2d'); hx.fillStyle = '#fff'; hx.fillRect(0, 0, S, S); hx.fillStyle = '#000';
  F.forEach((f, i) => {
    const [tu, tv] = atlas.tile(i), cx = (tu + 0.5) * tile, cy = (tv + 0.5) * tile, k = (tile * 0.98) / (2 * f.R) * f.ins * 0.8; // k: the face's inscribed radius in px, less the rounded rim
    const val = String(labels[i] ?? '');
    if (type === 'd4') { // a number at each corner, its top toward the corner: the one at the top point is the roll
      const sc = (tile * 0.98) / (2 * f.R), fsz = k * 0.98; hx.font = `600 ${fsz}px "Rubik", "Inter", "Segoe UI", system-ui, sans-serif`; /* (larger and lighter than the other dice: three numbers share a face) */ hx.textAlign = 'center'; hx.textBaseline = 'middle';
      for (const { p, k: vi } of d4Corners(i)) { const la = dot(sub(p, f.c), f.u) * sc, lb = dot(sub(p, f.c), f.v) * sc, L0 = Math.hypot(la, lb) || 1, t = String(labels[vi] ?? '');
        const far = sc * f.R * 0.37; hx.save(); hx.translate(cx + (la / L0) * far, cy + (lb / L0) * far); /* (each number sits under its own point, well up into the corner, its middle on the line from the face's middle to the point) */ hx.rotate(Math.atan2(la / L0, -lb / L0)); hx.fillText(t, 0, fsz * 0.04);
        if (t === '6' || t === '9') hx.fillRect(-fsz * 0.2, fsz * 0.44, fsz * 0.4, fsz * 0.06); hx.restore(); }
    } else if (type === 'd6' && PIPS[val]) for (const [px, py] of PIPS[val]) { hx.beginPath(); hx.arc(cx + px * k * 0.52, cy + py * k * 0.52, k * 0.17, 0, Math.PI * 2); hx.fill(); }
    else { const fsz = k * (val.length > 2 ? 0.62 : val.length > 1 ? 0.8 : 0.98) * (type === 'd4' ? 0.8 : 1); hx.font = `800 ${fsz}px "Rubik", "Inter", "Segoe UI", system-ui, sans-serif`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
      hx.fillText(val, cx, cy + (type === 'd4' ? k * 0.12 : 0) + fsz * 0.04);
      if (val === '6' || val === '9') hx.fillRect(cx - fsz * 0.22, cy + fsz * 0.46, fsz * 0.44, fsz * 0.08); }
  });
  // soften the recess walls a little (a rounded engraving, not a cut-out)
  const soft = document.createElement('canvas'); soft.width = soft.height = S; const sx = soft.getContext('2d'); sx.filter = `blur(${Math.max(1, tile / (type === 'd4' ? 240 : 110))}px)`; /* (a d4's cut is kept narrow: its numbers are thin) */ sx.drawImage(hc, 0, 0);
  const H = sx.getImageData(0, 0, S, S).data, sharp = hx.getImageData(0, 0, S, S).data;
  return { S, look, H, sharp };
}
// 3. the shaded pixels as textures
function texturesOf(S, px) {
  const cv = (data) => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(data, S, S), 0, 0); return c; };
  const tex = (cv, srgb) => { const t = new T.CanvasTexture(cv); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
  return { map: tex(cv(px.C), true), normalMap: tex(cv(px.N), false), roughnessMap: tex(cv(px.Rg), false), ...(px.Pt ? { paintMap: tex(cv(px.Pt), true), transmissionMap: tex(cv(px.Tr), false) } : {}) };
}
const mapsKey = (type, mat, labels, base) => `${type}|${mat}|${labels.join(',')}|${base}`;
const shadeArgs = (e, base) => [e.H, e.sharp, e.S, { flakes: e.look.flakes || 0, frost: !!e.look.frost, grain: !!e.look.grain, paint: !!e.look.paint }, hexRGB(base), e.look.ink ? hexRGB(e.look.ink) : null];
function faceMaps(type, mat, labels, F, atlas, base) {
  const key = mapsKey(type, mat, labels, base); if (MAPS.has(key)) return MAPS.get(key);
  const e = engrave(type, mat, labels, F, atlas), out = texturesOf(e.S, shade(...shadeArgs(e, base))); MAPS.set(key, out); return out;
}
// the same, ahead of need and off this thread: step 1 and step 3 are each a paced piece here (pace: see preload), step 2
// is a worker's. Where there is no worker it is done here, as faceMaps does it.
let shader = null, asked = 0; const waiting = new Map();
function shadeElsewhere(args) {
  try {
    if (shader === null) { shader = new Worker(new URL('./dicemaps.worker.js', import.meta.url), { type: 'module' });
      shader.onmessage = ({ data }) => { waiting.get(data.id)?.(data.px); waiting.delete(data.id); };
      shader.onerror = () => { shader = false; for (const [, done] of waiting) done(null); waiting.clear(); }; }
    if (!shader) return Promise.resolve(null);
    return new Promise((done) => { const id = ++asked; waiting.set(id, done); shader.postMessage({ id, args }, [args[0].buffer, args[1].buffer]); });
  } catch { shader = false; return Promise.resolve(null); }
}
async function faceMapsAhead(d, labels, pace) {
  const L = lookOf(d), key = mapsKey(d.type, L.mat, labels, L.base); if (MAPS.has(key)) return 0;
  let t0 = performance.now(); const { F, atlas } = roundedGeometry(d.type, L.mat), e = engrave(d.type, L.mat, labels, F, atlas);
  const sent = shadeElsewhere(shadeArgs(e, L.base)), took = performance.now() - t0; let px = await sent;
  await pace(took, 'die-maps'); t0 = performance.now();
  if (!px) px = shade(...shadeArgs(engrave(d.type, L.mat, labels, F, atlas), L.base)); // (no worker: here after all, from a fresh engraving, the first having been handed over)
  if (!MAPS.has(key)) MAPS.set(key, texturesOf(e.S, px));
  return performance.now() - t0;
}
const hexRGB = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || '') || [0, 'e8e2d4']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };

// ---------- materials ----------
const hi = (c, t) => new T.Color(c).lerp(new T.Color(0xffffff), t);
// a cloth's own sheen: its colour lifted toward a paler shade of itself, never to white (black silk shines a soft
// charcoal, red silk a brighter red): the light it catches is in its dye
const lift = (c, t) => { const k = new T.Color(c), hsl = k.getHSL({}); return k.setHSL(hsl.h, hsl.s, hsl.l + Math.max(0, 0.62 - hsl.l) * t * 0.55); };
// (a grain's own roughness map holds the roughness itself, so the material's is 1 under it)
// (the clear coat over a surface lies on the same relief as the surface itself: its shine follows the highs and
// leaves the lows and the slopes turned away, as the colour's does; three.js gives the coat a flat surface otherwise)
function material(mat, maps, base) { const m = materialOf(mat, maps, base); if (maps.grained) { m.roughness = 1; m.aoMapIntensity = 1; }
  if (m.normalMap && m.clearcoat > 0) { m.clearcoatNormalMap = m.normalMap; m.clearcoatNormalScale = m.normalScale.clone(); }
  return m; }
function materialOf(mat, maps, base) {
  // (a drink's colour may carry its own alpha, #rrggbbaa: how much of the colour there is in it, down to none, clear)
  let alpha = 1; if (typeof base === 'string' && /^#[0-9a-f]{8}$/i.test(base)) { alpha = parseInt(base.slice(7), 16) / 255; base = base.slice(0, 7); }
  const c = new T.Color(base), common = { map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap, aoMap: maps.aoMap || null, normalScale: new T.Vector2(1, 1),
    ...(maps.paintMap ? { transmissionMap: maps.transmissionMap, emissive: new T.Color(0xffffff), emissiveMap: maps.paintMap, emissiveIntensity: 0.6 } : {}) };
  switch (mat) {
    // liquids: one you see through (it takes its colour with depth, as a drink does in its glass), and one you do not (milk, cream)
    // (the paler it is, the clearer: water is all but clear, and shines with what it reflects)
    // (less of its colour, alpha below 1: it tints less with depth, down to none: clear as water, the glass behind it bent through it)
    case 'liquid': { const pale = 1 - (1 - (c.r + c.g + c.b) / 3) * alpha; return new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, transmission: 1, thickness: 0.8, ior: 1.33, roughness: 0, attenuationColor: alpha > 0.02 ? c : new T.Color(0xffffff), attenuationDistance: Math.min(80, (0.35 + pale ** 3 * 2.5) / Math.max(0.02, alpha) ** 1.3), specularIntensity: 1, ...(alpha < 1 ? { transparent: true, opacity: 0.3 + 0.7 * alpha, depthWrite: false } : {}), clearcoat: alpha >= 1 ? 1 : 0.3 + 0.7 * alpha, clearcoatRoughness: 0.01, envMapIntensity: alpha >= 1 ? 1.6 + pale * 1.2 : 0.7 + 0.9 * alpha }); } // (a clear drink shines only as water does: faintly, the room seen through it)
    // fine foam: a matte, soft-edged froth (a drink's smooth head)
    case 'foam': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.88, sheen: 0.7, sheenRoughness: 0.6, sheenColor: lift(c, 0.5) });
    case 'cream': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5, sheenColor: c, ...(alpha < 1 ? { transmission: 1 - alpha, thickness: 0.8, ior: 1.33 } : {}) });
    // a liquid you cannot see through that turns from white to a colour and back, a new colour each time, and a
    // glossy one in its own colour (a syrup, a shot sunk in a drink: drawn so it shows through a clear drink round it)
    // (its tint: what a drawing of it sets, frame by frame; see ui/drink3d.js)
    case 'chromatic': { const m = new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 800], sheen: 1, sheenColor: new T.Color(0xffffff), envMapIntensity: 2 }); m.userData.chromatic = true; return m; }
    case 'syrup': return new T.MeshPhysicalMaterial({ ...common, ...(alpha < 1 ? { transmission: 1 - alpha, thickness: 0.8, ior: 1.4 } : {}), color: rich(base), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, emissive: rich(base).multiplyScalar(0.35), sheen: 0.4, sheenColor: hi(c, 0.5), envMapIntensity: 1.8 });
    // ice: water frozen clear, its inside crazed with fine cracks and caught bubbles (its relief: GRAIN.ice), bright where
    // it meets the light and cool where it does not (it is drawn as solid, so it shows through the clear drink it floats in)
    // a cut gem: faceted, its own colour all through, fire in its facets (seen through a clear drink as ice is)
    case 'gem': return refracting(new T.MeshPhysicalMaterial({ ...common, color: new T.Color(c).multiplyScalar(0.5), metalness: 0.25, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 3.2, iridescence: 0.8, iridescenceIOR: 2.0, iridescenceThicknessRange: [200, 700], flatShading: true }), c, 2.42);
    case 'ice': return refracting(new T.MeshPhysicalMaterial({ ...common, color: new T.Color(c).multiplyScalar(0.12), metalness: 0, roughness: 0.01, clearcoat: 1, clearcoatRoughness: 0.01, envMapIntensity: 2.2, iridescence: 0.15, iridescenceIOR: 1.31, normalScale: new T.Vector2(0.55, 0.55) }), c, 1.31);
    case 'glass': return new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, transmission: 1, thickness: 0.9, ior: 1.52, roughness: 0.04, attenuationColor: c, attenuationDistance: 2.2, specularIntensity: 1, clearcoat: 0.4, envMapIntensity: 1.8 });
    // (polished, brushed fine one way, and full of the room: its lights, its neon, its floor)
    case 'metal': return new T.MeshPhysicalMaterial({ ...common, color: new T.Color(c).lerp(new T.Color(0xffffff), 0.3), metalness: 1, roughness: 0.14, envMapIntensity: 2.7, clearcoat: 0.5, clearcoatRoughness: 0.04, normalScale: new T.Vector2(0.18, 0.18) });
    case 'sparkling': return new T.MeshPhysicalMaterial({ ...common, color: c, metalness: 0.9, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 });
    // (clear enough to see the light at its heart, with a film of colour that shifts as it turns: not frosted like ice)
    case 'glimmering': return new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, transmission: 0.94, thickness: 0.6, ior: 1.2, roughness: 0.12, attenuationColor: c, attenuationDistance: 2.2, emissive: rich(base).multiplyScalar(0.14), iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 620], clearcoat: 1, clearcoatRoughness: 0.03 });
    // (a low index and little depth: the stroke inside is seen where it is, from every side, not thrown off to one edge)
    case 'swirling': return new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, transmission: 1, thickness: 0.35, ior: 1.12, roughness: 0.03, attenuationColor: new T.Color(0xe6f3ff), attenuationDistance: 4, clearcoat: 1, clearcoatRoughness: 0.02 });
    case 'diamond': return new T.MeshPhysicalMaterial({ ...common, color: 0xffffff, transmission: 1, thickness: 0.8, ior: 2.42, dispersion: 1.2, roughness: 0, specularIntensity: 1, envMapIntensity: 3, iridescence: 0.25, iridescenceIOR: 1.6 });
    case 'bone': return new T.MeshPhysicalMaterial({ ...common, color: maps.map ? 0xffffff : c, roughness: 0.55, sheen: 0.5, sheenColor: new T.Color(0xfff2d6), clearcoat: 0.15, clearcoatRoughness: 0.4 });
    // cloth and hide: the weave or grain is the surface's own relief (maps.normalMap from grainMap), the colour its dye
    case 'leather': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35, sheen: 0.25, sheenColor: lift(c, 0.4), normalScale: new T.Vector2(0.9, 0.9) });
    // fine leather: smooth and supple, as clothes are made of: a fine tight grain, a soft sheen
    case 'nappa': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.35, sheenColor: lift(c, 0.35), normalScale: new T.Vector2(0.55, 0.55) });
    case 'suede': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 1, sheen: 1, sheenRoughness: 0.9, sheenColor: lift(c, 0.5), normalScale: new T.Vector2(0.5, 0.5) });
    case 'velvet': return new T.MeshPhysicalMaterial({ ...common, color: new T.Color(c).multiplyScalar(0.55), roughness: 1, sheen: 1, sheenRoughness: 0.35, sheenColor: lift(c, 0.55), normalScale: new T.Vector2(0.35, 0.35) });
    // silk: a soft lustre in its own colour (a sheen of its dye, a little brighter where the light runs along the weave),
    // not a plastic's white glare: its specular is weak and tinted, its reflections of the room faint
    case 'silk': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.5, sheen: 1, sheenRoughness: 0.4, sheenColor: lift(c, 0.8), specularIntensity: 0.45, specularColor: lift(c, 0.7), anisotropy: 0.35, anisotropyRotation: 0.6, envMapIntensity: 0.8, normalScale: new T.Vector2(0.12, 0.12) });
    case 'denim': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.9, sheen: 0.4, sheenColor: lift(c, 0.6), normalScale: new T.Vector2(1.2, 1.2) });
    case 'canvas': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.95, sheen: 0.2, sheenColor: lift(c, 0.5), normalScale: new T.Vector2(1.3, 1.3) });
    case 'wool': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 1, sheen: 0.9, sheenRoughness: 0.8, sheenColor: lift(c, 0.45), normalScale: new T.Vector2(0.9, 0.9) });
    case 'paper': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.82, sheen: 0.15, sheenColor: lift(c, 0.6), normalScale: new T.Vector2(0.35, 0.35) });
    // the exotic hides: glossy, the scales standing up in the light (their relief), their tops polished and their seams dull
    case 'croc': return new T.MeshPhysicalMaterial({ ...common, map: toneMap('croc'), color: c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.8, sheen: 0.3, sheenColor: lift(c, 0.4), normalScale: new T.Vector2(1, 1) });
    case 'snake': return new T.MeshPhysicalMaterial({ ...common, map: toneMap('snake'), color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.8, iridescence: 0.4, iridescenceIOR: 1.5, normalScale: new T.Vector2(1, 1) });
    // dragonhide: scales like a reptile's but thicker, a sheen of colour moving over them, their tops worn bright
    case 'dragon': return new T.MeshPhysicalMaterial({ ...common, map: toneMap('dragon'), color: c, roughness: 0.2, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.9, iridescence: 0.7, iridescenceIOR: 1.7, iridescenceThicknessRange: [250, 700], sheen: 0.4, sheenColor: lift(c, 0.5) });
    // duct tape: a silvery coating, half shiny, over a cloth scrim that shows through it
    case 'tape': return new T.MeshPhysicalMaterial({ ...common, map: toneMap('tape'), color: c, metalness: 0.32, roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.95 });
    case 'fur': return new T.MeshPhysicalMaterial({ ...common, color: new T.Color(c).multiplyScalar(0.7), roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: lift(c, 0.5), normalScale: new T.Vector2(1.8, 1.8) });
    case 'vinyl': return new T.MeshPhysicalMaterial({ ...common, color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.7, normalScale: new T.Vector2(0.15, 0.15) });
    default: return new T.MeshPhysicalMaterial({ ...common, color: maps.map ? 0xffffff : c, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.12, sheen: 0.15, sheenColor: new T.Color(0xffffff) });
  }
}
// The swirl inside a swirling die: coloured glass drawn through clear glass like a brush stroke in three dimensions.
// Each stroke is a flattened band that wanders through the die, twisting as it goes, wide in its middle and thinning
// to nothing at both ends, deepest in colour along its middle and paling toward its edges and its ends, where it
// bleeds into the clear; thinner, paler wisps trail beside it.
// a colour at full strength (a swirling die's own colour is the pale cast of the whole die: the stroke in it is the dye itself)
const rich = (c) => { const k = new T.Color(c), hsl = k.getHSL({}); return k.setHSL(hsl.h, Math.max(hsl.s, 0.85), Math.min(hsl.l, 0.5)); };
function stroke(seed, wide, tint, pale) {
  const N = 72, M = 14, pos = [], col = [], idx = [], deep = rich(tint), thin = rich(tint).lerp(new T.Color(0xeaf4ff), 0.72), at = (t) => new T.Vector3(0.36 * Math.sin(t * 4.1 + seed * 2.3) + 0.12 * Math.sin(t * 9.7 + seed), (t - 0.5) * 1.08 + 0.07 * Math.sin(t * 7.3 + seed * 1.7), 0.34 * Math.sin(t * 3.3 + seed * 4.1 + 1.2) + 0.1 * Math.cos(t * 11 + seed));
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t), tan = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize(), ref = Math.abs(tan.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const nrm = new T.Vector3().crossVectors(tan, ref).normalize(), bin = new T.Vector3().crossVectors(tan, nrm), tw = t * 4.4 + seed, w = wide * Math.sin(Math.PI * t) ** 0.7 * (0.62 + 0.38 * Math.sin(t * 13 + seed * 3)), th = w * 0.2;
    const a = nrm.clone().multiplyScalar(Math.cos(tw)).addScaledVector(bin, Math.sin(tw)), b = nrm.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(bin, Math.cos(tw));
    for (let j = 0; j < M; j++) { const u = (j / M) * Math.PI * 2, q = p.clone().addScaledVector(a, Math.cos(u) * w).addScaledVector(b, Math.sin(u) * th); pos.push(q.x, q.y, q.z);
      const k = new T.Color(deep).lerp(thin, Math.min(1, pale + Math.abs(Math.cos(u)) ** 2 * 0.75 + (1 - Math.sin(Math.PI * t)) * 0.6)); col.push(k.r, k.g, k.b); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * M + j, k2 = i * M + ((j + 1) % M); idx.push(k, k2, k + M, k2, k2 + M, k + M); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// The light inside a glimmering die: a bright heart, a glow thinning away round it, rays reaching out from it, and
// sparks scattered through the glass, all turning slowly so they catch and lose the eye.
function glimmer(scale, tint) {
  const g = new T.Group(), c = rich(tint), white = new T.Color(0xffffff), lit = (k, opacity = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).lerp(white, k), opacity, alphaHash: opacity < 1 });
  g.add(new T.Mesh(new T.SphereGeometry(0.17, 20, 14), lit(0.8)));
  for (const [rad, op] of [[0.27, 0.5], [0.4, 0.24], [0.56, 0.1]]) g.add(new T.Mesh(new T.SphereGeometry(rad, 20, 14), lit(0.35, op)));
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), dir = () => new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
  for (let i = 0; i < 16; i++) { const len = 0.5 + rnd() * 0.42, ray = new T.Mesh(new T.ConeGeometry(0.02 + rnd() * 0.015, len, 5), lit(0.6, 0.7)), d = dir(); ray.geometry.translate(0, len / 2, 0); ray.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().negate()); ray.position.copy(d.multiplyScalar(0.1)); g.add(ray); }
  for (let i = 0; i < 70; i++) { const sp = new T.Mesh(new T.OctahedronGeometry(0.014 + rnd() * 0.022), lit(rnd() < 0.5 ? 1 : 0.5)); sp.position.copy(dir().multiplyScalar(0.25 + rnd() * 0.62)); sp.rotation.set(rnd() * 3, rnd() * 3, 0); g.add(sp); }
  g.scale.setScalar(scale); return g;
}
// what turns inside a die of a material, if anything does
const insideOf = (mat, scale, tint) => (mat === 'swirling' ? swirl(scale, tint) : mat === 'glimmering' ? glimmer(scale * 0.86, tint) : null);
function swirl(scale, tint) {
  const g = new T.Group(), glass = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: rich(tint).multiplyScalar(0.16), side: T.DoubleSide });
  for (const [seed, wide, pale] of [[0.4, 0.3, 0], [0.75, 0.11, 0.35], [2.9, 0.2, 0.15], [3.3, 0.08, 0.45], [5.2, 0.14, 0.3]]) /* strokes enough to fill well over half the inside */ g.add(new T.Mesh(stroke(seed, wide, tint, pale), glass));
  g.scale.setScalar(scale); return g;
}

// a die's look: its material and colour, and the labels its faces carry
const lookOf = (d) => { const mat = matOf(d); return { mat: LOOK[mat] ? mat : 'plastic', base: mat === 'diamond' ? '#ffffff' : mat === 'glass' || mat === 'glimmering' || mat === 'swirling' ? '#ffffff' : D.MATERIALS[mat]?.color || '#e8e2d4', tint: D.MATERIALS[mat]?.color || '#e8e2d4' }; };
// A body of geometry `g` made of a material: what every die is, and every other thing made of the same materials
// (ui/gear3d.js: wallets, jackets). A clear one shows its own far faces through itself: a mirror-bright shell of them
// inside, which the front refracts.
const SEE_THROUGH = ['glass', 'diamond', 'glimmering', 'swirling', 'liquid'];
// A vessel: a thin wall of a clear material round something else that is clear (a glass round its drink). The renderer
// shows nothing clear through a clear body, so a vessel's wall is drawn as a sheer film over what it holds: the
// material's colour and shine, laid on after its contents.
const vesselOf = (mat, tint) => new T.MeshPhysicalMaterial({ color: mat === 'diamond' ? 0xffffff : new T.Color(tint).lerp(new T.Color(0xffffff), 0.7), transparent: true, opacity: mat === 'diamond' ? 0.34 : 0.2, roughness: mat === 'glimmering' ? 0.25 : 0.02, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: mat === 'diamond' ? 4 : 2.4, iridescence: mat === 'diamond' || mat === 'glimmering' ? 1 : 0, iridescenceIOR: 1.8, side: T.DoubleSide, depthWrite: false });
// A solid that looks clear (ice): what is drawn through it is the room seen through it, bent by its index (looked up in
// the room's reflections along the refracted ray, tinted), with its own reflections over that. It stays a solid, so it
// shows through a clear drink it floats in, which a body that is really clear would not.
function refracting(m, tint, ior) {
  const k = new T.Color(tint);
  m.onBeforeCompile = (sh) => { sh.uniforms.seeTint = { value: k };
    sh.fragmentShader = 'uniform vec3 seeTint;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#ifdef ENVMAP_TYPE_CUBE_UV
      vec3 seeDir = normalize(vViewPosition); vec3 bent = inverseTransformDirection(refract(-seeDir, normal, ${(1 / ior).toFixed(3)}), viewMatrix);
      vec3 through = textureCubeUV(envMap, envMapRotation * bent, 0.12).rgb * seeTint;
      float face = pow(abs(dot(seeDir, normal)), 0.5); outgoingLight = mix(outgoingLight, through * 0.95 + outgoingLight * 0.45, 0.88 * face) + seeTint * pow(1.0 - face, 2.5) * 0.75;
      #endif
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'refracting'; return m;
}
// how much a surface turns away from you, in a shader: 0 face on, 1 edge on (what makes glass look thick at its edges)
const FRESNEL = 'float edgeOn = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6);';
const atEdges = (m, how) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${FRESNEL}\n${how}`); }; m.customProgramCacheKey = () => how; return m; };
// A vessel. Round something you cannot see through (a creamy drink, an opaque one, nothing at all) a clear vessel is
// its real material, refracting what it holds (a diamond splitting it into colour). Round a clear drink (which is
// itself drawn refracting what is in it, and nothing clear shows through anything clear) it is drawn in two films
// over the drink: its tint, deepening toward its edges as thick glass does, and what it reflects (added, strongest at
// the edges, faint face on), so the drink shows through as it should and the glass still has its weight and shine.
export function vesselBody(g, mat, tint, clearInside, shell) {
  const grp = new T.Group();
  if (!SEE_THROUGH.includes(mat) || mat === 'liquid') { grp.add(new T.Mesh(g, material(mat, grained(mat), tint))); return grp; }
  // (the very material a die of it is made of, its cut and all)
  // (and its brilliance: the far side of its outside, shell, a mirror from within, as a die's is)
  if (!clearInside) { if (shell) grp.add(mirrorShell(shell, mat, tint)); grp.add(new T.Mesh(g, material(mat, grained(mat), tint))); return grp; }
  const pale = new T.Color(tint).lerp(new T.Color(0xffffff), 0.6), film = atEdges(new T.MeshPhysicalMaterial({ color: mat === 'diamond' ? 0xffffff : pale, emissive: pale.clone().multiplyScalar(0.5), transparent: true, opacity: 0.06, roughness: 0.02, depthWrite: false, iridescence: mat === 'diamond' ? 0.7 : 0, iridescenceIOR: 1.6 }), 'gl_FragColor.a = clamp(gl_FragColor.a + edgeOn * 0.34, 0.0, 0.5);');
  // (added light: its alpha is its brightness, so over nothing it is a reflection and not a dark pane)
  const shine = atEdges(new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: mat === 'glimmering' ? 0.2 : 0.02, envMapIntensity: mat === 'diamond' ? 1.6 : 1.1, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }), 'gl_FragColor.rgb *= mix(0.07, 0.95, edgeOn); gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);');
  for (const [m, o] of [[film, 2], [shine, 3]]) { const mesh = new T.Mesh(g, m); mesh.renderOrder = o; grp.add(mesh); }
  return grp;
}
// what makes a clear solid brilliant: its far side, from within, a mirror (drawn under its clear front)
function mirrorShell(g, mat, tint, normalMap = grainMap(mat)) { const inner = new T.Mesh(g, new T.MeshPhysicalMaterial({ side: T.BackSide, color: mat === 'diamond' ? 0xffffff : new T.Color(tint).lerp(new T.Color(0xffffff), 0.5), metalness: 1, roughness: mat === 'glimmering' ? 0.16 : 0.03, envMapIntensity: mat === 'diamond' ? 4 : 2.2, emissive: mat === 'glimmering' ? rich(tint).multiplyScalar(0.3) : new T.Color(mat === 'diamond' ? 0x3a3550 : 0x20283a), normalMap })); inner.renderOrder = -1; return inner; }
function bodyOf(g, mat, tint, maps, vessel) {
  const grp = new T.Group();
  if (vessel && SEE_THROUGH.includes(mat)) { const m = new T.Mesh(g, vesselOf(mat, tint)); m.renderOrder = 2; grp.add(m); return grp; }
  if (mat === 'liquid') { // a drink's depth: its own colour within, lit a little from inside, under the clear surface
    // (as much of it as the drink has colour: none in a clear one, a thin veil in a pale one)
    const al = /^#[0-9a-f]{8}$/i.test(tint) ? parseInt(tint.slice(7), 16) / 255 : 1, tc = al < 1 ? tint.slice(0, 7) : tint;
    const deep = al <= 0.02 ? null : new T.Mesh(g, new T.MeshPhysicalMaterial({ side: T.BackSide, color: rich(tc).lerp(new T.Color(tc), 0.5), roughness: 0.55, metalness: 0, envMapIntensity: 0.5, emissive: rich(tc).multiplyScalar(0.3), ...(al < 1 ? { transparent: true, opacity: al, depthWrite: false } : {}) })); if (deep) deep.renderOrder = -1; if (deep) grp.add(deep);
  } else if (SEE_THROUGH.includes(mat)) grp.add(mirrorShell(g, mat, tint, maps.normalMap));
  grp.add(new T.Mesh(g, material(mat, maps, tint))); return grp;
}
const MODELS = new Map();
function model(d, labels) {
  const L = lookOf(d), key = `${d.type}|${L.mat}|${labels.join(',')}`; if (MODELS.has(key)) return MODELS.get(key);
  const { g, F, atlas, s } = roundedGeometry(d.type, L.mat), maps = faceMaps(d.type, L.mat, labels, F, atlas, L.base);
  const grp = bodyOf(g, L.mat, L.tint, maps);
  { const sw = insideOf(L.mat, s * 1.08, L.tint); if (sw) { grp.add(sw); grp.userData.swirl = sw; } }
  grp.matrixAutoUpdate = false; MODELS.set(key, grp); return grp;
}

// ---------- a material as a flat surface ----------
// The same materials in the same room and light, as a slab seen face on: what a sign's letters or backing, a card, a
// wallet, a jacket, a symbol or a crown is made of (ui/finish.js). The cloths and hides are materials here too: their
// weave or grain is a relief drawn by GRAIN (a height for each point of a tile, turned into a normal map).
const cell = (x, y, s) => { const n = Math.sin(x * 127.1 * s + y * 311.7 * s) * 43758.5453; return n - Math.floor(n); }; // a steady pseudo-random number for a point
// scattered points (f to a tile, seeded by s1, s2): the distances from (u, v) to the nearest and the next nearest
function near(u, v, f, s1, s2) { const gx = u * f, gy = v * f, ix = Math.floor(gx), iy = Math.floor(gy); let d1 = 9, d2 = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const d = Math.hypot(gx - (ix + a + cell(ix + a, iy + b, s1)), gy - (iy + b + cell(iy + b, ix + a, s2))); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return [d1, d2]; }
// Scales that lap: in offset rows (f across a tile, R rows down it), each a fingernail of W columns wide and L rows long
// (longer than a row, so its tip lies over the bases of the two below), rounded at its base, its sides closing to a
// tip (point: 0 rounded, 1 sharp). The scales of a row higher up lie over those lower down, so a point is on the
// first scale, from the top, that covers it. Each rises from where it comes out from under the ones above to its free
// tip, rounded across, with a ridge (keel) down its middle; each a little different.
function lapped(u, v, { f, R, L, W, keel, point, seed }) {
  const X = u * f, Y = v * R, j0 = Math.floor(Y);
  for (let j = j0 - Math.ceil(L) - 1; j <= j0 + 1; j++) { const off = (((j % 2) + 2) % 2) * 0.5, base = j - L / 2 + 0.5, t = (Y - base) / L; if (t < 0 || t > 1) continue;
    let best = null; for (const i of [Math.round(X - off) - 1, Math.round(X - off), Math.round(X - off) + 1]) { const dx = X - (i + off); if (!best || Math.abs(dx) < Math.abs(best[0])) best = [dx, i]; }
    const [dx, i] = best, close = t < 0.45 ? 1 : 1 - ((t - 0.45) / 0.55) ** (2 - point), hw = (W / 2) * Math.max(0, close) ** (0.5 + point * 0.3); if (Math.abs(dx) >= hw) continue;
    const a = Math.abs(dx) / hw, own = cell(((i % f) + f) % f, ((j % R) + R) % R, seed);
    return (0.22 + 0.78 * t ** 1.3) * (1 - 0.35 * a * a) * (0.88 + 0.12 * own) + keel * (1 - a) * t + 0.06 * Math.min(1, (1 - a) * 6); }
  return 0;
}
const GRAIN = {
  // pebbles: the distance to the nearest of scattered points
  leather: (u, v) => { let h = 1; for (let k = 0; k < 3; k++) h = Math.min(h, near(u, v, 9 + k * 7, 1 + k, 2 + k)[0] * (1 + k * 0.6)); return h; },
  // fine leather: tiny shallow pores close together and the faint crinkle of a supple hide, nothing pebbled
  nappa: (u, v) => 0.75 * Math.min(1, near(u, v, 46, 31, 37)[0] * 1.6) + 0.25 * near(u, v, 14, 33, 39)[0],
  suede: (u, v) => cell(Math.floor(u * 180), Math.floor(v * 180), 1) * 0.5,
  velvet: (u, v) => cell(Math.floor(u * 220), Math.floor(v * 90), 3) * 0.35,
  silk: (u, v) => 0.5 + 0.12 * Math.sin((u * 2 + v) * Math.PI * 2 * 90), // a satin weave: fine floats running one way, too fine to see but in how it catches the light (no broad waves: those would be light painted on)
  denim: (u, v) => 0.5 + 0.5 * Math.sin((u + v) * Math.PI * 2 * 40) + cell(Math.floor(u * 160), Math.floor(v * 160), 5) * 0.3, // a diagonal twill
  canvas: (u, v) => Math.max(Math.abs(Math.sin(u * Math.PI * 34)), Math.abs(Math.sin(v * Math.PI * 34))), // a plain weave
  wool: (u, v) => cell(Math.floor(u * 70 + Math.sin(v * Math.PI * 12) * 2), Math.floor(v * 70), 7) * 0.6 + cell(Math.floor(u * 200), Math.floor(v * 200), 9) * 0.4,
  vinyl: (u, v) => 0.5 + 0.03 * Math.sin(u * Math.PI * 20) * Math.sin(v * Math.PI * 20),
  paper: (u, v) => cell(Math.floor(u * 240), Math.floor(v * 240), 15) * 0.4 + cell(Math.floor(u * 60), Math.floor(v * 60), 17) * 0.3, // a fine tooth
  // crocodile: rows of big scales, squarish but each its own width (five to seven to a row, the seams between them
  // wandering), raised with rounded shoulders and a low dome, deep seams between, fine creases and pores on them
  croc: (u, v) => { const f = 6, gy = v * f + 0.06 * Math.sin(u * Math.PI * 4 + Math.floor(v * f)), row = ((Math.floor(gy) % f) + f) % f, fy = gy - Math.floor(gy), cols = 5 + Math.floor(cell(row, 3, 43) * 3);
    const gx = u * cols + cell(row, 9, 47), i = Math.floor(gx), seam = (k) => k + (cell(row, ((k % cols) + cols) % cols, 49) - 0.5) * 0.36;
    const l = seam(i) > gx ? seam(i - 1) : seam(i), r = seam(i) > gx ? seam(i) : seam(i + 1), ex = Math.min(gx - l, r - gx) / cols, ey = Math.min(fy, 1 - fy) / f, d = Math.min(ex, ey) * f;
    const sh = Math.min(1, d / 0.17), dome = Math.min(1, ex * cols * 2) * Math.min(1, ey * f * 2);
    return sh * sh * (3 - 2 * sh) * (0.8 + 0.2 * dome) - cell(Math.floor(u * 300), Math.floor(v * 300), 33) * 0.05 - 0.03 * Math.abs(Math.sin(u * 90 + v * 40)) * sh; },
  // snakeskin: rows of small scales shaped like fingernails, each lapping over the base of the ones below it (see lapped)
  snake: (u, v) => lapped(u, v, { f: 7, R: 14, L: 2.5, W: 1.12, keel: 0.08, point: 0.45, seed: 61 }),
  // dragonhide: the same, scales twice the size, thick and ridged down the middle, pointed, with a rough tooth on them
  dragon: (u, v) => lapped(u, v, { f: 4, R: 8, L: 2.7, W: 1.2, keel: 0.32, point: 0.85, seed: 71 }) - cell(Math.floor(u * 260), Math.floor(v * 260), 73) * 0.04,
  // duct tape: the cloth scrim in it, a fine square weave pressed through its coating, the threads one way stronger
  // (and it is made of strips laid across, one a tile, each overlapping the one before: its edge standing up off the
  // strip under it, a little ragged, settling flat over the next few px)
  tape: (u, v) => { const t = (v + 0.004 * Math.sin(u * Math.PI * 2 * 3) + 0.002 * Math.sin(u * Math.PI * 2 * 11) + 1) % 1, lap = t < 0.1 ? 1 - (t / 0.1) ** 0.7 : 0;
    return 0.35 + 0.5 * lap + 0.09 * scrim(u, v) + cell(Math.floor(u * 180), Math.floor(v * 180), 77) * 0.005; },
  // metal: brushed, fine lines running one way
  metal: (u, v) => cell(Math.floor(u * 3), Math.floor(v * 512), 31) * 0.35 + cell(Math.floor(u * 9), Math.floor(v * 1024), 37) * 0.15,
  fur: (u, v) => cell(Math.floor(u * 150 + v * 22), Math.floor(v * 14), 19) * 0.8 + 0.2 * Math.sin(u * 300), // long hair lying one way
  sparkling: (u, v) => cell(Math.floor(u * 256), Math.floor(v * 256), 11) * 0.9, // flakes: every point tips its own way
  glimmering: (u, v) => cell(Math.floor(u * 256), Math.floor(v * 256), 13) * 0.3,
  // ice: the edges of frozen cells (cracks), and small round pits where bubbles were caught
  ice: (u, v) => { const [d1, d2] = near(u, v, 5, 21, 23);
    const crack = Math.min(1, (d2 - d1) * 6), pit = cell(Math.floor(u * 40), Math.floor(v * 40), 29) > 0.93 ? 0.4 : 0; return crack * 0.7 + 0.3 - pit; },
};
// Every grain's relief is a height over its tile, worked out once and scaled to run 0 (its lowest) to 1 (its highest),
// and every map a surface takes from it agrees with it: its normals (how it catches the light), its roughness (polished
// where it stands up and is rubbed, duller down in its seams and pores), its hollows (where the room's light reaches
// less) and, for the hides, its colour (a little deeper in the seams).
// (canvas rows run down, a texture's v up: a rise toward a lower row is a rise toward smaller v)
// a canvas as a texture tiled over a surface (as a grain is)
// (every grain at three times the size it once was, GRAIN_N px a tile so it is as crisp: big enough to read as itself)
const GRAIN_N = 768, GRAIN_REPEAT = 1.6 / 3;
// (a grain may be drawn bigger: duct tape, whose tile is one strip of tape)
const TILE = { tape: 1.3 };
const tiled = (cv, mat) => { const tex = new T.CanvasTexture(cv), k = GRAIN_REPEAT * (TILE[mat] || 1); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(k, k); tex.anisotropy = 8; return tex; };
const HEIGHTS = new Map();
function heightOf(mat) {
  if (HEIGHTS.has(mat)) return HEIGHTS.get(mat);
  const N = GRAIN_N, raw = new Float32Array(N * N), H = new Float32Array(N * N), f = GRAIN[mat]; let lo = Infinity, hi = -Infinity;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = f(x / N, y / N); raw[y * N + x] = k; if (k < lo) lo = k; if (k > hi) hi = k; }
  const span = hi - lo || 1; for (let i = 0; i < H.length; i++) H[i] = (raw[i] - lo) / span;
  // (H: 0 to 1, for where it is high or low; raw: as the grain draws it, for how steep it is: a faint ripple stays faint)
  const out = { H, raw }; HEIGHTS.set(mat, out); return out;
}
// how deep each grain's relief stands (its slope at full height, per tile), how rough its high and its low points are,
// and how much its hollows are shut away from the light
const BUMP = { dragon: 3.4, tape: 1.3, leather: 1.5, nappa: 0.45, suede: 0.7, velvet: 0.6, silk: 0.5, denim: 1.1, canvas: 0.9, wool: 0.6, vinyl: 0.5, paper: 0.7, croc: 3.4, snake: 2.6, metal: 0.6, fur: 1.4, sparkling: 1.5, glimmering: 0.5, ice: 1.4 };
const ROUGH = { dragon: [0.12, 0.62], tape: [0.38, 0.55], leather: [0.36, 0.74], nappa: [0.3, 0.46], suede: [0.92, 1], velvet: [0.9, 1], silk: [0.38, 0.5], denim: [0.8, 0.98], canvas: [0.86, 1], wool: [0.94, 1], vinyl: [0.08, 0.2], paper: [0.76, 0.92],
  croc: [0.08, 0.6], snake: [0.1, 0.5], metal: [0.09, 0.22], fur: [0.9, 1], sparkling: [0.2, 0.42], glimmering: [0.1, 0.16], ice: [0.01, 0.14] };
const HOLLOW = { dragon: 0.65, croc: 0.6, snake: 0.55, leather: 0.35, nappa: 0.1, denim: 0.35, canvas: 0.35, wool: 0.3, fur: 0.4, suede: 0.2, velvet: 0.25, ice: 0.12, sparkling: 0.15 };
const canvasOf = (paint) => { const N = GRAIN_N, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), img = cx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; paint(x, y, img.data, i); img.data[i + 3] = 255; }
  cx.putImageData(img, 0, 0); return cv; };
const GRAINS = new Map();
function grainMap(mat) {
  if (!GRAIN[mat]) return null; if (GRAINS.has(mat)) return GRAINS.get(mat);
  const N = GRAIN_N, H = heightOf(mat).raw, at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)], k = (BUMP[mat] ?? 1) * 2.4 * (N / 256);
  const tex = tiled(canvasOf((x, y, d, i) => { const n = nrm([(at(x - 1, y) - at(x + 1, y)) * k, (at(x, y + 1) - at(x, y - 1)) * k, 1]);
    d[i] = (n[0] * 0.5 + 0.5) * 255; d[i + 1] = (n[1] * 0.5 + 0.5) * 255; d[i + 2] = (n[2] * 0.5 + 0.5) * 255; }), mat);
  GRAINS.set(mat, tex); return tex;
}
// the hollows (red: how much of the room's light reaches in) and the roughness (green) of a grain, in one texture: the
// one material reads both (its aoMap and its roughnessMap)
const SURFS = new Map();
function surfMap(mat) {
  if (!GRAIN[mat] || !ROUGH[mat]) return null; if (SURFS.has(mat)) return SURFS.get(mat);
  const N = GRAIN_N, { H } = heightOf(mat), [top, low] = ROUGH[mat], hol = HOLLOW[mat] ?? 0.2;
  const tex = tiled(canvasOf((x, y, d, i) => { const h = H[y * N + x], up = h * h * (3 - 2 * h); d[i] = (1 - hol * (1 - up)) * 255; d[i + 1] = (low + (top - low) * up) * 255; d[i + 2] = 0; }), mat);
  SURFS.set(mat, tex); return tex;
}
// Duct tape's scrim: the cloth under its coating, a plain weave, each warp thread (along the strip) passing over one
// weft thread and under the next, the weft the other way about; the threads twisted, a little uneven, fewer across
// than along: thin threads with gaps between them. → how much thread is under the coating there (0 between threads to 1 on top of a crossing)
function scrim(u, v) {
  const nu = u * 72 + 0.12 * Math.sin(v * Math.PI * 2 * 3), nv = v * 52 + 0.1 * Math.sin(u * Math.PI * 2 * 5), i = Math.floor(nu), j = Math.floor(nv), fu = nu - i, fv = nv - j;
  const thread = (f) => Math.max(0, 1 - Math.abs(f - 0.5) / 0.19) ** 0.55; // (a thin thread, round on top, its sides sharp to the gap)
  const warp = thread(fu) * (0.55 + 0.45 * Math.cos(Math.PI * (fv - 0.5 + (i % 2)))) * (0.95 + 0.05 * Math.sin((nv + fu) * Math.PI * 6)), // (twisted: its plies show as a slant)
    weft = thread(fv) * (0.55 + 0.45 * Math.cos(Math.PI * (fu - 0.5 + (j % 2) + 1))) * (0.95 + 0.05 * Math.sin((nu + fv) * Math.PI * 6));
  return Math.max(warp, weft) * (0.85 + 0.3 * cell(i, j, 79));
}
// a hide's colour, a little deeper in its seams and pores (multiplying its dye): the relief does the rest, in the light
const TONES = new Map(), TONE = { snake: 0.5, dragon: 0.42 };
function toneMap(mat) {
  if (TONES.has(mat)) return TONES.get(mat); const N = GRAIN_N, { H } = heightOf(mat);
  // (duct tape: a line of grime caught just under the edge of each strip where it overlaps the one before, the
  // edge itself catching a little light; the strip between them even)
  // (and the scrim seen through the coating: its threads a shade darker than the gaps, the coating thinner over them)
  const tape = mat === 'tape' ? (x, y) => { const t = (y / N + 1) % 1; return (t > 0.975 ? 0.62 + (1 - t) * 6 : t < 0.03 ? 1.08 : 0.94) * (1 - 0.1 * scrim(x / N, y / N)); } : null;
  const tex = tiled(canvasOf((x, y, d, i) => { const h = H[y * N + x]; d[i] = d[i + 1] = d[i + 2] = Math.min(255, (tape ? tape(x, y) : (TONE[mat] || 0.7) + (1 - (TONE[mat] || 0.7)) * Math.sqrt(h)) * 255); }), mat); tex.colorSpace = T.SRGBColorSpace; TONES.set(mat, tex); return tex;
}
// the maps a body of a material takes from its grain (if it has one)
// (cloth and hide take no shadow painted into their grain: the light on them is the room's, falling on their relief)
const CLOTH = new Set(['leather', 'nappa', 'croc', 'snake', 'dragon', 'tape', 'suede', 'velvet', 'fur', 'silk', 'denim', 'canvas', 'wool', 'vinyl', 'paper']);
const grained = (mat) => { const sf = surfMap(mat); return { map: null, normalMap: grainMap(mat), roughnessMap: sf, aoMap: CLOTH.has(mat) ? null : sf, grained: !!sf }; };
export const MATERIAL_IDS = [...new Set(['plastic', 'glass', 'metal', 'sparkling', 'glimmering', 'swirling', 'diamond', 'bone', 'liquid', 'cream', 'foam', 'chromatic', 'syrup', 'gem', ...Object.keys(GRAIN)])]; // every material the renderer knows
const SWATCHES = new Map();
// A picture of the material in a colour, as a URL (a data: image), or null where the renderer is not there (the CSS
// look stands). The slab is a little pillowed and turned, so the room's lights run across it as they do a die's face.
export async function swatch(mat, color = '#b9b2c8', px = 192) {
  const key = `${mat}|${color}|${px}`; if (SWATCHES.has(key)) return SWATCHES.get(key);
  const job = (async () => { try { await load(); } catch { return null; }
    const { renderer, scene, camera, canvas } = R3, cut = mat === 'diamond'; let g = new T.PlaneGeometry(3.2, 3.2, cut ? 7 : 40, cut ? 7 : 40); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -0.11 * (x * x + y * y) + (cut ? 0.34 * cell(x * 3.1, y * 2.7, 1) : 0.02 * Math.sin(x * 2.1 + y * 1.3))); }
    if (cut) g = g.toNonIndexed(); g.computeVertexNormals(); // a cut stone: flat facets, each turned its own way
    const clear = ['glass', 'diamond', 'glimmering', 'swirling'].includes(mat), grp = new T.Group();
    const mesh = new T.Mesh(g, material(mat, grained(mat), color)); mesh.rotation.set(-0.16, 0.2, 0);
    // what a clear slab is seen against: a bright foil behind it, in its own tint, as a clear die has its far faces
    if (clear) { const back = new T.Mesh(new T.PlaneGeometry(4, 4, 24, 24), new T.MeshPhysicalMaterial({ color: mat === 'diamond' ? 0xffffff : hi(color, 0.45), metalness: 1, roughness: mat === 'glimmering' ? 0.4 : 0.12, envMapIntensity: mat === 'diamond' ? 3.5 : 2 })); back.position.z = -0.7; back.rotation.set(0.3, -0.35, 0.2); grp.add(back); }
    grp.add(mesh); { const sw = insideOf(mat, 1.5, color); if (sw) { sw.rotation.z = 1.2; sw.position.z = -0.3; grp.add(sw); } }
    scene.add(grp); if (canvas.width !== px || canvas.height !== px) renderer.setSize(px, px, false);
    renderer.render(scene, camera); scene.remove(grp); const url = canvas.toDataURL('image/png'); g.dispose(); return url;
  })();
  SWATCHES.set(key, job); return job;
}

// ---------- marks ----------
// A mark worked into a surface: words and a symbol (look.mark: { text, symbol, how }), each way a craftsman would put
// it there: etched (the shine dulled to a frost: glass, gems, metal), embossed (pressed up out of it), engraved (cut
// down into it, the groove a little darker), or burnt in (charred dark and dry, as a brand on leather). It is drawn
// once as a picture (its relief worked out from how far in from its edge each point is), and laid on a body's own
// material, wherever project(position, normal) puts it (u, v in 0 … 1; none: not there), as the body was made.
export const MARK_HOWS = ['etch', 'emboss', 'engrave', 'burn'];
// a symbol (ui/symbols.js: a centreline in a 24 box, and its lamps) drawn bold, `size` across, centred on (x, y)
export function symbolAt(cx, id, x, y, size) { const S = SYMBOLS[id]; if (!S) return; cx.save(); cx.translate(x - size / 2, y - size / 2); cx.scale(size / 24, size / 24); cx.lineWidth = 2.6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = cx.fillStyle = '#000';
  cx.stroke(new Path2D(S.d)); for (const [a, b] of S.dots || []) { cx.beginPath(); cx.arc(a, b, 1.7, 0, Math.PI * 2); cx.fill(); } cx.restore(); }
const MARKS = new Map();
function markMap(mark) {
  const key = `${mark.text}|${mark.symbol}|${mark.how}|${mark.font}`, face = `${D.FONTS[mark.font] ? `"${D.FONTS[mark.font].family}", ` : ''}Georgia, "Times New Roman", serif`; /* (in the face its look gives it) */ if (MARKS.has(key)) return MARKS.get(key);
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), words = mark.text || '', both = !!(words && SYMBOLS[mark.symbol]);
  if (SYMBOLS[mark.symbol]) symbolAt(cx, mark.symbol, N / 2, both ? N * 0.36 : N / 2, both ? N * 0.5 : N * 0.78);
  if (words) { let size = both ? N * 0.2 : N * 0.34; cx.font = `800 ${size}px ${face}`; const wd = cx.measureText(words).width; if (wd > N * 0.9) { size *= (N * 0.9) / wd; cx.font = `800 ${size}px ${face}`; }
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.fillText(words, N / 2, both ? N * 0.8 : N / 2); }
  const a = cx.getImageData(0, 0, N, N).data, M = new Float32Array(N * N); for (let i = 0; i < M.length; i++) M[i] = a[i * 4 + 3] / 255;
  // (its relief: rising over 4 texels in from its edge, a little blurred so its slopes are smooth)
  const H = new Float32Array(N * N), at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : M[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) t += at(x + dx, y + dy); H[y * N + x] = t / 49; }
  const up = mark.how === 'engrave' ? -1 : mark.how === 'emboss' ? 1 : 0, hAt = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : H[y * N + x]), img = cx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = nrm([(hAt(x - 1, y) - hAt(x + 1, y)) * 3.2 * up, (hAt(x, y + 1) - hAt(x, y - 1)) * 3.2 * up, 1]), i = (y * N + x) * 4;
    img.data[i] = (n[0] * 0.5 + 0.5) * 255; img.data[i + 1] = (n[1] * 0.5 + 0.5) * 255; img.data[i + 2] = (n[2] * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  // (two pictures: its slopes, and where it is: a canvas keeps no colour where it is clear, so they cannot share one)
  cx.clearRect(0, 0, N, N); cx.putImageData(img, 0, 0); const slope = new T.CanvasTexture(cv); slope.anisotropy = 8;
  const cv2 = document.createElement('canvas'); cv2.width = cv2.height = N; const c2 = cv2.getContext('2d'), im2 = c2.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const k = Math.min(1, H[i] * 1.3) * 255; im2.data[i * 4] = im2.data[i * 4 + 1] = im2.data[i * 4 + 2] = k; im2.data[i * 4 + 3] = 255; }
  c2.putImageData(im2, 0, 0); const where = new T.CanvasTexture(cv2); where.anisotropy = 8; const out = { slope, where }; MARKS.set(key, out); return out;
}
const MARK_LOOK = {
  etch: { color: 'diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.9), 0.45), markA); diffuseColor.a = mix(diffuseColor.a, max(diffuseColor.a, 0.55), markA);', rough: 'roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.62), markA);' },
  emboss: { color: 'diffuseColor.rgb *= 1.0 + 0.06 * markA;', rough: '' },
  engrave: { color: 'diffuseColor.rgb *= 1.0 - 0.35 * markA;', rough: 'roughnessFactor = mix(roughnessFactor, min(1.0, roughnessFactor + 0.18), markA);' },
  burn: { color: 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.22 + vec3(0.05, 0.025, 0.01), markA * 0.92);', rough: 'roughnessFactor = mix(roughnessFactor, 0.9, markA);' },
};
export function marked(grp, mark, project) {
  if (!mark || !(mark.text || SYMBOLS[mark.symbol])) return grp; const how = MARK_LOOK[mark.how] ? mark.how : 'engrave', map = markMap({ ...mark, how }), L = MARK_LOOK[how];
  grp.traverse((m) => { if (!m.isMesh || !m.material || m.material.userData.marked) return; const g = m.geometry, P = g.attributes.position, Nn = g.attributes.normal; if (!P || !Nn) return;
    if (!g.attributes.markUv) { const uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const q = project(P.getX(i), P.getY(i), P.getZ(i), Nn.getX(i), Nn.getY(i), Nn.getZ(i)); uv[i * 2] = q ? q[0] : -1; uv[i * 2 + 1] = q ? q[1] : -1; } g.setAttribute('markUv', new T.BufferAttribute(uv, 2)); }
    const M = m.material, prev = M.onBeforeCompile, key = M.customProgramCacheKey?.() || ''; M.userData.marked = true;
    M.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.markMap = { value: map.slope }; sh.uniforms.markWhere = { value: map.where };
      sh.vertexShader = 'attribute vec2 markUv;\nvarying vec2 vMarkUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMarkUv = markUv;');
      sh.fragmentShader = `uniform sampler2D markMap;\nuniform sampler2D markWhere;\nvarying vec2 vMarkUv;
        mat3 markFrame(vec3 eye, vec3 N, vec2 uv) { vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 st0 = dFdx(uv), st1 = dFdy(uv); vec3 q1p = cross(q1, N), q0p = cross(N, q0);
          vec3 Tn = q1p * st0.x + q0p * st1.x, Bn = q1p * st0.y + q0p * st1.y; float det = max(dot(Tn, Tn), dot(Bn, Bn)); float k = det == 0.0 ? 0.0 : inversesqrt(det); return mat3(Tn * k, Bn * k, N); }
        ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          bool markIn = vMarkUv.x >= 0.0 && vMarkUv.y >= 0.0 && vMarkUv.x <= 1.0 && vMarkUv.y <= 1.0; vec4 markTx = markIn ? texture2D(markMap, vMarkUv) : vec4(0.5, 0.5, 1.0, 1.0); float markA = markIn ? texture2D(markWhere, vMarkUv).r : 0.0;
          ${L.color}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${L.rough}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (markIn) { vec3 mn = markTx.xyz * 2.0 - 1.0; normal = normalize(markFrame(-vViewPosition, normal, vMarkUv) * mn); }`)
        .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
          #ifdef USE_CLEARCOAT
          if (markIn) { vec3 cmn = markTx.xyz * 2.0 - 1.0; clearcoatNormal = normalize(markFrame(-vViewPosition, clearcoatNormal, vMarkUv) * cmn); }
          #endif`); };
    M.customProgramCacheKey = () => `${key}|mark-${how}`; M.needsUpdate = true; });
  return grp;
}

// ---------- drawing ----------
const flipY = () => new T.Matrix4().makeScale(1, -1, 1);
// For the other things made of these materials (ui/gear3d.js): three.js itself, a body of any geometry in a material
// and colour (the material's own grain as its relief; vessel: a thin wall round something clear), and a picture of a group of them: turned by m (a DOMMatrix in
// CSS's axes), seen square on over the rectangle `view` ([left, bottom, right, top], in the scene's units), w × h pixels.
export const three = () => T;
export const body = (g, mat, color, vessel = false) => bodyOf(g, mat, color, grained(mat), vessel);
// A normal map from a height field h(u, v) (0 to 1 over a tile, repeating), its relief k deep: for moulded detail the
// grain has not got (a toy's seams, cream's piped ridges). Made once a key. → the texture
const RELIEFS = new Map();
export function heightNormals(key, h, k = 5, n = 256) {
  if (RELIEFS.has(key)) return RELIEFS.get(key); const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), img = c.createImageData(n, n), e = 1 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, dx = (h(u + e, v) - h(u - e, v)) * k, dy = (h(u, v + e) - h(u, v - e)) * k, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  c.putImageData(img, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; RELIEFS.set(key, t); return t;
}
let flatCam = null;
export function renderGroup(grp, { w, h, view, turn }) {
  const { renderer, scene, canvas } = R3; flatCam ||= new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  Object.assign(flatCam, { left: view[0], bottom: view[1], right: view[2], top: view[3] }); flatCam.position.set(0, 0, 30); flatCam.updateProjectionMatrix();
  const M = new T.Matrix4().fromArray((turn || new DOMMatrix()).toFloat64Array()), S = flipY(); grp.matrixAutoUpdate = false; grp.matrix.copy(S).multiply(M).multiply(S);
  scene.add(grp); if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
  renderer.render(scene, flatCam); scene.remove(grp); return canvas;
}
// Bodies filmed through a camera in the room and its light (the TV commercials' shots, ui/channels/filmed.js): each
// item { root, at: [x, y, z], turn: [x, y, z] degrees, scale (a number, or [x, y, z]) }, the camera at `at` looking at `look`, fov degrees (up
// and down), the picture w × h. The bodies are the very ones the game shows (gear3d's models). → the canvas
// (it.m: a turn as a 3×3 matrix, rows first, in place of `turn`; floor: nothing under the plane y = floor is seen, a
// die sinking into a pool)
let filmCam = null;
export function filmGroups(items, { w, h, at, look, fov = 30, floor = null }) {
  const { renderer, scene, canvas } = R3; filmCam ||= new T.PerspectiveCamera(fov, w / h, 0.05, 80);
  Object.assign(filmCam, { fov, aspect: w / h }); filmCam.position.set(...at); filmCam.lookAt(...look); filmCam.updateProjectionMatrix();
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3();
  for (const it of items) { E.set(...(it.turn || [0, 0, 0]).map((d) => (d * Math.PI) / 180)); it.root.matrixAutoUpdate = false; const S = Array.isArray(it.scale) ? new T.Vector3(...it.scale) : new T.Vector3().setScalar(it.scale ?? 1), P = V.set(...(it.at || [0, 0, 0]));
    if (it.m) { const m = it.m; it.root.matrix.set(m[0], m[1], m[2], P.x, m[3], m[4], m[5], P.y, m[6], m[7], m[8], P.z, 0, 0, 0, 1).multiply(new T.Matrix4().makeScale(S.x, S.y, S.z)); } else it.root.matrix.compose(P, Q.setFromEuler(E), S);
    scene.add(it.root); }
  if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
  renderer.clippingPlanes = floor == null ? [] : [new T.Plane(new T.Vector3(0, 1, 0), -floor)];
  renderer.render(scene, filmCam); renderer.clippingPlanes = []; for (const it of items) scene.remove(it.root); return canvas;
}
// render die d (with these face labels) turned by m (a DOMMatrix in CSS's axes) at px pixels; returns the canvas
function render(d, labels, m, px, time = 0) {
  const { renderer, scene, camera, canvas } = R3, g = model(d, labels);
  const M = new T.Matrix4().fromArray(m.toFloat64Array()), S = flipY(); g.matrix.copy(S).multiply(M).multiply(S);
  if (g.userData.swirl) g.userData.swirl.rotation.y = time * 0.25;
  scene.add(g); if (canvas.width !== px || canvas.height !== px) renderer.setSize(px, px, false);
  renderer.render(scene, camera); scene.remove(g); return canvas;
}
// the turn that shows face i to you, upright (as solid.js), then a little tilt so the die reads as a solid
function frontOf(type, i, tilt = true) {
  if (type === 'd4') return d4Rest(i, tilt); // a d4 shows its roll at its top point
  const F = faceFrames(type), f = F[i % F.length];
  const turn = tTurn, ap = tApply;
  const M = turn(f.n, [0, 0, 1]), v = nrm(ap(M, f.v)), front = turn(v, [0, 1, 0], [0, 0, 1]).multiply(M);
  return tilt ? new DOMMatrix().rotateSelf(-16, 20, 0).multiply(front) : front;
}
// a die's body as the game draws it (its shape, its material, its faces), a copy of its own (its parts shared) to film
export function dieBody(d) { const g = model(d, labelsOf(d)).clone(); g.matrixAutoUpdate = false; return g; }
const labelsOf = (d, value) => { const L = facesOf(d).map(faceValue); if (value != null && !L.some((x) => String(x) === String(value))) L[0] = value; return L; };

// A static die element: render it once for its look and size, and set the picture on it (the CSS die stays until then).
const IMG = new Map(); const queue = []; let busy = false;
export function dress(el, d, value) {
  if (!d?.type || typeof document === 'undefined') return;
  queue.push([el, d, value]); if (!busy) { busy = true; requestAnimationFrame(pump); }
}
async function pump() {
  try { await load(); } catch { queue.length = 0; busy = false; return; }
  const start = performance.now();
  while (queue.length && performance.now() - start < 12) { // a few at a time, so a full Pouch doesn't stall a frame
    const [el, d, value] = queue.shift(); if (!el.isConnected) { if (!el._r3dWait) { el._r3dWait = 1; queue.push([el, d, value]); } continue; }
    const css = Math.max(el.offsetWidth, el.offsetHeight) || 32, px = Math.min(512, Math.ceil((css * Math.min(2, devicePixelRatio || 1) * 1.25) / 16) * 16);
    const labels = labelsOf(d, value ?? d.type.slice(1)), fi = Math.max(0, labels.findIndex((x) => String(x) === String(value ?? d.type.slice(1)))), L = lookOf(d);
    const key = `${d.type}|${L.mat}|${labels.join(',')}|${fi}|${px}`;
    // a die that stays lit (ambient) is drawn straight onto its own canvas: no picture is read back from the renderer,
    // which is what made a page full of dice slow to appear. Only a still die (reduced motion) needs a picture.
    if (ambientOn()) { el.classList.add('r3d'); ambient(el, d, labels, fi); ambDraw(el, performance.now() / 1000); continue; }
    let url = IMG.get(key); if (!url) { url = render(d, labels, frontOf(d.type, fi), px).toDataURL('image/png'); IMG.set(key, url); }
    el.style.setProperty('--r3d', `url("${url}")`); el.classList.add('r3d');
  }
  if (queue.length) requestAnimationFrame(pump); else busy = false;
}

// A die in motion (solid.js): draws it live into a canvas on the element each time its rotation changes.
export function live(el, d, labels, size) {
  const cv = document.createElement('canvas'), px = Math.min(512, Math.ceil(size * Math.min(2, devicePixelRatio || 1) * 1.3));
  cv.width = cv.height = px; cv.className = 'r3d-live'; const ctx2 = cv.getContext('2d'); let last = null, on = false;
  const draw = (m) => { last = m; if (!R3) return; ctx2.clearRect(0, 0, px, px); ctx2.drawImage(render(d, labels, m, px, performance.now() / 1000), 0, 0); if (!on) { on = true; el.append(cv); el.classList.add('r3d-on'); } };
  load().then(() => { if (last) draw(last); }).catch(() => {});
  return { draw };
}

// ---------- dice at rest are still lit ----------
// A die lying in the Pouch, the Roll or on a trick is the same model as the one in your hand, so it keeps moving in
// the light: it rocks a touch, glitter and facets glint, a swirl keeps turning. Every die on screen is redrawn in
// turn, a few each frame (never more than AMB_MS of one), the one under the pointer every frame. Until a die's turn
// comes its last picture stays, so nothing ever blanks.
const AMB = [], AMB_PX = 128, AMB_MS = 5; let ambAt = 0, ambRun = false;
export const ambientOn = () => !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) && globalThis.RP_STILL_DICE !== true;
function ambient(el, d, labels, fi) {
  if (!ambientOn()) return;
  el._amb = { d, labels, base: frontOf(d.type, fi), ph: (AMB.length * 2.399) % 6.283, cv: el._amb?.cv || null, ctx: el._amb?.ctx || null }; // (a die shown again keeps its canvas and what draws on it)
  if (!AMB.includes(el)) AMB.push(el);
  if (!ambRun) { ambRun = true; requestAnimationFrame(ambTick); }
}
function ambDraw(el, t) {
  const a = el._amb; if (!a) return;
  if (!a.cv) { a.cv = document.createElement('canvas'); a.cv.width = a.cv.height = AMB_PX; a.cv.className = 'r3d-amb'; a.ctx = a.cv.getContext('2d'); }
  if (!a.cv.isConnected) { el.append(a.cv); el.classList.add('r3d-amb-on'); }
  const hov = el.matches(':hover'), k = hov ? 2.2 : 1; // under the pointer it turns further, to show itself off
  const m = new DOMMatrix().rotateSelf(Math.sin(t * 0.9 + a.ph) * 4 * k, Math.cos(t * 0.7 + a.ph) * 6 * k, Math.sin(t * 0.5 + a.ph) * 1.5 * k).multiply(a.base);
  a.ctx.clearRect(0, 0, AMB_PX, AMB_PX); a.ctx.drawImage(render(a.d, a.labels, m, AMB_PX, t), 0, 0);
}
const shown = (el) => el.isConnected && el.offsetWidth > 0 && el.style.opacity !== '0';
function ambTick(now) {
  if (!R3 || document.hidden) { requestAnimationFrame(ambTick); return; }
  const t = now / 1000, start = performance.now();
  for (let k = AMB.length - 1; k >= 0; k--) { const el = AMB[k]; if (el.isConnected) el._ambGone = 0; else if ((el._ambGone = (el._ambGone || 0) + 1) > 240) { AMB.splice(k, 1); delete el._amb; } } // gone a few seconds: forgotten
  if (!AMB.length) { ambRun = false; return; }
  for (const el of AMB) if (shown(el) && el.matches(':hover')) ambDraw(el, t);
  for (let n = 0; n < AMB.length && performance.now() - start < AMB_MS; n++) { const el = AMB[ambAt++ % AMB.length]; if (shown(el) && !el.matches(':hover')) ambDraw(el, t); }
  requestAnimationFrame(ambTick);
}

// ---------- getting ready ----------
// Building a die the first time takes a moment (its rounded solid, its engraved faces, its material's shaders), which
// used to land the first time you picked one up. preload builds every size in every material up front, a die at a
// time between frames, then every other material, reporting how far along it is (0 to 1); leaving the title waits on it.
// pace(ms, kind): what to wait on between one piece and the next, told how long the last took and what the next is
// (the title's idle loading passes its own, ui/idle.js; the default is simply the next turn of the event loop).
// So that no piece is long, a die is made in two: its body is built and its shaders are sent to compile ('build'),
// and once they are ready (compiled off this thread where the driver can, see compile) it is drawn ('draw').
const soon = () => new Promise((r) => setTimeout(r, 0));
// compile a body's shaders without waiting on them: resolves when they are ready to draw with
export function compile(grp, flat = false) {
  try { const { renderer, scene, camera } = R3; if (flat) flatCam ||= new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80); return renderer.compileAsync(grp, flat ? flatCam : camera, scene).catch(() => {}); } catch { return Promise.resolve(); }
}
// one thing made ready in two paced pieces: build() returns the body (its shaders start compiling), draw(body) draws it
export async function inTwo(pace, kind, build, draw) {
  let t0 = performance.now(), made = null, shaders = null;
  try { made = build(); shaders = made?.grp ? compile(made.grp, made.flat) : null; } catch { made = null; /* what will not build falls back to its drawn look */ }
  const built = performance.now() - t0; await shaders; await pace(built, `${kind}-draw`);
  t0 = performance.now(); try { if (made) draw(made); } catch { /* as above */ }
  return performance.now() - t0;
}
// dice: { type, mat }[] to make ready (only those pairs: the saved run's pouch, say); without it, every type in every
// material (all the looks the game has, some 1.2 GB of face maps). What is not made here is made when first shown.
export async function preload(onProgress = () => {}, { dice = null, types = Object.keys(D.DICE), mats = Object.keys(LOOK), pace = soon } = {}) {
  try { await load(); } catch { onProgress(1); return false; }
  const jobs = [];
  if (dice) { const seen = new Set(); for (const d of dice) { const mat = d.mat || D.DEFAULT_MAT, k = `${d.type}:${mat}`; if (D.DICE[d.type] && LOOK[mat] && !seen.has(k)) { seen.add(k); jobs.push({ type: d.type, mat }); } } mats = [...new Set(jobs.map((j) => j.mat))]; }
  else for (const mat of mats) for (const type of types) jobs.push({ type, mat });
  jobs.sort((a, b) => (a.mat === D.DEFAULT_MAT ? 0 : 1) - (b.mat === D.DEFAULT_MAT ? 0 : 1)); // the dice you start with first
  const others = MATERIAL_IDS.filter((m) => !mats.includes(m)), total = jobs.length + others.length; let done = 0;
  let took; await pace(undefined, 'die-engrave');
  for (const j of jobs) {
    const d = { type: j.type, mat: j.mat, up: [] }, labels = labelsOf(d, j.type.slice(1));
    took = await faceMapsAhead(d, labels, pace); await pace(took, 'die-body'); // its face maps first (shaded on another thread), then its body
    took = await inTwo(pace, 'die', () => ({ grp: model(d, labels) }), () => render(d, labels, frontOf(j.type, 0), AMB_PX));
    onProgress(++done / total); await pace(took, 'die-engrave');
  }
  // every other material (the cloths and hides gear is made of): a small body of each, drawn once, so its shaders are ready
  for (const mat of others) {
    took = await inTwo(pace, 'cloth', () => { const g = new T.SphereGeometry(0.6, 16, 12); return { grp: body(g, mat, '#b9b2c8'), flat: true, g }; }, (m) => { renderGroup(m.grp, { w: AMB_PX, h: AMB_PX, view: [-1, -1, 1, 1] }); m.g.dispose(); });
    onProgress(++done / total); await pace(took, 'cloth');
  }
  onProgress(1); return true;
}
