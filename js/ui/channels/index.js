// What each sport's set on the Sports Book's wall shows (docs/SPORTS-TV.md, docs/FASTCAR.md): before a bet, Prize
// Packing's, Globall's and Kickball's studio shows, FastCar's qualifying, the rest a test card; after it, the game, live
// from the bet. DribbleHoops (docs/DRIBBLEHOOPS.md) and Grid Iron (docs/GRIDIRON.md) have their studio shows and their matches too. Beast Racing (docs/BEASTRACE.md): the paddock show before a bet, the race after it.
import { packingChannel, testCard, studioChannel } from './packing.js';
import { fastcarChannel, qualiChannel } from './fastcar.js';
import { globallChannel, globallStudio } from './globall.js';
import { kickballChannel, kickballStudio } from './kickball.js';
import { dribblehoopsChannel, dribblehoopsStudio } from './dribblehoops.js';
import { gridironChannel, gridironStudio, gridironAnthem, ANTHEM_SECS } from './gridiron.js';
import { broadcast } from '../../sport/packing.js';
import { raceShow, qualiShow } from '../../sport/fastcar-broadcast.js';
import { CIRCUIT } from '../../sport/track.js';
import { broadcast as glBroadcast } from '../../sport/globall.js';
import { broadcast as kbBroadcast } from '../../sport/kickball.js';
import { broadcast as dhBroadcast } from '../../sport/dribblehoops.js';
import { broadcast as giBroadcast } from '../../sport/gridiron.js';
import { cardChannel, paddockChannel } from './beastrace.js';
import { cardShow, paddockShow } from '../../sport/beastrace-broadcast.js';
import { previewOf } from '../../sport/preview.js';
import { superLines } from './boxcards.js';
import { fastcarQuali, beastWho, beastFeature, tvGame, homeAway, keyPlayers, season, boutField, packingFeature, packingBouts } from '../../run.js';
import { hoopsCards } from '../../sport/stats.js';
import { playerSeason } from '../../sport/form.js';
import { CLUBS } from '../../content/clubs.js';
import { setLeaving, setHouse, setLight } from '../fieldcam.js';
import { TEAMS } from '../../content/teams.js';
import { HOOPS } from '../../content/hoopteams.js';
import { GRID } from '../../content/gridteams.js';
import { postShow, withHighlights, leagueRec, pregameShow, withCutaways, namesOf, playsOf } from './highlights.js';
import { t } from '../../text.js';
import { costly, lazy, LIVE } from './soon.js';
import { K, S, M, E } from '../pix.js';
import { setPromoFootage } from './ads.js';

// BR-3 a sport's trailer among the commercials is cut from its league round-up's clips (each studio made once, when
// a trailer first wants it, a slice at a time: ui/channels/soon.js; till it is in, the trailer runs dark)
const TRAILER_SHOWS = { globall: globallStudio, kickball: kickballStudio, dribblehoops: dribblehoopsStudio, gridiron: gridironStudio }, trailerClips = {};
const footageOf = (sport) => (trailerClips[sport] ||= lazy(`trailer:${sport}`, () => TRAILER_SHOWS[sport](4242).segs.filter((g) => g.kind === 'hl' && g.dur > 1.2)))();
setPromoFootage((sport, scr, u, n) => {
  if (!TRAILER_SHOWS[sport]) return false;
  const clips = footageOf(sport); if (!clips?.length) return false;
  // (the play itself, clean: no bars, bugs or replay marks over it)
  const c = clips[((n % clips.length) + clips.length) % clips.length], was = scr.clean; scr.clean = true; try { c.ch.draw(scr, c.from + Math.min(u, c.dur - 0.05)); } finally { scr.clean = was; } return true;
});

// A studio show is built once for its event and kept while that event is the sport's (one a sport): coming back to
// the Book, or the wall being laid out again, tunes the set to the show it had rather than playing a dozen matches over.
const STUDIOS = new Map();
export const forgetStudios = () => STUDIOS.clear(); // (developer mode: the Book's games played again, ui/bookui.js)
// (a studio show comes back from each commercial break on the legacy montage, docs/HIGHLIGHTS.md HL-7)
// (each sport's show before the bet has the highlights cycling through it after its commercial breaks: the legacy
// montage, then the match highlights of a game: today's of this sport on the Book's wall, and two from around the
// league; docs/HIGHLIGHTS.md HL-7, HL-11)
function studio(sport, seed, make, games = () => []) { const had = STUDIOS.get(sport); if (had?.seed === seed) return had.ch; const ch = withHighlights(make(seed), sport, games); STUDIOS.set(sport, { seed, ch }); return ch; }
const gamesFor = (run, ev, seed) => () => [...(run?.fs?.book?.events || []).filter((e) => e.done && e.sport === ev.sport && e.key !== ev.key).map(recOf).filter(Boolean),
  ...[1, 2].map((k) => leagueRec(ev.sport, (seed ^ Math.imul(k, 0x85ebca6b)) >>> 0, otherTrack(ev, k)))].filter(Boolean);
