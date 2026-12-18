// Grid Iron anatomy: the whole picture of a stretch of season, from the rows tools/grid-season.mjs writes with DUMP set
// (one a snap, with the meta file beside it). What was called and when, how drives ended, the run game, the pass game,
// the rush and the protection, the routes and the cover, the tackles, who played and how much, and the matchup rolls
// under all of it.
//   DUMP=season.jsonl node tools/grid-season.mjs 8   then   node tools/grid-anatomy.mjs season.jsonl
import fs from 'node:fs';
import { GRID } from '../js/content/gridteams.js';
const F = process.argv[2], rows = fs.readFileSync(F, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)), meta = JSON.parse(fs.readFileSync(F.replace(/\.jsonl$/, '') + '.meta.json', 'utf8'));
const C = meta.counters, G = meta.games.length, TG = 2 * G;
const out = [], P = (s = '') => out.push(s);
const pc = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '-'), f1 = (x) => (x == null || !Number.isFinite(x) ? '-' : x.toFixed(1)), f2 = (x) => (x == null || !Number.isFinite(x) ? '-' : x.toFixed(2));
const avg = (v) => { v = v.filter((x) => x != null && Number.isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const qs = (v, fs2 = [0.25, 0.5, 0.75]) => { v = v.filter((x) => x != null && Number.isFinite(x)).sort((a, b) => a - b); return v.length ? fs2.map((f) => v[Math.floor(f * (v.length - 1))].toFixed(1)).join(' / ') : '-'; };
const ORDER = ['<1', '1-2', '2-3', '3-5', '5+', '<1.2', '1.2-1.8', '1.8-2.4', '2.4-3.0', '3.0+', '0', '1', '2', '3+'], osort = (a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]);
const by = (A, f) => { const m = new Map(); for (const x of A) { const k = f(x); if (k == null) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m.entries()].sort((a, b) => b[1].length - a[1].length); };
const table = (head, lines) => { const w = head.map((h, i) => Math.max(String(h).length, ...lines.map((l) => String(l[i]).length))); P('  ' + head.map((h, i) => (i ? String(h).padStart(w[i]) : String(h).padEnd(w[i]))).join('  ')); for (const l of lines) P('  ' + l.map((c, i) => (i ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join('  ')); };
const plays = rows.filter((r) => !r.try && !r.pen), runs = plays.filter((r) => r.kind === 'run' && r.run), drops = plays.filter((r) => r.kind === 'pass' || r.kind === 'sack'), thrown = drops.filter((r) => r.thr && !r.thr.away && r.thr.tgt);
const succ = (r) => (r.down === 1 ? r.yds >= 0.4 * r.togo : r.down === 2 ? r.yds >= 0.6 * r.togo : r.yds >= r.togo);
const tname = (i) => GRID[i % GRID.length].name;
P(`GRID IRON ANATOMY — ${G} games (${TG} team-games), ${meta.sched} weeks of the season as the browser plays it; ${plays.length} plays from scrimmage (${runs.length} designed runs, ${drops.length} dropbacks)`);
// ---------------- 1. calling
P('\n1. WHAT WAS CALLED, AND WHEN');
const dd = (r) => (r.down === 1 ? '1st' : r.down === 2 ? (r.togo <= 3 ? '2nd short' : r.togo <= 7 ? '2nd mid' : '2nd long') : r.down === 3 ? (r.togo <= 2 ? '3rd short' : r.togo <= 6 ? '3rd mid' : '3rd long') : '4th');
table(['situation', 'plays', 'run', 'ypc', 'pass y/drop', 'success', 'conv/1st'], by(plays, dd).map(([k, A]) => { const R = A.filter((r) => r.kind === 'run'), D = A.filter((r) => r.kind !== 'run'); return [k, A.length, pc(R.length, A.length), f1(avg(R.map((r) => r.yds))), f1(avg(D.map((r) => r.yds))), pc(A.filter(succ).length, A.length), pc(A.filter((r) => r.yds >= r.togo).length, A.length)]; }));
table(['score', 'plays', 'run'], by(plays, (r) => (r.sd == null ? null : r.sd <= -9 ? 'down 9+' : r.sd < 0 ? 'down 1-8' : r.sd === 0 ? 'level' : r.sd <= 8 ? 'up 1-8' : 'up 9+')).map(([k, A]) => [k, A.length, pc(A.filter((r) => r.kind === 'run').length, A.length)]));
P('  personnel, formation (top), the defence\'s personnel and front and cover (top):');
P('    ' + by(plays, (r) => r.pers).slice(0, 6).map(([k, A]) => `${k} ${pc(A.length, plays.length)}`).join(', '));
P('    ' + by(plays, (r) => r.form).slice(0, 8).map(([k, A]) => `${k} ${pc(A.length, plays.length)}`).join(', '));
P('    ' + by(plays, (r) => r.dpers).slice(0, 6).map(([k, A]) => `${k} ${pc(A.length, plays.length)}`).join(', '));
P('    ' + by(plays, (r) => r.front).slice(0, 8).map(([k, A]) => `${k} ${pc(A.length, plays.length)}`).join(', '));
P('    ' + by(plays, (r) => r.cover).slice(0, 8).map(([k, A]) => `${k} ${pc(A.length, plays.length)}`).join(', '));
P('    pass packages (pkg): ' + by(plays.filter((r) => r.kind !== 'run'), (r) => r.pkg).slice(0, 8).map(([k, A]) => `${k} ${pc(A.length, drops.length)}`).join(', '));
P('    run kinds: ' + by(runs, (r) => r.runType).slice(0, 12).map(([k, A]) => `${k} ${pc(A.length, runs.length)}`).join(', '));
P('    drops: ' + by(drops, (r) => (r.drop == null ? '?' : r.pa ? `pa ${r.drop}` : String(r.drop))).map(([k, A]) => `${k} ${pc(A.length, drops.length)}`).join(', '));
P('    concepts (top): ' + by(drops, (r) => r.concept).slice(0, 12).map(([k, A]) => `${k} ${pc(A.length, drops.length)}`).join(', '));
// ---------------- 2. drives
P('\n2. DRIVES');
const drv = by(plays, (r) => `${r.g}:${r.drive}`).map(([, A]) => A.sort((a, b) => a.t - b.t));
const endOf = (A) => { const l = A[A.length - 1]; return l.res === 'td' ? 'TD' : l.res === 'int' ? 'INT' : l.res === 'fum' ? 'fumble' : l.down === 4 && l.yds < l.togo ? 'downs or 4th-down kick' : 'punt, FG, half or other'; };
table(['ended', 'drives', 'share', 'plays', 'yards'], by(drv, endOf).map(([k, A]) => [k, A.length, pc(A.length, drv.length), f1(avg(A.map((x) => x.length))), f1(avg(A.map((x) => x.reduce((s, r) => s + r.yds, 0))))]));
P(`  drives a team a game ${f1(drv.length / TG)}; three plays or fewer ${pc(drv.filter((x) => x.length <= 3).length, drv.length)}; 10+ plays ${pc(drv.filter((x) => x.length >= 10).length, drv.length)}`);
// ---------------- 3. run game
P('\n3. THE RUN GAME');
table(['run kind', 'carries', 'ypc', 'median', 'loss', 'zero', '10+', 'success', 'first hit (yd)', 'after it'], by(runs, (r) => r.runType).map(([k, A]) => [k, A.length, f1(avg(A.map((r) => r.yds))), qs(A.map((r) => r.yds), [0.5]), pc(A.filter((r) => r.yds < 0).length, A.length), pc(A.filter((r) => r.yds === 0).length, A.length), pc(A.filter((r) => r.yds >= 10).length, A.length), pc(A.filter(succ).length, A.length), f1(avg(A.map((r) => r.hit?.ctD))), f1(avg(A.map((r) => (r.hit?.ctD != null ? r.yds - r.hit.ctD : null))))]));
table(['front', 'carries', 'ypc', 'loss', 'success'], by(runs, (r) => r.front).slice(0, 10).map(([k, A]) => [k, A.length, f1(avg(A.map((r) => r.yds))), pc(A.filter((r) => r.yds < 0).length, A.length), pc(A.filter(succ).length, A.length)]));
// carriers
const tgRuns = by(runs, (r) => `${r.g}:${r.ot}`);
const topShare = tgRuns.map(([, A]) => { const c = by(A, (r) => r.run.rid); return c[0][1].length / A.length; });
P(`  a team's carries a game ${f1(runs.length / TG)}; its top carrier's share in a game ${qs(topShare.map((x) => 100 * x))} % (q1/median/q3); games where one man had every carry ${pc(topShare.filter((x) => x === 1).length, topShare.length)}`);
table(['his nth carry in the game', 'carries', 'ypc', 'legs (wind)', 'success'], by(runs.filter((r) => r.run.pos === 'RB'), (r) => (r.run.nth <= 5 ? '1-5' : r.run.nth <= 10 ? '6-10' : r.run.nth <= 15 ? '11-15' : r.run.nth <= 20 ? '16-20' : r.run.nth <= 25 ? '21-25' : '26+')).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, A]) => [k, A.length, f1(avg(A.map((r) => r.yds))), f2(avg(A.map((r) => r.run.legs))), pc(A.filter(succ).length, A.length)]));
// ---------------- 4. pass game
P('\n4. THE PASS GAME');
P(`  dropbacks ${f1(drops.length / TG)} a team a game; thrown at a man ${pc(thrown.length, drops.length)}, thrown away ${pc(drops.filter((r) => r.thr?.away).length, drops.length)}, sacked ${pc(drops.filter((r) => r.kind === 'sack').length, drops.length)}, run/scrambled ${pc(drops.filter((r) => !r.thr && r.kind !== 'sack').length, drops.length)}`);
table(['drop', 'dropbacks', 'throw at (s)', 'first rusher win (s)', 'air yd', 'cmp', 'y/drop', 'sacked'], by(drops, (r) => (r.drop == null ? '?' : (r.pa ? 'pa ' : '') + r.drop)).map(([k, A]) => { const T = A.filter((r) => r.thr && !r.thr.away && r.thr.tgt); return [k, A.length, qs(A.map((r) => r.thr?.t)), qs(A.map((r) => r.rush?.first)), qs(T.map((r) => r.thr.air)), pc(T.filter((r) => r.thr.caught).length, T.length), f1(avg(A.map((r) => r.yds))), pc(A.filter((r) => r.kind === 'sack').length, A.length)]; }));
table(['target', 'share', 'air q1/med/q3', 'sep at throw', 'caught', 'yds a catch', 'not a read (-1)', 'first read', 'after a rusher won'], by(thrown, (r) => r.thr.tgt).map(([k, A]) => [k, pc(A.length, thrown.length), qs(A.map((r) => r.thr.air)), qs(A.map((r) => r.thr.sep), [0.5]), pc(A.filter((r) => r.thr.caught).length, A.length), f1(avg(A.filter((r) => r.thr.caught && r.res !== 'int').map((r) => r.yds))), pc(A.filter((r) => r.thr.read === -1).length, A.length), pc(A.filter((r) => r.thr.read === 0).length, A.length), pc(A.filter((r) => r.thr.afterWin).length, A.length)]));
P('  the throw against the others out on routes at that moment (was a man further down more open?):');
const deeperOpen = thrown.filter((r) => (r.thr.others || []).some((o) => o.down > (r.thr.air ?? 0) + 5 && o.sep > (r.thr.sep ?? 0) + 1 && o.sep >= 3));
P(`    throws with another man 5+ yards deeper and at least a yard more open (3+ yards from anyone): ${pc(deeperOpen.length, thrown.length)}; of the throws to a back: ${pc(deeperOpen.filter((r) => r.thr.tgt === 'RB').length, thrown.filter((r) => r.thr.tgt === 'RB').length)}`);
table(['separation at the throw', 'throws', 'caught', 'INT', 'yds a throw'], by(thrown, (r) => (r.thr.sep < 1 ? '<1' : r.thr.sep < 2 ? '1-2' : r.thr.sep < 3 ? '2-3' : r.thr.sep < 5 ? '3-5' : '5+')).sort(osort).map(([k, A]) => [k, A.length, pc(A.filter((r) => r.thr.caught).length, A.length), pc(A.filter((r) => r.res === 'int').length, A.length), f1(avg(A.map((r) => r.yds)))]));
table(['throw time', 'throws', 'air med', 'to a back', 'caught'], by(thrown, (r) => (r.thr.t < 1.2 ? '<1.2' : r.thr.t < 1.8 ? '1.2-1.8' : r.thr.t < 2.4 ? '1.8-2.4' : r.thr.t < 3 ? '2.4-3.0' : '3.0+')).sort(osort).map(([k, A]) => [k, A.length, qs(A.map((r) => r.thr.air), [0.5]), pc(A.filter((r) => r.thr.tgt === 'RB').length, A.length), pc(A.filter((r) => r.thr.caught).length, A.length)]));
table(['rusher wins before the throw', 'throws', 'throw at', 'air med', 'to a back', 'not a read'], by(thrown, (r) => (r.thr.winsBefore >= 3 ? '3+' : String(r.thr.winsBefore))).sort(osort).map(([k, A]) => [k, A.length, qs(A.map((r) => r.thr.t), [0.5]), qs(A.map((r) => r.thr.air), [0.5]), pc(A.filter((r) => r.thr.tgt === 'RB').length, A.length), pc(A.filter((r) => r.thr.read === -1).length, A.length)]));
// ---------------- 5. rush and protection
P('\n5. THE RUSH AND THE PROTECTION');
const rb = drops.filter((r) => r.rush);
P(`  rushers ${qs(rb.map((r) => r.rush.rushers))} a dropback; passrush rolls ${f1(avg(rb.map((r) => r.rush.rolls)))}; rusher wins ${f1(avg(rb.map((r) => r.rush.wins)))}; a rusher win at all ${pc(rb.filter((r) => r.rush.wins > 0).length, rb.length)}; first at ${qs(rb.map((r) => r.rush.first))} s`);
P(`  the pocket at the throw (PC-5): the passer ${qs(thrown.map((r) => r.thr.qbD))} yards deep; the deepest rusher ${qs(thrown.map((r) => r.thr.push))} yards behind the line; the nearest man to the passer ${qs(thrown.map((r) => r.thr.near))} yards`);
table(['rushers', 'dropbacks', 'first win (s)', 'sacked', 'throw at'], by(rb, (r) => r.rush.rushers).sort((a, b) => a[0] - b[0]).map(([k, A]) => [k, A.length, qs(A.map((r) => r.rush.first), [0.5]), pc(A.filter((r) => r.kind === 'sack').length, A.length), qs(A.map((r) => r.thr?.t), [0.5])]));
const mlines = (kind, n = 10) => Object.keys(C).filter((k) => k.startsWith(`M|${kind}|`) && k.endsWith('|n')).sort((a, b) => C[b] - C[a]).slice(0, n).map((k) => { const base = k.slice(0, -2), m = C[k]; return [base.split('|')[2], m, pc(C[`${base}|win`] || 0, m), pc(C[`${base}|hold`] || 0, m), pc(C[`${base}|nil`] || 0, m), pc(C[`${base}|rev`] || 0, m)]; });
table(['passrush (rusher v blocker)', 'rolls', 'rusher', 'hold', 'nil', 'blocker'], mlines('passrush', 10));
// ---------------- 6. routes and cover
P('\n6. THE ROUTES AND THE COVER');
table(['route (receiver v cover)', 'rolls', 'receiver', 'hold', 'nil', 'cover'], mlines('route', 12));
table(['nearest defender to the target', 'throws', 'share', 'caught'], by(thrown, (r) => `${r.thr.tgt} by ${r.thr.cov}`).slice(0, 12).map(([k, A]) => [k, A.length, pc(A.length, thrown.length), pc(A.filter((r) => r.thr.caught).length, A.length)]));
// ---------------- 7. tackles
P('\n7. THE TACKLES');
const tkd = plays.filter((r) => r.hit?.tk), field = {}; for (const r of plays) for (const p of r.dl || []) field[p] = (field[p] || 0) + 1; const fTot = Object.values(field).reduce((s, x) => s + x, 0);
table(['tackler', 'on runs', 'on passes', 'share of the field', 'first hit on runs', 'yds at the stop (runs)', 'sure'], by(tkd, (r) => r.hit.tk).map(([k, A]) => { const R = A.filter((r) => r.kind === 'run'), Pp = A.filter((r) => r.kind !== 'run'); return [k, pc(R.length, tkd.filter((r) => r.kind === 'run').length), pc(Pp.length, tkd.filter((r) => r.kind !== 'run').length), pc(field[k] || 0, fTot), pc(runs.filter((r) => r.hit?.by === k).length, runs.length), f1(avg(R.map((r) => r.yds))), pc(A.filter((r) => r.hit.sure).length, A.length)]; }));
const perMan = by(tkd, (r) => `${r.g}:${r.hit.tkRid}`).map(([k, A]) => ({ k, n: A.length, pos: A[0].hit.tk }));
table(['tackles a game by one man', 'man-games', 'median', '90th', 'most'], by(perMan, (x) => x.pos).map(([k, A]) => [k, A.length, qs(A.map((x) => x.n), [0.5]), qs(A.map((x) => x.n), [0.9]), Math.max(...A.map((x) => x.n))]));
P(`  a team's tackles a game ${f1(tkd.length / TG)}; OLB tackles on throws to a back ${pc(thrown.filter((r) => r.thr.tgt === 'RB' && r.hit?.tk === 'OLB').length, thrown.filter((r) => r.thr.tgt === 'RB' && r.hit?.tk).length)} of those tackles`);
// ---------------- 8. who played
P('\n8. WHO PLAYED, AND HOW MUCH');
const use = new Map(meta.use), byPos = {};
for (const [k, n] of use) { const [ti, ri] = k.split(':').map(Number), tm = GRID[ti % GRID.length], R = [...tm.squad, ...tm.bench], p = R[ri]; (byPos[p?.pos ?? 'signed'] ??= []).push({ k, n, bench: ri >= tm.squad.length }); }
const tplays = plays.length / TG; // (a side's snaps a game, both ways)
table(['position', 'men used', 'a starter\'s snaps a game', 'bench men\'s snaps a team-game'], Object.entries(byPos).sort().map(([pos, A]) => [pos, A.length, f1(avg(A.filter((x) => !x.bench).map((x) => x.n / (TG / GRID.length)))), f1(A.filter((x) => x.bench).reduce((s, x) => s + x.n, 0) / TG)]));
P('\n8b. BALANCE: WHO PLAYED AND WHAT THEY DID WITH IT (PU-5)');
const tierOf = (rid) => { const [ti, ri] = rid.split(':').map(Number), tm = GRID[ti % GRID.length], R = [...tm.squad, ...tm.bench]; return R[ri] ? R[ri].tier ?? 'untiered' : 'signed in season'; }; // (PI-3 a man past the season's first 53 was signed off the street)
table(['carries by tier', 'carries', 'share', 'ypc', 'success', 'loss'], by(runs.filter((r) => r.run.pos === 'RB'), (r) => tierOf(r.run.rid)).map(([k, A]) => [k, A.length, pc(A.length, runs.filter((r) => r.run.pos === 'RB').length), f1(avg(A.map((r) => r.yds))), pc(A.filter(succ).length, A.length), pc(A.filter((r) => r.yds < 0).length, A.length)]));
table(['targets by tier', 'targets', 'share', 'caught', 'yds a target'], by(thrown, (r) => tierOf(r.thr.rid)).map(([k, A]) => [k, A.length, pc(A.length, thrown.length), pc(A.filter((r) => r.thr.caught).length, A.length), f1(avg(A.map((r) => r.yds)))]));
// PU-5 the specialist against the man he replaced, in the same plays: a team's runs of one kind carried by its own
// starting back (its 24's back) and by anyone else; its throws on one route to its 24's men and to the others. Each
// cell where both had the ball; the starter's figure weighted by the other man's share
{ const base = (rid) => { const [ti, ri] = rid.split(':').map(Number), tm = GRID[ti % GRID.length]; return ri < tm.squad.length; };
  const cmp = (A, cell, who, val) => { const C = by(A, cell); let n = 0, sv = 0, ov = 0, sn = 0; for (const [, X] of C) { const S2 = X.filter((x) => base(who(x))), O2 = X.filter((x) => !base(who(x))); if (!S2.length || !O2.length) continue; n += O2.length; sn += S2.length; sv += avg(S2.map(val)) * O2.length; ov += avg(O2.map(val)) * O2.length; } return { n, sn, s: n ? sv / n : null, o: n ? ov / n : null }; };
  const R2 = runs.filter((r) => r.run.pos === 'RB'), ry = cmp(R2, (r) => `${r.run.rid.split(':')[0]}|${r.runType}`, (r) => r.run.rid, (r) => r.yds), rs = cmp(R2, (r) => `${r.run.rid.split(':')[0]}|${r.runType}`, (r) => r.run.rid, (r) => (succ(r) ? 1 : 0));
  const T2 = thrown.filter((r) => r.thr.route), ty = cmp(T2, (r) => `${r.thr.rid.split(':')[0]}|${r.thr.route}`, (r) => r.thr.rid, (r) => r.yds), tc = cmp(T2, (r) => `${r.thr.rid.split(':')[0]}|${r.thr.route}`, (r) => r.thr.rid, (r) => (r.thr.caught ? 1 : 0));
  table(['in the same plays (team, run kind / route)', 'the other men', 'the starters', 'other: ypc or yds', 'starter', 'other: success or caught', 'starter'], [
    ['carries (backs)', ry.n, ry.sn, f1(ry.o), f1(ry.s), pc(Math.round(rs.o * rs.n), rs.n), pc(Math.round(rs.s * rs.n), rs.n)],
    ['targets (by route)', ty.n, ty.sn, f1(ty.o), f1(ty.s), pc(Math.round(tc.o * tc.n), tc.n), pc(Math.round(tc.s * tc.n), tc.n)]]); }
