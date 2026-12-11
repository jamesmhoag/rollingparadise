// SL-12 (11 December) the team leagues' conferences and divisions, each league shaped as its real one is: Grid Iron as
// pro football (two conferences of three divisions of four: twenty-four teams), Kickball as baseball (two leagues of
// three divisions of four), DribbleHoops as pro basketball (two conferences of two divisions of three: twelve teams).
// Globall is football as Europe plays it: no conferences, no divisions, a league of its own, its tiers the leagues
// abroad (clubs.js leagueClubs) and the cup between them (run.js cupOf). A team's place is by its place in its league's
// list (so a team renamed in Build mode keeps its division); the names are text (text/en.js conf.*).
//
// The playoffs (run.js bracketOf; SportNet's projected brackets): each conference sends its share of the field, its
// division winners first (seeded by record), then its best others (the wild cards); the conferences play their own
// side of the bracket (1 v 4, 2 v 3), their winners meet in the final.
export const CONFERENCES = {
  gridiron: { confs: 2, divs: 3, word: 'conference' },
  kickball: { confs: 2, divs: 3, word: 'league' },
  dribblehoops: { confs: 2, divs: 2, word: 'conference' },
};
// where a team is: { conf, div } (null for a league without them)
export function placeOf(sport, index, n) {
  const C = CONFERENCES[sport]; if (!C || index < 0) return null;
  const perConf = Math.ceil(n / C.confs), perDiv = Math.ceil(perConf / C.divs), conf = Math.floor(index / perConf);
  return { conf, div: Math.floor((index - conf * perConf) / perDiv) };
}
// the league's groups, as [{ conf, divs: [{ div, teams: [names] }] }] (teams: the league's list, in its order)
export function groupsOf(sport, teams) {
  const C = CONFERENCES[sport]; if (!C) return null;
  const out = Array.from({ length: C.confs }, (_, conf) => ({ conf, divs: Array.from({ length: C.divs }, (_, div) => ({ div, teams: [] })) }));
  teams.forEach((tm, i) => { const p = placeOf(sport, i, teams.length); out[p.conf]?.divs[p.div]?.teams.push(tm.name); });
  return out;
}
// the playoff field from a table (best first) → { seeds (the field, conference by conference, each's 1 … k), order (the
// first round's pairs, by index into seeds), divWinners (names) } or null for a league without conferences
export function playoffField(sport, table, teams, size) {
  const G = groupsOf(sport, teams); if (!G) return null;
  const per = Math.floor(size / G.length), rank = new Map(table.map((x, i) => [x.name, i])), byRank = (a, b) => (rank.get(a) ?? 1e9) - (rank.get(b) ?? 1e9);
  const seeds = [], divWinners = [], order = [];
  for (const c of G) {
    const winners = c.divs.map((d) => d.teams.slice().sort(byRank)[0]).filter(Boolean).sort(byRank).slice(0, per);
    const rest = c.divs.flatMap((d) => d.teams).filter((n) => !winners.includes(n)).sort(byRank).slice(0, per - winners.length);
    const at = seeds.length; seeds.push(...winners, ...rest); divWinners.push(...winners);
    for (let i = 0; i < per / 2; i++) order.push([at + i, at + per - 1 - i]);
  }
  return { seeds, order, divWinners };
}
