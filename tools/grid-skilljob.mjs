// P0 (docs/GRIDIRON-LEVERAGE-PROPOSAL.md) the skill-to-job bench: does a better man at a place do his job better?
// One team's starters at a place made better and then worse, the same games both ways (same seeds, same opponents, the
// staffs reset each game), and that place's own job stats compared, with the standard error of the difference (a
// bootstrap over the games, paired). Two ways to make a man better:
//   swap         the league's best men at the place by rating (valueOf), against its worst
//   <skill>      the team's own men with that one skill's PAST up 15%, against down 15% (the rest of him as he is)
// Nothing here is a target: it says whether a change to the game reaches a place's job, before and after.
//
//   node tools/grid-skilljob.mjs <places, comma-separated> [swap | skill] [games=40] [--json out.json]
import { writeFileSync } from 'node:fs';
const R = new URL('../js', import.meta.url).pathname;
const GI = await import(`${R}/sport/gridiron.js`), { GRID } = await import(`${R}/content/gridteams.js`);
const { valueOf } = await import(`${R}/sport/gridyear.js`), { resetStaff } = await import(`${R}/sport/gridstaff.js`);
const args = process.argv.slice(2), jsonAt = args.indexOf('--json'), OUT = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
const [placesArg, mode = 'swap', N0] = args, N = +(N0 || 40), places = placesArg.split(',');
const OL = ['LT', 'LG', 'C', 'RG', 'RT'], match = (place) => (p) => (place === 'OL' ? OL.includes(p.pos) : p.pos === place);
const sum = (L, k) => L.reduce((a, x) => a + (x?.[k] || 0), 0), drops = (L) => sum(L, 'att') + sum(L, 'sckd');
// a place's job: [label, numerator, denominator] from its men's lines (mine) and the two sides' (P his team's, Q theirs)
const JOB = {
  QB: (m, P, Q) => [['completion %', sum(m, 'cmp'), sum(m, 'att')], ['yards an attempt', sum(m, 'pyd'), sum(m, 'att')], ['air yards an attempt', sum(m, 'ay'), sum(m, 'att')], ['interceptions an attempt', sum(m, 'int'), sum(m, 'att')], ['sacks a dropback', sum(m, 'sckd'), drops(m)], ['EPA a play', sum(m, 'qbEpa'), sum(m, 'qbN')]],
  RB: (m) => [['yards a carry', sum(m, 'ryd'), sum(m, 'car')], ['broken tackles a carry', sum(m, 'bt'), sum(m, 'car')], ['yards after contact a carry', sum(m, 'yco'), sum(m, 'car')], ['EPA a play', sum(m, 'epa'), sum(m, 'epaN')]],
  WR: (m) => [['catch rate', sum(m, 'rec'), sum(m, 'tgt')], ['yards a target', sum(m, 'cyd'), sum(m, 'tgt')], ['yards after the catch', sum(m, 'yac'), sum(m, 'rec')], ['targets a game', sum(m, 'tgt'), 1]],
  TE: (m) => [['catch rate', sum(m, 'rec'), sum(m, 'tgt')], ['yards a target', sum(m, 'cyd'), sum(m, 'tgt')], ['block steps won', sum(m, 'bw'), sum(m, 'bst')], ['block steps lost', sum(m, 'bl'), sum(m, 'bst')]],
  OL: (m, P, Q) => [['block steps won', sum(m, 'bw'), sum(m, 'bst')], ['block steps lost', sum(m, 'bl'), sum(m, 'bst')], ['pressures allowed a dropback', sum(Q, 'prs'), drops(P)], ['sacks allowed a dropback', sum(P, 'sckd'), drops(P)], ['team yards a carry', sum(P, 'ryd'), sum(P, 'car')]],
  DL: (m, P, Q) => [['pressures a dropback', sum(m, 'prs'), drops(Q)], ['sacks a dropback', sum(m, 'sk'), drops(Q)], ['run stops a game', sum(m, 'stop'), 1], ['tackles for loss a game', sum(m, 'tfl'), 1], ['their yards a carry', sum(Q, 'ryd'), sum(Q, 'car')]],
  LB: (m, P, Q) => [['run stops a game', sum(m, 'stop'), 1], ['completion % allowed', sum(m, 'cmpA'), sum(m, 'tgtA')], ['yards a target allowed', sum(m, 'ydsA'), sum(m, 'tgtA')], ['pressures a game', sum(m, 'prs'), 1], ['their yards a carry', sum(Q, 'ryd'), sum(Q, 'car')]],
  DB: (m, P, Q) => [['targets against a game', sum(m, 'tgtA'), 1], ['completion % allowed', sum(m, 'cmpA'), sum(m, 'tgtA')], ['yards a target allowed', sum(m, 'ydsA'), sum(m, 'tgtA')], ['passes defensed a game', sum(m, 'pd'), 1], ['their yards an attempt', sum(Q, 'pyd'), sum(Q, 'att')]],
  K: (m) => [['field goal %', sum(m, 'fgm'), sum(m, 'fga')], ['field goal tries a game', sum(m, 'fga'), 1]],
  P: (m) => [['gross a punt', sum(m, 'pgy'), sum(m, 'pun')], ['net a punt', sum(m, 'pny'), sum(m, 'pun')], ['inside the 20 a punt', sum(m, 'in20'), sum(m, 'pun')]],
};
const jobOf = (place) => JOB[place] || { DE: JOB.DL, DT: JOB.DL, NT: JOB.DL, OLB: JOB.LB, MLB: JOB.LB, CB: JOB.DB, FS: JOB.DB, SS: JOB.DB }[place];
const scaled = (p, skill, f) => ({ ...p, sk: { ...p.sk, [skill]: Object.fromEntries(Object.entries(p.sk[skill] || {}).map(([k, v]) => [k, Math.min(0.99, v * f)])) } });
// (a bootstrap over the games: the difference of the ratios of sums, resampled by game)
let seed = 12345; const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const ratio = (rows, i) => { const a = rows.reduce((s, r) => s + r[i][0], 0), b = rows.reduce((s, r) => s + r[i][1], 0); return b ? a / b : NaN; };
const out = {};
for (const place of places) {
  const all = GRID.flatMap((t) => t.squad.filter(match(place))).map((p) => [p, valueOf(p)]).sort((a, b) => b[1] - a[1]);
  if (!all.length) { console.log(`${place}: no team starts one`); continue; }
  const hi = [], lo = [];
  for (let i = 0; i < N; i++) {
    const t = i % 24, opp = (t + 5 + Math.floor(i / 24) * 7) % 24, tm = GRID[t], slots = tm.squad.map((p, j) => [p, j]).filter(([p]) => match(place)(p)).map(([, j]) => j);
    const keep = slots.map((j) => tm.squad[j]), n = slots.length;
    for (const [rows, men] of mode === 'swap' ? [[hi, all.slice(0, n).map((x) => x[0])], [lo, all.slice(-n).map((x) => x[0])]] : [[hi, keep.map((p) => scaled(p, mode, 1.15))], [lo, keep.map((p) => scaled(p, mode, 0.85))]]) {
      slots.forEach((j, q) => { tm.squad[j] = { ...men[q], pos: keep[q].pos }; }); resetStaff();
      const m = GI.simulate(9100 + (+process.env.GSJ_SEED || 0) + i * 17, [0, 0], [t, opp], true); slots.forEach((j, q) => { tm.squad[j] = keep[q]; });
      const P = m.players[0], Q = m.players[1], J = jobOf(place)(slots.map((j) => P[j]), P, Q);
      rows.push([...J.map(([, a, b]) => [a, b]), [m.score[0] - m.score[1], 1]]);
    }
  }
  const labels = [...jobOf(place)([], [], []).map((x) => x[0]), 'margin a game'], res = {};
  console.log(`${place} (${mode === 'swap' ? `best ${all[0][1].toFixed(2)} against worst ${all.at(-1)[1].toFixed(2)}` : `${mode} +15% against −15%`}, ${N} games each)`);
  labels.forEach((lab, i) => {
    const d = ratio(hi, i) - ratio(lo, i), boots = [];
    for (let b = 0; b < 300; b++) { const ix = Array.from({ length: N }, () => Math.floor(rand() * N)); boots.push(ratio(ix.map((k) => hi[k]), i) - ratio(ix.map((k) => lo[k]), i)); }
    const mu = boots.reduce((s, x) => s + x, 0) / boots.length, se = Math.sqrt(boots.reduce((s, x) => s + (x - mu) ** 2, 0) / (boots.length - 1));
    res[lab] = { better: ratio(hi, i), worse: ratio(lo, i), diff: d, se };
    console.log(`   ${lab.padEnd(30)} ${ratio(hi, i).toFixed(3).padStart(8)} vs ${ratio(lo, i).toFixed(3).padStart(8)}   ${(d >= 0 ? '+' : '') + d.toFixed(3)} ± ${se.toFixed(3)}${Math.abs(d) > 2 * se ? '  *' : ''}`);
  });
  out[place] = res;
}
if (OUT) writeFileSync(OUT, JSON.stringify({ mode, N, out }, null, 1));
