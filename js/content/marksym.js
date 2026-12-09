// GT-6j a club's letter with its animal built into it (as the Bengals cut their B with a tiger's stripes, the Rams curl
// a horn off their monogram, a ball club's script runs out into a tail): a letter from one of the display faces, then
// treated, each treatment a part of the animal worked into the letter's own shape: cut through it (stripes, bands, a
// shell's spiral, plates, whiskers), grown out of it (spines, quills, ears, a comb, a mane, a bill, a snout, a tail, a
// horn or tusk, arms, claws, a neck, a fin, flippers) or picked out on it in the light colour (a stripe down it, a
// belly). The letter is whatever the club's is today, so a renamed club's symbol follows it.
// treat: [{ t: kind, …its own }]; → parts [[kind ('f' the letter's colour, 'd' the light colour, 'x' cut), polys]] in
// the letter's units: its capitals 1 high, the baseline at y 0, up negative.
import { bounds } from './vector.js';

const TAU = Math.PI * 2;
const ring = (cx, cy, rx, ry = rx, n = 28, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const curve = (...p) => Array.from({ length: 21 }, (_, i) => { const t = i / 20, u = 1 - t; return p.length === 3 ? [0, 1].map((k) => u * u * p[0][k] + 2 * u * t * p[1][k] + t * t * p[2][k]) : [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); });
// a band along points, w0 wide at its start to w1 at its end (a taper), its ends round if asked
function band(pts, w0, w1 = w0) { const L = [], R = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(pts.length - 1, i + 1)], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w = (w0 + ((w1 - w0) * i) / Math.max(1, pts.length - 1)) / 2;
  L.push([pts[i][0] - (dy / l) * w, pts[i][1] + (dx / l) * w]); R.push([pts[i][0] + (dy / l) * w, pts[i][1] - (dx / l) * w]); } return [...L, ...R.reverse()]; }
const spiral = (cx, cy, r0, r1, turns, a0 = 0) => Array.from({ length: 64 }, (_, i) => { const t = i / 63, a = a0 + t * turns * TAU, r = r0 + (r1 - r0) * t; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const area = (p) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
const turnOne = (p, sgn) => (Math.sign(area(p)) === sgn ? p : p.slice().reverse());
// (a polygon cut to a convex one: what of it is inside)
function clipTo(poly, clip) {
  let out = poly; const n = clip.length, sgn = Math.sign(area(clip)) || 1;
  for (let i = 0; i < n && out.length; i++) { const [ax, ay] = clip[i], [bx, by] = clip[(i + 1) % n], side = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const was = out; out = []; for (let j = 0; j < was.length; j++) { const P = was[j], Q = was[(j + 1) % was.length], pi = sgn * side(P) >= 0, qi = sgn * side(Q) >= 0; if (pi) out.push(P); if (pi !== qi) { const d1 = side(P), d2 = side(Q), t = d1 / (d1 - d2); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } } }
  return out.length >= 3 ? out : null;
}
// is (x, y) inside the letter (nonzero)
function inside(polys, x, y) {
  let w = 0;
  for (const p of polys) for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], c = (x1 - x0) * (y - y0) - (x - x0) * (y1 - y0);
    if (y0 <= y) { if (y1 > y && c > 0) w++; } else if (y1 <= y && c < 0) w--; }
  return w !== 0;
}
// the letter's edge seen from a side: the first point of it met coming in from that side along a line
function edgeFrom(polys, b, side, at) { const n = 120, [x0, y0, x1, y1] = b;
  for (let i = 0; i <= n; i++) { const f = i / n; const [x, y] = side === 'top' ? [at, y0 + (y1 - y0) * f] : side === 'bottom' ? [at, y1 - (y1 - y0) * f] : side === 'left' ? [x0 + (x1 - x0) * f, at] : [x1 - (x1 - x0) * f, at]; if (inside(polys, x, y)) return [x, y]; }
  return null; }

