// Toys in a drink (ui/drink3d.js puts them in it): a starfish on the bottom, a rubber duck riding the surface, and a
// diver in a standard diving dress walking round the bottom in his weighted boots, and a scuba diver swimming along it. Each is a toy, moulded of one
// material in one colour (look.toyMat, look.toyColor: plastic, glass, metal, any), its detail in its own relief.
// Units are the drink's drawing's px (y down; at() puts a body there). → a group, its life pushed onto live.bob.
import { three, body, heightNormals } from './dice3d.js';
import { at } from './garnish3d.js';

let T = null;
const CY = 23; // (the drink's drawing's middle, the model's 0)

export function toy(L, V, B, live) {
  T = three(); const g = new T.Group(), level = B.level, made = (geo) => body(geo, L.toyMat, L.toyColor);
  if (L.toy === 'starfish') g.add(starfish(made, V, B));
  if (L.toy === 'duck') g.add(duck(made, B, level, live));
  if (L.toy === 'diver') g.add(diver(made, V, B, level, live));
  if (L.toy === 'scuba') g.add(scuba(made, V, B, live));
  return g;
}

// A starfish lying on the bottom: five arms tapering from a domed middle to rounded tips, curving a little as they
// lie, rows of knobs down the top of each arm and a ring of them round the middle.
function starfish(made, V, B) {
  const s = new T.Shape(), R = 4.2, r = 1.55; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R, x = Math.cos(a) * q, y = Math.sin(a) * q;
    if (!i) s.moveTo(x, y); else { const am = a - Math.PI / 10, qm = (i % 2 ? R : r) * 0.62 + (i % 2 ? r : R) * 0.38; s.quadraticCurveTo(Math.cos(am) * qm * 0.98, Math.sin(am) * qm * 0.98, x, y); } }
  const geo = new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.55, bevelSegments: 5, curveSegments: 10 }); geo.rotateX(-Math.PI / 2);
  // (domed in the middle, its arms lower toward their tips)
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), q = Math.hypot(x, z), y = P.getY(i); if (y > 0.2) P.setY(i, y + 0.9 * Math.max(0, 1 - q / R) ** 1.5); } geo.computeVertexNormals();
  const g = new T.Group(); g.add(made(geo));
  const knob = new T.SphereGeometry(0.24, 10, 8);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; for (let j = 1; j <= 5; j++) { const q = 0.6 + j * 0.62; for (const side of [-1, 1, 0]) { if (side && j > 4) continue; const off = side * 0.38 * (1 - j / 6), m = made(knob.clone());
        m.position.set(Math.cos(a) * q - Math.sin(a) * off, 1.3 + 0.9 * Math.max(0, 1 - q / R) ** 1.5 - (side ? 0.12 : 0), Math.sin(a) * q + Math.cos(a) * off); m.scale.setScalar(1 - j * 0.1); g.add(m); } } }
  const k = Math.min(1, (B.rIn(V.floor - 1.5) - 0.5) / 4.6); g.scale.setScalar(Math.max(0.35, k)); at(g, 0.5, V.floor - 1.4, 0.4); g.rotation.y = 0.25; return g;
}

// A rubber duck riding the surface: its round body with its tail turned up, a head with a flat bill, wings moulded on
// its sides and its eyes sunk in, bobbing and turning slowly, rocking as the drink tips.
function duck(made, B, level, live) {
  const d = new T.Group(), body0 = new T.SphereGeometry(2.6, 32, 22); body0.scale(1.25, 0.82, 1);
  const P = body0.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (x < -1.2 && y > -0.3) P.setY(i, y + 0.55 * ((-1.2 - x) / 2) ** 2 * 2); } body0.computeVertexNormals(); // (the tail turned up)
  d.add(made(body0));
  const head = new T.SphereGeometry(1.65, 28, 20); head.translate(1.75, 2.55, 0); d.add(made(head));
  for (const [up, k] of [[0.18, 1], [-0.16, 0.85]]) { const bill = new T.SphereGeometry(0.95, 20, 12); bill.scale(1.25, 0.32 * k, 0.9); bill.translate(3.45, 2.3 + up, 0); d.add(made(bill)); } // (the bill: upper and lower)
  for (const z of [-1, 1]) { const w = new T.SphereGeometry(1.4, 20, 12); w.scale(1.2, 0.55, 0.35); w.rotateZ(0.25); w.translate(-0.2, 0.55, z * 2.05); d.add(made(w)); // (the wings, moulded on)
    const eye = new T.SphereGeometry(0.28, 12, 8); eye.scale(1, 1, 0.5); eye.translate(2.75, 3.05, z * 0.98); d.add(made(eye)); }
  const k = Math.min(1, (B.rIn(level) - 0.6) / 4.2); d.scale.setScalar(Math.max(0.4, k)); at(d, 0, level - 0.2);
  live.bob.push((S) => { d.position.y = -(level - 0.2 - CY) + Math.sin(S.t * 1.6) * 0.3 + S.s[0] * d.position.x; d.rotation.set(-Math.atan(S.s[1]), S.t * 0.15, Math.atan(S.s[0])); });
  return d;
}

