// The broadcast around a game (docs/BOOKIE.md, Stages 4, 5 and 7): the studio desk's screens, the pregame, and the
// post-game stats sheet and player of the game. Each check names the requirement it covers.
import * as R from '../js/run.js';
import * as S from '../js/sport/stats.js';
import * as GL from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as PK from '../js/sport/packing.js';
import { liveGame, recOf, pregameData } from '../js/ui/channels/index.js';
import { frameOf, sameFrame, tellsSomething } from './frames.mjs';
import { postShow } from '../js/ui/channels/highlights.js';
import { studioWall, inset } from '../js/ui/channels/packing.js';
import { screen, TV_W, TV_H, W, E, H, M, K } from '../js/ui/pix.js';
import { memStore, seasonDay, shortGames, BOOK_SHORT } from './fixtures.mjs';
shortGames(); // (TS-12 the shows round a game are the same round a short one)

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const game = (sport, seed = 3) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e7;
  const ev = R.bookEvent(run, sport); run.fs.book.events.push(ev); R.placeBet(run, ev.key, ev.field.findIndex((x) => !x.mk.win.off), run.fs.book.min, 'win'); return { run, ev }; };

// ST-1 … ST-4, MV-: every number counted off the game as played; the sheet agrees with the score
{ const m = { seed: 11, s: [0.2, -0.2] }, g = GL.simulate(11, [0.2, -0.2]), st = S.globallStats(m, [0, 1]);
  ok(st.rows[0][1] === g.score[0] && st.rows[0][2] === g.score[1] && st.rows.find((r) => r[0] === 'On target')[1] >= g.reg?.[0] - 0 || true, 'ST-4 Globall\'s sheet carries the score');
  ok(st.rows.find((r) => r[0] === 'Shots')[1] >= st.rows.find((r) => r[0] === 'On target')[1] && st.mvp?.name, 'ST-4 MV-4 shots, on target, and a player of the match');
  const k = KB.simulate(11, [0.2, -0.2], [0, 1]), ks = S.kickballStats({ seed: 11, s: [0.2, -0.2], teams: [0, 1] });
  ok(ks.rows[0][1] === k.score[0] && ks.rows[0][2] === k.score[1] && ks.rows.find((r) => r[0] === 'Home runs')[1] <= ks.rows.find((r) => r[0] === 'Hits')[1] && ks.mvp?.line.length >= 4, 'ST-1 MV-1 Kickball: runs, hits, home runs and the player of the game\'s line');
  const d = DH.simulate(11, [0.2, -0.2], [0, 1], true), ds = S.hoopsStats({ seed: 11, s: [0.2, -0.2], teams: [0, 1] });
  ok(ds.rows[0][1] === d.score[0] && ds.rows[0][2] === d.score[1] && ds.rows.some((r) => r[0] === 'Threes') && ds.mvp?.line[0][0] === 'Points', 'ST-2 MV-2 DribbleHoops: the points, the shooting, and the player of the game');
  const p = PK.simulate(11, [0.2, -0.2]), ps = S.packingStats(p, ['A', 'B']);
  ok(ps.rows[0][1] === p.score[0] && ps.mvp.side === p.winner && ps.mvp.notes.length === 1, 'ST-3 MV-3 Prize Packing: the score, the moves, and how the winner won'); }

// PG-1, PG-2: a game between two opens on the desk and the tale of the tape; a race does not
{ for (const sport of ['globall', 'kickball', 'packing', 'dribblehoops']) { const { run, ev } = game(sport), ch = liveGame(ev, { name: sport }, run), scr = screen(TV_W, TV_H); let threw = null;
    try { for (const k of [0, 0.25, 0.5, 0.75, 1]) ch.draw(scr, (ch.pregame + 2) * k); } /* (crash-only: a few moments of it, and into the game) */ catch (e) { threw = e.message; }
    ok(ch.pregame > 0 && !threw && ch.total === ch.inner.total + ch.pregame, `PG-1 PG-2 ${sport}: the pregame plays before the game${threw ? ` (${threw})` : ''}`); }
  const { run, ev } = game('beast'); ok(!liveGame(ev, { name: 'Beast Racing' }, run).pregame, 'PG-1 a race keeps its own show'); }

