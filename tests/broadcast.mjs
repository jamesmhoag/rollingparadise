// Broadcast polish (docs/BROADCAST-POLISH.md): cameras that hold (Stage C).
import * as G from '../js/sport/globall.js';
import * as D from '../js/sport/dribblehoops.js';
import * as GI from '../js/sport/gridiron.js';
import { globallChannel, HT_BANK } from '../js/ui/channels/globall.js';
import { dribblehoopsChannel } from '../js/ui/channels/dribblehoops.js';
import { gridironChannel, STOP_BANK as GI_STOPS, GP } from '../js/ui/channels/gridiron.js';
import { followTrack, liveliness } from '../js/ui/follow.js';
import { stopPlan, shotIn } from '../js/ui/cutaway.js';
import { STOP_BANK as DH_STOPS } from '../js/ui/channels/dribblehoops.js';
import * as KB from '../js/sport/kickball.js';
import { kickballChannel, SWAP_BANK as KB_SWAP } from '../js/ui/channels/kickball.js';

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };

// CC-1, CC-2 the follow itself: still inside the dead zone, one eased move to a new place, a cut to somewhere else jumps
{ const play = (t) => (t < 5 ? 50 + 6 * Math.sin(t * 3) : t < 8 ? 50 + (t - 5) * 10 : t < 9 ? null : 10), aim = followTrack(play, 0, 12, { dead: 8, vmax: 20, acc: 25, jump: 15 });
  ok([0.5, 1.5, 2.5, 3.5, 4.5].every((t) => Math.abs(aim(t) - 50) < 1e-6), 'CC-1 a ball worked to and fro inside the dead zone moves the camera not at all');
  const steps = []; for (let t = 5; t < 8.5; t += 0.1) steps.push(aim(t + 0.1) - aim(t));
  ok(steps.every((d) => d >= -1e-9) && Math.max(...steps) <= 2.0 + 1e-6, 'CC-2 a run one way: the camera moves one way only, never faster than it may');
  ok(Math.abs(aim(9.6) - 10) < 1e-6, 'CC-2 back after a cut: on the play at once, not swept across to it'); }

// CC-3 the main cameras are calm: few direction changes a minute, and the ball kept in the shot
{ const bc = G.broadcast(G.simulate(3)), ch = globallChannel(bc, { clubs: [0, 1] }), l = liveliness(ch.aimAt, ch.playAt, 0, bc.total);
  let far = 0, n = 0; for (let t = 0; t < bc.total; t += 0.2) { const p = ch.playAt(t); if (p == null) continue; n++; if (Math.abs(Math.max(24, Math.min(76, p)) - ch.aimAt(t)) > 22) far++; }
  ok(l.reversals < 7 && far === 0, `CC-3 Globall's stadium camera: ${l.reversals.toFixed(1)} direction changes a minute (under 7), the ball never out of the shot (${far})`); }
{ const bc = D.broadcast(D.simulate(5)), ch = dribblehoopsChannel(bc, { teams: [0, 1] }), l = liveliness(ch.courtAim, ch.playX, 0, bc.total);
  ok(l.reversals < 8, `CC-3 DribbleHoops' court camera: ${l.reversals.toFixed(1)} direction changes a minute (under 8)`); }
{ const bc = GI.broadcast(GI.simulate(7)), ch = gridironChannel(bc, { teams: [0, 1] }), px = (t) => ch.ballNow(t)?.[0] ?? null, l = liveliness(ch.aimX, px, 0, bc.total);
  ok(l.reversals < 14, `CC-3 Grid Iron's main camera: ${l.reversals.toFixed(1)} direction changes a minute (under 14)`); }

