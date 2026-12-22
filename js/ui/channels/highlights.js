// Highlights on the Sports Book's TV (docs/HIGHLIGHTS.md): a moment played again off its own game's broadcast (the
// whole play at speed, then the key instant close up and slowed), the Paradise Sports post-game show a set runs once
// its game is over (commercials, the Paradise Sports open, the desk, the game's replays, then the day's highlights and
// the legacy reel round and round, the anchors between), and the legacy montage a studio show comes back from its
// commercials on. The moments, the story and the legacy are sport/highlights.js; this is the pictures.
import { withChrome, specOf, plainChrome } from './chrome.js';
import { drawFlag } from '../flag.js';
import { ident, logoCentred } from '../station.js';
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth, screen, SAFE_X, SAFE_Y } from '../pix.js';
import { commercial, studioSet, studioWall, centred, packingChannel, bigHead, crowdHead } from './packing.js';
import { globallChannel, cutTo } from './globall.js';
import { kickballChannel } from './kickball.js';
import { dribblehoopsChannel } from './dribblehoops.js';
import { gridironChannel } from './gridiron.js';
import { fastcarChannel } from './fastcar.js';
import { beastChannel, castOf } from './beastrace.js';
import { AD_SECS, ADS, broadcast as pkBroadcast, script as pkScript } from '../../sport/packing.js';
import * as FC from '../../sport/fastcar.js';
import * as BR from '../../sport/beastrace.js';
import * as GL from '../../sport/globall.js';
import * as KB from '../../sport/kickball.js';
import * as DH from '../../sport/dribblehoops.js';
import * as GI from '../../sport/gridiron.js';
import { raceShow as fcShow } from '../../sport/fastcar-broadcast.js';
import { raceShow as brShow } from '../../sport/beastrace-broadcast.js';
import { momentsOf, recapOf, replayOf, matchReelOf, offerLegacy, legacyScore, pickPlays, RACES, isScoring, legacyOf, teamTop } from '../../sport/highlights.js';
import { vaultPeek, vaultGet, vaultWarm } from '../../vault.js';
const SPORTS_AIRED = ['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron', 'fastcar', 'beast'], TEAMLIKE = new Set(['globall', 'kickball', 'dribblehoops', 'gridiron']);
import { DRIVERS } from '../../content/drivers.js';
import { CLUBS, HOME_CLUBS } from '../../content/clubs.js';
import { TEAMS } from '../../content/teams.js';
import { HOOPS } from '../../content/hoopteams.js';
import { GRID } from '../../content/gridteams.js';
import { ANIMALS, PACKERS, rivalsOf } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { costly, ready, lazy, soon, LIVE, turnPoint } from './soon.js';
import { simKey } from '../../played.js';
import { t } from '../../text.js';
import { statsOf } from '../../sport/stats.js';
import { portrait as headShot, framedPortrait } from '../portrait.js';
import { fitWords, sideName } from '../fitwords.js';
import { boxOf } from '../../sport/boxscore.js';
import { LIBRARY } from './libhook.js';
import { sidesOf, lineCard, scoringCard, quartersCard, flowCard, playersCard, teamStatsCard, matchupCard, SCORE_ROWS } from './boxcards.js';
import { shotNote, seen } from '../intents.js';
import * as FORM from '../../sport/form.js';

const up = (s) => String(s).toUpperCase();
// where each sport's picture is, between its bars (the close-up is framed inside it, so a bar is never blown up)
const PIC = { packing: [8, 100], globall: [18, 110], kickball: [10, 84], dribblehoops: [12, 110], gridiron: [18, 110], fastcar: [10, 92], beast: [10, 104] };

// ---------- a game, from what it takes to play it again ----------
// rec: { sport, key, match, who } (match: as the Book keeps it; who: what the sport's channel is handed). A game is
// played again from its seed (Globall's, Kickball's and DribbleHoops' plays are not kept: their seeds play them again).
// A league game for the highlights, played once a run, here or on another core (TV-18): its result and plays, which
// are kept under its own playing's key too, as the sport's script(…, keep) keeps them (playsOf finds them there)
const SCRIPTS = { globall: GL, kickball: KB, dribblehoops: DH, gridiron: GI }, LITE = new Set(['gridiron', 'dribblehoops']);
export const leagueGame = (sport, seed, field) => costly(`script:${sport}:${seed >>> 0}:${JSON.stringify(field)}`, () => (LITE.has(sport) ? SCRIPTS[sport].script(seed, field, false, true) : SCRIPTS[sport].script(seed, field, true)), ['script', sport, seed, field]);
// A team game's plays, kept by the Book without them (match: its seed, strengths and sides): the one playing of it this
// run, the one its result came from (played.js: the Book played it, its set shows it, the highlights cut it)
const SIMS = { globall: GL.simulate, kickball: KB.simulate, dribblehoops: DH.simulate, gridiron: GI.keptSim }; // (Grid Iron's as the save kept it: GL-7)
// (SIM: a game is played once, when its floor opens; RESIMS counts any playing made here after that, which should be none)
export const RESIMS = { n: 0, last: null };
export const playsOf = (sport, m) => { const sides = sport === 'globall' ? GL.sidesOf(m) : m.teams; return costly(simKey(sport, m.seed, m.s, sides), () => { RESIMS.n++; RESIMS.last = sport; return sport === 'globall' ? GL.replay(m) : SIMS[sport](m.seed, m.s, sides); }, ['sim', sport, m.seed, m.s, sides]); };
// (the game's broadcast, made once a run from its playing: costly, kept, ui/channels/soon.js)
// (a game the run keeps cut down (ui/channels/derive.js: today's), or a kept play's footage (the vault): its broadcast
// is what was kept, never made again)
export const showOf = (rec) => rec.cut || rec.footage?.show || costly(`show:${rec.key}`, () => playShow(rec));
function playShow(rec) {
  const m = rec.match;
  switch (rec.sport) {
    case 'packing': return pkBroadcast(m);
    case 'globall': return GL.broadcast({ ...m, ev: m.ev || playsOf('globall', m).ev });
    case 'kickball': return KB.broadcast({ ...m, ev: m.ev || playsOf('kickball', m).ev });
    case 'dribblehoops': return DH.broadcast({ ...m, ev: m.ev || playsOf('dribblehoops', m).ev });
    case 'gridiron': { const full = m.ev ? m : playsOf('gridiron', m); return GI.broadcast({ ...m, ev: full.ev, stats: full.stats }); }
    case 'fastcar': return fcShow(m);
    case 'beast': return brShow(m, m.simSeed, { race: rec.who?.race ?? 0, of: rec.who?.of ?? 1 });
  }
  return null;
}
// the channel for a game's replays (marked Replay; o.cams false: in the match's own cameras, not the replay's); a team
// game's cut down to the clips it plays (cs: [{ t0, t1 }])
export function channelOf(rec, show, cs, o = { replay: true }) { // (cs null: the whole game, as it went out)
  switch (rec.sport) {
    case 'packing': return packingChannel(show, rec.who, o);
    case 'globall': return globallChannel(cs ? cutTo(show, cs) : show, rec.who, o);
    case 'kickball': return kickballChannel(cs ? cutTo(show, cs) : show, rec.who, o);
    case 'dribblehoops': return dribblehoopsChannel(cs ? cutTo(show, cs) : show, rec.who, o);
    case 'gridiron': return gridironChannel(cs ? cutTo(show, cs) : show, rec.who, o);
    case 'fastcar': return fastcarChannel(show, rec.who, o);
    case 'beast': return beastChannel(show, rec.who, o);
  }
  return null;
}
// the names of a game's sides (or runners), as the replays name them
export function namesOf(rec) {
  const w = rec.who || {};
  switch (rec.sport) {
    case 'packing': return w.names || [];
    case 'globall': return (w.clubs || []).map((i) => (CLUBS[i] || CLUBS[0]).name);
    case 'kickball': return (w.teams || []).map((i) => TEAMS[i % TEAMS.length].name);
    case 'dribblehoops': return (w.teams || []).map((i) => HOOPS[i % HOOPS.length].name);
    case 'gridiron': return (w.teams || []).map((i) => GRID[i % GRID.length].name);
    case 'fastcar': return (Array.isArray(w) ? w : []).map((d) => DRIVERS[d]?.name ?? '');
    case 'beast': return (w.runners || []).map((x) => x.name);
  }
  return [];
}
// A game read for its highlights: its moments, its story and its recap, and a channel cut to the clips asked for
// (want(moments, recap) → the moments whose replays it will play). Kept for the few games a show is made of.
const READ = new Map(), KEEP = 4; // (a few games read at once, no more: the day's are held with their playing, today.js)
export function readGame(rec, want = (ms, rc) => rc.clips, had = null) {
  if (!READ.has(rec.key)) {
    const show = had || showOf(rec); if (!show) return null;
    const moments = rec.moments || momentsOf(rec.sport, show), recap = rec.recap || recapOf(rec.sport, show, undefined, moments); // (a cut game: its moments and recap as the whole game gave them)
    READ.set(rec.key, { rec, show, moments, recap, chans: new Map() }); while (READ.size > KEEP) READ.delete(READ.keys().next().value);
  }
  const g = READ.get(rec.key), clips = want(g.moments, g.recap);
  const chan = (ranges, o) => { const ck = `${ranges.map((r) => `${r.t0.toFixed(1)}-${r.t1.toFixed(1)}`).join(',')}|${o.cams}|${o.angle ?? 0}|${o.on ? o.on.map((x) => x.car).join('.') : ''}`; if (!g.chans.has(ck)) { g.chans.set(ck, channelOf(rec, g.show, ranges, o)); while (g.chans.size > 4) g.chans.delete(g.chans.keys().next().value); } return g.chans.get(ck); }; // (a channel draws and remembers every frame it has shown: a few per game, no more)
  return { ...g, clips, ch: chan(clips.map(around), { replay: true }), chan, names: namesOf(rec) };
}
const around = (m) => { const r = replayOf(m); return { t0: Math.min(r.live[0], r.slow?.[0] ?? Infinity) - 0.5, t1: Math.max(r.live[1], r.slow?.[1] ?? 0) + 0.5 }; };
// HL-14 a play seen more than one way: every sport's replay cameras give a game's play its other angle for the slowed
// half (Globall's next camera round the goal, Kickball's other side of the field, Grid Iron's sideline at the field's
// level after the chase camera, Prize Packing and DribbleHoops their replay cameras again; a race's, as its broadcast's
// own replays shoot it: FastCar's chase camera behind the car then the side camera with it, Beast Racing's alongside the
// runner then the tight pan), on the moment's own car or runner
export const ANGLES = new Set(['globall', 'kickball', 'gridiron', 'fastcar', 'beast']);
const onOf = (m) => { const r = around(m); return [{ t0: r.t0, t1: r.t1, car: m.side, kind: m.kind }]; };
export const angleOf = (g, m) => (g && ANGLES.has(g.rec.sport) ? g.chan([around(m)], { replay: true, cams: true, angle: 1, ...(RACES.has(g.rec.sport) ? { on: onOf(m) } : {}) }) : null);
// (and the match's own camera, for a play the replay's cameras do not have: a net camera on the rim); a race's play at
// speed in its replay cameras too (main), the broadcast's own pictures the wide
export const anglesOf = (g, m) => ({ alt: angleOf(g, m), wide: g ? g.chan([around(m)], { replay: true, cams: false }) : null, main: g && RACES.has(g.rec.sport) ? g.chan([around(m)], { replay: true, cams: true, angle: 0, on: onOf(m) }) : null });