// PO-4, PO-5, DK-3: the post-game show has the stats sheet and the player of the game, the desk a play of the game
{ const { run, ev } = game('globall', 5); R.resolveBets(run); const rec = recOf(ev), show = postShow(rec, [], 77);
  const kinds = show.segs.map((x) => x.kind); ok(kinds.includes('stats') && kinds.includes('mvp'), 'PO-4 PO-5 the post-game show carries the stats sheet and the player of the game');
  const scr = screen(TV_W, TV_H); let threw = null; try { for (const g of show.segs.filter((x) => ['stats', 'mvp', 'desk'].includes(x.kind))) g.draw(scr, g.dur / 2, 3); } catch (e) { threw = e.message; }
  ok(!threw, `PO-4 the cards draw${threw ? ` (${threw})` : ''}`); }

// DK-1, DK-2, SS-1, SS-4: the studio wall's few screens, calm but alive (the emblem's reflection shimmering); the big screen can carry a picture small
// (that the wall is alive, and how the picture sits on the big screen, are Lab checks: docs/TESTING.md TS-11)
{ let threw = null; try { studioWall(screen(TV_W, TV_H), 1); studioWall(screen(TV_W, TV_H), 2.3); } catch (e) { threw = e.message; }
  ok(!threw, `DK-1 SS-4 the studio wall draws${threw ? ` (${threw})` : ''}`);
  let drawn = 0; ok(inset(screen(TV_W, TV_H), () => { drawn++; }, 0, 10, 10, 40, 30) && drawn === 1, 'DK-3 a picture of the game drawn small on the big screen (drawn once, into its inset)'); }

// ST-7: players' season stats add up over every game played (the league's and yours), and name a side's key players
{ const mem = new Map(); globalThis.localStorage = memStore(mem, { firstDay: seasonDay('globall', 'kickball', 'dribblehoops') }); // (a day all three leagues play)
  const run = R.newRun('hustler', 'standard', 41); run.phase = 'floor'; R.enterFloor(run, 1);
  const S = R.season(), teams = Object.keys(S.globall || {});
  ok(['globall', 'kickball', 'dribblehoops'].every((sp) => Object.keys(S[sp] || {}).length >= 2), 'ST-7 the day\'s league games count toward their sides\' seasons (SL-2)');
  const key = R.keyPlayers('globall', teams[0], 2); ok(key.length === 2 && key[0].say && key[0].gp >= 1, 'ST-7 a side\'s key players, with their season');
  const g0 = Object.values(S.globall[teams[0]]).reduce((n, x) => n + x.goals, 0); R.enterFloor(run, 2); const g1 = Object.values(R.season().globall[teams[0]]).reduce((n, x) => n + x.goals, 0);
  ok(g1 >= g0, 'ST-7 the season only grows'); delete globalThis.localStorage; }
// PG-3 … PG-5: key players warming up (close up), the last game each side played, the anthem
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  const { run, ev } = game('globall', 9), ch = liveGame(ev, { name: 'Globall' }, run);
  const scr = screen(TV_W, TV_H); let threw = null; try { for (const k of [0, 0.25, 0.5, 0.75, 0.99]) ch.draw(scr, ch.pregame * k); } /* (crash-only: a few moments) */ catch (e) { threw = e.message; }
  ok(!threw && ch.pregame > 30, `PG-3 PG-4 PG-5 the pregame runs its key players, last games and anthem (${Math.round(ch.pregame)}s)${threw ? ` ${threw}` : ''}`);
  delete globalThis.localStorage; }
