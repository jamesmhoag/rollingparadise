// TV-23 SportNet (docs/SPORTNET.md): the font, the ledger every league game goes into, the pages read off it, and a
// game played again from what the ledger keeps coming out as it was played.
const { memStore, shortGames } = await import('./fixtures.mjs'), mem = new Map(); globalThis.localStorage = memStore(mem); shortGames(); // (TS-12 the ledger and its pages are the same from short games)
const R = await import('../js/run.js'), CAL = await import('../js/content/calendar.js'), N = await import('../js/sportnet.js'), ST = await import('../js/netstories.js');
const F = await import('../js/ui/netfont.js'), { sportnetChannel, SW, SH, traceText } = await import('../js/ui/channels/sportnet.js'), { screen } = await import('../js/ui/pix.js');
const CONF = await import('../js/content/conferences.js'), { runJob } = await import('../js/sport/work.js');
const { keptRec } = await import('../js/ui/channels/highlights.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
// the font: every glyph nine rows of five bits; a line as wide as its characters
for (const ch of 'AZaz09.,:!?()-+/%') ok(F.rowsOf(ch).length === 9 && F.rowsOf(ch).every((b) => b >= 0 && b < 32), `font: ${ch}`);
ok(F.netWidth('abc') === 3 * F.CW - 1, 'font: width'); ok(F.wrapTo('one two three four', 9).every((l) => l.length <= 9), 'font: wrap');
// SL-11 a new game starts on a day of the year picked at random, with two leagues in their offseason, never in
// Kickball's playoffs; the days before it are filled behind the game, a day at a time, as the league plays them
{ const days = new Set(); for (let i = 0; i < 300; i++) { const d = CAL.firstDay(); days.add(d); ok(CAL.offIn(CAL.yearWeekOf(d)) >= 2 && CAL.phaseOf('kickball', d).phase !== 'post', `SL-11 a first day with two leagues off (${d})`); }
  ok(days.size > 30, `SL-11 the first day varies (${days.size} of 300)`);
  const d0 = 1 + 15 * CAL.WEEK_DAYS; CAL.saveCalendar({ day: d0, first: d0, played: {} });
  const r = R.fillRange('kickball'); ok(r && r.from === 1 && r.to === d0, `SL-11 Kickball's season before the first day to fill (${JSON.stringify(r)})`);
  ok(R.fillRange('globall')?.to === d0 && R.catchUp('kickball', d0) === 0, 'SL-11 the days before the first are the fill\'s, not the catch-up\'s');
  for (let d = r.from; d < r.from + 2; d++) { const G = R.fillDay('kickball', d); ok(G.length === 12, `SL-11 a day's twelve games to fill (${G.length})`); for (const g of G) g.put(runJob(g.job)); R.filled('kickball', d); }
  ok(R.seasonTable('kickball').every((x) => x.w + x.l === 2) && R.fillRange('kickball').from === 3, 'SL-11 two days filled: every team two games, the fill moves on');
  for (const k of [...mem.keys()]) mem.delete(k); }
// SL-12 conferences and divisions
for (const [sp, list, n] of [['gridiron', (await import('../js/content/gridteams.js')).GRID, 24], ['kickball', (await import('../js/content/teams.js')).TEAMS, 24], ['dribblehoops', (await import('../js/content/hoopteams.js')).HOOPS, 12]]) {
  const G = CONF.groupsOf(sp, list); ok(list.length === n && G.length === 2 && G.every((c) => c.divs.every((d) => d.teams.length === n / 2 / c.divs.length)), `SL-12 ${sp}: two conferences of equal divisions`);
  const PF = CONF.playoffField(sp, list.map((x) => ({ name: x.name })), list, 8); ok(PF.seeds.length === 8 && new Set(PF.seeds).size === 8 && PF.divWinners.every((w) => PF.seeds.includes(w)) && G.every((c, k) => c.divs.every((d) => PF.seeds.slice(k * 4, k * 4 + 4).includes(d.teams[0]))), `SL-12 ${sp}: each conference's division winners and wild cards`); }
// SL-13 opening day: the previews take different angles
{ CAL.saveCalendar({ day: 1, first: 1, played: {} }); R.startDay({ day: 1, seed: 7, floor: 1 }); const P = N.gamesOn('kickball', 1).filter((g) => !g.result).map((g) => ST.preview(g, 1));
  ok(new Set(P.map((x) => x.angle)).size >= 3 && new Set(P.map((x) => x.head)).size === P.length, `SL-13 opening day's previews: ${[...new Set(P.map((x) => x.angle))].join(', ')}`);
  for (const k of [...mem.keys()]) mem.delete(k); }
// three days of every league's games, as the Book plays them
const day = 32;
for (let d = day - 2; d <= day; d++) { CAL.saveCalendar({ day: d, first: day - 2, played: {} }); // (a browser whose first day was three days ago: those three days' games, not the seasons before them, TS-12)
  const run = { day: d, seed: 7, floor: 1 }; R.startDay(run);
  R.closeSlate({ ...run, fs: { book: { events: R.dayGames(d).filter((g) => !g.early).map((g) => ({ sport: g.sport, slate: { ...g, day: d } })) } } }); R.leagueDay(run, [], d); }
for (const sp of CAL.TEAM_SPORTS) {
  const games = N.recent(sp, 400, day), T = N.table(sp, day);
  if (!CAL.phaseOf(sp, day).on) continue;
  ok(games.length > 0, `${sp}: games in the ledger`);
  ok(T.reduce((a, x) => a + x.w, 0) === T.reduce((a, x) => a + x.l, 0), `${sp}: the table's wins and losses agree`);
  ok(T.every((x) => x.hw + x.aw === x.w && x.hl + x.al === x.l), `${sp}: home and road add up`);
  // a game played again from the ledger: the same score
  const g = games.find((x) => x.r?.k === 'L'); if (g) { const rec = keptRec(sp, g.r, `t:${g.id}`); ok(rec && rec.match.score.join() === g.result.s.join(), `${sp}: ${g.id} replays ${rec?.match.score} not ${g.result.s}`); }
  ok(N.teamStats(sp, day).groups.length === 3, `${sp}: offense, defense, special teams`);
  ok(N.leaders(sp, 5, day).boards.some((b) => b.rows.length), `${sp}: leaders`);
  ok(N.champions(sp, day).length === N.HISTORY_YEARS, `${sp}: champions`);
}
ok(N.eventsOf('packing').length > 0, 'packing: the league nights kept');
ok(ST.topStories(day).length > 4, 'top stories');
for (const sp of ['gridiron', 'kickball', 'dribblehoops']) { const S = N.standings(sp, day); ok(S.length === CONF.CONFERENCES[sp].confs * CONF.CONFERENCES[sp].divs && S.flatMap((g) => g.rows).every((x) => x.diff === x.gf - x.ga), `SL-12 ${sp}: standings by division, with the difference`); }
ok(N.standings('globall', day).length === 4, 'SL-12 Globall: the home league and the three abroad');
// SL-14 every word kept to its box on every page
const over = []; traceText((r) => { if (r.w > r.maxW + 0.5 || r.x + r.w > r.page) over.push(`${r.s} (${r.w} > ${r.maxW})`); });
// every page draws; a click on the game tracker opens its game
const ch = sportnetChannel({ events: () => [] }), scr = screen(SW, SH), draw = () => { ch.draw(scr, 1); ch.draw(scr, 1.1); };
let homeThrew = null; try { draw(); } catch (e) { homeThrew = e.message; } ok(!homeThrew, `home draws${homeThrew ? ` (${homeThrew})` : ''}`);
ch.pointer('click', 30, 72); draw(); ok(ch.route().page === 'game', `a tracker card opens its game (${ch.route().page})`);
for (const sp of N.NET_SPORTS) for (const tab of (N.TEAM.has(sp) ? ['news', 'scores', 'standings', 'bracket', 'teams', 'leaders', 'history', 'archive'] : ['news', 'results', 'standings', 'history', 'archive'])) {
  try { ch.go({ page: 'sport', sport: sp, tab }); draw(); } catch (e) { fails.push(`${sp} ${tab}: ${e.message}`); } }
const g = N.recent('globall', 1, day)[0]; if (g) for (const tab of ['summary', 'pbp', 'players', 'highlights']) { try { ch.go({ page: 'game', id: g.id, tab }); draw(); } catch (e) { fails.push(`game ${tab}: ${e.message}`); } }
ok(!over.length, `SL-14 words over their boxes: ${over.slice(0, 5).join('; ')}`);
// a team in a list: its mark and code, its full name under the pointer
{ ch.go({ page: 'sport', sport: 'kickball', tab: 'standings' }); draw(); let tip = null; for (let y = 60; y < 200 && !tip; y += 3) for (let x = 20; x < 60 && !tip; x += 3) { ch.pointer('move', x + 8, y + 4); tip = ch.tipAt(x, y); }
  ok(tip && N.teamsOf('kickball').some((x) => x.name === tip), `SL-14 a team's full name under the pointer (${tip})`); }
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, SportNet: the ledger, the tables, the replays and every page');
