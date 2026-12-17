// Grid Iron run game report, from real full games (GI.script with the market's prices): every designed run (not a
// scramble) with what it was (concept, scheme type, personnel, formation, under centre or the gun), what the defence
// meant (its family: box, zone, man, blitz; its package, front and cover; how much run it expected), the numbers in the
// box at the snap against the blockers there, and what came of it (yards, before and after first contact, losses,
// success, big runs), who made first contact and whether anybody had blocked him, and where the runner went.
//   node tools/grid-runrep.mjs [games = 36] [first seed offset = 0]
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), PB = await import('../js/content/gridplaybook.js');
const ROLE = ['QB', 'RB', 'WR1', 'WR2', 'WR3', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'DL1', 'DL2', 'DL3', 'DL4', 'LB1', 'LB2', 'LB3', 'CB1', 'CB2', 'S1', 'S2']; // (the defence by its slots: DL1 the left-most of the line at the snap ... DL4 the right-most, the backers left to right)
const N = +(process.argv[2] || 36), S0 = +(process.argv[3] || 0), rows = [];
const at = (T, i, k) => (T?.[i] ? [T[i][2 * Math.min(k, T[i].length / 2 - 1)], T[i][2 * Math.min(k, T[i].length / 2 - 1) + 1]] : null);
for (let g = S0; g < S0 + N; g++) {
  const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  for (const e of m.ev) {
    if (e.act !== 'snap' || e.try || e.kind !== 'run' || !(e.runner <= 10) || e.res === 'pen' || !e.tracks) continue;
    const pb = PB.playOf(e.pid) || {}, run = pb.design?.run || {}, T = e.tracks, L = e.links, c = e.runner, yds = e.yds ?? e.d ?? 0;
    // the box at the snap: defenders from the line to 8 yards off it, inside the line's width (the tackles, an end in tight) and 2 yards past it
    const ol = [6, 7, 8, 9, 10].map((i) => at(T, i, 0)), te = at(T, 5, 0), inl = te && Math.abs(te[0] - ol[0][0]) < 1.5 && Math.min(...ol.map((x) => Math.abs(x[1] - te[1]))) < 3 ? [te] : [];
    const wl = Math.min(...[...ol, ...inl].map((x) => x[1])) - 2, wr = Math.max(...[...ol, ...inl].map((x) => x[1])) + 2, mid = ol[2][1];
    let box = 0; for (let i = 11; i < 22; i++) { const q = at(T, i, 0); if (q && q[0] >= 0 && q[0] <= 8 && q[1] >= wl && q[1] <= wr) box++; }
    let backs = 0; for (const i of [1, 2, 3, 4, 5]) { if (i === c) continue; const q = at(T, i, 0); if (q && q[0] < -1.5 && Math.abs(q[1] - mid) < 3.5) backs++; } // (a fullback or an offset back stays in to block)
    const hats = 5 + inl.length + backs;
    // first contact: who, and had anybody blocked him before it
    const ctK = e.ctT != null ? Math.round(e.ctT * 10) : null, who = e.ctBy != null && e.ctBy >= 11 ? e.ctBy : null;
    let blk = null; if (who != null && ctK != null) { let was = false, now = false; for (let k = 0; k <= ctK && k < (L[who]?.length ?? 0); k++) { const l = (L[who][k] ?? 0) - 1; const on = l >= 0 && l <= 10 && l !== c; if (on) was = true; if (k === ctK - 1 || k === ctK) now = now || on; } blk = !was ? 'unblocked' : 'shed'; }
    // the runner: where he crossed the line (yards across from the ball) or that he never did; how long to get there
    const c0 = at(T, c, 0); let cross = null, crossT = null; for (let k = 0; k < T[c].length / 2; k++) { const q = at(T, c, k); if (q[0] >= 0) { cross = q[1] - c0[1]; crossT = k / 10; break; } }
    // the man who made first contact: which side of the ball he lined up on against the way the run went (play side or
    // back side), and whether he lined up outside the widest blocker on the line (outside the tight end or tackle)
    let wside = null, outside = null, dline = null; if (who != null) { const q0 = at(T, who, 0), cEnd = at(T, c, Math.min(ctK ?? 0, T[c].length / 2 - 1)), dir = Math.sign(cEnd[1] - c0[1]) || 1; wside = Math.sign(q0[1] - mid) === dir ? 'play side' : 'back side'; outside = q0[1] < wl + 2 || q0[1] > wr - 2; dline = q0[0] < 2.5 ? 'on the line' : 'off the line'; }
    const parts = String(e.dplay || '').split('/');
    rows.push({ g, down: e.down, togo: e.togo, yl: e.yl, concept: e.concept || e.play, type: run.type || pb.sim || '?', gap: run.gap ?? '?', o: e.o, form: e.form, formation: e.formation || e.form, pers: e.pers,
      def: e.def, dpers: e.dpers || '?', front: parts[0] === 'bd' ? parts[1] : e.dplay, cover: parts[0] === 'bd' ? parts[2] : '?', press: parts[0] === 'bd' ? parts[3] : '?', dxr: e.dxr, oxb: e.oxb,
      box, hats, adv: hats - box, yds, ctD: e.ctD ?? null, who: who != null ? ROLE[who] : null, blk, tk: e.tk >= 0 ? ROLE[e.tk] : null, bt: e.bt || 0, mt: (e.mt || []).length, cross, crossT, td: e.res === 'td', wside, outside, dline,
      ok: yds >= (e.down === 1 ? 0.4 * e.togo : e.down === 2 ? 0.6 * e.togo : e.togo), runner: ROLE[c] });
  }
}
// ---- the read-out ----
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, mean = (A) => A.reduce((s, x) => s + x, 0) / Math.max(1, A.length), med = (A) => { const s = [...A].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1), P = (s, n) => String(s).padStart(n), L = (s, n) => String(s).padEnd(n);
const line = (name, A, w = 22) => { const C = A.filter((r) => r.ctD != null); return `${L(name, w)}${P(A.length, 5)}  ${P(f1(mean(A.map((r) => r.yds))), 5)} ypc  med ${P(f1(med(A.map((r) => r.yds))), 4)}  loss ${P(pct(A.filter((r) => r.yds < 0).length, A.length), 4)}  stuffed ${P(pct(A.filter((r) => r.yds <= 0).length, A.length), 4)}  succ ${P(pct(A.filter((r) => r.ok).length, A.length), 4)}  10+ ${P(pct(A.filter((r) => r.yds >= 10).length, A.length), 4)}  before ${P(f1(mean(C.map((r) => r.ctD))), 4)} after ${P(f1(mean(C.map((r) => r.yds - r.ctD))), 4)}`; };
const groups = (title, f, min = 10, sort = (a, b) => b[1].length - a[1].length) => { console.log(`\n${title}`); const M = {}; for (const r of rows) (M[f(r)] ||= []).push(r); for (const [k, A] of Object.entries(M).sort(sort)) if (A.length >= min) console.log('  ' + line(k, A)); };
const tally = (A, f, n = 5) => { const c = {}; for (const x of A) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `${k} ${pct(v, A.length)}`).join(', '); };
const tg = new Set(rows.map((r) => r.g)).size * 2;
console.log(`RUN GAME REPORT — ${N} real games, ${rows.length} designed runs (${f1(rows.length / tg)} a team a game)`);
console.log(`  columns: carries, yards a carry, median, losses (under 0), stuffed (0 or less), success (40% of the distance on 1st, 60% on 2nd, all of it on 3rd/4th), runs of 10+, yards before first contact and after it`);
console.log('\n1. ALL\n  ' + line('all designed runs', rows));
groups('2. BY SCHEME (the run type)', (r) => r.type);
groups('3. BY CONCEPT', (r) => r.concept, 15);
groups('4. AGAINST THE DEFENCE\'S CALL (its intent: box = loaded against the run, zone/man = coverage first, blitz = pressure)', (r) => r.def, 5);
groups('5. AGAINST THE DEFENCE\'S PACKAGE', (r) => r.dpers, 10);
groups('6. AGAINST THE COVER BEHIND IT (one high / two high shells)', (r) => r.cover, 10);
groups('7. THE NUMBERS AT THE SNAP: blockers (line, an end in tight, a back staying in) minus defenders in the box', (r) => (r.adv >= 1 ? `+${Math.min(2, r.adv)} or more`.replace('+2 or more', '+2 or more').replace('+1 or more', '+1') : r.adv === 0 ? ' even' : r.adv === -1 ? '-1' : '-2 or worse'), 5, (a, b) => b[0].localeCompare(a[0]));
console.log(`  defenders in the box: ${tally(rows, (r) => r.box, 7)}; blockers: ${tally(rows, (r) => r.hats, 4)}`);
groups('8. HOW MUCH RUN THE DEFENCE EXPECTED (its read\'s run share)', (r) => (r.dxr == null ? '?' : r.dxr >= 0.75 ? 'expected run (75%+)' : r.dxr >= 0.4 ? 'either (40-75%)' : 'expected pass (<40%)'), 5);
groups('9. BY DOWN AND DISTANCE', (r) => (r.down === 1 ? (r.togo >= 10 ? '1st & 10+' : '1st & <10') : r.down === 2 ? (r.togo <= 3 ? '2nd & 1-3' : r.togo <= 7 ? '2nd & 4-7' : '2nd & 8+') : r.togo <= 2 ? '3rd/4th & 1-2' : '3rd/4th & 3+'), 5);
groups('10. BY FIELD POSITION', (r) => (r.yl <= 10 ? 'backed up (own 1-10)' : r.yl < 80 ? 'open field' : r.yl < 95 ? 'red zone' : 'goal line (5 in)'), 5);
groups('11. BY PERSONNEL', (r) => r.pers, 10);
groups('12. BY FORMATION', (r) => r.formation, 15);
groups('13. UNDER CENTRE OR THE GUN', (r) => r.form, 10);
console.log('\n14. SCHEME AGAINST THE DEFENCE\'S CALL (ypc / losses / n)');
{ const types = [...new Set(rows.map((r) => r.type))], defs = ['box', 'zone', 'man', 'blitz']; console.log('  ' + L('', 12) + defs.map((d) => P(d, 18)).join(''));
  for (const t of types) { const A = rows.filter((r) => r.type === t); if (A.length < 15) continue; console.log('  ' + L(t, 12) + defs.map((d) => { const B = A.filter((r) => r.def === d); return P(B.length ? `${f1(mean(B.map((r) => r.yds)))} / ${pct(B.filter((r) => r.yds < 0).length, B.length)} / ${B.length}` : '-', 18); }).join('')); } }
