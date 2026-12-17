// Grid Iron: the runs that lose or gain nothing, against the runs that gain. From real full games with the engine's plan at the
// snap (globalThis.RUNPLAN) and every roll of the snap (globalThis.SNAPLOG) kept. Each designed run is put in one band by its
// yards (a loss, no gain, 1-3, 4+) and read for: WHAT (the scheme, the defence's front and its personnel), WHEN (the hand-off,
// the first hit, the runner over the line), WHERE (how deep and how far from the play's hole the first hit came), WHO (the man
// who first hit him: where he lined up, whether the play gave him to a blocker and what that blocker did), HOW (each roll
// between the hitter and his blocker, the runner's reads, the tackle) and WHY (one reason for each run, from the above, in a
// fixed order: the first that fits).
//   node tools/grid-negative.mjs [games = 36]
globalThis.RUNPLAN = true; globalThis.SNAPLOG = true;
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), PB = await import('../js/content/gridplaybook.js');
const N = +(process.argv[2] || 36), rows = [];
const nT = (T, i) => T[i].length / 2, at = (T, i, k) => { const j = Math.max(0, Math.min(k, nT(T, i) - 1)); return [T[i][2 * j], T[i][2 * j + 1]]; };
const dd = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const placeOf = (T, i, w0, pdir) => {
  const q = at(T, i, 0), side = (q[1] - w0) * pdir > 1 ? 'PS' : (q[1] - w0) * pdir < -1 ? 'BS' : 'mid';
  if (q[0] < 2) { const line = []; for (let j = 11; j < 22; j++) { const r = at(T, j, 0); if (r[0] < 2) line.push([j, r[1]]); } const end = line.filter(([, w]) => Math.sign(w - w0) === Math.sign(q[1] - w0)).sort((a, b) => Math.abs(b[1] - w0) - Math.abs(a[1] - w0))[0]?.[0];
    return side === 'mid' ? 'nose' : `${side} ${end === i ? 'end man' : 'inside DL'}`; }
  if (Math.abs(q[1] - w0) > 9) return `${side === 'mid' ? 'PS' : side} outside`;
  if (q[0] <= 7) return side === 'mid' ? 'mid backer' : `${side} backer`;
  return 'deep'; };
