// Highlights for every sport (docs/HIGHLIGHTS.md): the key moments each game marks, the replay rules, the story, the
// recap, the legacy reel, the post-game show and the legacy montage after a studio show's commercials.
import * as PKR from '../js/content/packers.js';
import * as HL from '../js/sport/highlights.js';
import * as P from '../js/sport/packing.js';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as GI from '../js/sport/gridiron.js';
import * as FC from '../js/sport/fastcar.js';
import * as FB from '../js/sport/fastcar-broadcast.js';
import * as BR from '../js/sport/beastrace.js';
import * as BB from '../js/sport/beastrace-broadcast.js';
import { DRIVERS } from '../js/content/drivers.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { t } from '../js/text.js';
import { memStore, shortGames } from './fixtures.mjs';
shortGames(['gridiron', 'beast']); // (TS-12 Grid Iron's games short, races priced from fewer runs: highlights are made the same way from them; Globall's and FastCar's short games have too little in them to mark)

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const two = (k) => [0, 1].map((i) => ({ name: `${k}${i}`, p: 0.5, team: i, club: i }));
const SHOWS = {
  packing: (s) => { const a = PKR.PACKERS[s % 60], b = PKR.rivalsOf(a)[s % 11]; return P.broadcast(P.script(s, [{ ...a, p: 0.5 }, { ...b, p: 0.5 }])); }, // (real packers: PU-1)
  globall: (s) => G.broadcast(G.script(s, two('c'))),
  kickball: (s) => KB.broadcast(KB.script(s, two('k'))),
  dribblehoops: (s) => DH.broadcast(DH.script(s, two('d'))),
  gridiron: (s) => GI.broadcast(GI.script(s, two('g'))),
  fastcar: (s) => FB.raceShow(FC.script(s, DRIVERS.map((d) => d.aggr))),
  beast: (s) => { const c = BR.card(s); return BB.raceShow(BR.script(s, BR.runnersOf(c), c)); },
};
const SEEDS = { packing: [3, 4, 5, 8, 11, 14, 21], globall: [3, 5, 8, 13], kickball: [3, 5, 8, 13], dribblehoops: [3, 5, 8], gridiron: [3, 5, 8], fastcar: [5], beast: [3, 5, 8] };

