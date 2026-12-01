// Highlights on the Sports Book's TV (docs/HIGHLIGHTS.md): a moment played again off its own game's broadcast (the
// whole play at speed, then the key instant close up and slowed), the Paradise Sports post-game show a set runs once
// its game is over (commercials, the Paradise Sports open, the desk, the game's replays, then the day's highlights and
// the legacy reel round and round, the anchors between), and the legacy montage a studio show comes back from its
// commercials on. The moments, the story and the legacy are sport/highlights.js; this is the pictures.
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth, screen } from '../pix.js';
import { commercial, studioSet, studioWall, centred, packingChannel } from './packing.js';
import { globallChannel, cutTo } from './globall.js';
import { kickballChannel } from './kickball.js';
import { dribblehoopsChannel } from './dribblehoops.js';
import { fastcarChannel } from './fastcar.js';
import { beastChannel } from './beastrace.js';
import { AD_SECS, ADS, broadcast as pkBroadcast } from '../../sport/packing.js';
import * as GL from '../../sport/globall.js';
import * as KB from '../../sport/kickball.js';
import * as DH from '../../sport/dribblehoops.js';
import { raceShow as fcShow } from '../../sport/fastcar-broadcast.js';
import { raceShow as brShow } from '../../sport/beastrace-broadcast.js';
import { momentsOf, recapOf, replayOf, replaySecs, legacyOf, offerLegacy, legacyScore, RACES } from '../../sport/highlights.js';
import { DRIVERS } from '../../content/drivers.js';
import { CLUBS } from '../../content/clubs.js';
import { TEAMS } from '../../content/teams.js';
import { HOOPS } from '../../content/hoopteams.js';
import { ANIMALS } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { t } from '../../text.js';

const up = (s) => String(s).toUpperCase();
// where each sport's picture is, between its bars (the close-up is framed inside it, so a bar is never blown up)
const PIC = { packing: [8, 100], globall: [18, 110], kickball: [10, 84], dribblehoops: [12, 110], fastcar: [10, 92], beast: [10, 104] };

// ---------- a game, from what it takes to play it again ----------
// rec: { sport, key, match, who } (match: as the Book keeps it; who: what the sport's channel is handed). A game is
// played again from its seed (Globall's, Kickball's and DribbleHoops' plays are not kept: their seeds play them again).
function showOf(rec) {
  const m = rec.match;
  switch (rec.sport) {
    case 'packing': return pkBroadcast(m);
    case 'globall': return GL.broadcast({ ...m, ev: m.ev || GL.simulate(m.seed, m.s, m.formations).ev });
    case 'kickball': return KB.broadcast({ ...m, ev: m.ev || KB.simulate(m.seed, m.s, m.teams).ev });
    case 'dribblehoops': return DH.broadcast({ ...m, ev: m.ev || DH.simulate(m.seed, m.s, m.teams).ev });
    case 'fastcar': return fcShow(m);
    case 'beast': return brShow(m);
  }
  return null;
}
// the channel for a game's replays (marked Replay); a team game's cut down to the clips it plays (cs: [{ t0, t1 }])
function channelOf(rec, show, cs) {
  const o = { replay: true };
  switch (rec.sport) {
    case 'packing': return packingChannel(show, rec.who, o);
    case 'globall': return globallChannel(cutTo(show, cs), rec.who, o);
    case 'kickball': return kickballChannel(cutTo(show, cs), rec.who, o);
    case 'dribblehoops': return dribblehoopsChannel(cutTo(show, cs), rec.who, o);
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
    case 'fastcar': return (Array.isArray(w) ? w : []).map((d) => DRIVERS[d]?.name ?? '');
    case 'beast': return (w.runners || []).map((x) => x.name);
  }
  return [];
}
// A game read for its highlights: its moments, its story and its recap, and a channel cut to the clips asked for
// (want(moments, recap) → the moments whose replays it will play). Kept for the few games a show is made of.
const READ = new Map(), KEEP = 8;
export function readGame(rec, want = (ms, rc) => rc.clips, had = null) {
  if (!READ.has(rec.key)) {
    const show = had || showOf(rec); if (!show) return null;
    const moments = momentsOf(rec.sport, show), recap = recapOf(rec.sport, show, undefined, moments);
    READ.set(rec.key, { rec, show, moments, recap, chans: new Map() }); while (READ.size > KEEP) READ.delete(READ.keys().next().value);
  }
  const g = READ.get(rec.key), clips = want(g.moments, g.recap), ck = clips.map((m) => m.id).join(',');
  if (!g.chans.has(ck)) g.chans.set(ck, channelOf(rec, g.show, clips.map((m) => { const r = replayOf(m); return { t0: Math.min(r.live[0], r.slow?.[0] ?? Infinity) - 0.5, t1: Math.max(r.live[1], r.slow?.[1] ?? 0) + 0.5 }; })));
  return { ...g, clips, ch: g.chans.get(ck), names: namesOf(rec) };
}

