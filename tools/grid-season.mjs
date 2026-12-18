// Grid Iron: a whole regular season, played as the browser plays it (camp, preseason, each week's practice against the
// opponent's film), every team once a week, by conference and division (SL-12: two conferences of three divisions of
// four). The schedule, fifteen games a team: each division rival twice (6), the four of one other division once in each
// of two four-week blocks (8; one of them in its own conference, the other in its own or the other), and one more against
// the like-placed team of a division not yet met (1). Reports the standings, the teams' offence and defence, the league
// as a whole and its leaders. No post season.
//   node tools/grid-season.mjs [weeks = 15] [camp games = 10] [seed = 1]
import { GRID } from '../js/content/gridteams.js';
import { sitIndex } from '../js/content/gridplaybook.js';
import { unfix } from '../js/sport/gridstaff.js';
import { camp, preseason, weekPractice, runWhole } from '../js/sport/gridpractice.js';
import { logGame } from '../js/sport/gridsave.js';
import * as GI from '../js/sport/gridiron.js';
import { placeOf } from '../js/content/conferences.js';
import { t as tx } from '../js/text.js';
import { RNG } from '../js/util.js';
import { TUNING } from '../js/content/tuning.js';
const [WEEKS = 15, CAMP = 10, SEED = 1] = process.argv.slice(2).map(Number);
// DUMP=<file>: also write every snap as a row (and the rolls as counters) for tools/grid-anatomy.mjs
const DUMP = process.env.DUMP || null; if (DUMP) { globalThis.SNAPLOG = true; globalThis.RUNPLAN = true; }
const { rowsOf } = DUMP ? await import('./grid-anatomy-rows.mjs') : {}; const fs = DUMP ? await import('node:fs') : null; const COUNT = {}, USE = new Map(); if (DUMP) fs.writeFileSync(DUMP, '');
sitIndex(); const N = GRID.length, rng = new RNG(SEED >>> 0);
const pl = GRID.map((_, i) => placeOf('gridiron', i, N)), divOf = (c, d) => GRID.map((_, i) => i).filter((i) => pl[i].conf === c && pl[i].div === d);
const txt = (k, f) => { try { const s = tx(k); return s && s !== k ? s : f; } catch { return f; } };
const confName = (c) => txt(`conf.gridiron.${c}`, `Conference ${c + 1}`), divName = (c, d) => `${confName(c).replace(/ Conference$/, '')} ${txt(`div.gridiron.${c}.${d}`, `Division ${d + 1}`)}`;
// ---- the schedule: weeks of twelve games, every team once a week
const weeks = [];
const D = [0, 1].map((c) => [0, 1, 2].map((d) => divOf(c, d)));
const circle4 = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
for (let turn = 0; turn < 2; turn++) for (const r of circle4) weeks.push(D.flat().flatMap((dv) => r.map(([a, b]) => (turn ? [dv[b], dv[a]] : [dv[a], dv[b]]))));
const cross = (A, B, k) => A.map((a, i) => (k % 2 ? [B[(i + k) % 4], a] : [a, B[(i + k) % 4]])); // (k = 0 … 3: each of A meets each of B once over four weeks)
const blocks = [[[D[0][0], D[0][1]], [D[1][0], D[1][1]], [D[0][2], D[1][2]]], [[D[0][1], D[0][2]], [D[1][1], D[1][2]], [D[0][0], D[1][0]]]];
for (const bl of blocks) for (let k = 0; k < 4; k++) weeks.push(bl.flatMap(([A, B]) => cross(A, B, k)));
weeks.push([[D[0][0], D[0][2]], [D[1][0], D[1][2]], [D[0][1], D[1][1]]].flatMap(([A, B]) => A.map((a, i) => [a, B[i]])));
const order = rng.shuffle([...weeks.keys()]), sched = order.slice(0, WEEKS).map((i) => weeks[i]);
{ const seen = new Set(), per = Array(N).fill(0); for (const w of weeks) { const inW = new Set(); for (const [a, b] of w) { if (inW.has(a) || inW.has(b)) throw new Error('twice in a week'); inW.add(a); inW.add(b); per[a]++; per[b]++; } }
  if (per.some((x) => x !== 15)) throw new Error('not fifteen each'); }