console.log('\n15. WHO STOPS THEM: first contact, and whether he had been blocked');
for (const [name, F] of [['all runs', () => true], ['runs for a loss', (r) => r.yds < 0], ['stuffed (0 or less)', (r) => r.yds <= 0], ['10+ runs', (r) => r.yds >= 10]]) { const A = rows.filter(F).filter((r) => r.who); console.log(`  ${L(name, 20)} n ${P(A.length, 4)}  never blocked ${P(pct(A.filter((r) => r.blk === 'unblocked').length, A.length), 4)}, shed a block ${P(pct(A.filter((r) => r.blk === 'shed').length, A.length), 4)}  | first contact ${tally(A, (r) => r.who, 6)}`); }
{ const A = rows.filter((r) => r.who && r.ctD != null); console.log(`  where first contact is: behind the line ${pct(A.filter((r) => r.ctD < 0).length, A.length)}, 0-2 yd ${pct(A.filter((r) => r.ctD >= 0 && r.ctD < 2).length, A.length)}, 2-5 ${pct(A.filter((r) => r.ctD >= 2 && r.ctD < 5).length, A.length)}, 5+ ${pct(A.filter((r) => r.ctD >= 5).length, A.length)}`);
  const U = A.filter((r) => r.blk === 'unblocked' && r.ctD < 0), S = A.filter((r) => r.blk === 'shed' && r.ctD < 0); console.log(`  hit behind the line by a man never blocked: ${U.length} (${tally(U, (r) => r.who, 6)}); by a man who shed his block: ${S.length} (${tally(S, (r) => r.who, 6)})`);
  for (const t of [...new Set(rows.map((r) => r.type))]) { const B = A.filter((r) => r.type === t && r.ctD < 0); if (B.length >= 8) console.log(`    ${L(t, 10)} hit behind the line ${P(B.length, 3)}: never blocked ${pct(B.filter((r) => r.blk === 'unblocked').length, B.length)} (${tally(B.filter((r) => r.blk === 'unblocked'), (r) => r.who, 3)}), shed ${pct(B.filter((r) => r.blk === 'shed').length, B.length)} (${tally(B.filter((r) => r.blk === 'shed'), (r) => r.who, 3)})`); } }
{ const A = rows.filter((r) => r.who && r.ctD != null && r.ctD < 0); console.log(`\n15b. THE MEN WHO GET TO HIM BEHIND THE LINE (${A.length}): which side of the ball against the way the run went, outside the end blocker or not`);
  for (const [name, F] of [['never blocked', (r) => r.blk === 'unblocked'], ['shed a block', (r) => r.blk === 'shed']]) { const B = A.filter(F); console.log(`  ${L(name, 14)} ${P(B.length, 4)}: ${tally(B, (r) => r.wside, 2)} | lined up outside the end blocker ${pct(B.filter((r) => r.outside).length, B.length)} | ${tally(B, (r) => r.dline, 2)}`);
    for (const t of [...new Set(B.map((r) => r.type))]) { const C = B.filter((r) => r.type === t); if (C.length >= 10) console.log(`      ${L(t, 10)} ${P(C.length, 3)}: ${tally(C, (r) => r.wside, 2)} | outside the end ${pct(C.filter((r) => r.outside).length, C.length)} | ${tally(C, (r) => r.who, 3)}`); } } }