// ---------- a replay: the play at speed, then the moment close and slow ----------
// what a moment is called: its biggest tag (a grand slam, a walk-off, a photo finish …) or its kind, and whose it was
export function labelOf(m, names) {
  const tag = ['nohitter', 'walkoff', 'grandslam', 'buzzer', 'photo', 'shootout', 'outside', 'traffic', 'covered', 'comeback'].find((x) => m.tags?.includes(x));
  const what = tag ? t(`tv.hl.tag.${tag}`) : t(`tv.hl.kind.${m.sport}.${m.kind}`);
  const who = names?.[m.side];
  return up(who ? `${what}: ${who}` : what);
}
// the close-up's framing: where on the picture things are moving, sampled through the slowed stretch (a cut or a pan
// in it moves everything: there the close-up holds the middle). → (t) → [x, y] of the window's corner
function framer(ch, sport, r) {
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
  return (ts) => { let i = 0; while (i < pts.length - 1 && pts[i + 1][0] <= ts) i++; const [ta, pa] = pts[i], [tb, pb] = pts[Math.min(pts.length - 1, i + 1)], k = tb > ta ? Math.max(0, Math.min(1, (ts - ta) / (tb - ta))) : 0;
    return [Math.round(pa[0] + (pb[0] - pa[0]) * k), Math.round(pa[1] + (pb[1] - pa[1]) * k)]; };
}
const BACK = screen(SW, SH);
// one frame of a moment close up: the broadcast drawn whole, then the window blown up to the picture
function closeUp(scr, ch, ts, corner, zoom) {
  ch.draw(BACK, ts); const [cx, cy] = corner;
  for (let y = 0; y < SH; y++) { const sy = Math.min(SH - 1, cy + Math.floor(y / zoom)); for (let x = 0; x < SW; x++) scr.px[y * SW + x] = BACK.px[sy * SW + Math.min(SW - 1, cx + Math.floor(x / zoom))]; }
}
// the marks over a replay: at speed, the broadcast's own (each sport's channel marks it Replay); close up, Slow mo at
// the top and the moment's name along the bottom. tag: whose show it came from (Legacy, the sport), top left
function marks(scr, sec, slow, label, tag) {
  if (slow) { const r = up(t('tv.hl.slowmo')), w = textWidth(r) + 6; scr.rect(SW - w - 2, 2, w, 9, K); scr.text(r, SW - w + 1, 4, Math.floor(sec * 2) % 2 ? H : W); }
  if (tag) { const tw = textWidth(tag) + 6; scr.rect(2, 2, tw, 9, W); scr.text(tag, 5, 4, K); }
  if (slow && label) { scr.rect(0, 107, SW, 13, K); scr.rect(0, 107, SW, 1, E); scr.rect(0, 108, 3, 12, W); scr.text(label.slice(0, 38), 6, 111, W); }
}
// A moment as a segment of a show: { kind: 'clip', dur, draw(scr, into, sec) }. tag: a mark top left (Legacy, Today).
export function clipSeg(ch, m, label, tag = null) {
  const r = replayOf(m), live = r.live[1] - r.live[0], slow = r.slow ? (r.slow[1] - r.slow[0]) / r.speed : 0; let frame = null;
  return {
    kind: 'clip', dur: live + slow, m, label,
    draw(scr, into, sec) {
      if (into < live || !r.slow) { ch.draw(scr, r.live[0] + into); return marks(scr, sec, false, label, tag); }
      frame ||= framer(ch, m.sport, r);
      const ts = r.slow[0] + (into - live) * r.speed; closeUp(scr, ch, ts, frame(ts), r.zoom); marks(scr, sec, true, label, tag);
    },
  };
}