// ---- the season
const t0 = Date.now();
for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); }
process.stderr.write(`camp and preseason ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
const T = GRID.map(() => ({ w: 0, l: 0, t: 0, pf: 0, pa: 0, dw: 0, dl: 0, dt: 0, cw: 0, cl: 0, ct: 0, g: 0, off: {}, def: {}, home: 0 }));
const P = new Map(); // `${team}:${w}` → sums
const addTo = (o, s) => { for (const [k, v] of Object.entries(s)) if (typeof v === 'number') o[k] = (o[k] || 0) + v; };
const games = [], INJ = { n: 0, weeks: 0, ir: 0, games: 0 }; // (PI-1 PI-3 the season's injuries: every man hurt, those out for weeks, those out long enough for injured reserve)
for (let wk = 0; wk < sched.length; wk++) {
  for (let g = 0; g < sched[wk].length; g++) { const [a, b] = sched[wk][g];
    runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
    const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]); logGame(m, [a, b], wk * 7 + 4); INJ.games++; for (const e of m.ev) if (e.act === 'inj') { INJ.n++; if (e.sev === 'weeks' && e.weeks > 0) { INJ.weeks++; if (e.weeks >= TUNING.gridiron.irWeeks) INJ.ir++; } }
    const sc = m.score, side = [a, b];
    for (const k of [0, 1]) { const me = T[side[k]], o = 1 - k, r = sc[k] > sc[o] ? 'w' : sc[k] < sc[o] ? 'l' : 't'; me[r]++; me.g++; me.pf += sc[k]; me.pa += sc[o];
      if (pl[a].conf === pl[b].conf) { me['c' + r]++; if (pl[a].div === pl[b].div) me['d' + r]++; }
      addTo(me.off, m.stats[k]); addTo(me.def, m.stats[o]); me.def.sk = (me.def.sk || 0) + (m.stats[k].sacks || 0); me.off.skA = (me.off.skA || 0) + (m.stats[o].sacks || 0);
      const opp = m.players[o]; me.def.int = (me.def.int || 0) + opp.reduce((s, p) => s + p.int, 0); me.off.int = (me.off.int || 0) + m.players[k].reduce((s, p) => s + p.int, 0);
      for (const sumK of ['att', 'cmp', 'pyd', 'ptd', 'car', 'ryd', 'rtd']) { me.off['p_' + sumK] = (me.off['p_' + sumK] || 0) + m.players[k].reduce((s, p) => s + (p[sumK] || 0), 0); me.def['p_' + sumK] = (me.def['p_' + sumK] || 0) + opp.reduce((s, p) => s + (p[sumK] || 0), 0); }
      m.players[k].forEach((p, w) => { const key = `${side[k]}:${w}`; const x = P.get(key) || { team: side[k], w, g: 0 }; let any = 0; for (const v of Object.values(p)) if (v) any = 1; if (any) x.g++; addTo(x, p); P.set(key, x); }); }
    if (DUMP) { const { rows, snapsOn } = rowsOf(m, [a, b], wk, games.length, COUNT); fs.appendFileSync(DUMP, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); for (const [k, v] of snapsOn) USE.set(k, (USE.get(k) || 0) + v); }
    games.push({ wk, a, b, sc }); }
  process.stderr.write(`week ${wk + 1} ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
}
// ---- the report
const name = (i) => GRID[i].name, ab = (i) => GRID[i].name.split(' ').slice(-1)[0];
const pn = (x) => { const p = GI.playerOf(x.team, x.w); return `${p?.name ?? '?'} (${p?.pos ?? '?'}, ${ab(x.team)})`; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-'), pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-'), pad = (s, n) => String(s).padEnd(n), lp = (s, n) => String(s).padStart(n);
const rec = (w, l, t) => `${w}-${l}${t ? '-' + t : ''}`, pctW = (x) => (x.w + x.t / 2) / Math.max(1, x.g);
const out = [];
const L = (s = '') => out.push(s);
L(`GRID IRON — ONE REGULAR SEASON: ${N} teams, ${sched.length} weeks, ${games.length} games (seed ${SEED}; camp ${CAMP} games a team, preseason 3, each week's practice against the opponent's film)`);
L(`Schedule: division rivals twice (6), one division in each of two four-week blocks (8), one like-placed game (1). No post season.`);
L('\n1. STANDINGS');
for (const c of [0, 1]) { L(`\n${confName(c)}`); for (const d of [0, 1, 2]) { L(`  ${pad(divName(c, d), 26)}${lp('W-L-T', 8)}${lp('pct', 7)}${lp('PF', 6)}${lp('PA', 6)}${lp('diff', 6)}${lp('div', 7)}${lp('conf', 7)}`);
  for (const i of divOf(c, d).sort((x, y) => pctW(T[y]) - pctW(T[x]) || (T[y].pf - T[y].pa) - (T[x].pf - T[x].pa))) { const x = T[i]; L(`    ${pad(name(i), 24)}${lp(rec(x.w, x.l, x.t), 8)}${lp(pctW(x).toFixed(3), 7)}${lp(x.pf, 6)}${lp(x.pa, 6)}${lp((x.pf - x.pa > 0 ? '+' : '') + (x.pf - x.pa), 6)}${lp(rec(x.dw, x.dl, x.dt), 7)}${lp(rec(x.cw, x.cl, x.ct), 7)}`); } } }
