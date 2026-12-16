// node tools/grid-routes.mjs [games = 24] [routes = curl,dig,post,seam,corner,go]
// each targeted route: who is closest at the throw and at the catch (his position, how far, in front of the receiver or
// behind him, inside or outside), and how the throw came out, by the coverage called
import * as GI from '../js/sport/gridiron.js';
import * as R from '../js/run.js';
import { GRID } from '../js/content/gridteams.js';
import { defenceBook } from '../js/content/gridbook.js';
const DB = new Map(defenceBook().map((d) => [d.id, d])), N = +(process.argv[2] || 24), WANT = (process.argv[3] || 'curl,dig,post,seam,corner,go').split(',');
const rows = [];
for (let g = 0; g < N; g++) {
  const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  for (const e of m.ev) { if (e.act !== 'snap' || !e.thr || e.thr.away || e.thr.res === 'away') continue; const rt = e.rn?.[e.thr.tgt]; if (!WANT.includes(rt)) continue;
    const T = e.tracks, tg = e.thr.tgt, k1 = Math.round(e.thr.t * 10), k2 = Math.min(T[tg].length / 2 - 1, Math.round((e.thr.t + e.thr.air) * 10)), dteam = GRID[m.teams[1 - e.off]], dside = 1 - e.off;
    const posOf = (i) => { const sq = [...dteam.squad, ...(dteam.bench || [])]; return sq[e.lu?.[dside]?.[i] ?? i]?.pos ?? '?'; };
    const near = (k) => { let best = null; for (let i = 11; i < 22; i++) { const dd = T[i][2 * k] - T[tg][2 * k], dw = T[i][2 * k + 1] - T[tg][2 * k + 1], l = Math.hypot(dd, dw); if (!best || l < best.l) best = { i, l, dd, out: Math.sign(T[tg][2 * k + 1] - GI.MID) * dw }; } return best; };
    const n1 = near(k1), n2 = near(k2), dd = DB.get(e.dplay);
    rows.push({ rt, res: e.thr.res, caught: !!e.caught, cover: dd?.cover ?? '?', call: dd?.call ?? '?', depth: e.thr.to[0], sepT: n1.l, sepC: n2.l, posC: posOf(n2.i), posT: posOf(n1.i), front: n2.dd < -0.5 ? 'under' : n2.dd > 0.5 ? 'over' : 'level', side: n2.out > 0.5 ? 'outside' : n2.out < -0.5 ? 'inside' : 'on', byPos: e.thr.by >= 0 ? posOf(e.thr.by) : null, read: e.thr.read, on: e.thr.on, hurry: e.thr.hurry ?? null, tipped: !!e.moves?.some((x) => x.kind === 'tip'), drill: e.moves?.some((x) => x.kind === 'drill' && x.tt <= e.thr.t) });
  }
}
const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(0)}%`, mean = (L) => (L.reduce((s, x) => s + x, 0) / Math.max(1, L.length)).toFixed(1);
const tally = (L, f) => { const c = {}; for (const x of L) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, L.length)}`).join(', '); };
for (const rt of WANT) { const L = rows.filter((x) => x.rt === rt); if (!L.length) continue;
  console.log(`\n${rt.toUpperCase()}: ${L.length} throws, caught ${pct(L.filter((x) => x.caught).length, L.length)}, pbu ${L.filter((x) => x.res === 'pbu').length}, int ${L.filter((x) => x.res === 'int').length}, inc ${L.filter((x) => x.res === 'inc').length}; ball at ${mean(L.map((x) => x.depth))} yd; after the reads ran out ${pct(L.filter((x) => x.drill).length, L.length)}`);
  console.log(`  nearest at the throw: ${mean(L.map((x) => x.sepT))} yd; at the catch: ${mean(L.map((x) => x.sepC))} yd; open (3+ yd) at the catch ${pct(L.filter((x) => x.sepC >= 3).length, L.length)}`);
  console.log(`  nearest at the catch is: ${tally(L, (x) => x.posC)} | ${tally(L, (x) => x.front)} | ${tally(L, (x) => x.side)}`);
  { const I = L.filter((x) => x.res === 'inc'); console.log(`  incomplete with no hand on it ${I.length}: off target ${I.filter((x) => !x.on).length}, on target and not caught ${I.filter((x) => x.on).length}; all throws off target ${pct(L.filter((x) => !x.on).length, L.length)}, read #1 ${pct(L.filter((x) => x.read === 0).length, L.length)}, #2 ${pct(L.filter((x) => x.read === 1).length, L.length)}, not a read ${pct(L.filter((x) => x.read < 0).length, L.length)}`); }
  console.log(`  broken up / picked by: ${tally(L.filter((x) => x.byPos), (x) => x.byPos)}`);
  const byC = {}; for (const x of L) (byC[x.cover] ||= []).push(x);
  console.log('  by coverage: ' + Object.entries(byC).sort((a, b) => b[1].length - a[1].length).map(([c, M]) => `${c} ${M.length}: ${pct(M.filter((x) => x.caught).length, M.length)} caught, sep ${mean(M.map((x) => x.sepC))}, nearest ${tally(M, (x) => x.posC).split(', ')[0]}`).join(' | '));
}
