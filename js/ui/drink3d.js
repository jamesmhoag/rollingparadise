// A drink as a body: its vessel turned on a lathe (a rounded lip, a thick glass base, a ceramic foot with its hollow
// underneath), what is in it, what is on it and in it, and how it lives: fizz rising, ice bobbing, the surface keeping
// level as the glass is turned and sloshing when it moves, a hot drink's steam rising and lingering where it rose
// when the cup moves on, every colour flowing through a chromatic drink with sparks drifting in it.
// Its look (content/finishes.js drinkLook) is made in Build mode's Gear maker. Units are the px of a drink's drawing
// (y down, 34 × 46), scaled into the room by UNIT; the model has no pose. → see drinkModel.
import { three, body, vesselBody, marked } from './dice3d.js';

let T = null;
const W = 34, H = 46, CY = H / 2, UNIT = 1 / 18;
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
const spun = (pts, around = 96) => { const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), -(y - CY))), around); g.computeVertexNormals(); return g; };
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
// the cut face of a slice of fruit: its segments, pith and rind
function fruitFace(flesh, rind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), m = 64;
  c.fillStyle = rind; c.beginPath(); c.arc(m, m, 63, 0, 7); c.fill(); c.fillStyle = '#fbf6e4'; c.beginPath(); c.arc(m, m, 56, 0, 7); c.fill();
  for (let i = 0; i < 10; i++) { const a0 = (i / 10) * Math.PI * 2 + 0.05, a1 = ((i + 1) / 10) * Math.PI * 2 - 0.05; c.fillStyle = flesh; c.beginPath(); c.moveTo(m + Math.cos((a0 + a1) / 2) * 6, m + Math.sin((a0 + a1) / 2) * 6); c.arc(m, m, 52, a0, a1); c.closePath(); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 14 + (i * 7) % 34; c.fillRect(m + Math.cos(a) * q, m + Math.sin(a) * q, 2, 4); }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
}
const FRUIT = { lemon: ['#ffe45c', '#f2c200'], lime: ['#a7e26a', '#3c9a2e'], orange: ['#ffad45', '#f07a12'] };
// a soft round puff, for steam
let PUFF = null;
function puffTex() {
  if (PUFF) return PUFF; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  PUFF = new T.CanvasTexture(cv); return PUFF;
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
  const clear = full && L.liquid.mat === 'liquid';
  const brim = -(lipY + 1 - CY); // (the highest a tilted drink's surface goes: under the lip)
  const live = { ice: [], bob: [], top: [] }; let flow = null, bubbles = null, sparks = null, surface = null;
  // ---- what is in it (seen through the vessel) ----
  if (full) {
    const a = L.liquid.alpha ?? 1, drink = body(B.drink, L.liquid.mat, a < 1 ? L.liquid.color + Math.round(a * 255).toString(16).padStart(2, '0') : L.liquid.color); all.add(drink); // (less of its colour: more clear)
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
      all.add(top0); live.top.push(top0); }
    else if (L.foam) { const hgt = r * (0.25 + L.foam * 0.45), g = new T.SphereGeometry(r, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, hgt / r, 1); const head = at(new T.Group(), 0, level + 0.2); head.add(body(g, 'cream', L.foamColor));
      for (let i = 0; i < 11; i++) { const a = i * 2.4, q = r * (0.15 + 0.6 * ((i * 37) % 10) / 10), rad = 0.9 + (i % 3) * 0.45, b = body(new T.SphereGeometry(rad, 14, 10), 'cream', '#ffffff'); b.position.set(Math.cos(a) * q, hgt * Math.sqrt(Math.max(0, 1 - (q / r) ** 2)) - rad * 0.45, Math.sin(a) * q); head.add(b); }
      // drawn in the foam (latte art), sprinkled on it, and whipped cream piped on top
      if (L.art) head.add(foamArt(L, r, hgt)); if (L.sprinkles) head.add(sprinkled(L, r, hgt));
      all.add(head); live.top.push(head); }
    if (L.whip) { const w = whipped(L, r, L.foam ? r * (0.25 + L.foam * 0.45) * 0.75 : 0); at(w, 0, level + 0.1); all.add(w); live.top.push(w); }
    // boba: pearls in the bottom of it, drifting there and rolling to the low side as it tips
    if (L.boba) all.add(boba(L, V, B, live));
    // ice: rounded cubes, clear and crazed (seen through, the drink round them),
    const iceTint = '#' + new T.Color(L.liquid.mat === 'liquid' ? L.liquid.color : '#bfe6ff').lerp(new T.Color('#bfe6ff'), L.liquid.mat === 'liquid' ? 1 - (L.liquid.alpha ?? 1) : 0).lerp(new T.Color('#dff4ff'), 0.45).getHexString(); // (floating, their tops just out of the drink)
    for (let i = 0; i < L.ice; i++) { const s = Math.min(5.4, r * 0.75), g = roundedBox(s, s * 0.22); g.rotateX(0.35 + i * 0.9); g.rotateY(0.6 * i + 0.3);
      const a = i * 2.3 + 0.4, q = Math.max(0, Math.min(r - s * 0.7, r * 0.45)), m = at(body(g, 'ice', iceTint), Math.cos(a) * q, level + s * 0.25 + (i % 2) * s * 0.55, Math.sin(a) * q); all.add(m); live.ice.push({ m, y: m.position.y, ph: i * 1.7 }); }
    // a shot glass sunk in it, of another drink (its glass is seen by its lip: the drink in it shows through the one round it)
    if (L.inner && V.floor - lipY > 14) { const k = Math.min(0.5, (B.rIn(V.floor - 3) - 0.6) / 8.6), S = VESSELS.shot, I = turned(S, 0.85), g = new T.Group();
      const lipRing = new T.TorusGeometry(I.lip[0] - S.wall / 2, S.wall * 0.55, 10, 48); lipRing.rotateX(Math.PI / 2); g.add(body(I.drink, 'syrup', L.inner.color), at(body(lipRing, 'ice', '#e6f6ff'), 0, I.lip[1])); g.scale.setScalar(k); g.position.set(0, -(V.floor - CY) + (44 - CY) * k, 0); all.add(g); }
    // fizz: bubbles rising from the floor (each drawn where its state puts it)
    if (L.fizz) { bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: L.fizzColor, roughness: 0.05, metalness: 0.4, emissive: new T.Color(L.fizzColor).multiplyScalar(0.42) }), 34); bubbles.frustumCulled = false; all.add(bubbles); }
    // sparks of every colour, drifting round in it
    if (L.sparkle) { sparks = new T.InstancedMesh(new T.OctahedronGeometry(1.05), new T.MeshBasicMaterial({ color: 0xffffff }), 46); sparks.frustumCulled = false;
      for (let i = 0; i < 46; i++) sparks.setColorAt(i, new T.Color().setHSL((i * 0.137) % 1, 1, 0.68)); all.add(sparks); }
    if (L.glow) { const m = (op, k) => new T.MeshBasicMaterial({ color: new T.Color(L.liquid.color).lerp(new T.Color(0xffffff), k), opacity: op, alphaHash: op < 1 });
      for (const [rad, op, k] of [[1.4, 1, 0.9], [2.5, 0.45, 0.5], [3.8, 0.2, 0.3]]) all.add(at(new T.Mesh(new T.SphereGeometry(rad, 18, 12), m(op, k)), 0, (level + V.floor) / 2 + 1)); }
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
  if (L.rim) { const g = new T.TorusGeometry(lipR - V.wall * 0.5, V.wall * 0.56, 12, 96); g.rotateX(Math.PI / 2); all.add(at(body(g, L.rim.mat, L.rim.color), 0, lipY + 0.6)); }
  if (L.crust) all.add(crust(L.crust, L.crustColor, lipR, lipY, V.wall));
  if (V.handle) all.add(vesselBody(handle(V.handle, B), L.mat, L.color, false));
  if (V.saucer) all.add(vesselBody(spun(eased(V.saucer, 2)), L.mat, L.color, false));
  if (L.straw) { const len = H - 8, g = new T.CylinderGeometry(0.85, 0.85, len, 20); g.rotateZ(-0.24); all.add(at(body(g, 'plastic', L.straw), lipR * 0.3, V.floor - 2 - len * 0.5 * Math.cos(0.24), -1.2)); }
  if (L.garnish) all.add(garnish(L, V, B, fill));
  const box = [-12, L.steam ? -40 : L.garnish === 'umbrella' ? -24 : -14, W + 12, H + 6];
  // ---- its life ----
  const state = () => ({ t: Math.random() * 10, s: [0, 0], v: [0, 0], bub: [], puffs: [], last: null, spawn: 0 });
  const inv = new T.Matrix4(), up = new T.Vector3(), dummy = new T.Object3D();
  function frame(S, dt, turn) {
    dt = Math.min(0.1, dt); S.t += dt; const M = turnOf(turn); inv.copy(M).invert();
    // the surface keeps level in the room: the glass's turn tilts it against the glass, and a change of turn sets it rocking
    up.set(0, 1, 0).transformDirection(inv); const tx = Math.max(-0.95, Math.min(0.95, -up.x / Math.max(0.3, up.y))), tz = Math.max(-0.95, Math.min(0.95, -up.z / Math.max(0.3, up.y)));
    if (L.slosh) { if (dt > 0) for (let k = 0; k < 2; k++) { const want = k ? tz : tx; S.v[k] += ((want - S.s[k]) * 70 - S.v[k] * 3.2) * dt; S.s[k] += S.v[k] * dt; } else if (!S.set) { S.s = [tx, tz]; S.set = true; } } else S.s = [tx, tz];
    const ripple = (x, z) => (L.fizz ? 0.12 : 0.05) * Math.sin(S.t * 2.6 + x * 0.6) * Math.cos(S.t * 2.1 + z * 0.5);
    if (surface) { const { P, cap, base, at: L0 } = surface;
      for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], lv = L0 + S.s[0] * x + S.s[1] * z;
        P.setY(i, cap[i] ? Math.min(brim, y - L0 + lv + ripple(x, z)) : Math.min(y, lv - 0.05)); }
      P.needsUpdate = true; B.drink.computeVertexNormals(); }
    // (what floats on it tilts with it: a head of foam sits on the surface, not through it)
    for (const m of live.top) { m.rotation.set(-Math.atan(S.s[1]), 0, Math.atan(S.s[0])); }
    for (const c of live.ice) { const lift = Math.sin(S.t * 1.3 + c.ph) * 0.35; c.m.position.y = c.y + lift + S.s[0] * c.m.position.x + S.s[1] * c.m.position.z; c.m.rotation.y += dt * 0.08; }
    S.up = [up.x, up.y, up.z]; for (const b of live.bob) b(S, dt);
    // a chromatic drink: white, then a tint rising through it, then white again, the tint a new colour each time round
    if (flow) { const w = 0.5 - 0.5 * Math.cos(S.t * 1.15), hue = (S.t * 0.05 + (S.hue ??= Math.random())) % 1, tint = new T.Color().setHSL(hue, 0.95, 0.56);
      flow.color.set(0xffffff).lerp(tint, w * 0.92); flow.emissive.set(0xffffff).lerp(tint, w).multiplyScalar(0.55 + 0.45 * w); flow.sheenColor.set(0xffffff).lerp(tint, 0.5 * w); }
    if (bubbles) { const list = S.bub; while (list.length < 34) list.push(newBubble(list.length === 0 ? 0 : Math.random()));
      list.forEach((q, i) => { q.y -= q.v * dt; q.x += Math.sin(S.t * 3 + q.ph) * dt * 0.6; if (q.y < level + 0.6) Object.assign(q, newBubble(0)); const R = Math.max(0.5, B.rIn(q.y) - 1.2), d = Math.hypot(q.x, q.z); if (d > R) { q.x *= R / d; q.z *= R / d; }
        dummy.position.set(q.x, -(q.y - CY), q.z); dummy.scale.setScalar(q.s); dummy.updateMatrix(); bubbles.setMatrixAt(i, dummy.matrix); }); bubbles.instanceMatrix.needsUpdate = true; }
    if (sparks) { for (let i = 0; i < 46; i++) { const a = S.t * (0.25 + (i % 5) * 0.06) + i * 2.4, y = level + 1.5 + (((i * 0.618 + S.t * 0.05) % 1) * (V.floor - level - 2.5)), R = Math.max(0.5, B.rIn(y) - 1.5) * (0.3 + ((i * 37) % 10) / 14);
      dummy.position.set(Math.cos(a) * R, -(y - CY), Math.sin(a) * R); dummy.rotation.set(S.t + i, S.t * 0.7, 0); dummy.scale.setScalar(0.45 + 0.55 * Math.abs(Math.sin(S.t * 3 + i))); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix); } sparks.instanceMatrix.needsUpdate = true; }
    if (L.steam && full) steam(S, dt, M, inv);
  }
  const newBubble = (y0) => { const y = V.floor - 1 - y0 * (V.floor - level - 2), a = Math.random() * 7, q = Math.random() * Math.max(0.5, B.rIn(y) - 1.5); return { x: Math.cos(a) * q, z: Math.sin(a) * q, y, v: 5 + Math.random() * 7, s: 0.22 + Math.random() * 0.3, ph: Math.random() * 7 }; };
  // steam: puffs rise from the surface and drift in the room, not with the cup: turned away, the cup leaves them behind
  const puffs = new T.Group(); root.add(puffs); const mat = new T.SpriteMaterial({ map: puffTex(), color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 });
  const wv = new T.Vector3();
  function steam(S, dt, M, invM) {
    S.spawn -= dt; if (S.spawn <= 0 && S.puffs.length < 22) { S.spawn = 0.16 + Math.random() * 0.1; const a = Math.random() * 7, q = Math.random() * (B.rIn(level) - 2);
      wv.set(Math.cos(a) * q * UNIT, -(level - 1 - CY) * UNIT, Math.sin(a) * q * UNIT).applyMatrix4(M); S.puffs.push({ p: wv.clone(), age: 0, life: 2.6 + Math.random() * 1.4, dx: (Math.random() - 0.5) * 0.12, sp: new T.Sprite(mat.clone()) }); }
    for (const f of S.puffs) { f.age += dt; f.p.y += dt * 0.32; f.p.x += f.dx * dt + Math.sin((f.age + f.dx * 40) * 2) * dt * 0.05; }
    S.puffs = S.puffs.filter((f) => f.age < f.life);
    puffs.clear(); for (const f of S.puffs) { const k = f.age / f.life; f.sp.position.copy(f.p).applyMatrix4(invM); f.sp.scale.setScalar(0.25 + k * 0.9); f.sp.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.2)) * 0.5; puffs.add(f.sp); }
  }
  return { root, pose() {}, w: W, h: H, unit: UNIT, box, over: [], rest: [-14, -16], live: !!(L.fizz || L.sparkle || L.steam || flow || (L.slosh && full) || live.bob.length), state, frame };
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
// on the rim, or in the drink: a cherry, a paper umbrella on its pick, a slice of fruit, an olive on a pick, mint
function garnish(L, V, B, fill) {
  const g = new T.Group(), R = B.lip[0], y = B.lip[1], dip = B.drink ? B.level + 4 : V.floor - 3;
  const pointTo = (m, from, to) => { const d = new T.Vector3(to[0] - from[0], -(to[1] - from[1]), (to[2] || 0) - (from[2] || 0)).normalize(); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); m.position.set(from[0], -(from[1] - CY), from[2] || 0); return m; };
  if (L.garnish === 'cherry') g.add(at(body(new T.SphereGeometry(2.4, 28, 20), 'plastic', L.garnishColor), R - 1.6, y - 1.4, 1.2), at(body(tube([[R - 1.6, y - 3.4], [R - 2.4, y - 6], [R - 4.4, y - 7.6]], 0.2, 24), 'plastic', '#5a3a1e'), 0, CY));
  if (L.garnish === 'umbrella') {
    // the canopy, a cone of paper with its ribs underneath, on a pick that goes down through the lip into the drink
    const u = new T.Group(), cone = new T.ConeGeometry(7.2, 3, 24, 1, true); cone.translate(0, -1.5, 0);
    const paper = body(cone, 'paper', L.garnishColor); paper.traverse((m) => { if (m.material) m.material.side = T.DoubleSide; }); u.add(paper);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rib = new T.CylinderGeometry(0.12, 0.12, 7.4, 5); rib.translate(0, 3.7, 0); const m = body(rib, 'bone', '#e8d9b0'); m.rotation.set(0, -a, Math.PI / 2 + 0.38); m.position.y = -0.2; u.add(m); }
    const apex = [R * 0.62, y - 8, 0.8], foot = [R * 0.18, dip, 0], len = Math.hypot(apex[0] - foot[0], apex[1] - foot[1]) + 1, pick = new T.CylinderGeometry(0.24, 0.24, len, 10); pick.translate(0, -len / 2, 0); u.add(body(pick, 'bone', '#e8d9b0'), body(new T.SphereGeometry(0.45, 10, 8), 'bone', '#e8d9b0'));
    pointTo(u, apex, [2 * apex[0] - foot[0], 2 * apex[1] - foot[1], 2 * apex[2] - foot[2]]); g.add(u);
  }
  if (FRUIT[L.garnish]) { const flesh = L.garnishColor, rindC = '#' + new T.Color(flesh).lerp(new T.Color(FRUIT[L.garnish][1]), 0.5).multiplyScalar(0.85).getHexString(), tex = fruitFace(flesh, rindC), disc = new T.CylinderGeometry(4.6, 4.6, 0.8, 48);
    const faceM = new T.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6, sheen: 0.3 }), rindM = new T.MeshPhysicalMaterial({ color: rindC, roughness: 0.45, clearcoat: 0.4 });
    const m = new T.Mesh(disc, [rindM, faceM, faceM]); m.rotation.set(Math.PI / 2, 0, 0.5); m.rotateX(0); at(m, R - 0.5, y - 1.2, 0); m.rotation.y = 0.5; g.add(m); }
  if (L.garnish === 'olive') { const o = new T.Group(), ol = new T.SphereGeometry(2, 24, 18); ol.scale(1, 1.3, 1); o.add(body(ol, 'plastic', L.garnishColor)); const pim = at(body(new T.SphereGeometry(0.8, 14, 10), 'plastic', '#d8341f'), 0, CY - 2.45); o.add(pim);
    const len = dip - y + 12, pick = new T.CylinderGeometry(0.2, 0.2, len, 8); pick.translate(0, len * 0.35, 0); o.add(body(pick, 'metal', '#d9d4c8')); pointTo(o, [R * 0.3, (dip + y) / 2 + 2, 0], [R * 0.9, y - 9, 0]); g.add(o); }
  if (L.garnish === 'mint') for (let i = 0; i < 6; i++) { const leaf = new T.SphereGeometry(2, 16, 10); leaf.scale(1, 0.25, 0.55); const m = at(body(leaf, 'velvet', i % 2 ? L.garnishColor : '#' + new T.Color(L.garnishColor).lerp(new T.Color(0xffffff), 0.2).getHexString()), R * 0.35 + Math.cos(i * 1.7) * 2, y - 1.5 - (i % 3) * 1.2, Math.sin(i * 1.7) * 2); m.rotation.set(i, i * 0.7, 0.6 + i * 0.3); g.add(m); }
  void fill; return g;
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
// whipped cream piped on top: a ridged swirl, round and round and up to its peak (sprinkles on it if there is no foam)
function whipped(L, r, base) {
  const g = new T.Group(), turns = 3, R0 = r * 0.72, peak = r * 1.05, pts = [];
  for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * turns * Math.PI * 2, q = R0 * (1 - t) ** 0.8; pts.push(new T.Vector3(Math.cos(a) * q, base + t * peak, Math.sin(a) * q)); }
  const tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 240, r * 0.2, 8, false), P = tube.attributes.position, N = tube.attributes.normal;
  // (its ridges: the piping tip's star, pressed along it)
  for (let i = 0; i < P.count; i++) { const k = 1 + 0.18 * Math.cos((i % 9) * (Math.PI * 2 / 8) * 4) * 0.5; P.setXYZ(i, P.getX(i) + N.getX(i) * r * 0.2 * (k - 1), P.getY(i) + N.getY(i) * r * 0.2 * (k - 1), P.getZ(i) + N.getZ(i) * r * 0.2 * (k - 1)); }
  tube.computeVertexNormals(); g.add(body(tube, 'cream', L.whipColor));
  const tipG = new T.ConeGeometry(r * 0.2, r * 0.35, 8); tipG.translate(0, base + peak + r * 0.15, 0); g.add(body(tipG, 'cream', L.whipColor));
  if (L.sprinkles && !L.foam) g.add(sprinkled(L, R0, peak * 0.6).translateY(base));
  return g;
}
// boba: pearls in every colour or one, piled in the bottom, drifting, rolling to the low side as it tips
function boba(L, V, B, live) {
  const n = L.boba, rad = 1.3, floorR = Math.max(1, B.rIn(V.floor - 1) - rad * 1.1), g = new T.InstancedMesh(new T.SphereGeometry(rad, 16, 12), new T.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, envMapIntensity: 1.4 }), n), d = new T.Object3D();
  const home = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = floorR * Math.sqrt((i + 0.5) / n), layer = Math.floor(i / Math.max(6, Math.round(floorR * floorR / 2.4))); return [Math.cos(a) * q, V.floor - rad * (1 + layer * 1.6), Math.sin(a) * q]; });
  for (let i = 0; i < n; i++) g.setColorAt(i, L.bobaMix ? new T.Color().setHSL((i * 0.618 + 0.1) % 1, 0.7, 0.42) : new T.Color(L.bobaColor).multiplyScalar(0.85 + 0.3 * ((i * 37) % 10) / 10));
  g.frustumCulled = false;
  live.bob.push((S, dt) => { const [ux, , uz] = S.up || [0, 1, 0], st = (S.boba ||= { off: [0, 0] }), want = [Math.max(-floorR, Math.min(floorR, -ux * floorR * 1.6)), Math.max(-floorR, Math.min(floorR, -uz * floorR * 1.6))];
    st.off = st.off.map((o, k) => o + (want[k] - o) * Math.min(1, dt * 2.2));
    home.forEach(([x, y, z], i) => { let px = x + st.off[0] * (0.4 + 0.6 * ((i * 7) % 5) / 4) + Math.sin(S.t * 0.6 + i) * 0.35, pz = z + st.off[1] * (0.4 + 0.6 * ((i * 3) % 5) / 4) + Math.cos(S.t * 0.5 + i * 1.3) * 0.35;
      const q = Math.hypot(px, pz); if (q > floorR) { px *= floorR / q; pz *= floorR / q; }
      d.position.set(px, -(y - CY) + Math.sin(S.t * 0.9 + i * 0.7) * 0.15, pz); d.updateMatrix(); g.setMatrixAt(i, d.matrix); }); g.instanceMatrix.needsUpdate = true; });
  return g;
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
// a toy in the drink: a starfish lying on the floor, a scuba diver hanging in the middle, a rubber duck afloat
function toy(L, V, B, live) {
  const g = new T.Group(), c = L.toyColor, level = B.level;
  if (L.toy === 'starfish') { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 1.7 : 4.2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 4, curveSegments: 6 }); geo.rotateX(-Math.PI / 2);
    const m = body(geo, 'plastic', c), k = Math.min(1, (B.rIn(V.floor - 1.5) - 0.5) / 4.6); m.scale.setScalar(Math.max(0.35, k)); at(m, 0.5, V.floor - 1.3, 0.4); m.rotation.z = 0.25; g.add(m); }
  if (L.toy === 'diver') { const d = new T.Group(), suit = '#1d2230', skin = '#f1c29a';
    d.add(at(body(new T.CapsuleGeometry(1.5, 3.4, 6, 16), 'vinyl', suit), 0, CY), at(body(new T.SphereGeometry(1.4, 18, 14), 'plastic', skin), 0, CY - 3.4));
    const mask = new T.BoxGeometry(2.2, 1, 0.9); d.add(at(body(mask, 'glass', '#7fd8ff'), 0, CY - 3.5, 1.1)); const tank = new T.CylinderGeometry(0.9, 0.9, 3.6, 16); d.add(at(body(tank, 'metal', c), 0, CY - 0.3, -1.5));
    for (const sx of [-1, 1]) { const fl = new T.BoxGeometry(1.3, 0.3, 2.6); d.add(at(body(fl, 'vinyl', c), sx * 0.8, CY + 3.6, 0.8)); }
    const k = Math.min(1, (B.rIn((level + V.floor) / 2) - 0.6) / 4); d.scale.setScalar(Math.max(0.4, k)); const y0 = (level + V.floor) / 2; at(d, 0, y0); d.rotation.z = 0.5; g.add(d);
    live.bob.push((S) => { d.position.y = -(y0 - CY) + Math.sin(S.t * 0.9) * 0.9; d.rotation.y = Math.sin(S.t * 0.35) * 0.9; }); }
  if (L.toy === 'duck') { const d = new T.Group(); const bd = new T.SphereGeometry(2.6, 24, 16); bd.scale(1.25, 0.8, 1); d.add(body(bd, 'vinyl', c)); d.add(at(body(new T.SphereGeometry(1.6, 20, 14), 'vinyl', c), 1.8, CY - 2.6));
    const beak = new T.ConeGeometry(0.6, 1.6, 12); beak.rotateZ(-Math.PI / 2); d.add(at(body(beak, 'vinyl', '#ff8a1c'), 3.7, CY - 2.5)); for (const z of [-0.8, 0.8]) d.add(at(body(new T.SphereGeometry(0.26, 8, 6), 'plastic', '#111111'), 2.9, CY - 3.1, z));
    const k = Math.min(1, (B.rIn(level) - 0.6) / 4.2); d.scale.setScalar(Math.max(0.4, k)); at(d, 0, level - 0.2); g.add(d);
    live.bob.push((S) => { d.position.y = -(level - 0.2 - CY) + Math.sin(S.t * 1.6) * 0.3 + S.s[0] * d.position.x; d.rotation.set(-Math.atan(S.s[1]), S.t * 0.15, Math.atan(S.s[0])); }); }
  return g;
}
