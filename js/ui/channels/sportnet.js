// TV-23 SportNet: the network on the Book's sets, a sports site drawn as the set draws everything (six greens, the
// tube's curve, scanlines and bloom over it), at the finer picture its pages ask for (res 2: 320 × 240) in its own
// mixed-case type (ui/netfont.js), used with the pointer on the glass (tv.js: click, hover, the wheel) or the remote
// (its pad: ◀ ▶ the tabs, ▲ ▼ a page of scrolling).
//
//   Home      the day's top stories across every sport (each game's preview, each result's recap, the leagues in their
//             off-season told from their off-season), the game tracker (the day's games, final, live or to come), a
//             tab for each sport
//   A sport   the same for its own league: news; the week's scores (every game final or still to play, each opening its
//             game); the standings (record, home and road, the playoff places, for and against, the streak); the
//             bracket; the team stats (offense, defense, special teams: each column sorts); the leaders (the sport's
//             own boards: passing, rushing, receiving, defense, kicking for Grid Iron); its history (the champions, the
//             most valuable, the titles, the legends); its classics (every great play the library keeps, to watch)
//   A game    its preview before it is played; after it, the summary (the line score, the team numbers, the player of
//             the game, the story), the play by play (each quarter, half, inning or round summed up, and opened to its
//             plays), the players (in the leaders' columns), and the highlights (the top plays with their slow motion,
//             and the full game as it aired)
//
// Opened from a game's set (the remote's Stat Network once a game is over) it opens on that game's page; the masthead
// is always home, a sport's tab its page, and the game page's back goes to where it was opened from.
import { screen, W, E, S, K, H, M, TV_W, TV_H } from '../pix.js';
import { netText, netWidth, CW, LH, clip, wrapTo } from '../netfont.js';
import * as N from '../../sportnet.js';
import * as ST from '../../netstories.js';
import { t } from '../../text.js';
import { lazy } from './soon.js';
import { keptRec, boutRec, showOf, channelOf, readGame, matchSegs, labelOf, classicSeg, namesOf } from './highlights.js';
import { gridSheet } from './statnet.js';
import { recOf } from './index.js';
import { boxOf } from '../../sport/boxscore.js';
import { statsOf } from '../../sport/stats.js';
import { storyOf, momentsOf, legacyOf, teamTop } from '../../sport/highlights.js';
import * as FC from '../../sport/fastcar.js';
import { DRIVERS } from '../../content/drivers.js';
import * as CAL from '../../content/calendar.js';

export const RES = 2, SW = TV_W * RES, SH = TV_H * RES;
// (the page inside the tube's safe area: the glass's curve trims the middle of each edge, so the page is drawn a margin in)
const IX = 8, IY = 4, PW = SW - 2 * IX, PH = SH - 2 * IY;
const TOP = 46, FOOT = 10, VIEW = PH - TOP - FOOT, COLS = Math.floor((PW - 8) / CW); // (the page's area under the bars, and its width in characters)
const SHORT = { gridiron: 'Grid', kickball: 'Kick', globall: 'Glob', dribblehoops: 'Hoops', fastcar: 'Fast', beast: 'Beast', packing: 'Pack' };
const TEAM_TABS = ['news', 'scores', 'standings', 'bracket', 'teams', 'leaders', 'history', 'archive'], RACE_TABS = ['news', 'results', 'standings', 'history', 'archive'];
const TAB_WORD = { standings: 'Table', teams: 'Teams', history: 'Past' }; // (the tab's own word where the full one will not fit the bar)
const tabsOf = (sport) => (N.TEAM.has(sport) ? TEAM_TABS : RACE_TABS);
const nick = (name) => { const w = String(name).split(' '); return w.length > 1 ? w.slice(1).join(' ') : name; }; // (a side by its nickname where the table is tight)
const ordinal = N.ordinal;
const seasonWord = (sport, n, day) => { const cur = N.tableSeason?.(sport, day) ?? n, now = N.TEAM.has(sport) ? (CAL.phaseOf(sport, day).phase === 'off' ? cur + 1 : cur) : N.circuitSeason(); return n === now - 1 ? t('net.lastSeason') : n >= 1 ? t('net.season', { n }) : t('net.seasonsAgo', { n: now - n }); };

// ---------- drawing: rows of a page, each with its links ----------
// a row: { h, draw(scr, y, hov), links: [{ x, y (in the row), w, h, go }] }. A page is its rows, laid down the view.
const row = (h, draw, links = []) => ({ h, draw, links });
const text = (scr, s, x, y, c, bold = false) => netText(scr, s, x, y, c, 1, bold);
const gap = (h = 4) => row(h, () => {});
let pending = false; // (a page with a part still being made: read again shortly)
const loading = () => { pending = true; return row(LH, (scr, y) => text(scr, t('net.loading'), 4, y, E)); };
// a heading across the page (bold, on a band)
const heading = (s, sub = '') => row(LH + 4, (scr, y) => { scr.rect(0, y, PW, LH + 2, S); text(scr, s, 4, y + 2, W, true); if (sub) text(scr, sub, PW - 4 - netWidth(sub), y + 2, E); });
// a line of text, wrapped to the page (each wrapped line its own row), with an optional link over the lot
function para(s, c = H, go = null, indent = 4) { return wrapTo(s, Math.floor((PW - indent - 4) / CW)).map((l) => row(LH, (scr, y) => text(scr, l, indent, y, c), go ? [{ x: indent - 2, y: -1, w: PW - indent, h: LH, go }] : [])); }
// a row of buttons (chips): [{ label, on, go }]; the one on lit
function chips(list, y0 = 1) {
  const links = []; let x = 4; const placed = list.map((c) => { const w = netWidth(c.label) + 8, at = x; x += w + 3; links.push({ x: at, y: y0 - 1, w, h: LH + 2, go: c.go }); return { ...c, x: at, w }; });
  return row(LH + 4, (scr, y) => { for (const c of placed) { scr.rect(c.x, y + y0 - 1, c.w, LH + 1, c.on ? E : M); text(scr, c.label, c.x + 4, y + y0 + 1, c.on ? K : H, c.on); } }, links);
}
// a table: cols [{ label, right }]; rows [{ cells, go, tone, line (a rule under it) }]; o: { sort: [col, dir], onSort(i), name: the column that gives way }
function table(cols, rows, o = {}) {
  const w = cols.map((c, i) => Math.max(netWidth(c.label) / CW + 1, ...rows.map((r) => String(r.cells[i] ?? '').length)) | 0), give = o.name ?? 0;
  const room = COLS - (cols.length - 1); let total = w.reduce((a, b) => a + b, 0); if (total > room) { w[give] = Math.max(3, w[give] - (total - room)); total = room; }
  const xs = []; let x = 4; for (const n of w) { xs.push(x); x += (n + 1) * CW; }
  const cell = (i, s) => { const str = clip(String(s ?? ''), w[i]); return cols[i].right ? [xs[i] + (w[i] - str.length) * CW, str] : [xs[i], str]; };
  const head = row(LH + 3, (scr, y) => { scr.rect(0, y, PW, LH + 1, M); cols.forEach((c, i) => { const [cx, s] = cell(i, c.label); const on = o.sort?.[0] === i; text(scr, on ? `${s}` : s, cx, y + 1, on ? W : E, on); if (on) scr.rect(cx, y + LH - 1, netWidth(s), 1, W); }); },
    o.onSort ? cols.map((c, i) => ({ x: xs[i] - 2, y: 0, w: w[i] * CW + 4, h: LH + 1, go: () => o.onSort(i) })) : []);
  return [head, ...rows.map((r, k) => row(LH + 1, (scr, y) => { if (k % 2) scr.rect(0, y - 1, PW, LH + 1, S);
    r.cells.forEach((s, i) => { const b = r.bold && i === give, [cx, str] = cell(i, b ? clip(String(s ?? ''), Math.floor((w[i] * CW) / (CW + 1))) : s); text(scr, str, cx, y, o.sort?.[0] === i ? W : r.tone ?? H, b); }); if (r.line) for (let lx = 0; lx < PW; lx += 4) scr.rect(lx, y + LH - 1, 2, 1, E); },
  r.go ? [{ x: 0, y: -1, w: PW, h: LH + 1, go: r.go }] : []))];
}

