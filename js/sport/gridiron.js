// Grid Iron: the Sports Book's American football, played out for its TV. Pure logic, no DOM (docs/GRIDIRON.md).
//
// Eleven a side, four quarters of 15:00. The call: the offence's play (inside run, outside run, quick pass, deep pass,
// screen, play action: each a family of plays, GM-16) against the defence's (stack the box, zone, man, blitz,
// prevent). Then the snap is played out by the engine (gridsim.js, Stage 23): all twenty-two moving, every meeting of
// them a matchup played as Prize Packing's shoot is played, whoever and however many are in it, each man by his
// matchup type (blocking, rushing, carrying, tackling, running a route, covering it …); every yard is what those make.
// A kick's return is played the same way: the return unit's blocks and the returner against the cover unit.
//   Everything is kept in yards. The ball's spot is `yl`, yards from the side with the ball's own goal line (0 … 100);
// across the field `w` runs from the far sideline (0, the visitors') to the near one (53⅓, the home side's). Where a
// side attacks in a quarter is dirOf(): the picture turns a side's yards into the field's.
// simulate() plays a game from a seed; script() is the game a bet watches; broadcast() lays a game out as timed beats.
import { GRID, QB, RB, WR1, WR2, WR3, TE, K_AT, P_AT, BENCH_FOR, GROUP } from '../content/gridteams.js';
const OLPOS = new Set(['LT', 'LG', 'C', 'RG', 'RT']);
import { epaInto, secsLeft } from './gridepa.js';
import { motionOf, frameShare } from './gridbody.js';
import { TUNING } from '../content/tuning.js';
import { ANIMALS } from '../content/packers.js';
import { clamp, RNG } from '../util.js';
import { tvBreaks, teamBets, signOff } from './teamgame.js';
import { KINDS as BEASTS } from '../content/beasts.js';
import { playSnap, PLAYS_OF, PASSES, RUNS as RUN_PLAYS, FB_FORMS, shoot1, trialOf, thing } from './gridsim.js';
import { PLAYBOOK, playbook, playOf, defDesigns, PERSONNEL, fits, DEF_BOOK, defFits, downSays, sitKey } from '../content/gridplaybook.js';
import { defenceBook, PACKAGES, packagesFor, sided, FORMATIONS, OFF_PERS } from '../content/gridbook.js';
import { teamBook, planOf, resetStaff, staffPin, withPin, learnOf, sitClass, estOf, outNow, rosterN, placeNeed } from './gridstaff.js';
import { applySeason, seasonOn } from './gridyear.js';
import * as SAVE from './gridsave.js';
import { specialCall } from '../content/gridspecial.js';
import { playsFor } from '../content/gridplaybook.js';
import { GRID_MATCH } from '../content/gridmatch.js';
import * as SR from './gridread.js';
import { CALIBRATION } from '../content/calibration.js';
import { previewOf, sideLine } from './preview.js';

const G = () => TUNING.gridiron;
export const LEN = 100, WID = 160 / 3, END = 10, HASH = [23.58, 29.75], MID = WID / 2;
export const PLAYS = ['in', 'out', 'quick', 'deep', 'screen', 'pa'], DEFS = ['box', 'zone', 'man', 'blitz', 'prevent'];
export const RUNS = new Set(['in', 'out']);
// GK-13 does the defence's call counter the play (the play call's matchup table: content/gridmatch.js call)
const relOf = (p, d) => p ? (TUNING.gridMatch?.call?.rel?.[p.call] ?? GRID_MATCH.call.rel[p.call])[['pow', 'agi', 'spd', 'tec'].indexOf(DEF_BOOK[d])] : null;
export const callCountered = (pid, d) => relOf(playOf(pid), d) === 'C';
// (GK-26 the play's call beats that family outright: the call matchup's L)
export const callBeats = (pid, d) => relOf(playOf(pid), d) === 'L';
// GR-5 the read: how each offensive call fares against each defence (+: the offence's way). The matchups decide the
// play (GM-16); this is what the sideline sees coming, so a side calls a timeout to get out of a bad one (GR-18)
export const READ = {
  in: { box: -0.25, zone: 0.05, man: 0.05, blitz: -0.05, prevent: 0.25 },
  out: { box: -0.12, zone: 0, man: 0.08, blitz: 0.1, prevent: 0.2 },
  quick: { box: 0.1, zone: -0.05, man: -0.05, blitz: 0.2, prevent: 0.15 },
  deep: { box: 0.2, zone: -0.1, man: 0, blitz: 0, prevent: -0.3 },
  screen: { box: -0.05, zone: -0.1, man: 0.05, blitz: 0.3, prevent: 0.05 },
  pa: { box: 0.3, zone: -0.1, man: 0, blitz: -0.15, prevent: -0.15 },
};
export const PENALTIES = { false: { yds: -5, on: 'o', pre: true }, offside: { yds: 5, on: 'd', pre: true }, delay: { yds: -5, on: 'o', pre: true }, hold: { yds: -10, on: 'o' },
  dhold: { yds: 5, on: 'd', first: true }, dpi: { yds: 0, on: 'd', first: true, spot: true }, rough: { yds: 15, on: 'd', first: true }, mask: { yds: 15, on: 'd', first: true } };
// a team's player by his index: the squad's 24, then the bench (24 on)
export const playerOf = (teamIx, i) => { const tm = GRID[teamIx % GRID.length]; return i < tm.squad.length ? tm.squad[i] : tm.bench[i - tm.squad.length]; };
// where a side attacks: toward the right-hand goal (+1) or the left (−1). The sides change ends each quarter.
export const dirOf = (team, q) => ((team === 0) === (q % 2 === 1) ? 1 : -1);
// a side's yard line on the field: the field's x (0: the left goal line, 100: the right)
export const fieldX = (team, q, yl) => (dirOf(team, q) > 0 ? yl : LEN - yl);
// a yard line as football says it: own 25, the 50, their 30 (side: whose half)
export const spotName = (yl) => { const y = Math.round(yl); return y === 50 ? { n: 50, own: null } : y < 50 ? { n: y, own: true } : { n: 100 - y, own: false }; };
export const quarterSecs = (q) => (q <= 4 ? G().quarterMins : G().otMins) * 60;
const hashOf = (w) => clamp(w, HASH[0], WID - HASH[0]);