// ED-1, ED-2 a stoppage cut as shots from its bank: the bank's first first, none twice, each long enough to read and none held too long
{ let bad = 0, n = 0;
  for (const bank of [['a', 'b', 'c', 'd', 'e', 'f'], ['a', 'b', 'c']]) for (let dur = 2; dur <= 14; dur += 0.7) for (let seed = 0; seed < 20; seed++) {
    const p = stopPlan(dur, bank, seed); n++;
    const lens = p.map((s) => s.t1 - s.t0), names = p.map((s) => s.name);
    if (names[0] !== 'a' || new Set(names).size !== names.length || Math.abs(p.at(-1).t1 - dur) > 1e-9 || (dur > 4 && p.length < 2) || lens.some((l) => l < 1.5) || (p.length < bank.length && lens.some((l) => l > 8))) bad++;
    if (JSON.stringify(stopPlan(dur, bank, seed)) !== JSON.stringify(p) || shotIn(p, dur * 0.999).n !== p.length - 1) bad++; }
  ok(bad === 0, `ED-1, ED-2 stoppages cut from their banks: ${bad} of ${n} plans with a repeat, a short or overlong shot, or one picture held`); }
const { screen, TV_W, TV_H } = await import('../js/ui/pix.js');
// (a sport's stoppages: each over 4 s cut as two shots at least, and its first two shots different pictures)
function cutsAway(label, bc, ch, bankOf) {
  const stops = bc.beats.filter((b) => bankOf(b)), pic = (t) => { const s = screen(TV_W, TV_H); ch.draw(s, t); return s.px.join(''); };
  let one = 0, same = 0; for (const b of stops) { const p = stopPlan(b.dur, bankOf(b), Math.round(b.t * 10)); if (b.dur > 4 && p.length < 2) one++; if (p.length > 1 && pic(b.t + (p[0].t0 + p[0].t1) / 2) === pic(b.t + (p[1].t0 + p[1].t1) / 2)) same++; }
  ok(stops.length > 0 && one === 0 && same === 0, `ED-1 ${label} cut away: ${stops.length} stoppages, ${one} held on one shot, ${same} cutting to the same picture`);
}
{ const bc = D.broadcast(D.simulate(5)); cutsAway('DribbleHoops\' timeouts and breaks', bc, dribblehoopsChannel(bc, { teams: [0, 1] }), (b) => DH_STOPS[b.kind]); }
{ const bc = KB.broadcast(KB.simulate(4)); cutsAway('Kickball\'s changes of sides', bc, kickballChannel(bc, { teams: [0, 1] }), (b) => (b.kind === 'swap' ? KB_SWAP : null)); }
{ const bc = G.broadcast(G.simulate(8)); cutsAway('Globall\'s half time', bc, globallChannel(bc, { clubs: [0, 1] }), (b) => (b.kind === 'whistle' && b.ph % 2 === 0 ? HT_BANK : null)); }
{ const bc = GI.broadcast(GI.simulate(7)); cutsAway('Grid Iron\'s timeouts and the two-minute warning', bc, gridironChannel(bc, { teams: [0, 1] }), (b) => (b.scene !== 'desk' ? GI_STOPS[b.kind] : null)); }
{ const PK = await import('../js/sport/packing.js'), PC = await import('../js/ui/channels/packing.js'), bc = PK.broadcast(PK.script(53 * 7, [{ p: 0.5 }, { p: 0.5 }]));
  cutsAway('Prize Packing\'s breaks between rounds', bc, PC.packingChannel(bc, { names: ['A', 'B'], animals: ['fox', 'yak'] }), (b) => (b.kind === 'corner' ? PC.CORNER_BANK : null)); }
{ const B = await import('../js/sport/beastrace.js'), S = await import('../js/sport/beastrace-broadcast.js'), BC = await import('../js/ui/channels/beastrace.js');
  const seed = 7, M = B.meet(seed), m = B.script((seed ^ Math.imul(1, 0x632be5ab)) >>> 0, B.runnersOf(M.races[0]), M.races[0]), sh = S.raceShow(m, seed, { race: 0, of: M.races.length });
  cutsAway('Beast Racing before the off', { beats: sh.segs }, BC.beastChannel(sh, BC.castsOf(M)[0]), (g) => (g.kind === 'jog' ? BC.JOG_BANK : null)); }
