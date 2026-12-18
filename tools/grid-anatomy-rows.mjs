// Grid Iron anatomy: one game's snaps as rows (one JSON line a snap) and its rolls as counters, for
// tools/grid-anatomy.mjs. Used by tools/grid-season.mjs when DUMP is set (SNAPLOG and RUNPLAN on).
import { GRID } from '../js/content/gridteams.js';
import { playOf } from '../js/content/gridplaybook.js';
const roster = (ti) => [...GRID[ti % GRID.length].squad, ...GRID[ti % GRID.length].bench];
const REL = (m, c) => (m === c ? 'same' : { pow: 'agi', agi: 'pow', spd: 'tec', tec: 'spd' }[m] === c ? 'opp' : 'other');
const r2 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100);
const avg4 = (o) => (o ? r2(((o.pow ?? 0) + (o.agi ?? 0) + (o.spd ?? 0) + (o.tec ?? 0)) / 4) : null);
export function rowsOf(m, teams, wk, gi, counters) {
  const rows = [], inc = (k, n = 1) => (counters[k] = (counters[k] || 0) + n);
  const carriesSoFar = new Map(), snapsOn = new Map();
  let drive = 0, lastOff = null;
  for (let ei = 0; ei < m.ev.length; ei++) {
    const e = m.ev[ei];
    if (e.act !== 'snap' || !e.lu) continue;
    if (e.off !== lastOff) { drive++; lastOff = e.off; }
    const ot = teams[e.off], dt = teams[1 - e.off], RO = roster(ot), RD = roster(dt);
    const rix = (i) => (i <= 10 ? e.lu[e.off][i] : e.lu[1 - e.off][i]), man = (i) => (i <= 10 ? RO[rix(i)] : RD[rix(i)]), pos = (i) => man(i)?.pos ?? '?', rid = (i) => (i <= 10 ? `${ot}:${rix(i)}` : `${dt}:${rix(i)}`);
    const legs = (i) => (e.legs ? (i <= 10 ? e.legs[e.off][i] : e.legs[1 - e.off][i]) : null);
    for (let i = 0; i < 22; i++) { const k = rid(i); snapsOn.set(k, (snapsOn.get(k) || 0) + 1); }
    const rolls = (e.rolls || []).filter((x) => !Array.isArray(x));
    for (const x of rolls) { const pa = x.a.map(pos).join('+'), pb = x.b.map(pos).join('+'); inc(`K|${x.kind}|${x.res}`); inc(`K|${x.kind}|n`); inc(`M|${x.kind}|${pa} v ${pb}|${x.res}`); inc(`M|${x.kind}|${pa} v ${pb}|n`);
      if (x.m && x.c) { const rl = REL(x.m, x.c); inc(`R|${x.kind}|${rl}|n`); inc(`R|${x.kind}|${rl}|${x.res}`); inc(`P|${x.kind}|${x.m}>${x.c}`); }
      if (x.ka && x.a[0] != null) { const sk = man(x.a[0])?.sk?.[x.ka], sk2 = x.b[0] != null ? man(x.b[0])?.sk?.[x.kb] : null; if (sk && sk2) { const best = (o) => Object.entries(o).filter(([k]) => ['pow', 'agi', 'spd', 'tec'].includes(k)).sort((p, q) => q[1] - p[1])[0][0]; inc(`B|${x.kind}|${best(sk) === best(sk2) ? 'same best trait' : 'different best trait'}|n`); inc(`B|${x.kind}|${best(sk) === best(sk2) ? 'same best trait' : 'different best trait'}|${x.res}`); } } }
    const pl = playOf(e.pid), des = pl?.design || {};
    const [, front, cover, pkg] = (e.dplay || '').split('/');
    const row = { g: gi, wk, ot, dt, side: e.off, q: e.q, t: r2(e.t), sd: e.score ? e.score[e.off] - e.score[1 - e.off] : null, down: e.down, togo: e.togo, yl: e.yl, drive, try: !!e.try,
      form: e.form, pers: e.pers, dpers: e.dpers, pid: e.pid, concept: e.concept ?? pl?.concept, play: e.play, runType: des.run?.type ?? null, drop: des.pass ? (des.pass.screen ? 'screen' : des.pass.drop ?? null) : null, pa: !!des.pass?.pa,
      front, cover, pkg, kind: e.kind, res: e.res, yds: e.yds ?? 0, tempo: e.tempo, hurry: e.hurry, pen: e.res === 'pen' ? (e.flag?.kind ?? e.pen ?? 'pen') : null };
    // the carrier
    if (e.kind === 'run' && e.runner >= 0 && e.runner <= 10) { const k = rid(e.runner); carriesSoFar.set(k, (carriesSoFar.get(k) || 0) + 1); row.run = { pos: pos(e.runner), rid: k, nth: carriesSoFar.get(k), legs: legs(e.runner), car: avg4(man(e.runner)?.sk?.carrying), spd: r2(man(e.runner)?.sk?.carrying?.spd), pow: r2(man(e.runner)?.sk?.carrying?.pow) }; }
    // the pass
    const pr = rolls.filter((x) => x.kind === 'passrush'), firstWin = pr.find((x) => x.res === 'win');
    if (e.kind === 'pass' || e.kind === 'sack' || e.thr) {
      row.rush = { rolls: pr.length, rushers: new Set(pr.map((x) => x.a[0])).size, wins: pr.filter((x) => x.res === 'win').length, first: firstWin ? firstWin.t : null, sack: e.kind === 'sack', sackRolls: rolls.filter((x) => x.kind === 'sack').map((x) => x.res).join(','), qbLegs: legs(0) };
      if (e.thr) { const th = e.thr, k = Math.round(th.t * 10), T = e.tracks, at = (i) => { const j = Math.min(k, T[i].length / 2 - 1); return [T[i][2 * j], T[i][2 * j + 1]]; };
        row.thr = { t: th.t, tgt: th.tgt >= 0 ? pos(th.tgt) : null, rid: th.tgt >= 0 ? rid(th.tgt) : null, read: th.read, air: th.to?.[0] ?? null, res: th.res, caught: !!e.caught, away: th.res === 'away', afterWin: !!(firstWin && firstWin.t < th.t), winsBefore: pr.filter((x) => x.res === 'win' && x.t < th.t).length };
        if (th.tgt >= 0 && T) { const r0 = at(th.tgt); let sep = 99, who = null; for (let j = 11; j < 22; j++) { const d0 = at(j), q = Math.hypot(d0[0] - r0[0], d0[1] - r0[1]); if (q < sep) { sep = q; who = j; } } row.thr.sep = r2(sep); row.thr.cov = who != null ? pos(who) : null;
          // the other men out on routes: how open each was at the throw, and in which read
          const others = []; for (const i of [1, 2, 3, 4, 5]) { if (i === th.tgt || !T[i]) continue; const r1 = at(i); let s1 = 99; for (let j = 11; j < 22; j++) { const d0 = at(j); s1 = Math.min(s1, Math.hypot(d0[0] - r1[0], d0[1] - r1[1])); } others.push({ pos: pos(i), sep: r2(s1), down: r2(r1[0]) }); } row.thr.others = others; }
        if (T) { const q = at(0); let near = 99, deep = 0; for (let j = 11; j < 22; j++) { const d0 = at(j); near = Math.min(near, Math.hypot(d0[0] - q[0], d0[1] - q[1])); if (['DE', 'DT', 'NT', 'OLB'].includes(pos(j))) deep = Math.max(deep, -d0[0]); } row.thr.qbD = r2(-q[0]); row.thr.near = r2(near); row.thr.push = r2(deep); } // (PC-5 the pocket at the throw: the passer's depth, the nearest man to him, the deepest rusher behind the line)
        const rt = rolls.filter((x) => x.kind === 'route' && x.a[0] === th.tgt); row.thr.route = rt.map((x) => x.res).join(',');
        const rd = rolls.filter((x) => x.kind === 'read'); row.thr.reads = rd.length; row.thr.readRes = rd.map((x) => x.res).join(','); }
    }
    // contact and the stop
    const tk = (e.moves || []).find((x) => x.kind === 'tackle');
    row.hit = { ctD: r2(e.ctD), ctT: r2(e.ctT), by: e.ctBy >= 11 ? pos(e.ctBy) : null, tk: tk && tk.by >= 11 ? pos(tk.by) : null, tkRid: tk && tk.by >= 11 ? rid(tk.by) : null, tkM: tk?.m ?? null, sure: !!tk?.sure, whistle: !!tk?.whistle, bt: e.bt ?? 0, mt: e.mt ?? 0, yac: r2(e.yac), tkRolls: rolls.filter((x) => /tackle|wrapped|secure/.test(x.kind)).map((x) => x.res).join(',') };
    // who of the defence was where at the snap
    row.dl = []; for (let i = 11; i < 22; i++) row.dl.push(pos(i));
    rows.push(row);
  }
  return { rows, snapsOn: [...snapsOn.entries()] };
}