// a broadcast cut to the stretches wanted ([{ t0, t1 }]): their beats and a few either side, the match without its
// plays (the cut draws from its beats alone, as globall.js cutTo's do)
export function cutShow(show, wins) {
  const B = show?.beats; if (!B?.length) return show;
  const at = (sec) => { let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= sec) lo = mid; else hi = mid - 1; } return lo; };
  const keep = new Set(); for (const w of wins) { if (!(w.t1 >= w.t0)) continue; for (let i = Math.max(0, at(w.t0) - 3); i <= Math.min(B.length - 1, at(w.t1) + 2); i++) keep.add(i); }
  return { ...show, beats: [...keep].sort((a, b) => a - b).map((i) => B[i]), overlays: [], match: { ...show.match, ev: null } };
}
export const span = (m) => { const r = replayOf(m); return { t0: Math.min(r.live?.[0] ?? m.t0 ?? m.tk - 3, r.slow?.[0] ?? Infinity, m.t0 ?? Infinity) - 0.6, t1: Math.max(r.live?.[1] ?? m.t1 ?? m.tk + 1, r.slow?.[1] ?? 0, m.t1 ?? 0) + 0.6 }; };
// ---------- a replay: the play at speed, then the moment close and slow ----------
// what a moment is called: its biggest tag (a grand slam, a walk-off, a photo finish …) or its kind, and whose it was
// The player who made a play: their name (and team) off the game's sides and the squad index the moment carries (a
// team game), or the packer, driver or runner it was (the side itself). → { player, team, num, animal } (player null
// when the play has no one player: a race's lead change still has its runner)
export function playerOfPlay(rec, m) {
  const w = rec?.who || {}, sport = m.sport, names = namesOf(rec || { sport, who: {} });
  if (sport === 'packing' || RACES.has(sport)) return { player: names[m.side] || null, team: null };
  const ix = sport === 'globall' ? w.clubs?.[m.side] : w.teams?.[m.side], team = names[m.side] || null;
  if (ix == null || m.pl == null || m.pl < 0) return { player: null, team };
  const p = sport === 'kickball' ? KB.playerOf(ix, m.pl) : sport === 'gridiron' ? GI.playerOf(ix, m.pl) : FORM.squadOf(sport, ix)[m.pl];
  return { player: p?.name || null, team, num: p?.num, animal: p?.animal };
}
export function labelOf(m, names, rec = null) {
  const tag = ['nohitter', 'walkoff', 'grandslam', 'buzzer', 'photo', 'shootout', 'outside', 'traffic', 'covered', 'comeback'].find((x) => m.tags?.includes(x));
  const what = tag ? t(`tv.hl.tag.${tag}`) : t(`tv.hl.kind.${m.sport}.${m.kind}`);
  // (the player who made it, then their side: Goal: Pip, Burien Boogeys; a race's runner or a packer by name)
  const pp = rec ? playerOfPlay(rec, m) : null, side = names?.[m.side];
  const who = pp?.player && pp.team ? `${pp.player}, ${pp.team}` : pp?.player || side;
  return up(who ? `${what}: ${who}` : what);
}
// ---------- what a replay is about (HL-12): the ball and the key actors, tracked ----------
// Each sport's channel notes where it drew the ball and each player (pix.js note()); a probe draws a frame and reads
// them. The key actors: a team game's the moment's own side near the ball (the kicker, the shooter, the one on the
// ball: never a defender, but a goalkeeper close to the ball), both packers, a race's runner or car and the one it
// passed, bumped or crashed into. → { ball, key: [{ x, y }], seen (anything noted at all) }
const PROBE = screen(SW, SH); PROBE.clean = true;
export function focusOf(ch, ts, m) {
  PROBE.notes = []; ch.draw(PROBE, ts); const n = PROBE.notes; PROBE.notes = null;
  const [y0, y1] = PIC[m.sport] || [10, 104], inPic = (p) => p.x >= -2 && p.x < SW + 2 && p.y >= y0 - 6 && p.y < y1 + 4;
  const ball = n.find((p) => p.kind === 'ball' && inPic(p)) || null, acts = n.filter((p) => p.kind !== 'ball' && p.kind !== 'goal' && p.kind !== 'part' && p.kind !== 'shot' && p.kind !== 'crawl' && inPic(p));
  let key;
  if (m.sport === 'packing') key = acts;
  else if (RACES.has(m.sport)) { const ids = new Set([m.side, m.other, ...(m.cars || [])].filter((x) => x != null)); key = acts.filter((a) => ids.has(a.side)); }
  else {
    const near = (a) => (ball ? Math.hypot(a.x - ball.x, a.y - ball.y) : 0), mine = acts.filter((a) => a.side === m.side).sort((a, b) => near(a) - near(b));
    key = ball ? mine.filter((a) => near(a) < 48).slice(0, 2) : mine.slice(0, 2);
    const gk = ball && acts.find((a) => a.gk && a.side !== m.side && near(a) < 36); if (gk) key.push(gk);
  }
  return { ball, key, seen: n.length > 0, any: !!ball || key.length > 0 };
}
// HL-13: a clip opens and closes on what it is about: past a lead-up or a run-off where nothing of the play is in the
// picture (a defender alone, the crowd, an empty bit of field) it is cut, so the ball or a key actor is in it within
// HOLD of its start and of its end. A clip with nothing noted at all (a sport's camera that notes nothing) is kept as it is.
export const HOLD = 0.5;
const TRIM = new WeakMap();
export function trimLive(ch, ms, live, step = 0.1) {
  const ck = `${ms.map((m) => m.id).join(',')}|${live[0].toFixed(2)}|${live[1].toFixed(2)}`; let memo = TRIM.get(ch); if (!memo) TRIM.set(ch, (memo = new Map()));
  if (memo.has(ck)) return memo.get(ck);
  turnPoint(); // (a highlight is cut a clip a turn on the page: ui/channels/soon.js)
  const first = ms[0], last = ms.at(-1), span = live[1] - live[0];
  let a = live[0], b = live[1];
  for (let ts = live[0]; ts < Math.min(live[1], first.tk) - 0.2; ts += step) { if (focusOf(ch, ts, first).any) { a = Math.max(live[0], ts - HOLD * 0.7); break; } a = ts + step; }
  for (let ts = live[1]; ts > Math.max(a, last.tk); ts -= step) { if (focusOf(ch, ts, last).any) { b = Math.min(live[1], ts + HOLD * 0.7); break; } b = ts - step; }
  const out = b - a >= Math.min(1.2, span) ? [a, Math.max(b, Math.min(live[1], last.tk + 0.2))] : live;
  if (last.rx && live[1] >= Math.min(last.rx, last.tk + 1) - 1e-6) out[1] = live[1]; // (KB-45 the reaction kept: a shot of the bench is what it is about)
  memo.set(ck, out); return out;
}
// The close-up's framing: a camera that keeps the ball (the prop is what it centres on) with room round it, holding
// still while the ball moves about inside a dead zone (so the picture does not shift about), and keeps the key actors
// in the window, tracked more closely; the zoom is set once for the clip, as close as keeps them all in. A moment
// with nothing noted falls back to where the picture is moving. → { at(t) → [x, y] of the window's corner, zoom }
const MARGIN = 6, DEAD = [0.22, 0.18];
export function framer(ch, m, r) {
  const [y0, y1] = PIC[m.sport] || [10, 104], dt = 1 / 12, fs = [];
  for (let ts = r.slow[0]; ts <= r.slow[1] + 1e-9; ts += dt) { const f = focusOf(ch, ts, m), pts = [...(f.ball ? [f.ball] : []), ...f.key]; fs.push({ ts, f, pts }); }
  const had = fs.filter((x) => x.pts.length);
  if (had.length < fs.length * 0.4) return { at: motionFramer(ch, m.sport, r), zoom: r.zoom };
  // (the zoom: as close as r.zoom, but never so close the key points will not fit, with a margin, in most frames)
  const need = had.map(({ pts }) => { const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y); return Math.min(SW / (Math.max(...xs) - Math.min(...xs) + MARGIN * 2 + 8), (y1 - y0) / (Math.max(...ys) - Math.min(...ys) + MARGIN * 2 + 14)); }).sort((a, b) => a - b);
  const zoom = Math.max(1.25, Math.min(r.zoom, need[Math.floor(need.length * 0.2)])), ww = SW / zoom, wh = SH / zoom;
  const clampC = (c) => [Math.max(ww / 2, Math.min(SW - ww / 2, c[0])), Math.max(y0 + wh / 2, Math.min(Math.max(y0 + wh / 2, y1 - wh / 2), c[1]))];
  const target = (x) => { if (!x.pts.length) return null; const b = x.f.ball; if (b) return [b.x, b.y]; const n = x.pts.length; return [x.pts.reduce((s, p) => s + p.x, 0) / n, x.pts.reduce((s, p) => s + p.y, 0) / n]; };
  let c = clampC(target(had[0])); const path = [];
  for (const x of fs) {
    const tg = target(x);
    if (tg) {
      const want = c.slice();
      for (const k of [0, 1]) { const dz = (k ? wh : ww) * DEAD[k], d = tg[k] - c[k]; if (Math.abs(d) > dz) want[k] = tg[k] - Math.sign(d) * dz; } // (the ball out of the dead zone: the camera follows it back to the zone's edge)
      for (const p of x.f.key) for (const k of [0, 1]) { const half = (k ? wh : ww) / 2 - MARGIN, v = k ? p.y - 4 : p.x; if (v < want[k] - half) want[k] = v + half; if (v > want[k] + half) want[k] = v - half; } // (the actors kept in, with room)
      const ease = 0.45; c = clampC([c[0] + (want[0] - c[0]) * ease, c[1] + (want[1] - c[1]) * ease]);
    }
    path.push([x.ts, [Math.round(c[0] - ww / 2), Math.round(c[1] - wh / 2)]]);
  }
  return { zoom, at: eased(path) };
}
// a camera easing between its samples ([[t, [x, y]]]) → (t) → [x, y]
const eased = (pts) => (ts) => { let i = 0; while (i < pts.length - 1 && pts[i + 1][0] <= ts) i++; const [ta, pa] = pts[i], [tb, pb] = pts[Math.min(pts.length - 1, i + 1)], k = tb > ta ? Math.max(0, Math.min(1, (ts - ta) / (tb - ta))) : 0;
  return [Math.round(pa[0] + (pb[0] - pa[0]) * k), Math.round(pa[1] + (pb[1] - pa[1]) * k)]; };
// (where on the picture things are moving, sampled through the slowed stretch: a cut or a pan in it moves everything,
// and there the close-up holds the middle)
function motionFramer(ch, sport, r) {
  const [y0, y1] = PIC[sport] || [10, 104], ww = Math.round(SW / r.zoom), wh = Math.round(SH / r.zoom), a = screen(SW, SH), b = screen(SW, SH);
  const mid = [Math.round((SW - ww) / 2), Math.round(Math.max(y0, Math.min(y1 - wh, (y0 + y1 - wh) / 2)))], pts = [];
  for (let n = 0; n < 4; n++) {
    const ts = r.slow[0] + ((r.slow[1] - r.slow[0]) * (n + 0.5)) / 4;
    ch.draw(a, ts); ch.draw(b, ts + 0.12);
    // (the moving pixels, counted into an integral image, and the window with the most of them)
    const I = new Int32Array((SW + 1) * (SH + 1)); let moved = 0;
    for (let y = 0; y < SH; y++) for (let x = 0, row = 0; x < SW; x++) { const d = y >= y0 && y < y1 && a.px[y * SW + x] !== b.px[y * SW + x] ? 1 : 0; moved += d; row += d; I[(y + 1) * (SW + 1) + x + 1] = I[y * (SW + 1) + x + 1] + row; }
    const area = SW * (y1 - y0);
    if (moved < 12 || moved > area * 0.35) { pts.push([ts, null]); continue; }
    let best = -1, at = mid;
    for (let y = y0; y + wh <= y1; y += 2) for (let x = 0; x + ww <= SW; x += 2) {
      const s = I[(y + wh) * (SW + 1) + x + ww] - I[y * (SW + 1) + x + ww] - I[(y + wh) * (SW + 1) + x] + I[y * (SW + 1) + x];
      if (s > best || (s === best && Math.abs(x - mid[0]) < Math.abs(at[0] - mid[0]))) { best = s; at = [x, y]; }
    }
    pts.push([ts, at]);
  }
  // (a sample with nothing to go on takes the nearest that had; none had: the middle)
  pts.forEach((p, i) => { if (!p[1]) p[1] = pts.slice(i).find((q) => q[1])?.[1] || pts.slice(0, i).reverse().find((q) => q[1])?.[1] || null; });
  for (const p of pts) p[1] ||= mid;
  // (a camera eases between the samples)
  return eased(pts);
}
// (a close-up is blown up from the game's picture without its broadcast's interface: no bar, tag or call is ever in
// one, HL-14; the close-up carries its own: Replay or Classic, and the Slow mo strip)
const BACK = screen(SW, SH); BACK.clean = true;
// one frame of a moment close up: the broadcast drawn whole, then the window blown up to the picture
function closeUp(scr, ch, ts, corner, zoom) {
  ch.draw(BACK, ts); const [cx, cy] = corner;
  for (let y = 0; y < SH; y++) { const sy = Math.min(SH - 1, cy + Math.floor(y / zoom)); for (let x = 0; x < SW; x++) scr.px[y * SW + x] = BACK.px[sy * SW + Math.min(SW - 1, cx + Math.floor(x / zoom))]; }
}
// What a broadcast is showing, always in the top right corner (HL-14): LIVE (the game as it happens: each sport's own),
// REPLAY (a play of this game again) or CLASSIC (one of the best moments in Paradise Sports' history). A close-up has
// no broadcast interface of its own, so it carries this one.
export function statusTag(scr, sec, kind) {
  const w = up(t(`tv.status.${kind}`)), x = SW - SAFE_X - textWidth(w), y = SAFE_Y, classic = kind === 'classic';
  scr.rect(x - (classic ? 9 : 3), 0, SW - x + (classic ? 9 : 3), y + 7, classic ? W : K); scr.text(w, x, y, classic ? K : W);
  if (classic) { const c = Math.floor(sec * 3) % 2 ? S : K; scr.set(x - 5, y, c); scr.rect(x - 6, y + 1, 3, 1, c); scr.set(x - 5, y + 2, c); scr.set(x - 6, y + 3, c); scr.set(x - 4, y + 3, c); } // (a star)
}
// a label fitted to n characters: whole; else without the side (Goal: Banjo); else cut at a word
export function fitLabel(label, n) {
  if (!label || label.length <= n) return label || '';
  const a = label.split(', ')[0]; if (a.length <= n) return a;
  const w = a.slice(0, n + 1).split(' '); w.pop(); return w.join(' ') || a.slice(0, n);
}
// HL-17 the highlights never paint over the footage or over the game's interface: they ask the game's own overlay to
// show what this use of the play needs (chrome.js): played at speed through the game's channel (atSpeed), or over a
// picture drawn by them (the close-up, slowed: overOnly, the interface alone at the game's moment `at`). A channel
// with no interface of its own for this gets the plain one (the tag and a caption as wide as its words).
function atSpeed(scr, ch, ts, sec, spec) {
  if (ch.chrome) return withChrome(scr, spec, () => ch.draw(scr, ts));
  ch.draw(scr, ts); plainChrome(scr, sec, { ...spec, tag: null, caption: null }); // (its own interface stays, its tag and its words: only whose show it is beside them)
}
function overOnly(scr, ch, at, sec, spec) { if (ch.chrome) withChrome(scr, spec, () => ch.chrome(scr, at)); else plainChrome(scr, sec, spec); }
// A moment as a segment of a show: { kind: 'clip', dur, draw(scr, into, sec) }. tag: a mark top left (the sport, today).
export function clipSeg(ch, m, label, tag = null, alt = null) { // (alt: the play's other angle for its slowed half, angleOf)
  const r0 = replayOf(m), r = { ...r0, live: trimLive(ch, [m], r0.live) }, live = r.live[1] - r.live[0], slow = r.slow ? (r.slow[1] - r.slow[0]) / r.speed : 0; let frame = null;
  return {
    kind: 'clip', dur: live + slow, m, label,
    draw(scr, into, sec) {
      const purpose = tag ? 'station' : 'postgame';
      if (into < live || !r.slow) return atSpeed(scr, ch, r.live[0] + into, sec, specOf(purpose, { tag: 'replay', caption: label, source: tag }));
      const c2 = alt || ch; frame ||= viewOf(c2, m, r);
      const ts = r.slow[0] + (into - live) * r.speed; frame(scr, ts); overOnly(scr, c2, ts, sec, specOf(purpose, { tag: 'slowmo', caption: label, source: tag }));
    },
  };
}
// A classic (HL-14): one of the greatest moments in Paradise Sports, shown close up twice and never in its broadcast's
// interface: the action at speed (from its lead-up to just after it lands), framed on the ball and the key actors
// (HL-12), then its key action slowed (HL-13). o.speed: how much of the play at speed (seconds); o.slow: of the slowed
export const CLASSIC_SPEED = 2.6, CLASSIC_MAX = 7;
export function classicSeg(ch, m, label, o = {}) {
  const ta = m.ta ?? m.tk - 0.5, r = replayOf(m), slow = r.slow || [m.tk - 0.8, m.tk + 0.4], sp = r.speed ?? SLOW_CLASSIC;
  const end = Math.min(m.tk + 0.4, r.live?.[1] ?? m.tk + 0.4), a = Math.max(r.live?.[0] ?? end - 3, o.speed != null ? end - o.speed : Math.max(Math.min(ta - 0.5, end - CLASSIC_SPEED), end - CLASSIC_MAX)), A = end - a; // (the whole action at speed: from just before it (the kick, the snap, the move) to just after it lands)
  let S = (slow[1] - slow[0]) / sp; if (o.slow) S = Math.min(S, o.slow);
  ch = o.main || ch; const ch2 = o.alt || ch; let v1 = null, v2 = null; // (o.alt: the play's other angle, for the slowed half; o.wide: the match's camera, where the replay's have nothing of it)
  return {
    kind: 'classic', dur: A + S, m, label,
    draw(scr, into, sec) {
      const spec = specOf('classic', { caption: label, source: `${t('tv.hl.legacy')} - ${t(`tuner.${m.sport}`)}` }); // (the font has no middle dot)
      if (into < A) { const ts = a + into; v1 ||= viewOf(ch, m, { slow: [a, end], zoom: Math.max(1.5, (r.zoom ?? 2) * 0.8) }, o.wide); v1(scr, ts); return overOnly(scr, ch, ts, sec, spec); }
      const ts = slow[0] + (into - A) * sp; v2 ||= viewOf(ch2, m, { slow, zoom: r.zoom ?? 2 }, o.wide); v2(scr, ts); overOnly(scr, ch2, ts, sec, { ...spec, caption: `${t('tv.hl.slowmo')} - ${label}` }); // (slowed: said in the caption, the tag still the reel's)
    },
  };
}
// HL-14 the play as a close-up shows it: where the sport's replay cameras have the action (the athletes drawn close,
// whole, doing it) the camera's own picture, never blown up; else the picture blown up, framed on the action (HL-12).
// → (scr, ts) draws it
export function viewOf(ch, m, r, wide = null) {
  // (a sport with replay cameras: they are already close, and one blown up again is a dead shot of a few pixels; where
  // they have nothing of the play (no key actor, no ball: a net camera on the rim), the match's own camera, whole)
  if (HAS_REPLAY_CAMS.has(m.sport)) { const c = !wide || camsHave(ch, m) ? ch : wide; return (scr, ts) => closeUp(scr, c, ts, [0, 0], 1); }
  const f = framer(ch, m, r); return (scr, ts) => closeUp(scr, ch, ts, f.at(ts), f.zoom);
}
const SLOW_CLASSIC = 0.4;

