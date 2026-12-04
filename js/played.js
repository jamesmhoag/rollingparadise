// Every game is played out once a run (TV-15). A game is a simulation run from its seed: the Book plays it when the
// floor opens (its props and its ticket's result), its set shows it, the post-game shows and the highlights cut from
// it, all from the one playing, kept here by what makes it that game (simKey). A game is let go once nothing can show
// it again: when a floor opens, the games last wanted two floors ago go. A new run starts with none.
// In developer mode the Book plays its games again each time it opens (ui/bookui.js), so a change to a sport shows.
// gate(key, job): what is asked before a game is played (ui/channels/soon.js: a build made a slice at a time stops there
// when its time is up, or while the game is played on another core, throwing, and comes back for it)
const games = new Map(); let owner = null, floor = 0, gate = null;
export const setPlayGate = (fn) => { gate = fn; };
// key → the game make() plays out, played the first time it is asked for. job: the same as a job that can be played
// anywhere (js/sport/work.js), so a build on the page can have it played on another core instead (TV-18)
export function once(key, make, job = null) {
  const e = games.get(key); if (e) { e.floor = floor; return e.v; }
  gate?.(key, job); const v = make(); games.set(key, { v, floor }); return v;
}
// a game played elsewhere (another core), kept as if played here
export const putPlayed = (key, v) => { if (!games.has(key)) games.set(key, { v, floor }); };
export const isPlayed = (key) => games.has(key);
// what makes a game that game: its sport, seed, the sides' strengths and who they are (and lite: a sport's quick
// playing, results only, for its odds and the league's other games)
export const simKey = (sport, seed, s, sides, lite = false) => `sim:${sport}:${seed >>> 0}:${s}:${JSON.stringify(sides ?? null)}${lite ? ':lite' : ''}`;
// a floor of a run opens: a new run's games start from none; the games no floor since the last one wanted go
export function playedOn(run) {
  if (owner !== run.seed) { games.clear(); owner = run.seed; }
  floor = run.floor | 0;
  for (const [k, e] of games) if (e.floor < floor - 1) games.delete(k);
}
export const forgetPlayed = () => games.clear();
export const playedCount = () => games.size;
export const playedKeys = () => [...games.keys()];
