// The clubs' names as Build mode has them (Build → Logo maker, each team's place, its name and its three letters):
// { KEY: { place, nick, abbr } }, only what has been changed. Every league's team keeps its built-in name until then.
// A team's name, place, nick and code are read from here each time, so a change shows everywhere at once: the screens,
// the score bars, the Book, the marks drawn by default.
// A team's key is fixed (its built-in code: Grid Iron's and Kickball's as they are, Globall's and DribbleHoops'
// with GL_ and DH_ before it, as their codes are shared with the other leagues'); its code is only what is shown.
import { kitNow } from './kits.js';

export const CLUB_NAMES = {};
// make a team's name live. prefix: before its key (GL_, DH_); nick: its name where it is more than one word ('Snake
// Eyes'); otherwise the last word, and the place every word before it
export function nameable(tm, { prefix = '', nick = null } = {}) {
  const base = tm.name, code0 = tm.code, key = prefix + code0, w = String(base).trim().split(/\s+/), nw = nick ? nick.split(/\s+/).length : 1;
  const place0 = w.slice(0, -nw).join(' ') || w[0], nick0 = w.length > nw ? w.slice(-nw).join(' ') : '';
  const now = () => CLUB_NAMES[key] || {};
  const kit0 = tm.kit || {}; // (its kit as built: the Kit maker's changes go over it, kits.js)
  Object.defineProperties(tm, {
    key: { value: key, enumerable: false, configurable: true },
    place: { get: () => now().place || place0, enumerable: false, configurable: true },
    nick: { get: () => now().nick ?? nick0, enumerable: false, configurable: true },
    name: { get: () => { const o = now(); return o.place || o.nick != null ? `${o.place || place0} ${o.nick ?? nick0}`.trim() : base; }, enumerable: true, configurable: true },
    code: { get: () => (now().abbr || code0), enumerable: true, configurable: true },
    kit: { get: () => kitNow(key, kit0), enumerable: true, configurable: true },
  });
  return tm;
}
// GT-6l which mark each club wears, where it is one of the studios' (content/studios.js) rather than its own:
// { KEY: mark id ('studio/club key/symbol' or 'studio/club key/letter/S') }. Any club's mark, from any league, can be
// any club's: a line here, nothing else.
export const MARK_OF = {};
