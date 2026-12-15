// Test fixtures (a helper, not a test: tests/all.mjs does not run it).
// memStore: a browser's storage in memory, as a new player's is. The calendar says the browser's first day is day 1
// (what the game sets for a new player, docs SL-11), so a run does not play the leagues' whole season before it first:
// that history is SL-11's backfill, tested on its own, and a test that needs records writes them (TS-12).
export const CALENDAR_KEY = 'rollingparadise.calendar.v1';
export function memStore(mem = new Map(), { firstDay = 1 } = {}) {
  if (firstDay != null && !mem.has(CALENDAR_KEY)) mem.set(CALENDAR_KEY, JSON.stringify({ day: firstDay - 1, first: firstDay, played: {} }));
  return { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), mem };
}
