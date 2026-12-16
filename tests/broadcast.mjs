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

import { TUNING } from '../js/content/tuning.js';
import { intentOf } from '../js/ui/intents.js';
import { hits } from '../tools/shot-review.mjs';
// (TS-12 Globall's matches here play six-minute halves: a camera and a picture work the same in every minute of one)
Object.assign(TUNING.globall, { half: 6, extra: 3 });

// (each game played once, kept: a seed plays the same game every time, and the checks only read them)
const PLAYED = new Map(), simOf = (S, seed) => { const k = `${S === G ? 'g' : S === D ? 'd' : S === GI ? 'i' : 'k'}${seed}`; if (!PLAYED.has(k)) PLAYED.set(k, S.simulate(seed)); return PLAYED.get(k); };

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };

// CC-1, CC-2 the follow itself: still inside the dead zone, one eased move to a new place, a cut to somewhere else jumps
{ const play = (t) => (t < 5 ? 50 + 6 * Math.sin(t * 3) : t < 8 ? 50 + (t - 5) * 10 : t < 9 ? null : 10), aim = followTrack(play, 0, 12, { dead: 8, vmax: 20, acc: 25, jump: 15 });
  ok([0.5, 1.5, 2.5, 3.5, 4.5].every((t) => Math.abs(aim(t) - 50) < 1e-6), 'CC-1 a ball worked to and fro inside the dead zone moves the camera not at all');
  const steps = []; for (let t = 5; t < 8.5; t += 0.1) steps.push(aim(t + 0.1) - aim(t));
  ok(steps.every((d) => d >= -1e-9) && Math.max(...steps) <= 2.0 + 1e-6, 'CC-2 a run one way: the camera moves one way only, never faster than it may');
  ok(Math.abs(aim(9.6) - 10) < 1e-6, 'CC-2 back after a cut: on the play at once, not swept across to it'); }