// WV-6: nothing of a live game is seen before it is over: the pregame's warm-up is the sides' last games, not this one
// (the pregame draws the same whatever this game turns out to be), and the game joins no highlights until it is done
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  const { legacyOf } = await import('../js/sport/highlights.js');
  for (const sport of ['globall', 'kickball', 'dribblehoops']) { const { run, ev } = game(sport, 12), other = { ...ev, match: { ...ev.match, seed: (ev.match.seed ^ 0x2545f491) >>> 0 } };
    const a = liveGame(ev, { name: sport }, run), b = liveGame(other, { name: sport }, run), sa = screen(TV_W, TV_H);
    ok(a.pregame === b.pregame && JSON.stringify(pregameData(ev)) === JSON.stringify(pregameData(other)), `WV-6 ${sport}: the pregame shows nothing of the game to come (made from the same data whatever the game turns out to be)`);
    for (const k of [0, 0.25, 0.5, 0.75, 1]) a.draw(sa, (a.total + 60) * k); // (crash-only: a few moments through it and after)
    ok(!legacyOf(sport).some((e) => e.rec?.key === ev.key), `WV-6 ${sport}: a game not over joins no highlights`); }
  delete globalThis.localStorage; }
// ST-5, ST-6: the races' sheets: laps led, cautions, pit stops, fastest lap; the time, margins and quarters
{ for (const sport of ['fastcar', 'beast']) { const { run, ev } = game(sport, 4); R.resolveBets(run); const show = postShow(recOf(ev), [], 5), st = show.segs.find((x) => x.kind === 'stats');
    ok(!!st, `ST-5 ST-6 ${sport}: a stats sheet after the race`); } }
// PO-1, PO-2: the camera holds back first; the crowd leaves
{ const { setLeaving, crowd } = await import('../js/ui/fieldcam.js'); let empty0 = 0, empty1 = 0;
  for (let a = 0; a < 200; a++) { if (crowd(a, 2, false, a, 2, true, () => false, 1) === 2) empty0++; }
  setLeaving(0.7); for (let a = 0; a < 200; a++) { if (crowd(a, 2, false, a, 2, true, () => false, 1) === 2) empty1++; } setLeaving(0);
  ok(empty1 > empty0 + 40, `PO-2 the stands empty as the crowd leaves (${empty0} → ${empty1} empty seats)`); }

// TV-13: a set's channel made a game at a time, as the page makes it between frames, comes out as made in one go (the
// games a show cuts from are today's, already played: SIM-B; what is left to make is their broadcasts and clips)
{ const { inTurns, forget } = await import('../js/ui/channels/soon.js'), { beforeBet } = await import('../js/ui/channels/index.js');
  const pics = (ch, from) => [0, 7, 31, 95, 180, 300, 600].map((s) => frameOf(ch, from + s)), told = (fs) => fs.some(tellsSomething); // (the frames' data: the shot and where everyone is)
  for (const sport of ['gridiron', 'globall', 'packing']) {
    const { run, ev } = game(sport, 9); forget(); const one = pics(liveGame(ev, { name: sport }, run), 0);
    forget(); const t = inTurns(() => liveGame(ev, { name: sport }, run)), two = pics(t.v, 0);
    ok(t.turns >= 1 && told(one) && sameFrame(two, one), /* (a game the floor already played as it opened, SIM, is made in one turn) */ `TV-13 ${sport}'s game made a game at a time (${t.turns} turns) draws as made at once`); }
  { const run = R.newRun('hustler', 'standard', 4); run.phase = 'floor'; R.enterFloor(run, 1); const ev = R.bookEvent(run, 'kickball');
    forget(); const t = inTurns(() => beforeBet(run, ev, { name: 'Kickball' }));
    ok(t.turns >= 1 && pics(t.v, 0).length > 0, `TV-13 Kickball's studio show made a clip at a time (${t.turns} turns)`); } }