// ---------------- 9. the matchup rolls
P('\n9. THE MATCHUP ROLLS (engager first: win his, rev the counter)');
const kinds = Object.keys(C).filter((k) => /^K\|[^|]+\|n$/.test(k)).sort((a, b) => C[b] - C[a]).map((k) => k.split('|')[1]);
table(['kind', 'rolls', 'win', 'hold', 'nil', 'rev', 'same trait picked', 'same → win', 'opposite', 'opposite → rev', 'men with the same best trait: win/rev', 'different best: win/rev'], kinds.slice(0, 16).map((kd) => { const n = C[`K|${kd}|n`], R = (r, x) => C[`R|${kd}|${r}|${x}`] || 0, B = (b, x) => C[`B|${kd}|${b}|${x}`] || 0; return [kd, n, pc(C[`K|${kd}|win`] || 0, n), pc(C[`K|${kd}|hold`] || 0, n), pc(C[`K|${kd}|nil`] || 0, n), pc(C[`K|${kd}|rev`] || 0, n), pc(R('same', 'n'), n), pc(R('same', 'win'), R('same', 'n')), pc(R('opp', 'n'), n), pc(R('opp', 'rev'), R('opp', 'n')), `${pc(B('same best trait', 'win'), B('same best trait', 'n'))} / ${pc(B('same best trait', 'rev'), B('same best trait', 'n'))}`, `${pc(B('different best trait', 'win'), B('different best trait', 'n'))} / ${pc(B('different best trait', 'rev'), B('different best trait', 'n'))}`]; }));
P('  the picks (engager>engaged), the commonest, for the biggest kinds:');
for (const kd of kinds.slice(0, 6)) { const ks = Object.keys(C).filter((k) => k.startsWith(`P|${kd}|`)).sort((a, b) => C[b] - C[a]); const n = ks.reduce((s, k) => s + C[k], 0); P(`    ${kd.padEnd(12)} ${ks.slice(0, 6).map((k) => `${k.split('|')[2]} ${pc(C[k], n)}`).join(', ')}`); }
console.log(out.join('\n'));