// (the i-th of n points evenly across the letter, and its edge there seen from a side)
const along = (P, b, side, i, n) => { const x = b[0] + (b[2] - b[0]) * ((i + 0.5) / n); return [x, edgeFrom(P, b, side, x)]; };
// ---- the treatments: each (letter polys, bounds, options) → parts ----
const T = {
  // stripes cut in from the edges, curved and coming to a point (the Bengals' B)
  stripes: (P, b, { n = 3, depth = 0.5, w = 0.11, side = 'both' }) => { const [x0, y0, x1, y1] = b, W = x1 - x0, H = y1 - y0, out = [];
    for (let i = 0; i < n; i++) { const y = y0 + H * ((i + 0.6) / (n + 0.2)), fromL = side === 'left' || (side === 'both' && i % 2 === 0), ex = fromL ? x0 - 0.05 : x1 + 0.05, dir = fromL ? 1 : -1;
      out.push(band(curve([ex, y], [ex + dir * W * depth * 0.5, y - H * 0.08], [ex + dir * W * depth, y + H * 0.04]), w, 0)); }
    return [['x', out]]; },
  // bands straight across, slightly bowed (an armadillo's plates)
  bands: (P, b, { n = 4, w = 0.05 }) => { const [x0, y0, x1, y1] = b, H = y1 - y0; return [['x', Array.from({ length: n }, (_, i) => { const y = y0 + H * ((i + 1) / (n + 1)); return band(curve([x0 - 0.1, y], [(x0 + x1) / 2, y - 0.08], [x1 + 0.1, y]), w); })]]; },
  // spines along the top and down the back (a hedgehog's), quills longer and lighter-tipped (a porcupine's)
  spines: (P, b, { n = 9, len = 0.28, lean = -0.35, back = true, tips = false }) => { const [x0, y0, x1, y1] = b, f = [], d = [];
    const spike = ([x, y], nx, ny, l, base) => { const tx = -ny, ty = nx, tip = [x + nx * l, y + ny * l]; f.push([[x + tx * base, y + ty * base], tip, [x - tx * base, y - ty * base], [x - nx * 0.04, y - ny * 0.04]]); if (tips) d.push([[x + nx * l * 0.7 + tx * base * 0.3, y + ny * l * 0.7 + ty * base * 0.3], tip, [x + nx * l * 0.7 - tx * base * 0.3, y + ny * l * 0.7 - ty * base * 0.3]]); };
    const norm = (a, c) => { const l = Math.hypot(a, c); return [a / l, c / l]; };
    for (let i = 0; i < n; i++) { const [x, e] = along(P, b, 'top', i, n); if (e) { const [nx, ny] = norm(lean, -1); spike([e[0], e[1] + 0.03], nx, ny, len * (0.8 + 0.4 * ((i * 7) % 3) / 2), 0.055); } }
    if (back) for (let i = 0; i < Math.ceil(n / 2); i++) { const y = y0 + (y1 - y0) * ((i + 0.6) / (n / 2 + 0.6)), e = edgeFrom(P, b, 'left', y); if (e) { const [nx, ny] = norm(-1, lean * 0.6); spike([e[0] + 0.03, e[1]], nx, ny, len * 0.9, 0.05); } }
    return [['f', f], ...(d.length ? [['d', d]] : [])]; },
  // two ears on top: round (a panda's, a koala's fluffy), pointed (a squirrel's tufted), small (a beaver's, an otter's)
  ears: (P, b, { kind = 'round', r = 0.2, at = [0.22, 0.78] }) => { const [x0, , x1] = b, f = [], d = [];
    for (const k of at) { const x = x0 + (x1 - x0) * k, e = edgeFrom(P, b, 'top', x) || [x, b[1]], cy = e[1] - r * 0.55;
      if (kind === 'pointed') { f.push([[x - r * 0.8, e[1] + 0.05], [x + (k < 0.5 ? -0.08 : 0.08), e[1] - r * 2.2], [x + r * 0.8, e[1] + 0.05]]); d.push([[x - r * 0.4, e[1] - 0.02], [x + (k < 0.5 ? -0.06 : 0.06), e[1] - r * 1.5], [x + r * 0.4, e[1] - 0.02]]); continue; }
      f.push(ring(x, cy, r)); if (kind === 'fluffy') for (let j = 0; j < 7; j++) { const a = Math.PI + (j / 6) * Math.PI * (k < 0.5 ? 1 : -1) * 0.9 + (k < 0.5 ? -0.3 : 0.3); f.push(ring(x + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.32, r * 0.32, 12)); }
      d.push(ring(x, cy + r * 0.08, r * 0.5)); }
    return [['f', f], ['d', d]]; },
  // a comb along the top (a rooster's), in the light colour
  comb: (P, b, { n = 5, h = 0.32, from = 0.25, to = 0.75 }) => { const [x0, , x1] = b, pts = [], top = (x) => (edgeFrom(P, b, 'top', x) || [x, b[1]])[1];
    const a = x0 + (x1 - x0) * from, c = x0 + (x1 - x0) * to; pts.push([a, top(a) + 0.06]); for (let i = 0; i <= n * 2; i++) { const x = a + ((c - a) * i) / (n * 2), y = top(x); pts.push([x, i % 2 ? y - h * (0.7 + 0.3 * Math.sin(i)) : y - h * 0.25]); } pts.push([c, top(c) + 0.06]);
    return [['d', [pts]]]; },
  // a mane round the top and back (a lion's): tufts in a ring behind the letter
  mane: (P, b, { n = 13, r = 0.16 }) => { const [x0, y0, x1, y1] = b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 0.06, ry = (y1 - y0) / 2 + 0.04, f = [];
    for (let i = 0; i < n; i++) { const a = Math.PI * 0.75 + (i / (n - 1)) * Math.PI * 1.5, px = cx + rx * Math.cos(a), py = cy + ry * Math.sin(a), l = r * 1.6; f.push([[px - Math.sin(a) * r * 0.6, py + Math.cos(a) * r * 0.6], [px + Math.cos(a + 0.35) * l, py + Math.sin(a + 0.35) * l], [px + Math.sin(a) * r * 0.6, py - Math.cos(a) * r * 0.6]]); }
    return [['f', f]]; },
  // a bill out of the right side (a toucan's great one, a hummingbird's needle, a duck's flat one), light, a dark tip
  bill: (P, b, { len = 0.9, at = 0.3, w = 0.34, kind = 'great' }) => { const [, y0, , y1] = b, y = y0 + (y1 - y0) * at, e = edgeFrom(P, b, 'right', y) || [b[2], y], [x, yy] = [e[0] - 0.04, e[1]];
    if (kind === 'needle') return [['f', [band(curve([x, yy], [x + len * 0.5, yy + 0.02], [x + len, yy + 0.12]), 0.07, 0.01)]]];
    const outline = [[x, yy - w / 2], [x + len * 0.55, yy - w * 0.45], [x + len, yy + w * 0.15], [x + len * 0.5, yy + w * 0.4], [x, yy + w / 2]];
    return [['d', [outline]], ['f', [[[x + len * 0.72, yy - w * 0.36], [x + len, yy + w * 0.15], [x + len * 0.72, yy + w * 0.28]]]], ['xx', [band([[x + 0.03, yy + 0.02], [x + len * 0.8, yy + w * 0.1]], 0.025)]]]; },
  // a snout out and down (an anteater's long one), round at its end
  snout: (P, b, { len = 0.85, at = 0.35 }) => { const [, y0, , y1] = b, y = y0 + (y1 - y0) * at, e = edgeFrom(P, b, 'right', y) || [b[2], y];
    const s = curve([e[0] - 0.05, e[1]], [e[0] + len * 0.6, e[1] + 0.05], [e[0] + len, e[1] + len * 0.45]); return [['f', [band(s, 0.3, 0.09), ring(s.at(-1)[0], s.at(-1)[1], 0.05)]], ['x', [ring(e[0] + 0.08, e[1] - 0.05, 0.035)]]]; },
  // a tail off the foot: a ball club's swash run back under the letter, a beaver's paddle, a squirrel's bushy curl
  tail: (P, b, { kind = 'swash', len = 1.6 }) => { const [x0, y0, x1, y1] = b, W = x1 - x0;
    if (kind === 'paddle') { const c = [x1 + 0.16, y1 + 0.02], pad = ring(c[0], c[1], 0.26, 0.13, 28); return [['f', [band([[x1 - 0.1, y1 - 0.05], c], 0.12), pad]], ['xx', [-0.12, -0.04, 0.04, 0.12].map((k) => band([[c[0] + k - 0.05, c[1] - 0.1], [c[0] + k + 0.05, c[1] + 0.1]], 0.018))]]; }
    if (kind === 'bushy') return [['f', [band(curve([x1 - 0.1, y1 - 0.05], [x1 + 0.6, y1], [x1 + 0.6, y0 - 0.2], [x1 + 0.1, y0 - 0.2]), 0.22, 0.34)]], ['xx', [band(curve([x1 + 0.04, y1 - 0.2], [x1 + 0.45, y1 - 0.2], [x1 + 0.45, y0], [x1 + 0.15, y0 - 0.1]), 0.03)]]];
    if (kind === 'thin') return [['f', [band(curve([x1 - 0.08, y1 - 0.1], [x1 + 0.4, y1 - 0.1], [x1 + 0.55, y0 + 0.1], [x1 + 0.35, y0 - 0.1]), 0.07, 0.02), ring(x1 + 0.35, y0 - 0.12, 0.07)]]];
    return [['f', [band(curve([x1 - 0.06, y1 - 0.06], [x1 + 0.4, y1 + 0.18], [x0 + W * 0.5, y1 + 0.26], [x0 - len * 0.2, y1 + 0.12]), 0.12, 0.01)]]]; },
  // a horn or a tusk off the top corner, curling out and round (the Rams' horn, a mammoth's tusk), light
  horn: (P, b, { side = 'right', turns = 0.62, r = 0.55, w = 0.2, light = true }) => { const [x0, y0, x1, y1] = b, R = side === 'right', start = edgeFrom(P, b, 'top', R ? x1 - 0.12 : x0 + 0.12) || [R ? x1 : x0, y0];
    const pts = Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = (R ? -Math.PI : 0) + (R ? 1 : -1) * t * turns * TAU, rr = r * (1 - 0.55 * t); const cx = start[0] + (R ? r : -r) * 0.85, cy = start[1] + r * 0.2; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 1.05]; });
    pts[0] = [start[0], start[1] + 0.06]; return [[light ? 'd' : 'f', [band(pts, w, 0.02)]]]; },
  // arms curling down off the foot (an octopus's)
  arms: (P, b, { n = 4 }) => { const [x0, y0, x1, y1] = b, f = [];
    for (let i = 0; i < n; i++) { const [x, e0] = along(P, b, 'bottom', i, n), e = e0 || [x, y1], dir = i < n / 2 ? -1 : 1, c = curve([e[0], e[1] - 0.06], [e[0] + dir * 0.05, e[1] + 0.3], [e[0] + dir * 0.32, e[1] + 0.32], [e[0] + dir * 0.28, e[1] + 0.16]); f.push(band(c, 0.11, 0.03)); f.push(ring(c.at(-1)[0], c.at(-1)[1], 0.025)); }
    return [['f', f], ['d', Array.from({ length: n }, (_, i) => { const [x, e0] = along(P, b, 'bottom', i, n), e = e0 || [x, y1]; return ring(e[0] + (i < n / 2 ? -1 : 1) * 0.02, e[1] + 0.14, 0.02, 0.02, 10); })]]; },
  // a spiral cut into the middle (a snail's shell), its stalks up off the top with their eyes
  shell: (P, b, { stalks = true, r = 0.34 }) => { const [x0, y0, x1, y1] = b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, out = [['f', [ring(cx, cy, r + 0.04)]], ['xx', [band(spiral(cx, cy, 0.03, r, 2.3), 0.045)]]]; // (the counter filled and the spiral cut into it)
    if (stalks) { const e = edgeFrom(P, b, 'top', x1 - 0.15) || [x1, y0], s1 = curve([e[0], e[1] + 0.05], [e[0] + 0.05, e[1] - 0.25], [e[0] + 0.12, e[1] - 0.42]), s2 = curve([e[0] - 0.08, e[1] + 0.05], [e[0] - 0.1, e[1] - 0.2], [e[0] - 0.08, e[1] - 0.34]);
      out.push(['f', [band(s1, 0.06, 0.04), band(s2, 0.06, 0.04), ring(...s1.at(-1), 0.07), ring(...s2.at(-1), 0.065)]], ['d', [ring(s1.at(-1)[0] + 0.015, s1.at(-1)[1], 0.03), ring(s2.at(-1)[0] + 0.015, s2.at(-1)[1], 0.028)]]); }
    return out; },
  // hooked claws over the top (a sloth hanging on), or a pincer up off the corner (a crab's)
  claws: (P, b, { n = 3, kind = 'hooks' }) => { const [x0, y0, x1] = b;
    if (kind === 'pincer') { const e = edgeFrom(P, b, 'top', x1 - 0.1) || [x1, y0], c = [e[0] + 0.12, e[1] - 0.32]; return [['f', [band([[e[0] - 0.05, e[1] + 0.05], c], 0.16), band(curve(c, [c[0] - 0.22, c[1] - 0.2], [c[0] - 0.04, c[1] - 0.46]), 0.18, 0.03), band(curve(c, [c[0] + 0.22, c[1] - 0.12], [c[0] + 0.14, c[1] - 0.38]), 0.14, 0.03)]]]; }
    const f = []; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (0.25 + 0.2 * i), e = edgeFrom(P, b, 'top', x) || [x, y0]; f.push(band(curve([x - 0.02, e[1] + 0.14], [x - 0.06, e[1] - 0.24], [x + 0.22, e[1] - 0.26], [x + 0.24, e[1] + 0.04]), 0.09, 0.02)); }
    return [['f', f]]; },
  // a long neck up off the top (a flamingo's): an S, the head, the bill bent down and dark at its end
  neck: (P, b, { at = 0.8 }) => { const [x0, y0, x1] = b, e = edgeFrom(P, b, 'top', x0 + (x1 - x0) * at) || [x1, y0], n = curve([e[0], e[1] + 0.06], [e[0] + 0.3, e[1] - 0.25], [e[0] - 0.25, e[1] - 0.45], [e[0] + 0.02, e[1] - 0.8]), h = n.at(-1);
    return [['f', [band(n, 0.11, 0.08), ring(h[0], h[1], 0.1)]], ['d', [[[h[0] + 0.05, h[1] - 0.06], [h[0] + 0.24, h[1] - 0.02], [h[0] + 0.24, h[1] + 0.16], [h[0] + 0.06, h[1] + 0.05]]]], ['f', [[[h[0] + 0.17, h[1] + 0.07], [h[0] + 0.24, h[1] + 0.07], [h[0] + 0.24, h[1] + 0.18]]]], ['xx', [ring(h[0] - 0.02, h[1] - 0.02, 0.022)]]]; },
  // a dorsal fin up off the top and flukes off the foot (a dolphin's)
  fin: (P, b, { at = 0.45 }) => { const [x0, y0, x1, y1] = b, x = x0 + (x1 - x0) * at, e = edgeFrom(P, b, 'top', x) || [x, y0], g = edgeFrom(P, b, 'bottom', x0 + 0.1) || [x0, y1];
    return [['f', [[[e[0] - 0.1, e[1] + 0.05], [e[0] + 0.06, e[1] - 0.24], [e[0] + 0.04, e[1] - 0.08], [e[0] + 0.13, e[1] + 0.05]], [[g[0] + 0.05, g[1] - 0.06], [g[0] - 0.3, g[1] + 0.1], [g[0] - 0.12, g[1] + 0.02], [g[0] - 0.22, g[1] + 0.24], [g[0] + 0.12, g[1] + 0.02]]]]]; },
  // flippers out of the sides and a light belly on the letter (a penguin's)
  flippers: (P, b, { belly = true }) => { const [x0, y0, x1, y1] = b, H = y1 - y0, out = [['f', [band(curve([x0 + 0.04, y0 + H * 0.45], [x0 - 0.1, y0 + H * 0.55], [x0 - 0.13, y0 + H * 0.75]), 0.1, 0.03), band(curve([x1 - 0.04, y0 + H * 0.45], [x1 + 0.1, y0 + H * 0.55], [x1 + 0.13, y0 + H * 0.75]), 0.1, 0.03)]]];
    if (belly) { const egg = ring((x0 + x1) / 2, y0 + H * 0.62, (x1 - x0) * 0.32, H * 0.34, 32); out.push(['d', P.map((p) => clipTo(p, egg)).filter(Boolean)]); } return out; },
  // a light stripe down the middle of the letter (a badger's), or across (a skunk's would be)
  stripe: (P, b, { w = 0.2, at = 0.5 }) => { const [x0, y0, x1, y1] = b, x = x0 + (x1 - x0) * at, sl = [[x - w / 2, y0 - 1], [x + w / 2, y0 - 1], [x + w / 2, y1 + 1], [x - w / 2, y1 + 1]]; return [['d', P.map((p) => clipTo(p, sl)).filter(Boolean)]]; },
  // plates cut across it in a lattice (a tortoise's shell)
  plates: (P, b, { n = 3, w = 0.035 }) => { const [x0, y0, x1, y1] = b, W = x1 - x0, H = y1 - y0, cuts = [];
    for (let i = 1; i < n; i++) cuts.push(band([[x0 - 0.1, y0 + (H * i) / n], [x1 + 0.1, y0 + (H * i) / n]], w));
    for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) { const x = x0 + (W * (j + (i % 2) * 0.5)) / n; cuts.push(band([[x, y0 + (H * i) / n], [x, y0 + (H * (i + 1)) / n]], w)); }
    return [['x', cuts]]; },
  // whiskers cut out of one side (an otter's, a beaver's)
  whiskers: (P, b, { at = 0.55, side = 'right' }) => { const [x0, y0, x1, y1] = b, y = y0 + (y1 - y0) * at, R = side === 'right', x = R ? x1 : x0;
    return [['x', [-0.07, 0, 0.07].map((k) => band([[x + (R ? -0.32 : 0.32), y + k * 0.6], [x + (R ? 0.05 : -0.05), y + k]], 0.022))]]; },
  // teeth below the foot, light (a beaver's)
  teeth: (P, b, {}) => { const [x0, , x1, y1] = b, c = (x0 + x1) / 2; return [['d', [[[c - 0.1, y1 - 0.04], [c + 0.1, y1 - 0.04], [c + 0.1, y1 + 0.2], [c - 0.1, y1 + 0.2]]]], ['xx', [band([[c, y1 - 0.02], [c, y1 + 0.22]], 0.025)]]]; },
  // an eye in the letter (cut), where it reads as the animal's
  eye: (P, b, { at = [0.7, 0.3], r = 0.05 }) => { const [x0, y0, x1, y1] = b; return [['x', [ring(x0 + (x1 - x0) * at[0], y0 + (y1 - y0) * at[1], r)]]]; },
};
export const SYM_KINDS = Object.keys(T);
// the letter (its outlines, in the face's units, capitals cap high) with the treatments → parts, in the letter's units
export function symbolParts(polys, cap, treat = []) {
  const k = 1 / (cap || 700), raw = polys.map((p) => p.map(([x, y]) => [x * k, y * k])), big = raw.reduce((a, p) => (Math.abs(area(p)) > Math.abs(area(a)) ? p : a), raw[0] || []);
  const sgn = Math.sign(area(big)) || 1, P = raw, b = bounds(P); // (the letter as drawn: its counters stay holes; what grows out of it turns the way its outline does)
  const parts = [['f', P]];
  for (const tr of treat) { const f = T[tr.t]; if (!f) continue; for (const [kind, ps] of f(P, b, tr)) if (ps.length) parts.push([kind, ps.filter((p) => p && p.length >= 3).map((p) => turnOne(p, sgn))]); }
  // (the cuts take out the letter only: they come before what grows out of it)
  // (the cuts into the letter come before what grows out of it, so they take out the letter only; a cut in what grew
  // (xx: a line on a bill, a beaver's paddle) stays where it is)
  return [parts[0], ...parts.filter(([k], i) => i > 0 && k === 'x'), ...parts.filter(([k], i) => i > 0 && k !== 'x').map(([k, ps]) => [k === 'xx' ? 'x' : k, ps])];
}
