// A game played, its highlights taken (SIM-B): from the one playing of it (every frame of it, as the set would draw it),
// its broadcast cut, its moments read, its story told, and its plays offered to the library (the classics, each team's
// and each player's best), as the post-game show offers a game it has aired. The game's record and numbers are put
// down by the league as it is played (run.js); this is the rest of what a game leaves behind.
import * as GL from './globall.js';
import * as KB from './kickball.js';
import * as DH from './dribblehoops.js';
import * as GI from './gridiron.js';
import { broadcast as pkBroadcast } from './packing.js';
import * as FORM from './form.js';
import { momentsOf, storyOf, offerLegacy } from './highlights.js';
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';
import { GRID } from '../content/gridteams.js';

const CAST = { packing: pkBroadcast, globall: GL.broadcast, kickball: KB.broadcast, dribblehoops: DH.broadcast, gridiron: GI.broadcast };
const LISTS = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
// the sides' names
export function sideNames(rec) {
  const w = rec.who || {};
  if (rec.sport === 'packing') return w.names || [];
  const L = LISTS[rec.sport]; return L ? (w.clubs || w.teams || []).map((i) => L[i % L.length]?.name ?? '') : [];
}
// who a play goes under (as ui/channels/highlights.js playerOfPlay)
function whoOf(rec, m) {
  const names = sideNames(rec), w = rec.who || {};
  if (rec.sport === 'packing') return { player: names[m.side] || null, team: null };
  const ix = rec.sport === 'globall' ? w.clubs?.[m.side] : w.teams?.[m.side], team = names[m.side] || null;
  if (ix == null || m.pl == null || m.pl < 0) return { player: null, team };
  const p = rec.sport === 'kickball' ? KB.playerOf(ix, m.pl) : rec.sport === 'gridiron' ? GI.playerOf(ix, m.pl) : FORM.squadOf(rec.sport, ix)?.[m.pl];
  return { player: p?.name || null, team };
}
// the match as the library keeps it: without its plays (they come again from its seed, the same, when a classic airs)
const lean = (rec) => { const { ev, ...m } = rec.match || {}; return rec.sport === 'packing' ? rec.match : m; };
// rec: { sport, key, match (its full playing), who } → how many of its plays went into the classics
export function derive(rec) {
  const cast = CAST[rec?.sport]; if (!cast || !rec.match || (rec.sport !== 'packing' && !rec.match.ev)) return 0; // (a bout's playing is the match itself)
  let show; try { show = cast(rec.match); } catch { return 0; }
  const moments = momentsOf(rec.sport, show); if (!moments?.length) return 0;
  const story = storyOf(rec.sport, show, moments);
  return offerLegacy(rec.sport, { sport: rec.sport, key: rec.key, match: lean(rec), who: rec.who }, moments, story, undefined, (m) => whoOf(rec, m));
}