// ---------- the match highlights (HL-10) ----------
// Every highlight of a game in order (sport/highlights.js matchReelOf): each play at speed in the match's own cameras,
// and the bigger scoring plays again, slowed, in the replay's cameras (a race's: its broadcast's own replay cameras on the
// moment's car or runner). Opens on its title (the two sides and the score) and closes on the final. → segments
const HAS_REPLAY_CAMS = new Set(['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron', 'fastcar', 'beast']); // (every sport: the races' are their broadcasts' own replay cameras, the chase and the side, alongside and the tight pan)
export const MATCH_TITLE = 3, MATCH_FINAL = 3;
// (whether the replay's cameras have the action in them at moment m: worked out once a channel, and a point a build in
// slices may stop at: ui/channels/soon.js turnPoint)
const CAMS = new WeakMap();
function camsHave(slow, m) {
  let memo = CAMS.get(slow); if (!memo) CAMS.set(slow, (memo = new Map())); const k = `${m.id}|${m.tk}`;
  if (!memo.has(k)) { turnPoint(); const ta = m.ta ?? m.tk - 0.5; memo.set(k, [ta - 0.2, ta, ta + 0.2].filter((x) => focusOf(slow, x, m).any).length >= 2); }
  return memo.get(k);
}
export function matchSegs(g, tag = null, o = {}) { // (o.reel: another reel of the game's plays, as WN-8's full-game highlights; o.head: its title)
  const sport = g.rec.sport, mr = o.reel || matchReelOf(sport, g.show, g.moments), cams = HAS_REPLAY_CAMS.has(sport);
  const ranges = mr.clips.flatMap((c) => [{ t0: c.live[0] - 0.5, t1: c.live[1] + 0.5 }, ...(c.slow ? [{ t0: c.slow.slow[0] - 0.5, t1: c.slow.slow[1] + 0.5 }] : [])]);
  const live = g.chan(ranges, { replay: true, cams: false }), slow = cams ? g.chan(ranges, { replay: true, cams: true, ...(RACES.has(sport) ? { on: mr.clips.filter((c) => c.slow).map((c) => ({ t0: c.slow.slow[0] - 0.5, t1: c.slow.slow[1] + 0.5, car: c.m.side })) } : {}) }) : live, result = resultLine(g.rec, g);
  const head = up(o.head || t('tv.hl.match')), hl = tag; // (the at-speed plays carry the channel's own Replay mark)
  const segs = [fixed('title', MATCH_TITLE, (scr, into, sec) => titleCard(scr, into / MATCH_TITLE, sec, head, result))];
  for (const c of mr.clips) {
    // (HL-12: the replay's camera only where it has the action in it; else close up on the match camera, framed on it)
    const inCams = cams && c.slow && camsHave(slow, c.m);
    const L = trimLive(live, c.ms?.length ? c.ms : [c.m], c.live), lw = L[1] - L[0], sw = c.slow ? (c.slow.slow[1] - c.slow.slow[0]) / c.slow.speed : 0, label = labelOf(c.m, g.names, g.rec), r = c.slow && { ...c.slow, zoom: inCams ? 1 : Math.max(2, c.slow.zoom) };
    let frame = null;
    segs.push({ kind: 'clip', dur: lw + sw, m: c.m, ms: c.ms, slowed: !!c.slow, label, draw(scr, into, sec) {
      const purpose = hl ? 'station' : 'postgame';
      if (into < lw || !r) return atSpeed(scr, live, L[0] + into, sec, specOf(purpose, { tag: 'replay', caption: label, source: hl }));
      const ts = r.slow[0] + (into - lw) * r.speed, spec = specOf(purpose, { tag: 'slowmo', caption: label, source: hl });
      if (r.zoom > 1) { frame ||= framer(live, c.m, r); closeUp(scr, live, ts, frame.at(ts), frame.zoom); overOnly(scr, live, ts, sec, spec); } else atSpeed(scr, slow, ts, sec, spec);
    } });
  }
  segs.push(fixed('final', MATCH_FINAL, (scr, into, sec) => titleCard(scr, into / MATCH_FINAL, sec, t('tv.final'), result)));
  return segs;
}
// A game's match highlights as one segment of a show: { kind: 'match', dur, draw }
export function matchSeg(rec, tag = null) {
  const g = readGame(rec); if (!g) return null;
  const segs = matchSegs(g, tag), r = reel(segs, 0);
  return { kind: 'match', dur: r.length, rec, segs, draw: (scr, into, sec) => r.draw(scr, Math.min(into, r.length - 1e-3)) };
}

