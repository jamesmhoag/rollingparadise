// Variety (docs/VARIETY.md): no two the same under like conditions. The shared picks and manners (Stage V), and Prize
// Packing's banks and hall (Stage P).
import { chooser, mannerOf, spread, styled, jitter } from '../js/ui/variety.js';
import { varietyOf, hallOf, packingChannel, picksOf, F } from '../js/ui/channels/packing.js';
import * as K from '../js/sport/packing.js';
import { PACKERS } from '../js/content/packers.js';
import { screen, TV_W, TV_H, HIP, NECK } from '../js/ui/pix.js';
import { fitBench, FIT_MOVES } from '../js/ui/fitbench.js';
import { bodyOf, rigOf, move } from '../js/ui/hooper.js';
import { HOOPS } from '../js/content/hoopteams.js';

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };

// VA-1, VA-2, VA-8: a bank of five, picked 60 times by one actor: never the same twice running, every way used, none over
// its share; the same seed picks the same
{ const run = (seed) => { const ch = chooser(seed); return Array.from({ length: 60 }, () => ch.pick('a', 'move', 5)); };
  const p = run(11), sp = spread(p, 5);
  ok(sp.longest === 1 && sp.used === 5 && sp.top <= 0.36, `VA-8 a bank of five: no repeat in a row, all used, top share ${(sp.top * 100).toFixed(0)}%`);
  ok(JSON.stringify(run(11)) === JSON.stringify(p) && JSON.stringify(run(12)) !== JSON.stringify(p), 'VA-8 the same seed, the same picks; another seed, others');
  const w = chooser(3), heavy = Array.from({ length: 40 }, () => w.pick('a', 'm', 5, [5, 1, 1, 1, 1]));
  ok(spread(heavy, 5).longest === 1 && heavy.filter((x) => x === 0).length > 8, 'VA-4 weighted picks favour the liked way, still never twice running');
  const two = chooser(5); const a = two.pick('x', 'm', 3), b = two.pick('y', 'm', 3); ok([a, b].every((v) => v >= 0 && v < 3), 'VA-1 each actor picks for themselves'); }

// VA-3: a manner of one's own: the same for the same person every time, different between people, and moved by their numbers
{ const m1 = mannerOf('packer:A', { bulk: 0.9 }), m2 = mannerOf('packer:A', { bulk: 0.9 }), m3 = mannerOf('packer:B', { bulk: 0.9 });
  ok(JSON.stringify(m1) === JSON.stringify(m2) && JSON.stringify(m1) !== JSON.stringify(m3), 'VA-3 a manner is the same for one person and differs between two');
  const fast = mannerOf('x', { speed: 1, bulk: 0 }).tempo, slow = mannerOf('x', { speed: 0, bulk: 1 }).tempo;
  ok(fast > slow, `VA-3 the quick and light move brisker than the slow and heavy (${fast.toFixed(2)} > ${slow.toFixed(2)})`);
  const all = PACKERS.map((p) => mannerOf(`packer:${p.name}`, {})), keys = ['tempo', 'size', 'carriage', 'flair', 'temper'];
  ok(keys.every((k) => Math.max(...all.map((m) => m[k])) - Math.min(...all.map((m) => m[k])) > 0.8), 'VA-3 across the packers each side of a manner spreads wide');
  const j = jitter(4); ok(j.tempo >= 0.85 && j.tempo <= 1.15 && j.size >= 0.88 && j.size <= 1.12, 'VA-2 each time within ±15% tempo, ±12% size');
  const P = F.stance, big = styled(P, { size: 1, carriage: 0 }), up = styled(P, { size: 0, carriage: 1 });
  ok(Math.abs(big[4][0] - big[NECK][0]) > Math.abs(P[4][0] - P[NECK][0]) && up[0][1] < P[0][1] && up[HIP][1] === P[HIP][1], 'VA-3 an expansive one reaches further, an upright one carries the head higher, the hips where they were'); }

