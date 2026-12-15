// Grid Iron's game sheet (GS-7, GS-8): every per-game number the reports show, per side, from simulated games.
// sideStats(m, k): one side's game; printSheet(sides, label): each stat's mean, lowest and highest game, 10th / median /
// 90th and the best and worst team's average, then the rates, the timings, the runs by front, the passing, who makes the
// run tackles, and how varied the calls were. Used by tools/grid-plays.mjs (a practised season) and the balance report
// (tools/reports/gridiron-report.mjs).
import * as SR from '../js/sport/gridread.js';
import { GRID } from '../js/content/gridteams.js';
import * as GI from '../js/sport/gridiron.js';

// (a side's drives: from its first snap after the other side had the ball, or after a kickoff, to the punt, the kick,
// the score or the ball lost; a three-and-out is a drive with no first down that ends in a punt)
const drivesOf = (m, k) => { const D = []; let cur = null, last = -1;
  for (const e of m.ev) { if (e.act === 'kick') { last = -1; cur = null; continue; } if (!['snap', 'punt', 'fg'].includes(e.act) || e.try) continue;
    if (e.off !== last || !cur) { cur = { off: e.off, first: false, end: null, n: 0 }; D.push(cur); last = e.off; }
    if (e.act === 'snap') { cur.n++; if (e.first || e.td) cur.first = true; } else cur.end = e.act; }
  const mine = D.filter((d) => d.off === k && (d.n > 0 || d.end)); return { drives: mine.length, noFirst: mine.filter((d) => !d.first).length, threeOut: mine.filter((d) => !d.first && d.end === 'punt').length }; };
