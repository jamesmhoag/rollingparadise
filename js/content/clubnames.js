// The clubs' names as Build mode has them (Build → Logo maker, each team's place and its name): { CODE: { place, nick } },
// only what has been changed. Every league's team keeps its built-in name until then. A team's name, place and nick are
// read from here each time, so a change shows everywhere at once: the screens, the Book, the marks drawn by default.
export const CLUB_NAMES = {};
// make a team's name live: name, place (every word but the last, as built) and nick (the last), each read through
// CLUB_NAMES by the team's code
export function nameable(tm) {
  const base = tm.name, w = String(base).trim().split(/\s+/), place0 = w.slice(0, -1).join(' ') || w[0], nick0 = w.length > 1 ? w.at(-1) : '';
  const now = () => CLUB_NAMES[tm.code] || {};
  Object.defineProperties(tm, {
    place: { get: () => now().place || place0, enumerable: false, configurable: true },
    nick: { get: () => now().nick ?? nick0, enumerable: false, configurable: true },
    name: { get: () => { const o = now(); return o.place || o.nick != null ? `${o.place || place0} ${o.nick ?? nick0}`.trim() : base; }, enumerable: true, configurable: true },
  });
  return tm;
}