// ED-2 shots long enough to read: in DribbleHoops and Kickball every shot (a run of beats on one camera) 1.5 s or more;
// in Grid Iron every shot between plays (the huddle, the play caller)
{ const runs = (B, camOf) => { const out = []; let cur = null; for (const b of B) { const c = camOf(b); if (cur && cur.c === c) cur.d += b.dur; else out.push((cur = { c, d: b.dur })); } return out.filter((r) => !r.c.startsWith('ad')); };
  const dh = runs(D.broadcast(D.simulate(9)).beats, (b) => `${b.scene}:${b.cam || ''}`).filter((r) => r.d < 1.5).length;
  const kb = runs(KB.broadcast(KB.simulate(6)).beats, (b) => `${b.scene}:${b.cam || ''}`).filter((r) => r.d < 1.5).length;
  const gi = runs(GI.broadcast(GI.simulate(11)).beats, (b) => `${b.scene}:${b.cam || 'main'}`).filter((r) => r.d < 1.5 && /huddle|coach/.test(r.c)).length;
  ok(dh === 0 && kb === 0 && gi === 0, `ED-2 no shot too short to read: DribbleHoops ${dh}, Kickball ${kb}, Grid Iron between plays ${gi}`); }
// BR-2, ED-4 the station's stinger over every cut into and out of a replay: at the cut the picture is all but covered
{ const bc = D.broadcast(D.simulate(5)), ch = dribblehoopsChannel(bc, { teams: [0, 1] }), B = bc.beats, cuts = B.filter((b, i) => i && !!b.replay !== !!B[i - 1].replay);
  let open = 0; for (const b of cuts) { const s = screen(TV_W, TV_H); ch.draw(s, b.t); if (s.px.filter((v) => v === 3).length < s.px.length * 0.6) open++; }
  ok(cuts.length > 2 && open === 0, `BR-2 the stinger covers every cut to and from a replay (${cuts.length} cuts, ${open} seen bare)`); }
// BR-3 the station's own spots: about one break in two, its middle spot promotes Paradise Sports, and they differ
{ const { promoOf } = await import('../js/ui/channels/ads.js'), kinds = Array.from({ length: 400 }, (_, i) => promoOf(i * 0.37));
  const share = kinds.filter(Boolean).length / kinds.length;
  ok(share > 0.4 && share < 0.6 && kinds.includes('book') && kinds.includes('next'), `BR-3 the station's promos take about one break in two (${(share * 100).toFixed(0)}%), both kinds`); }
// GA-1 Grid Iron's own moves: every pose whole (eleven points), on its feet or a knee on the grass, its head over its
// hips but for the leaning ones; GA-2 a play drawn through at 24 frames a second without throwing
{ const lean = new Set(['stance3', 'drive', 'wrap', 'bend']);
  const bad = Object.entries(GP).filter(([nm, p]) => p.length !== 11 || Math.max(p[8][1], p[10][1]) < -0.01 && nm !== 'punt' || (!lean.has(nm) && p[0][1] > p[2][1]));
  const bc = GI.broadcast(GI.simulate(7)), ch = gridironChannel(bc, { teams: [0, 1] }), b = bc.beats.find((x) => x.kind === 'snap' && x.e?.tracks), s = screen(TV_W, TV_H); let threw = null;
  try { for (let t = b.t; t < b.t + b.dur; t += 1 / 24) ch.draw(s, t); } catch (e) { threw = e.message; }
  ok(Object.keys(GP).length >= 12 && !bad.length && !threw, `GA-1 GA-2 Grid Iron's own poses (${bad.map((x) => x[0]).join(', ') || 'all sound'})${threw ? `, a play threw: ${threw}` : ''}`); }

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('ok, broadcast: cameras that hold, stoppages cut away');
