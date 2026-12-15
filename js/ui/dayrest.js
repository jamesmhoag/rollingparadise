// The rest of the floor's day (run.js dayRest): the day's games no Book offers, each played in full on the other cores
// while the floor is played (else here, one between frames), and put down as it comes back. Started once a floor-day,
// as the floor first shows; whatever has not come back when the floor is left is played then (run.js closeSlate).
import * as R from '../run.js';
import { awayJob } from './channels/soon.js';
import { runJob } from '../sport/work.js';

let doing = null;
const here = (job) => new Promise((ok, no) => setTimeout(() => { try { ok(runJob(job)); } catch (e) { no(e); } }, 0));
export function playRest(run) {
  if (!run?.fs) return; const tag = `${run.seed}:${run.fs.day}`; if (doing === tag) return; doing = tag;
  for (const g of R.dayRest(run)) (awayJob(g.key, g.job) ?? here(g.job)).then((m) => g.put(m)).catch((e) => console.warn('the rest of the day: a game failed to play; it is played when the floor is left', g.key, e));
}
