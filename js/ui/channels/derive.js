// A game played, everything it leaves taken from it at once (SIM-B, SIM-J; docs/SIM.md): from the one playing of it
// (every frame of it, as a set would draw it), as soon as it is played:
//   its SportNet page (the box score, the numbers, the play by play, the story), into the vault (page:<key>);
//   its plays offered to the library (the classics, each team's and player's best), each kept play's footage cut
//     from its broadcast into the vault (clip:<play id>);
//   what the run's TV cuts from it (the studio shows, the post-game round-up, the walk-outs): its broadcast cut down to
//     the stretches those show (its match reel, its recap, its studio clips, its best moments), with its moments and
//     recap as the whole game gave them.
// Then the playing is let go: nothing shows the game again from anything but these, and nothing plays it again.
// → the game as the run keeps it: { sport, key, who, cut, moments, recap, hl, score } (today.js)
import * as GL from '../../sport/globall.js';
import * as KB from '../../sport/kickball.js';
import * as DH from '../../sport/dribblehoops.js';
import * as GI from '../../sport/gridiron.js';
import { broadcast as pkBroadcast } from '../../sport/packing.js';
import { momentsOf, recapOf, storyOf, matchReelOf, offerLegacy, legacyScore, LEGACY_MIN, gridCutOf } from '../../sport/highlights.js';
import { boxOf } from '../../sport/boxscore.js';
import { statsOf } from '../../sport/stats.js';
import { gridSheet } from './statnet.js';
import { playerOfPlay, namesOf, cutShow, span } from './highlights.js';
import { vaultPut, vaultDel } from '../../vault.js';
import { setDerive } from '../../run.js';
import { WORK } from '../../sport/work.js';

const CAST = { globall: GL.broadcast, kickball: KB.broadcast, dribblehoops: DH.broadcast, gridiron: GI.broadcast };
const HL = { globall: GL.highlights, kickball: KB.highlights, dribblehoops: DH.highlights, gridiron: GI.highlights };
// the library's own copy of a game: without its plays
const lean = (rec) => { const { ev, ...m } = rec.match || {}; void ev; return m; };

// Everything a game leaves, made from its playing without keeping any of it (so it can be made on another core, the
// playing never leaving it): → { kept (the run's cut of it), page, offer (its plays for the library: the moments, the
// story, who made each, and the footage of each that could be kept) }
const keepable = (m) => m.kind !== 'k' && m.kind !== 'celebrate' && legacyScore(m) >= LEGACY_MIN - 1;
export function deriveParts(rec) {
  const sport = rec?.sport, lib = { sport, key: rec.key, who: rec.who };
  if (sport === 'packing') { // (a bout: its broadcast is small, kept whole as the run's and as a kept play's footage)
    const show = pkBroadcast(rec.match), moments = momentsOf(sport, show), story = storyOf(sport, show, moments), whos = {}, clips = {};
    for (const m of moments) { whos[m.id] = playerOfPlay(rec, m); if (keepable(m)) clips[m.id] = { show }; }
    return { kept: { ...rec, cut: show, moments, recap: recapOf(sport, show, undefined, moments) }, page: null, offer: { rec: { ...lib, match: rec.match }, moments, story, whos, clips } };
  }
  const cast = CAST[sport]; if (!cast || !rec.match?.ev) return null;
  const parts0 = {};
  const show = cast(rec.match), moments = momentsOf(sport, show), recap = recapOf(sport, show, undefined, moments), story = storyOf(sport, show, moments);
  const m = show.match || rec.match, who = { ...(rec.who || {}), names: namesOf(rec) };
  // the page (SN-6): kept, so SportNet shows the game without it
  let grid = null; if (sport === 'gridiron') { try { const g = gridSheet(m, rec.who.teams); grid = { pages: g.pages.filter((p) => p.title === 'PLAY BY PLAY') }; } catch { grid = null; } }
  const page = { key: rec.key, sport, who: rec.who, score: m.score, winner: m.winner, box: boxOf(sport, show, who), sheet: statsOf(sport, m, who), story, grid, moments: moments.map(({ id, kind, side, pl, t0, ta, tk, t1, merit, tags, score }) => ({ id, kind, side, pl, t0, ta, tk, t1, merit, tags, score })) };
  // the library's: who made each play, and the footage of each that could be kept
  const whos = {}, clips = {}; for (const x of moments) { whos[x.id] = playerOfPlay(rec, x); if (keepable(x)) clips[x.id] = { show: cutShow(show, [span(x)]) }; }
  // the run's: what the TV cuts from it
  const hl = HL[sport](show) || [], reel = matchReelOf(sport, show, moments);
  // WN-8 the full-game highlights (Grid Iron): its plays chosen from the whole game, now (the cut keeps no plays), with
  // their footage kept for SportNet (gcut:<key>) and the run's cut holding them too
  const gcut = sport === 'gridiron' ? gridCutOf(show, moments) : null;
  if (gcut?.length) parts0.gcut = { picks: gcut, story, show: cutShow(show, gcut.map(span)) };
  const wins = [...(gcut || []).map(span), ...(reel.clips || []).flatMap((c) => [{ t0: c.live[0], t1: c.live[1] }, ...(c.slow ? [{ t0: c.slow.slow[0], t1: c.slow.slow[1] }] : [])]),
    ...(recap.clips || []).map(span), ...hl.map((c) => ({ t0: c.t0 - 1, t1: c.t1 + 1 })), ...moments.slice().sort((a, b) => (b.merit ?? 0) - (a.merit ?? 0)).slice(0, 6).map(span)];
  return { kept: { sport, key: rec.key, who: rec.who, cut: { ...cutShow(show, wins), clips: show.clips }, moments, recap, hl, score: m.score, gcut: gcut || null }, page, offer: { rec: { ...lib, match: lean(rec) }, moments, story, whos, clips }, ...parts0 };
}
// What a game left, put where it is kept: its page into the vault, its plays into the library (each kept one's footage
// into the vault); → the run's cut of it
export function keepDerived(parts) {
  if (!parts) return null; const { page, offer } = parts, key = offer.rec.key;
  if (page) vaultPut(`page:${key}`, page);
  if (parts.gcut) { vaultPut(`gcut:${key}`, parts.gcut); keepCut(key); }
  offerLegacy(offer.rec.sport, offer.rec, offer.moments, offer.story, undefined, (m) => offer.whos[m.id] || {}, (m, id) => offer.clips[String(id).slice(key.length + 1)] || null);
  return parts.kept;
}
// WN-8 a game's full-game highlights footage (about 3 MB) is kept for the GCUT_KEEP latest games, the oldest let go
export const GCUT_KEEP = 40;
function keepCut(key) {
  let ks = []; try { ks = JSON.parse(localStorage.getItem('rp.gcut') || '[]'); } catch { return; }
  ks = ks.filter((k) => k !== key).concat(key); const gone = ks.length > GCUT_KEEP ? ks.splice(0, ks.length - GCUT_KEEP) : [];
  if (gone.length) vaultDel(gone.map((k) => `gcut:${k}`));
  try { localStorage.setItem('rp.gcut', JSON.stringify(ks)); } catch { /* (none kept: nothing let go) */ }
}
export const deriveGame = (rec) => keepDerived(deriveParts(rec));
setDerive(deriveGame, keepDerived);
WORK.parts = deriveParts; WORK.sheet = statsOf;
