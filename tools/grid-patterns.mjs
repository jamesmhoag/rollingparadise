// Grid Iron: where the season's patterns come from, read from the matchups themselves (every roll of every snap kept,
// SNAPLOG). Who the ball goes to and why (the passer's reads, the route rolls, open or not, how deep), who carries it and
// whether a back ever comes off, who makes the tackles and from where, and the rush (passrush rolls, time to throw,
// pressure to sack). Each by the man's position (the roster's, through the snap's lineup).
//   node tools/grid-patterns.mjs [games = 24]
globalThis.SNAPLOG = true; globalThis.RUNPLAN = true;
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js');
const N = +(process.argv[2] || 24);
const C = {}, inc = (k, n = 1) => (C[k] = (C[k] || 0) + n), L = {}, push = (k, v) => (L[k] ??= []).push(v);
const roster = (ti) => [...GRID[ti % GRID.length].squad, ...GRID[ti % GRID.length].bench];
const carries = new Map(); let teamGames = 0;
for (let g = 0; g < N; g++) {
  const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  const teams = [a, b]; teamGames += 2;
  for (const e of m.ev) {
    if (e.act !== 'snap' || e.try || e.res === 'pen' || !e.lu || !e.rolls) continue;
    const ot = teams[e.off], dt = teams[1 - e.off], RO = roster(ot), RD = roster(dt);
    const pos = (i) => (i <= 10 ? RO[e.lu[e.off][i]]?.pos : RD[e.lu[1 - e.off][i]]?.pos) ?? '?', rid = (i) => (i <= 10 ? `${ot}:${e.lu[e.off][i]}` : `${dt}:${e.lu[1 - e.off][i]}`);
    const rolls = e.rolls.filter((x) => !Array.isArray(x));
    // matchups by position, every roll
    for (const x of rolls) { const pa = x.a.map(pos).join('+'), pb = x.b.map(pos).join('+'); inc(`M|${x.kind}|${pa} v ${pb}|${x.res}`); inc(`M|${x.kind}|${pa} v ${pb}|n`); inc(`K|${x.kind}|${x.res}`); inc(`K|${x.kind}|n`); if (x.m && x.c) { const rel = x.m === x.c ? 'same' : { pow: 'agi', agi: 'pow', spd: 'tec', tec: 'spd' }[x.m] === x.c ? 'opposite' : 'other'; inc(`R|${x.kind}|${rel}|n`); inc(`R|${x.kind}|${rel}|${x.res}`); } }
    const isPass = e.kind === 'pass' || e.kind === 'sack' || (e.thr && e.kind !== 'run');
    if (e.kind === 'run' && e.runner <= 10) { const k = `${ot}`; const mp = carries.get(k) || new Map(); mp.set(rid(e.runner), (mp.get(rid(e.runner)) || 0) + 1); carries.set(k, mp); inc(`carry|${pos(e.runner)}`); }
    if (isPass) {
      inc('drop'); const pr = rolls.filter((x) => x.kind === 'passrush'); inc('passrush rolls', pr.length);
      const firstWin = pr.find((x) => x.res === 'win'); /* (a passrush roll is the rusher's: a = the rusher, win = his) */
      if (firstWin) { inc('drop with a rusher win'); push('rusher win t', firstWin.t); }
      if (e.kind === 'sack') { inc('sack'); push('sack t', e.tt ?? e.t); }
      if (e.thr) { const th = e.thr; push('throw t', th.t); push(firstWin && firstWin.t < th.t ? 'throw t, a rusher won first' : 'throw t, no rusher win first', th.t); inc(firstWin && firstWin.t < th.t ? 'thr after a rusher win' : 'thr before any rusher win');
        if (th.tgt >= 0) { const tp = pos(th.tgt); inc(`tgt|${tp}`); inc(`tgt read|${tp}|${th.read}`); inc(`tgt open|${tp}|${th.open ? 'open' : 'covered'}`); inc(`tgt res|${tp}|${th.res}`);
          push(`air|${tp}`, th.to[0]); { const k = Math.round(th.t * 10), T = e.tracks, at = (i) => { const j = Math.min(k, T[i].length / 2 - 1); return [T[i][2 * j], T[i][2 * j + 1]]; }, r0 = at(th.tgt); let sep = 99; for (let j = 11; j < 22; j++) { const d0 = at(j); sep = Math.min(sep, Math.hypot(d0[0] - r0[0], d0[1] - r0[1])); } push(`sep|${tp}`, sep); } if (e.res !== 'int' && e.caught) { push(`yds|${tp}`, e.yds ?? 0); inc(`catch|${tp}`); }
          if (firstWin && firstWin.t < th.t) inc(`tgt under pressure|${tp}`); }
        else inc('throw away'); }
      // routes: every man running one, did he win, and did the ball go to him
      const rt = rolls.filter((x) => x.kind === 'route'); const tg = e.thr?.tgt;
      for (const x of rt) { const rp = pos(x.a[0]); inc(`route|${rp}|${x.res}`); inc(`route|${rp}|n`); if (tg === x.a[0]) inc(`route thrown|${rp}|${x.res}`); }
      // the passer's reads: who he looked at, in order
      const rd = rolls.filter((x) => x.kind === 'read'); for (const x of rd) inc(`qbread|${x.res}`);
    }
    // tackles: who made the stop, from where he lined up, on what
    const tk = (e.moves || []).find((x) => x.kind === 'tackle');
    if (tk && tk.by >= 11) { const tp = pos(tk.by); inc(`tackle|${isPass ? 'pass' : 'run'}|${tp}`); inc(`tackle|${isPass ? 'pass' : 'run'}|n`); push(`tackle yds|${tp}`, e.yds ?? 0); }
    if (e.ctBy >= 11) inc(`firsthit|${isPass ? 'pass' : 'run'}|${pos(e.ctBy)}`);
    for (const x of rolls.filter((y) => /tackle/.test(y.kind))) { const tp = x.a.map(pos)[0]; inc(`tkroll|${tp}|${x.res}`); inc(`tkroll|${tp}|n`); }
    // the defence on the field
    for (let i = 11; i < 22; i++) inc(`onfield|${pos(i)}`);
  }
}
const pc = (a, b) => (b ? `${((100 * a) / b).toFixed(0)}%` : '-'), q = (v) => { if (!v?.length) return '-'; v = v.slice().sort((a, b) => a - b); return [0.25, 0.5, 0.75].map((f) => v[Math.floor(f * (v.length - 1))].toFixed(1)).join(' / '); };
const avg = (v) => (v?.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1) : '-');
const keys = (pre) => Object.keys(C).filter((k) => k.startsWith(pre));
const out = []; const P = (s = '') => out.push(s);
P(`GRID IRON PATTERNS — ${N} games (${teamGames} team-games), every roll of every snap`);
P('\n1. WHO CARRIES IT');
let one = 0, tot = 0, many = []; for (const mp of carries.values()) { const v = [...mp.values()].sort((a, b) => b - a); one += v[0]; tot += v.reduce((s, x) => s + x, 0); many.push(v.length); }
P(`  designed carries by position: ${keys('carry|').map((k) => `${k.split('|')[1]} ${C[k]}`).join(', ')}`);
P(`  a team's top ball carrier has ${pc(one, tot)} of its carries; men carrying for a team over the games: ${avg(many)}`);
P('\n2. WHO THE BALL GOES TO');
const tpos = keys('tgt|').map((k) => k.split('|')[1]); const ttot = tpos.reduce((s, x) => s + C[`tgt|${x}`], 0);
P(`  dropbacks ${C.drop}, thrown at a man ${ttot}, thrown away ${C['throw away'] || 0}, sacks ${C.sack || 0}`);
P(`  ${'target'.padEnd(6)} ${'share'.padStart(6)} ${'nearest D at the throw, yd'.padStart(27)} ${'caught'.padStart(7)} ${'air yd q1/med/q3 (from the line)'.padStart(34)} ${'yds a catch'.padStart(12)} ${'under pressure'.padStart(15)}`);
for (const tp of tpos.sort((x, y) => C[`tgt|${y}`] - C[`tgt|${x}`])) { const n = C[`tgt|${tp}`]; P(`  ${tp.padEnd(6)} ${pc(n, ttot).padStart(6)} ${q(L[`sep|${tp}`]).padStart(27)} ${pc(C[`catch|${tp}`] || 0, n).padStart(7)} ${q(L[`air|${tp}`]).padStart(34)} ${avg(L[`yds|${tp}`]).padStart(12)} ${pc(C[`tgt under pressure|${tp}`] || 0, n).padStart(15)}`); }
P('  which read he threw to (0 = his first; -1 = a man not in his reads: the check-down or hot)');
for (const tp of tpos) { const r = keys(`tgt read|${tp}|`).sort(); P(`    ${tp.padEnd(5)} ${r.map((k) => `${k.split('|')[2]}: ${pc(C[k], C[`tgt|${tp}`])}`).join('  ')}`); }
P('\n3. THE ROUTES (route rolls: the receiver against his cover; win = open, rev = the cover wins)');
for (const rp of [...new Set(keys('route|').map((k) => k.split('|')[1]))]) { const n = C[`route|${rp}|n`]; P(`  ${rp.padEnd(5)} rolls ${String(n).padStart(5)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`route|${rp}|${r}`] || 0, n)}`).join('  ')}   thrown to when he won ${pc(C[`route thrown|${rp}|win`] || 0, C[`route|${rp}|win`] || 0)}, held ${pc((C[`route thrown|${rp}|hold`] || 0) + (C[`route thrown|${rp}|nil`] || 0), (C[`route|${rp}|hold`] || 0) + (C[`route|${rp}|nil`] || 0))}, lost ${pc(C[`route thrown|${rp}|rev`] || 0, C[`route|${rp}|rev`] || 0)}`); }
P('  by matchup (the biggest):');
for (const k of keys('M|route|').filter((k) => k.endsWith('|n')).sort((x, y) => C[y] - C[x]).slice(0, 10)) { const base = k.slice(0, -2), n = C[k]; P(`    ${base.split('|')[2].padEnd(14)} ${String(n).padStart(5)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`${base}|${r}`] || 0, n)}`).join('  ')}`); }
P('\n4. THE RUSH');
P(`  passrush rolls ${C['passrush rolls']}, a dropback ${((C['passrush rolls'] || 0) / C.drop).toFixed(1)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`K|passrush|${r}`] || 0, C['K|passrush|n'])}`).join('  ')} (the roll is the rusher's: win his, rev the blocker's)`);
P(`  throws after a rusher's win ${C['thr after a rusher win'] || 0} (at ${q(L['throw t, a rusher won first'])} s), before any ${C['thr before any rusher win'] || 0} (at ${q(L['throw t, no rusher win first'])} s)`);
P(`  dropbacks with a rusher's win ${pc(C['drop with a rusher win'] || 0, C.drop)}, his first at ${q(L['rusher win t'])} s; the throw at ${q(L['throw t'])} s; sacks ${pc(C.sack || 0, C.drop)} of dropbacks, ${pc(C.sack || 0, C['drop with a rusher win'] || 0)} of those with a rusher's win`);
P(`  sack rolls: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`K|sack|${r}`] || 0, C['K|sack|n'])}`).join('  ')} (${C['K|sack|n'] || 0})`);
for (const k of keys('M|passrush|').filter((k) => k.endsWith('|n')).sort((x, y) => C[y] - C[x]).slice(0, 8)) { const base = k.slice(0, -2), n = C[k]; P(`    ${base.split('|')[2].padEnd(14)} ${String(n).padStart(5)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`${base}|${r}`] || 0, n)}`).join('  ')}`); }
P('\n5. THE TACKLES');
const tkp = [...new Set(keys('tackle|').filter((k) => !k.endsWith('|n')).map((k) => k.split('|')[2]))];
const onf = Object.fromEntries(keys('onfield|').map((k) => [k.split('|')[1], C[k]])), onTot = Object.values(onf).reduce((s, x) => s + x, 0);
P(`  ${'pos'.padEnd(5)} ${'run'.padStart(6)} ${'pass'.padStart(6)} ${'first hit run'.padStart(14)} ${'first hit pass'.padStart(15)} ${'on the field'.padStart(13)} ${'yds at his stop'.padStart(16)}`);
for (const tp of tkp.sort((x, y) => (C[`tackle|run|${y}`] || 0) + (C[`tackle|pass|${y}`] || 0) - (C[`tackle|run|${x}`] || 0) - (C[`tackle|pass|${x}`] || 0))) P(`  ${tp.padEnd(5)} ${pc(C[`tackle|run|${tp}`] || 0, C['tackle|run|n']).padStart(6)} ${pc(C[`tackle|pass|${tp}`] || 0, C['tackle|pass|n']).padStart(6)} ${String(C[`firsthit|run|${tp}`] || 0).padStart(14)} ${String(C[`firsthit|pass|${tp}`] || 0).padStart(15)} ${pc(onf[tp] || 0, onTot).padStart(13)} ${avg(L[`tackle yds|${tp}`]).padStart(16)}`);
P('  tackle rolls by the tackler\'s position (win: down; rev: broken):');
for (const tp of [...new Set(keys('tkroll|').map((k) => k.split('|')[1]))]) { const n = C[`tkroll|${tp}|n`]; P(`    ${tp.padEnd(5)} ${String(n).padStart(5)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`tkroll|${tp}|${r}`] || 0, n)}`).join('  ')}`); }
P('\n6. EVERY MATCHUP KIND (all rolls)');
for (const k of keys('K|').filter((k) => k.endsWith('|n')).sort((x, y) => C[y] - C[x])) { const kd = k.split('|')[1], n = C[k]; P(`  ${kd.padEnd(13)} ${String(n).padStart(6)}: ${['win', 'hold', 'nil', 'rev'].map((r) => `${r} ${pc(C[`K|${kd}|${r}`] || 0, n)}`).join('  ')}`); }
P('\n7. WHAT THE TWO PICKED (MX-1: the same trait is the engager\'s win, the opposite the engaged\'s counter, the rest an escape; MX-9 the stronger may shift it a step)');
for (const k of keys('K|').filter((k) => k.endsWith('|n')).sort((x, y) => C[y] - C[x]).slice(0, 12)) { const kd = k.split('|')[1], n = C[k]; P(`  ${kd.padEnd(13)} ${['same', 'opposite', 'other'].map((r) => `${r} ${pc(C[`R|${kd}|${r}|n`] || 0, n)} (engager wins ${pc(C[`R|${kd}|${r}|win`] || 0, C[`R|${kd}|${r}|n`] || 0)}, counter ${pc(C[`R|${kd}|${r}|rev`] || 0, C[`R|${kd}|${r}|n`] || 0)})`).join('   ')}`); }
console.log(out.join('\n'));
