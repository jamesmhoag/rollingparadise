// SL-11 the season before a new game's first day, played behind the game (run.js fillDay): each league a day at a time
// in order, the day's games on the other cores where there are workers (else here, one between frames), then put down
// as any game of the day is. Looked for every few seconds, so a new game's first day (set when its first run begins)
// starts it; done, it is nothing.
import * as R from '../run.js';
import { awayJob } from './channels/soon.js';
import { runJob } from '../sport/work.js';

let running = false;
const here = (job) => new Promise((ok, no) => setTimeout(() => { try { ok(runJob(job)); } catch (e) { no(e); } }, 0));
async function fillLeague(sport) {
  for (let r = R.fillRange(sport); r; r = R.fillRange(sport)) {
    const d = r.from, games = R.fillDay(sport, d), res = await Promise.all(games.map((g) => awayJob(g.key, g.job) ?? here(g.job)));
    games.forEach((g, i) => g.put(res[i])); R.filled(sport, d);
  }
}
export async function backfill() {
  if (running || !R.FILL_SPORTS.some((sp) => R.fillRange(sp))) return; running = true;
  try { await Promise.all(R.FILL_SPORTS.map(fillLeague)); } catch (e) { console.warn('The season before the first day: a game failed to play', e); } finally { running = false; }
}
export const startBackfill = () => { backfill(); setInterval(backfill, 8000); };
