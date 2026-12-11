// Prize Packing's league simulated: node tools/packing-season.mjs [seasons] → how matches end, rounds, per-packer stats, records by class
// Two seasons of the real league: every stage's bouts (packleague.js), each priced by run.js's packingPrice from the
// records as they stand, played by sport/packing.js's script, records and streaks moved on as run.js does.
const mem = new Map(); globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const R = await import('/home/claude/rollingparadise/js/run.js');
const K = await import('/home/claude/rollingparadise/js/sport/packing.js');
const PL = await import('/home/claude/rollingparadise/js/sport/packleague.js');
const { PACKERS, CLASSES, classOf } = await import('/home/claude/rollingparadise/js/content/packers.js');
const { TUNING } = await import('/home/claude/rollingparadise/js/content/tuning.js');
const T = TUNING.packing, KEY = 'rollingparadise.packers.v1', SEASONS = +(process.argv[2] || 2);
let curSeason = 0; const rec = () => { const o = JSON.parse(mem.get(KEY) || '{}'); return o.season === curSeason && o.r ? o.r : {}; };
const record = (a, b, w) => { const all = rec(); [a, b].forEach((x, i) => { const st = R.packerStats(x.name), g = all[x.name] || { w: 0, l: 0 }, won = i === w; g.w += won; g.l += !won; g.s = won ? Math.max(0, g.s ?? st.s) + 1 : Math.min(0, g.s ?? st.s) - 1; all[x.name] = g; }); mem.set(KEY, JSON.stringify({ season: curSeason, r: all })); };
const year = T.tournaments * PL.STAGES + T.offStages, out = [];
for (let season = 0; season < SEASONS; season++) for (let tn = 0; tn < T.tournaments; tn++) {
  const start = season * year + tn * PL.STAGES, res = {};
  for (let st = start; st < start + PL.STAGES; st++) { mem.set('rollingparadise.calendar.v1', JSON.stringify({ day: Math.floor(st / PL.STAGES_PER_DAY), played: {} })); curSeason = season; const on = PL.boutsAt(st, res, T); res[st] = {};
    for (const [cls, list] of Object.entries(on)) res[st][cls] = list.map((x, k) => {
      const a = PACKERS.find((q) => q.name === x.a), b = PACKERS.find((q) => q.name === x.b), p = R.packingChance(R.packingPrice(a.name, b.name));
      const m = K.script((st * 7919 + k * 104729 + cls.length * 31) >>> 0, [{ ...a, p }, { ...b, p: 1 - p }]); record(a, b, m.winner);
      out.push({ season, tn, st: st - start, cls, id: x.id, a, b, p, m }); return { ...x, w: m.winner ? b.name : a.name, end: m.end, sc: m.score.slice() }; }); }
  for (const c of CLASSES) out.push({ champ: true, season, tn, cls: c.id, name: PL.championOf(c.id, Object.values(res).flatMap((r) => r[c.id] || [])) });
}
// ---------- the numbers ----------
const M = out.filter((x) => !x.champ), n = M.length, pct = (v) => `${(100 * v).toFixed(1)}%`, f2 = (v) => v.toFixed(2);
const ends = {}; for (const x of M) ends[x.m.end] = (ends[x.m.end] || 0) + 1;
const ties = {}; for (const x of M) if (x.m.tie) ties[x.m.tie] = (ties[x.m.tie] || 0) + 1;
console.log(`MATCHES ${n} (${SEASONS} seasons, ${SEASONS * T.tournaments} tournaments, 5 classes)`);
console.log('ENDS', Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, `${v} ${pct(v / n)}`])), 'decision ties', ties);
// rounds
let rounds = 0, roundWinsAgree = 0, decided = 0, finR = [0, 0, 0], techR = [0, 0, 0], margin = 0, scoreTot = 0, shoots = 0, secs = 0;
for (const x of M) { const rs = K.roundsOf(x.m); rounds += rs.length; const rw = [0, 1].map((i) => rs.filter((r) => r.winner === i).length);
  if (rw[0] !== rw[1]) { decided++; roundWinsAgree += (rw[0] > rw[1] ? 0 : 1) === x.m.winner; }
  const lastR = x.m.ex.at(-1).r; if (x.m.end === 'pin' || x.m.end === 'sub') finR[lastR]++; if (x.m.end === 'tech') techR[lastR]++;
  margin += Math.abs(x.m.score[0] - x.m.score[1]); scoreTot += x.m.score[0] + x.m.score[1]; shoots += x.m.ex.length; secs += K.broadcast(x.m).total; }
