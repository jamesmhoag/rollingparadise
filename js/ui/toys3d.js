// Toys in a drink (ui/drink3d.js puts them in it): a starfish on the bottom, a rubber duck riding the surface, and a
// diver in a standard diving dress walking round the bottom in his weighted boots. Each is a toy, moulded of one
// material in one colour (look.toyMat, look.toyColor: plastic, glass, metal, any), its detail in its own relief.
// Units are the drink's drawing's px (y down; at() puts a body there). → a group, its life pushed onto live.bob.
import { three, body } from './dice3d.js';
import { at } from './garnish3d.js';

let T = null;
const CY = 23; // (the drink's drawing's middle, the model's 0)

export function toy(L, V, B, live) {
  T = three(); const g = new T.Group(), level = B.level, made = (geo) => body(geo, L.toyMat, L.toyColor);
  if (L.toy === 'starfish') g.add(starfish(made, V, B));
  if (L.toy === 'duck') g.add(duck(made, B, level, live));
  if (L.toy === 'diver') g.add(diver(made, V, B, level, live));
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
  const span = V.floor - level, k = Math.max(0.25, Math.min((span * 0.72) / 12.5, (B.rIn(V.floor - 2) - 0.8) / 4.2)); d.scale.setScalar(k);
  const wrap = new T.Group(); wrap.add(d); at(wrap, 0, V.floor - 0.1);
  // (walking round the bottom: along a circle as wide as the glass lets him, facing the way he walks)
  const ring = Math.max(0, B.rIn(V.floor - 1) - 2.6 * k);
  live.bob.push((S) => { const t = S.t, a = t * 0.22; d.position.set(Math.cos(a) * ring, Math.abs(Math.sin(t * 2.2)) * 0.25, Math.sin(a) * ring); d.rotation.y = -a;
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 2.2 + i * Math.PI) * 0.35; }); arms.forEach((arm, i) => { arm.rotation.x = -Math.sin(t * 2.2 + i * Math.PI) * 0.4; }); });
  return wrap;
}