// (FastCar's races from around the league are run at the circuit's other tracks: one at the track about to be raced
// would look like the race itself, before anyone has bet on it)
const otherTrack = (ev, k) => { if (ev.sport !== 'fastcar' || !ev.track) return ev.track; const i = CIRCUIT.indexOf(ev.track); return i < 0 ? ev.track : CIRCUIT[(i + k) % CIRCUIT.length]; };
export function beforeBet(run, ev, sp) {
  const seedOf = (n) => ((run.seed >>> 0) ^ Math.imul(ev.key + n, 0x9e3779b1)) >>> 0;
  const go = (sport, seed, make) => studio(sport, seed, make, gamesFor(run, ev, seed));
  if (ev.sport === 'packing') return go('packing', seedOf(7), studioChannel);
  if (ev.sport === 'fastcar' && ev.qseed != null) return go('fastcar', ev.qseed, () => qualiChannel(qualiShow(fastcarQuali(ev), ev.qseed)));
  if (ev.sport === 'globall') return go('globall', seedOf(11), globallStudio);
  if (ev.sport === 'kickball') return go('kickball', seedOf(13), kickballStudio);
  if (ev.sport === 'dribblehoops') return go('dribblehoops', seedOf(17), dribblehoopsStudio);
  if (ev.sport === 'gridiron') return go('gridiron', seedOf(19), gridironStudio);
  if (ev.sport === 'beast' && ev.card) return go('beast', ev.bseed, () => paddockChannel(paddockShow(ev.bseed, ev.card), ev.card.races.map((_, k) => beastWho(ev, k))));
  return testCard(sp.name);
}
// What it takes to play a game on the Book's wall again (its highlights, the legacy reel): { sport, key, match, who }
export function recOf(ev) {
  if (!ev.match || !tvGame(ev.sport)) return null;
  // (a card of races: the game's own is the last race bet on, the one the broadcast ends with)
  // (Prize Packing's card: the game's own is the last bout bet on, as a race card's: PP-14)
  const fk = ev.sport === 'packing' && ev.match.bouts ? packingFeature(ev) : null, pf = fk != null ? boutField(ev, fk) : ev.field;
  const m = ev.sport === 'beast' && ev.match.races ? ev.match.races[beastFeature(ev)] : fk != null ? ev.match.bouts[fk] : ev.match, key = `${ev.sport}:${m.seed ?? m.simSeed}:${ev.key}`;
  const who = ev.sport === 'packing' ? { names: pf.map((x) => x.name), animals: pf.map((x) => x.animal), records: m.records, streaks: m.streaks }
    : ev.sport === 'fastcar' ? ev.field.map((x) => x.driver)
    : ev.sport === 'globall' ? { clubs: ev.field.map((x) => x.club), records: m.records, forms: m.forms }
    : ev.sport === 'beast' ? beastWho(ev) : { teams: m.teams, records: m.records, forms: m.forms, streaks: m.streaks };
  return { sport: ev.sport, key, match: m, who };
}
// The game live from the bet; once it is over, the set stays with Paradise Sports: the post-game show (the game's
// replays, the day's highlights from every finished game on the wall, the legacy reel; docs/HIGHLIGHTS.md HL-8).
// run: the day's games (the Book's events).
export const POST_AFTER = 2; // seconds the last picture of the game holds before the show
export function liveGame(ev, sp, run = null) {
  const rec = recOf(ev), ch = withCutaways(gameChannel(ev, sp), ev.sport, rec ? namesOf(rec) : null, rec); if (!rec || !ch.show) return ch; // (cutaways while the game stops: BC-22)
  // (the post-game show is made a slice at a time from a little before the end, ui/channels/soon.js: until it is, the
  // last picture of the game holds)
  const postOf = lazy(`post:${rec.key}`, () => postShow(rec, (run?.fs?.book?.events || []).filter((e) => e.done && e.key !== ev.key).map(recOf).filter(Boolean), (rec.match.seed ?? rec.match.simSeed ?? 1) ^ 0x5f3759df, ch.show) || ch);
  let post = null; const after = () => (post ??= postOf());
  void ch.cutaways; // (the stoppages' cutaways, worked out with the game rather than in its first frame)
  // the end (PO-2): after the wide shot of the winners (each sport's own, PO-1), the crowd starts to leave, the edges
  // first, slower after a home win (the home fans stay for it)
  const fin = ch.show.beats?.find((b) => b.scene === 'final'), WIDE = fin?.wide ?? 0;
  const drawGame = (scr, sec) => {
    if (!fin || sec < fin.t + WIDE) return ch.draw(scr, sec);
    setLeaving(Math.min(fin.home ? 0.35 : 0.7, ((sec - fin.t - WIDE) / Math.max(1, ch.total - fin.t)) * (fin.home ? 0.5 : 1.1)));
    try { ch.draw(scr, sec); } finally { setLeaving(0); setHouse(null); setLight(null); }
  };
  const game = { ...ch, draw(scr, sec) { if (LIVE && sec > ch.total - 45) after(); if (sec < ch.total + POST_AFTER || !ev.done) return drawGame(scr, sec); const p = after(); if (!p) return drawGame(scr, ch.total - 1e-3); p.draw(scr, sec - ch.total - POST_AFTER); }, get post() { return post; } };
  // the pregame first (PG-1, PG-2): the desk and the tale of the tape, then the game's own opening
  const pre = pregameOf(ev); if (!pre) return game;
  const P = pre.dur;
  return { ...game, total: ch.total + P, finale: ch.finale != null ? ch.finale + P : ch.finale, pregame: P, inner: game,
    draw(scr, sec) { if (sec < P) return pre.draw(scr, sec, sec); game.draw(scr, sec - P); }, get post() { return post; } };
}
// What the desk says before a game between two, read off the league as it stood when the ticket went on: the records,
// home and road, form and streaks. (A race's field is set up by its own show.)
function pregameOf(ev) { const d = pregameData(ev); return d && pregameShow(d); }
// what the pregame is made from, as data (WV-6: read off the league as it stood, never the game to come)
export function pregameData(ev) {
  if (ev.sport === 'packing' && ev.card && ev.match?.bouts) { const k = packingBouts(ev)[0] ?? 0; ev = { ...ev, field: boutField(ev, k), match: ev.match.bouts[k], card: null }; } // (PP-14: the tale of the tape of the first bout bet on)
  if (!['globall', 'kickball', 'dribblehoops', 'gridiron', 'packing'].includes(ev.sport) || ev.field.length !== 2) return null;
  const names = ev.field.map((x) => x.name), rec = ev.match?.records || [], forms = ev.match?.forms || [], streaks = ev.match?.streaks || [];
  const H = ev.field.findIndex((x) => x.home), ha = H >= 0 ? names.map((n) => homeAway(ev.sport, n)) : null;
  const lines = [];
  if (H >= 0) lines.push(t('tv.pg.host', { a: names[H], b: names[1 - H] }));
  if (rec.length === 2) lines.push(t('tv.pg.records', { a: names[0], b: names[1], ra: rec[0].join('-'), rb: rec[1].join('-') }));
  if (ha) lines.push(t('tv.pg.homeRoad', { a: names[H], b: names[1 - H], hw: ha[H][0], hl: ha[H][1], aw: ha[1 - H][2], al: ha[1 - H][3] }));
  [0, 1].forEach((i) => { const s = streaks[i]; if (s >= 3) lines.push(t('tv.pg.streakHot', { name: names[i], n: s })); else if (s <= -3) lines.push(t('tv.pg.streakCold', { name: names[i], n: -s }));
    if (forms[i] >= 2) lines.push(t('tv.pg.hot', { name: names[i], n: 2 })); else if (forms[i] <= -2) lines.push(t('tv.pg.cold', { name: names[i], n: 2 })); });
  const rows = [];
  if (rec.length === 2) rows.push([t('tv.pg.row.record'), rec[0].join('-'), rec[1].join('-')]);
  if (ha) rows.push([t('tv.pg.row.home'), ...[0, 1].map((i) => (i === H ? `H ${ha[i][0]}-${ha[i][1]}` : `R ${ha[i][2]}-${ha[i][3]}`))]);
  if (forms.length === 2) rows.push([t('tv.pg.row.form'), ...forms.map((f) => (f > 0 ? `+${f}` : String(f)))]);
  if (streaks.length === 2) rows.push([t('tv.pg.row.streak'), ...streaks.map((s) => (s > 0 ? `W${s}` : s < 0 ? `L${-s}` : '-'))]);
  // each side's key player this season, warming up (PG-3, DK-4), and the last game each side played (PG-4)
  const team = (i) => ev.sport === 'globall' ? CLUBS[ev.field[i].club] : ev.sport === 'kickball' ? TEAMS[ev.field[i].team] : ev.sport === 'dribblehoops' ? HOOPS[ev.field[i].team] : ev.sport === 'gridiron' ? GRID[ev.field[i].team] : null;
  const keys = [0, 1].flatMap((i) => { const tm = team(i); if (!tm) return []; return keyPlayers(ev.sport, names[i], 1).map((k) => { const pl = [...(tm.squad || []), ...(tm.pen || [])].find((x) => x.name === k.name) || {}; return { side: i, name: k.name, num: k.num ?? pl.num, animal: pl.animal, kit: tm.kit, say: k.say }; }); });
  const recent = team(0) ? [0, 1].map((i) => leagueRec(ev.sport, (ev.key * 2654435761 + i * 97) >>> 0, null, ev.field[i].club ?? ev.field[i].team) || null) : [];
  // the warm-up on the field (PG-3) is each side's walk-out from its last game (WV-6: never this game's own picture,
  // which is live and not seen until it is over)
  // (each side's star for the studio's screens: its key player this season, or before a season has any, its
  // playmaker or striker by position)
  const STAR = ['ST', 'FW', 'CF', 'QB', 'PG', 'SF', 'R', 'K'], stars = [0, 1].map((i) => { const tm = team(i); if (!tm) return null; const k = keys.find((x) => x.side === i && x.animal); if (k) return k;
    const sq = tm.squad || [], pl = STAR.map((pos) => sq.find((x) => x.pos === pos)).find(Boolean) || sq.at(-1); return pl ? { side: i, name: pl.name, num: pl.num, animal: pl.animal, kit: tm.kit } : null; });
  // (PG-8 the league's numbers: each side's a game with its rank, its superlatives for the desk, the key matchups)
  const ix = ev.field.map((x) => x.club ?? x.team), preview = ix.every((x) => x != null) ? previewOf(ev.sport, ix, season()) : null;
  if (preview) lines.splice(Math.min(lines.length, 3), 0, ...superLines(preview, names));
  const who = ev.sport === 'globall' ? { clubs: ix } : { teams: ix };
  // (a bout's two fighters stand in for stars: their own animals, in light and dark)
  if (ev.sport === 'packing') ev.field.forEach((x, i) => { stars[i] = { side: i, name: x.name, animal: x.animal, kit: { shirt: i ? 'dark' : 'light' } }; });
  const anthem = ev.sport === 'gridiron' ? (scr, k, sec) => gridironAnthem(scr, k, sec, { teams: ix }) : null; // (each sport its own anthem: Grid Iron's both teams on their sidelines, helmets off, the flag over the stand)
  return { sport: ev.sport, names, lines, rows, keys, stars, recent, preview, who, anthem, anthemSecs: anthem ? ANTHEM_SECS : undefined, codes: [0, 1].map((i) => team(i)?.code), seed: ev.key * 7919 + 1 };
}
function gameChannel(ev, sp) {
  if (!ev.match) return testCard(sp.name);
  // (PP-14: the card's bouts bet on, one after another, each its whole broadcast; the last of them is the game's own show)
  if (ev.sport === 'packing' && ev.match.bouts) { const parts = ev.match.watch.map((k) => { const M = ev.match.bouts[k], f = boutField(ev, k), bc = broadcast(M); return { bc, ch: packingChannel(bc, { names: f.map((x) => x.name), animals: f.map((x) => x.animal), records: M.records, streaks: M.streaks }) }; });
    return { ...boutsChannel(parts.map((p) => p.ch)), show: parts.at(-1).bc }; }
  if (ev.sport === 'packing') return withShow(broadcast(ev.match), (bc) => packingChannel(bc, { names: ev.field.map((x) => x.name), animals: ev.field.map((x) => x.animal), records: ev.match.records, streaks: ev.match.streaks }));
  if (ev.sport === 'fastcar') return withShow(costly(`race:${ev.key}:${ev.match.simSeed}:${ev.match.track}`, () => raceShow(ev.match)), (sh) => fastcarChannel(sh, ev.field.map((x) => x.driver), { cards: ev.cards, season: ev.season ?? 1 }));
  // (Globall's match is kept without its plays: its seed plays them again)
  if (ev.sport === 'globall') return withShow(glBroadcast({ ...ev.match, ev: playsOf('globall', ev.match).ev }), (bc) => globallChannel(bc, { clubs: ev.field.map((x) => x.club), records: ev.match.records, forms: ev.match.forms, seasons: ev.match.seasons }));
  // (a team game is kept without its plays, as Globall's: its seed plays them again)
  const again = (sport) => ({ ...ev.match, ev: playsOf(sport, ev.match).ev }), sides = () => ({ teams: ev.match.teams, records: ev.match.records, forms: ev.match.forms, streaks: ev.match.streaks });
  // (DB-37: each starter's card for the introductions, from their season and how they have done against tonight's side)
  const hoopCards = () => hoopsCards(ev.match.teams, season(), ev.field.map((x) => x.name));
  // (KB-50 each kicker's season for the graphics: their line this season, or last season's before they have played)
  const kbSeason = () => ev.match.teams.map((tm) => Object.fromEntries(TEAMS[tm].squad.map((p) => [p.name, playerSeason('kickball', tm, p.name, season())])));
  if (ev.sport === 'kickball') return withShow(kbBroadcast(again('kickball')), (bc) => kickballChannel(bc, { ...sides(), season: kbSeason() }));
  if (ev.sport === 'dribblehoops') return withShow(dhBroadcast(again('dribblehoops')), (bc) => dribblehoopsChannel(bc, { ...sides(), cards: hoopCards() }));
  if (ev.sport === 'gridiron') { const full = playsOf('gridiron', ev.match); return withShow(giBroadcast({ ...ev.match, ev: full.ev, stats: full.stats }), (bc) => gridironChannel(bc, sides())); }
  // (the races bet on, one after another, each with all of its own broadcast; the last of them is the game's own show,
  // for the post-game show's replays)
  if (ev.sport === 'beast') { const sh = cardShow(ev.match.watch.map((race) => ({ m: ev.match.races[race], race, of: ev.card.races.length })), ev.match.simSeed); return { ...cardChannel(sh, ev.card.races.map((_, k) => beastWho(ev, k))), show: sh.parts.at(-1).show }; }
  return testCard(sp.name);
}
// channels one after another (PP-14: a fight card's bouts), each to its end
function boutsChannel(chans) {
  const at = []; let T = 0; for (const c of chans) { at.push(T); T += c.total; }
  return { total: T, draw(scr, sec) { let n = chans.length - 1; while (n > 0 && sec < at[n]) n--; chans[n].draw(scr, sec - at[n]); } };
}
// What a set shows while its channel is being made (ui/channels/soon.js): the snow of a tube between stations
export const snow = { total: Infinity, draw(scr, sec) { let x = (Math.floor(sec * 24) * 2654435761) >>> 0; const px = scr.px, T = [K, K, S, M, E];
  for (let i = 0; i < px.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; px[i] = T[(x >>> 0) % 5]; } } };