console.log('\n16. THE RUNNER: did he reach the line, how long it took, how far across he crossed it from where he started');
{ const A = rows.filter((r) => r.cross != null), N2 = rows.filter((r) => r.cross == null); console.log(`  reached the line ${pct(A.length, rows.length)} (in ${f1(mean(A.map((r) => r.crossT)))} s); never did ${pct(N2.length, rows.length)} (${f1(mean(N2.map((r) => r.yds)))} yd a carry)`);
  for (const [name, F] of [['across 0-2 yd', (r) => Math.abs(r.cross) < 2], ['2-5 yd', (r) => Math.abs(r.cross) >= 2 && Math.abs(r.cross) < 5], ['5-10 yd', (r) => Math.abs(r.cross) >= 5 && Math.abs(r.cross) < 10], ['10+ yd (bounced wide)', (r) => Math.abs(r.cross) >= 10]]) console.log('  ' + line(name, A.filter(F), 24));
  console.log(`  broken tackles a carry ${f1(mean(rows.map((r) => r.bt)))}, missed tackles a carry ${f1(mean(rows.map((r) => r.mt)))}; by runner: ${tally(rows, (r) => r.runner, 4)}`); }
console.log('\n17. FRONTS (15+ carries against)');
groups('', (r) => r.front, 15);
