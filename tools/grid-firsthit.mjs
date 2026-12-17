// Grid Iron: who makes the first hit on which runs, against what the play's own blocking left him. From real full games
// with the engine's plan at the snap kept (globalThis.RUNPLAN): every designed run, the man who first got to the runner by
// where he lined up against the play (the play side or the back side of the ball, on the line, a backer, deep, outside;
// the end man is the outermost man on the line on his side), whether the play gave him to a blocker or left him free,
// and, given to one, whether that blocker got to him; with where the hit was and what the run made; and how the line call
// before the snap went (won: every free man found a blocker; held: one; nothing: the play as called; turned round: a misread).
//   node tools/grid-firsthit.mjs [games = 36]
globalThis.RUNPLAN = true;
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), PB = await import('../js/content/gridplaybook.js');
const at = (T, i, k) => [T[i][2 * Math.min(k, T[i].length / 2 - 1)], T[i][2 * Math.min(k, T[i].length / 2 - 1) + 1]];
const N = +(process.argv[2] || 36), rows = [];
const placeOf = (T, i, w0, pdir) => { // where defender i lined up against the play
  const q = at(T, i, 0), side = (q[1] - w0) * pdir > 1 ? 'PS' : (q[1] - w0) * pdir < -1 ? 'BS' : 'mid';
  if (q[0] < 2) { const line = []; for (let j = 11; j < 22; j++) { const r = at(T, j, 0); if (r[0] < 2) line.push([j, r[1]]); } const ends = side === 'mid' ? [] : [line.filter(([, w]) => Math.sign(w - w0) === Math.sign(q[1] - w0)).sort((a, b) => Math.abs(b[1] - w0) - Math.abs(a[1] - w0))[0]?.[0]];
    return side === 'mid' ? 'nose (over the ball)' : `${side} ${ends.includes(i) ? 'end man' : 'inside lineman'}`; }
  if (Math.abs(q[1] - w0) > 9) return `${side === 'mid' ? 'PS' : side} outside (corner/slot)`;
  if (q[0] <= 7) return side === 'mid' ? 'middle backer' : `${side} backer`;
  return 'deep (safety)'; };
for (let g = 0; g < N; g++) {
  const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  for (const e of m.ev) {
    if (e.act !== 'snap' || e.try || e.kind !== 'run' || !(e.runner <= 10) || e.res === 'pen' || !e.tracks || !e.bplan) continue;
    const T = e.tracks, Lk = e.links, bp = e.bplan, pdir = bp.pdir ?? (bp.w0 > 26.65 ? -1 : 1), w0 = bp.w0, type = PB.playOf(e.pid)?.design?.run?.type || '?', yds = e.yds ?? 0;
    const free = []; for (let i = 11; i < 22; i++) if (!bp.o.some((x) => x[1] === i || x[2] === i)) free.push(placeOf(T, i, w0, pdir));
    const who = e.ctBy, ctK = e.ctT != null ? Math.round(e.ctT * 10) : null;
    let place = 'no contact (out of bounds, a score)', status = '';
    if (who >= 11 && ctK != null) { place = placeOf(T, who, w0, pdir); const q0 = at(T, who, 0); const asg = bp.o.map((x, i) => [i, x]).filter(([, x]) => x[1] === who || x[2] === who);
      let was = false; for (let k = 0; k <= ctK && k < Lk[who].length; k++) { const l = (Lk[who][k] ?? 0) - 1; if (l >= 0 && l <= 10 && l !== e.runner) was = true; }
      const got = asg.some(([i]) => { for (let k = 0; k <= ctK && k < (Lk[i]?.length ?? 0); k++) if ((Lk[i][k] ?? 0) - 1 === who) return true; return false; });
      status = !asg.length ? (was ? 'left free, picked up by another, got off him' : q0[0] >= 2 ? 'left free by the play (off the line: the climbers\' and the runner\'s)' : bp.lc === 'nil' || bp.lc === 'rev' ? 'left free: the line call missed him' : 'left free: no blocker to spare (out-numbered on that side)') : got ? 'given to a blocker, got off him' : was ? 'given to a blocker who never got there, another engaged him' : 'given to a blocker who never got there'; }
    const lc = { win: 'won', hold: 'held', nil: 'nothing', rev: 'turned round' }[bp.lc] ?? 'no call needed';
    rows.push({ type, lc, place, status, yds, ctD: e.ctD, behind: e.ctD != null && e.ctD < 0, free });
  }
}
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, mean = (A) => (A.reduce((s, x) => s + x, 0) / Math.max(1, A.length)).toFixed(1);
const tally = (A, f, n = 8) => { const c = {}; for (const x of A) for (const k of [].concat(f(x))) c[k] = (c[k] || 0) + 1; return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, n); };
console.log(`WHO MAKES THE FIRST HIT — ${N} real games, ${rows.length} designed runs. PS = the play side of the ball, BS = the back side; the end man is the outermost man on the line on his side.`);
for (const t of ['all', ...[...new Set(rows.map((r) => r.type))].sort()]) {
  const A = t === 'all' ? rows : rows.filter((r) => r.type === t); if (A.length < 20) continue;
  console.log(`\n${t.toUpperCase()} — ${A.length} runs, ${mean(A.map((r) => r.yds))} a carry, first hit behind the line ${pct(A.filter((r) => r.behind).length, A.length)}`);
  console.log(`  the line call (GM-9p: the centre re-points the men without a man onto a man the play left free on the line): ${tally(A, (r) => r.lc, 5).map(([k, v]) => { const B = A.filter((r) => r.lc === k); return `${k} ${pct(v, A.length)} (${mean(B.map((r) => r.yds))} a carry)`; }).join(', ')}`);
  console.log(`  the play leaves free at the snap (a run on average): ${tally(A, (r) => r.free, 6).map(([k, v]) => `${k} ${(v / A.length).toFixed(2)}`).join(', ')}`);
  console.log(`  first hit by                       share  behind the line   ypc  | how he got there`);
  for (const [k, v] of tally(A, (r) => r.place, 9)) { const B = A.filter((r) => r.place === k); console.log(`    ${k.padEnd(32)} ${pct(v, A.length).padStart(4)}   ${pct(B.filter((r) => r.behind).length, B.length).padStart(4)}          ${mean(B.map((r) => r.yds)).padStart(5)}  | ${tally(B, (r) => r.status, 3).map(([s, n]) => `${s} ${pct(n, B.length)}`).join('; ')}`); }
}