// ---------- the channel ----------
// ctx: { events: () => the Book's events (the day's games: the live ones, the finished ones to open), run }; open: the
// page to start on ({ game: an event } opens its game page)
export function sportnetChannel(ctx = {}, open = null) {
  const evs = () => ctx.events?.() || [];
  let route = { page: 'home' }, stack = [], scroll = 0, rows = [], built = -1, height = 0, hover = null, hits = [], video = null, clock = 0;
  const state = { sort: {}, group: {}, board: {}, open: new Set(), week: 0, tracker: 0 };
  const go = (r, push = true) => { if (push) stack.push({ route, scroll }); route = r; scroll = 0; built = -1; video = null; };
  const back = () => { const b = stack.pop(); if (b) { route = b.route; scroll = b.scroll; built = -1; } else go({ page: 'home' }, false); };
  const home = () => go({ page: 'home' }), sportPage = (sport, tab = 'news') => go({ page: 'sport', sport, tab }), gamePage = (id) => go({ page: 'game', id, tab: null });
  const play = (title, ch, dur, loop = false) => { video = { title, ch, dur, start: clock, loop }; };
  if (open?.game) { const ev = open.game; route = { page: 'game', id: ev.slate && N.TEAM.has(ev.sport) ? N.gid(ev.sport, ev.slate.day, ev.slate.j) : `${ev.sport}:b:${ev.key}`, tab: null }; }

  // ---------- the bars: the masthead, the sports, the page's own tabs ----------
  const sportsBar = () => [{ label: t('net.home'), on: route.page === 'home', go: home }, ...N.NET_SPORTS.map((sp) => ({ label: SHORT[sp], on: route.sport === sp || gameSport() === sp, go: () => sportPage(sp) }))];
  const gameSport = () => (route.page === 'game' ? route.id.split(':')[0] : null);
  function chrome(scr, sec) {
    scr.rect(0, 0, PW, 17, S); scr.rect(0, 16, PW, 1, E);
    const wx = text(scr, 'SPORT', 6, 4, W, true); text(scr, 'NET', 6 + wx + 2, 4, H, true); scr.rect(6, 14, wx + 22, 1, H);
    if (Math.floor(sec * 2) % 2 === 0) scr.disc(PW - 8, 8, 2, W); // (the live dot: the network is on)
    const day = N.today(), when = `${t('net.week', { w: CAL.weekOf(day) })} · ${t('net.days.mon', { d: CAL.weekdayOf(day) + 1 })}`; text(scr, when, PW - 16 - netWidth(when), 4, H);
    hits.push({ x: 0, y: 0, w: 70, h: 16, go: home });
    // the sports
    let x = 4; scr.rect(0, 17, PW, 13, K);
    for (const c of sportsBar()) { const w = netWidth(c.label) + 6; if (c.on) scr.rect(x - 1, 18, w, LH + 1, W); text(scr, c.label, x + 2, 19, c.on ? K : H, c.on); hits.push({ x: x - 1, y: 18, w, h: LH + 1, go: c.go }); x += w + 3; }
    scr.rect(0, 30, PW, 1, M);
    // the page's own tabs
    const tabs = pageTabs(); scr.rect(0, 31, PW, 14, K); x = 4;
    const fits = tabs.reduce((a, c) => a + netWidth(c.label) + 8, 0) <= PW - 6, pad = fits ? 6 : 3; // (a bar too full for its tabs packs them closer)
    for (const c of tabs) { const w = netWidth(c.label) + pad; if (c.on) { scr.rect(x - 1, 32, w, LH + 2, M); scr.rect(x - 1, 32 + LH + 1, w, 1, W); } text(scr, c.label, x + pad / 2 - 1, 33, c.on ? W : E, c.on); if (c.go) hits.push({ x: x - 1, y: 32, w, h: LH + 2, go: c.go }); x += w + (fits ? 2 : 1); }
    scr.rect(0, TOP - 1, PW, 1, M);
    // the foot: where you are, and how to use it
    scr.rect(0, PH - FOOT, PW, FOOT, S); text(scr, clip(t('net.click'), COLS - 8), 4, PH - FOOT + 1, E);
    if (height > VIEW) { const h = Math.max(8, Math.round((VIEW * VIEW) / height)), y = TOP + Math.round(((VIEW - h) * scroll) / (height - VIEW)); scr.rect(PW - 3, y, 2, h, H); }
  }
  function pageTabs() {
    if (route.page === 'home') return [{ label: t('net.top'), on: true }];
    if (route.page === 'sport') return tabsOf(route.sport).map((tb) => ({ label: TAB_WORD[tb] || t(`net.tab.${tb}`), on: route.tab === tb, go: () => go({ ...route, tab: tb }, false) }));
    const g = gameOf(route.id), tabs = gameTabs(g);
    return [{ label: `◀ ${t('net.back')}`, go: back }, ...tabs.map((tb) => ({ label: t(`net.tab.${tb}`), on: (route.tab || tabs[0]) === tb, go: () => go({ ...route, tab: tb }, false) }))];
  }

  // ---------- pages ----------
  function build() {
    const r = route; if (r.page === 'home') return homePage();
    if (r.page === 'sport') { const f = { news: newsPage, scores: scoresPage, results: resultsPage, standings: standingsPage, bracket: bracketPage, teams: teamsPage, leaders: leadersPage, history: historyPage, archive: archivePage }[r.tab]; return f ? f(r.sport) : []; }
    return gamePageRows(r.id, r.tab);
  }
  // a story as rows: the headline (bold, a link to its game), the copy under it
  const storyRows = (s, n = 3) => { const goTo = s.game ? () => gamePage(s.game) : () => sportPage(s.sport); const tag = `${SHORT[s.sport].toUpperCase()}${s.live ? ` · ${t('net.live').toUpperCase()}` : ''}`;
    return [row(LH + 1, (scr, y) => { const tw = netWidth(tag) + 4; scr.rect(4, y - 1, tw, LH, s.live ? W : M); text(scr, tag, 6, y, s.live ? K : E); text(scr, clip(s.head, Math.floor((PW - tw - 12) / (CW + 1))), tw + 8, y, W, true); }, [{ x: 0, y: -1, w: PW, h: LH + 1, go: goTo }]),
      ...s.body.slice(0, n).flatMap((b) => para(b, H, goTo, 10)), gap(5)]; };
  function homePage() {
    const day = N.today(), live = evs(), games = N.NET_SPORTS.filter((sp) => N.TEAM.has(sp)).flatMap((sp) => N.gamesOn(sp, day, live)), out = [heading(t('net.tracker'), `${games.length}`), ...tracker(games), gap(4), heading(t('net.top'), `${t('net.week', { w: CAL.weekOf(day) })} · ${t('net.days.mon', { d: CAL.weekdayOf(day) + 1 })}`)];
    for (const s of ST.topStories(day, live)) out.push(...storyRows(s, 2));
    return out;
  }
  // the game tracker: the day's games as cards, four a row (final, live, or to come), each opening its game
  function tracker(games) {
    if (!games.length) return para(t('net.none'), E);
    const per = 4, cw = Math.floor((PW - 8) / per), out = [];
    for (let i = 0; i < games.length; i += per) {
      const set = games.slice(i, i + per);
      out.push(row(3 * LH + 4, (scr, y) => set.forEach((g, k) => card(scr, 4 + k * cw, y, cw - 3, g)), set.map((g, k) => ({ x: 4 + k * cw, y: 0, w: cw - 3, h: 3 * LH + 2, go: () => gamePage(g.id) }))));
    }
    return out;
  }
  function card(scr, x, y, w, g) {
    scr.rect(x, y, w, 3 * LH + 2, S); scr.rect(x, y, w, 1, g.live ? W : M);
    const st = g.result ? t('net.final') : g.live ? t('net.live') : t('net.upcoming'); text(scr, `${SHORT[g.sport]} · ${st}`.toUpperCase(), x + 3, y + 2, g.live ? W : E);
    g.pair.forEach((n, i) => { const won = g.result?.w === i; text(scr, N.codeOf(g.sport, n), x + 3, y + 2 + LH * (i + 1), won ? W : H, won); if (g.result) { const s = String(g.result.s[i]); text(scr, s, x + w - 3 - netWidth(s), y + 2 + LH * (i + 1), won ? W : H, won); } else if (i === g.home) text(scr, 'H', x + w - 8, y + 2 + LH * (i + 1), E); });
  }
  function newsPage(sport) {
    const day = N.today(), st = N.status(sport, day), out = [heading(N.sportOf(sport).name, st.label)];
    if (N.TEAM.has(sport) && st.phase !== 'off') { const games = N.gamesOn(sport, day, evs()); if (games.length) out.push(heading(t('net.tracker'), ''), ...tracker(games), gap(4)); }
    const S0 = ST.storiesOf(sport, day, evs()); if (!S0.length) out.push(...para(t('net.none'), E));
    for (const s of S0) out.push(...storyRows(s, 4));
    return out;
  }
  function scoresPage(sport) {
    const day = N.today(), wk = day + state.week * CAL.WEEK_DAYS, days = N.weekDays(wk), out = [];
    out.push(chips([{ label: '◀', go: () => { state.week--; built = -1; } }, { label: t('net.week', { w: CAL.weekOf(wk) }), on: true }, { label: '▶', go: () => { state.week++; built = -1; } }]));
    let any = false;
    for (const d of days) {
      const games = N.gamesOn(sport, d, evs()); if (!games.length) continue; any = true;
      out.push(heading(t('net.days.mon', { d: CAL.weekdayOf(d) + 1 }), d === day ? t('net.live') : ''));
      out.push(...table([{ label: '' }, { label: '', right: true }, { label: '' }, { label: '', right: true }, { label: '' }], games.map((g) => ({ cells: [g.pair[1 - g.home], g.result ? g.result.s[1 - g.home] : '', `${t('net.at')} ${g.pair[g.home]}`, g.result ? g.result.s[g.home] : '', g.result ? t('net.final') : g.live ? t('net.live') : t('net.upcoming')], go: () => gamePage(g.id), tone: g.live ? W : H })), { name: 0 }).slice(1));
    }
    if (!any) out.push(...para(N.status(sport, day).label, E));
    return out;
  }
  function resultsPage(sport) {
    const out = [heading(N.sportOf(sport).name, N.status(sport).label)], ev = N.eventsOf(sport);
    if (!ev.length) return [...out, ...para(t('net.none'), E)];
    for (const e of ev.slice(0, 20)) {
      const id = `${sport}:e:${e.at}`;
      if (sport === 'fastcar') out.push(...para(`${t(`tv.fc.track.${e.track || 'paradise'}`)}: 1 ${e.order?.[0] || ''}, 2 ${e.order?.[1] || ''}, 3 ${e.order?.[2] || ''}`, H, () => gamePage(id)));
      if (sport === 'beast') for (const r of e.races || []) out.push(...para(`${r.title}: ${r.order.filter(Boolean).join(', ')}`, H, () => gamePage(id)));
      if (sport === 'packing') out.push(...table([{ label: e.league ? 'LEAGUE' : 'CARD' }, { label: '' }], (e.bouts || []).map((b) => ({ cells: [b.f[b.w]?.name, `def. ${b.f[1 - b.w]?.name}`], go: () => gamePage(id) }))));
      out.push(gap(3));
    }
    return out;
  }
  function standingsPage(sport) {
    if (!N.TEAM.has(sport)) return N.rankings(sport).flatMap((r) => [heading(r.title), ...table([{ label: 'NAME' }, ...r.cols.map((c) => ({ label: c, right: true }))], r.rows.map((x) => ({ cells: [x.name, ...x.cells] }))), gap(4)]);
    const day = N.today(), T = N.table(sport, day), cut = N.playoffTeams(sport), out = [heading(t('net.tab.standings'), N.status(sport, day).label)];
    const ties = N.TIES.has(sport); // (GR-19a a league whose games can tie shows them: W L T)
    out.push(...table([{ label: '#', right: true }, { label: 'TEAM' }, { label: 'W', right: true }, { label: 'L', right: true }, ...(ties ? [{ label: 'T', right: true }] : []), { label: 'PCT', right: true }, { label: 'GB', right: true }, { label: 'HOME', right: true }, { label: 'ROAD', right: true }, { label: 'PF', right: true }, { label: 'PA', right: true }, { label: 'STREAK', right: true }],
      T.map((x, i) => ({ cells: [i + 1, nick(x.name), x.w, x.l, ...(ties ? [x.t || 0] : []), N.pctStr(x.w, x.l, x.t || 0), x.gb ? x.gb.toFixed(1) : '-', N.recStr(x.hw, x.hl, x.ht || 0), N.recStr(x.aw, x.al, x.at || 0), x.gf, x.ga, N.streakOf(x.streak)], tone: x.seed ? H : E, bold: !!x.seed, line: i + 1 === cut })), { name: 1 }));
    const n = N.gamesPlayed(sport, day); out.push(gap(3), ...para(`${t('net.playoffs')}: ${ordinal(1)}-${ordinal(cut)} · ${t('net.coverage', { n })}`, E));
    return out;
  }
  function bracketPage(sport) {
    const b = N.bracket(sport), out = [heading(t('net.tab.bracket'), b?.projected ? t('net.projected') : t('net.playoffs'))];
    if (!b?.rounds?.length) return [...out, ...para(t('net.none'), E)];
    const rounds = b.rounds.slice(); while (rounds.length < (b.bestOf?.length || 3)) { const prev = rounds.at(-1).series, next = []; for (let i = 0; i + 1 < prev.length; i += 2) next.push({ hi: prev[i].winner, lo: prev[i + 1].winner, wins: [0, 0] }); if (!next.length) break; rounds.push({ series: next }); }
    const colW = Math.floor((PW - 8) / rounds.length), boxH = 2 * LH + 4, H0 = 4 * (boxH + 6);
    const seedOf = (n) => (b.seeds.indexOf(n) + 1 || '');
    out.push(row(H0 + 4, (scr, y) => rounds.forEach((r, ri) => { const n = r.series.length, step = H0 / n;
      r.series.forEach((sr, k) => { const x = 4 + ri * colW, yy = y + Math.round(step * k + (step - boxH) / 2); scr.rect(x, yy, colW - 8, boxH, S); scr.rect(x, yy, 2, boxH, sr.winner ? W : M);
        [sr.hi, sr.lo].forEach((nm, i) => { const won = sr.winner && sr.winner === nm; text(scr, nm ? `${seedOf(nm)} ${N.codeOf(sport, nm)}` : '—', x + 5, yy + 2 + i * (LH + 1), won ? W : H, won); const w0 = sr.wins?.[i]; if (nm && (w0 || sr.winner)) text(scr, String(w0 ?? 0), x + colW - 16, yy + 2 + i * (LH + 1), won ? W : E); });
        if (ri + 1 < rounds.length) { const mx = x + colW - 8, my = yy + boxH / 2; scr.rect(mx, my, 6, 1, M); } }); })));
    if (b.champion) out.push(...para(t('net.champion', { name: b.champion }), W));
    out.push(gap(3), ...b.seeds.map((nm, i) => para(`${i + 1}. ${nm}`, E)).flat());
    return out;
  }
  function teamsPage(sport) {
    const { groups, since } = N.teamStats(sport), gi = state.group[sport] ?? 0, g = groups[gi]; if (!g) return para(t('net.none'), E);
    const key = `${sport}:${g.id}`, [sc, dir] = state.sort[key] || [1, 0], defDir = g.cols[sc - 1]?.dir ?? 1, d = dir || defDir;
    const rows0 = g.rows.slice().sort((a, b) => (sc === 0 ? a.name.localeCompare(b.name) : (b.vals[sc - 1] - a.vals[sc - 1]) * d));
    const out = [chips(groups.map((x, i) => ({ label: x.title, on: i === gi, go: () => { state.group[sport] = i; built = -1; } })))];
    out.push(...table([{ label: 'TEAM' }, ...g.cols.map((c) => ({ label: c.label, right: true }))], rows0.map((r) => ({ cells: [r.name, ...r.cells] })), { name: 0, sort: [sc, d], onSort: (i) => { const [c0, d0] = state.sort[key] || [1, 0]; state.sort[key] = [i, c0 === i ? -(d0 || defDir) : i === 0 ? 1 : g.cols[i - 1].dir]; built = -1; } }));
    if (since) out.push(gap(3), ...para(t('net.since'), E));
    return out;
  }
  function leadersPage(sport) {
    const { boards, since } = N.leaders(sport, 15); if (!boards.length) return para(t('net.none'), E);
    const bi = Math.min(state.board[sport] ?? 0, boards.length - 1), b = boards[bi], out = [chips(boards.map((x, i) => ({ label: x.title, on: i === bi, go: () => { state.board[sport] = i; built = -1; } })))];
    if (!b.rows.length) out.push(...para(t('net.none'), E));
    else out.push(...table([{ label: '#', right: true }, { label: 'PLAYER' }, { label: 'TM' }, ...b.cols.map((c) => ({ label: c, right: true }))], b.rows.map((r, i) => ({ cells: [i + 1, r.name, r.code, ...r.cells], tone: i ? H : W }))));
    if (since) out.push(gap(3), ...para(t('net.since'), E));
    return out;
  }
  function historyPage(sport) {
    const day = N.today(), C = N.champions(sport, day), out = [heading(t('net.champs'))];
    out.push(...table([{ label: 'SEASON' }, { label: 'CHAMPION' }, { label: t('net.ru').toUpperCase() }, { label: t('net.mvp') }], C.map((c) => ({ cells: [seasonWord(sport, c.season, day), c.champion, c.runnerUp || '', c.mvp?.name ? `${c.mvp.name}` : ''], tone: c.real ? W : H })), { name: 1 }));
    const dyn = N.dynasties(sport, day); out.push(gap(4), heading(t('net.titles')), ...table([{ label: 'NAME' }, { label: 'TITLES', right: true }, { label: 'LAST' }], dyn.map((x) => ({ cells: [x.name, x.n, seasonWord(sport, x.last, day)] }))));
    const lg = N.legends(sport, day); if (lg.length) out.push(gap(4), heading(t('net.legends')), ...table([{ label: 'PLAYER' }, { label: 'TEAM' }, { label: t('net.mvp'), right: true }], lg.map((x) => ({ cells: [x.name, x.team || '', `${x.n}x`] }))));
    return out;
  }
  // the classics: every great play the library keeps for this sport (and each team's best), each to watch close up and slowed
  function archivePage(sport) {
    const seen = new Set(), list = [...legacyOf(sport), ...N.teamsOf(sport).flatMap((tm) => teamTop(sport, tm.name))].filter((e) => !seen.has(e.id) && seen.add(e.id)).sort((a, b) => b.merit - a.merit).slice(0, 40);
    const out = [heading(t('net.tab.archive'), `${list.length}`)]; if (!list.length) return [...out, ...para(t('net.archive.none'), E)];
    list.forEach((e, i) => out.push(row(LH + 1, (scr, y) => { text(scr, `▶ ${i + 1}.`, 4, y, E); text(scr, clip(classicName(e), COLS - 8), 40, y, i < 9 ? W : H); }, [{ x: 0, y: -1, w: PW, h: LH + 1, go: () => playClassic(e) }])));
    return out;
  }
  const classicName = (e) => { try { return labelOf(e.m, namesOf(e.rec), e.rec); } catch { return `${e.kind}`; } };
  const playClassic = (e) => { const get = lazy(`net:classic:${e.id}`, () => { const d = readGame(e.rec, () => [e.m]); return d ? classicSeg(d.ch, e.m, labelOf(e.m, d.names, d.rec)) : null; }); play(classicName(e), { get, seg: true }, null); };

  // ---------- a game ----------
  // what the network knows of a game: the schedule's or the ledger's (a team game), an event's (a card, a race), or a
  // Book game of this day (opened from its set) → { sport, id, pair, result, rec (to play it again), ev, title }
  const GAMES = new Map();
  function gameOf(id) {
    if (GAMES.has(id) && GAMES.get(id).at > Date.now() - 5000) return GAMES.get(id).g;
    const [sport, a, b] = id.split(':'); let g = null;
    if (a === 'b') { const ev = evs().find((e) => e.key === +b), kept = ev && ev.field.length > 2 && ev.done ? N.eventsOf(sport).find((x) => x.key === ev.key) : null;
      if (kept) g = { sport, id, event: kept, ev, pair: [], result: { s: [], w: 0 } }; else if (ev) g = { sport, id, pair: ev.field.length === 2 ? ev.field.map((x) => x.name) : [], result: ev.done && ev.match?.score ? { s: ev.match.score, w: ev.winner } : null, ev, live: ev.bet && !ev.done ? ev : null, home: Math.max(0, ev.field.findIndex((x) => x.home)) }; }
    else if (a === 'e') { const e = N.eventsOf(sport).find((x) => String(x.at) === b); if (e) g = { sport, id, event: e, pair: [], result: { s: [], w: 0 } }; }
    else g = N.gameById(id, evs()) || N.recent(sport, 400).find((x) => x.id === id) || null;
    if (g) { g.sport = sport; GAMES.set(id, { g, at: Date.now() }); }
    return g;
  }
  const gameTabs = (g) => (!g ? ['summary'] : g.event ? ['summary', 'highlights'] : g.result ? ['summary', 'pbp', 'players', 'highlights'] : ['preview']);
  // the game played again (its broadcast, its numbers), made a slice at a time: null till it is
  const READS = new Map();
  function readOf(g) {
    if (!READS.has(g.id)) READS.set(g.id, lazy(`net:read:${g.id}`, () => {
      const rec = recFor(g); if (!rec) return { none: true };
      const show = showOf(rec); if (!show) return { none: true };
      const m = show.match || rec.match, who = { ...(rec.who || {}), names: namesOf(rec) };
      const box = boxOf(g.sport, show, who), sheet = statsOf(g.sport, m, who), moments = momentsOf(g.sport, show);
      const differs = !!(g.result?.s?.length && m.score && (m.score[0] !== g.result.s[0] || m.score[1] !== g.result.s[1]));
      return { rec, show, m, box, sheet, moments, story: storyOf(g.sport, show, moments), differs, grid: g.sport === 'gridiron' && m.ev ? gridSheet(m, rec.who.teams) : null };
    }));
    return READS.get(g.id)();
  }
  function recFor(g) {
    const key = `net:${g.id}`;
    if (g.ev?.match && g.ev.done) { const r = recOf(g.ev); if (r) return r; }
    if (g.r) return keptRec(g.sport, g.r, key);
    if (g.event?.bouts?.length) return boutRec(g.event.bouts[0], key);
    if (g.ev?.match && g.ev.done) { const r = recOf(g.ev); if (r) return r; }
    if (g.event && g.sport === 'fastcar' && g.event.seed != null && g.event.d) return { sport: 'fastcar', key, match: FC.script(g.event.seed, g.event.d.map((i) => DRIVERS[i]?.aggr ?? 0.5), g.event.track), who: g.event.d };
    return null;
  }
  function gamePageRows(id, tab) {
    const g = gameOf(id); if (!g) return para(t('net.none'), E);
    const tabs = gameTabs(g), tb = tab || tabs[0], out = [scoreHead(g)];
    if (tb === 'preview') return [...out, ...previewRows(g)];
    if (g.event && tb === 'summary') return [...out, ...eventRows(g)];
    const rd = readOf(g);
    if (!rd) return [...out, loading()];
    if (rd.none) return [...out, ...(g.result ? recapRows(g) : []), ...para(t('net.no.replay'), E)];
    if (rd.differs) out.push(...para(t('net.box.differs'), E));
    if (tb === 'summary') return [...out, ...summaryRows(g, rd)];
    if (tb === 'pbp') return [...out, ...pbpRows(g, rd)];
    if (tb === 'players') return [...out, ...playerRows(g, rd)];
    return [...out, ...highlightRows(g, rd)];
  }
  // the score across the top of a game's page
  function scoreHead(g) {
    const sp = N.sportOf(g.sport).name;
    if (g.event) return row(2 * LH, (scr, y) => { scr.rect(0, y - 2, PW, 2 * LH, S); text(scr, `${sp} · ${t('net.final')}`, 4, y + 3, W, true); });
    const st = g.result ? t('net.final') : g.live ? t('net.live') : t('net.upcoming'), when = g.day != null ? `${t('net.week', { w: CAL.weekOf(g.day) })} ${t('net.days.mon', { d: CAL.weekdayOf(g.day) + 1 })}` : '';
    return row(3 * LH + 2, (scr, y) => { scr.rect(0, y - 2, PW, 3 * LH + 1, S);
      g.pair.forEach((n, i) => { const won = g.result?.w === i, yy = y + i * (LH + 2); text(scr, `${clip(n, 26)}${i === g.home ? ' (H)' : ''}`, 6, yy, won ? W : H, won); if (g.result) { const s = String(g.result.s[i]); netText(scr, s, PW - 70 - netWidth(s, 1), yy, won ? W : H, 1, won); } });
      text(scr, st.toUpperCase(), PW - 60, y, g.live ? W : E, true); text(scr, `${SHORT[g.sport]}`, PW - 60, y + LH + 2, E); text(scr, when, 6, y + 2 * (LH + 2) - 1, E); });
  }
  function recapRows(g) { const s = ST.recap(g); return [...para(s.head, W), ...s.body.flatMap((b) => para(b, H))]; }
  function previewRows(g) {
    const s = ST.preview(g), T = N.table(g.sport), out = [gap(3), ...para(s.head, W), ...s.body.flatMap((b) => para(b, H)), gap(4)];
    if (g.live) out.unshift(...para(t('net.watch.live'), W));
    const rowOf = (n) => T.find((x) => x.name === n) || { w: 0, l: 0, hw: 0, hl: 0, aw: 0, al: 0, gf: 0, ga: 0, streak: 0 };
    const [A, B] = g.pair.map(rowOf);
    out.push(heading(t('net.tab.preview')), ...table([{ label: '' }, { label: N.codeOf(g.sport, g.pair[0]), right: true }, { label: N.codeOf(g.sport, g.pair[1]), right: true }],
      [['RECORD', N.recStr(A.w, A.l, A.t || 0), N.recStr(B.w, B.l, B.t || 0)], ['PLACE', ordinal(T.indexOf(T.find((x) => x.name === g.pair[0])) + 1), ordinal(T.indexOf(T.find((x) => x.name === g.pair[1])) + 1)], ['HOME', N.recStr(A.hw, A.hl, A.ht || 0), N.recStr(B.hw, B.hl, B.ht || 0)], ['ROAD', N.recStr(A.aw, A.al, A.at || 0), N.recStr(B.aw, B.al, B.at || 0)], ['FOR', A.gf, B.gf], ['AGAINST', A.ga, B.ga], ['STREAK', N.streakOf(A.streak), N.streakOf(B.streak)]].map((c) => ({ cells: c }))));
    const L = N.leaders(g.sport, 40).boards; for (const b of L) { const mine = b.rows.filter((r) => g.pair.includes(r.team)).slice(0, 4); if (mine.length) out.push(gap(3), heading(b.title), ...table([{ label: 'PLAYER' }, { label: 'TM' }, ...b.cols.map((c) => ({ label: c, right: true }))], mine.map((r) => ({ cells: [r.name, r.code, ...r.cells] })))); }
    return out;
  }
  function eventRows(g) {
    const e = g.event, out = [gap(3)];
    if (e.order) out.push(...table([{ label: 'POS', right: true }, { label: 'DRIVER' }], e.order.map((n, i) => ({ cells: [i + 1, n], tone: i < 3 ? W : H }))));
    if (e.races) for (const r of e.races) out.push(heading(r.title), ...table([{ label: 'POS', right: true }, { label: 'BEAST' }], r.order.map((n, i) => ({ cells: [i + 1, n || ''] }))));
    if (e.bouts) out.push(...table([{ label: 'WINNER' }, { label: 'LOSER' }, { label: 'CLASS' }], e.bouts.map((b) => ({ cells: [b.f[b.w]?.name, b.f[1 - b.w]?.name, b.cls ? t(`net.cls.${b.cls}`) : ''] }))));
    return out;
  }
  function summaryRows(g, rd) {
    const out = [gap(3)], b = rd.box;
    if (b?.heads) out.push(...table([{ label: '' }, ...b.heads.map((h) => ({ label: h, right: true })), { label: 'T', right: true }, ...(b.extra?.heads || []).map((h) => ({ label: h, right: true }))],
      [0, 1].map((i) => ({ cells: [N.codeOf(g.sport, g.pair[i]), ...b.line[i], b.total[i], ...(b.extra?.vals?.[i] || [])], tone: g.result?.w === i ? W : H }))));
    const mvp = rd.sheet?.mvp; if (mvp) out.push(gap(3), ...para(t('net.mvp.of', { name: mvp.name, team: mvp.sub || '' }), W), ...para(mvp.line?.map(([l, v]) => `${v} ${l}`).join(' · ') || '', H, null, 10));
    if (rd.sheet?.rows) out.push(gap(3), ...table([{ label: '' }, { label: N.codeOf(g.sport, g.pair[0]), right: true }, { label: N.codeOf(g.sport, g.pair[1]), right: true }], rd.sheet.rows.map((r) => ({ cells: r }))));
    out.push(gap(4), ...recapRows(g));
    if (rd.story?.kind) out.push(...para(t(`tv.hl.story.${rd.story.kind}`) === `tv.hl.story.${rd.story.kind}` ? '' : t(`tv.hl.story.${rd.story.kind}`), E));
    return out;
  }
  // the play by play: each period summed up in a line (the score in it, who scored), opened to its plays with a click
  function pbpRows(g, rd) {
    const out = [...para(t('net.expand'), E), gap(2)], periods = periodsOf(g, rd);
    for (const p of periods) {
      const k = `${g.id}:${p.key}`, open = state.open.has(k), toggle = () => { if (open) state.open.delete(k); else state.open.add(k); built = -1; };
      out.push(row(LH + 2, (scr, y) => { scr.rect(0, y - 1, PW, LH + 1, open ? M : S); text(scr, `${open ? '▼' : '▶'} ${p.title}`, 4, y, W, true); text(scr, p.score, PW - 6 - netWidth(p.score), y, E); }, [{ x: 0, y: -1, w: PW, h: LH + 1, go: toggle }]));
      out.push(...para(p.sum, H, toggle, 12));
      if (open) for (const l of p.plays) out.push(...para(l.text, l.tone ?? H, null, 16));
      out.push(gap(2));
    }
    return out;
  }
  function periodsOf(g, rd) {
    const b = rd.box, word = t(`net.period.${g.sport}`), names = g.pair, out = [];
    if (rd.grid) { // (Grid Iron: the drives' plays, quarter by quarter, off the game's sheet)
      const pbp = rd.grid.pages.find((p) => p.title === 'PLAY BY PLAY')?.lines || []; let q = null;
      for (const l of pbp) { const m = /^(Q\d|OT) /.exec(l.text); if (l.head && m && m[1] !== q?.key) { q = { key: m[1], plays: [] }; out.push(q); } if (q) q.plays.push({ text: l.text.toLowerCase().replace(/(^|\s)([a-z])/g, (x) => x.toUpperCase()), tone: l.head ? W : H }); }
    }
    const heads = b?.heads || [], line = b?.line || [[], []];
    const list = heads.map((h, i) => { const have = out.find((x) => x.key === (g.sport === 'gridiron' ? (i < 4 ? `Q${i + 1}` : 'OT') : h)); return { key: h, plays: have?.plays || [] }; });
    for (const [i, p] of list.entries()) {
      const sc = (b?.scoring || []).filter((s) => (g.sport === 'kickball' ? s.per?.slice(1) === p.key : s.per === p.key || s.per === `Q${i + 1}`));
      const pts = [0, 1].map((k) => line[k]?.[i] ?? 0), lead = pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1;
      p.title = `${ordinal(i + 1)} ${word}`; p.score = `${N.codeOf(g.sport, names[0])} ${pts[0]}  ${N.codeOf(g.sport, names[1])} ${pts[1]}`;
      p.sum = sc.length ? `${lead == null ? 'Even' : `${names[lead]} take it ${Math.max(...pts)}-${Math.min(...pts)}`}: ${sc.slice(0, 4).map((s) => `${s.name || names[s.side]} ${s.what}${s.clock ? ` (${s.clock})` : ''}`).join('; ')}.` : lead == null ? `No scoring separates them in the ${ordinal(i + 1)}.` : `${names[lead]} win the ${ordinal(i + 1)} ${Math.max(...pts)}-${Math.min(...pts)}.`;
      if (!p.plays.length) p.plays = sc.map((s) => ({ text: `${s.clock || ''} ${s.name || names[s.side]}: ${s.what}${s.runs > 1 ? ` (${s.runs})` : ''} · ${s.score?.join('-') || ''}`, tone: W }));
    }
    // (the byQuarter leaders, DribbleHoops' scoring by the quarter)
    if (b?.scoring?.byQuarter) b.scoring.byQuarter.forEach((q, i) => { const p = list[i]; if (!p) return; p.plays = (q || []).map((x, k) => ({ text: `${names[k]}: ${x?.name || ''} ${x?.pts ?? ''} pts` })); });
    return list;
  }
  function playerRows(g, rd) {
    const out = [], boards = N.boxBoards(g.sport, rd.box?.players);
    boards.forEach((side, i) => { out.push(heading(g.pair[i] || '')); for (const b of side) out.push(...table([{ label: b.title.toUpperCase() }, ...b.cols.map((c) => ({ label: c, right: true }))], b.rows.map((r) => ({ cells: [r.name, ...r.cells] }))), gap(2)); });
    if (!boards.length && rd.box?.players) rd.box.players.forEach((list, i) => out.push(heading(g.pair[i] || ''), ...table([{ label: 'PLAYER' }, ...Object.keys(list[0]?.cells || {}).map((c) => ({ label: c.toUpperCase(), right: true }))], list.map((p) => ({ cells: [p.name, ...Object.values(p.cells)] })))));
    return out.length ? out : para(t('net.none'), E);
  }
  // the highlights: the top plays (each at speed, then slowed), the full game as it aired, and each top play on its own
  function highlightRows(g, rd) {
    const out = [gap(3)], segsOf = lazy(`net:segs:${g.id}`, () => { const d = readGame(rd.rec); return d ? matchSegs(d) : []; }), segs = segsOf();
    const btn = (label, sub, go2) => [row(2 * LH + 2, (scr, y) => { scr.rect(4, y - 1, PW - 8, 2 * LH, M); scr.rect(4, y - 1, 3, 2 * LH, W); text(scr, label, 12, y + 1, W, true); text(scr, sub, 12, y + LH, E); }, [{ x: 4, y: -1, w: PW - 8, h: 2 * LH, go: go2 }]), gap(4)];
    if (!segs) out.push(loading());
    else if (segs.length) { const total = segs.reduce((a, s) => a + s.dur, 0); out.push(...btn(`▶ ${t('net.top.plays')}`, `${segs.length - 2} plays · ${Math.round(total)}s`, () => play(t('net.top.plays'), { segs }, total))); }
    const full = rd.show; if (full) out.push(...btn(`▶ ${t('net.full.game')}`, `${Math.round(full.total / 60)} min`, () => play(t('net.full.game'), { full: true, get: lazy(`net:full:${g.id}`, () => channelOf(rd.rec, full, null, { replay: true })) }, full.total)));
    if (segs?.length) segs.forEach((s, i) => { if (s.kind !== 'clip') return; out.push(row(LH + 1, (scr, y) => { text(scr, `▶ ${clip(s.label, COLS - 10)}`, 8, y, H); if (s.slowed) text(scr, 'SLO', PW - 24, y, E); }, [{ x: 0, y: -1, w: PW, h: LH + 1, go: () => play(s.label, { segs: [s] }, s.dur) }])); void i; });
    return out;
  }

  // ---------- the player: a replay on the whole screen, as the broadcast drew it ----------
  const small = screen(TV_W, TV_H); let inner = null;
  function drawVideo(scr, sec) {
    const v = video, into = sec - v.start; let dur = v.dur;
    small.fill(K);
    try {
      if (v.ch.segs) { let at = 0, s = v.ch.segs[0]; for (const x of v.ch.segs) { if (into < at + x.dur) { s = x; break; } at += x.dur; s = x; } s.draw(small, Math.min(Math.max(0, into - at), s.dur - 1e-3), sec); }
      else { const c = v.ch.get?.(); if (!c) small.text(t('net.playing'), 8, 56, E); else if (v.ch.seg) { dur = c.dur; c.draw(small, Math.min(into, c.dur - 1e-3), sec); } else c.draw(small, Math.min(into, (dur ?? c.total ?? 1e9) - 1e-3)); }
    } catch { /* (a picture that fails stays as it was) */ }
    // (each of the broadcast's pixels two of the page's: the picture as it aired)
    for (let y = 0; y < SH; y++) { const sy = (y >> 1) * TV_W, o = y * SW; for (let x = 0; x < SW; x++) scr.px[o + x] = small.px[sy + (x >> 1)]; }
    // the player's bar: back, the title, where it is (click the bar to go there)
    const by = SH - 12 - IY; scr.rect(0, by, SW, 12, K); text(scr, `◀ ${t('net.back')}`, IX + 4, by + 2, W, true); hits.push({ x: 0, y: by, w: IX + 46, h: 12, go: () => { video = null; } });
    const tx0 = IX + 52, tw = SW - tx0 - IX - 8, k = dur ? Math.min(1, into / dur) : 0; scr.rect(tx0, by + 5, tw, 2, M); scr.rect(tx0, by + 5, Math.round(tw * k), 2, W); scr.rect(tx0 + Math.round(tw * k) - 1, by + 3, 3, 6, W);
    if (dur) hits.push({ x: tx0, y: by, w: tw, h: 12, go: (px) => { v.start = sec - ((px - tx0) / tw) * dur; } });
    if (v.title) { scr.rect(0, 0, netWidth(v.title) + IX + 10, LH + IY + 3, K); text(scr, v.title, IX + 4, IY + 2, W); }
    if (dur && into > dur + 1) { if (v.loop) v.start = sec; else video = null; }
  }

  // ---------- the channel ----------
  const layout = () => { rows = build(); height = rows.reduce((a, r) => a + r.h, 0); scroll = Math.max(0, Math.min(scroll, Math.max(0, height - VIEW))); };
  const REBUILD = 4; // (seconds a page stands before it is read again: the leagues move on while it is up)
  return { total: Infinity, statNet: true, res: RES,
    // the remote's pad: ◀ ▶ the page's tabs, ▲ ▼ a page of scrolling
    nav(dp, ds) {
      if (video) { if (dp) video.start -= dp * 10; return; }
      if (dp) { const tabs = pageTabs().filter((x) => x.go && !x.label.startsWith('◀')), i = tabs.findIndex((x) => x.on); const nx = tabs[(i + dp + tabs.length) % tabs.length]; if (nx) nx.go(); else if (route.page === 'home') sportPage(N.NET_SPORTS[0]); }
      if (ds) scroll = Math.max(0, Math.min(Math.max(0, height - VIEW), scroll + ds * (VIEW - 30)));
    },
    get where() { return { page: route.page, sport: route.sport || gameSport(), tab: route.tab, title: route.page }; },
    route: () => ({ ...route }), go: (r) => go(r), back,
    pointer(kind, x, y, dy) {
      if (!video) { x -= IX; y -= IY; }
      if (kind === 'leave') { hover = null; return false; }
      if (kind === 'move') { hover = [x, y]; return false; }
      if (kind === 'wheel') { if (!video) scroll = Math.max(0, Math.min(Math.max(0, height - VIEW), scroll + Math.sign(dy || 0) * 24)); return true; }
      const h = hits.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); if (h) { h.go(x, y); built = -1; return true; }
      return false;
    },
    cursor: (x, y) => { if (!video) { x -= IX; y -= IY; } return hits.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); },
    draw(scr, sec) {
      clock = sec; hits = []; scr.fill(K);
      if (video) return drawVideo(scr, sec);
      const out = scr; scr = (inner ||= screen(PW, PH)); scr.fill(K);
      if (built < 0 || sec - built > REBUILD || sec < built) { pending = false; try { layout(); } catch (e) { rows = para(String(e?.message || e), E); height = rows.length * LH; console.error('SportNet: a page failed', e); } built = pending ? sec - REBUILD + 0.4 : sec; } // (a page still being made: read again shortly)
      let y = TOP + 3 - scroll;
      for (const r of rows) {
        if (y + r.h > TOP - LH && y < PH - FOOT + LH) { r.draw(scr, y); for (const l of r.links) hits.push({ x: l.x, y: y + l.y, w: l.w, h: l.h, go: l.go }); }
        y += r.h;
      }
      hits = hits.filter((h) => h.y + h.h > TOP && h.y < PH - FOOT);
      chrome(scr, sec);
      // (the link under the pointer, lit)
      if (hover) { const h = hits.find((r) => hover[0] >= r.x && hover[0] < r.x + r.w && hover[1] >= r.y && hover[1] < r.y + r.h); if (h) scr.tone(h.x, h.y, h.w, h.h, -1); }
      out.rect(0, 0, SW, IY + 17, S); out.rect(0, SH - IY - FOOT, SW, IY + FOOT, S); // (the masthead's band and the foot's run on to the glass's edge)
      for (let y = 0; y < PH; y++) out.px.set(scr.px.subarray(y * PW, (y + 1) * PW), (y + IY) * SW + IX);
    } };
}
