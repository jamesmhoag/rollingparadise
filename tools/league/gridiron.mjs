// The league server's runner for Grid Iron (docs/LEAGUE-SERVER.md, step 1): plays whole seasons of the shared league
// with the game's own engine, from the league's state in a data folder, and writes each season's days there.
//
//   node tools/league/gridiron.mjs <data folder> [seasons to play = 1] [weeks = the calendar's]
//
// The data folder (the league's repo):
//   state/store.json.gz    everything the game keeps of the league (the Grid Iron save: rosters, the injured list, the
//                          games and their pins; the staffs' books), as the browser's store would hold it
//   league.json            { sport, next (the next season to play), seasons: [{ n, weeks, days, games }] }
//   seasons/<n>/schedule.json   the season's days: [{ day, games: [{ j, a, b, key }] }] (day: the season's league day)
//   seasons/<n>/results.json    the games' scores, the standings and every man's season line
//   seasons/<n>/games/<key>.json.gz   each game's playing, gzipped (what the sets draw; the window keeps these)
//
// One season a run, every game in order: the off-season (gridyear.js: ageing, the draft, the street), each team's camp
// and preseason, then each week the two sides' practice against each other's film and the game. The same state in
// gives the same files out (checked by playing a week twice from the same state and comparing the files).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { join } from 'node:path';

const [DIR, NSEASONS = '1', WEEKS_ARG] = process.argv.slice(2);
if (!DIR) { console.error('usage: node tools/league/gridiron.mjs <data folder> [seasons] [weeks]'); process.exit(2); }
mkdirSync(join(DIR, 'state'), { recursive: true });
if (!existsSync(join(DIR, '.nojekyll'))) writeFileSync(join(DIR, '.nojekyll'), ''); // (Pages serves the files as they are)

// ---- the store the game keeps its history in (js/archive.js falls back to localStorage where there is no page):
// a file-backed one, read before the game's modules load and written once the season is played
// (kept gzipped: a few seasons of the save run past GitHub's 100 MB a file as plain JSON; an older plain store.json is
// still read)
const STORE_FILE = join(DIR, 'state', 'store.json.gz'), OLD_STORE = join(DIR, 'state', 'store.json');
const ITEMS = new Map(Object.entries(existsSync(STORE_FILE) ? JSON.parse(gunzipSync(readFileSync(STORE_FILE)).toString('utf8')) : existsSync(OLD_STORE) ? JSON.parse(readFileSync(OLD_STORE, 'utf8')) : {}));
globalThis.localStorage = { getItem: (k) => (ITEMS.has(k) ? ITEMS.get(k) : null), setItem: (k, v) => { ITEMS.set(k, String(v)); }, removeItem: (k) => { ITEMS.delete(k); }, key: (i) => [...ITEMS.keys()][i] ?? null, get length() { return ITEMS.size; } };

const { GRID, GROUP } = await import('../../js/content/gridteams.js');
const GY = await import('../../js/sport/gridyear.js');
const { resetStaff, seenRaw, remapSeen } = await import('../../js/sport/gridstaff.js');
const { sitIndex } = await import('../../js/content/gridplaybook.js');
const { unfix } = await import('../../js/sport/gridstaff.js');
const { camp, preseason, weekPractice, runWhole } = await import('../../js/sport/gridpractice.js');
const { logGame } = await import('../../js/sport/gridsave.js');
const GI = await import('../../js/sport/gridiron.js');
const { placeOf } = await import('../../js/content/conferences.js');
const { SEASONS: CAL_SEASONS } = await import('../../js/content/calendar.js');
const { TUNING } = await import('../../js/content/tuning.js');
const { RNG } = await import('../../js/util.js');
if (process.env.GRID_MARKET != null) TUNING.gridiron.market = Number(process.env.GRID_MARKET); // (OS-12 the A/B run: 0 Stage 33's off-season, 1 the market's)