// A diver in a standard diving dress: a round helmet (a dome with a front port and a port each side, each ringed and
// barred, bolted to the breastplate), the air hose curling up from its back, the puffed suit, gloves, a belt of weights
// and heavy boots with thick soles. He walks round the bottom, slowly, his boots lifting in turn, his arms swinging.
function diver(made, V, B, level, live) {
  const d = new T.Group(), part = (geo, x = 0, y = 0, z = 0) => { geo.translate(x, y, z); return made(geo); };
  // (his frame: +y up, his feet at 0, about 12 tall, facing +z)
  const hip = 4.6, legs = [], arms = [];
  for (const sx of [-1, 1]) { const leg = new T.Group(); leg.position.set(sx * 0.95, hip, 0);
    leg.add(part(new T.CapsuleGeometry(0.75, 2.6, 6, 14), 0, -1.8, 0)); // (the leg, puffed)
    const boot = new T.BoxGeometry(1.7, 1.25, 2.6, 2, 2, 2); boot.translate(0, -hip + 0.62, 0.35); leg.add(made(boot)); leg.add(part(new T.BoxGeometry(1.85, 0.4, 2.8), 0, -hip + 0.2, 0.35)); // (the boot, its sole thicker)
    leg.add(part(new T.CylinderGeometry(0.85, 0.8, 0.6, 16), 0, -hip + 1.45, 0)); legs.push(leg); d.add(leg); }
  d.add(part(new T.CapsuleGeometry(1.75, 2.4, 8, 20), 0, hip + 1.9, 0)); // (the body of the suit)
  d.add(part(new T.TorusGeometry(1.85, 0.3, 10, 28).rotateX(Math.PI / 2), 0, hip + 0.4, 0)); // (the belt)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, w = new T.BoxGeometry(0.7, 0.55, 0.35); w.rotateY(-a); d.add(part(w, Math.sin(a) * 2.0, hip + 0.4, Math.cos(a) * 2.0)); } // (its weights)
  for (const sx of [-1, 1]) { const arm = new T.Group(); arm.position.set(sx * 2.1, hip + 3.6, 0);
    arm.add(part(new T.CapsuleGeometry(0.6, 2.4, 6, 12), 0, -1.5, 0), part(new T.SphereGeometry(0.62, 14, 10), 0, -3.1, 0.1)); arm.rotation.z = sx * 0.18; arms.push(arm); d.add(arm); }
  // (the breastplate, and the bolts round it)
  const plate = new T.SphereGeometry(2.3, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.32); d.add(part(plate, 0, hip + 3.2, 0));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; d.add(part(new T.CylinderGeometry(0.14, 0.14, 0.2, 8), Math.sin(a) * 1.95, hip + 4.35, Math.cos(a) * 1.95)); }
  // (the helmet: a dome, its ports ringed and barred)
  const hy = hip + 5.7; d.add(part(new T.SphereGeometry(1.75, 32, 24), 0, hy, 0));
  const port = (rot) => { const p = new T.Group(); p.add(made(new T.TorusGeometry(0.62, 0.17, 10, 24)), made(new T.CylinderGeometry(0.5, 0.5, 0.12, 20).rotateX(Math.PI / 2)));
    for (const k of [-0.22, 0.22]) p.add(made(new T.BoxGeometry(0.09, 1.1, 0.1).translate(k, 0, 0.08))); p.position.set(Math.sin(rot) * 1.62, hy - 0.05, Math.cos(rot) * 1.62); p.rotation.y = rot; return p; };
  d.add(port(0), port(Math.PI / 2), port(-Math.PI / 2), part(new T.TorusGeometry(0.5, 0.14, 8, 20).rotateX(Math.PI / 2), 0, hy + 1.65, 0)); // (and a ring on its crown)
  d.add(made(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, hy + 0.2, -1.6), new T.Vector3(0, hy + 1.2, -2.6), new T.Vector3(0.3, hy + 3.2, -2.9), new T.Vector3(0.8, hy + 5.4, -2.2)]), 30, 0.32, 10))); // (the air hose)
  // (as tall as fits under the drink's surface, as wide as fits the glass)
  const span = V.floor - level, k = Math.max(0.2, Math.min((span * 0.5) / 12.5, (B.rIn(V.floor - 2) - 0.8) / 5.5)); d.scale.setScalar(k); // (a small toy: half the drink's depth at most)
  const wrap = new T.Group(); wrap.add(d); at(wrap, 0, V.floor - 0.1);
  // (walking round the bottom: along a circle as wide as the glass lets him, facing the way he walks)
  const ring = Math.max(0, B.rIn(V.floor - 1) - 2.6 * k);
  live.bob.push((S) => { const t = S.t, a = t * 0.22; d.position.set(Math.cos(a) * ring, Math.abs(Math.sin(t * 2.2)) * 0.25, Math.sin(a) * ring); d.rotation.y = -a;
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 2.2 + i * Math.PI) * 0.35; }); arms.forEach((arm, i) => { arm.rotation.x = -Math.sin(t * 2.2 + i * Math.PI) * 0.4; }); });
  return wrap;
}

