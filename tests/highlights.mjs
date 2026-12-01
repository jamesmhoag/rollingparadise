// Highlights for every sport (docs/HIGHLIGHTS.md): the key moments each game marks, the replay rules, the story, the
// recap, the legacy reel, the post-game show and the legacy montage after a studio show's commercials.
import * as HL from '../js/sport/highlights.js';
import * as P from '../js/sport/packing.js';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as FC from '../js/sport/fastcar.js';
import * as FB from '../js/sport/fastcar-broadcast.js';
import * as BR from '../js/sport/beastrace.js';
import * as BB from '../js/sport/beastrace-broadcast.js';
import { DRIVERS } from '../js/content/drivers.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { t } from '../js/text.js';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const two = (k) => [0, 1].map((i) => ({ name: `${k}${i}`, p: 0.5, team: i, club: i }));
const SHOWS = {
  packing: (s) => P.broadcast(P.script(s, [{ p: 0.5 }, { p: 0.5 }])),
  globall: (s) => G.broadcast(G.script(s, two('c'))),
  kickball: (s) => KB.broadcast(KB.script(s, two('k'))),
  dribblehoops: (s) => DH.broadcast(DH.script(s, two('d'))),
  fastcar: (s) => FB.raceShow(FC.script(s, DRIVERS.map((d) => d.aggr))),
  beast: (s) => { const c = BR.card(s); return BB.raceShow(BR.script(s, BR.runnersOf(c), c)); },
};
const SEEDS = { packing: [3, 5, 8, 11, 14, 21], globall: [3, 5, 8, 13], kickball: [3, 5, 8, 13], dribblehoops: [3, 5, 8], fastcar: [5], beast: [3, 5, 8] };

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
    if (r.slow) ok(r.slow[0] < m.tk && m.tk < r.slow[1] && r.speed < 1 && r.zoom > 1, `HL-3 ${sp}: ${m.kind} close and slow round its moment`); else ok(m.kind === 'k' || m.kind === 'celebrate', `HL-3 ${sp}: only a strikeout or a celebration unslowed`); }
  // HL-4 / HL-5: the story, and the recap: the decider in it, in order (strikeouts together), inside its time
  const rc = HL.recapOf(sp, show, HL.RECAP_SECS, ms), st = rc.story; (stories[sp] ||= new Set()).add(st.kind);
  ok(['comeback', 'dominant', 'battle'].includes(st.kind), `HL-4 ${sp}: a story`);
  ok(rc.clips.some((m) => m.id === st.decider || HL.DECIDERS.has(m.kind) || m.tags.includes('decider')), `HL-5 ${sp} ${s}: the recap has the decider`);
  const secs = rc.clips.reduce((n, m) => n + HL.replaySecs(m), 0); ok(secs <= HL.RECAP_SECS + 30, `HL-5 ${sp} ${s}: the recap runs ${secs.toFixed(0)}s`);
  const ks = rc.clips.map((m, i) => (m.kind === 'k' ? i : -1)).filter((i) => i >= 0); ok(ks.every((i, n) => n === 0 || i === ks[n - 1] + 1), `HL-5 ${sp} ${s}: strikeouts cut together`);
  const rest = rc.clips.filter((m) => m.kind !== 'k'); ok(rest.every((m, i) => i === 0 || rest[i - 1].tk <= m.tk), `HL-5 ${sp} ${s}: the recap in the order it happened`);
}
const WANT = { packing: ['takedown', 'slamEscape'], globall: ['goal', 'corner', 'steal', 'celebrate'], kickball: ['dinger', 'score', 'dp', 'k'], dribblehoops: ['dunk', 'three', 'steal', 'break', 'last'], fastcar: ['pass', 'lead', 'flag'], beast: ['pass', 'wire'] };
for (const [sp, ks] of Object.entries(WANT)) for (const k of ks) ok(seen[sp]?.has(k), `HL-2 ${sp}: ${k} is marked in the games played`);
ok(stories.packing.has('comeback') && stories.packing.has('battle'), 'HL-4 Prize Packing tells a comeback and a battle');
ok(stories.beast.has('comeback'), 'HL-4 Beast Racing tells a comeback');
// HL-4: the story by the numbers: from 2 goals down is a comeback; never behind and by 3 is dominant; by 1 a battle
{ const fake = (scores, w) => ({ match: { winner: w, score: scores.at(-1) }, beats: scores.map((score) => ({ score })) });
  ok(HL.storyOf('globall', fake([[0, 0], [0, 2], [3, 2]], 0), []).kind === 'comeback', 'HL-4 a comeback');
  ok(HL.storyOf('globall', fake([[0, 0], [2, 0], [4, 0]], 0), []).kind === 'dominant', 'HL-4 a dominant win');
  ok(HL.storyOf('globall', fake([[0, 0], [0, 1], [1, 1], [2, 1]], 0), []).kind === 'battle', 'HL-4 a battle'); }