sitIndex();
const N = GRID.length, CAL = CAL_SEASONS.gridiron, PER_DAY = CAL.perDay, WEEK_DAYS = PER_DAY.length, WEEKS = Number(WEEKS_ARG) || CAL.weeks;
const CAMP = TUNING.gridiron.campGames ?? 10, LEAGUE_FILE = join(DIR, 'league.json');
const league = existsSync(LEAGUE_FILE) ? JSON.parse(readFileSync(LEAGUE_FILE, 'utf8')) : { sport: 'gridiron', next: 0, seasons: [] };

// ---- the schedule (SL-12: two conferences of three divisions of four): each division rival twice, the four of another
// division once in each of two four-week blocks, one like-placed game; a season's weeks a seeded draw of them
const pl = GRID.map((_, i) => placeOf('gridiron', i, N)), divOf = (c, d) => GRID.map((_, i) => i).filter((i) => pl[i].conf === c && pl[i].div === d);
function weeksOf(season) {
  const W = [], D = [0, 1].map((c) => [0, 1, 2].map((d) => divOf(c, d))), circle4 = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  for (let turn = 0; turn < 2; turn++) for (const r of circle4) W.push(D.flat().flatMap((dv) => r.map(([a, b]) => (turn ? [dv[b], dv[a]] : [dv[a], dv[b]]))));
  const cross = (A, B, k) => A.map((a, i) => (k % 2 ? [B[(i + k) % 4], a] : [a, B[(i + k) % 4]]));
  const blocks = [[[D[0][0], D[0][1]], [D[1][0], D[1][1]], [D[0][2], D[1][2]]], [[D[0][1], D[0][2]], [D[1][1], D[1][2]], [D[0][0], D[1][0]]]];
  for (const bl of blocks) for (let k = 0; k < 4; k++) W.push(bl.flatMap(([A, B]) => cross(A, B, k)));
  W.push([[D[0][0], D[0][2]], [D[1][0], D[1][2]], [D[0][1], D[1][1]]].flatMap(([A, B]) => A.map((a, i) => [a, B[i]])));
  return new RNG((season * 7919 + 17) >>> 0).shuffle([...W.keys()]).slice(0, WEEKS).map((i) => W[i]);
}

