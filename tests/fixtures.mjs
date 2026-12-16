// Test fixtures (a helper, not a test: tests/all.mjs does not run it).
// memStore: a browser's storage in memory, as a new player's is. The calendar says the browser's first day is day 1
// (what the game sets for a new player, docs SL-11), so a run does not play the leagues' whole season before it first:
// that history is SL-11's backfill, tested on its own, and a test that needs records writes them (TS-12).
export const CALENDAR_KEY = 'rollingparadise.calendar.v1';
export function memStore(mem = new Map(), { firstDay = 1 } = {}) {
  if (firstDay != null && !mem.has(CALENDAR_KEY)) mem.set(CALENDAR_KEY, JSON.stringify({ day: firstDay - 1, first: firstDay, played: {} }));
  return { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), mem };
}
// the first day on which every one of these leagues is in its regular season, with games that day (for a store's firstDay)
import * as CAL from '../js/content/calendar.js';
export function seasonDay(...sports) {
  for (let d = 1; d < 2 * CAL.YEAR_WEEKS * CAL.WEEK_DAYS; d++) if (sports.every((sp) => CAL.phaseOf(sp, d).phase === 'season' && (CAL.SEASONS[sp].perDay[CAL.weekdayOf(d)] ?? 0) > 0)) return d;
  return null;
}
// short games (TS-12): every sport's rules are the same in each minute, lap or inning of a game, so a check about what
// happens around a game (the Book, the shows, the records) plays short ones. A sport's own rules file checks its full
// length against the tuning. (Where wear is by the play, a short game wears as fast as a whole one does: Grid Iron's legs.)
import { TUNING } from '../js/content/tuning.js';
export const SHORT = { globall: { half: 6, extra: 3 }, dribblehoops: { periodMins: 3, otMins: 1 }, gridiron: { quarterMins: 4, otMins: 2, tirePlay: 0.008 * 15 / 4, tireHit: 0.012 * 15 / 4 }, fastcar: { laps: 12 }, beast: { priceRaces: 12 } }; // (the Book prices a race card from a dozen runs of it, not a hundred; Kickball keeps its nine innings: its props and lines are priced for a whole game)
// (BOOK_SHORT: the ones whose short games still give the Book its props: Globall's and DribbleHoops' props are priced
// for whole games, and a short one has too few goals or threes to make two truths and a lie)
export const BOOK_SHORT = ['gridiron', 'fastcar', 'beast'];
export function shortGames(sports = Object.keys(SHORT)) { for (const sp of sports) Object.assign(TUNING[sp], SHORT[sp]); }
// quick floors (TS-12): a floor's Book priced without playing its TV games first. The House picking its props from the
// games played (BK-18, book.propTell) is the Book's own tests' business; everywhere else a floor is entered for what else
// is on it (the boss, the chips, the shop, the trades), and its Book is dealt round short games and priced blind.
export function quickFloors() { shortGames(BOOK_SHORT); TUNING.book.propTell = false; }
