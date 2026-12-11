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
// a game to come: its preview
export function preview(g, day = N.today()) {
  const { sport } = g, { m, T } = rowsOf(sport, day), [a, b] = g.pair, H = g.home, hn = g.pair[H], an = g.pair[1 - H], ra = m.get(a), rb = m.get(b), champ = N.defending(sport, day), played = T.some((x) => x.w + x.l);
  const vars = { home: hn, away: an, hrec: m.get(hn) ? rec(m.get(hn)) : '0-0', arec: m.get(an) ? rec(m.get(an)) : '0-0', hrank: ord(m.get(hn)?.rank ?? 0), arank: ord(m.get(an)?.rank ?? 0) };
  const top = played && (ra?.rank <= 3 || rb?.rank <= 3), kind = !played ? 'opener' : top && ra?.rank <= 3 && rb?.rank <= 3 ? 'topclash' : champ && g.pair.includes(champ.champion) ? 'champ' : 'preview';
  const head = say(`${kind}.head`, g.id, { ...vars, champ: champ?.champion });
  const body = [say(`${kind}.body`, g.id, { ...vars, champ: champ?.champion })];
  const H2H = N.teamGames(sport, a, day).filter((x) => x.pair.includes(b));
  if (H2H.length) { const aw = H2H.filter((x) => x.pair[x.result.w] === a).length; body.push(t('net.story.note.h2h', { a, b, aw, bw: H2H.filter((x) => x.pair[x.result.w] === b).length })); } // (a tie is neither's)
  body.push(...sideNotes(sport, hn, m.get(hn), champ, day).slice(0, 2), ...sideNotes(sport, an, m.get(an), champ, day).slice(0, 2));
  return { id: `pv:${g.id}`, sport, kind: 'preview', head, body, game: g.id, w: 5 + (top ? 3 : 0) + (kind === 'champ' ? 2 : 0) + (g.live ? 6 : 0), day: g.day, live: !!g.live };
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