const ORD = [...Array(N).keys()];
const team = (title, cols, sortBy) => { L(`\n${title}`); L(`  ${pad('team', 26)}${cols.map(([h]) => lp(h, 8)).join('')}`); for (const i of ORD.slice().sort(sortBy)) L(`  ${pad(name(i), 26)}${cols.map(([, f]) => lp(f(T[i]), 8)).join('')}`); };
const pg = (v, x) => f1(v / x.g);
team('2. TEAM OFFENCE (a game; sorted by points)', [['pts', (x) => pg(x.pf, x)], ['yds', (x) => pg(x.off.yds, x)], ['pass', (x) => pg(x.off.pass, x)], ['rush', (x) => pg(x.off.rush, x)], ['plays', (x) => pg(x.off.plays, x)], ['y/play', (x) => f1(x.off.yds / x.off.plays)], ['cmp%', (x) => pc(x.off.p_cmp, x.off.p_att)], ['y/att', (x) => f1(x.off.p_pyd / x.off.p_att)], ['y/car', (x) => f1(x.off.p_ryd / x.off.p_car)], ['1st', (x) => pg(x.off.first, x)], ['3rd%', (x) => pc(x.off.third, x.off.thirdAtt)], ['TO', (x) => x.off.to], ['sk', (x) => x.off.skA], ['TD', (x) => x.off.td]], (a, b) => T[b].pf - T[a].pf);
team('3. TEAM DEFENCE (allowed a game; sorted by points allowed)', [['pts', (x) => pg(x.pa, x)], ['yds', (x) => pg(x.def.yds, x)], ['pass', (x) => pg(x.def.pass, x)], ['rush', (x) => pg(x.def.rush, x)], ['y/play', (x) => f1(x.def.yds / x.def.plays)], ['cmp%', (x) => pc(x.def.p_cmp, x.def.p_att)], ['y/att', (x) => f1(x.def.p_pyd / x.def.p_att)], ['y/car', (x) => f1(x.def.p_ryd / x.def.p_car)], ['3rd%', (x) => pc(x.def.third, x.def.thirdAtt)], ['sacks', (x) => x.def.sk], ['INT', (x) => x.def.int], ['takes', (x) => x.def.to], ['TD', (x) => x.def.td]], (a, b) => T[a].pa - T[b].pa);
// league
const S = (k, side = 'off') => T.reduce((s, x) => s + (x[side][k] || 0), 0), TG = T.reduce((s, x) => s + x.g, 0);
const allP = [...P.values()], sumP = (k) => allP.reduce((s, x) => s + (x[k] || 0), 0);
L('\n4. THE LEAGUE (a team a game unless said)');
L(`  points ${f1(T.reduce((s, x) => s + x.pf, 0) / TG)}; yards ${f1(S('yds') / TG)} (pass ${f1(S('pass') / TG)} net, rush ${f1(S('rush') / TG)}); plays ${f1(S('plays') / TG)}; ${f1(S('yds') / S('plays'))} a play`);
L(`  passing: ${pc(sumP('cmp'), sumP('att'))} complete, ${f1(sumP('pyd') / sumP('att'))} yards an attempt, ${f1(sumP('pyd') / sumP('cmp'))} a catch, TD ${pc(sumP('ptd'), sumP('att'))} of attempts, INT ${pc(sumP('int'), sumP('att'))}, sacked ${pc(S('sacks', 'def'), sumP('att') + S('sacks', 'def'))} of dropbacks; ${f1(sumP('att') / TG)} attempts a team a game`);
L(`  rushing: ${f1(sumP('car') / TG)} carries a team a game, ${f1(sumP('ryd') / sumP('car'))} a carry, ${f1(sumP('rtd') / TG)} TD a team a game`);
L(`  third downs ${pc(S('third'), S('thirdAtt'))}; fourth downs ${pc(S('fourth'), S('fourthAtt'))} (${f1(S('fourthAtt') / TG)} tries a team a game); first downs ${f1(S('first') / TG)}`);
L(`  injuries ${f1(INJ.n / INJ.games)} a game; out for weeks ${f1(INJ.weeks / INJ.games)} a game (${INJ.weeks} in the season), ${INJ.ir} of them long enough for injured reserve`);
L(`  turnovers ${f1(S('to') / TG)} a team a game; penalties ${f1(S('pen') / TG)} for ${f1(S('penYds') / TG)} yards; punts ${f1(S('punts') / TG)}; field goals ${pc(S('fg'), S('fga'))} (${f1(S('fga') / TG)} tries); touchdowns ${f1(S('td') / TG)}`);
const mar = games.map((g) => Math.abs(g.sc[0] - g.sc[1])), ties = games.filter((g) => g.sc[0] === g.sc[1]).length, hi = games.reduce((m, g) => Math.max(m, g.sc[0] + g.sc[1]), 0);
L(`  games: total points ${f1(games.reduce((s, g) => s + g.sc[0] + g.sc[1], 0) / games.length)} a game (most ${hi}); margin ${f1(mar.reduce((s, x) => s + x, 0) / mar.length)} on average, one score (8 or less) ${pc(mar.filter((x) => x <= 8).length, games.length)}, ties ${ties}; shutouts ${games.filter((g) => g.sc.includes(0)).length}; first-listed side won ${pc(games.filter((g) => g.sc[0] > g.sc[1]).length, games.length)}`);
L(`  best record ${rec(Math.max(...T.map((x) => x.w)), 0, 0).split('-')[0]} wins, worst ${Math.min(...T.map((x) => x.w))} wins`);
// leaders
const rating = (x) => { const a = x.att || 1, c = (x.cmp / a - 0.3) * 5, y = (x.pyd / a - 3) * 0.25, t = (x.ptd / a) * 20, i = 2.375 - (x.int / a) * 25, cl = (v) => Math.max(0, Math.min(2.375, v)); return ((cl(c) + cl(y) + cl(t) + cl(i)) / 6) * 100; };
const lead = (title, val, fmt, filter = () => true, n = 10, extra = () => '') => { L(`\n  ${title}`); allP.filter(filter).sort((a, b) => val(b) - val(a)).slice(0, n).forEach((x, i) => L(`    ${lp(i + 1, 2)}. ${pad(pn(x), 36)}${lp(fmt(val(x)), 9)}  ${extra(x)}`)); };
const qbMin = (x) => x.att >= 14 * sched.length, rbMin = (x) => x.car >= 6.25 * sched.length;
L('\n5. LEAGUE LEADERS');
L('  PASSING');
lead('passing yards', (x) => x.pyd, (v) => v, () => true, 10, (x) => `${x.cmp}/${x.att} (${pc(x.cmp, x.att)}), ${f1(x.pyd / x.att)} y/att, ${x.ptd} TD, ${x.int} INT, rating ${f1(rating(x))}`);
lead('passing touchdowns', (x) => x.ptd, (v) => v, () => true, 5, (x) => `${x.int} INT`);
lead(`passer rating (${14 * sched.length}+ attempts)`, rating, f1, qbMin, 5, (x) => `${x.att} att`);
lead(`completion % (${14 * sched.length}+ attempts)`, (x) => x.cmp / x.att, (v) => (100 * v).toFixed(1) + '%', qbMin, 5);
lead('interceptions thrown', (x) => x.int, (v) => v, () => true, 5, (x) => `${x.att} att`);
L('\n  RUSHING');
lead('rushing yards', (x) => x.ryd, (v) => v, () => true, 10, (x) => `${x.car} car, ${f1(x.ryd / x.car)} a carry, ${x.rtd} TD, ${f1(x.yco / Math.max(1, x.car))} after contact, ${x.bt} broken tackles`);
lead(`yards a carry (${Math.round(6.25 * sched.length)}+ carries)`, (x) => x.ryd / x.car, f1, rbMin, 5, (x) => `${x.car} car`);
lead('rushing touchdowns', (x) => x.rtd, (v) => v, () => true, 5);
L('\n  RECEIVING');
lead('receiving yards', (x) => x.cyd, (v) => v, () => true, 10, (x) => `${x.rec} rec on ${x.tgt} targets, ${f1(x.cyd / Math.max(1, x.rec))} a catch, ${x.ctd} TD`);
lead('receptions', (x) => x.rec, (v) => v, () => true, 5, (x) => `${x.cyd} yds`);
lead('receiving touchdowns', (x) => x.ctd, (v) => v, () => true, 5);
L('\n  SCRIMMAGE');
lead('yards from scrimmage', (x) => x.ryd + x.cyd, (v) => v, () => true, 5, (x) => `${x.ryd} rush, ${x.cyd} rec`);
lead('touchdowns', (x) => x.rtd + x.ctd, (v) => v, () => true, 5);
L('\n  DEFENCE');
lead('tackles', (x) => x.tkl, (v) => v, () => true, 10, (x) => `${x.tfl} for loss, ${x.mt} missed`);
lead('sacks', (x) => x.sk, (v) => v, () => true, 10, (x) => `${x.prs} pressures, ${x.qbh} QB hits`);
lead('tackles for loss', (x) => x.tfl, (v) => v, () => true, 5);
lead('interceptions', (x) => x.pick, (v) => v, () => true, 10, (x) => `${x.pd} passes defended`);
lead('passes defended', (x) => x.pd, (v) => v, () => true, 5);
lead('forced fumbles', (x) => x.ff, (v) => v, () => true, 5);
L('\n  KICKING');
lead('field goals made', (x) => x.fgm, (v) => v, () => true, 5, (x) => `${x.fgm}/${x.fga} (${pc(x.fgm, x.fga)}), ${x.xp} extra points`);
L(`\n(${((Date.now() - t0) / 60000).toFixed(1)} minutes)`);
if (DUMP) fs.writeFileSync(DUMP.replace(/\.jsonl$/, '') + '.meta.json', JSON.stringify({ counters: COUNT, use: [...USE.entries()], players: [...P.values()], teams: T, games, sched: sched.length }));
console.log(out.join('\n'));