// Moulded detail, as normal maps (u round a part, v along it; ExtrudeGeometry's uv is its shape's x and y):
const SUIT = () => heightNormals('suit', (u, v) => { const seam = (x, c0, w = 0.012) => Math.exp(-((((x - c0 + 1.5) % 1) - 0.5) ** 2) / (w * w)); /* (a seam: a fine groove) */
  return 1 - 0.7 * Math.max(seam(u, 0.25), seam(u, 0.75), seam(v, 0.3), seam(v, 0.62)) - 0.25 * Math.max(seam(u, 0.5, 0.03)); }, 6);
const FIN = () => heightNormals('fin', (u, v) => { const x = (((u * 0.55) % 1) + 1) % 1, y = (((v * 0.55) % 1) + 1) % 1, rib = Math.max(0, 1 - Math.abs(((x * 5) % 1) - 0.5) * 6); return 0.6 * rib * (0.3 + 0.7 * y) + 0.15 * Math.sin(y * Math.PI * 14); }, 4);
const BANDS = () => heightNormals('bands', (u, v) => { const t = (v * 3) % 1; return t > 0.12 && t < 0.2 ? 1 : 0.2 * Math.sin(u * Math.PI * 2 * 24) ** 8; }, 5);

// A scuba diver as the plastic toys are made: lying out flat, swimming, small, all one material and one colour, its
// detail moulded in. A wetsuit (its panel seams), a mask with its strap and a regulator in his mouth, the hose looping
// to the valve on the tank on his back, its bands, a buoyancy vest's straps and a weight belt; one arm reaching ahead,
// the other at his side; his legs out straight behind, flutter-kicking long ribbed fins. He swims round the bottom.
// (his frame: +z ahead, +y up, about 9 long from his hands' reach to his fins' tips)
function scuba(made, V, B, live) {
  const d = new T.Group(), detail = (m, nm, rep = [1, 1]) => { m.traverse((o) => { if (!o.material) return; o.material = o.material.clone(); o.material.normalMap = nm; nm.repeat.set(...rep); o.material.normalScale = new T.Vector2(1, 1); }); return m; };
  const along = (geo) => geo.rotateX(Math.PI / 2), suit = SUIT(), legs = [];
  const torso = new T.CapsuleGeometry(0.78, 2.3, 10, 24); along(torso); torso.scale(1.1, 0.78, 1); d.add(detail(made(torso), suit));
  const head = new T.SphereGeometry(0.58, 28, 20); head.translate(0, 0.18, 2.25); d.add(detail(made(head), suit));
  // (the mask: a rounded frame over his face, its lens set in, the strap round his head)
  const frame = new T.BoxGeometry(0.95, 0.5, 0.3, 4, 3, 2); frame.translate(0, 0.08, 2.72); d.add(made(frame));
  const lens = new T.CylinderGeometry(0.21, 0.21, 0.1, 20).rotateX(Math.PI / 2); for (const x of [-0.22, 0.22]) d.add(made(lens.clone().translate(x, 0.1, 2.88)));
  d.add(made(new T.TorusGeometry(0.6, 0.06, 8, 32).rotateY(Math.PI / 2).rotateZ(-0.25).translate(0, 0.22, 2.2)));
  const reg = new T.CylinderGeometry(0.14, 0.17, 0.32, 14).rotateX(Math.PI / 2); reg.translate(0, -0.28, 2.78); d.add(made(reg));
  // (the tank on his back, its bands and valve, and the hose from the valve round to his mouth)
  const tank = new T.CapsuleGeometry(0.42, 1.9, 8, 20); along(tank); tank.translate(0, 0.98, -0.1); d.add(detail(made(tank), BANDS()));
  d.add(made(new T.CylinderGeometry(0.13, 0.13, 0.4, 12).rotateX(Math.PI / 2).translate(0, 0.98, 1.25)), made(new T.TorusGeometry(0.16, 0.05, 8, 16).translate(0, 1.18, 1.36)));
  d.add(made(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.1, 0.98, 1.4), new T.Vector3(0.62, 1.05, 1.75), new T.Vector3(0.75, 0.35, 2.3), new T.Vector3(0.35, -0.2, 2.75), new T.Vector3(0.05, -0.28, 2.85)]), 40, 0.07, 8)));
  d.add(made(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.1, 0.98, 1.4), new T.Vector3(-0.7, 0.8, 1.2), new T.Vector3(-0.95, 0.1, 0.6), new T.Vector3(-0.8, -0.35, 0.2)]), 30, 0.06, 8)), made(new T.CylinderGeometry(0.16, 0.16, 0.09, 16).rotateZ(1.2).translate(-0.82, -0.38, 0.15))); // (a gauge on its hose)
  // (the vest's straps over his shoulders, and the weight belt)
  for (const x of [-0.45, 0.45]) d.add(made(new T.TorusGeometry(0.62, 0.07, 8, 24, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI).translate(x, 0.2, 1.05)));
  d.add(made(new T.TorusGeometry(0.82, 0.09, 8, 32).scale(1.1, 0.8, 1).translate(0, 0, -1.05)));
  for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6, w = new T.BoxGeometry(0.32, 0.24, 0.3); w.rotateZ(a); d.add(made(w.translate(Math.sin(a) * 0.95, -Math.cos(a) * 0.72, -1.05))); }
  // (arms: one reaching ahead, the other along his side)
  const limb = (from, to, r) => { const v = new T.Vector3(...to).sub(new T.Vector3(...from)), g = new T.CapsuleGeometry(r, v.length(), 6, 14), m = detail(made(g), suit); m.position.set(...from).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return m; };
  d.add(limb([0.85, 0.1, 1.5], [1.1, -0.05, 2.6], 0.24), limb([1.1, -0.05, 2.6], [0.8, -0.2, 3.6], 0.21), made(new T.SphereGeometry(0.24, 14, 10).scale(1, 0.6, 1.3).translate(0.72, -0.24, 3.9)));
  d.add(limb([-0.85, 0.1, 1.5], [-1.0, -0.15, 0.45], 0.24), limb([-1.0, -0.15, 0.45], [-0.75, -0.3, -0.55], 0.21), made(new T.SphereGeometry(0.24, 14, 10).scale(0.7, 1, 1.3).translate(-0.7, -0.35, -0.85)));
  // (legs out behind, a little apart, knees a touch bent; on each a long ribbed fin, its rails raised, a foot pocket)
  const blade = new T.Shape(); blade.moveTo(-0.32, 0); blade.lineTo(-0.62, -2.3); blade.quadraticCurveTo(-0.3, -2.1, 0, -2.45); blade.quadraticCurveTo(0.3, -2.1, 0.62, -2.3); blade.lineTo(0.32, 0); blade.closePath();
  const bladeG = new T.ExtrudeGeometry(blade, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); bladeG.rotateX(Math.PI / 2); bladeG.translate(0, 0, 0);
  for (const sx of [-1, 1]) { const leg = new T.Group(); leg.position.set(sx * 0.42, -0.05, -1.4);
    leg.add(limb([0, 0, 0], [sx * 0.08, -0.12, -1.6], 0.3), limb([sx * 0.08, -0.12, -1.6], [sx * 0.1, 0.02, -3.0], 0.25));
    const fin = new T.Group(); fin.position.set(sx * 0.1, -0.05, -3.1); fin.rotation.x = -0.35;
    fin.add(made(new T.CapsuleGeometry(0.27, 0.5, 6, 14).rotateX(Math.PI / 2).scale(1, 0.75, 1)), detail(made(bladeG.clone()), FIN(), [1, 1]));
    for (const rx of [-1, 1]) fin.add(made(new T.CylinderGeometry(0.05, 0.08, 2.3, 8).rotateX(Math.PI / 2).rotateY(rx * 0.13).translate(rx * 0.47, 0.04, -1.15)));
    leg.add(fin); legs.push(leg); d.add(leg); }
  // (as long as a little over half the glass is wide: small; lying just over the bottom)
  const R0 = B.rIn(V.floor - 2), k = Math.max(0.15, (R0 * 1.1) / 8.5); d.scale.setScalar(k); d.rotation.x = 0.08;
  const wrap = new T.Group(), swim = new T.Group(); swim.add(d); wrap.add(swim); at(wrap, 0, V.floor - 0.9 * k - 0.6);
  const ring = Math.max(0, R0 - 2.4 * k);
  live.bob.push((S) => { const t = S.t, a = t * 0.3; swim.position.set(Math.cos(a) * ring, Math.sin(t * 1.3) * 0.15, Math.sin(a) * ring); swim.rotation.set(0, -a, Math.sin(t * 2.6) * 0.06);
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 4.2 + i * Math.PI) * 0.22; }); });
  return wrap;
}
