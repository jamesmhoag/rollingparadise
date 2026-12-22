// A place's real leverage on winning (22 December): one team's starters at a place swapped for the league's best men
// there by valueOf, then its worst, the same games played both ways (same seeds, same opponents, the staffs reset each
// game). → the mean change in a game's point margin (± its standard error) and in wins. What the off-season's read
// should find, measured directly instead of read from who was credited.
//
//   node tools/grid-leverage.mjs QB,CB,OL [pairs=60]


const R = new URL('../js', import.meta.url).pathname;
const GI = await import(`${R}/sport/gridiron.js`), { GRID } = await import(`${R}/content/gridteams.js`);
const { valueOf } = await import(`${R}/sport/gridyear.js`), { resetStaff } = await import(`${R}/sport/gridstaff.js`);
const places = process.argv[2].split(','), N = +(process.argv[3] || 36);
const OL = ['LT', 'LG', 'C', 'RG', 'RT'], match = (place) => (p) => (place === 'OL' ? OL.includes(p.pos) : p.pos === place);
for (const place of places) {
  const all0 = GRID.flatMap((t) => t.squad.filter(match(place))).map((p) => [p, valueOf(p)]).sort((a, b) => b[1] - a[1]), all = all0; if (!all.length) { console.log(`${place.padEnd(4)} no team starts one`); continue; }
  const res = [];
  for (let i = 0; i < N; i++) {
    const t = i % 24, opp = (t + 5 + Math.floor(i / 24) * 7) % 24, tm = GRID[t], slots = tm.squad.map((p, j) => [p, j]).filter(([p]) => match(place)(p)).map(([, j]) => j);
    const keep = slots.map((j) => tm.squad[j]), n = slots.length, seed = 7700 + i * 13;
    const play = (men) => { slots.forEach((j, q) => { tm.squad[j] = { ...men[q][0], pos: keep[q].pos }; }); resetStaff(); const m = GI.simulate(seed, [0, 0], [t, opp], true); slots.forEach((j, q) => { tm.squad[j] = keep[q]; }); return [m.score[0] - m.score[1], m.winner === 0 ? 1 : m.winner === 1 ? 0 : 0.5]; };
    const hi = play(all.slice(0, n)), lo = play(all.slice(-n));
    res.push([hi[0] - lo[0], hi[1] - lo[1]]);
  }
  const m = (k) => res.reduce((s, r) => s + r[k], 0) / N, se = Math.sqrt(res.reduce((s, r) => s + (r[0] - m(0)) ** 2, 0) / (N - 1) / N);
  console.log(`${place.padEnd(4)} best ${all[0][1].toFixed(3)} worst ${all.at(-1)[1].toFixed(3)} (n ${all.length}) | margin +${m(0).toFixed(2)} ± ${se.toFixed(2)} | wins +${m(1).toFixed(3)}`);
}
