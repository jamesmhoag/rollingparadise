// The league played forward (the owner, 21 December): one league folder's seasons in order, the live league's played
// ones first and those played forward after them, read season by season. How the league's numbers, what goes with
// winning, how even the teams are, where the talent and the pay sit, and how long men last move from season to season.
// Nothing here is a target.
//
//   node tools/league/forward.mjs <folder> [first season played forward] > report.md
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [DIR, FROM = '5'] = process.argv.slice(2), F0 = Number(FROM);
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const corr = (x, y) => { const mx = mean(x), my = mean(y); let s = 0, sx = 0, sy = 0; x.forEach((v, i) => { s += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sx && sy ? s / Math.sqrt(sx * sy) : NaN; };
const f = (d) => (v) => (v == null || Number.isNaN(v) ? '–' : v.toFixed(d)), f1 = f(1), f2 = f(2), f3 = f(3), sg = (v) => (v == null || Number.isNaN(v) ? '–' : (v >= 0 ? '+' : '') + v.toFixed(2));
const OLS = ['LT', 'LG', 'C', 'RG', 'RT'], pk = (pos) => (OLS.includes(pos) ? 'OL' : pos);
const PLACES = ['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'DE', 'DT', 'NT', 'OLB', 'MLB', 'CB', 'FS', 'SS', 'K', 'P'];

const S = [];
for (let n = 0; existsSync(join(DIR, 'seasons', String(n), 'results.json')); n++) {
  const r = JSON.parse(readFileSync(join(DIR, 'seasons', String(n), 'results.json'), 'utf8'));
  const op = join(DIR, 'seasons', String(n), 'offseason.json'), off = existsSync(op) ? JSON.parse(readFileSync(op, 'utf8')) : null;
  const T = r.standings.map(() => ({ g: 0, w: 0, wins: 0, pf: 0, pa: 0, att: 0, cmp: 0, car: 0, pyd: 0, ryd: 0, sk: 0, pick: 0, ff: 0, int: 0, epaO: 0, wpa: {}, epa: {} }));
  for (const g of r.games) g.teams.forEach((t, i) => { const x = T[t]; x.g++; x.pf += g.score[i]; x.pa += g.score[1 - i]; const won = g.score[i] > g.score[1 - i]; x.w += won ? 1 : g.score[i] === g.score[1 - i] ? 0.5 : 0; if (won) x.wins++; });
  for (const p of r.players) { const x = T[p.team]; for (const k of ['att', 'cmp', 'car', 'pyd', 'ryd', 'sk', 'pick', 'ff', 'int']) x[k] += p[k] || 0;
    if (p.epaN) { const pos = pk(p.pos); x.epa[pos] = (x.epa[pos] || 0) + (p.epa || 0); x.wpa[pos] = (x.wpa[pos] || 0) + (p.wpa || 0); if (p.pos === 'QB') x.epaO += p.qbEpa || 0; } }
  const team = T.map((x) => ({ wp: x.w / x.g, wins: x.wins, ppg: x.pf / x.g, papg: x.pa / x.g, diff: (x.pf - x.pa) / x.g, pyd: x.pyd / x.g, ryd: x.ryd / x.g, run: x.car / (x.car + x.att), cmp: x.cmp / Math.max(1, x.att), ypa: x.pyd / Math.max(1, x.att), ypc: x.ryd / Math.max(1, x.car), sk: x.sk / x.g, take: (x.pick + x.ff) / x.g, give: x.int / x.g, qbEpa: x.epaO / x.g, epa: x.epa, wpaP: x.wpa, g: x.g }));
  S.push({ n, team, off, has: r.players.some((p) => p.epaN) });
}
const out = [], w = (s) => out.push(s), cols = (fn) => S.map(fn).join(' | '), head = (lab) => `| ${lab} | ${S.map((s) => (s.n >= F0 ? `**S${s.n}**` : `S${s.n}`)).join(' | ')} |\n|-|${'-|'.repeat(S.length)}`;
w(`# Grid Iron: the league played forward\n\n\`${DIR}\`: seasons 0–${F0 - 1} the live league as played, **${F0}–${S.at(-1).n}** played forward (in bold).\n`);

w('## 1. The league by season (per team, per game)\n');
w(head(''));
for (const [label, k, fm] of [['points', 'ppg', f1], ['passing yards', 'pyd', f1], ['rushing yards', 'ryd', f1], ['run share %', 'run', (v) => (100 * v).toFixed(1)], ['completion %', 'cmp', (v) => (100 * v).toFixed(1)], ['yards an attempt', 'ypa', f2], ['yards a carry', 'ypc', f2], ['sacks', 'sk', f2], ['interceptions thrown', 'give', f2]])
  w(`| ${label} | ${cols((s) => fm(mean(s.team.map((t) => t[k]))))} |`);
w(`| passer EPA a game | ${cols((s) => (s.has ? f2(mean(s.team.map((t) => t.qbEpa))) : '–'))} |`);

w('\n## 2. What went with winning (correlation with win % across the 24 teams)\n');
w(head(''));
for (const [label, k] of [['points', 'ppg'], ['points allowed', 'papg'], ['yards an attempt', 'ypa'], ['yards a carry', 'ypc'], ['run share', 'run'], ['sacks (defence)', 'sk'], ['takeaways', 'take'], ['interceptions thrown', 'give'], ['passer EPA', 'qbEpa']])
  w(`| ${label} | ${cols((s) => (k === 'qbEpa' && !s.has ? '–' : sg(corr(s.team.map((t) => t[k]), s.team.map((t) => t.wp)))))} |`);

w('\n## 3. How even the teams are, and how much a team carries to its next season\n');
w(head(''));
const starters = (s) => (s.off?.rosters ? s.off.rosters.map((t) => mean(t.men.filter((m) => m.where === 'squad').map((m) => m.v))) : null);
w(`| win % spread (sd) | ${cols((s) => f3(sd(s.team.map((t) => t.wp))))} |`);
w(`| teams at 2 wins or fewer / 12 or more | ${cols((s) => `${s.team.filter((t) => t.wins <= 2).length} / ${s.team.filter((t) => t.wins >= 12).length}`)} |`);
w(`| best / worst record (wins) | ${cols((s) => `${Math.max(...s.team.map((t) => t.wins))} / ${Math.min(...s.team.map((t) => t.wins))}`)} |`);
w(`| starters' rating: league mean | ${cols((s) => f3(mean(starters(s) || [NaN])))} |`);
w(`| starters' rating: spread between teams (sd) | ${cols((s) => f3(sd(starters(s) || [NaN])))} |`);
w(`| starters' rating with win % (corr) | ${cols((s) => { const v = starters(s); return v ? sg(corr(v, s.team.map((t) => t.wp))) : '–'; })} |`);
for (const [label, k] of [['win % carried from last season', 'wp'], ['points carried', 'ppg'], ['points allowed carried', 'papg'], ['run share carried', 'run']])
  w(`| ${label} (corr) | ${cols((s, i) => (i ? sg(corr(S[i - 1].team.map((t) => t[k]), s.team.map((t) => t[k]))) : '–'))} |`);
// (a dynasty: the same teams on top; the bottom staying there)
const tops = S.map((s) => s.team.map((t, k) => [k, t.wp]).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]));
w(`| last season's top 4 still top 4 | ${cols((s, i) => (i ? tops[i].filter((k) => tops[i - 1].includes(k)).length : '–'))} |`);

w('\n## 4. Where the talent and the pay sit (starters\' mean rating by place; each place\'s share of the league\'s pay)\n');
w(head('starters\' rating'));
for (const pos of PLACES) w(`| ${pos} | ${cols((s) => (s.off?.rosters ? f3(mean(s.off.rosters.flatMap((t) => t.men.filter((m) => m.where === 'squad' && pk(m.pos) === pos).map((m) => m.v)))) : '–'))} |`);
w('');
w(head('pay share %'));
const payOf = (s) => { if (!s.off?.rosters || !s.off.rosters[0].men.some((m) => m.pay)) return null; const by = {}; let all = 0; for (const t of s.off.rosters) for (const m of t.men) if (m.where !== 'ps') { const p = m.pay || 0; by[pk(m.pos)] = (by[pk(m.pos)] || 0) + p; all += p; } return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v / all])); };
for (const pos of PLACES) w(`| ${pos} | ${cols((s) => { const p = payOf(s); return p ? (100 * (p[pos] || 0)).toFixed(1) : '–'; })} |`);
w(`| men on a 53 at the place, fewest–most | ${cols(() => '')} |`);
out.pop();
w('\n**Men at each place on a 53, league mean (fewest–most of any team)**\n');
w(head(''));
for (const pos of PLACES) w(`| ${pos} | ${cols((s) => { if (!s.off?.rosters) return '–'; const c = s.off.rosters.map((t) => t.men.filter((m) => m.where !== 'ps' && pk(m.pos) === pos).length); return `${f1(mean(c))} (${Math.min(...c)}–${Math.max(...c)})`; })} |`);

