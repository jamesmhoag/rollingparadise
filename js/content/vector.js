// GT-6b vector drawing for the marks: SVG path data read into outlines (curves flattened), moved, turned and scaled,
// and filled by scanline (nonzero winding, as SVG and the fonts fill) onto a grid of any size. Plain arithmetic, no
// canvas: the same in the browser, in a worker and in the checks. The marks are drawn this way at whatever size the
// picture wants them; the coarsening is the picture's own (its pixels), never the design's.

// ---- paths ----
// d → [[x, y] …] closed outlines (each subpath its own), curves cut into short straight pieces
export function parsePath(d, steps = 10) {
  const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0, lcx = null, lcy = null, lq = null;
  const toks = String(d).match(/[a-df-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []; let i = 0, cmd = '';
  const n = () => +toks[i++];
  const start = () => { if (cur && cur.length > 2) out.push(cur); cur = [[x, y]]; };
  const line = (nx, ny) => { if (!cur) start(); cur.push([nx, ny]); x = nx; y = ny; };
  const cubic = (x1, y1, x2, y2, x3, y3) => { const x0 = x, y0 = y; for (let k = 1; k <= steps; k++) { const t = k / steps, u = 1 - t; line(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); } lcx = x2; lcy = y2; };
  const quad = (x1, y1, x2, y2) => { const x0 = x, y0 = y; for (let k = 1; k <= steps; k++) { const t = k / steps, u = 1 - t; line(u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2); } lq = [x1, y1]; };
  const arc = (rx, ry, rot, large, sweep, x2, y2) => { // (the SVG arc, by its centre)
    const x1 = x, y1 = y; if (!rx || !ry) return line(x2, y2); rx = Math.abs(rx); ry = Math.abs(ry); const ph = (rot * Math.PI) / 180, c = Math.cos(ph), s = Math.sin(ph);
    const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = c * dx + s * dy, yp = -s * dx + c * dy; let L = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry); if (L > 1) { L = Math.sqrt(L); rx *= L; ry *= L; }
    const sg = large === sweep ? -1 : 1, num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp, co = sg * Math.sqrt(Math.max(0, num / (rx * rx * yp * yp + ry * ry * xp * xp))), cxp = (co * rx * yp) / ry, cyp = (-co * ry * xp) / rx;
    const cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2, ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry); let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry); if (!sweep && dt > 0) dt -= 2 * Math.PI; if (sweep && dt < 0) dt += 2 * Math.PI;
    const k2 = Math.max(4, Math.ceil((Math.abs(dt) / (Math.PI / 2)) * steps)); for (let k = 1; k <= k2; k++) { const t = t1 + (dt * k) / k2; line(cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c); } };
  while (i < toks.length) {
    if (/^[a-df-z]$/i.test(toks[i])) cmd = toks[i++]; const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { x = n() + ox; y = n() + oy; start(); sx = x; sy = y; cmd = rel ? 'l' : 'L'; lcx = lq = null; continue; }
    if (C === 'Z') { if (cur) { out.push(cur); cur = null; } x = sx; y = sy; lcx = lq = null; continue; }
    if (C === 'L') { line(n() + ox, n() + oy); lcx = lq = null; }
    else if (C === 'H') { line(n() + ox, y); lcx = lq = null; } else if (C === 'V') { line(x, n() + oy); lcx = lq = null; }
    else if (C === 'C') { const a = [n() + ox, n() + oy, n() + ox, n() + oy, n() + ox, n() + oy]; cubic(...a); lq = null; }
    else if (C === 'S') { const r1 = lcx == null ? [x, y] : [2 * x - lcx, 2 * y - lcy], a = [n() + ox, n() + oy, n() + ox, n() + oy]; cubic(r1[0], r1[1], ...a); lq = null; }
    else if (C === 'Q') { const a = [n() + ox, n() + oy, n() + ox, n() + oy]; quad(...a); lcx = null; }
    else if (C === 'T') { const r1 = lq ? [2 * x - lq[0], 2 * y - lq[1]] : [x, y]; quad(r1[0], r1[1], n() + ox, n() + oy); lcx = null; }
    else if (C === 'A') { const a = [n(), n(), n(), n(), n(), n() + ox, n() + oy]; arc(...a); lcx = lq = null; }
    else { i++; continue; }
  }
  if (cur && cur.length > 2) out.push(cur);
  return out;
}
// outlines' bounds: [x0, y0, x1, y1]
export function bounds(polys) { let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity; for (const p of polys) for (const [x, y] of p) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > e) e = y; } return [a, b, c, e]; }
// outlines through a transform: (x, y) → (a x + c y + e, b x + d y + f)
export const apply = (polys, [a, b, c, d, e, f]) => polys.map((p) => p.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]));
export const mul = ([a1, b1, c1, d1, e1, f1], [a2, b2, c2, d2, e2, f2]) => [a1 * a2 + c1 * b2, b1 * a2 + d1 * b2, a1 * c2 + c1 * d2, b1 * c2 + d1 * d2, a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1];
export const move = (x, y) => [1, 0, 0, 1, x, y], scale = (sx, sy = sx) => [sx, 0, 0, sy, 0, 0], turn = (deg) => { const r = (deg * Math.PI) / 180; return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]; };
// a closed outline the other way round (a hole, under nonzero)
export const reversed = (p) => p.slice().reverse();
// polygon helpers in a unit box: a regular n-gon, a star, a circle (as an n-gon)
export const ngon = (n, r = 0.5, cx = 0.5, cy = 0.5, a0 = -Math.PI / 2) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos(a0 + (k * 2 * Math.PI) / n), cy + r * Math.sin(a0 + (k * 2 * Math.PI) / n)]);
export const star = (n, r, ri, cx = 0.5, cy = 0.5) => Array.from({ length: n * 2 }, (_, k) => { const rr = k % 2 ? ri : r, a = -Math.PI / 2 + (k * Math.PI) / n; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });

