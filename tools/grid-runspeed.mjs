// Grid Iron ball carrier speed past the line against the nearest free defender in front of him, and how much he turns each
// tenth (24 real games).   node tools/grid-runspeed.mjs
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js');
const at = (T, i, k) => [T[i][2 * k], T[i][2 * k + 1]], bins = {}, mk = {};
for (let g = 0; g < 24; g++) { const a = g % 12, b = (a + 1 + g * 7) % 12, p = R.gridPrice(GRID[a].name, GRID[b].name);
  for (const e of GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]).ev) { const kind = e.kind === 'run' && e.runner <= 10 ? 'designed runs' : e.kind === 'pass' ? 'after the catch' : e.kind; if (e.act !== 'snap' || !['run', 'pass', 'scramble'].includes(e.kind) || !e.tracks || e.runner == null || e.runner < 0) continue; const T = e.tracks, c = e.runner, n = T[c].length / 2, Lk = e.links;
    for (const m of e.moves || []) if (['approach', 'cut'].includes(m.kind) && m.of === c) { const k2 = m.kind + (m.res ? ':' + m.res : ''); mk[k2] = (mk[k2] || 0) + 1; }
    for (let k = 2; k < n - 1; k++) { const q = at(T, c, k), q0 = at(T, c, k - 1); if (q[0] < 0.5) continue; if ((Lk[c]?.[k] ?? 0) > 0) break; const v = Math.hypot(q[0] - q0[0], q[1] - q0[1]) * 10; const vd = (q[0] - q0[0]) * 10, vw = (q[1] - q0[1]) * 10;
      let best = 99; for (let i = 11; i < 22; i++) { if ((Lk[i]?.[k] ?? 0) > 0) continue; const x = at(T, i, k), dd = x[0] - q[0], dw = x[1] - q[1], l = Math.hypot(dd, dw); if (dd < -1) continue; if (l < best) best = l; }
      const q2 = at(T, c, k - 2), h1 = Math.atan2(q0[1] - q2[1], q0[0] - q2[0]), h2 = Math.atan2(q[1] - q0[1], q[0] - q0[0]); let dh = Math.abs(h2 - h1); if (dh > Math.PI) dh = 2 * Math.PI - dh; (bins[kind + 'h' + (best < 2 ? '0-2' : best < 4 ? '2-4' : best < 6 ? '4-6' : best < 10 ? '6-10' : '10+')] ||= []).push(dh * 180 / Math.PI);
      const bn = best < 2 ? '0-2' : best < 4 ? '2-4' : best < 6 ? '4-6' : best < 10 ? '6-10' : '10+'; (bins[kind + bn] ||= []).push(v); } } }
const mean = (A) => (A.reduce((s, x) => s + x, 0) / A.length).toFixed(2);
for (const kind of ['designed runs', 'after the catch', 'scramble']) { console.log(kind); for (const k of ['10+', '6-10', '4-6', '2-4', '0-2']) { const B = bins[kind + k] || [], H = bins[kind + 'h' + k] || []; if (!B.length) continue; console.log(`  nearest free defender in front ${k.padEnd(5)} yd: speed ${mean(B)} yd/s, heading change a tenth ${mean(H)} deg, tenths turning 20+ deg ${Math.round(100 * H.filter((x) => x > 20).length / H.length)}% (n ${B.length})`); } }
console.log(JSON.stringify(mk));