console.log(`ROUNDS avg ${f2(rounds / n)} a match; finishes by round ${finR}; tech by round ${techR}; match winner also won more rounds ${pct(roundWinsAgree / decided)} (of matches where rounds split unevenly)`);
console.log(`SCORE avg total ${f2(scoreTot / n)}, avg margin ${f2(margin / n)}, shoots ${f2(shoots / n)}, broadcast ${(secs / n / 60).toFixed(1)} min`);
// per packer per match
const S = { pts: 0, td: 0, hold: 0, esc: 0, ctr: 0, out: 0, blunt: 0, caught: 0, aggr: 0, circ: 0, nf: 0, pen: 0, stall: 0 }, add = (k, v) => (S[k] += v);
const byEl = { grab: [0, 0, 0, 0].map(() => ({ n: 0, on: 0, ctr: 0, esc: 0 })), circWin: [0, 0, 0, 0].map(() => ({ n: 0, w: 0 })) };
for (const x of M) for (const e of x.m.ex) {
  if (e.res === 'takedown') add('td', 1); if (e.res === 'hold') add('hold', 1); if (e.res === 'escape' || e.res === 'block') add('esc', 1); if (e.res === 'reverse') add('ctr', 1);
  add('out', K.outsOf(e).length); add('pen', K.pensOf(e).reduce((a, q) => a + q.pts, 0)); add('stall', K.pensOf(e).filter((q) => !q.bounds).length); if (e.nf) add('nf', 1); if (e.past === 'blunt') add('blunt', 1); if (e.past === 'caught') add('caught', 1);
  for (const c of e.circ || []) { add('circ', 1); if (c.res === 'win' && c.how !== 'ref') for (const i of [0, 1]) { byEl.circWin[c.c[i]].n++; byEl.circWin[c.c[i]].w += c.w === i; } }
  if (e.depth === 0 && e.move >= 0 && e.res !== 'bell') { const g = byEl.grab[e.move]; g.n++; if (['takedown'].includes(e.res)) g.on++; else if (e.res === 'reverse') g.ctr++; else g.esc++; }
}
for (const x of M) add('pts', x.m.score[0] + x.m.score[1]);
const per = (k) => f2(S[k] / (2 * n));
console.log(`PER PACKER PER MATCH: points ${per('pts')}, takedowns ${per('td')}, holds put on ${per('hold')}, escapes ${per('esc')}, counters ${per('ctr')}, ring-outs (went out) ${per('out')}, counters blunted by PAST ${per('blunt')}, escapes caught by PAST ${per('caught')}, circling exchanges ${per('circ')}, near falls ${per('nf')}, stalling calls ${per('stall')}, stalling points given ${per('pen')}, holds only held ${(M.reduce((a, x) => a + x.m.ex.filter((e) => e.res === 'held').length, 0) / n / 2).toFixed(2)}`);
console.log('FIRST CONTACT by grab (in / countered / escaped):', ['waist (pwr)', 'leg (spd)', 'head (tch)', 'arm (agi)'].map((nm, i) => { const g = byEl.grab[i]; return `${nm} ${pct(g.on / g.n)}/${pct(g.ctr / g.n)}/${pct(g.esc / g.n)}`; }).join('; '));
console.log('CIRCLING win rate when decided, by pick:', ['pwr', 'spd', 'tch', 'agi'].map((nm, i) => `${nm} ${pct(byEl.circWin[i].w / byEl.circWin[i].n)}`).join(', '));
// favourites, PAST
let fav = 0, favN = 0, pastHi = 0, pastN = 0, strongMatch = 0, firstTD = 0, firstN = 0, comeback = 0;
for (const x of M) { const fi = x.p >= 0.5 ? 0 : 1; if (Math.abs(x.p - 0.5) > 0.02) { favN++; fav += x.m.winner === fi; }
  const tot = [x.a, x.b].map((q) => q.past.reduce((s, v) => s + v, 0)); if (tot[0] !== tot[1]) { pastN++; pastHi += x.m.winner === (tot[0] > tot[1] ? 0 : 1); }
  const td = x.m.ex.find((e) => e.pts > 0); if (td) { firstN++; firstTD += K.scorerOf(td) === x.m.winner; } }