const gameKey = (season, day, j) => `${season}-${String(day).padStart(3, '0')}-${j}`;
for (let s = 0; s < Number(NSEASONS); s++) {
  const n = league.next, SEED = (n * 104729 + 1) >>> 0, t0 = Date.now(), out = join(DIR, 'seasons', String(n));
  mkdirSync(join(out, 'games'), { recursive: true });
  // the off-season into this season (gridyear.js). OS-5 the market's: camp with the 90, then the cutdown by what each
  // staff saw of its men there (each against the men at his position: his rolls in the skills his place uses)
  if (GY.campFor(n)) { resetStaff();
    for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); }
    const SK = { rb: ['carrying'], wr: ['running', 'catching'], te: ['catching', 'blocking'], ol: ['blocking'], dl: ['defending', 'tackling'], lb: ['defending', 'tackling'], db: ['defending', 'tackling'] };
    const raw = GRID.map((t, ti) => [...t.squad, ...t.bench].map((p, i) => { const v = (SK[GROUP(p.pos)] || []).map((k) => seenRaw(ti, i, k)).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }));
    const rel = GRID.map((t, ti) => { const men = [...t.squad, ...t.bench], by = {}; men.forEach((p, i) => { if (raw[ti][i] != null) (by[p.pos] ||= []).push(raw[ti][i]); }); return men.map((p, i) => (raw[ti][i] == null ? 0 : raw[ti][i] - by[p.pos].reduce((a, b) => a + b, 0) / by[p.pos].length)); });
    const maps = GY.cutdown(n, (ti, i) => rel[ti][i]); maps.forEach((m, ti) => remapSeen(ti, m));
    GI.setSeason(n); for (let ti = 0; ti < N; ti++) runWhole(preseason(ti, 3, SEED));
  } else { GI.setSeason(n); for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); } }
  { const L = GY.offseasonLog(n), man = (p, k, where, i) => ({ id: p.id ?? `b${k}.${i}`, name: p.name, pos: p.pos, age: p.age, exp: p.exp, yrs: p.yrs, num: p.num, v: Math.round(GY.valueOf(p) * 1000) / 1000, pay: p.pay ?? null, drafted: p.drafted ?? null, where });
    writeFileSync(join(out, 'offseason.json'), JSON.stringify({ season: n, market: !!L, ...(L || {}), rosters: GRID.map((t, k) => ({ team: k, name: t.name, men: [...t.squad.map((p, i) => man(p, k, 'squad', i)), ...t.bench.map((p, i) => man(p, k, 'bench', 100 + i)), ...t.ps.map((p, i) => man(p, k, 'ps', 200 + i))] })) })); }
  process.stderr.write(`season ${n}: camp and preseason ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  const sched = weeksOf(n), days = [], results = [], T = GRID.map(() => ({ w: 0, l: 0, t: 0, pf: 0, pa: 0, g: 0 })), P = new Map();
  for (let wk = 0; wk < sched.length; wk++) {
    let g = 0;
    for (let wd = 0; wd < WEEK_DAYS; wd++) {
      const day = wk * WEEK_DAYS + wd, todays = [];
      for (let k = 0; k < PER_DAY[wd]; k++, g++) { const [a, b] = sched[wk][g], j = todays.length, key = gameKey(n, day, j);
        runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
        const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]); logGame(m, [a, b], day);
        writeFileSync(join(out, 'games', `${key}.json.gz`), gzipSync(JSON.stringify({ key, season: n, day, teams: [a, b], ...m })));
        const sc = m.score; todays.push({ j, a, b, key, sc });
        results.push({ key, day, teams: [a, b], score: sc, winner: m.winner, stats: m.stats }); // (OS-11 each side's team line: what each defence gave up is the other's)
        for (const [k2, me] of [[0, T[a]], [1, T[b]]]) { const o = 1 - k2, r = sc[k2] > sc[o] ? 'w' : sc[k2] < sc[o] ? 'l' : 't'; me[r]++; me.g++; me.pf += sc[k2]; me.pa += sc[o];
          m.players[k2].forEach((p, w) => { const team = [a, b][k2], id = `${team}:${w}`, x = P.get(id) || { team, w, g: 0 }; let any = 0; for (const [kk, v] of Object.entries(p)) if (typeof v === 'number') { if (v) any = 1; x[kk] = (x[kk] || 0) + v; } if (any) x.g++; P.set(id, x); }); } }
      if (todays.length) days.push({ day, week: wk, games: todays });
    }
    process.stderr.write(`season ${n}: week ${wk + 1} ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  }
  writeFileSync(join(out, 'schedule.json'), JSON.stringify({ season: n, weekDays: WEEK_DAYS, days }));
  writeFileSync(join(out, 'results.json'), JSON.stringify({ season: n, games: results, standings: T.map((x, i) => ({ team: i, name: GRID[i].name, ...x })), players: [...P.values()].map((x) => ({ ...x, id: GI.playerOf(x.team, x.w)?.id ?? `b${x.team}.${x.w < 24 ? x.w : 100 + x.w - 24}`, /* (the league as written's men: their ids as the off-season gives them) */ name: GI.playerOf(x.team, x.w)?.name ?? null, pos: GI.playerOf(x.team, x.w)?.pos ?? null })) }));
  league.seasons = league.seasons.filter((x) => x.n !== n).concat([{ n, weeks: sched.length, days: sched.length * WEEK_DAYS, games: results.length }]); league.next = n + 1;
  writeFileSync(LEAGUE_FILE, JSON.stringify(league, null, 1));
  writeFileSync(STORE_FILE, gzipSync(JSON.stringify(Object.fromEntries(ITEMS)), { level: 9 })); if (existsSync(OLD_STORE)) rmSync(OLD_STORE);
  process.stderr.write(`season ${n}: played, ${results.length} games, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
}
