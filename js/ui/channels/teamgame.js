// What the team games' pictures share (Kickball, DribbleHoops): small maths, poses written as text, the pieces of a
// score bar, the washed-out picture behind the announcers, and the studio show before a bet. Each piece takes what
// differs from sport to sport as its arguments, so a new sport fits it to itself rather than copying it.
import { chromeOf, captionOf, tagWord, sourceMark } from './chrome.js';
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y } from '../pix.js';
import { ANIMALS } from '../../content/packers.js';
import { centred, studioShow, anchors, bottomLine, bigScreen, studioWall } from './packing.js';
import { rundown, asClips, callStrip } from './globall.js';
import { RNG } from '../../util.js';
import { costly } from './soon.js';
import { todayRecs } from '../../today.js';
import { t } from '../../text.js';

export const lerp = (a, b, u) => a + (b - a) * u, mid = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
// a pose written as eleven 'x,y' pairs (head, neck, hip, the arm behind, the arm in front, the leg behind, the leg in
// front: joint then end), facing right, feet at 0
export const pose = (s) => s.split(' ').map((p) => p.split(',').map(Number));
export const scoreLine = (sd, b) => `${sd.c[0].code} ${b.score[0]}-${b.score[1]} ${sd.c[1].code}`;
// Both sides and their scores in a row: each code, then its score in a box. lit: the side drawn brighter (the one with
// the ball, the one kicking). o: where the row starts (x, y), the gap after each side, the boxes' tones, order: which
// side is written first ([0, 1] unless said: a sport whose sides change ends can keep each on its own side). → where the
// row ends, for whatever the bar puts next
export function scoreBoxes(scr, sd, score, lit, o = {}) {
  const y = o.y ?? SAFE_Y, tones = o.tones || [E, M]; let x = o.x ?? SAFE_X;
  for (const i of o.order || [0, 1]) { const s = String(score[i]), w = textWidth(s) + 4; x += scr.text(sd.c[i].code, x, y, lit === i ? W : H) + 2; scr.rect(x, y - 1, w, 7, tones[i]); scr.text(s, x + 2, y, W); x += w + (o.gap ?? 3); }
  return x;
}
// The call in a strip (o.callY: its top), and LIVE (or REPLAY: rp) as a tag (o.tagX, o.tagY: its corner), a light
// blinking beside LIVE.
export function underBar(scr, line, rp, sec, o = {}) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const cy = o.callY ?? 13, tx = o.tagX ?? 0, ty = o.tagY ?? 111, C = chromeOf(scr), said = captionOf(C) || line; // (HL-17 a highlight's use of the overlay)
  if (said) callStrip(scr, said, cy, 'over');
  if (C) rp = true;
  // (its words kept inside the safe area, BC-23: the box grows out to the edge round them)
  const tag = tagWord(C) || (rp ? t('tv.replay') : t('tv.live')).toUpperCase(), pad = rp ? 3 : 8, x = Math.min(SW - SAFE_X - textWidth(tag), Math.max(SAFE_X, tx + pad)), y = Math.min(SH - SAFE_Y - 5, Math.max(SAFE_Y, ty + 2));
  const x0 = x - pad <= SAFE_X ? 0 : x - pad, y0 = y - 2 <= SAFE_Y ? 0 : y - 2, x1 = x + textWidth(tag) + 3 >= SW - SAFE_X ? SW : x + textWidth(tag) + 3, y1 = y + 7 >= SH - SAFE_Y ? SH : y + 7;
  scr.rect(x0, y0, x1 - x0, y1 - y0, K); scr.text(tag, x, y, W);
  if (!rp && Math.sin(sec * 4) > -0.5) scr.disc(x - 4, y + 2, 1, W);
  sourceMark(scr, C, x1 >= SW ? x0 : x1, Math.max(0, y0), x1 >= SW ? 'left' : 'right');
}
// a picture washed out, as behind the announcers: the lightest tones only
export function washOut(scr) {
  const WASH = []; WASH[W] = W; WASH[H] = W; WASH[E] = H; WASH[M] = H; WASH[S] = E; WASH[K] = E;
  for (let i = 0; i < scr.px.length; i++) scr.px[i] = WASH[scr.px[i]];
}
// A team game's studio show. n: how many sides its league has; match(seed, teams) → { bc, clips, channel(cut): the
// channel for that match cut down to its clips }; desk(scr, into, sec, line, cast, home): the announcers' view (line:
// which of the desk's lines; home: the two sides whose ground is behind them). o.each: how many clips of one match
// are shown at most (2).
export function teamStudio(seed, n, match, desk, o = {}) {
  const rng = new RNG(seed >>> 0), cast = { ump: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] };
  const pair = () => { const a = rng.int(n); return [a, (a + 1 + rng.int(n - 1)) % n]; }, home = pair();
  // (the clips: today's games of the league, as they were played (today.js), never a match made up for the show; when
  // the day has none, the library's (rundown) carries the show)
  const real = rng.shuffle(todayRecs(match.sport)); let at = 0;
  const clips = (k) => {
    const out = [];
    while (out.length < k && at < real.length) { const g = match(real[at++]); out.push(...asClips(rng.shuffle(g.clips).slice(0, o.each ?? 2), g.bc, g.channel)); }
    return out;
  };
  const mark = o.markAt === 'top' ? (scr) => { const h = t('tv.highlights').toUpperCase(); scr.rect(0, 0, SAFE_X + textWidth(h) + 3, SAFE_Y + 7, K); scr.text(h, SAFE_X, SAFE_Y, W); } // (o.markAt: where the show's mark goes, clear of the sport's own bug: 'top' left, else bottom right)
    : (scr) => { const h = t('tv.highlights').toUpperCase(), x = SW - SAFE_X - textWidth(h), y = SH - SAFE_Y - 6; scr.rect(x - 3, y - 2, SW - x + 3, SH - y + 2, K); scr.text(h, x, y, W); };
  const show = studioShow(rng, rundown(clips, match.sport), mark, (scr, into, sec, line, shot) => desk(scr, into, sec, line, cast, home, shot));
  return { ...show, cast: cast.desk };
}
// The line along the bottom in words: the call's key filled with the player it names (who, of call.team's squad; who2,
// of call.other's, else the same side's), the side, its code and n
// a place in a table as said: 1st, 2nd, 3rd, 4th … 11th, 12th
export const ord = (n) => t(n % 100 >= 11 && n % 100 <= 13 ? 'tv.pv.ord.n' : n % 10 === 1 ? 'tv.pv.ord.1' : n % 10 === 2 ? 'tv.pv.ord.2' : n % 10 === 3 ? 'tv.pv.ord.3' : 'tv.pv.ord.n', { n });
// how the booth says a team: its city or its mascot, never both, never the letters on the score bug (which it is, by the
// line: a call says it one way, the next maybe the other)
export const spoken = (team, salt = 0) => { const w = String(team?.name ?? '').trim().split(/\s+/); if (w.length < 2) return w[0] || team?.code || ''; let h = 0; for (const ch of `${salt}`) h = (h * 31 + ch.charCodeAt(0)) % 997; return h % 2 ? w.slice(0, -1).join(' ') : w.at(-1); };
export function callText(call, sd) {
  if (!call) return '';
  const tm = sd.c[call.team ?? 0], t2 = sd.c[call.other ?? call.team ?? 0], nm = (id, x = tm) => (id != null && id >= 0 ? x.squad[id]?.name ?? '' : ''), salt = `${call.key}${call.n ?? ''}${call.who ?? ''}${call.at ?? ''}`, said = spoken(tm, salt);
  return t(call.key, { name: nm(call.who), name2: nm(call.who2, t2), team: said, code: said, code2: spoken(t2, `${salt}2`), n: call.n ?? 0, r1: call.r1 != null ? ord(call.r1) : '', r2: call.r2 != null ? ord(call.r2) : '', stat: call.stat ? t(call.stat) : '', ...(call.vars || {}) });
}
// a studio show's match from around the league: one of today's games, as it was played (rec: today.js; SP: the sport's
// rules, broadcast and highlights), its clips and the channel to play them, marked Replay
export const studioMatch = (SP, channel, sport) => Object.assign((rec) => { const teams = rec.who?.teams || [0, 1], bc = rec.cut || costly(`studio:${rec.key}`, () => SP.broadcast(rec.match)); return { bc, clips: rec.hl || SP.highlights(bc), channel: (cut) => channel(cut, { teams }, { replay: true }) }; }, { sport: sport || channel.name.replace(/Channel$/, '') });
// the announcers over the washed-out picture, a clip on the big screen behind them if there is one, and the desk's line
// The studio desk at half time and full time (A-3): the station's studio, not the field; the two announcers, the big
// screen behind them (words: up to two lines on it, or shot: a picture on it), the desk's own line along the bottom
// carrying the score. No score bug or LIVE over it.
export function studioDesk(scr, into, sec, cast, line, words = [], shot = null) { scr.fill(K); studioWall(scr, sec); bigScreen(scr, sec, words, shot); anchors(scr, into, sec, cast, t('tv.bug').toUpperCase()); bottomLine(scr, line); }
export function deskOver(scr, into, sec, cast, line, shot = null) { washOut(scr); if (shot) bigScreen(scr, sec, [], shot); anchors(scr, into, sec, cast, t('tv.bug').toUpperCase()); bottomLine(scr, line); }
