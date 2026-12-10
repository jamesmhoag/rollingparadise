// Stills of SportNet's pages (TV-23, docs/SPORTNET.md), without a browser: a browser's leagues played for a few days
// in memory, then each page drawn as the set draws it and written as one PNG contact sheet.
//   node tools/sportnet-shots.mjs out.png [day] [days played]
const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { sheet } = await import('./tv-shots.mjs').catch(() => ({}));
const R = await import('../js/run.js'), CAL = await import('../js/content/calendar.js'), N = await import('../js/sportnet.js');
const { sportnetChannel, SW, SH } = await import('../js/ui/channels/sportnet.js');
const { screen } = await import('../js/ui/pix.js');
const out = process.argv[2] || 'sportnet.png', day = +(process.argv[3] ?? 32), span = +(process.argv[4] ?? 6);
// every game of each day played, as a day at the Book plays them (the early ones, then the slate nobody bet on)
for (let d = day - span; d <= day; d++) {
  CAL.saveCalendar({ day: d, played: {} }); const run = { day: d, seed: 7, floor: 1 };
  R.startDay(run); R.closeSlate({ ...run, fs: { book: { events: R.dayGames(d).filter((g) => !g.early).map((g) => ({ sport: g.sport, slate: { ...g, day: d } })) } } });
  R.leagueDay(run, [], d);
}
const ch = sportnetChannel({ events: () => [] }), frames = [];
const shot = (route, f = null) => { ch.go(route); if (f) f(ch); const s = screen(SW, SH); ch.draw(s, 1); ch.draw(s, 1.2); frames.push(s); };
shot({ page: 'home' });
for (const tab of ['news', 'scores', 'standings', 'bracket', 'teams', 'leaders', 'history']) shot({ page: 'sport', sport: 'gridiron', tab });
shot({ page: 'sport', sport: 'dribblehoops', tab: 'standings' }); shot({ page: 'sport', sport: 'kickball', tab: 'news' });
shot({ page: 'sport', sport: 'fastcar', tab: 'standings' }); shot({ page: 'sport', sport: 'packing', tab: 'news' });
const g = N.recent('globall', 1, day)[0] || N.recent('dribblehoops', 1, day)[0];
if (g) for (const tab of ['summary', 'pbp', 'players', 'highlights']) shot({ page: 'game', id: g.id, tab }, (c) => { if (tab === 'pbp') { /* open the first period */ } });
const up = N.NET_SPORTS.filter((s) => N.TEAM.has(s)).flatMap((s) => N.gamesOn(s, day).filter((x) => !x.result))[0]; if (up) shot({ page: 'game', id: up.id });
console.log(frames.length, 'pages', sheet ? sheet(frames, out, 2, 2) : '(no sheet writer)');