w('\n## 5. What the league read (the off-season before each season)\n');
w('A place\'s importance is how its men\'s EPA a game and WPA a game went with winning, averaged (recomputed from the teams\' reads, last season\'s alone). The league\'s wants are the class\'s lean.\n');
w('| season | importance, top five | the league\'s wants (lean), top four | wanted men drafted earlier (corr) | trades | signed | cut |\n|-|-|-|-|-|-|-|');
for (const s of S) { const o = s.off; if (!o?.market) continue;
  const R = o.reads, imp = R?.length ? PLACES.map((pos) => { const wp = R.map((r) => r.wp), e = R.map((r) => r.epa?.[pos] ?? 0), v = R.map((r) => r.wpa?.[pos] ?? 0), ce = Math.max(0, corr(e, wp) || 0), cw = R.some((r) => r.wpa) ? Math.max(0, corr(v, wp) || 0) : ce; return [pos, (ce + cw) / 2]; }).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ') : 'nothing to read';
  const lean = Object.entries(o.lean || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ') || '–';
  const pc = o.picks?.length && o.picks.some((p) => p.want) ? corr(o.picks.map((p) => p.want ?? 0), o.picks.map((p) => -p.pick)) : NaN;
  w(`| S${s.n} | ${imp} | ${lean} | ${sg(pc)} | ${o.trades?.length ?? 0} | ${o.signed?.length ?? 0} | ${o.cut?.length ?? 0} |`); }

w('\n## 6. Turnover and careers (from the off-season rosters)\n');
w('| season | men kept by their team from last season | a 53\'s mean years in the league | stints that ended: median / mean seasons |\n|-|-|-|-|');
{ let prev = null; const first = new Map();
  for (const s of S) { if (!s.off?.rosters) { prev = null; continue; } const now = new Map(); const ex = [];
    for (const t of s.off.rosters) for (const m of t.men) if (m.where !== 'ps' && m.id) { now.set(m.id, t.team); if (!first.has(m.id)) first.set(m.id, s.n); ex.push(m.exp ?? 0); }
    let kept = NaN, ends = []; if (prev) { let k = 0; for (const [id, t] of prev) { if (now.get(id) === t) k++; if (!now.has(id)) ends.push(s.n - first.get(id)); } kept = k / prev.size; }
    ends.sort((a, b) => a - b); w(`| S${s.n} | ${Number.isNaN(kept) ? '–' : (100 * kept).toFixed(0) + '%'} | ${f2(mean(ex))} | ${ends.length ? `${ends[ends.length >> 1]} / ${f2(mean(ends))}` : '–'} |`); prev = now; } }
process.stdout.write(out.join('\n') + '\n');
