// Grid Iron: ground given back by a man with the ball when nobody has him (designed runs after the handoff, catches after the catch), 24 real games.
//   node tools/grid-ground.mjs
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), PB = await import('../js/content/gridplaybook.js');
const at = (T, i, k) => [T[i][2 * k], T[i][2 * k + 1]]; let runs = 0; const back = [], byType = {};
for (let g = 0; g < 24; g++) { const a = g % 12, b = (a + 1 + g * 7) % 12, p = R.gridPrice(GRID[a].name, GRID[b].name);
  for (const e of GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]).ev) { if (e.act !== 'snap' || !e.tracks || e.runner == null || e.runner < 0 || e.runner > 10) continue; const kd = e.kind === 'run' ? 'run' : e.kind === 'pass' ? 'catch' : e.kind; if (kd === 'catch' && !e.res?.startsWith?.('c') && !(e.yds > -50)) continue; runs++; const T = e.tracks, c = e.runner, n = T[c].length / 2, ty = kd === 'run' ? 'run ' + (PB.playOf(e.pid)?.design?.run?.type || '?') : kd;
    // after the first tenth he was moving forward: the most ground he then gave back while not in anybody's grip
    let best = -99, lost = 0, from = null, kAt = null; let k0 = 1; if (kd === 'catch') { if (!e.caught || !e.thr?.to) continue; k0 = null; for (let k = Math.ceil(e.thr.t * 10); k < n; k++) { const q = at(T, c, k); if (Math.hypot(q[0] - e.thr.to[0], q[1] - e.thr.to[1]) < 1.5) { k0 = k; break; } } if (k0 == null) continue; } for (let k = k0; k < n; k++) { const q = at(T, c, k); if ((e.links[c]?.[k] ?? 0) > 0) break; if (q[0] > best) best = q[0]; if (best - q[0] > lost && k > k0 + (kd === 'run' ? 5 : 2)) { lost = best - q[0]; kAt = k; } }
    (byType[ty] ||= { n: 0, b1: 0, b2: 0 }).n++; if (lost >= 1) byType[ty].b1++; if (lost >= 2) { byType[ty].b2++; back.push({ ty, lost: lost.toFixed(1), at: kAt / 10, yds: e.yds, ctD: e.ctD }); } } }
console.log(`designed runs ${runs}; gave back 1+ yards not in a tackle: ${Object.values(byType).reduce((s, x) => s + x.b1, 0)}, 2+ yards: ${back.length}`);
for (const [k, v] of Object.entries(byType)) console.log(`  ${k.padEnd(8)} n ${String(v.n).padStart(4)}  gave back 1+ ${Math.round(100 * v.b1 / v.n)}%  2+ ${Math.round(100 * v.b2 / v.n)}%`);
console.log(back.slice(0, 12).map((x) => JSON.stringify(x)).join('\n'));