// ---------- the Paradise Sports pieces ----------
// The open: the network's name swept on over the stripes, the sport and what is on under it
function opener(scr, k, sec, sport, what) {
  scr.fill(K);
  for (let i = 0; i < 9; i++) { const x = Math.round(-60 + (k * 1.6 + i * 0.07) * 260) - i * 18; scr.rect(x, 20 + i * 9, 120, 5, i % 2 ? M : S); }
  const name = up(t('tv.bug')), sc = 2, w = textWidth(name, sc), x = Math.round((SW - w) / 2), y = 44, show = Math.min(1, k * 2.2);
  scr.rect(x - 6, y - 6, w + 12, 22, K); scr.rect(x - 6, y - 6, Math.round((w + 12) * show), 1, W); scr.rect(x - 6, y + 15, Math.round((w + 12) * show), 1, W);
  if (k > 0.15) { scr.text(name, x + 1, y + 1, S, sc); scr.text(name, x, y, Math.floor(sec * 6) % 7 ? W : H, sc); }
  if (k > 0.35) { centred(scr, up(sport), 72, H); centred(scr, up(what), 82, E); }
}
// a two-line strip along the bottom of the desk shot (a first line too long for the strip runs on into the second)
const LINE = 37;
export function wrap(s, n = LINE) { const words = up(s).split(' '), out = ['']; for (const w of words) { const l = out.at(-1); if (l && (l + ' ' + w).length > n) out.push(w); else out[out.length - 1] = l ? `${l} ${w}` : w; } return out; }
function strip(scr, a, b) {
  const [a1, a2] = wrap(a), lines = a2 ? [a1, a2] : [a1, b ? up(b) : ''];
  scr.rect(0, 100, SW, 20, K); scr.rect(0, 100, SW, 1, E); scr.rect(0, 101, 4, 19, W); scr.text(lines[0].slice(0, LINE + 1), 7, 104, W); if (lines[1]) scr.text(lines[1].slice(0, LINE + 1), 7, 112, a2 ? W : H);
}
// The desk: the studio wall, the show's screen between the two (the score, or the sport), the anchors talking with
// their hands, and what they are saying along the bottom
function desk(scr, into, sec, cast, screenLines, a, b) { studioSet(scr, into, sec, cast, screenLines); strip(scr, a, b); }
// The day's results: each game on the Book's wall that has finished today, its winner (and the score, for a game
// with one), and what it is remembered for
function resultsCard(scr, k, sec, rows) {
  scr.fill(K); studioWall(scr, sec); scr.tone(0, 0, SW, SH, 1);
  scr.rect(10, 8, 140, 14, W); centred(scr, up(t('tv.hl.results')), 12, K);
  rows.slice(0, 5).forEach((r, i) => { const y = 26 + i * 18; if (k * 7 <= i) return; // (each row comes up in turn: the sport and what it is remembered for, then the result)
    scr.rect(6, y, 148, 16, i % 2 ? S : M); scr.rect(6, y, 2, 16, W); scr.text(up(r.sport), 11, y + 2, H);
    if (r.flag) { const f = up(r.flag), fw = textWidth(f) + 4; scr.rect(152 - fw, y + 1, fw, 7, W); scr.text(f, 154 - fw, y + 2, K); }
    scr.text(up(r.line).slice(0, 35), 11, y + 9, W); });
}
// A section's title card: what is coming up, over the network's stripes
function titleCard(scr, k, sec, a, b) {
  scr.fill(K); for (let i = 0; i < 6; i++) scr.rect(0, 30 + i * 10, Math.round(SW * Math.min(1, k * 3 + i * 0.1)), 4, i % 2 ? S : M);
  scr.rect(0, 46, SW, 26, K); scr.rect(0, 46, SW, 1, W); scr.rect(0, 71, SW, 1, W);
  scr.text(up(a), Math.round((SW - textWidth(up(a), 2)) / 2), 49, W, 2); if (b) centred(scr, up(b), 64, H);
  scr.text(up(t('tv.bug')), 4, 110, E);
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
export const BUMPER_EACH = 1.3, BUMPER_LOGO = 1.6;
export function legacyMontage(sport, n = 4) {
  let list = legacyOf(sport); if (list.length < 2) list = ['packing', 'fastcar', 'globall', 'kickball', 'beast', 'dribblehoops'].flatMap((s) => legacyOf(s));
  list.sort((a, c) => c.score - a.score || c.at - a.at);
  const games = new Set(), cuts = [];
  for (const e of list) { if (cuts.length >= n) break; if (!games.has(e.rec.key) && games.size >= 3) continue; games.add(e.rec.key); cuts.push(e); }
  if (!cuts.length) return null;
  const shots = cuts.map((e) => { const g = readGame(e.rec, () => [e.m]); if (!g) return null; const r = replayOf(e.m); return { ch: g.ch, e, r: r.slow ? r : { ...r, slow: [e.m.tk - 0.8, e.m.tk + 0.4], speed: 0.5, zoom: 2 }, label: labelOf(e.m, g.names) }; }).filter(Boolean);
  if (!shots.length) return null;
  return {
    kind: 'bumper', dur: shots.length * BUMPER_EACH + BUMPER_LOGO, shots,
    draw(scr, into, sec) {
      const i = Math.floor(into / BUMPER_EACH);
      if (i >= shots.length) return opener(scr, Math.min(1, 0.5 + (into - shots.length * BUMPER_EACH) / BUMPER_LOGO), sec, t('tv.hl.legacy'), t(`tuner.${sport}`));
      const x = shots[i], k = (into - i * BUMPER_EACH) / BUMPER_EACH, ts = x.e.m.tk - 0.3 + k * BUMPER_EACH * x.r.speed;
      x.frame ||= framer(x.ch, x.e.sport, x.r); closeUp(scr, x.ch, ts, x.frame(ts), x.r.zoom);
      // (the cut: a white flash and a band of the network's stripes across)
      if (k < 0.08) scr.fill(i % 2 ? H : W);
      scr.rect(0, 0, SW, 9, K); scr.text(up(t('tv.hl.legacy')), 3, 2, W); scr.rect(0, 9, Math.round(SW * k), 1, W);
      scr.rect(0, 108, SW, 12, K); scr.text(x.label.slice(0, 38), 4, 111, H);
    },
  };
}
// A studio show with the legacy montage after each commercial break: the show's own segments played as they were,
// the montage between (none while nothing is kept)
export function withMontage(show, sport) {
  const mont = legacyMontage(sport); if (!mont || !show?.segs) return show;
  const segs = [];
  for (const g of show.segs) { segs.push(fixed(g.kind, g.dur, (scr, into, sec) => show.draw(scr, g.t + into))); if (g.kind === 'ad') segs.push(mont); }
  return { ...reel(segs, 0), cast: show.cast, inner: show };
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
  offerLegacy(sport, { ...rec, match: lean(rec) }, g.moments, st);
  const talk = (a, b, dur = 6) => fixed('desk', dur, (scr, into, sec) => desk(scr, into, sec, cast, scoreLines(rec, g), a, b));
  const segs = [ads(), fixed('open', 4, (scr, into, sec) => opener(scr, into / 4, sec, sportName, t('tv.hl.postgame'))),
    talk(result, t('tv.hl.final', { sport: sportName })), talk(t(`tv.hl.story.${RACES.has(sport) ? 'race.' : ''}${st.kind}`, story), t('tv.hl.recap'))];
  g.clips.forEach((m, i) => { segs.push(clipSeg(g.ch, m, labelOf(m, names))); if (i === Math.floor(g.clips.length / 2) - 1 && g.clips.length > 3) segs.push(talk(t('tv.hl.more'), story.w ? t('tv.hl.more.2', story) : '', 4)); });
  segs.push(talk(result, t('tv.hl.wrap')));
  const loopFrom = segs.length;
  // the day: the results card, then a moment or two from each game (its best by the legacy score)
  const days = today.filter((x) => x.key !== rec.key).slice(0, 4).map((r) => readGame(r, (ms) => ms.filter((m) => m.kind !== 'celebrate').sort((a, c) => legacyScore(c) - legacyScore(a)).slice(0, 2).sort((a, c) => a.tk - c.tk))).filter(Boolean);
  for (const d of days) offerLegacy(d.rec.sport, { ...d.rec, match: lean(d.rec) }, d.moments, d.recap.story);
  segs.push(ads()); const mont = legacyMontage(sport); if (mont) segs.push(mont);
  const rows = [{ sport: sportName, line: resultLine(rec, g, 35), flag: flagOf(g) }, ...days.map((d) => ({ sport: t(`tuner.${d.rec.sport}`), line: resultLine(d.rec, d, 35), flag: flagOf(d) }))];
  segs.push(talk(t('tv.hl.daily'), t('tv.hl.daily.2', { n: rows.length })), fixed('results', 6, (scr, into, sec) => resultsCard(scr, into / 6, sec, rows)));
  if (days.length) { segs.push(fixed('title', 2.5, (scr, into, sec) => titleCard(scr, into / 2.5, sec, t('tv.hl.today'), t('tv.hl.today.2'))));
    for (const d of days) for (const m of d.clips) segs.push(clipSeg(d.ch, m, labelOf(m, d.names), up(t(`tuner.${d.rec.sport}`)))); }
  // the legacy reel: this sport's best moments ever aired (a few games' worth)
  const keep = legacyOf(sport).sort((a, c) => c.score - a.score || c.at - a.at), games = new Map();
  for (const e of keep) { if (!games.has(e.rec.key)) { if (games.size >= 4) continue; games.set(e.rec.key, []); } games.get(e.rec.key).push(e); }
  const leg = [...games.values()].flatMap((es) => { const d = readGame(es[0].rec, () => es.map((e) => e.m)); return d ? es.map((e) => clipSeg(d.ch, e.m, labelOf(e.m, d.names), up(t('tv.hl.legacy')))) : []; });
  if (leg.length) segs.push(talk(t('tv.hl.legacy.desk', { sport: sportName }), t('tv.hl.legacy.2')), fixed('title', 2.5, (scr, into, sec) => titleCard(scr, into / 2.5, sec, t('tv.hl.legacy'), sportName)), ...leg);
  segs.push(talk(t('tv.hl.back'), t('tv.studio.2'), 5));
  return { ...reel(segs, loopFrom), story: st, recap: g.recap, rows };
}
// a game's match as the legacy reel keeps it: without plays a seed plays again
function lean(rec) { const { ev, ...m } = rec.match || {}; return ['globall', 'kickball', 'dribblehoops'].includes(rec.sport) ? m : rec.match; }
// the result in a line: the winner, and the score where there is one (fit: shorter than that, by the sides' codes)
const CODES = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS };
function resultLine(rec, g, fit = Infinity) {
  const st = g.recap.story, long = g.names, list = CODES[rec.sport], codes = list && (rec.who?.clubs || rec.who?.teams || []).map((i) => list[i % list.length].code);
  const n = codes && line(long).length > fit ? codes : long;
  function line(x) { return RACES.has(rec.sport) ? t('tv.hl.result.race', { w: x[st.winner] ?? '' }) : t('tv.hl.result', { w: x[st.winner] ?? '', l: x[st.loser] ?? '', score: `${st.score[st.winner]}-${st.score[st.loser]}` }); }
  return line(n);
}
// the screen between the anchors: Final, and the score (or the winner of a race)
function scoreLines(rec, g) { const st = g.recap.story, n = g.names; return RACES.has(rec.sport) ? [t('tv.final'), String(n[st.winner] ?? '')] : [t('tv.final'), `${st.score[0]}-${st.score[1]}`]; }
// what a game is remembered for on the results card (a no-hitter, a grand slam, a walk-off, a photo, a buzzer beater)
function flagOf(g) { for (const tag of ['nohitter', 'walkoff', 'grandslam', 'photo', 'buzzer', 'shootout']) if (g.moments.some((m) => m.tags.includes(tag))) return t(`tv.hl.flag.${tag}`); return g.recap.story.kind === 'comeback' ? t('tv.hl.flag.comeback') : ''; }
// the story's words: who won, who lost, by how much, from how far down
function storyLine(st, n, sport) {
  const unit = t(`tv.hl.unit.${sport}`, { n: st.down ?? 0 });
  return { w: n[st.winner] ?? '', l: n[st.loser] ?? '', d: unit, score: st.score ? `${st.score[st.winner]}-${st.score[st.loser]}` : '', place: ordinal(st.place ?? 1), pct: st.share ?? 0 };
}
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
