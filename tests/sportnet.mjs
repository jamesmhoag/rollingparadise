// TV-23 SportNet (docs/SPORTNET.md): the font, the ledger every league game goes into, the pages read off it, and a
// game played again from what the ledger keeps coming out as it was played.
const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const R = await import('../js/run.js'), CAL = await import('../js/content/calendar.js'), N = await import('../js/sportnet.js'), ST = await import('../js/netstories.js');
const F = await import('../js/ui/netfont.js'), { sportnetChannel, SW, SH } = await import('../js/ui/channels/sportnet.js'), { screen } = await import('../js/ui/pix.js');
const { keptRec } = await import('../js/ui/channels/highlights.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
// the font: every glyph nine rows of five bits; a line as wide as its characters
for (const ch of 'AZaz09.,:!?()-+/%') ok(F.rowsOf(ch).length === 9 && F.rowsOf(ch).every((b) => b >= 0 && b < 32), `font: ${ch}`);
ok(F.netWidth('abc') === 3 * F.CW - 1, 'font: width'); ok(F.wrapTo('one two three four', 9).every((l) => l.length <= 9), 'font: wrap');
// three days of every league's games, as the Book plays them
const day = 32;
for (let d = day - 2; d <= day; d++) { CAL.saveCalendar({ day: d, played: {} }); const run = { day: d, seed: 7, floor: 1 }; R.startDay(run);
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
// every page draws; a click on the game tracker opens its game
const ch = sportnetChannel({ events: () => [] }), scr = screen(SW, SH), draw = () => { ch.draw(scr, 1); ch.draw(scr, 1.1); };
draw(); ok(scr.px.some((c) => c === 0), 'home draws');
ch.pointer('click', 30, 72); draw(); ok(ch.route().page === 'game', `a tracker card opens its game (${ch.route().page})`);
for (const sp of N.NET_SPORTS) for (const tab of (N.TEAM.has(sp) ? ['news', 'scores', 'standings', 'bracket', 'teams', 'leaders', 'history', 'archive'] : ['news', 'results', 'standings', 'history', 'archive'])) {
  try { ch.go({ page: 'sport', sport: sp, tab }); draw(); } catch (e) { fails.push(`${sp} ${tab}: ${e.message}`); } }
const g = N.recent('globall', 1, day)[0]; if (g) for (const tab of ['summary', 'pbp', 'players', 'highlights']) { try { ch.go({ page: 'game', id: g.id, tab }); draw(); } catch (e) { fails.push(`game ${tab}: ${e.message}`); } }
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, SportNet: the ledger, the tables, the replays and every page');