// CC-3 the main cameras are calm (docs/BROADCAST-POLISH.md): a main camera never changes direction twice within two
// seconds unless play itself has gone past the dead zone that way. Checked as the requirement says, at every quick
// reversal (how many a minute there are is the sport's play, printed, not held to a number: a busier game is not a fault)
function quickTurns(aimAt, playAt, t1, dead, step = 0.1, still = 0.6) { const deadOf = typeof dead === 'function' ? (t) => dead(t) ?? 9 : () => dead;
  let dir = 0, lastTurn = -Infinity, pa = null, bad = 0, turns = 0;
  for (let t = 0; t <= t1; t += step) { const a = aimAt(t); if (pa != null) { const d = a - pa; if (Math.abs(d) / step > still) { const sg = Math.sign(d);
    if (dir && sg !== dir) { turns++; const p = playAt(t); if (t - lastTurn < 2 && !(p != null && Math.sign(p - pa) === sg && Math.abs(p - pa) > deadOf(t) * 0.9)) bad++; lastTurn = t; } dir = sg; } } pa = a; }
  return { bad, turns };
}
{ const bc = G.broadcast(simOf(G, 3)), ch = globallChannel(bc, { clubs: [0, 1] }), l = liveliness(ch.aimAt, ch.playAt, 0, bc.total), q = quickTurns(ch.aimAt, ch.aimTarget, bc.total, ch.deadAt); // (judged against what it aims at: the ball a moment ahead, CC-3)
  let far = 0; for (let t = 0; t < bc.total; t += 0.2) { const p = ch.playAt(t); if (p == null) continue; if (Math.abs(Math.max(24, Math.min(76, p)) - ch.aimAt(t)) > 22) far++; }
  // CC-2, CC-3 smooth: never faster than its top pace, eased up to it and down again (its pace changes by its
  // acceleration at most), but at a cut back from another picture, where it starts on the play
  let rough = 0, steps = 0; for (let t = 0.2; t < bc.total; t += 0.1) { if ([t - 0.3, t - 0.2, t - 0.1, t].some((x) => ch.playAt(x) == null)) continue; const a = ch.aimAt(t - 0.2), b2 = ch.aimAt(t - 0.1), c = ch.aimAt(t), v1 = (b2 - a) / 0.1, v2 = (c - b2) / 0.1; steps++; if (Math.abs(v2) > 32 * 1.05 || Math.abs(v2 - v1) / 0.1 > 30 * 1.5) rough++; }
  ok(steps > 1000 && rough === 0, `CC-2 Globall's stadium camera eases: never over its top pace, never a jerk (${rough} of ${steps} steps)`);
  ok(q.bad === 0 && far === 0, `CC-3 Globall's stadium camera turns back quickly only after the play (${q.bad} of ${q.turns} turns without it; ${l.reversals.toFixed(1)} a minute), the ball never out of the shot (${far})`); }
{ const bc = D.broadcast(simOf(D, 5)), ch = dribblehoopsChannel(bc, { teams: [0, 1] }), l = liveliness(ch.courtAim, ch.playX, 0, bc.total), q = quickTurns(ch.courtAim, ch.playX, bc.total, 11);
  ok(q.bad === 0, `CC-3 DribbleHoops' court camera turns back quickly only after the play (${q.bad} of ${q.turns} turns without it; ${l.reversals.toFixed(1)} a minute)`); }
{ const bc = GI.broadcast(simOf(GI, 7)), ch = gridironChannel(bc, { teams: [0, 1] }), px = (t) => ch.ballNow(t)?.[0] ?? null, l = liveliness(ch.aimX, px, 0, bc.total);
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
// (a sport's stoppages: each over 4 s cut as two shots at least, its first two shots different ones from the bank, and
// every shot of it draws; that the bank's shots look different is a Lab check, docs/TESTING.md TS-11)
function cutsAway(label, bc, ch, bankOf) {
  const stops = bc.beats.filter((b) => bankOf(b)), pic = (t) => { try { ch.draw(screen(TV_W, TV_H), t); return true; } catch { return false; } };
  let one = 0, same = 0; for (const b of stops) { const p = stopPlan(b.dur, bankOf(b), Math.round(b.t * 10)); if (b.dur > 4 && p.length < 2) one++; if (p.length > 1 && (p[0].name === p[1].name || !p.every((x) => pic(b.t + (x.t0 + x.t1) / 2)))) same++; }
  ok(stops.length > 0 && one === 0 && same === 0, `ED-1 ${label} cut away: ${stops.length} stoppages, ${one} held on one shot, ${same} cutting to the same picture`);
}
{ const bc = D.broadcast(simOf(D, 5)); cutsAway('DribbleHoops\' timeouts and breaks', bc, dribblehoopsChannel(bc, { teams: [0, 1] }), (b) => DH_STOPS[b.kind]); }
{ const bc = KB.broadcast(simOf(KB, 4)); cutsAway('Kickball\'s changes of sides', bc, kickballChannel(bc, { teams: [0, 1] }), (b) => (b.kind === 'swap' ? KB_SWAP : null)); }
{ const bc = G.broadcast(simOf(G, 8)); cutsAway('Globall\'s half time', bc, globallChannel(bc, { clubs: [0, 1] }), (b) => (b.kind === 'whistle' && b.ph % 2 === 0 ? HT_BANK : null)); }
{ const bc = GI.broadcast(simOf(GI, 7)); cutsAway('Grid Iron\'s timeouts and the two-minute warning', bc, gridironChannel(bc, { teams: [0, 1] }), (b) => (b.scene !== 'desk' ? GI_STOPS[b.kind] : null)); }
// (a bout that goes past its first period: since folkstyle, most end on a pin or a submission before any break, so the
// first such seed is found rather than one named that may stop reaching a break whenever the rules are tuned)
{ const PK = await import('../js/sport/packing.js'), PC = await import('../js/ui/channels/packing.js');
  let bc = null; for (let s = 1; s <= 200 && !bc; s++) { const b = PK.broadcast(PK.script(53 * s, [{ p: 0.5 }, { p: 0.5 }])); if (b.beats.some((x) => x.kind === 'corner')) bc = b; }
  ok(!!bc, 'ED-1 a Prize Packing bout that reaches a break between periods (none in 200 seeds)'); if (bc)
  cutsAway('Prize Packing\'s breaks between rounds', bc, PC.packingChannel(bc, { names: ['A', 'B'], animals: ['fox', 'yak'] }), (b) => (b.kind === 'corner' ? PC.CORNER_BANK : null)); }
{ const B = await import('../js/sport/beastrace.js'), S = await import('../js/sport/beastrace-broadcast.js'), BC = await import('../js/ui/channels/beastrace.js');
  const seed = 7, M = B.meet(seed), m = B.script((seed ^ Math.imul(1, 0x632be5ab)) >>> 0, B.runnersOf(M.races[0]), M.races[0]), sh = S.raceShow(m, seed, { race: 0, of: M.races.length });
  cutsAway('Beast Racing before the off', { beats: sh.segs }, BC.beastChannel(sh, BC.castsOf(M)[0]), (g) => (g.kind === 'jog' ? BC.JOG_BANK : null)); }
// ED-2 shots long enough to read: in DribbleHoops and Kickball every shot (a run of beats on one camera) 1.5 s or more;
// in Grid Iron every shot between plays (the huddle, the play caller)
{ const runs = (B, camOf) => { const out = []; let cur = null; for (const b of B) { const c = camOf(b); if (cur && cur.c === c) cur.d += b.dur; else out.push((cur = { c, d: b.dur })); } return out.filter((r) => !r.c.startsWith('ad')); };
  const dh = runs(D.broadcast(simOf(D, 9)).beats, (b) => `${b.scene}:${b.cam || ''}`).filter((r) => r.d < 1.5).length;
  const kb = runs(KB.broadcast(simOf(KB, 6)).beats, (b) => `${b.scene}:${b.cam || ''}`).filter((r) => r.d < 1.5).length;
  const gi = runs(GI.broadcast(simOf(GI, 11)).beats, (b) => `${b.scene}:${b.cam || 'main'}`).filter((r) => r.d < 1.5 && /huddle|coach/.test(r.c)).length;
  ok(dh === 0 && kb === 0 && gi === 0, `ED-2 no shot too short to read: DribbleHoops ${dh}, Kickball ${kb}, Grid Iron between plays ${gi}`); }
// BR-2, ED-4 the station's stinger over every cut into and out of a replay: at the cut the picture is all but covered
{ const bc = D.broadcast(simOf(D, 5)), ch = dribblehoopsChannel(bc, { teams: [0, 1] }), B = bc.beats, on = (b) => !!b.replay || !!b.rp, cuts = B.filter((b, i) => i && on(b) !== on(B[i - 1]));
  const { stingerAt, replayEdges } = await import('../js/ui/station.js'), edges = replayEdges(B, (b) => b.replay || !!b.rp); // (the channel's own: where it cuts, and the stinger over each)
  let open = 0; for (const b of cuts) { const u = stingerAt(edges, b.t); if (u == null || Math.abs(u - 0.5) > 1e-6) open++; } // (the cut lands under the stinger, at its middle, where it covers the picture)
  ok(cuts.length > 2 && open === 0, `BR-2 the stinger covers every cut to and from a replay (${cuts.length} cuts, ${open} seen bare)`); }
// BR-3 the station's own spots: about one break in two, its middle spot promotes Paradise Sports, and they differ
{ const { promoOf } = await import('../js/ui/channels/ads.js'), kinds = Array.from({ length: 400 }, (_, i) => promoOf(i * 0.37));
  const share = kinds.filter(Boolean).length / kinds.length;
  ok(share > 0.4 && share < 0.6 && kinds.includes('book') && kinds.includes('next'), `BR-3 the station's promos take about one break in two (${(share * 100).toFixed(0)}%), both kinds`); }
// GA-1 Grid Iron's own moves: every pose whole (eleven points), on its feet or a knee on the grass, its head over its
// hips but for the leaning ones; GA-2 a play drawn through at 24 frames a second without throwing
{ const lean = new Set(['stance3', 'drive', 'wrap', 'bend']);
  const bad = Object.entries(GP).filter(([nm, p]) => p.length !== 11 || Math.max(p[8][1], p[10][1]) < -0.01 && nm !== 'punt' || (!lean.has(nm) && p[0][1] > p[2][1]));
  const bc = GI.broadcast(simOf(GI, 7)), ch = gridironChannel(bc, { teams: [0, 1] }), b = bc.beats.find((x) => x.kind === 'snap' && x.e?.tracks), s = screen(TV_W, TV_H); let threw = null;
  try { for (let t = b.t; t < b.t + b.dur; t += 1 / 24) ch.draw(s, t); } catch (e) { threw = e.message; }
  ok(Object.keys(GP).length >= 12 && !bad.length && !threw, `GA-1 GA-2 Grid Iron's own poses (${bad.map((x) => x[0]).join(', ') || 'all sound'})${threw ? `, a play threw: ${threw}` : ''}`); }

// A-11, A-2 every shot has its intent, and shows it: each frame's shot (the first the channel notes) is in the intents
// table (js/ui/intents.js), and a shot framed on the ball, a player or the fans has one of them in the picture from
// its first moments to its last: no stretch of more than half a second without (the review: tools/shot-review.mjs)
// (TS-12 checked at the first, middle and last moment of the first beat of every kind, scene and close-up of a game of
// each sport, not frame by frame through whole games: `node tools/shot-review.mjs <sport>` is the full review)
{ const SETS = { globall: [G, globallChannel, { clubs: [0, 1] }], dribblehoops: [D, dribblehoopsChannel, { teams: [0, 1] }], kickball: [KB, kickballChannel, { teams: [0, 1] }], gridiron: [GI, gridironChannel, { teams: [0, 1] }] };
  for (const [sp, [S, mk, who]] of Object.entries(SETS)) {
    const bc = S.broadcast(simOf(S, 3)), ch = mk(bc, who), scr = screen(TV_W, TV_H), seen = new Set(); let missing = 0, moments = 0; const unknown = new Set(), off = [];
    for (const b of bc.beats) { const k = `${b.kind}:${b.scene}:${b.close ?? ''}`; if (seen.has(k) || !(b.dur > 0)) continue; seen.add(k);
      for (const t of b.dur > 0.5 ? [b.t + 0.25, b.t + b.dur / 2, b.t + b.dur - 0.25] : [b.t + b.dur / 2]) { scr.notes = []; // (A-2 allows a miss under half a second)
        scr.noteN = 0; ch.draw(scr, t); const notes = scr.notes; scr.notes = null; moments++;
        const first = notes.find((p) => p.kind === 'shot'), it = first && intentOf(sp, first.name); if (!first) { missing++; continue; } if (!it) { unknown.add(first.name); continue; }
        if (!hits(notes, it.targets)) off.push(`${first.name} ${t.toFixed(1)}`); } }
    ok(missing === 0 && unknown.size === 0, `A-11 ${sp}: every shot noted and with its intent (${moments} moments; ${missing} unnoted; ${[...unknown].join(', ') || 'none unknown'})`);
    ok(off.length === 0, `A-2 ${sp}: every shot has what it is framed on in the picture (${off.slice(0, 4).join(', ') || 'no misses'})`);
  } }

// A-8 Grid Iron's result on every play: up as the play ends and over the pile after it
{ const bc = GI.broadcast(simOf(GI, 7)), ch = gridironChannel(bc, { teams: [0, 1] }), scr = screen(TV_W, TV_H), txt = scr.text.bind(scr); let n = 0, shown = 0, early = 0;
  const kinds = new Set(); // (TS-12 the first ten plays and the first of every other kind of result: the result's caption is drawn the same way for each)
  for (const [i, b] of bc.beats.entries()) { if (b.kind !== 'snap') continue; const rk = `${b.e?.kind ?? ''}:${b.e?.res ?? ''}:${b.e?.result ?? ''}`; if (n >= 10 && kinds.has(rk)) continue; kinds.add(rk); n++; const nx = bc.beats[i + 1];
    // (GB-8b the booth's play-by-play runs along the bottom during the play; the result is what must not be up ahead of it)
    const capAt = (t) => { const got = []; scr.text = (str, x, y, ...r) => { if (y > 100 && String(str).length > 8 && !/^\d(ST|ND|RD|TH) & /.test(String(str))) got.push(String(str)); /* (the bug's down and distance is always up, GB-7d: not a result) */ return txt(str, x, y, ...r); }; ch.draw(scr, t); scr.text = txt; return got; };
    const res = capAt(nx?.kind === 'after' ? nx.t + nx.dur * 0.5 : b.t + b.dur * 0.97); if (res.length) shown++; if (b.dur > 2.5 && capAt(b.t + 0.5).some((x) => res.includes(x))) early++; }
  ok(n >= 10 && shown === n && early === 0, `A-8 Grid Iron: every play's result on screen as it ends (${shown} of ${n}), never ahead of the play (${early})`); }
// A-4 no word cut: every string a broadcast draws is whole words (none ends in the start of a word of the game's text
// or its people's names) and inside the picture
{ const fs = await import('fs'), FORM = await import('../js/sport/form.js'), vocab = new Set(), add = (x) => { for (const w of String(x ?? '').match(/[A-Za-z][A-Za-z']*/g) || []) vocab.add(w.toUpperCase()); };
  for (const f of ['../js/text/en.js', ...fs.readdirSync(new URL('../js/content', import.meta.url)).map((x) => `../js/content/${x}`)]) add(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
  for (const sp of ['globall', 'kickball', 'dribblehoops', 'gridiron']) for (let i = 0; i < 12; i++) { try { const tm = FORM.teamOf(sp, i); add(tm?.name); add(tm?.code); for (const p of FORM.squadOf(sp, i) || []) add(p.name); } catch { /* (a league with fewer sides) */ } }
  const known = (w) => vocab.has(w) || vocab.has(w.replace(/'S$/, '')) || vocab.has(w.replace(/S$/, '')), words = [...vocab];
  const cutIn = (str) => { const s = String(str).trim().toUpperCase(), last = s.split(/[^A-Z']+/).filter(Boolean).at(-1); return !!last && last.length >= 2 && !known(last) && (/[A-Z]\.$/.test(s) || words.some((v) => v.length > last.length && v.startsWith(last))); };
  for (const [name, bc, ch] of [['Grid Iron', ...((b) => [b, gridironChannel(b, { teams: [0, 1] })])(GI.broadcast(simOf(GI, 3)))], ['Globall', ...((b) => [b, globallChannel(b, { clubs: [0, 1] })])(G.broadcast(simOf(G, 3)))]]) {
    const scr = screen(TV_W, TV_H), txt = scr.text.bind(scr), bad = new Set();
    scr.text = (str, x, y, c, sc = 1) => { const w = txt(str, x, y, c, sc); if (String(str).trim() && cutIn(str)) bad.add(String(str)); return w; };
    const seen = new Set(); for (const b of bc.beats) { const k = `${b.kind}:${b.scene}:${b.close ?? ''}:${b.call?.key ?? ''}`; if (b.scene === 'ad' || seen.has(k) || !(b.dur > 0)) continue; seen.add(k); for (const t of [b.t + 0.05, b.t + b.dur / 2]) ch.draw(scr, t); } // (TS-12 every kind of beat and every call, at its start and middle)
    ok(bad.size === 0, `A-4 ${name}: no word cut anywhere on the picture (${[...bad].slice(0, 4).join(' | ') || 'none'})`); } }

// The crowd is fixed to its seats, never to the picture: what a stand shows at a spot in the world is the same
// wherever on the screen that spot is drawn (a camera's pan moves the crowd with the stand), near or far
{ const { crowd } = await import('../js/ui/fieldcam.js'); let moved = 0;
  for (let i = 0; i < 400; i++) { const along = (i * 7.31) % 300, h = (i * 3.17) % 12, far = i % 3 ? (i % 5) + 1.2 : false, lively = () => false;
    if (crowd(along, h, far, 3, 5, true, lively, 1) !== crowd(along, h, far, 150, 97, true, lively, 1)) moved++; }
  ok(moved === 0, `the crowd is fixed to the stand, not the picture (${moved} of 400 spots changed with where they were drawn)`); }

// A-13 the graphics never cover what the picture is about: a Lab check for now (docs/TESTING.md TS-11; tools/ui-cover.mjs
// surveys it by comparing pictures, so it is run by hand, not in npm test)

// A-4, B3 the ticker: each call on whole from the lane's right-hand end, after the one before is a gap clear of it;
// none overlapping; a stale small one dropped, a big one never; nothing drawn outside the lane
{ const { crawlPlan, crawl, GAP, SPEED, MAX_LAG } = await import('../js/ui/crawl.js'), { screen } = await import('../js/ui/pix.js');
  const items = [{ t: 0, text: 'GREEN FLAG', pri: 5 }, { t: 1, text: 'ONE PASSES TWO ON THE OUTSIDE', pri: 2 }, { t: 1.5, text: 'THREE PASSES FOUR', pri: 2 }, { t: 2, text: 'FIVE PASSES SIX', pri: 1 }, { t: 2.2, text: 'SEVEN PASSES EIGHT', pri: 1 }, { t: 2.4, text: 'CRASH IN TURN ONE', pri: 6 }];
  const plan = crawlPlan(items, { key: 0, keep: 5 }); let bad = 0;
  plan.forEach((p, k) => { if (p.enter < p.t - 1e-9) bad++; if (k && p.enter < plan[k - 1].enter + (plan[k - 1].w + GAP) / SPEED - 1e-9) bad++; if (p.enter - p.t > MAX_LAG && p.pri < 5) bad++; });
  ok(bad === 0 && plan.some((p) => p.text.startsWith('CRASH')) && plan.length < items.length, `A-4 the ticker queues its calls whole, a gap apart, drops the stale small ones and never a big one (${plan.map((p) => p.text.split(' ')[0]).join(', ')})`);
  // (each call as the crawl notes it: its place and the lane it is clipped to; the clipping on the picture is the Lab's)
  let outside = 0, firstX = new Map(); for (let s = 0; s < 40; s += 0.05) { const sc = screen(160, 120); sc.notes = []; crawl(sc, plan, s, 10, 90, 50, 0); for (const q of sc.notes) if (q.x0 !== 10 || q.x1 !== 90 || q.x > 90 || q.x + q.w < 10) outside++;
    for (const q of sc.notes) if (!firstX.has(q.text)) firstX.set(q.text, q.x); }
  ok(outside === 0 && [...firstX.values()].every((x) => x >= 90 - SPEED * 0.05 - 1), `A-4 each call comes on at the lane's right-hand end, clipped to the lane (${outside} calls off the lane; first seen at ${[...firstX.values()].join(', ')})`); }

// A-6 the desk not one framing: across a show's segments the two-shot, the single on whoever talks (drawn at that size:
// more of the picture is the anchor) and over the shoulder to the screen
{ const P = await import('../js/ui/channels/packing.js'), { screen } = await import('../js/ui/pix.js'), seen = new Set();
  for (let n = 0; n < 40; n++) seen.add(P.deskFrame(0, n * 9.5));
  let threw = null; for (const f of seen) { try { P.studioSet(screen(160, 120), 1, 101, ['hog', 'fox'], ['FINAL', '3-7'], null, { frame: f }); } catch (e) { threw ||= `${f}: ${e.message}`; } }
  ok(seen.size === 3 && !threw, `A-6 the desk's framings vary by segment (${[...seen].join(', ')}), each drawn${threw ? ` (${threw})` : ''}`); } // (the single drawn closer: Lab)

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('ok, broadcast: cameras that hold, stoppages cut away');