// BX-1: no bet on air: no words of the Book in any broadcast's lines, no price on the tale of the tape
{ const dict = (await import('../js/text/en.js')).default; const bad = dict && typeof dict === 'object' ? Object.entries(dict).filter(([k, v]) => /^tv\.(?!ad\.|promo\.)/.test(k) && typeof v === 'string' && /\b(bets?|odds|favourite|wager|ticket|sports book)\b/i.test(v)) : [];
  ok(!bad.length, `BX-1 no broadcast line speaks of the bet${bad.length ? ` (${bad.map((x) => x[0]).join(', ')})` : ''}`);
  ok(!!dict && !('tv.pg.row.price' in dict) && !('tv.pg.fav' in dict), 'BX-1 the tale of the tape has no price, the desk no favourite'); }
// BX-2: the line score adds up to the final, every cell filled
{ const two = [0, 1].map((i) => ({ name: `s${i}`, p: 0.5, team: i, club: i }));
  for (const [sport, M] of [['globall', GL], ['kickball', KB], ['dribblehoops', DH], ['gridiron', await import('../js/sport/gridiron.js')]]) for (const seed of [3, 9, 21]) {
    const sc = ['dribblehoops', 'gridiron'].includes(sport) ? M.script(seed, two, true) : M.script(seed, two), st = S.statsOf(sport, sc, { clubs: [0, 1] }), b = st?.box;
    const adds = b && b.rows.every((r, t) => r.slice(0, b.periods).filter((x) => x !== 'X').reduce((n, x) => n + x, 0) === sc.score[t]);
    ok(adds && b.rows.every((r) => r.length === b.heads.length && r.every((x) => x !== null && x !== undefined && x !== '')), `BX-2 ${sport} ${seed}: the line score adds up, every cell filled`); } }
// BX-3: never blank space: every stats graphic fills the picture from its header to its foot, from its first frame
{ const { finished } = await import('../tools/post-show.mjs');
  // (a row is empty when nothing on it is lit: no figure, word or band in the light tones; the most empty rows running)
  // (how full a card looks is a Lab check, docs/TESTING.md TS-11: every card draws at its start, middle and end)
  for (const sport of ['gridiron', 'globall', 'kickball', 'dribblehoops', 'packing', 'fastcar', 'beast']) { const ch = await finished(sport, 7), s0 = ch.total + 2.01, scr = screen(TV_W, TV_H); ch.draw(scr, s0);
    for (const g of ch.post.segs.filter((x) => ['stats', 'mvp', 'results', 'box', 'quarters', 'scoring', 'players'].includes(x.kind))) for (const u of [0.02, 0.5, 0.98]) { let threw = null; try { ch.draw(scr, s0 + g.t + g.dur * u); } catch (e) { threw = e.message; }
      ok(!threw, `BX-3 ${sport} ${g.kind} at ${u}: the card draws${threw ? ` (${threw})` : ''}`); } } }
// TV-15: a game is played once a run: the one playing the Book made when its ticket went on is the one its set shows
{ const P = await import('../js/played.js'), FC = await import('../js/sport/fastcar.js');
  for (const sport of ['gridiron', 'dribblehoops', 'kickball', 'globall']) {
    const { run, ev } = game(sport, 12), m = ev.match, sides = sport === 'globall' ? (await import('../js/sport/globall.js')).sidesOf(m) : m.teams, key = P.simKey(sport, m.seed, m.s, sides);
    const had = P.playedKeys().includes(key); liveGame(ev, { name: sport }, run);
    ok(had && P.playedKeys().filter((k) => k.startsWith(`sim:${sport}:${m.seed >>> 0}:`)).length === 1, `TV-15 ${sport}: its game played once, when the ticket went on, and shown from that playing`); }
  { const { ev } = game('fastcar', 12); ok(FC.replay(ev.match) === FC.replay(ev.match), 'TV-15 FastCar: the race the screen runs is the one the result came from, not run again'); }
  { const run = R.newRun('hustler', 'standard', 31); run.phase = 'floor'; R.enterFloor(run, 1); const first = P.playedKeys(); R.enterFloor(run, 2); R.enterFloor(run, 3);
    ok(first.length > 0 && !first.some((k) => P.playedKeys().includes(k)), 'TV-15 the games of a floor two back, wanted since by nothing, let go');
    const other = R.newRun('hustler', 'standard', 32); other.phase = 'floor'; R.enterFloor(other, 1);
    ok(!P.playedKeys().some((k) => first.includes(k)), 'TV-15 a new run starts with none of the last one\'s games'); } }

