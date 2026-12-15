// The lab's games (tools/, tests/): a game picked by a seed, for looking at a sport's broadcast, cameras and highlights
// outside the calendar. Nothing in the game calls this: what the game's sets show is the calendar's own games, as they
// were played (js/today.js), never one made up for a show.
import { leagueGame } from './highlights.js';
import { castOf } from './beastrace.js';
import { script as pkScript } from '../../sport/packing.js';
import * as FC from '../../sport/fastcar.js';
import * as BR from '../../sport/beastrace.js';
import { DRIVERS } from '../../content/drivers.js';
import { HOME_CLUBS } from '../../content/clubs.js';
import { TEAMS } from '../../content/teams.js';
import { HOOPS } from '../../content/hoopteams.js';
import { GRID } from '../../content/gridteams.js';
import { PACKERS, rivalsOf } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { costly } from './soon.js';
import { todayPut } from '../../today.js';

export const leagueRec = (sport, seed, track = null, side = null) => costly(`league:${sport}:${seed >>> 0}:${track}:${side}`, () => playLeague(sport, seed, track, side));
function playLeague(sport, seed, track, side) {
  const rng = new RNG(seed >>> 0), pair = (n) => { const a = side ?? rng.int(n); return [a, (a + 1 + rng.int(n - 1)) % n]; }, key = `${sport}:league:${seed >>> 0}`;
  if (sport === 'packing') { const [a] = pair(PACKERS.length), rv = rivalsOf(PACKERS[a]), two = [PACKERS[a], rv[rng.int(rv.length)]]; // (a pair of one weight class)
    return { sport, key, match: pkScript(seed, two.map((x) => ({ ...x, p: 0.5 }))), who: { names: two.map((x) => x.name), animals: two.map((x) => x.animal), records: two.map((x) => [x.w, x.l]), streaks: two.map((x) => x.s) } }; }
  if (sport === 'globall') { const c = pair(HOME_CLUBS.length); return { sport, key, match: leagueGame('globall', seed, c.map((club) => ({ p: 0.5, club }))), who: { clubs: c } }; }
  if (sport === 'kickball') { const c = pair(TEAMS.length); return { sport, key, match: leagueGame('kickball', seed, c.map((team) => ({ p: 0.5, team }))), who: { teams: c } }; }
  if (sport === 'dribblehoops') { const c = pair(HOOPS.length); return { sport, key, match: leagueGame('dribblehoops', seed, c.map((team) => ({ p: 0.5, team }))), who: { teams: c } }; }
  if (sport === 'gridiron') { const c = pair(GRID.length); return { sport, key, match: leagueGame('gridiron', seed, c.map((team) => ({ p: 0.5, team }))), who: { teams: c } }; }
  if (sport === 'fastcar') return { sport, key, match: FC.script(seed, DRIVERS.map((d) => d.aggr), ...(track ? [track] : [])), who: DRIVERS.map((_, i) => i) };
  if (sport === 'beast') { const c = BR.card(seed); return { sport, key, match: BR.script(seed, BR.runnersOf(c), c), who: castOf(c) }; }
  return null;
}

// (the checks: a day's worth of the lab's games put in as today's, so a studio show has games to cut from, as the
// calendar's games give it in play)
export function labDay(sports = ['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron'], n = 8) {
  for (const sport of sports) for (let i = 0; i < n; i++) { const rec = leagueRec(sport, 1000 + i); if (rec) todayPut({ ...rec, key: `${sport}:lab:${i}` }); }
}
