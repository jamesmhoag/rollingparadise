// What the team games' broadcasts share (Kickball, DribbleHoops): who is playing, the commercials, and a broadcast as
// it is handed to the screen. Pure logic, no DOM.
import { ADS, AD_CARD, AD_EACH, wrapUp, sampleChances, scriptBet, calibrated } from './packing.js';
import { once, simKey } from '../played.js';

// the two sides of a Book's field, as indexes into the sport's league
export const teamsOf = (field) => field.map((x, i) => x.team ?? i);
// A commercial break: n ads off a reel that goes round, so none comes twice running or again before the rest.
// add(kind, dur, o): the broadcast's own way of adding a beat. → ads(n), which adds the break
export const adReel = (rng, add) => { const reel = rng.shuffle([...Array(ADS).keys()]); let ai = 0; return (n) => add('ad', AD_CARD + n * AD_EACH, { scene: 'ad', ads: Array.from({ length: n }, () => reel[ai++ % ADS]) }); };
// A broadcast as it is handed on: its beats, how long it runs (t), where its last stretch starts (finale), the match,
// the cast and the highlights, all at the broadcast's pace.
export const aired = (beats, t, finale, pace, m, cast, clips) => ({ beats, total: t / pace, finale: finale / pace, match: m, cast, clips: clips.map((c) => ({ ...c, t0: c.t0 / pace, t1: c.t1 / pace })) });
// A team sport's bets (to win, and to win by its two margins, DribbleHoops' and Grid Iron's): hit(m, pick, market),
// script(seed, field, lite, keep) (the game a bet watches; keep: played once a run and kept for the screen, played.js)
// and chances(s, seed, N, teams), from its own simulate(seed, s, teams, lite), its markets (the win, the smaller margin,
// the bigger), margins() (the tuned two), its calibration table and id (the sport)
export function teamBets(simulate, markets, margins, table, step, id) {
  const strengthsFor = calibrated(table), by = (mk) => margins()[mk === markets[1] ? 0 : 1];
  const hit = (m, pick, market = 'win') => (market === 'win' ? m.winner === pick : m.score[pick] - m.score[1 - pick] >= by(market));
  const script = (seed, field, lite = false, keep = false) => { const teams = teamsOf(field); return scriptBet(seed, field, (sd, st) => (keep ? once(simKey(id, sd, st, teams, lite), () => simulate(sd, st, teams, lite)) : simulate(sd, st, teams, lite)), strengthsFor); };
  const chances = (s, seed = 1, N = 40, teams = [0, 1]) => sampleChances((sd, st) => simulate(sd, st, teams, true), hit, markets, s, seed, N, step);
  return { strengthsFor, hit, script, chances };
}
// The end of a team game's broadcast: the winners and the result (wrapUp), a replay's times at the broadcast's pace, and
// the broadcast as it is handed on
// (the end: where the last beat ends, wrapUp having put the beats at the broadcast's pace)
export function signOff(add, beats, finale, pace, m, cast, clips, call) {
  wrapUp(add, beats, pace, m.winner, call, 0);
  for (const b of beats) if (b.rp && !b.rp.scaled) { b.rp.scaled = true; b.rp.t0 /= pace; b.rp.dur /= pace; }
  const last = beats.at(-1);
  return aired(beats, (last.t + last.dur) * pace, finale, pace, m, cast, clips);
}
// The TV's breaks (docs/SPORTS-TV.md BC-26): a commercial break is a segment of its own, the card and BREAK_SPOTS spots,
// that runs in full; the game waits for it and comes back where it left. Breaks come only in a sport's acceptable
// windows (its own stoppages: Grid Iron's timeouts, injuries, scores, the change after a punt, the two-minute warning,
// the end of a quarter): window(why, must) takes one when at least `gap` seconds of the broadcast have aired since the
// last break (`mustGap` for the windows that are always a break when they can be: must), else lets the window go by.
// fixed(why) is a break that always runs (before the game; between the half-time show's parts). now(): the broadcast's
// time so far. Each break's beat says why it came (why).
export const BREAK_SPOTS = 3;
export function tvBreaks(rng, add, now, { gap = 150, mustGap = 60 } = {}) {
  const ads = adReel(rng, add); let last = -Infinity;
  const run = (why) => { const b = ads(BREAK_SPOTS); b.why = why; last = now(); return b; };
  return { fixed: (why) => run(why), window: (why, must = false) => (now() - last >= (must ? mustGap : gap) ? run(why) : null) };
}
