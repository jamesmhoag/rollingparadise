// TV-23 SportNet's stories: the headlines and the copy under them, written off the leagues as they stand (sportnet.js):
// for each game still to come, its preview (the two sides' records and places, streaks, home and road, the defending
// champion, the league's leading players among them, how they met before this season); for each game played, its recap
// (the score and what it meant: a blowout, a one-score game, a shutout, an upset by the table, a streak run on or
// snapped, the top of the table); for a league in its off-season, its off-season (the champion and the season it had,
// last season's leaders, the comings and goings of a league that plays its off-season, the days to opening day, its
// legends); for the races and the cards, the next race and the last results. Every line is in text/en.js (net.story.*),
// each kind with a few ways of saying it, picked by the game so a page reads the same each time it is opened.
import * as N from './sportnet.js';
import * as R from './run.js';
import { CIRCUIT } from './sport/track.js';
import { t, hasText } from './text.js';

const VARIANTS = 3;
const pickV = (...xs) => { let h = 2166136261; for (const ch of xs.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % VARIANTS) + 1; };
// a line of a kind, in one of its ways (a kind with fewer ways falls back to its first)
const say = (kind, seed, vars) => { const k = `net.story.${kind}.${pickV(kind, seed)}`; return hasText(k) ? t(k, vars) : t(`net.story.${kind}.1`, vars); };
const ord = N.ordinal;
const rec = (x) => (x.d ? `${x.w}-${x.l}-${x.d}` : `${x.w}-${x.l}`); // (GR-19a ties said when there are any)
// a story: { id, sport, kind ('preview', 'recap', 'off', 'race'), head, body: [sentences], game (its id, to open), w (how big), day }

