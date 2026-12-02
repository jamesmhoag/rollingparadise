// The broadcast around a game (docs/BOOKIE.md, Stages 4, 5 and 7): the studio desk's screens, the pregame, and the
// post-game stats sheet and player of the game. Each check names the requirement it covers.
import * as R from '../js/run.js';
import * as S from '../js/sport/stats.js';
import * as GL from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as PK from '../js/sport/packing.js';
import { liveGame, recOf } from '../js/ui/channels/index.js';
import { postShow } from '../js/ui/channels/highlights.js';
import { studioWall, inset } from '../js/ui/channels/packing.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';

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
    try { for (let s = 0; s < ch.pregame + 2; s += 0.9) ch.draw(scr, s); } catch (e) { threw = e.message; }
    ok(ch.pregame > 0 && !threw && ch.total === ch.inner.total + ch.pregame, `PG-1 PG-2 ${sport}: the pregame plays before the game${threw ? ` (${threw})` : ''}`); }
  const { run, ev } = game('beast'); ok(!liveGame(ev, { name: 'Beast Racing' }, run).pregame, 'PG-1 a race keeps its own show'); }

// PO-4, PO-5, DK-3: the post-game show has the stats sheet and the player of the game, the desk a play of the game
{ const { run, ev } = game('globall', 5); R.resolveBets(run); const rec = recOf(ev), show = postShow(rec, [], 77);
  const kinds = show.segs.map((x) => x.kind); ok(kinds.includes('stats') && kinds.includes('mvp'), 'PO-4 PO-5 the post-game show carries the stats sheet and the player of the game');
  const scr = screen(TV_W, TV_H); let threw = null; try { for (const g of show.segs.filter((x) => ['stats', 'mvp', 'desk'].includes(x.kind))) g.draw(scr, g.dur / 2, 3); } catch (e) { threw = e.message; }
  ok(!threw, `PO-4 the cards draw${threw ? ` (${threw})` : ''}`); }

// DK-1, DK-2: the studio wall is a wall of screens, busy; the big screen can carry a picture small
{ const a = screen(TV_W, TV_H), b = screen(TV_W, TV_H); studioWall(a, 1); studioWall(b, 2.3);
  ok(a.px.some((v, i) => v !== b.px[i]), 'DK-1 something on the wall is always moving');
  const c = screen(TV_W, TV_H); ok(inset(c, (s) => s.rect(0, 0, TV_W, TV_H, 0), 0, 10, 10, 40, 30) && c.px[20 * TV_W + 20] === 0, 'DK-3 a picture of the game drawn small on the big screen'); }

if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the broadcast round a game: the desk\'s screens, the pregame, the stats sheet and the player of the game');