// a channel and the broadcast it draws (kept for the post-game show's replays: the game is not played again for them)
const withShow = (show, make) => ({ ...make(show), show });

// When the segment on screen at `sec` ends (docs/BOOKIE.md, WV-4): a bet waits for it before the set cuts to the match.
// The highlights between a show's breaks, the montage, or the show's own segment (a desk, a clip, a commercial, a
// qualifying lap); a set with no segments (a test card) cuts at once. → the show's clock at the cut
export function cutAt(ch, sec) {
  if (ch?.advance && ch.inner) { const st = ch.advance(sec); if (st.pieces) return st.at + st.pieces[st.i].dur; const b = st.base + (sec - st.at); return Math.min(st.at + (st.until - st.base), sec + (segEnd(ch.inner, b) - b)); }
  return segEnd(ch, sec);
}
function segEnd(ch, b) {
  const show = ch?.segs ? ch : ch?.show, segs = show?.segs; if (!segs?.length) return b;
  const end = segs.at(-1).t + segs.at(-1).dur, from = show.loopFrom ?? 0, len = show.loopLen ?? end - from;
  let x = b; if (x >= end && len > 0) x = from + ((x - from) % len);
  const s = segs.find((g) => x >= g.t && x < g.t + g.dur); return s ? b + (s.t + s.dur - x) : b;
}
