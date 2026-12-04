// The ground round a FastCar circuit (ui/channels/fastcar.js paints it): on a grid every half unit over the track and
// a wide border round it, how far each spot is from the road's edge (D, 0 on the road), whether it is inside the loop
// (IN), and the progress of the road nearest it (P). Pure: of the track in use when it is begun (track.js useTrack()),
// so it can be made on another core (js/sport/work.js, TV-18), or a few rows at a time on the page.
import * as TR from './track.js';

export const FIELD_CELL = 0.5, FIELD_PAD = 45;
const wp = (p, lat, y = 0) => { const a = TR.at(p, lat); return [a.x, y, -a.z]; }; // (as the channel's: the track's z runs the other way to the world's)
// → { f (the field), rows(n): fills its next n rows → whether it is done }
export function fieldMaker() {
  const pts = []; for (let p = 0; p < TR.LAP; p += 0.5) { const [r, l] = TR.edges(p), c0 = wp(p, (r + l) / 2); pts.push([c0[0], c0[2], Math.abs(l - r) / 2, p]); }
  const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]), x0 = Math.min(...xs) - FIELD_PAD, z0 = Math.min(...zs) - FIELD_PAD;
  const nx = Math.ceil((Math.max(...xs) + FIELD_PAD - x0) / FIELD_CELL), nz = Math.ceil((Math.max(...zs) + FIELD_PAD - z0) / FIELD_CELL);
  const D = new Float32Array(nx * nz), P = new Float32Array(nx * nz), IN = new Uint8Array(nx * nz);
  const BUCKET = 4, buckets = new Map(); for (const q of pts) { const key = Math.floor((q[0] - x0) / BUCKET) * 4096 + Math.floor((q[1] - z0) / BUCKET); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(q); }
  let row = 0;
  const rows = (n) => { for (const end = Math.min(nz, row + n); row < end; row++) { const j = row;
    const z = z0 + (j + 0.5) * FIELD_CELL, cross = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= z) !== (b[1] <= z)) cross.push(a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
    cross.sort((u, v) => u - v);
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * FIELD_CELL; let best = Infinity, bp = pts[0];
      // (the nearest point of the road: the buckets round the spot, ring by ring, until no nearer one can be further out)
      const bi = Math.floor((x - x0) / BUCKET), bj = Math.floor((z - z0) / BUCKET);
      const look = (u, v) => { const got = buckets.get(u * 4096 + v); if (got) for (const q of got) { const e = (q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z); if (e < best) { best = e; bp = q; } } };
      for (let ring = 0; ring <= 9; ring++) { // (round the ring's edge only; past 36 units out the road is simply far)
        if (ring === 0) look(bi, bj); else for (let t2 = -ring; t2 < ring; t2++) { look(bi + t2, bj - ring); look(bi + ring, bj + t2); look(bi - t2, bj + ring); look(bi - ring, bj - t2); }
        if (best < Infinity && Math.sqrt(best) < ring * BUCKET) break;
      }
      if (best === Infinity) best = 99 * 99;
      const k = j * nx + i; D[k] = Math.max(0, Math.sqrt(best) - bp[2]); P[k] = bp[3]; let n = 0; for (const cx of cross) if (cx < x) n++; IN[k] = n & 1;
    }
  } return row >= nz; };
  return { f: { x0, z0, nx, nz, D, P, IN }, rows };
}
// a circuit's ground, whole (the track in use put back after)
export function fieldFor(id) { const was = TR.TRACK?.id; TR.useTrack(id); const m = fieldMaker(); if (was != null) TR.useTrack(was); m.rows(Infinity); return m.f; }