// TV-23 a game SportNet's ledger keeps, as a rec: a league game played again from its seed and field as the league played
// it (r.k 'L'), or a Book game from its match as the Book kept it (r.k 'B', its sides r.c), its plays from its seed
export function keptRec(sport, r, key) {
  if (!r || !SCRIPTS[sport]) return null; const as = sport === 'globall' ? 'clubs' : 'teams';
  // (a Globall league match is played as the league plays it: its league's way, r.o; SL-11; always in full, SIM-A)
  if (r.k === 'L' && r.f) return { sport, key, match: r.o && sport === 'globall' ? costly(`script:${sport}:${r.seed >>> 0}:${JSON.stringify(r.f)}:${r.o.league ? 1 : 0}`, () => SCRIPTS.globall.script(r.seed, r.f, true, !!r.o.league)) : leagueGame(sport, r.seed, r.f), who: { [as]: r.f.map((x) => x.club ?? x.team) } };
  if (r.k === 'B' && r.m) return { sport, key, match: r.m, who: { [as]: r.c || r.m.teams || [0, 1], records: r.m.records, forms: r.m.forms, streaks: r.m.streaks } };
  return null;
}
// a Prize Packing bout SportNet keeps (its seed and the two, with their chances), as a rec
export const boutRec = (b, key) => ({ sport: 'packing', key, match: costly(`bout:${b.seed}:${b.f.map((x) => x.name).join('|')}`, () => pkScript(b.seed, b.f.map((x) => ({ p: x.p })))), who: { names: b.f.map((x) => x.name), animals: b.f.map((x) => x.animal) } });
// ---------- the Paradise Sports pieces ----------
// The open: the network's name swept on over the stripes, the sport and what is on under it
function opener(scr, k, sec, sport, what) {
  // (BR-2 the station's ident: the emblem built up, the words wiped on, the light sweeping across; then the show)
  ident(scr, k * 4, sec, up(sport));
  if (k > 0.62) centred(scr, up(what), 84, E);
}
// a two-line strip along the bottom of the desk shot (a first line too long for the strip runs on into the second)
const LINE = 37; // (a strip's line: inside the safe area, BC-23)
export function wrap(s, n = LINE) { const words = up(s).split(' '), out = ['']; for (const w of words) { const l = out.at(-1); if (l && (l + ' ' + w).length > n) out.push(w); else out[out.length - 1] = l ? `${l} ${w}` : w; } return out; }
function strip(scr, a, b) {
  const [a1, a2] = wrap(a), lines = a2 ? [a1, a2] : [a1, b ? up(b) : ''];
  const y = SH - SAFE_Y - 15; scr.rect(0, y - 4, SW, SH - y + 4, K); scr.rect(0, y - 4, SW, 1, E); scr.rect(SAFE_X - 4, y - 3, 2, 17, W); scr.text(lines[0].slice(0, LINE + 1), SAFE_X + 1, y, W); if (lines[1]) scr.text(lines[1].slice(0, LINE + 1), SAFE_X + 1, y + 8, a2 ? W : H);
}
// The desk: the studio wall, the show's screen between the two (the score, or the sport), the anchors talking with
// their hands, and what they are saying along the bottom
function desk(scr, into, sec, cast, screenLines, a, b, shot = null, o = {}) { studioSet(scr, into, sec, cast, screenLines, shot, o); strip(scr, a, b); }
// The game's stats sheet (ST-): a team game's numbers side by side, a race's or a bout's notes; and the player of
// the game (MV-) with their line. Counted from the game as played (sport/stats.js); a race's from its key moments.
function sheetOf(rec, g) {
  const who = rec.who || {}, sport = rec.sport;
  if (RACES.has(sport)) return raceSheet(rec, g);
  return statsOf(sport, rec.match, { clubs: who.clubs, names: who.names });
}
// A race's sheet (ST-5, ST-6; MV-5, MV-6), read off the race run again from its seed: the first three, lead changes,
// FastCar's laps led, cautions, pit stops, retirements and fastest lap; Beast Racing's time, margins and quarters
function raceSheet(rec, g) {
  const sport = rec.sport, nm = (i) => g.names?.[i] ?? `#${i + 1}`, ord = (k) => t(`tv.st.place${k}`);
  if (sport === 'fastcar') {
    const r = FC.replay(rec.match), n = r.n, B = r.finish.b ?? r.B, bs = FC.beatSecs(), bpl = FC.beatsPerLap(), w = r.finish.winner, order = r.finish.order;
    const lead = []; for (let b = 0; b <= B; b += 1) { let best = 0; for (let i = 1; i < n; i++) if (r.D[b * n + i] > r.D[b * n + best]) best = i; lead.push(best); }
    let changes = 0; const led = new Map(); for (let b = 0; b < lead.length; b++) { if (b && lead[b] !== lead[b - 1]) changes++; led.set(lead[b], (led.get(lead[b]) || 0) + 1); }
    const lapsLed = (i) => Math.round((led.get(i) || 0) / bpl);
    // each car's laps: beats between its crossings of the line (every bpl beats' worth of progress at the start)
    const per = r.D[B * n + w] / r.laps, laps = (i) => { const out = []; let last = 0, k = 1; for (let b = 1; b <= B; b++) if (r.D[b * n + i] >= per * k) { out.push((b - last) * bs); last = b; k++; } return out; };
    const best = (i) => Math.min(...laps(i).slice(1)); let fast = { i: w, s: best(w) }; for (const i of order.slice(0, 6)) { const s0 = best(i); if (s0 < fast.s) fast = { i, s: s0 }; }
    let cautions = 0; for (let b = 1; b <= B; b++) if (r.C[b] && !r.C[b - 1]) cautions++;
    const stops = (r.stops || []).reduce((a, x) => a + x, 0), out = (r.wrecks?.length || 0) + (r.crashes?.length || 0);
    const rows = [[t('tv.st.winner'), nm(w)], [ord(2), nm(order[1])], [ord(3), nm(order[2])], [t('tv.st.leads'), changes], [t('tv.st.lapsLed'), `${nm(lead[0] === w ? w : w)} ${lapsLed(w)}`], [t('tv.st.cautions'), cautions], [t('tv.st.stops'), stops], [t('tv.st.out'), out], [t('tv.st.fastest'), `${nm(fast.i)} ${fast.s.toFixed(1)}`]];
    return { rows, mvp: { side: w, name: nm(w), sub: t('tuner.fastcar'), line: [[t('tv.st.time'), `${(B * bs / 60).toFixed(0)}:${String(Math.round((B * bs) % 60)).padStart(2, '0')}`], [t('tv.st.lapsLed'), lapsLed(w)], [t('tv.st.from'), `P${w + 1}`], [t('tv.st.best'), `${best(w).toFixed(1)}s`], [t('tv.st.stops'), r.stops?.[w] ?? 0]], notes: lapsLed(w) >= r.laps - 1 ? [t('tv.st.wire')] : [] } };
  }
  const r = BR.replay(rec.match), f = r.finish, w = f.winner, o = f.official || f.order, n = r.n;
  let changes = 0, prev = -1; for (let b = 0; b <= f.b; b++) { let best = 0; for (let i = 1; i < n; i++) if (r.P[b * n + i] > r.P[b * n + best]) best = i; if (prev >= 0 && best !== prev) changes++; prev = best; }
  const mg = (k) => { const x = BR.marginOf(f.margins?.[o[k]] ?? 0); return typeof x === 'number' ? `${x} ${x === 1 ? 'length' : 'lengths'}` : `a ${x}`; };
  const q = (r.fracs || []).map((x) => x.toFixed(1)).join(' ');
  const rows = [[t('tv.st.winner'), nm(w)], [ord(2), `${nm(o[1])}, ${mg(1)}`], [ord(3), `${nm(o[2])}, ${mg(2)}`], [t('tv.st.leads'), changes], [t('tv.st.time'), `${f.secs?.toFixed(2) ?? '—'}s`], [t('tv.st.quarters'), q]];
  if (f.photo) rows.push([t('tv.st.photo'), t('tv.st.yes')]);
  return { rows, mvp: { side: w, name: nm(w), sub: t('tuner.beast'), line: [[t('tv.st.time'), `${f.secs?.toFixed(2) ?? '—'}s`], [t('tv.st.margin'), mg(1)], [t('tv.st.from'), `#${w + 1}`], [t('tv.st.last4'), r.fracs?.length ? `${(f.secs - r.fracs[r.fracs.length - 1]).toFixed(1)}s` : '—']], notes: f.photo ? [t('tv.st.photo')] : [] } };
}
// ---------- the stats graphics (BR-4: one family) ----------
// Every stats graphic is laid out as a broadcast's: a lit header band, then bands of rows that between them fill the
// picture to its foot. No row is left empty and no space is left over: spare height goes to the rows, so a short sheet
// sits in taller bands and a long one is cut from its end (the rows go least important last).
const FOOT = SH - SAFE_Y + 1, TOP = 15, CL = SAFE_X + 4, CR = SW - SAFE_X - 4; // (the bands' foot; the content's top; text's left and right)
function cardBase(scr, sec, head, sub = '') {
  scr.fill(K); studioWall(scr, sec, { bare: true }); scr.tone(0, 0, SW, SH, 1);
  scr.rect(0, 2, SW, 11, W); scr.rect(0, 13, SW, 1, H); scr.rect(SAFE_X, 4, 2, 7, K);
  scr.text(fitWords(up(head), 24), SAFE_X + 4, 5, K); if (sub) { const s = fitWords(up(sub), 16); scr.text(s, CR - textWidth(s), 5, M); }
}
// items: { h (its least height), grow (takes a share of what is spare), draw(y, h) }, laid out from y0 down to the foot
function fill(items, y0 = TOP, y1 = FOOT) {
  const keep = items.slice(); let need = keep.reduce((a, x) => a + x.h, 0);
  while (need > y1 - y0 && keep.length > 1) { const i = keep.findLastIndex((x) => x.drop !== false); if (i < 0) break; need -= keep[i].h; keep.splice(i, 1); }
  const grow = keep.filter((x) => x.grow), spare = Math.max(0, y1 - y0 - need), each = grow.length ? Math.floor(spare / grow.length) : 0;
  let y = y0; keep.forEach((x, i) => { const h = i === keep.length - 1 ? y1 - y : x.h + (x.grow ? each : 0); x.draw(y, h); y += h; });
}
const mid = (y, h) => y + Math.max(0, Math.floor((h - 5) / 2)); // (5-pixel text centred in a band)
const val = (v) => up(String(v ?? '0').replace(/\s*\((\d+%)\)/, ' $1').replace('—', '-'));
// a band of one row: its tone by its place, a dark line under it to tell it from the next when bands grow tall
function band(scr, y, h, i, c = null) { scr.rect(SAFE_X, y, SW - SAFE_X * 2, h, c ?? (i % 2 ? S : M)); scr.rect(SAFE_X, y + h - 1, SW - SAFE_X * 2, 1, K); }
// a team stat, side by side: one side's figure, what it is, the other's (one figure across the middle when it is the
// game's, not a side's: lead changes)
const GAME_ROWS = new Set(['Lead changes', 'Innings']);
function statRow(scr, r, i, lit) { return { h: 8, grow: true, draw(y, h) { band(scr, y, h, i); const ty = mid(y, h), l = up(r[0]);
  if (lit) scr.rect(SAFE_X, y, 2, h - 1, W);
  if (r.length === 2 || (GAME_ROWS.has(r[0]) && r[1] === r[2])) { const v = val(r[1]); scr.text(fitWords(l, Math.max(6, 34 - v.length)), CL, ty, H); scr.text(v.slice(0, 22), CR - textWidth(v.slice(0, 22)), ty, W); return; }
  const a = val(r[1]).slice(0, 10), b = val(r[2]).slice(0, 10), room = Math.floor((CR - CL - textWidth(a) - textWidth(b) - 8) / 4);
  scr.text(a, CL, ty, W); scr.text(b, CR - textWidth(b), ty, W); centred(scr, fitWords(l, room), ty, H); } }; }
// the column heads of a side-by-side table: the two sides
function sidesRow(scr, names) { return { h: 9, drop: false, draw(y, h) { band(scr, y, h, 0, K); scr.rect(SAFE_X, y + h - 1, SW - SAFE_X * 2, 1, H); const ty = mid(y, h - 1), room = 17;
  const a = sideName(up(names[0] ?? ''), room), b = sideName(up(names[1] ?? ''), room); scr.text(a, CL, ty, W); scr.text(b, CR - textWidth(b), ty, W); } }; }
// the line score: the periods and the totals across, a side a row, the winner's side lit
function boxRows(scr, box, codes, win) {
  const sums = box.heads.length - box.periods, sumW = 13, area = CR - 24 - sums * sumW, colW = Math.min(11, Math.floor(area / box.periods)), x0 = CL + 22, sx = CR - sums * sumW;
  const cx = (j) => (j < box.periods ? x0 + j * colW + Math.floor(colW / 2) : sx + (j - box.periods) * sumW + Math.floor(sumW / 2));
  const cell = (s, j, y, c) => { const v = String(s); scr.text(v, cx(j) - Math.floor(textWidth(v) / 2), y, c); };
  const head = { h: 7, drop: false, draw(y, h) { band(scr, y, h, 0, K); box.heads.forEach((hd, j) => cell(hd, j, mid(y, h - 1), j < box.periods ? E : H)); scr.rect(sx - 3, y, 1, h, S); } };
  const side = (t) => ({ h: 9, drop: false, grow: true, draw(y, h) { band(scr, y, h, t + 1); const ty = mid(y, h), lit = t === win;
    scr.rect(sx - 3, y, 1, h - 1, K); scr.rect(sx - 2, y, CR + 4 - sx, h - 1, lit ? H : S); // (the totals on a band of their own)
    if (lit) scr.rect(SAFE_X, y, 2, h - 1, W); scr.text(sideName(up(codes[t] ?? ''), 5), CL, ty, lit ? W : H);
    box.rows[t].forEach((v, j) => cell(v, j, ty, j >= box.periods ? (lit ? K : W) : W)); } });
  return [head, side(0), side(1)];
}
// the game's leaders, a side's best line each (the leaders in the sheet's own figures): [side, name, what]
function leaderRows(scr, list, codes) {
  if (!list.length) return [];
  const head = { h: 8, draw(y, h) { band(scr, y, h, 0, K); scr.text(up(t('tv.hl.leaders')), CL, mid(y, h - 1), H); } };
  return [head, ...list.map(([side, name, what], i) => ({ h: 8, grow: true, draw(y, h) { band(scr, y, h, i); const ty = mid(y, h), w = up(what).slice(0, 20), room = Math.max(4, Math.floor((CR - CL - 22 - textWidth(w) - 4) / 4));
    scr.text(sideName(up(codes[side] ?? ''), 4), CL, ty, H); scr.text(fitWords(up(name), room), CL + 20, ty, W); scr.text(w, CR - textWidth(w), ty, H); } }))];
}
const n0 = (x) => x || 0;
export function leadersOf(sport, sheet) {
  const P = sheet?.players; if (!P) return [];
  const best = (t, f, ok = () => true) => (P[t] || []).filter((p) => ok(p.line)).sort((a, b) => f(b.line) - f(a.line))[0];
  const out = [];
  for (const t of [0, 1]) {
    if (sport === 'dribblehoops') { const p = best(t, (x) => n0(x.pts)); if (p) out.push([t, p.name, `${n0(p.line.pts)} PTS ${n0(p.line.reb)} REB ${n0(p.line.ast)} AST`]); }
    if (sport === 'gridiron') { const q = best(t, (x) => n0(x.pyd), (x) => x.att); if (q) out.push([t, q.name, `${n0(q.line.cmp)}/${n0(q.line.att)} ${n0(q.line.pyd)} YDS ${n0(q.line.ptd)} TD`]);
      const r = best(t, (x) => Math.max(n0(x.ryd), n0(x.cyd)), (x) => !x.att && (x.car || x.rec)); if (r) out.push([t, r.name, n0(r.line.ryd) >= n0(r.line.cyd) ? `${n0(r.line.car)} CAR ${n0(r.line.ryd)} YDS` : `${n0(r.line.rec)} REC ${n0(r.line.cyd)} YDS`]); }
    if (sport === 'kickball') { const k = best(t, (x) => n0(x.h) * 3 + n0(x.hr) * 6 + n0(x.rbi) * 2, (x) => x.ab); if (k) out.push([t, k.name, `${n0(k.line.h)}-${n0(k.line.ab)}${k.line.hr ? ` ${k.line.hr} HR` : ''} ${n0(k.line.rbi)} RBI`]);
      const r = best(t, (x) => n0(x.outs), (x) => x.outs); if (r) out.push([t, r.name, `${Math.floor(r.line.outs / 3)}.${r.line.outs % 3} IP ${n0(r.line.k)} K ${n0(r.line.r)} R`]); }
    if (sport === 'globall') { for (const p of (P[t] || []).filter((x) => x.line.goals || x.line.assists).sort((a, b) => b.line.goals * 2 + b.line.assists - a.line.goals * 2 - a.line.assists).slice(0, 2)) out.push([t, p.name, `${p.line.goals} G ${p.line.assists} A`]);
      if (!out.some((x) => x[0] === t)) { const k = best(t, (x) => n0(x.saves) * 2 + n0(x.tackles)); if (k) out.push([t, k.name, k.line.saves ? `${k.line.saves} SAVES` : `${n0(k.line.tackles)} TACKLES`]); } }
  }
  // (each side's first, then each side's second, so a short list still has both sides)
  return [...out.filter((x, i) => out.findIndex((y) => y[0] === x[0]) === i), ...out.filter((x, i) => out.findIndex((y) => y[0] === x[0]) !== i)];
}
// the two sides' faces across the top (the tale of the tape; a bout's sheet): each side's star or fighter, named under,
// the sides' codes between them
function facesBlock(scr, sec, faces, codes) { return { h: 58, drop: false, draw(y, h) {
  const fw = 46, fh = h - 10;
  [0, 1].forEach((i) => { const f = faces[i], x = i ? CR - fw : CL; if (!f) { scr.rect(x, y, fw, fh, S); return; } playerFace(scr, x, y + 1, fw, fh - 2, f, sec + i * 0.7);
    scr.rect(x - 1, y + fh, fw + 2, 9, K); const nm = fitWords(up(f.label ?? f.name ?? ''), 11); scr.text(nm, x + Math.floor((fw - textWidth(nm)) / 2), y + fh + 2, W); });
  const cx = SW / 2, a = sideName(up(codes[0] ?? ''), 8), b = sideName(up(codes[1] ?? ''), 8);
  scr.rect(CL + fw + 4, y, CR - CL - fw * 2 - 8, h - 1, K);
  const room = CR - CL - fw * 2 - 10, sc = Math.max(textWidth(a, 2), textWidth(b, 2)) <= room ? 2 : 1;
  scr.text(a, Math.round(cx - textWidth(a, sc) / 2), y + 8, W, sc); centred(scr, up(t('tv.hl.vs')), y + Math.floor(h / 2) - 2, E); scr.text(b, Math.round(cx - textWidth(b, sc) / 2), y + h - 12 - 5 * sc, W, sc); } }; }
