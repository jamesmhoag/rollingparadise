// WN-8 the win probability: the chance the side with the ball goes on to win, from its lead, the time left and its
// ball's expected points (content/gridep.js EP_FIT, tools/grid-ep.mjs), fitted from the league's own games as a
// logistic on [1, home, margin, ep, margin/√τ, ep/√τ] (τ: minutes left + 1). Also KO_YL: where a kickoff's ball
// starts, on average (the receiving side's first snap after it). Writes WP_FIT and KO_YL into js/content/gridep.js.
//
//   node tools/grid-wp.mjs [games=240] [seed=7]
import { readFileSync, writeFileSync } from 'node:fs';
const N = +(process.argv[2] || 240), SEED = +(process.argv[3] || 7);
const GI = await import('../js/sport/gridiron.js');
const { statesOf, epOf } = await import('../js/sport/gridepa.js');
const raw = [], starts = [], t0 = Date.now();
for (let g = 0; g < N; g++) {
  const a = g % 24, b = (a + 1 + ((g * 7) % 23)) % 24, m = GI.simulate(SEED * 100003 + g, [0, 0], [a, b]);
  // (where a kickoff's ball starts: the next snap's spot, when the receiving side has it)
  m.ev.forEach((e, i) => { if (e.act !== 'kick' || e.td) return; const n = m.ev.slice(i + 1).find((f) => f.act === 'snap' || f.act === 'kick'); if (n?.act === 'snap' && !n.try && n.off === (e.rec ?? 1 - e.off) && n.down === 1) starts.push(n.yl); });
  const tie = m.winner == null || m.winner < 0 || m.score[0] === m.score[1];
  for (const s of statesOf(m.ev, GI.quarterSecs)) raw.push([s.e.act === 'kick', s.home, s.margin, s.ep, s.secs, tie ? 0.5 : m.winner === s.k ? 1 : 0]);
  if (g % 20 === 19) process.stderr.write(`${g + 1} games, ${Math.round((Date.now() - t0) / 1000)} s\n`);
}
const KO = Math.round(starts.reduce((x, y) => x + y, 0) / starts.length);
const rows = raw.map(([kick, home, margin, ep0, secs, y]) => { const ep = kick ? epOf(1, 10, KO) : ep0, r = 1 / Math.sqrt(secs / 60 + 1); return [[1, home, margin, ep, margin * r, ep * r], y, secs]; });
// (the logistic by Newton's method)
const n = 6; let b = Array(n).fill(0);
for (let it = 0; it < 30; it++) {
  const H = [...Array(n)].map(() => Array(n).fill(0)), g = Array(n).fill(0);
  for (const [x, y] of rows) { const z = x.reduce((s, v, j) => s + v * b[j], 0), p = 1 / (1 + Math.exp(-z)), w = p * (1 - p);
    for (let j = 0; j < n; j++) { g[j] += (y - p) * x[j]; for (let k = 0; k < n; k++) H[j][k] += w * x[j] * x[k]; } }
  for (let j = 0; j < n; j++) H[j][j] += 1e-6;
  // (solve H d = g)
  const A = H.map((r, j) => [...r, g[j]]);
  for (let p = 0; p < n; p++) { let mx = p; for (let r = p + 1; r < n; r++) if (Math.abs(A[r][p]) > Math.abs(A[mx][p])) mx = r; [A[p], A[mx]] = [A[mx], A[p]];
    for (let r = p + 1; r < n; r++) { const f = A[r][p] / A[p][p]; for (let q = p; q <= n; q++) A[r][q] -= f * A[p][q]; } }
  const d = Array(n).fill(0); for (let p = n - 1; p >= 0; p--) { let s = A[p][n]; for (let q = p + 1; q < n; q++) s -= A[p][q] * d[q]; d[p] = s / A[p][p]; }
  b = b.map((v, j) => v + d[j]); if (Math.max(...d.map(Math.abs)) < 1e-7) break;
}
b = b.map((x) => Math.round(x * 10000) / 10000);
const P = (x) => 1 / (1 + Math.exp(-x.reduce((s, v, j) => s + v * b[j], 0)));
// (calibration: predicted against what happened, in tenths; and by how late)
const cal = [...Array(10)].map(() => [0, 0, 0]);
for (const [x, y] of rows) { const p = P(x), c = cal[Math.min(9, Math.floor(p * 10))]; c[0] += p; c[1] += y; c[2]++; }
let ll = 0; for (const [x, y] of rows) { const p = Math.min(1 - 1e-9, Math.max(1e-9, P(x))); ll += y * Math.log(p) + (1 - y) * Math.log(1 - p); }
const src = readFileSync(new URL('../js/content/gridep.js', import.meta.url), 'utf8').replace(/\/\/ WN-8 the win probability[\s\S]*$/, '');
const out = `// WN-8 the win probability (tools/grid-wp.mjs: ${N} games, ${rows.length} states, seed ${SEED}): the chance the side with
// the ball wins, a logistic on [1, home, margin, ep, margin/√τ, ep/√τ], τ the minutes left + 1. KO_YL: where a
// kickoff's ball starts on average (${starts.length} kickoffs).
export const WP_FIT = ${JSON.stringify(b)}, KO_YL = ${KO};
`;
writeFileSync(new URL('../js/content/gridep.js', import.meta.url), src + out);
console.log(out);
console.log('log-loss a state:', (-ll / rows.length).toFixed(4));
console.log('calibration (predicted → won, n):'); cal.forEach((c, i) => c[2] && console.log(`  ${i / 10}-${(i + 1) / 10}: ${(c[0] / c[2]).toFixed(3)} → ${(c[1] / c[2]).toFixed(3)}  (${c[2]})`));
const ex = (m, ep, mins, h) => P([1, h, m, ep, m / Math.sqrt(mins + 1), ep / Math.sqrt(mins + 1)]).toFixed(3);
console.log('kickoff, 0-0, 60 min, home receiving:', ex(0, epOf(1, 10, KO), 60, 1), '| up 7, 2 min left, own 25:', ex(7, epOf(1, 10, 25), 2, 1), '| down 3, 1 min, 1st & 10 opp 30:', ex(-3, epOf(1, 10, 70), 1, -1), '| up 14, 30 min:', ex(14, epOf(1, 10, 25), 30, 1));
