// The day's games, as played (docs: claude/sports-sim-memory-readout.md, SIM-A … SIM-J). Every game of a day is played
// once, in full, frame for frame (where everyone stood, every moment), whether anyone watches it or not: the morning's
// games as the day opens, the leagues abroad, the Prize Packing league's bouts, the Book's games when they resolve, and
// the slate nobody bet on when the floor is left. Each is put here with its playing ({ sport, key, match, who }, as the
// highlights read a game), and its highlights are offered to the library as it goes in (sport/derive.js).
//
// The TV cuts the day from these: the studio shows' clips, the post-game show's round of the day, SportNet's game pages
// and the pre-game walk-outs. Nothing on a set is a game made up for it. The day's games are let go when the next day
// opens (each floor is a day): by then their results, numbers and highlights are kept, and they never air live again.
const games = new Map(); let day = null;
// a new day: the last day's games let go
export function todayOpen(d) { if (day !== d) { games.clear(); day = d; } }
export const todayDay = () => day;
// a game played today, with its playing
export function todayPut(rec) { if (rec?.key && rec.match) games.set(rec.key, rec); return rec; }
// today's games of a sport (every sport's: null), in the order they were played
export const todayRecs = (sport = null) => [...games.values()].filter((r) => !sport || r.sport === sport);
export const todayRec = (key) => games.get(key) || null;
// a side's game today (its index in the sport's list), the latest first
export const todayOf = (sport, side) => todayRecs(sport).reverse().find((r) => (r.who?.clubs || r.who?.teams || []).includes(side)) || null;
export const forgetToday = () => { games.clear(); day = null; };
export const todayCount = () => games.size;
