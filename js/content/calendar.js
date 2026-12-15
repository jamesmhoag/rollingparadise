// SL-1 … SL-4 the leagues' calendar (docs/BOOKIE.md Stage 10). Each floor is a day (SIM: claude/sports-sim-memory-readout.md); five days make a loop, the calendar's week. The day
// count is kept in this browser and moves on a day each time a run starts, so the leagues go on between runs. Each team
// sport has its own season, at its own point in the year: some in their season, some before it, some done for the
// year, and in a season only some of its games are played on any one day (Grid Iron's week: a Thursday game, most of
// them on the fourth day, one on the last). Of a day's games some are played before you get to the Book (their
// results are in when you arrive) and the rest are the day's slate: the games you can bet on.
export const WEEK_DAYS = 5;
// each league's year: weeks (the regular season), post (weeks of playoffs after it, if any), off (weeks between
// seasons), at (where the first run of the browser finds it: days into its year), perDay[weekday] (how many games on
// that day of the week; a team plays at most once a week where pairs: 'week', else at most once a day); playoff: the
// sides that go on (the best records) and how many games each round's series is best of
// (Kickball, 9 December: twenty-four teams, every one playing every day, a hundred games over twenty weeks of runs;
// three weeks of playoffs, the best eight, a series best of three, then five, then seven; seven weeks off. The first
// run of a browser is the season's first day)
// SL-10 (10 December) every league keeps one year of thirty-six weeks, each its season at its own place in it, so
// their offseasons are staggered and never more than two are off in any week (Grid Iron and Kickball both open the
// year; Globall's thirty weeks and its cup from the fourth week; DribbleHoops' eighteen from the twenty-fourth, into the
// next year). start: the week of the year its season opens
export const YEAR_WEEKS = 36;
const yearly = (o) => ({ ...o, off: YEAR_WEEKS - o.weeks - (o.post || 0), at: (((YEAR_WEEKS * WEEK_DAYS - 1 - o.start * WEEK_DAYS) % (YEAR_WEEKS * WEEK_DAYS)) + YEAR_WEEKS * WEEK_DAYS) % (YEAR_WEEKS * WEEK_DAYS) });
export const SEASONS = {
  gridiron: yearly({ weeks: 14, start: 0, perDay: [0, 1, 0, 9, 2], pairs: 'week' }), // (GT-7 twenty-four teams: twelve games a week)
  // (GC-6 sixteen clubs, each the other fifteen twice: thirty weeks of one round each, eight matches a week over its
  // days; GC-9 then the cup's three weeks)
  globall: yearly({ weeks: 30, post: 3, start: 3, perDay: [1, 2, 2, 2, 1], pairs: 'weekround', cup: true }),
  kickball: yearly({ weeks: 20, post: 3, start: 0, perDay: [12, 12, 12, 12, 12], pairs: 'round', playoff: { teams: 8, bestOf: [3, 5, 7] } }),
  dribblehoops: yearly({ weeks: 18, start: 23, perDay: [3, 3, 3, 3, 3], pairs: 'halfround' }), // (SIM-I half a round a day: each of the twelve plays 2 or 3 games a loop of five days, 45 over the season, all the same)
};
// how many leagues are off in a week of the year (SL-10)
export const offIn = (week) => Object.values(SEASONS).filter((S) => { const w = (((week - S.start) % YEAR_WEEKS) + YEAR_WEEKS) % YEAR_WEEKS; return w >= S.weeks + (S.post || 0); }).length;
export const TEAM_SPORTS = Object.keys(SEASONS);
const KEY = 'rollingparadise.calendar.v1';
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const calendar = () => { try { return JSON.parse(store()?.getItem(KEY) || 'null') || { day: 0, played: {} }; } catch { return { day: 0, played: {} }; } };
export const saveCalendar = (c) => { try { store()?.setItem(KEY, JSON.stringify(c)); } catch { /* storage unavailable */ } };
// a new run: the next day (→ the day's number)
// SL-11 (11 December) a new game starts on a day of the year picked at random, so no two start alike: any day of a week
// in which at least two leagues are in their offseason (SL-10 lets no more than two be off: so exactly two), never in
// Kickball's playoffs (a bracket needs its season whole first). The leagues in season are part way through it; what they
// played before the first day is played behind the game (run.js fillDay, ui/backfill.js). In Node (the tests) the game
// starts on day 1, the year's first, as it always did.
export const yearWeekOf = (day) => ((Math.floor((day - 1) / WEEK_DAYS) % YEAR_WEEKS) + YEAR_WEEKS) % YEAR_WEEKS;
export const startWeeks = () => Array.from({ length: YEAR_WEEKS }, (_, w) => w).filter((w) => offIn(w) >= 2 && phaseOf('kickball', 1 + w * WEEK_DAYS).phase !== 'post');
export const firstDay = (rand = Math.random) => { const ws = startWeeks(); return 1 + ws[Math.floor(rand() * ws.length) % ws.length] * WEEK_DAYS + (Math.floor(rand() * WEEK_DAYS) % WEEK_DAYS); };
let dynamic = typeof window !== 'undefined';
export const dynamicStart = (on) => { dynamic = !!on; }; // (the tests: a game that starts as a player's does)
const fresh = () => { try { return store() && store().getItem(KEY) == null; } catch { return false; } };
export function nextDay() { if (dynamic && fresh()) { const d = firstDay(); saveCalendar({ day: d, first: d, played: {} }); return d; }
  const c = calendar(); c.day = (c.day ?? 0) + 1; for (const k of Object.keys(c.played || {})) if (+k.split(':')[1] < c.day - 10) delete c.played[k]; saveCalendar(c); return c.day; }
export const weekOf = (day) => Math.floor(day / WEEK_DAYS) + 1, weekdayOf = (day) => day % WEEK_DAYS;
// where a league is on a day: { on (in its season or its playoffs), week (of the season, from 1), weeks, phase: 'season' |
// 'post' | 'off', day (of its season, from 0; of the playoffs, in 'post'), season (which: the browser's first is 1 for Kickball), next (days until the
// next season starts, off season) }
export const yearOf = (sport) => { const S = SEASONS[sport]; return (S.weeks + (S.post || 0) + S.off) * WEEK_DAYS; };
export function phaseOf(sport, day) {
  const S = SEASONS[sport]; if (!S) return { on: true, week: 1, weeks: 1, phase: 'season', day: 0, season: 1 };
  const year = yearOf(sport), abs = day + S.at, pos = ((abs % year) + year) % year, onDays = S.weeks * WEEK_DAYS, postDays = (S.post || 0) * WEEK_DAYS, season = Math.floor(abs / year);
  if (pos < onDays) return { on: true, week: Math.floor(pos / WEEK_DAYS) + 1, weeks: S.weeks, phase: 'season', day: pos, season };
  if (pos < onDays + postDays) return { on: true, week: S.weeks + Math.floor((pos - onDays) / WEEK_DAYS) + 1, weeks: S.weeks, phase: 'post', day: pos - onDays, season };
  return { on: false, week: 0, weeks: S.weeks, phase: 'off', next: year - pos, season };
}
// the first day (the calendar's day number) of a season of a league
export const seasonStart = (sport, season) => season * yearOf(sport) - SEASONS[sport].at;
// how many of a league's games are played on a day (0 out of its season)
export function gamesOn(sport, day) { const S = SEASONS[sport], ph = phaseOf(sport, day); return S && ph.phase === 'season' ? S.perDay[weekdayOf(day)] ?? 0 : 0; } // (the playoffs' games are the series still on: run.js)
