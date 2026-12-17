// Grid Iron calls by situation, from real full games (GI.script with the market's prices): what the offence called in
// each situation (run / pass / play action / screen, the drop, the shotgun, the personnel) and what it got (yards,
// success, sacks), the defence's family against it, and drop depth against what the defence actually called.
//   node tools/grid-callsit.mjs [games = 24] [first seed offset = 0]
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), { offenceBook } = await import('../js/content/gridbook.js');
const OB = new Map(offenceBook().map((p) => [p.id, p])), N = +(process.argv[2] || 24), S0 = +(process.argv[3] || 0), rows = [];
for (let g = S0; g < S0 + N; g++) { const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  let first = [true, true];
  for (const e of m.ev) { if (e.act !== 'snap' || e.try || !['run', 'pass', 'sack', 'scramble'].includes(e.kind) || e.res === 'pen') continue;
    const pb = OB.get(e.pid) || {}, drop = pb.design?.pass?.drop ?? null, yds = e.picked >= 0 ? -10 : e.yds ?? e.d ?? 0;
    const need = e.down === 1 ? 0.4 * e.togo : e.down === 2 ? 0.6 * e.togo : e.togo;
    rows.push({ g, off: e.off, down: e.down, togo: e.togo, yl: e.yl, q: e.q, score: e.score, o: e.o || pb.o, kind: e.kind, run: ['in', 'out'].includes(e.o || pb.o), form: e.form, pers: e.pers, drop, pa: !!pb.design?.pass?.pa, def: e.def, yds, ok: yds >= need, sack: e.kind === 'sack', concept: e.play, first: first[e.off], cx: e.cx || null, dpers: e.dpers || null, pid: e.pid, dplay: e.dplay, big: !(e.picked >= 0) && yds >= (['in', 'out'].includes(e.o || pb.o) ? 10 : 20) });
    first[e.off] = false; } }
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`.padStart(4), mean = (A) => (A.reduce((s, x) => s + x, 0) / Math.max(1, A.length)).toFixed(1);
const tally = (A, f, n = 4) => { const c = {}; for (const x of A) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `${k} ${pct(v, A.length).trim()}`).join(', '); };
const SIT = [
  ['1st & 10', (r) => r.down === 1 && r.togo >= 9 && r.togo <= 11 && r.yl < 90],
  ['1st & long (12+)', (r) => r.down === 1 && r.togo >= 12],
  ['1st & goal (in 10)', (r) => r.down === 1 && r.yl >= 90],
  ['2nd & 1-3', (r) => r.down === 2 && r.togo <= 3],
  ['2nd & 4-7', (r) => r.down === 2 && r.togo >= 4 && r.togo <= 7],
  ['2nd & 8+', (r) => r.down === 2 && r.togo >= 8],
  ['3rd/4th & 1-2', (r) => r.down >= 3 && r.togo <= 2],
  ['3rd/4th & 3-6', (r) => r.down >= 3 && r.togo >= 3 && r.togo <= 6],
  ['3rd/4th & 7+', (r) => r.down >= 3 && r.togo >= 7],
  ['own 1-10 (backed up)', (r) => r.yl <= 10],
  ['goal to go, 5 or in', (r) => r.yl >= 95],
  ['first snap of the game', (r) => r.first]];
console.log(`CALLS BY SITUATION — ${N} real games, ${rows.length} snaps\n`);
console.log(`situation              n    run   PA  screen  gun  7-step  y/play  succ  sack   personnel / top concepts`);
for (const [name, f] of SIT) { const A = rows.filter(f), P = A.filter((r) => !r.run);
  console.log(`${name.padEnd(22)}${String(A.length).padStart(4)}  ${pct(A.filter((r) => r.run).length, A.length)} ${pct(A.filter((r) => r.pa).length, A.length)}  ${pct(A.filter((r) => r.o === 'screen').length, A.length)}  ${pct(A.filter((r) => r.form === 'gun' || r.form === 'pistol').length, A.length)}  ${pct(P.filter((r) => (r.drop ?? 0) >= 5).length, P.length)}   ${mean(A.map((r) => r.yds)).padStart(5)}  ${pct(A.filter((r) => r.ok).length, A.length)}  ${pct(A.filter((r) => r.sack).length, P.length)}   ${tally(A, (r) => r.pers, 3)} | ${tally(A, (r) => r.concept, 3)}`); }
console.log(`\nRUN vs PASS BY SITUATION, what each got (y/play, success)`);
for (const [name, f] of SIT) { const A = rows.filter(f), Rn = A.filter((r) => r.run), Pa = A.filter((r) => !r.run && !r.pa), PA = A.filter((r) => r.pa);
  console.log(`${name.padEnd(22)} run ${String(Rn.length).padStart(4)} ${mean(Rn.map((r) => r.yds)).padStart(5)}y ${pct(Rn.filter((r) => r.ok).length, Rn.length)} | pass ${String(Pa.length).padStart(4)} ${mean(Pa.map((r) => r.yds)).padStart(5)}y ${pct(Pa.filter((r) => r.ok).length, Pa.length)} sack ${pct(Pa.filter((r) => r.sack).length, Pa.length)} | PA ${String(PA.length).padStart(3)} ${mean(PA.map((r) => r.yds)).padStart(5)}y ${pct(PA.filter((r) => r.ok).length, PA.length)}`); }
console.log(`\nTHE DROP AGAINST THE DEFENCE'S CALL (dropbacks): sacks and y/play`);
const DP = rows.filter((r) => !r.run && r.drop != null), dl = (r) => (r.pa ? 'PA ' : '') + (r.drop >= 5 ? '5/7-step' : r.drop >= 3 ? '3-step' : '1-step');
for (const d of ['box', 'blitz', 'man', 'zone', 'prevent']) { const A = DP.filter((r) => r.def === d); if (!A.length) continue; console.log(`  vs ${d.padEnd(7)} ` + ['1-step', '3-step', '5/7-step', 'PA 3-step', 'PA 5/7-step'].map((k) => { const B = A.filter((r) => dl(r) === k); return `${k} ${B.length} sack ${pct(B.filter((r) => r.sack).length, B.length).trim()} ${mean(B.map((r) => r.yds))}y`; }).join(' | ')); }
console.log(`\nVARIETY: distinct concepts a team a game ${mean([...new Set(rows.map((r) => r.g + ':' + r.off))].map((k) => new Set(rows.filter((r) => r.g + ':' + r.off === k).map((r) => r.concept)).size))}, distinct personnel ${mean([...new Set(rows.map((r) => r.g + ':' + r.off))].map((k) => new Set(rows.filter((r) => r.g + ':' + r.off === k).map((r) => r.pers)).size))}`);
console.log(`\nTHE DEFENCE'S CALL BY SITUATION`);
for (const [name, f] of SIT) { const A = rows.filter(f); console.log(`${name.padEnd(22)}${String(A.length).padStart(4)}  ${tally(A, (r) => r.def, 5)}`); }
console.log(`\nTHE GAME SHEET (GK-48): a play run is crossed out for the game unless it went big; what each call came from`);
console.log(`  fresh = an untouched play of the first kind the situation allows; kindOut = an earlier kind had only crossed-out plays left; reuse = every kind crossed out`);
for (const [name, f] of SIT) { const A = rows.filter(f).filter((r) => r.cx); if (!A.length) continue; console.log(`${name.padEnd(22)}${String(A.length).padStart(4)}  fresh ${pct(A.filter((r) => r.cx === 'fresh').length, A.length)}  kindOut ${pct(A.filter((r) => r.cx === 'kindOut').length, A.length)}  reuse ${pct(A.filter((r) => r.cx === 'reuse').length, A.length)}`); }
{ const TG = [...new Set(rows.map((r) => r.g + ':' + r.off))], per = TG.map((key) => { const A = rows.filter((r) => r.g + ':' + r.off === key); return { n: A.length, uniq: new Set(A.map((r) => r.pid)).size, again: A.filter((r, i) => A.findIndex((x) => x.pid === r.pid) < i).length, dOut: new Set(rows.filter((r) => r.g + ':' + (1 - r.off) === key && r.big).map((r) => r.dplay)).size, dN: rows.filter((r) => r.g + ':' + (1 - r.off) === key).length, dUniq: new Set(rows.filter((r) => r.g + ':' + (1 - r.off) === key).map((r) => r.dplay)).size }; });
  console.log(`  a team a game: ${mean(per.map((x) => x.n))} plays, ${mean(per.map((x) => x.uniq))} different plays, ${mean(per.map((x) => x.again))} calls of a play already run; defensive calls crossed out (gave up a big play) ${mean(per.map((x) => x.dOut))}; the defence: ${mean(per.map((x) => x.dN))} calls, ${mean(per.map((x) => x.dUniq))} different`); }
console.log(`\nPERSONNEL (GK-47: the defence matches the offence's men): the defence's package against each offensive personnel group`);
for (const [g, A] of Object.entries(rows.reduce((m, r) => ((m[r.pers] ||= []).push(r), m), {})).sort((x, y) => y[1].length - x[1].length)) console.log(`  ${g.padEnd(4)} ${String(A.length).padStart(4)}  ${tally(A, (r) => r.dpers, 4)}`);