// Stage P: a bout's picks. Takedowns, resets, the stare-down and the corner each drawn from their bank, never twice
// running for one packer; the same bout picks the same; halls differ from bout to bout
{ const seen = { shot: new Set(), reset: new Set(), stare: new Set(), corner: new Set(), cel: new Set(), tap: new Set() }; let repeats = 0, bouts = 0, badManner = 0;
  for (let s = 1; s <= 40; s++) {
    const A = PACKERS[s % PACKERS.length], B = PACKERS[(s * 7 + 3) % PACKERS.length], who = { names: [A.name, B.name], animals: [A.animal, B.animal], streaks: [A.s, B.s] };
    const bc = K.broadcast(K.script(s * 53, [{ p: 0.5 }, { p: 0.5 }])), vb = varietyOf(bc, who); bouts++;
    if (!vb.m.every((m) => Object.values(m).every(Number.isFinite))) badManner++;
    const last = {};
    for (const b of bc.beats) {
      const e = b.ex;
      if (b.kind === 'move' && e?.res === 'takedown') { const v = picksOf(b)?.shot; if (v != null) { seen.shot.add(v); if (last[`s${e.att}`] === v) repeats++; last[`s${e.att}`] = v; } }
      const r = picksOf(b)?.reset; if (r) for (const i of [0, 1]) { seen.reset.add(r[i]); if (last[`r${i}`] === r[i]) repeats++; last[`r${i}`] = r[i]; }
      const st = picksOf(b)?.stare; if (st) st.forEach((x) => seen.stare.add(x));
      const c = picksOf(b)?.cel; if (c != null) seen.cel.add(c);
    }
  }
  ok(badManner === 0, `VA-3 every packer's manner is a number in every part (${badManner} bouts with one that is not)`);
  ok(repeats === 0, `VP-2 no packer goes in the same way twice running (${repeats} repeats in ${bouts} bouts)`);
  ok(seen.shot.size >= 4, `VP-2 the takedown bank is used (${seen.shot.size} of 5 ways seen)`);
  ok(seen.reset.size >= 5 && seen.stare.size >= 4 && seen.cel.size >= 4, `VP-5, VP-8 resets, stare-downs and celebrations each from their banks (${seen.reset.size}, ${seen.stare.size}, ${seen.cel.size} ways seen)`);
  const halls = Array.from({ length: 30 }, (_, i) => hallOf({ match: { seed: i * 977 + 5 } }, { names: [PACKERS[i % 18].name, PACKERS[(i + 5) % 18].name] }));
  ok(new Set(halls.map((h) => h.lights.length)).size >= 3 && new Set(halls.map((h) => h.full.toFixed(2))).size > 10, 'VP-6 the hall differs from bout to bout: its lights, how full it is');
  ok(halls.every((h) => h.lights.length >= 6 && h.lights.length <= 9 && h.full >= 0.55 && h.full <= 1), 'VP-6 six to nine lights, the house at least half full'); }

// VA-5 tired shows: a packer's fatigue only climbs through a round and comes down at the chairs, and a long bout tires more
{ let bad = 0, rested = 0, corners = 0; const ends = [];
  for (let seed = 1; seed <= 20; seed++) { const A = PACKERS[seed % PACKERS.length], B = PACKERS[(seed * 7 + 3) % PACKERS.length], bc = K.broadcast(K.script(seed * 53, [{ p: 0.5 }, { p: 0.5 }]));
    varietyOf(bc, { names: [A.name, B.name] });
    for (const b of bc.beats) { const T = picksOf(b)?.tired; if (!T) continue; for (const i of [0, 1]) { if (b.kind === 'corner') { corners++; if (T[1][i] < T[0][i] || T[0][i] === 0) rested++; } else if (T[1][i] < T[0][i] - 1e-9) bad++; } }
    ends.push([bc.beats.filter((b) => b.kind === 'corner').length, Math.max(...picksOf(bc.beats.at(-1)).tired[1])]); }
  const short = ends.filter(([c]) => c === 0).map(([, f]) => f), long = ends.filter(([c]) => c >= 2).map(([, f]) => f), avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  ok(bad === 0 && rested === corners, `VA-5 fatigue climbs through a round, down at the chairs (${bad} drops mid-round, ${rested}/${corners} rested)`);
  ok(!long.length || avg(long) > avg(short), `VA-5 a long bout tires more (${avg(short).toFixed(2)} after one round, ${avg(long).toFixed(2)} after three)`); }