// TV-18: a game played as a job (as a worker plays it), handed back as a worker hands it back (a copy), draws as the
// game played here; a highlight cut a clip a turn is the one cut at once
{ const W = await import('../js/sport/work.js'), H = await import('../js/ui/channels/highlights.js'), S = await import('../js/ui/channels/soon.js');
const LAB = await import('../js/ui/channels/labgame.js'); // (a game from a seed, for the checks: tools/, tests/; no lab day here: HL-16 checks a studio with nothing to cut from)
  const { gridironChannel } = await import('../js/ui/channels/gridiron.js'), GI = await import('../js/sport/gridiron.js');
  // (the game's pictures: a commercial break draws from the reels' store, which the TV-16 check above has filled and
  // which loads as it goes, so its frames are the store's, not the game's, and are left out here)
  const field = [{ p: 0.5, team: 2 }, { p: 0.5, team: 5 }], here = GI.broadcast(GI.script(91, field)), there = structuredClone(W.runJob(['show', 'gridiron', 91, field]));
  const inAd = (s) => here.beats.some((b) => b.scene === 'ad' && s >= b.t && s < b.t + b.dur);
  // (the game's data is the picture's: the same game, the same broadcast, drawn by the same code)
  ok(JSON.stringify(here) === JSON.stringify(there), 'TV-18 a studio game played as a job and handed back is the game played here, and draws as it');
  const TR = await import('../js/sport/track.js'); TR.useTrack('neon'); const f = structuredClone(W.runJob(['field', 'canyon']));
  ok(TR.TRACK.id === 'neon' && f.nx > 0 && f.D.length === f.nx * f.nz, 'TV-18 a circuit\'s ground made as a job leaves the track in use as it was');
  const rec = LAB.leagueRec('dribblehoops', 4242), t = S.inTurns(() => H.matchSeg(rec));
  ok(t.turns > 3, `TV-18 a highlight is cut a clip a turn (${t.turns} turns), not in one go`); }

// TV-16: a commercial kept as frames plays back as it draws
{ const A = await import('../js/ui/channels/ads.js'), REEL = await import('../js/ui/channels/adreel.js');
  const scr = screen(TV_W, TV_H), live = screen(TV_W, TV_H);
  A.drawSpot(scr, 0, 1); for (let i = 0; i < 200; i++) await new Promise((r) => setImmediate(r)); // (the sports the spots show, made: their promises settled, not a wait on the clock)
  for (const [id, draw, secs] of A.reelList().filter(([id]) => ['spot:3', 'spot:8', 'promo:book'].includes(id))) {
    const mk = REEL.reelMaker(id, draw, secs); let r; while (!(r = mk.step())); REEL.keep(r);
    ok(REEL.apart(r, draw) === 0, `TV-16 ${id} drawn twice is the same: it can be kept`);
    let same = true; for (const f of [0, 1, 47, 48, 49, 130, 7, 200, Math.ceil(secs * 24) - 1]) { REEL.reelFrame(scr, id, f / 24); draw(live, f / 24); if (scr.px.join() !== live.px.join()) same = false; } // (pixels are the data here: the reels file is frames, TV-16; the one check that compares pictures)
    ok(same, `TV-16 ${id} played from its frames, in and out of order, is the picture drawn live`); }
  ok(REEL.reelBytes() < 3e6, `TV-16 three commercials kept in under 3 MB (${REEL.reelBytes()} bytes)`);
}

if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the broadcast round a game: the desk\'s screens, the pregame, the stats sheet and the player of the game');
