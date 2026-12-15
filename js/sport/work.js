// The games the Book's TVs play out, as jobs that can be done anywhere (TV-18): on the page, or on another core in a
// worker (ui/channels/soon.js, js/sport/worker.js). A job is a plain array, [name, ...args], so it can be posted; its
// result is plain data (arrays, typed arrays, plain objects), so it can be posted back. The same code plays the game
// either way, so it comes out the same.
import * as PK from './packing.js';
import * as GI from './gridiron.js';
import * as DH from './dribblehoops.js';
import * as KB from './kickball.js';
import * as GL from './globall.js';
import * as FC from './fastcar.js';
import { fieldFor } from './trackfield.js';

const SPORT = { packing: PK, gridiron: GI, dribblehoops: DH, kickball: KB, globall: GL };
const LITE = new Set(['gridiron', 'dribblehoops']); // (the sports with a quick, results-only playing)
// (the page's derivation, ui/channels/derive.js deriveParts, set where it is loaded: the worker loads it too)
export const WORK = { parts: null, sheet: null };
const leanOf = (m) => { const { ev, ...rest } = m; void ev; return rest; };
export const JOBS = {
  // SIM-C a run's game played and everything it leaves made from it here, on this core: → { m (its result and numbers,
  // without its plays), parts (its page, its plays and their footage, the run's cut of it) }; its playing never leaves
  played: (sport, seed, field, opt = {}, key = '') => {
    const m = JOBS.league(sport, seed, field, opt), who = sport === 'globall' ? { clubs: field.map((x) => x.club) } : { teams: field.map((x) => x.team) };
    const parts = WORK.parts ? WORK.parts({ sport, key, match: m, who }) : null;
    return { m: { ...leanOf(m), __sheet: WORK.sheet ? WORK.sheet(sport, m, { clubs: field.map((x) => (sport === 'globall' ? x.club : x.team)) }) : undefined }, parts };
  },
  // a game played and its broadcast cut (a studio show's game, a commercial's backdrop)
  show: (sport, seed, field) => SPORT[sport].broadcast(SPORT[sport].script(seed, field)),
  // a game played for its result and its plays (a league game for the highlights)
  script: (sport, seed, field, lite = false) => (LITE.has(sport) ? SPORT[sport].script(seed, field, lite) : SPORT[sport].script(seed, field)),
  // a game's plays, from what the Book kept of it (its seed, strengths and sides)
  sim: (sport, seed, s, sides) => SPORT[sport].simulate(seed, s, sides),
  // SL-11 a league's game as the league plays it (run.js league().play), for the games before a new game's first day
  // (every game in full, frame for frame: the result, the numbers and the highlights all come from this one playing, SIM-A)
  league: (sport, seed, field, opt = {}) => (sport === 'globall' ? GL.script(seed, field, false, !!opt.league) : sport === 'kickball' ? KB.script(seed, field) : DH.script(seed, field)),
  // a Grand Prix run
  race: (seed, aggr, track) => FC.simulate(seed, { aggr, track }),
  // a FastCar circuit's ground (its scenery's heaviest part)
  field: (id) => fieldFor(id),
};
export const runJob = ([name, ...args]) => JOBS[name](...args);