// the sides' rows in the table, by name
const rowsOf = (sport, day) => { const T = N.table(sport, day), m = new Map(T.map((x, i) => [x.name, { ...x, rank: i + 1 }])); return { T, m }; };
// what the league says about a side going in: its place and record, its streak, its leader
function sideNotes(sport, name, row, champ, day) {
  const out = [];
  if (champ?.champion === name) out.push(t('net.story.note.champ', { name }));
  if (row && row.streak >= 3) out.push(t('net.story.note.hot', { name, n: row.streak }));
  if (row && row.streak <= -3) out.push(t('net.story.note.cold', { name, n: -row.streak }));
  const k = R.keyPlayers(sport, name, 1)[0]; if (k?.say) out.push(t('net.story.note.key', { name: k.name, team: name, say: k.say }));
  const dyn = N.dynasties(sport, day).find((x) => x.name === name && x.n >= 2); if (dyn && champ?.champion !== name) out.push(t('net.story.note.dynasty', { name, n: dyn.n }));
  return out;
}
// ---------- SL-13 the season's arc: a game's story is one angle on it, fed by the numbers ----------
// Where the season is decides what is worth writing (N.arcOf): at its opening, what each side was expected to be (last
// season, the men it gained and lost, its players' growth or decline); about a tenth in, how it is going against that;
// in the middle, the standings (the division race, the games back) and, for a side failing, what is wrong and whose
// fault; in its last third, the playoff race, the awards race and what the also-rans need next year; in the playoffs,
// how each side got there and the matchup. Each angle looks for something true to say about the game's two sides; the
// game takes one of those it finds (the bigger ones first, picked by the game, so the day's games read differently).
const per1 = (v) => (v == null ? '-' : v >= 10 ? Math.round(v) : v.toFixed(1));
const statWord = (k) => t(`net.stat.${k}`);
const sideOf = (sport, name, day) => ({ name, row: N.table(sport, day).find((x) => x.name === name), exp: N.expectations(sport, day).get(name), vs: N.versus(sport, name, day), man: N.keyMan(sport, name, day), units: N.unitRanks(sport, day).get(name) });
const story = (g, angle, kind, vars, body, w) => ({ id: `pv:${g.id}`, sport: g.sport, kind: 'preview', angle, head: say(`${angle}.head`, g.id, vars), body: [say(`${angle}.body`, g.id, vars), ...body.filter(Boolean)], game: g.id, w, day: g.day, live: !!g.live });
// what a side is expected to be, said
const expLine = (S, n) => t('net.story.x.proj', { team: S.name, rank: ord(S.exp?.rank ?? 0), of: n });
const manLine = (sport, M) => (!M ? null : M.last != null ? t('net.story.x.man.last', { name: M.name, v: per1(M.last), stat: statWord(M.k) }) : t('net.story.x.man.new', { name: M.name, pos: M.pos || '' }));
const trendLine = (M) => (!M?.trend ? null : t(`net.story.x.trend.${M.trend}${M.age ? '.age' : ''}`, { name: M.name, age: M.age }));
const unitLine = (sport, S, n) => (S.units ? t(S.units.off > S.units.def ? 'net.story.x.unit.off' : 'net.story.x.unit.def', { team: S.name, off: ord(S.units.off), def: ord(S.units.def), ppg: per1(S.units.ppg), papg: per1(S.units.papg), n }) : null);
const ANGLES = {
  // the opening: expectations
  repeat: (g, A, B, c) => { for (const S of [A, B]) if (S.exp?.last.rank <= 3 || c.champ === S.name) return story(g, 'repeat', 'open', { team: S.name, rec: rec(S.exp.last), rank: ord(S.exp.last.rank), opp: S === A ? B.name : A.name }, [c.champ === S.name ? t('net.story.note.champ', { name: S.name }) : null, expLine(S, c.n), movesLine(S), manLine(g.sport, S.man), trendLine(S.man)], 8); return null; },
  bounce: (g, A, B, c) => { for (const S of [A, B]) if (S.exp?.last.rank >= c.n - 2) return story(g, 'bounce', 'open', { team: S.name, rec: rec(S.exp.last), trank: ord(S.exp.talent.rank), opp: S === A ? B.name : A.name }, [expLine(S, c.n), movesLine(S), manLine(g.sport, S.man)], 6); return null; },
  moves: (g, A, B, c) => { for (const S of [A, B].sort((x, y) => Math.abs(y.exp?.moves.net || 0) - Math.abs(x.exp?.moves.net || 0))) if (S.exp?.moves.in.length + S.exp?.moves.out.length >= 3) return story(g, 'moves', 'open', { team: S.name, n: S.exp.moves.in.length, way: t(S.exp.moves.net >= 0 ? 'net.story.x.better' : 'net.story.x.worse') }, [movesLine(S), expLine(S, c.n)], 6); return null; },
  growth: (g, A, B) => { for (const S of [A, B]) if (S.man?.trend) return story(g, `growth.${S.man.trend}`, 'open', { name: S.man.name, team: S.name, age: S.man.age ?? '', pos: S.man.pos || '' }, [manLine(g.sport, S.man), trendLine(S.man)], 5); return null; },
  contender: (g, A, B, c) => { const S = [A, B].filter((x) => x.exp?.rank <= 5).sort((x, y) => x.exp.rank - y.exp.rank)[0]; return S ? story(g, 'contender', 'open', { team: S.name, rank: ord(S.exp.rank), opp: S === A ? B.name : A.name, rec: rec(S.exp.last) }, [manLine(g.sport, S.man)], 6) : null; },
  // (a side whose men are better, or worse, than its last record: the talent says it will rise, or fall back)
  sleeper: (g, A, B, c) => outOfLine(g, A, B, c, 'sleeper', (x) => x.exp.last.rank - x.exp.talent.rank),
  fade: (g, A, B, c) => outOfLine(g, A, B, c, 'fade', (x) => x.exp.talent.rank - x.exp.last.rank),
  keyman: (g, A, B, c) => { const S = [A, B][pickV('key', g.id) % 2]; return S.man ? story(g, 'keyman', 'open', { name: S.man.name, team: S.name, pos: S.man.pos || '', opp: S === A ? B.name : A.name }, [expLine(S, c.n)], 4) : null; },
  proj: (g, A, B, c) => story(g, 'proj', 'open', { home: c.home.name, away: c.away.name, hrank: ord(c.home.exp?.rank ?? 0), arank: ord(c.away.exp?.rank ?? 0) }, [expLine(c.home, c.n), expLine(c.away, c.n), manLine(g.sport, c.home.man)], 4),
  // early: against expectations
  versus: (g, A, B, c) => { const S = [A, B].filter((x) => x.vs && x.vs.played >= 3).sort((x, y) => Math.abs(y.vs.wins) - Math.abs(x.vs.wins))[0]; if (!S || Math.abs(S.vs.wins) < 1) return null; const up = S.vs.wins > 0;
    return story(g, up ? 'ahead' : 'behind', 'early', { team: S.name, rec: rec(S.row), rank: ord(S.vs.rank), prank: ord(S.exp.rank), n: S.vs.played, opp: S === A ? B.name : A.name }, [unitLine(g.sport, S, c.n), paceLine(S.man)], 6); },
  pace: (g, A, B) => { const S = [A, B].filter((x) => x.man?.last != null && x.man.now != null && x.man.gp >= 3).sort((x, y) => Math.abs(y.man.now / y.man.last - 1) - Math.abs(x.man.now / x.man.last - 1))[0]; if (!S || Math.abs(S.man.now / S.man.last - 1) < 0.15) return null;
    return story(g, S.man.now > S.man.last ? 'pace.up' : 'pace.down', 'early', { name: S.man.name, team: S.name, now: per1(S.man.now), last: per1(S.man.last), stat: statWord(S.man.k) }, [S.man.now > S.man.last ? null : trendLine(S.man)], 5); },
  streak: (g, A, B) => { const S = [A, B].filter((x) => x.row && Math.abs(x.row.streak) >= 3).sort((x, y) => Math.abs(y.row.streak) - Math.abs(x.row.streak))[0]; if (!S) return null; const hot = S.row.streak > 0;
    return story(g, hot ? 'hot' : 'cold', 'early', { team: S.name, n: Math.abs(S.row.streak), rec: rec(S.row), opp: S === A ? B.name : A.name }, [unitLine(g.sport, S, 0)], 5); },
  clash: (g, A, B, c) => (A.row && B.row && c.rank(A.name) <= 4 && c.rank(B.name) <= 4 && A.row.w + A.row.l > 2 ? story(g, 'clash', 'any', { home: c.home.name, away: c.away.name, hrec: rec(c.home.row), arec: rec(c.away.row) }, [unitLine(g.sport, c.home, 0), unitLine(g.sport, c.away, 0), manLine(g.sport, c.home.man), manLine(g.sport, c.away.man)], 9) : null),
  // the middle: the standings, and what is wrong
  race: (g, A, B, c) => { const S = [A, B].filter((x) => x.row?.place).sort((x, y) => x.row.dgb - y.row.dgb)[0]; if (!S) return null; const lead = N.table(g.sport, c.day).find((x) => x.place && x.place.conf === S.row.place.conf && x.place.div === S.row.place.div && x.dgb === 0);
    return story(g, S.row.dgb === 0 ? 'race.lead' : 'race.chase', 'mid', { team: S.name, div: c.divName(S.row.place), leader: lead?.name || '', gb: S.row.dgb.toFixed(1).replace(/\.0$/, ''), rec: rec(S.row), left: c.left }, [S.row.dgb === 0 ? null : t('net.story.x.gb', { team: S.name, gb: S.row.gb.toFixed(1).replace(/\.0$/, '') })], 6); },
  blame: (g, A, B, c) => { const S = [A, B].filter((x) => x.vs && x.vs.wins <= -2 && x.vs.pct < 0.47).sort((x, y) => x.vs.wins - y.vs.wins)[0]; if (!S) return null; const off = S.units && S.units.off > S.units.def;
    const star = S.man?.last != null && S.man.now != null && S.man.now < S.man.last * 0.85; return story(g, star ? 'blame.star' : off ? 'blame.off' : 'blame.def', 'mid', { team: S.name, rec: rec(S.row), prank: ord(S.exp.rank), name: S.man?.name || '', now: per1(S.man?.now), last: per1(S.man?.last), stat: statWord(S.man?.k || 'pts') }, [unitLine(g.sport, S, c.n)], 7); },
  // the last third: the playoff race, the awards, next year
  chase: (g, A, B, c) => { for (const S of [A, B]) { const L = N.cutLine(g.sport, S.name, c.day); if (!L) continue; if (L.in && L.cushion != null && L.cushion <= 3) return story(g, 'chase.hold', 'late', { team: S.name, seed: ord(L.seed), cushion: L.cushion, rec: rec(S.row), left: c.left }, [L.divLead ? t('net.story.x.divlead', { team: S.name }) : null], 8);
    if (!L.in && L.back <= 3) return story(g, 'chase.out', 'late', { team: S.name, back: L.back, last: L.lastIn || '', rec: rec(S.row), left: c.left }, [], 8); } return null; },
  awards: (g, A, B, c) => { const race = N.awardRace(g.sport, 3, c.day), i = race.findIndex((p) => g.pair.includes(p.team)); if (i < 0) return null; const p = race[i], rivals = race.filter((x) => x !== p).map((x) => x.name).join(', ');
    return story(g, 'awards', 'late', { name: p.name, team: p.team, place: ord(i + 1), rivals }, [], 7); },
  needs: (g, A, B, c) => { const S = [A, B].filter((x) => x.row && R.winPct(x.row) < 0.42).sort((x, y) => R.winPct(x.row) - R.winPct(y.row))[0]; if (!S || !S.units) return null; const off = S.units.off > S.units.def;
    return story(g, 'needs', 'late', { team: S.name, rec: rec(S.row), need: t(`net.need.${g.sport}.${off ? 'off' : 'def'}`) }, [unitLine(g.sport, S, c.n)], 5); },
  // the playoffs: how they got here, the matchup
  path: (g, A, B, c) => { const S = [A, B].sort((x, y) => c.rank(x.name) - c.rank(y.name))[0]; if (!S.row) return null; return story(g, 'path', 'post', { team: S.name, rec: rec(S.row), seed: ord(S.row.seed || c.rank(S.name)), prank: ord(S.exp?.rank ?? 0) }, [S.row.divLead ? t('net.story.x.divlead', { team: S.name }) : null, manLine(g.sport, S.man)], 8); },
  series: (g, A, B, c) => (A.row && B.row ? story(g, 'series', 'post', { home: c.home.name, away: c.away.name, hrec: rec(c.home.row), arec: rec(c.away.row) }, [unitLine(g.sport, c.home, c.n), unitLine(g.sport, c.away, c.n), manLine(g.sport, c.home.man), manLine(g.sport, c.away.man)], 9) : null),
};
const ARC = { open: ['repeat', 'bounce', 'moves', 'growth', 'contender', 'sleeper', 'fade', 'keyman', 'proj'], early: ['clash', 'versus', 'pace', 'streak', 'growth'], mid: ['clash', 'race', 'blame', 'versus', 'pace', 'streak'], late: ['chase', 'clash', 'awards', 'needs', 'race'], post: ['series', 'path'] };
function outOfLine(g, A, B, c, angle, by) { const S = [A, B].filter((x) => x.exp && by(x) >= 6).sort((x, y) => by(y) - by(x))[0];
  return S ? story(g, angle, 'open', { team: S.name, lrank: ord(S.exp.last.rank), trank: ord(S.exp.talent.rank), rec: rec(S.exp.last) }, [expLine(S, c.n)], 6) : null; }