// ---- filling ----
// which samples of a g × g grid (sample centres at (i + 0.5) / g of the unit square) are inside the outlines, by
// nonzero winding → Uint8Array g × g of 0 / 1
export function fill(polys, g) {
  const m = new Uint8Array(g * g), edges = [];
  for (const p of polys) for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; if (a[1] === b[1]) continue; const up = a[1] < b[1]; const [p0, p1] = up ? [a, b] : [b, a]; edges.push([p0[0] * g, p0[1] * g, p1[0] * g, p1[1] * g, up ? 1 : -1]); }
  if (!edges.length) return m;
  let y0 = Infinity, y1 = -Infinity; for (const e of edges) { if (e[1] < y0) y0 = e[1]; if (e[3] > y1) y1 = e[3]; }
  const xs = [];
  for (let j = Math.max(0, Math.floor(y0 - 0.5)); j <= Math.min(g - 1, Math.ceil(y1)); j++) {
    const yc = j + 0.5; xs.length = 0;
    for (const e of edges) if (yc >= e[1] && yc < e[3]) xs.push([e[0] + ((yc - e[1]) * (e[2] - e[0])) / (e[3] - e[1]), e[4]]);
    if (!xs.length) continue; xs.sort((p, q) => p[0] - q[0]);
    let w = 0; for (let k = 0; k < xs.length - 1; k++) { w += xs[k][1]; if (!w) continue; const a = Math.max(0, Math.ceil(xs[k][0] - 0.5)), b = Math.min(g - 1, Math.floor(xs[k + 1][0] - 0.5)); for (let i = a; i <= b; i++) m[j * g + i] = 1; }
  }
  return m;
}
// a mask grown by r samples all round (an outline's stroke): a disc swept over it
export function grow(m, g, r) {
  if (r <= 0) return m; const out = new Uint8Array(g * g), R = Math.ceil(r), off = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= r * r + 0.25) off.push([dx, dy]);
  // (only from the mask's edge: an inside sample with an outside neighbour)
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const i = y * g + x; if (!m[i]) continue; out[i] = 1;
    const edge = x === 0 || y === 0 || x === g - 1 || y === g - 1 || !m[i - 1] || !m[i + 1] || !m[i - g] || !m[i + g]; if (!edge) continue;
    for (const [dx, dy] of off) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < g && Y < g) out[Y * g + X] = 1; } }
  return out;
}
// outlines as SVG path data (for the gear's marks and the maker's sharp view)
export const pathOf = (polys, k = 1, dp = 2) => polys.map((p) => `M${p.map(([x, y]) => `${(x * k).toFixed(dp)} ${(y * k).toFixed(dp)}`).join('L')}Z`).join('');
