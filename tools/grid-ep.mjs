// WN-7 the expected points: what a down, a distance and a spot are worth, on average, in the next score of the half to
// the side with the ball (+ its points, − the other side's, 0 if the half ends first), fitted from the league's own
// plays. For each down a smooth fit in the spot (yards from its own goal) and the distance (its log), so no number of
// the table is ours: the league's games set them. Writes js/content/gridep.js.
//
//   node tools/grid-ep.mjs [games=240] [seed=1]
import { writeFileSync } from 'node:fs';
const N = +(process.argv[2] || 240), SEED = +(process.argv[3] || 1);
const GI = await import('../js/sport/gridiron.js');
const rows = []; const t0 = Date.now();
for (let g = 0; g < N; g++) {
  const a = g % 24, b = (a + 1 + ((g * 7) % 23)) % 24;
  const m = GI.simulate(SEED * 100003 + g, [0, 0], [a, b]), ev = m.ev;
  // (each scoring change, in order, with its half)
  const half = (q) => (q <= 2 ? 1 : q <= 4 ? 2 : 3), scores = []; let last = [0, 0];
  ev.forEach((e, i) => { if (e.score && (e.score[0] !== last[0] || e.score[1] !== last[1])) { const k = e.score[0] > last[0] ? 0 : 1; scores.push({ i, h: half(e.q || 1), k, pts: e.score[k] - last[k] }); last = e.score.slice(); } });
  ev.forEach((e, i) => { if (e.act !== 'snap' || e.try || e.res === 'pen' || !e.down || e.yl == null) return;
    const h = half(e.q || 1), nx = scores.find((s) => s.i >= i); let y = 0;
    if (nx && nx.h === h) { // (a try's point goes with its touchdown)
      let pts = nx.pts; const after = scores.find((s) => s.i > nx.i && s.i - nx.i < 6 && s.k === nx.k); if (pts === 6 && after) pts += after.pts;
      y = nx.k === e.off ? pts : -pts; }
    rows.push([e.down, Math.max(1, e.togo), e.yl, y]); });
  if (g % 20 === 19) process.stderr.write(`${g + 1} games, ${rows.length} plays, ${Math.round((Date.now() - t0) / 1000)} s\n`);
}
// (least squares for each down: EP = b0 + b1·yl + b2·yl² + b3·ln(togo))
const fit = (R) => { const X = R.map(([, tg, yl]) => [1, yl / 100, (yl / 100) ** 2, Math.log(tg)]), Y = R.map((r) => r[3]), n = 4, A = [...Array(n)].map(() => Array(n).fill(0)), v = Array(n).fill(0);
  X.forEach((x, i) => { for (let p = 0; p < n; p++) { v[p] += x[p] * Y[i]; for (let q = 0; q < n; q++) A[p][q] += x[p] * x[q]; } });
  for (let p = 0; p < n; p++) { let mx = p; for (let r = p + 1; r < n; r++) if (Math.abs(A[r][p]) > Math.abs(A[mx][p])) mx = r; [A[p], A[mx]] = [A[mx], A[p]]; [v[p], v[mx]] = [v[mx], v[p]];
    for (let r = p + 1; r < n; r++) { const f = A[r][p] / A[p][p]; for (let q = p; q < n; q++) A[r][q] -= f * A[p][q]; v[r] -= f * v[p]; } }
  const b = Array(n).fill(0); for (let p = n - 1; p >= 0; p--) { let s = v[p]; for (let q = p + 1; q < n; q++) s -= A[p][q] * b[q]; b[p] = s / A[p][p]; } return b.map((x) => Math.round(x * 1000) / 1000); };
const B = [1, 2, 3, 4].map((d) => fit(rows.filter((r) => r[0] === d)));
const cnt = [1, 2, 3, 4].map((d) => rows.filter((r) => r[0] === d).length);
const out = `// WN-7 the expected points (tools/grid-ep.mjs: ${N} games, ${rows.length} plays, seed ${SEED}): for each down, the points
// the next score of the half is worth on average to the side with the ball, fitted from the league's plays as
// b0 + b1·(yl/100) + b2·(yl/100)² + b3·ln(togo) (yl: yards from its own goal). Plays a down: ${cnt.join(', ')}.
export const EP_FIT = ${JSON.stringify(B)};
`;
writeFileSync(new URL('../js/content/gridep.js', import.meta.url), out);
const ep = (d, tg, yl) => { const b = B[d - 1]; return b[0] + b[1] * yl / 100 + b[2] * (yl / 100) ** 2 + b[3] * Math.log(Math.max(1, tg)); };
console.log(out); console.log('1st & 10 at own 25:', ep(1, 10, 25).toFixed(2), '| own 50:', ep(1, 10, 50).toFixed(2), '| opp 20:', ep(1, 10, 80).toFixed(2), '| 3rd & 8 own 30:', ep(3, 8, 30).toFixed(2), '| 4th & 1 opp 40:', ep(4, 1, 60).toFixed(2));
