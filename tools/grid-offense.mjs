// The offence report: the same full read-out after every change (passing, coverage, the deep ball, routes and
// receivers, the pocket, the passer on the move and his runs, the concepts, the run game, short yardage), from real
// full games (GI.script with the market's prices), worked in parallel.
//   node tools/grid-offense.mjs [games=24] [first seed offset=0] [workers=4]
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROLE = ['QB', 'RB', 'WR1', 'WR2', 'WR3', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'DE1', 'DE2', 'DT1', 'DT2', 'OLB1', 'OLB2', 'MLB', 'CB1', 'CB2', 'FS', 'SS'];
const r1 = (x) => Math.round(x * 10) / 10;

// ---------- a worker: its games → the plays, as rows ----------
async function work(g0, n) {
  const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), { defenceBook, offenceBook } = await import('../js/content/gridbook.js'), OB = new Map(offenceBook().map((x) => [x.id, x]));
  const DB = new Map(defenceBook().map((d) => [d.id, d])), rows = [], games = [];
  for (let g = g0; g < g0 + n; g++) {
    const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
    games.push({ score: m.score });
    for (const e of m.ev) {
      if (e.act !== 'snap' || e.try || !['run', 'pass', 'sack', 'scramble'].includes(e.kind) || e.kind === 'run' && !(e.runner <= 10)) continue; // (a run: the offence's own carrier, not a turnover's return)
      const T = e.tracks, mv = e.moves || [], t = e.thr, dd = DB.get(e.dplay) || {}, parts = String(e.dplay || '').split('/');
      const at = (i, k) => (T?.[i] ? [T[i][2 * Math.min(k, T[i].length / 2 - 1)], T[i][2 * Math.min(k, T[i].length / 2 - 1) + 1]] : null);
      const row = { g, side: e.poss === 0 ? e.off : 1 - e.off, kind: e.kind, yds: e.picked >= 0 ? 0 : e.yds ?? e.d ?? 0, down: e.down, togo: e.togo, res: e.res, td: e.res === 'td', concept: e.concept || e.play, form: e.form, drop: e.o,
        cover: parts[2] || e.def, press: parts[3] || null, rushers: dd.rushers ?? null, dcall: dd.call || e.def, pres: (e.pres || []).length, qbh: (e.qbh || []).length,
        moves: [...new Set(mv.filter((x) => x.of === 0 || x.by === 0 || x.kind === 'qbeye').map((x) => x.kind + (x.kind === 'qbeye' ? ':' + x.res : '')))], eyes: mv.filter((x) => x.kind === 'qbeye').map((x) => x.res), picked: e.picked >= 0, caught: !!e.caught };
      if (e.kind === 'run') Object.assign(row, { runner: ROLE[e.runner] ?? e.runner, ctD: e.ctD ?? null, ctBy: e.ctBy != null ? ROLE[e.ctBy] : null, tk: e.tk >= 0 ? ROLE[e.tk] : null, bt: e.bt || 0, mt: (e.mt || []).length });
      if (e.kind === 'sack') row.sackBy = ROLE[e.tk];
      if (t) { const k0 = Math.round(t.t * 10), k1 = Math.round((t.t + (t.air ?? 0)) * 10), tg = t.tgt;
        let gap = null, deepest = -99, rD = null; if (T && tg >= 0 && T[tg]) { const c = at(tg, k1); gap = 99; for (let i = 11; i < 22; i++) { const q = at(i, k1); gap = Math.min(gap, Math.hypot(q[0] - c[0], q[1] - c[1])); const q0 = at(i, k0); deepest = Math.max(deepest, q0[0]); } rD = at(tg, k0)[0]; }
        row.thr = { t: t.t, air: r1(t.to[0]), res: t.res, away: !!t.away || t.res === 'away', role: ROLE[tg] ?? 'OL', route: e.rn?.[tg] ?? null, read: t.read, gap: gap == null ? null : r1(gap), past: rD != null && rD >= deepest - 1, onMove: mv.some((x) => x.of === 0 && ['drill', 'tuck', 'escape'].includes(x.kind)) };
        row.yac = e.caught ? r1(row.yds - t.to[0]) : null; }
      if (T?.[0] && e.kind !== 'run') { let deep = 0; const kEnd = Math.min(T[0].length / 2, t ? Math.round(t.t * 10) + 1 : 99); for (let k = 0; k < kEnd; k++) deep = Math.min(deep, T[0][2 * k]); /* (before the ball is out) */ const k = t ? Math.round(t.t * 10) : T[0].length / 2 - 1, q = at(0, k), ol = [6, 7, 8, 9, 10].map((i) => at(i, k));
        const ps = OB.get(e.pid)?.design?.pass, setK = (() => { for (let j = 1; j < kEnd; j++) if (T[0][2 * j] - T[0][2 * j - 2] >= -0.05) return j; return kEnd - 1; })(), gun = e.form === 'gun' || e.form === 'pistol', st = ps?.drop ?? null; let dk = 0; for (let k = 0; k < kEnd; k++) if (T[0][2 * k] <= deep) { dk = k; break; }
        row.pocket = { deep: r1(deep), deepT: dk / 10, setD: r1(T[0][2 * setK]), setT: setK / 10, start: r1(T[0][0]), qbD: r1(q[0]), olD: r1(ol.reduce((s, x) => s + x[0], 0) / 5), steps: ps?.screen ? 'screen' : st == null ? '?' : `${gun ? 'gun' : 'under'} ${st}-step${ps?.boot ? ' ' + ps.boot : ps?.pa ? ' pa' : ''}`, aim: st == null || ps?.screen ? null : gun ? -(6 + Math.max(0, st - 1) * 0.75) : -(st + 2) }; }
      rows.push(row);
    }
  }
  return { rows, games };
}