// The stats sheet (ST-) and the tale of the tape (PG-2): o.codes the sides' short names, o.box a line score, o.faces
// the two faces across the top, o.leaders the game's leaders, o.sub the sport
function statsCard(scr, k, sec, sheet, names, head = t('tv.hl.stats.head'), o = {}) {
  cardBase(scr, sec, head, o.sub);
  const two = sheet.rows[0]?.length === 3, codes = o.codes?.every(Boolean) ? o.codes : names.map((n) => { const u = up(String(n ?? '')); return u.length <= 8 ? u : u.split(' ')[0].slice(0, 8); });
  const box = o.box, covered = new Set(box?.covers || []), rows = sheet.rows.filter((r) => !covered.has(r[0])), lit = Math.min(rows.length - 1, Math.floor(k * rows.length * 1.15));
  const items = [];
  if (o.faces) items.push(facesBlock(scr, sec, o.faces, codes));
  if (box) items.push(...boxRows(scr, box, codes, o.win));
  else if (two && !o.faces) items.push(sidesRow(scr, names.map((n) => (String(n).length <= 17 ? n : null)).map((n, i) => n ?? codes[i])));
  rows.forEach((r, i) => items.push(statRow(scr, r, i, i === lit)));
  // (the leaders only where the rows leave room for a line a side)
  const used = items.reduce((a, x) => a + x.h, 0), spare = FOOT - TOP - used, L = o.leaders || [];
  if (spare >= 24 && L.length) items.push(...leaderRows(scr, L.slice(0, Math.floor((spare - 8) / 8)), codes));
  fill(items);
}
// The player of the game (MV-): their face and shirt on the left (MV-8) over their number and position, their line
// beside it, against the league's average at their position where the sport keeps one (MV-9); a mark of the day
// (a hat trick, a 100-yard rusher) as the last band
function mvpCard(scr, k, sec, mvp) {
  cardBase(scr, sec, mvp.head || t('tv.hl.mvp'), mvp.code || '');
  const fx = CL - 2, fw = 50, fy = TOP + 2, fh = 66;
  playerFace(scr, fx, fy, fw, fh, mvp, sec);
  const py = fy + fh + 2; scr.rect(fx - 1, py, fw + 2, FOOT - py, K); scr.rect(fx - 1, py, fw + 2, 1, H);
  const num = mvp.num != null ? `#${mvp.num}` : '', pos = up(mvp.pos || '');
  if (num) scr.text(num, fx + Math.floor((fw - textWidth(num, 2)) / 2), py + 4, W, 2);
  const sub2 = up([pos, mvp.code].filter(Boolean).join(' ') || (mvp.animal && !mvp.num ? t(`packing.animal.${mvp.animal}`) : mvp.sub) || ''); const sub2f = fitWords(sub2, 12); scr.text(sub2f, fx + Math.floor((fw - textWidth(sub2f)) / 2), num ? py + 17 : mid(py, FOOT - py), H);
  const x0 = fx + fw + 6, right = CR, nm = fitWords(up(mvp.name), 11), big = textWidth(nm, 2) <= right - x0;
  scr.rect(x0 - 2, TOP, right - x0 + 6, 21, K); scr.text(nm, x0, TOP + 3, W, big ? 2 : 1); scr.text(fitWords(up(mvp.sub || ''), Math.floor((right - x0) / 4)), x0, TOP + 15, H);
  const avg = !!mvp.avg, vx = avg ? right - 22 : right, lines = mvp.line.slice(0, 6), litAt = Math.min(lines.length - 1, Math.floor(k * lines.length * 1.15)), w = right - x0 + 6;
  const row = (y, h, i, bg) => { scr.rect(x0 - 2, y, w, h, bg); scr.rect(x0 - 2, y + h - 1, w, 1, K); };
  const items = [];
  if (avg) items.push({ h: 7, drop: false, draw(y, h) { row(y, h, 0, K); const a = up(t('tv.mv.today')), b = up(t('tv.mv.lg')); scr.text(a, vx - textWidth(a), mid(y, h - 1), E); scr.text(b, right - textWidth(b), mid(y, h - 1), E); } });
  lines.forEach(([l, v, lg], i) => items.push({ h: 8, grow: true, draw(y, h) { row(y, h, i, i % 2 ? S : M); const ty = mid(y, h); if (i === litAt) scr.rect(x0 - 2, y, 2, h - 1, W);
    const vv = val(v), room = Math.floor((vx - textWidth(vv) - 4 - x0) / 4); scr.text(fitWords(up(String(l)), room), x0, ty, H); scr.text(vv, vx - textWidth(vv), ty, W);
    if (avg) { const ll = lg == null ? '-' : typeof lg === 'number' ? (lg >= 10 ? lg.toFixed(0) : lg.toFixed(1)) : String(lg); scr.text(ll, right - textWidth(ll), ty, H); } } }));
  const note = (mvp.notes || [])[0]; if (note) items.push({ h: 10, drop: false, draw(y, h) { row(y, h, 0, W); const s = fitWords(up(note), Math.floor(w / 4) - 1); scr.text(s, x0 - 2 + Math.floor((w - textWidth(s)) / 2), mid(y, h), K); } });
  fill(items, TOP + 22);
}
// The day's results (HL-8): every game on the Book's wall that has finished today as a scoreboard does it: the sport
// and FINAL (and what it is remembered for), then the two sides and their scores, the winner lit; a race its winner.
// The games share the picture between them: one game sits big, five sit tight.
function resultsCard(scr, k, sec, rows) {
  cardBase(scr, sec, t('tv.hl.results'));
  const list = rows.slice(0, 5), h0 = Math.floor((FOOT - TOP) / list.length);
  list.forEach((r, i) => { const y = TOP + i * h0, h = i === list.length - 1 ? FOOT - y : h0, big = h >= 34;
    scr.rect(SAFE_X, y, SW - SAFE_X * 2, h, i % 2 ? S : M); scr.rect(SAFE_X, y + h - 1, SW - SAFE_X * 2, 1, K); scr.rect(SAFE_X, y, 2, h - 1, W);
    scr.rect(SAFE_X + 2, y, SW - SAFE_X * 2 - 2, 8, K); scr.text(fitWords(up(r.sport), 22), CL, y + 2, H);
    const f = up(r.flag || t('tv.final')), fw = textWidth(f) + 4; scr.rect(CR + 1 - fw, y + 1, fw, 7, r.flag ? W : K); scr.text(f, CR + 3 - fw, y + 2, r.flag ? K : E);
    const body = y + 8, bh = h - 9, sc = big ? 2 : 1;
    if (r.sides) { const two = bh >= 15 || big, line = (j, yy) => { const [code, score] = r.sides[j], lit = j === r.win, c = lit ? W : H, s = String(score), nm = sideName(up(code), 20), ns = textWidth(nm, sc) + textWidth(s, sc) + 8 <= CR - CL - 2 ? sc : 1;
        scr.text(nm, CL + 2, yy + (sc - ns) * 2, c, ns); scr.text(s, CR - textWidth(s, sc), yy, c, sc); if (lit) scr.rect(CL - 2, yy, 2, 5 * sc, W); };
      if (two) { const gap = Math.floor((bh - 10 * sc) / 3); line(0, body + gap); line(1, body + gap * 2 + 5 * sc); }
      else { const s = fitWords(up(r.line), 36); scr.text(s, CL, mid(body, bh), W); } }
    else if (r.places?.length === 3 && bh >= 24) { const step = Math.floor(bh / 3); r.places.forEach(([k2, nm, by2], j) => { const yy = body + j * step + Math.floor((step - 5) / 2), c = j ? H : W;
        scr.text(k2, CL + 2, yy, j ? H : W); scr.text(fitWords(up(nm), 18), CL + 10, yy, c); if (by2) { const b2 = fitWords(up(by2), 12); scr.text(b2, CR - textWidth(b2), yy, H); } }); }
    else { const s = fitWords(up(r.line), big ? 18 : 36); scr.text(s, Math.round(SW / 2 - textWidth(s, sc) / 2), mid(body, bh) - (sc - 1) * 2, W, sc); } });
}
// A player's face in a box (MV-8): their portrait (ui/portrait.js), the one every graphic uses: their own animal's head
// in the round on their own body in their side's kit and pattern, the number on the shirt, a breath and a glance
export function playerFace(scr, x, y, w, hgt, p, sec) { framedPortrait(scr, x, y, w, hgt, p, sec); }
// who a named player of a game is: their animal, number and kit (the squads; a packer's own animal; a race's winner
// has none of these: a plain card)
export function whoIs(rec, side, name) {
  const w = rec.who || {}, sport = rec.sport;
  if (sport === 'packing') return { sport, animal: w.animals?.[side], kit: { shirt: side ? 'dark' : 'light' } };
  const ix = sport === 'globall' ? w.clubs?.[side] : w.teams?.[side], tm = ix == null ? null : FORM.teamOf(sport, ix), pl = FORM.squadOf(sport, ix ?? 0).find((x) => x.name === name);
  return pl ? { sport, animal: pl.animal, num: pl.num, kit: tm?.kit, team: ix, pos: FORM.posOf(sport, ix, name) } : { sport, kit: tm?.kit };
}
// the player of the game for the card: who they are (MV-8), and their line against their position's (MV-9) where the
// sheet has their line, else the sheet's own
export function mvpOf(rec, sheet, head = null) {
  const m = sheet.mvp, me = whoIs(rec, m.side, m.name), pl = sheet.players?.[m.side]?.find((x) => x.name === m.name), vs = pl && me.pos ? againstLeague(rec.sport, me.pos, pl.line) : [];
  return { ...m, ...me, head, ...(vs.length >= 2 ? { line: vs, avg: true } : {}) };
}
// a player's line against the league's average at their position (MV-9): [[label, today, league a game]]
function againstLeague(sport, pos, line) {
  const avg = FORM.leagueAvg(sport, pos), keys = FORM.SHOWN[sport]?.[pos] || [];
  return keys.filter((k) => line[k] != null).map((k) => [t(`run.prop.stat.${sport}.${k}`), line[k], avg[k] ?? 0]);
}
// The pregame (docs/BOOKIE.md, PG-1, PG-2): before the game's own opening, the Paradise Sports desk sets it up, the
// storylines read off the league as it stands (o.lines: what they say, two at a time), then the tale of the tape (o.rows:
// each side's record, home or road record and form, side by side). → a channel piece { dur, draw(scr, sec) }
export const PRE_DESK = 9, PRE_CARD = 6, PRE_KEY = 4, PRE_ANTHEM = 6, PRE_STATS = 7, PRE_MATCHUP = 5;
// The pregame (docs/BOOKIE.md, PG-1 … PG-6): before the game's own opening (its commercials, then the start), the
// Paradise Sports desk sets it up, the storylines read off the league as it stands (o.lines, two at a time); the tale of
// the tape (o.rows, side by side); each side's key players warming up, close up on the big screen with their season
// (o.keys: [{ side, name, num, animal, kit, say }], PG-3, DK-4); the last game each side played, its best moment (o.recent:
// recs, PG-4); and the anthem, both sides lined up (PG-5). → a channel piece { dur, segs, draw(scr, sec) }
export function pregameShow(o) {
  const rng = new RNG((o.seed >>> 0) || 1), cast = [rng.pick(ANIMALS), rng.pick(ANIMALS)], lines = o.lines.length ? o.lines : [''], deskSecs = Math.max(PRE_DESK, Math.ceil(lines.length / 2) * 3.5), per = deskSecs / Math.ceil(lines.length / 2); // (each pair of lines up three and a half seconds at least, long enough to read)
  const codes = o.names.map((n) => up(String(n)).split(' ').pop().slice(0, 7)), screenWords = o.names.length === 2 ? [codes[0], t('tv.pg.vs', { b: codes[1] })] : [t(`tuner.${o.sport}`)];
  // (SS-2, SS-3 the screens either side: each side's key player before the match; while one is talked about, them on
  // one side and their side's name on the other)
  const keyOf = (side) => (o.keys || []).find((p) => p.side === side && p.animal) || o.stars?.[side], faceOf = (p) => (p ? { sport: o.sport, animal: p.animal, num: p.num, kit: p.kit, label: String(p.name).split(' ').pop() } : null);
  const preFaces = { faces: [faceOf(keyOf(0)), faceOf(keyOf(1))] };
  const segs = [fixed('desk', deskSecs, (scr, into, sec) => { const k = Math.min(Math.floor(into / per), Math.ceil(lines.length / 2) - 1); desk(scr, into, sec, cast, screenWords, lines[k * 2] || '', lines[k * 2 + 1] || '', null, preFaces); }),
    fixed('tape', PRE_CARD, (scr, into, sec) => statsCard(scr, into / PRE_CARD, sec, { rows: o.rows }, o.names, t('tv.pg.tape'), { codes: o.codes, sub: t(`tuner.${o.sport}`), faces: o.stars?.some(Boolean) ? [0, 1].map((i) => (o.stars[i] ? { sport: o.sport, ...o.stars[i], label: sideName(up(String(o.stars[i].name)), 11) } : null)) : null }))];
  // PG-8, PG-9 the two sides' numbers a game with their league ranks, then the key matchups by position (the three
  // with the league's best in them), each the two players close up against the league's average there
  const pv = o.preview, sides = sidesOf(o.sport, o.who || {});
  if (pv) { segs.push(fixed('teamstats', PRE_STATS, (scr, into, sec) => teamStatsCard(scr, into / PRE_STATS, sec, pv, sides, o.names)));
    for (const mu of pv.matchups.slice(0, 3)) segs.push(fixed('matchup', PRE_MATCHUP, (scr, into, sec) => matchupCard(scr, into / PRE_MATCHUP, sec, pv, mu, sides, o.names))); }
  for (const p of (o.keys || []).map((k) => ({ sport: o.sport, ...k }))) {
    // the side warming up on the field, the player named under it with their season and close up in the corner (PG-3),
    // then the desk talking about them with the close-up on the big screen (DK-4)
    const field = o.field || warmFrom(o.recent?.[p.side]);
    if (field) segs.push(fixed('warm', PRE_KEY, (scr, into, sec) => warmUp(scr, into, sec, field, p, o.names[p.side])));
    segs.push(fixed('key', PRE_KEY, (scr, into, sec) => desk(scr, into, sec, cast, [], t('tv.pg.warm', { name: p.name, team: o.names[p.side] }), p.say, (s2, s) => portrait(s2, s, p), { faces: p.side ? [null, faceOf(p)] : [faceOf(p), null] })));
  }
  // (PG-10 each key player's best plays on record, their top ten; each side's best this season, its top fifty, two
  // of them, the less aired first; then its last game's best)
  for (const p of o.keys || []) segs.push(...bestReel(o.sport, 1, { players: [[o.names[p.side] || '', p.name]] }, t('tv.pv.keyplays', { name: p.name }), o.names[p.side] || ''));
  if (o.names?.length === 2) for (const nm of o.names) segs.push(...bestReel(o.sport, 2, { teams: [nm] }, t('tv.pv.teamplays', { team: nm }), ''));
  for (const rec of (o.recent || []).filter(Boolean)) { const d = readGame(rec, (ms) => ms.filter((m) => m.kind !== 'celebrate').sort((a, c) => legacyScore(c) - legacyScore(a)).slice(0, 1)); if (d) for (const m of d.clips) segs.push(clipSeg(d.ch, m, labelOf(m, d.names, d.rec), up(t('tv.pg.last')), angleOf(d, m))); }
  if (o.names.length === 2 && o.sport !== 'dribblehoops') segs.push(fixed('anthem', o.anthemSecs ?? PRE_ANTHEM, // (DribbleHoops has its own, in the building with both benches: DB-37)
     (scr, into, sec) => (o.anthem ? o.anthem(scr, into / (o.anthemSecs ?? PRE_ANTHEM), sec) : anthemCard(scr, into / PRE_ANTHEM, sec, o))));
  let at = 0; for (const g of segs) { g.t = at; at += g.dur; }
  return { dur: at, segs, draw(scr, sec, wall = sec) { const g = segs.find((x) => sec < x.t + x.dur) || segs[segs.length - 1]; g.draw(scr, sec - g.t, wall); } };
}
// A side coming out onto the field in a finished game (Globall's walk-out, Kickball's fielders running out,
// DribbleHoops' tip), looping: the pregame's warm-up picture (PG-3). Never the game about to be played (WV-6).
function warmFrom(rec) {
  const g = rec && readGame(rec, () => []), b = g?.show?.beats?.find((x) => x.scene === 'walk' || x.move === 'take' || x.kind === 'tip'); if (!b) return null;
  const len = Math.max(1, b.dur || 1), ch = g.chan([{ t0: b.t, t1: b.t + len }], {}); if (!ch?.draw) return null;
  return (scr, s) => ch.draw(scr, b.t + (s % len));
}
// A player close up (DK-4): their portrait filling the picture (ui/portrait.js), the name along the bottom
function portrait(scr, sec, p) {
  headShot(scr, 0, 0, SW, 104, p, sec);
  scr.rect(0, 104, SW, 16, K); centred(scr, up(p.name).slice(0, 30), 108, W);
}
// the warm-up on the field: the game's own picture, the player's head in a box in the corner, the name and season under it
function warmUp(scr, into, sec, field, p, team) {
  try { field(scr, into); } catch { scr.fill(M); }
  scr.rect(4, 70, 34, 34, K); headShot(scr, 5, 71, 32, 32, p, sec);
  scr.rect(0, 104, SW, 16, K); scr.text(up(t('tv.pg.warmup')), 3, 106, H); const n = up(`${p.num != null ? `#${p.num} ` : ''}${p.name} - ${team}`).slice(0, 26); scr.text(n, SW - textWidth(n) - 3, 106, W);
  centred(scr, up(p.say || '').slice(0, 38), 113, E);
}
// The anthem (PG-5): the crowd on its feet, the Paradise banner flying over the ground, both sides named either side
function anthemCard(scr, k, sec, o) {
  scr.fill(S); scr.rect(0, 0, SW, 40, M);
  for (let r = 0; r < 5; r++) for (let x = 4 + (r % 2) * 5; x < SW; x += 10) crowdHead(scr, x, 50 + r * 11 - (Math.sin(sec * 3 + x * 0.3 + r) > 0.6 ? 1 : 0), ANIMALS[(x * 7 + r * 5) % ANIMALS.length], (x + r) % 2 ? 1 : -1, 1, true);
  // the flag: the league's, flying from its pole over the stand (ui/flag.js, as Globall's anthem)
  drawFlag(scr, 26, 4, 96, 36, sec, { poleTo: 46 });
  scr.rect(0, 104, SW, 16, K); centred(scr, up(t('tv.pg.anthem')), 106, W); centred(scr, up(`${o.names[0]} · ${o.names[1]}`).slice(0, 38), 113, H);
}
// A section's title card: what is coming up, over the network's stripes
function titleCard(scr, k, sec, a, b) {
  // (BR-4 one family of titles: the station's bands of light, the title between two rules, the logo over it)
  scr.fill(K); for (let i = 0; i < 6; i++) scr.rect(0, 30 + i * 10, Math.round(SW * Math.min(1, k * 3 + i * 0.1)), 4, i % 2 ? S : M);
  scr.rect(0, 46, SW, 26, K); scr.rect(0, 46, SW, 1, W); scr.rect(0, 71, SW, 1, W);
  scr.text(up(a), Math.round((SW - textWidth(up(a), 2)) / 2), 49, W, 2); if (b) centred(scr, up(b), 64, H);
  logoCentred(scr, 14, 'small');
}

// ---------- a show of segments, round and round from a point ----------
// segs: [{ kind, dur, draw(scr, into, sec) }]; loopFrom: where it goes round again from (its first part plays once)
export function reel(segs, loopFrom = 0) {
  let at = 0; for (const g of segs) { g.t = at; at += g.dur; }
  const total = at, from = segs[loopFrom]?.t ?? 0, loop = Math.max(1, total - from);
  return {
    total: Infinity, segs, length: total,
    draw(scr, sec) {
      const s = sec < total ? Math.max(0, sec) : from + ((sec - from) % loop);
      let lo = 0; while (lo < segs.length - 1 && segs[lo + 1].t <= s) lo++;
      const g = segs[lo]; g.draw(scr, s - g.t, sec);
    },
  };
}
const adSeg = (ads) => ({ kind: 'ad', dur: AD_SECS, ads, draw(scr, into, sec) { commercial(scr, this, into / this.dur, sec); } });
const fixed = (kind, dur, f) => ({ kind, dur, draw: f });
function adReel(rng) { let pool = []; return () => { if (pool.length < 3) pool = rng.shuffle([...Array(ADS).keys()]); return adSeg(pool.splice(0, 3)); }; }

// ---------- the legacy montage (HL-7) ----------
// Coming back from the commercials: the best moments ever aired, cut quick and slowed (this sport's, or every
// sport's when this one has fewer than two), then the network's name. → a segment, or null with nothing kept yet
export const BUMPER_SPEED = 0.9, BUMPER_SLOW = 1.3, BUMPER_LOGO = 1.6;
// The classics kept (HL-6), best first: a sport's, or every sport's (sport null): a reel for each sport and one for the
// whole of Paradise Sports. At most `games` games, so one great game does not fill it. → [{ e, d (the game read) }]
export function classicsOf(sport = null, n = 4, games = 3, o = {}) {
  // (round the library's best, the less aired first, so the reel cycles: HL-6; o: pickPlays' teams, players, mode)
  const out = [];
  for (const e of pickPlays(sport, n * 2, { games, ...o })) { if (out.length >= n) break; const d = playOfLibrary(e); if (d) out.push({ e, d }); }
  return out;
}
// A kept play read from its footage (the vault's clip:<id>, cut when its game was played): never its game played again.
// Not to hand yet (not warmed): nothing, this time; warmLibrary reads them ahead.
export function playOfLibrary(e) {
  const f = vaultPeek(`clip:${e.id}`); if (!f?.show) { if (f === undefined) vaultGet(`clip:${e.id}`); return null; }
  return readGame({ ...(e.rec || { sport: e.sport }), sport: e.sport, key: `clip:${e.id}`, footage: f, moments: [e.m], recap: { clips: [e.m], story: null } }, () => [e.m], f.show); // (the play is its one moment: the footage is only its stretch)
}
// the library's plays a floor's shows may air, read ahead (every sport's classics, and the best of the sides on the Book)
export function warmLibrary(teams = []) {
  const ids = SPORTS_AIRED.flatMap((sp) => legacyOf(sp).map((e) => e.id)).concat(teams.flatMap(([sp, tm]) => teamTop(sp, tm).slice(0, 6).map((e) => e.id)));
  return vaultWarm(ids.map((id) => `clip:${id}`));
}
// a title and up to n of the library's top plays (o: pickPlays' teams or players), each close up then slowed: a key
// player's best, a side's best this season, the player of the game's (PG-10, PO-10); nothing when there are none
function bestReel(sport, n, o, title, sub, secs = 2) {
  const xs = classicsOf(sport, n, n, o); if (!xs.length) return [];
  return [fixed('title', secs, (scr, into, sec) => titleCard(scr, into / secs, sec, title, sub)), ...xs.map(({ e, d }) => classicSeg(d.ch, e.m, labelOf(e.m, d.names, d.rec), { slow: 3, ...anglesOf(d, e.m) }))];
}
// HL-16 the studio shows' highlights from around the league are the league's own top plays (the library's, the less
// aired first, so the shows cycle through them), as clips for a studio's rundown: { kind: 'hl', dur, from, ch, label }
LIBRARY.clips = (sport, n) => libraryClips(sport, n);
export function libraryClips(sport, n) { return classicsOf(sport, n, n).map(({ e, d }) => ({ kind: 'hl', dur: Math.max(1.6, (e.m.t1 ?? e.m.tk + 1) - (e.m.t0 ?? e.m.tk - 2)), from: e.m.t0 ?? e.m.tk - 2, ch: d.ch, label: labelOf(e.m, d.names, d.rec) })); }
// The classics reel as segments (HL-14): each a classic, close up at speed then slowed (o: classicSeg's)
export const classicsReel = (sport = null, n = 4, o = {}) => classicsOf(sport, n).map(({ e, d }) => classicSeg(d.ch, e.m, labelOf(e.m, d.names, d.rec), { ...anglesOf(d, e.m), ...o }));
// Coming back from the commercials (HL-7): the best moments ever aired, each a quick classic (the action close up at
// speed, then slowed; this sport's, or every sport's when this one has fewer than two), then the network's name
export function legacyMontage(sport, n = 4) {
  let cuts = classicsReel(sport, n, { speed: BUMPER_SPEED, slow: BUMPER_SLOW }); if (cuts.length < 2) cuts = classicsReel(null, n, { speed: BUMPER_SPEED, slow: BUMPER_SLOW });
  if (!cuts.length) return null;
  const r = reel(cuts, 0), at = r.length;
  return {
    kind: 'bumper', dur: at + BUMPER_LOGO, shots: cuts,
    draw(scr, into, sec) {
      if (into >= at) return opener(scr, Math.min(1, 0.5 + (into - at) / BUMPER_LOGO), sec, t('tv.hl.legacy'), t(`tuner.${sport}`));
      r.draw(scr, into); const i = cuts.findIndex((c) => into < c.t + c.dur);
      if (into - cuts[Math.max(0, i)].t < 0.1) scr.fill(i % 2 ? H : W); // (the cut: a white flash)
    },
  };
}
// A sport's show before the bet (its studio, FastCar's qualifying, Beast Racing's paddock) with the highlights
// cycling through it (HL-7, HL-11): after each of its commercial breaks, the legacy montage, then the match highlights
// of a game (the next of `games`, round and round: recs, or a function giving them, built when first wanted), then the
// show again where it left off. The show's own clock only runs while it is on. A game is read during the break before
// it, so the reading falls in the commercials. → a channel (the show itself, with no break to come back from)
let shows = 0;
export function withHighlights(ch, sport, games = []) {
  const show = ch?.segs ? ch : ch?.show, segs = show?.segs; if (!segs?.length) return ch;
  const ads = segs.filter((g) => g.kind === 'ad').map((g) => g.t + g.dur); if (!ads.length) return ch;
  const end = segs.at(-1).t + segs.at(-1).dur, from = show.loopFrom ?? 0, len = show.loopLen ?? end - from;
  // (the end of the next commercial break after b on the show's own clock, through its loop)
  const nextBreak = (b) => { const first = ads.find((e) => e > b + 1e-6); if (first != null && (b < end || len <= 0)) return first;
    const lap = Math.max(0, Math.floor((b - from) / len)), loop = ads.filter((e) => e > from);
    for (let k = lap; k < lap + 3; k++) for (const e of loop) { const x = e + k * len; if (x > b + 1e-6) return x; } return Infinity; };
  // (the games between the breaks are played out a slice at a time, ahead of the break they follow, never in the
  // frame being drawn: ui/channels/soon.js. One not made yet when its break ends waits for the next.)
  let n = 0, warmed = null, mont = null; const made = new Map(), id = ++shows;
  const recs = lazy(`hl:${id}:games`, () => (typeof games === 'function' ? games() : games) || []);
  const gameSeg = (k) => { const r = recs(); if (!r?.length) return null; const rec = r[k % r.length]; if (!made.has(rec.key)) made.set(rec.key, lazy(`hl:${rec.key}`, () => matchSeg(rec))); return made.get(rec.key)(); };
  const montage = () => { const m = mont ?? ready(`hl:montage:${sport}`, () => legacyMontage(sport)); mont = null; return m; };
  // (where it is: the show from base, or the pieces between two stretches of it)
  let st = null;
  // (a show with an overlay runs on under the pieces, its clock never stopped, its overlay drawn over them: FastCar's
  // qualifying, whose session goes on while the set shows replays; FQ-6)
  const live = typeof ch?.overlay === 'function';
  const reset = () => { st = { at: 0, base: 0, until: nextBreak(0), pieces: null, i: 0, p0: 0 }; n = 0; }; // (from the start: the first game first again)
  const between = () => { const out = [], mont = montage(); if (mont) out.push(mont); const g = gameSeg(n); if (g) { n++; out.push(g); } return out; };
  const out = {
    ...ch, total: Infinity, inner: ch,
    advance(sec) {
      if (!st || sec < st.at) reset();
      for (let guard = 0; guard < 50; guard++) {
        if (!st.pieces) { const upTo = st.at + (st.until - st.base); if (sec < upTo) break; st.base = st.until; st.at = upTo; st.p0 = upTo; st.pieces = between(); st.i = 0; if (!st.pieces.length) { st.pieces = null; st.until = nextBreak(st.base); } continue; }
        const p = st.pieces[st.i]; if (sec < st.at + p.dur) break;
        st.at += p.dur; st.i++; if (st.i >= st.pieces.length) { st.pieces = null; if (live) st.base += st.at - st.p0; st.until = nextBreak(st.base); }
      }
      return st;
    },
    draw(scr, sec) {
      this.advance(sec);
      if (!st.pieces) {
        const b = st.base + (sec - st.at); ch.draw(scr, b);
        // (in the stretch before them, the next game and the montage are made, a slice at a time)
        if (LIVE && st.until - b < 40 && warmed !== st.until) { warmed = st.until; gameSeg(n); soon(`hl:montage:${sport}`, () => legacyMontage(sport), (m) => { mont = m; }); }
        return;
      }
      const p = st.pieces[st.i]; p.draw(scr, sec - st.at, sec);
      if (live) ch.overlay(scr, st.base + (sec - st.p0));
    },
    // the show's own second at sec (a live show's runs on under the pieces)
    baseAt(sec) { this.advance(sec); return !st.pieces ? st.base + (sec - st.at) : live ? st.base + (sec - st.p0) : st.base; },
    // what comes on, in order, from the start: [kind, seconds] (the lab and the tests)
    plan(upTo = 600) { const s0 = st, n0 = n; reset(); const seen = []; let last = null; for (let x = 0; x < upTo; x += 0.5) { this.advance(x); const k = st.pieces ? st.pieces[st.i].kind : 'show'; if (k !== last) seen.push([k, x]); last = k; } st = s0; n = n0; return seen; }, // (and leaves where it was as it was)
  };
  return out;
}

// ---------- the Paradise Sports post-game show (HL-8) ----------
// Once its game is over the set stays with Paradise Sports: a commercial break, the open, the desk with the result and
// the story of the game, the game's replays (the anchors between), then round and round: the day's results and
// highlights (every game on the Book's wall that has finished today), the desk, the legacy reel, the desk, a break and
// the legacy montage. rec: this game; today: the day's other finished games (recs); seed: the ads and the anchors.
export function postShow(rec, today = [], seed = 1, show = null) {
  const rng = new RNG(seed >>> 0), ads = adReel(rng), g = readGame(rec, undefined, show); if (!g) return null;
  const cast = g.show.cast?.desk || [rng.pick(ANIMALS), rng.pick(ANIMALS)], st = g.recap.story, names = g.names, sport = rec.sport;
  const sportName = t(`tuner.${sport}`), result = resultLine(rec, g), story = storyLine(st, names, sport);
  // (the game goes to the legacy reel, if it has a moment worth keeping, before the reel is shown)
  // (a team game's plays went in as it was played, with their footage: derive.js; a race's here, with its own)
  if (!TEAMLIKE.has(sport)) offerLegacy(sport, { ...rec, match: lean(rec) }, g.moments, st, undefined, (m) => playerOfPlay(rec, m), (m) => (g.show.beats ? { show: cutShow(g.show, [span(m)]) } : null));
  // (the desk's big screen: the score, or a play of the game looping as they talk about it, DK-3)
  let shotClip = null; const shot = (o) => (o ? (scr2, sec) => { if (!shotClip?.draw) throw new Error('no clip'); shotClip.draw(scr2, sec % shotClip.dur, sec); } : null);
  // (SS-2, SS-3 the screens either side: the player of the game and the other side's best, close up; for a race,
  // the station's emblem)
  let post = {};
  const talk = (a, b, dur = 6, play = false) => fixed('desk', dur, (scr, into, sec) => desk(scr, into, sec, cast, scoreLines(rec, g), a, b, shot(play), post));
  const segs = [ads(), fixed('open', 4, (scr, into, sec) => opener(scr, into / 4, sec, sportName, t('tv.hl.postgame'))),
    talk(result, t('tv.hl.final', { sport: sportName })), talk(t(`tv.hl.story.${RACES.has(sport) ? 'race.' : ''}${st.kind}`, story), t('tv.hl.recap'), 6, true)];
  // the game's highlights, every one in order (the bigger scoring plays slowed), the anchors once between
  // the stats sheet and the player of the game (PO-4, PO-5; docs/BOOKIE.md ST-, MV-)
  const sheet = sheetOf(rec, g);
  if (sheet?.mvp && !RACES.has(sport)) { const KEYS = ['pts', 'g', 'goals', 'td', 'yds', 'hr', 'h', 'r', 'k'], rank = (p) => { for (const k of KEYS) if (p.line?.[k] != null) return p.line[k]; return 0; };
    const other = 1 - sheet.mvp.side, best = (sheet.players?.[other] || []).slice().sort((a2, b2) => rank(b2) - rank(a2))[0];
    const face = (side, name) => { if (!name) return null; const w = whoIs(rec, side, name); return w.animal ? { sport: w.sport, animal: w.animal, num: w.num, kit: w.kit, label: String(name).split(' ').pop() } : null; };
    const pair = [face(sheet.mvp.side, sheet.mvp.name), face(other, best?.name)]; post = { faces: sheet.mvp.side ? [pair[1], pair[0]] : pair }; }
  // PO-6 … PO-9 the box score: the score by period with each side's badge; every score (its period and clock, the
  // side, the scorer close up, what it was, the score after it), or DribbleHoops' quarter by quarter and its game flow;
  // each side's players' lines, the winners first
  const box = boxOf(sport, g.show, { ...(rec.who || {}), names }), sides = sidesOf(sport, rec.who);
  const codes = codesOf(rec, names), card = sheet && { codes, box: box ? null : sheet.box, win: st.winner, leaders: leadersOf(sport, sheet), sub: sportName,
    faces: sport === 'packing' ? [0, 1].map((i) => ({ ...whoIs(rec, i, names[i]), label: names[i] })) : null };
  if (sheet) segs.push(talk(t('tv.hl.stats'), t('tv.hl.stats.2'), 4, true), fixed('stats', 8, (scr, into, sec) => statsCard(scr, into / 8, sec, sheet, names, undefined, card)), ...(sheet.mvp ? [fixed('mvp', 7, (scr, into, sec) => mvpCard(scr, into / 7, sec, { ...mvpOf(rec, sheet), code: CODES[sport] ? codes[sheet.mvp.side] : '' }))] : []));
  if (box) {
    segs.push(fixed('box', 6, (scr, into, sec) => lineCard(scr, into / 6, sec, box, sides, names)));
    if (box.byQuarter) segs.push(fixed('quarters', 7, (scr, into, sec) => quartersCard(scr, into / 7, sec, box, sides, names)), fixed('flow', 6, (scr, into, sec) => flowCard(scr, into / 6, sec, box, sides, names)));
    else { const pages = Math.min(3, Math.ceil(box.scoring.length / SCORE_ROWS)); for (let p = 0; p < pages; p++) segs.push(fixed('scoring', 5, (scr, into, sec) => scoringCard(scr, into / 5, sec, box, sides, names, p * SCORE_ROWS, pages))); }
    const w = box.total[1] > box.total[0] ? 1 : 0; for (const side of [w, 1 - w]) if (box.players[side]?.length) segs.push(fixed('players', 6, (scr, into, sec) => playersCard(scr, into / 6, sec, box, sides, names, side)));
  }
  // (the player of the game's best plays: their top ten, PL-1; this game's own among them if it is there)
  if (sheet?.mvp && !RACES.has(sport)) segs.push(...bestReel(sport, 2, { players: [[names[sheet.mvp.side] || '', sheet.mvp.name]] }, t('tv.hl.mvpplays', { name: sheet.mvp.name }), names[sheet.mvp.side] || '', 2.5));
  const ms = matchSegs(g); shotClip = ms.filter((x) => x.kind === 'clip').at(-1) || null; const half = ms.findIndex((x, i) => x.kind === 'clip' && i >= ms.length / 2);
  ms.forEach((x, i) => { if (i === half && ms.length > 8) segs.push(talk(t('tv.hl.more'), story.w ? t('tv.hl.more.2', story) : '', 4)); segs.push(x); });
  segs.push(talk(result, t('tv.hl.wrap')));
  const loopFrom = segs.length;
  // the day: the results card, then a moment or two from each game (its best by the legacy score)
  const days = today.filter((x) => x.key !== rec.key).slice(0, 4).map((r) => readGame(r, (ms) => ms.filter((m) => m.kind !== 'celebrate').sort((a, c) => legacyScore(c) - legacyScore(a)).slice(0, 2).sort((a, c) => a.tk - c.tk))).filter(Boolean);
  for (const d of days) if (!TEAMLIKE.has(d.rec.sport)) offerLegacy(d.rec.sport, { ...d.rec, match: lean(d.rec) }, d.moments, d.recap.story, undefined, (m) => playerOfPlay(d.rec, m), (m) => (d.show?.beats ? { show: cutShow(d.show, [span(m)]) } : null));
  segs.push(ads()); const mont = legacyMontage(sport); if (mont) segs.push(mont);
  const rows = [{ sport: sportName, line: resultLine(rec, g, 35), flag: flagOf(g), ...scoreOf(rec, g) }, ...days.map((d) => ({ sport: t(`tuner.${d.rec.sport}`), line: resultLine(d.rec, d, 35), flag: flagOf(d), ...scoreOf(d.rec, d) }))];
  segs.push(talk(t('tv.hl.daily'), t('tv.hl.daily.2', { n: rows.length })), fixed('results', 6, (scr, into, sec) => resultsCard(scr, into / 6, sec, rows)));
  if (days.length) { segs.push(fixed('title', 2.5, (scr, into, sec) => titleCard(scr, into / 2.5, sec, t('tv.hl.today'), t('tv.hl.today.2'))));
    for (const d of days) for (const m of d.clips) segs.push(clipSeg(d.ch, m, labelOf(m, d.names, d.rec), up(t(`tuner.${d.rec.sport}`)), angleOf(d, m))); }
  // the classics (HL-14): this sport's best moments ever aired, then the best of all Paradise Sports
  const mine = classicsReel(sport, 6, { slow: 3 }), all = classicsOf(null, 8, 4).filter(({ e }) => e.m.sport !== sport).slice(0, 4).map(({ e, d }) => classicSeg(d.ch, e.m, labelOf(e.m, d.names, d.rec), { slow: 3, ...anglesOf(d, e.m) }));
  if (mine.length) segs.push(talk(t('tv.hl.legacy.desk', { sport: sportName }), t('tv.hl.legacy.2')), fixed('title', 2.5, (scr, into, sec) => titleCard(scr, into / 2.5, sec, t('tv.hl.legacy'), sportName)), ...mine);
  if (all.length) segs.push(fixed('title', 2.5, (scr, into, sec) => titleCard(scr, into / 2.5, sec, t('tv.hl.legacy'), t('tv.hl.classics.all'))), ...all);
  segs.push(talk(t('tv.hl.back'), t('tv.hl.back.2'), 5));
  return { ...reel(segs, loopFrom), story: st, recap: g.recap, rows };
}
// a game's match as the legacy reel keeps it: without plays a seed plays again
function lean(rec) { const { ev, ...m } = rec.match || {}; return ['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(rec.sport) ? m : rec.match; }
// the result in a line: the winner, and the score where there is one (fit: shorter than that, by the sides' codes)
const CODES = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
function resultLine(rec, g, fit = Infinity) {
  const st = g.recap.story, long = g.names, list = CODES[rec.sport], codes = list && (rec.who?.clubs || rec.who?.teams || []).map((i) => list[i % list.length].code);
  const n = codes && line(long).length > fit ? codes : long;
  function line(x) { if (st.end === 'pin' || st.end === 'sub') return t(`tv.hl.result.${st.end}`, { w: x[st.winner] ?? '', l: x[st.loser] ?? '' });
    if (st.tie) return t('tv.hl.result.tie', { w: x[0] ?? '', l: x[1] ?? '', score: `${st.score[0]}-${st.score[1]}` }); // (GR-19a)
    return RACES.has(rec.sport) ? t('tv.hl.result.race', { w: x[st.winner] ?? '' }) : t('tv.hl.result', { w: x[st.winner] ?? '', l: x[st.loser] ?? '', score: `${st.score[st.winner]}-${st.score[st.loser]}` }); }
  return line(n);
}
// the sides' short names for a card's columns: the league's codes (PAR, BWK), a packer's first word
function codesOf(rec, names) { const list = CODES[rec.sport], ix = rec.who?.clubs || rec.who?.teams; return [0, 1].map((i) => { if (list && ix?.[i] != null) return list[ix[i] % list.length].code; const u = up(String(names?.[i] ?? '')); return u.length <= 8 ? u : u.split(' ')[0].slice(0, 8); }); }
// a result as a scoreboard has it: each side and its score, and who won (a race: its winner's line alone)
function scoreOf(rec, g) { const st = g.recap.story;
  if (RACES.has(rec.sport)) { try { const rows = sheetOf(rec, g)?.rows || []; return { places: rows.slice(0, 3).map((r, k) => [`${k + 1}`, ...String(r[1]).split(', ')]) }; } catch { return {}; } }
  if (!st.score) return {}; const n = codesOf(rec, g.names), long = g.names.every((x) => String(x).length <= 14) ? g.names : n;
  return { sides: [0, 1].map((i) => [long[i], st.score[i]]), win: st.winner }; }
// the screen between the anchors: Final, and the score (or the winner of a race)
function scoreLines(rec, g) { const st = g.recap.story, n = g.names; return RACES.has(rec.sport) ? [t('tv.final'), String(n[st.winner] ?? '')] : [t('tv.final'), `${st.score[0]}-${st.score[1]}`]; }
// what a game is remembered for on the results card (a no-hitter, a grand slam, a walk-off, a photo, a buzzer beater)
function flagOf(g) { for (const tag of ['nohitter', 'walkoff', 'grandslam', 'photo', 'buzzer', 'shootout']) if (g.moments.some((m) => m.tags.includes(tag))) return t(`tv.hl.flag.${tag}`); return g.recap.story.kind === 'comeback' ? t('tv.hl.flag.comeback') : ''; }
// the story's words: who won, who lost, by how much, from how far down
function storyLine(st, n, sport) {
  const unit = t(`tv.hl.unit.${sport}`, { n: st.down ?? 0 });
  if (st.tie) return { w: n[0] ?? '', l: n[1] ?? '', d: unit, score: `${st.score[0]}-${st.score[1]}`, place: '', pct: 0 }; // (GR-19a)
  return { w: n[st.winner] ?? '', l: n[st.loser] ?? '', d: unit, score: st.score ? `${st.score[st.winner]}-${st.score[st.loser]}` : '', place: ordinal(st.place ?? 1), pct: st.share ?? 0 };
}
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// ---------- cutaways while the game stops (docs/SPORTS-TV.md, BC-22) ----------
// When play stops and the game sorts itself out (the ball fetched and thrown back, the sides walking to their places,
// the packers back to their marks), the broadcast cuts away and the game goes on under it: an instant replay of a big
// play just made (slowed, framed on it, HL-12) when the sport's own broadcast does not replay it, else a close shot of
// fans in the stands, cheering a score or jeering a foul, a miss or a strikeout. Fans too going into each commercial
// break and coming back from it. The picture comes back to the game before play starts again.
const STOPS = { packing: ['idle'], globall: ['setup', 'settle', 'goalkick', 'whistle', 'back'], kickball: ['settle', 'swap'], dribblehoops: ['fetch', 'inb', 'lineup', 'sub', 'timeout'], gridiron: ['after', 'flag', 'timeout'] };
export const STOP_KINDS = STOPS;
const OWN_REPLAY = new Set(['replay', 'slowmo', 'recap']), BUSY = new Set(['replay', 'slowmo', 'recap', 'stats', 'update', 'desk', 'final', 'result', 'card', 'goalreact', 'celebrate']);
const JEER = new Set(['card', 'miss', 'k', 'block', 'steal', 'escape', 'slamEscape']);
export const CUT_IN = 0.35, CUT_OUT = 0.3, CUT_MIN = 1.6, FAN_ADS = 1.4;
export function cutawaysOf(sport, show, moments = momentsOf(sport, show), rec = null) {
  const B = show?.beats || [], dead = new Set(STOPS[sport] || []), out = [], used = new Set(), quiet = [];
  if (!dead.size) return out;
  const busy = (a, b) => B.some((x) => BUSY.has(x.kind) && x.t < b && x.t + x.dur > a) || show.overAt?.(a) || show.overAt?.(b);
  for (let i = 0; i < B.length; i++) {
    if (!dead.has(B[i].kind) || B[i].scene === 'ad') continue;
    let j = i; while (j + 1 < B.length && dead.has(B[j + 1].kind) && B[j + 1].t - (B[j].t + B[j].dur) < 0.05) j++;
    const a = B[i].t + CUT_IN, b = B[j].t + B[j].dur - CUT_OUT; i = j;
    if (b - a < CUT_MIN || busy(a, b)) continue;
    const before = moments.filter((m) => m.tk <= a && a - m.tk < 8).at(-1), n = out.length;
    if (before && isScoring(before) && b - a >= 2.4 && !used.has(before.id) && replayOf(before).slow && !B.some((x) => OWN_REPLAY.has(x.kind) && x.t > before.tk && x.t - before.tk < 14)) { used.add(before.id); out.push({ a, b, kind: 'replay', m: before }); continue; }
    // (the crowd: after a moment, its fans (cheering) or the other side's (jeering what went against them); otherwise about one stop in two)
    const mood = before ? (JEER.has(before.kind) ? 'jeer' : 'cheer') : 'clap', side = before ? (JEER.has(before.kind) ? 1 - before.side : before.side) : n % 2;
    if (before || hashOf(Math.round(a * 10)) < 0.5) out.push({ a, b: Math.min(b, a + 3.2), kind: 'crowd', mood, side, seed: Math.round(a * 7) });
    else quiet.push({ a, b });
  }
  if (rec) playerCuts(sport, show, rec, out, quiet);
  // (fans going into each break and coming back from it)
  for (const x of B) if (x.scene === 'ad') { if (x.t > FAN_ADS + 1) out.push({ a: x.t - FAN_ADS, b: x.t, kind: 'crowd', mood: 'cheer', side: 0, seed: Math.round(x.t), ads: 'in' }); out.push({ a: x.t + x.dur, b: x.t + x.dur + FAN_ADS * 0.85, kind: 'crowd', mood: 'clap', side: 1, seed: Math.round(x.t) + 3, ads: 'out' }); }
  return out.sort((p, q) => p.a - q.a).filter((w, k, all) => !k || w.a >= all[k - 1].b);
}
// The players' cards in the stops (MV-10): when a player's day passes a mark (a second goal, a hat trick, two home runs,
// three hits, twenty points, five threes …) their face and line come up in the next stop long enough to read it (in place
// of the fans); and once, in the first such stop after half way, the player of the half so far, against the league's
// average at their position
export const MILESTONES = { globall: { goals: [2, 3, 4], saves: [8] }, kickball: { hr: [2, 3], h: [3, 4], rbi: [4, 6], k: [8, 11] }, dribblehoops: { pts: [20, 30, 40], tpm: [5, 7], reb: [18], ast: [14] }, packing: { takedowns: [3, 5] } };
export const CARD_MIN = 2.6, CARDS_MAX = 4;
function sheetAt(sport, show, rec, ts) {
  const m = show.match, key = sport === 'packing' ? 'ex' : 'ev', E = m?.[key]; if (!E) return null;
  const last = show.beats.filter((b) => b.t <= ts && (b.e || b.ex)).at(-1), n = last ? E.indexOf(last.e || last.ex) + 1 : 0;
  try { return statsOf(sport, { ...m, [key]: E.slice(0, Math.max(0, n)), winner: -1 }, { clubs: rec.who?.clubs, names: rec.who?.names }); } catch { return null; }
}
function playerCuts(sport, show, rec, out, quiet) {
  const M = MILESTONES[sport]; if (!M) return;
  const slots = [...out.filter((w) => w.kind === 'crowd' && !w.ads), ...quiet].filter((w) => w.b - w.a >= CARD_MIN).sort((p, q) => p.a - q.a);
  const half = (show.finale ?? show.total) * 0.5, seen = new Map(); let halfDone = sport === 'packing', pending = null, cards = 0, lastName = null; // (a bout is too short for a half)
  for (const w of slots) {
    const sh = sheetAt(sport, show, rec, w.a); if (!sh?.players) continue;
    for (const [i, list] of sh.players.entries()) for (const p of list) for (const [k, marks] of Object.entries(M)) {
      const v = p.line?.[k] ?? 0, id = `${i}:${p.name}:${k}`, was = seen.get(id) ?? 0, hit = marks.filter((x) => v >= x && was < x).at(-1);
      seen.set(id, v); if (hit != null && (!pending || hit >= pending.n)) pending = { side: i, name: p.name, k, n: v, line: p.line };
    }
    let card = null;
    if (pending && cards >= CARDS_MAX) pending = null;
    if (pending) { cards++; const me = whoIs(rec, pending.side, pending.name), head = pending.k === 'goals' && pending.n === 3 ? t('tv.mv.ms.goals.3') : t(`tv.mv.ms.${pending.k}`, { n: pending.n });
      card = { head, side: pending.side, name: pending.name, sub: namesOf(rec)[pending.side], ...me, line: me.pos ? againstLeague(sport, me.pos, pending.line) : [], avg: !!me.pos }; pending = null; }
    else if (!halfDone && w.a >= half && sh.mvp && sh.mvp.name !== lastName) { halfDone = true; card = { ...mvpOf(rec, sh, t('tv.mv.half')) }; }
    if (card) lastName = card.name;
    if (!card || !card.line?.length) continue;
    const at = out.indexOf(w); const cut = { a: w.a, b: Math.min(w.b, w.a + 4.2), kind: 'player', card };
    if (at >= 0) out[at] = cut; else out.push(cut);
  }
}
const hashOf = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) ^ (x >>> 16)) >>> 0) / 4294967296; };
// The fans close up: three in the front row in their side's colours (light or dark), the stands behind out of focus.
// cheer: on their feet, arms up and waving; jeer: arms down, fists shaken, heads shaking; clap: hands together
export function fanShot(scr, sec, w) {
  shotNote(scr, 'fans');
  scr.fill(M);
  for (let r = 0; r < 5; r++) { scr.rect(0, 8 + r * 11, SW, 2, S); for (let x = (r % 2) * 5 - 2; x < SW + 6; x += 10) crowdHead(scr, x, 6 + r * 11 + (Math.sin(sec * 4 + x + r) > 0.7 ? -1 : 0), ANIMALS[(x * 7 + r * 5 + w.seed) % ANIMALS.length], (x + r) % 2 ? 1 : -1, 1, false); }
  scr.tone(0, 0, SW, 62, 1); scr.rect(0, 62, SW, SH - 62, K); scr.rect(0, 100, SW, 2, S);
  const shirt = w.side ? S : W, trim = w.side ? E : S, skin = w.side ? M : H;
  [30, 80, 130].forEach((x0, k) => {
    const animal = ANIMALS[(w.seed * 3 + k * 5) % ANIMALS.length], ph = sec * (w.mood === 'cheer' ? 6 : 9) + k * 1.7, bob = w.mood === 'cheer' ? Math.round(Math.abs(Math.sin(ph)) * -5) : 0;
    const shake = w.mood === 'jeer' ? Math.round(Math.sin(ph * 1.3) * 2) : 0, x = x0 + shake, y = 62 + bob; // (y: the shoulders)
    // (the arms first, outlined, so the body sits over where they join)
    const arm = (sx, ex, ey, hand) => { scr.line(sx, y + 6, ex, ey, K, 7); scr.line(sx, y + 6, ex, ey, shirt, 5); scr.disc(ex, ey, 3, K); scr.disc(ex, ey, 2, hand); };
    if (w.mood === 'cheer') { const wv = Math.round(Math.sin(ph) * 5); arm(x - 14, x - 22 + wv, y - 30, skin); arm(x + 14, x + 22 + wv, y - 30, skin); }
    else if (w.mood === 'jeer') { const f = Math.round(Math.sin(ph * 2) * 4); arm(x - 14, x - 20, y - 8 + f, K); arm(x + 14, x + 20, y - 8 - f, K); }
    else { const c = Math.sin(ph * 1.6) > 0 ? 1 : 5; arm(x - 14, x - c, y + 2, skin); arm(x + 14, x + c, y + 2, skin); }
    scr.ellipse(x, y + 26, 20, 22, K); scr.ellipse(x, y + 26, 18, 20, shirt); scr.rect(x - 16, y + 9, 32, 4, trim); // (a body, a scarf round it)
    bigHead(scr, x, y + 2, animal, 4, shake >= 0 ? 1 : -1);
    seen(scr, 'crowd', x, y + 10); // (the shot's target: the fans, framed whole, A-2)
  });
  if (w.mood === 'jeer') { const b = up(t('tv.cut.boo')); scr.rect(4, 4, textWidth(b, 2) + 6, 14, K); scr.text(b, 7 + Math.round(Math.sin(sec * 9)), 6, W, 2); }
  if (w.tag === false) return; // (inside a game's own broadcast: its own bar carries LIVE)
  const tag = up(t('tv.live')); scr.rect(SW - SAFE_X - textWidth(tag) - 3, SAFE_Y - 2, textWidth(tag) + 6, 9, K); scr.text(tag, SW - SAFE_X - textWidth(tag), SAFE_Y, W);
}
// A live game's channel with its cutaways laid over it (the game's own clock runs on under them)
export function withCutaways(ch, sport, names = null, rec = null) {
  const show = ch?.show; if (!show?.beats || !STOPS[sport]) return ch;
  let cuts = null, frames = new Map();
  const list = () => (cuts ??= cutawaysOf(sport, { ...show, overAt: ch.overAt }, undefined, rec));
  return { ...ch, get cutaways() { return list(); }, draw(scr, sec) {
    const w = list().find((x) => sec >= x.a && sec < x.b); if (!w) return ch.draw(scr, sec);
    if (w.kind === 'crowd') { fanShot(scr, sec, w); ch.overlay?.(scr, sec); return; } // (GB-7b the score bug stays over the broadcast's cutaways)
    if (w.kind === 'player') return mvpCard(scr, Math.min(1, (sec - w.a) / 1.2), sec, w.card); // (a full card of its own: no bug)
    // (the instant replay: the play's action slowed to fit the stop, framed on it)
    const r = replayOf(w.m), len = r.slow[1] - r.slow[0], sp = Math.min(0.55, len / (w.b - w.a)), ts = Math.min(r.slow[1], r.slow[0] + (sec - w.a) * sp);
    let f = frames.get(w); if (!f) frames.set(w, (f = framer(ch, w.m, r)));
    closeUp(scr, ch, ts, f.at(ts), f.zoom); overOnly(scr, ch, sec, sec, specOf('ingame', { tag: 'slowmo', caption: labelOf(w.m, names, rec) })); // (HL-17 the score now, the caption where the booth's words go)
  } };
}