// FT-2, FT-9 the fitted moves blend between their extremes continuously: no jump between neighbouring settings, and the
// fit bench draws every one in the six tones
{ let worst = 0, at = '', drew = true; const B = bodyOf(HOOPS[0].squad[4]), pts = (sk) => [sk.pelvis, ...sk.legs.flatMap((g) => [g.knee, g.ankle]), ...sk.arms.flatMap((g) => [g.elbow, g.wrist])];
  for (const [name, mv] of Object.entries(FIT_MOVES)) {
    let prev = null; const steps = [];
    for (let v = 0; v <= 1.0001; v += 0.05) {
      const cur = mv.kind === 'hoop' ? (() => { const m = move(B, mv.name, { sec: 0, ...mv.o(v) }); return pts(rigOf(B, m.pose)).map((q) => [q[0], q[1] + m.up / B.unit]); })() : mv.f(v)[0];
      if (prev) steps.push([Math.max(...cur.map((q, i) => Math.hypot(q[0] - prev[i][0], q[1] - prev[i][1]))), v]);
      prev = cur;
    }
    // (a jump: one step between neighbouring settings far bigger than the move's usual step)
    const med = steps.map((x) => x[0]).sort((a2, b2) => a2 - b2)[Math.floor(steps.length / 2)], lim = 3 * med + 0.3;
    for (const [d, v] of steps) if (d / lim > worst) { worst = d / lim; at = `${name} at ${v.toFixed(2)}`; }
    try { fitBench({ move: name, v: -1 }).draw(screen(TV_W, TV_H), 1.3); } catch { drew = false; }
  }
  ok(worst <= 1, `FT-2 the fitted moves have no jump between neighbouring settings (worst ${(worst * 100).toFixed(0)}% of the limit: ${at})`);
  ok(drew, `FT-9 the fit bench draws all ${Object.keys(FIT_MOVES).length} fitted moves`); }

// the channel still draws every moment of a bout with all of it on, and the same bout drawn twice is the same frame:
// the same shot, everyone in the same place (the picks are kept on the beats and made the same each time)
{ let threw = false; const A = PACKERS[3], B = PACKERS[11], who = { names: [A.name, B.name], animals: [A.animal, B.animal] };
  const bc = K.broadcast(K.script(9 * 53, [{ p: 0.5 }, { p: 0.5 }])), one = packingChannel(bc, who), two = packingChannel(K.broadcast(K.script(9 * 53, [{ p: 0.5 }, { p: 0.5 }])), who);
  let same = 0, n = 0;
  const bc2 = K.broadcast(K.script(9 * 53, [{ p: 0.5 }, { p: 0.5 }])); varietyOf(bc, who); varietyOf(bc2, who); // (the picks each beat is drawn with: the same each time)
  for (let k = 0; k < bc.beats.length; k++) { n++; if (JSON.stringify(picksOf(bc.beats[k]) ?? null) === JSON.stringify(picksOf(bc2.beats[k]) ?? null)) same++; }
  for (const k of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 0.999]) { try { one.draw(screen(TV_W, TV_H), bc.total * k); } catch (e) { threw = e; break; } } // (crash-only: a few moments through it, TS-12)
  ok(!threw, `the channel draws every moment with variety on${threw ? `: ${threw.message}` : ''}`);
  ok(same === n && n > 20, `the same bout made twice has the same picks on every beat (${same} of ${n})`); }

// The other sports' athletes and grounds: Globall's scorers never celebrate the same way twice running, and use the bank;
// each DribbleHoops shooter has a jump shot of their own; the house differs from match to match
{ const G = await import('../js/sport/globall.js'); let rep = 0; const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) { const last = {}; for (const b of G.broadcast(G.simulate(seed)).beats) if (b.kind === 'celebrate') { const k = `${b.team}:${b.who}`; seen.add(b.close); if (last[k] === b.close) rep++; last[k] = b.close; } }
  ok(rep === 0 && seen.size >= 5, `VG a scorer never celebrates the same way twice running, the bank used (${seen.size} ways, ${rep} repeats)`);
  const { bodyOf } = await import('../js/ui/hooper.js'), { HOOPS } = await import('../js/content/hoopteams.js');
  const shots = new Set(HOOPS.flatMap((t) => t.squad.slice(0, 5)).map((p) => JSON.stringify(bodyOf(p).shot.map(([u, P]) => [u.toFixed(3), P.hR.map((v) => v.toFixed(2))]))));
  ok(shots.size >= 40, `VD-2 every shooter's jump shot their own (${shots.size} different)`);
  const { houseOf } = await import('../js/ui/fieldcam.js'), full = new Set(Array.from({ length: 30 }, (_, i) => houseOf(i * 131 + 7).full.toFixed(2)));
  ok(full.size > 15 && houseOf(5, 1).full >= houseOf(5, 0).full, 'ST-1 the house differs from match to match, fuller for a big one'); }

if (failed) { console.log(`${failed} variety check(s) failed`); process.exit(1); }
console.log('ok, variety: banks never repeated in a row, manners of their own, Prize Packing\'s ways and halls');