// One game from a seed. s: both sides' strengths (−1 … 1); teams: their indexes in GRID (the first is at home).
// → { seed, s, teams, ev, score, lines (points by quarter), winner, periods, stats (each side's), players (each side's
// lines, by squad place) }. Each event: { act, q, t (seconds into the quarter at its start), dt (game clock it ran), rt
// (seconds it takes, as it is seen), off (the side with the ball, or kicking), down, togo, yl, score (after), tos (both
// sides' timeouts left), spot, next (the ball's spot and whose it is after) } and by act:
//   'toss' (call, won, defer, rec); 'kick' (kind 'kick' | 'onside' | 'free', rec, land, res 'ret' | 'tb' | 'short' |
//   'oob' | 'onside', ret: the return path, who, by, td, fum); 'snap' (o, d, form, res, yds, car, path, thr, moves, tk,
//   sack, pen, first, td, try; def: the defence's call, d: where the play ended, in yards past the line); 'punt' (land, res 'ret' | 'fc' | 'tb' | 'oob' | 'block' | 'muff' | 'down', ret, who,
//   by); 'fg' (dist, good, kind 'fg' | 'pat', blocked); 'to' (team, why); 'warn'; 'flag' (a pre-snap penalty: pen);
//   'period' and 'end'.
// GL-5 the season's men on the teams (the off-season's rosters: gridyear.js); the staffs' books made again for them
export function setSeason(n) { if (applySeason(n)) resetStaff(); }
// GK-30, GK-31 who is on for a snap: each offensive place by the formation's role (a back, an end, a receiver, a lineman),
// the man who plays that place now if he is that role, else the next healthy one of it not already on; each defensive
// place by its package's position the same way. R: the roster (squad then bench), lu: place → roster index now, hurt:
// the roster indices out hurt, want: [[place, positions best first]]. → [[place, roster index]] for the places that
// change, or null when the roster cannot field it
const ROLE_POS = { rb: ['RB', 'FB'], fb: ['FB', 'RB'], wr: ['WR'], te: ['TE'], ol: ['LT', 'LG', 'C', 'RG', 'RT'] }, DPOS = { DE: ['DE', 'OLB', 'DT'], DT: ['DT', 'NT', 'DE'], NT: ['NT', 'DT'], OLB: ['OLB', 'DE', 'MLB'], MLB: ['MLB', 'OLB'], CB: ['CB', 'FS', 'SS'], FS: ['FS', 'SS', 'CB'], SS: ['SS', 'FS', 'CB'] };
export function fillPlaces(R, lu, hurt, want, places, score = null) {
  const on = new Set(lu), out = [], used = new Set();
  // PU-1 PU-4 by fit: at each place, of the healthy men of the first position it can be filled from, the one whose fit
  // (score: what the staff has seen of him in what the place does here, and whether he is spent) is best
  if (score) { for (const [place, poss] of want) { let pick = -1, best = -Infinity; for (const pos of poss) { R.forEach((x, i) => { if (x.pos !== pos || used.has(i) || hurt.has(i) || (on.has(i) && !places.includes(lu.indexOf(i)))) return; const v = score(i, place) + (i === lu[place] ? 1e-6 : 0); if (v > best) { best = v; pick = i; } }); if (pick >= 0) break; }
      if (pick < 0) return null; used.add(pick); if (pick !== lu[place]) out.push([place, pick]); } return out; }
  for (const [place, poss] of want) { const cur = lu[place]; if (poss.includes(R[cur]?.pos) && !used.has(cur)) { used.add(cur); continue; }
    let pick = -1; for (const pos of poss) { pick = R.findIndex((x, i) => x.pos === pos && !used.has(i) && !hurt.has(i) && (!on.has(i) || places.includes(lu.indexOf(i)))); if (pick >= 0) break; }
    if (pick < 0) return null; used.add(pick); out.push([place, pick]); }
  return out;
}
export const offWant = (roles) => [1, 2, 3, 4, 5].map((n) => [n, ROLE_POS[roles[n]] || ['WR']]);
export const defWant = (pkg) => (PACKAGES[pkg]?.places || []).map((pos, n) => [11 + n, DPOS[pos] || [pos]]);
// PS-9 a team's men for one snap, from its depth chart fresh (nobody hurt): the play's personnel (p: { pers } or a book
// play's { design: { gen }, formation }) on offence, the package's on defence. → place → roster index (24 places)
export function lineupFor(teamIx, p = null, pkg = null) {
  const t = GRID[teamIx % GRID.length], R = [...t.squad, ...t.bench], lu = Array.from({ length: 24 }, (_, i) => i), none = new Set();
  const roles = p ? (p.design?.gen ? FORMATIONS[p.formation]?.roles : OFF_PERS[p.pers]?.roles) : null;
  if (roles) for (const [place, i] of fillPlaces(R, lu, none, offWant(roles), [1, 2, 3, 4, 5]) || []) lu[place] = i;
  if (pkg && PACKAGES[pkg]) for (const [place, i] of fillPlaces(R, lu, none, defWant(pkg), PACKAGES[pkg].places.map((_, n) => 11 + n)) || []) lu[place] = i;
  return lu;
}
export function simulate(seed, s = [0, 0], teams = [0, 1], lite = false) {
  const T = G(), rng = new RNG(seed >>> 0), ev = [], TM = teams.map((i) => GRID[i % GRID.length]);
  const pin = staffPin(teams); // (GL-7 the books and plans this game is played with)
  const score = [0, 0], lines = [[], []], tos = [T.timeouts, T.timeouts];
  const wind = TM.map((tm) => tm.squad.map(() => 1)), mood = [0, 0]; // (legs; frustration, 0 … 1)
  const windMan = [new Map(), new Map()]; // (PU-3 each man off the field's wind, by his roster index: kept for when he comes back on)
  const ST = [0, 1].map(() => ({ plays: 0, yds: 0, pass: 0, rush: 0, first: 0, third: 0, thirdAtt: 0, fourth: 0, fourthAtt: 0, to: 0, sacks: 0, pen: 0, penYds: 0, top: 0, punts: 0, fg: 0, fga: 0, td: 0, prs: 0, qbh: 0 }));
  // the lineup: each squad place's player now (his index: the squad's, or 24 on for the bench), changed by injuries
  // (GR-20); every count is the player's, by his index
  const lu = [0, 1].map(() => Array.from({ length: 24 }, (_, i) => i)), hurt = [], outFor = [new Map(), new Map()];
  const resting = [new Set(), new Set()]; /* (PU-3 men who came off spent: off till rested) */ const seatMan = (k, place, idx) => { const out = lu[k][place]; if (out === idx) return;
    // (PU-3 a man keeps his own wind wherever he goes: off the field it waits for him; moved from another place on the
    // field, he brings it with him; the man going off keeps his unless he is still on at another place)
    const from = lu[k].findIndex((x, p2) => p2 !== place && x === idx), still = lu[k].findIndex((x, p2) => p2 !== place && x === out);
    if (still >= 0) wind[k][still] = Math.min(wind[k][still], wind[k][place]); else { if (wind[k][place] < (T.spent ?? 0.7)) resting[k].add(out); windMan[k].set(out, wind[k][place]); }
    lu[k][place] = idx; wind[k][place] = from >= 0 ? wind[k][from] : windMan[k].get(idx) ?? 1; windMan[k].delete(idx); };
  const PL = TM.map((tm) => [...tm.squad, ...tm.bench].map(() => ({ att: 0, cmp: 0, pyd: 0, ptd: 0, int: 0, car: 0, ryd: 0, rtd: 0, rec: 0, tgt: 0, cyd: 0, ctd: 0, tkl: 0, tfl: 0, sk: 0, pick: 0, pd: 0, ff: 0, fgm: 0, fga: 0, xp: 0, prs: 0, qbh: 0, bt: 0, yco: 0, mt: 0, ay: 0, yac: 0, plw: 0, plo: 0, pst: 0, pkt: 0, pa: 0, sa: 0, bst: 0, bw: 0, bl: 0, b2: 0, pan: 0, stop: 0, tgtA: 0, cmpA: 0, ydsA: 0, tdA: 0, intA: 0, rcv: 0, pun: 0, pny: 0, epa: 0, epaN: 0, qbEpa: 0, qbN: 0, wpa: 0, solo: 0, ast: 0, fum: 0, fumL: 0, fr: 0, frTd: 0, intTd: 0, sckd: 0, sky: 0, lngP: 0, lngR: 0, lngC: 0, xpa: 0, fgLng: 0, pgy: 0, in20: 0 }))); /* (WN-6 the box score's: solo and assisted tackles; fumbles, lost, recovered, and returned for six; picks for six; sacked and the yards lost; the longest pass, run and catch; extra points tried; the longest field goal; punts' yards and those inside the 20) */ /* (OS-2r each role's own: the passer's air yards and placement; the catch's yards after; the line's pocket, pressures and sacks given up, its blocks; run stops; the cover's targets, catches, yards, scores and picks against; routes covered; the punter's net) */
  let q = 1, t = 0, off = 0, yl = 25, down = 1, togo = 10, w = MID, running = false, warned = false, hurry = false, otPoss = [0, 0], over = false, lastScore = -1, pc = 40, ran = false, tempo = 'huddle', setPc = 16, admin = false, pc0 = 40;
  const lateHalf = () => (q === 2 && left() <= 120) || (q >= 4 && left() <= 300);
  const flagOf = (x) => (x ? { ref: x.ref, ft: x.ft, fd: x.fd, fw: x.fw } : {});
  const pl = (k, i) => playerOf(teams[k], lu[k][i]), legs = (k, i) => wind[k][i], ps = (k, i) => PL[k][lu[k][i]];
  const edge = (k) => T.edge * s[k];
  // (a man's numbers in a matchup, times this: his side's edge, his legs, his side's mood)
  // (a man's discipline as he plays: lower tired, lower frustrated, GR-10)
  // (GR-10a a man flagged plays it straighter after: his discipline up for the rest of the game, his edge a little down)
  const caution = [new Map(), new Map()], cautionOf = (k, i) => caution[k].get(lu[k][i]) ?? 0;
  const discOf = (k, i) => (pl(k, i).disc * (1 + cautionOf(k, i))) / (1 + T.tiredFlags * 0.5 * (1 - legs(k, i)) + T.moodFlags * 0.5 * mood[k]);
  const num = (k, i) => clamp(1 + edge(k) + T.legs * (legs(k, i) - 1) - T.mood * mood[k] * 0.5 - 0.12 * cautionOf(k, i), 0.5, 1.5); // (a man playing it safe after a flag gets beaten a little more)
  const left = () => quarterSecs(q) - t, half = () => (q <= 2 ? 1 : q <= 4 ? 2 : 3), lead = (k) => score[k] - score[1 - k];
  const late = (k, secs) => (q === 4 || q === 2) && left() <= secs;
  // (BK-30 each play's part in the players' lines, kept on it, so a bet can be judged as the game stands at any play:
  // e.cr = [[side, player, stat, by] …], what the play added between it and the next)
  const was = new Map(), credit = () => { const e = ev[ev.length - 1]; if (!e) return; const d = []; PL.forEach((side, k) => side.forEach((x, w2) => { for (const st in x) { const key = `${k}.${w2}.${st}`, v = x[st], b = was.get(key) ?? 0; if (v !== b) { d.push([k, w2, st, v - b]); was.set(key, v); } } })); if (d.length) e.cr = (e.cr || []).concat(d); };
  const today = SR.newToday(); // (GK-40 this game's own film and outcomes, both sides)
  const push = (act, o = {}) => { credit(); const e = { act, q, t, dt: 0, rt: 0, off, down, togo, yl, w, ...o }; ev.push(e); return e; };
  const fin = (e) => { if (e.act === 'snap' && !e.try && e.pid && e.dplay && e.res !== 'pen') { SR.noteSnap(today, e.off, sitClass(e), playOf(e.pid), defById(e.dplay), e.yds, e.down, e.togo, { to: e.poss === 1 || !!e.downs, deep: e.deep, secs: e.dt ?? 0, runs: running }); { const big = !(e.picked >= 0) && (e.yds ?? 0) >= (RUNS.has(e.o) ? 10 : 20); if (!big) crossed[e.off].add(e.pid); else dcross[1 - e.off].add(e.dplay); } /* (GK-48 a big play: the offence can go back to it, the defence that gave it up cannot) */ const xv = reads[e.off]?.vals?.find((v) => v[0] === e.pid); if (xv) { e.xw = xv[1]; e.xr = reads[e.off].br; e.xp = reads[e.off].bp; } } /* (GK-40 what both staffs have seen today; GS-7e what the staff expected the call to be worth, beside what it got) */ if (e.q === q) { const ran2 = Math.max(0, Math.floor((t - e.t) * 10 + 1e-9) / 10); e.dt = e.dt ? Math.min(e.dt, ran2) : ran2; } /* (never more than the clock ran: it stops at the two-minute warning) */ e.score = score.slice(); e.tos = tos.slice(); e.spot = yl; e.next = off; e.nw = w; e.down1 = down; e.togo1 = togo; return e; };
  const points = (k, n) => { score[k] += n; lines[k][q - 1] = (lines[k][q - 1] || 0) + n; lastScore = k; };
  const tire = (k, idx, amt) => { for (const i of idx) wind[k][i] = Math.max(0.35, wind[k][i] - amt / (0.6 + 0.8 * pl(k, i).stam)); };
  const rest = (amt) => { for (const k of [0, 1]) { wind[k] = wind[k].map((x) => Math.min(1, x + amt)); for (const [i, x] of windMan[k]) windMan[k].set(i, Math.min(1, x + amt)); } }; // (the men off the field rest too)
  // ---- the clock ----
  // a play's game time; then, if the clock is still running, the time to the next snap (the play clock's use: a huddle,
  // no huddle, or bleeding it)
  // GK-11 the tempo, the offence's: the huddle (broken with about 20 on the play clock, up to the line and set, the snap
  // in the last seconds of it); ahead late, the same but the snap at the last second (GK-6); behind late, the two-minute
  // drill (no huddle, the snap as soon as they are set: the clock stopped on a failed play matters more to them than
  // using it). GK-16 and an offence that has not been moving the ball (first downs and points short of what its plays
  // should have made) may go faster for a drive, no huddle (the 'tempo' matchup: how much it needs it, by its
  // aggression, against staying in the huddle); no huddle, the eleven on the field stay on (the call from their
  // personnel), where a huddle brings on the personnel the play wants. Decided at the start of each drive.
  // → the seconds from the end of the last play to the snap; setPc: the play clock as they set at the line
  const pace = [null, null];
  // GK-16a the hurry-up is the coach's temper: it rises a notch with each of his offence's three-and-outs, each score
  // against him, and each drive of his that ends without points while he is behind, and goes back to nothing when his
  // offence scores. At the start of each drive, the higher it has risen (and the more aggressive the team is by
  // nature) the likelier he goes no huddle for it; behind late, the two-minute drill hurries anyway (GK-6)
  const heat = [0, 0], drv = [null, null];
  const heatUp = (k) => { const d0 = drv[k]; if (d0) { const sn = ev.slice(d0.at).filter((e) => e.act === 'snap' && !e.try && e.off === k), mine = score[k] - d0.s[k], theirs = score[1 - k] - d0.s[1 - k];
      if (mine > 0) heat[k] = 0; else { if (sn.length <= 3 && !sn.some((e) => e.first)) heat[k]++; if (score[k] < score[1 - k]) heat[k]++; } if (theirs > 0) heat[k]++; }
    drv[k] = { at: ev.length, s: [...score] }; };
  const newDrive = () => { for (let j = ev.length - 1; j >= 0; j--) { const e = ev[j]; if (e.act === 'snap' && !e.try) return e.off !== off; if (e.act === 'kick' || e.act === 'punt' || e.act === 'fg') return true; } return true; };
  const runoff = () => {
    if (newDrive() || pace[off] == null) { heatUp(off); const need = (1 - 0.5 ** heat[off]) * (0.5 + TM[off].aggr), r = need > 0 ? trialOf(rng, T, 'tempo', thing('calling', need), thing('calling', 0.5), 'calling', 'calling') : null; pace[off] = r && r.res === 'win' ? 'nohuddle' : 'huddle'; }
    tempo = bleed() ? 'bleed' : hurry ? 'hurry' : pace[off];
    if (tempo === 'hurry' || tempo === 'nohuddle') { setPc = 40 - T.hurrySet - rng.next() * 3; const snapPc = setPc - (tempo === 'hurry' ? 0.5 + rng.next() * 2 : 1 + rng.next() * 3); return 40 - snapPc; }
    const brk = T.huddleBreak + (rng.next() - 0.5) * 2 * T.breakSpread; setPc = brk - T.walkUp;
    return 40 - (tempo === 'bleed' ? 0.6 + rng.next() * 0.8 : 1 + rng.next() * 5); // (the snap in the last seconds; the clock's last one when bleeding it)
  };
  const bleed = () => q >= 4 && lead(off) > 0 && left() < 300;
  // (CI-3 the seconds the clock takes between snaps when it runs, at the tempo the offence is in: runoff()'s own means)
  const runMean = () => { const tp = bleed() ? 'bleed' : hurry ? 'hurry' : pace[off] ?? 'huddle'; return tp === 'bleed' ? 39 : tp === 'huddle' ? 36.5 : T.hurrySet + 3.25; };
  const tick = (secs) => {
    const before = left(); t = Math.min(quarterSecs(q), t + secs); ST[off].top += Math.min(secs, before);
    if (!warned && (q === 2 || q === 4) && before > 120 && left() <= 120) { t = quarterSecs(q) - 120; warned = 'due'; }
  };
  // (the 40-second play clock starts as a play ends: what is left of it at the snap is pc, whether the game clock ran
  // meanwhile is ran; both for the score bar, GB-7)
  // (GR-10b after a flag is enforced (an administrative stop) the play clock is set to 25, not 40: the snap that much sooner)
  const between = () => { const base = admin ? 25 : 40; admin = false; const r = Math.max(1, runoff() - (40 - base)); pc = clamp(Math.round(base - r), 1, base - 1); setPc = Math.max(pc, Math.min(setPc, base - 2)); pc0 = base; ran = running && left() > 0 && warned !== 'due'; if (ran) tick(r); if (warned === 'due') { warned = true; running = false; ran = false; /* (it ran to the warning and stopped there) */ push('warn', { dt: 0, rt: 0 }); fin(ev.at(-1)); } };
  // ---- possession ----
  const turnover = (spotForNew, nw = w) => { off = 1 - off; yl = clamp(Math.round(spotForNew), 1, 99); down = 1; togo = Math.min(10, 100 - yl); w = hashOf(nw); running = false; hurry = false; if (q >= 5) otPoss[off]++; };
  const firstDown = () => { down = 1; togo = Math.min(10, 100 - yl); };
  // ---- the situation (Stage 24): what both sides read before every snap ----
  // → { m (the offence's lead), late (0 … 1: how near the end of the game, or of the half), zone (GK-3: 'goal' inside
  // its own 10, 'own' to its 40, 'mid', 'theirs' past the other 40, 'red' inside their 20), protect (ahead late: keep
  // the clock running), chase (behind late: stop it), down, togo, yl }. What to call from it is the playbook's filter
  // (GK-14), never a lean to run or pass.
  const situ = () => {
    const k = off, m = lead(k), mins = left() / 60, late = q >= 5 ? 1 : q === 4 ? clamp(1 - mins / 8, 0, 1) : q === 2 ? clamp(1 - mins / 2, 0, 1) * 0.6 : 0;
    const zone = yl < 10 ? 'goal' : yl < 40 ? 'own' : yl <= 60 ? 'mid' : yl < 80 ? 'theirs' : 'red';
    return { m, late, zone, protect: m > 0 && late > 0.55 && q >= 4, chase: m < 0 && late > 0.4 && q >= 4, down, togo, yl, secs: secsLeft(q, t, quarterSecs), home: k === 0 ? 1 : -1, runoff: runMean() };
  };
  // ---- the calls (GK-13, GK-14: docs/GRIDIRON.md Stage 29) ----
  // The situation filters the playbook (content/gridplaybook.js fits): what is a good thing to do on this down, at this
  // distance, on this part of the field, at this point of the game; from what is left the caller makes a short list.
  // He calls the first, and checks it against what the down says the defence will do (the play call's matchup, the
  // situation the roller: downSays): countered, he does not like it, and flips it to its counter (the same look, the
  // other way) or goes to the next on his list, until he has one the down does not counter. The defence makes its call
  // the same way: its book filtered by the situation, then what the down says, rolled.
  const BENCH0 = GRID[0].squad.length; // (the bench's first place: QB, RB, WR, OL, DL, DB)
  // GT-9 GK-30 the depth chart fills the snap: each skill place by its role (the formation's, else the personnel's), the
  // man who plays that place now if he is that role, else the next healthy one of it not already on; each defensive
  // place by its package's position the same way. → [[place, roster index]] for the places that change, or null when
  // the roster cannot field it
  const hurtNow = [outNow(teams[0]), outNow(teams[1])]; // (PI-2 the men still out from earlier games)
  const RN = [rosterN(teams[0]), rosterN(teams[1])], rosterOf = (k) => { const t = GRID[teams[k] % GRID.length]; return [...t.squad, ...t.bench].slice(0, RN[k]); }; // (PI-4 the men it had that day)
  const fillBy = (k, want, places, score = null) => fillPlaces(rosterOf(k), lu[k], hurtNow[k], want, places, score);
  // PU-1 PU-3 a man's fit at a place: what his staff has seen of him (PD-4) in what the place does on this play, a man
  // spent (his wind under the tuner's spent) only if nobody else can
  const windOf = (k, i) => { const pl2 = lu[k].indexOf(i); return pl2 >= 0 ? wind[k][pl2] : windMan[k].get(i) ?? 1; };
  const tiredOf = (k, i) => { const w = windOf(k, i); if (resting[k].has(i)) { if (w >= (T.rested ?? 0.85)) resting[k].delete(i); else return true; } return w < (T.spent ?? 0.7); }; // (PU-3 spent, or come off spent and not yet rested)
  const fitOf = (k, sk, need = null) => (i) => (Array.isArray(sk) ? sk.reduce((a, x) => a + estOf(teams[k], i, x, need), 0) / sk.length : estOf(teams[k], i, sk, need)) - (tiredOf(k, i) ? 10 : 0);
  // PU-1 what each place does on this play (placeNeed: the design's job there, a carrier's run, a receiver's route, a
  // pass set or a run block), the man fit for that; a play from the old book, by the place's trade
  const offSkill = (p, place, role) => { const run = p.design ? p.design.kind === 'run' : p.o === 'run'; if (role === 'rb' && run && (p.design?.run?.carrier ?? 1) === place) return 'carrying'; return run ? 'blocking' : role === 'rb' && p.design?.pass?.pro?.includes?.(place) ? 'blocking' : 'catching'; };
  // PU-4 the defence's places by what its call is set for: against the pass the line rushes and the backs cover; against
  // the run (its box call) the line takes on blocks and everyone tackles. Kept under that need (vsRun, vsPass)
  const DSK = { vsPass: { DE: ['defending'], DT: ['defending'], NT: ['defending'], OLB: ['defending', 'tackling'], MLB: ['defending', 'tackling'], CB: ['defending'], FS: ['defending'], SS: ['defending', 'tackling'] },
    vsRun: { DE: ['defending', 'tackling'], DT: ['defending'], NT: ['defending'], OLB: ['tackling', 'defending'], MLB: ['tackling'], CB: ['tackling', 'defending'], FS: ['tackling', 'defending'], SS: ['tackling'] } };
  const FILLS = new Map();
  const fillOff = (k, p) => { const roles = p.design?.gen ? FORMATIONS[p.formation]?.roles : OFF_PERS[p.pers]?.roles; if (!roles) return []; const key = `${k}:${p.id || p.formation || p.pers}:${lu[k].join(',')}:${[...hurtNow[k]].join(',')}:${spentKey(k)}`; let v = FILLS.get(key); if (v !== undefined) return v;
    v = fillBy(k, offWant(roles), [1, 2, 3, 4, 5], (i, place) => { const pn = p.design ? placeNeed(p.design, place) : null; return pn ? fitOf(k, pn.sk, pn.need)(i) : fitOf(k, offSkill(p, place, roles[place]))(i); }); FILLS.set(key, v); if (FILLS.size > 4000) FILLS.clear(); return v; };
  const fillDef = (dk, pkg, need = 'vsPass') => { const pl2 = PACKAGES[pkg]?.places; if (!pl2) return []; return fillBy(dk, defWant(pkg), pl2.map((_, n) => D + n), (i, place) => fitOf(dk, DSK[need][pl2[place - D]] || ['defending'], need)(i)); };
  const spentKey = (k) => rosterOf(k).map((_, i) => (tiredOf(k, i) ? 1 : 0)).join('');
  const persOk = (k, pers, p = null) => !!fillOff(k, p || { pers }); // (the roster can field it: enough healthy men at each role)
  const callable = (S, k, pers = null) => playbook().filter((p) => fits(p, S) && persOk(k, p.pers, p) && (!pers || p.pers === pers));
  const ALL1 = (m) => ({ pow: 0.02, agi: 0.02, spd: 0.02, tec: 0.02, [m]: 1 });
  const countered = (p, d) => callCountered(p.id, d);
  const pickPlay = (S, k, says, pers = null, from = null, sheet = null) => {
    let pool = sheet || callable(S, k, pers); if (!pool.length) pool = callable(S, k); if (!pool.length) pool = playbook().filter((p) => p.sim === 'quick');
    const list = sheet ? sheet.slice() : from ? [from, ...rng.shuffle(pool.filter((p) => p !== from)).slice(0, 4)] : rng.shuffle(pool).slice(0, 5), tried = new Set(), sit = thing('calling', says);
    let p = list[0], last = p;
    for (let n = 0; p && n < 8; n++) {
      tried.add(p.id); last = p;
      const r = trialOf(rng, T, 'call', thing('calling', ALL1(p.call)), sit, 'calling', 'calling');
      if (r.res !== 'rev') return p;
      const flip = p.flip && pool.find((x) => x.sim === p.flip && x.pers === p.pers && x.form === p.form && !tried.has(x.id)) || pool.find((x) => x.sim === p.flip && x.pers === p.pers && !tried.has(x.id));
      p = flip || list.find((x) => !tried.has(x.id));
    }
    return last;
  };
  // ---- GK-26 the staff's sheet: the book filtered by the situation, the personnel there is time to get on, what the
  // staff expects the other side to call (the call matchup: the down the roller) and the players' abilities, down to
  // about four plays (each its own concept); the call is rolled from them (the call matchup again), and the passer's
  // audible is one of the others (GK-28) ----
  const avg4 = (x) => (x ? (x.pow + x.agi + x.spd + x.tec) / 4 : 0.5);
  const manAt = (k, p, slot) => { const f = fillOff(k, p)?.find(([pl2]) => pl2 === slot); return f ? playerOf(teams[k], f[1]) : pl(k, slot); };
  const ABIL = new Map();
  const ability = (k, p) => { // (the men the play is for: the carrier carrying; the passer passing and his reads running and catching)
    const key = `${k}:${p.id}:${lu[k].join(',')}`; let v = ABIL.get(key); if (v != null) return v; const dz = p.design;
    if (!dz) v = 0.5; else if (dz.kind === 'run') { const wedge = dz.run?.type === 'sneak', w = wedge ? 0.3 : 0.7; v = avg4(manAt(k, p, dz.run?.carrier ?? 1)?.sk?.carrying) * w + (1 - w) * [6, 7, 8, 9, 10].reduce((a, i) => a + avg4(pl(k, i).sk?.blocking), 0) / 5; } /* (GK-38 the sneak is the line's push more than the carrier's legs: the weights the other way round) */
    else { const rd = (dz.pass?.reads || []).map((sl) => manAt(k, p, sl)); v = 0.45 * avg4(pl(k, QB).sk?.passing) + 0.55 * (rd.length ? rd.reduce((a, x) => a + (avg4(x?.sk?.running) + avg4(x?.sk?.catching)) / 2, 0) / rd.length : 0.5); }
    ABIL.set(key, v); if (ABIL.size > 6000) ABIL.clear(); return v; };
  const SHELL = (S) => (S.togo >= 8 || S.chase ? 'twoHigh' : S.togo <= 4 || S.protect ? 'singleHigh' : null);
  // ---- GK-40 the offence's call: what the defence will call (its film here, what it has called today, and what the down
  // says), each of our plays' worth against each of its families (the week's practice against its film, today's snaps,
  // the call table until there are reps), the plays' worth against the defence it expects; the best four of one
  // personnel group, one of them called ----
  const DEF_BY = new Map(); const defById = (id) => { if (!DEF_BY.size) for (const x of [...defenceBook(), ...SR.FAMS.flatMap((f) => defDesigns(f))]) DEF_BY.set(x.id, x); return DEF_BY.get(id) || null; };
  const allowedOff = (p, S) => { // (what the offence will not do whatever it expects: the heave only at the last play, no route with no room behind the defence, the big groups only for a yard or the goal line or the clock, the clock's own needs late)
    const toGoal = 100 - S.yl, run = RUNS.has(p.o);
    if (p.hail) return !!S.last && toGoal > 25; if (S.last && toGoal > 25) return false;
    if (p.room && p.room > toGoal + 8) return false;
    if (p.formation && (['13', '23', '30', '31'].includes(p.pers) || ['jumbo', 'jumbo6', 'goalLine'].includes(p.formation)) && !(S.togo <= 2 || toGoal <= 5 || S.protect)) return false;
    if (p.inches && !(S.togo <= 1)) return false;
    if (S.chase) return !run || S.togo <= 2 || !!p.passLook; // (behind late: the clock has to stop)
    if (S.protect) return run || (p.o === 'quick' && S.down >= 3); // (ahead late: the clock has to run)
    return true; };
  const offRead = (S, k) => { const dk = 1 - k, plan = planOf(teams[k], teams[dk]), rd = plan?.read, cls = sitClass(S), says = downSays(S), fams = SR.FAMS.filter((f) => defFits(f, S));
    return { S, cls, db: SR.dbOf(S.down, S.togo), P: SR.expected(rd?.film?.def, today.def[dk], SR.famPrior(says, fams), cls), ov: rd?.ov, tov: today.ovs[k], toc: today.ocs[k], ob: rd?.ob, tob: today.obs[k], plan }; };
  // CI-3 a play's worth: the win chance it is expected to add against the defence expected (each family's chance times
  // its worth against it), its record (the week's practice against this family at this down and distance, today's snaps
  // against it here, and the call's own snaps today on any down against anything: GK-42b) played from the game as it
  // stands; with few reps, over a prior: the kind of play's own record here, moved by the men it is for, the week's grade
  // of it and the call table's word, each read on what making the down is worth here (downSwing). CI-5 the staff weighs
  // the spread of what it nets by its nerve: a bold staff likes the upside, a careful one how sure it is
  const playWorth = (p, R, k) => {
    const S = R.S, kw = SR.downSwing(S), kindRec = SR.sumNets(R.ob?.[`${p.o}|${R.db}`], R.tob?.[`${p.o}|${R.db}`]), kind = SR.netWorth(kindRec, S, SR.wpAfter(S, 0.4 * S.togo, false, 5 + 0.5 * S.runoff) - SR.wpNow(S)).mean;
    const base = kind + kw * (0.6 * (ability(k, p) - 0.5) + (R.plan?.off?.[p.id] ?? 0) * 0.5), key = p.concept || p.sim, nerve = (TM[k].aggr - 0.5) * (T.callNerve ?? 1);
    let v = 0; for (const [f, pr] of Object.entries(R.P)) { if (!pr) continue; const w2 = SR.netWorth(SR.sumNets(R.ov?.[`${key}|${f}|${R.db}`], R.tov?.[`${key}|${f}|${R.db}`], R.toc?.[key]), S, base + kw * SR.PRIOR_EDGE * SR.edgeOf(p.call, f)); v += pr * (w2.mean + nerve * w2.sd); } return v; };
  const sheets = [null, null], reads = [null, null], crossed = [new Set(), new Set()], dcross = [new Set(), new Set()]; /* (GK-48 each staff's sheet for the game: what is crossed out, by side) */
  const offCall = (S) => {
    const k = off, own = teamBook(teams[k]).off, R = offRead(S, k), L = learnOf(teams[k]), cls = R.cls;
    // GK-47 the play guesses groomed by the men the defence sent on: only the families that package can call
    if (S.dpkg) { const can = new Set(defenceBook().filter((x) => x.pkg === S.dpkg).map((x) => x.call)); if (S.dpkg === 'base43') for (const f of SR.FAMS) if (defDesigns(f).length) can.add(f); const tot = Object.entries(R.P).filter(([f]) => can.has(f)).reduce((a, [, v]) => a + v, 0); if (tot > 0) R.P = Object.fromEntries(Object.entries(R.P).map(([f, v]) => [f, can.has(f) ? v / tot : 0])); }
    let pool = playsFor(S).length ? playbook().filter((p) => (own.has(p.id) || !p.gen || p.every) && allowedOff(p, S) && (!p.qbRun || ['runner', 'mobile'].includes(pl(k, QB).legs)) && (!(S.pers || S.persOn) || p.pers === (S.pers || S.persOn)) && persOk(k, p.pers, p)) : []; /* (GK-38 the passer's own runs only for a passer who can run) */
    if (!pool.length) pool = callable(S, k, S.pers || S.persOn); if (!pool.length) pool = callable(S, k);
    { const ok = (p) => !L?.bad?.[p.id]?.includes(cls); if (L && pool.some(ok)) pool = pool.filter(ok); } // (GK-37 not a play the staff has seen lose ground here, if it has others)
    // CI-4 no kind of play is ordered (GK-46 retired, 23 December): the sheet is the plays worth most, run or pass.
    // GK-46b with the run or the blitz the likeliest family, a plain drop-back is the quick game (three steps at most).
    // GK-48 a play called and run is crossed out for the game unless it went for a big play; with all of them out the
    // crossed-out plays come back (cx: what the call came from)
    { const press = Object.entries(R.P).sort((x, y) => y[1] - x[1])[0]?.[0], hot = press === 'box' || press === 'blitz';
      const stepsOf = (p) => { const ps = p.design?.pass; return ps ? (p.form === 'gun' || p.form === 'pistol' ? ps.drop + 2 : ps.drop) : 0; };
      const okP = (p) => !(hot && (p.o === 'quick' || p.o === 'deep') && stepsOf(p) > 3), fit = pool.filter(okP), base = fit.length ? fit : pool;
      const fresh = base.filter((p) => !crossed[k].has(p.id)); S.cx = fresh.length ? 'fresh' : 'reuse'; pool = fresh.length ? fresh : base; }
    // (each personnel group's best four, the group with the best four on; all four from it: one personnel on for the snap)
    const val = new Map(pool.map((p) => [p, playWorth(p, R, k)])), by = new Map(); for (const p of pool) { const g = p.pers || '11'; if (!by.has(g)) by.set(g, []); by.get(g).push([p, val.get(p), p.concept || p.sim]); }
    let best = null; const kw4 = SR.downSwing(R.S); for (const [g, list] of by) { const top = SR.bestFour(list), score = top.reduce((a, x) => a + x[1], 0) / Math.max(1, top.length) - (top.length < 4 ? 0.02 * kw4 * (4 - top.length) : 0); if (!best || score > best.score) best = { g, top, score }; }
    const top = best ? best.top.map((x) => x[0]) : pool.slice(0, 4); sheets[k] = top; reads[k] = { cx: S.cx, P: R.P, vals: best ? best.top.map((x) => [x[0].id, Math.round(x[1] * 10000) / 10000]) : [], br: Math.max(-9, ...pool.filter((p) => RUNS.has(p.o)).map((p) => val.get(p))), bp: Math.max(-9, ...pool.filter((p) => !RUNS.has(p.o)).map((p) => val.get(p))) };
    return top.length ? top[rng.int(top.length)] : pickPlay(S, k, downSays(S)); // (one of the four: each expected to work against what is coming)
  };
  // the defence's: its personnel against the offence's (GK-27), its book's calls that fit the situation, what it expects
  // from what it sees (the call matchup: the family it wants), down to about four, one rolled
  const lastDPers = [null, null], dpkgs = [['base43'], ['base43']];
  // ---- GK-40 the defence's call, the same way round: it sees the offence's personnel come on, so it expects that
  // personnel's plays (the offence's film here in it, what it has run today, and what the league's book has for this
  // situation in it); each of its calls' worth against each family of play (the week's practice against their film,
  // today's snaps, the call table until there are reps); the best four (each its own front and cover) of the packages
  // that answer the personnel, one of them called ----
  const OS_PRIOR = new Map();
  const offPrior = (S, pers) => { const key = `${sitKey(S)}|${pers}`; let o = OS_PRIOR.get(key); if (o) return o; o = Object.fromEntries(SR.OS.map((x) => [x, 0]));
    const L = playsFor(S).filter((p) => p.pers === pers), M = L.length ? L : playsFor(S), has = {}; for (const p of M) has[p.o] = (has[p.o] || 0) + 1;
    // (CI-4 no order of kinds to expect: what the league's book has for this situation in that personnel; what the
    // offence has really called, on film and today, moves it from there)
    if (!Object.values(o).some((v) => v > 0)) { for (const p of M) o[p.o] = (o[p.o] || 0) + 1; if (!M.length) for (const x of SR.OS) o[x] = 1; } OS_PRIOR.set(key, o); return o; };
  const defCall = (S, opers = '11', canSub = true, pkgOn = null) => {
    const dk = 1 - off, k = off, pks = (pkgOn ? [pkgOn] : canSub || !lastDPers[dk] ? packagesFor(opers, S) : [lastDPers[dk]]).filter((pk) => fillDef(dk, pk)), dps = pks.length ? pks : ['base43'];
    const plan = planOf(teams[dk], teams[k]), rd = plan?.read, cls = sitClass(S), pers = String(opers);
    const film = rd?.film?.offP ? Object.fromEntries(Object.entries(rd.film.offP).filter(([key]) => key.endsWith(`|${pers}`)).map(([key, v]) => [key.split('|')[0], v])) : null, todayP = Object.fromEntries(Object.entries(today.pers[k]).filter(([key]) => key.endsWith(`|${pers}`)).map(([key, v]) => [key.split('|')[0], v]));
    const P = SR.expected(film, todayP, offPrior(S, pers), cls); // (what they will run, in the personnel they have on)
    const ok = (x) => SR.FAMS.includes(x.call) && (x.call !== 'prevent' || defFits('prevent', S)) && !(S.last && 100 - S.yl > 25 && x.call !== 'prevent'); // (prevent for the clock and the heave; the heave only prevent)
    const ownD = teamBook(teams[dk]).def, all0 = defenceBook().filter((x) => dps.includes(x.pkg) && ok(x)), own0 = all0.filter((x) => ownD.has(x.id)), drawn = SR.FAMS.flatMap((f) => defDesigns(f)).filter(ok).map((x) => ({ ...x, pkg: 'base43', pers: 'base43' }));
    const mine0 = [...(own0.length >= 4 ? own0 : all0), ...(dps.includes('base43') ? drawn : [])], mine1 = mine0.filter((x) => !dcross[dk].has(x.id)), mine = mine1.length ? mine1 : mine0; /* (GK-48 a call that gave up a big play is crossed out for the game) */
    const db = SR.dbOf(S.down, S.togo), callWorth = (x) => { const kw = SR.downSwing(S), g = (plan?.def?.[x.id] ?? 0) * 0.5, nerve = (TM[dk].aggr - 0.5) * (T.callNerve ?? 1), base0 = SR.wpAfter(S, 0.4 * S.togo, false, 5 + 0.5 * S.runoff) - SR.wpNow(S); let v = 0;
      for (const [o, pr] of Object.entries(P)) { if (!pr) continue; const kind = SR.netWorth(SR.sumNets(rd?.dob?.[`${o}|${db}`], today.obs[k]?.[`${o}|${db}`]), S, base0).mean, cv = x.cover || x.call;
        const w2 = SR.netWorth(SR.sumNets(rd?.dv?.[`${cv}|${o}|${db}`], today.dvs[dk]?.[`${cv}|${o}|${db}`], today.dcs[dk]?.[cv]), S, kind - kw * g + kw * SR.PRIOR_EDGE * SR.edgeOf(SR.O_TRAIT[o], x.call)); v += pr * (-w2.mean + nerve * w2.sd); } return v; }; // (CI-3 the defence's worth: the win chance it takes off the offence's, its records the offence's outcomes against it; CI-5 by its own nerve)
    const top = SR.bestFour(mine.map((x) => [x, callWorth(x), `${x.front}/${x.cover}`])), pickD = top.length ? top[rng.int(top.length)][0] : null;
    sheets[dk] = top.map((x) => x[0]); reads[dk] = { P, vals: top.map((x) => [x[0].id, Math.round(x[1] * 100) / 100]) };
    if (pickD) sheets[dk] = [pickD, ...sheets[dk].filter((x) => x !== pickD)]; // (the one called first, so it is the one played: defDesignFor takes the sheet's own of the family)
    dpkgs[dk] = dps; lastDPers[dk] = pickD?.pkg || dps[0]; return pickD?.call || 'zone';
  };
  // GK-47 the timeline: the offence sends its men on; the defence sees them and matches them (the package whose best call
  // is worth most against what that personnel runs here, GK-27/GK-32); the offence, seeing the package, settles its
  // call from its own men; the defence calls from its package; both set, the audibles, the snap
  const defPkg = (S, opers, canSub) => { const dk = 1 - off; if (!canSub && lastDPers[dk]) return lastDPers[dk]; defCall(S, opers, true); return lastDPers[dk]; };
  // the call the defence plays once the line is done: the sheet's own of that family, else the book's in its personnel
  const defDesignFor = (dk, fam) => { const sh = sheets[dk] || [], dps = dpkgs[dk]; if (sh.some((x) => x.call === fam)) return sh.find((x) => x.call === fam); const ok = defenceBook().filter((x) => x.call === fam && dps.includes(x.pkg)); return ok.length ? rng.pick(ok) : rng.pick(defenceBook().filter((x) => x.call === fam && fillDef(dk, x.pkg))) || null; }; // (none of that family in the package: the call is the family's, whatever comes on for it) // (a check at the line stays in the package on the field)
  const DEF_BOOK_KEYS = Object.keys(DEF_BOOK);
  // GK-15 the side a play goes to: the field's choice (the wide side against the boundary, by how much wider it is)
  const sideOf = () => { const wideSide = w < MID ? 1 : w > MID ? -1 : 0; if (!wideSide) return trialOf(rng, T, 'side', thing('field', 0.5), thing('field', 0.5)).res === 'win' ? 1 : -1;
    const room = Math.max(w, WID - w) / WID, r = trialOf(rng, T, 'side', thing('field', room), thing('field', 1 - room)); return r.res === 'win' || r.res === 'hold' ? wideSide : -wideSide; };
  // the call's elements: the play's scheme, personnel and formation from the book, the side, a pass's drop (a step
  // shorter or longer, by the passer's numbers against the down) and its non-read routes (each one's family, by the
  // receiver against his likely cover)
  const FAM = { slant: 'q', hitch: 'q', stick: 'q', cross: 'm', dig: 'm', out: 'm', corner: 'd', post: 'd', go: 'd', seam: 'd', wheel: 'd' }, FAMS = { q: ['slant', 'hitch', 'stick'], m: ['cross', 'dig', 'out'], d: ['corner', 'post', 'go', 'seam', 'wheel'] };
  const callOf = (p) => {
    const cl = { name: p.sim, form: p.form, pers: p.pers, id: p.id, o: p.o, dir: p.design?.dir === 'left' ? -1 : p.design?.dir === 'right' ? 1 : sideOf() };
    if (p.design?.gen) { cl.design = sided(p.design, cl.dir); cl.title = p.name; cl.name = p.concept; cl.formation = p.formation; return cl; } // (GK-23 the book's play, sided for the call)
    if (p.design) { cl.design = p.design; cl.title = p.name; return cl; } // (GK-17 a designed play: its routes as drawn, its drop as drawn)
    const pp = PASSES[p.sim];
    if (pp && !pp.hail && !pp.screen) {
      const dr = trialOf(rng, T, 'side', pl(off, QB), thing('passing', 0.5), 'passing', 'passing'); cl.drop = dr.res === 'win' ? (p.o === 'quick' ? -1 : 1) : dr.res === 'rev' ? (p.o === 'quick' ? 0 : -1) : 0;
      cl.routes = {}; for (const [slot, rt] of Object.entries(pp.routes)) if (FAM[rt] && !pp.reads.includes(+slot)) { const r2 = trialOf(rng, T, 'side', pl(off, +slot), thing('running', 0.5), 'running', 'running'), fam = FAMS[FAM[rt]]; cl.routes[slot] = r2.res === 'win' ? rt : fam[(fam.indexOf(rt) + (r2.res === 'rev' ? 2 : 1)) % fam.length]; }
    }
    return cl;
  };
  // ---- at the line (GK-10): from the set to the snap, both sides read and answer one another, a shoot at a time ----
  // Set, the defence shows a look (disguising its call: the free safety against the passer reading it): read, he knows
  // the call; turned round, he also sees where the blitz comes from; the look sold, he takes it for another; nothing in
  // it, he cannot tell. The centre reads the front (a blitzer against his protecting): read, he slides the protection
  // to it (a back or the end kept in) and the passer has his hot read. The middle backer reads the offence's tells (its
  // line's stances: a run or a pass): read, the defence knows which; turned round, the play itself. Then, while there is
  // time, one man at a time (no lineman) shifts or goes in motion, against the man across from him: man coverage goes
  // with him (so the passer learns it is man), a zone passes him on; the defence reading it hides which (turned round,
  // shows the other), else beaten, his man is late getting set. The passer checks to the play that reads best against
  // what he thinks the defence is, when he thinks the call will not work against it (a roll: mostly a run for a run
  // and a pass for a pass), and the defence, reading his
  // calls (the middle backer against the passer), checks again to meet it; and again, while the play clock lasts. A no
  // huddle snap catches the defence before it is set (the passer against the middle backer): beaten, two of the back
  // seven are not set; nothing in it, one.
  // → { o, d, cl, pre: [{ s (seconds before the snap), dur, kind, who (a place: the offence's 0 … 10, the defence's 11 …
  // 21), res, … }], ctx (the engine's: GM-29) }
  // GK-28 the audible: a play on the sheet drawn against what he reads, run from the formation he is in (the same
  // concept from here, if the book has it); else any play of the book from this formation the defence he reads does
  // not counter
  const audible = (S, p0, thinks) => {
    if (!p0.formation) return null; const book = playbook(), here = (c) => book.find((x) => x.concept === c && x.formation === p0.formation && x.design?.strong === p0.design?.strong) || book.find((x) => x.concept === c && x.formation === p0.formation);
    for (const a of sheets[off] || []) { if (a.id === p0.id || !a.concept || countered(a, thinks)) continue; const x = here(a.concept); if (x && !countered(x, thinks) && fits(x, S)) return x; }
    const alt = book.filter((x) => x.formation === p0.formation && x.id !== p0.id && fits(x, S) && !countered(x, thinks)), best = alt.filter((x) => callBeats(x.id, thinks));
    return (best.length ? rng.pick(best) : alt.length ? rng.pick(alt) : null); };
  const COVER_OF = { [RB]: 15, [WR1]: 18, [WR2]: 19, [WR3]: 21, [TE]: 16 }, MLB = 16, FS = 20;
  const MAN = new Set(['box', 'man', 'blitz']);
  const presnap = (S, p0, d, hail) => {
    const k = off, dk = 1 - k, sh = (a, ta, b, tb) => shoot1(rng, T, pl(a < D ? k : dk, a < D ? a : a), ta, pl(b < D ? k : dk, b), tb, num(a < D ? k : dk, a), num(b < D ? k : dk, b));
    const sees = (r) => r.res !== 'win'; // (MX-5 a read: lost to it, he is fooled; escaped, he is not, only slower to it; countered, he is through it and ahead)
    let play0 = p0, cl = callOf(p0), o = p0.o; const pre = [], ctx = { dir: cl.dir, drop: cl.drop, routes: cl.routes, design: cl.design }, total = Math.max(0, setPc - pc);
    let s = total; const at = (kind, dur, o2) => { const x = { s: Math.round(s * 10) / 10, dur, kind, ...o2 }; pre.push(x); s = Math.max(0, s - dur); return x; };
    if (hail) return { o, d, cl, pre, ctx, play: play0 };
    let thinks = null, knowsRun = null;
    // the look, the front, the tells
    const look = sh(FS, 'defending', QB, 'reading'); thinks = sees(look) ? d : look.res === 'win' ? rng.pick(DEFS.filter((x) => x !== d && x !== 'prevent')) : null;
    at('look', 1.2, { who: FS, res: look.res }); s = Math.max(0, s - 0.4 - rng.next() * 0.8);
    if (d === 'blitz') { const c = sh(15, 'defending', 8, 'reading'); if (sees(c) || look.res === 'rev') { ctx.hot = true; const keep = [RB, TE].find((x) => !(cl.design?.pass?.reads || PASSES[cl.name]?.reads || []).includes(x)); if (keep != null && !RUNS.has(o)) ctx.keep = keep; } at('slide', 1.2, { who: 8, res: c.res }); }
    const tell = sh(7, 'blocking', MLB, 'reading'); if (sees(tell)) knowsRun = RUNS.has(o);
    // (the defence meeting a call it has read: a call of its book that counters it, if it has one that fits)
    const counter = (pp) => { const ok = DEF_BOOK_KEYS.filter((x) => defFits(x, S) && countered(pp, x)); return ok.length ? ok[rng.int(ok.length)] : d; };
    const ofKind = (run) => { const ok = DEF_BOOK_KEYS.filter((x) => defFits(x, S) && (run ? DEF_BOOK[x] === 'pow' || x === 'zone' : DEF_BOOK[x] !== 'pow')); return ok.length ? ok[rng.int(ok.length)] : d; };
    if (knowsRun != null && s > 2) { const d0 = d; d = tell.res === 'rev' ? counter(play0) : ofKind(knowsRun); if (d !== d0) at('dcheck', 1.6, { who: MLB, res: tell.res, from: d0, to: d }); }
    // the shifts, one man at a time, while there is time; the checks; then a man sent in motion, going at the snap
    const where = { [RB]: null, [WR1]: null, [WR2]: null, [WR3]: null, [TE]: null }, home = { [RB]: MID, [WR1]: MID - 17, [WR2]: MID + 17, [WR3]: MID - 9, [TE]: MID + 4.6 };
    const spotW = (mv) => (cl.design?.spots?.[mv] ? w + cl.design.spots[mv][1] : null); // (GK-21 where the formation has him)
    const move = (mv, motion, toW = null) => {
      const cov = COVER_OF[mv], r = sh(mv, 'running', cov, 'reading'), from = where[mv] ?? spotW(mv) ?? w + (home[mv] - MID), side = from < w ? -1 : 1;
      const to = toW != null ? toW : mv === RB ? w + (from > w ? -14 : 14) : mv === TE ? w - (from - w) : motion ? w - side * 3 : w - side * (mv === WR3 ? 9 : 12);
      where[mv] = clamp(to, 2, WID - 2); ctx.align = { ...ctx.align, [mv]: where[mv] };
      const man = MAN.has(d), shows = r.res === 'hold' ? null : r.res === 'rev' ? !man : man; if (shows != null && !thinks) thinks = shows ? 'man' : 'zone'; // (shows: what the coverage showed with him, true: man)
      if (r.res === 'win') ctx.unset = [...(ctx.unset || []), cov - D];
      if (motion) { s = Math.min(s, 2.2); ctx.motion = { slot: mv, dir: Math.sign(where[mv] - from) || 1 }; }
      at(motion ? 'motion' : 'shift', motion ? 2.2 : 2.6, { who: mv, res: r.res, from, to: where[mv], cov, shows }); s = Math.max(0, s - (motion ? 0 : 0.5 + rng.next()));
    };
    const mover = (n) => rng.weighted([-1, RB, WR1, WR2, WR3, TE], (x) => (x < 0 ? 1 + n : FB_FORMS.has(cl.form) && (x === WR3 || x === RB) ? 0 : x === WR3 || x === TE ? 0.35 : 0.2)); // (in the I and the jumbo the backs stay put)
    const gen = () => !!cl.design?.gen; // (GK-28 the book's plays: their motion is their own, no shifts made up at the line)
    if (!gen()) for (let n = 0; n < 2 && s > 6; n++) { const mv = mover(n); if (mv < 0) break; move(mv, false); }
    // the checks, back and forth (only out of a call he thinks will not work against what he thinks it is)
    // (GK-14 at the line: he checks out of a call he thinks the defence he sees counters, by the same tree as the call:
    // the down now saying what he sees, his personnel fixed, flipped to its counter or the next on his list)
    for (let n = 0; n < 3 && thinks && countered(play0, thinks) && s > 3; n++) {
      const chk = play0.design?.pre?.checks?.[thinks], was = o, playWas = play0.id, p2 = (chk && playOf(`dz/${chk}`)) || audible(S, play0, thinks) || (play0.formation ? play0 : pickPlay(S, k, ALL1(DEF_BOOK[thinks]), play0.pers, null)); // (GK-17 a designed play's own check against the defence he sees; GK-28 the sheet's play drawn against it, from this formation; or the book's)
      if (p2.id === play0.id) break;
      play0 = p2; o = p2.o; cl = callOf(p2); Object.assign(ctx, { dir: cl.dir, drop: cl.drop, routes: cl.routes, design: cl.design }); if (ctx.keep != null && RUNS.has(o)) delete ctx.keep;
      const r = sh(QB, 'passing', MLB, 'reading'); at('check', 2, { who: QB, res: r.res, from: was, to: o, thinks, fromP: playWas, toP: play0.id }); s = Math.max(0, s - 0.3 - rng.next() * 0.6);
      if (sees(r) && s > 1.6) { const d0 = d; d = counter(play0); if (d !== d0) { at('dcheck', 1.6, { who: MLB, res: r.res, from: d0, to: d }); const again = sh(FS, 'defending', QB, 'reading'); thinks = sees(again) ? d : null; } else break; } else break;
    }
    const mo = cl.design?.pre?.motion; // (GK-28 the play's own motion, if the clock leaves time for it; the jet's man to the ball for the handoff)
    if (gen()) { if (mo && s > 2.4) move(mo.slot, true, mo.jet ? w + (mo.dir ?? cl.dir) * 0.6 : null); else if (mo) ctx.skipped = mo.slot; } // (no time for it: snapped without it)
    else if (s > 2.4) { const mv = mover(0); if (mv >= 0) move(mv, true); }
    // the quick snap
    if (tempo === 'nohuddle' || tempo === 'hurry') { const r = sh(QB, 'passing', MLB, 'reading'), n = r.res === 'win' ? 2 : r.res === 'nil' ? 1 : 0; if (n) { const back = [15, 16, 17, 18, 19, 20, 21].filter((x) => !(ctx.unset || []).includes(x - D)); for (let j = 0; j < n; j++) ctx.unset = [...(ctx.unset || []), back.splice(rng.int(back.length), 1)[0] - D]; at('quick', 0.6, { who: QB, res: r.res, n }); } }
    if (ctx.unset) ctx.unset = [...new Set(ctx.unset)];
    // (the clock stopped and the call the one they want: nothing to wait for, so the ball is snapped now, not in the
    // play clock's last seconds as it would be with the clock running)
    // (WN-4 with the clock stopped there is nothing to wait for, whatever the tempo: the snap comes once they are set and
    // done at the line, after the cadence, not when the play clock runs down)
    if (!ran && s > 1.5) { const cut = Math.round(s - 1 - rng.next()); if (cut > 0) { pc = Math.min(39, pc + cut); for (const x of pre) x.s = Math.max(0, Math.round((x.s - cut) * 10) / 10); } }
    return { o, d, cl, pre, ctx, play: play0 };
  };
  // ---- the play (GR-6) ----
  const D = 11, OFF_ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], DEF_ALL = OFF_ALL.map((i) => i + D); // (the defence's first place in a squad)
  const RET_UNIT = [RB, WR1, WR2, TE, 15, 16, 17, 20, 21, 18], COVER_UNIT = [18, 19, 20, 21, 15, 16, 17, TE, WR1, WR2];
  const HITS = new Set(['tackle', 'sack', 'pancake', 'strip', 'fumble', 'ram', 'rollup']), TAKEN_DOWN = new Set(['tackle', 'sack', 'strip', 'fumble']), CALLED = new Set(['divemiss', 'tuck', 'awaystep', 'ram', 'sure', 'grab', 'helps', 'duress', 'reachqb', 'lunge', 'reach', 'pileup', 'bump', 'collide', 'rushbeat', 'readr', 'hot', 'greendog', 'tackle', 'sack', 'strip', 'fumble', 'int', 'recover', 'pancake', 'shed', 'beat', 'stoned', 'escape', 'stepup', 'hurry', 'tip', 'slide', 'check', 'adjust', 'close', 'slip', 'open', 'jumped', 'scramble', 'stumble', 'armhit', 'timing', 'hurried', 'drill', 'qbeye', 'press', 'endreads', 'doubt', 'dread']);
  const at = (d, ww) => [Math.round(d * 10) / 10, Math.round(clamp(ww, -1, WID + 1) * 10) / 10];
  // a snap played out (Stage 23): the call's play, the twenty-two at their numbers, each man's edge, legs and mood
  // folded into his (ctx.num); every man tires by his part in it, every hit can hurt either man (GR-20)
  // (a draw on a passing down: the inside run that looks like a pass, GK-1)
  const play = (o, dc, form, yl0 = yl, S = null, cl = null, pctx = {}) => {
    const k = off, dk = 1 - k, name = cl?.name ?? (S?.hail ? 'hail' : PLAYS_OF[o][0]);
    // (the clock as each side wants it, GK-6: the side chasing gets out of bounds, the side protecting stays in; their
    // defences the other way round)
    const clock = S?.chase ? 'out' : S?.protect ? 'in' : null, dclock = S?.protect ? 'stop' : S?.chase ? 'keep' : null;
    const r = playSnap({ rng, T, ...pctx, pre: S?.pre, play: name, def: dc, yl: yl0, w0: w, form, pers: cl?.pers ?? '11', clock, dclock, down, togo, need: down >= 3 && (hurry || tempo === 'hurry' || lead(k) < 0) /* (GM-13h on third or fourth down behind, or in the hurry-up: the drive has to go on) */, hail: !!S?.hail, off: Array.from({ length: 11 }, (_, i) => pl(k, i)), dfn: Array.from({ length: 11 }, (_, i) => pl(dk, D + i)),
      num: (side, i) => num(side ? dk : k, i), legs: (side, i) => legs(side ? dk : k, i), disc: (side, i) => discOf(side ? dk : k, i), lite, ...(globalThis.SNAPLOG ? { log: (globalThis.LASTLOG = []) } : {}) }); /* (a read-out's hook: every roll of the snap kept, PS-3) */
    const sideOf = (i) => (i < D ? k : dk);
    // PU-3 a snap's work: a quiet snap costs a little; hard running (his ground at more than six-tenths of his top speed)
    // and every contact he was in (a block, a rush, a tackle) cost more; his stamina how much of it he feels (tire)
    if (r.work) for (const [i, [hard, tug]] of r.work.entries()) tire(i < D ? k : dk, [i], (T.snapTire ?? 0.003) + (T.runTire ?? 0.00085) * hard + (T.tugTire ?? 0.00175) * tug);
    else { tire(k, OFF_ALL, 0.008); tire(dk, DEF_ALL, 0.008); }
    // PU-3 the men off the field get their wind back (the other unit's places and everyone not on)
    { const back = T.sideRest ?? 0.01; for (const i of DEF_ALL) wind[k][i] = Math.min(1, wind[k][i] + back); for (const i of OFF_ALL) wind[dk][i] = Math.min(1, wind[dk][i] + back); for (const M of windMan) for (const [i, x] of M) M.set(i, Math.min(1, x + back)); }
    for (const m of r.moves) if (m.by >= 0 && m.of >= 0 && HITS.has(m.kind)) { if (TAKEN_DOWN.has(m.kind)) { tire(sideOf(m.by), [m.by], T.hitTire ?? 0.012); tire(sideOf(m.of), [m.of], T.hitTire ?? 0.012); } hitBy(m, (i) => sideOf(i), (i) => i); } // (PU-3 a man taken down, and the man who took him: a block's pancake or ram is its contact, counted with the snap's work)
    if (r.states) r.states = r.states.map((x) => x.join(''));
    return r;
  };
  // ---- injuries (GR-20, GR-20a): who is hurt is how he was hit. Few hits can hurt anyone (the 'hurt' matchup: he is
  // hurt only when he loses every phase of it, its force by how the hit happened); what is hurt is where it hit him,
  // and how long he is out is what is hurt (with a little give either way):
  //   a low tackle at speed, or a man in a block rolled up by a pile going down: the knee or the ankle, his legs, out
  //   for weeks (a knee at full speed can be the season);
  //   a big hit or two men running into each other: the head, a concussion check (off for a series while the trainers
  //   look at him; then a matchup, the hit against him, says whether he has one: back in, or out the rest of the game
  //   and the next one at least);
  //   a sack: the shoulder (the throwing arm), a game or a few weeks;
  //   the rest (a strip, a pancake, a wrap-up): a hand, the ribs, a stinger: a few snaps.
  // → hurt: [k, place, { part, force, v }]
  const hit = (k, i, how) => { if (i >= 0 && BENCH_FOR[i] >= 0 && wins(tr('hurt', thing('tackling', how.force), pl(k, i), null, 'carrying', 1, (0.7 + 0.3 * pl(k, i).stam) * (0.6 + 0.4 * legs(k, i))))) hurt.push([k, i, how]); };
  const hitBy = (m, sideOf, place) => {
    const v = m.v ?? 5, fast = clamp((v - 5) / 4, 0, 1), how = (part, force) => ({ part, force: clamp(force, 0.1, 0.95), v });
    if (m.kind === 'tackle') {
      if (m.low && fast > 0) hit(sideOf(m.of), place(m.of), how('knee', 0.45 + 0.4 * fast)); // (taken low at speed: his legs)
      else if (m.hit) hit(sideOf(m.of), place(m.of), how('head', 0.5 + 0.2 * fast)); // (PI-1 the man hit; the man hitting braced for it)
      else hit(sideOf(m.of), place(m.of), how('body', 0.3));
    } else if (m.kind === 'ram') { hit(sideOf(m.of), place(m.of), how('head', 0.45 + 0.04 * v)); hit(sideOf(m.by), place(m.by), how('head', 0.45 + 0.04 * v)); }
    else if (m.kind === 'rollup') hit(sideOf(m.of), place(m.of), how(fast > 0.3 ? 'knee' : 'ankle', 0.5 + 0.3 * fast));
    else if (m.kind === 'sack') hit(sideOf(m.of), place(m.of), how('shoulder', 0.45));
    else hit(sideOf(m.of), place(m.of), how(m.kind === 'pancake' ? 'body' : 'hand', 0.25));
  };
  const SEASON_WEEKS = 17;
  // GT-9 a man's backup: the depth chart's next at his position group (an end's the next end, else a receiver) who is not
  // on the field already, the first six first as they always were
  const backupOf = (k, i) => { const R = rosterOf(k), g = GROUP(R[lu[k][i]]?.pos || GRID[teams[k] % GRID.length].squad[i]?.pos || ''), want = g === 'te' ? ['te', 'wr'] : [g];
    for (const gg of want) for (let j = 0; j < R.length; j++) if (GROUP(R[j].pos) === gg && !lu[k].includes(j) && !hurtNow[k].has(j)) return j; return -1; }; // (the next healthy man of his group not on, the squad's or the bench's; the next snap's fill puts the best fit in, PU-1)
  const injuries = () => {
    const got = new Set();
    for (const [k, i, how = { part: 'body', force: 0.3, v: 5 }] of hurt.splice(0)) {
      if (got.has(`${k}:${i}`)) continue; got.add(`${k}:${i}`);
      const sub = backupOf(k, i); if (sub < 0) continue; // (PI-1 a man off the bench can be hurt as anyone on) // (GT-9 the next healthy man at his position not already on; none: he plays through it)
      const who = lu[k][i], part = how.part, fast = clamp((how.v - 5) / 4, 0, 1), give = rng.next(); // (give: the little either way in how bad it is)
      let sev = 'plays', plays = 0, weeks = 0, check = false, conc = false;
      if (part === 'head') { check = true; conc = wins(tr('concussion', thing('tackling', how.force), pl(k, i), null, 'carrying', 1, 1.1)); /* (PI-1 its own check) */ if (conc) { sev = 'weeks'; weeks = 1 + Math.floor(give * 2); } else { plays = 3 + Math.floor(give * 4); } }
      else if (part === 'knee') { sev = 'weeks'; weeks = Math.max(1, Math.round(2 + fast * (SEASON_WEEKS - 2) * (0.5 + give * 0.5))); }
      else if (part === 'ankle') { sev = give < 0.35 ? 'game' : 'weeks'; weeks = sev === 'weeks' ? 1 + Math.floor(give * 4) : 0; }
      else if (part === 'shoulder') { sev = give < 0.5 ? 'game' : 'weeks'; weeks = sev === 'weeks' ? 1 + Math.floor(give * 6) : 0; }
      else { plays = 2 + Math.floor(give * 6); }
      if (sev === 'plays') plays = Math.max(2, plays);
      hurtNow[k].add(who); seatMan(k, i, sub); running = false; if (sev === 'plays') outFor[k].set(i, { who, plays });
      fin(push('inj', { team: k, slot: i, who, sub, sev, plays, weeks, part, check, conc, rt: 3 }));
    }
  };
  // a snap played: each man off for a few snaps is one nearer coming back (GR-20)
  const healing = () => { for (const k of [0, 1]) for (const [i, o] of outFor[k]) if (--o.plays <= 0) { outFor[k].delete(i); hurtNow[k].delete(o.who); const sub = lu[k][i]; seatMan(k, i, o.who); wind[k][i] = Math.max(wind[k][i], 0.85); fin(push('back', { team: k, slot: i, who: o.who, sub, rt: 1.5 })); } };
  // ---- the penalties (GR-10): who draws one, by his discipline, legs and the side's mood ----
  // MX-21 a matchup outside a snap: k's man i (a squad place) against side j's man (or a thing)
  const tr = (kind, A, B, ta, tb, na = 1, nb = 1) => trialOf(rng, T, kind, A, B, ta, tb, na, nb), wins = (r) => r.res === 'win' || r.res === 'through';
  const retOf = (side) => (['carrying', 'catching'].reduce((a, sk) => a + (pl(side, WR3).sk?.[sk]?.agi ?? 0.5) - (pl(side, 19).sk?.[sk]?.agi ?? 0.5), 0) >= 0 ? WR3 : 19); // (the better of the two returners)
  // ---- the kicks ----
  // MX-21 a kick at the posts: the kicker against the kick (its distance his numbers have to beat); missed only when
  // the kick counters him (short, hooked, pushed, off the upright), not when nobody wins it. f: his numbers as he
  // comes into it (iced)
  // (MX-2 a kick is the kicker's kicking, made from his leg and his aim and trained: its speed how far it goes in a line,
  // its power how high it hangs (MX-1); the leg read on its own had left the kicking skill out of the kick)
  const kickSpd = (p) => p?.sk?.kicking?.spd ?? p?.leg ?? 0.5, kickPow = (p) => p?.sk?.kicking?.pow ?? p?.leg ?? 0.5;
  const kickGood = (k, dist, f = 1) => tr('fieldGoal', pl(k, K_AT), thing('kicking', clamp((dist - 18) / 45, 0.05, 0.98)), null, null, f).res !== 'rev';
  // a return (GM-19): the receiving side's return unit (the returner first) against the kicking side's cover unit,
  // played by the engine from the catch. → { start (the receiving side's yard line where it ends), ret (the ball's path
  // after the catch: [[tt, yard line, w] …], from at0, the seconds into the kick it is caught), by (the tackler), td
  // (true: the returner's; 1: the cover's, off a fumble), fum (the cover has it), nw, tt }; the event keeps the
  // engine's tracks and who each is (e.rix: the two units' squad places)
  // GK-35 what a special teams staff reads (its lead, how late it is, how bold it is; the down and the field), and a bold
  // call's read of the other staff (the call matchup: the staff's aggression against an even read)
  const lateNow = () => { const mins = left() / 60; return q >= 5 ? 1 : q === 4 ? clamp(1 - mins / 8, 0, 1) : q === 2 ? clamp(1 - mins / 2, 0, 1) * 0.6 : 0; };
  const stS = (k) => ({ lead: lead(k), late: lateNow(), aggr: TM[k].aggr, togo, yl: k === off ? yl : 100 - yl });
  const bold = (k) => () => [0, 1].every(() => trialOf(rng, T, 'call', thing('calling', TM[k].aggr), thing('calling', 0.5), 'calling', 'calling').res === 'win'); // (the nerve for it, and the look it needs: both)
  let stCalls = {}, forcePlay = null;
  const kickReturn = (e, rk, kk, kind, land, rw, los, at0, gap = null, how = {}) => {
    const who = retOf(rk), offIx = [who, ...RET_UNIT.filter((i) => i !== who)].slice(0, 11), dfnIx = [kind === 'punt' ? P_AT : K_AT, ...COVER_UNIT];
    const r = playSnap({ rng, T, play: 'return', def: 'zone', yl: land, w0: rw, form: 'gun', kick: { kind, land, w: rw, los, gap, ...how }, off: offIx.map((i) => pl(rk, i)), dfn: dfnIx.map((i) => pl(kk, i)),
      num: (side, i) => (side ? num(kk, dfnIx[i - D]) : num(rk, offIx[i])), legs: (side, i) => (side ? legs(kk, dfnIx[i - D]) : legs(rk, offIx[i])), lite });
    const place = (i) => (i < D ? offIx[i] : dfnIx[i - D]), sideOf = (i) => (i < D ? rk : kk);
    for (const m of r.moves) if (m.by >= 0 && m.of >= 0 && HITS.has(m.kind)) hitBy(m, sideOf, place);
    const lost = r.poss === 1, d = r.td === 0 ? 100 - land : r.d;
    e.who = who; e.rix = [offIx, dfnIx]; e.moves = r.moves.filter((m) => CALLED.has(m.kind) || m.miss).map((m) => ({ ...m, tt: Math.round((m.tt + at0) * 100) / 100 }));
    if (r.tracks) { e.tracks = r.tracks; e.states = r.states.map((x) => x.join('')); e.links = r.links; e.ball = r.ball; e.aims = r.aims; e.reads = r.reads; e.rings = r.rings; }
    const ret = []; if (r.ball) for (let j = 0; j < r.ball.length; j += 6) ret.push([Math.round(((j / 3) * 0.1 + at0) * 100) / 100, Math.round((land + r.ball[j]) * 10) / 10, r.ball[j + 1]]); else ret.push([at0, land, rw], [at0 + r.tt, land + d, r.w]);
    return { start: clamp(land + d, 1, 99), ret, by: r.tk >= D ? place(r.tk) : -1, td: r.td === 0 ? true : r.td === 1 ? 1 : false, fum: lost, nw: r.w, tt: r.tt };
  };
  const kickoff = (k, kind = 'kick', from = 35) => {
    // GK-35 the kickoff's call and the return's: the return's staff first (the hands team if it expects an onside), the
    // kicking staff answering it (a surprise onside only when it wins the read of theirs)
    const rk = 1 - k, krc = kind === 'kick' ? specialCall('kr', stS(rk), rng) : null, koc = kind === 'kick' ? specialCall('ko', stS(k), rng, krc.id, bold(k)) : null; if (koc?.onside) kind = 'onside';
    const e = push('kick', { off: k, kind, rec: rk, ...(koc ? { st: koc.id, rst: krc.id } : {}) }); let res, land, ret = null, who = retOf(rk), by = -1, td = false, fum = false, start, nw = MID;
    if (kind === 'onside') {
      const got = wins(tr('scramble', pl(k, 19), pl(rk, krc?.hands ? WR1 : koc?.surprise ? 8 : TE))); /* (the hands team's best hands, or whoever is up front when nobody expected it) */ land = 100 - from - 11.5; /* (MX-21 the ball bouncing loose: a man of each side for it) */ res = 'onside';
      e.got = got; e.land = Math.round(land * 10) / 10; e.res = res; e.dt = 4; e.rt = 3.4; tick(4);
      if (got) { off = k; yl = Math.round(100 - land); } else { off = rk; yl = Math.round(land); } down = 1; togo = 10; w = MID; running = false; return fin(e);
    }
    if (kind === 'free') { // after a safety: a punt from the 20 (GR-2b)
      land = clamp(100 - from - (38 + kickSpd(pl(k, P_AT)) * 14 + (rng.next() - 0.5) * 10), 5, 40); res = 'ret';
    } else {
      // (MX-21 the kick: his play against the kick's own going wrong (short, wide, out, hanging); won, where he meant it)
      const K = pl(k, K_AT), kr = tr('kick', K, thing('kicking', 0.4)), by = { pow: 5, agi: 0, spd: -3, tec: 1 }[kr.m] ?? 0, miss = kr.res === 'rev' ? kr.c : null;
      const aim = 100 - from - (52 + kickSpd(K) * 14 + by - (miss === 'pow' ? 12 : miss === 'tec' ? 5 : 0)) + (koc?.aim || 0); // (the receiving side's yard line where it comes down; a sky kick or a squib shorter)
      land = aim; res = aim < 0 ? 'tb' : aim > 20 ? 'short' : 'ret';
      if (miss === 'spd') res = 'oob';
    }
    e.land = Math.round(land * 10) / 10;
    // GR-2c a kick that comes down in the end zone short of the back of it is a live ball: one of the returners goes and
    // gets it (and downs it: the touchback). He reads from where it is coming down whether it will go out the back (his
    // reading: the sharper, the truer, and the nearer the end line the harder to tell); read wrong, he lets it go, and
    // looks again every moment, until he sees it has stayed in, while the cover, free to go once it is down, runs at it.
    // Only a man who keeps getting it wrong all the way until the cover is there loses it: their touchdown.
    if (res === 'tb' && land > -10) { const R = pl(rk, who), tec = R.sk?.reading?.tec ?? 0.5, clear = clamp((land + 10) / 4, 0, 1), seen = land + (rng.next() - 0.5) * 8 * (1 - tec);
      if (seen <= -10) { const cover = (40 - land) / 8.4 - 1; let late = -1; for (let t2 = 0.3; t2 < cover; t2 += 0.3) if (!wins(tr('check', thing('kicking', 0.9 - 0.5 * clear), R, null, 'reading'))) { late = t2; break; } void tec; // (each look a read of his: fooled only while the ball looks like it is going out)
        e.late = late < 0 ? Math.round(cover * 10) / 10 : Math.round(late * 10) / 10; if (late < 0) { res = 'live'; td = 1; } } }
    if (res === 'live') { e.dt = 6; e.rt = 3.4 + e.late + 1.6; start = 0; }
    else if (res === 'tb') { start = from === 50 ? 20 : T.touchback; e.dt = 0; e.rt = 3.2 + (e.late ?? 0); }
    else if (res === 'short' || res === 'oob') { start = T.shortSpot; e.dt = 0; e.rt = 3.2; }
    else { // returned (no fair catch in the landing zone): the return played out (GM-19)
      const kw = koc?.side ? MID + koc.side * 14 : MID + (rng.next() - 0.5) * 12, wall = krc?.reverse ? (kw < MID ? 1 : -1) : krc?.wall || 0; // (directional to a side; the wall the return sets, the reverse back across)
      const r = kickReturn(e, rk, k, kind === 'free' ? 'punt' : 'kick', land, kw, kind === 'free' ? 100 - from : 0, 3.4 + (koc?.hang || 0), null, { close: koc?.close || 0, wall });
      ({ start, ret, by, td, fum, nw } = r); e.dt = Math.round(3 + r.tt); e.rt = 3.4 + r.tt;
    }
    Object.assign(e, { res, ret, who: e.who ?? who, by, td, fum }); tick(e.dt);
    off = rk; running = false;
    if (td === 1) { off = k; yl = 100; e.next = k; points(k, 6); ST[k].td++; fin(e); return tryAfter(k, e); } // (fumbled, and the cover took it in)
    if (td) { yl = 100; e.next = rk; points(rk, 6); ST[rk].td++; fin(e); return tryAfter(rk, e); }
    start = Math.round(start); if (fum) { off = k; yl = 100 - start; } else yl = start;
    down = 1; togo = Math.min(10, 100 - yl); w = hashOf(nw); return fin(e);
  };
  // the try after a touchdown (GR-11): the kick from the 15, or one play from the 2
  const tryAfter = (k, scored) => {
    if (over) return scored;
    const behind = -lead(k), lateGame = q >= 4 && left() < 600, chart = [2, 5, 9, 10, 12].includes(behind) && lateGame, goTwo = chart || TM[k].aggr >= T.twoAggr || (q >= 5); // (the chart, or a side bold enough always to)
    off = k; down = 1; togo = 2;
    if (!goTwo || q >= 5) {
      const good = kickGood(k, 33), e = push('fg', { kind: 'pat', off: k, yl: 85, dist: 33, good, rt: 3.6, pc: 6 + (Math.round(t * 7) % 10) }); // (the play clock come down through the celebration and the look at it)
      if (good) points(k, 1); ps(k, K_AT).xp += good ? 1 : 0; ps(k, K_AT).xpa++; fin(e);
    } else {
      // (the try for two from the 2: a down and two to go at the goal line, called from the book as any down is)
      yl = 98; const S2 = { m: lead(k), late: 0, zone: 'red', protect: false, chase: false, down: 3, togo: 2, yl: 98 }, p2 = offCall(S2), cl2 = callOf(p2), d = defCall(S2), e = push('snap', { o: p2.o, def: d, try: true, form: p2.form, play: p2.sim, pers: p2.pers, pid: p2.id, yl: 98, down: 1, togo: 2 });
      for (const [place, idx] of fillOff(k, p2) || []) { subs.push([k, +place, lu[k][place]]); seatMan(k, +place, idx); }
      const dd2 = defDesignFor(1 - k, d); if (dd2) { e.dplay = dd2.id; e.dpers = dd2.pkg || 'base43'; for (const [place, idx] of fillDef(1 - k, dd2.pkg || 'base43', d === 'box' ? 'vsRun' : 'vsPass') || []) { subs.push([1 - k, place, lu[1 - k][place]]); seatMan(1 - k, place, idx); } } // (GL-8 the defence's call on the try, its package's men on, as on any snap)
      e.lu = lu.map((x) => x.slice());
      let r; try { r = play(p2.o, d, p2.form, 98, null, cl2, { dir: cl2.dir, drop: cl2.drop, routes: cl2.routes, design: cl2.design, ddesign: dd2 }); } finally { while (subs.length) { const [k2, place, was] = subs.pop(); seatMan(k2, place, was); } /* (PU-3 each man back where he was with his own wind) */ }
      Object.assign(e, outcome(r)); e.rt = r.tt + 0.6;
      e.good = r.poss === 0 && (r.res === 'td' || (r.res !== 'inc' && r.res !== 'sack' && r.d >= 2));
      if (e.good) points(k, 2); fin(e);
    }
    if (q >= 5 && otDone()) { over = true; return ev.at(-1); }
    yl = 0; return kickoff(k);
  };
  // overtime (GR-19): after both sides have had the ball, the next score ends it; after any score, if both have had it
  const otDone = () => q >= 5 && otPoss[0] >= 1 && otPoss[1] >= 1 && score[0] !== score[1];
  // ---- a snap ----
  // GM-9d the fullback: in the I and the jumbo the slot's place is the bench back's for the snap (his lines, his look),
  // the slot back again after it
  const subs = [], lastPers = [null, null];
  const snap = () => { try { snap0(); } finally { while (subs.length) { const [k2, place, was] = subs.pop(); seatMan(k2, place, was); } /* (PU-3 each man back where he was with his own wind) */ } };
  const snap0 = () => {
    // the timeouts (GR-18): the defence stopping the clock late, the offence saving time, or getting out of a bad call
    const k = off, dk = 1 - k, mins = left() / 60, h2 = q === 2 || q === 4;
    if (running && h2 && mins < 2.5 && tos[dk] > 0 && lead(dk) < 0 && lead(dk) >= -16) { tos[dk]--; running = false; fin(push('to', { team: dk, why: 'clock' })); }
    else if (running && h2 && mins < 0.9 && tos[k] > 0 && lead(k) <= 0) { tos[k]--; running = false; fin(push('to', { team: k, why: 'clock' })); }
    // kneel (GR-17): ahead, the clock able to run out before the other side gets it back
    const canKneel = (q === 4 || q >= 5) && lead(k) > 0 /* (WN-8: not to end the first half: there only the next rule, in its own end with seconds left; the win probability caught a side kneeling at the 3) */ && left() <= (5 - down) * 40 - tos[dk] * 40 + 2 && down <= 3;
    if (canKneel || (q === 2 && lead(k) >= 0 && left() < 25 && yl < 60 && down <= 3 && running)) {
      const e = push('snap', { o: 'kneel', def: 'zone', pc, ran, form: 'under', res: 'kneel', yds: -1, car: QB, path: [[0, ...at(-1, w)], [1, ...at(-1.5, w)]], rt: 1.6 });
      yl -= 1; tick(2); running = true; down++; togo++; if (down > 4) { fin(e); turnover(100 - yl); return; } fin(e); return;
    }
    mood[0] *= T.moodFade; mood[1] *= T.moodFade;
    hurry = (lead(k) < 0 && ((q === 4 && mins < 4) || (q >= 5))) || (q === 2 && mins < 2 && yl < 85);
    // GK-6 chasing late: a timeout after a big first down while the clock runs
    if (running && h2 && mins < 2 && lead(k) < 0 && tos[k] > 0 && ev.at(-1)?.first) { tos[k]--; running = false; fin(push('to', { team: k, why: 'clock' })); }
    // GK-9 the last play of a half: in range, the kick (to win, tie or for three at the half), on any down; out of it,
    // and needing a touchdown or with nothing to lose at the half, the heave to the end zone
    const lastPlay = (q === 2 || q === 4) && left() <= T.lastPlay, fgD = 100 - yl + 17, fgIn = fgD <= T.fgRange + kickSpd(pl(k, K_AT)) * 8;
    if (lastPlay && fgIn && down <= 4 && (q === 2 ? lead(k) > -99 : lead(k) <= 0 && lead(k) >= -3)) return fieldGoal(fgD);
    const hail = lastPlay && !fgIn && yl >= 40 && (q === 2 || (lead(k) <= 0 && lead(k) >= -8));
    // GK-8 the spike: chasing with the clock running and no timeout to stop it, the ball snapped and thrown straight
    // into the ground (a down for the stopped clock)
    if (hurry && running && !hail && !lastPlay && tos[k] === 0 && left() <= T.spikeSecs && left() > 4 && down <= 2 && (q === 2 || lead(k) <= 0)) {
      const e = push('snap', { o: 'spike', def: 'zone', pc, ran, form: 'under', res: 'inc', kind: 'spike', yds: 0, car: QB, rt: 1.4 });
      ps(k, QB).att++; tick(1); running = false; down++; fin(e); return;
    }
    // fourth down (GR-8)
    if (down === 4) {
      const dist = 100 - yl + 17, inRange = dist <= T.fgRange + kickSpd(pl(k, K_AT)) * 8, behind = -lead(k), endGame = q >= 4 && mins < 3;
      const goFor = (togo <= 2 && yl > 40 && TM[k].aggr >= T.goAggr) || (endGame && behind > 0 && !(inRange && behind <= 3)) || (togo <= 1 && yl > 55 && TM[k].aggr >= T.goAggr * 0.6); // (a side bold enough goes for it short; any side, behind late)
      // GK-35 the kicking unit's call and the return's (or the block's): a fake when its staff wins the read of a return
      // team not playing safe; the fake is a snap, the punt or the kick team's men in the up-back's set
      if (!goFor) { const unit = inRange ? 'fg' : 'pt', rc = specialCall(inRange ? 'fgb' : 'pr', stS(1 - k), rng, null, bold(1 - k)), mc = specialCall(unit, stS(k), rng, null, () => !rc.safe && bold(k)()); stCalls = { [unit]: mc, [inRange ? 'fgb' : 'pr']: rc };
        if (mc.fake) forcePlay = { play: playOf(mc.fake === 'run' ? 'bk/insideZone/gunSplit' : 'bk/slantFlat/gunSplit'), d: rc.block ? 'blitz' : 'zone', unit: inRange ? 'fg' : 'punt', st: mc.id, rst: rc.id }; }
      if (!goFor && !forcePlay && inRange) { if (endGame && running && behind > 0 && behind <= 3 && tos[k] > 0) { tos[k]--; running = false; fin(push('to', { team: k, why: 'setup' })); } return fieldGoal(dist); } // (the winning kick set up with a timeout)
      if (!goFor && !forcePlay) return punt();
      ST[k].fourthAtt++;
    }
    if (down === 3) ST[k].thirdAtt++;
    // a flag before the snap (GR-10)
    // MX-21 the snap count: the passer's cadence against each man on the line, his own and theirs (a man's discipline,
    // his legs and his mood in his numbers): one who loses every phase of it has moved early
    const flagN = (side, i) => (0.5 + 0.5 * pl(side, i).disc) / (1 + T.tiredFlags * 0.5 * (1 - legs(side, i)) + T.moodFlags * 0.5 * mood[side]);
    let pre = -1, offFoul = false;
    for (const i of [6, 7, 8, 9, 10]) if (wins(tr('cadence', pl(k, QB), pl(k, i), null, null, 1, flagN(k, i)))) { pre = i; offFoul = true; break; }
    if (pre < 0) for (const i of [11, 12, 13, 14]) if (wins(tr('cadence', pl(k, QB), pl(dk, i), null, null, 1, flagN(dk, i)))) { pre = i; break; }
    if (pre >= 0) {
      const kind = offFoul ? 'false' : 'offside', P = PENALTIES[kind], yds = P.yds;
      const side = offFoul ? k : dk, gain = Math.sign(yds) * Math.min(Math.abs(yds), yds < 0 ? Math.floor(yl / 2) : Math.floor((100 - yl) / 2));
      const fe = push('flag', { pen: { ref: offFoul ? 1 : (w > MID ? 3 : 2), ft: 0, kind, team: side, who: pre, yds: gain }, rt: 2 }); // (the down and distance as it was when the flag flew: GB-23)
      yl += gain; togo -= gain; if (togo <= 0) firstDown(); ST[side].pen++; ST[side].penYds += Math.abs(gain); mood[side] = Math.min(1, mood[side] + 0.08);
      fin(fe); running = running && !lateHalf(); admin = true; return; // (GR-10b dead before the snap: the clock as it was, on the ready)
    }
    // the calls, and a timeout to get out of a bad one once they see the defence (GR-18)
    // (GK-16 no huddle: the eleven on the field stay on, so the call is from their personnel; with a huddle, the
    // personnel the play wants comes on)
    const S = situ(); S.hail = hail; S.last = hail; if ((tempo === 'nohuddle' || tempo === 'hurry') && lastPers[k]) S.pers = lastPers[k];
    if (!S.pers && lastPers[k] && S.chase && running && left() < 150) S.pers = lastPers[k]; // (GK-27 the two-minute drill: no time to change the men on the field)
    const fk = forcePlay?.play ? forcePlay : null; forcePlay = null; // (GK-35 a fake: the play is the fake's)
    // GK-47 the offence's men on (the personnel of the play it would call), the defence's to match them, then the offence
    // settles its call against the package it sees, and the defence calls from its package
    let dpkg = null; if (!fk && !hail) { const pers0 = S.pers || offCall(S).pers; dpkg = defPkg(S, pers0, !S.pers); S.persOn = pers0; S.dpkg = dpkg; }
    const p0 = fk ? fk.play : hail ? PLAYBOOK.find((x) => x.hail && persOk(k, x.pers)) || PLAYBOOK.find((x) => x.sim === 'verticals') : offCall(S);
    // GK-27 new men on costs the huddle: the clock runs on a little and they are set later, with less time at the line
    const newPers = !hail && !!lastPers[k] && p0.pers !== lastPers[k]; if (newPers) { if (ran && left() > 3) tick(3); pc = Math.max(1, pc - 3); setPc = Math.max(pc, setPc - 6); }
    const call = presnap(S, p0, hail ? 'prevent' : fk ? fk.d : defCall(S, p0.pers, !S.pers, dpkg), hail || !!fk); let o = call.o, d = call.d, cl = call.cl;
    // (GR-18a no timeout to get out of a call: a staff eats a bad call rather than spend a timeout it may need late)
    // GR-31 the personnel: the bench men the play brings on, for this snap
    for (const [place, idx] of fillOff(k, call.play) || []) { subs.push([k, +place, lu[k][place]]); seatMan(k, +place, idx); } // (GK-30 the formation's men from the depth chart, for this snap)
    lastPers[k] = cl.pers;
    const form = cl.form, checked = call.pre.find((x) => x.kind === 'check');
    const e = push('snap', { o, def: d, form, play: cl.name, pers: cl.pers, pid: cl.id, ...(subs.length ? { subs: Object.fromEntries(subs.map(([, pl2, ]) => [pl2, lu[k][pl2]])) } : {}), hurry, pc, pc0, ran, tempo, ...(newPers ? { newPers: true } : {}), ...(fk ? { fake: fk.unit, st: fk.st, rst: fk.rst } : {}), setPc: Math.round(setPc * 10) / 10, pre: call.pre, ...(checked ? { aud: call.pre.filter((x) => x.kind === 'check')[0].from, dchk: call.pre.some((x) => x.kind === 'dcheck' && x.s < checked.s) } : {}), ...(hail ? { hail: true } : {}), ...(reads[k]?.cx && !fk && !hail ? { cx: reads[k].cx } : {}), ...(!fk && !hail && reads[1 - k]?.P ? { dxr: Math.round(((reads[1 - k].P.in ?? 0) + (reads[1 - k].P.out ?? 0)) * 100) / 100, oxb: Math.round((reads[k]?.P?.box ?? 0) * 100) / 100, oxp: Math.round(((reads[k]?.P?.blitz ?? 0)) * 100) / 100 } : {}) }); /* (GS-7f what each staff expected: the defence its run share, the offence the box and the blitz) */
    // (GK-17 the defence's call as drawn up: one of the designed defences of that family, or the book's own; the same for every team)
    // (GK-25 the defence's call as it plays it: the sheet's call of the family it ended up in, its personnel on for it)
    const ddesign = hail ? null : defDesignFor(1 - k, d); if (ddesign) { e.dplay = ddesign.id; e.dpers = ddesign.pkg || 'base43'; } if (cl.design) e.dz = cl.id; if (cl.formation) { e.formation = cl.formation; e.concept = cl.name; }
    if (ddesign) for (const [place, idx] of fillDef(1 - k, ddesign.pkg || 'base43', d === 'box' ? 'vsRun' : 'vsPass') || []) { subs.push([1 - k, place, lu[1 - k][place]]); seatMan(1 - k, place, idx); } // (GK-31 the package's men from the depth chart)
    e.lu = lu.map((x) => x.slice()); // (who is on for this snap, both sides, place by place: the broadcast names and draws these men, not the base lineup)
    const tw = cl.id ? learnOf(teams[k])?.tweak?.[cl.id] : null; if (tw) e.tweak = tw; // (GK-37 the staff's rework of it, if it has one)
    const r = play(o, d, form, yl, { ...S, pre: call.pre }, cl, { ...call.ctx, ddesign, ...(tw ? { tweak: tw, drop: (call.ctx?.drop ?? 0) + tw.dd } : {}) }); Object.assign(e, outcome(r));
    e.rt = Math.round((r.tt + 0.6) * 100) / 100; // (how long the play takes, as it is seen: to the whistle and a moment after)
    ST[k].plays++;
    let yds = Math.round(r.d), stop = false;
    const endW = r.w, turned = r.poss === 1;
    // the flags (GR-10, GM-17): the ones the matchups drew (a beaten blocker's hold, a hit on the ball before it got
    // there, a hand in the face mask on the tackle), and a defender holding or a late hit on the passer
    let pen = null;
    const pf = (kind) => r.pens.find((x) => x.kind === kind);
    if (pf('hold') && !turned && (yds > 0 || r.res === 'td')) pen = { ...flagOf(pf('hold')), kind: 'hold', team: k, who: pf('hold').who, yds: -Math.min(10, Math.floor(yl / 2)) };
    if (!pen && pf('dpi') && r.res === 'inc') pen = { ...flagOf(pf('dpi')), kind: 'dpi', team: dk, who: pf('dpi').who, yds: Math.max(1, Math.min(Math.round(pf('dpi').at), 99 - yl)) };
    if (!pen && (r.kind === 'sack' || r.moves.some((m) => m.kind === 'hurry'))) { const hm = r.moves.find((m) => m.kind === 'hurried' || m.kind === 'hurry'), hb = hm ? (hm.kind === 'hurried' ? hm.by : hm.of) : -1, by = hb >= 11 && pl(dk, hb).disc < 0.65 && wins(tr('lateHit', pl(dk, hb), pl(k, QB), 'defending', 'passing')) ? hb : -1; /* (MX-21 a late shot: the man who got there after the ball was gone, undisciplined, and his shot won) */ if (by >= 0) pen = { ref: 0, ft: Math.round(((hm?.tt ?? r.tt) + 0.3) * 100) / 100, kind: 'rough', team: dk, who: by, yds: Math.min(15, Math.floor((100 - yl) / 2)) }; }
    if (pen?.who != null && pen.who >= 0) { const side = pen.team, pi = pen.who >= 11 ? pen.who : pen.who; caution[side].set(lu[side][pi], Math.min(0.6, (caution[side].get(lu[side][pi]) ?? 0) + 0.25)); } // (GR-10a flagged once, he backs off it)
    if (!pen && pf('mask') && r.res === 'tackle' && !turned) pen = { ...flagOf(pf('mask')), kind: 'mask', team: dk, who: pf('mask').who, yds: Math.min(15, Math.floor((100 - Math.min(99, yl + Math.max(0, yds))) / 2)) };
    if (!pen && pf('dhold') && r.kind === 'pass' && !turned && (r.res === 'inc' || r.caught) && yds < 10) pen = { ...flagOf(pf('dhold')), kind: 'dhold', team: dk, who: pf('dhold').who, yds: Math.min(5, Math.floor((100 - yl) / 2)) }; // (the cover seen grabbing, GR-10)
    if (pen) { // enforced: the offence's back from the spot of the snap; the defence's on top of the play (from where it ended for a face mask)
      e.pen = pen; ST[pen.team].pen++; ST[pen.team].penYds += Math.abs(pen.yds); mood[pen.team] = Math.min(1, mood[pen.team] + 0.1);
      tick(Math.ceil(r.tt));
      // GR-10b both clocks stop while the flag is sorted out; after it, the game clock starts again on the ready (the
      // play clock from 25) if the play would have left it running (in bounds, not incomplete), late in a half on the snap
      const keep = r.res !== 'inc' && r.res !== 'oob' && r.res !== 'td' && !lateHalf(); admin = true;
      if (pen.team === k) { yl += pen.yds; togo -= pen.yds; e.res = 'pen'; e.yds = pen.yds; running = keep; fin(e); return; }
      const base = pen.kind === 'mask' && (r.res === 'tackle') ? Math.max(0, yds) : 0; yl = Math.min(99, yl + base + pen.yds); e.yds = base + pen.yds; e.res = 'pen';
      if (PENALTIES[pen.kind].first || base + pen.yds >= togo) { firstDown(); ST[k].first++; } else togo -= base + pen.yds; /* (a first down by penalty counts) */ running = keep; fin(e); return;
    }
    // the result (GR-7, GR-9, GR-11, GR-13)
    const thrown = r.kind === 'pass' && !!r.thr;
    // (GS-13 a backward pass is a run: thrown level with or behind where the passer let it go, it counts as a carry for
    // the man it went to, its yards rushing, never an attempt or a catch)
    const bw = thrown && r.thr.tgt >= 0 && r.thr.res !== 'away' && r.thr.to[0] <= r.thr.from[0]; if (bw) e.bw = true;
    if (thrown && !bw) { ps(k, QB).att++; if (r.thr.tgt >= 0) ps(k, r.thr.tgt).tgt++;
      if (r.thr.tgt >= 0) { if (r.thr.pl === 'win') ps(k, QB).plw++; if (r.thr.on === false) ps(k, QB).plo++; /* (OS-2r placed: the passer won the placement against the man on it; off: not on the man) */
        if (r.thr.cv >= D) { const c = ps(dk, r.thr.cv); c.tgtA++; if (r.caught) { c.cmpA++; c.ydsA += Math.round(r.d); if (r.td === 0) c.tdA++; } if (r.thr.res === 'int') c.intA++; } } }
    // (OS-2r the protection on a drop-back: each lineman on it his snap, the clean time to the first pressure; a pressure
    // or a sack given up, the blocker the rusher beat; every blocker's block steps, won, lost and downhill; his pancakes)
    if (r.kind === 'pass' || r.kind === 'sack' || r.kind === 'scramble') { for (let i = 0; i < D; i++) if (OLPOS.has(pl(k, i)?.pos)) { const x = ps(k, i); x.pst++; x.pkt += Math.round(Math.min(6, r.pocket ?? 0) * 10); }
      for (const b of r.pa || []) if (b >= 0 && b < D) ps(k, b).pa++; if (r.kind === 'sack' && r.sa >= 0 && r.sa < D) ps(k, r.sa).sa++; }
    (r.bk || []).forEach((b, i) => { if (b && i < D) { const x = ps(k, i); x.bst += b[0]; x.bw += b[1]; x.bl += b[2]; x.b2 += b[3]; } });
    for (const m of r.moves || []) { if (m.kind === 'pancake' && m.of >= 0 && m.of < D) ps(k, m.of).pan++; if (m.kind === 'readr' && m.by >= D && m.res && m.res !== 'win' && r.thr?.tgt !== m.of) ps(dk, m.by).rcv++; }
    if (r.tk >= D && !turned) { const tm = (r.moves || []).findLast((m) => m.kind === 'tackle' && m.by === r.tk), help = (tm?.with || []).filter((h) => h >= D && h !== r.tk); if (help.length) { ps(dk, r.tk).ast++; for (const h of help) { ps(dk, h).ast++; ps(dk, h).tkl++; } } else ps(dk, r.tk).solo++;
      ps(dk, r.tk).tkl++; if (r.kind === 'run' && r.res !== 'inc' && r.d <= 2) ps(dk, r.tk).stop++; } /* (OS-2r a run stop: the run held to two yards) */
    // (GS-8 a tackle for loss: the man with it brought down behind the line, a sack among them, as the league counts it; a
    // pass defensed: broken up, tipped or picked)
    if (r.tk >= D && !turned && r.res !== 'inc' && r.d < 0) ps(dk, r.tk).tfl++;
    if (r.thr && ['pbu', 'tip', 'int'].includes(r.thr.res) && r.thr.by >= D) ps(dk, r.thr.by).pd++;
    if (r.holeT != null) e.holeT = r.holeT;
    // (GS-9 pressures and hits on the passer, each man's and the defence's; tackles broken and the yards after contact the
    // man with it made)
    if (!turned) { for (const i of r.pres || []) ps(dk, i).prs++; for (const i of r.qbh || []) ps(dk, i).qbh++; if (r.pres?.length) ST[dk].prs++; if (r.qbh?.length) ST[dk].qbh++; }
    for (const b of r.mt || []) ps(b >= D ? dk : k, b).mt++; /* (GS-12 missed tackles, the defender's) */ if (r.poss === 0 && r.car < D) { if (r.bt) ps(k, r.car).bt += r.bt; if (r.kind === 'run' && r.ctD != null) ps(k, r.car).yco += Math.round((r.d - r.ctD) * 10) / 10; }
    tick(Math.ceil(r.tt));
    // (WN-7 who was in on the play, for its EPA once the game is over: the passer, the target, the carrier and a blocker
    // beaten on the offence; the tackler and those with him, the man in cover, the sacker, the rushers who got there, the
    // one who got a hand on it or picked it on the defence)
    { const o = new Set(), dd = new Set(), add = (S2, side, i) => { if (i != null && i >= 0) { const ri = lu[side][i]; if (ri != null) S2.add(ri); } };
      if (r.kind === 'pass' || r.kind === 'sack' || r.kind === 'scramble') add(o, k, QB); add(o, k, e.car ?? r.car); if (r.thr?.tgt >= 0) add(o, k, r.thr.tgt); for (const b of r.pa || []) if (b >= 0 && b < D) add(o, k, b); if (r.sa >= 0 && r.sa < D) add(o, k, r.sa);
      if (r.tk >= D) { add(dd, dk, r.tk); const tm = (r.moves || []).findLast((m) => m.kind === 'tackle' && m.by === r.tk); for (const h of tm?.with || []) if (h >= D) add(dd, dk, h); }
      if (r.thr?.cv >= D) add(dd, dk, r.thr.cv); if (r.thr?.by >= D) add(dd, dk, r.thr.by); if (r.picked >= D) add(dd, dk, r.picked); for (const i of r.pres || []) if (i >= D) add(dd, dk, i);
      e.inv = [[...o], [...dd]]; e.qbI = lu[k][QB]; }
    // (WN-6 a fumble: the man who put it on the ground, and whether it was lost; the man who came up with it)
    for (const m of r.moves || []) { if (m.kind === 'fumble' && m.of >= 0 && m.of < D) { ps(k, m.of).fum++; if (turned) ps(k, m.of).fumL++; } if (m.kind === 'recover' && m.by >= 0) { if (m.by >= D) ps(dk, m.by).fr++; else ps(k, m.by).fr++; } }
    if (turned) { // the ball is theirs: picked, or a fumble they came up with (GM-11); where their man was downed, or in for six
      const spot = clamp(yl + r.d, 1, 99);
      if (r.res === 'int' || r.thr?.res === 'int') { ps(k, QB).int++; ps(dk, r.picked).pick++; e.res = 'int'; }
      else { e.res = 'fum'; e.lost = true; const by = r.moves.find((m) => m.kind === 'fumble')?.by; if (by >= D) ps(dk, by).ff++; }
      ST[k].to++; e.yds = 0; mood[k] = Math.min(1, mood[k] + 0.15); mood[dk] = Math.max(0, mood[dk] - 0.1); e.recBy = dk;
      if (r.td === 1) { turnover(99); yl = 100; points(dk, 6); ST[dk].td++; e.td = true; if (e.res === 'int') { e.pick6 = true; if (r.picked >= D) ps(dk, r.picked).intTd++; } else { const rc = (r.moves || []).findLast((m) => m.kind === 'recover' && m.by >= D); if (rc) ps(dk, rc.by).frTd++; } fin(e); tryAfter(dk, e); return; }
      if (yl + r.d >= 100) { e.tb = true; turnover(20, endW); fin(e); return; } /* (downed in his own end zone, or out the back of it: a touchback, out to the 20) */
      turnover(100 - spot, endW); fin(e); return;
    }
    if (r.res === 'fum') { e.recBy = k; e.lost = false; const by = r.moves.find((m) => m.kind === 'fumble')?.by; if (by >= D) ps(dk, by).ff++; }
    if (r.res === 'inc') { running = false; down++; e.yds = 0; yds = 0; stop = true; if (bw) ps(k, r.thr.tgt).car++; /* (GS-13 a backward pass not caught: a carry for nothing) */ }
    else {
      if (r.kind === 'run' || r.kind === 'scramble' || (bw && r.caught)) { ps(k, e.car).car++; ps(k, e.car).ryd += yds; ST[k].rush += yds; ps(k, e.car).lngR = Math.max(ps(k, e.car).lngR, yds); }
      if (r.kind === 'sack') { ST[dk].sacks++; if (r.tk >= D) ps(dk, r.tk).sk++; ST[k].pass += yds; ps(k, QB).sckd++; ps(k, QB).sky += Math.max(0, -yds); }
      if (r.kind === 'pass' && r.caught && !bw) { ps(k, QB).cmp++; ps(k, QB).pyd += yds; ps(k, e.car).rec++; ps(k, e.car).cyd += yds; ST[k].pass += yds; const ay = Math.min(yds, Math.round(r.thr?.to?.[0] ?? 0)); ps(k, QB).ay += ay; ps(k, e.car).yac += yds - ay; ps(k, QB).lngP = Math.max(ps(k, QB).lngP, yds); ps(k, e.car).lngC = Math.max(ps(k, e.car).lngC, yds); /* (OS-2r the air the passer's, the rest the catcher's) */ }
      ST[k].yds += yds; e.yds = yds;
      const td = yl + yds >= 100 || r.td === 0;
      if (td) {
        if (yds >= togo) { ST[k].first++; if (e.down === 3) ST[k].third++; if (e.down === 4) ST[k].fourth++; } // (a touchdown that went past the line to gain is a first down too, and a conversion, as the sheet counts them)
        yl = 100; e.td = true; points(k, 6); ST[k].td++; mood[dk] = Math.min(1, mood[dk] + 0.12); mood[k] = Math.max(0, mood[k] - 0.1);
        if (r.kind === 'pass' && !bw) { ps(k, QB).ptd++; ps(k, e.car).ctd++; } else ps(k, e.car).rtd++;
        fin(e); tryAfter(k, e); return;
      }
      if (yl + yds <= 0) { // tackled in his own end zone: a safety (GR-13)
        e.safety = true; points(dk, 2); yl = 0; fin(e); if (q >= 5 && otDone()) { over = true; return; } off = k; kickoff(k, 'free', 20); return;
      }
      yl += yds; togo -= yds; w = hashOf(endW);
      stop = r.res === 'oob'; running = !stop;
      if (togo <= 0) { firstDown(); ST[k].first++; e.first = true; if (down === 1 && e.down === 3) ST[k].third++; if (e.down === 4) ST[k].fourth++; if (yds >= 15) mood[dk] = Math.min(1, mood[dk] + 0.05); }
      else down++;
    }
    if (stop) running = false;
    if (down > 4) { fin(e); e.downs = true; mood[k] = Math.min(1, mood[k] + 0.1); turnover(100 - yl, w); return; } // (a turnover on downs)
    fin(e);
  };
  // the engine's play as the event keeps it: the play's name, its kind and end, who had the ball (the offence's man:
  // the one who lost it, if it changed hands), who brought him down, the throw, the matchups worth a call, and the
  // tracks the picture plays back (GM-18)
  const outcome = (r) => {
    const fum = r.moves.find((m) => m.kind === 'fumble'), lostBy = r.poss === 1 ? (r.thr?.res === 'int' ? QB : fum ? fum.of : QB) : r.car;
    return { play: r.play, kind: r.kind, deep: r.deep, res: r.res, d: r.d, w: r.w, tt: r.tt, car: lostBy, carSide: r.carSide, runner: r.car, poss: r.poss, tk: fum && r.res === 'fum' ? fum.by : r.tk, thr: r.thr, moves: r.moves.filter((m) => CALLED.has(m.kind) || m.miss), picked: r.picked, caught: r.caught,
      tracks: r.tracks, states: r.states, links: r.links, ball: r.ball, aims: r.aims, reads: r.reads, rings: r.rings,
      bplan: globalThis.RUNPLAN ? globalThis.LASTPLAN : undefined, rolls: globalThis.SNAPLOG ? globalThis.LASTLOG : undefined, offb: globalThis.SNAPLOG ? r.moves.filter((m) => m.kind === 'offblock') : undefined, legs: globalThis.SNAPLOG ? wind.map((w) => w.map((x) => Math.round(x * 100) / 100)) : undefined,       rn: r.rn && Object.keys(r.rn).length ? r.rn : undefined, /* (the route each receiver ran: for the passing report) */ pres: r.pres?.length ? r.pres : undefined, qbh: r.qbh?.length ? r.qbh : undefined, bt: r.bt || undefined, mt: r.mt?.length ? r.mt : undefined, yac: r.ctD != null && r.poss === 0 ? Math.round((r.d - r.ctD) * 10) / 10 : undefined, ctD: r.ctD ?? undefined, ctBy: r.ctBy >= 0 ? r.ctBy : undefined, ctT: r.ctT ?? undefined }; // (GS-9 who pressured the passer and who hit him; the man with it: tackles broken, yards after the first contact)
  };
  const fieldGoal = (dist) => {
    const k = off, dk = 1 - k, iced = q === 4 && left() < 60 && Math.abs(lead(k)) <= 3 && tos[dk] > 0; // (a kick to win or tie late: the other side ices him, always)
    if (iced) { tos[dk]--; fin(push('to', { team: dk, why: 'ice' })); }
    const bc = stCalls.fgb || { id: 'fgbMiddle', block: 'middle' }, fc = stCalls.fg || { id: 'fgKick' }; stCalls = {}; // (GK-35 the block's call: up the middle, off the edge, or safe against a fake)
    const blocked = !bc.safe && wins(tr('blockKick', pl(dk, bc.block === 'edge' ? 11 : 12), pl(k, K_AT))), good = !blocked && kickGood(k, dist, iced ? 0.93 : 1), e = push('fg', { kind: 'fg', dist, good, blocked, rt: 4, pc, pc0, setPc: Math.round(setPc * 10) / 10, ran, st: fc.id, rst: bc.id });
    ST[k].fga++; ps(k, K_AT).fga++; tick(5);
    if (good) { ST[k].fg++; ps(k, K_AT).fgm++; ps(k, K_AT).fgLng = Math.max(ps(k, K_AT).fgLng, dist); points(k, 3); fin(e); if (q >= 5 && otDone()) { over = true; return; } yl = 0; kickoff(k); return; }
    mood[k] = Math.min(1, mood[k] + 0.08); turnover(100 - Math.max(20, yl - 7)); fin(e);
  };
  const punt = () => {
    const k = off, rk = 1 - k, Pp = pl(k, P_AT), e = push('punt', { pc, pc0, setPc: Math.round(setPc * 10) / 10, ran }); ST[k].punts++;
    // GR-14b the punt and its protection: the punter 15 yards back, as football's stand (13 to 15: the snap there in
    // about 0.7 s, the ball off his foot about 2 s after the snap). Backed up, he can go only as deep as the end line
    // lets him (a yard and a half in front of it), so the call is the speed punt, max protect: a quicker operation, the
    // edge rushers doubled, one gunner down. The block is a rush on the punter (as on the passer): each edge rusher
    // against his protection (doubled in max protect); one who beats it gets to the block point (a yard in front of
    // where the punter's foot meets the ball) by his reaction and his speed, and only there before the ball does he
    // get his hand on it (blockKick)
    // GK-35 the punt's call and the return's (made at the fourth-down decision: stCalls)
    const pc2 = stCalls.pt || { id: 'ptSpread' }, rc2 = stCalls.pr || { id: 'prReturn' }; stCalls = {}; e.st = pc2.id; e.rst = rc2.id;
    const depth = Math.min(15, yl + 10 - 1.5), speedP = depth < 13 || !!pc2.max, opT = speedP ? 1.85 : 2.05; e.depth = Math.round(depth * 10) / 10; e.call = speedP ? 'speedpunt' : 'punt';
    const blockAt = depth - 3.2, side2 = pc2.rugby ? 8 : 4, blocker = rc2.safe ? null : (rc2.block ? [11, 14, 17] : [11, 14]).map((i) => pl(rk, i)).find((r, j) => { const pr = tr('passrush', r, [pl(k, [6, 10, 9][j])], 'defending', 'blocking', 1, speedP ? 2 : 1); if (pr.res !== 'win') return false; /* (the all-out block: a third man off the edge; the rugby punter rolled out of their path) */
      const sp = motionOf({ spd: r.spd ?? 0.5, pow: r.str ?? 0.5, agi: r.agi ?? 0.5, tec: r.tec ?? 0.5 }, ...frameShare(r)).vmax, tm = 0.15 + 0.25 * (1 - (r.tec ?? 0.5)) + Math.hypot(blockAt, side2) / sp; return tm < opT; /* (off at the snap: his get-off, then flat out to the spot) */ });
    const blocked = !!blocker && wins(tr('blockKick', blocker, Pp)), pk = tr('kick', Pp, thing('kicking', 0.4)), pmiss = pk.res === 'rev' ? pk.c : null, /* GK-36 every punt is aimed where its call wants it: the coffin corner out of bounds at the 6, the pooch dropped at the 8,
       and the everyday punt (spread, directional, rugby) as far as he can get it only when that is short of the goal line;
       from closer in, dropped inside the ten (the 9) so it is downed or fair caught there, never boomed through the end
       zone. His leg is how far he can get it; his matchup with the kick how close he comes: won, where he aimed; nothing
       in it, long by what his technique leaves; the kick turning on him, its own way (short, hooked, got away) */
    maxD = 36 + kickSpd(Pp) * 16 + (pc2.dist || 0) + ({ pow: 5, agi: -2, spd: 2, tec: 0 }[pk.m] ?? 0), aimAt = pc2.coffin ? 6 : pc2.pooch ? 8 : 100 - yl - maxD < 9 ? 9 : null,
    dist = (aimAt != null ? Math.min(maxD, Math.max(15, 100 - yl - aimAt)) : maxD) + (pk.res === 'nil' ? 6 * (1 - (Pp.tec ?? 0.5)) : 0) - (pmiss === 'pow' ? (aimAt != null ? 8 : 10) : pmiss === 'tec' ? 4 : 0), land = /* (GK-35 the coffin corner and the pooch aimed inside the ten) */ /* (MX-21 his play against the kick going wrong: a boom, a hook, a line drive, placement; short, wide, out, hanging) */ 100 - yl - dist; // (the receiving side's yard line)
    let res, start, ret = null, who = retOf(rk), by = -1, td = false, nw = MID, gap = 99;
    if (blocked) { res = 'block'; const bAt = yl - blockAt; start = 100 - bAt; if (bAt <= 0) { td = wins(tr('scramble', blocker, Pp)); start = 99; e.safety = !td; } else start = Math.min(99, Math.round(start)); e.land = Math.round((100 - bAt) * 10) / 10; e.dt = 4; e.rt = 3; }
    else {
      e.land = Math.round(land * 10) / 10;
      // (GK-36 to the sideline: the directional and the coffin corner aimed a few yards in from it, the closer the better
      // he kicked it; the everyday punt down the middle at the returner)
      if (pc2.dir || pc2.coffin) { nw = e.t % 2 < 1 ? (pk.res === 'win' ? 6 : 11) : WID - (pk.res === 'win' ? 6 : 11); e.lw = Math.round(nw * 10) / 10; }
      // GR-14 the gunners: how far off the spot they are as it comes down (how far they got in the ball's hang time, by
      // their speed, against the jammers holding them up)
      gap = Math.max(1, dist - (4.9 + kickPow(Pp) * 0.9 + (rng.next() - 0.5) * 0.8) * (6.4 + pl(k, 19).spd * 2.6) * (0.62 + rng.next() * 0.38)) + (speedP ? 5 : 0); // (max protect: one gunner, released late)
      // GR-14a the returner reads where it is coming down (his reading: the sharper, the truer). Deep in his own end
      // (inside his 10) he lets it go for the chance of a touchback; with the gunners there and it no deeper than his 5,
      // he may wave for it instead rather than have them down it at the 2. Let go, it bounces by the punter's spin
      // (back spin checks it up, a dead one pops up and stays, end over end it rolls on, a slice runs to the sideline),
      // and the gunners down it before it gets into the end zone if they get to it first: else a touchback
      if (rc2.block) gap = Math.max(1, gap - 3); if (pc2.dir) gap = Math.max(1, gap - 2); // (the all-out block leaves the gunners free; to the sideline, the returner has less room)
      const rr = pl(rk, who), seen = land + (rng.next() - 0.5) * 6 * (1 - (rr.sk?.reading?.tec ?? 0.5));
      const spin = pc2.pooch || (aimAt === 9 && pk.res === 'win') ? 'back' : rng.weighted(['back', 'dead', 'roll', 'side'], (x) => (x === 'back' ? 0.4 + (Pp.tec ?? 0.5) : x === 'dead' ? 0.6 : x === 'roll' ? (1.3 - (Pp.tec ?? 0.5)) * (pc2.roll || 1) : 0.5)); // (the pooch's back spin; the rugby punt's roll)
      // GR-14c a punt that comes down is a football on grass: it bounces off its points, the spin leaning it (back spin
      // checks, a dead one pops and sits, end over end runs on, a slice runs sideways) but never steering it: every
      // bounce scatters it a little. e.roll: how far on it goes (toward the receiving side's goal), e.rw: where across
      // it ends up
      const scatter = () => (rng.next() - 0.5) * 2;
      if (land <= 0) { res = 'tb'; start = 20; e.spin = spin; e.roll = Math.round((spin === 'back' ? 0.5 + rng.next() * 2 : 1.5 + rng.next() * 6) * 10) / 10; e.rw = Math.round(clamp((e.lw ?? nw) + scatter() * 3, 1, WID - 1) * 10) / 10; e.bounce = true; }
      else if ((pc2.coffin || pc2.dir) && pk.res === 'win' && land > 1) { res = 'oob'; nw = e.t % 2 < 1 ? 1 : WID - 1; const r = spin === 'back' ? rng.next() * 1.5 : 1 + rng.next() * 4; start = Math.max(1, Math.round(land - r)); e.spin = spin; e.roll = Math.round((land - start) * 10) / 10; e.rw = nw < MID ? -0.5 : WID + 0.5; e.bounce = true; } // (GK-35 put out of bounds where he aimed it: the coffin corner, the directional kick; down inside the line and bounced out)
      else if (seen < 10 && !(seen >= 5 && gap < T.fcGap + 2)) {
        const r = spin === 'back' ? -(1 + rng.next() * 3) : spin === 'dead' ? rng.next() * 1.2 : spin === 'roll' ? 3 + rng.next() * 9 : 1 + rng.next() * 4, tau = 0.8, tg = gap / 8, at = (t2) => r * (1 - Math.exp(-t2 / tau));
        let spot = land - r;
        if (spot <= 0) { const tz = -tau * Math.log(Math.max(1e-3, 1 - land / r)); if (tg < tz) { spot = Math.max(1, land - at(tg)); res = 'down'; } else { res = 'tb'; spot = -1; } }
        else { res = spin === 'side' ? 'oob' : 'down'; if (res === 'oob') nw = e.t % 2 < 1 ? 1 : WID - 1; } // (sliced: it runs out of bounds)
        start = res === 'tb' ? 20 : Math.max(1, Math.round(spot)); e.spin = spin; e.roll = Math.round((res === 'tb' ? land + 2 : land - spot) * 10) / 10; e.letGo = true; e.bounce = true;
        e.rw = Math.round((res === 'oob' ? (nw < MID ? -0.5 : WID + 0.5) : clamp((e.lw ?? nw) + scatter() * (1 + Math.abs(r) * 0.35), 1, WID - 1)) * 10) / 10; if (res === 'down') nw = e.rw; // (where across it stopped: the ball's spot)
      }
      else if (seen < 10) { res = 'fc'; start = Math.max(1, Math.round(land)); }
      else if (pmiss === 'spd') { res = 'oob'; nw = e.t % 2 < 1 ? 1 : WID - 1; const r = 1 + rng.next() * 5; start = Math.max(1, Math.round(land - r)); e.spin = 'side'; e.roll = Math.round((land - start) * 10) / 10; e.rw = nw < MID ? -0.5 : WID + 0.5; e.bounce = true; } // (his kick got away: down and bounced out)
      // GR-14 the fair catch is the returner's read of the cover: the gunners down on him as it comes down and he waves
      // for it; with room he catches it and runs
      else if (gap < T.fcGap + (land < 15 ? 4 : 0) + (rc2.safe ? 4 : 0)) { res = 'fc'; /* (the gunners on him: he waves) */ start = Math.round(land); }
      else if (wins(tr('catchKick', Pp, pl(rk, who)))) { res = 'muff'; /* (MX-21 the hang and the spin against his hands: a muff only when he loses every phase) */ start = Math.round(land); }
      else {
        res = 'ret'; const r = kickReturn(e, rk, k, 'punt', land, nw, 100 - yl, 4.2, gap, { wall: rc2.wall ? (nw < MID ? -1 : 1) * (rng.int(2) ? 1 : -1) : 0 }); let fum2;
        ({ start, ret, by, td, nw } = r); fum2 = r.fum; e.fum = fum2; e.retTt = r.tt;
      }
      e.dt = 5 + (ret ? Math.round(e.retTt) : 0); e.rt = 4.4 + (ret ? e.retTt : 0.6);
    }
    Object.assign(e, { res, ret, who: e.who ?? who, by, td, dist: Math.round(dist), ...(gap < 99 ? { gap: Math.round(gap * 10) / 10 } : {}) }); tick(e.dt);
    if (e.safety) { points(rk, 2); fin(e); if (q >= 5 && otDone()) { over = true; return; } off = k; kickoff(k, 'free', 20); return; } // (blocked, and his side fell on it in its own end zone: a safety)
    if ((res === 'muff' && wins(tr('scramble', pl(k, 19), pl(rk, who)))) || (e.fum && td !== 1)) { off = k; yl = clamp(Math.round(100 - start), 1, 99); down = 1; togo = Math.min(10, 100 - yl); running = false; fin(e); return; } // (muffed or fumbled, and the cover fell on it)
    if (td === 1) { off = k; yl = 100; points(k, 6); ST[k].td++; fin(e); tryAfter(k, e); return; }
    { const pp = ps(k, P_AT); pp.pun++; pp.pny += Math.round(100 - start - yl); pp.pgy += Math.round(e.dist ?? 0); if (start <= 20 && e.res !== 'tb') pp.in20++; } /* (OS-2r the punter's net: from the line to where they start) */
    turnover(start, nw);
    if (td) { yl = 100; points(rk, 6); ST[rk].td++; fin(e); tryAfter(rk, e); return; }
    fin(e);
  };

  // ---- the game ----
  // the coin toss (GR-1): the visitors call it; the winner defers
  const won = rng.int(2), defer = true, rec = defer ? 1 - won : won; // (the toss itself a coin; the winner defers)
  fin(push('toss', { off: -1, call: rng.chance(0.5) ? 'heads' : 'tails', won, defer, rec, rt: 5 }));
  let secondRec = 1 - rec;
  yl = 0; off = 1 - rec; kickoff(1 - rec);
  for (let guard = 0; guard < 4000 && !over; guard++) {
    if (left() <= 0) {
      fin(push('end', { off: -1, q }));
      if (q === 4 && score[0] !== score[1]) break;
      if (q >= 5 && score[0] !== score[1]) break;
      if (q >= 5) break; // (GR-19a one overtime period: still level after it, the game is a tie)
      rest(q === 2 ? T.halfRest : T.quarterRest);
      q++; t = 0; warned = false; running = false; push('period', { off: -1 }); fin(ev.at(-1));
      if (q === 3) { tos[0] = tos[1] = T.timeouts; yl = 0; off = 1 - secondRec; kickoff(1 - secondRec); }
      if (q >= 5) { tos[0] = tos[1] = 2; otPoss = [0, 0]; const r2 = rng.int(2); yl = 0; off = 1 - r2; fin(push('toss', { off: -1, call: rng.chance(0.5) ? 'heads' : 'tails', won: r2, defer: false, rec: r2, rt: 4 })); kickoff(1 - r2); }
      continue;
    }
    if (q >= 5 && otDone()) { over = true; break; }
    between();
    if (left() <= 0) continue;
    if (q >= 5 && otPoss[off] === 0) otPoss[off] = 1;
    const n0 = ev.length;
    snap();
    if (ev.slice(n0).some((e) => e.act === 'snap')) healing();
    injuries();
    if (q >= 5 && otDone()) over = true;
  }
  if (over || ev.at(-1).act !== 'end') fin(push('end', { off: -1, q }));
  const winner = score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -1; // (GR-19a level after overtime: a tie, nobody's win; -1 as a league draw is, GC-8)
  if (lite) for (const e of ev) { delete e.path; delete e.thr; delete e.ret; delete e.moves; }
  credit(); epaInto(ev, PL, { ev, score, winner }); const out = { seed, s, teams, ev, score, lines, winner, periods: q, stats: ST, players: PL };
  return Object.defineProperty(out, 'pin', { value: pin, enumerable: false }); // (GL-7 the staff it was played with, for the save; not carried where the game is copied)
}
// GL-7 a kept game played again exactly: its season's men, its two books and plans (gridsave.js), its seed and
// strengths; today's season and staff put back after. → the game (null: not kept)
export function replayGame(key, lite = false) {
  const g = SAVE.gameOf(key), pin = SAVE.pinOf(key); if (!g || !pin) return null; const was = seasonOn();
  setSeason(pin.season); try { return withPin(pin, () => simulate(g.seed, g.s, g.teams, lite)); } finally { setSeason(was); }
}
// a game's reel played again: [{ e (the play), i, kind }], each checked against what was kept (null: not kept)
export function reelGame(key) { const m = replayGame(key); if (!m) return null; return SAVE.reelKept(key).map((r) => ({ ...r, e: m.ev[r.i], ok: (m.ev[r.i]?.pid ?? m.ev[r.i]?.st ?? null) === r.call })); }

