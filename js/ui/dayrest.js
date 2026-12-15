// The rest of the floor's run (run.js dayRest): the run's games no Book offers, each played in full as the floor
// opens, on the other cores where it can be (else here, one between frames), and put down as it comes back. Every game
// of the run is played before anything is bet on it or shown of it: the Book waits for this (restPending), and nothing
// is played after a ticket is bought. Whatever has not come back when the floor is left is played then (closeSlate).
import * as R from '../run.js';
import { awayJob, dropQueued } from './channels/soon.js';
import { runJob } from '../sport/work.js';
import { warmLibrary } from './channels/highlights.js';
import { forgetStudios } from './channels/index.js';

R.ON_PAGE.away = true; // (the run's early games played here too, on the other cores, not as the run opens on the page)
let doing = null, seed = null, out = 0; const waiting = [];
const tick = () => new Promise((ok) => setTimeout(ok, 0));
const done = () => { if (--out <= 0) { out = 0; for (const f of waiting.splice(0)) f(); } };
export function playRest(run) {
  if (!run?.fs) return; const tag = `${run.seed}:${run.fs.day}`; if (doing === tag) return; doing = tag;
  dropQueued(); // (the last floor's queued builds let go: soon.js)
  if (seed !== run.seed) { seed = run.seed; forgetStudios(); } // (a new run: the last run's studio shows let go, with everything they cut from)
  // (the library's plays the floor's shows may air, read ahead from the vault: every sport's classics, the Book's sides')
  warmLibrary((run.fs.book?.events || []).flatMap((e) => (e.field || []).filter((x) => x.name && (x.team != null || x.club != null)).map((x) => [e.sport, x.name]))).catch(() => {});
  for (const g of R.dayRest(run)) {
    out++;
    if (g.here) { tick().then(() => g.here()).catch((e) => console.warn('the rest of the run: a game failed to play; it is played when the floor is left', g.key, e)).finally(done); continue; }
    (awayJob(g.key, g.job) ?? tick().then(() => runJob(g.job))).then((m) => g.put(m)).catch((e) => console.warn('the rest of the run: a game failed to play; it is played when the floor is left', g.key, e)).finally(done);
  }
}
// how many of the run's games are still being played (the Book opens when none are)
export const restPending = () => out;
// → a promise, settled when every game of the run is played
export const restDone = () => (out ? new Promise((ok) => waiting.push(ok)) : Promise.resolve());
