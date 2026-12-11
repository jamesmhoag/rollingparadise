// Athlete cards (docs/ATHLETE-CARDS.md): a collector's set for each season of the leagues, seven collections in a set
// (one a sport) of its top performers that season, pulled from Athlete Packs at the Sports Book. They do nothing at the
// Book: they are for collecting. The collection is kept in this browser across runs, like the leagues' records.
// A card: { id, sport, name, team, num, animal, kit, kind (Beast Racing: the runner's kind), rank (1 … PER) }.
import { RNG } from './util.js';
import { HOME_CLUBS } from './content/clubs.js';
import { TEAMS } from './content/teams.js';
import { HOOPS } from './content/hoopteams.js';
import { GRID } from './content/gridteams.js';
import { DRIVERS } from './content/drivers.js';
import { PACKERS } from './content/packers.js';
import { BEASTS } from './content/beasts.js';
import { keyPlayers } from './sport/stats.js';

export const SPORTS = ['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron', 'fastcar', 'beast'];
export const PER = 9; // cards in a collection: the sport's top nine
const KEY = 'rollingparadise.athletes.v1';
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
let mem = null; // (no storage: the checks, a private window) the collection lives as long as the page
export const collection = () => { if (mem) return mem; try { mem = JSON.parse(store()?.getItem(KEY) || 'null'); } catch { mem = null; } return (mem ||= { sets: {}, have: {} }); };
const save = () => { try { store()?.setItem(KEY, JSON.stringify(collection())); } catch { /* storage unavailable */ } };
export const resetCollection = () => { mem = { sets: {}, have: {} }; save(); };

