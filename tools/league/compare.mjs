// OS-12 the A/B read-out (docs/GRIDIRON-OFFSEASON-PROPOSAL.md): two league data folders played from the same start, one
// with Stage 33's off-season and one with the market's, compared season by season. Nothing here is a target: it says
// how much the league and its teams move, how much talent gathers, how long men last and whether anything runs away.
//
//   node tools/league/compare.mjs <folder A> <folder B> [labels A,B] > report.md
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [A, B, LABELS = 'A,B'] = process.argv.slice(2), NAMES = LABELS.split(',');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const corr = (x, y) => { const mx = mean(x), my = mean(y); let s = 0, sx = 0, sy = 0; x.forEach((v, i) => { s += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sx && sy ? s / Math.sqrt(sx * sy) : 0; };
const f2 = (v) => (v == null || Number.isNaN(v) ? '–' : v.toFixed(2)), f3 = (v) => (v == null ? '–' : v.toFixed(3)), sg = (v) => (v >= 0 ? '+' : '') + v.toFixed(2);
const OLS = ['LT', 'LG', 'C', 'RG', 'RT'], pk = (pos) => (OLS.includes(pos) ? 'OL' : pos);

function load(dir) {
  const S = []; for (let n = 0; existsSync(join(dir, 'seasons', String(n), 'results.json')); n++) {
    const r = JSON.parse(readFileSync(join(dir, 'seasons', String(n), 'results.json'), 'utf8')), off = existsSync(join(dir, 'seasons', String(n), 'offseason.json')) ? JSON.parse(readFileSync(join(dir, 'seasons', String(n), 'offseason.json'), 'utf8')) : null;
    const T = r.standings.map(() => ({ g: 0, w: 0, pf: 0, pa: 0, att: 0, car: 0, pyd: 0, ryd: 0, sk: 0, pick: 0 }));
    for (const g of r.games) g.teams.forEach((t, i) => { const x = T[t]; x.g++; x.pf += g.score[i]; x.pa += g.score[1 - i]; x.w += g.score[i] > g.score[1 - i] ? 1 : g.score[i] === g.score[1 - i] ? 0.5 : 0; });
    for (const p of r.players) { const x = T[p.team]; for (const k of ['att', 'car', 'pyd', 'ryd', 'sk', 'pick']) x[k] += p[k] || 0; }
    const team = T.map((x) => ({ wp: x.w / x.g, ppg: x.pf / x.g, papg: x.pa / x.g, pyd: x.pyd / x.g, ryd: x.ryd / x.g, run: x.car / (x.car + x.att), ypa: x.pyd / Math.max(1, x.att), ypc: x.ryd / Math.max(1, x.car), sk: x.sk / x.g, pick: x.pick / x.g, wins: x.w, games: x.g }));
    S.push({ n, team, off });
  }
  return S;
}
const D = [load(A), load(B)], NS = Math.min(D[0].length, D[1].length);
const out = [];
const w = (s) => out.push(s);
w(`# Grid Iron off-season A/B (OS-12)\n\n${NAMES[0]}: \`${A}\` · ${NAMES[1]}: \`${B}\` · ${NS} seasons each\n`);
// 1. the league's averages by season, and how much they move
const STATS = [['points', 'ppg'], ['passing yards', 'pyd'], ['rushing yards', 'ryd'], ['run share', 'run'], ['yards an attempt', 'ypa'], ['yards a carry', 'ypc'], ['sacks', 'sk'], ['interceptions', 'pick']];
w('## 1. The league by season (per team, per game)\n');
for (const [di, d] of D.entries()) { w(`**${NAMES[di]}**\n\n| | ${d.slice(0, NS).map((s) => `S${s.n}`).join(' | ')} | moves (mean change a season) |\n|-|${'-|'.repeat(NS)}-|`);
  for (const [label, k] of STATS) { const v = d.slice(0, NS).map((s) => mean(s.team.map((t) => t[k]))), mv = mean(v.slice(1).map((x, i) => Math.abs(x - v[i]))); w(`| ${label} | ${v.map(k === 'run' ? (x) => (100 * x).toFixed(1) : f2).join(' | ')} | ${k === 'run' ? (100 * mv).toFixed(2) : f2(mv)} |`); }
  w(''); }
// 2. how much a team carries from one year to the next
w('## 2. How much a team\'s season carries to its next (correlation across the 24 teams, mean of the transitions)\n');
w(`| | ${NAMES.join(' | ')} |\n|-|-|-|`);
for (const [label, k] of [['win %', 'wp'], ['points', 'ppg'], ['points allowed', 'papg'], ['run share', 'run'], ['passing yards', 'pyd'], ['rushing yards', 'ryd'], ['sacks', 'sk']])
  w(`| ${label} | ${D.map((d) => sg(mean(d.slice(1, NS).map((s, i) => corr(d[i].team.map((t) => t[k]), s.team.map((t) => t[k])))))).join(' | ')} |`);
// 3. talent: the starters' spread between teams, and records
w('\n## 3. Talent and records\n');
w(`| | ${NAMES.join(' | ')} |\n|-|-|-|`);
const spread = (d) => d.slice(0, NS).filter((s) => s.off?.rosters).map((s) => sd(s.off.rosters.map((t) => mean(t.men.filter((m) => m.where === 'squad').map((m) => m.v)))));
w(`| starters' rating, spread between teams (sd), by season | ${D.map((d) => spread(d).map(f3).join(' ')).join(' | ')} |`);
w(`| win % spread (sd), mean | ${D.map((d) => f3(mean(d.slice(0, NS).map((s) => sd(s.team.map((t) => t.wp)))))).join(' | ')} |`);
w(`| seasons of 2 wins or fewer / 12 or more | ${D.map((d) => `${d.slice(0, NS).reduce((a, s) => a + s.team.filter((t) => t.wins <= 2).length, 0)} / ${d.slice(0, NS).reduce((a, s) => a + s.team.filter((t) => t.wins >= 12).length, 0)}`).join(' | ')} |`);
// 4. careers and turnover (from the off-season files' rosters)
w('\n## 4. Turnover and careers\n');
const turn = (d) => { const kept = [], exp = [], ends = [], first = new Map(); let prev = null;
  for (const s of d.slice(0, NS)) { if (!s.off?.rosters) { prev = null; continue; } const now = new Map(); for (const t of s.off.rosters) for (const m of t.men) if (m.where !== 'ps' && m.id) { now.set(m.id, t.team); if (!first.has(m.id)) first.set(m.id, s.n); exp.push(m.exp); }
    if (prev) { let k = 0; for (const [id, t] of prev) { if (now.get(id) === t) k++; if (!now.has(id)) ends.push(s.n - first.get(id)); } kept.push(k / prev.size); } prev = now; }
  return { kept: mean(kept), exp: mean(exp), ends: ends.length ? ends.slice().sort((a, b) => a - b)[ends.length >> 1] : null, endsMean: mean(ends) }; };
const TU = D.map(turn);
w(`| | ${NAMES.join(' | ')} |\n|-|-|-|`);
w(`| men kept by their team a year on | ${TU.map((t) => `${(100 * t.kept).toFixed(0)}%`).join(' | ')} |`);
w(`| years in the league, a man on a 53 (mean) | ${TU.map((t) => f2(t.exp)).join(' | ')} |`);
w(`| a stint on the 53s that ended: median / mean seasons (from his first seen) | ${TU.map((t) => `${t.ends ?? '–'} / ${f2(t.endsMean)}`).join(' | ')} |`);
// 5. the market's own: wants, the class's lean, wanted men going early, trades, the pool
w('\n## 5. The market (where it ran)\n');
for (const [di, d] of D.entries()) { const offs = d.slice(0, NS).filter((s) => s.off?.market); if (!offs.length) { w(`**${NAMES[di]}**: no market off-seasons.\n`); continue; }
  w(`**${NAMES[di]}**\n\n| season | the league's importance a place (top four) | top league wants (class lean) | picks: corr of a man's want with how early he went | trades | signed | cut | free agents left / retired from the pool |\n|-|-|-|-|-|-|-|-|`);
  for (const s of offs) { const o = s.off, lean = Object.entries(o.lean || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ') || '–';
    const pc = o.picks?.length ? corr(o.picks.map((p) => p.want ?? 0), o.picks.map((p) => -p.pick)) : 0;
    const imp = Object.entries(o.importance || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ') || '–';
    w(`| S${s.n} | ${imp} | ${lean} | ${o.reads ? sg(pc) : '–'} | ${o.trades?.length ?? 0} | ${o.signed?.length ?? 0} | ${o.cut?.length ?? 0} | ${Object.values(o.poolEnd || {}).reduce((a, b) => a + b, 0)} / ${o.poolRetired?.length ?? 0} |`); }
  // each team's wants through the seasons: how often the top want changes
  const tops = offs.filter((s) => s.off.plans?.length).map((s) => s.off.plans.slice().sort((a, b) => a.team - b.team).map((r) => Object.entries(r.plan || {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '–'));
  if (tops.length > 1) { const ch = mean(tops.slice(1).map((t, i) => mean(t.map((x, k) => (x !== tops[i][k] ? 1 : 0))))); w(`\nA team's top want (its plan's first) changes from one off-season to the next ${(100 * ch).toFixed(0)}% of the time.`); }
  const counts = {}; for (const s of offs) for (const t of s.off.rosters) { const c = {}; for (const m of t.men) if (m.where !== 'ps') c[pk(m.pos)] = (c[pk(m.pos)] || 0) + 1; for (const [k, v] of Object.entries(c)) (counts[k] ||= []).push(v); }
  w(`\nMen at each place on a 53 (fewest – most, any team any season): ${Object.entries(counts).sort().map(([k, v]) => `${k} ${Math.min(...v)}–${Math.max(...v)}`).join(', ')}\n`); }
process.stdout.write(out.join('\n') + '\n');
