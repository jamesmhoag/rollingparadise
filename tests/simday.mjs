import { quickFloors, memStore } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
// The day's games (docs: claude/sports-sim-memory-readout.md, SIM-A … SIM-J): every game played in full, frame for frame;
// a Book game nobody bet on resolves by the Book's own playing; each floor a day; the Book's N filled rarest first;
// DribbleHoops 2–3 games a side a loop and the same over a season; the shows cut from today's games, never made up.
const mem = new Map(); globalThis.localStorage = memStore(mem); // (a new player's storage: no season of history replayed, TS-12)
const R = await import('../js/run.js'), CAL = await import('../js/content/calendar.js'), T = await import('../js/today.js'), D = await import('../js/data.js');
const H = await import('../js/sport/highlights.js'), N = await import('../js/sportnet.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };

// SIM-I DribbleHoops: half a round a day; every side 2–3 games in every loop of five days, the same number over the season
{ const sp = 'dribblehoops', S = CAL.SEASONS[sp], start = CAL.seasonStart(sp, 1), n = {};
  for (let w = 0; w < S.weeks; w++) { const c = {};
    for (let d = start + w * 5; d < start + w * 5 + 5; d++) { const seen = new Set(); for (const p of R.gamesToday(sp, d)) for (const x of p) { ok(!seen.has(x), `SIM-I ${x} twice on day ${d}`); seen.add(x); c[x] = (c[x] || 0) + 1; n[x] = (n[x] || 0) + 1; } }
    ok(Object.keys(c).length === 12 && Object.values(c).every((k) => k >= 2 && k <= 3), `SIM-I loop ${w + 1}: every side 2–3 games (${JSON.stringify(c)})`); }
  const v = Object.values(n); ok(v.length === 12 && Math.min(...v) === Math.max(...v), `SIM-I a season: every side the same games (${Math.min(...v)}–${Math.max(...v)})`); }
// every league: the same number of games a side over a season
for (const sp of ['gridiron', 'dribblehoops']) { const S = CAL.SEASONS[sp], start = CAL.seasonStart(sp, 1), n = {};
  for (let d = start; d < start + S.weeks * 5; d++) for (const p of R.gamesToday(sp, d)) for (const x of p) n[x] = (n[x] || 0) + 1;
  const v = Object.values(n); ok(Math.min(...v) === Math.max(...v), `SIM-I ${sp}: every side the same games (${Math.min(...v)}–${Math.max(...v)})`); }

// a run, four floors: each floor a day
const run = R.newRun(Object.keys(D.ROLLERS)[0], 'standard', 4242), day0 = run.day;
for (let f = 1; f <= 4; f++) {
  R.enterFloor(run, f);
  ok(run.day === day0 + f - 1 && run.fs.day === run.day, `each floor a day (floor ${f}: day ${run.day}, first ${day0})`);
  const ev = run.fs.book.events, Nn = D.TUNING.book.screens?.[f - 1] ?? 5, slate = R.dayGames(run.day).filter((g) => !g.early), sports = new Set(slate.map((g) => g.sport));
  ok(ev.length <= Nn, `SIM-G floor ${f}: no more than N (${ev.length} of ${Nn})`);
  // SIM-H the rarest first: a sport on today's slate is left off only when every sport rarer than it is on and the Book is full
  const on = new Set(ev.map((e) => e.sport)), rank = (id) => R.BOOK_RARITY.indexOf(id);
  for (const sp of sports) if (!on.has(sp)) ok(ev.length === Nn && [...on].every((x) => rank(x) < rank(sp)), `SIM-H floor ${f}: ${sp} off the Book while a commoner sport is on (${[...on]})`);
  ok(ev.filter((e) => e.sport === 'packing').length <= 1 && ev.filter((e) => e.sport === 'beast').length <= 1, `SIM-G floor ${f}: a card, a meet: one event each`);
  // SIM-A today's games: every one with its full playing (every moment, where everyone stood)
  const recs = T.todayRecs().filter((r) => r.sport !== 'packing');
  ok(recs.length > 0 && recs.every((r) => Array.isArray(r.match.ev) && r.match.ev.length > 0), `SIM-A floor ${f}: today's games played in full (${recs.length})`);
  const posOf = { globall: (m) => m.ev.some((e) => e.pos), dribblehoops: (m) => m.ev.some((e) => e.pos), gridiron: (m) => m.ev.some((e) => e.path || e.moves), kickball: () => true };
  for (const r of recs) ok(posOf[r.sport]?.(r.match) ?? true, `SIM-A ${r.key}: where everyone stood is kept`);
}
// SIM-B a Book game nobody bet on: resolved by the Book's own playing (the ledger's score is the Book's)
{ const ev = run.fs.book.events.find((e) => e.slate && !e.bet); const was = ev && { ...ev.slate };
  R.enterFloor(run, 4); // (the same floor again: no new day; the floor left resolves its slate)
  if (ev) { const g = N.gameById(`${ev.sport}:${was.day}:${was.j}`); ok(ev.done && ev.match && g?.result && g.result.s.join() === ev.match.score.join(), `SIM-B the Book's playing is the result (${ev.sport} ${g?.result?.s} vs ${ev.match?.score})`); }
}
// the library: only plays of games on the calendar
ok(H.SPORTS.every((sp) => H.legacyOf(sp).every((e) => !/:league:/.test(e.rec?.key || e.id))), 'the library: no play of a made-up game');
ok(['kickball', 'dribblehoops'].some((sp) => H.legacyOf(sp).length > 0), 'SIM-B the day\'s games leave their highlights in the library');

if (fails.length) { console.log(fails.slice(0, 30).join('\n')); process.exit(1); }
console.log('ok, the day\'s games: each floor a day, every game in full, the Book rarest first, DribbleHoops paced, nothing made up');