const band = (y) => (y < 0 ? 'loss' : y === 0 ? 'zero' : y <= 3 ? '1-3' : '4+');
for (let g = 0; g < N; g++) {
  const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  for (const e of m.ev) {
    if (e.act !== 'snap' || e.try || e.kind !== 'run' || !(e.runner <= 10) || e.res === 'pen' || !e.tracks || !e.bplan || !e.rolls) continue;
    const T = e.tracks, bp = e.bplan, rl = e.rolls, car = e.runner, w0 = bp.w0, pdir = bp.pdir ?? (w0 > 26.65 ? -1 : 1), yds = e.yds ?? 0;
    const type = PB.playOf(e.pid)?.design?.run?.type || '?', [front, cover] = (e.dplay || '').split('/').slice(1, 3);
    // WHEN: the hand-off (the ball within half a yard of the runner), over the line (his depth past 0), the first hit
    let kH = null; if (e.ball) for (let k = 0; k < e.ball.length / 3; k++) { if (dd([e.ball[3 * k], e.ball[3 * k + 1]], at(T, car, k)) < 0.6) { kH = k; break; } }
    let kX = null; for (let k = 0; k < nT(T, car); k++) if (at(T, car, k)[0] > 0) { kX = k; break; }
    const ctK = e.ctT != null ? Math.round(e.ctT * 10) : null, by = e.ctBy;
    const r = { type, front, cover, dpers: e.dpers, down: e.down, lc: { win: 'won', hold: 'held', nil: 'nothing', rev: 'misread' }[bp.lc] ?? 'none', yds, b: band(yds),
      tH: kH != null ? kH / 10 : null, dH: kH != null ? at(T, car, kH)[0] : null, tX: kX != null ? kX / 10 : null, tC: e.ctT ?? null, dC: e.ctD ?? null, after: e.ctD != null ? e.d - e.ctD : null };
    // WHERE: across the field, from the play's hole (+ = outside it toward the play side)
    if (ctK != null && typeof bp.hole === 'number') r.wC = (at(T, car, ctK)[1] - bp.hole) * pdir;
    // the runner's reads and the tackle
    const mine = rl.filter((x) => x.t <= (e.ctT ?? 99) + 0.05 && x.kind === 'slip' && (x.a.includes(car) || x.b.includes(car)));
    r.reads = mine.map((x) => (x.a[0] === car ? 'R' : 'D') + ':' + x.res);
    const tk = rl.filter((x) => (x.kind === 'tackle' || x.kind.startsWith('tackle')) && x.b.includes(car));
    r.tk1 = tk[0]?.res ?? null; r.tkN = tk.length;
    // WHO: the first man to hit him, and his blocker
    if (by >= 11 && ctK != null) {
      r.place = placeOf(T, by, w0, pdir);
      const asg = bp.o.map((x, i) => [i, x]).filter(([, x]) => x[1] === by || x[2] === by).map(([i]) => i);
      r.asg = asg.length ? asg.map((i) => bp.o[i][0] + (bp.o[i][3] ? '/' + bp.o[i][3] : '')).join('+') : 'none';
      const blk = rl.filter((x) => x.t <= e.ctT + 0.05 && ['runblock', 'climb', 'stalk'].includes(x.kind) && x.b.includes(by));
      r.blkBy = blk.length ? (blk.some((x) => x.a.some((i) => asg.includes(i))) ? 'his blocker' : 'another') : 'nobody';
      r.blk = blk.map((x) => x.res).join(',');
      r.last = blk.length ? blk[blk.length - 1].res : null;
      // the assigned blocker's closest approach to his man before the hit, and when
      if (asg.length) { let best = 99, kb = null; for (const i of asg) for (let k = 0; k <= ctK; k++) { const q = dd(at(T, i, k), at(T, by, k)); if (q < best) { best = q; kb = k; } } r.near = best; r.nearT = kb / 10; }
      r.hitAt0 = at(T, by, 0); r.hitTo = at(T, by, ctK);
      r.free = !asg.length;
    } else r.place = 'no contact';
    // GM-49b off a block because his blocker is no longer in his way to the ball: how many a run, how many before the block had a single roll
    const ob = (e.offb || []).map((x) => ({ ...x, rolled: rl.some((y) => y.t <= x.tt && ['runblock', 'climb', 'stalk'].includes(y.kind) && y.a.includes(x.of) && y.b.includes(x.by)) }));
    r.obN = ob.length; r.obPre = ob.filter((x) => !x.rolled).length;
    if (by >= 11 && ctK != null) { const h = ob.filter((x) => x.by === by && x.tt <= e.ctT + 0.05); r.hitOff = h.length ? (h.some((x) => !x.rolled) ? 'off a block before its first roll' : 'off a block after its rolls') : 'never off a block that way'; }
    // WHY: the first that fits
    r.why = r.place === 'no contact' ? 'no contact'
      : r.dC >= 0 ? (r.after < 1 ? 'met at/past the line, no ground after' : 'met at/past the line, ground after')
      : r.hitOff === 'off a block before its first roll' ? 'blocked, off it before the first roll (GM-49b)'
      : r.free ? (r.hitAt0[0] < 2 ? (bp.lc === 'nil' || bp.lc === 'rev' ? 'line man left free (call missed)' : 'line man left free (no call / out-numbered)') : 'off-line man left free')
      : r.blkBy === 'nobody' ? (r.near < 1.2 ? 'blocker reached him, no block rolled' : 'blocker never reached him')
      : r.blkBy === 'another' ? 'another blocked him, he got off'
      : `his blocker engaged, last roll ${r.last}`;
    r.g = g; r.pid = e.pid; r.q = e.q; r.t = Math.round(e.t);
    rows.push(r);
  }
}
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, avg = (A) => { const B = A.filter((x) => x != null && isFinite(x)); return B.length ? (B.reduce((s, x) => s + x, 0) / B.length).toFixed(2) : '-'; };
const tally = (A, f, n = 10) => { const c = {}; for (const x of A) for (const k of [].concat(f(x))) if (k != null) c[k] = (c[k] || 0) + 1; return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, n); };
const B = ['loss', 'zero', '1-3', '4+'], by = Object.fromEntries(B.map((k) => [k, rows.filter((r) => r.b === k)]));
const col = (f) => B.map((k) => String(f(by[k])).padStart(9)).join('');
console.log(`NEGATIVE AND NO-GAIN RUNS — ${N} real games, ${rows.length} designed runs: ${B.map((k) => `${k} ${pct(by[k].length, rows.length)}`).join(', ')}`);
console.log(`\n${''.padEnd(44)}${B.map((k) => k.padStart(9)).join('')}`);
const line = (lab, f) => console.log(`${lab.padEnd(44)}${col(f)}`);
console.log('WHEN (seconds from the snap)');
line('  hand-off', (A) => avg(A.map((r) => r.tH)));
line('  runner depth at the hand-off (yd)', (A) => avg(A.map((r) => r.dH)));
line('  first hit', (A) => avg(A.map((r) => r.tC)));
line('  first hit before the hand-off +0.3 s', (A) => pct(A.filter((r) => r.tC != null && r.tH != null && r.tC <= r.tH + 0.3).length, A.length));
line('  runner over the line (of those that got there)', (A) => avg(A.map((r) => r.tX)));
line('  never over the line', (A) => pct(A.filter((r) => r.tX == null).length, A.length));
console.log('WHERE');
line('  first hit depth (yd, - = behind the line)', (A) => avg(A.map((r) => r.dC)));
line('  first hit behind the line', (A) => pct(A.filter((r) => r.dC < 0).length, A.length));
line('  first hit 2+ yd behind', (A) => pct(A.filter((r) => r.dC <= -2).length, A.length));
line('  across from the hole (+ = outside it)', (A) => avg(A.map((r) => r.wC)));
line('  ground after the first hit (yd)', (A) => avg(A.map((r) => r.after)));
console.log('WHO made the first hit');
for (const [k] of tally(rows, (r) => r.place, 9)) line(`  ${k}`, (A) => pct(A.filter((r) => r.place === k).length, A.length));
console.log('  his assignment at the snap');
for (const [k] of tally(rows, (r) => r.asg, 8)) line(`    ${k}`, (A) => pct(A.filter((r) => r.asg === k).length, A.length));
console.log('HOW');
line('  hitter never had a block rolled on him', (A) => pct(A.filter((r) => r.blkBy === 'nobody').length, A.length));
line('    ...though given to a blocker', (A) => pct(A.filter((r) => r.blkBy === 'nobody' && !r.free).length, A.length));
line('    ...given, blocker within 1.2 yd of him', (A) => pct(A.filter((r) => r.blkBy === 'nobody' && !r.free && r.near < 1.2).length, A.length));
line('  given: blocker\'s closest (yd)', (A) => avg(A.filter((r) => r.free === false).map((r) => r.near)));
for (const res of ['win', 'nil', 'hold', 'rev']) line(`  last block roll on the hitter: ${res}`, (A) => pct(A.filter((r) => r.last === res).length, A.length));
line('  off-block releases a run (GM-49b)', (A) => avg(A.map((r) => r.obN)));
line('    ...of them before the block\'s first roll', (A) => avg(A.map((r) => r.obPre)));
for (const k of ['off a block before its first roll', 'off a block after its rolls']) line(`  hitter: ${k}`, (A) => pct(A.filter((r) => r.hitOff === k).length, A.length));
line('  a slip roll with the runner before the hit', (A) => pct(A.filter((r) => r.reads.length).length, A.length));
line('  first tackle roll: win (down)', (A) => pct(A.filter((r) => r.tk1 === 'win').length, A.filter((r) => r.tk1).length));
line('  first tackle roll: escape', (A) => pct(A.filter((r) => r.tk1 === 'nil' || r.tk1 === 'hold').length, A.filter((r) => r.tk1).length));
line('  first tackle roll: rev (broken)', (A) => pct(A.filter((r) => r.tk1 === 'rev').length, A.filter((r) => r.tk1).length));
line('  tackle rolls a run', (A) => avg(A.map((r) => r.tkN)));
console.log('WHY (the first that fits)');
for (const [k] of tally(rows, (r) => r.why, 12)) line(`  ${k}`, (A) => pct(A.filter((r) => r.why === k).length, A.length));
console.log('WHAT: loss and zero share by scheme / front / defence personnel / line call (n)');
for (const [lab, f] of [['scheme', (r) => r.type], ['front', (r) => r.front], ['defence personnel', (r) => r.dpers], ['line call', (r) => r.lc], ['down', (r) => String(r.down)]]) {
  console.log(`  ${lab}`);
  for (const [k, n] of tally(rows, f, 10)) { const A = rows.filter((r) => String(f(r)) === k); console.log(`    ${String(k).padEnd(20)} n ${String(n).padStart(4)}   loss ${pct(A.filter((r) => r.b === 'loss').length, n).padStart(4)}  zero ${pct(A.filter((r) => r.b === 'zero').length, n).padStart(4)}  ypc ${avg(A.map((r) => r.yds))}`); }
}
console.log('\nWHY by scheme, losses and zeros together');
const NZ = rows.filter((r) => r.yds <= 0);
for (const [t, n] of tally(NZ, (r) => r.type, 8)) { const A = NZ.filter((r) => r.type === t); console.log(`  ${t.padEnd(14)} ${String(n).padStart(4)}: ${tally(A, (r) => r.why, 5).map(([k, v]) => `${k} ${pct(v, n)}`).join('; ')}`); }
console.log('\nsamples (losses whose blocker was in reach and no block was rolled): game, quarter, time, play, hitter from -> at the hit');
for (const r of rows.filter((r) => r.b === 'loss' && r.why === 'blocker reached him, no block rolled').slice(0, 8)) console.log(`  g${r.g} q${r.q} t${r.t} ${r.pid} ${r.place} ${r.asg} closest ${r.near.toFixed(2)} at ${r.nearT}s; ${r.hitAt0.map((x) => x.toFixed(1))} -> ${r.hitTo.map((x) => x.toFixed(1))} at ${r.tC}s, ${r.yds} yd`);
