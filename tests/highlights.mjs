// Highlights for every sport (docs/HIGHLIGHTS.md): the key moments each game marks, the replay rules, the story, the
// recap, the legacy reel, the post-game show and the legacy montage after a studio show's commercials.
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

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const two = (k) => [0, 1].map((i) => ({ name: `${k}${i}`, p: 0.5, team: i, club: i }));
const SHOWS = {
  packing: (s) => P.broadcast(P.script(s, [{ p: 0.5 }, { p: 0.5 }])),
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
    if (r.slow) { const ta = m.ta ?? m.tk - 0.5; ok(r.slow[0] < ta && ta < r.slow[1] && (m.tk - ta > HL.NEAR || m.tk < r.slow[1]) && r.speed < 1 && r.zoom > 1, `HL-3 / HL-13 ${sp}: ${m.kind} close and slow on the action that made it (and its moment, close after)`); ok(HL.RACES.has(sp) || r.live[1] <= m.tk + HL.AFTER + 1e-9 || r.live[1] <= m.t1 + 1e-9, `HL-13 ${sp}: ${m.kind} ends as it lands`); } else ok(m.kind === 'k' || m.kind === 'celebrate', `HL-3 ${sp}: only a strikeout or a celebration unslowed`); }
  // HL-4 / HL-5: the story, and the recap: the decider in it, in order (strikeouts together), inside its time
  const rc = HL.recapOf(sp, show, HL.RECAP_SECS, ms), st = rc.story; (stories[sp] ||= new Set()).add(st.kind);
  ok(['comeback', 'dominant', 'battle'].includes(st.kind), `HL-4 ${sp}: a story`);
  ok(rc.clips.some((m) => m.id === st.decider || HL.DECIDERS.has(m.kind) || m.tags.includes('decider')), `HL-5 ${sp} ${s}: the recap has the decider`);
  const secs = rc.clips.reduce((n, m) => n + HL.replaySecs(m), 0); ok(secs <= HL.RECAP_SECS + 30, `HL-5 ${sp} ${s}: the recap runs ${secs.toFixed(0)}s`);
  const ks = rc.clips.map((m, i) => (m.kind === 'k' ? i : -1)).filter((i) => i >= 0); ok(ks.every((i, n) => n === 0 || i === ks[n - 1] + 1), `HL-5 ${sp} ${s}: strikeouts cut together`);
  const rest = rc.clips.filter((m) => m.kind !== 'k'); ok(rest.every((m, i) => i === 0 || rest[i - 1].tk <= m.tk), `HL-5 ${sp} ${s}: the recap in the order it happened`);
  // HL-10: the match highlights: every highlight in order (plays that run into each other one stretch, never two
  // overlapping), inside the time; every scoring play in it when it fits; only scoring plays slowed, a few at most
  const mr = HL.matchReelOf(sp, show, ms);
  ok(mr.clips.every((c, i) => i === 0 || mr.clips[i - 1].live[1] <= c.live[0] + 1e-9), `HL-10 ${sp} ${s}: in order, none overlapping`);
  ok(mr.secs <= HL.MATCH_SECS + 1e-6 || mr.clips.every((c) => c.ms.every((m) => m.kind === 'celebrate' || m.kind === 'last' || HL.DECIDERS.has(m.kind) || m.tags.includes('decider'))), `HL-10 ${sp} ${s}: inside its time (${mr.secs.toFixed(0)}s)`);
  ok(mr.clips.every((c) => !c.slow || HL.isScoring(c.m)) && mr.clips.filter((c) => c.slow).length <= HL.MATCH_SLOW, `HL-10 ${sp} ${s}: only the bigger scoring plays slowed`);
  const inReel = new Set(mr.clips.flatMap((c) => c.ms));
  if (ms.reduce((n, m) => n + HL.replaySecs(m), 0) <= HL.MATCH_SECS * 0.8) ok(ms.every((m) => inReel.has(m)), `HL-10 ${sp} ${s}: every highlight, when they fit`);
  ok(ms.filter((m) => HL.isScoring(m) && m.w >= 5).every((m) => inReel.has(m)) || mr.secs > HL.MATCH_SECS * 0.9, `HL-10 ${sp} ${s}: the big scoring plays all in`);
  ok(ms.filter(HL.isScoring).length === 0 || mr.clips.some((c) => c.slow), `HL-10 ${sp} ${s}: a scoring play slowed`);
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
const { withHighlights, legacyMontage, matchSeg } = await import('../js/ui/channels/highlights.js');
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
  ok(/^ad open desk desk desk stats mvp title (clip |desk )+final desk ad (bumper )?desk results/.test(kinds), `HL-8 ${sp}: the running order (${kinds})`);
  ok(post.segs.slice(0, post.segs.findIndex((x) => x.kind === 'results')).filter((g) => g.kind === 'clip').length >= 2, `HL-8 ${sp}: the game's replays before the day's`);
  ok(post.rows.length === run.fs.book.events.length, `HL-8 ${sp}: the day's results, every finished game`);
  for (const g of post.segs) for (const k of [0.1, 0.6, 0.95]) { try { ch.draw(scr, ch.total + POST_AFTER + g.t + g.dur * k); } catch (e) { threw = e; } }
  ok(!threw, `HL-8 ${sp}: every part of the show draws (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`);
  ok(post.length > 60 && post.total === Infinity, `HL-8 ${sp}: round and round`);
}
// HL-7 / HL-11: before the bet, every sport's show (its studio, FastCar's qualifying, Beast Racing's paddock) comes back
// from its commercials on the legacy montage (with something kept) and a game's match highlights, cycling through
// the games, then the show again where it left off; with nothing kept, no montage
ok(HL.SPORTS.some((sp) => HL.legacyOf(sp).length), 'HL-6 the games shown went to the legacy reel');
{ const mont = legacyMontage('packing'); ok(mont && mont.shots.length >= 1, 'HL-7 a montage from the legacy reel');
  const scr = screen(TV_W, TV_H); let threw = null; try { for (let s = 0; s < mont.dur; s += 0.4) mont.draw(scr, s, s); } catch (e) { threw = e; } ok(!threw, `HL-7 the montage draws (${threw?.message})`);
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
{ const R = await import('../js/run.js');
  for (const sp of HL.SPORTS) { const run = R.newRun('hustler', 'standard', 7); run.phase = 'floor'; R.enterFloor(run, 3); const ev = R.bookEvent(run, sp);
    const ch = beforeBet(run, ev, { name: sp }), plan = ch.plan ? ch.plan(sp === 'fastcar' ? 1500 : 500) : [];
    ok(plan.some(([k]) => k === 'match'), `HL-11 ${sp}: the match highlights cycle before the bet (${plan.map(([k, x]) => k + '@' + x).join(' ')})`);
    let threw = null; const scr = screen(TV_W, TV_H); const m = plan.find(([k]) => k === 'match'); try { if (m) for (let x = 0; x < 30; x += 3) ch.draw(scr, m[1] + x); } catch (e) { threw = e; } ok(!threw, `HL-11 ${sp}: they draw (${threw?.stack?.split('\n').slice(0, 3).join(' ')})`); } }

// HL-12 / HL-13: replays about their play: a clip at speed has the ball or a key actor in it within HOLD of its start and
// of its end; close up and slowed, the ball (where the picture has one) stays in the window, and the key actors with it
{ const HC = await import('../js/ui/channels/highlights.js');
  for (const sp of HL.SPORTS) {
    const rec = HC.leagueRec(sp, 11), g = HC.readGame(rec, (ms) => ms), slowed = g.moments.filter((m) => HL.replayOf(m).slow && m.kind !== 'celebrate').slice(0, 4);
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
    const rec = HC.leagueRec(sp, 13), g = HC.readGame(rec, () => []), cs = HC.cutawaysOf(sp, g.show), B = g.show.beats;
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
  const rec = HC.leagueRec('kickball', 21), g = HC.readGame(rec, () => []), ch = kickballChannel(g.show, rec.who), s = screen(TV_W, TV_H); let anon = 0, n = 0;
  for (let x = 0; x < g.show.total; x += 1.3) { s.notes = []; ch.draw(s, x); for (const a of s.notes) if (a.kind === 'actor') { n++; if (!(a.id >= 0 || a.id === -2)) anon++; } }
  ok(n > 0 && anon === 0, `heads: every Kickball player drawn as themselves (${anon} of ${n} drawn as someone else)`); }

// MV-8 … MV-10: players' cards: in the game's stops long enough to read, a milestone passed or the player of the half;
// their own animal and number on the card
{ const HC = await import('../js/ui/channels/highlights.js'), FM = await import('../js/sport/form.js'); let cards = 0, halves = 0;
  for (const sp of ['globall', 'kickball', 'dribblehoops']) for (const seed of [9, 31]) {
    const rec = HC.leagueRec(sp, seed), g = HC.readGame(rec, () => []), cs = HC.cutawaysOf(sp, g.show, undefined, rec).filter((w) => w.kind === 'player');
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
    const rec = HC.leagueRec(sp, 17), g = HC.readGame(rec, (ms) => ms.filter((m) => m.kind !== 'celebrate').slice(0, 3)), clean = screen(TV_W, TV_H); clean.clean = true; let words = [];
    HL.offerLegacy(sp, rec, g.moments, g.recap.story); // (for the reel of them all, below)
    const text = clean.text; clean.text = (str, ...a) => { if (String(str).trim()) words.push(String(str)); return text(str, ...a); };
    for (const m of g.clips) for (const d of [-1, -0.3, 0, 0.3]) g.ch.draw(clean, m.tk + d);
    ok(words.filter((w) => !/^\d{1,2}$/.test(w)).length === 0, `HL-14 ${sp}: its plays drawn clean, no interface (${[...new Set(words)].slice(0, 4).join(' | ')})`);
    const m = g.clips[0], seg = HC.classicSeg(g.ch, m, HC.labelOf(m, g.names)), seen = [], out = screen(TV_W, TV_H), t2 = out.text; out.text = (str, ...a) => { seen.push(String(str)); return t2(str, ...a); };
    seg.draw(out, 0.2, 0.2); const atSpeed = seen.slice(); seen.length = 0; seg.draw(out, seg.dur - 0.1, 1);
    ok(atSpeed.includes(t('tv.status.classic').toUpperCase()) && !atSpeed.includes(t('tv.hl.slowmo').toUpperCase()) && seen.includes(t('tv.hl.slowmo').toUpperCase()) && seen.includes(t('tv.status.classic').toUpperCase()), `HL-14 ${sp}: a classic: close up at speed, then slowed, marked Classic`);
    seen.length = 0; HC.clipSeg(g.ch, m, 'X').draw(out, 1e3, 1); ok(!HL.replayOf(m).slow || seen.includes(t('tv.status.replay').toUpperCase()), `HL-14 ${sp}: a replay's close-up is marked Replay`);
  }
  const all = HC.classicsOf(null, 8, 6); ok(all.length > 1 && new Set(all.map((x) => x.e.m.sport)).size > 1 && HC.classicsReel(null, 6).every((c) => c.kind === 'classic'), `HL-14 a reel of the classics of all Paradise Sports (${all.map((x) => x.e.m.sport)})`); }

if (fails.length) { console.log('FAIL ' + fails.slice(0, 40).join('\nFAIL ')); process.exit(1); }
console.log('ok, highlights: key moments in every sport, the replays, the story, the recap, the match highlights, the legacy reel, the post-game show and the shows before the bet');