console.log(`FAVOURITE (by price) won ${pct(fav / favN)} (avg price ${pct(M.reduce((s, x) => s + Math.max(x.p, 1 - x.p), 0) / n)}); higher PAST total won ${pct(pastHi / pastN)}; first to score won ${pct(firstTD / firstN)}`);
// strong stat → win rate by each packer's strong element
const strongW = {}; for (const x of M) [x.a, x.b].forEach((q, i) => { const el = ['pwr', 'agi', 'spd', 'tch'][q.past.indexOf(Math.max(...q.past))]; const o = (strongW[el] ||= { n: 0, w: 0 }); o.n++; o.w += x.m.winner === i; });
console.log('WIN RATE by strong stat:', Object.entries(strongW).map(([k, v]) => `${k} ${pct(v.w / v.n)}`).join(', '));
// classes: best and worst records over the sim, champions
const recs = {}; for (const x of M) [x.a, x.b].forEach((q, i) => { const r = (recs[q.name] ||= { w: 0, l: 0, cls: classOf(q), past: q.past }); x.m.winner === i ? r.w++ : r.l++; });
console.log('\nBY CLASS (record over the sims; champions; PAST = pwr agi spd tch)');
for (const c of CLASSES) { const ps = Object.entries(recs).filter(([, r]) => r.cls === c.id).sort((a, b) => b[1].w / (b[1].w + b[1].l) - a[1].w / (a[1].w + a[1].l));
  const ms = M.filter((x) => x.cls === c.id), e = {}; for (const x of ms) e[x.m.end] = (e[x.m.end] || 0) + 1;
  const ch = out.filter((x) => x.champ && x.cls === c.id).map((x) => x.name), cc = {}; for (const nm of ch) cc[nm] = (cc[nm] || 0) + 1;
  const fmt = ([nm, r]) => `${nm} ${r.w}-${r.l} [${r.past.join(' ')}]`;
  const pc = { pts: 0, td: 0, esc: 0, ctr: 0, nf: 0 }; for (const x of ms) for (const e of x.m.ex) { if (e.res === 'takedown') pc.td++; if (e.res === 'escape') pc.esc++; if (e.res === 'reverse') pc.ctr++; if (e.nf) pc.nf++; } for (const x of ms) pc.pts += x.m.score[0] + x.m.score[1];
  const pp = (k) => (pc[k] / (2 * ms.length)).toFixed(2);
  console.log(`${c.id.padEnd(8)} per packer a match: points ${pp('pts')}, takedowns ${pp('td')}, escapes (scored) ${pp('esc')}, counters ${pp('ctr')}, near falls ${pp('nf')}`);
  console.log(`${c.id.padEnd(8)} best ${fmt(ps[0])} | worst ${fmt(ps.at(-1))} | ends ${JSON.stringify(e)} | champions ${JSON.stringify(cc)}`); }
let seed1 = 0; for (const c of out.filter((x) => x.champ)) { const t = out.find((x) => !x.champ && x.season === c.season && x.tn === c.tn && x.cls === c.cls && x.id === 'W1a'); if (t && t.a.name === c.name) seed1++; } console.log(`the top seed (by wins, bonus points, points for less against) won ${seed1} of ${out.filter((x) => x.champ).length} ladders`);
const gf2 = M.filter((x) => x.id === 'GF2').length; console.log(`\nGrand final resets: ${gf2} of ${SEASONS * T.tournaments * 5} ladders`);
const src = { takedown: 0, 'near fall': 0, escape: 0, reversal: 0, stalling: 0 };
for (const x of M) for (const e of x.m.ex) { if (e.res === 'takedown' || (e.res === 'reverse' && e.depth === 0)) src.takedown += e.pts; if (e.res === 'hold') src['near fall'] += e.pts; if (e.res === 'escape') src.escape += e.pts; if (e.res === 'reverse' && e.depth > 0) src.reversal += e.pts; src.stalling += K.pensOf(e).reduce((a, q) => a + q.pts, 0); }
const tot = Object.values(src).reduce((a, b) => a + b, 0); console.log('POINTS BY SOURCE', Object.fromEntries(Object.entries(src).map(([k, v]) => [k, pct(v / tot)])));
let first = 0; for (const x of M) if (x.m.ex.at(-1).r === 0) first++; console.log(`over inside period 1: ${pct(first / n)}`);
// the first to attack: how much it is worth
let fa = 0, faN = 0, ftd = 0; for (const x of M) { const e0 = x.m.ex[0]; if (!e0) continue; faN++; fa += e0.att === x.m.winner; const s0 = x.m.ex.find((e) => e.pts > 0); if (s0) ftd += K.scorerOf(s0) === x.m.winner; }
console.log(`first aggressor won ${pct(fa / faN)}; first to score won ${pct(ftd / faN)}`);
let tired = 0, tN = 0; for (const x of M) if (Math.abs(x.m.fat[0] - x.m.fat[1]) > 0.05) { tN++; tired += x.m.winner === (x.m.fat[0] < x.m.fat[1] ? 0 : 1); } console.log(`fresher at the end won ${pct(tired / tN)}; avg fatigue at the end ${f2(M.reduce((a, x) => a + x.m.fat[0] + x.m.fat[1], 0) / (2 * n))}`);
