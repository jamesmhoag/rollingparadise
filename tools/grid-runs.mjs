// Grid Iron run read-out from the play sim's engine call (js/sport/playlab.js): each run concept against each coverage,
// many runs: the gain (median, losses, mean), and on the runs stopped short (under half a yard) who stopped them, was he
// ever blocked (shed) or never (unblocked), which way the runner went and which side the tackler came from.
//   node tools/grid-runs.mjs [plays = insideZone,outsideZone,power,dive,counter,toss] [covers = c3,c1,c2,c4] [runs = 25]
import * as L from '../js/sport/playlab.js';
const plays = (process.argv[2]||'insideZone,outsideZone,power,dive,counter,toss').split(','), covers=(process.argv[3]||'c3,c1,c2,c4').split(','), N=+(process.argv[4]||25);
for (const pl of plays) { const off = L.offenceChoices().find((x) => x.group === 'Book: '+pl)?.key; if (!off) { console.log('no', pl); continue; }
  const G=[], who={}, unb={}, side={}; let n=0;
  for (const cv of covers) for (let s=1;s<=N;s++) { const sim = L.runPlay({ off, dfn: 'bd:bd/over43/'+cv+'/none', seed: s*7+3 }), r = sim.r; n++;
    const g = r.d ?? 0; G.push(g); if (g >= 0.5) continue; const tk = Array.isArray(r.ctBy) ? r.ctBy[0] : r.ctBy; if (tk == null || !sim.men[tk]) { who.none=(who.none||0)+1; continue; }
    const T = r.ctT ?? 0, kT = Math.round(T*10); let eng=false; for (let i=0;i<kT;i++) if ((sim.r.links[tk][i]??0)>0) { const l = sim.r.links[tk][i]-1; if (l !== r.car) eng = true; }
    const p = sim.men[tk].pos + (eng?' shed':' unblocked'); who[p]=(who[p]||0)+1;
    const c0 = L.manAt(sim, r.car, 0), d0 = L.manAt(sim, tk, 0), cAt = L.manAt(sim, r.car, T); const k = (cAt.w > c0.w ? 'R' : 'L') + ' tk from ' + (d0.w > c0.w ? 'R' : 'L'); side[k]=(side[k]||0)+1; }
  G.sort((a,b)=>a-b); console.log(`${pl.padEnd(12)} n ${n} median ${G[G.length>>1].toFixed(1)} loss ${(100*G.filter(x=>x<0).length/n).toFixed(0)}% mean ${(G.reduce((s,x)=>s+x,0)/n).toFixed(1)}  stopped(<0.5) by: ${JSON.stringify(who)}  runner went / tackler came from: ${JSON.stringify(side)}`); }