// ---------- the read-out ----------
const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
const mean = (L) => (L.length ? L.reduce((s, x) => s + x, 0) / L.length : 0);
const med = (L) => { if (!L.length) return 0; const s = [...L].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);
const by = (L, f) => { const m = new Map(); for (const x of L) { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
function report({ rows, games }) {
  const ng = games.length, tg = ng * 2, P = rows, out = [], say = (s = '') => out.push(s);
  const DB = P.filter((p) => p.kind !== 'run'), A = DB.filter((p) => p.thr), Aw = A.filter((p) => !p.thr.away), C = A.filter((p) => p.caught), RU = P.filter((p) => p.kind === 'run'), SK = DB.filter((p) => p.kind === 'sack'), SC = DB.filter((p) => p.kind === 'scramble');
  const line = (name, S) => { const c = S.filter((p) => p.caught); say(`  ${pad(name, 20)} att ${lpad(S.length, 5)}  cmp ${lpad(pct(c.length, S.length), 6)}  int ${lpad(pct(S.filter((p) => p.picked).length, S.length), 5)}  y/att ${mean(S.map((p) => p.yds)).toFixed(2).padStart(5)}  y/cmp ${mean(c.map((p) => p.yds)).toFixed(2).padStart(5)}  TD ${c.filter((p) => p.td).length}`); };
  const pts = games.reduce((s, g) => s + g.score[0] + g.score[1], 0);
  say(`OFFENCE REPORT — ${ng} real games (${tg} team-games)`);
  say(`\n1. OVERVIEW (a team a game)`);
  say(`  points ${(pts / tg).toFixed(1)}; plays ${(P.length / tg).toFixed(1)} (runs ${(RU.length / tg).toFixed(1)}, dropbacks ${(DB.length / tg).toFixed(1)}: pass ${pct(DB.length, P.length)}); yards ${(P.reduce((s, p) => s + p.yds, 0) / tg).toFixed(0)} (${mean(P.map((p) => p.yds)).toFixed(2)} a play)`);
  say(`  pass yards ${(C.reduce((s, p) => s + p.yds, 0) / tg + SK.reduce((s, p) => s + p.yds, 0) / tg).toFixed(0)} net (sacks count against passing), rush yards ${((RU.reduce((s, p) => s + p.yds, 0) + SC.reduce((s, p) => s + p.yds, 0)) / tg).toFixed(0)} (scrambles count as rushes)`);

  say(`\n2. PASSING`);
  say(`  dropbacks ${DB.length} (${(DB.length / tg).toFixed(1)}): attempts ${A.length} (${(A.length / tg).toFixed(1)}), sacks ${SK.length} (${pct(SK.length, DB.length)}, ${(SK.length / tg).toFixed(1)}), scrambles ${SC.length} (${pct(SC.length, DB.length)}), throw-aways ${A.length - Aw.length}`);
  say(`  per team a game: pass yards ${(C.reduce((s, p) => s + p.yds, 0) / tg).toFixed(0)} gross, TD passes ${(C.filter((p) => p.td).length / tg).toFixed(2)}, INTs ${(A.filter((p) => p.picked).length / tg).toFixed(2)}`);
  line('all', A); line('clean', A.filter((p) => !p.pres)); line('under pressure', A.filter((p) => p.pres)); line('on the move', A.filter((p) => p.thr.onMove));
  say(`  time to throw ${mean(A.map((p) => p.thr.t)).toFixed(2)} s (median ${med(A.map((p) => p.thr.t)).toFixed(1)}); pressured on ${pct(DB.filter((p) => p.pres).length, DB.length)} of dropbacks, hit on ${pct(DB.filter((p) => p.qbh).length, DB.length)}`);
  say(`  air yards an attempt ${mean(Aw.map((p) => p.thr.air)).toFixed(1)}, YAC a catch ${mean(C.filter((p) => p.yac != null).map((p) => p.yac)).toFixed(1)}`);
  for (const [lo, hi, nm] of [[-99, 0, 'air behind LOS'], [0, 10, 'air 0-9'], [10, 20, 'air 10-19'], [20, 99, 'air 20+']]) line(nm, Aw.filter((p) => p.thr.air >= lo && p.thr.air < hi));
  say(`  throw results: ${JSON.stringify(Object.fromEntries([...by(A, (p) => p.thr.res)].map(([k, v]) => [k, v.length])))}`);

  say(`\n3. AGAINST EACH COVERAGE (cover: c0 none deep, c1 one high, c2 two high, c3 thirds, c4 quarters; rushers sent)`);
  say(`  ${pad('cover', 7)} ${pad('rush', 5)} ${lpad('drops', 5)} ${lpad('cmp%', 6)} ${lpad('y/att', 6)} ${lpad('sack%', 6)} ${lpad('scr%', 5)} ${lpad('int%', 5)} ${lpad('y/drop', 6)}`);
  for (const [k, S] of [...by(DB, (p) => `${p.cover}|${p.rushers ?? '?'}`)].sort((a, b) => b[1].length - a[1].length)) { if (S.length < 15) continue; const [cv, ru] = k.split('|'), a = S.filter((p) => p.thr);
    say(`  ${pad(cv, 7)} ${pad(ru, 5)} ${lpad(S.length, 5)} ${lpad(pct(a.filter((p) => p.caught).length, a.length), 6)} ${lpad(mean(a.map((p) => p.yds)).toFixed(1), 6)} ${lpad(pct(S.filter((p) => p.kind === 'sack').length, S.length), 6)} ${lpad(pct(S.filter((p) => p.kind === 'scramble').length, S.length), 5)} ${lpad(pct(a.filter((p) => p.picked).length, a.length), 5)} ${lpad(mean(S.map((p) => p.yds)).toFixed(1), 6)}`); }

  say(`\n4. THE DEEP BALL (go, seam, post, corner) BY COVERAGE: open = nobody within 3 yd at the catch; over = the receiver level with or past the deepest defender at the throw`);
  const DP = Aw.filter((p) => ['go', 'seam', 'post', 'corner', 'fade'].includes(p.thr.route));
  for (const [rt, S0] of [['go', DP.filter((p) => p.thr.route === 'go' || p.thr.route === 'fade')], ['all deep', DP]]) {
    say(`  ${rt}: ${S0.length} targets, ${pct(S0.filter((p) => p.caught).length, S0.length)} caught, ${mean(S0.map((p) => p.yds)).toFixed(1)} y/tgt, int ${pct(S0.filter((p) => p.picked).length, S0.length)}, open at the catch ${pct(S0.filter((p) => p.thr.gap >= 3).length, S0.length)}, over the top ${pct(S0.filter((p) => p.thr.past).length, S0.length)}`);
    for (const [cv, S] of [...by(S0, (p) => p.cover)].sort((a, b) => b[1].length - a[1].length)) if (S.length >= 5) say(`    ${pad(cv, 6)} ${lpad(S.length, 4)} tgt  caught ${lpad(pct(S.filter((p) => p.caught).length, S.length), 6)}  ${lpad(mean(S.map((p) => p.yds)).toFixed(1), 5)} y/tgt  open ${lpad(pct(S.filter((p) => p.thr.gap >= 3).length, S.length), 6)}  over ${lpad(pct(S.filter((p) => p.thr.past).length, S.length), 6)}  int ${S.filter((p) => p.picked).length}  pbu ${S.filter((p) => p.thr.res === 'pbu').length}`); }

  say(`\n5. ROUTES (by target, 15+)`);
  say(`  ${pad('route', 10)} ${lpad('tgt', 4)} ${lpad('cmp%', 6)} ${lpad('int%', 5)} ${lpad('y/tgt', 6)} ${lpad('air', 5)} ${lpad('yac', 5)} ${lpad('TD', 3)}`);
  for (const [k, S] of [...by(Aw, (p) => p.thr.route || '(none)')].filter(([, S]) => S.length >= 15).sort((a, b) => mean(b[1].map((p) => p.yds)) - mean(a[1].map((p) => p.yds)))) { const c = S.filter((p) => p.caught);
    say(`  ${pad(k, 10)} ${lpad(S.length, 4)} ${lpad(pct(c.length, S.length), 6)} ${lpad(pct(S.filter((p) => p.picked).length, S.length), 5)} ${lpad(mean(S.map((p) => p.yds)).toFixed(2), 6)} ${lpad(mean(S.map((p) => p.thr.air)).toFixed(1), 5)} ${lpad(mean(c.map((p) => p.yac ?? 0)).toFixed(1), 5)} ${lpad(c.filter((p) => p.td).length, 3)}`); }
  say(`\n6. RECEIVERS (by position)`);
  for (const [k, S] of [...by(Aw, (p) => p.thr.role)].sort((a, b) => b[1].length - a[1].length)) { const c = S.filter((p) => p.caught);
    say(`  ${pad(k, 4)} targets ${lpad(S.length, 4)} (${pct(S.length, Aw.length)})  catch ${lpad(pct(c.length, S.length), 6)}  y/tgt ${mean(S.map((p) => p.yds)).toFixed(2)}  y/rec ${mean(c.map((p) => p.yds)).toFixed(2)}  air/tgt ${mean(S.map((p) => p.thr.air)).toFixed(1)}  TD ${c.filter((p) => p.td).length}  int ${S.filter((p) => p.picked).length}`); }
  say(`  catch point (nearest defender at the catch):`);
  for (const [lo, hi] of [[0, 1], [1, 2], [2, 3], [3, 5], [5, 99]]) { const S = Aw.filter((p) => p.thr.gap != null && p.thr.gap >= lo && p.thr.gap < hi); say(`    ${lo}-${hi} yd ${lpad(S.length, 5)} throws  caught ${lpad(pct(S.filter((p) => p.caught).length, S.length), 6)}  pbu ${S.filter((p) => p.thr.res === 'pbu').length}  int ${S.filter((p) => p.picked).length}`); }
  say(`  by read: ${[...by(Aw, (p) => p.thr.read)].sort((a, b) => a[0] - b[0]).map(([k, S]) => `#${k} ${S.length} ${pct(S.filter((p) => p.caught).length, S.length)} ${mean(S.map((p) => p.yds)).toFixed(1)}y`).join(' | ')}`);
  say(`  by down: ${[1, 2, 3, 4].map((d) => { const S = Aw.filter((p) => p.down === d); return `${d}: ${S.length} ${pct(S.filter((p) => p.caught).length, S.length)} ${mean(S.map((p) => p.yds)).toFixed(1)}y air ${mean(S.map((p) => p.thr.air)).toFixed(1)}`; }).join(' | ')}`);

  say(`\n7. THE POCKET`);
  const K = DB.filter((p) => p.pocket), pk = (nm, S) => S.length && say(`  ${pad(nm, 14)} n ${lpad(S.length, 5)}  deepest drop ${mean(S.map((p) => p.pocket.deep)).toFixed(1)}  QB at the throw/end ${mean(S.map((p) => p.pocket.qbD)).toFixed(1)}  line ${mean(S.map((p) => p.pocket.olD)).toFixed(1)}  sacks ${pct(S.filter((p) => p.kind === 'sack').length, S.length)}`);
  pk('all', K);
  say(`  by the drop called (its steps; aim = the set depth the steps give, GM-33a):`);
  for (const [k, S] of [...by(K, (p) => p.pocket.steps)].sort((a, b) => a[0] < b[0] ? -1 : 1)) say(`    ${pad(k, 22)} n ${lpad(S.length, 5)}  from ${mean(S.map((p) => p.pocket.start)).toFixed(1)}  aim ${S[0].pocket.aim == null ? '  -  ' : S[0].pocket.aim.toFixed(1)}  set ${mean(S.map((p) => p.pocket.setD)).toFixed(1)} at ${mean(S.map((p) => p.pocket.setT)).toFixed(2)}s  deepest before the throw ${mean(S.map((p) => p.pocket.deep)).toFixed(1)} at ${mean(S.map((p) => p.pocket.deepT)).toFixed(2)}s  at the throw/end ${mean(S.map((p) => p.pocket.qbD)).toFixed(1)}  time to throw ${mean(S.filter((p) => p.thr).map((p) => p.thr.t)).toFixed(2)}s  sacks ${pct(S.filter((p) => p.kind === 'sack').length, S.length)}`);
  say(`  sacks by: ${JSON.stringify(Object.fromEntries([...by(SK, (p) => p.sackBy)].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, v.length])))}; sack yards ${mean(SK.map((p) => p.yds)).toFixed(1)}`);

  say(`\n8. THE PASSER ON THE MOVE`);
  const mvd = (k) => DB.filter((p) => p.moves.includes(k)).length;
  say(`  out of the pocket: reads done (drill) ${mvd('drill')}, tucked under pressure ${mvd('tuck')}, escaped ${mvd('escape')} + stepped up ${mvd('stepup')}; on those: ${(() => { const S = DB.filter((p) => p.moves.some((k) => ['drill', 'tuck', 'escape', 'stepup'].includes(k))); return `${S.length} plays, ${pct(S.filter((p) => p.thr && !p.thr.away).length, S.length)} thrown, ${pct(S.filter((p) => p.kind === 'scramble').length, S.length)} run, ${pct(S.filter((p) => p.kind === 'sack').length, S.length)} sacked, ${pct(S.filter((p) => p.thr?.away).length, S.length)} away, ${mean(S.map((p) => p.yds)).toFixed(1)} y`; })()}`);
  const eyes = DB.flatMap((p) => p.eyes); say(`  coverage seeing him go (checks ${eyes.length}): ${JSON.stringify(Object.fromEntries([...by(eyes, (x) => x)].map(([k, v]) => [k, v.length])))}`);
  say(`  scrambles ${SC.length} (${(SC.length / tg).toFixed(2)} a team a game): ${mean(SC.map((p) => p.yds)).toFixed(1)} y (median ${med(SC.map((p) => p.yds))}), gained ${pct(SC.filter((p) => p.yds > 0).length, SC.length)}, 10+ ${pct(SC.filter((p) => p.yds >= 10).length, SC.length)}, by cover ${JSON.stringify(Object.fromEntries([...by(SC, (p) => p.cover)].map(([k, v]) => [k, `${v.length}/${mean(v.map((p) => p.yds)).toFixed(1)}y`])))}`);
  const QR = RU.filter((p) => p.runner === 'QB');
  say(`  designed QB runs ${QR.length} (${(QR.length / tg).toFixed(2)} a team a game): ${[...by(QR, (p) => p.concept)].map(([k, v]) => `${k} ${v.length} @ ${mean(v.map((p) => p.yds)).toFixed(1)}y`).join(', ') || 'none'}; QB rush yards a team a game ${((QR.reduce((s, p) => s + p.yds, 0) + SC.reduce((s, p) => s + p.yds, 0)) / tg).toFixed(1)}`);

  say(`\n9. CONCEPTS (10+ calls)`);
  say(`  ${pad('concept', 14)} ${lpad('calls', 5)} ${lpad('y/play', 6)} ${lpad('succ', 6)} ${lpad('sack%', 6)} ${lpad('loss%', 6)} ${lpad('10+', 5)}`);
  const succ = (p) => p.yds >= (p.down === 1 ? 0.4 * p.togo : p.down === 2 ? 0.6 * p.togo : p.togo);
  for (const [k, S] of [...by(P, (p) => p.concept)].filter(([, S]) => S.length >= 10).sort((a, b) => b[1].length - a[1].length))
    say(`  ${pad(k, 14)} ${lpad(S.length, 5)} ${lpad(mean(S.map((p) => p.yds)).toFixed(1), 6)} ${lpad(pct(S.filter(succ).length, S.length), 6)} ${lpad(pct(S.filter((p) => p.kind === 'sack').length, S.length), 6)} ${lpad(pct(S.filter((p) => p.yds < 0).length, S.length), 6)} ${lpad(pct(S.filter((p) => p.yds >= 10).length, S.length), 5)}`);

  say(`\n10. THE RUN GAME (designed runs)`);
  const Y = RU.map((p) => p.yds), ct = RU.filter((p) => p.ctD != null);
  say(`  ${RU.length} carries (${(RU.length / tg).toFixed(1)}), ${mean(Y).toFixed(2)} a carry (median ${med(Y)}); loss ${pct(Y.filter((y) => y < 0).length, Y.length)}, 0-3 ${pct(Y.filter((y) => y >= 0 && y <= 3).length, Y.length)}, 4-9 ${pct(Y.filter((y) => y >= 4 && y <= 9).length, Y.length)}, 10-19 ${pct(Y.filter((y) => y >= 10 && y < 20).length, Y.length)}, 20+ ${pct(Y.filter((y) => y >= 20).length, Y.length)}; TD ${RU.filter((p) => p.td).length}`);
  say(`  yards before first contact ${mean(ct.map((p) => p.ctD)).toFixed(2)}, after ${mean(ct.map((p) => p.yds - p.ctD)).toFixed(2)}; missed tackles ${(RU.reduce((s, p) => s + p.mt, 0) / Math.max(1, RU.length)).toFixed(2)} a carry`);
  for (const [k, S] of [...by(RU, (p) => p.runner)].sort((a, b) => b[1].length - a[1].length)) say(`  ${pad(k, 4)} ${lpad(S.length, 4)} carries ${mean(S.map((p) => p.yds)).toFixed(2)} ypc  10+ ${pct(S.filter((p) => p.yds >= 10).length, S.length)}  broken tackles ${S.reduce((s, p) => s + p.bt, 0)}`);
  say(`  tackled by: ${JSON.stringify(Object.fromEntries([...by(RU.filter((p) => p.tk), (p) => p.tk)].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, v.length])))}`);

  say(`\n11. SHORT YARDAGE (third and fourth down, 2 or less to go)`);
  const SY = P.filter((p) => p.down >= 3 && p.togo <= 2), cv = (S) => pct(S.filter((p) => p.yds >= p.togo).length, S.length);
  say(`  ${SY.length} snaps, converted ${cv(SY)}; runs ${SY.filter((p) => p.kind === 'run').length} (${cv(SY.filter((p) => p.kind === 'run'))}), passes ${SY.filter((p) => p.kind !== 'run').length} (${cv(SY.filter((p) => p.kind !== 'run'))})`);
  say(`  called: ${[...by(SY, (p) => p.concept)].sort((a, b) => b[1].length - a[1].length).slice(0, 12).map(([k, v]) => `${k} ${v.length} (${cv(v)})`).join(', ')}`);
  return out.join('\n');
}

// ---------- the parent: splits the games among workers ----------
const self = fileURLToPath(import.meta.url);
if (process.argv[2] === '--worker') { const r = await work(+process.argv[3], +process.argv[4]); process.send(r, () => process.exit(0)); }
else {
  const [N = 24, G0 = 0, W = 4] = process.argv.slice(2).map(Number), per = Math.ceil(N / W), jobs = [];
  for (let k = 0; k < W && k * per < N; k++) jobs.push(new Promise((res, rej) => { const c = fork(self, ['--worker', String(G0 + k * per), String(Math.min(per, N - k * per))]); c.on('message', res); c.on('error', rej); }));
  const parts = await Promise.all(jobs);
  console.log(report({ rows: parts.flatMap((p) => p.rows), games: parts.flatMap((p) => p.games) }));
}