function movesLine(S) { const M = S.exp?.moves; if (!M || !(M.in.length + M.out.length)) return null; return t('net.story.x.moves', { team: S.name, in: M.in.slice(0, 2).map((p) => `${p.name} (${p.pos})`).join(', ') || '-', out: M.out.slice(0, 2).map((p) => `${p.name} (${p.pos})`).join(', ') || '-' }); }
function paceLine(M) { return M?.last != null && M.now != null && M.gp >= 3 ? t('net.story.x.pace', { name: M.name, now: per1(M.now), last: per1(M.last), stat: statWord(M.k) }) : null; }
// a game to come: its preview, one angle on it
export function preview(g, day = N.today()) {
  const { sport } = g, T = N.table(sport, day), arc = N.arcOf(sport, day), A = sideOf(sport, g.pair[0], day), B = sideOf(sport, g.pair[1], day), home = g.home === 1 ? B : A, away = home === A ? B : A;
  const P = N.progress(sport, day), c = { day, n: T.length, champ: N.defending(sport, day)?.champion, home, away, rank: (nm) => T.findIndex((x) => x.name === nm) + 1, left: Math.max(0, P.of - P.played), divName: (pl) => `${t(`conf.${sport}.${pl.conf}`)} ${t(`div.${sport}.${pl.conf}.${pl.div}`)}` };
  const found = (ARC[arc] || ARC.mid).map((k) => { try { return ANGLES[k](g, A, B, c); } catch { return null; } }).filter(Boolean).sort((x, y) => y.w - x.w);
  const pickFrom = found.slice(0, 4), s = pickFrom.length ? pickFrom[pickV('angle', g.id) % pickFrom.length] : ANGLES.proj(g, A, B, c);
  return { ...s, w: s.w + (g.live ? 6 : 0) - Math.max(0, g.day - day) };
}
// a game played: its recap
export function recap(g, day = N.today()) {
  if (g.result.w == null || g.result.w < 0) { const { m } = rowsOf(g.sport, day), [a, b] = g.pair, ra = m.get(a), rb = m.get(b); // (GR-19a level after overtime: a tie, nobody's win)
    const vars = { a, b, score: `${g.result.s[0]}-${g.result.s[1]}`, arec: ra ? rec(ra) : '', brec: rb ? rec(rb) : '' };
    return { id: `rc:${g.id}`, sport: g.sport, kind: 'recap', head: say('tie.head', g.id, vars), body: [say('tie.body', g.id, vars)], game: g.id, w: 5 - (day - g.day), day: g.day }; }
  const { sport } = g, { m } = rowsOf(sport, day), w = g.result.w, win = g.pair[w], lose = g.pair[1 - w], ws = g.result.s[w], ls = g.result.s[1 - w], margin = ws - ls;
  const rw = m.get(win), rl = m.get(lose), BIG = { gridiron: 21, globall: 3, kickball: 6, dribblehoops: 20 }[sport] ?? 10, CLOSE = { gridiron: 3, globall: 1, kickball: 1, dribblehoops: 3 }[sport] ?? 1;
  const upset = rw && rl && rw.rank - rl.rank >= 4, kind = ls === 0 && sport !== 'dribblehoops' ? 'shutout' : margin >= BIG ? 'blowout' : upset ? 'upset' : margin <= CLOSE ? 'close' : 'win';
  const vars = { win, lose, ws, ls, score: `${ws}-${ls}`, wrec: rw ? rec(rw) : '', lrec: rl ? rec(rl) : '', wrank: ord(rw?.rank ?? 0), lrank: ord(rl?.rank ?? 0) };
  const body = [say(`${kind}.body`, g.id, vars)];
  { const arc = N.arcOf(sport, day), V = N.versus(sport, win, day), L = N.cutLine(sport, win, day); // (SL-13 what it means where the season is)
    if ((arc === 'open' || arc === 'early') && V) body.push(t(V.wins >= 0 ? 'net.story.x.recap.ahead' : 'net.story.x.recap.behind', { team: win, prank: ord(V.exp.rank) }));
    else if (arc === 'late' && L) body.push(L.in ? t('net.story.x.recap.in', { team: win, seed: ord(L.seed) }) : t('net.story.x.recap.out', { team: win, back: L.back }));
    else if (arc === 'mid' && rw?.place) body.push(t('net.story.x.gb', { team: win, gb: rw.gb.toFixed(1).replace(/\.0$/, '') })); }
  if (rw?.rank === 1) body.push(t('net.story.note.first', { name: win, rec: rec(rw) }));
  if (rw?.streak >= 3) body.push(t('net.story.note.runs', { name: win, n: rw.streak }));
  if (rl?.streak <= -3) body.push(t('net.story.note.skid', { name: lose, n: -rl.streak }));
  else if (rl?.streak === -1 && (rl.last?.slice(-4, -1) || []).every(Boolean) && rl.last?.length >= 4) body.push(t('net.story.note.snapped', { name: lose }));
  return { id: `rc:${g.id}`, sport, kind: 'recap', head: say(`${kind}.head`, g.id, vars), body, game: g.id, w: 4 + (kind === 'upset' ? 4 : kind === 'blowout' || kind === 'shutout' ? 2 : kind === 'close' ? 3 : 0) + (rw?.rank === 1 ? 2 : 0) - (day - g.day), day: g.day };
}
// a league in its off-season
export function offseason(sport, day = N.today()) {
  const st = N.status(sport, day), champ = N.defending(sport, day), T = N.table(sport, day), out = [], seed = `${sport}:${st.season}`;
  if (champ) { const row = T.find((x) => x.name === champ.champion); out.push({ id: `off:champ:${sport}`, sport, kind: 'off', head: say('off.champ.head', seed, { champ: champ.champion }), body: [say('off.champ.body', seed, { champ: champ.champion, ru: champ.runnerUp || '', rec: row ? rec(row) : champ.record || '' })], w: 6, day }); }
  // (SL-13 next season, as it is expected: the favourites, the champions' chances, the moves, who will grow)
  { const E = [...N.expectations(sport, day).values()].sort((a, b) => a.rank - b.rank), fav = E[0], low = E.at(-1);
    if (fav) out.push({ id: `off:fav:${sport}`, sport, kind: 'off', head: say('off.fav.head', seed, { team: fav.name }), body: [say('off.fav.body', seed, { team: fav.name, rec: rec(fav.last), rank: ord(fav.last.rank), trank: ord(fav.talent.rank) }), ...E.slice(1, 4).map((x) => t('net.story.x.proj', { team: x.name, rank: ord(x.rank), of: E.length }))], w: 5, day });
    for (const x of E.filter((y) => y.moves.in.length + y.moves.out.length >= 3).sort((a, b) => Math.abs(b.moves.net) - Math.abs(a.moves.net)).slice(0, 2)) { const S = { name: x.name, exp: x }; out.push({ id: `off:mv:${sport}:${x.name}`, sport, kind: 'off', head: say('moves.head', `${seed}:${x.name}`, { team: x.name, n: x.moves.in.length, way: t(x.moves.net >= 0 ? 'net.story.x.better' : 'net.story.x.worse') }), body: [movesLine(S), t('net.story.x.proj', { team: x.name, rank: ord(x.rank), of: E.length })], w: 4, day }); }
    for (const x of [E[1], E[2], low].filter(Boolean)) { const M = N.keyMan(sport, x.name, day); if (M?.trend) out.push({ id: `off:gr:${sport}:${x.name}`, sport, kind: 'off', head: say(`growth.${M.trend}.head`, `${seed}:${x.name}`, { name: M.name, team: x.name, age: M.age ?? '', pos: M.pos || '' }), body: [manLine(sport, M), trendLine(M)].filter(Boolean), w: 3, day }); } }
  const L = N.leaders(sport, 1, day).boards.filter((b) => b.rows.length);
  if (L.length) out.push({ id: `off:lead:${sport}`, sport, kind: 'off', head: say('off.leaders.head', seed, { name: L[0].rows[0].name, team: L[0].rows[0].team }), body: L.slice(0, 3).map((b) => t('net.story.off.leader', { board: b.title, name: b.rows[0].name, team: b.rows[0].team, line: b.cols.map((c, i) => `${b.rows[0].cells[i]} ${c}`).slice(0, 3).join(', ') })), w: 4, day });
  const moves = N.offseasonMoves(sport, st.season + 1).filter((x) => x.arrived.length || x.left.length).sort((a, b) => b.arrived.length + b.left.length - a.arrived.length - a.left.length);
  for (const mv of moves.slice(0, 3)) out.push({ id: `off:moves:${sport}:${mv.team}`, sport, kind: 'off', head: say('off.moves.head', `${seed}:${mv.team}`, { team: mv.team, n: mv.arrived.length }), body: [t('net.story.off.arrived', { team: mv.team, list: mv.arrived.slice(0, 4).join(', ') || '-' }), t('net.story.off.left', { list: mv.left.slice(0, 4).join(', ') || '-' })], w: 3, day });
  // (the sides most likely to be heard from: the top of last season's table, and the bottom's rebuild)
  if (T.length > 3) { const last = T.at(-1), up = T[1]; out.push({ id: `off:camp:${sport}`, sport, kind: 'off', head: say('off.camp.head', seed, { up: up.name, last: last.name }), body: [say('off.camp.body', seed, { up: up.name, urec: rec(up), last: last.name, lrec: rec(last) })], w: 3, day }); }
  const lg = N.legends(sport, day)[0]; if (lg) out.push({ id: `off:legend:${sport}`, sport, kind: 'off', head: say('off.legend.head', seed, { name: lg.name, team: lg.team || '', n: lg.n }), body: [say('off.legend.body', seed, { name: lg.name, team: lg.team || '', n: lg.n })], w: 2, day });
  out.push({ id: `off:count:${sport}`, sport, kind: 'off', head: t('net.story.off.count.head', { n: st.next, sport: N.sportOf(sport).name }), body: [t('net.story.off.count.body', { n: st.next, season: st.season + 1 })], w: 2, day });
  return out;
}
// the races and the cards: the next race (FastCar), and every card's last results
export function raceStories(sport, day = N.today()) {
  const out = [], ev = N.eventsOf(sport), champ = N.defending(sport, day);
  if (sport === 'fastcar') { const r = R.circuitRound(), track = CIRCUIT[r % CIRCUIT.length], R0 = N.rankings('fastcar')[0]?.rows || [];
    out.push({ id: `fc:next:${r}`, sport, kind: 'race', head: say('fc.next.head', r, { track: t(`tv.fc.track.${track}`), lead: R0[0]?.name || '' }), body: [say('fc.next.body', r, { lead: R0[0]?.name || '', pts: R0[0]?.cells[0] || 0, second: R0[1]?.name || '', champ: champ?.champion || '' })], w: 5, day }); }
  for (const e of ev.slice(0, 4)) {
    if (sport === 'fastcar' && e.order?.length) out.push({ id: `ev:${e.at}`, sport, kind: 'race', head: say('fc.won.head', e.at, { name: e.order[0], track: t(`tv.fc.track.${e.track || CIRCUIT[0]}`) }), body: [t('net.story.fc.podium', { a: e.order[0], b: e.order[1] || '', c: e.order[2] || '' })], game: `${sport}:e:${e.at}`, w: 4, day: e.day });
    if (sport === 'beast' && e.races?.length) { const f = e.races.at(-1); out.push({ id: `ev:${e.at}`, sport, kind: 'race', head: say('br.won.head', e.at, { name: f.order[0] || '', race: f.title }), body: e.races.map((x) => t('net.story.br.race', { race: x.title, a: x.order[0] || '', b: x.order[1] || '' })), game: `${sport}:e:${e.at}`, w: 4, day: e.day }); }
    if (sport === 'packing' && e.bouts?.length) { const b0 = e.bouts[0], win = b0.f[b0.w]?.name, lose = b0.f[1 - b0.w]?.name; out.push({ id: `ev:${e.at}`, sport, kind: 'race', head: say(e.league ? 'pk.league.head' : 'pk.won.head', e.at, { win, lose, n: e.bouts.length }), body: e.bouts.slice(0, 4).map((b) => t('net.story.pk.bout', { win: b.f[b.w]?.name, lose: b.f[1 - b.w]?.name })), game: `${sport}:e:${e.at}`, w: e.league ? 2 : 4, day: e.day }); }
  }
  if (sport === 'packing') for (const r of N.rankings('packing')) { const hot = r.rows.find((x) => +x.cells[3].replace('+', '') >= 3); if (hot) out.push({ id: `pk:hot:${hot.name}`, sport, kind: 'race', head: t('net.story.pk.hot.head', { name: hot.name, n: hot.cells[3] }), body: [t('net.story.pk.hot.body', { name: hot.name, cls: r.title, rec: `${hot.cells[0]}-${hot.cells[1]}` })], w: 2, day }); }
  if (champ) out.push({ id: `champ:${sport}`, sport, kind: 'race', head: t(`net.story.champ.${sport}`, { name: champ.champion }), body: [t('net.story.champ.body', { name: champ.champion, ru: champ.runnerUp || '' })], w: 1, day });
  return out;
}
// every story of a sport, biggest first: the off-season's, or the week's previews (the games to come) and recaps (the
// games played, the last few days)
export function storiesOf(sport, day = N.today(), live = []) {
  if (!N.TEAM.has(sport)) return raceStories(sport, day).sort((a, b) => b.w - a.w);
  const st = N.status(sport, day); if (st.phase === 'off') return offseason(sport, day);
  const days = N.weekDays(day).filter((d) => d >= day), coming = days.flatMap((d) => N.gamesOn(sport, d, live).filter((g) => !g.result)).slice(0, 8);
  const played = N.recent(sport, 10, day).filter((g) => g.day >= day - 3);
  return [...coming.map((g) => preview(g, day)), ...played.map((g) => recap(g, day))].sort((a, b) => b.w - a.w);
}
// the network's front page: every sport's biggest stories, live games first, then the rest by size
export function topStories(day = N.today(), live = [], n = 14) {
  const all = N.NET_SPORTS.flatMap((sp) => storiesOf(sp, day, live).slice(0, 4).map((s, i) => ({ ...s, w: s.w - i * 1.5 })));
  return all.sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0) || b.w - a.w).slice(0, n);
}