const count = (L) => { const c = {}; for (const x of L) if (x) c[x] = (c[x] || 0) + 1; return c; };
const grp = (i) => (i >= 11 && i <= 14 ? 'DL' : i >= 15 && i <= 17 ? 'LB' : i >= 18 && i <= 21 ? 'DB' : 'other');
export function sideStats(m, k) {
  const snaps = m.ev.filter((e) => e.act === 'snap' && e.off === k && !e.pen && !e.try && e.o !== 'kneel' && e.o !== 'spike'), run = snaps.filter((e) => GI.RUNS.has(e.o)), pass = snaps.filter((e) => !GI.RUNS.has(e.o));
  const yd = (e) => e.yds || 0, third = snaps.filter((e) => e.down === 3), conc = count(snaps.map((e) => e.concept || e.o)), top = Math.max(0, ...Object.values(conc));
  const dRuns = m.ev.filter((e) => e.act === 'snap' && e.off === 1 - k && !e.pen && !e.try && GI.RUNS.has(e.o) && e.tk != null && e.tk >= 0); // (the runs its defence tackled)
  const thrown = pass.filter((e) => e.thr && e.thr.res !== 'away');
  // (GS-7c the plays by what they gained: runs and passes in ranges, so the middle and the ends show, not the mean)
  const rr = (e) => { const y = yd(e); return y < 0 ? 'r<0' : y === 0 ? 'r0' : y <= 2 ? 'r1-2' : y <= 4 ? 'r3-4' : y <= 9 ? 'r5-9' : y <= 19 ? 'r10-19' : 'r20+'; };
  const pr = (e) => { if (e.res === 'sack') return 'psack'; if (e.thr?.res === 'int') return 'pint'; if (!e.thr || e.thr.res !== 'catch') return e.thr ? 'pinc' : 'prun'; const y = yd(e); return y <= 0 ? 'p<=0' : y <= 4 ? 'p1-4' : y <= 9 ? 'p5-9' : y <= 19 ? 'p10-19' : y <= 39 ? 'p20-39' : 'p40+'; };
  const ranges = { ...count(run.map(rr)), ...count(pass.map(pr)) };
  // (GS-7d the calls by the situation: down and distance, runs and passes, each with what worked)
  const bucket = (e) => `${Math.min(3, e.down)}${e.togo <= 3 ? 's' : e.togo <= 7 ? 'm' : 'l'}`, ok = (e) => yd(e) >= (e.down === 1 ? 0.4 * e.togo : e.down === 2 ? 0.6 * e.togo : e.togo);
  const xw = {}; for (const e of snaps) if (e.xw != null) { const b = xw[`${GI.RUNS.has(e.o) ? 'run' : 'pass'}|${bucket(e)}`] ||= [0, 0, 0, 0]; b[0] += e.xw; b[1] += SR.worthOf(e.yds, e.down, e.togo); b[2]++; b[3] += ok(e) ? 1 : 0; const o2 = (xw[`offer|${bucket(e)}`] ||= [0, 0, 0, 0]); if (e.xr > -9 && e.xp > -9) { o2[0] += e.xr; o2[1] += e.xp; o2[2]++; o2[3] += e.xr > e.xp ? 1 : 0; } } // (GS-7e expected against got)
  const bySit = {}; for (const e of snaps) { const b = bySit[bucket(e)] ||= { run: 0, pass: 0, runOk: 0, passOk: 0 }; if (GI.RUNS.has(e.o)) { b.run++; if (ok(e)) b.runOk++; } else { b.pass++; if (ok(e)) b.passOk++; } }
  return { team: m.teams[k], ranges, bySit, xw,
    runOk: run.filter((e) => yd(e) > 1).length, runFail: run.filter((e) => yd(e) <= 1).length, passOk: pass.filter((e) => yd(e) >= 3).length, passFail: pass.filter((e) => yd(e) < 3).length,
    run10: run.filter((e) => yd(e) >= 10).length, pass20: pass.filter((e) => yd(e) >= 20).length, runYds: run.reduce((a, e) => a + yd(e), 0),
    first: m.stats[k].first, third: third.length, thirdConv: third.filter((e) => e.first || e.td).length, to: m.stats[k].to, punts: m.stats[k].punts, ...drivesOf(m, k),
    tfl: (m.players[k] || []).reduce((a, p) => a + (p.tfl || 0), 0), pd: (m.players[k] || []).reduce((a, p) => a + (p.pd || 0), 0),
    prs: pass.filter((e) => e.pres?.length || e.res === 'sack').length, qbh: pass.filter((e) => e.qbh?.length || e.res === 'sack').length, rco: run.filter((e) => e.yac != null).length, rcoPlus: run.filter((e) => (e.yac ?? 0) >= 1).length, yco: run.reduce((a, e) => a + (e.yac ?? 0), 0), ybc: run.reduce((a, e) => a + (e.yac != null ? yd(e) - e.yac : yd(e)), 0), bt: snaps.reduce((a, e) => a + (e.bt || 0), 0), // (GS-9)
    att: thrown.length, cmp: thrown.filter((e) => e.thr.res === 'catch').length, sacks: pass.filter((e) => e.res === 'sack').length, ints: pass.filter((e) => e.thr?.res === 'int').length,
    hole: run.filter((e) => e.holeT != null).map((e) => e.holeT), noHole: run.filter((e) => e.holeT == null && !e.td).length,
    c0: pass.filter((e) => e.thr?.res === 'catch' && e.thr.read === 0).map((e) => e.thr.t + e.thr.air), c1: pass.filter((e) => e.thr?.res === 'catch' && e.thr.read === 1).map((e) => e.thr.t + e.thr.air), cx: pass.filter((e) => e.thr?.res === 'catch' && !(e.thr.read >= 0)).map((e) => e.thr.t + e.thr.air),
    byFront: Object.fromEntries(['box', 'zone', 'man', 'blitz', 'prevent'].map((d) => { const r = run.filter((e) => e.def === d); return [d, [r.length, r.reduce((a, e) => a + yd(e), 0)]]; })),
    tacklers: count(dRuns.map((e) => grp(e.tk))), lossBy: count(dRuns.filter((e) => yd(e) < 0).map((e) => grp(e.tk))), dRuns: dRuns.length,
    pts: m.score[k], yds: m.stats[k].yds, plays: snaps.length, concepts: Object.keys(conc).length, forms: Object.keys(count(snaps.map((e) => e.formation))).length, pers: Object.keys(count(snaps.map((e) => e.pers))).length, topShare: snaps.length ? top / snaps.length : 0 };
}
export function printSheet(sides, label) {
  const per = (f) => sides.reduce((a, s) => a + f(s), 0) / sides.length, pct = (a, b) => `${((100 * per(a)) / Math.max(1e-9, per(b))).toFixed(0)}%`, f1 = (x) => x.toFixed(1), pad = (x, n) => String(x).padStart(n);
  console.log(`\n${sides.length / 2} games${label ? `, ${label}` : ''}; a side, per game:\n`);
  const ROWS = [['runs', (s) => s.runOk + s.runFail], ['  worked (2+ yards)', (s) => s.runOk], ['  failed (1 yard or less)', (s) => s.runFail], ['  10+ yards', (s) => s.run10],
    ['passes', (s) => s.passOk + s.passFail], ['  worked (3+ yards)', (s) => s.passOk], ['  failed (under 3)', (s) => s.passFail], ['  20+ yards', (s) => s.pass20],
    ['first downs', (s) => s.first], ['third downs', (s) => s.third], ['  converted', (s) => s.thirdConv], ['turnovers', (s) => s.to], ['punts', (s) => s.punts],
    ['drives', (s) => s.drives], ['  no first down', (s) => s.noFirst], ['  three and out', (s) => s.threeOut],
    ['tackles for loss (its D)', (s) => s.tfl], ['passes defensed (its D)', (s) => s.pd], ['sacks taken', (s) => s.sacks], ['passer pressured', (s) => s.prs], ['passer hit (sacks too)', (s) => s.qbh], ['interceptions thrown', (s) => s.ints],
    ['runs with contact', (s) => s.rco], ['  a yard+ after it', (s) => s.rcoPlus], ['tackles broken', (s) => s.bt],
    ['runs through the line', (s) => s.hole.length], ['runs stopped short of it', (s) => s.noHole], ['catches: first read', (s) => s.c0.length], ['catches: second read', (s) => s.c1.length], ['catches: check-down/other', (s) => s.cx.length],
    ['points', (s) => s.pts], ['yards', (s) => s.yds], ['plays', (s) => s.plays]];
  const TEAMS = [...new Set(sides.map((s) => s.team))], teamAvg = (f) => TEAMS.map((t) => { const L = sides.filter((s) => s.team === t); return [GRID[t % GRID.length].code, L.reduce((a, s) => a + f(s), 0) / L.length]; }).sort((x, y) => x[1] - y[1]);
  console.log(`${'stat'.padEnd(27)}${pad('mean', 7)}${pad('low', 6)}${pad('high', 6)}${pad('10th/med/90th', 16)}   team avg: lowest … highest`);
  for (const [name, f] of ROWS) { const v = sides.map(f).sort((a, b) => a - b), q = [0.1, 0.5, 0.9].map((p) => v[Math.floor(p * (v.length - 1))]).join('/'), T = teamAvg(f);
    console.log(`${name.padEnd(27)}${pad(f1(per(f)), 7)}${pad(v[0], 6)}${pad(v.at(-1), 6)}${pad(q, 16)}   ${T[0][0]} ${f1(T[0][1])} … ${T.at(-1)[0]} ${f1(T.at(-1)[1])}`); }
  console.log(`\nrates: runs failed ${pct((s) => s.runFail, (s) => s.runOk + s.runFail)}, passes failed ${pct((s) => s.passFail, (s) => s.passOk + s.passFail)}, third downs ${pct((s) => s.thirdConv, (s) => s.third)}, drives with no first down ${pct((s) => s.noFirst, (s) => s.drives)}, three and outs ${pct((s) => s.threeOut, (s) => s.drives)}`);
  console.log(`passing: completions ${pct((s) => s.cmp, (s) => s.att)} of throws, sacks ${pct((s) => s.sacks, (s) => s.passOk + s.passFail)} of dropbacks, interceptions ${pct((s) => s.ints, (s) => s.att)} of throws; runs ${f1(per((s) => s.runYds) / Math.max(1e-9, per((s) => s.runOk + s.runFail)))} yards a carry`);
  console.log(`the rush on the passer: pressured on ${pct((s) => s.prs, (s) => s.passOk + s.passFail)} of dropbacks, hit on ${pct((s) => s.qbh, (s) => s.passOk + s.passFail)} (sacks among both); runs: ${f1(per((s) => s.ybc) / Math.max(1e-9, per((s) => s.rco + 0)))} yards before contact and ${f1(per((s) => s.yco) / Math.max(1e-9, per((s) => s.rco)))} after it a carry, a yard and more after it on ${pct((s) => s.rcoPlus, (s) => s.rco)}; tackles broken ${f1(per((s) => s.bt))} a side a game`); // (GS-9)
  const RR = [['lost yards', 'r<0'], ['no gain', 'r0'], ['1-2', 'r1-2'], ['3-4', 'r3-4'], ['5-9', 'r5-9'], ['10-19', 'r10-19'], ['20+', 'r20+']], PR = [['sacked', 'psack'], ['incomplete', 'pinc'], ['picked', 'pint'], ['scramble/none', 'prun'], ['caught for 0 or less', 'p<=0'], ['caught 1-4', 'p1-4'], ['caught 5-9', 'p5-9'], ['caught 10-19', 'p10-19'], ['caught 20-39', 'p20-39'], ['caught 40+', 'p40+']];
  const dist = (L) => { const tot = L.reduce((a, [, k2]) => a + sides.reduce((b, s) => b + (s.ranges[k2] || 0), 0), 0); return L.map(([nm, k2]) => { const n = sides.reduce((b, s) => b + (s.ranges[k2] || 0), 0); return `${nm} ${((100 * n) / Math.max(1, tot)).toFixed(0)}% (${(n / sides.length).toFixed(1)})`; }).join(', '); };
  { const B = ['1s', '1m', '1l', '2s', '2m', '2l', '3s', '3m', '3l'], T2 = {}; for (const s of sides) for (const [k2, v] of Object.entries(s.xw || {})) { const t = (T2[k2] ||= [0, 0, 0, 0]); v.forEach((x, i) => (t[i] += x)); }
    if (Object.keys(T2).length) { console.log('what the staff expected each call to be worth, against what it got (worth: 1 for making what the down needed, plus a twentieth of the yards; calls not changed at the line):');
      for (const b of B) { const f = (kind) => { const t = T2[`${kind}|${b}`]; return t ? `${kind}s ${(t[0] / t[2]).toFixed(2)} → ${(t[1] / t[2]).toFixed(2)} (${t[2]})` : `${kind}s -`; }; const o = T2[`offer|${b}`]; console.log(`  ${['', '1st', '2nd', '3rd/4th'][+b[0]]} ${{ s: 'short', m: 'medium', l: 'long' }[b[1]]}`.padEnd(22) + f('run').padEnd(30) + f('pass').padEnd(30) + (o?.[2] ? `best on offer: run ${(o[0] / o[2]).toFixed(2)}, pass ${(o[1] / o[2]).toFixed(2)}` : '')); } } }
  console.log(`runs by what they gained, share (a side a game): ${dist(RR)}`);
  console.log(`dropbacks by how they ended, share (a side a game): ${dist(PR)}`);
  { const B = ['1s', '1m', '1l', '2s', '2m', '2l', '3s', '3m', '3l'], name = { s: 'short (1-3)', m: 'medium (4-7)', l: 'long (8+)' }, sum = (b, f) => sides.reduce((a, s) => a + (s.bySit[b]?.[f] || 0), 0), pc2 = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-');
    console.log('the calls by down and distance (a side a game; runs called, and the share of runs and passes that made what the down needed):');
    for (const b of B) { const r = sum(b, 'run'), p2 = sum(b, 'pass'), n = r + p2; if (!n) continue; console.log(`  ${['', '1st', '2nd', '3rd/4th'][+b[0]]} ${name[b[1]]}`.padEnd(26) + `${(n / sides.length).toFixed(1).padStart(5)} plays, runs ${pc2(r, n).padStart(4)}; success: runs ${pc2(sum(b, 'runOk'), r).padStart(4)}, passes ${pc2(sum(b, 'passOk'), p2).padStart(4)}`); } }
  const fr = ['box', 'zone', 'man', 'blitz', 'prevent'].map((d) => { const n = sides.reduce((a, s) => a + s.byFront[d][0], 0), y = sides.reduce((a, s) => a + s.byFront[d][1], 0); return n ? `${d} ${(y / n).toFixed(2)} (${n})` : null; }).filter(Boolean).join(', ');
  console.log(`runs by the defence's call, yards a carry (carries): ${fr}`);
  const dr = sides.reduce((a, s) => a + s.dRuns, 0), sh = (key) => ['DL', 'LB', 'DB'].map((g) => `${g} ${((100 * sides.reduce((a, s) => a + (s[key][g] || 0), 0)) / Math.max(1, dr)).toFixed(0)}%`).join(', ');
  console.log(`run tackles made by: ${sh('tacklers')}; for a loss: ${sh('lossBy')} (of all run tackles)`);
  const all = (f) => sides.flatMap(f), tq = (L) => { const v = L.slice().sort((a, b) => a - b); return v.length ? `${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} s (${[0.1, 0.5, 0.9].map((p) => v[Math.floor(p * (v.length - 1))].toFixed(1)).join(' / ')})` : '-'; };
  console.log(`timing, from the snap (mean, 10th / median / 90th): the runner through the line ${tq(all((s) => s.hole))}; the first read's catch ${tq(all((s) => s.c0))}, the second's ${tq(all((s) => s.c1))}, the check-down's ${tq(all((s) => s.cx))}`);
  console.log(`the calls: ${f1(per((s) => s.concepts))} concepts, ${f1(per((s) => s.forms))} formations, ${f1(per((s) => s.pers))} personnel groups a side a game; the most-called concept ${(100 * per((s) => s.topShare)).toFixed(0)}% of snaps`);
}
