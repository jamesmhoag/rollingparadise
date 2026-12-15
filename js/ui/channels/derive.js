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
import { momentsOf, recapOf, storyOf, matchReelOf, replayOf, offerLegacy } from '../../sport/highlights.js';
import { boxOf } from '../../sport/boxscore.js';
import { statsOf } from '../../sport/stats.js';
import { gridSheet } from './statnet.js';
import { playerOfPlay, namesOf } from './highlights.js';
import { vaultPut } from '../../vault.js';
import { setDerive } from '../../run.js';

const CAST = { globall: GL.broadcast, kickball: KB.broadcast, dribblehoops: DH.broadcast, gridiron: GI.broadcast };
const HL = { globall: GL.highlights, kickball: KB.highlights, dribblehoops: DH.highlights, gridiron: GI.highlights };
// a broadcast cut to the stretches wanted ([{ t0, t1 }]): their beats and a few either side, the match without its
// plays (the cut draws from its beats alone, as globall.js cutTo's do)
export function cutShow(show, wins) {
  const B = show?.beats; if (!B?.length) return show;
  const at = (sec) => { let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= sec) lo = mid; else hi = mid - 1; } return lo; };
  const keep = new Set(); for (const w of wins) { if (!(w.t1 >= w.t0)) continue; for (let i = Math.max(0, at(w.t0) - 3); i <= Math.min(B.length - 1, at(w.t1) + 2); i++) keep.add(i); }
  return { ...show, beats: [...keep].sort((a, b) => a - b).map((i) => B[i]), overlays: [], match: { ...show.match, ev: null } };
}
const span = (m) => { const r = replayOf(m); return { t0: Math.min(r.live?.[0] ?? m.t0 ?? m.tk - 3, r.slow?.[0] ?? Infinity, m.t0 ?? Infinity) - 0.6, t1: Math.max(r.live?.[1] ?? m.t1 ?? m.tk + 1, r.slow?.[1] ?? 0, m.t1 ?? 0) + 0.6 }; };
// the library's own copy of a game: without its plays
const lean = (rec) => { const { ev, ...m } = rec.match || {}; void ev; return m; };

export function deriveGame(rec) {
  const sport = rec?.sport;
  if (sport === 'packing') { // (a bout: its broadcast is small, kept whole as the run's and as a kept play's footage)
    const show = pkBroadcast(rec.match), moments = momentsOf(sport, show), story = storyOf(sport, show, moments);
    offerLegacy(sport, { sport, key: rec.key, match: rec.match, who: rec.who }, moments, story, undefined, (m) => playerOfPlay(rec, m), () => ({ show }));
    return { ...rec, cut: show, moments, recap: recapOf(sport, show, undefined, moments) };
  }
  const cast = CAST[sport]; if (!cast || !rec.match?.ev) return null;
  const show = cast(rec.match), moments = momentsOf(sport, show), recap = recapOf(sport, show, undefined, moments), story = storyOf(sport, show, moments);
  const m = show.match || rec.match, who = { ...(rec.who || {}), names: namesOf(rec) };
  // the page (SN-6): kept, so SportNet shows the game without it
  let grid = null; if (sport === 'gridiron') { try { const g = gridSheet(m, rec.who.teams); grid = { pages: g.pages.filter((p) => p.title === 'PLAY BY PLAY') }; } catch { grid = null; } }
  vaultPut(`page:${rec.key}`, { key: rec.key, sport, who: rec.who, score: m.score, winner: m.winner, box: boxOf(sport, show, who), sheet: statsOf(sport, m, who), story, grid, moments: moments.map(({ id, kind, side, pl, t0, ta, tk, t1, merit, tags, score }) => ({ id, kind, side, pl, t0, ta, tk, t1, merit, tags, score })) });
  // the library: its plays, each kept one's footage
  offerLegacy(sport, { sport, key: rec.key, match: lean(rec), who: rec.who }, moments, story, undefined, (x) => playerOfPlay(rec, x), (x) => ({ show: cutShow(show, [span(x)]) }));
  // the run's: what the TV cuts from it
  const hl = HL[sport](show) || [], reel = matchReelOf(sport, show, moments);
  const wins = [...(reel.clips || []).flatMap((c) => [{ t0: c.live[0], t1: c.live[1] }, ...(c.slow ? [{ t0: c.slow.slow[0], t1: c.slow.slow[1] }] : [])]),
    ...(recap.clips || []).map(span), ...hl.map((c) => ({ t0: c.t0 - 1, t1: c.t1 + 1 })), ...moments.slice().sort((a, b) => (b.merit ?? 0) - (a.merit ?? 0)).slice(0, 6).map(span)];
  return { sport, key: rec.key, who: rec.who, cut: { ...cutShow(show, wins), clips: show.clips }, moments, recap, hl, score: m.score };
}
setDerive(deriveGame);