// ---------- the bets (GS-2) ----------
export const GI_MARKETS = ['win', 'by7', 'by14'];
// (the tuned margins; the game a bet watches, its sides played at the strengths calibrated to their price, BK-1)
// GL-7 a game the save keeps is played as it was (its season, its staff); any other, today's
export function keptSim(seed, s, teams = [0, 1], lite = false) { const key = SAVE.findGame(seed, teams); const m = key ? replayGame(key, lite) : null; return m && m.s.join() === s.join() ? m : simulate(seed, s, teams, lite); }
const BETS = teamBets(keptSim, GI_MARKETS, () => [G().byLow ?? 7, G().byHigh ?? 14], CALIBRATION.gridiron, 0x6c8e9cf5, 'gridiron');
export const gridHit = BETS.hit, strengthsFor = BETS.strengthsFor, script = BETS.script, gridChances = BETS.chances;

// ---------- the broadcast (Stage 22) ----------
// Beats, each { kind, t, dur, scene, cam, ... } in seconds from the screen turning on. scene: 'ad' | 'card' (card: 'pre'
// | 'half' | 'result') | 'field' (the game, from cam: 'main' the high sideline camera, or a close one: 'huddle' |
// 'coach' | 'endzone' | 'kick' | 'toss' | 'bench') | 'desk' | 'halftime' (show: 'kick' the fan's field goal, 'race' the
// mascot race) | 'final'. A beat of play carries its event (e, and i: where it is in the game), the game as the bar
// shows it (q, clock: [from, to] seconds into the quarter, score, down, togo, yl, off, tos, flag) and rp: a replay of an
// earlier event shown on it; call (the line along the bottom from here on: { key, team, who, who2, n }), hype (0 … 1),
// cheer (whose moment it was: the crowd is the home side's).
// GK-10 the calls for what they do at the line: a shift or the motion (and what the coverage showed with it: a man
// going with him, man; passed on, zone), a check by the passer, the defence's answer, the centre sliding the
// protection to a blitz he saw, the quick snap catching the defence unset (a look read or sold: nothing to call)
const LINE_CALL = { motion: { '': 'tv.gi.call.motion', man: 'tv.gi.call.motionman', zone: 'tv.gi.call.motionzone' }, shift: { '': 'tv.gi.call.shift', man: 'tv.gi.call.shiftman', zone: 'tv.gi.call.shiftzone' } };
const PRE_CALL = (e, x) => {
  const k = e.off, dk = 1 - k, look = x.shows == null ? '' : x.shows ? 'man' : 'zone';
  // (GB-8a the booth does not narrate the game at the line move by move: now and then it notes the passer checking out
  // of it, a man in motion, the defence shifting, no more; the details are for the picture)
  void look; const now = ((Math.round((e.t ?? 0) * 13) + (x.who ?? 0) * 7) % 5) === 0;
  if (!now) return null;
  if (x.kind === 'motion') return { key: 'tv.gi.call.inmotion', team: k, who: x.who };
  if (x.kind === 'check') return { key: 'tv.gi.call.audible', team: k, who: QB };
  if (x.kind === 'dcheck') return { key: 'tv.gi.call.dshift', team: dk };
  return null;
};
export const PRE_SECS = 6, CARD_SECS = 5, TOSS_SECS = 5, HUDDLE_SECS = 2.4, LINE_SECS = 1.4, REPLAY_SECS = 3, AFTER_SECS = 2.4, WALKUP_SECS = 3.6, CONFER_SECS = 2.6, SIGNAL_SECS = 3.6;
// a flag's call and a runner's move's call, by kind
const PEN_CALL = { false: 'tv.gi.pen.false', offside: 'tv.gi.pen.offside', delay: 'tv.gi.pen.delay', hold: 'tv.gi.pen.hold', dhold: 'tv.gi.pen.dhold', dpi: 'tv.gi.pen.dpi', rough: 'tv.gi.pen.rough', mask: 'tv.gi.pen.mask' };
const INJ_CALL = { plays: 'tv.gi.call.inj.plays', game: 'tv.gi.call.inj.game', weeks: 'tv.gi.call.inj.weeks' };
// (a tackler made to miss, by the runner's move: GM-10)
const MOVE_CALL = { cut: 'tv.gi.move.juke', spin: 'tv.gi.move.spin', stiff: 'tv.gi.move.stiff', sprint: 'tv.gi.move.outrun', hurdle: 'tv.gi.move.hurdle', stumble: 'tv.gi.move.stumble' };
const END_OF = ['tv.gi.call.end1', 'tv.gi.call.half', 'tv.gi.call.end3', 'tv.gi.call.full'];
// a big play (GB-4): shown again from the end zone
// GB-4b what a play is worth showing again (a score of it): a score, a takeaway, a stop on fourth down, a sack, a long
// gain, a first down, a big hit. A play at REPLAY_BAR and up is shown again at speed and then its moment slowed; a
// lesser one is not, and in the time the sides take to get back the broadcast shows a recent play that was worth it
// (one shown again already, from another angle: EARLIER_BAR and up, within the last RECENT_SECS of the game as aired),
// or else cuts away: the stand, the other sideline.
export const REPLAY_BAR = 5, EARLIER_BAR = 6, RECENT_SECS = 240, SLOW_SECS = 3.3, SLOW_SPEED = 0.5, EARLIER_SECS = 3.4;
export function playValue(e) {
  if (!e) return 0;
  if (e.act === 'kick') return e.td ? 10 : e.kind === 'onside' ? 7 : (e.spot ?? 0) >= 40 ? 5 : 1;
  if (e.act === 'punt') return e.td ? 10 : e.res === 'block' || e.res === 'muff' ? 8 : 1;
  if (e.act === 'fg') return e.kind === 'pat' ? 0 : e.blocked ? 7 : e.good ? (e.dist >= 45 ? 6 : 4) : 3;
  if (e.act !== 'snap' || e.try || e.res === 'kneel' || e.o === 'spike') return e.try ? 3 : 0;
  if (e.td) return 10;
  if (e.res === 'int' || (e.res === 'fum' && e.lost) || e.safety) return 9;
  if (e.downs) return 7;
  if (e.yds >= 25) return 7;
  if (e.res === 'sack') return 6;
  if (e.yds >= 15) return 5;
  if (e.first) return 3;
  if (e.yds < 0 || e.thr?.res === 'pbu' || e.thr?.res === 'tip') return 2;
  return 1;
}
// the moment of a play its slow motion is of, in seconds into the play: the catch, the pick, the strip, the sack, the
// score, the tackle that ended it
export function keyMoment(e) {
  const rt = e.rt || 2, mv = e.moves || [], at = (k) => mv.find((m) => m.kind === k)?.tt;
  const t = e.td ? rt - 1.2 : e.res === 'int' ? at('int') : e.res === 'fum' ? at('strip') ?? at('fumble') : e.res === 'sack' ? at('sack') : e.thr?.res === 'catch' ? e.thr.t + e.thr.air : mv.filter((m) => m.kind === 'tackle').at(-1)?.tt;
  return Math.max(0.6, Math.min(rt - 0.4, t ?? rt - 1));
}
// GB-4e a play's key points, each with its time (s into the play) and its worth: the throw and the catch (or the pick,
// the ball knocked away), a block that sprang him (a pancake, a man shed or beaten), the runner's reads and breaks
// (a juke, a man run over, a cut to the open lane), the sack, the strip and the scramble for it, the score, the tackle
// that ended it. The replays are cut round them (the full speed one from the first that matters to how it ended; the
// slowed one round the biggest and those close to it) and the highlights pick the plays with the most. → [{ tt, kind, w }]
const KEY_W = { int: 3, strip: 3, fumble: 3, recover: 3, sack: 3, tackle: 2, hurdle: 2, cut: 1.5, spin: 1.5, stiff: 1.5, stumble: 1.5, stoned: 1.2, jumped: 1.2, pancake: 1.5, shed: 1.5, beat: 1.5, escape: 1.5, readr: 1.5, ram: 1.5, broken: 2, tip: 2, hot: 1, greendog: 1, hurry: 1, stepup: 1, adjust: 1.5, slide: 1 };
export function keyPoints(e) {
  const P = [], mv = e.moves || [], rt = e.rt || 2;
  for (const m of mv) { const w = KEY_W[m.kind]; if (w && m.tt != null) P.push({ tt: m.tt, kind: m.kind, w }); }
  if (e.thr && e.thr.t != null) { P.push({ tt: e.thr.t, kind: 'throw', w: 1.5 }); if (e.thr.res === 'catch' || e.thr.res === 'int' || e.thr.res === 'pbu') P.push({ tt: e.thr.t + e.thr.air, kind: e.thr.res, w: 3 }); }
  if (e.td) P.push({ tt: Math.max(rt - 1.2, ...P.map((x) => x.tt + 0.3), 0), kind: 'td', w: 3 });
  return P.sort((a, b) => a.tt - b.tt);
}
// the window a replay shows (WN-3, the owner: an instant replay covers the whole play): from the snap, the whole play
// through how it ended; only a very long one (a return run back and forth) starts later, never past its biggest
// moment. → [from, to]
export function replayWindow(e, longest = 14) {
  const rt = e.rt || 2, to = e.td ? Math.max(0.5, rt - 0.2) : rt + 0.4, K = keyPoints(e);
  let from = 0;
  if (to - from > longest) { const must = Math.min(...K.filter((k) => k.w >= 3).map((k) => k.tt), to); from = Math.min(to - longest, Math.max(0, must - 1)); }
  return [from, to];
}
export const isBig = (e) => (e.act === 'snap' && !e.try && (e.td || e.res === 'int' || e.res === 'fum' && e.lost || e.res === 'sack' || e.yds >= 15 || e.downs || e.safety)) || (e.act === 'kick' && (e.td || e.kind === 'onside')) || (e.act === 'punt' && (e.td || e.res === 'block' || e.res === 'muff')) || (e.act === 'fg' && e.kind === 'fg' && (e.dist >= 48 || e.blocked));
export function broadcast(m) {
  const T = G(), E = m.ev, pace = T.pace || 1, rng = new RNG((m.seed ^ 0x3c6ef372) >>> 0);
  const beats = [], clips = [], plays = []; // (plays: each play as aired, its worth, for the replays between plays: GB-4b)
  // (the game as the bar has it; lu: each side's lineup, place by place, as injuries change it: GR-20)
  const st = { q: 1, score: [0, 0], down: 1, togo: 10, yl: 25, off: -1, tos: [T.timeouts, T.timeouts], flag: false, w: MID, lu: [0, 1].map(() => Array.from({ length: 24 }, (_, j) => j)) };
  let t = 0, call = null, clk = 0, finale = 0, lastPlay = null;
  // a call names players by their place on the field (who of its team's, who2 of the other's, or the same); the words
  // want the man in it now: his index in the squad and bench (ids)
  const named = (c) => { if (!c || c.ids) return c; const tm = c.team ?? 0, t2 = c.other ?? tm, id = (k, x) => (x != null && x >= 0 && x < 24 ? st.lu[k][x] : x); return { ...c, who: id(tm, c.who), who2: id(t2, c.who2), ids: true }; };
  // a beat: the game as it stands (st), then what the beat says of itself
  const add = (kind, dur, o = {}) => { const b = { kind, t, dur, scene: 'field', cam: 'main', call, hype: 0.25, cheer: -1, clock: [clk, clk], ...st, score: st.score.slice(), tos: st.tos.slice(), ...o }; b.call = b.call === call ? call : named(b.call); beats.push(b); t += dur; call = b.call; return b; };
  // (who is in the picture: the white cap, the desk's two, the fan who kicks at half time and the one who races)
  const [ref, d0, d1, fan, racer] = Array.from({ length: 5 }, () => rng.pick(ANIMALS)), cast = { ref, desk: [d0, d1], fan, racer }, tv = tvBreaks(rng, add, () => t, { gap: T.breakGap, mustGap: T.breakMust });
  const sync = (e) => { st.score = e.score.slice(); st.tos = e.tos.slice(); st.off = e.next; st.yl = e.spot; st.down = e.down1; st.togo = e.togo1; st.w = e.nw ?? st.w; clk = Math.min(quarterSecs(e.q), e.t + e.dt); };
  // the game as it stands before an event: its own down, distance and spot
  const before = (e) => ({ down: e.down, togo: e.togo, yl: e.yl, off: e.off, w: e.w, clock: [e.t, e.t] });
  // the clocks on the bar between plays (GB-7): the huddle and the line-up are the last seconds before the snap, so
  // both clocks count down through them at the real rate: the game clock if it was running, the play clock to its
  // number at the snap. (from: seconds before the snap the beat starts; dur: how long it is)
  const ticking = (e, from, dur) => ({ clock: e.ran ? [Math.max(clk, e.t - from), Math.max(clk, e.t - from + dur)] : [e.t, e.t], pcl: e.pc != null ? [Math.min(e.pc0 ?? 40, e.pc + from), Math.min(e.pc0 ?? 40, e.pc + from - dur)] : null }); // (a clock that started late is held at its top, and still reaches its number at the snap)
  const live = (e, i, o = {}) => { const dur = Math.max(1.2, e.rt || 1.5) + (e.td && e.act === 'snap' ? 1.3 : 0), b = add(e.act, dur, // (a score: the run-in after it, GB-3)
    { e, i, ...before(e), clock: [e.t, Math.min(quarterSecs(e.q), e.t + e.dt)], ...o }); sync(e); return b; };
  tv.fixed('pre');
  add('pre', PRE_SECS, { scene: 'card', card: 'pre', call: { key: 'tv.gi.call.shortly' } });
  // GB-9b the run-out as football's home broadcasts do it: the visitors out first, together; then the home side's
  // starting unit (the offence when the home side takes the opening kickoff, else the defence) one at a time out of the
  // tunnel through the line of the men already out, each with his name, number and position; then the rest of the home
  // side together, the crowd up
  add('runout', 3, { cam: 'tunnel', team: 1, hype: 0.4, cheer: 1, call: { key: 'tv.gi.call.runout', team: 1 } });
  { const rec = E.find((x) => x.act === 'toss')?.rec, unit = rec === 0 ? 'off' : 'def', places = unit === 'off' ? [6, 7, 8, 9, 10, 5, 2, 3, 4, 1, 0] : [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
    places.forEach((pl2, n) => add('intro', n === 10 ? 2.4 : 1.6, { cam: 'tunnel', team: 0, unit, who: pl2, n, hype: 0.6 + n * 0.03, cheer: 0, call: { key: 'tv.gi.call.introduce', team: 0, who: pl2, n: GRID[(m.teams?.[0] ?? 0) % GRID.length].squad[pl2]?.num ?? 0 } }));
    add('runout', 3.5, { cam: 'tunnel', team: 0, hype: 1, cheer: 0, call: { key: 'tv.gi.call.runout', team: 0 } }); }
  let lastSnapT = 0; const starters = new Set(); // (GB-9c the units introduced so far)
  let cur = null, drive = null;
  // GB-21 the drive's story on the sideline. Who: the scorer of a touchdown, the passer who threw the pick or the man
  // who put it on the ground, the drive's leading gainer on a field goal, and on a stop either the passer of a drive
  // that went nowhere or the defender who made the stop. His reaction is the drive's (a good one up with his
  // team-mates, a bad one sat on the bench, head down); his day so far under him and in the booth's words; then his
  // moment of the drive again, slowed, if it was not just shown, with the drive in numbers
  const benchShots = (dv, at) => {
    const tot = [new Map(), new Map()], inDrive = [new Map(), new Map()], on = new Set(dv.plays);
    for (let j = 0; j < at; j++) for (const [kk, w, stt, d] of E[j].cr || []) { const L = tot[kk].get(w) || {}; L[stt] = (L[stt] || 0) + d; tot[kk].set(w, L); if (on.has(j)) { const M2 = inDrive[kk].get(w) || {}; M2[stt] = (M2[stt] || 0) + d; inDrive[kk].set(w, M2); } }
    const k = dv.k, d = 1 - k, last = E[dv.last], lu = st.lu, sq = (kk, place) => lu[kk][place] ?? place;
    const gain = (L) => (L.ryd || 0) + (L.cyd || 0), defV = (L) => (L.tkl || 0) + (L.sk || 0) * 3 + (L.pick || 0) * 4 + (L.ff || 0) * 3;
    const lead = [...inDrive[k]].sort((a, b) => gain(b[1]) - gain(a[1]))[0], stopper = [...inDrive[d]].sort((a, b) => defV(b[1]) - defV(a[1]))[0];
    let side = k, who, mood = 1;
    if (dv.end === 'td') who = sq(k, last.car ?? QB);
    else if (dv.end === 'int') { who = sq(k, QB); mood = -1; }
    else if (dv.end === 'fum') { who = sq(k, last.car ?? QB); mood = -1; }
    else if (dv.end === 'fg') who = lead?.[0] ?? sq(k, QB);
    else if (stopper && defV(stopper[1]) >= 2 && rng.chance(0.6)) { side = d; who = stopper[0]; }
    else { who = sq(k, QB); mood = -1; }
    const L = tot[side].get(who) || {}, vars = { a: 0, b: 0, c: 0 }; let key;
    if (L.att >= 4) { Object.assign(vars, { a: L.cmp || 0, b: L.att, c: L.ptd || 0, n: L.pyd || 0 }); key = mood < 0 && (L.int || 0) >= 2 ? 'tv.gi.nar.picks' : mood < 0 && dv.end === 'int' ? 'tv.gi.nar.pick1' : 'tv.gi.nar.qb'; if (key === 'tv.gi.nar.picks') vars.a = L.int; }
    else if ((L.car || 0) >= (L.rec || 0) && L.car) { Object.assign(vars, { a: L.car, n: L.ryd || 0, c: L.rtd || 0 }); key = mood < 0 && dv.end === 'fum' ? 'tv.gi.nar.fum' : 'tv.gi.nar.rb'; }
    else if (L.rec) { Object.assign(vars, { a: L.rec, n: L.cyd || 0, c: L.ctd || 0 }); key = mood < 0 && dv.end === 'fum' ? 'tv.gi.nar.fum' : 'tv.gi.nar.wr'; }
    else if (side === d) { Object.assign(vars, { a: L.tkl || 0, b: L.sk || 0, n: L.pick || 0 }); key = 'tv.gi.nar.def'; }
    else key = mood < 0 ? 'tv.gi.nar.quiet' : 'tv.gi.nar.big';
    const gameLine = L.att ? { kind: 'pass', a: L.cmp || 0, b: L.att, y: L.pyd || 0, td: L.ptd || 0, i: L.int || 0 } : L.car || L.rec ? (L.car >= (L.rec || 0) ? { kind: 'rush', a: L.car, y: L.ryd || 0, td: L.rtd || 0 } : { kind: 'rec', a: L.rec, y: L.cyd || 0, td: L.ctd || 0 }) : { kind: 'def', a: L.tkl || 0, b: L.sk || 0, i: L.pick || 0 };
    add('bench', 3, { cam: 'bench', team: side, who, mood: side === d ? 1 : mood, line: gameLine, hype: 0.3, cheer: -1, call: { key, team: side, who, ids: true, vars } });
    // (his moment of the drive, slowed: the play of his worth most, if it was not the one just shown)
    const mine = dv.plays.filter((j) => j !== dv.last || !plays.find((p) => p.i === j)?.again).map((j) => ({ j, v: playValue(E[j]) })).filter(({ j }) => { const ej = E[j]; return [ej.car, ej.tk, ej.picked, ej.thr?.tgt, ej.thr?.by, QB].some((x) => x != null && sq(ej.act === 'snap' && side !== ej.off ? side : ej.off, x) === who) || (ej.cr || []).some(([kk, w]) => kk === side && w === who); }).sort((a, b) => b.v - a.v)[0];
    const yds = Math.max(0, (dv.yl1 ?? dv.yl0) - dv.yl0), secs = Math.max(0, (dv.q1 - dv.q0) * quarterSecs(1) + (dv.t1 - dv.t0)), time = `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`;
    const dcall = { key: 'tv.gi.nar.drive', team: k, vars: { a: dv.plays.length, n: yds, time } };
    if (mine && mine.v >= 2) { const em = E[mine.j], km = keyMoment(em), from = Math.max(0, km - 1.4), to = Math.min((em.rt || 2) + 0.3, km + 0.8); add('replay', to - from, { cam: 'low', rp: { i: mine.j, t0: t, dur: to - from, from, to }, replay: true, slow: false, /* (GB-4h at its own speed) */ drive: true, hype: 0.4, e: em, i: mine.j, call: dcall }); }
    else add('bench', 2.2, { cam: 'bench', team: side, who, mood: side === d ? 1 : mood, line: gameLine, wide: true, hype: 0.3, cheer: -1, call: dcall });
  };
  let fbKeep = null; // (a snap in a fullback set: the bench back stands in at place 4 for that play only)
  for (let i = 0; i < E.length; i++) {
    const e = E[i], h = e.q >= 4 && !finale && e.t >= quarterSecs(e.q) - 120;
    if (fbKeep) { st.lu = fbKeep; fbKeep = null; }
    if (e.act === 'snap' && e.lu) { fbKeep = st.lu; st.lu = e.lu; } // (the men on for this snap: its personnel and its package, as the engine played them)
    else if (e.act === 'snap' && e.fb != null) { fbKeep = st.lu; st.lu = st.lu.map((x, k) => (k === e.off ? x.map((v, j) => (j === 4 ? e.fb : v)) : x)); }
    if (h) finale = t;
    if (e.act === 'toss') { st.q = e.q; add('toss', TOSS_SECS, { scene: 'field', cam: 'toss', e, i, hype: 0.5, call: { key: 'tv.gi.call.toss', team: e.won, n: e.defer ? 0 : 1 } }); continue; }
    if (e.act === 'period') { st.q = e.q; clk = 0; if (e.q === 5) tv.fixed('overtime'); continue; }
    if (e.act === 'end') {
      clk = quarterSecs(e.q); const fin = (e.q >= 4 && e.score[0] !== e.score[1]) || i === E.length - 1;
      add('whistle', 2, { e, hype: fin ? 1 : 0.4, call: { key: fin ? 'tv.gi.call.full' : e.q >= 4 ? 'tv.gi.call.overtime' : END_OF[e.q - 1] } });
      if (fin) break;
      if (e.q === 2) { // GB-10 half time: its parts, each break between them a whole one (BC-26)
        add('locker', 3, { cam: 'tunnel', team: 0, hype: 0.3, call: { key: 'tv.gi.call.locker' } });
        tv.fixed('half');
        add('desk', 4.5, { scene: 'desk' }); add('half', CARD_SECS, { scene: 'card', card: 'half' });
        add('fankick', 7, { scene: 'halftime', show: 'kick', good: rng.chance(0.45), hype: 0.6, call: { key: 'tv.gi.call.fankick' } });
        tv.fixed('half');
        const homeM = GRID[(m.teams?.[0]?.team ?? m.teams?.[0] ?? 0) % GRID.length]?.mascot; /* (GT-7 a mascot that is no racing beast races the fan alone: no live animal of it to run) */
        if (!BEASTS[homeM]) add('race', 8, { scene: 'halftime', show: 'race', order: rng.weighted([[0, 1], [1, 0]], (o) => (o[0] === 1 ? 2 : 1)), hype: 0.8, call: { key: 'tv.gi.call.race' } }); else add('race', 8, { scene: 'halftime', show: 'race', order: rng.weighted([[2, 0, 1], [2, 1, 0], [0, 2, 1], [1, 2, 0], [0, 1, 2]], (o) => [6, 2, 2, 1, 1][[[2, 0, 1], [2, 1, 0], [0, 2, 1], [1, 2, 0], [0, 1, 2]].findIndex((x) => x.join() === o.join())]), hype: 0.8, call: { key: 'tv.gi.call.race' } });
      } else if (e.q === 1 || e.q === 3) tv.window('quarter', true);
      continue;
    }
    // the breaks' windows (BC-26): the two-minute warning, a timeout, an injury; after a score (before the kickoff)
    // and after a punt is returned
    if (e.act === 'warn') { add('warn', 6, { e, cam: 'coach', team: st.off, hype: 0.5, call: { key: 'tv.gi.call.warning' } }); tv.window('warning', true); continue; }
    if (e.act === 'to') { st.tos = e.tos.slice(); add('timeout', 7, { e, cam: 'coach', team: e.team, hype: 0.5, call: { key: e.why === 'ice' ? 'tv.gi.call.ice' : 'tv.gi.call.timeout', team: e.team } }); if (e.why !== 'call') tv.window('timeout'); continue; }
    if (e.act === 'inj') { // GR-20 a man down: the trainers out to him, a break, then helped off (or carted) and his backup on
      const who = { team: e.team, who: e.who, who2: e.sub, ids: true };
      add('injury', 3, { e, i, hype: 0.15, cheer: -1, call: { key: 'tv.gi.call.hurt', ...who } });
      tv.window('injury', true);
      add('helped', 2.6, { e, i, hype: 0.35, cheer: e.team, call: { key: e.check ? (e.conc ? 'tv.gi.call.inj.conc' : 'tv.gi.call.inj.check') : e.part === 'knee' && e.weeks >= 12 ? 'tv.gi.call.inj.season' : INJ_CALL[e.sev], ...who, n: e.weeks } });
      st.lu = st.lu.map((x, k) => (k === e.team ? x.map((v, j) => (j === e.slot ? e.sub : v)) : x));
      continue;
    }
    if (e.act === 'back') { st.lu = st.lu.map((x, k) => (k === e.team ? x.map((v, j) => (j === e.slot ? e.who : v)) : x)); add('back', 1.6, { e, i, cam: 'coach', team: e.team, hype: 0.4, cheer: e.team, call: { key: 'tv.gi.call.back', team: e.team, who: e.who, ids: true } }); continue; }
    if (e.act === 'kick' && beats.at(-1)?.scene !== 'ad' && (E[i - 1]?.act === 'fg' || (E[i - 1]?.act === 'snap' && (E[i - 1].try || E[i - 1].safety)))) tv.window('score');
    // GB-23 a flag before the snap: thrown at the line, the white cap told what it was, his signal and the call; the spot
    // and the down then moved. Both clocks stopped through it (GR-10b)
    if (e.act === 'flag') { st.flag = true; const pc = { key: PEN_CALL[e.pen.kind], team: e.pen.team, who: e.pen.who, n: Math.abs(e.pen.yds) };
      const b = add('flag', 1.6, { e, i, ...before(e), hype: 0.45, cheer: 1 - e.pen.team, call: { key: 'tv.gi.call.flagdown' } }); add('confer', CONFER_SECS, { e, i, ...before(e), hype: 0.35, cheer: -1, call: { key: 'tv.gi.call.flagdown' } }); add('signal', SIGNAL_SECS, { e, i, ...before(e), hype: 0.45, cheer: 1 - e.pen.team, call: pc });
      st.flag = false; sync(e); b.after = true; continue; }
    // ---- GB-21 after a drive: the man who made it (or broke it) on his sideline, his day so far, his moment again ----
    if (drive && (e.act === 'kick' || (e.act === 'snap' && !e.try && e.off !== drive.k))) { benchShots(drive, i); drive = null; }
    // ---- the plays ----
    const big = isBig(e), k = e.off;
    // GB-9c the starters, as the networks introduce them: before a side's first snap, its offence on the field, one man
    // at a time (his picture, number, name and position), and the first time each defence takes the field the same;
    // the clock stood while they are on (the time between plays after a kickoff or a change of possession)
    if (e.act === 'snap' && !e.try && e.lu && e.q <= 2) for (const [tm, unit] of [[k, 'off'], [1 - k, 'def']]) { const key2 = `${tm}:${unit}`; if (starters.has(key2)) continue; starters.add(key2);
      const places = unit === 'off' ? [6, 7, 8, 9, 10, 5, 2, 3, 4, 1, 0] : [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
      places.forEach((pl2, n) => { const who = e.lu[tm]?.[pl2] ?? pl2; add('starter', 1.25, { cam: 'starter', team: tm, unit, who, n, ...before(e), clock: [e.t, e.t], hype: 0.3, call: n === 0 ? { key: unit === 'off' ? 'tv.gi.call.startoff' : 'tv.gi.call.startdef', team: tm } : null }); }); }
    if (e.act === 'snap' && e.res !== 'kneel' && e.o !== 'spike' && !e.try) { // GB-2 between plays: the huddle or the caller, then the line-up
      const nh = e.hurry || e.tempo === 'nohuddle', ln = Math.max(e.hurry ? 0.9 : LINE_SECS, ((e.setPc ?? 0) - (e.pc ?? 0)) * T.betweenReal), hd = nh ? 0 : HUDDLE_SECS;
      const huddleShot = (huddle, tick) => (huddle ? add('huddle', hd, { cam: 'huddle', team: k, ...before(e), ...tick, hype: 0.3 }) : add('caller', hd, { cam: 'coach', team: rng.chance(0.75) ? k : 1 - k, ...before(e), ...tick, hype: 0.3 }));
      // GK-10 at the line, set to the snap: a beat for each thing they do there (a shift, the motion, a check, the
      // defence's answer), with its call; snapAt: when the ball is snapped, so the picture knows where each is in it
      const lineShot = (tick) => {
        const t0 = t, snapAt = t0 + ln, sc = ln / Math.max(0.01, (e.setPc ?? 0) - (e.pc ?? 0)), cuts = [[ln, e.hail ? { key: 'tv.gi.call.hail', team: k } : null]];
        for (const x of e.pre || []) { const c = PRE_CALL(e, x); if (c) cuts.push([clamp(x.s * sc, Math.min(0.3, ln), ln), c]); } // (a call at the snap itself: just before it)
        cuts.sort((a, b2) => b2[0] - a[0]);
        // (ED-2 a long wait at the line is not held wide: after its first seconds, the quarterback close at the line, and
        // wide again well before the snap (3 s or more), so the snap is always seen on the main camera with the whole formation)
        let pre = 0; for (let j = beats.length - 1; j >= 0 && beats[j].scene === 'field' && (beats[j].cam ?? 'main') === 'main' && !beats[j].rp && ['back', 'walkup', 'after', 'line'].includes(beats[j].kind); j--) pre += beats[j].dur; // (the wide shot already running into the wait)
        const wins = []; { let pos = ln - Math.max(0.8, 4.4 - pre); for (let n = 0; n < 4 && pos >= 4.5; n++) { const end = Math.max(3, pos - 3.2); if (pos - end < 1.5) break; wins.push([end, pos, n % 2 ? 'endzone' : 'qb']); pos = end - clamp(end - 3 - 2.4, 2.5, 4.5); } }
        const qb = wins.length ? wins : null, camAt = (m) => (qb || []).find((w) => m > w[0] && m < w[1])?.[2];
        cuts.forEach(([from, c], n) => { const to = n + 1 < cuts.length ? cuts[n + 1][0] : 0; if (from - to < 0.25 && n + 1 < cuts.length) return;
          const edges = [from, ...(qb ? qb.flatMap((w) => [w[1], w[0]]).filter((x) => x < from - 0.05 && x > to + 0.05).sort((p2, q2) => q2 - p2) : []), to];
          for (let j = 0; j + 1 < edges.length; j++) { const a = edges[j], z = edges[j + 1], mid = (a + z) / 2, end = j + 2 === edges.length;
            const dur = end ? Math.max(0.05, snapAt - z - t) : a - z;
            add('line', dur, { e, i, ...before(e), ...(tick ? ticking(e, snapAt - t, dur) : {}), hype: e.hail ? 0.7 : 0.35, line: true, snapAt, sc, call: c, ...(camAt(mid) ? { cam: camAt(mid) } : {}) }); } }); // (nothing to call: the bar clear)
      };
      // GB-17 the time between plays, shown as it passes: from the end of the last play (if it was this side's snap,
      // and nothing came between) the sides walk back, huddle, walk up and set, the clocks running as they do, the
      // snap before the play clock runs out (cut to the huddle or the caller while they are in it)
      const pi = lastPlay?.i, pe = E[pi], since = lastPlay ? beats.slice(beats.indexOf(lastPlay.b) + 1) : [];
      if (pe && pe.act === 'snap' && !pe.try && pe.next === k && since.every((x) => x.kind === 'after' || x.kind === 'replay' || x.kind === 'crowd') && since[0]?.kind === 'after' && e.pc != null) {
        const real = (40 - e.pc) * T.betweenReal, walk = e.hurry ? 2.6 : WALKUP_SECS;
        // (GB-4b the last play not worth showing again: a recent one that was, from the sideline's level this time, or a
        // cut away to the stand or the other sideline, while there is time before the walk up)
        { const spent0 = since.reduce((a, x) => a + x.dur, 0), room = real - spent0 - hd - walk - ln - 1.5;
          if (!since.some((x) => x.kind === 'replay') && room >= 2) {
            // (GB-4f football's rhythm: most plays are shown again while they walk back. The last one's own moment, from
            // the field's level: the stop (the tackle, the man who beat his block to make it, the pass knocked away), the
            // block that sprang it, the cut; a flag on it is not shown again: the time goes to a recent play that was
            // worth it, or the story of the game)
            const lp = E[pi], flagged = lp?.pen || E[pi + 1]?.act === 'flag', kp = lp && lp.act === 'snap' && !flagged ? keyPoints(lp).filter((x) => ['tackle', 'pancake', 'shed', 'beat', 'readr', 'cut', 'spin', 'stiff', 'pbu', 'sack', 'stoned', 'jumped'].includes(x.kind)).sort((a2, b2) => b2.w - a2.w || b2.tt - a2.tt)[0] : null;
            const prev = plays.filter((p) => p.i !== pi && p.v >= EARLIER_BAR && t - p.t < RECENT_SECS && !p.earlier && E[p.i].act !== 'fg').sort((a2, b2) => b2.v - a2.v || b2.t - a2.t)[0];
            const again = kp && !(prev && (kp.w < 2 || pi % 3 === 0)) ? kp : null; // (a small moment, or every so often, gives way to a recent big play)
            if (again && room >= 2) { // (GB-4h the last play again at its own speed, the action from its start to how it ended, as much as there is time for: the end kept)
              const [w0, w1] = replayWindow(lp), to = w1, from = Math.max(w0, to - room), dur = to - from;
              add('replay', dur, { cam: 'endzone', rp: { i: pi, t0: t, dur, from, to }, replay: true, slow: false, hype: 0.4, e: lp, i: pi, again: true }); }
            if (again) { /* (the last play again: above) */ } else if (prev && room >= EARLIER_SECS) { prev.earlier = true; const pe2 = E[prev.i]; const ef = Math.max(0, keyMoment(pe2) - 1.6), et = Math.min((pe2.rt || 2) + 0.2, keyMoment(pe2) + 0.8); /* (GB-4h at its own speed: the action round its moment) */ add('replay', et - ef, { cam: 'low', rp: { i: prev.i, t0: t, dur: et - ef, from: ef, to: et }, replay: true, earlier: true, hype: 0.45, e: pe2, i: prev.i, call: prev.b.call }); }
            else { const away = rng.chance(0.5) ? 'crowd' : 'other'; add(away === 'crowd' ? 'crowd' : 'caller', Math.min(2.4, room), away === 'crowd' ? { cam: 'crowd', hype: 0.4, cheer: -1 } : { cam: 'coach', team: 1 - k, ...before(e), hype: 0.3 }); }
            since.push(...beats.slice(beats.indexOf(since.at(-1) ?? lastPlay.b) + 1).filter((x) => !since.includes(x)));
          } }
        const spent = since.reduce((a, x) => a + x.dur, 0);
        // (GB-20c back right away: the whistle's shot is the walk back's first, the men already turning for their side and
        // the subs on their way as the next call is made; a flag's shots (the officials conferring) hold the field as it lay)
        const a0 = since[0], walkNow = a0.kind === 'after' && a0.settle && a0.e === lastPlay.b.e;
        const back = Math.max(1.5, real - spent - hd - walk - ln), t0 = walkNow ? a0.t : a0.t + a0.dur, after = walkNow ? 0 : a0.dur, brk = t + back + hd - t0, line = brk + walk;
        const chor = { p: pi, t0, after, brk, line }; if (walkNow) { a0.chor = chor; a0.next = e; } // (next: the play they are walking back for)
        // (the walk back on the main camera; a long wait cut with the callers on the sidelines and the side waiting)
        const wide = Math.min(back, 9), rest = back - wide;
        // (ED-2 / ED-5 the walk back held wide no more than about five seconds at a time: after the first few, the men at
        // the spot from the field's level, or the quarterback close on his way back to his huddle, then wide again for the
        // rest; each shot 1.6 s or more, the angle by the play's own number, not the director's dice)
        if (wide > 6.2) { const u = ((i * 0.618034) % 1), w1 = 3.4 + u * 1.2, cut = Math.min(3.2, wide - w1), w2 = wide - w1 - cut;
          add('back', w1, { e, i, chor, ...before(e), hype: 0.25 }); add('back', w2 >= 1.6 ? cut : cut + w2, { cam: u < 0.5 ? 'low' : 'qb', e, i, chor, ...before(e), hype: 0.25 }); if (w2 >= 1.6) add('back', w2, { e, i, chor, ...before(e), hype: 0.25 }); }
        else add('back', wide, { e, i, chor, ...before(e), hype: 0.25 });
        if (rest > 3) { const sh = rest > 6 ? [0.4, 0.3, 0.3] : [1]; sh.forEach((f, n) => (n === 1 ? add('back', rest * f, { e, i, chor, ...before(e), hype: 0.25 }) : add('caller', rest * f, { cam: 'coach', team: n === 0 ? 1 - k : k, ...before(e), hype: 0.3 }))); }
        else if (rest > 0) beats.at(-1).dur += rest, t += rest;
        if (hd) huddleShot(rest > 3 || rng.chance(0.55), {});
        { let pre = 0; for (let j = beats.length - 1; j >= 0 && beats[j].scene === 'field' && (beats[j].cam ?? 'main') === 'main' && !beats[j].rp && ['back', 'after'].includes(beats[j].kind); j--) pre += beats[j].dur;
          add('walkup', walk, { e, i, chor, ...before(e), hype: 0.3, ...(pre >= 1.4 && pre + walk + Math.min(ln, 4.6) > 8 ? { cam: 'qb' } : {}) }); } // (ED-2 straight back up to the line with no huddle: the quarterback close as he walks up, not the wide held through)
        lineShot(false);
        for (const x of [...since, ...beats.slice(beats.indexOf(since.at(-1)) + 1)]) Object.assign(x, ticking(e, t - x.t, x.dur)); // (the clocks through it all, to the snap)
      } else { if (hd) huddleShot(rng.chance(0.55), ticking(e, hd + ln, hd)); lineShot(true); }
    } else if ((e.act === 'punt' || e.act === 'fg' && e.kind === 'fg') && e.pc != null && !e.hurry) {
      // (the kicking unit comes on: the offence off, the punt or field-goal team on, on the sideline camera while it
      // happens, then up to the line and the snap; the clocks running through it as through any other play's wait)
      // (GB-20 while the units change: the last play again, or the other sideline, then back live for the change itself,
      // the men jogging off and the unit coming on, then up to the line)
      const ln = Math.max(1.4, Math.min(4, ((e.setPc ?? e.pc + 4) - e.pc) * T.betweenReal)), all = clamp((40 - e.pc) * T.betweenReal - ln - 2, 5, 14), sw = Math.min(5, all * 0.5), cut = all - sw;
      const prevI = (() => { for (let j = i - 1; j >= 0; j--) if (E[j].act === 'snap') return j; return -1; })();
      // (GB-20a the units change in the world whether or not the picture is on them: the broadcast stays on the
      // sideline, where the unit going on is stood at the white, and comes back live with them on their marks)
      void sw; void prevI;
      // (ED-2 the change of units not held on one coach: over seven seconds it is cut as the caller who sent them on, the
      // stand, then the other side's caller, each a share of it)
      const cw = rng.chance(0.5) ? k : 1 - k, cc = { key: e.act === 'punt' ? 'tv.gi.call.punton' : 'tv.gi.call.fgon', team: k };
      if (all > 7) { const a1 = all * 0.42, a2 = all * 0.26, a3 = all - a1 - a2;
        add('caller', a1, { cam: 'coach', team: cw, ...before(e), ...ticking(e, all + ln, a1), hype: 0.35, call: cc });
        add('crowd', a2, { cam: 'crowd', ...before(e), ...ticking(e, all + ln - a1, a2), hype: 0.4, cheer: -1, call: cc });
        add('caller', a3, { cam: 'coach', team: 1 - cw, ...before(e), ...ticking(e, all + ln - a1 - a2, a3), hype: 0.35, call: cc }); }
      else add('caller', all, { cam: 'coach', team: cw, ...before(e), ...ticking(e, all + ln, all), hype: 0.35, call: cc });
      add('line', ln, { e, i, ...before(e), ...ticking(e, ln, ln), hype: 0.4, line: true });
    } else if (e.act === 'fg' || e.act === 'punt' || e.act === 'snap') add('line', 1.2, { e, i, ...before(e), ...(e.pc != null ? ticking(e, 1.2, 1.2) : {}), hype: 0.4, line: true });
    else if (e.act === 'kick') { const prevI = (() => { for (let j = i - 1; j >= 0; j--) if (['snap', 'fg', 'punt'].includes(E[j].act)) return j; return -1; })(); if (prevI >= 0 && E[prevI].q === e.q) add('crowd', 3, { cam: 'crowd', hype: 0.45, cheer: -1 }); /* (GB-20a the kicking teams run on while the picture is on the stand) */ add('line', 1.4, { e, i, ...before(e), hype: 0.45, line: true, call: { key: e.kind === 'onside' ? 'tv.gi.call.onside' : 'tv.gi.call.kickoff', team: e.off } }); }
    const o = { hype: 0.4, cheer: -1, cam: e.act === 'fg' ? 'kick' : 'main' };
    const nm = (tm, who) => ({ team: tm, who });
    if (e.act === 'kick') {
      if (e.res === 'live') { o.call = { key: 'tv.gi.call.livetd', team: e.off }; o.hype = 1; o.cheer = e.off; }
      else if (e.res === 'tb') o.call = { key: e.late ? 'tv.gi.call.latetb' : 'tv.gi.call.touchback', ...(e.late ? { team: e.rec, who: e.who } : {}) }; else if (e.res === 'short' || e.res === 'oob') o.call = { key: 'tv.gi.call.kickshort', team: e.off };
      else if (e.kind === 'onside') { o.call = { key: e.got ? 'tv.gi.call.onsidegot' : 'tv.gi.call.onsidelost', team: e.got ? e.off : e.rec }; o.hype = 0.9; o.cheer = e.got ? e.off : e.rec; }
      else if (e.td) { o.call = { key: 'tv.gi.call.rettd', ...nm(e.rec, e.who) }; o.hype = 1; o.cheer = e.rec; }
      else o.call = { key: 'tv.gi.call.return', ...nm(e.rec, e.who), n: Math.max(0, Math.round(e.spot)) };
    } else if (e.act === 'punt') {
      o.call = e.res === 'block' ? { key: 'tv.gi.call.puntblock', team: 1 - e.off } : e.res === 'fc' ? { key: 'tv.gi.call.fair', ...nm(1 - e.off, e.who) } : e.res === 'tb' ? { key: 'tv.gi.call.touchback' } : e.res === 'muff' ? { key: 'tv.gi.call.muff', ...nm(1 - e.off, e.who) } : e.td ? { key: 'tv.gi.call.rettd', ...nm(1 - e.off, e.who) } : { key: 'tv.gi.call.punt', team: e.off, n: e.dist };
      if (e.res === 'block' || e.td) { o.hype = 1; o.cheer = 1 - e.off; }
    } else if (e.act === 'fg') {
      o.call = { key: e.kind === 'pat' ? (e.good ? 'tv.gi.call.patgood' : 'tv.gi.call.patmiss') : e.blocked ? 'tv.gi.call.fgblock' : e.good ? 'tv.gi.call.fggood' : 'tv.gi.call.fgmiss', team: e.off, who: K_AT, n: e.dist };
      o.hype = e.kind === 'fg' ? 0.8 : 0.4; o.cheer = e.good ? e.off : 1 - e.off;
    } else if (e.act === 'snap') {
      const car = e.car, d = 1 - k;
      if (e.res === 'kneel') o.call = { key: 'tv.gi.call.kneel', team: k };
      else if (e.o === 'spike') o.call = { key: 'tv.gi.call.spike', team: k };
      else if (e.hail && e.res === 'inc') { o.call = { key: 'tv.gi.call.hailmiss', team: k }; o.hype = 0.8; o.cheer = 1 - k; }
      else if (e.try) { o.call = { key: e.good ? 'tv.gi.call.twogood' : 'tv.gi.call.twomiss', team: k }; o.hype = 0.8; o.cheer = e.good ? k : d; }
      else if (e.pen) { o.call = { key: 'tv.gi.call.flagdown' }; o.cheer = 1 - e.pen.team; o.hype = 0.5; o.flag = true; } // (GB-23 the flag seen on the play; the call itself is the white cap's, after)
      else if (e.res === 'int') { o.call = { key: e.pick6 ? 'tv.gi.call.pick6' : 'tv.gi.call.int', ...nm(d, e.picked) }; o.hype = 1; o.cheer = d; }
      else if (e.res === 'fum') { o.call = { key: e.lost ? 'tv.gi.call.fumlost' : 'tv.gi.call.fumkept', ...nm(e.lost ? d : k, e.tk), who2: car, other: k }; o.hype = 0.95; o.cheer = e.lost ? d : k; }
      else if (e.safety) { o.call = { key: 'tv.gi.call.safety', ...nm(d, e.tk) }; o.hype = 1; o.cheer = d; }
      else if (e.td) { o.call = { key: e.kind === 'pass' ? 'tv.gi.call.tdpass' : 'tv.gi.call.tdrun', ...nm(k, car), who2: QB }; o.hype = 1; o.cheer = k; }
      else if (e.res === 'sack') { o.call = { key: 'tv.gi.call.sack', ...nm(d, e.tk) }; o.hype = 0.85; o.cheer = d; }
      else if (e.res === 'inc') { o.call = e.thr?.res === 'tip' ? { key: 'tv.gi.call.tipped', ...nm(d, e.thr.by) } : e.thr?.res === 'pbu' ? { key: 'tv.gi.call.pbu', ...nm(d, e.thr.by) } : e.thr?.res === 'away' ? { key: 'tv.gi.call.away', team: k } : { key: 'tv.gi.call.inc', team: k }; o.cheer = d; o.hype = 0.4; }
      else if (e.downs) { o.call = { key: 'tv.gi.call.downs', team: d }; o.hype = 0.9; o.cheer = d; }
      else if (e.first) { o.call = { key: e.yds >= 15 ? (e.kind === 'pass' ? 'tv.gi.call.bigpass' : 'tv.gi.call.bigrun') : 'tv.gi.call.first', ...nm(k, car), n: e.yds }; o.hype = e.yds >= 15 ? 0.8 : 0.55; o.cheer = k; }
      else { const mv = (e.moves || []).find((x) => x.miss && MOVE_CALL[x.kind]); const tk = (e.moves || []).find((x) => x.kind === 'tackle')?.by; o.call = mv ? { key: MOVE_CALL[mv.kind], ...nm(k, car), who2: mv.by, other: d } : tk >= 0 ? { key: e.yds < 0 ? 'tv.gi.call.bighit' : e.kind === 'pass' ? 'tv.gi.call.catchtk' : 'tv.gi.call.runtk', ...nm(k, car), who2: tk, other: d, n: e.yds } : { key: e.kind === 'pass' ? 'tv.gi.call.catch' : 'tv.gi.call.run', ...nm(k, car), n: e.yds }; o.hype = 0.35; o.cheer = e.yds >= 4 ? k : e.yds <= 0 ? d : -1; }
      if (e.yds <= 0 && !e.td && e.down === 3 && e.res !== 'inc') o.cheer = d;
    }
    const b = live(e, i, o); if (b.flag) st.flag = false; lastPlay = { i, b };
    if (isFinite(b.e?.t)) lastSnapT = b.e.t;
    // after it: the pile, a celebration, the replay (GB-4, GB-6)
    const scored = e.td || (e.act === 'fg' && e.kind === 'fg' && e.good) || e.safety;
    if (e.td) add('celebrate', 3, { cam: 'endzone', e, i, team: e.pick6 ? 1 - k : e.act === 'punt' || e.act === 'kick' ? (e.td === 1 ? e.off : e.act === 'kick' ? e.rec : 1 - e.off) : k, hype: 1, cheer: o.cheer });
    else if (e.pen) { // GB-23 the flag: the play over, the flag on the grass; the official who threw it with the white cap; the white cap's signal and the call; then the spot and the down moved. Both clocks stopped (GR-10b)
      const was = { ...before(e), clock: [clk, clk], flag: true, e, i }, pc = { key: PEN_CALL[e.pen.kind], team: e.pen.team, who: e.pen.who, n: Math.abs(e.pen.yds) };
      add('after', AFTER_SECS, { ...was, hype: 0.4, cheer: o.cheer, settle: true }); add('confer', CONFER_SECS, { ...was, hype: 0.3, cheer: -1, settle: true }); add('signal', SIGNAL_SECS, { ...was, hype: 0.45, cheer: o.cheer, call: pc, settle: true }); }
    else if (e.act === 'snap' || e.act === 'kick' || e.act === 'punt') add('after', AFTER_SECS, { e, i, hype: Math.max(0.25, o.hype * 0.7), cheer: o.cheer, settle: true });
    // (GB-4b the play again at speed from the end zone, then its moment slowed, from the field's level on the sideline)
    if (big) { const [from0, to0] = replayWindow(e), d0 = Math.max(REPLAY_SECS, to0 - from0); /* (GB-4e the whole play, or from its first key moment to how it ended) */ add('replay', d0, { cam: 'endzone', rp: { i, t0: t, dur: d0, from: from0, to: to0 }, replay: true, hype: 0.5, e, i }); /* (at its own speed, on past the whistle to how it ended) */ clips.push({ t0: b.t - (beats[beats.indexOf(b) - 1]?.kind === 'line' ? beats[beats.indexOf(b) - 1].dur : 0), t1: t, team: o.cheer, i });
      if (playValue(e) >= REPLAY_BAR && e.act !== 'fg') { const km = keyMoment(e), from = Math.max(0, km - 0.6), to = Math.min((e.rt || 2) + 0.2, km + 0.7); /* (GB-4h one slowed look, short: the biggest moment and a beat either side) */ /* (GB-4e round the biggest moment and the ones next to it) */ /* (slowed through to how it ended: the tackle put down, the arms up) */ add('replay', (to - from) / SLOW_SPEED, { cam: 'low', rp: { i, t0: t, dur: (to - from) / SLOW_SPEED, from, to }, replay: true, slow: true, hype: 0.5, e, i, ...(e.td && e.act === 'snap' ? { call: { key: 'tv.gi.call.tdconfirm' } } : {}) }); /* (GB-6a every score is looked at again: the call confirmed) */ } }
    // (a catch on the sideline or at the back of the end zone: once more, slowed, at his feet: were they down in bounds?)
    { const ft = e.act === 'snap' && e.thr?.res === 'catch' && e.thr.to ? e.thr : null;
      if (ft) { const w2 = ft.to[1], dd = e.yl + ft.to[0]; if (w2 < 1.6 || w2 > WID - 1.6 || dd > LEN + END - 2.5) { const ct = ft.t + ft.air, fd = 1.1 / SLOW_SPEED; add('replay', fd, { cam: 'feet', rp: { i, t0: t, dur: fd, from: Math.max(0, ct - 0.4), to: ct + 0.7 }, replay: true, slow: true, hype: 0.6, e, i, call: { key: 'tv.gi.call.feet', team: k } }); } } }
    // (GB-4g a big play's second point of emphasis: another moment of it from another camera, the block that sprang it,
    // the man he made miss, the hit that ended it)
    if (false && big && e.act === 'snap') { /* (GB-4h withdrawn: one slowed look a play is enough) */ const km = keyMoment(e), k2 = keyPoints(e).filter((x) => x.w >= 1.5 && Math.abs(x.tt - km) > 1).sort((a2, b2) => b2.w - a2.w || a2.tt - b2.tt)[0];
      if (k2) { const fd = 1.6 / SLOW_SPEED, f0 = Math.max(0, k2.tt - 0.8); add('replay', fd, { cam: 'low', rp: { i, t0: t, dur: fd, from: f0, to: f0 + 1.6 }, replay: true, slow: true, hype: 0.5, e, i }); } }
    plays.push({ i, b, v: playValue(e), t: b.t, again: big });
    // (GB-21 the drive: each of a side's plays from when it got the ball to when it gave it up or scored)
    if ((e.act === 'snap' && !e.try) || e.act === 'punt' || (e.act === 'fg' && e.kind === 'fg')) {
      if (!cur || cur.k !== e.off) cur = { k: e.off, plays: [], yl0: e.yl, q0: e.q, t0: e.t };
      cur.plays.push(i); cur.q1 = e.q; cur.t1 = e.t + (e.dt || 0); cur.yl1 = e.act === 'snap' ? (e.spot != null && e.next === e.off ? e.spot : e.yl + (e.yds || 0)) : e.yl;
      const ends = e.td || e.act === 'punt' || e.act === 'fg' || e.safety || (e.act === 'snap' && e.next != null && e.next !== e.off);
      if (ends) { drive = { ...cur, end: e.td ? 'td' : e.act === 'punt' ? 'punt' : e.act === 'fg' ? (e.good ? 'fg' : 'fgmiss') : e.res === 'int' ? 'int' : e.res === 'fum' && e.lost ? 'fum' : e.downs ? 'downs' : 'other', last: i }; cur = null; } }
    if (scored && rng.chance(0.5)) add('crowd', 1.6, { cam: 'crowd', hype: 1, cheer: o.cheer });
    if (e.act === 'punt' && !e.td && e.res !== 'block') tv.window('punt');
  }
  narrate(m, beats);
  return signOff(add, beats, finale, pace, m, cast, clips, m.winner < 0 ? { key: 'tv.gi.call.tie' } : { key: 'tv.gi.call.wins', team: m.winner }); // (GR-19a level after overtime: a tie)
}
// GB-19 the story of the game, told in the quiet moments (a sideline shot, the huddle, the walk back, the crowd), not
// the plays' details: before it, one side's strength against the other's (where each ranks coming in); during it, how
// that is going against what was expected (a strength held to nothing, a weakness running riot, a side doing what it
// does), and late, what a side behind needs. Never more than one a couple of minutes.
function narrate(m, beats) {
  const tm = m.teams?.map((x) => x.team ?? x) ?? [0, 1]; let pv = null; try { pv = previewOf('gridiron', tm); } catch { pv = null; } if (!pv) return;
  const rk = (key, s) => pv.stats.find((x) => x.key === key)?.rank[s] ?? 6, per = tm.map((i) => sideLine('gridiron', i));
  const pre = [];
  for (const s of [0, 1]) { const o = 1 - s;
    pre.push({ v: Math.abs(rk('pyd', s) - rk('pick', o)) < 3 && rk('pyd', s) <= 4 ? 9 - rk('pyd', s) : 12 - rk('pyd', s) - (12 - rk('pick', o)) / 2, call: { key: 'tv.gi.nar.pre.pass', team: s, other: o, r1: rk('pyd', s), r2: rk('pick', o) } });
    pre.push({ v: 12 - rk('ryd', s) - (12 - rk('ga', o)) / 2, call: { key: 'tv.gi.nar.pre.rush', team: s, other: o, r1: rk('ryd', s), r2: rk('ga', o) } });
    pre.push({ v: 12 - rk('sk', o) - (12 - rk('int', s)) / 2, call: { key: 'tv.gi.nar.pre.rushD', team: s, other: o, r1: rk('int', s), r2: rk('sk', o) } }); }
  pre.sort((a, b) => b.v - a.v);
  const live = [{ p: 0, r: 0 }, { p: 0, r: 0 }], qs = quarterSecs(1), said = new Map(); let last = -999, preN = 0;
  let prev = null;
  for (const b of beats) {
    const e = b.e, stale = !b.call || (prev && prev.call === b.call && !prev.nar); prev = b; // (a call carried on from the play before: the booth is free to talk)
    if (b.kind === 'snap' && e?.act === 'snap' && e.res !== 'pen' && !e.try) { const side = e.off, k = e.kind; if (k === 'pass' && e.caught) live[side].p += e.yds || 0; else if (k === 'run' || k === 'scramble') live[side].r += e.yds || 0; }
    if (!stale || b.scene !== 'field' || !['caller', 'huddle', 'back', 'crowd'].includes(b.kind) || b.t - last < 60 || b.dur < 2) continue; // (GB-19a the booth keeps the story going: a line every minute or so of quiet)
    const frac = clamp((((b.q ?? 1) > 4 ? 4 : b.q ?? 1) - 1 + (b.clock?.[0] ?? 0) / qs) / 4, 0, 1);
    let call = null;
    if (preN < 2 && frac < 0.2) call = pre[preN++]?.call;
    else if (frac > 0.85 && b.score && Math.abs(b.score[0] - b.score[1]) <= 8 && b.score[0] !== b.score[1]) { const s = b.score[0] < b.score[1] ? 0 : 1; call = { key: 'tv.gi.nar.need', team: s, n: Math.abs(b.score[0] - b.score[1]) }; }
    else if (frac > 0.2) { const cands = [];
      for (const s of [0, 1]) for (const [key, f, st] of [['pyd', 'p', 'tv.gi.nar.s.pass'], ['ryd', 'r', 'tv.gi.nar.s.rush']]) { const want = (per[s][key] || 0) * frac, got = live[s][f], r = rk(key, s);
        if (want < 15) continue; const ratio = got / want;
        if (r <= 4 && ratio < 0.6) cands.push({ v: 1 - ratio + (5 - r) * 0.1, call: { key: 'tv.gi.nar.under', team: s, other: 1 - s, r1: r, n: got, stat: st } });
        else if (r >= 8 && ratio > 1.4) cands.push({ v: ratio - 1 + (r - 7) * 0.1, call: { key: 'tv.gi.nar.over', team: s, other: 1 - s, r1: r, n: got, stat: st } });
        else if (r <= 3 && ratio > 0.9) cands.push({ v: 0.2, call: { key: 'tv.gi.nar.plan', team: s, other: 1 - s, r1: r, n: got, stat: st } }); }
      call = cands.sort((a, b2) => b2.v - a.v)[0]?.call ?? null; }
    if (call) { const id = `${call.key}:${call.team}:${call.stat ?? ''}:${call.n != null && call.key === 'tv.gi.nar.need' ? call.n : ''}`, was = said.get(id); if (was && (b.t - was.t < 600 || was.n >= 3)) continue; said.set(id, { t: b.t, n: (was?.n ?? 0) + 1 }); b.call = call; b.nar = true; last = b.t; } // (a storyline told once, maybe twice, never again straight away)
  }
}
export const highlights = (bc) => bc.clips;