const LEAGUES = { globall: HOME_CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
// a player's standing before the season has a line for them: how good they are by their numbers (the same for every set)
const RATE = { globall: (p) => (p.pos === 'FW' ? 3 : p.pos === 'MF' ? 2 : p.pos === 'GK' ? 1.5 : 1), kickball: (p) => (p.pow || 0) * 2 + (p.spd || 0) + (p.arm || 0),
  dribblehoops: (p) => (p.close || 0) + (p.mid || 0) + (p.three || 0) + (p.pass || 0) + (p.reb || 0), gridiron: (p) => (p.spd || 0) + (p.str || 0) + (p.agi || 0) + (p.pos === 'QB' ? 1 : 0) };
// The top performers of a sport this season, best first. o: { season (the leagues' season store), drivers, packers,
// beasts: each name → its record now } (the run passes its records in; a check can pass its own)
export function topOf(sport, o = {}) {
  if (LEAGUES[sport]) {
    const all = LEAGUES[sport].flatMap((T, ti) => {
      const lines = new Map(keyPlayers(o.season || {}, sport, T.name, 99).map((p) => [p.name, p]));
      return (T.squad || []).map((p) => ({ sport, name: p.name, team: T.name, code: T.code, num: p.num, animal: p.animal, kit: T.kit, pos: p.pos, worth: lines.get(p.name)?.worth ?? 0, base: RATE[sport](p) + (T.w / Math.max(1, T.w + T.l)) + ti * 1e-6 }));
    });
    return all.sort((a, b) => b.worth - a.worth || b.base - a.base);
  }
  if (sport === 'fastcar') return DRIVERS.map((d) => { const r = o.drivers?.(d.name) || d; return { sport, name: d.name, team: `No ${d.num}`, num: d.num, animal: d.animal, kit: { shirt: d.livery?.body === 'shade' ? 'dark' : 'light', pattern: 'plain' }, worth: (r.wins || 0) * 3 + (r.podiums || 0), base: 0 }; }).sort((a, b) => b.worth - a.worth || a.name.localeCompare(b.name));
  if (sport === 'packing') return PACKERS.map((p) => { const r = o.packers?.(p.name) || p; return { sport, name: p.name, team: `${r.w}-${r.l}`, num: null, animal: p.animal, kit: { shirt: 'dark', pattern: 'plain' }, worth: (r.w || 0) / Math.max(1, (r.w || 0) + (r.l || 0)) + (r.w || 0) * 0.001, base: 0 }; }).sort((a, b) => b.worth - a.worth || a.name.localeCompare(b.name));
  if (sport === 'beast') return BEASTS.map((x) => { const r = o.beasts?.(x.name) || x; return { sport, name: x.name, team: x.kind, kind: x.kind, num: null, animal: null, kit: { shirt: 'light', pattern: 'plain' }, worth: (r.wins || 0) * 3 + (r.places || 0) * 2 + (r.shows || 0), base: 0 }; }).sort((a, b) => b.worth - a.worth || a.name.localeCompare(b.name));
  return [];
}
// The set of a season: made the first time it is asked for (its top performers then) and kept, so a set never changes
// once cards of it are about. → { season, collections: [{ sport, cards: [card] }] }
export function setOf(season, o = {}) {
  const C = collection(); if (C.sets[season]) return C.sets[season];
  // (a league's top nine take at most two from one side, so a collection is the league's and not one team's)
  const top = (sport) => { const all = topOf(sport, o); if (!LEAGUES[sport]) return all.slice(0, PER); const per = new Map(), out = [];
    for (const x of all) { if (out.length >= PER) break; const n = per.get(x.team) || 0; if (n >= 2) continue; per.set(x.team, n + 1); out.push(x); } return out; };
  const collections = SPORTS.map((sport) => ({ sport, cards: top(sport).map((x, k) => ({ id: `${season}:${sport}:${k + 1}`, sport, name: x.name, team: x.team, code: x.code, num: x.num, animal: x.animal, kit: x.kit, kind: x.kind, pos: x.pos, rank: k + 1 })) }));
  C.sets[season] = { season, collections }; save(); return C.sets[season];
}
export const cardsOf = (set) => set.collections.flatMap((c) => c.cards);
export const cardById = (id) => { const season = id.split(':')[0], set = collection().sets[season]; return set ? cardsOf(set).find((c) => c.id === id) || null : null; };
export const owned = (id) => collection().have[id] || 0;
// what of a collection you have: { got (different cards), of, dupes, done }
export function progress(set, sport) {
  const c = set.collections.find((x) => x.sport === sport); const got = c.cards.filter((x) => owned(x.id) > 0).length;
  return { got, of: c.cards.length, dupes: c.cards.reduce((n, x) => n + Math.max(0, owned(x.id) - 1), 0), done: got === c.cards.length };
}
// An Athlete Pack: `n` cards of the season's set, drawn from the seed (each card as likely; the top three of a
// collection a third as likely: the chase cards). They go straight into the collection. → [card]
export function openPack(set, seed, n = 5, sport = null) {
  const rng = new RNG(seed >>> 0 || 1), all = cardsOf(set).filter((c) => !sport || c.sport === sport), C = collection(), got = []; // (AC-9 a pack is one sport's: its collection's cards only)
  for (let k = 0; k < n; k++) { const c = rng.weighted(all, (x) => (x.rank <= 3 ? 1 : 3)); C.have[c.id] = (C.have[c.id] || 0) + 1; got.push(c); }
  save(); return [...got.filter((c) => c.rank > 3), ...got.filter((c) => c.rank <= 3)]; // (the chase cards at the back, as a pack is packed)
}
// An Athlete Pack's look: the season's set on it, a new colourway each season (so a new set's packs are told apart on
// the counter). For ui/foilpack.js openPack.
const SPORT_NAME = { gridiron: 'Grid Iron', globall: 'Globall', dribblehoops: 'DribbleHoops', kickball: 'Kickball', packing: 'Prize Packing', fastcar: 'FastCar', beast: 'Beast Racing' };
const PACK_INKS = [['#d23a3a', '#ffffff', '#1d3a8a'], ['#1d7a3a', '#ffe25a', '#0b2a14'], ['#1d3a8a', '#ff8a00', '#ffffff'], ['#7a2d7a', '#ffd76a', '#22082b']];
const SPORT_INK = { gridiron: 0, globall: 1, dribblehoops: 2, kickball: 3, packing: 0, fastcar: 2, beast: 1 };
export function packOf(season, sport = null) { const [color, a, b] = PACK_INKS[(season - 1 + (sport ? SPORT_INK[sport] ?? 0 : 0)) % PACK_INKS.length];
  return { name: sport ? `Season ${season} ${SPORT_NAME[sport] ?? sport}` : `Season ${season} Athletes`, look: { color, ink: '#ffffff', print: { pattern: season % 2 ? 'stripes' : 'diamonds', colors: [a, b] }, symbol: { id: 'star5' } } }; }