// HL-2: each sport's key moments, marked from the game as it was played: each a known kind, the lead-up before the key
// instant before the end, all inside the broadcast; every game has its last word (a decider) and its labels have words
const seen = {}, stories = {};
for (const sp of HL.SPORTS) for (const s of SEEDS[sp]) {
  const show = SHOWS[sp](s), ms = HL.momentsOf(sp, show), total = show.total;
  ok(ms.length > 0, `HL-2 ${sp} ${s}: has moments`);
  for (const m of ms) {
    (seen[sp] ||= new Set()).add(m.kind);
    ok(m.kind in HL.KINDS[sp], `HL-2 ${sp}: ${m.kind} is one of its kinds`);
    ok(m.t0 <= m.tk && m.tk <= m.t1 + 1e-9 && m.t0 >= 0 && m.t1 <= total + 1e-6, `HL-2 ${sp} ${s}: ${m.kind} at ${m.tk} lies in its play and the broadcast`);
    ok(!t(`tv.hl.kind.${sp}.${m.kind}`).startsWith('tv.'), `HL-2 ${sp}: ${m.kind} has a name`);
  }
  ok(ms.some((m) => HL.DECIDERS.has(m.kind) || m.tags.includes('decider')), `HL-2 ${sp} ${s}: a decider`);
  // HL-3: the replay: the play at speed from its lead-up, then the key instant slowed (a strikeout and a celebration not)
  for (const m of ms) { const r = HL.replayOf(m); ok(r.live[0] <= m.tk && r.live[1] > r.live[0], `HL-3 ${sp}: ${m.kind} played from before its moment`);
    if (r.slow && m.rx) { ok(r.slow[0] < m.tk && m.tk < r.slow[1] && r.speed < 1 && r.live[1] <= Math.min(m.rx, m.tk + HL.REACT_MAX) + 1e-9, `KB-45 ${sp}: ${m.kind} played on through the reaction, slowed where it was decided`); }
    else if (r.slow) { const ta = m.ta ?? m.tk - 0.5; ok(r.slow[0] < ta && ta < r.slow[1] && (m.tk - ta > HL.NEAR || m.tk < r.slow[1]) && r.speed < 1 && r.zoom > 1, `HL-3 / HL-13 ${sp}: ${m.kind} close and slow on the action that made it (and its moment, close after)`); ok(HL.RACES.has(sp) || r.live[1] <= m.tk + HL.AFTER + 1e-9 || r.live[1] <= m.t1 + 1e-9, `HL-13 ${sp}: ${m.kind} ends as it lands`); } else ok(m.kind === 'k' || m.kind === 'celebrate', `HL-3 ${sp}: only a strikeout or a celebration unslowed`); }
  // HL-4 / HL-5: the story, and the recap: the decider in it, in order (strikeouts together), inside its time
  const rc = HL.recapOf(sp, show, HL.RECAP_SECS, ms), st = rc.story; (stories[sp] ||= new Set()).add(st.kind);
  ok(['comeback', 'dominant', 'battle'].includes(st.kind), `HL-4 ${sp}: a story`);
  ok(rc.clips.some((m) => m.id === st.decider || HL.DECIDERS.has(m.kind) || m.tags.includes('decider')), `HL-5 ${sp} ${s}: the recap has the decider`);
  const secs = rc.clips.reduce((n, m) => n + HL.replaySecs(m), 0); ok(secs <= HL.RECAP_SECS + 30, `HL-5 ${sp} ${s}: the recap runs ${secs.toFixed(0)}s`);
  const ks = rc.clips.map((m, i) => (m.kind === 'k' ? i : -1)).filter((i) => i >= 0); ok(ks.every((i, n) => n === 0 || i === ks[n - 1] + 1), `HL-5 ${sp} ${s}: strikeouts cut together`);
  const rest = rc.clips.filter((m) => m.kind !== 'k'); ok(rest.every((m, i) => i === 0 || rest[i - 1].tk <= m.tk), `HL-5 ${sp} ${s}: the recap in the order it happened`);
  // HL-10: the match highlights are the game's top plays: only plays whose merit reaches the bar (or a quiet game's
  // best three), MATCH_MAX at most, the decider always, in the order they happened, none overlapping; every play is
  // merited; the slowed ones are the biggest
  const mr = HL.matchReelOf(sp, show, ms), inReel = mr.clips.flatMap((c) => c.ms).filter((m) => m.kind !== 'celebrate');
  ok(ms.every((m) => typeof m.merit === 'number'), `HL-17 ${sp} ${s}: every play has its merit`);
  ok(mr.clips.every((c, i) => i === 0 || mr.clips[i - 1].live[1] <= c.live[0] + 1e-9), `HL-10 ${sp} ${s}: in order, none overlapping`);
  ok(inReel.length <= HL.MATCH_MAX + 1, `HL-10 ${sp} ${s}: ${inReel.length} plays (no more than ${HL.MATCH_MAX})`);
  const quiet = ms.filter((m) => m.kind !== 'celebrate' && m.kind !== 'k' && HL.isHighlight(m)).length < HL.MATCH_MIN;
  ok(quiet || inReel.every((m) => HL.isHighlight(m) || m.tags.includes('decider')), `HL-10 ${sp} ${s}: only highlights (${inReel.filter((m) => !HL.isHighlight(m) && !m.tags.includes('decider')).map((m) => `${m.kind} ${m.merit}`).join(', ') || 'all at the bar'})`);
  const best = ms.filter((m) => m.kind !== 'celebrate' && m.kind !== 'k').sort((a, c) => c.merit - a.merit).slice(0, 3);
  ok(best.every((m) => inReel.includes(m)) || mr.secs > HL.MATCH_SECS * 0.9, `HL-10 ${sp} ${s}: the game's three best plays all in`);
  const dec = ms.find((m) => m.tags.includes('decider') && m.kind !== 'celebrate'); ok(!dec || inReel.includes(dec), `HL-10 ${sp} ${s}: the decider in`);
  ok(mr.secs <= HL.MATCH_SECS + 1e-6 || inReel.length <= 1, `HL-10 ${sp} ${s}: inside its time (${mr.secs.toFixed(0)}s)`);
  ok(mr.clips.filter((c) => c.slow).length <= HL.slowCap(sp) && mr.clips.every((c) => !c.slow || mr.clips.filter((x) => !x.slow && x.m.kind !== 'celebrate' && x.ms.length && HL.replayOf(x.m).slow).every((x) => x.m.merit <= c.m.merit || !HL.isScoring(x.m))), `HL-10 ${sp} ${s}: the biggest plays slowed`);
  // the players: a team game's highlights name who made them
  if (['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(sp)) { const named = inReel.filter((m) => m.pl != null && m.pl >= 0).length; ok(named >= inReel.length - 1, `HL-17 ${sp} ${s}: ${named} of ${inReel.length} highlights carry their player`); }
}
const WANT = { packing: ['takedown', 'slamEscape'], globall: ['goal', 'corner', 'steal', 'celebrate'], kickball: ['dinger', 'score', 'dp', 'k'], dribblehoops: ['dunk', 'three', 'steal', 'break', 'last'], gridiron: ['td', 'winner'], fastcar: ['pass', 'lead', 'flag'], beast: ['pass', 'wire'] };
for (const [sp, ks] of Object.entries(WANT)) for (const k of ks) ok(seen[sp]?.has(k), `HL-2 ${sp}: ${k} is marked in the games played`);
ok(stories.packing.has('comeback') && stories.packing.has('battle'), 'HL-4 Prize Packing tells a comeback and a battle');
ok(stories.beast.has('comeback'), 'HL-4 Beast Racing tells a comeback');
// HL-4: the story by the numbers: from 2 goals down is a comeback; never behind and by 3 is dominant; by 1 a battle
{ const fake = (scores, w) => ({ match: { winner: w, score: scores.at(-1) }, beats: scores.map((score) => ({ score })) });
  ok(HL.storyOf('globall', fake([[0, 0], [0, 2], [3, 2]], 0), []).kind === 'comeback', 'HL-4 a comeback');
  ok(HL.storyOf('globall', fake([[0, 0], [2, 0], [4, 0]], 0), []).kind === 'dominant', 'HL-4 a dominant win');
  ok(HL.storyOf('globall', fake([[0, 0], [0, 1], [1, 1], [2, 1]], 0), []).kind === 'battle', 'HL-4 a battle'); }

// HL-6: the library: a play worth keeping is kept (with what it takes to play its game again), the best and the newest
// per sport (LEGACY_MAX at most), nothing twice; the special ones score higher; each team's top plays and each player's;
// footage from the first library re-scored and let go below the bar; picks go round (the less aired first)
HL.clearLegacy();
{ const m = (kind, w, tags, tk, side = 0) => ({ sport: 'kickball', kind, w, tags, t0: tk - 2, tk, t1: tk + 2, id: `${kind}@${tk}`, side, pl: 3 });
  const who = (x) => ({ team: x.side ? 'Away' : 'Home', player: `P${x.tk % 7}` });
  ok(HL.legacyScore(m('dinger', 5, ['grandslam', 'walkoff'], 1)) > HL.legacyScore(m('dinger', 5, [], 1)), 'HL-6 a walk-off grand slam scores above a plain one');
  ok(HL.meritOf({ ...m('dinger', 5, [], 1), swing: 'lead', late: true }) > HL.meritOf(m('dinger', 5, [], 1)), 'HL-15 a go-ahead home run late is worth more than a plain one');
  ok(!HL.isHighlight({ ...m('k', 1.5, [], 1) }) && HL.isHighlight({ ...m('dinger', 5, [], 1) }), 'HL-15 a strikeout is no highlight, a home run is');
  const n = HL.offerLegacy('kickball', { sport: 'kickball', key: 'g1' }, [m('dinger', 5, ['grandslam'], 10), m('score', 3, [], 20)], null, 1000, who);
  ok(n === 1 && HL.legacyOf('kickball').length === 1 && HL.legacyOf('kickball')[0].rec.key === 'g1', 'HL-6 the grand slam is kept, the plain run is not');
  ok(HL.offerLegacy('kickball', { sport: 'kickball', key: 'g1' }, [m('dinger', 5, ['grandslam'], 10)], null, 1000, who) === 0, 'HL-6 nothing kept twice');
  for (let g = 2; g < 70; g++) HL.offerLegacy('kickball', { sport: 'kickball', key: `g${g}` }, [m('dinger', 5 + (g % 5), ['grandslam'], g, g % 2)], null, 1000 + g, who);
  const kept = HL.legacyOf('kickball'); ok(kept.length === HL.LEGACY_MAX, `HL-6 the classics keep ${HL.LEGACY_BEST} best and ${HL.LEGACY_NEW} newest (${kept.length})`);
  const top = kept.slice().sort((a, c) => c.merit - a.merit); ok(top.slice(0, HL.LEGACY_BEST).every((x) => x.merit >= Math.max(...kept.filter((y) => !top.slice(0, HL.LEGACY_BEST).includes(y)).map((y) => y.merit), 0) - 1e-9) && kept.some((x) => x.rec.key === 'g69'), 'HL-6 the best, and the newest');
  const home = HL.teamTop('kickball', 'Home'); ok(home.length === 35 && home.every((x, i) => i === 0 || home[i - 1].merit >= x.merit), `HL-6 a team's top plays, best first (${home.length})`);
  for (let g = 70; g < 140; g++) HL.offerLegacy('kickball', { sport: 'kickball', key: `g${g}` }, [m('dinger', 5 + (g % 5), ['grandslam'], g, 0)], null, 1000 + g, who);
  ok(HL.teamTop('kickball', 'Home').length === HL.TEAM_TOP, `HL-6 a team keeps its best ${HL.TEAM_TOP}`);
  ok(HL.playerTop('kickball', 'Home', 'P3').length === HL.PLAYER_TOP, `HL-6 a player keeps their best ${HL.PLAYER_TOP}`);
  const a1 = HL.pickPlays('kickball', 3).map((x) => x.id), a2 = HL.pickPlays('kickball', 3).map((x) => x.id), a3 = HL.pickPlays('kickball', 3).map((x) => x.id);
  ok(new Set([...a1, ...a2, ...a3]).size >= HL.LEGACY_MAX - 1, `HL-6 the classics go round (${new Set([...a1, ...a2, ...a3]).size} different in three picks)`);
  ok(HL.pickPlays('kickball', 2, { teams: ['Away'], mark: false }).every((x) => x.team === 'Away'), 'HL-6 a team\'s plays picked from its own top plays');
  const r1 = HL.pickPlays('kickball', 4, { mode: 'random', seed: 7, mark: false, games: 4 }).map((x) => x.id), r2 = HL.pickPlays('kickball', 4, { mode: 'random', seed: 7, mark: false, games: 4 }).map((x) => x.id);
  ok(r1.join() === r2.join() && r1.length === 4, 'HL-6 a draw at random is the same draw for the same seed'); }
HL.clearLegacy();
{ // the first library: re-scored, the ones under the bar let go
  const mem = new Map(); const was = globalThis.localStorage; globalThis.localStorage = memStore(mem);
  mem.set(HL.OLD_KEY, JSON.stringify({ globall: [{ id: 'o:1', rec: { key: 'o' }, at: 1, m: { kind: 'goal', w: 5, tags: [], tk: 3 } }, { id: 'o:2', rec: { key: 'o' }, at: 1, m: { kind: 'steal', w: 1, tags: [], tk: 5 } }, { id: 'o:3', rec: { key: 'o' }, at: 1 }] }));
  const l = HL.legacyOf('globall'); ok(l.length === 1 && l[0].id === 'o:1' && !mem.has(HL.OLD_KEY), `HL-6 the old reel cycled: ${l.length} kept of 3 (a goal; the steal and the unscored let go)`);
  globalThis.localStorage = was; }
HL.clearLegacy();

// HL-8: the post-game show: once the game is over, commercials, the open, the desk (the result, the story), the game's
// replays, then round and round the day's results and highlights, the legacy reel and the montage; every part draws
const { liveGame, recOf, POST_AFTER, beforeBet } = await import('../js/ui/channels/index.js');
const { withHighlights, legacyMontage, matchSeg } = await import('../js/ui/channels/highlights.js');
const LAB = await import('../js/ui/channels/labgame.js'); LAB.labDay(undefined, 2); // (a game from a seed, for the checks: tools/, tests/; two of each sport's for the studio shows, TS-12)
const { evOf } = await import('../tools/post-show.mjs');
const day = [evOf('kickball', 8, 20), evOf('packing', 14, 21), evOf('beast', 5, 22)];
for (const sp of HL.SPORTS) {
  const ev = evOf(sp, sp === 'fastcar' ? 5 : 8, 1), run = { fs: { book: { events: [ev, ...day.filter((d) => d.sport !== sp)] } } };
  const rec = recOf(ev); ok(rec && rec.sport === sp && rec.key.startsWith(sp), `HL-8 ${sp}: a game is kept to be played again`);
  const ch = liveGame(ev, { name: sp }, run), scr = screen(TV_W, TV_H);
  ch.draw(scr, ch.total - 1); ok(!ch.post, `HL-8 ${sp}: no show while the game is on`);
  let threw = null; try { ch.draw(scr, ch.total + POST_AFTER + 0.5); } catch (e) { threw = e; }
  const post = ch.post; ok(!threw && post, `HL-8 ${sp}: the post-game show comes on after the game (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`);
  if (!post) continue;
  const kinds = post.segs.map((g) => g.kind).join(' ');
  ok(/^ad open desk desk desk stats mvp (box (scoring ){0,3}(quarters flow )?(players ){1,2})?(title (classic )+)?title (clip |desk )+final desk ad (bumper )?desk results/.test(kinds), `HL-8 PO-6 ${sp}: the running order, the box score after the player of the game (${kinds})`);
  ok(post.segs.slice(0, post.segs.findIndex((x) => x.kind === 'results')).filter((g) => g.kind === 'clip').length >= 2, `HL-8 ${sp}: the game's replays before the day's`);
  ok(post.rows.length === run.fs.book.events.length, `HL-8 ${sp}: the day's results, every finished game`);
  if (sp === 'globall' || sp === 'packing' || sp === 'beast') { const one = new Set(); for (const g of post.segs) { if (one.has(g.kind) && g.t > 600) continue; one.add(g.kind); for (const k of [0.1, 0.6, 0.95]) { try { ch.draw(scr, ch.total + POST_AFTER + g.t + g.dur * k); } catch (e) { threw = e; } } } } // (TS-12 crash-only, the show's every part on a team game, a bout and a race: the show is one show for all; each sport's cards draw in bookshow's BX-3)
  ok(!threw, `HL-8 ${sp}: every part of the show draws (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`);
  ok(post.length > 60 && post.total === Infinity, `HL-8 ${sp}: round and round`);
}
// HL-7 / HL-11: before the bet, every sport's show (its studio, FastCar's qualifying, Beast Racing's paddock) comes back
// from its commercials on the legacy montage (with something kept) and a game's match highlights, cycling through
// the games, then the show again where it left off; with nothing kept, no montage
ok(HL.SPORTS.some((sp) => HL.legacyOf(sp).length), 'HL-6 the games shown went to the legacy reel');
{ const mont = legacyMontage('packing'); ok(mont && mont.shots.length >= 1, 'HL-7 a montage from the legacy reel');
  const scr = screen(TV_W, TV_H); let threw = null; try { for (const k of [0, 0.25, 0.5, 0.75, 0.99]) mont.draw(scr, mont.dur * k, mont.dur * k); } /* (crash-only: a few moments) */ catch (e) { threw = e; } ok(!threw, `HL-7 the montage draws (${threw?.message})`);
  const drawn = []; const fakeShow = { total: Infinity, segs: [{ kind: 'hl', t: 0, dur: 5 }, { kind: 'ad', t: 5, dur: 4 }, { kind: 'talk', t: 9, dur: 3 }], draw(scr, sec) { drawn.push(sec); } };
  const games = [evOf('kickball', 8, 30), evOf('packing', 14, 31)].map(recOf);
  const w = withHighlights(fakeShow, 'packing', games), plan = w.plan(400).map(([k]) => k).join(' ');
  ok(/^show bumper match show bumper match show/.test(plan), `HL-11 back from the commercials on the montage, then a game's highlights (${plan})`);
  const m1 = w.plan(400).filter(([k]) => k === 'match').map(([, x]) => x);
  ok(w.advance(m1[0] + 1).pieces[w.advance(m1[0] + 1).i].rec.key !== w.advance(m1[1] + 1).pieces[w.advance(m1[1] + 1).i].rec.key, 'HL-11 the games cycle');
  const at = w.plan(400).find(([k], i, all) => k === 'show' && i > 0)[1]; drawn.length = 0; w.draw(scr, at + 0.5); ok(drawn[0] >= 9 && drawn[0] < 10.01, `HL-11 the show picks up where it left off, after the break (${drawn[0]})`);
  HL.clearLegacy(); ok(!/bumper/.test(withHighlights(fakeShow, 'packing', games).plan(200).map(([k]) => k).join(' ')), 'HL-7 nothing kept, no montage');
  // a game's match highlights: its title, every play in order, the final
  const seg = matchSeg(games[0]); ok(seg.segs[0].kind === 'title' && seg.segs.at(-1).kind === 'final' && seg.segs.slice(1, -1).every((g) => g.kind === 'clip'), 'HL-10 the match highlights: title, plays, final');
  threw = null; try { for (const g of seg.segs) seg.draw(scr, g.t + g.dur * 0.7, 0); } catch (e) { threw = e; } ok(!threw, `HL-10 every play draws (${threw?.message})`); }
// HL-11: the Book's own pre-bet shows, every sport: the match highlights come round
{ const R = await import('../js/run.js'), run = R.newRun('hustler', 'standard', 7); run.phase = 'floor'; R.enterFloor(run, 3); // (one floor's Book: each sport's game on it)
  for (const sp of HL.SPORTS) { const ev = R.bookEvent(run, sp);
    const ch = beforeBet(run, ev, { name: sp }), plan = ch.plan ? ch.plan(sp === 'fastcar' ? 1500 : 500) : [];
    ok(plan.some(([k]) => k === 'match'), `HL-11 ${sp}: the match highlights cycle before the bet (${plan.map(([k, x]) => k + '@' + x).join(' ')})`);
    let threw = null; const scr = screen(TV_W, TV_H); const m = plan.find(([k]) => k === 'match'); try { if (m) for (const x of [0, 12, 27]) ch.draw(scr, m[1] + x); } catch (e) { threw = e; } ok(!threw, `HL-11 ${sp}: they draw (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`); } }

// HL-12 / HL-13: replays about their play: a clip at speed has the ball or a key actor in it within HOLD of its start and
// of its end; close up and slowed, the ball (where the picture has one) stays in the window, and the key actors with it
{ const HC = await import('../js/ui/channels/highlights.js');
  for (const sp of HL.SPORTS) {
    const rec = LAB.leagueRec(sp, 11), g = HC.readGame(rec, (ms) => ms), slowed = g.moments.filter((m) => HL.replayOf(m).slow && m.kind !== 'celebrate').slice(0, 4);
    let ends = 0, held = 0, frames = 0, inWin = 0;
    for (const m of slowed) {
      const r = HL.replayOf(m), ch = g.chan([{ t0: r.live[0] - 0.5, t1: r.live[1] + 0.5 }, { t0: r.slow[0] - 0.5, t1: r.slow[1] + 0.5 }], { replay: true, cams: false }), L = HC.trimLive(ch, [m], r.live);
      const near = (a, b) => { for (let x = a; x <= b + 1e-9; x += 0.1) if (HC.focusOf(ch, x, m).any) return true; return false; };
      ends++; if (near(L[0], L[0] + HC.HOLD) && near(L[1] - HC.HOLD, L[1])) held++;
      const f = HC.framer(ch, m, r), ww = TV_W / f.zoom, wh = TV_H / f.zoom;
      for (let x = r.slow[0]; x <= r.slow[1]; x += 0.15) { const fo = HC.focusOf(ch, x, m), [cx, cy] = f.at(x), pts = [...(fo.ball ? [fo.ball] : []), ...fo.key]; if (!pts.length) continue; frames++; if (pts.every((p) => p.x >= cx - 2 && p.x <= cx + ww + 2 && p.y >= cy - 10 && p.y <= cy + wh + 4)) inWin++; }
    }
    ok(held >= ends - 1, `HL-13 ${sp}: clips open and close on the play (${held} of ${ends})`);
    ok(frames > 0 && inWin / frames >= 0.75, `HL-12 ${sp}: close up, the ball and the key actors stay in the window (${inWin} of ${frames} frames)`);
  } }

// BC-22: cutaways while the game stops: only in a stop (the ball fetched, the sides to their places), never over the
// sport's own replays or cards, back before play starts; an instant replay is of a big play just made; fans in and out of the breaks
{ const HC = await import('../js/ui/channels/highlights.js');
  for (const sp of ['packing', 'globall', 'kickball', 'dribblehoops']) {
    const rec = LAB.leagueRec(sp, 13), g = HC.readGame(rec, () => []), cs = HC.cutawaysOf(sp, g.show), B = g.show.beats;
    const inStop = (w) => w.ads || B.filter((b) => b.t < w.b && b.t + b.dur > w.a).every((b) => HC.STOP_KINDS[sp].includes(b.kind));
    ok(cs.length > 0 && cs.every(inStop), `BC-22 ${sp}: cutaways only while play stops (${cs.filter((w) => !inStop(w)).map((w) => w.a.toFixed(1)).join(' ')})`);
    ok(cs.every((w) => w.kind !== 'replay' || (HL.isScoring(w.m) && w.m.tk <= w.a)), `BC-22 ${sp}: an instant replay is of a big play just made`);
    ok(B.filter((b) => b.scene === 'ad').every((b) => cs.some((w) => w.ads === 'out' && Math.abs(w.a - (b.t + b.dur)) < 1e-6)), `BC-22 ${sp}: fans coming back from each break`);
    ok(cs.every((w, k) => !k || w.a >= cs[k - 1].b), `BC-22 ${sp}: one cutaway at a time`);
    const ch = HC.withCutaways({ draw: () => {}, show: g.show, total: g.show.total }, sp, HC.namesOf(rec)), scr = screen(TV_W, TV_H); let threw = null;
    try { for (const w of cs.slice(0, 6)) ch.draw(scr, (w.a + w.b) / 2); } catch (e) { threw = e; } ok(!threw, `BC-22 ${sp}: the cutaways draw (${threw?.message})`);
  } }

// AN (heads): a player is always their own animal: every player drawn on Kickball's field is drawn as who they are (a
// runner on base, the kicker on deck, the sides changing over, the celebration), never as someone else of their side
{ const HC = await import('../js/ui/channels/highlights.js'), { kickballChannel } = await import('../js/ui/channels/kickball.js');
  const rec = LAB.leagueRec('kickball', 21), g = HC.readGame(rec, () => []), ch = kickballChannel(g.show, rec.who), s = screen(TV_W, TV_H); let anon = 0, n = 0;
  const one = new Set(), at = []; for (const b of g.show.beats) { const k = `${b.kind}:${b.scene}`; if (one.has(k) || !(b.dur > 0)) continue; one.add(k); at.push(b.t + 0.05, b.t + b.dur / 2); } // (TS-12 every kind of beat, at its start and middle)
  for (const x of at) { s.notes = []; ch.draw(s, x); for (const a of s.notes) if (a.kind === 'actor') { n++; if (!(a.id >= 0 || a.id === -2)) anon++; } }
  ok(n > 0 && anon === 0, `heads: every Kickball player drawn as themselves (${anon} of ${n} drawn as someone else)`); }

// MV-8 … MV-10: players' cards: in the game's stops long enough to read, a milestone passed or the player of the half;
// their own animal and number on the card
{ const HC = await import('../js/ui/channels/highlights.js'), FM = await import('../js/sport/form.js'); let cards = 0, halves = 0;
  for (const sp of ['globall', 'kickball', 'dribblehoops']) for (const seed of [9, 31]) {
    const rec = LAB.leagueRec(sp, seed), g = HC.readGame(rec, () => []), cs = HC.cutawaysOf(sp, g.show, undefined, rec).filter((w) => w.kind === 'player');
    cards += cs.length; halves += cs.filter((w) => w.card.head === t('tv.mv.half')).length;
    ok(cs.length <= HC.CARDS_MAX + 1 && cs.every((w) => w.b - w.a >= HC.CARD_MIN - 1e-9 && w.card.line.length), `MV-10 ${sp} ${seed}: cards in stops long enough to read (${cs.map((w) => w.card.head).join(', ')})`);
    for (const w of cs) { const pl = FM.squadOf(sp, sp === 'globall' ? rec.who.clubs[w.card.side] : rec.who.teams[w.card.side]).find((x) => x.name === w.card.name); ok(pl && pl.animal === w.card.animal && pl.num === w.card.num, `MV-8 ${sp}: ${w.card.name} on the card as themselves`); }
  }
  ok(cards >= 6 && halves >= 3, `MV-10 cards come up (${cards}, of them ${halves} the player of the half)`); }

// HL-14: classics: a close-up never has a broadcast's interface in it (every sport draws its game clean: no words at
// all through its plays), a classic is the action close up at speed and then slowed, marked CLASSIC; a replay's
// close-up marked REPLAY
{ const HC = await import('../js/ui/channels/highlights.js');
  for (const sp of HL.SPORTS) {
    const rec = LAB.leagueRec(sp, 17), g = HC.readGame(rec, (ms) => ms.filter((m) => m.kind !== 'celebrate').slice(0, 3)), clean = screen(TV_W, TV_H); clean.clean = true; let words = [];
    HL.offerLegacy(sp, rec, g.moments, g.recap.story); // (for the reel of them all, below)
    const text = clean.text; clean.text = (str, ...a) => { if (String(str).trim()) words.push(String(str)); return text(str, ...a); };
    for (const m of g.clips) for (const d of [-1, -0.3, 0, 0.3]) g.ch.draw(clean, m.tk + d);
    ok(words.filter((w) => !/^\d{1,2}$/.test(w)).length === 0, `HL-14 ${sp}: its plays drawn clean, no interface (${[...new Set(words)].slice(0, 4).join(' | ')})`);
    const m = g.clips[0], seg = HC.classicSeg(g.ch, m, HC.labelOf(m, g.names)), seen = [], out = screen(TV_W, TV_H), t2 = out.text; out.text = (str, ...a) => { seen.push(String(str)); return t2(str, ...a); };
    seg.draw(out, 0.2, 0.2); const atSpeed = seen.slice(); seen.length = 0; seg.draw(out, seg.dur - 0.1, 1);
    const has = (L, w) => L.some((x) => x.includes(w)), SM = t('tv.hl.slowmo').toUpperCase(), CL = t('tv.status.classic').toUpperCase();
    ok(atSpeed.includes(CL) && !has(atSpeed, SM) && has(seen, SM) && seen.includes(CL), `HL-14 ${sp}: a classic: close up at speed, then slowed, marked Classic`);
    seen.length = 0; { const cs = HC.clipSeg(g.ch, m, 'X'); cs.draw(out, cs.dur - 0.05, 1); } /* (inside the clip: its slowed close-up's last moment) */ ok(!HL.replayOf(m).slow || seen.includes(t('tv.status.replay').toUpperCase()) || seen.includes(SM), `HL-14 ${sp}: a replay's close-up is marked Replay (slowed: Slow mo)`);
  }
  const all = HC.classicsOf(null, 8, 6); ok(all.length > 1 && new Set(all.map((x) => x.e.m.sport)).size > 1 && HC.classicsReel(null, 6).every((c) => c.kind === 'classic'), `HL-14 a reel of the classics of all Paradise Sports (${all.map((x) => x.e.m.sport)})`); }

// HL-17 one overlay: a highlight never paints over the game or its interface; it asks the game's own interface for what
// this use of the play needs (the caption where the booth's words go, the tag, whose show), at speed and slowed
{ const HC = await import('../js/ui/channels/highlights.js'), { specOf, withChrome } = await import('../js/ui/channels/chrome.js');
  for (const sp of ['globall', 'kickball', 'dribblehoops', 'gridiron']) {
    const rec = LAB.leagueRec(sp, 17), g = HC.readGame(rec, (ms) => ms.filter((m) => m.kind !== 'celebrate').slice(0, 3)), m = g.clips[0], label = HC.labelOf(m, g.names);
    let inside = 0, outside = 0, words = []; const out = screen(TV_W, TV_H), r0 = out.rect, t0 = out.text;
    out.rect = (...a) => { if (inside) inside++; else outside++; return r0.apply(out, a); }; out.text = (str, ...a) => { if (inside) words.push(String(str)); else outside++; return t0.call(out, str, ...a); };
    const ch = { ...g.ch, draw: (...a) => { inside++; try { return g.ch.draw(...a); } finally { inside--; } }, chrome: (...a) => { inside++; try { return g.ch.chrome(...a); } finally { inside--; } } };
    for (const seg of [HC.clipSeg(ch, m, label, sp.toUpperCase()), HC.classicSeg(ch, m, label)]) for (const u of [0.3, seg.dur - 0.2]) seg.draw(out, u, u);
    const W2 = words.join(' '), cap = label.toUpperCase().split(' ')[0];
    ok(outside === 0 && W2.includes(cap) && W2.includes(sp.toUpperCase()), `HL-17 ${sp}: the highlights draw nothing over the game; its own interface carries the caption and whose show (${outside} drawn over)`);
  } }

// PO-6 … PO-9 the box score, from the game as played: the score by period adds up to the final score; every score is
// in the scoring summary, in order, its last the final score, its scorer named (but a bout's); DribbleHoops' quarters
// add up and its flow ends on the final margin; each side has players' lines
{ const { boxOf } = await import('../js/sport/boxscore.js'), HC = await import('../js/ui/channels/highlights.js');
  for (const sp of ['globall', 'kickball', 'dribblehoops', 'gridiron', 'packing']) {
    const rec = LAB.leagueRec(sp, 21), g = HC.readGame(rec, () => []), b = boxOf(sp, g.show, { ...(rec.who || {}), names: g.names });
    ok(!!b, `PO-6 ${sp}: a box score`); if (!b) continue;
    const sums = b.line.map((r) => r.reduce((a, v) => a + (typeof v === 'number' ? v : 0), 0));
    ok(sums[0] === b.total[0] && sums[1] === b.total[1], `PO-6 ${sp}: the score by period adds up to the final (${sums} against ${b.total})`);
    if (b.byQuarter) ok(b.byQuarter.at(-1).score.join() === b.total.join() && b.flow.at(-1).d === b.total[1] - b.total[0] && b.byQuarter.every((q) => q.sides.every((p) => p && p.name && p.pts > 0)), `PO-7 ${sp}: each quarter's leading scorers and the flow to the final margin`);
    else { const last = b.scoring.at(-1)?.score; ok(b.scoring.length > 0 && (!last || last.join() === b.total.join() || sp === 'globall' && b.scoring.length === b.total[0] + b.total[1]) && (sp === 'packing' || b.scoring.every((x) => x.name)) && b.scoring.every((x, i, a) => !i || x.score[0] + x.score[1] >= a[i - 1].score[0] + a[i - 1].score[1]), `PO-7 ${sp}: every score in order with its scorer (${b.scoring.length})`); }
    ok(b.players.every((p) => p.length > 0), `PO-9 ${sp}: each side's players' lines`); }
  const blank = boxOf('globall', { match: { ev: [], score: [0, 0] } }, { clubs: [0, 1] });
  ok(blank && blank.scoring.length === 0 && blank.line.every((r) => r.every((v) => v === 0)), 'PO-6 a goalless game: an empty summary, noughts by half'); }
// PG-8 … PG-10 the pregame's numbers, from the league: each side's numbers a game with a rank of the twelve; its
// superlatives in its top three (or last); the key matchups, each position's best on each side ranked among its regulars
{ const HC = await import('../js/ui/channels/highlights.js'), { previewOf } = await import('../js/sport/preview.js'), { superLines } = await import('../js/ui/channels/boxcards.js'), FM = await import('../js/sport/form.js');
  for (const sp of ['globall', 'kickball', 'dribblehoops', 'gridiron']) {
    const pv = previewOf(sp, [0, 5]), names = [0, 5].map((i) => FM.teamOf(sp, i).name);
    ok(pv.stats.length >= 5 && pv.stats.every((x) => x.rank.every((r) => r >= 1 && r <= 12)) && pv.stats.every((x) => x.rank[0] !== x.rank[1] || x.per[0] === x.per[1]), `PG-8 ${sp}: each side's numbers a game, ranked in the league`);
    ok(pv.supers.every((x) => x.rank <= 3 || x.worst) && superLines(pv, names).every((l) => names.some((n) => l.includes(n)) && !/\{/.test(l)), `PG-8 ${sp}: the superlatives, said with the side's name`);
    ok(pv.matchups.length >= 2 && pv.matchups.every((m) => m.sides.every((p) => p.name && p.rank >= 1 && p.rank <= p.of && p.stats.length && p.animal)), `PG-9 ${sp}: the key matchups by position (${pv.matchups.map((m) => m.pos).join(' ')})${pv.matchups.flatMap((m) => m.sides.filter((p) => !(p.name && p.rank >= 1 && p.rank <= p.of && p.stats.length && p.animal)).map((p) => ` ${m.pos} ${p.name}: rank ${p.rank} of ${p.of}, ${p.stats.length} stats, ${p.animal || 'no animal'}`)).join(';')}`);
    const pre = HC.pregameShow({ sport: sp, names, lines: ['x'], rows: [['r', '1', '2']], keys: [], preview: pv, who: sp === 'globall' ? { clubs: [0, 5] } : { teams: [0, 5] }, seed: 1 }), kinds = pre.segs.map((x) => x.kind);
    ok(kinds.includes('teamstats') && kinds.filter((k) => k === 'matchup').length === Math.min(3, pv.matchups.length), `PG-8 PG-9 ${sp}: the pregame shows the numbers and the matchups (${kinds.join(' ')})`);
    const scr = screen(TV_W, TV_H); let threw = null; try { for (const g of pre.segs) if (g.kind === 'teamstats' || g.kind === 'matchup') g.draw(scr, g.dur / 2, 1); } catch (e) { threw = e.message; } ok(!threw, `PG-8 ${sp}: the cards draw (${threw})`); } }

// HL-16 the studio show's highlights from around the league are the league's own top plays, named, once the library
// has some; until then the show's own matches
{ const HC = await import('../js/ui/channels/highlights.js'), { dribblehoopsStudio } = await import('../js/ui/channels/dribblehoops.js'); HL.clearLegacy();
  const before = dribblehoopsStudio(5).segs.filter((x) => x.kind === 'hl'); ok(before.length > 0 && before.every((x) => !x.label), 'HL-16 an empty library: the studio show makes up its matches');
  const rec = LAB.leagueRec('dribblehoops', 21), g = HC.readGame(rec, (ms) => ms); HL.offerLegacy('dribblehoops', rec, g.moments, g.recap.story, 1000, (m) => HC.playerOfPlay(rec, m));
  const segs = dribblehoopsStudio(5).segs, lib = segs.filter((x) => x.kind === 'hl' && x.label);
  ok(lib.length >= 2 && lib.every((x) => /: /.test(x.label)), `HL-16 the studio show leads with the league's top plays, each named (${lib.length}: ${lib.slice(0, 2).map((x) => x.label).join(' | ')})`);
  const scr = screen(TV_W, TV_H); let threw = null; try { const st = dribblehoopsStudio(5), x = st.segs.find((y) => y.label); st.draw(scr, x.t + x.dur / 2); } catch (e) { threw = e.message; } ok(!threw, `HL-16 a library clip draws in the studio (${threw})`);
  HL.clearLegacy(); }

if (fails.length) { console.log('FAIL ' + fails.slice(0, 40).join('\nFAIL ')); process.exit(1); }
console.log('ok, highlights: key moments in every sport, the replays, the story, the recap, the match highlights, the legacy reel, the post-game show and the shows before the bet');