// HL-6: the legacy reel: a moment worth keeping is kept (with what it takes to play its game again), the best and the
// newest per sport, nothing twice; the special ones score higher
HL.clearLegacy();
{ const m = (kind, w, tags, tk) => ({ sport: 'kickball', kind, w, tags, t0: tk - 2, tk, t1: tk + 2, id: `${kind}@${tk}`, side: 0 });
  ok(HL.legacyScore(m('dinger', 5, ['grandslam', 'walkoff'], 1)) > HL.legacyScore(m('dinger', 5, [], 1)), 'HL-6 a walk-off grand slam scores above a plain one');
  const n = HL.offerLegacy('kickball', { sport: 'kickball', key: 'g1' }, [m('dinger', 5, ['grandslam'], 10), m('score', 3, [], 20)]);
  ok(n === 1 && HL.legacyOf('kickball').length === 1 && HL.legacyOf('kickball')[0].rec.key === 'g1', 'HL-6 the grand slam is kept, the plain run is not');
  ok(HL.offerLegacy('kickball', { sport: 'kickball', key: 'g1' }, [m('dinger', 5, ['grandslam'], 10)]) === 0, 'HL-6 nothing kept twice');
  for (let g = 2; g < 30; g++) HL.offerLegacy('kickball', { sport: 'kickball', key: `g${g}` }, [m('dinger', 5 + (g % 5), ['grandslam'], g)], null, 1000 + g);
  const kept = HL.legacyOf('kickball'); ok(kept.length === HL.LEGACY_BEST + HL.LEGACY_NEW, `HL-6 the reel keeps ${HL.LEGACY_BEST} best and ${HL.LEGACY_NEW} newest (${kept.length})`);
  ok(kept.slice(0, HL.LEGACY_BEST).every((x) => x.score >= kept[HL.LEGACY_BEST].score) && kept.some((x) => x.rec.key === 'g29'), 'HL-6 the best, and the newest'); }
HL.clearLegacy();

// HL-8: the post-game show: once the game is over, commercials, the open, the desk (the result, the story), the game's
// replays, then round and round the day's results and highlights, the legacy reel and the montage; every part draws
const { liveGame, recOf, POST_AFTER, beforeBet } = await import('../js/ui/channels/index.js');
const { withMontage, legacyMontage } = await import('../js/ui/channels/highlights.js');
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
  ok(/^ad open desk desk (clip )+.*desk ad (bumper )?desk results/.test(kinds), `HL-8 ${sp}: the running order (${kinds})`);
  ok(post.segs.slice(0, post.segs.findIndex((x) => x.kind === 'results')).filter((g) => g.kind === 'clip').length >= 2, `HL-8 ${sp}: the game's replays before the day's`);
  ok(post.rows.length === run.fs.book.events.length, `HL-8 ${sp}: the day's results, every finished game`);
  for (const g of post.segs) for (const k of [0.1, 0.6, 0.95]) { try { ch.draw(scr, ch.total + POST_AFTER + g.t + g.dur * k); } catch (e) { threw = e; } }
  ok(!threw, `HL-8 ${sp}: every part of the show draws (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`);
  ok(post.length > 60 && post.total === Infinity, `HL-8 ${sp}: round and round`);
}
// HL-7: the legacy montage after a studio show's commercials (with something kept), and none with nothing kept
ok(HL.SPORTS.some((sp) => HL.legacyOf(sp).length), 'HL-6 the games shown went to the legacy reel');
{ const mont = legacyMontage('packing'); ok(mont && mont.shots.length >= 1, 'HL-7 a montage from the legacy reel');
  const fakeShow = { total: Infinity, segs: [{ kind: 'hl', t: 0, dur: 5 }, { kind: 'ad', t: 5, dur: 4 }, { kind: 'talk', t: 9, dur: 3 }], draw() {} };
  const w = withMontage(fakeShow, 'packing'); ok(w.segs.map((g) => g.kind).join(' ') === 'hl ad bumper talk', 'HL-7 back from the commercials on the montage');
  const scr = screen(TV_W, TV_H); let threw = null; try { for (let s = 0; s < mont.dur; s += 0.4) mont.draw(scr, s, s); } catch (e) { threw = e; } ok(!threw, `HL-7 the montage draws (${threw?.message})`);
  HL.clearLegacy(); ok(withMontage(fakeShow, 'packing') === fakeShow, 'HL-7 nothing kept, no montage');
  ok(typeof beforeBet === 'function', 'HL-7 the studio shows go through it'); }

if (fails.length) { console.log('FAIL ' + fails.slice(0, 40).join('\nFAIL ')); process.exit(1); }
console.log('ok, highlights: key moments in every sport, the replays, the story, the recap, the legacy reel and the post-game show');
