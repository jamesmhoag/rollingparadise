// Grid Iron coverage read-out from the play sim's engine call (js/sport/playlab.js): each pass concept against each
// coverage, many runs, and for every receiver on a route at fixed moments before the ball is out: how far the nearest
// defender is, who he is (his position, his job), and how often the receiver has three yards or more on everybody.
//   node tools/grid-cover.mjs [runs = 16] [covers = c1,c2,c2m,c3,c4,t2] [plays = fourVerts,smash,flood,mesh,slantFlat,curlFlat,dagger]
import * as L from '../js/sport/playlab.js';
const [RUNS = 16] = [+process.argv[2] || 16], COVERS = (process.argv[3] || 'c1,c2,c2m,c3,c4,t2').split(','), PLAYS = (process.argv[4] || 'fourVerts,smash,flood,mesh,slantFlat,curlFlat,dagger').split(',');
const offKey = (c) => L.offenceChoices().find((x) => x.group === `Book: ${c}`)?.key, TS = [1.0, 1.5, 2.0, 2.5];
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, mean = (A) => (A.reduce((s, x) => s + x, 0) / Math.max(1, A.length)).toFixed(1);
const tally = (A) => { const c = {}; for (const x of A) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${pct(v, A.length)}`).join(', '); };
const all = [];
for (const cv of COVERS) for (const pl of PLAYS) { const off = offKey(pl); if (!off) continue;
  for (let s = 1; s <= RUNS; s++) { const sim = L.runPlay({ off, dfn: `bd:bd/over43/${cv}/none`, seed: s * 7 + 1 }), r = sim.r, tEnd = r.thr ? r.thr.t : r.tt;
    for (const [i, rt] of Object.entries(r.rn || {})) { if (rt === 'block' || rt === 'screen') continue;
      for (const T of TS) { if (T > tEnd) continue; const me = L.manAt(sim, +i, T); let best = null;
        for (let m = 11; m < 22; m++) { if (sim.absent.has(m)) continue; const o = L.manAt(sim, m, T), l = Math.hypot(o.d - me.d, o.w - me.w); if (!best || l < best.l) best = { l, m, job: o.job, pos: sim.men[m].pos, under: o.d < me.d - 0.5 }; }
        all.push({ cv, pl, rt, T, sep: best.l, who: `${best.pos}/${best.job}`, under: best.under, depth: me.d }); } } } }
console.log(`${RUNS} runs a concept a coverage; separation = the nearest defender, before the ball is out`);
for (const cv of COVERS) { const A = all.filter((x) => x.cv === cv); console.log(`\n${cv.toUpperCase()}: ` + TS.map((T) => { const B = A.filter((x) => x.T === T); return `${T}s sep ${mean(B.map((x) => x.sep))} open3+ ${pct(B.filter((x) => x.sep >= 3).length, B.length)}`; }).join(' | '));
  const byR = {}; for (const x of A.filter((x) => x.T === 2.0 || x.T === 1.5)) (byR[x.rt] ||= []).push(x);
  for (const [rt, B] of Object.entries(byR).sort((a, b) => b[1].length - a[1].length)) console.log(`  ${rt.padEnd(9)} n ${String(B.length).padStart(3)}  depth ${mean(B.map((x) => x.depth)).padStart(5)}  sep ${mean(B.map((x) => x.sep))}  open3+ ${pct(B.filter((x) => x.sep >= 3).length, B.length).padStart(4)}  defender in front ${pct(B.filter((x) => x.under).length, B.length).padStart(4)}  nearest: ${tally(B.map((x) => x.who))}`); }
