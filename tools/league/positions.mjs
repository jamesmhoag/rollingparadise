// Usage: node tools/league/positions.mjs <forward folder> [first season]
// Positional trends by season from a forward folder: production by place, plus roster ratings/age/pay.
import fs from 'fs'; import path from 'path';
const dir = process.argv[2], from = +(process.argv[3] ?? 0);
const seasons = fs.readdirSync(path.join(dir,'seasons')).map(Number).filter(n=>n>=from && fs.existsSync(path.join(dir,'seasons',''+n,'results.json'))).sort((a,b)=>a-b);
const M = {}; const put = (k, s, v) => { (M[k] ??= {})[s] = v; };
const sum = (P, f) => P.reduce((t,p)=>t+(p[f]||0),0);
for (const s of seasons) {
  const R = JSON.parse(fs.readFileSync(path.join(dir,'seasons',''+s,'results.json')));
  const G = R.games.length * 2; const P = R.players; const OLS = ['LT','LG','C','RG','RT']; const by = pos => P.filter(p=> pos==='OL' ? OLS.includes(p.pos) : p.pos===pos); /* (the season lines name the line's five places, not OL: the line's EPA read as 0 before this) */
  const all = { att: sum(P,'att'), tgt: sum(P,'tgt'), car: sum(P,'car'), sk: sum(P,'sk'), prs: sum(P,'prs'), pick: sum(P,'pick'), tkl: sum(P,'tkl'), tgtA: sum(P,'tgtA'), epa: 0 };
  const qb = by('QB'); const sorted = q => [...q].sort((a,b)=>b.att-a.att);
  put('QB att/team-game', s, sum(qb,'att')/G); put('QB cmp%', s, 100*sum(qb,'cmp')/sum(qb,'att')); put('QB Y/A', s, sum(qb,'pyd')/sum(qb,'att'));
  put('QB int%', s, 100*sum(qb,'int')/sum(qb,'att')); put('QB TD%', s, 100*sum(qb,'ptd')/sum(qb,'att')); put('QB sack% (sckd/dropback)', s, 100*sum(qb,'sckd')/(sum(qb,'att')+sum(qb,'sckd')));
  put('QB air yds/att', s, sum(qb,'ay')/sum(qb,'att')); put('QB EPA/play', s, sum(qb,'qbEpa')/Math.max(1,sum(qb,'qbN'))); put('QB rush yds/team-game', s, sum(qb,'ryd')/G);
  const top = sorted(qb).slice(0,24); put('QB top-24 Y/A spread (sd)', s, (()=>{const v=top.map(p=>p.pyd/p.att);const m=v.reduce((a,b)=>a+b)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);})());
  for (const pos of ['RB','WR','TE','FB']) { const q=by(pos); put(`${pos} carry share%`, s, 100*sum(q,'car')/all.car); put(`${pos} target share%`, s, 100*sum(q,'tgt')/all.tgt);
    put(`${pos} catch%`, s, 100*sum(q,'rec')/Math.max(1,sum(q,'tgt'))); put(`${pos} yds/target`, s, sum(q,'cyd')/Math.max(1,sum(q,'tgt'))); if (pos==='RB') { put('RB Y/C', s, sum(q,'ryd')/sum(q,'car')); put('RB YCO/carry', s, sum(q,'yco')/sum(q,'car')); put('RB broken tackles/carry', s, sum(q,'bt')/sum(q,'car')); } put(`${pos} YAC/rec`, s, sum(q,'yac')/Math.max(1,sum(q,'rec'))); }
  // WR1 share: each team's top WR's share of team targets
  { const teams=[...new Set(P.map(p=>p.team))]; let a=0; for (const t of teams){ const tp=P.filter(p=>p.team===t); const T=sum(tp,'tgt'); const w=tp.filter(p=>p.pos==='WR').sort((x,y)=>y.tgt-x.tgt)[0]; a+=w? w.tgt/T:0;} put('WR1 share of team targets%', s, 100*a/teams.length); }
  for (const pos of ['DE','DT','NT','OLB','MLB','CB','FS','SS']) { const q=by(pos); put(`${pos} sack share%`, s, 100*sum(q,'sk')/Math.max(1,all.sk)); put(`${pos} pressure share%`, s, 100*sum(q,'prs')/Math.max(1,all.prs)); put(`${pos} tackle share%`, s, 100*sum(q,'tkl')/all.tkl); put(`${pos} INT share%`, s, 100*sum(q,'pick')/Math.max(1,all.pick)); put(`${pos} targeted share%`, s, 100*sum(q,'tgtA')/Math.max(1,all.tgtA)); if (sum(q,'tgtA')>50){ put(`${pos} cmp% allowed`, s, 100*sum(q,'cmpA')/sum(q,'tgtA')); put(`${pos} yds/target allowed`, s, sum(q,'ydsA')/sum(q,'tgtA')); } }
  put('sacks/team-game', s, all.sk/G); put('pressures/team-game', s, all.prs/G);
  { const k=by('K'); put('K FG%', s, 100*sum(k,'fgm')/sum(k,'fga')); put('K FGA/team-game', s, sum(k,'fga')/G); put('K XP%', s, 100*sum(k,'xp')/Math.max(1,sum(k,'xpa'))); const p=by('P'); put('P punts/team-game', s, sum(p,'pun')/G); put('P yds/punt', s, sum(p,'pny')/Math.max(1,sum(p,'pun'))); }
  // EPA by place per team-game
  for (const pos of ['QB','RB','WR','TE','OL','DE','DT','OLB','MLB','CB','FS','SS']) put(`EPA/team-game ${pos}`, s, sum(by(pos),'epa')/G);
  // Rosters (offseason before the season)
  const of = path.join(dir,'seasons',''+s,'offseason.json');
  if (fs.existsSync(of)) { const O = JSON.parse(fs.readFileSync(of)); const men = O.rosters.flatMap(r=>r.men);
    for (const pos of ['QB','RB','WR','TE','OL','DE','DT','OLB','MLB','CB','FS','SS','K','P']) { const q=men.filter(m=> pos==='OL' ? ['LT','LG','C','RG','RT'].includes(m.pos) : m.pos===pos); const st=q.filter(m=>m.where==='squad'); if(!q.length) continue;
      put(`age ${pos}`, s, q.reduce((a,m)=>a+m.age,0)/q.length); put(`rating ${pos} (all men)`, s, q.reduce((a,m)=>a+m.v,0)/q.length); put(`top rating ${pos}`, s, Math.max(...q.map(m=>m.v))); put(`pay/man ${pos}`, s, q.reduce((a,m)=>a+(m.pay||0),0)/q.length); put(`exp ${pos}`, s, q.reduce((a,m)=>a+(m.exp||0),0)/q.length); }
    for (const pos of ['QB','RB','WR','OL','DE','CB','K','P']) { const ret = (O.retired||[]).concat(O.poolRetired||[]).filter(m=> pos==='OL' ? ['LT','LG','C','RG','RT'].includes(m.pos) : m.pos===pos); put(`retired+pool-retired ${pos}`, s, ret.length); }
  }
}
// Print, with a trend flag over the forward seasons
const fwd = seasons.filter(s=>s>=5);
const slope = (k) => { const xs=fwd.filter(s=>M[k][s]!=null), ys=xs.map(s=>M[k][s]); if (xs.length<4) return null; const mx=xs.reduce((a,b)=>a+b)/xs.length, my=ys.reduce((a,b)=>a+b)/ys.length; const sxx=xs.reduce((a,x)=>a+(x-mx)**2,0); const b=xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/sxx; const res=ys.map((y,i)=>y-my-b*(xs[i]-mx)); const se=Math.sqrt(res.reduce((a,r)=>a+r*r,0)/(xs.length-2)/sxx); return { b, t: b/se, rel: b*(xs.length-1)/Math.abs(my||1) }; };
console.log('| metric | ' + seasons.map(s=>s>=5?`**S${s}**`:`S${s}`).join(' | ') + ' | slope t | change over fwd |');
console.log('|-|' + seasons.map(()=>'-').join('|') + '|-|-|');
for (const k of Object.keys(M)) { const sl = slope(k); const f = v => v==null?'–':Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1):v.toFixed(3);
  console.log(`| ${k} | ${seasons.map(s=>f(M[k][s])).join(' | ')} | ${sl? sl.t.toFixed(1):'–'} | ${sl? (100*sl.rel).toFixed(0)+'%':'–'} |`); }
