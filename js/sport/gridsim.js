// Grid Iron's play engine (docs/GRIDIRON.md, Stage 23): one snap played out on the field. Twenty-two players, each with
// a job, moving as their numbers let them (speed: how fast in a line, agility: how quickly across and round a turn,
// power: how much ground they hold; technique lifting all three). Every meeting of them is a matchup, played as Prize
// Packing's shoot is played: the aggressors pick one of four moves (power, speed, agility, technique), the readers guess
// it at once (GM-2). What a shoot is worth is ground (GM-3): the winner gains it by his numbers in the move, the loser
// gives up less of it by his power, his speed or his agility; a man past the other (in front of him or beside him) is
// free. The yards, sacks, picks and tackles are what the matchups make, and the play records where everyone was and what
// he was doing, so the picture plays back what happened (GM-18).
//
// Coordinates: d is yards past the line of scrimmage toward the goal the offence attacks; w is yards across, 0 the far
// sideline, WID the near one. Times are seconds from the snap. The offence's eleven are its squad places 0 … 10, the
// defence's 11 … 21 (content/gridteams.js OFFENCE, DEFENCE).
import { clamp } from '../util.js';
import { roll, basicPhase, tablePhase, sideValue, LOSE, COUNTER, ESCAPE } from './matchup.js';
import { TUNING } from '../content/tuning.js';
import { engineOf, ROUTES, GAPS as GAP_W, AREAS } from '../content/griddesigns.js';
import { MOVE, motionOf, steer, frameShare, heightOf, weightOf, capOf } from './gridbody.js';

const hyp = (x, y) => Math.sqrt(x * x + y * y); // (Math.hypot, without its care for overflow: this runs a great many times)

export const WID = 160 / 3, MID = WID / 2;
export const PROBE = { on: false }; // (a tool's count of every shoot by kind, numbers a side and result: tools only)
export const MOVES = ['pow', 'spd', 'agi', 'tec'], OPP = { pow: 'agi', agi: 'pow', spd: 'tec', tec: 'spd' };
// each kind of matchup (what a win means): the skill (content/gridteams.js SKILLS, docs/MATCHUPS.md MX-2) the engager
// brings to it and the skill the engaged brings, and about how long its motions take a middling man (GM-31). Its plays
// and counters are the four, one on each trait, by the basic pattern (MX-7), named by MOVE_NAMES; cOn (a lever, MX-12):
// the plays the engaged can counter-punch at all (the rest of the opposite counters only escape them): a block can be
// shed outright only off a reach, a rush never stoned outright (the blocker backing up can only stay in front of him), a route jumped only at the release or the break, a
// passer fooled only by a disguise he is quick to or slow to see through
const KINDS = {
  runblock: { a: 'blocking', b: 'defending', secs: 0.45 },
  passrush: { a: 'defending', b: 'blocking', secs: 0.36 },
  climb: { a: 'blocking', b: 'defending', secs: 0.4 },
  stalk: { a: 'blocking', b: 'defending', secs: 0.4 },
  tackle: { a: 'tackling', b: 'carrying', secs: 0.3 },
  wrapped: { a: 'tackling', b: 'carrying', secs: 0.3 }, // (MX-8 a tackle's second phase: his arms round him, the runner can escape it, driving his legs, but not turn it round)
  route: { a: 'running', b: 'defending', secs: 0.35 },
  mirror: { a: 'defending', b: 'running', secs: 0.35 }, // (a cover in press or in man engaging his man (the owner, 22 December))
  sack: { a: 'defending', b: 'passing', secs: 0.35 },
  ball: { a: 'defending', b: 'catching', secs: 0.25 },
  scramble: { a: 'carrying', b: 'carrying', secs: 0.3 },
  check: { a: 'running', b: 'reading', secs: 0 }, // (MX-5 a read at a distance: the engager's skill by his intent, CHECK_TY; the engaged reading him)
  adjust: { a: 'catching', b: 'passing', secs: 0 }, // (a receiver getting to a ball thrown off him, against the throw)
  eyes: { a: 'passing', b: 'reading', secs: 0 }, // (GM-25 a defender reading the passer's eyes and his throw at a distance)
  pick: { a: 'catching', b: 'defending', secs: 0 }, // (GM-27, GM-28 a ball off the receiver toward the cover: the receiver going back for it, the defender playing it)
  place: { a: 'passing', b: 'defending', secs: 0 }, // (GM-28 the throw: the passer's placement against the cover who can get to where it is going (MX-18), with his covering: it had been his catching, from when the engaged was the receiver, so a cover's coverage never came into the throw)
  read: { a: 'reading', b: 'defending', secs: 0 }, // (MX-5 the passer reading a route against its cover: what he sees)
};
// GM-20 the intents a read at a distance is between, and the skill each brings to it
const CHECK_TY = { block: 'blocking', route: 'running', fake: 'carrying', pump: 'passing', escape: 'carrying', rush: 'reading', cover: 'reading', run: 'reading', spy: 'reading', deep: 'reading' };
// (the old names of the kinds of meeting, as the reads before the snap give them: each a skill)
export const TY_SKILL = { carry: 'carrying', pass: 'passing', route: 'running', protect: 'blocking', runblock: 'blocking', shed: 'defending', tackle: 'tackling', rush: 'defending', cover: 'defending', pocket: 'defending', read: 'reading', catch: 'catching', chase: 'chasing' };
const skillName = (x) => TY_SKILL[x] ?? x;
export const MOVE_NAMES = {
  runblock: { pow: 'drive', spd: 'reach', agi: 'scoop', tec: 'leverage' }, passrush: { pow: 'bull', spd: 'speed', agi: 'spin', tec: 'hands' },
  tackle: { pow: 'hit', spd: 'dive', agi: 'strip', tec: 'wrap' }, carry: { pow: 'stiff', spd: 'sprint', agi: 'spin', tec: 'cut' },
  route: { pow: 'release', spd: 'stem', agi: 'break', tec: 'craft' }, mirror: { pow: 'jam', agi: 'mirror', spd: 'trail', tec: 'read' }, sack: { pow: 'bull', spd: 'chase', agi: 'swipe', tec: 'contain' },
  pocket: { pow: 'stepup', spd: 'rollout', agi: 'slide', tec: 'getitout' }, ball: { pow: 'hit', spd: 'undercut', agi: 'rake', tec: 'highpoint' },
};
const SKILL_POS = new Set(['QB', 'RB', 'WR', 'TE']);
// MX-1 a man's PAST in a skill as he brings it: technique lifting power, agility and speed toward, and past, what the
// body alone would reach
export const pastOf = (p, skill, T) => { if (skill === 'throwOnRun') { const a = pastOf(p, 'passing', T), b = pastOf(p, 'running', T), g = (m) => Math.sqrt(a[m] * b[m]); return { pow: g('pow'), agi: g('agi'), spd: g('spd'), tec: g('tec') }; } /* (GM-28g throwing on the move: his passing and his running together, each trait the two's geometric mean: a good passer who runs well throws on the run well, either one poor pulls it down) */ const k = p.sk?.[skillName(skill)] ?? { pow: p.str ?? 0.5, agi: p.agi ?? 0.5, spd: p.spd ?? 0.5, tec: p.tec ?? 0.5 }, tec = k.tec, lift = (x) => x + T.tecLift * tec * (1.15 - x); return { pow: lift(k.pow), agi: lift(k.agi), spd: lift(k.spd), tec }; };
// the phase of a kind of meeting: its plays and counters (MX-6, MX-7), named for the calls
// MX-21 the phase of a kind of meeting: its table's plays and counters (the tuner's, TUNING.gridMatch), else the basic
// pattern. A kind with no table of its own uses its family's (a climb and a stalk are run blocks)
const FAMILY = { tackleSide: 'tackle', tackleBehind: 'tackle', tackleTripped: 'tackle', climb: 'runblock', stalk: 'runblock' };
export const matchTable = (kind) => TUNING.gridMatch?.[kind] ?? TUNING.gridMatch?.[FAMILY[kind]] ?? null;
const phaseOf = (kind) => { const tb = matchTable(kind); return tb ? tablePhase(tb) : basicPhase(MOVE_NAMES[kind] ?? {}); };
// MX-7 … MX-10 a roll in the old result's words, for the play's code: lose → win (the engager's result), counter → rev
// (the engaged's own, and the next roll his), escape → hold (stood up to it: his counter's number as good as the play's)
// or nil (slipped it)
export function resolve(rng, T, kind, as, rs, skA, skB, numOf, out = null) {
  const val = (xs, sk) => Object.fromEntries(MOVES.map((m) => [m, sideValue(xs.map((x) => numOf(x, sk, m)), T.crowdShare)]));
  const lead = (x, sk) => Object.fromEntries(MOVES.map((m) => [m, numOf(x, sk, m)]));
  const r = roll(rng, phaseOf(kind), { val: val(as, skA), lead: lead(as[0], skA), leads: as.slice(0, 2).map((x) => lead(x, skA)), n: as.length }, rs.length ? { val: val(rs, skB), lead: lead(rs[0], skB), leads: rs.slice(0, 2).map((x) => lead(x, skB)), n: rs.length } : null, { out, shift: T.contest, each: true });
  const m = r.play.m, res = r.rel === LOSE ? 'win' : r.rel === COUNTER ? 'rev' : r.gap <= 0 ? 'hold' : 'nil';
  // (P1 of docs/GRIDIRON-LEVERAGE-PROPOSAL.md, tried 22 December and taken back: sizing a result by the winner's margin
  // instead of the absolute gap made a better passer and a better line count for more, but took most of a better
  // cover's edge away, measured twice; see the proposal's P1 result before trying it again)
  return { m, c: r.counter?.m, res, by: clamp(Math.abs(r.gap) + 0.15, 0.05, 0.6), gap: r.gap, shifted: r.shifted };
}

// GM-29 a shoot between two men before the snap (the reads at the line: js/sport/gridiron.js), the same matchup (MX-7):
// a the engager (bringing skill ta), b the engaged (tb), each his numbers as he comes into the snap, na and nb his edge,
// legs and mood. → { m (his play's trait), g (the counter's), res }
export function shoot1(rng, T, a, ta, b, tb, na = 1, nb = 1) {
  const r = resolve(rng, T, 'check', [a], [b], ta, tb, (x, sk, m) => pastOf(x, sk, T)[m] * (x === a ? na : nb));
  return { m: r.m, g: r.c, res: r.res };
}

// MX-21 a matchup outside a snap (a kick, the snap count, the try, a hit's aftermath), played out at once: its table's
// phases in a row, the engager winning every one for his result. A and B: players, or a thing with numbers ({ sk: {
// skill: PAST } }: a kick's distance, the hang of a punt). na, nb: a man's numbers as he comes into it (his legs, his
// discipline). → the last roll ({ res: 'win' | 'hold' | 'nil' | 'rev', m (the play's trait), c (the counter's) })
// MX-24 a matchup's progression: its table played as many times as its phases, then on into the table it leads to
// (then: a tackle's hit, then the wrap with the runner still going), each its own plays and counters. → [kind …]
export const progression = (kind) => { const out = []; let k = kind; const seen2 = new Set(); while (k && !seen2.has(k) && out.length < 8) { seen2.add(k); const tb = matchTable(k); for (let i = 0; i < Math.max(1, tb?.phases ?? 1); i++) out.push(k); k = tb?.then; } return out.length ? out : [kind]; };
export const thing = (skill, v) => ({ sk: { [skill]: typeof v === 'object' ? { pow: v.pow ?? 0, agi: v.agi ?? 0, spd: v.spd ?? 0, tec: v.tec ?? 0 } : { pow: v, agi: v, spd: v, tec: v } } }); // (v: one number for all four, or each its own: a situation that leans)
export function trialOf(rng, T, kind, A, B, ta = null, tb = null, na = 1, nb = 1) {
  const As = [].concat(A), Bs = [].concat(B);
  let r = null; for (const k of progression(kind)) { const tbl = matchTable(k), sa = ta ?? tbl?.a, sb = tb ?? tbl?.b; r = resolve(rng, T, k, As, Bs, sa, sb, (x, sk, m) => pastOf(x, sk, T)[m] * (As.includes(x) ? na : nb)); if (r.res !== 'win') return r; }
  return r;
}

// ---------- the plays (GM-16) ----------
// A run: its hole (across from the ball: + toward the near sideline when it goes right), whether it fakes the other way
// first (a counter), the handoff (a toss for the sweep). A pass: the drop (yards behind the line), how many protect
// (five: the line; six: and the back; seven: and the tight end), each receiver's route ([d, across] points from where he
// lines up, across turned toward the outside of his side), its first and second read and when they come.
// GM-9c the run game's schemes (pull: who of the line pulls and what for: pg/pt the play side's guard and tackle,
// bg/bt the back side's; kick: out on the end man on the line; lead: up through the hole on the first backer; trap: on
// the man left unblocked over the play side guard. fb: the fullback's job: lead (through the hole on the backer), kick
// (out on the end man). carrier: fb (the fullback's dive), wr (the end around: the back side's wideout across behind
// the line); otherwise the tailback). A trap leaves its man unblocked on purpose; a power and a counter down-block the
// play side, the pullers coming round; a sweep and a toss reach the play side, the pullers leading round the end.
export const RUNS = {
  dive: { hole: 0.8, counter: false, hand: 0.55, fb: 'lead' }, divecounter: { hole: 0.8, counter: true, hand: 0.7 },
  iso: { hole: 0.8, counter: false, hand: 0.65, fb: 'lead', needFb: true }, // (the isolation: the fullback on the middle backer, the back off his block)
  trap: { hole: 1.5, counter: false, hand: 0.6, trap: true, pull: ['bg:trap'] },
  power: { hole: 2.3, counter: false, hand: 0.7, down: true, pull: ['bg:lead'], fb: 'kick', needFb: true },
  counter: { hole: 3, counter: true, hand: 0.8, down: true, pull: ['bg:kick', 'bt:lead'] },
  offtackle: { hole: 3.6, counter: false, hand: 0.6, fb: 'kick' }, offtacklecounter: { hole: 3.6, counter: true, hand: 0.75 },
  sweep: { hole: 9.5, counter: false, hand: 0.75, toss: true, reach: true, pull: ['bg:lead'], fb: 'lead' }, /* (the play side reaches, its tackle on the end; the back side guard pulls round to lead) */ sweepcounter: { hole: 9.5, counter: true, hand: 0.6, toss: true, reach: true },
  toss: { hole: 9.5, counter: false, hand: 0.45, toss: true, reach: true, pull: ['pg:lead'], fb: 'lead' }, /* (the play side guard pulls to lead; the tackle reaches the end) */
  endaround: { hole: 8, counter: false, hand: 1.0, carrier: 'wr' }, // (the wideout from the back side across behind the line, the back faking the dive)
  fbdive: { hole: 0.6, counter: false, hand: 0.35, carrier: 'fb', needFb: true }, // (third and inches: the fullback straight in behind the wedge)
  draw: { hole: 0.8, counter: false, hand: 1.1 }, // (GK-1 the draw: it looks like a pass, the handoff late, the rush gone by)
};
// GM-9d the formations and where the backs line up (yards behind the line of scrimmage, as football's are): under
// centre with one back (the back at 6½), the I (the fullback at 4½, the tailback at 7), the pistol (the passer at 4,
// the back behind him at 6½), the shotgun (the passer at 4½, the back beside him), and the jumbo for the goal line and
// third and inches (the I tight: the fullback at 4, the ends in). In the I and the jumbo the slot's place is the
// fullback: the squad's bench back.
export const FB_FORMS = new Set(['iform', 'jumbo']);
// (GT-7c the back's check-down sits over the line: its depths from the line of scrimmage, not from where he lines up,
// between the line's bodies and the backers behind them, the ball dropped over the line's heads; out wide is the flat)
const FROM_LINE = new Set(['check']);
const R = { // routes, [d, out] (out: toward the near sideline of his side)
  slant: [[2, 0], [7, -5]], flat: [[1, 3], [3, 9]], go: [[6, 0], [30, 1]], hitch: [[6, 0], [5, 0]], corner: [[10, 0], [18, 7]], post: [[10, 0], [22, -7]],
  stick: [[6, 0], [6, 1]], cross: [[2, -2], [5, -22]], dig: [[12, 0], [13, -10]], out: [[10, 0], [10, 6]], wheel: [[2, 5], [20, 7]], check: [[0.5, -1], [2.5, -1.5]],
  screen: [[1, 3], [2, 7]], seam: [[8, 0], [26, 0]], block: null,
};
for (const [k, v] of Object.entries(ROUTES)) R[k] ??= v; // (GK-17c the rest of the route tree, for designed plays)
export const PASSES = {
  quick: { drop: 3, protect: 5, routes: { 2: 'slant', 3: 'slant', 4: 'flat', 5: 'stick', 1: 'check' }, reads: [2, 4], at: [1.4, 1.9] },
  stick: { drop: 4, protect: 5, routes: { 2: 'go', 3: 'hitch', 4: 'flat', 5: 'stick', 1: 'check' }, reads: [5, 4], at: [1.8, 2.4] },
  mesh: { drop: 4, protect: 5, routes: { 2: 'corner', 3: 'cross', 4: 'cross', 5: 'dig', 1: 'flat' }, reads: [3, 2], at: [2.1, 2.7] },
  smash: { drop: 5, protect: 6, routes: { 2: 'hitch', 3: 'corner', 4: 'corner', 5: 'seam', 1: 'block' }, reads: [3, 2], at: [2.3, 2.9] },
  verticals: { drop: 6, protect: 6, routes: { 2: 'go', 3: 'go', 4: 'seam', 5: 'seam', 1: 'block' }, reads: [2, 5], at: [2.8, 3.4] },
  pashot: { drop: 6, protect: 7, fake: true, routes: { 2: 'post', 3: 'dig', 4: 'go', 5: 'block', 1: 'block' }, reads: [2, 3], at: [3.0, 3.6] },
  hail: { drop: 6, protect: 6, hail: true, routes: { 2: 'go', 3: 'go', 4: 'seam', 5: 'seam', 1: 'block' }, reads: [2, 3], at: [2.7, 3.3] }, // (GK-9 the last play: everyone to the end zone, one heave)
  screen: { drop: 7, protect: 5, screen: true, routes: { 2: 'go', 3: 'go', 4: 'slant', 5: 'block', 1: 'screen' }, reads: [1, 1], at: [1.1, 1.5] },
};
// which plays answer each call (GR-3's categories)
export const PLAYS_OF = { in: ['dive', 'divecounter', 'iso', 'trap', 'power', 'draw'], out: ['offtackle', 'offtacklecounter', 'counter', 'sweep', 'sweepcounter', 'toss', 'endaround'], quick: ['quick', 'stick', 'mesh'], deep: ['smash', 'verticals'], screen: ['screen'], pa: ['pashot'] };

// GM-9d where the twenty-two line up: the offence by its formation and personnel (shifted men where they went: align),
// the defence by its call (deep: how far back a prevent sits). → { OF, DF } ([d, w] each, squad order)
export function lineUp(form = 'under', pers = '11', w0 = MID, defc = 'zone', deep = 0, kick = false, align = null, spots = null, dspots = null) {
  const side = (dw) => clamp(w0 + dw, 2, WID - 2), fbOn = FB_FORMS.has(form) && !kick, jumbo = form === 'jumbo', te2 = pers === '12', wr4 = pers === '10', box = defc === 'box';
  const qbAt = form === 'gun' ? [-4.5, w0] : form === 'pistol' ? [-4, w0] : [-1.2, w0], rbAt = form === 'gun' ? [-4.5, w0 + 1.6] : form === 'iform' ? [-7, w0] : [-6.5, w0];
  const OF = [qbAt, rbAt, [-1, side(jumbo ? -10 : -17)], [-1, side(jumbo ? 10 : 17)], fbOn ? [jumbo ? -4 : -4.5, w0] : te2 ? [-1, side(-4.6)] : [-1.6, side(-9)], wr4 ? [-1.6, side(9)] : [-1, side(4.6)], [-1, side(-3)], [-1, side(-1.5)], [-0.5, w0], [-1, side(1.5)], [-1, side(3)]]
    .map((f, n) => (spots?.[n] && !kick ? [spots[n][0], side(spots[n][1])] : f)) // (GK-21 the formation's own spots: [yards off the ball, yards across from it])
    .map((f, n) => (align?.[n] != null ? [f[0], clamp(align[n], 1.5, WID - 1.5)] : f)); // (GK-10 a shift: where he lined up last)
  const DF = [[1, side(box ? -3.8 : -4.9)], [1, side(-1)], [1, side(1.2)], [1, side(box ? 3.8 : 5.6)], // (the ends wide, outside the tackle and the end: room to bend the corner; in a stacked box tight on the tackles, to stop the run)
    [4.5 + deep * 0.4, side(-5)], [4.5 + deep * 0.4, w0], [4.5 + deep * 0.4, side(5)], [6 + deep, OF[2][1]], [6 + deep, OF[3][1]], [13 + deep, side(-6)], [box ? 5 : 11 + deep, side(box ? 3 : 6)]];
  if (dspots && !kick) dspots.forEach((f, n) => { if (f) DF[n] = [f[0] + (n >= 7 ? deep : n >= 4 ? deep * 0.4 : 0), f[1] == null ? DF[n][1] : side(f[1])]; }); // (GK-25 the front's own spots; a corner's across left over his receiver)
  return { OF, DF };
}

// ---------- one snap ----------
// A kick's return is played the same way (GM-19): ctx.kick = { kind: 'kick' | 'punt', land (the receiving side's
// yard line where he catches it, which is yl), w, start (where the kick's play left everyone, KP-10) },
// the receiving side's eleven as `off` (the returner first), the kicking side's as `dfn`; d counts from the catch.
// ctx: { rng, T (the tuning), play (a RUNS or PASSES name), def (the defence's call), yl (the ball's spot from the
// offence's own goal), w0 (the ball across), form ('gun' | 'under'), off: [11 players], dfn: [11 players], num(k, i):
// the edge and the legs and the mood folded in (a multiplier), lite (no tracks) }. What the call and the reads at the line
// made of it (GM-29, GK-10): dir (the run's side, the play's strong side: ±1), drop (yards more or less than the play's),
// routes ({ slot: route }), keep (a slot kept in to block), align ({ slot: w }, where a shift left him), motion ({ slot,
// dir }: going across at the snap), hot (the passer saw the blitz coming), unset ([defence places] not set at the snap). A player: the squad's numbers
// (spd, str, agi, tec, hands, blk, rush, cov, tkl, arm, acc, …) and pos.
// → { kind, res, d, w, tt, car (the carrier's place; on the defence's side if it changed hands), tk (the tackler's), thr,
// moves (the play's matchups worth a call), pens (flags the matchups drew), poss (0: the offence has it at the end, 1:
// the defence), td (the side that scored, or -1), tracks, ball, states }
export function playSnap(ctx) {
  const { rng, T, yl, kick } = ctx, KX = ctx.kicking || null, play = KX ? 'quick' : ctx.play, w0 = ctx.w0 ?? MID, goal = 100 - yl, back = -yl, DZ = ctx.design && !kick ? engineOf(ctx.design) : null, isRun = DZ ? DZ.run : !!RUNS[play], P = DZ ? DZ.P : RUNS[play] || PASSES[play]; // (GK-17 a designed play: its own hole and blocking, or its own routes and reads)
  const DT = 0.1, END = 30, gun = ctx.form === 'gun' || ctx.form === 'pistol';
  // ---- the players: where they line up, their numbers, their jobs ----
  const A = [...ctx.off, ...ctx.dfn].map((p, i) => ({ i, side: i < 11 ? 0 : 1, p, pos: p.pos, d: 0, w: w0, vd: 0, vw: 0, job: 'set', state: 's', eng: null, free: false, downTo: -1, beatTo: -1, mark: null, trail: 0, route: null, rt: 0, zone: null, out: false }));
  // (the officials where the crew stands at the snap: [d, w], facing, and how sharp each is; ctx.crew: the game's crew)
  const crew = (() => { const sh = ctx.crew || [0.7, 0.65, 0.6, 0.6, 0.62], toL = (d, w) => { const vd = -d, vw = w0 - w, l = hyp(vd, vw) || 1; return [vd / l, vw / l]; };
    return [[-12, w0 + 4], [6, w0], [0, -1], [0, WID + 1], [22, w0]].map(([d, w], n) => { const [fd, fw] = n === 2 ? [0, 1] : n === 3 ? [0, -1] : toL(d, w); return { d, w, fd, fw, tec: sh[n] }; }); })();
  const O = A.slice(0, 11), D = A.slice(11);
  for (const a of A) a.nm = ctx.num(a.side, a.i); // (his edge, legs and mood: fixed for the play)
  for (const a of A) a.legs = ctx.legs ? ctx.legs(a.side, a.i) : 1; // (GM-47 his legs as they are this snap: 1 fresh)
  for (const a of A) [a.fh, a.fw] = frameShare(a.p); // (GM-40 his frame: height and weight, 0 … 1)
  // GM-31f his body is his shoulders: half the width across them in pads (the breadth across the shoulders about a quarter
  // of his height and more with his weight, and the pads on top: some 23 inches for a 6-foot, 200-pound man, 27 for a
  // 6-foot-5, 320-pound lineman, 22 for a 5-foot-9 receiver), in yards; nothing else sets how much of him there is
  for (const a of A) a.sh = (0.26 * heightOf(a.p) + 0.015 * (weightOf(a.p) - 200) + 5) / 72;
  for (const a of A) a.disc = ctx.disc ? ctx.disc(a.side, a.i) : (a.p.disc ?? 0.5) * a.nm; // (his discipline as he plays: tired, frustrated)
  const side = (dw) => clamp(w0 + dw, 2, WID - 2), defc = ctx.def;
  // the offence (squad places): QB 0, RB 1, WR 2, 3, 4, TE 5, LT 6, LG 7, C 8, RG 9, RT 10
  const form = KX ? 'gun' : ctx.form || 'under', fbOn = FB_FORMS.has(form) && !kick, jumbo = form === 'jumbo';
  // (GR-31 personnel: 12 a second tight end in the slot's place, on the line on the other side; 10 a fourth receiver in
  // the tight end's place, in the slot off the line)
  const pers = ctx.pers || '11', te2 = pers === '12', wr4 = pers === '10';
  const deep = defc === 'prevent' ? (ctx.hail ? clamp(goal - 12, 7, 50) : 7) : 0, box = defc === 'box'; // (against the last heave the prevent sits back at the goal line)
  const { OF, DF } = lineUp(form, pers, w0, defc, deep, !!kick, ctx.align, ctx.design?.spots, ctx.ddesign?.spots);
  A.forEach((a, n) => { const f = n < 11 ? OF[n] : DF[n - 11]; a.d = f[0]; a.w = f[1]; a.home = f.slice(); });
  for (const n of ctx.unset || []) D[n].setTo = 0.5; // (GK-10 caught by the quick snap: still getting set)
  const dist = (a, b) => hyp(a.d - b.d, a.w - b.w);
  // what he is in each of the four (GM-1): his power, speed and agility, each lifted by his technique toward what a
  // better man would show (good technique makes up for what the body lacks), and the technique itself
  // MX-2 the four a man brings are his in the skill he is using this moment (ef): carrying with the ball; in a matchup,
  // the skill his side brings to it; going for a ball in the air, catching; else by his job (a route or a path:
  // running; a block: blocking; the rush or the cover: defending; after the ball: chasing; the passer: passing)
  const JOB_SKILL = { route: 'running', scramble: 'running', set: 'running', drop: 'passing', hand: 'carrying', carry: 'carrying', fake: 'carrying', pro: 'blocking', runblock: 'blocking', pull: 'blocking', climb: 'blocking', /* (GM-9s a pull is a block on its way: his blocking PAST moves him, as on his block) */ stalk: 'blocking', screen: 'blocking', block: 'blocking', rush: 'defending', free: 'defending', man: 'defending', zone: 'defending', spy: 'defending', cover: 'chasing' };
  const skillOf = (a) => { if (a === car) return 'carrying'; if (a.planting && a.pend) return 'running'; /* (GM-28g setting his feet is his footwork: his running skill's body, in the pocket or out of it) */ const mu = a.eng; if (mu) { const ks = KINDS[mu.kind]; return skillName((mu.as.includes(a) ? mu.ta ?? ks?.a : mu.tb ?? ks?.b) ?? 'running'); } if (ball.flight && (ball.flight.r === a || (a.side !== 0 && t >= ball.flight.t0 + (a.brk ?? 0.3)))) return a.side === 0 ? 'catching' : 'defending'; if (car && a.side !== poss) return 'chasing'; return JOB_SKILL[a.job] ?? 'running'; };
  for (const a of A) { let at2 = -1, sk2 = null, c2 = null; Object.defineProperty(a, 'ef', { get() { const sk = skillOf(a); if (at2 !== t || sk2 !== sk) { at2 = t; sk2 = sk; c2 = pastOf(a.p, sk, T); } return c2; } }); a.in = (sk) => pastOf(a.p, sk, T); }
  // a player's number for a move in a matchup: his number in the move, times his number in the matchup's type, times his
  // edge, legs and mood (ctx.num)
  // (inside, a pass rush is pushing the pocket: a tackle's bull rush, not an end's race round the edge)
  // a man's number for a trait in a skill (MX-2), times his edge, legs and mood (ctx.num)
  const num = (a, sk, m) => a.in(skillName(sk))[m] * a.nm;
  // ---- a matchup and its roll (docs/MATCHUPS.md MX-6 … MX-10) ----
  // One rule, whoever is in it: the engagers (as) against the engaged (rs), one or more a side; each picks one of the
  // kind's plays or counters at random, every one as likely (no lean, no style: the owner, 25 December); the counter
  // loses to the play, escapes it or counters it; opposite traits set the two men's numbers against each other.
  // → { m (the play's trait), c (the counter's), res: 'win' | 'nil' | 'hold' | 'rev', by }
  const pick = () => MOVES[rng.int(MOVES.length)]; // (a move at random, each as likely: no lean on a pick, the owner 25 December)
  // GM-9g a blocker's move by how he is moving: stood (a down block, the base block, the man over him) it is technique,
  // agility and power, with no speed to bring; on the move (a puller, a reach, the wrap round, the kick out) speed and
  // power, so the line's moving parts hit with what their motion gives them
  const step = (mu) => { const { kind, as, rs } = mu, ka = mu.ta ?? KINDS[kind]?.a ?? matchTable(kind)?.a, kb = mu.tb ?? KINDS[kind]?.b ?? matchTable(kind)?.b, bl = BLOCK_KINDS.has(kind) && as[0]?.side === 0; /* (an offensive block) */
    const nm2 = TACKLE_FAM.has(kind) && rs.length > 1 ? (x, sk, m) => num(x, x !== rs[0] && x.side === rs[0].side && sk === 'carrying' ? 'blocking' : sk, m) : num; // (GM-10b a blocker in on the runner's side brings his blocking)
    const s = resolve(rng, T, kind, as, rs, ka, kb, nm2, mu.out);
    if (CONTACT.has(kind) || TACKLE_FAM.has(kind)) { for (const x of as) x.tug = (x.tug || 0) + 1; for (const x of rs) x.tug = (x.tug || 0) + 1; } /* (PU-3 every contact he is in is work: a block, a rush, a tackle; not a read) */
    if (bl && as.length >= 2 && s.res === 'rev') s.res = 'hold'; // (GM-9h a double team leaves him no counter: at best he holds his ground and gets off it)
    if (PROBE.on) { const k2 = `${kind}|${as.length}v${rs.length}|${s.res}`; PROBE[k2] = (PROBE[k2] || 0) + 1; }
    if (ctx.log) ctx.log.push({ t, kind, a: as.map((x) => x.i), b: rs.map((x) => x.i), ka, kb, m: s.m, c: s.c, res: s.res, by: s.by != null ? Math.round(s.by * 100) / 100 : null, at: [Math.round(as[0].d * 10) / 10, Math.round(as[0].w * 10) / 10] }); // (PS-3 the play sim's log: every roll, who, what each brought, and where)
    return s; };
  const duel = (a, b, kind) => step({ kind, as: [a], rs: [b] });
  // (the owner, 22 December: a route's meeting with the man on him. In press or in man the cover engages (the mirror
  // table), so his edge acts as the engager's does (MX-13); in zone the receiver engages (the route table). Either way
  // the result is told from the receiver's side, as the route's code reads it: the cover's win is the receiver's counter,
  // his counter the receiver's win, and the two escapes trade places with the stronger man)
  const routeDuel = (r, c, press = false) => {
    if (!press && !(c.job === 'man' && c.mark === r)) return duel(r, c, 'route');
    const s = duel(c, r, 'mirror'), res = s.res === 'win' ? 'rev' : s.res === 'rev' ? 'win' : s.res === 'hold' ? 'nil' : s.res === 'nil' ? 'hold' : s.res;
    return { ...s, res, m: s.c ?? OPP[s.m], c: s.m, gap: s.gap != null ? -s.gap : s.gap, mirror: true };
  };
  // MX-21 a matchup played out at once, its table's phases in a row (the engager must win every one); ta, tb: the
  // skills the two bring when the table's are not theirs (a man slipping a block is not carrying)
  const trial = (as, rs, kind, ta = null, tb = null) => { let s0 = null; for (const k of progression(kind)) { s0 = step({ kind: k, as, rs, ...(ta ? { ta } : {}), ...(tb ? { tb } : {}) }); if (s0.res !== 'win' && s0.res !== 'through') return s0; } return s0; };
  // GM-21 aggressive or elusive: no lean on his pick (every move as likely, the owner 25 December); an elusive
  // man going somewhere tries to go round a man in his way rather than take him on, if he is quicker than that man
  // can turn (less if the other man has come for him), an aggressive one never does
  // GM-13j a man against a situation (a prop: the pocket with a man in it, a route against what is round it), not against
  // another man: the prop's number in all four is v (0 … 1), set by where things stand relative to him; nothing he does
  // changes the prop
  const PROP = { prop: true };
  const situ = (a, kind, v) => { const tb = matchTable(kind); return resolve(rng, T, kind, [a], [PROP], tb?.a, tb?.b, (x, sk, m) => (x === PROP ? v : num(x, sk, m))); };
  // GM-13m the passer on the move and a man in coverage (not a spy, not a rusher): a check against the situation, once,
  // the first moment he is loose: the prop's number how far out of the man's look the passer is (a zone man faces the
  // passer; a man-to-man one faces his receiver). → whether the man is after the passer now: seen, after his own
  // reaction; nothing in it, once the passer is over the line; turned round, a full recovery after that
  const onQB = (a) => { if (!(QB.loose || car === QB) || isRun || threw && car !== QB) return false; if (QB.crossT == null && QB.d > 0) QB.crossT = t;
    if (a.qbEye == null) { const lk = a.job === 'man' && a.mark ? [a.mark.d - a.d, a.mark.w - a.w] : [QB.d - a.d, QB.w - a.w], q = [QB.d - a.d, QB.w - a.w], l1 = hyp(lk[0], lk[1]) || 1, l2 = hyp(q[0], q[1]) || 1;
      const v = Math.acos(clamp((lk[0] * q[0] + lk[1] * q[1]) / (l1 * l2), -1, 1)) / Math.PI, s = situ(a, 'qbeye', v); a.qbEye = s.res; a.qbT = t; moves.push({ tt: t, kind: 'qbeye', by: a.i, of: QB.i, res: s.res, m: s.m }); }
    if (a.qbEye === 'win' || a.qbEye === 'through') return t >= a.qbT + react(a);
    return QB.crossT != null && t >= QB.crossT + (a.qbEye === 'rev' ? rec(a) : react(a)); };
  const dodges = (mover, other, interest) => { void interest; return (mover.p.el ?? 0.5) > 0.4 && trial([mover], [other], 'slip', skillOf(mover), skillOf(other)).res === 'win'; }; // (MX-21 an elusive man tries to go round: his slip against the other's squaring up)
  // GM-20 a read at a distance: the offence's man (his intent oi) against the defender (di), when what they are doing is
  // toward each other. Won: the defender bites (he is fooled a while); read: he is on it at once; turned round: he jumps
  // it. → the shoot, and the defender's `bite` (till when he plays the fake) set
  const check = (o, d, oi, di) => {
    const s2 = step({ kind: 'check', as: [o], rs: [d], ta: CHECK_TY[oi], tb: CHECK_TY[di] });
    d.bite = s2.res === 'win' ? t + rec(d) * (1 + 2 * s2.by) : s2.res === 'nil' ? t + react(d) : 0; // (bitten: as long as it takes him to see it and turn back, GM-31) d.onIt = s2.res === 'hold' || s2.res === 'rev';
    moves.push({ tt: t, kind: 'check', of: o.i, by: d.i, oi, di, res: s2.res, m: s2.m }); return s2;
  };
  // RD-3 RD-6 a pump fake at a route: it moves only a man reading the passer near it (GM-20's check, the fake against his
  // cover); bitten, he comes off the route a step and his read is gone. A man not looking at him does not see it
  const pumpAt = (q, r) => { for (const x of D) if ((x.reading || x.readWon) && !x.eng && dist(x, r) < 6) { const s2 = check(q, x, 'pump', 'cover'); if (s2.res === 'win') { x.trail = Math.min(5, (x.trail ?? 0) + T.gSpd * q.ef.tec * (0.6 + s2.by) * T.routeSep); x.state = 'k'; x.beatTo = t + rec(x) * (0.6 + s2.by); x.readWon = null; x.reading = false; x.rdP = 0; } } };
  // ---- the matchups ----
  // (GS-12 every go at the carrier that he got away from (made to miss, a dive missed) is stamped with where he was then)
  const moves = []; moves.push = function (...xs) { for (const m of xs) if ((m.miss || m.kind === 'divemiss') && m.of >= 0 && m.by >= 0 && A[m.of]) m.at = Math.round(A[m.of].d * 10) / 10; return Array.prototype.push.apply(this, xs); };
  let presT = null; /* (OS-2r the pocket's clean time: to the first pressure) */ const live = [], pens = [], pres = new Set(), qbHits = new Set(), TACKLES = new Set(['tackle', 'tackleSide', 'tackleBehind', 'tackleTripped']); let seen = {}; // (seen: who threw the last flag, when, at what: GB-23)
  let fp = null, faked = false, t = 0, over = false, res = null, car = null, tk = null, thr = null, td = -1, poss = 0, ballLoose = null, ball = { d: OF[8][0], w: w0, h: 0.4 }, rushOn = null, threw = false, hand = false, holeT = null; // (GS-8 when the runner got to the line of scrimmage at his hole)
  // GM-3 ground: in a matchup that is a contact (a block, a rush, a tackle, the rush on the passer) one man wants past
  // (the escaper, E: the defender off the run block, the rusher round the protection, the runner through the tackle, the
  // passer out of the rusher's grasp) and the others hold him (H). The contact is a point that moves; E stands at a place
  // from H's lead man: `along` the way E wants to go (his objective: the ball carrier, the passer, the goal line) and
  // `side` across it. A shoot's result moves them (ground) and the bodies follow, fluidly; E is free once he is along
  // past H (pastAlong) or beside him (pastSide).
  const CONTACT = new Set(['runblock', 'climb', 'stalk', 'passrush', 'tackle', 'sack']);
  const TACKLE_FAM = new Set(['tackle', 'tackleSide', 'tackleBehind', 'tackleTripped', 'wrapped']), BLOCK_KINDS = new Set(['runblock', 'climb', 'stalk']), STEP_KINDS = new Set(['runblock', 'climb', 'stalk', 'passrush']);
  const holeW = () => (car ? car.w : BC?.w ?? w0); // (where the run is going across the field: the man with it, or the back who will have it)
  const escaperIsReader = (kind) => kind === 'runblock' || kind === 'climb' || kind === 'stalk' || kind === 'tackle' || kind === 'sack';
  const objOf = (mu) => { const E = mu.E; return mu.kind === 'passrush' ? [QB.d, QB.w] : mu.kind === 'tackle' ? [E.d + sign() * 10, E.w + E.vw * 0.5] : mu.kind === 'sack' ? [E.d + 3, E.w] : car ? [car.d, car.w] : [BC.d, BC.hole ?? BC.w]; };
  const axis = (mu) => { const o = objOf(mu), dd = o[0] - mu.c[0], dw = o[1] - mu.c[1], l = hyp(dd, dw) || 1; return [dd / l, dw / l]; };
  const comingAt = (x, y) => { const l = hyp(y.d - x.d, y.w - x.w) || 1; return Math.max(0, ((x.vd || 0) * (y.d - x.d) + (x.vw || 0) * (y.w - x.w)) / l); }; // (how fast x is coming at y)
  const contact = (mu) => {
    mu.E = escaperIsReader(mu.kind) ? mu.rs[0] : mu.as[0]; mu.H = escaperIsReader(mu.kind) ? mu.as : mu.rs;
    const E = mu.E, H = mu.H[0], vE = comingAt(E, H), vH = comingAt(H, E), u = vE + vH > 0.3 ? vE / (vE + vH) : 0.5; mu.c = [E.d + (H.d - E.d) * u, E.w + (H.w - E.w) * u]; /* (GM-12e they meet where their motion takes them: the man coming harder covers the ground, a man stood or set is met where he is; never both drawn to the middle) */ const g = axis(mu), rd = E.d - H.d, rw = E.w - H.w;
    mu.along = Math.min(-0.8, rd * g[0] + rw * g[1]); mu.side = clamp(-rd * g[1] + rw * g[0], -0.4, 0.4); mu.drive = 0; // (met square: the holder in front of him)
  };
  // the side's numbers for ground: H's best in the move, the others adding a part of theirs (two men hold more ground)
  // GM-10e his numbers in a skill with his frame on them (GM-40: weight into power, height into speed), and a side's, as holdOf
  const capIn = (x, sk) => capOf(x.in(sk), x.fh, x.fw), capHold = (xs, sk, m) => { const v = xs.map((x) => capIn(x, sk)[m]).sort((p, q) => q - p); return Math.min(1.4, v[0] + v.slice(1).reduce((s2, x) => s2 + x * T.crowdShare, 0)); };
  const holdOf = (xs, m) => { const v = xs.map((x) => x.ef[m]).sort((p, q) => q - p); return Math.min(1.4, v[0] + v.slice(1).reduce((s2, x) => s2 + x * T.crowdShare, 0)); };
  // a shoot's ground (GM-3): who won it (E, H, or nobody), with what move, by how much → the contact, along and side move
  const ground = (mu, s) => {
    const E = mu.E, H = mu.H, eAgg = !escaperIsReader(mu.kind), g = axis(mu), k = 0.6 + s.by + (s.res === 'through' ? 0.6 : 0); // (through the two of them: a big win, not past them yet)
    let W = null, m = s.m, f = 1;
    if (s.res === 'win' || s.res === 'through') W = eAgg ? 'E' : 'H';
    else if (s.res === 'rev') { W = eAgg ? 'H' : 'E'; m = OPP[s.m]; }
    // (MX-6 an escape, held or slipped: nobody wins it, no ground changes hands; a holder squares up again; MX-11 but a
    // runner wrapped and still going keeps his legs driving: a little of his ground, as an escape's outcome in a tackle)
    else if (mu.kind === 'tackle') { W = 'E'; f = mu.sure ? 0.35 * clamp(capIn(E, 'carrying').pow - capHold(H, 'tackling', 'pow'), 0, 1) : 0.35; } /* (GM-10e his power and theirs with their frames on them) */ /* (GM-10c in a sure tackle an escape stalls him: only his power over the tackler's moves it) */ /* (the runner whose goal line lies through the tackler: his legs keep going) */ /* (MX-23b a rusher's escape is not a step past: only weight leans, the pocket moving by their power) */
    else if (mu.kind === 'passrush') {
      // GM-12k an escape in the pass rush: nobody wins it, but a bit of ground goes to the better man in the move's stat:
      // the other half of a won step (GM-3a) only, his number in it against the other's (no guaranteed half). The rusher's bit is to the side of
      // his blocker (left or right, the way he works; an edge rusher round the outside), never through him: the blocker
      // keeps his ground and must take up the angle he gave. The blocker's bit is the pass set's own aim (GM-12i): an
      // edge run on round, an inside man held back off the pocket
      const mm = s.m, es = mm === 'tec' ? E.ef.tec : E.ef[mm], hs = holdOf(H, mm), d = es - hs, hold = mm === 'pow' ? T.powHold : mm === 'spd' ? T.spdHold : mm === 'agi' ? T.agiHold : 0, x = 0.5 * (d > 0 ? E : H[0]).sh * 2 * clamp(d > 0 ? es * (1 - hold * hs) : hs * (1 - hold * es), 0, 1);
      if (d > 0) { const sd = isEdge(E) ? Math.sign(g[0] * outOf(E)) || 1 : mu.side >= 0 ? 1 : -1; mu.side += sd * x; }
      else if (isEdge(E)) { const out = outOf(E), ud = -sign() * 0.5, ul = hyp(ud, out); mu.c[0] += (ud / ul) * x; mu.c[1] = clamp(mu.c[1] + (out / ul) * x, 0.5, WID - 0.5); mu.drive -= x; }
      else { mu.c[0] -= g[0] * x; mu.c[1] -= g[1] * x; mu.drive -= x; }
      return; }
    else { const push = (E.ef.pow - holdOf(H, 'pow')) * T.gPow * 0.25 * (mu.kind === 'runblock' || mu.kind === 'climb' ? H.length : 1); /* (GM-9a an escape against a double still gives ground: two men's weight against his) */ mu.c[0] += g[0] * push; mu.c[1] += g[1] * push; if (eAgg && s.res === 'hold' && mu.kind !== 'passrush') { mu.along = Math.max(-0.8, mu.along - T.square); mu.side *= 1 - T.square; } return; } // (read and held: only weight leans, and a holder who read him squares up again)
    const ep = E.ef, hp = { pow: holdOf(H, 'pow'), spd: holdOf(H, 'spd'), agi: holdOf(H, 'agi'), tec: holdOf(H, 'tec') }, sg = mu.side >= 0 ? 1 : -1;
    // (GM-3b in a block, a rush and the rush on the passer a win is a step: the width of the winner's own shoulders, whatever
    // the move, so getting past a man in the way is a series of wins; a tackle's ground stays the move's own)
    const stepK = STEP_KINDS.has(mu.kind), gw = (W === 'E' ? E : H[0]).sh * 2, G = stepK ? { pow: gw, spd: gw, agi: gw } : { pow: T.gPow, spd: T.gSpd, agi: T.gAgi };
    // (GM-3a the winner gets what his move was after: at least half of the move's whole ground, his number in it against
    // the loser's deciding only the other half, so a won block always opens something)
    const sought = (base, mod) => base * (0.5 + 0.5 * clamp(mod, 0, 1));
    if (W === 'E') {
      const drive = (x) => { mu.c[0] += g[0] * x; mu.c[1] += g[1] * x; mu.drive += x; };
      if (m === 'pow') { drive(sought(G.pow, ep.pow * (1 - T.powHold * hp.pow)) * k * f); mu.along += 0.3 * G.pow * ep.pow * k * f; }
      else if (m === 'spd') mu.along += sought(G.spd, ep.spd * (1 - T.spdHold * hp.spd)) * k * f;
      else if (m === 'agi') mu.side += sg * sought(G.agi, ep.agi * (1 - T.agiHold * hp.agi)) * k * f;
      else { mu.along += 0.5 * sought(G.spd, ep.tec) * k * f; mu.side += sg * 0.5 * sought(G.agi, ep.tec) * k * f; }
    } else if (BLOCK_KINDS.has(mu.kind)) {
      // (GM-9e the blockers win: the man moved where they wanted him — power drives him back off the ball, the reach
      // (speed) and the scoop (agility) seal him away from the hole along the line, leverage (technique) some of each —
      // the block going with him, so the hole opens beside them)
      const drive = (x) => { mu.c[0] -= g[0] * x; mu.c[1] -= g[1] * x; mu.drive -= x; }, hole = holeW(), away = Math.sign(E.w - hole) || sg, seal = (x) => { mu.c[1] = clamp(mu.c[1] + away * x, 0.5, WID - 0.5); };
      // (GM-9h a double team: the second man's move too, at random as every pick is; the same move as the first's, one effect half
      // again as big; another move, both effects)
      const ms = [[m, 1]]; if (H.length >= 2) { const m2 = MOVES[rng.int(MOVES.length)]; if (m2 === m) ms[0][1] = 1.5; else ms.push([m2, 1]); }
      for (const [mm, kx] of ms) { const kk = k * f * kx;
        if (mm === 'pow') { drive(sought(G.pow, hp.pow * (1 - T.powHold * ep.pow)) * kk); mu.along -= 0.2 * kk; }
        else if (mm === 'spd') seal(sought(G.spd, hp.spd * (1 - T.spdHold * ep.spd)) * kk);
        else if (mm === 'agi') seal(sought(G.agi, hp.agi * (1 - T.agiHold * ep.agi)) * kk);
        else { drive(0.5 * sought(G.pow, hp.tec) * kk); seal(0.5 * sought(G.agi, hp.tec) * kk); } }
    } else if (mu.kind === 'passrush' && isEdge(E)) {
      // GM-12i the pass set won against an edge rusher: he is run on round the arc (wide, and on past the passer's depth),
      // the way the blocker wants him; the pocket's middle is not where he is sent. How far: the blocker's own number in
      // the move against the rusher's, as every won block's ground (GM-3a)
      const x = sought(m === 'pow' ? G.pow : G.agi, (m === 'tec' ? hp.tec : hp[m]) * (1 - (m === 'pow' ? T.powHold : m === 'spd' ? T.spdHold : T.agiHold) * (ep[m] ?? ep.agi))) * k * f, out = outOf(E), ud = -sign() * 0.5, uw = out, ul = hyp(ud, uw);
      mu.c[0] += (ud / ul) * x; mu.c[1] = clamp(mu.c[1] + (uw / ul) * x, 0.5, WID - 0.5); mu.drive -= x; mu.side = clamp(mu.side + out * 0.5 * x, -3, 3);
    } else {
      if (m === 'pow') { const x = sought(G.pow, hp.pow * (1 - T.powHold * ep.pow)) * k * f; mu.c[0] -= g[0] * x; mu.c[1] -= g[1] * x; mu.drive -= x; mu.along -= 0.2 * k * f; }
      else if (m === 'spd') mu.along -= G.spd * hp.spd * (1 - T.spdHold * ep.spd) * k * f;
      else if (m === 'agi') mu.side -= sg * Math.min(Math.abs(mu.side), G.agi * hp.agi * (1 - T.agiHold * ep.agi) * k * f);
      else { mu.along -= 0.5 * G.spd * hp.tec * k * f; mu.side *= 1 - 0.4 * hp.tec * f; }
    }
    mu.along = clamp(mu.along, -2, 3); mu.side = clamp(mu.side, -3, 3);
    return W;
  };
  // MX-25 where a tackle comes from: in front of the runner (his heading toward the tackler), beside him, or behind him
  const tackleFrom = (a, r) => { const sp2 = spdOf(r); if (sp2 < 1) return 'tackle'; const dd = a.d - r.d, dw = a.w - r.w, l = hyp(dd, dw) || 1, c = (r.vd * dd + r.vw * dw) / (sp2 * l); return c > 0.4 ? 'tackle' : c < -0.4 ? 'tackleBehind' : 'tackleSide'; };
  // MX-26 a trip (or the landing from a hurdle): the runner's balance against gravity, which pulls the harder the faster
  // he is going. Kept: he stumbles on, slowed, and for a moment can only brace against the next man; lost: he goes down,
  // falling forward with what speed he had. → true when he stays up
  // GM-36a falling forward goes as far as the speed he had going forward when he started to fall carries him in the time a
  // man takes to fall (the ball at his chest, under gravity), and never more than his own length: nobody is flung forward
  // by a tackle; from a stand he only gets further by fighting forward (the escapes' ground)
  const fallFwd = (r) => { const h = heightOf(r.p) / 36, vf = Math.max(0, sign() * r.vd); return Math.min(h, vf * Math.sqrt((2 * 0.72 * h) / 10.73)); };
  // MX-26a keeping his feet: clipped at the legs (a low tackle he escaped clear of or turned round), gravity takes him one
  // way (from behind it launches him forward: speed; from the side it spins him: agility; head on his weight goes over
  // the top: power; a dive by its own move) and he answers it as a shoot is answered: his own pick by his numbers in
  // carrying. Only the answer in gravity's own move keeps him up (feet run faster than he falls, the spin fixed, power
  // against power, the balance kept); any other, he goes down. Kept: he stumbles on, slowed, and for a moment can only
  // brace against the next man (tackleTripped); lost: down, falling forward. → true when he stays up
  const keepFeet = (r, gm, by) => {
    if (pick(r, 'carrying') !== gm) { r.d += sign() * fallFwd(r); r.state = 'd'; r.downTo = t + 3; tk = by; moves.push({ tt: t, kind: 'tackle', by: by?.i ?? -1, of: r.i, m: 'spd', trip: true, g: gm }); endPlay('tackle', by); return false; }
    r.tripTo = t + 0.6 * (1.3 - r.ef.agi); r.vd *= 0.55; r.vw *= 0.55; r.state = 'k'; moves.push({ tt: t, kind: 'stumble', by: by?.i ?? -1, of: r.i, m: gm }); return true; };
  // MX-23 an escape parts them: nobody won it, so they come apart, the escaper carried on by his momentum (along his
  // way and to the side he was working, as far as his agility turns it into ground) and the holder left square. Each
  // goes on with what he means to do: the escaper to his objective, the holder back after him. Whether they meet again
  // at once (a rematch) or not at all is their movement and their PAST: the holder can engage him again only once he
  // has reacted (his reading and agility), so a quick holder is straight back on him and a quick escaper is by.
  // Doubles and single blocks alike. → true when it parted them
  const split = (mu) => {
    if (!mu.E || !mu.H?.length) return false;
    const E = mu.E, g = axis(mu), sd = mu.side >= 0 ? 1 : -1, carry = 0.1 + 0.2 * E.ef.agi + 0.04 * spdOf(E); // (in a block they are chest to chest: little momentum to carry him, his agility turning what there is into a step to the side)
    release(mu); E.d -= g[1] * sd * carry; E.w += g[0] * sd * carry;
    for (const h2 of mu.H) { const r2 = react(h2) * (1.3 - 0.6 * h2.ef.agi); h2.splitOf = E; h2.splitT = t + r2; (h2.bumped ??= new Map()).set(E, t - 0.8 + r2); (E.bumped ??= new Map()).set(h2, t - 0.8 + r2); }
    moves.push({ tt: t, kind: 'split', by: E.i, of: mu.H[0].i, m: 'agi' });
    return true;
  };
  const past = (mu) => { const H = mu.H[0], E = mu.E, r = reachOf(H, E) + body(E); return mu.along >= r || Math.abs(mu.side) >= r; };
  // PC-5 where a rusher's win puts him, by its kind: power has driven his man back into the pocket (the block's ground)
  // and he goes on at the passer; speed off the edge carries him on round the arc, past the passer's depth, before he
  // can turn in (an inside man's speed is a shot through the gap, at the passer); agility past him at a spot and a
  // facing: over the top to the passer's side, a swim, facing him; to the far side, a spin, turned and going across, a
  // beat before he can come back; technique, off the block: free, no nearer than the block was
  const landRush = (a, bl, m) => {
    if (m === 'spd' && isEdge(a)) { a.arcOut = Math.sign(a.w - QB.w) || outOf(a); a.arcTo = QB.d - sign() * 1.5; return; }
    if (m === 'agi') { const inside = Math.abs(a.w - QB.w) < Math.abs(bl.w - QB.w); if (!inside) { a.spinTo = t + rec(a); a.spinW = Math.sign(a.w - bl.w) || 1; } return; }
    if (m === 'tec') { a.vd = 0; a.vw = 0; } }; // (GM-31 free when all of him is out of the holder's reach: along past it, or beside it)
  // GM-12h an edge rusher: one who lines up outside the tackle on his side; out: his way round (away from the ball)
  const isEdge = (x) => x.edge ??= Math.abs(x.home[1] - w0) > Math.max(...line.map((y) => Math.abs(y.home[1] - w0))) + 0.3, outOf = (x) => Math.sign(x.home[1] - w0) || 1;
  const pressOn = (x) => { if (!threw && !car && x.side === 1) { if (presT == null) presT = t; pres.add(x.i); } }, hitOn = (x) => { if (x.side === 1) qbHits.add(x.i); }; // (GS-9 the passer pressured, the passer hit)
  const engage = (kind, a, rs, extra = {}) => { if (kind === 'sack') pressOn(a); if (rs.includes(car) && car && car.ctD == null && TACKLES.has(kind)) { car.ctD = car.d; car.ctBy = a.i; car.ctT = t; } /* (GS-9 the runner's first contact) */ const mu = { kind, a, as: [a], rs, at: t + KINDS[kind].secs, v0: Math.max(spdOf(a), rs[0] ? spdOf(rs[0]) : 0), ...extra }; /* (v0: how fast they came together) */ if (CONTACT.has(kind)) contact(mu); live.push(mu); a.eng = mu; for (const b of rs) b.eng = mu; return mu; };
  // (a man joins a matchup on a side, or comes off it)
  const join = (mu, x, readers = false) => { if (mu.kind === 'sack' && !readers) pressOn(x); (readers ? mu.rs : mu.as).push(x); x.eng = mu; };
  // GM-49d a second blocker on a block: a roll once started is finished before another. Before the block's first roll he is
  // in it (the double at the snap, both on him at once); after it he waits on the man till the roll is through, and then,
  // still in reach and in the man's way to the ball, the next roll is the double. The block gone by then (the man shed it,
  // or escaped it), he takes the man himself: the block passed off. Out of reach or out of his way by then: no double
  const doubleUp = (mu, x) => { const d = mu.rs[0]; if (x.target === d && !x.slipTried && (x.slipTried = true) && dodges(d, x, true)) { x.beatTo = t + rec(x) * 0.8; x.job = 'climb'; return; } /* (an elusive man slips the double) */ join(mu, x); moves.push({ tt: t, kind: 'joins', by: x.i, n: mu.as.length - 1, kn: mu.kind, sd: 0 }); };
  const addBlocker = (mu, x) => { if (mu.lastAt == null && inWay(x, mu.rs[0])) doubleUp(mu, x); else x.pendOn = mu; };
  const pendDone = (mu) => { for (const x of O) { if (x.pendOn !== mu) continue; x.pendOn = null; const d = mu.rs[0]; if (!d || x.eng || t < x.downTo || t < d.downTo || dist(x, d) >= meetAt(x, d) || !inWay(x, d)) continue; if (live.includes(mu) && d.eng === mu) { if (mu.as.length < 3) doubleUp(mu, x); } else if (!d.eng) { (x.bumped ??= new Map()).set(d, t); engage(mu.kind === 'stalk' ? 'stalk' : 'runblock', x, [d]); moves.push({ tt: t, kind: 'passoff', by: x.i, of: d.i }); } } };
  const leave = (mu, x) => { const l = mu.as.includes(x) ? mu.as : mu.rs; if (l.length > 1) l.splice(l.indexOf(x), 1); if (x.eng === mu) x.eng = null; mu.a = mu.as[0]; if (mu.H && !mu.H.length) release(mu); };
  const release = (mu) => { const k = live.indexOf(mu); if (k >= 0) live.splice(k, 1); const bl = BLOCK_KINDS.has(mu.kind) || mu.kind === 'passrush'; for (const x of [...mu.as, ...mu.rs]) { if (x.eng === mu) x.eng = null; if (bl) x.offBlock = t; } }; // (GM-10c when he last came off a block)
  // ---- the jobs at the snap (GM-6) ----
  const QB = O[0], RB = O[1], FB = O[4]; let BC = RB; const line = O.slice(6, 11), dl = D.slice(0, 4), lbs = D.slice(4, 7), cbs = D.slice(7, 9), sfs = D.slice(9, 11);
  let blitzers = defc === 'blitz' ? [lbs[0], ...[sfs[1], lbs[2]].filter(Boolean).sort((x, y) => (y.p.sk?.defending?.spd ?? 0) - (x.p.sk?.defending?.spd ?? 0)).slice(0, 1)].filter(Boolean) : []; // (the backer with the back comes: nobody has the back)
  let rushers = [...dl, ...blitzers];
  // coverage: man (each his man), zone (areas), prevent (deep areas); the box and the blitz play man behind
  const manCover = defc === 'man' || defc === 'box' || defc === 'blitz';
  const recv = [2, 3, 4, 5, 1].map((n) => O[n]);
  if (manCover) { const pairs = [[cbs[0], O[2]], [cbs[1], O[3]], [sfs[1], O[4]], [lbs[1], O[5]], [blitzers.includes(lbs[0]) ? null : lbs[0], O[1]]]; for (const [dfd, r] of pairs) if (dfd && !blitzers.includes(dfd)) { dfd.job = 'man'; dfd.mark = r; dfd.trail = 0.6; if (ctx.align?.[r.i] != null) { dfd.w = clamp(r.w + (r.w < MID ? 1 : -1), 1, WID - 1); dfd.home = [dfd.d, dfd.w]; } } // (his man shifted: he went with him, GK-10)
    for (const x of [...lbs, ...sfs]) if (x.job === 'set') { if (defc === 'man' && lbs.includes(x)) { x.job = 'spy'; continue; } x.job = 'zone'; x.zone = [x === sfs[0] ? 14 + deep : 6, x === sfs[0] ? w0 : x.home[1]]; } } // (the one with no man: on man downs a spy on the passer, else a robber underneath, or the deep middle) // (the one with no man: a robber underneath, or the deep middle)
  else { const areas = [[cbs[0], [8, side(-16)]], [cbs[1], [8, side(16)]], [lbs[0], [7, side(-11)]], [lbs[1], [8, w0]], [lbs[2], [7, side(11)]], [sfs[0], [16, side(-9)]], [sfs[1], [16, side(9)]]];
    for (const [dfd, at] of areas) if (!blitzers.includes(dfd)) { dfd.job = 'zone'; dfd.zone = [at[0] + deep, at[1]]; } }
  for (const s of sfs) if (s.job === 'set') { s.job = 'zone'; s.zone = [14 + deep, s.home[1]]; }
  // GM-22 help over the top: the deep safety on the side of the offence's best receiver shades over him (double
  // coverage: his man under, the safety over), leaving the other side thinner
  if (!kick && !ctx.hail) { const rr = (x) => { const k = x.in('running'); return k.spd + k.agi + k.tec; }, best = [O[2], O[3], O[5]].sort((x, y) => rr(y) - rr(x))[0], sf = sfs.filter((x) => x.job === 'zone' && x.zone[0] >= 12).sort((x, y) => Math.abs(x.zone[1] - best.home[1]) - Math.abs(y.zone[1] - best.home[1]))[0];
    if (sf) { /* (the deep man on the best receiver's side shades over him: help over the top, always) */ sf.zone = [sf.zone[0], sf.zone[1] + (best.home[1] - sf.zone[1]) * 0.6]; sf.help = best; } }
  for (const b of blitzers) b.job = 'rush';
  for (const x of dl) x.job = 'rush';
  for (const x of D) if (x.job === 'man') x.tech = defc === 'blitz' || defc === 'box' ? 'press' : 'off'; /* (a family's man: press when it brings the house or loads the box, off otherwise; a drawn call's own, below) */
  // GK-17 a designed defence: each man on his assignment (a rush through his gap, man on a receiver, a zone, a spy)
  const DD = ctx.ddesign && !kick ? ctx.ddesign : null;
  if (DD) { const sg = (at) => (at === 'L' ? -1 : at === 'R' ? 1 : 0);
    D.forEach((a, n) => { const j = DD.jobs?.[n]; if (!j) return; a.mark = null; a.zone = null; a.gap = null; a.help = null;
      if (j.job === 'rush') { a.job = 'rush'; a.gap = clamp(w0 + sg(j.at) * (GAP_W[j.gap] ?? 1), 1, WID - 1); }
      else if (j.job === 'man' && O[j.on]) { a.job = 'man'; a.mark = O[j.on]; a.trail = 0.6; }
      else if (j.job === 'zone') { const z = AREAS[j.area] || AREAS.hook; a.job = 'zone'; a.zone = [z[0] + deep, clamp(w0 + sg(j.at) * z[1], 2, WID - 2)]; }
      else if (j.job === 'spy') a.job = 'spy'; });
    rushers = D.filter((x) => x.job === 'rush'); blitzers = rushers.filter((x) => !dl.includes(x));
    for (const a of D) if (a.job === 'man') a.tech = DD.press ?? 'off'; /* (GK-25b the call's man technique) */
    // GM-51b each man takes the zone on his own side of the field: two of the same position whose areas are across the
    // field from where they lined up trade them (the call's left and right are the field's, not the man's)
    for (let k = 0; k < 2; k++) for (const x of D) for (const y of D) if (x !== y && x.pos === y.pos && x.job === 'zone' && y.job === 'zone' && Math.abs(x.home[1] - x.zone[1]) + Math.abs(y.home[1] - y.zone[1]) > Math.abs(x.home[1] - y.zone[1]) + Math.abs(y.home[1] - x.zone[1]) + 1e-6) { const z = x.zone; x.zone = y.zone; y.zone = z; }
    for (let k = 0; k < 2; k++) for (const x of D) for (const y of D) if (x !== y && x.pos === y.pos && x.job === 'man' && y.job === 'man' && x.mark && y.mark && Math.abs(x.home[1] - x.mark.home[1]) + Math.abs(y.home[1] - y.mark.home[1]) > Math.abs(x.home[1] - y.mark.home[1]) + Math.abs(y.home[1] - x.mark.home[1]) + 1e-6) { const m = x.mark; x.mark = y.mark; y.mark = m; } /* (and a man to cover: the one on his side) */ }
  // the offence's jobs: the line blocks the front (a double on the nose when there are more blockers than rushers), the
  // backs and ends by the play
  let lineCall = null; /* (GM-9p the line call's result, kept for the read-outs) */
  const plan = (a, job, extra = {}) => Object.assign(a, { job, ...extra });
  if (isRun) {
    const dir = ctx.dir ?? (w0 > MID ? -1 : 1), hole = w0 + dir * P.hole, fake = P.counter ? -dir : 0;
    BC = P.carrierSlot != null ? O[P.carrierSlot] : P.carrier === 'fb' && fbOn ? FB : P.carrier === 'wr' ? (dir > 0 ? O[2] : O[3]) : RB; // (GK-22 a play's own carrier: the jet sweep's man in motion, the fullback's dive)
    if (BC === QB) { const draw = P.hand >= 1; QB.ownRun = true; plan(QB, 'carry', { hole, fake: 0, mesh: draw ? [QB.home[0] - 2, QB.home[1]] : null, handAt: draw ? P.hand : 0 }); } /* (GK-38 the passer keeps it: the sneak off the snap, the draw after a drop's look) */
    else if (BC !== RB) { const mesh = [-2.6, w0 + dir * 0.5], far = hyp(mesh[0] - BC.d, mesh[1] - BC.w); plan(BC, 'carry', { hole, fake: 0, mesh, handAt: BC === FB ? P.hand : Math.max(P.hand, (far / (MOVE.vLo + (MOVE.vHi - MOVE.vLo) * 0.7)) * 1.15) }); plan(RB, 'fake', { fakeTo: [-1, w0 + (BC === FB ? -dir : dir) * 1.2] }); }
    else plan(RB, 'carry', { hole, fake, handAt: P.hand + (gun ? -0.1 : 0) });
    if (BC !== QB) plan(QB, 'hand', { boot: -dir });
    // each lineman his man across, the spare one doubling and climbing (GM-5, GM-6); the tight end the edge
    const front = [...dl, ...(box ? [lbs[0]] : [])].sort((a, b) => a.w - b.w), ol = [...line].sort((a, b) => a.w - b.w);
    // GM-9a the hole is made where the play is going: the man over the hole (the point of attack) is doubled by the two
    // linemen either side of him, a two on one that moves him; the rest of the line each take the man across and turn
    // him away from the hole (GM-3: the holders win ground away from what he wants); a spare man climbs
    // GM-9n the end men first: the end man on the line on each side is the outermost blocker's on that side (the tight end
    // if he is in tight there, else the tackle), however wide he sets; then the double at the hole, then the rest the
    // nearest man each; the backer left over is the runner's to beat
    const poa = front.slice().sort((a, b) => Math.abs(a.w - hole) - Math.abs(b.w - hole))[0];
    const teIn = !wr4 && O[5] !== BC && O[5].home[0] > -2 && Math.min(...ol.map((x) => Math.abs(x.home[1] - O[5].home[1]))) < 3 ? O[5] : null, onPlay = (x) => (x.w - w0) * dir > 0;
    const dlW = front.filter((x) => dl.includes(x)), psEnd = dlW.slice().sort((a, b) => (b.w - a.w) * dir)[0], bsEnd = dlW.slice().sort((a, b) => (a.w - b.w) * dir)[0];
    const psB = teIn && onPlay(teIn) ? teIn : ol.slice().sort((a, b) => (b.w - a.w) * dir)[0], bsB = teIn && !onPlay(teIn) ? teIn : ol.slice().sort((a, b) => (a.w - b.w) * dir)[0], edged = [];
    for (const [b, en] of [[psB, psEnd], [bsB, bsEnd]]) if (en && en !== poa && !edged.some(([, y]) => y === en)) { plan(b, 'runblock', { target: en, combo: false }); edged.push([b, en]); }
    const pair = ol.filter((x) => !edged.some(([b]) => b === x)).sort((a, b) => Math.abs(a.w - poa.w) - Math.abs(b.w - poa.w)).slice(0, 2);
    const rest = front.filter((x) => x !== poa && !edged.some(([, y]) => y === x)), others = ol.filter((x) => !pair.includes(x) && !edged.some(([b]) => b === x));
    for (const x of pair) plan(x, 'runblock', { target: poa, combo: true });
    others.forEach((x) => { const tg = rest.filter((y) => !others.some((z) => z !== x && z.target === y)).sort((a, b) => dist(a, x) - dist(b, x))[0]; /* (GM-9m the nearest man is the nearest on the field, the man on the line before the backer behind him) */ plan(x, tg && Math.abs(tg.w - x.w) < 4 ? 'runblock' : 'climb', { target: tg && Math.abs(tg.w - x.w) < 4 ? tg : null }); });
    // GM-9c the scheme: the pullers come round, the trapped man is left for his trapper, a power and a counter
    // down-block the play side (each takes the man to his inside), a sweep and a toss reach (each the man to his outside)
    const byW = ol.slice(), at2 = (lab) => { const pg = dir > 0 ? byW[3] : byW[1], pt = dir > 0 ? byW[4] : byW[0], bg = dir > 0 ? byW[1] : byW[3], bt = dir > 0 ? byW[0] : byW[4]; return { pg, pt, bg, bt }[lab]; };
    const endMan = front.slice().sort((a, b) => (b.w - a.w) * dir)[0], trapped = P.trap ? front.slice().sort((a, b) => Math.abs(a.w - (w0 + dir * 1.5)) - Math.abs(b.w - (w0 + dir * 1.5)))[0] : null;
    const pullers = (P.pull || []).map((x) => { const [who, as] = x.split(':'); return { a: at2(who), as }; }).filter((x) => x.a);
    if (P.down || P.reach || P.trap) { const stay = ol.filter((x) => !pullers.some((y) => y.a === x)), taken = new Set(trapped ? [trapped] : []);
      for (const [n, x] of stay.slice().sort((a, b) => (b.w - a.w) * dir).entries()) { const cand = front.filter((y) => !taken.has(y) && (P.reach ? (y.w - x.w) * dir >= -0.8 : (x.w - y.w) * dir >= -0.8) && (Math.abs(y.w - x.w) < 4 || (P.reach && n === 0 && !teIn?.home && y === psEnd))).sort((a, b) => dist(a, x) - dist(b, x))[0];
        if (cand) { taken.add(cand); plan(x, 'runblock', { target: cand, combo: false }); } else plan(x, 'climb', { target: null }); } }
    // (the back side: its tackle, if he stays, hinges on the end so he cannot chase the play down from behind; with
    // both back side linemen pulling, the end on that side takes him)
    if (P.down || P.trap) { const bsEnd = front.slice().sort((a, b) => (a.w - b.w) * dir)[0], bt = at2('bt'), te = O[5];
      if (bsEnd && bsEnd !== endMan) { if (!pullers.some((y) => y.a === bt)) plan(bt, 'runblock', { target: bsEnd, combo: false }); else if ((te.home[1] - w0) * dir < 0) plan(te, 'runblock', { target: bsEnd }); } }
    // GK-38 the wedge (the sneak): each man in front taken by the lineman nearest him, straight ahead; a lineman with
    // nobody of his own in on the nearest of theirs, a double: the whole line moving the middle forward together
    if (P.wedge) { const own = new Map(); for (const y of front) { const x = ol.slice().sort((a, b) => Math.abs(a.w - y.w) - Math.abs(b.w - y.w))[0]; if (!own.has(x)) own.set(x, y); }
      for (const x of ol) { const y = own.get(x); if (y) plan(x, 'runblock', { target: y, combo: false }); else { const z = [...own.values()].sort((a, b) => Math.abs(a.w - x.w) - Math.abs(b.w - x.w))[0]; plan(x, z ? 'runblock' : 'climb', { target: z ?? null, combo: !!z }); } } }
    for (const { a: x, as } of pullers) plan(x, 'pull', { pullAs: as, pullTo: [x.home[0] - (as === 'trap' ? 0 : (x.sh ?? 0.5)) - (as === 'lead' && (pullers.some((y) => y.as === 'kick') || P.fb === 'kick') ? 2 * (x.sh ?? 0.5) : 0), hole - dir * (as === 'kick' ? 0 : 1)], pullOn: as === 'trap' ? trapped : as === 'kick' ? endMan : null, target: null });
    // the fullback: leading up through the hole on the backer, or kicking out the end man
    if (fbOn && BC !== FB) plan(FB, P.fb === 'kick' ? 'pull' : 'pull', { pullAs: P.fb === 'kick' ? 'kick' : 'lead', pullTo: [-0.8, hole], pullOn: P.fb === 'kick' ? endMan : null, target: null });
    if (!wr4 && !(O[5].job === 'runblock' && O[5].target && (P.down || P.trap)) && !edged.some(([b]) => b === O[5])) plan(O[5], 'runblock', { target: dir > 0 ? dl[3] : lbs[2] }); /* (GM-9n an end in tight has his end man already) */
    if (te2 && BC !== O[4]) plan(O[4], 'runblock', { target: dir < 0 ? dl[0] : lbs[0] }); // (the second tight end on the end man on his side)
    for (const r of [O[2], O[3], O[4], ...(wr4 ? [O[5]] : [])]) if (r !== BC && !(fbOn && r === FB) && !(te2 && r === O[4])) plan(r, 'stalk', { target: null });
  } else if (!kick) {
    const PP = P, dir = ctx.dir ?? (w0 > MID ? -1 : 1), dd = ctx.drop ?? 0;
    { const R = QB.in('reading'), a0 = Math.max(0.8, PP.at[0] + dd * 0.25) * (1.25 - 0.5 * R.spd), a1 = a0 + (PP.at[1] - PP.at[0]) * (1.3 - 0.6 * R.agi); // (a longer drop: the reads come later; MX-1 his reading's speed how soon he makes the first, its agility how soon the next)
      plan(QB, 'drop', { depth: gun ? -(6 + Math.max(0, PP.drop + dd - 1) * 0.75) : -(PP.drop + dd + 2), launchW: PP.boot ? w0 + (PP.boot === 'sprint' ? dir : -dir) * 8 : null, /* (GM-33a the drop by its steps: under centre three to five yards, five to seven, seven to nine; from the gun one step to six, three to seven and a half, five to nine. GK-39 a boot or a sprint out: the launch point moved out past the end, away from the run fake (the boot) or to the strong side (the sprint)) */ reads: PP.reads.map((n) => O[n]), at: [a0, a1], readN: 0 }); }
    // protection: the five on the four rushers (a double where one is spare), the back and the end by the play
    const ol = [...line].sort((a, b) => a.w - b.w), rs = [...rushers].sort((a, b) => a.w - b.w);
    ol.forEach((x, n) => plan(x, 'pro', { target: rs[Math.min(rs.length - 1, Math.round(n * (rs.length - 1) / 4))] }));
    for (const [slot, rt0] of Object.entries(PP.routes)) { const r = O[+slot], rt = +slot === ctx.keep ? 'block' : rt0 === 'block' ? rt0 : ctx.routes?.[slot] ?? rt0; if (rt === 'block') plan(r, 'pro', { target: null }); else plan(r, 'route', { route: R[rt], rname: rt, outSign: r.home[1] >= w0 ? 1 : -1 }); }
    if (PP.hail) for (const r of recv) if (r.route) { r.rname = 'go'; r.pts = [[r.home[0] + 6, r.home[1]], [goal + 2 + rng.next() * 5, clamp(MID + (r.home[1] - MID) * 0.25 + (rng.next() - 0.5) * 6, 4, WID - 4)]]; } // (all of them into the end zone, drifting to the middle of it)
    // GM-23 the hot read: against a blitz the passer who saw it coming at the line (GK-10) throws early, his first read
    // breaking off short (a slant) into the space the blitzer left
    if (defc === 'blitz' && !PP.screen && !PP.hail && blitzers.length && ctx.hot) { const h = QB.reads[0]; if (h?.route && h !== RB) { h.route = R.slant; h.rname = 'slant'; } QB.at = [Math.min(PP.at[0], 0.9), PP.at[1]]; QB.hot = true; moves.push({ tt: 0, kind: 'hot', of: 0 }); }
    if (RB.rname === 'check') plan(RB, 'pro', { target: null, check: true }); // (the back checks for the blitz first, then out to his route: GM-12)
    if (PP.fake) plan(RB, 'fake', { fakeTo: [-4, w0 + dir * 2] });
    if (PP.screen) { RB.screenAt = 0.5; for (const x of ol) x.screenOff = T.screenOff; for (const x of [O[2], O[3], O[4]]) if ((x.home[1] - w0) * (RB.outSign || 1) > 0) plan(x, 'stalk', { target: null, route: null }); } // (the receivers on its side block the corner and the safety) // (the screen: the line sets, lets them through, and leaks out in front of the back)
  }
  // GK-17 a designed offence: each man's own assignment over what the scheme would give him
  if (DZ && !kick) { const pdir = ctx.dir ?? (w0 > MID ? -1 : 1), holeW = w0 + pdir * (P.hole ?? 0), front = [...dl, ...(box ? [lbs[0]] : [])].filter((x) => x.job === 'rush' || isRun);
    const near = (x, ok) => front.filter(ok).sort((p2, q) => dist(p2, x) - dist(q, x))[0], poa = front.slice().sort((p2, q) => Math.abs(p2.w - holeW) - Math.abs(q.w - holeW))[0];
    const endMan = front.slice().sort((p2, q) => (q.w - p2.w) * pdir)[0], trapped = front.slice().sort((p2, q) => Math.abs(p2.w - (w0 + pdir * 1.5)) - Math.abs(q.w - (w0 + pdir * 1.5)))[0], taken = new Set();
    // GM-9q the men the play leaves for its pullers are theirs: the trapped man for the trapper, the end man for the kick
    // (a guard's, a tackle's, the fullback's or an end's): nobody else is given them (before, the man drawn to be trapped
    // was given to the tackle or the centre too on 97% of traps, the kicked end on half the counters)
    { const js = Object.values(ctx.design.jobs || {}).map((x) => x?.job); if (js.includes('pull-trap') && trapped) taken.add(trapped); if ((js.includes('pull-kick') || js.includes('kick')) && endMan) taken.add(endMan); }
    // GM-9n the end man on the line on each side is within reach of the outermost blocker on that side (the end in tight,
    // else the tackle) however wide he sets: his man to block, or to reach, not a man nobody can get to
    const teZ = O[5] !== BC && O[5].home[0] > -2 && Math.min(...line.map((x) => Math.abs(x.home[1] - O[5].home[1]))) < 3 ? O[5] : null, sideZ = (x) => Math.sign(x.home[1] - w0);
    const outerZ = (a) => (teZ && sideZ(teZ) === sideZ(a) ? a === teZ : line.slice().sort((p2, q) => (q.home[1] - p2.home[1]) * sideZ(a))[0] === a), endZ = (a) => dl.filter((y) => Math.sign(y.w - w0) === sideZ(a)).sort((p2, q) => (q.w - p2.w) * sideZ(a))[0];
    const edgeZ = (a, y) => outerZ(a) && y === endZ(a);
    // GM-9v a reach is the man in his play-side gap: outside him (a shade inside still his) and not yet the next blocker out's
    // (a man within that same shade inside the next man out is the next man's); the outermost blocker's gap runs on to the
    // end man. A double is two on one (GM-9a): a third man given the double takes his own man instead
    const jobOf = (x) => { const k = Object.entries(ctx.design.jobs || {}).find(([sl]) => O[+sl] === x); return k?.[1]?.job; }, BLK_J = new Set(['man', 'double', 'down', 'reach']);
    const nextOut = (a) => [...line, ...(teZ ? [teZ] : [])].filter((x) => x !== a && BLK_J.has(jobOf(x)) && (x.home[1] - a.home[1]) * pdir > 0).sort((p2, q) => (p2.home[1] - q.home[1]) * pdir)[0];
    const inGap = (a, y) => { const nb = nextOut(a); return (y.w - a.w) * pdir >= -0.8 && (!nb || (y.w - nb.w) * pdir < -0.8); };
    const dbl = new Map();
    if (globalThis.RUNPLAN) { globalThis.LASTPDIR = pdir; globalThis.LASTHOLE = holeW; }
    const blockOn = (a, tg, combo = false) => { if (tg) taken.add(tg); plan(a, isRun ? 'runblock' : 'pro', { target: tg || null, combo }); };
    for (const [slot, j] of Object.entries(ctx.design.jobs || {}).sort(([p2], [q]) => Math.abs(O[+p2].home[1] - w0) - Math.abs(O[+q].home[1] - w0))) { const a = O[+slot]; if (!a || a === QB || a === BC) continue; /* (GK-17b inside out: the man nearest the ball takes his man first, so a block down on the man inside leaves the next man out his own, or the backer) */
      switch (j.job) {
        case 'man': blockOn(a, near(a, (y) => !taken.has(y) && (Math.abs(y.w - a.w) < 4 || edgeZ(a, y)))); break;
        case 'double': if (poa && (dbl.get(poa) || 0) >= 2) { blockOn(a, near(a, (y) => !taken.has(y) && (Math.abs(y.w - a.w) < 4 || edgeZ(a, y)))); break; } /* (GM-9v two on one: a third his own man) */ if (poa) { taken.add(poa); dbl.set(poa, (dbl.get(poa) || 0) + 1); } plan(a, isRun ? 'runblock' : 'pro', { target: poa || null, combo: true }); break; /* (GK-17b the doubled man is the double's: nobody else reaches or downs him) */
        case 'down': blockOn(a, near(a, (y) => !taken.has(y) && (((a.w - y.w) * pdir >= -0.8 && Math.abs(y.w - a.w) < 4.5) || edgeZ(a, y)))); break; /* (GM-9n the end man on his side his too, whichever way) */ // (the man to his inside, away from the play)
        case 'reach': blockOn(a, near(a, (y) => !taken.has(y) && ((inGap(a, y) && (Math.abs(y.w - a.w) < 4.5 || edgeZ(a, y))) || edgeZ(a, y)))); break; /* (GM-9v his play-side gap; GM-9n the end man on his side, whichever way) */ // (the man to his outside, toward the play: get his head across)
        case 'pull-lead': case 'pull-kick': case 'pull-trap': { const as = j.job.slice(5), kicked = Object.values(ctx.design.jobs || {}).some((x) => x?.job === 'pull-kick' || x?.job === 'kick'); plan(a, 'pull', { pullAs: as, pullTo: [a.home[0] - (as === 'trap' ? 0 : (a.sh ?? 0.5)) - (as === 'lead' && kicked ? 2 * (a.sh ?? 0.5) : 0), holeW - pdir * (as === 'kick' ? 0 : 1)], /* (GM-9t the pull is flat: the trap at the depth he stood (three yards across, no step back), the kick a body behind it along the heels of the line) */ /* (GM-9o with a kick on the play the lead pulls a body deeper, behind the kicker, and wraps up inside him: not the same lane) */ pullOn: as === 'trap' ? trapped : as === 'kick' ? endMan : null, target: null }); break; }
        case 'climb': plan(a, 'climb', { target: null }); break;
        case 'pro': if (!(line.includes(a) && a.job === 'pro')) plan(a, 'pro', { target: line.includes(a) ? near(a, (y) => y.job === 'rush') ?? null : null }); break; // (a lineman keeps the man the protection gave him)
        case 'lead': plan(a, 'pull', { pullAs: 'lead', pullTo: [-0.8, holeW], pullOn: null, target: null }); break;
        case 'kick': plan(a, 'pull', { pullAs: 'kick', pullTo: [-0.8, holeW], pullOn: endMan, target: null }); break;
        case 'stalk': plan(a, 'stalk', { target: null, route: null }); break;
        case 'fake': plan(a, 'fake', { fakeTo: [-4, w0 - pdir * 2] }); break;
        case 'route': case 'check': if (isRun) plan(a, 'route', { route: R[j.route] || R.hitch, rname: j.route, outSign: a.home[1] >= w0 ? 1 : -1 }); else if (j.job === 'check') plan(a, 'pro', { target: null, check: true }); break; // (a pass's check: he looks for the blitz first, then out on his route) // (a run's decoys: they run their routes and take their men with them)
      } }
    // GM-9p the line call: before the snap the centre (with the passer) reads the front against how the play's blocking
    // falls on it, and may re-point the men the play left without a man (an uncovered lineman going up a level, an end in
    // tight with nobody) onto a man on the line the play left free on its side, one within his reach. Only those men: a
    // man with an assignment keeps it. The call is a read, his reading against the defence's caller (the backer in the
    // middle) disguising it: won, every free man found a blocker; held, the one nearest the hole; nothing, the play as
    // called; turned round, he reads the wrong man and the spare man is sent up onto the wrong backer
    if (isRun && line.length >= 3) { const C = line.find((x) => x.pos === 'C') || line[Math.floor(line.length / 2)], caller = lbs.slice().sort((p2, q) => Math.abs(p2.w - w0) - Math.abs(q.w - w0))[0];
      const has = (y) => O.some((x) => x.target === y || x.pullOn === y), spareOf = () => [...line, ...(teZ ? [teZ] : [])].filter((x) => (x.job === 'climb' || (x.job === 'runblock' && !x.target)));
      const free = D.filter((y) => y.d < 2 && (y.w - w0) * pdir > -1 && !has(y) && !cbs.includes(y)).sort((p2, q) => Math.abs(p2.w - holeW) - Math.abs(q.w - holeW)), reachTo = (b, y) => Math.abs(b.w - y.w) < 4.5 || edgeZ(b, y);
      if (C && caller && free.length && spareOf().some((b) => free.some((y) => reachTo(b, y)))) {
        const s2 = step({ kind: 'check', as: [C], rs: [caller], ta: 'reading', tb: 'reading' }); lineCall = s2.res; moves.push({ tt: 0, kind: 'linecall', by: C.i, of: caller.i, res: s2.res });
        if (s2.res === 'win' || s2.res === 'hold') for (const y of free.slice(0, s2.res === 'win' ? free.length : 1)) { const b = spareOf().filter((x) => reachTo(x, y)).sort((p2, q) => dist(p2, y) - dist(q, y))[0]; if (b) plan(b, 'runblock', { target: y, combo: false }); }
        else if (s2.res === 'rev') { const b = spareOf().sort((p2, q) => dist(p2, free[0]) - dist(q, free[0]))[0], wrong = lbs.filter((y) => !has(y)).sort((p2, q) => (p2.w - q.w) * pdir)[0]; if (b && wrong) plan(b, 'runblock', { target: wrong, combo: false }); } } }
    // post-snap: the hot route against pressure; a receiver's sight adjust (reading the man over him: off, or pressed)
    const post = ctx.design.post || {};
    if (!isRun && post.hot != null && rushers.length >= 5) { const h = O[post.hot]; if (h?.route) { h.route = R.slant; h.rname = 'slant'; h.pts = null; QB.reads = [h, ...QB.reads.filter((x) => x !== h)]; QB.at = [Math.min(P.at[0], 0.9), P.at[1]]; QB.hot = true; moves.push({ tt: 0, kind: 'hot', of: h.i }); } }
    if (!isRun && post.sight && O[post.sight.slot]?.route) { const r = O[post.sight.slot], cv = D.find((x) => x.job === 'man' && x.mark === r), seen2 = trial([r], [cv || cbs[0]], 'check', 'running', 'defending'), right = seen2.res === 'win' || seen2.res === 'hold', isMan = right ? !!cv : !cv, to = isMan ? post.sight.man : post.sight.zone;
      if (R[to]) { r.route = R[to]; r.rname = to; r.pts = null; moves.push({ tt: 0, kind: 'sight', of: r.i, to, right }); } }
  }
  if (globalThis.RUNPLAN) { globalThis.LASTPLAN = { lc: lineCall, o: O.map((a) => [a.job, a.target?.i ?? null, a.pullOn?.i ?? null, a.pullAs ?? null, a.combo ? 1 : 0]), d: D.map((a) => [a.job, a.pos, +a.d.toFixed(1), +a.w.toFixed(1)]), op: O.map((a) => [+a.d.toFixed(1), +a.w.toFixed(1)]), w0, pdir: globalThis.LASTPDIR ?? null, hole: globalThis.LASTHOLE ?? null, end: null }; globalThis.LASTPDIR = null; globalThis.LASTHOLE = null; }
  // GK-10 in motion at the snap: going across already, a running start and no jam at the line
  if (ctx.motion && !kick) { const mo = O[ctx.motion.slot]; mo.vw = ctx.motion.dir * 5; mo.released = true; }
  // ---- a kick's return (GM-19): the same matchups, from the catch. The returner carrying it against the cover's
  // tackling; his ten blocking (run blocking) the nearest cover men, who get off blocks to get to him. Where they all
  // are as he catches it: a kickoff's, by the kickoff's rule (the cover at the receiving side's 40, the blockers in the
  // setup zone at the 30 and the 35, nobody moving till it comes down); a punt's, the gunners on him and the rest
  // coming down the field with the return's blockers among them ----
  if (kick) {
    // KP-10 the return is the kick's play carried on: every man where the kick left him and going as he was going
    // (kick.start: [d, w, vd, vw] each, the return unit first, in the receiving side's yards from the catch)
    kick.start.forEach((s0, n) => { const a = A[n]; [a.d, a.w, a.vd, a.vw] = s0; a.home = [a.d, a.w]; });
    for (const a of A) { a.job = a.side ? 'cover' : 'climb'; a.mark = null; a.zone = null; }
  }
  const KS = KX ? kickSetup() : null; // (KP-1 the kick's own formation and each man's job in it)
  // PS-6 the play sim's barebones (ctx.absent: places 0 … 21 left off the field): an absent man is no man at all. He is
  // stood far off the field, never moves and is nobody's matchup; a block or a cover that was on him finds other work
  // (the blocker helps, the cover sits in the area he lined up over); a route of his is no read. The passer and a run's carrier are never left off.
  const GHOST = new Set((ctx.absent || []).filter((n) => n > 0 && n < 22 && !(isRun && n === BC.i))); // (nor a run's carrier)
  if (GHOST.size) { for (const a of A) if (GHOST.has(a.i)) { Object.assign(a, { ghost: true, out: true, setTo: 1e9, d: a.side ? 400 : -400, job: 'ghost', route: null, pts: null, mark: null, zone: null, target: null }); a.home = [a.d, a.w]; }
    for (const a of A) { if (a.ghost) continue; if (a.mark?.ghost) { a.job = 'zone'; a.zone = [Math.max(4, a.home[0] + 2), a.home[1]]; a.mark = null; } if (a.target?.ghost) a.target = null; if (a.help?.ghost) a.help = null; }
    if (QB.reads) QB.reads = QB.reads.filter((x) => !x.ghost); rushers = rushers.filter((x) => !x.ghost); blitzers = blitzers.filter((x) => !x.ghost); }
  // GK-25b lined up by the technique: press and trail on the receiver at the line, a yard off him, inside him; off where
  // the call put him (his cushion: how far off the receiver he starts)
  if (!isRun || true) for (const a of D) if (a.job === 'man' && a.mark && a.mark !== RB && !a.mark.ghost) { const r = a.mark, ins = Math.sign(MID - r.w) || 1;
    if (a.tech === 'press' || a.tech === 'trail') { a.d = r.d + 1 + 0.4; a.w = clamp(r.w + ins * 0.6, 1, WID - 1); a.home = [a.d, a.w]; a.press = true; }
    a.cush = Math.max(0.5, a.d - r.d); }
  // ---- the tracks (GM-18) ----
  const tracks = ctx.lite ? null : A.map(() => []), states = ctx.lite ? null : A.map(() => []), ballT = ctx.lite ? null : [], links = ctx.lite ? null : A.map(() => []);
  // (GM-31d for the developer's rings: where each is going (the point he steers at) and how far through reading the
  // play he is (0 … 9: his reaction, longer the further the ball is from him past what he reads), every tenth)
  const aims = ctx.lite ? null : A.map(() => []), reads = ctx.lite ? null : A.map(() => []);
  // (links: who each is in contact with, the other side's lead man of his matchup, +1; 0 for nobody: GM-30's one picture of them)
  const linkOf = (a) => { const mu = a.eng; if (!mu || !CONTACT.has(mu.kind)) return 0; const other = mu.as.includes(a) ? mu.rs : mu.as; const x = other.find((y) => y.side !== a.side); return x ? x.i + 1 : 0; };
  const jobsT = ctx.trace && tracks ? A.map(() => []) : null; // (PS-4 the play sim's trace: each man's job and his matchup's kind every tenth)
  // (PS-10 and his rings as the engine has them that tenth: reach (his body and his arms at the pace he is going), look
  // (how far he reads, narrowing with his speed), dive (how far he can lay out at his pace), turn (how far round he can
  // swing in half a second at that pace, radians), read (how far through reading the play he is, 0 … 1); his reaction once)
  const ringT = jobsT ? A.map(() => []) : null, r2 = (x) => Math.round(x * 100) / 100;
  const record = () => { if (GHOST.size) for (const a of A) if (a.ghost) { [a.d, a.w] = a.home; a.vd = 0; a.vw = 0; } /* (PS-6 off the field: pinned where he was put) */ if (!tracks) return; if (jobsT) A.forEach((a, n) => { jobsT[n].push(`${a.job}${a.eng ? `:${a.eng.kind}` : ''}`); const v = spdOf(a), lk = lookOf(a); ringT[n].push(r2(body(a) + extOf(a, v)), r2(lk), r2(Math.max(body(a) + extOf(a, v), layoutOf(a) + airOf(a) * v)), r2(Math.min(Math.PI, (moOf(a).turn / Math.max(0.5, v)) * 0.5)), r2(clamp(t / (react(a) * (1 + (2 * hyp(a.d - ball.d, a.w - ball.w)) / lk)), 0, 1))); }); A.forEach((a, n) => { tracks[n].push(Math.round(a.d * 10) / 10, Math.round(a.w * 10) / 10); states[n].push(a.state); links[n].push(linkOf(a)); aims[n].push(Math.round((a.aimD ?? a.d) * 2) / 2, Math.round((a.aimW ?? a.w) * 2) / 2); reads[n].push(Math.min(9, Math.floor(10 * clamp(t / (react(a) * (1 + (2 * hyp(a.d - ball.d, a.w - ball.w)) / lookOf(a))), 0, 0.999)))); }); ballT.push(Math.round(ball.d * 10) / 10, Math.round(ball.w * 10) / 10, Math.round(ball.h * 10) / 10); };
  // ---- moving ----
  // GM-1 moving by his numbers: his top speed in a line is his speed's; getting up to it (and pulling up) his speed's
  // too; turning, cutting and shuffling across his agility's: a quick man changes direction at once, a slow one swings
  // round wide. Run one way long enough and it is all speed.
  // GM-40 his motion from his numbers and his frame, calibrated to the combine's drills (gridbody.js): top speed his
  // speed's, getting up to it his power's, the turn and the plant his agility's
  const moOf = (a) => motionOf(a.ef, a.fh, a.fw), VTOP = MOVE.vHi;
  const vmax = (a) => moOf(a).vmax * (a.state === 'k' ? 0.4 : 1) * a.nm; // (MX-2 with the ball his carrying skill's speed: a back's, a lineman's)
  // GM-31 each man's three rings and his timing, his own by his numbers (never one figure for every man): his BODY (how
  // much of him there is to run into: bigger with power); his REACH (arms and the lunge: it grows with his speed, so
  // the faster he comes the further out he takes on the man he is going for); his LOOK (how far he reads the play, by
  // his technique, narrowing as he goes faster: eyes on what is in front of him). And his timing: how long a move takes
  // him (the move's motion, quicker the better he is in it), how quickly he reacts (his technique and agility), and
  // how long he is out of it when beaten (his reaction and his turn).
  const MOVE_T = { pow: 0.45, spd: 0.35, agi: 0.3, tec: 0.4 }; // (the motions, as the picture plays them: a drive, a burst, a cut, a hand-fight)
  const body = (a) => a.sh, spdOf = (a) => hyp(a.vd, a.vw); // (GM-31f his shoulders' half-width: the big men the most of them, the short and light the least)
  const closing = (a, b = null) => (b ? Math.max(0, (a.vd * (b.d - a.d) + a.vw * (b.w - a.w)) / (dist(a, b) || 1)) : spdOf(a));
  // GM-31f his reach as he comes at a man: his body and, past it, what his coming at him adds (more the faster he is coming
  // at him, out of his top speed, and the more power behind it), never more than his shoulders' half-width again
  const extOf = (a, v) => a.sh * (0.6 + 0.4 * a.ef.pow) * Math.min(1, 0.25 + 0.75 * v / VTOP);
  const reachOf = (a, b = null) => body(a) + extOf(a, closing(a, b));
  // GM-45d his DIVE, as the body does it (the athletics of the layout): on leaving the ground his centre of mass keeps
  // the speed he took off with, and he is in the air as long as it takes it to fall from his hips (about 0.53 of his
  // height) to the grass. Taking off at a sprint costs him (about 1.25 m/s, 1.37 yards a second, at his top speed, less
  // the slower he is going); from a jog or a standstill the push-off is a burst (his first step's gain, as his
  // acceleration gives it). Past his centre his hands reach his layout: the arm snap and the turn of the torso, 3.5 ft
  // for a six-footer at the least agile to 4.7 ft at the most (0.57 to 0.76 of his height). → yards from where he is
  // to where his hands come down, measured on the man he dives at: what that man gains running away over the flight
  // comes off it, what he comes on toward him adds
  // (where a man in a contact belongs by its ground: the escaper at his end of it, the holders at theirs, a helper behind
  // his man and to one side, GM-30)
  const spotIn = (mu, a) => { const g = axis(mu), half = (x, y) => [mu.c[0] + (g[0] * x - g[1] * y) / 2, mu.c[1] + (g[1] * x + g[0] * y) / 2];
    const j = mu.H.indexOf(a), sup = a !== mu.E && j < 0 ? (mu.as.includes(a) ? mu.as : mu.rs).indexOf(a) : -1; // (sup: a man on the escaper's side helping him: behind him and to one side, GM-30)
    return a === mu.E ? half(mu.along, mu.side) : sup >= 0 ? half(mu.along - 1.4, mu.side + (sup % 2 ? 1.1 : -1.1)) : half(-mu.along - (j > 0 ? 0.3 : 0), -mu.side + (j > 0 ? (j % 2 ? 1.6 : -1.6) : 0)); };
  // GM-45c the seconds a man takes to make l yards from a standstill on his sprinter's curve, at no more than v
  const secsFor = (a, l, v) => { const tau = v / moOf(a).acc; let lo = 0, hi = 0.2 + l / Math.max(v, 0.1) + tau; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (v * m - v * tau * (1 - Math.exp(-m / tau)) < l) lo = m; else hi = m; } return hi; };
  // GM-49a where the ball is, for a defender: the carrier, where a throw comes down, the passer
  const ballAt = () => (car ? [car.d, car.w] : ball.flight ? ball.flight.to : QB ? [QB.d, QB.w] : [0, w0]);
  // GM-49b a blocker in the way: on the ball's side of the defender and across his way to it (his body and the
  // defender's within the line from the defender to the ball). Not in the way, a block from there is one in the back:
  // never tried, and a man already on him lets him go
  const inWay = (o, d, op = [o.d, o.w]) => { const [bd, bw] = ballAt(), l = hyp(bd - d.d, bw - d.w) || 1, ud = (bd - d.d) / l, uw = (bw - d.w) / l, al = (op[0] - d.d) * ud + (op[1] - d.w) * uw, pp = -(op[0] - d.d) * uw + (op[1] - d.w) * ud; /* (op: where the blocker is judged, his place in the block, GM-49b) */ return al > 0 && Math.abs(pp) < body(o) + body(d) + reachOf(o, d); };
  // (GM-49c can x get a hand to where a throw comes down before it does: his ground from how he is moving, his reach and
  // leap, in the time left after he sees it out)
  const canContest = (x, f, now) => { const left = f.t0 + f.air - now - Math.max(0, f.t0 + (x.brk ?? react(x)) - now); return hyp(x.d - f.to[0], x.w - f.to[1]) <= groundTo(x, f.to, Math.max(0, left)) + reachOf(x) + leap(x, f.to); };
  // GM-47 a block is a wrestle, as packing is (the shoot's four ways against four, every roll): a play that lands takes
  // the upper hand (the first rung: a grip, leverage); the man with it landing again staggers the other (the second:
  // driven back, as far as the roll's ground takes him), and so on while it lasts. The man under it has his ways out
  // every roll: an escape parts them (MX-23: he is off the block with his momentum, the blocker left to get in his way
  // again), or a counter, turning it so the upper hand is his. → who has it now ('a' the engager, 'b') and the rung
  const ladder = (mu, s) => { const L = s.res === 'win' || s.res === 'through', C = s.res === 'rev', who = L ? 'a' : C ? 'b' : null;
    if (!who) { mu.up = null; mu.tier = 0; return null; }
    if (mu.up === who) mu.tier = Math.min(2, (mu.tier ?? 1) + 1); else { mu.up = who; mu.tier = 1; }
    moves.push({ tt: t, kind: 'upper', by: (who === 'a' ? mu.a : mu.rs[0]).i, of: (who === 'a' ? mu.rs[0] : mu.a).i, tier: mu.tier, kn: mu.kind });
    return { who, tier: mu.tier }; };
  // GM-47 staggered, a man's balance against gravity, the prop's number his tiredness (1 − his legs): fresh he always
  // stays up; turned round, he is flattened (the pancake). → true when he goes down
  const flattened = (x) => x.legs < 1 && situ(x, 'balance', clamp(1 - x.legs, 0, 1)).res === 'rev';
  const heightY = (a) => heightOf(a.p) / 36, airOf = (a) => Math.sqrt((2 * 0.53 * heightY(a)) / T.gravity), layoutOf = (a) => heightY(a) * (0.57 + 0.19 * a.ef.agi);
  const takeoffOf = (a, c) => { const vm = vmax(a); return Math.max(0, c + (vm - c) * (1 - Math.exp((-moOf(a).acc * DT) / vm)) - 1.37 * Math.min(1, c / vm)); };
  // (a dive at b lands where b will be when it comes down: his flight from where he is to b's spot after the flight,
  // b's body included. → [how far that spot is, how far the dive reaches]; b none: a spot standing still)
  // (where a runner will be in u seconds, as a man reads him: on the way he is going, on his sprinter's curve up to his top
  // speed (a back just through the line is still getting going))
  const ahead2 = (b, u) => { const sp = spdOf(b); if (sp < 0.3 || !b.ef) return [b.d + (b.vd ?? 0) * u, b.w + (b.vw ?? 0) * u]; const vm = Math.max(vmax(b), sp), tau = vm / moOf(b).acc, g = vm * u - (vm - sp) * tau * (1 - Math.exp(-u / tau)); return [b.d + (b.vd / sp) * g, clamp(b.w + (b.vw / sp) * g, 0, WID)]; };
  const diveAt = (a, b) => { const air = airOf(a), [fd, fw] = ahead2(b, air), L = hyp(fd - a.d, fw - a.w), c = Math.max(0, (a.vd * (fd - a.d) + a.vw * (fw - a.w)) / (L || 1));
    return [L, takeoffOf(a, c) * air + layoutOf(a) + (b.sh ?? 0)]; };
  // (GM-48a the soonest moment in a dive's flight his hands meet b as b is going: [seconds, where], or null: it never does)
  const contactOf = (a, b) => { const air = airOf(a), lay = layoutOf(a) + body(b); for (let u = DT; u <= air + 1e-9; u += DT) { const [pd, pw] = ahead2(b, u), L2 = hyp(pd - a.d, pw - a.w), v2 = takeoffOf(a, Math.max(0, (a.vd * (pd - a.d) + a.vw * (pw - a.w)) / (L2 || 1))); if (L2 <= v2 * u + lay) return [u, pd, pw]; } return null; };
  const diveOf = (a, b = null) => (b ? Math.max(0, diveAt(a, b)[1] - (diveAt(a, b)[0] - dist(a, b))) : takeoffOf(a, spdOf(a)) * airOf(a) + layoutOf(a)); // (as a reach from where he is now: for the rings)
  // (nobody of the other side in the way from x to a: no body within reach of the line between them, short of a)
  const clearTo = (x, a) => { const L = dist(x, a) || 1, ud = (a.d - x.d) / L, uw = (a.w - x.w) / L; return !A.some((y) => y !== a && y.side !== x.side && t >= y.downTo && (() => { const rd = y.d - x.d, rw = y.w - x.w, al = rd * ud + rw * uw; return al > 0 && al < L && Math.abs(-rd * uw + rw * ud) < reachOf(y, x) + body(x); })()); };
  const lookOf = (a) => (5 + 15 * a.in('reading').tec) * (1 - 0.6 * clamp(spdOf(a) / VTOP, 0, 1));
  const react = (a) => 0.12 + 0.3 * (1 - a.in('reading').spd), moveSecs = (a, m) => MOVE_T[m] * (1.5 - a.ef[m]);
  const rec = (a) => react(a) + moveSecs(a, 'agi');
  // GM-32 every action by the four, matchup or not: speed is how much ground it makes; power is how well it holds at the
  // point of contact (a catch made, a throw away, a tackle wrapped is not undone by a man weaker at it: holds); agility
  // is turning one momentum into another (stopping, going back, going up for a ball behind him); technique lifts the
  // other three (GM-1). Leap: how much further he gets to a ball in the air going up for it: by speed going on to it,
  // by agility going back or across for it.
  const leap = (a, p = null) => { if (!p) return 0.1 + 0.3 * a.ef.agi; const sp2 = spdOf(a), l = hyp(p[0] - a.d, p[1] - a.w) || 1, fw = sp2 > 0.5 ? clamp((a.vd * (p[0] - a.d) + a.vw * (p[1] - a.w)) / (sp2 * l), 0, 1) : 0; return 0.1 + 0.3 * (a.ef.agi + (a.ef.spd - a.ef.agi) * fw); };
  const holds = (a, b) => trial([a], [b], 'contest', skillOf(a), skillOf(b)).res === 'win'; // (MX-21 who holds on at contact: a matchup of its own) // (the more his power over the other man's, the surer: the same shift as a matchup's, MX-9) // (his power in it, as his technique gets it out of him, over the other man's)
  // (two rams: both going at each other, and coming hard enough that their lunges together are longer than their arms)
  const hard = (a, b) => closing(a, b) + closing(b, a) >= (vmax(a) + vmax(b)) / 4; // (coming together at half of one man's top speed and more)
  const rams = (a, b) => intends(a, b) && intends(b, a) && hard(a, b);
  // (when two meet, GM-31: both going at each other, as their reaches touch; one going for the other, as his reach
  // touches the other's body; neither, as their bodies do)
  const meetAt = (a, b) => (intends(a, b) && intends(b, a) ? reachOf(a, b) + reachOf(b, a) : intends(a, b) ? reachOf(a, b) + body(b) : intends(b, a) ? reachOf(b, a) + body(a) : body(a) + body(b));
  const go = (a, td2, tw, slow = 1, stop = false) => { /* (stop: he means to stop there, GM-33d) */ slow *= a.rdSlow ?? 1; /* (RD-6 his eyes on the passer: his legs slower on his man) */
    a.aimD = td2; a.aimW = tw; const dd = td2 - a.d, dw = tw - a.w, l = hyp(dd, dw); if (l < 1e-3) { a.vd *= 0.5; a.vw *= 0.5; return; }
    // GM-26 each at the pace his job wants: on the ball, the ball carrier, a rush, a route, a pursuit, flat out; anyone
    // else by how far he has to go, easing as he gets where he is going, a man of his own pace (some always a step
    // quicker about it than others)
    const urgent = !(((a.job === 'zone' && !a.zoneOn) || a.job === 'set' || a.job === 'spy') && !car && !ball.flight || (threw && a.side === 0 && a !== car && ball.flight?.r !== a && !a.eng && (a.job === 'route' || a.job === 'scramble' || a === QB))); // (who is in no hurry: a zone man with nobody in it, sitting where he should be; after the throw, the receivers it is not to and the passer)
    const pace = urgent ? 1 : clamp(T.easeMin + l / T.easeYds, T.easeMin, 1) * (a.pace ??= 0.9 + 0.15 * a.ef.spd);
    // GM-30 round the men in his way: a team-mate always; of the other side, a defender round a blocker he is not going
    // for, a receiver round the rush (a blocker takes on whoever comes, and the cover plays the man); the turn as quick
    // as his agility lets him, so a man can still be caught
    let ud0 = dd / l, uw0 = dw / l;
    if (!a.eng && l > 0.6) { let sd2 = 0, sw2 = 0; for (const x of A) { if (x === a || Math.abs(x.d - a.d) > 2.8 || Math.abs(x.w - a.w) > 2.8 || t < x.downTo || (x.side !== a.side && (BLOCKS.has(a.job) || a === car || intends(a, x) || (a.side === 1 ? !BLOCKS.has(x.job) : x.job !== 'rush' && a.job !== 'route' && a.job !== 'scramble')))) continue; // (a defender round the blockers; a receiver round the rush, and on his route round any man in his way (GM-30b: he gets back on his route round him, he does not stand behind him); neither round the man he is going for)
        const rd = x.d - a.d, rw = x.w - a.w, al = rd * ud0 + rw * uw0; if (al <= 0 || al > 2.5 || al > l) continue; const pp = -rd * uw0 + rw * ud0, cl = body(a) + body(x); if (Math.abs(pp) > cl) continue; /* (GM-31f round him only as far as their two shoulders need: a gap a man fits through is a gap) */
        const k2 = (cl - Math.abs(pp)) / cl * (1 - al / 2.5) * 1.6, sg2 = pp > 0 ? -1 : pp < 0 ? 1 : (a.i % 2 ? 1 : -1); sd2 += -uw0 * sg2 * k2; sw2 += ud0 * sg2 * k2; }
      if (sd2 || sw2) { const nd = ud0 + sd2, nw = uw0 + sw2, nl = hyp(nd, nw) || 1; ud0 = nd / nl; uw0 = nw / nl; } }
    // (GM-32, GM-40 along his way up to his power's acceleration; pulling up, going back and across by his agility's turn
    // and plant; from a standstill his acceleration: gridbody.js steer, as the drills run it)
    // GM-45b his pace is the room in front of him: no faster than he could still pull up (by his plant, agility's) short of
    // the nearest man in his way, over and above that man's own pace going the same way: a team-mate, a man he would go round, and for the ball carrier a block in his way (the man
    // coming to tackle him he runs at: that is a tackle, not room). Full speed only in open field; in traffic the quick-footed are the quicker.
    let room = Infinity; const mo = moOf(a);
    if (!a.eng) for (const x of A) { if (x === a || t < x.downTo || x === a.target || x === a.mark || (x.side !== a.side && !((a === car && x.eng) || (!BLOCKS.has(a.job) && !intends(a, x) && (a.side === 1 ? BLOCKS.has(x.job) : x.job === 'rush'))))) continue;
      const rd = x.d - a.d, rw = x.w - a.w, al = rd * ud0 + rw * uw0; if (al <= 0) continue; const pp = -rd * uw0 + rw * ud0, cl = body(a) + body(x); if (Math.abs(pp) >= cl) continue;
      const gap = al - Math.sqrt(cl * cl - pp * pp); if (gap <= 0) continue; /* (a man he is already up against is the bodies' business, GM-30: they slide round each other) */
      room = Math.min(room, Math.max(0, x.vd * ud0 + x.vw * uw0) + Math.sqrt(2 * mo.turn * gap)); } /* (a man going his way gives him his own pace on top: he can follow him) */
    const roomV = room; a.room = roomV;
    steer(a, ud0, uw0, Math.min(vmax(a) * slow * pace, l / DT, roomV), mo, DT, stop ? l + 0.3 : Infinity, stop, vmax(a)); // (GM-33d meaning to stop there: no faster than he can pull up in what is left, by his plant)
  };
  const stepMove = () => { for (const a of A) { a.pd = a.d; a.pw = a.w; if (t < a.downTo || t < (a.setTo ?? 0)) { a.vd = 0; a.vw = 0; continue; } a.d += a.vd * DT; a.w += a.vw * DT; { const sp = hyp(a.vd, a.vw); if (sp > 0.6 * moOf(a).vmax) a.hard = (a.hard || 0) + sp * DT; } } }; /* (PU-3 his hard running: the ground he covers at more than six-tenths of his top speed) */
  // the closest two came in this tenth (both moving: a fast meeting does not pass through)
  const swept = (a, b) => { const rd0 = a.pd - b.pd, rw0 = a.pw - b.pw, rd1 = a.d - b.d, rw1 = a.w - b.w, ed = rd1 - rd0, ew = rw1 - rw0, l2 = ed * ed + ew * ew;
    const u = l2 < 1e-9 ? 1 : clamp(-(rd0 * ed + rw0 * ew) / l2, 0, 1); return hyp(rd0 + ed * u, rw0 + ew * u); };
  // GM-30 bodies: nobody goes through anybody. Team-mates (not in the same matchup) keep a body's room between them,
  // the one going somewhere sliding round the one stood or in a matchup. Two from opposite sides who touch are in a
  // matchup, whether they meant it or not: one already in one brings the other into it on his own side (a double team,
  // a man helping on the pile; up to three a side); a route runner and a man who is not his cover hand-fight a shoot
  // (won: through; lost: knocked off his line, read and turned: knocked off his feet a moment); a blocker and a
  // defender are a block (picked up, or run into); both going at each other is a collision of rams (both leaning on
  // power); a runner run into a man in a block is a tackle, the blocker on the runner's side. A man on the ground is
  // stepped over.
  const intends = (x, y) => { if (x.target === y || x.mark === y) return true; const sp = hyp(x.vd, x.vw), l = dist(x, y) || 1; return sp > 1.5 && (x.vd * (y.d - x.d) + x.vw * (y.w - x.w)) / (sp * l) > 0.8; };
  const BLOCKS = new Set(['pro', 'runblock', 'climb', 'stalk', 'screen', 'block']);
  const keptIn = (a) => !KX && a.side === 0 && (a.pos === 'RB' || a.pos === 'TE' || a.pos === 'WR') && a !== QB; // (a back or an end kept in to protect, not a lineman)
  // (bodies apart: each his own size, GM-31)
  const separate = (a, b, l) => { const room = body(a) + body(b), need = room - l; if (need <= 0) return; let ud = (a.d - b.d) / (l || 1), uw = (a.w - b.w) / (l || 1); if (l < 1e-3) { ud = 0; uw = a.i < b.i ? -1 : 1; }
    const wa = a.eng || hyp(a.vd, a.vw) < 0.3 ? 0.25 : 1, wb = b.eng || hyp(b.vd, b.vw) < 0.3 ? 0.25 : 1, k = need / (wa + wb);
    a.d += ud * k * wa; a.w += uw * k * wa; b.d -= ud * k * wb; b.w -= uw * k * wb;
    const ra = a.vd * ud + a.vw * uw; if (ra < 0) { a.vd -= ra * ud; a.vw -= ra * uw; } const rb = b.vd * ud + b.vw * uw; if (rb > 0) { b.vd -= rb * ud; b.vw -= rb * uw; } }; // (no closing speed left between them)
  const jam = (o, d2) => { const s2 = duel(o, d2, 'route'); moves.push({ tt: t, kind: 'bump', by: d2.i, of: o.i, res: s2.res, m: s2.m });
    // (GM-40 the anchor: how much of his speed a bump takes off him, by his power against the other man's)
    const keep = (x, y, k0) => clamp(k0 + 0.3 * (moOf(x).anchor - moOf(y).anchor), 0.1, 0.9);
    if (s2.res === 'hold') { const k = keep(o, d2, 0.3); o.vd *= k; o.vw *= k; } else if (s2.res === 'nil') { const k1 = keep(o, d2, 0.6), k2 = keep(d2, o, 0.6); o.vd *= k1; o.vw *= k1; d2.vd *= k2; d2.vw *= k2; } else if (s2.res === 'rev') { if (o.job === 'route' || o.job === 'scramble') { const k = keep(o, d2, 0.3), sd = Math.sign(o.w - d2.w) || 1; o.vd *= k; o.vw *= k; o.w = clamp(o.w + sd * d2.sh, 1, WID - 1); } else { o.state = 'k'; o.beatTo = t + rec(o); } } else { d2.state = 'k'; d2.beatTo = t + rec(d2) * 0.8; } }; /* (GM-30c a receiver on his route turned round in a bump is knocked off his line (the other man's shoulders' width) and slowed, and gets back on it: never stood there) */
  // GK-25c the press at the line: a man pressing his receiver gets his hands on him only inside five yards of the line;
  // the receiver is trying to get off it and into his route (his running against the cover's defending, his release
  // against the jam). Won by the receiver: clean off it, the cover turned and a step behind (his stumble); nothing in
  // it, both slowed and still together; held, the receiver slowed; turned round, he is knocked off his line (the cover's
  // shoulders' width) and slowed, and gets back onto his route. Never stood there; past five yards it is over
  function press(r, a) {
    if (KX ? r.d > 10 : r.d > 5 || threw) { a.pressDone = true; return; } // (KP-8 the gunner's release off the jam at the line, as a receiver's off the press)
    if (t < (a.pressAt ?? 0) || dist(a, r) > reachOf(a) + body(r)) return;
    a.pressAt = t + KINDS.route.secs; const s2 = routeDuel(r, a, true); moves.push({ tt: t, kind: 'press', by: a.i, of: r.i, res: s2.res, m: s2.m });
    if (s2.res === 'win' || s2.res === 'through') { a.pressDone = true; a.state = 'k'; a.beatTo = t + rec(a) * (0.6 + s2.by); return; }
    if (s2.res === 'nil') { r.vd *= 0.6; r.vw *= 0.6; a.vd *= 0.6; a.vw *= 0.6; return; }
    r.vd *= 0.3; r.vw *= 0.3; if (s2.res === 'rev') r.w = clamp(r.w + (Math.sign(r.w - a.w) || 1) * a.sh, 1, WID - 1);
  }
  const touch = (o, d2) => {
    const last = (o.bumped ??= new Map()).get(d2) ?? -9; if (t - last < 0.8) return; // (one meeting at a time: they part before they meet again)
    if (o === QB && !threw && !car) return; // (the rush on the passer is its own matchup: GM-13)
    if (car === o || car === d2) { const x = car === o ? d2 : o; if (!car.eng && x.eng && x.eng !== car.eng && ['runblock', 'climb', 'stalk'].includes(x.eng.kind) && x.side !== poss && t >= x.downTo) { o.bumped.set(d2, t); return; } /* (GM-9f a man in a block cannot tackle the runner going by him: he is blocked, turned round or not, until he is off it) */
      // GM-10d the runner on top of a man on the grass who faces him: his arms on him, a weak tackle (from the ground only
      // his arms: agility and technique, no power, no speed)
      if (!car.eng && !x.eng && x.side !== car.side && t < x.downTo && tackleFrom(x, car) === 'tackle') { o.bumped.set(d2, t); tackleOn(x, false, true); }
      return; }
    if (d2.mark === o && d2.job === 'man' || o.eng?.kind === 'route' || d2.eng?.kind === 'route') return; // (his man and his cover: their own shoots)
    if (o.eng && d2.eng) return; // (each in his own: they only part)
    if (t < o.beatTo && BLOCKS.has(o.job)) return; // (a beaten blocker, still turning: no block in him yet, GM-8)
    o.bumped.set(d2, t);
    const inMu = o.eng || d2.eng, x = o.eng ? d2 : o;
    if (inMu) { if (!CONTACT.has(inMu.kind) || inMu.kind === 'sack' || t < x.downTo) return; const mine = inMu.as.some((y) => y.side === x.side) ? inMu.as : inMu.rs; if (mine === inMu.as && x.side === 0 && BLOCK_KINDS.has(inMu.kind) && BLOCKS.has(x.job)) { if (mine.length < 3 && x.pendOn !== inMu) addBlocker(inMu, x); return; } /* (GM-49d) */ if (mine.length < 3 && (inMu.kind !== 'tackle' || x.side !== poss || mine !== inMu.as)) { (mine === inMu.as ? join(inMu, x) : join(inMu, x, true)); moves.push({ tt: t, kind: 'joins', by: x.i, n: mine.length, kn: inMu.kind, sd: x.side }); } return; } // (a double team, a man on the pile: his own side of it)
    if (unmeant(o, d2) && !BLOCKS.has(o.job) && o !== car && d2 !== car && dist(o, d2) < body(o) + body(d2)) { collide(o, d2); return; }
    if (BLOCKS.has(o.job) && o.target !== d2 && o !== car && !o.pullAs && O.some((y) => y !== o && y.pullAs && (y.pullOn === d2 || y.target === d2) && !(d2.eng && d2.eng.as.includes(y)))) { if (dist(o, d2) < body(o) + body(d2)) collide(o, d2); return; } // (GM-9q the man left for a puller: the blocker going by him does not mean to block him; they meet as a collision, GM-34, and he is still the puller's) // (GM-34 neither meant it: a collision, not a matchup)
    const ram = rams(o, d2); // (two rams: both going at each other, hard)
    const ramMove = () => moves.push({ tt: t, kind: 'ram', by: d2.i, of: o.i, v: Math.round((spdOf(o) + spdOf(d2)) * 10) / 10 });
    if (!BLOCKS.has(o.job) || o.job === 'route') { if (ram && car !== o) ramMove(); jam(o, d2); return; }
    const pass = !isRun && !P?.screen && !car; if (!pass && !inWay(o, d2)) { collide(o, d2); return; } /* (GM-49b no block in the back: run into from behind, a collision) */ const mu = pass ? engage('passrush', d2, [o]) : engage('runblock', o, [d2]);
    if (ram) ramMove();
    return mu;
  };
  // GM-34 a collision with nobody meaning it: two (team-mates as often as not) going after different things, neither
  // going for the other nor reading him to avoid him, run into each other. Nobody is the aggressor: both pick at once
  // (by their running), and what comes of it is the same for both. Opposite picks, they slide round each other and
  // lose nothing; the same pick, they hit square: knocked off their feet if they came together hard (their lunges
  // together longer than their arms), else stumbled; anything else, stumbled (slowed or stopped, getting going again).
  // The man with the ball, or the passer with it, is only ever stumbled by one of his own.
  const collide = (a, b) => {
    const last = (a.bumped ??= new Map()).get(b) ?? -9; if (t - last < 1) return; a.bumped.set(b, t);
    const ma = pick(a, 'carry'), mb = pick(b, 'carry'), hit = hard(a, b);
    const res = ma === OPP[mb] ? 'round' : ma === mb ? (hit ? 'down' : 'stumble') : 'stumble';
    moves.push({ tt: t, kind: 'collide', by: a.i, of: b.i, res });
    for (const x of [a, b]) { if (res === 'round') continue;
      const keep = x === car || (x === QB && !threw);
      if (res === 'down' && !(keep && a.side === b.side)) { if (x === car) continue; x.state = 'd'; x.downTo = t + rec(x) * 2 + 0.4; x.vd = 0; x.vw = 0; }
      else { x.state = 'k'; x.beatTo = t + rec(x) * 0.8; x.vd *= 0.3; x.vw *= 0.3; } }
  };
  const unmeant = (a, b) => { if (intends(a, b) || intends(b, a) || a.eng || b.eng) return false; const l = dist(a, b) || 1; return ((a.vd - b.vd) * (b.d - a.d) + (a.vw - b.vw) * (b.w - a.w)) / l > 2; }; // (coming together, not just brushing side by side)
  const bodies = () => {
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (Math.abs(a.d - b.d) > 6 || Math.abs(a.w - b.w) > 6 || t < a.downTo || t < b.downTo || (a.eng && a.eng === b.eng)) continue; // (too far apart to meet this tenth: the rings and a tenth's going are under six yards)
      if (a.side === b.side) { const l = dist(a, b); if (l < body(a) + body(b)) { if (unmeant(a, b)) collide(a, b); separate(a, b, l); } continue; }
      const l = swept(a, b); if (l >= meetAt(a, b)) continue; // (GM-31 met: by their rings)
      const o = a.side === 0 ? a : b, d2 = a.side === 0 ? b : a; touch(o, d2);
      const l2 = dist(a, b); if (!(a.eng && a.eng === b.eng) && l2 < body(a) + body(b)) separate(a, b, l2); // (in it or not, not through each other)
    }
  };
  const ahead = (a, x) => (poss === 0 ? x.d - a.d : a.d - x.d); // (how far x is up the field of a, the way the ball is going)
  const sign = () => (poss === 0 ? 1 : -1);
  // GM-24 the edge keeps the edge: a corner or an outside backer on the side the runner is going stays outside him (an
  // angle from the outside in), turning him back inside to the others, until he is on him; everyone else takes his angle
  const contain = (a, r) => { const [cd, cw] = cut(a, r), out = Math.sign(a.home[1] - w0);
    if (!isRun || r.d > 4 || r.w < 5 || r.w > WID - 5 || !(cbs.includes(a) || a === lbs[0] || a === lbs[2]) || out === 0 || Math.sign(r.w - w0) !== out || dist(a, r) < 2.5) return [cd, cw]; // (a run, round the end, not yet past the line: the sideline keeps the edge after that)
    return [cd, clamp(out > 0 ? Math.max(cw, r.w + 1.5) : Math.min(cw, r.w - 1.5), 1, WID - 1)]; };
  // GM-45f the pursuit angle, as the bodies move: the runner on as the pursuer sees him going (his way and his speed of the
  // moment); the pursuer's own ground on his sprinter's curve from how he is already moving (GM-45a, not a flat-out run
  // from nothing); he aims at the soonest point of the runner's way he can be at by the time the runner is. None in time
  // (behind him and no quicker), the angle that loses least.
  const cutAt = (a, r, reach = 0) => {
    const sp = spdOf(r), ud = sp > 0.5 ? r.vd / sp : sign(), uw = sp > 0.5 ? r.vw / sp : 0, at = (u) => [r.d + ud * sp * u, clamp(r.w + uw * sp * u, 0, WID)];
    let best = Infinity, bu = DT;
    for (let u = DT; u <= 3 + 1e-9; u += DT) { const p = at(u), short = hyp(p[0] - a.d, p[1] - a.w) - reach - groundTo(a, p, u); if (short <= 0) return [p, true, u]; if (short < best) { best = short; bu = u; } }
    return [at(bu), false];
  };
  const cut = (a, r) => cutAt(a, r)[0];
  // GM-49e a back in run support keeps his leverage: he comes to the runner on the side he is on (outside him, he turns
  // him in to the help; inside him, he comes inside out), never across his face
  const levCut = (a, r) => { const [cd, cw] = cut(a, r), sd = Math.sign(a.w - r.w) || 1; return [cd, clamp(cw + sd * (body(a) + body(r)), 0.3, WID - 0.3)]; };
  // (GM-46c can he get his arms on him on his feet, by the angle, within by seconds)
  const catches = (a, r, by = 3) => { const c = cutAt(a, r, reachOf(a, r) + body(r)); return c[1] && c[2] <= by; };
  // ---- the ball carrier (GM-9) ----
  const becomeCarrier = (a) => { car = a; a.job = 'carry'; a.state = 'r'; if (a.eng) release(a.eng); };
  const runnerAim = (a) => {
    // to the hole first, then up the field to the side with fewest free defenders in front (a cutback when it fills)
    const behind = a.hole != null && ahead(a, { d: 0 }) > 0 && poss === 0 && !a.past; if (!behind) a.past = true; // (GM-9b behind the line the play's hole is where he is going, the lanes read round it: open, he hits it; filled, the lane with the fewest free men in front of him)
    let best = 0, bestS = -1e9;
    const e = a.p.el ?? 0.5, out = ctx.clock === 'out' && poss === 0 && a.d > 1, keepIn = ctx.clock === 'in' && poss === 0; // (GK-6 the clock: out of bounds, or kept in)
    for (const dw of [-6, -3, 0, 3, 6]) { const pt = { d: a.d + sign() * 5, w: clamp(a.w + dw, 1, WID - 1) }; let s = -Math.abs(dw) * 0.15 * (2 - e) + (dw === a.lane ? 0.6 : 0) + (behind && Math.abs(pt.w - a.hole) < 2.5 ? (a.agg ??= (a.p.el ?? 0.5) < 0.45) ? 1.6 : 1 : 0); // (the play's hole: the aggressive man keener on it)
      if (out) s += (Math.min(pt.w, WID - pt.w) < Math.min(a.w, WID - a.w) ? 1 : -1) * T.clockLean; if (keepIn && Math.min(pt.w, WID - pt.w) < 5) s -= T.clockLean;
      for (const x of A) if (x.side !== poss && !x.eng && t >= x.downTo && !(behind && Math.abs(pt.w - a.hole) < 2.5 && pulledOn(x, a))) { const l = hyp(x.d - pt.d, x.w - pt.w); s -= (6 * (0.6 + 0.8 * e)) / (1 + l * l * 0.25); } // (elusive: wide of them; aggressive: straight at the hole)
      if (s > bestS) { bestS = s; best = dw; } }
    a.lane = best;
    if (out && Math.min(a.w, WID - a.w) < 10) return [a.d + sign() * Math.min(a.w, WID - a.w) * 0.6, a.w < MID ? -1 : WID + 1]; // (GK-6 chasing the clock, within ten yards of it: for the sideline at an angle, out of bounds, the clock stopped)
    return [a.d + sign() * 6, clamp(a.w + best, 0.6, WID - 0.6)];
  };
  // GM-9b the runner's read of the line (no odds: what he sees). The hole the play is going to, open (nobody free in it
  // and no block standing in it), he hits at full speed, no read, cutting straight into it from the handoff. Filled,
  // he reads it: an aggressive man hits it anyway where the man in it is no bigger than he is, else looks for the
  // nearest other gap; an elusive man looks for any lane that has opened (another gap, the cutback, bouncing it
  // outside) and goes for it, and with nothing there waits a beat behind his blocks to see what develops (patience,
  // by his reading), then goes. He looks again every few tenths until he is past the line. → the gap he goes for (w)
  const GAPS = [0.8, 2.3, 3.6, 5.5, 9.5];
  // GM-9k the runner trusts the pull: behind the line, weighing the play's own lane, a man a puller (or the fullback)
  // is on his way to kick out or lead on, and nearer him than the runner is, is that blocker's: the hole's wall to come
  const pulledOn = (x, a) => O.some((y) => y !== a && y.job === 'pull' && !y.eng && (y.pullOn === x || y.target === x) && dist(y, x) < dist(a, x));
  const clogOf = (a, wg) => { let c = 0; for (const x of A) { if (t < x.downTo || x.d < a.d - 0.5 || x.d > 3 || x === a) continue; const dw2 = Math.abs(x.w - wg); if (dw2 > 1.5) continue;
      const near = 1 - dw2 / 1.5; if (x.side !== poss) c += near * (x.eng ? 0.15 : 1) * /* (a man in a block is the hole's wall, not its plug) */ (a.agg ? clamp(0.6 + (x.ef.pow - a.ef.pow), 0.2, 1.4) : 1); else if (x.eng) c += near * 0.25; } return c; };
  const holeRead = (a) => {
    a.agg ??= (a.p.el ?? 0.5) < 0.45 || a.ef.pow > a.ef.agi + 0.1;
    if (a.committed != null) return a.committed;
    if (t < (a.lookAt ?? 0)) return a.goW;
    a.lookAt = t + 0.1 + 0.25 * (1 - a.in('reading').spd);
    const plan0 = clogOf(a, a.hole);
    if (plan0 < 0.6) { a.committed = a.hole; a.goW = a.hole; return a.hole; } // (open: hit it at full speed, no more looking)
    if (a.agg && plan0 < 1.2) { a.goW = a.hole; return a.hole; } // (aggressive: into it anyway, a man his size in it)
    if (a.goW !== null && a.goW !== undefined) moves.push({ tt: t, kind: 'readr', by: a.i, of: -1, m: 'agi' });
    a.goW = null; return null; }; // (filled: he reads the lanes, the side with the fewest free men in front of him: a cut, a cutback, a bounce)
  // ---- ends ----
  const endPlay = (r, who = null) => { if (over) return; over = true; res = r; if (who) tk = who; };
  // ---- the pass ----
  // (open: his man behind by what his routes won, and nobody else near; on a broken play only the room round him counts)
  // GM-13a the passer reads the receiver and where the ball would meet him (the completion spot: where he will be when
  // a throw now gets there): open when nobody can get a hand to that spot by then (his reach, and the ground he covers
  // once he reacts to the throw), a man still tussling with him on his route counting as on him, a man in a block not
  // (GM-14d every defender's margin at where the ball would meet him: how far he is from getting a hand to it then)
  const marginsOf = (r, drill = false) => {
    let air0 = 0.3 + dist(QB, r) / (T.zip + T.zipArm * QB.p.arm), sp = whereIn(r, air0); for (let k = 0; k < 2; k++) { air0 = 0.3 + hyp(sp[0] - QB.d, sp[1] - QB.w) / (T.zip + T.zipArm * QB.p.arm); sp = whereIn(r, air0); } /* (GM-14d where the ball would really meet him, as the throw works it out: GM-27) */
    const L = []; for (const x of D) { const free = !x.eng || x.eng.kind === 'route', l = hyp(x.d - sp[0], x.w - sp[1]) - reachOf(x) - leap(x, sp) - (free ? groundTo(x, sp, Math.max(0, air0 - (x.mark === r || x.zoneOn === r ? 0 : x.brk ?? react(x)))) : 0); L.push([x, l]); } /* (GM-14d the man on him is already running with him: no beat before he goes for it) (GM-31b a man in a block still has his arms) (GM-31, GM-49c his reach and leap and the ground he makes once he sees it out) */
    const sch = !drill && r.job === 'route' && r.pts && !P.screen ? schedAt(r, t + air0) : null, gone = !!sch && hyp(sch[0] - sp[0], sch[1] - sp[1]) > groundTo(r, sch, air0) + reachOf(r) + body(r); /* (GM-13s a receiver held up past where his route can be made up in the ball's air: the timing is gone) */
    return { sp, air0, L, gone }; };
  // RD-4 a star's edge, where his strengths are: a few subtle leans in his favour, the rolls still rolled
  const starIn = (p, keys) => p?.tier === 'star' && (p.strong || []).some((k) => keys.includes(k));
  const openOf = (r, drill = false) => { if (r.eng && r.eng.kind === 'route') return false; if (dist(QB, r) > lookOf(QB) * 2.5) return false; // (GM-31 a passer on the move sees only what is near: his look narrows with his speed)
    const M = marginsOf(r, drill); let near = 9; for (const [, l] of M.L) if (l < near) near = l; return near > -(starIn(r.p, ['hands', 'spd', 'agi', 'tec']) ? T.starEase ?? 0.4 : 0) && !M.gone; }; /* (GM-14c open is physical: nobody, his cover included, can get a hand to where the ball would meet him; RD-4 a star receiver's open a little looser) */
  // RD-1 RD-2 the picture the passer reads a route against: the men near where the ball would meet it (a man covering it,
  // or one coming onto it; a man on another route and staying there does not count), and how close the closest is to
  // getting a hand there. Its number: hardest where it is close either way, harder still with two on it
  const pictureOf = (r) => { const M = marginsOf(r), [sd, sw] = M.sp;
    const inIt = M.L.filter(([x, l]) => l < 4 && (x.mark === r || x.zoneOn === r || ((x.vd * (sd - x.d) + x.vw * (sw - x.w)) / (hyp(sd - x.d, sw - x.w) || 1)) > 1)).sort((p2, q2) => p2[1] - q2[1]);
    const m = inIt.length ? inIt[0][1] : 4, n = inIt.length; let v = 0.1 + 0.6 * Math.exp(-Math.abs(m) / 1.5) + 0.12 * Math.max(0, n - 1);
    if (starIn(QB.p, ['tec', 'disc', 'acc'])) v *= 1 - (T.starRead ?? 0.2); /* (RD-4 a star passer reads it a little cleaner) */
    return { v: clamp(v, 0.02, 0.98), x: inIt[0]?.[0] ?? null, n }; };
  // (GM-40 the ground a man really makes toward p in secs: from how fast he is already coming at it, up to his speed by
  // his acceleration; going the other way, he has to stop and come back first)
  const groundTo = (x, p, secs) => { const l = hyp(p[0] - x.d, p[1] - x.w) || 1, v0 = (x.vd * (p[0] - x.d) + x.vw * (p[1] - x.w)) / l, mo = moOf(x), vm = vmax(x), tau = vm / mo.acc; /* (GM-45a on the sprinter's curve: his speed closing on his top as 1 − e^(−t/τ)) */
    return vm * secs - (vm - v0) * tau * (1 - Math.exp(-secs / tau)); };
  const RUN_ON = new Set(['go', 'seam', 'post', 'corner', 'slant', 'cross', 'drag']); // (the routes that run on past their last point)
  // (GM-40 a route run on in his own motion, as he runs it: up to his speed, round each break as his turn and plant let
  // him, on past the last point the way it goes on a route that runs on; from g (where he is, how he is moving) and his
  // k-th point, for secs: → where he gets to, never past the back of the end zone)
  const runOn = (r, g, k, pts, secs) => {
    const mo = moOf(r), v = vmax(r), on = RUN_ON.has(r.rname) ? 4 : 0, last = pts[pts.length - 1], prev = pts[pts.length - 2] ?? r.home, ll = hyp(last[0] - prev[0], last[1] - prev[1]) || 1;
    for (let s2 = 0; s2 < secs - 1e-6; s2 += DT) { const st = Math.min(DT, secs - s2);
      if (k < pts.length - 1 && hyp(g.d - pts[k][0], g.w - pts[k][1]) < 0.8) k++;
      const past = k >= pts.length - 1 && (hyp(g.d - last[0], g.w - last[1]) < 1 || (g.d - last[0]) * (last[0] - prev[0]) + (g.w - last[1]) * (last[1] - prev[1]) > 0), q = past ? (on ? [g.d + on * (last[0] - prev[0]) / ll, g.w + on * (last[1] - prev[1]) / ll] : last) : pts[k], l = hyp(q[0] - g.d, q[1] - g.w); /* (GM-40b as he runs it: on and on the way the last leg goes, or sitting at its end) */
      if (l < 1e-3) { g.vd *= 0.5; g.vw *= 0.5; } else steer(g, (q[0] - g.d) / l, (q[1] - g.w) / l, Math.min(v, l / DT), mo, DT, Infinity, false, v);
      g.d += g.vd * st; g.w += g.vw * st; }
    return [Math.min(g.d, goal + 9.2), clamp(g.w, 1, WID - 1)];
  };
  const whereIn = (r, secs) => {
    const pts = r.pts && r.job === 'route' ? r.pts : null;
    if (!pts) return [Math.min(r.d + r.vd * secs, goal + 9.2), clamp(r.w + r.vw * secs, 0.5, WID - 0.5)];
    return runOn(r, { d: r.d, w: r.w, vd: r.vd, vw: r.vw }, Math.min(r.rt ?? 0, pts.length - 1), pts, secs);
  };
  // (GM-13b where a route should be at time tt: run from where he lined up in his own motion, off at the release, as if
  // nobody touched him)
  const schedAt = (r, tt) => (r.pts ? runOn(r, { d: r.home[0], w: r.home[1], vd: 0, vw: 0 }, 0, r.pts, Math.max(0, tt - 0.25)) : null);
  const throwTo = (r, hurry = 0, spot = null) => { // (spot: thrown to a place, not led to the man: the heave, GK-9)
    // GM-28f feet set or not: moving as he lets it go (drifting, rolling out, on the run: at moveAt yards a second or
    // more) the placement is the placeMove table, whose outcomes go less his way; how good or bad the throw then is
    // comes from its result and his numbers in it, as every throw's does
    const mvSpd = spdOf(QB), moving = mvSpd >= (T.moveAt ?? 1), placeKind = moving ? 'placeMove' : 'place';
    // GM-27 thrown to where he will be: along the rest of his route at his pace, on past its end on a vertical; the ball
    // as long in the air as the distance to there takes it
    const airTo = (q) => 0.3 + hyp(q[0] - QB.d, q[1] - QB.w) / (T.zip + T.zipArm * QB.p.arm) * (spot ? 1.25 : 1);
    let lead = spot ? spot.slice() : [r.d, r.w], air = airTo(lead); if (!spot) for (let k = 0; k < 2; k++) { lead = whereIn(r, air); air = airTo(lead); }
    // GM-13b on time: a route is thrown to where it should be when the ball gets there. A receiver behind his route (held
    // up at the line, knocked off it) is not where the ball is going: the passer reading him against it (his reading
    // against the receiver's running) sees it and throws to where he really will be, a beat later; missed, he throws it
    // on time, to the spot the route should have reached
    let lateBy = 0; if (!spot && r.pts && r.job === 'route' && !P.screen) { const sch = schedAt(r, t + air); if (sch) { lateBy = hyp(sch[0] - lead[0], sch[1] - lead[1]); if (lateBy > 1.5) { const rd = trial([QB], [r], 'read', 'passing', 'running'), reach2 = groundTo(r, sch, airTo(sch)) + reachOf(r) + body(r) + leap(r, sch); if (rd.res === 'win' || rd.res === 'rev' || hyp(sch[0] - r.d, sch[1] - r.w) > reach2) { air += 0.15; lead = whereIn(r, air); } else { lead = sch; air = airTo(sch); moves.push({ tt: t, kind: 'timing', of: r.i, by: QB.i, late: Math.round(lateBy * 10) / 10 }); } } } } /* (GM-13s on time only to a spot he can still get to in the ball's air; further behind than that, the passer sees where he is) */
    // GM-28 where it goes is a matchup, the passer's placement (his play: out in front, speed; at his body, power; to his
    // inside, agility; his outside, technique) against the cover who can get there (below). Off (read by the cover, or
    // hurried and lost to the rush), it is off his man by the ground the miss is worth in its air time: toward the
    // cover who read it, or, hurried, any way
    const rusher = hurry > 0 || D.some((x) => !x.eng && dist(x, QB) < reachOf(x) + body(QB)) ? D.filter((x) => dist(x, QB) < 4).sort((p, q) => dist(p, QB) - dist(q, QB))[0] : null, sh = rusher ? duel(rusher, QB, 'sack') : null;
    for (const x of D) if (t >= x.downTo && dist(x, QB) < reachOf(x, QB) + body(QB)) { pressOn(x); hitOn(x); } // (GS-9 a man on him as it goes: hit as he throws)
    // GM-13c a rusher there as the arm starts forward goes for the arm: won with a chop or a swipe (agility, technique)
    // before it comes through, the ball is out of his hand and loose; won with his weight through it (power) as it
    // comes, it comes out a duck (short, hanging, there for whoever is under it); with speed, a hurried throw
    if (rusher && sh && (sh.res === 'win' || sh.res === 'through') && dist(rusher, QB) < reachOf(rusher) + body(QB) && !holds(QB, rusher) && (sh.m === 'agi' || sh.m === 'tec')) { moves.push({ tt: t, kind: 'armhit', by: rusher.i, of: QB.i, m: sh.m, res: 'loose' }); moves.push({ tt: t, kind: 'sack', by: rusher.i, of: QB.i }); fumble(QB, rusher); return; }
    // (MX-4 the throw's engaged is the cover who can get to where it is going in its air time, or nobody: a ball nobody
    // can play is the passer's. Won: put where only his man gets it, thrown him open; escaped: a catchable ball, played
    // as it comes; countered: the cover read where it was going, and it is off his man toward the cover)
    // RD-3 a ball he doubted: put away from the nearest man to where it was going, by as much as his touch lets it be
    const awayB = !spot && r.awayBall; if (awayB) { r.awayBall = false; const x = D.filter((y) => !y.eng).sort((p2, q2) => hyp(p2.d - lead[0], p2.w - lead[1]) - hyp(q2.d - lead[0], q2.w - lead[1]))[0];
      if (x) { const dv = [lead[0] - x.d, lead[1] - x.w], l = hyp(dv[0], dv[1]) || 1, k = (T.awayBall ?? 1.5) * (1.2 - QB.in('passing').tec); lead = [lead[0] + (dv[0] / l) * k, clamp(lead[1] + (dv[1] / l) * k, 0, WID)]; air = airTo(lead); } }
    const cov = spot ? null : D.filter((x) => !x.eng && t >= x.downTo && hyp(x.d - lead[0], x.w - lead[1]) < reachOf(x) + groundTo(x, lead, air)).sort((p, q) => hyp(p.d - lead[0], p.w - lead[1]) - hyp(q.d - lead[0], q.w - lead[1]))[0];
    // (MX-4 a throw nobody can get to is still a matchup: the passer against the throw itself, harder the further it goes,
    // as a kick against its distance; lost to it, it is off his man by as much as the throw had on him. Thrown at a spot
    // (away, a throw-away) it is his own)
    const s0 = cov || spot ? step({ kind: placeKind, as: [QB], rs: cov ? [cov] : [] }) : situ(QB, placeKind, clamp(0.15 + hyp(lead[0] - QB.d, lead[1] - QB.w) / (T.throwHard ?? 60), 0.15, 0.9)), forced = hurry >= 2 /* (GM-13g turned round under duress: off, whatever the placement) */ || (sh && (sh.res === 'win' || sh.res === 'through') && !holds(QB, rusher)), /* (GM-32 a passer stronger in it than the man on him gets it away true) */ off = forced || s0.res === 'rev';
    // (MX-14 an escape is a catchable ball, played as it comes; GM-12k's way, a bit of it goes to the better man in the
    // move: the passer the better, it lands that much away from the cover; the cover the better, that much toward him)
    if (!off && cov && (s0.res === 'hold' || s0.res === 'nil') && s0.gap != null) { const dv = [lead[0] - cov.d, lead[1] - cov.w], l = hyp(dv[0], dv[1]) || 1, k = clamp((T.placeEdge ?? 4) * s0.gap, -1.5, 1.5);
      lead = [lead[0] + (dv[0] / l) * k, clamp(lead[1] + (dv[1] / l) * k, 0, WID)]; air = airTo(lead); }
    thr = { t: Math.round(t * 100) / 100, from: [QB.d, QB.w], to: lead.map((x) => Math.round(x * 10) / 10), air: Math.round(air * 100) / 100, tgt: r.i, read: QB.reads?.indexOf(r) ?? -1, need: Math.round(hyp(lead[0] - r.d, lead[1] - r.w) * 10) / 10, can: Math.round(groundTo(r, lead, air) * 10) / 10, on: !off, open: !off && !!cov && s0.res === 'win', res: null, by: -1, away: awayB || undefined, pl: s0.res, mv: Math.round(mvSpd * 10) / 10, moving, planted: !!QB.planted, cv: cov ? cov.i : (D.find((x) => x.mark === r || x.zoneOn === r)?.i ?? -1) }; /* (OS-2r the man on it at the throw: the one at the ball, else the one whose man or area it is) */
    if (forced) moves.push({ tt: t, kind: 'hurried', by: rusher?.i ?? -1, of: QB.i, m: sh?.m });
    if (forced && sh?.m === 'pow') { thr.duck = true; moves.push({ tt: t, kind: 'armhit', by: rusher.i, of: QB.i, m: 'pow', res: 'duck' }); lead = [QB.d + (lead[0] - QB.d) * 0.55, QB.w + (lead[1] - QB.w) * 0.55]; air *= 1.35; thr.air = Math.round(air * 100) / 100; thr.to = lead.map((x) => Math.round(x * 10) / 10); } // (a duck: short of him and hanging)
    else if (off) { thr.miss = true; const g = sh ? (forced ? sh.m : s0.m) : s0.m, by = forced ? (sh ? sh.by : 0.6) : s0.res === 'rev' && s0.gap != null ? clamp(0.15 - s0.gap, 0.05, 0.6) : s0.by, /* (MX-11 read by the cover, it is off by as much as the cover had on him: his number over the passer's, not the gap whoever won, so a great passer's miss is not the biggest) */ /* (GM-13g turned round under duress: off by the most a shoot's margin can be) */ yd = vmax(r) * air * by * (starIn(QB.p, ['acc', 'arm']) ? 1 - (T.starPlace ?? 0.25) : 1); /* (RD-4 a star arm's miss is a smaller one) */
      const v = hyp(lead[0] - r.d, lead[1] - r.w) > 0.5 ? [(lead[0] - r.d), (lead[1] - r.w)] : [1, 0], vl = hyp(v[0], v[1]), u = [v[0] / vl, v[1] / vl], inw = Math.sign(MID - lead[1]) || 1;
      const tc = !forced && cov ? [cov.d - lead[0], cov.w - lead[1]] : null, tl = tc ? hyp(tc[0], tc[1]) : 0;
      const dir = tl > 0.3 ? [tc[0] / tl, tc[1] / tl] : g === 'spd' ? u : g === 'pow' ? [-u[0], -u[1]] : g === 'agi' ? [0, inw] : [0, -inw]; /* (read: off toward the man who read it) */
      lead[0] += dir[0] * yd; lead[1] = clamp(lead[1] + dir[1] * yd, -1, WID + 1); thr.to = lead.map((x) => Math.round(x * 10) / 10); thr.offBy = g; }
    threw = true; QB.state = 't'; ball.flight = { t0: t, from: [QB.d, QB.w], to: lead, air, r }; r.adjust = lead; if (r.eng?.kind === 'route') release(r.eng); // (out of his route's tussle: the ball is his now)
    // GM-25 the cover reads the passer at a distance: his eyes, his shoulders, the ball coming out (a shoot of his passing
    // against the man's covering). Read, the man breaks as it leaves his hand, to where it is going; looked off, he is a
    // beat late; else he breaks when he sees it in the air (as quickly as he reacts)
    for (const x of D) if ((x.job === 'zone' || x.job === 'man' || x.job === 'spy') && !x.eng && hyp(x.d - lead[0], x.w - lead[1]) < lookOf(x) + 4) {
      // RD-6 the cover breaking on it: his read of the passer won on this route, he has its timing and goes as it leaves the
      // hand; fooled just now, a beat late; caught reading, half a beat late; else as he sees it in the air
      x.brk = x.readWon === r ? 0 : x.fooledT != null && t - x.fooledT < rec(x) * 3 ? react(x) + rec(x) : x.reading ? react(x) + rec(x) * 0.5 : react(x);
      if (!x.brk) moves.push({ tt: t, kind: 'jumped', by: x.i, of: QB.i, eyes: true }); }
    // a hand up at the line (GM-13): a rusher in front of him, still in his block, gets a finger on it
    const tipper = D.find((x) => x.eng?.kind === 'passrush' && ahead(QB, x) > 0 && ahead(QB, x) < 4 && Math.abs(x.w - QB.w) < 2.5);
    if (tipper && trial([tipper], [QB], 'tip', 'defending', 'passing').res === 'win') { thr.res = 'tip'; thr.by = tipper.i; thr.on = false; ball.flight = { t0: t, from: [QB.d, QB.w], to: [tipper.d + 1.5 * sign(), tipper.w + (tipper.w > QB.w ? 1.2 : -1.2)], air: 0.7, r: null, tip: tipper }; moves.push({ tt: t, kind: 'tip', by: tipper.i }); }
  };
  // GM-13h throwing it away is only for a passer through his reads (every one of them looked at and nothing there), and
  // never on the down that would end a drive his side has to keep going (third or fourth down behind, or in the hurry-up);
  // short of that, the throw he was going to get rid of is the next read
  const awayOk = (a) => a.readN >= (a.reads?.length ?? 2) && !ctx.need && !P.screen;
  const throwAway = () => { thr = { t: Math.round(t * 100) / 100, from: [QB.d, QB.w], to: [QB.d + 12, QB.w < MID ? -3 : WID + 3], air: 1, tgt: -1, res: 'away', on: false, by: -1 }; threw = true; ball.flight = { t0: t, from: [QB.d, QB.w], to: thr.to, air: 1, r: null }; };
  // ---- GK-10b before the snap: the shifts, the motion and the safety's creep run as pre-snap routes ----
  // Each man moving before the snap moves as he moves in the play, by his own numbers (his speed, getting up to it,
  // turning by his agility) and round his team-mates, never through them: a man going across the formation runs his
  // route round the back of the line (behind the tackles, then out to his spot). A shift is a jog to his new spot and
  // set; the motion is a jog that is still going at the snap; the man covering him goes with him when it is man. Each
  // path is kept on its move (x.path: [d, w, …] every tenth; x.cpath the cover's), and the move takes as long as his
  // legs take (x.dur). Nobody else moves; at the end everyone is back where the snap has him.
  if (!kick && ctx.pre?.length) {
    const keep = A.map((a) => [a.d, a.w, a.vd, a.vw]), moves = ctx.pre.filter((x) => x.kind === 'shift' || x.kind === 'motion' || x.kind === 'look').sort((x, y) => y.s - x.s);
    // (each man where he first lined up: before his first move)
    for (const x of moves.slice().reverse()) if (x.kind !== 'look') { const a = A[x.who]; a.w = x.from; if (x.shows && x.cov != null) { const c = A[x.cov]; c.w = clamp(c.home[1] + (x.from - x.to), 1, WID - 1); } }
    for (const a of A) { a.vd = 0; a.vw = 0; }
    const run1 = (a, pts, slow, motion, cov) => { // (to each point in turn, as fast as he goes at this pace; → the path, his and his cover's)
      const path = [], cp = [], off = cov ? cov.w - a.w : 0, mdir = Math.sign(pts[pts.length - 1][1] - a.w) || 1; let k = 0, n = 0;
      while (k < pts.length && n < 120) { const [pd, pw] = pts[k], last = k === pts.length - 1; go(a, pd, motion && last ? pw + mdir * 4 : pw, slow); a.d += a.vd * DT; a.w += a.vw * DT;
        if (cov) { go(cov, cov.d, a.w + off, slow * 1.05); cov.d += cov.vd * DT; cov.w += cov.vw * DT; }
        path.push(Math.round(a.d * 10) / 10, Math.round(a.w * 10) / 10); if (cov) cp.push(Math.round(cov.d * 10) / 10, Math.round(cov.w * 10) / 10); n++;
        const near = motion && last ? (pw - a.w) * mdir <= 0.2 : hyp(pd - a.d, pw - a.w) < (last ? 0.12 : 0.8); if (near && (!last || motion || spdOf(a) < 0.3)) k++; }
      if (!motion) { a.vd = 0; a.vw = 0; if (cov) { cov.vd = 0; cov.vw = 0; } } return { path, cp }; };
    for (const x of moves) {
      if (x.kind === 'look') { const fs = A[x.who]; const a1 = run1(fs, [[fs.home[0] - 3, fs.home[1]], [fs.home[0], fs.home[1]]], 0.35, false, null); x.path = a1.path; x.dur = Math.round(a1.path.length / 2) / 10; continue; }
      const a = A[x.who], d0 = a.home[0], cross = Math.sign(x.from - w0) !== Math.sign(x.to - w0) || Math.min(Math.abs(x.from - w0), Math.abs(x.to - w0)) < 5.5, back = Math.min(d0, -2.6);
      const pts = [...(cross && d0 > -2.6 ? [[back, w0 + Math.sign(x.from - w0 || 1) * 6], [back, w0 + Math.sign(x.to - w0 || 1) * 6]] : []), [x.kind === 'motion' ? Math.min(d0, back + 0.4) : d0, x.to]];
      const cov = x.shows && x.cov != null ? A[x.cov] : null, r1 = run1(a, pts, x.kind === 'motion' ? 0.85 : 0.5, x.kind === 'motion', cov);
      x.path = r1.path; if (cov) x.cpath = r1.cp; x.dur = Math.round(r1.path.length / 2) / 10; if (x.kind === 'motion') x.s = x.dur; /* (in motion: he goes as long before the snap as his run takes) */ else x.s = Math.max(x.s, x.dur + 1); // (a shift is set a full second before the snap)
    }
    A.forEach((a, n) => { [a.d, a.w, a.vd, a.vw] = keep[n]; });
    // (the man in motion is wherever his run has him at the snap, going as fast as he was: the running start)
    const mo = moves.find((x) => x.kind === 'motion'); if (mo?.path) { const a = A[mo.who], P2 = mo.path, n2 = P2.length; a.d = P2[n2 - 2]; a.w = P2[n2 - 1]; a.vd = n2 >= 4 ? (P2[n2 - 2] - P2[n2 - 4]) / DT : 0; a.vw = n2 >= 4 ? (P2[n2 - 1] - P2[n2 - 3]) / DT : 0; a.home = [a.d, a.w]; }
    if (ctx.lite) for (const x of moves) { delete x.path; delete x.cpath; } // (nobody to draw them for)
  }
  // ---- the loop ----
  if (kick) becomeCarrier(O[0]); // (caught: he has it)
  const deep0 = D.length ? Math.max(...D.map((x) => x.d)) : null; // (CI-1 where the deepest man played at the snap: a shot is a gain to there or past it)
  record();
  while (!over && t < END) {
    t = Math.round((t + DT) * 100) / 100;
    // the snap and the handoff
    if (KX) kickTick(); else if (!hand && !threw && !car) { ball.d = QB.d; ball.w = QB.w; ball.h = 1.1; }
    if (isRun && !hand && t >= BC.handAt) { hand = true; becomeCarrier(BC); if (P.counter) for (const x of [...lbs, ...sfs]) if (!blitzers.includes(x)) check(BC, x, 'fake', 'run'); } // (the counter's step the other way: who bites on it, GM-20)
    if (P?.fake && !faked && t >= 0.5) { faked = true; for (const x of [...lbs, ...sfs]) if (!blitzers.includes(x)) check(RB, x, 'fake', lbs.includes(x) ? 'run' : 'deep'); } // (play action: the backers and safeties read the fake handoff)
    if (isRun && hand && holeT == null && car === BC && BC.d >= 0) holeT = t; // (GS-8 through the line)
    // the matchups due a step (GM-2, GM-3)
    for (const mu of [...live]) {
      if (t < mu.at || !live.includes(mu)) continue;
      // (MX-25 a tackle is played by where it came from: from in front, from the side, from behind, or on a man still
      // stumbling from a trip; the second phase is the wrap)
      const tk2 = mu.kind !== 'tackle' ? mu.kind : mu.phase === 1 ? 'wrapped' : (mu.rs[0]?.tripTo ?? -1) > t ? 'tackleTripped' : (mu.from ??= tackleFrom(mu.as[0], mu.rs[0]));
      const s = step(tk2 !== mu.kind ? { ...mu, kind: tk2 } : mu); mu.tk2 = tk2; /* (MX-8 the second phase of a tackle is its own: wrapped up, he can fight it but not counter-punch out of it) */ mu.last = s.res; mu.lastAt = t; mu.at = t + KINDS[mu.kind].secs * (1.5 - (mu.as[0].ef[s.m] + mu.rs[0].ef[s.m]) / 2) / 0.85; // (GM-31 the next as soon as the two motions are through: the kind's motions as a middling man makes them, quicker for men good in the move, slower for men poor in it)
      settle(mu, s); if (BLOCK_KINDS.has(mu.kind)) pendDone(mu); /* (GM-49d the men waiting on this block: now the double, or the block passed off) */
      // GM-45c what the beat decided is played out before the next: the ground it gave or took is walked, run or driven
      // by the men in it, each at his own pace in a contact on his own acceleration, and the next beat comes no sooner
      // than the last of them gets where it put him (the beat's own time never shortened; anything from outside it, a
      // man joining, the whistle, can still cut in)
      if (live.includes(mu) && mu.c) { let w = 0; for (const x of [...mu.as, ...mu.rs]) { if (t < x.downTo) continue; const p2 = spotIn(mu, x), l = hyp(p2[0] - x.d, p2[1] - x.w); if (l > 0.05) w = Math.max(w, secsFor(x, l, vmax(x) * 0.7)); } mu.at = Math.max(mu.at, t + w); }
    }
    // everyone's job
    // GM-49b a defender on a block that is not in his way to the ball (the ball gone the other way, the man behind him):
    // he is off it, the way he wants to go; a blocker cannot hold him there
    /* (GM-49b no longer judged every tenth on where the men stand: a block runs to its roll, and after an escape his blocker's place in the block says whether he is still in the way, in settle) */
    for (const a of A) if (!over) job(a);
    stepMove();
    // the ball
    if (ball.flight) {
      const f = ball.flight, u = (t - f.t0) / f.air;
      // GM-25 the ball goes where it was thrown: it does not follow him; he goes to it (a receiver who has to slow up or
      // come back for it lets the cover get there)
      ball.d = f.from[0] + (f.to[0] - f.from[0]) * Math.min(1, u); ball.w = f.from[1] + (f.to[1] - f.from[1]) * Math.min(1, u); { const v = Math.min(1, u); ball.h = 1.9 + (1.3 - 1.9) * v + 4 * (T.gravity * f.air * f.air / 8) * v * (1 - v); } // (GM-27 a real arc: as high as its time in the air makes it, gravity's)
      for (const x of D) if (x.atSpot == null && !x.eng && hyp(x.d - f.to[0], x.w - f.to[1]) < reachOf(x) + leap(x, f.to)) x.atSpot = t; /* (GM-49d when each defender got under where it is coming down) */
      if (u >= 1) { ball.flight = null; if (thr.on) thr.to = f.to.map((x) => Math.round(x * 10) / 10); arrive(f); }
    } else if (car) { ball.d = car.d; ball.w = car.w; ball.h = 1; } else if (ballLoose) { ball.d = ballLoose.d; ball.w = ballLoose.w; ball.h = Math.max(0.15, ballLoose.h ?? 0); }
    // more of them getting to the passer while one has him: in on him together (GM-13, one matchup)
    if (rushOn && live.includes(rushOn)) for (const x of D) if (!x.eng && t >= x.downTo && t >= x.beatTo && (x.job === 'rush' || x.job === 'free') && dist(x, QB) < reachOf(x, QB) + body(QB)) join(rushOn, x);
    // GM-46d a dive meets the runner the moment his hands reach him in the air (the runner within his layout of him);
    // in the air he is a body like any other (run into, he is in that):
    // a tackle at the legs, in on him if someone already has him; down on the grass with the runner not reached, a miss
    for (const x of A) if (x.fly) { if (x.eng && x.eng.kind !== 'tackle') release(x.eng); /* (in the air he is no man to block: run into, the bump is the bodies' (GM-30), the wrestle waits till he is on his feet) */ if (x.eng) { x.fly = 0; continue; } /* (run into in the air, by a blocker or anyone: the dive is over, he is in that) */ const on = car && !over && car.side !== x.side && dist(x, car) <= layoutOf(x) + body(car);
      if (on && car.eng?.kind === 'tackle' && car.eng.as.length < 3) { x.fly = 0; join(car.eng, x); } else if (on && !car.eng) { x.fly = 0; const r = car, from = tackleFrom(x, r); r.d += sign() * fallFwd(r); r.state = 'd'; r.downTo = t + 3; x.state = 'd'; x.downTo = t + 2; tk = x; moves.push({ tt: t, kind: 'tackle', by: x.i, of: r.i, m: 'spd', low: true, dive: true, v: Math.round(spdOf(r) * 10) / 10, from, n: 1, all: [x.i] }); endPlay('tackle', x); } /* (GM-48a a dive he only made sure of: his hands on him in the air is the tackle, no matchup in it; the runner falls forward as his speed carries him) */
      else if (t >= x.fly) { x.fly = 0; x.state = 'd'; x.downTo = t + 1.1; x.vd = 0; x.vw = 0; if (car) moves.push({ tt: t, kind: car.eng ? 'divelate' : 'divemiss', by: x.i, of: car.i }); } /* (the runner held by another when he came down: a dive too late, not a man got away from) */ } /* (GM-31e a dive that misses leaves him on the grass) */
    // the carrier's ends: out of bounds, in the end zone (either), the tackle comes in settle()
    if (car && !over) {
      // the quarterback running (GM-13): past the line, a tackler coming, he slides; the ball is down where he started it
      if (!kick && car === QB && poss === 0 && car.d > (QB.ownRun ? Math.max(0.5, ctx.togo ?? 10) : 0.5) && !car.eng /* (GK-38 on his own designed run he runs for the yards he needs, a runner till he has them) */ && D.some((x) => !x.eng && t >= x.downTo && dist(x, car) < reachOf(x, car) + body(car) + spdOf(x) * react(car) && ahead(car, x) > -1)) { /* (he goes down as the man about to hit him gets there: within his reaction) */ car.state = 'd'; car.downTo = t + 1.5; moves.push({ tt: t, kind: 'slide', of: car.i }); endPlay('slide'); }
      else if (car.w < 0 || car.w > WID) endPlay('oob');
      else if (poss === 0 && car.d >= goal) { td = 0; endPlay('td'); } else if (poss === 1 && car.d <= back) { td = 1; endPlay('td'); }
      else for (const x of A) if (x.side !== poss && !x.eng && t >= x.downTo && t >= x.beatTo && x.job !== 'block') {
        const l = swept(x, car);
        if (car.eng) { if (car.eng.kind === 'tackle' && l < reachOf(x, car) + body(car) && car.eng.as.length < 3) join(car.eng, x); continue; } // (a second and a third man in on him: a gang tackle, GM-10)
        // GM-45e/GM-46c when he goes for him, by the angle: a runner running at him (coming on more than across him) he
        // commits to as the two close inside the runner's time to react, and tackles at their arms: no dive (a man
        // diving at a runner coming at him is a man juked); that is where the runner has his one chance to make him
        // miss. A runner shearing across him (going across more than at him) or away from him he dives at whenever the
        // dive lands where the runner will be (GM-45d): from the side, the biggest reach a dive has; from behind, little
        // past his arms
        const lx = dist(x, car) || 1, tw = (car.vd * (x.d - car.d) + car.vw * (x.w - car.w)) / lx, acr = Math.abs(-car.vd * (x.w - car.w) + car.vw * (x.d - car.d)) / lx, comes = tw > acr, arms = meetAt(x, car), hit = tw <= 0 && closing(x, car) > 0 ? contactOf(x, car) : null, dv = hit && (tw < 0 || hit[0] <= react(car)) && !catches(x, car, airOf(x)) ? Math.max(arms, l + 0.01) : arms, /* (GM-48a he leaves his feet only when he is sure of him: from the side (square to the runner's way or behind it, never in front of him, where a runner cuts away from a man in the air) and his hands are on him before the runner can react, or from behind, where he does not see it coming; and only when it gets him sooner than his feet would) */ /* (GM-46c the dive only when it gets him sooner than his feet: running, by his angle, he would not get his arms on him in the time the flight takes) */ chase = !comes && dv > arms, met = comes ? arms : dv, sees = comes ? Math.min(dv, Math.max(arms, (closing(x, car) + closing(car, x)) * react(car))) : met;
        // GM-46g the approach (past the line, in the open: behind it he reads the line, GM-9b): a free man coming at him in front, at the range where the runner has to start dealing with
        // him (as far as the two close in his reaction and his recovery), read once (one roll, as every read): the
        // runner's carrying against the defender's tackling, each picking his move. Won: he takes his angle now, to the
        // spot beside him out of his reach, a gentle line at his speed. An escape (nobody's: neither won it): he takes the
        // angle late, by as much of his reaction as the defender's number in the trait he answered with keeps him
        // (against the runner's own in it, as every escape's give is worked, GM-12j), a sharper cut his plant pays for.
        // Turned round: the defender has him squared: no angle, he comes on (a runner gives up no ground), and his go at
        // making the man miss when they meet is gone. Every cost is his own motion's
        if (comes && car.past && l >= sees && !car.cutTo && l < (closing(x, car) + closing(car, x)) * (react(car) + rec(car)) && !(x.appr ??= new Set()).has(car)) { x.appr.add(car);
          const s4 = step({ kind: 'slip', as: [car], rs: [x] }), sd = car.w >= x.w ? 1 : -1, spot = { d: x.d + sign() * (body(x) + body(car)), w: clamp(x.w + sd * (reachOf(x, car) + body(x) + body(car)), 0.5, WID - 0.5) };
          moves.push({ tt: t, kind: 'approach', by: x.i, of: car.i, res: s4.res });
          if (s4.res === 'win') car.cutTo = { ...spot, of: x, t: t + 1.5 }; else if (s4.res === 'rev') (x.dodged ??= new Set()).add(car); else { const m2 = s4.c ?? s4.m, hold2 = m2 === 'pow' ? T.powHold : m2 === 'spd' ? T.spdHold : T.agiHold, late = clamp(x.in('tackling')[m2] * (1 - hold2 * car.in('carrying')[m2]), 0, 1); car.cutTo = { ...spot, of: x, t: t + 1.5, from: t + react(car) * late }; } }
        if (l < sees && !x.dodged?.has(car) && (x.dodged ??= new Set()).add(car) && dodges(car, x, true)) { x.beatTo = t + rec(x); { const sd = car.w >= x.w ? 1 : -1; car.cutTo = { d: x.d + sign() * (body(x) + body(car)), w: clamp(x.w + sd * (reachOf(x, car) + body(x) + body(car)), 0.5, WID - 0.5), of: x, t: t + 1.5 }; } moves.push({ tt: t, kind: 'cut', by: x.i, of: car.i, m: 'agi', miss: true }); continue; } /* (GM-46f the cut is his feet: planted and away to the spot beside him out of his reach, at what the plant (agility) leaves of his speed and his power gets back; not a step taken for free) */
        if (l < met && chase && l > arms) { /* (GM-46d the dive is a flight: off toward where the runner will be, at his takeoff speed, for as long as his hips take to come down; it lands or misses then) */
          const air = airOf(x), [, fd, fw] = hit; /* (GM-46e aimed at the soonest point of the flight where his hands meet the runner as he is going) */
          const L = hyp(fd - x.d, fw - x.w) || 1, v = takeoffOf(x, Math.max(0, (x.vd * (fd - x.d) + x.vw * (fw - x.w)) / L));
          x.vd = ((fd - x.d) / L) * v; x.vw = ((fw - x.w) / L) * v; x.fly = t + air; x.beatTo = x.fly; x.state = 'k'; moves.push({ tt: t, kind: 'lunge', by: x.i, of: car.i, l: Math.round((l - arms) * 10) / 10, air: Math.round(air * 100) / 100 }); continue; }
        if (l < met) { tackleOn(x, l > body(x) + body(car) + 0.5 && !intends(car, x)); break; } // (from the edge of his reach: a dive at the legs) // (a cut he cannot turn with: missed in space, GM-1)
      }
    }
    if (ballLoose && !over) { roll(ballLoose); if (KX) kloose(); else loose(); }
    if (!over) bodies();
    if (car?.eng?.kind === 'tackle' && !over) { const mu = car.eng, f2 = poss === 0 ? car.d : -car.d; fp = fp == null ? car.d : poss === 0 ? Math.max(fp, car.d) : Math.min(fp, car.d); // (GM-30 his forward progress in the tackle)
      if (mu.fpBest == null || f2 > mu.fpBest + 0.25) { mu.fpBest = f2; mu.fpT = t; } else if (t - mu.fpT > T.whistle) { // (the pile stopped going forward: the whistle, down where he got to)
        release(mu); car.state = 'd'; car.downTo = t + 3; for (const x of mu.as) { x.state = 'd'; x.downTo = t + 2; } tk = mu.a; moves.push({ tt: t, kind: 'tackle', by: mu.a.i, of: car.i, m: 'tec', n: mu.as.length, all: mu.as.map((x) => x.i), whistle: true }); endPlay('tackle', mu.a); } }
    else if (car && !car.eng) fp = null;
    if (ctx.debug) ctx.debug(t, A, car);
    record();
  }
  if (!over) endPlay(car ? 'tackle' : 'inc');
  // the result, in the offence's yards (GM-18's tracks in the play's own)
  const at = car ? [fp != null && (res === 'tackle' || res === 'oob') ? (poss === 0 ? Math.max(fp, car.d) : Math.min(fp, car.d)) : car.d, car.w] : ballLoose ? [ballLoose.d, ballLoose.w] : thr ? [0, w0] : [QB.d, QB.w];
  const kind = kick ? 'return' : isRun ? 'run' : res === 'sack' ? 'sack' : QB === car && !threw ? 'scramble' : 'pass';
  const fumbled = moves.some((x) => x.kind === 'fumble'), last = car || QB;
  // GS-12 a missed tackle: a man who had his go at the carrier, who got away from him and was brought down by another
  // further on (yards gained after the miss)
  const mt = res === 'tackle' && tk ? [...(moves.filter((m) => m.at != null && m.of === last.i && m.by !== tk.i && A[m.by]?.side !== last.side && (at[0] - m.at) * sign() > 0).map((m) => m.by))] : []; /* (every miss counts: a man who missed him twice missed him twice) */
  const r2k = (x) => Math.round(x * 100) / 100;
  return { kx: KS ? { ...KS, kicker: KS.kicker.i, snapTo: KS.snapTo?.i, fl: undefined, at0: undefined, car: car ? car.i : -1 } : undefined, end: KS ? A.map((a) => [r2k(a.d), r2k(a.w), r2k(a.vd), r2k(a.vw)]) : undefined, work: A.map((a) => [Math.round((a.hard || 0) * 10) / 10, a.tug || 0]), rn: isRun ? undefined : Object.fromEntries(A.filter((a) => a.rname && a.side === 0).map((a) => [a.i, a.rname])), mt, kind, deep: deep0 != null ? Math.round(deep0 * 10) / 10 : null, res: fumbled && res !== 'td' ? 'fum' : res, lost: fumbled && poss === 1 && thr?.res !== 'int', d: at[0], w: clamp(at[1], 0, WID), tt: Math.round(t * 100) / 100, car: last.i, carSide: last.side, tk: tk ? tk.i : -1, thr, moves, pens, poss, td, pres: [...pres], qbh: [...qbHits], pocket: Math.round((presT ?? thr?.t ?? t) * 100) / 100, pa: [...pres].map((i) => A.find((x) => x.i === i)?.beatBy ?? -1), sa: tk ? tk.beatBy ?? -1 : -1, bk: A.map((x) => x.bk || 0), ctD: last.ctD ?? null, ctBy: last.ctBy ?? -1, ctT: last.ctT ?? null, bt: moves.filter((m) => m.miss && m.of === last.i).length, caught: thr?.res === 'catch', holeT, picked: thr?.res === 'int' ? thr.by : -1, tracks, states, links, ball: ballT, play, aims, ...(jobsT ? { jobs: jobsT, ringT, react: A.map((a) => r2(react(a))) } : {}), ...(GHOST.size ? { ghosts: [...GHOST] } : {}), reads: reads && reads.map((x) => x.join('')), rings: tracks && A.map((a) => [body(a), body(a) + extOf(a, 0), 5 + 15 * a.in('reading').tec, moOf(a).vmax, moOf(a).turn, (extOf(a, VTOP) - extOf(a, 0)) / VTOP, airOf(a), layoutOf(a)].map((v) => Math.round(v * 100) / 100)) };

  // ---------- the kicks (docs/GRIDIRON-KICKS-PROPOSAL.md, KP-1 … KP-16) ----------
  // A kick is a snap. ctx.kicking: { kind: 'punt' | 'fg' | 'ko' | 'onside' | 'free', depth (a punt's), dist (a field
  // goal's, from the line plus the hold and the end zone), call (the kicking unit's call, GK-35), rcall (the return's or
  // the block's), iced }. The kicking side is the offence (O), the other side the defence (D), d from the line (or the
  // tee) toward the receiving side's goal (goal). O's places: a punt's punter 0, protector 1, gunners 2 and 3, wings 4
  // and 5, the line 6 … 10 (the snapper 8); a field goal's holder 0, kicker 1, wings 2 and 3, ends 4 and 5, the line;
  // a kickoff's kicker 0 and the ten. D's: the returner 0 (a punt's jammers 1 and 2, its box 3 … 8, its second wave 9
  // and 10; a kickoff's second returner 1). The play ends when the receiving side has the ball (the return is the same
  // engine carried on from where everyone is: kick.start), or the kick is over (good, wide, down, a touchback, out).
  function kickSetup() {
    const K0 = KX.kind, c = KX.call || {}, rc = KX.rcall || {}, at = (a, d, w) => { a.d = d; a.w = clamp(w, 1, WID - 1); a.home = [a.d, a.w]; a.vd = 0; a.vw = 0; };
    for (const a of A) Object.assign(a, { job: 'hold', mark: null, zone: null, target: null, route: null, pts: null, rname: null, check: false, tech: null, press: false, setTo: 0 });
    QB.reads = []; rushers = []; blitzers = [];
    const ks = { kind: K0, kicker: K0 === 'fg' ? O[1] : O[0], snapped: false, took: false, kicked: false, free: false, land: null, hang: 0 };
    const boundary = w0 < MID ? -1 : 1; // (the near sideline)
    if (K0 === 'punt') {
      // KP-2 the spread punt: the snapper, two guards and two tackles tight, a wing behind each tackle's outside foot, the
      // personal protector five back, the punter as deep as the end line lets him, the gunners split on the numbers
      const dp = KX.depth ?? 14, gL = clamp(Math.min(w0 - 9, 12.5), 3, WID - 3), gR = clamp(Math.max(w0 + 9, WID - 12.5), 3, WID - 3);
      at(O[0], -dp, w0); at(O[8], -0.4, w0); at(O[7], -0.9, w0 - 1.0); at(O[9], -0.9, w0 + 1.0); at(O[6], -0.9, w0 - 2.0); at(O[10], -0.9, w0 + 2.0);
      at(O[4], -1.8, w0 - 2.9); at(O[5], -1.8, w0 + 2.9); at(O[1], -5, w0 + 0.5); at(O[2], -0.9, gL);
      if (c.max) at(O[3], -1.8, w0 + 3.8); else at(O[3], -0.9, gR); // (GK-35 max protect backed up: the edge doubled, one gunner)
      O[0].job = 'punter'; for (const a of [O[1], O[4], O[5], ...line, ...(c.max ? [O[3]] : [])]) a.job = 'pro';
      for (const g of c.max ? [O[2]] : [O[2], O[3]]) { g.job = 'gun'; g.lane = Math.sign(g.home[1] - w0) * 2.5; } // (the gunners straight for the returner, each on his own side of him)
      // the return: the returner deep at the spot the punter's leg reaches; a jammer on each gunner, pressed; six in the box
      // over the gaps (KP-3: nobody over the snapper); two behind them
      at(D[0], clamp(Math.min(KX.retDepth ?? 44, goal - 10), 8, 60), w0);
      const gs = c.max ? [O[2]] : [O[2], O[3]];
      gs.forEach((g, j) => { const J = D[1 + j], ins = Math.sign(w0 - g.w) || 1; at(J, 1.4, g.w + ins * 0.6); J.job = 'jam'; J.mark = g; });
      const box = c.max ? [D[2], ...D.slice(3, 9)] : D.slice(3, 9), gaps = c.max ? [-5.2, -4.0, -2.6, -1.3, 1.3, 2.6, 4.0] : [-4.2, -2.6, -1.3, 1.3, 2.6, 4.2];
      box.forEach((x, j) => { at(x, 1.0, w0 + gaps[j]); x.job = rc.safe ? 'hold' : 'rush'; x.holdUp = !rc.block && j > 0 && j < box.length - 1; }); // (the return: the two off the edges rush, the four inside hold their men up and peel back)
      // the second wave: on a return each gunner is double-teamed (the vise: a second jammer outside him); the all-out
      // block sends a third man off the edge instead (GK-35)
      if (rc.block) { at(D[9], 1.0, w0 - 5.6); D[9].job = 'rush'; at(D[10], 6.5, w0 + 3); D[10].job = 'wall'; }
      else gs.forEach((g, j) => { const J = D[9 + j], out = Math.sign(g.w - w0) || 1; at(J, 1.6, g.w + out * 0.8); J.job = 'jam'; J.mark = g; });
      if (gs.length < 2 && !rc.block) { at(D[10], 6.5, w0 + 3); D[10].job = 'wall'; }
      D[0].job = 'ret';
      ks.snapTo = O[0];
    } else if (K0 === 'fg') {
      // KP-2 the field goal: a tight line with an end and a wing on each side, the holder seven back, the kicker a step and
      // a half behind him and to the side of his kicking foot
      at(O[8], -0.5, w0); at(O[7], -0.8, w0 - 1.0); at(O[9], -0.8, w0 + 1.0); at(O[6], -0.8, w0 - 2.0); at(O[10], -0.8, w0 + 2.0);
      at(O[4], -0.8, w0 - 3.0); at(O[5], -0.8, w0 + 3.0); at(O[2], -1.6, w0 - 3.9); at(O[3], -1.6, w0 + 3.9); at(O[0], -7, w0); at(O[1], -9.2, w0 - 1.6);
      O[0].job = 'holder'; O[1].job = 'kicker'; for (const a of [O[2], O[3], O[4], O[5], ...line]) a.job = 'pro';
      // the block: nine on the line (none over the snapper), two back against a fake; the edge call puts the fastest man
      // on the kicker's side
      const spots = [-5.4, -4.1, -2.9, -1.85, -0.95, 0.95, 1.85, 2.9, 4.1], dl9 = D.slice(0, 9);
      if (rc.block === 'edge') { const f = D.slice(4, 9).sort((x, y) => y.in('defending').spd - x.in('defending').spd)[0], k = D.indexOf(f); [D[0], D[k]] = [D[k], D[0]]; }
      D.slice(0, 9).forEach((x, j) => { at(x, 1.0, w0 + spots[j]); x.job = rc.safe ? 'hold' : 'rush'; }); void dl9;
      at(D[9], 7, w0 - 6); at(D[10], 7, w0 + 6); D[9].job = 'hold'; D[10].job = 'hold';
      ks.snapTo = O[0];
    } else if (K0 === 'ko') {
      // GR-2 the kickoff: the kicker from his own 35 (the tee), his ten on the receiving side's 40; five of the receiving
      // side on its 35 and four more in the setup zone, its returners in the landing zone. Nobody moves till it is down
      at(O[0], -6.5, w0 - 1.6); for (let j = 1; j < 11; j++) at(O[j], goal - 40, 2.5 + (j - 1) * 5.4);
      at(D[0], goal - 3, MID); at(D[1], goal - 12, MID + (MID > w0 ? -8 : 8));
      for (let j = 2; j < 6; j++) at(D[j], goal - 30, 10 + (j - 2) * 11); for (let j = 6; j < 11; j++) at(D[j], goal - 35, 6 + (j - 6) * 10.3);
      O[0].job = 'kicker'; D[0].job = 'ret'; D[1].job = 'ret2';
    } else if (K0 === 'onside') {
      // GR-2a the onside kick: both lines as for an onside, the kicking side's ten on its line, the hands team ten to
      // fifteen yards off, everybody going once it is kicked
      at(O[0], -4, w0 - 1); for (let j = 1; j < 11; j++) at(O[j], -1, clamp(w0 + (j - 5.5) * 4.2, 2, WID - 2));
      for (let j = 0; j < 11; j++) at(D[j], j < 7 ? 11 : 16, clamp(w0 + (j < 7 ? (j - 3) * 5.5 : (j - 8.5) * 9), 2, WID - 2));
      O[0].job = 'kicker'; for (const x of [...O.slice(1), ...D]) x.job = 'hold';
    } else { // 'free' GR-2b after a safety: a punt from the 20, the kicking side on its line, the return ten yards off and back
      at(O[0], -9, w0); for (let j = 1; j < 11; j++) at(O[j], -0.5, 2.5 + (j - 1) * 5.4);
      at(D[0], Math.min(goal - 3, 45), MID); at(D[1], 38, MID - 9);
      for (let j = 2; j < 11; j++) at(D[j], j < 7 ? 11 : 24, j < 7 ? 6 + (j - 2) * 10 : 10 + (j - 7) * 11);
      O[0].job = 'kicker'; D[0].job = 'ret'; D[1].job = 'ret2';
    }
    for (const x of D) if (x.job === 'wall' || x.job === 'hold') x.wallK = D.filter((y) => y.job === 'wall' || y.job === 'hold' || y.job === 'rush').indexOf(x);
    for (const x of D) if (x.job === 'rush') x.wallK = D.filter((y) => y.job === 'wall' || y.job === 'hold' || y.job === 'rush').indexOf(x);
    if (KX.iced) ks.kicker.nm *= 0.93; // (iced: his numbers as he comes into it)
    // (KP-5 the protection's men: each the rusher over his zone, inside out; whoever comes free is the protector's)
    const pro = O.filter((a) => a.job === 'pro').sort((x, y) => Math.abs(x.home[1] - w0) - Math.abs(y.home[1] - w0)), rsh = D.filter((x) => x.job === 'rush'), took = new Set();
    for (const a of pro) { if (a === O[1] && K0 === 'punt') continue; const r = rsh.filter((x) => !took.has(x)).sort((x, y) => Math.abs(x.home[1] - a.home[1]) - Math.abs(y.home[1] - a.home[1]))[0]; if (r && Math.abs(r.home[1] - a.home[1]) < 2.6) { a.target = r; took.add(r); } }
    rushers = rsh;
    return ks;
  }
  // a prop's matchup with any skill (MX-30): the man's skill sk against the thing, v its number in all four
  function vsProp(a, kind, sk, v) { return resolve(rng, T, kind, [a], [PROP], sk, 'kicking', (x, s2, m) => (x === PROP ? v : num(x, s2, m))); }
  function kickSpd2(a) { return a.in('kicking').spd; }
  function kickPow2(a) { return a.in('kicking').pow; }
  // where a ball in the air will be when it comes down to h (on its way down), and when: → [d, w, secs]
  function downAt(b, h = 1.3) { const g = T.gravity, disc = b.vh * b.vh + 2 * g * Math.max(0, b.h - h), s2 = (b.vh + Math.sqrt(Math.max(0, disc))) / g; return [b.d + b.vd * s2, b.w + b.vw * s2, s2]; }
  function kickTick() {
    const k = KS;
    if (!k.snapped) { k.snapped = true;
      if (k.snapTo) { // KP-4 the long snap: the snapper's passing against the snap (its distance), and the take the punter's or the holder's hands against the ball as it comes
        const C = O[8], R = k.snapTo, L = hyp(R.d - C.d, R.w - C.w), s = vsProp(C, 'snap', 'passing', clamp(0.1 + L / 45, 0.15, 0.7)), pc = C.in('passing');
        const off = s.res === 'win' ? [0, 0.15] : s.res === 'nil' ? [0.05, 0.3] : s.res === 'hold' ? [0.12, 0.5] : ({ pow: [0.35, 0.8], agi: [0.25, 0.75], spd: [0.3, 0.85], tec: [0.1, 0.6] })[s.c ?? 'tec'];
        k.snap = { t0: 0, air: L / (14 + 9 * pc.spd) + off[0], hard: off[1], res: s.res, c: s.c, from: [C.d, C.w], to: [R.d, R.w + (s.res === 'rev' && s.c === 'agi' ? 1.1 : 0)], hi: s.res === 'rev' && s.c === 'pow' ? 2.6 : s.res === 'rev' && s.c === 'spd' ? 0.25 : 1.1 };
        moves.push({ tt: 0, kind: 'longsnap', by: C.i, res: s.res, m: s.m, c: s.c });
      } else { k.took = true; k.takeT = 0; k.kickT0 = KX.kind === 'free' ? 1.25 : 99; }
    }
    if (k.snap && !k.took) { const f = k.snap, u = clamp((t - f.t0) / f.air, 0, 1); ball.d = f.from[0] + (f.to[0] - f.from[0]) * u; ball.w = f.from[1] + (f.to[1] - f.from[1]) * u; ball.h = 0.4 + (f.hi - 0.4) * u + 1.2 * u * (1 - u);
      if (u >= 1) { const R = k.snapTo, s = situ(R, 'hands', f.hard), bob = s.res === 'rev' ? 0.55 : 0; k.took = true; k.bad = f.res === 'rev' || bob > 0; k.takeT = t + bob; if (bob) moves.push({ tt: t, kind: 'bobble', of: R.i });
        // KP-4 the operation by his own motion: a punter's get-off (two steps and the drop, quicker the better his kicking's agility and technique; on the run for the rugby punt), the holder's place and the kicker's swing
        const kp = k.kicker.in('kicking'); k.kickT0 = KX.kind === 'punt' ? k.takeT + (1.05 + 0.5 * (1 - (0.5 * kp.agi + 0.5 * kp.tec))) * (KX.call?.max ? 0.9 : 1) + (KX.call?.rugby ? 0.35 : 0) : k.takeT + 0.6 + 0.35 * (1 - kp.agi); } }
    else if (k.took && !k.kicked && !k.blocked) {
      const h = KX.kind === 'fg' ? O[0] : k.kicker; if (KX.kind === 'ko' || KX.kind === 'onside') { ball.d = 0; ball.w = w0; ball.h = 0.2; } else { ball.d = h.d + (KX.kind === 'fg' ? 0.3 : 0.5); ball.w = h.w; ball.h = KX.kind === 'fg' ? 0.25 : 1.0; }
      // (a man coming free at the punter as he gets it off: he kicks it now, a hurried kick)
      if (KX.kind === 'punt' && t > k.takeT + 0.7 + 0.25 * (1 - k.kicker.in('kicking').agi) && t < k.kickT0 && D.some((x) => !x.eng && t >= x.downTo && dist(x, k.kicker) < 2.6 && closing(x, k.kicker) > 2)) { k.hurry = 1; k.kickT0 = t; }
      if (KX.kind !== 'ko' && KX.kind !== 'onside' && t >= k.kickT0 - 1e-9) doKick();
    }
  }
  // KP-7 the kick goes where the kicker's matchup sends it: his kicking against the kick (MX-30: its distance, the snap
  // and the hold he got, a man in his face) sets its direction, height and length (MX-11), and the ball then flies as
  // any ball does. → the ball's launch { d, w, h, vd, vw, vh, spin, q, lean, land, hang }
  function kickFlight(K) {
    const g = T.gravity, kp = K.in('kicking'), c = KX.call || {}, k = KS, bad = (k.bad ? 1 : 0) + (k.hurry ? 1 : 0), launch = (d0, w0b, h0, d1, w1, hang) => ({ d: d0, w: w0b, h: h0, vd: (d1 - d0) / hang, vw: (w1 - w0b) / hang, vh: (g * hang * hang / 2 - h0) / hang, land: [d1, w1], hang });
    if (KX.kind === 'fg') {
      // a field goal: his leg's range (to the ground, at a kicker's 33 degrees) and his matchup's line, from the hold to the posts
      const s = situ(K, 'fieldGoal', clamp((KX.dist - 18) / 45 + bad * 0.1, 0.05, 0.98)), xP = goal + 10 - O[0].d, M = (T.fgRange + kickSpd2(K) * 8 + 6) * 1.1, R0 = M * (s.res === 'rev' && s.c === 'pow' ? 0.85 : s.res === 'hold' ? 0.97 : 1);
      const th = (s.res === 'win' && s.m === 'spd' ? 30 : s.res === 'hold' ? 28 : 33) * Math.PI / 180, /* (held: he got under it, low) */ v = Math.sqrt(R0 * g / Math.sin(2 * th)), sgn = s.m === 'agi' || s.m === 'tec' ? -1 : 1;
      const err = (s.res === 'win' ? 0.5 + 1.4 * (1 - kp.tec) : s.res === 'nil' ? 1.4 + 4 * s.by : s.res === 'hold' ? 2.0 + 5 * s.by : s.c === 'agi' ? -6 : s.c === 'spd' ? 6 : s.c === 'tec' ? sgn * (Math.atan(3.15 / xP) * 180 / Math.PI + 0.2) : 1.5) * (s.res === 'rev' ? 1 : sgn) * Math.PI / 180;
      const phi = Math.atan2(MID - O[0].w, xP) + err, vh = v * Math.cos(th);
      moves.push({ tt: t, kind: 'fgkick', by: K.i, res: s.res, m: s.m, c: s.c });
      return { d: O[0].d + 0.2, w: O[0].w, h: 0.25, vd: vh * Math.cos(phi), vw: vh * Math.sin(phi), vh: v * Math.sin(th), spin: 'tumble', q: 0.4, lean: sgn, hang: 0, s };
    }
    const s = situ(K, 'kick', clamp(0.4 + bad * 0.15, 0.1, 0.95)), lat = s.res === 'rev' ? (s.c === 'agi' ? 12 : s.c === 'tec' ? 6 : 0) : 0, sd = s.m === 'agi' || s.m === 'tec' ? -1 : 1;
    moves.push({ tt: t, kind: 'kickmatch', by: K.i, res: s.res, m: s.m, c: s.c });
    if (KX.kind === 'punt' || KX.kind === 'free') {
      // GK-36 aimed by its call: the coffin corner out at the 6, the pooch dropped at the 8, the everyday punt as far as his
      // leg gets it only when that is short of the goal line, from closer in dropped inside the ten (the 9). Won, where he
      // aimed; nothing in it, long by what his technique leaves; held, a little short; turned on him, its own way
      const maxD = 36 + kickSpd2(K) * 16 + (c.dist || 0) + (s.res === 'win' ? ({ pow: 5, agi: -2, spd: 2, tec: 0 })[s.m] : 0), aimAt = c.coffin ? 6 : c.pooch ? 8 : goal - maxD < 9 ? 9 : null;
      let dd = aimAt != null ? Math.min(maxD, Math.max(15, goal - aimAt)) : maxD, hang = 3.7 + 1.0 * kickPow2(K) + (c.pooch ? 0.25 : 0);
      if (s.res === 'nil') dd += 6 * (1 - kp.tec); else if (s.res === 'hold') dd -= 3; else if (s.res === 'rev') { if (s.c === 'pow') { dd -= aimAt != null ? 8 : 10; hang += 0.4; } else if (s.c === 'tec') dd -= 4; else if (s.c === 'spd') { hang -= 0.9; dd += 3; } }
      const toSide = c.dir || c.coffin, side = KX.side ?? (w0 < MID ? -1 : 1), off2 = c.coffin ? (s.res === 'win' ? -1.5 : s.res === 'nil' ? 1.5 : 6) : s.res === 'win' ? 3 : s.res === 'nil' ? 6 : 11, wl = toSide ? (side < 0 ? off2 : WID - off2) : D[0].w + sd * lat; // (GK-36 the coffin corner put out of bounds where he aims it, won; the directional a few yards in from the sideline, the closer the better he kicked it)
      const spin = c.pooch || (aimAt === 9 && s.res === 'win') ? 'back' : c.rugby ? 'roll' : s.res === 'rev' ? (s.c === 'spd' ? 'roll' : s.c === 'agi' || s.c === 'tec' ? 'side' : 'dead') : s.res === 'hold' ? 'dead' : 'spiral';
      const from = KX.kind === 'free' ? [K.d + 0.6, K.w] : [K.d + 0.7, K.w];
      return { ...launch(from[0], from[1], 0.8, dd, clamp(wl, -1, WID + 1), clamp(hang, 2.4, 5.4)), spin, q: kp.tec * ({ win: 1, nil: 0.85, hold: 0.7 })[s.res] ?? 0.5, lean: sd, s };
    }
    if (KX.kind === 'onside') {
      // GR-2a kicked to bounce: won, the big hop the kicking side can get under at ten or eleven yards; nothing in it, a
      // grounder hopping through them; held, too firm; turned on him, short of the ten or off toward the sideline
      const r = s.res, vd = r === 'win' ? 10 : r === 'nil' ? 11 : r === 'hold' ? 14 : s.c === 'pow' ? 6 : 10, vw = r === 'rev' && s.c === 'agi' ? (w0 < MID ? -4 : 4) : sd * 1.2;
      return { d: 0.2, w: w0, h: 0.25, vd, vw, vh: r === 'win' ? -1.5 : 1.8, spin: r === 'win' ? 'pop' : 'roll', q: kp.tec * (r === 'win' ? 1 : 0.6), lean: sd, hang: 0.4, land: [vd * 0.3, w0], s }; // (won: driven down into the grass, the big first hop)
    }
    // the kickoff (GR-2): his leg and his matchup (as far as it goes, curled, a line drive, placed), the call's aim (deep
    // to a side, the sky kick, the squib)
    const by = s.res === 'win' ? ({ pow: 5, agi: 0, spd: -3, tec: 1 })[s.m] : 0, miss = s.res === 'rev' ? s.c : null;
    if (c.bounce) { const dd = goal - 15 + (kickSpd2(K) - 0.5) * 8; return { ...launch(0, w0, 0.2, dd, MID + (c.side || 0) * 12 + sd * 3, 1.7), spin: 'roll', q: kp.tec * 0.7, lean: sd, s }; } // (the squib: low, into the ground, bouncing into the landing zone)
    const dd = 52 + kickSpd2(K) * 14 + by - (miss === 'pow' ? 12 : miss === 'tec' ? 5 : 0) - (c.aim || 0), wl = miss === 'spd' ? (sd < 0 ? -2 : WID + 2) : MID + (c.side || 0) * 14 + (miss === 'agi' ? sd * 9 : 0);
    return { ...launch(0, w0, 0.3, dd, wl, clamp(3.5 + 0.7 * kickPow2(K) + (c.hang || 0) - (miss === 'spd' ? 0.8 : 0), 2.4, 5.4)), spin: 'roll', q: kp.tec * (s.res === 'rev' ? 0.5 : 0.8), lean: sd, s };
  }
  // KP-6 a block is a hand in the ball's path: along the kick's first flight, the first man whose reach (his arms up
  // and his spring) is there as the ball passes has a go at it (blockKick: blocked only when the kicker loses all three).
  // → the blocker and where, or null
  function blockOf(fl) {
    const K = KS.kicker; let best = null;
    for (const x of D) { if (x.ghost || t < x.downTo) continue;
      const up = heightY(x) * 1.33 + leap(x), arm = body(x) + layoutOf(x) * (0.5 + 0.4 * x.ef.agi); // (his arms up and his spring; laid out for it, his body and his reach the way he is going)
      for (let s2 = 0; s2 <= 0.4; s2 += 0.02) { const bd = fl.d + fl.vd * s2, bw = fl.w + fl.vw * s2, bh = fl.h + fl.vh * s2 - T.gravity * s2 * s2 / 2; if (bh > up + 0.4) break;
        const xd = x.d + x.vd * s2, xw = x.w + x.vw * s2; if (hyp(bd - xd, bw - xw) < arm && bh < up) { if (!best || s2 < best.s2) best = { x, s2, at: [bd, bw, bh] }; break; } } }
    if (!best) return null;
    const r = trial([best.x], [K], 'blockKick', 'defending', 'kicking'); moves.push({ tt: t, kind: 'blockKick', by: best.x.i, of: K.i, res: r.res, m: r.m });
    return r.res === 'win' ? { ...best, m: r.m } : null;
  }
  function doKick() {
    const k = KS, K = k.kicker; if (k.kicked || k.blocked) return;
    const fl = kickFlight(K); k.fl = fl;
    const bl = KX.kind === 'punt' || KX.kind === 'fg' ? blockOf(fl) : null;
    K.state = 'K'; k.kickT = t;
    if (bl) { // blocked: a loose ball off his hand, the way the hand sent it (KP-11)
      const sd = Math.sign(fl.w - bl.x.w) || 1, back = bl.m === 'pow' || bl.m === 'spd';
      k.blocked = { by: bl.x.i, at: bl.at.slice(0, 2) }; moves.push({ tt: t, kind: 'blocked', by: bl.x.i, of: K.i, m: bl.m });
      ballLoose = { d: bl.at[0], w: bl.at[1], h: Math.max(0.3, bl.at[2]), vd: -Math.abs(fl.vd) * (back ? 0.3 : 0.12), vw: sd * (back ? 1.5 : 4.5), vh: back ? 2.5 : 1.2, spin: 'dead', q: 0.3, lean: sd, blocked: true };
      release2(); return; }
    k.kicked = true; k.land = fl.land ? fl.land.slice() : null; k.hang = fl.hang; k.spin = fl.spin; k.res = fl.s?.res; k.m = fl.s?.m; k.c = fl.s?.c;
    ballLoose = { d: fl.d, w: fl.w, h: fl.h, vd: fl.vd, vw: fl.vw, vh: fl.vh, spin: fl.spin, q: fl.q, lean: fl.lean, kick: true, t0: t };
    if (KX.kind === 'onside') { ballLoose.kick = false; ballLoose.onside = true; k.free = true; for (const x of D) x.setTo = t + react(x); } // (the hands team goes as it sees it kicked)
    if (KX.kind === 'punt' || KX.kind === 'free' || KX.kind === 'fg') release2();
  }
  // after the kick: the protection and the rush off their blocks, the cover down its lanes, the rushers back to the wall
  function release2() { const k = KS;
    for (const mu of [...live]) if (mu.kind === 'passrush') release(mu);
    for (const a of O) if (a.job === 'pro' || a.job === 'hold') { a.job = KX.kind === 'fg' ? 'hold' : 'kcover'; a.lane = (a.home[1] - w0) * 1.6; a.setTo = t + react(a) * 0.6; }
    for (const x of D) if (x.job === 'rush' || x.job === 'free' || (x.job === 'hold' && KX.kind !== 'fg')) x.job = KX.kind === 'fg' ? 'hold' : 'wall';
    void k; }
  // the kicked ball's spot to read: where it comes down to catching height
  function kickSpot() { const b = ballLoose; if (!b || !b.kick || (b.h <= 0 && b.vh <= 0)) return b ? [b.d, b.w, 0] : null; return downAt(b, 1.3); }
  // KP-9 the returner reads where it is coming down (his reading against its hang and spin, MX-5): won, true; nothing
  // in it, off by what his reading's technique leaves; held, further off; turned on him, the kick's own way (short of
  // him, over his head, fading off)
  function readKick(R, again = false) {
    const sp = kickSpot(); if (!sp) return null;
    const s = vsProp(R, 'kickRead', 'reading', clamp(0.25 + KS.hang / 12 + (KS.spin === 'side' ? 0.15 : 0), 0.15, 0.9)), tec = R.in('reading').tec, half = again ? 0.5 : 1;
    const e = (s.res === 'win' ? 0 : s.res === 'nil' ? 3 * (1 - tec) : s.res === 'hold' ? 5 : 8) * half, dir = s.res === 'rev' ? ({ pow: [-1, 0], spd: [1, 0], agi: [0, -1], tec: [0, 1] })[s.c ?? 'tec'] : [s.m === 'agi' || s.m === 'pow' ? -0.7 : 0.7, s.m === 'agi' || s.m === 'tec' ? 0.7 : -0.7];
    moves.push({ tt: t, kind: 'kickread', by: R.i, res: s.res, again });
    return [sp[0] + dir[0] * e, clamp(sp[1] + dir[1] * e, 0.5, WID - 0.5)];
  }
  // where a man of the return's wall goes as the kick hangs: in front of the returner, across the field (the return
  // middle) or a line down a sideline (the wall return, GK-35)
  function wallPt(x) { const sp = KS.spot || [D[0].d, D[0].w], j = x.wallK ?? 0, rc = KX.rcall || {};
    if (rc.wall && KX.kind === 'punt') { const s = KS.wallSide ?? (sp[1] < MID ? 1 : -1); return [sp[0] - 5 - j * 3, clamp(sp[1] + s * 9, 4, WID - 4)]; }
    const sw = KX.kind === 'ko' || KX.kind === 'free' ? (KX.rcall?.wall || 0) * 7 : 0; return [sp[0] - 9 - (j % 2) * 3, clamp(sp[1] + sw + (j - 4) * 3.4, 3, WID - 3)]; }
  // the kick's jobs (KP-8 the cover, KP-9 the returner, the kicker's own motion, the wall, the lines holding at a
  // kickoff); → true when this man's tenth was played here
  function kickJob(a) {
    const k = KS, kb = ballLoose && ballLoose.kick ? ballLoose : null;
    if (ballLoose && !kb && !(a.job === 'kicker' && !k.kicked)) return false; // (a loose ball: everyone after it, the snap's own rule)
    switch (a.job) {
      case 'punter': { if (!k.took) { a.state = 's'; go(a, a.home[0], a.home[1], 0.3, true); return true; }
        if (!k.kicked && !k.blocked) { const side = KX.call?.rugby ? (w0 < MID ? 1 : -1) * 4 : 0; a.state = 'r'; go(a, a.home[0] + 1.6, a.home[1] + side, KX.call?.rugby ? 0.8 : 0.35, !KX.call?.rugby); return true; }
        a.state = t < k.kickT + 0.45 ? 'K' : 'r'; const L = k.land || [a.d + 20, a.w]; go(a, Math.min(a.d + 4, L[0] - 14), a.w + (L[1] - a.w) * 0.15, t < k.kickT + 0.45 ? 0.2 : 0.55); return true; } // (the last man back)
      case 'holder': { a.state = k.kicked || k.blocked ? 's' : k.took ? 'h' : 's'; go(a, a.home[0], a.home[1], 0.2, true); return true; }
      case 'kicker': {
        if (KX.kind === 'fg') { if (!k.took || k.blocked) { a.state = 's'; go(a, a.home[0], a.home[1], 0.2, true); return true; }
          if (!k.kicked) { a.state = 'r'; const tg = [O[0].d - 0.6, O[0].w - 0.4], left = Math.max(0.15, k.kickT0 - t), l = hyp(tg[0] - a.d, tg[1] - a.w); go(a, tg[0], tg[1], clamp(l / left / Math.max(1, vmax(a)), 0.25, 1)); return true; }
          a.state = t < k.kickT + 0.45 ? 'K' : 's'; go(a, a.d + (t < k.kickT + 0.45 ? 0.6 : 0), a.w, 0.25, true); return true; }
        if (KX.kind === 'free') { if (!k.kicked) { a.state = 'r'; go(a, a.home[0] + 1.6, a.home[1], 0.35, true); if (t >= k.kickT0) doKick(); return true; } a.state = t < k.kickT + 0.45 ? 'K' : 'r'; go(a, a.d + 3, a.w, 0.5); return true; }
        // the kickoff and the onside: his run up to the ball on the tee, the kick as he gets there, the follow-through
        if (!k.kicked) { a.state = 'r'; go(a, -0.5, w0 - 0.25, KX.kind === 'onside' ? 0.55 : 0.75); if (hyp(a.d + 0.5, a.w - w0 + 0.25) < 0.6) doKick(); return true; }
        if (t < k.kickT + 0.5) { a.state = 'K'; go(a, a.d + 1, a.w, 0.3); return true; }
        if (KX.kind === 'onside') return false;
        if (!k.free) { a.state = 's'; go(a, a.d, a.w, 0.2, true); return true; }
        a.job = 'kcover'; a.lane = 0; a.safety = true; return true; }
      case 'hold': { if ((KX.kind === 'ko' || KX.kind === 'onside') && k.free) { a.job = a.side ? 'wall' : 'kcover'; a.lane = (a.home[1] - MID) * 0.7; return false; }
        a.state = 's'; go(a, a.home[0], a.home[1], 0.2, true); return true; }
      case 'gun': case 'kcover': {
        if (t < (a.setTo ?? 0)) { a.state = 's'; return true; }
        if (KX.kind === 'fg') { a.state = 's'; go(a, a.d, a.w, 0.2, true); return true; }
        const R = D.find((x) => x.job === 'ret') || D[0], sp = kb ? (kb.h > 0 || kb.vh > 0 ? kickSpot() : [kb.d, kb.w]) : [R.d, R.w];
        if (kb && kb.h <= 0 && kb.vh <= 0 && kb.landT != null) { a.state = 'r'; go(a, kb.d + kb.vd * 0.3, kb.w + kb.vw * 0.3); return true; } // (a punt let go, or a kick down: on to it, to down it where it is)
        const f = a.safety ? 0 : clamp((hyp(sp[0] - a.d, sp[1] - a.w) - 8) / 25, 0, 1), base = !k.kicked ? [R.d - 4, R.w + Math.sign(a.home[1] - w0 || 1) * 2.5] : sp;
        const near = hyp(R.d - a.d, R.w - a.w) < 10 && k.kicked, tg = a.safety ? [Math.min(a.d + 6, base[0] - 18), base[1]] : near ? [R.d - 1, R.w] : [base[0] - 2, base[1] + (a.lane ?? 0) * f];
        a.state = 'r'; go(a, tg[0], clamp(tg[1], 1, WID - 1), a.safety ? 0.7 : 1); return true; }
      case 'jam': { const r = a.mark; if (!r || r.ghost) { a.job = 'wall'; return true; }
        if (!a.pressDone) press(r, a);
        else if (!a.beaten && t >= (a.rideAt ?? 0) && r.d < 30 && dist(a, r) <= reachOf(a) + body(r) + 0.15) { // (KP-8 riding him down the field: the jammer's hands on him, the gunner fighting to stay on his line)
          a.rideAt = t + 0.5; const s2 = routeDuel(r, a, true); moves.push({ tt: t, kind: 'ride', by: a.i, of: r.i, res: s2.res, m: s2.m });
          if (s2.res === 'win' || s2.res === 'through') { a.beaten = true; a.state = 'k'; a.beatTo = t + rec(a); }
          else { const f = s2.res === 'nil' ? 0.85 : s2.res === 'hold' ? 0.7 : 0.5; r.vd *= f; r.vw *= f; if (s2.res === 'rev') r.w = clamp(r.w + (Math.sign(r.w - a.w) || 1) * 0.5, 1, WID - 1); } }
        if (k.kicked && (kb ? hyp(r.d - (kickSpot()?.[0] ?? r.d), r.w - (kickSpot()?.[1] ?? r.w)) < 12 : true)) { a.job = 'wall'; return true; }
        const sd = Math.sign(a.home[1] - r.home[1]) || Math.sign(D[0].w - r.w) || 1; a.state = 'r'; go(a, r.d + (a.pressDone ? 0.3 : 1.2), r.w + sd * (body(a) + body(r) + 0.2)); return true; } // (on him at the line; then down the field on his hip, the vise either side of him)
      case 'wall': {
        const p = wallPt(a), there = hyp(p[0] - a.d, p[1] - a.w) < 0.8; a.state = there ? 's' : 'r'; go(a, p[0], p[1], 0.9, there); return true; }
      case 'ret2': { if (k.kicked && kb && kb.h > 0 && !k.chosen) { k.chosen = true; const sp = kickSpot(), R = D.find((x) => x.job === 'ret'); if (sp && R && hyp(sp[0] - a.d, sp[1] - a.w) < hyp(sp[0] - R.d, sp[1] - R.w) - 3) { R.job = 'ret2'; a.job = 'ret'; return kickJob(a); } }
        const R = D.find((x) => x.job === 'ret'); if (!k.kicked || !R) { a.state = 's'; go(a, a.home[0], a.home[1], 0.2, true); return true; }
        if (!k.free && (KX.kind === 'ko')) { a.state = 's'; go(a, a.home[0], a.home[1], 0.2, true); return true; }
        a.state = 'r'; go(a, R.d - 6, R.w + (a.home[1] < MID ? -2 : 2), 0.8); return true; } // (the second returner: ahead of the first, his lead blocker)
      case 'ret': return retJob(a);
    }
    if (a.holdUp && KX.kind === 'punt' && (k.kicked || k.blocked || t > 1.25) && a.side === 1 && (a.job === 'rush' || a.job === 'free')) { if (a.eng) release(a.eng); a.job = 'wall'; return true; } // (a hold-up: a beat on his man, then back to make the wall)
    return false;
  }
  function retJob(a) {
    const k = KS, kb = ballLoose && ballLoose.kick ? ballLoose : null;
    if (!k.kicked || !kb) { a.state = 's'; go(a, a.home[0], a.home[1], 0.25, true); return true; }
    if (!a.rd1 && t >= k.kickT + react(a)) { a.rd1 = true; a.spot = readKick(a); }
    if (a.rd1 && !a.rd2 && t >= k.kickT + k.hang * 0.55) { a.rd2 = true; a.spot = readKick(a, true) || a.spot; }
    const sp = kickSpot(), left = sp ? sp[2] : 0;
    if (sp && kb.h > 0 && left < 1.4 && hyp(sp[0] - a.d, sp[1] - a.w) < 9) a.spot = [sp[0], sp[1]]; // (under it: he sees it all the way in)
    if (a.spot) KS.spot = a.spot;
    // GR-14 his decision as it comes down, by what he sees: inside his 10 he lets it go (with the cover on him and it no
    // deeper than his 5, he waves for it instead); the cover on him, he waves; with room, he catches it and runs. A
    // kickoff in the landing zone is returned (no fair catch there); one coming down in the end zone he lets land
    if (!a.dec && a.spot && kb.h > 0 && left < 0.75) {
      const yd = goal - a.spot[0], gap = Math.min(...O.filter((x) => !x.ghost && t >= x.downTo).map((x) => hyp(x.d - a.spot[0], x.w - a.spot[1]) - spdOf(x) * left)), safe = KX.rcall?.safe;
      if (KX.kind === 'ko') a.dec = yd < 0 || yd > 20 ? 'let' : 'catch'; // (GR-2 one coming down in the end zone, or short of the landing zone (dead there, the ball at the 40), he lets land)
      else a.dec = yd < 10 && !(yd >= 5 && gap < T.fcGap + 2) ? 'let' : yd < 10 ? 'fc' : gap < T.fcGap + (yd < 15 ? 4 : 0) + (safe ? 4 : 0) ? 'fc' : 'catch';
      a.gap = Math.round(gap * 10) / 10; KS.dec = a.dec; KS.gap = a.gap; moves.push({ tt: t, kind: 'retdec', by: a.i, dec: a.dec, gap: a.gap, yd: Math.round(yd) }); }
    if (KX.kind === 'ko' && kb.landT != null && kb.d >= goal) { a.state = 's'; go(a, a.d, a.w, 0.3, true); return true; } // (GR-2c reading whether it goes out the back)
    if (a.dec === 'let') { const p = a.spot || [a.d, a.w]; a.state = 's'; go(a, p[0] + 4, p[1] + (p[1] < MID ? 3 : -3), 0.6); return true; } // (off it, waving his men away)
    const p = a.spot || [a.d, a.w]; a.state = a.dec === 'fc' ? 'F' : left < 0.6 ? 'c' : hyp(p[0] - a.d, p[1] - a.w) > 0.6 ? 'r' : 's'; go(a, p[0], p[1], 1, true); return true;
  }
  // KP-11 the kicked ball and the loose ball on the grass, by the rules: the receiving side's catch (a muff only when the
  // kick beats his hands every phase); a kicked ball nobody of theirs has touched downed where the kicking side gets to
  // it (it may not advance it), a touchback in the end zone, out of bounds where it goes out, dead where it stops; a
  // ball loose off a block or a muff for whoever gets to it (the kicking side's a dead ball where it falls on it)
  function kloose() {
    const b = ballLoose; if (!b || over) return; const k = KS;
    if (b.landT != null && !b.landSeen) { b.landSeen = true; if (b.kick && KX.kind === 'ko') { k.free = true; k.landD = b.d; } if (b.kick) k.landAt = [b.d, b.w]; }
    const hp = b.hPrev ?? 9; b.hPrev = b.h;
    if (b.kick) {
      if (KX.kind === 'fg') { if (b.d >= goal + 10 && k.good == null) { k.good = Math.abs(b.w - MID) < 3.08 && b.h > 3.33; k.at = [b.d, b.w, b.h]; }
        if (k.good != null && (b.d > goal + 12 || b.landT != null)) endPlay(k.good ? 'good' : 'miss'); else if (b.landT != null && k.good == null) { k.good = false; endPlay('miss'); } return; }
      // the receiving side's catch: a man under it, his hands to it as it comes down to them
      if (b.h < 2.4 && hp >= 0.3) { const R = D.find((x) => t >= x.downTo && (x.job === 'ret' || x.job === 'ret2') && x.dec !== 'let' && hyp(x.d - b.d, x.w - b.w) < reachOf(x) + 0.3);
        if (R) { const s = trial([k.kicker], [R], 'catchKick', 'kicking', 'catching'); moves.push({ tt: t, kind: 'catchkick', by: R.i, res: s.res, fc: R.dec === 'fc' });
          if (s.res === 'win') { k.muff = R.i; moves.push({ tt: t, kind: 'muff', of: R.i }); ballLoose = { d: b.d, w: b.w, h: 0.9, vd: b.vd * 0.25 + (s.m === 'spd' ? 1.5 : -1), vw: b.vw * 0.3 + (s.m === 'agi' ? 2 : s.m === 'tec' ? -2 : 0), vh: 1.4, spin: 'dead', q: 0.3, lean: 1, muff: true }; return; }
          ballLoose = null; poss = 1; becomeCarrier(R); R.state = 'c'; k.caughtBy = R.i; k.caughtAt = [b.d, b.w];
          if (R.dec === 'fc' || (KX.kind === 'ko' && b.d >= goal)) endPlay(R.dec === 'fc' ? 'fc' : 'tb'); else endPlay('caught'); return; } }
      if (b.landT == null) return;
      // on the grass: the end zone, a man of the kicking side downing it, dead where it stops
      if (KX.kind === 'ko' && b.d >= goal) return kickEz(b);
      if (b.d >= goal) { endPlay('tb'); return; }
      if (KX.kind === 'ko' && b.landT != null && k.landD != null && k.landD < goal - 20 && b.d < goal - 20) { endPlay('short'); return; } // (GR-2 down short of the landing zone)
      const O1 = O.find((x) => t >= x.downTo && hyp(x.d - b.d, x.w - b.w) < 0.8 && b.h < 1.2);
      if (O1 && KX.kind !== 'ko') { k.downBy = O1.i; endPlay('down'); return; }
      const D1 = D.find((x) => t >= x.downTo && hyp(x.d - b.d, x.w - b.w) < (x.job === 'ret' || x.job === 'ret2' ? 0.8 : 0.45) && b.h < 1.2 && (KX.kind === 'ko' || x.dec !== 'let'));
      if (D1) { if (KX.kind === 'ko' || KX.kind === 'free') { ballLoose = null; poss = 1; becomeCarrier(D1); k.caughtBy = D1.i; k.caughtAt = [b.d, b.w]; endPlay('rec'); return; } b.kick = false; b.touched = true; return; } // (a kickoff fielded on the bounce; a punt brushing one of theirs: live for everyone)
      if (hyp(b.vd, b.vw) < 0.3 && b.h <= 0.05) { endPlay('down'); return; }
      return;
    }
    // a loose ball (blocked, muffed, the onside): the first there; together, a scramble. The onside: the kicking side's
    // only once it has gone ten yards or one of theirs has touched it
    const near = A.filter((x) => t >= x.downTo && (b.h ?? 0) < (b.onside ? 2.2 : 1.2) && hyp(x.d - b.d, x.w - b.w) < (b.onside && b.h > 1 ? reachOf(x) + 0.2 : 0.8) && !(b.onside && x.side === 0 && b.d < 10 && !b.touchedD)); // (the onside's hop taken out of the air by whoever is under it)
    if (b.onside && near.some((x) => x.side === 1)) b.touchedD = true;
    if (b.d < back - 10 || ((b.w < 0 || b.w > WID) && b.d <= back)) { endPlay('safety'); return; } // (out of its own end zone)
    if (!near.length) { if (b.onside && b.h <= 0.05 && hyp(b.vd, b.vw) < 0.3 && b.d < 10 && !b.touchedD) { endPlay('short'); } return; }
    const o = near.find((x) => x.side === 0), d = near.find((x) => x.side === 1); let got = near[0];
    if (o && d) { const s = duel(d, o, 'scramble'); got = s.res === 'win' ? d : o; }
    ballLoose = null; moves.push({ tt: t, kind: 'recover', by: got.i, side: got.side }); k.recBy = got.i;
    if (got.side === 1) { poss = 1; becomeCarrier(got); k.caughtBy = got.i; k.caughtAt = [got.d, got.w]; if (got.d <= back) { td = 1; endPlay('td'); } else endPlay('rec'); } // (a blocked kick fallen on in the kicking side's end zone: their touchdown)
    else { poss = 0; becomeCarrier(got); got.state = 'd'; endPlay(got.d <= back ? 'safety' : 'orec'); } // (the kicking side on it in its own end zone: a safety)
  }
  // GR-2c a kickoff down in the end zone, short of the back of it: live. The returner reads whether it is going out the
  // back (harder the nearer the end line), and, read wrong, looks again every moment; read right, he goes and downs it;
  // the cover, free once it is down, runs at it, and one of them there first falls on it for a touchdown
  function kickEz(b) {
    const k = KS, R = D.find((x) => x.job === 'ret') || D[0];
    if (b.d >= goal + 10) { endPlay('tb'); return; }
    if (!k.ezT || t >= k.ezT) { k.ezT = t + 0.3; if (!R.ezOn) { const clear = clamp((goal + 10 - b.d) / 4, 0, 1), s = vsProp(R, 'kickRead', 'reading', 0.9 - 0.5 * clear); if (s.res === 'win') R.ezOn = t; else k.ezLate = t; } }
    if (R.ezOn != null) { R.state = 'r'; go(R, b.d, b.w); R.job = 'ezret'; }
    if (R.ezOn != null && hyp(R.d - b.d, R.w - b.w) < 0.8) { endPlay('tb'); return; }
    const O1 = O.find((x) => t >= x.downTo && hyp(x.d - b.d, x.w - b.w) < 0.8 && b.h < 1.2); if (O1) { k.recBy = O1.i; td = 0; endPlay('ktd'); }
  }
  // KP-11 a bounce: the ball's spin against the ground, generally the ground's (the owner, 24 December). Won, the spin
  // does what it does (back spin checks, a spiral or end over end runs on, a dead ball pops and sits, a slice runs off to
  // the side); escaped, an odd hop off line; the ground's, a bad one (straight up, squirting off, skidding on, back
  // the other way). A fumble's ball is a dead ball's
  function bounceOf(b) {
    const sp = hyp(b.vd, b.vw), ang = Math.atan2(b.vw, b.vd), lean = b.lean || 1, q = clamp(b.q ?? 0.3, 0.05, 1), spin = b.spin || 'dead';
    const BALL = { prop: true }, s = resolve(rng, T, 'bounce', [BALL], [PROP], 'kicking', 'field', (x) => (x === BALL ? q : 0.6), null);
    let a2 = ang, keep = 0.55, up = 0.25;
    if (spin === 'pop' && b.bounces == null) { keep = s.res === 'rev' ? 0.45 : 0.7; } // (the onside's first hop: the big one when the kick and the ground both do as he meant)
    else if (s.res === 'win') { if (spin === 'back') { keep = 0.15; up = 0.15; } else if (spin === 'dead') { keep = 0.25; up = 0.5; } else if (spin === 'side') { a2 += lean * 0.9; keep = 0.6; } else { keep = 0.72; up = 0.18; } }
    else if (s.res !== 'rev') { a2 += (s.m === 'agi' ? lean : s.m === 'tec' ? -lean : 0) * 0.45; keep = 0.5; up = s.m === 'pow' ? 0.4 : 0.25; }
    else { const c = s.c ?? 'agi'; if (c === 'pow') { keep = 0.2; up = 0.55; } else if (c === 'agi') { a2 += lean * 1.2; keep = 0.6; } else if (c === 'spd') { keep = 0.85; up = 0.08; } else { a2 += Math.PI; keep = 0.35; up = 0.2; } }
    b.vd = Math.cos(a2) * sp * keep; b.vw = Math.sin(a2) * sp * keep; b.vh = spin === 'pop' && b.bounces == null ? (s.res === 'win' ? 9.5 : s.res === 'rev' ? 1.5 : 6) : Math.abs(b.vh) * (0.2 + up * 0.6) + sp * keep * up * 0.4; if (b.vh < 0.6) b.vh = 0; if (spin === 'pop') b.spin = 'roll';
    b.bounces = (b.bounces || 0) + 1; if (b.spin !== 'dead') b.spin = b.bounces > 2 ? 'dead' : b.spin;
  }
  // ---------- what each player does this tenth (GM-7) ----------
  function job(a) {
    if (a.side === 0 && a !== QB) { (a.hist ??= []).push([t, a.d, a.w, a.vd, a.vw]); if (a.hist.length > 12) a.hist.shift(); } /* (GM-14c where he has been: a man covering him sees him a reaction late) */
    if (a.fly) return; // (GM-46d in the air: the flight carries him)
    if (t < a.downTo) { a.state = 'd'; return; }
    if (t < (a.setTo ?? 0)) return;
    if (a.state === 'd' || a.state === 'k' && t >= a.beatTo) a.state = 'r';
    if (a === car && !a.eng && a.cutTo) { const c = a.cutTo; if (t > c.t || (a.d - c.d) * sign() >= 0 || c.of.eng) a.cutTo = null; else if (c.from > t) { a.state = 'r'; go(a, a.d + a.vd, a.w + a.vw); return; } /* (GM-46g on his line till he reacts) */ else { a.state = 'r'; go(a, c.d, c.w); return; } } /* (GM-46f the cut played out on his feet, till he is level with the man he beat) */
    if (a === car && !a.eng && a.scrLane != null && a.d < 0) { a.state = 'r'; go(a, 1, a.scrLane, 1); return; } /* (GM-13l the passer turned runner: flat out through the lane he saw, to the line and over it) */
    if (a === car && !a.eng) { const [d2, w2] = runnerAim(a); a.state = 'r'; go(a, d2, w2, a.past ? 1 : Math.max(0.85, a.slowRun ?? 1)); return; }
    // GM-38 a man who has gone out of bounds (carried out by his block or his route) comes straight back in before he
    // does anything else: square to the line, a step inside it, at his own pace; out there he is in nobody's matchup
    if (a !== car && (a.w < -0.2 || a.w > WID + 0.2) && !kick) { if (a.eng) release(a.eng); a.oob = true; a.state = 'r'; go(a, a.d + (a.vd || 0) * 0.15, a.w < 0 ? 1.2 : WID - 1.2, 0.8); return; }
    if (a.oob && a.w > 0.6 && a.w < WID - 0.6) a.oob = false;
    // the combo (GM-5): the second man on a double comes off it to the second level once the first has his man
    if (a.eng && isRun && a.eng.kind === 'runblock' && a.eng.as.length > 1 && a.eng.as[0] !== a && (a.eng.last === 'win' || a.eng.last === 'hold') && (a.eng.drive <= -0.6 || t > 0.7 || D.some((x) => !x.eng && x.d > 1.5 && x.d < 6 && Math.abs(x.w - a.w) < 3 && dist(x, a) < 3.5))) { /* (GM-9a the combo: the double drives him first, then the second climbs to the backer coming to the hole) */ leave(a.eng, a); a.job = 'climb'; } // (GM-31 the first has his man: the second off to the next level)
    if (a.screenOff && t >= a.screenOff) { a.screenOff = 0; if (a.eng) release(a.eng); a.job = 'screen'; }
    if (a.pendOn && (a.eng || !live.includes(a.pendOn))) a.pendOn = null;
    if (a.pendOn) { const d = a.pendOn.rs[0], [bd, bw] = ballAt(), l = hyp(bd - d.d, bw - d.w) || 1, k = body(a) + body(d); a.state = 'b'; go(a, d.d + ((bd - d.d) / l) * k, d.w + ((bw - d.w) / l) * k); return; } // (GM-49d waiting on the block: on the man's ball side, at his body, for the roll to be through)
    if (a.eng) { const mu = a.eng; // (in a contact: at his place by it, moving with it as the ground goes)
      if (!mu.c) { const o = mu.as.includes(a) ? mu.rs[0] : mu.a; a.state = 'b'; go(a, o.d + (a.side === 0 ? -0.9 : 0.9), o.w, 0.3); return; }
      const at = spotIn(mu, a);
      a.state = a === car || (a === QB && mu.kind === 'sack') ? 'w' : 'b'; go(a, at[0], at[1], 0.7); return; }
    // the ball changed hands: everyone after the new runner, or blocking for him (GM-7)
    if (KX && kickJob(a)) return; // (KP-1 the kick's jobs; protection and the rush are the snap's own)
    if (poss === 1 && car) { if (a.side === 0) { const [cd, cw] = cut(a, car); a.state = 'r'; go(a, cd, cw); } else { const near = O.filter((x) => !x.eng && t >= x.downTo).sort((x, y) => dist(x, car) - dist(y, car))[0]; if (near && dist(a, near) < 2 && a !== car) block(a, near, 'stalk'); else go(a, car.d - 3, car.w + (a.i % 2 ? 2 : -2)); } return; }
    if (ballLoose) { a.state = 'r'; go(a, ballLoose.d, ballLoose.w); return; }
    const S = a.side === 0;
    if (S) offenceJob(a); else defenceJob(a);
  }
  // a block on the move: into his path to the ball (a yard off him, between him and the carrier), the matchup on contact
  function block(a, target, kind) {
    if (!target || target.eng) return;
    if (dist(a, target) <= 1.5) { if (!(a.slipped ??= new Set()).has(target)) { a.slipped.add(target); if (dodges(target, a, true)) { a.beatTo = t + rec(a) * 0.8; moves.push({ tt: t, kind: 'slip', by: target.i, of: a.i }); return; } } engage(kind, a, [target]); return; } // (an elusive man round the block)
    const ref = car || BC, l = Math.max(0.5, dist(target, ref)), k = Math.min(1, 1.2 / l), lead = 0.25;
    go(a, target.d + target.vd * lead + (ref.d - target.d) * k, target.w + target.vw * lead + (ref.w - target.w) * k);
  }
  function offenceJob(a) {
    a.state = 'r';
    if (t < a.beatTo) { a.state = 'k'; go(a, a.d, a.w, 0.3); return; } // (beaten: off balance a moment, no block in him)
    if (a.adjust && ball.flight && (ball.flight.r === a || P.hail)) { go(a, a.adjust[0], a.adjust[1]); return; } // (GM-25 the ball his: he goes to where it is coming down, whatever he was doing)
    switch (a.job) {
      case 'hand': // the handoff, then the fake the other way (a bootleg)
        if (t < BC.handAt) { const pl = O.filter((y) => y.job === 'pull' && y.pullTo && !y.turned); go(a, Math.min(a.home[0] - 1, ...pl.map((y) => y.pullTo[0] - body(y) - body(a))), a.home[1]); } /* (GM-9r with men pulling behind the line he opens and gets his depth, behind their lane, to hand it on: out of their way) */ else { a.state = 'r'; go(a, a.home[0] - 3, a.home[1] + a.boot * 6, 0.7); } return;
      case 'carry': // the back to the mesh point (a counter steps the other way first)
        if (a.mesh && t < a.handAt) go(a, a.mesh[0], a.mesh[1]); else if (t < 0.35 && a.fake) go(a, a.home[0], a.home[1] + a.fake, 1, true); /* (GM-9l the counter step: one step the other way, planted, not a run that way: GM-33d's stop) */ else go(a, -3, a.hole); return; // (an end around or the fullback's dive: to the mesh first, the handoff there)
      case 'runblock': case 'pro': {
        const tg = a.target;
        if (!tg || tg.out || (tg.eng && tg.eng.a !== tg && !tg.eng.rs.includes(a) && !tg.eng.as.includes(a))) { // (his man is taken: help the nearest, or climb)
          if (a.job === 'pro') { // (a man free to block: pick up a rusher nobody has (a blitzer), or help on the nearest: a double)
            const loose2 = D.filter((x) => !x.eng && (x.job === 'rush' || x.job === 'free') && t >= x.downTo && dist(x, QB) < 9 && !O.some((y) => y !== a && y.target === x && t >= y.beatTo && inWay(y, x))).sort((x, y) => dist(x, QB) - dist(y, QB))[0]; // (inside out: the most dangerous first, the one nearest the passer)
            if (loose2) { if (a.check && !a.checked) { a.checked = true; check(a, loose2, 'block', 'rush'); if (loose2.onIt) { a.beatTo = t + rec(a); return; } } a.target = loose2; return; } // (the back on the blitz: squares him up, or the blitzer read him and is by)
            if (a.check && t > react(a) * 3 && !D.some((x) => !x.eng && (x.job === 'rush' || x.job === 'free') && dist(x, QB) < lookOf(a) * 0.4)) { a.job = 'route'; a.check = false; return; } // (GM-31 nobody coming that he can see: out to his route)
            const h = D.find((x) => x.eng && x.eng.kind === 'passrush' && x.eng.rs.length === 1 && dist(a, x) < 3); if (h && t < 2.5) { join(h.eng, a, true); return; } if (keptIn(a)) { const sd2 = Math.sign(a.home[1] - QB.w) || 1; go(a, QB.d + 0.4, QB.w + sd2 * 1.9, 0.7); } /* (GM-12c set beside the passer, at his depth, a big step to his side: never stood in front of him) */ else go(a, a.home[0] - 1.5, a.home[1]); a.state = 's'; return; } // (a back kept in sets beside the passer, a step up from him, eyes inside out)
          if (!a.chipped && !keptIn(a)) { const h = D.find((x) => x.eng && BLOCK_KINDS.has(x.eng.kind) && x.eng.as.length === 1 && x.eng.as[0].side === 0 && dist(a, x) < reachOf(a, x) + body(x)); if (h) { a.chipped = true; if (h.eng.lastAt == null) { join(h.eng, a); moves.push({ tt: t, kind: 'chip', by: a.i, of: h.i }); } else a.pendOn = h.eng; return; } /* (GM-49d a chip is a hand in the block: at its first roll, or he waits for the next) */ } // (GM-9j his man taken: a hand on the next block in reach on his way, a chip, then on up (the combo rule takes him off it))
          a.job = 'climb'; return;
        }
        if (a.job === 'pro' && keptIn(a) && dist(a, tg) >= 1.3) { const l = dist(tg, QB) || 1, k2 = Math.min(1, 2.2 / l); go(a, QB.d + (tg.d - QB.d) * k2, QB.w + (tg.w - QB.w) * k2); return; } // (the back on a blitzer: into the line between him and the passer, meeting him a couple of yards off the passer, not chasing him)
        if (a.job === 'pro' && !keptIn(a) && dist(a, tg) >= 1.3) { const l = dist(QB, tg) || 1, sd = Math.min(1.1, l * 0.5), off = Math.abs(a.home[1] - w0), setD = t < 1.2 ? -(1 + 0.45 * off) : 9; go(a, Math.min(threw ? 99 : 1, Math.max(QB.d + (isEdge(tg) ? -body(QB) - body(a) : 1.2), Math.min(setD, tg.d + ((QB.d - tg.d) / l) * sd))), tg.w + ((QB.w - tg.w) / l) * sd + Math.sign(a.home[1] - w0) * Math.min(0.8, off * 0.2)); return; } // (GM-12a the pocket: each protector between his man and the passer, a step off him; the tackles kick back and out with the ends as they arc, a cup forms; on an edge rusher he rides him on round, as deep as the passer and past him (GM-12i))
        if (a.job === 'pro') { if (dist(a, tg) < meetAt(a, tg) && !(a.splitOf === tg && t < a.splitT)) { if (!a.tried && (a.tried = true) && dodges(tg, a, a.target === tg)) { a.beatTo = t + rec(a) * 0.8; tg.d -= 0.6 * sign(); moves.push({ tt: t, kind: 'beat', by: a.i, of: tg.i, m: 'agi', kn: 'passrush', n: 2 }); return; } engage('passrush', tg, [a]); } /* (a quick rusher the blocker cannot turn with: by him before they meet) */ else go(a, Math.max(a.home[0] - 1.6, (tg.d + QB.d) / 2), tg.w * 0.6 + a.home[1] * 0.4); return; }
        if (dist(a, tg) < meetAt(a, tg) && !(a.splitOf === tg && t < a.splitT) && inWay(a, tg)) { /* (GM-47 a block starts where his arms, with his momentum, reach the man; GM-49b only from in his way) */ const two = O.find((x) => x !== a && x.target === tg && x.eng?.a === x); if (two && two.eng.kind === 'runblock' && two.eng.as.length === 1) { if (a.pendOn !== two.eng) addBlocker(two.eng, a); } /* (GM-49d the double: in it before its first roll, or the next roll) */ else engage('runblock', a, [tg]); /* (an elusive man slips the double) */ } else go(a, tg.d, tg.w);
        return;
      }
      case 'climb': // to the second level: the nearest linebacker or safety in front of the ball, not yet blocked (GM-15)
      case 'stalk': { if (P?.screen && !car && t < 1.1) { go(a, a.home[0] + 6, a.home[1]); return; } // (on a screen the receivers first run their men off, upfield, then turn and block)
        const ref = car || BC, taken = (x) => O.some((y) => y !== a && y.ctg === x && !y.eng), keep = a.ctg && !a.ctg.eng && t < a.ctgAt && t >= a.ctg.downTo; // (he looks again every few tenths)
        const tg = keep ? a.ctg : D.filter((x) => !x.eng && t >= x.downTo && (x.d > a.d - 1 || (car && dist(x, car) < 8)) && !taken(x) && !O.some((y) => y !== a && y.pullAs && (y.pullOn === x || y.target === x)) /* (GM-9q a man a puller is on his way to trap or kick is his: the man over him goes by him, up to the next level) */ && (a.job !== 'stalk' || car !== RB || cbs.includes(x) || sfs.includes(x))).sort((x, y) => dist(x, ref) + dist(a, x) * 0.7 - dist(y, ref) - dist(a, y) * 0.7)[0]; if (!keep) { a.ctg = tg; a.ctgAt = t + 0.3; } if (tg && (a.job === 'climb' || t > 0.6)) block(a, tg, a.job); else go(a, a.d + 1, a.w); return; }
      case 'screen': { const sw = RB.home[1] + (RB.outSign || 1) * 7; if (t < T.screenOff + 0.6 || !threw) go(a, -0.5, sw + (a.i - 8) * 1.3 * (RB.outSign || 1)); else a.job = 'climb'; return; } // (a wall in front of the back's spot; GK-45 no lineman more than a yard down the field till the ball is out: then up to block)
      case 'fake': if (t < 0.9) go(a, a.fakeTo[0], a.fakeTo[1]); else { a.job = 'pro'; a.target = null; } return;
      case 'pull': { // GM-9c a puller (or the fullback): round behind the line, then out on his man (kick, trap) or up through the hole on the first backer (lead)
        const tg = a.pullOn;
        // GM-9o the kick: flat along his lane while his man is further across than he is deep, then up at the man's inside
        // hip, across the line if that is where the man is (not waiting behind it); his man already in a team-mate's block
        // is taken, and he turns up through the hole on the first backer (his second job, as the lead)
        if (a.pullAs !== 'lead' && tg && !tg.out && t >= tg.downTo && tg.eng && !tg.eng.as.includes(a) && tg.eng.as.some((y) => y.side === a.side)) { a.pullAs = 'lead'; a.pullOn = null; }
        else if (a.pullAs !== 'lead' && tg && !tg.out && t >= tg.downTo) { const sg2 = Math.sign(tg.w - w0) || 1; if (dist(a, tg) < 1.6) { a.job = 'runblock'; a.target = tg; return; } const lt1 = Math.abs(tg.w - a.w) / Math.max(1, vmax(a)), inW = tg.w + tg.vw * lt1 - sg2 * (body(tg) + body(a)); /* (the inside of his man where he will be by the time he gets across: where the block is thrown from) */
          if (!a.leg2 && (Math.abs(a.w - inW) <= body(a) || (tg.d - a.d) * sign() <= reachOf(a, tg) + body(tg))) a.leg2 = true; /* (GM-9u the drawn line in two legs: along the line till he is across from his man's inside (or his man has come to him), then the break) */
          if (!a.leg2) { go(a, a.pullTo[0], inW); return; } /* (leg one: flat along his lane toward the spot across from his man, the spot moving as his man does) */
          { const lt = dist(a, tg) / Math.max(1, vmax(a)); go(a, tg.d + tg.vd * lt - sign() * 0.5, tg.w + tg.vw * lt - sg2 * body(tg)); } return; } /* (leg two: at the man, where he will be when he gets there, his inside hip) */ // (from inside him: the block drives him out, away from the hole)
        if (!a.turned && Math.abs(a.w - a.pullTo[1]) > 1.2) { go(a, a.pullTo[0], a.pullTo[1]); return; }
        a.turned = true; a.job = 'climb'; a.target = null; return; }
      case 'drop': return qb(a);
      case 'route': return runRoute(a);
      case 'scramble': return spaceRead(a); /* (RD-5 the drill is his read for room) */
      default: go(a, a.d, a.w); a.state = 's';
    }
  }
  function runRoute(a) {
    if (a.adjust && ball.flight) { go(a, a.adjust[0], a.adjust[1]); return; } // (the ball off him: to where it is coming down)
    if (!a.route) return;
    if (!isRun && !threw && !P.screen && routeDone(a)) { a.job = 'scramble'; return spaceRead(a); } /* (RD-5 done with his route: he reads for room) */
    if (a === RB && a.screenAt && t < a.screenAt) { go(a, a.home[0], a.home[1]); return; }
    const pts = a.pts ??= a.route.map(([d, o]) => [(FROM_LINE.has(a.rname) ? 0 : a.home[0]) + d * (ctx.tweak?.k ?? 1), clamp(a.home[1] + o * a.outSign, 1, WID - 1)]) /* (GK-37 a staff's rework of the play's timing: its routes' depth) */, wp = pts[Math.min(a.rt, pts.length - 1)];
    if (hyp(a.d - wp[0], a.w - wp[1]) < 0.8 && a.rt < pts.length - 1) { a.rt++; routeStep(a, 'break'); }
    if (a.rt === 0 && !a.released && t > 0.25) { a.released = true; if (!D.some((x) => x.press && x.mark === a)) routeStep(a, 'release'); /* (a pressed man's release is the press itself, GK-25c) */
      if (['go', 'seam', 'post'].includes(a.rname)) { const sf = sfs.filter((x) => x.job === 'zone' && x.zone[0] >= 12 && Math.abs(x.w - a.w) < 14)[0]; if (sf) check(a, sf, 'route', 'deep'); } } // (the stem at the deep man: he stays on top, or bites)
    const last = pts[pts.length - 1], prev = pts[pts.length - 2] ?? a.home, ll = hyp(last[0] - prev[0], last[1] - prev[1]) || 1, on = RUN_ON.has(a.rname) ? 4 : 0; /* (GM-40 a route that runs on runs on the way its last leg goes: through the post, the corner, across) */
    const ud = (last[0] - prev[0]) / ll, uw = (last[1] - prev[1]) / ll, past = a.rt >= pts.length - 1 && (hyp(a.d - last[0], a.w - last[1]) < 1 || (a.d - last[0]) * ud + (a.w - last[1]) * uw > 0);
    const tgt = past ? (on ? [Math.min(a.d + on * ud, goal + 9.2), clamp(a.w + on * uw, 1, WID - 1)] : last) : wp; /* (GM-40b a route that runs on keeps running the way its last leg goes, as far as the field goes; one that does not sits at its end) */
    go(a, tgt[0], tgt[1]);
  }
  // a route's shoot against the man on him (GM-14), at the release and at each break; the ground is separation: won with
  // speed, he is that much behind (less by his speed); with agility, off to the side at the break (less by his agility);
  // with power, through the jam. Lost, the cover takes the ground back, or (power at the release) jams him a moment;
  // reversed, he is under the route. Between shoots a man behind closes the gap by how much quicker he is (defenceJob)
  function routeStep(a, stage) {
    const c = D.find((x) => (x.mark === a && x.job === 'man') || (x.job === 'zone' && x.zoneOn === a)); if (!c || dist(a, c) > lookOf(c)) return;
    const s = routeDuel(a, c), m = s.res === 'rev' ? OPP[s.m] : s.m, k = (0.6 + s.by) * (s.res === 'nil' ? 0.45 : 1);
    const gain = (x, y) => (m === 'pow' ? T.gPow * x.ef.pow * (1 - T.powHold * y.ef.pow) : m === 'spd' ? T.gSpd * x.ef.spd * (1 - T.spdHold * y.ef.spd) : m === 'agi' ? T.gAgi * x.ef.agi * (1 - T.agiHold * y.ef.agi) : 0.5 * (T.gSpd + T.gAgi) * x.ef.tec * (1 - 0.5 * y.ef.tec));
    if (s.res === 'win' && c.job === 'man' && c.disc < 0.5) { const g = trial([c], [a], 'grab', 'defending', 'running'); if (g.res === 'win') { if (g.m !== 'tec' && seenBy(c, a)) pens.push({ ...seen, kind: 'dhold', who: c.i, side: 1 }); moves.push({ tt: t, kind: 'grab', by: c.i, of: a.i }); return; } } /* (missed his grab: the route's ground stands) */ // (beaten, the cover grabs him: the ground not given up, if nobody sees it)
    if (s.res === 'win') { c.trail = Math.min(5, c.trail + gain(a, c) * k * T.routeSep); if (c.job === 'man') { c.state = 'k'; c.beatTo = t + rec(c) * (0.6 + s.by); } } /* (GM-14c beaten at the break, a man cover stumbles: the ground is what his legs lose meanwhile) */
    else if (s.res === 'rev') { c.trail = -1; if (c.job === 'man') c.jumpTo = t + rec(c); } /* (he read it: sits on it ahead of him) */
    else if (s.res === 'nil') { if (m === 'pow' && stage === 'release' && !c.press) a.beatTo = t + 0.35 * c.ef.pow; else c.trail = Math.max(0, c.trail - gain(c, a) * k * T.routeSep); }
    if (s.res === 'win' || s.res === 'rev') moves.push({ tt: t, kind: s.res === 'win' ? 'open' : 'jumped', by: c.i, of: a.i, m: s.m });
  }
  // GM-13l a lane for the passer on the move, from him on the angle to the line at w: a gap he fits through (no body of his
  // own side in it, out of the reach of a man in a block: his arms are free, GM-47), and no man after him (GM-13m: the
  // rush, blocked or not, the spy, a man in coverage who has seen him go; the rest are on their men and zones) who gets to any yard of
  // it first, each on his own sprinter's curve with his arms out (GM-45a). Met past the line, he has his yards
  function laneTo(a, w) {
    const p1 = [0, w], sd = p1[0] - a.d, sw = p1[1] - a.w, len = hyp(sd, sw); if (len < 0.5) return true;
    for (const x of A) { if (x === a || t < x.downTo || !(x.side === a.side || x.eng)) continue; const k = ((x.d - a.d) * sd + (x.w - a.w) * sw) / (len * len); if (k <= 0 || k > 1.2) continue;
      const off = hyp(x.d - (a.d + sd * k), x.w - (a.w + sw * k)); if (off < (x.side === a.side ? body(a) + body(x) : body(a) + reachOf(x, a))) return false; }
    const chasers = D.filter((x) => x.job === 'rush' || x.job === 'free' || x.job === 'spy' || onQB(x)), lag = (x) => Math.max(0, (x.downTo ?? 0) - t, x.state === 'k' ? (x.beatTo ?? 0) - t : 0, x.eng && x.eng.kind !== 'sack' ? rec(x) : 0); /* (a man on the ground or turned round counts too, from when he is up and going again) */ /* (a rusher in a block counts too, from when he can get off it: his recovery, PE-3) */
    const as = (x, sk) => ({ d: x.d, w: x.w, vd: x.vd, vw: x.vw, ef: x.in(sk), fh: x.fh, fw: x.fw, state: 'r', nm: x.nm }), me = as(a, 'carrying'), them = chasers.map((x) => [x, as(x, 'chasing')]); /* (the race as it will be run: him with the ball, them chasing it: those PASTs' speeds) */
    for (let y = 0; y <= Math.ceil(len); y++) { const k = Math.min(1, y / len), q = [a.d + sd * k, a.w + sw * k], l = len * k; let u = DT; /* (from where he stands: a man in reach of him now is in the way) */ while (groundTo(me, q, u) < l && u < 6) u += DT;
      if (them.some(([x, c]) => hyp(q[0] - x.d, q[1] - x.w) - reachOf(x, a) - body(a) <= groundTo(c, q, Math.max(0, u - lag(x))))) return false; }
    return true;
  }
  // PE-1 the passer's ways out of the pocket, six of them: up the field either side of the rush (forward left, right),
  // out the side (left, right), or back and round (rolling out the back, left, right). Each is a path; its margin is
  // how much sooner he gets to its every yard than any man after him (the lane test's race, GM-13l: a man in a block
  // from when he can get off it, PE-3), or −9 when a body is in the way of it
  function raceOf(a, P) {
    const chasers = D.filter((x) => x.job === 'rush' || x.job === 'free' || x.job === 'spy' || onQB(x) || x.eng?.kind === 'passrush'), lag = (x) => Math.max(0, (x.downTo ?? 0) - t, x.state === 'k' ? (x.beatTo ?? 0) - t : 0, x.eng && x.eng.kind !== 'sack' ? rec(x) : 0);
    const as = (x, sk) => ({ d: x.d, w: x.w, vd: x.vd, vw: x.vw, ef: x.in(sk), fh: x.fh, fw: x.fw, state: 'r', nm: x.nm }), me = as(a, 'carrying'), them = chasers.map((x) => [x, as(x, 'chasing'), lag(x)]);
    let from = [a.d, a.w], gone = 0, m = 9;
    for (const p1 of P) { const sd = p1[0] - from[0], sw = p1[1] - from[1], len = hyp(sd, sw); if (len < 0.3) { from = p1; continue; }
      for (const x of A) { if (x === a || t < x.downTo || !(x.side === a.side || x.eng)) continue; const k = ((x.d - from[0]) * sd + (x.w - from[1]) * sw) / (len * len); if (k <= 0 || k > 1) continue;
        if (hyp(x.d - (from[0] + sd * k), x.w - (from[1] + sw * k)) < (x.side === a.side ? body(a) + body(x) : body(a) + reachOf(x, a))) return -9; }
      for (let y = 1; y <= Math.ceil(len); y++) { const k = Math.min(1, y / len), q = [from[0] + sd * k, from[1] + sw * k], l = gone + len * k; let u = DT; while (groundTo(me, q, u) < l && u < 6) u += DT;
        for (const [x, c, lg] of them) { const gap = hyp(q[0] - x.d, q[1] - x.w) - reachOf(x, a) - body(a); let v = 0; while (v < u + 2 && gap > groundTo(c, q, Math.max(0, v - lg))) v += DT; m = Math.min(m, v - u); } }
      gone += len; from = p1; }
    return m;
  }
  function exitsOf(a) {
    const out = [], W = (w) => clamp(w, 1, WID - 1);
    for (const sd of [-1, 1]) for (const [kind, pts] of [['up', [[a.d + 1.5, a.w + sd * 1.2], [a.d + 3, a.w + sd * 2]]], ['side', [[a.d + 0.5, a.w + sd * 3], [a.d + 1, a.w + sd * 6]]], ['back', [[a.d - 1.5, a.w + sd * 2], [a.d - 1.5, a.w + sd * 5], [a.d, a.w + sd * 7]]]]) {
      const P = pts.map(([d, w]) => [d, W(w)]); out.push({ kind, sd, pts: P, to: P.at(-1), margin: raceOf(a, P) }); }
    return out.sort((x, y) => y.margin - x.margin);
  }
  // PE-2 the pocket's feel: a read of the rush round him (in a block or not) in an area wider than his reach, wider the
  // better he reads (its speed how far out he picks it up, its technique how true): some passers hear it coming
  // GM-28g the check before the throw: a man in his feel (PE-2) who would be on him (his reach) within tSet seconds
  function onHim(a, tSet) { return D.some((x) => t >= x.downTo && (x.job === 'rush' || x.job === 'free' || x.eng?.kind === 'passrush') && dist(x, a) < feelOf(a, x) && Math.max(0, dist(x, a) - reachOf(x, a) - body(a)) / Math.max(0.1, closing(x, a)) <= tSet + DT); }
  function feelOf(a, x) { const R = a.in('reading'); return Math.max(meetAt(x, a), (closing(x, a) + closing(a, x)) * react(a), reachOf(x, a) + body(a) + (T.feelBase ?? 1) + (T.feelArc ?? 3) * 0.5 * (R.spd + R.tec)); }
  function qb(a) {
    if (threw) { a.state = 's'; go(a, a.d, a.w, 0.3); return; }
    if (car === a) return;
    const depth = a.depth, home = a.launchW ?? a.home[1], set = a.d <= depth + 0.3 && (a.launchW != null || Math.abs(a.w - home) < 1 && spdOf(a) < 1.5); /* (GM-33d set: at his depth and planted, not still going back) */ /* (a boot or a sprint: his eyes up and reading as he goes, on the move to the edge) */
    a.state = 'p'; // (GM-33 in the pocket: facing down the field, the ball up ready to throw)
    if (!set) { go(a, depth, a.launchW != null ? a.w + (home - a.w) * 0.3 : home, 1, a.launchW == null); return; } /* (GM-33d the last step the plant: he pulls up at his depth, not past it) */ /* (a boot: back first, then out) */
    // GM-33c the plant: the drop's last step is the plant, and the first read is made on the way back, ready by it (the
    // steps are the timing of the first route): his reads start from the moment he plants, not a clock of their own
    if (a.plant == null) { a.plant = t; if (!a.hot && !P.screen && !P.hail && a.at) { const gap = a.at[1] - a.at[0]; a.at = [Math.min(a.at[0], t), Math.min(a.at[0], t) + gap]; } }
    // GM-33 set, he moves in the pocket away from the men closing on him (a step up from the edge rush, a slide away from
    // a man pushing the pocket in), never far from his spot; on a screen, backing away from the back's side to draw the
    // rush on past him
    if (a.pend) { /* (GM-28g readying a throw: his feet are the plant's, below) */ }
    else if (a.launchW != null && Math.abs(a.w - home) > 1 && !a.loose) go(a, depth, home, 0.85); /* (GK-39 on the move out to the launch point, his eyes up the field) */
    else if (P.screen) go(a, depth - 3, a.home[1] - (RB.outSign || 1) * 2, 0.6);
    else if (!a.escaped && (() => { // GM-13b the pocket caving in from the inside with an edge not held: he gets out that way
      const near = (x) => !x.eng && t >= x.downTo && (x.job === 'rush' || x.job === 'free'), inside = D.some((x) => near(x) && Math.abs(x.w - a.w) < 1.8 && dist(x, a) < 2.6) || D.some((x) => x.eng?.kind === 'passrush' && hyp(x.eng.c[0] - a.d, x.eng.c[1] - a.w) < 1.6);
      if (!inside) return false;
      for (const sd of [1, -1]) { const held = D.some((x) => t >= x.downTo && (near(x) || x.eng?.kind === 'passrush') && Math.sign(x.w - a.w) === sd && Math.abs(x.w - a.w) >= 1.5 && dist(x, a) < 6);
        if (!held && hyp(a.w + sd * 6 - MID, 0) < WID / 2 - 2) { const ex = exitsOf(a).find((e) => e.margin > 0); if (!ex) return false; /* (PE-1 no way out open: he stays in it) */ a.escaped = true; a.loose = true; a.outSd = ex.sd; a.exit = ex; moves.push({ tt: t, kind: 'escape', by: a.i, of: a.i, m: ex.kind }); return true; } }
      return false; })()) { const to = a.exit?.pts[0] ?? [a.d + 1, a.w + a.outSd * 6]; go(a, to[0], to[1], 1); }
    else if (a.slide && t < a.slide.t) go(a, a.slide.d, a.slide.w, 0.6); /* (GM-13i a step or two away from it, for the next look) */
    else { let pd = 0, pw = 0; for (const x of D) { if (t < x.downTo) continue; const px = x.eng?.c ? { d: x.eng.c[0], w: x.eng.c[1] } : x, l = hyp(px.d - a.d, px.w - a.w); if (l > 4.5 || !(x.job === 'rush' || x.job === 'free' || x.eng?.kind === 'passrush')) continue; const k = (4.5 - l) / 4.5 / (l || 1); pd += Math.max(0, a.d + reachOf(x, a) - px.d) * k; /* (round the edge: no further up the field than his reach in front of the passer) */ pw -= (px.w - a.w) * k; }
      /* (GM-13p the pocket: he never gives ground back from his set; pressure round the edge, level with him or behind, he
         steps up away from it into the cup; pressure in front of him, he slides along the pocket away from it) */
      go(a, clamp(a.d + pd * 1.5, depth, depth + 2.5), clamp(a.w + pw * 1.5, home - 3, home + 3), 0.45, true); }
    if (P.hail && t >= a.at[0]) { const r = recv.filter((x) => x.pts).sort((x, y) => y.d - x.d)[0], ez = r.pts.at(-1); throwTo(r, 0.15, [Math.min(goal + 8, ez[0]), (ez[1] + MID) / 2]); if (thr) for (const x of recv) if (x.pts) x.adjust = thr.to.slice(); return; } // (the heave: up for grabs in the end zone, all of them going for it)
    if (P.screen && RB.route && RB.rt >= (RB.pts?.length ?? 1) - 1 && D.some((x) => !x.eng && t >= x.downTo && (x.job === 'rush' || x.job === 'free') && dist(x, a) < Math.max(meetAt(x, a), (closing(x, a) + closing(a, x)) * react(a)))) { if (a.eng) release(a.eng); rushOn = null; throwTo(RB, 0.3); return; } /* (GK-45 the screen's rusher let through: the back out to his spot, the ball out to him before the rusher gets there) */
    if (P.screen && t >= a.at[0] && RB.route) { if (a.eng) release(a.eng); rushOn = null; throwTo(RB, a.eng ? 0.5 : 0); return; } // (the screen: it goes out with them on him, that is the point of it)
    // the rush on him (GM-13): a rusher free and in reach is a matchup; read right he steps up or gets out
    { const r = D.find((x) => !x.eng && t >= x.downTo && t >= x.beatTo && (x.job === 'rush' || x.job === 'free') && dist(x, a) < reachOf(x, a) + body(a)); if (r) { if (rushOn && live.includes(rushOn)) join(rushOn, r); else { rushOn = engage('sack', r, [a]); return; } } } // (a second man there: in on him together)
    if (a.eng) { a.pend = null; return; }
    // PE-2 the pocket's feel: a read (the feel table) of each man coming at him in the area round him (feelOf: wider than
    // his reach, wider the better he reads), a man free or one driving his block back at him (a block held where it is
    // is no pressure), once a man. Read in time he does what his read says: steps up away from it, slides along the
    // pocket away from it, gets out by the best way open (PE-1), or hangs in; read late, a beat later; misread, nothing
    if (!P.screen && !P.hail && !a.pend && !a.loose && a.d < 0) {
      const fx = D.filter((x) => t >= x.downTo && (x.job === 'rush' || x.job === 'free' || x.eng?.kind === 'passrush') && !(a.felt ||= new Set()).has(x) && dist(x, a) < feelOf(a, x) && (!x.eng || closing(x, a) > 1)).sort((p, q) => dist(p, a) - dist(q, a))[0];
      if (fx) { a.felt.add(fx); const ttc = Math.max(0, dist(fx, a) - reachOf(fx, a) - body(a)) / Math.max(0.1, closing(fx, a)), s5 = situ(a, 'feel', clamp(react(a) / Math.max(1e-3, ttc), 0, 1));
        moves.push({ tt: t, kind: 'feel', by: fx.i, of: a.i, res: s5.res, m: s5.m });
        if (s5.res !== 'rev' && s5.m !== 'tec') a.feelDo = { m: s5.m, x: fx, at: t + (s5.res === 'win' || s5.res === 'through' ? 0 : rec(a)) }; } }
    if (a.feelDo && t >= a.feelDo.at && !a.loose) { const { m, x } = a.feelDo; a.feelDo = null; const l = dist(a, x) || 1, away = Math.sign(a.w - x.w) || (a.w < MID ? 1 : -1);
      const ex = m === 'spd' ? exitsOf(a).find((e) => e.margin > 0) : null;
      if (ex) { a.escaped = true; a.loose = true; a.outSd = ex.sd; a.exit = ex; moves.push({ tt: t, kind: 'escape', by: a.i, of: a.i, m: ex.kind }); return; }
      const edge = x.d <= a.d + 1.5 || Math.abs(x.w - a.w) > 2; /* (round the edge, level with him or behind: up is away from it; in front of him: along) */
      if (m === 'pow' && edge) { a.slide = { d: clamp(a.d + 2, a.depth - 1, a.depth + 3), w: a.w + away * 0.5, t: t + rec(a) }; moves.push({ tt: t, kind: 'stepup', of: a.i }); return; }
      a.slide = { d: clamp(a.d + ((a.d - x.d) / l) * 0.5, a.depth - 1.5, a.depth + 2.5), w: clamp(a.w + away * a.sh * 3, 2, WID - 2), t: t + rec(a) }; moves.push({ tt: t, kind: 'awaystep', of: a.i, res: 'feel' }); return; }
    // GM-13g under duress: a free rusher he sees (in his look) coming at him, or a block pushed into him (the rusher in it
    // in reach of him), before he is hit: his way out of it is a matchup (duress), once for each man. His play: power,
    // tuck it and run; agility, spin or juke the man; speed, throw to his read now; technique, the check-down. Won, done
    // well; turned round on him, a throw goes off worse than a hurried one and a run is the rusher's (on him); nothing in
    // it, a throw goes away and a run is still in it
    if (!P.screen && !P.hail && !a.pend && a.d < 0 && (a.dRead ?? -1) !== (a.rStep ?? 0)) { const du = D.filter((x) => t >= x.downTo && (x.job === 'rush' || x.job === 'free' || x.eng?.kind === 'passrush') && dist(x, a) < Math.max(meetAt(x, a), (closing(x, a) + closing(a, x)) * react(a))).sort((p, q) => dist(p, a) - dist(q, a))[0]; /* (GM-13k a rusher in the pocket: inside where a tackler going the way he is going commits to him (his arms with his momentum, or the two closing inside the passer's reaction, GM-45e); one check, then a read, then another while it is there, till he throws, is down, or is over the line running) */
      if (du) { a.dRead = a.rStep ?? 0; pressOn(du);
        // GM-13j feeling the pressure is a check of the passer against the situation, not against the rusher: what is
        // coming at him, as it stands (a prop: its number the share of his reaction the pressure leaves him, how soon it
        // is on him against how quickly he reacts). Nothing he decides does anything to the rusher, who goes on doing
        // whatever he is doing. Won, the call works as he meant it; nothing in it, it costs him a beat; turned, it was the
        // wrong call
        const ttc = Math.max(0, dist(du, a) - reachOf(du, a) - body(a)) / Math.max(0.1, closing(du, a)), v = clamp(react(a) / Math.max(1e-3, ttc), 0, 1);
        const s4 = situ(a, 'duress', v), m = s4.m, won = s4.res === 'win' || s4.res === 'through', turned = s4.res === 'rev', beats = won ? 1 : 2;
        moves.push({ tt: t, kind: 'duress', by: du.i, of: a.i, res: s4.res, m });
        const readR = a.reads[Math.min(a.readN, a.reads.length - 1)];
        const throwable = (r) => r && (r.route || r.job === 'scramble' || r === RB), later = (k) => { if (a.readN < a.reads.length && a.at[a.readN] != null) a.at[a.readN] = Math.max(a.at[a.readN], t + rec(a) * k); };
        const lose = () => { if (a.readN < a.reads.length) { a.readN++; later(1); } };
        // power, tuck it: out of the pocket a little way, still a passer, his next look on the move a beat or two on
        if (m === 'pow') { a.loose = true; { const ex = exitsOf(a)[0]; a.exit = ex.margin > 0 ? ex : null; a.outSd = a.exit?.sd ?? (Math.sign(a.w - du.w) || 1); } a.lookAt = t + rec(a) * beats; if (turned) lose(); moves.push({ tt: t, kind: 'tuck', of: a.i, res: s4.res }); return; }
        // agility, away from it: a step (his own shoulders' width) away from the pressure, the read he is on after it
        if (m === 'agi') { const l = dist(a, du) || 1, st = a.sh * 2; a.slide = { d: clamp(a.d + ((a.d - du.d) / l) * st, a.depth - 1.5, a.depth + 2.5), w: clamp(a.w + ((a.w - du.w) / l) * st, 2, WID - 2), t: t + rec(a) }; later(beats); if (turned) lose(); moves.push({ tt: t, kind: 'awaystep', of: a.i, res: s4.res }); return; }
        // speed, spooked: the throw to the read he is on, whatever is there: won, clean; nothing in it, hurried; turned, off
        if (m === 'spd' && throwable(readR)) { throwTo(readR, won ? 0 : turned ? 2 : 1); return; }
        // technique, he stays in it and keeps reading: won, on time; nothing in it, a beat later; turned, the read he
        // was on is gone. Through his reads the throw-away takes its place (GM-13h), only with the drive not on the
        // line; with it on the line, his last look is the man underneath
        if (a.readN >= a.reads.length) { if (awayOk(a)) { throwAway(); return; } return; } /* (PC-4 through his reads, the check-down the last of them: nobody left to throw to beside them; away, or he holds it) */
        if (turned) lose(); else if (!won) later(1); return; } }
    // MX-1 a read made, the throw goes when he is ready: his reading's power how soon (a man on him meanwhile, it is gone)
    // GM-28g set the feet: readying the throw he plants (he means to stop where he is: his footwork's plant, GM-40, his
    // running skill's agility), and the ball goes when he is ready and set. Ready but still moving, he checks the pocket
    // (the men in his feel, PE-2): a man who would be on him before he could be set, he lets it go as he is, on the move
    if (a.pend) { const pd = a.pend, v = spdOf(a), set = v < (T.moveAt ?? 1);
      a.planting = !set; if (!set) { const l = v || 1; go(a, a.d + (a.vd / l) * 0.2, a.w + (a.vw / l) * 0.2, 1, true); }
      if (t >= pd.at && (set || onHim(a, v / moOf(a).turn))) { a.pend = null; a.planting = false; a.planted = set; throwTo(pd.r, pd.hurry); }
      return; }
    // out of the pocket (GM-13): on the move away from the nearest man after him, toward the sideline and up; behind the
    // line he can still throw (to whoever is open, the receivers coming back to him); room ahead, or past the line, he
    // tucks it and runs
    if (a.loose) {
      const chaser = D.filter((x) => !x.eng && t >= x.downTo && (x.job === 'rush' || x.job === 'free' || x.job === 'spy')).sort((x, y) => dist(x, a) - dist(y, a))[0];
      const out = a.w > MID ? 1 : -1, away = chaser && dist(chaser, a) < 5 ? Math.sign(a.w - chaser.w) || out : out, lat = a.escaped ? 5 : 2.5;
      // GM-13l out of the pocket he is a runner: the lane up the field with the fewest free men in it (as a carrier reads
      // his lanes, GM-9b), or none of those open, back and out the side of the pocket to find one; his eyes still down the
      // field (his looks slower the faster he goes)
      const EX = exitsOf(a); /* (PE-1 his ways out, each by the race; he keeps the one he is on while it holds) */
      { const cur = a.exit && EX.find((e) => e.kind === a.exit.kind && e.sd === a.exit.sd), pick = cur && cur.margin > 0 && !(EX[0].margin > cur.margin + 0.5) ? cur : EX[0]; a.exit = pick;
        const nx = pick.pts.find((p) => hyp(p[0] - a.d, p[1] - a.w) > 1) ?? [pick.to[0] + (pick.kind === 'back' ? 0 : 2), pick.to[1]]; a.state = 'r'; go(a, nx[0], nx[1]); } // (GM-13f still looking to throw: not flat out, eyes down the field) // (escaped: he runs for it; a broken play in the pocket: he slides and resets)
      drillOn();
      a.lookAt ??= t + rec(a) * (1 + Math.min(1, spdOf(a) / vmax(a))); /* (on the move, his first look down the field a beat after he gets going) */ const looks = t >= a.lookAt; if (looks) a.rStep = (a.rStep ?? 0) + 1; if (looks) a.lookAt = t + rec(a) * (1 + Math.min(1, spdOf(a) / vmax(a))); // (GM-13f on the move he looks down the field a beat at a time, the beat longer the faster he goes)
      const laneW = [0, -2, 2, -4, 4, -6, 6, -8, 8].map((dw) => clamp(a.w + dw, 1, WID - 1)).find((w) => laneTo(a, w)), room = laneW != null; /* (GM-13l his lanes to the line: straight up, or on the angle to a gap either side; PE-1's ways out are how he moves till one opens) */
      const prog = a.reads?.length ? [...a.reads.slice(Math.min(a.readN, a.reads.length)), ...a.reads.slice(0, Math.min(a.readN, a.reads.length))] : recv, open = looks && prog.filter((x) => x && (x.job === 'route' || x.job === 'scramble') && openOf(x, true) && (!room || ahead(a, x) > 0 && x.d > 0))[0]; /* (PC-4 on the move he keeps his progression: the first man open in it from the read he was on, the check-down last) */ /* (GM-13n a lane to the line in front of him: he throws only to a man open past the line, else he takes the lane) */
      if (open && a.d < 0) { const hu = chaser && dist(chaser, a) < 3 ? 0.6 : a.escaped ? 0.35 : 0.1; if (onHim(a, spdOf(a) / moOf(a).turn)) { a.planted = false; throwTo(open, hu); } else ready(a, open, hu); return; } /* (GM-28g on the run too: no man on him before he could be set, he plants and throws; else as he is) */ // (on the run with a man on him, the throw suffers; set in the pocket with time, it does not)
      if (a.d >= -0.2 || room) { becomeCarrier(a); if (room) a.scrLane = laneW; moves.push({ tt: t, kind: 'scramble', of: a.i }); return; } /* (GM-13l the lane he saw: he hits it, as a back hits an open hole) */
      if (t > (a.at?.[1] ?? 2) + rec(a) * 4 && awayOk(a)) throwAway(); /* (GM-13h with the drive on the line he keeps looking: no throw-away) */ // (GM-31 nothing there, and no room: out of bounds with it, as long after his reads as his own clock runs: a few of his reactions and turns) // (nothing there, and no room: out of bounds with it)
      return;
    }

    const n = a.readN, r = a.reads[n], NR = a.reads.length;
    if (n >= 2 && n < NR && a.at[n] == null) a.at[n] = a.at[n - 1] + Math.max(rec(a), a.at[1] - a.at[0]); // (PC-4 a read past the second: a beat after the one before, as the second after the first)
    // GM-13f eyes or feet: a read is made at the pace he is standing still, slower the faster he is moving (moving at a
    // fraction of his top speed, the read comes on that much later)
    if (n < NR && t < a.at[n]) a.at[n] += DT * Math.min(1, spdOf(a) / vmax(a));
    // GM-33 one thing a beat: a man closing on him when a read comes up takes that beat (his rush against the passer):
    // won, the rush lands; nothing in it, the read is gone, skipped for the next; read, he reads it with the man on him (a
    // worse throw); turned round, he steps away from it and reads clean
    if (n < NR && t >= a.at[n] && a.rushBeat !== n) { const pr = D.filter((x) => !x.eng && t >= x.downTo && t >= x.beatTo && (x.job === 'rush' || x.job === 'free') && dist(x, a) < reachOf(x, a) + body(a) + spdOf(x) * react(a) * 2).sort((x, y) => dist(x, a) - dist(y, a))[0];
      if (pr) { a.rushBeat = n; const s2 = duel(pr, a, 'sack'); moves.push({ tt: t, kind: 'rushbeat', by: pr.i, of: a.i, res: s2.res });
        if (s2.res === 'win' || s2.res === 'through') { rushOn = engage('sack', pr, [a]); return; }
        if (s2.res === 'nil') { a.readN++; if (n + 1 < NR) a.at[n + 1] = Math.max(a.at[n + 1] ?? 0, t + rec(a)); return; }
        a.hurried = s2.res === 'hold'; } }
    if (n < NR && t >= a.at[n]) { a.rStep = (a.rStep ?? 0) + 1; /* (a read made: the pocket can be felt again) */
      // (GK-2 on third down the sticks matter: his first read is the man whose route gets past them, if he is open)
      const short = ctx.down >= 3 && n === 0 && r?.pts && r.pts.at(-1)[0] < ctx.togo - 0.5 && recv.some((x) => x !== r && x.pts && x.pts.at(-1)[0] >= ctx.togo && openOf(x));
      if (short) { const x = recv.find((y) => y !== r && y.pts && y.pts.at(-1)[0] >= ctx.togo && openOf(y)); ready(a, x, a.hurried ? 1 : 0); moves.push({ tt: t, kind: 'read', of: x.i, n }); return; }
      // MX-5 the read is a matchup: the passer reading the route against its cover (its disguise): read, he sees it as it
      // is; escaped, he is not sure (a beat more, once, then on); countered, he is fooled: sees it the other way
      // RD-1 the read is the passer against the picture (a prop): read, he sees it as it is; unsure, a beat more (once);
      // turned round, he sees it the other way (GM-13d: a covered man seen open only where a zone baits his second read)
      const truth = !!(r && r.route && openOf(r)); let sees = truth, pic = null;
      if (r && r.route) { pic = pictureOf(r); const s3 = situ(a, 'pread', pic.v); moves.push({ tt: t, kind: 'readr', by: pic.x?.i ?? -1, of: r.i, res: s3.res, v: r2(pic.v) });
        if (s3.res === 'rev') sees = !truth && pic.x?.job === 'zone' && n === 1; else if (s3.res !== 'win' && s3.res !== 'through' && !(a.unsure ??= {})[n]) { a.unsure[n] = true; a.at[n] = t + rec(a) * 0.6; return; } }
      if (r && r.route && sees) { ready(a, r, a.hurried ? 1 : 0); moves.push({ tt: t, kind: 'read', of: r.i, n }); return; }
      // RD-3 open but he doubts it: no skip. He pump fakes at it (it moves only a man reading him) and throws it anyway, put
      // away from the man he doubted it by: a ball the receiver has to go and get
      if (truth && !sees) { pumpAt(a, r); ready(a, r, a.hurried ? 1 : 0); a.pend.at += rec(a); r.awayBall = true; moves.push({ tt: t, kind: 'doubt', of: r.i, n }); return; }
      // covered: a pump fake at it (GM-20), once; a man reading him who bites comes off it a step, and the read is looked at again
      const c = r && D.find((x) => (x.mark === r || x.zoneOn === r) && dist(x, r) < 4);
      if (c && !a.pumped) { a.pumped = true; a.state = 't'; pumpAt(a, r); return; }
      a.readN++; return; }
    // GM-13q the end of his reads is not the end of the play: back to his first read and through them again, a beat a read,
    // the receivers done with their routes into the scramble drill (GM-13r); in the pocket till the pressure moves him
    // (the duress check: tuck it, a step away) or he escapes. Nothing is forced to the last read
    // At the end of them his call, a check against the pocket as it stands (the duress check's own table and prop: how
    // soon the nearest rusher is on him against how quickly he reacts; nobody near, nothing in it): power, tuck it and
    // go; agility, out of the pocket on the move, still a passer; speed or technique, stay in it and back to his first
    // read (speed at once, technique a beat on). Turned round on him, the call costs him a beat
    if (n >= 2) { a.cycle = (a.cycle ?? 0) + 1; drillOn(); moves.push({ tt: t, kind: 'drill', of: a.i, n: a.cycle });
      const du = D.filter((x) => t >= x.downTo && (x.job === 'rush' || x.job === 'free' || x.eng?.kind === 'passrush')).sort((p2, q2) => dist(p2, a) - dist(q2, a))[0];
      const ttc = du ? Math.max(0, dist(du, a) - reachOf(du, a) - body(a)) / Math.max(0.1, closing(du, a)) : 99, s4 = situ(a, 'duress', clamp(react(a) / Math.max(1e-3, ttc), 0, 1)), m = s4.m, beat = s4.res === 'rev' ? rec(a) : 0;
      moves.push({ tt: t, kind: 'endreads', of: a.i, res: s4.res, m });
      if (m === 'pow' || m === 'agi') { a.loose = true; a.escaped = m === 'agi' ? false : a.escaped; a.outSd = du ? Math.sign(a.w - du.w) || 1 : (a.w > MID ? 1 : -1); a.lookAt = t + rec(a) + beat; moves.push({ tt: t, kind: m === 'pow' ? 'tuck' : 'outpocket', of: a.i, res: s4.res }); return; }
      a.readN = 0; a.unsure = {}; a.rushBeat = null; const gap = Math.max(rec(a), (a.at[1] ?? 0) - (a.at[0] ?? 0)), first = t + (m === 'spd' ? react(a) : rec(a)) + beat; a.at = [first, first + gap]; }
  }
  // GM-13r the scramble drill: every receiver done with his route has a second one built in: off a deep route (its last
  // point ten yards or more down the field) he comes back down his stem toward the passer, outside; off a shorter one he
  // crosses the field at his depth, the way the passer is moving (the far side, with the passer set). → each a new read
  // RD-6 the cover's counter-punch, as his call asks it: a zone man reads the passer as part of his job; a man-to-man one
  // when the route lets him (his man sitting, slowed, or done with it). A read takes time, at a rate by his technique,
  // and while he reads his legs are slower on his man (less so the better his technique): read too long and he loses
  // the route. Made, it is a check against what the passer gives away (eyes on this man, set to throw: plenty; eyes
  // elsewhere: little): read, he has the route's timing (sits on it, breaks as the ball leaves); turned round, he bites
  function coverRead(a, r) { a.rdSlow = 1;
    if (threw || isRun || !QB || QB.loose || car || (a.dreadT != null && t < a.dreadT)) { a.reading = false; return; }
    const ask = a.job === 'zone' || (r && (r.job === 'scramble' || spdOf(r) < 0.4 * vmax(r)));
    if (!ask) { a.reading = false; a.rdP = 0; return; }
    const tec = a.in('reading').tec; a.reading = true; a.rdSlow = 1 - (T.readCost ?? 0.45) * (1 - tec); a.rdP = (a.rdP ?? 0) + (DT / (rec(a) * 2)) * (0.5 + tec);
    if (a.rdP < 1) return;
    const mine = (x) => !!x && (x === r || x === a.mark || x === a.zoneOn), look = QB.reads?.[QB.readN], set = !!QB.pend && mine(QB.pend.r), v = set ? 0.15 : mine(look) ? 0.35 : 0.7;
    const s2 = situ(a, 'dread', v); moves.push({ tt: t, kind: 'dread', by: a.i, of: QB.i, res: s2.res, v });
    a.rdP = 0; a.reading = false; a.rdSlow = 1; a.dreadT = t + rec(a) * 2;
    if (s2.res === 'win' || s2.res === 'through') { a.readWon = QB.pend?.r ?? look ?? r; if (a.job === 'man' && a.readWon === a.mark) a.jumpTo = t + react(a) + rec(a); }
    else if (s2.res === 'rev') { a.readWon = null; a.fooledT = t; a.state = 'k'; a.beatTo = t + rec(a); } }
  // RD-5 the scramble drill is a read: a receiver done with his route (or with the passer on the move) reads for room,
  // a beat at a time: the spots round him (and where he is), scored by the room there (how far the nearest man is from
  // it, after what he can make up in a beat) and whether the passer can see it and throw to it (nobody across the line
  // between them; in front of him, inside his look). A check against how crowded it is: read, the best; nothing in it,
  // where he is; turned round, the next best
  function spaceRead(a) {
    if (a.adjust && ball.flight) { go(a, a.adjust[0], a.adjust[1]); return; }
    if (a.spaceT == null || t >= a.spaceT) { a.spaceT = t + rec(a) * 2;
      const cand = [[0, 0], ...[3, 5].flatMap((R) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [R * Math.cos((k * Math.PI) / 4), R * Math.sin((k * Math.PI) / 4)]))].map(([dd, dw]) => [a.d + dd, clamp(a.w + dw, 1, WID - 1)]).filter(([d2], k) => k === 0 || (d2 >= QB.d + 2 && d2 <= goal + 9)); /* (where he is always counts) */
      const score = ([d2, w2], stay) => { let room = 6; for (const x of D) { if (x.job === 'rush' || x.eng && x.eng.kind !== 'route') continue; const l = hyp(x.d - d2, x.w - w2) - reachOf(x) - groundTo(x, [d2, w2], 0.6); if (l < room) room = l; }
        const qd = d2 - QB.d, qw = w2 - QB.w, ql = hyp(qd, qw) || 1; let lane = 0; for (const x of D) { const u = ((x.d - QB.d) * qd + (x.w - QB.w) * qw) / (ql * ql); if (u > 0.15 && u < 0.95 && Math.abs(((x.d - QB.d) * qw - (x.w - QB.w) * qd) / ql) < 1.2) lane++; }
        return room - 2 * lane - (ql > lookOf(QB) * 2.5 ? 3 : 0) - (w2 < 2 || w2 > WID - 2 ? 1 : 0) + (stay ? 0.5 : 0) + 0.05 * Math.min(qd, 15); };
      const sc = cand.map((c2, k) => [c2, score(c2, k === 0)]).sort((p2, q2) => q2[1] - p2[1]), best = sc[0], v = clamp(1 - Math.max(0, best[1]) / 6, 0.02, 0.98), s2 = situ(a, 'space', v);
      a.spaceTo = s2.res === 'win' || s2.res === 'through' ? best[0] : s2.res === 'rev' ? (sc[1] ?? best)[0] : [a.d, a.w]; moves.push({ tt: t, kind: 'space', of: a.i, res: s2.res }); }
    go(a, a.spaceTo[0], a.spaceTo[1], 1, true); }
  // (done with his route: at its end; a route that runs on (the go, the post, the crosser) is never done, it keeps going)
  function routeDone(x) { return x.job === 'route' && !!x.pts && x.rt >= x.pts.length - 1 && !RUN_ON.has(x.rname) && hyp(x.d - x.pts.at(-1)[0], x.w - x.pts.at(-1)[1]) < 1; }
  function drillOn() { for (const x of recv) if (x.job === 'route' && x.rt >= (x.pts?.length ?? 1) - 1 && !RUN_ON.has(x.rname) && x.pts && hyp(x.d - x.pts.at(-1)[0], x.w - x.pts.at(-1)[1]) < 1) { /* (done with his route: at its end; a route that runs on (the go, the post, the crosser) is never done, it keeps going) */ x.job = 'scramble'; } }
  function ready(a, r, hurry) { a.pend = { r, hurry, at: t + 0.3 * (1 - a.in('reading').pow) }; a.state = 't'; }
  // GM-12d the snap is the offence's: it knows the count, so it is off with the ball, and every defender moves when he
  // sees it move (his reaction: his PAST in reading). A man down at the line (and a rusher) can only be off with it by
  // guessing the count: his reading against the passer's cadence (the 'check' shoot): won, he times it and goes with the
  // ball; turned round on him (a hard count), he is caught leaning and late; else he goes on his reaction. A man already
  // moving at the snap (in motion with his man) carries on; on a kick nobody waits.
  function getOff(x) { if (kick || hyp(x.vd || 0, x.vw || 0) > 1 || !QB) { x.goAt = 0; return; }
    if (dl.includes(x) || x.job === 'rush') { const c = trial([x], [QB], 'check', 'reading', 'passing'); x.goAt = c.res === 'win' ? 0 : c.res === 'rev' ? react(x) * 1.6 : react(x); if (c.res === 'win') moves.push({ tt: t, kind: 'jump', by: x.i }); }
    else x.goAt = react(x); }
  function defenceJob(a) {
    a.state = 'r';
    if (a.goAt == null) getOff(a);
    if (t < a.goAt && !a.eng) { a.state = 's'; go(a, a.d, a.w, 0.2); return; } // (GM-12d in his stance till he sees the ball move, or has guessed the count)
    if (car && !isRun && !a.eng && !(car === QB && (a.job === 'man' || a.job === 'zone') && !onQB(a))) { const [cd, cw] = a.pos === 'CB' || a.pos === 'S' || a.pos === 'FS' || a.pos === 'SS' ? levCut(a, car) : cut(a, car); go(a, cd, cw); return; } // (caught, or the quarterback away: all after him, the backs keeping their leverage)
    // the ball in the air: the coverage breaks on it once he sees it out (GM-14), to where it is coming down
    const f = ball.flight; if (f && f.r && !a.eng && t >= f.t0 + (a.brk ?? react(a))) { if (canContest(a, f, t)) { go(a, f.to[0], f.to[1]); return; } go(a, f.to[0], f.to[1]); return; } /* (GM-49c every defender who sees it out goes for it: to the spot if he can get a hand there before it comes down, GM-31, else on the angle to where the catch will be, to tackle him) */ // (GM-25 the ball his target once it is in the air, if he can get there before it comes down, GM-31)
    // a run (GM-15): the second level reads the handoff and fits a moment after it, the safeties come down, the corners shed their
    // man once it is a run; the back's first step is what they read, so a counter's fake pulls them the wrong way
    // (play action: the backers bite on the fake handoff the same way, till they see the back has nothing)
    const fooled = P?.fake && (a.bite ?? 0) > t && !threw;
    if ((isRun || fooled) && poss === 0 && (a.job === 'man' || a.job === 'zone' || a.job === 'spy')) {
      const lb = lbs.includes(a), sf = sfs.includes(a), wait = lb && !P?.fake ? (a.onIt ? 0 : react(a) * (1 + (2 * dist(a, BC)) / lookOf(a))) : (BC.handAt ?? 0.6) + (a.onIt ? 0 : react(a) * (1 + (2 * dist(a, BC)) / lookOf(a))), ref = car || BC; /* (GM-15c a backer reads run off the snap (the line's run steps, the back's first steps), on his reaction, not after the handoff; a safety waits to see it handed off) */
      if ((a.bite ?? 0) > t && P.counter) { go(a, a.d, a.home[1] - ((BC.hole ?? w0) - w0) * 0.6, 0.8); return; } // (bitten on the counter: a step the wrong way)
      if (fooled) { go(a, Math.max(0.5, a.d - 2), BC.w, 0.8); return; } // (bitten on the fake: up toward the line, away from his drop)
      if (t < wait) { go(a, a.home[0] - (lb ? 0.3 : 0), a.home[1] + (ref.w - w0) * 0.5 + ref.vw * 0.25, 0.6); return; }
      // GM-15a a backer fits the gap: to where the back's way meets the line (his path read, looked at again every tick),
      // a yard on his own side of it, to meet him in it; his way round the blocks is go()'s (round any blocker he is not
      // going for). The gap filled by one of his own already there, the back not coming to it, or the runner through the
      // line: he searches and pursues, the angle to the runner
      if (lb && !(car && car.d > 0.3)) { const vd2 = Math.max(0.6, ref.vd), hw = clamp(ref.goW ?? ref.committed ?? ref.w + ref.vw * Math.max(0, -ref.d) / vd2, 1, WID - 1), /* (GM-15b the gap the back is reading, the one he is going for, read off him: his eyes and his feet) */
          filled = D.some((x) => x !== a && !x.eng && t >= x.downTo && Math.abs(x.w - hw) < body(x) + body(a) && x.d > -0.5 && x.d < 2);
        if (!filled && Math.abs(hw - a.w) < 8) { go(a, Math.max(0.4, Math.min(a.d, 1)), hw); return; } }
      const [cd, cw] = lb ? cut(a, ref) : levCut(a, ref); go(a, cd, cw); return;
    }
    switch (a.job) {
      case 'spy': { // (GM-20 the passer's shadow: five yards off him, across with him; out of the pocket, after him unless he bit)
        if (car) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; }
        if (QB.loose && (a.bite ?? 0) <= t) { const [cd, cw] = cut(a, QB); go(a, cd, cw); return; }
        go(a, QB.d + 5.5, QB.w, 0.8); return; }
      case 'rush': case 'free': {
        if (car && car !== QB) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; } // (a run, or the ball out: after the ball)
        if (isRun && !car && t > react(a) + 0.15) { go(a, Math.max(0.4, Math.min(a.d, 1)), a.gap ?? a.home[1] + (w0 - a.home[1]) * 0.2, 0.7); return; }
        if (a.gap != null && !threw && !car && !a.thru && t < 1.05 + react(a)) { if (a.d > -1) { go(a, -1.8, a.gap); return; } a.thru = true; } // (GK-17b a designed rush: through his gap, a yard and a half past the line, then at the passer; it had stopped at the line, walking an end in along it into the tackle's set: docs/GRIDIRON-LEVERAGE-PROPOSAL.md) // (GM-9e a run read: the line plays its gap, an end squeezes and keeps the edge, rather than rushing a passer who has handed it off)
        if (a.arcTo != null && !threw) { if ((a.d - a.arcTo) * sign() > 0) { go(a, a.arcTo, clamp(QB.w + a.arcOut * Math.max(2.4, Math.abs(a.w - QB.w)), 1, WID - 1)); return; } a.arcTo = null; } // (PC-5 on round the arc till he is past the passer's depth, then in)
        if (a.spinTo != null && !threw) { if (t < a.spinTo) { go(a, a.d, clamp(a.w + a.spinW * 2, 1, WID - 1)); return; } a.spinTo = null; } // (PC-5 out of the spin going across, a beat before he comes back at him)
        if ((a.p.el ?? 0.5) > 0.5) { const x = O.find((y) => !y.eng && t >= y.downTo && dist(y, a) < 2.5 && (y.d - a.d) * (QB.d - a.d) + (y.w - a.w) * (QB.w - a.w) > 0); if (x) { go(a, QB.d, QB.w + (a.w >= x.w ? 1.6 : -1.6)); return; } } // (elusive: round the man in the way)
        // GM-12b an end rushes the edge: up the field round the outside of his man to the passer's depth, then bends the
        // corner in on him; the men inside go straight at him, pushing the pocket
        if ((a.pos === 'DE' || isEdge(a)) && !threw && a.d > QB.d + 1.2) { const sd = Math.sign(a.w - QB.w) || 1, bl = O.find((y) => y.target === a && y.job === 'pro' && !y.eng) || line.slice().sort((p2, q2) => Math.abs(p2.w - a.w) - Math.abs(q2.w - a.w))[0], wide = Math.max(2.4, isEdge(a) && bl ? (bl.home[1] - QB.w) * sd + body(bl) + body(a) : 0); go(a, QB.d + 0.4, QB.w + sd * wide); return; } /* (GM-12h the edge rushes round the outside of the man set against him: up the field outside his shoulder to the passer's depth, then in) */
        go(a, QB.d, QB.w); return; }
      case 'man': { // on his man, trailing him by what the routes have won (GM-14); a run and he comes up to it
        const r = a.mark; if (car && car !== QB || onQB(a)) { a.rdSlow = 1; const [cd, cw] = contain(a, car || QB); go(a, cd, cw); return; } /* (GM-13m the passer on the move: after him only once he has seen it) */
        coverRead(a, r);
        if (r.job === 'pro' && !r.check && t > react(a) * 2 && !a.gd && (a.gd = true) && trial([r], [a], 'check', 'blocking', 'reading').res === 'rev') { // (MX-15 he reads the man staying in through and ahead of it: he comes; only not fooled, he stays with his job)
          a.job = 'rush'; moves.push({ tt: t, kind: 'greendog', by: a.i, of: r.i }); return; } // (GM-22 his man stays in to block: he comes after the passer himself, the green dog)
        // GM-14c he runs with his man on his own legs, seeing him a reaction late (where the man was then, and how he was
        // going: where he reads him to be now); a man who has just beaten him at a break (state 'k') loses the ground his
        // stumble costs; one who jumped the route sits on it ahead of him. Leverage by the technique: press, on him and
        // inside; trail, on his hip underneath (two deep over him); off, his cushion over him till the man eats it
        const lag = react(a), h = (r.hist || []).find((x) => x[0] >= t - lag - 1e-6) || [t, r.d, r.w, r.vd, r.vw], pd = h[1] + h[3] * (t - h[0]), pw = h[2] + h[4] * (t - h[0]), ins = Math.sign(MID - r.w) || 1;
        if (a.press && !a.pressDone && r.route && (r.job === 'route' || r.job === 'scramble')) press(r, a);
        const over = r.job !== 'route' && r.job !== 'scramble' ? Math.max(r.d + 1.5, a.home[0] - 2) : -99;
        const depth = a.jumpTo > t ? pd + r.vd * lag : a.tech === 'trail' && pd > a.d ? pd - 0.5 : a.press ? pd + 0.4 : Math.max(pd + 0.4, Math.min(a.home[0] + t * 1.5, pd + (a.cush ?? Math.max(0.5, a.home[0] - r.home[0])))); /* (off: backpedalling, never more than his cushion over him) */
        go(a, Math.max(over, depth), clamp((a.jumpTo > t ? pw + r.vw * lag : pw) + ins * 0.6, 1, WID - 1)); return; } // (a man not running a route, coming at him to block: he stays over the top of him, and is run off with him)
      case 'zone': {
        if (car && (isRun ? t > 0.6 : car !== QB) || onQB(a)) { a.rdSlow = 1; const [cd, cw] = contain(a, car || QB); go(a, cd, cw); return; } /* (GM-13m the passer on the move: after him only once he has seen it, else his zone) */
        coverRead(a, a.zoneOn);
        // the area: the deepest threat in a deep one (wide: a third or a half of the field), the nearest in an underneath one
        // (GM-24 a deep one keeps a hat on top of everything in his half of the field, the whole of it if he is the only
        // one deep: whoever is deepest there, not only who runs into his spot)
        const deepZ = a.zone[0] >= 12, rad = deepZ ? 14 : 7;
        const U = D.filter((y) => y.job === 'zone' && (y.zone[0] >= 12) === deepZ).sort((x, y) => x.zone[1] - y.zone[1]), k = U.indexOf(a), floor = Math.min(...D.filter((y) => y.job === 'zone' && y.zone[0] >= 12).map((y) => y.zone[0]), a.zone[0] + T.carryYds);
        const lo = k > 0 ? (U[k - 1].zone[1] + a.zone[1]) / 2 : 0, hi = k >= 0 && k < U.length - 1 ? (U[k + 1].zone[1] + a.zone[1]) / 2 : WID; /* (GM-24c the deep men split the width between them, a half each for two, thirds for three, quarters for four, the whole of it for one, and so do the underneath men: each has from halfway to the man inside him to halfway to the man outside him, the outside men to the sideline, and everything under the deep help) */
        const hatOn = (r) => D.some((y) => y !== a && (y.job === 'man' && y.mark === r || y.job === 'zone' && y.zone[0] >= 12 && y.zoneOn === r));
        const inZ = (r) => (deepZ ? r.w >= lo && r.w < hi : U.length > 1 ? r.w >= lo && r.w < hi && r.d < floor : hyp(r.d - a.zone[0], r.w - a.zone[1]) < rad); /* (GM-24b a deep man's area is his width of the field at every depth: the deepest man in it, wherever he is, is his) */
        const inArea = a.help && a.help.job === 'route' && inZ(a.help) ? a.help : ((M) => (!deepZ && U.length > 1 && M.some((r) => !hatOn(r)) ? M.filter((r) => !hatOn(r)) : M))(recv.filter((r) => (r.job === 'route' || r.job === 'scramble') && inZ(r))).sort((x, y) => (deepZ || U.length > 1 ? y.d - x.d : dist(x, a) - dist(y, a)))[0]; /* (GM-24c deep to short: the deepest in his area first, under him what is left; an underneath man leaves one a deep man already has a hat on to him, and takes the next) */ // (helping over the top: his man first)
        if (a.readWon && a.readWon !== a.zoneOn && (a.readWon.job === 'route' || a.readWon.job === 'scramble') && inZ(a.readWon)) { a.zoneOn = a.readWon; a.trail = 0.3; } /* (RD-6 read: he sits on the route the passer is going to) */
        else if (inArea && a.zoneOn !== inArea) { a.zoneOn = inArea; a.trail = Math.max(0.6, dist(a, inArea) * 0.4); }
        // (GM-24 an underneath man carries a vertical out of his area up to the deep help, unless someone comes into it under him)
        const carry = !deepZ && a.zoneOn && a.zoneOn.d > a.zone[0] && a.zoneOn.d < a.zone[0] + T.carryYds && Math.abs(a.zoneOn.w - a.zone[1]) < rad + 4 && !recv.some((r) => r !== a.zoneOn && r.job === 'route' && inZ(r) && r.d < a.zone[0] + 2);
        if (a.zoneOn && !carry && !inZ(a.zoneOn) && hyp(a.zoneOn.d - a.zone[0], a.zoneOn.w - a.zone[1]) > rad + 3) a.zoneOn = null;
        // a deep area keeps everything in front of him (over the top of the deepest in it); an underneath one sits under his man
        if ((a.bite ?? 0) > t && a.zone[0] >= 12) { const r = a.zoneOn || recv[0]; go(a, Math.max(4, r.d - 1), r.w, 0.8); return; } // (bitten on the stem: he comes down on it, and the route goes over him)
        if (a.zoneOn) { const r = a.zoneOn; if (a.zone[0] >= 12) go(a, Math.min(goal + 9, Math.max(a.zone[0], r.d + Math.max(0, r.vd) * (react(a) + (QB ? 0.3 + dist(QB, r) / (T.zip + T.zipArm * QB.p.arm) : 1)) + reachOf(a))), (r.w + a.zone[1]) / 2 * 0.3 + r.w * 0.7); /* (GM-24b never to a spot: deeper than the deepest, by his cushion, from where he lined up) */ /* (GM-51a the deepest of the deep: over the deepest in his area by as far as that man runs while a ball thrown over him now is in the air and he sees it out, so nothing goes over his head) */ else go(a, Math.max(r.d + 0.6 - a.trail * 0.3, U.length > 1 ? Math.min(a.zone[0], a.home[0] + t * 4) : -99), r.w); } /* (GM-24c he sinks to his area's depth as the passer drops and keeps it: over a route at that depth or past it, never coming up under one in front of him till the ball goes) */ else go(a, a.zone[0] + (a.zone[0] >= 12 ? Math.min(6, t * 3) : 0), a.zone[1]); return; } // (GM-24 deep: he bails as the play goes, and stays a cushion over the deepest, by how fast he is coming)
      default: go(a, a.d, a.w); a.state = 's';
    }
  }
  // ---------- a step settled (GM-2 … GM-8) ----------
  function settle(mu, s) {
    const a = mu.a, b = mu.rs[0], tag = (kind) => moves.push({ tt: t, kind, by: b.i, of: a.i, m: s.m, kn: mu.kind, n: mu.as.length + mu.rs.length });
    // (OS-2r each blocker's steps in a block: won, lost, and downhill, at the second level; the count only, the play is not touched)
    if (mu.kind === 'runblock' || mu.kind === 'climb' || mu.kind === 'stalk' || mu.kind === 'passrush') { const offA = a.side === 0, ow = s.res === 'win' || s.res === 'through', ol = s.res === 'rev';
      for (const x of offA ? mu.as : mu.rs) { const bk = (x.bk ||= [0, 0, 0, 0]); bk[0]++; if (offA ? ow : ol) bk[1]++; if (offA ? ol : ow) bk[2]++; if (mu.kind !== 'passrush' && x.d > 2) bk[3]++; } }
    switch (mu.kind) {
      case 'runblock': case 'climb': case 'stalk': { // the blockers move him off the ball; he gets off them (GM-8)
        const W = ground(mu, s), d0 = b; /* (MX-23 a run block that nobody wins stays on: a block sustained is the blocker's job done, so it does not part them) */
        if (W === 'E' && past(mu)) { flagHold(a, d0); release(mu); d0.free = true; for (const x of mu.as) { x.state = 'k'; x.beatTo = t + rec(x) * 0.8; } tag('shed'); return; } // (GM-8a turned round, he has the ground and the next roll, still in the block: free only once out of the blocker's reach)
        // (GM-9i an escape: nobody won it; he gets off the block, but the block has moved him: away from the gap the line
        // is securing, by the move the blocker was making, as far as the blocker's number in it moves him against his
        // own (their PAST, as every ground is), and he needs his reaction (his own) to get going again; the blocker free to find the next man)
        if (!W && mu.as.length === 1 && (s.res === 'nil' || s.res === 'hold') && d0.side === 1) { /* (GM-47 an escape parts them, whatever the block) */ /* (MX-23b off a man who is not between him and the ball: one in the way takes wins to get through) */ /* (a double he only holds stays on him: GM-9h) */ const away = Math.sign(d0.w - holeW()) || (mu.side >= 0 ? 1 : -1), hb = holdOf(mu.as, s.m), x = (s.m === 'pow' ? T.gPow : s.m === 'spd' ? T.gSpd : T.gAgi) * hb * (1 - (s.m === 'pow' ? T.powHold : s.m === 'spd' ? T.spdHold : T.agiHold) * (d0.ef[s.m] ?? 0.5)); /* (by their PAST in the blocker's move: his number moving the man, the man's own holding his ground, as every ground is) */
          const fit = spotIn(mu, a); release(mu); if (s.m === 'pow') d0.d += sign() * x; else d0.w = clamp(d0.w + away * x, 0.5, WID - 0.5); d0.free = true; d0.beatTo = t + react(d0) * (s.res === 'nil' ? 1.2 : 0.8); tag('escape'); /* (GM-49b after the escape and its ground: is his blocker, where the block had him, still between him and the ball? Then going to the ball he must get round him or through him: they meet again, a new block. If not, he is off it, his way to the ball open) */ if (inWay(a, d0, fit)) { a.bumped?.delete(d0); d0.bumped?.delete(a); } else { for (const x2 of mu.as) { (x2.bumped ??= new Map()).set(d0, t); (d0.bumped ??= new Map()).set(x2, t); } moves.push({ tt: t, kind: 'offblock', by: d0.i, of: a.i }); } return; }
        { const up = ladder(mu, s); /* (GM-47 the wrestle: staggered on the second rung, flattened only on tired legs; the defender with the upper hand and the ball in his reach gets his arm on him from the block) */
          if (up?.who === 'a' && up.tier >= 2) { tag('stagger'); if (flattened(d0)) { release(mu); d0.downTo = t + rec(d0) * 2; d0.beatTo = t + rec(d0) * 2.6; d0.state = 'd'; if (a.side === 0) a.job = 'climb'; tag('pancake'); return; } }
          if (up?.who === 'b' && car && car !== QB && !car.eng && car.side !== d0.side && dist(d0, car) < meetAt(d0, car)) { release(mu); d0.offBlock = t; tackleOn(d0); moves.push({ tt: t, kind: 'armtackle', by: d0.i, of: car.i }); return; } }
        if (mu.drive <= -1.5 && !mu.drove) { mu.drove = true; tag('drove'); } // (driven back a yard and a half: the hole is there)
        if (car && ahead(car, { d: mu.c[0] }) < -3) { release(mu); if (a.side === 0) a.job = 'climb'; } // (the play is past them)
        return;
      }
      case 'passrush': { // the rusher against the protection: past them, he is free at the quarterback; reversed, stoned
        // GM-12j a pass block is not an aggressive block: an escape leaves the rusher in front of his man, a bit of ground
        // to the better man in the move (GM-12k, in ground()); the rusher's bits go beside the blocker, and once all of him
        // is beside the blocker's reach he is free. Only a counter (his win) gets him through
        const W = ground(mu, s), pro = mu.rs; /* (GM-12k an escape's ground by the stat, ground() above; he goes free only once all of him is beside the blocker's reach, past()) */ if (!W && past(mu)) { const hold = flagHold(pro[0], a); if (hold) { mu.side *= 0.5; return; } release(mu); a.job = 'free'; a.beatBy = b.i; tag('beat'); return; } /* (beside him by escapes: free, the blocker not turned round, only to take up his angle again) */ // (MX-23 an escape disengages them: free if he then keeps clear of the blocker; formerly: only once the blocker is no longer between him and the passer: run past him, round the edge)
        // GM-13e the passer in his reach from the block (pushed back into his lap, or the rusher working round to him): the
        // rusher goes for him from the block, his rush against the passer; got him, he is on him (the rush on the passer,
        // GM-13), the blocker still on his hip; missed, his play was not on the blocker, who has him for a step his own way
        if (!KX && !threw && !car && t >= QB.downTo && dist(a, QB) < reachOf(a, QB) + body(QB)) { pressOn(a);
          const s2 = duel(a, QB, 'sack'); moves.push({ tt: t, kind: 'reachqb', by: a.i, of: QB.i, res: s2.res, m: s2.m });
          if (s2.res === 'win' || s2.res === 'through') { release(mu); for (const x of pro) { x.state = 'k'; x.beatTo = t + rec(x) * 0.6; } if (rushOn && live.includes(rushOn)) join(rushOn, a); else rushOn = engage('sack', a, [QB]); return; }
          const m2 = pick(pro[0], 'blocking'); ground(mu, { res: 'rev', m: OPP[m2], by: clamp(Math.abs(holdOf(pro, m2) - a.ef[m2]) + 0.15, 0.05, 0.6) }); return; }
        if (W === 'E' && past(mu)) { const hold = flagHold(pro[0], a); if (hold) { mu.along = Math.min(mu.along, 0); mu.side *= 0.5; return; } release(mu); a.job = 'free'; a.beatBy = pro[0].i; for (const x of pro) { x.state = 'k'; x.beatTo = t + rec(x) * 1.2; } landRush(a, pro[0], s.m); tag('beat'); return; } // (past him: the slower to turn are the longer left behind)
        { const up = ladder(mu, s); /* (GM-47 the wrestle: the rusher driving his man back on the second rung (into the passer's lap: GM-13e above); the blocker staggering him, flattened only on tired legs: stoned) */
          if (up?.who === 'a' && up.tier >= 2) tag('stagger');
          if (up?.who === 'b' && up.tier >= 2 && flattened(a)) { release(mu); a.state = 'd'; a.beatTo = t + rec(a) * 1.8; a.downTo = t + rec(a) * 2; tag('stoned'); return; } }
        return;
      }
      case 'sack': { // the rushers on the quarterback (GM-13): he wants out of it, they want him down
        const W = ground(mu, s), prog = () => (b.reads?.length ? [...b.reads.slice(Math.min(b.readN, b.reads.length)), ...b.reads.slice(0, Math.min(b.readN, b.reads.length))] : recv), open = () => prog().filter((x) => x && (x.job === 'route' || x.job === 'scramble') && x.route && openOf(x))[0]; /* (PC-4 a hand on him: the first man open in his progression from the read he was on) */
        if (W === 'H' && (s.res === 'win' || s.res === 'through' || s.res === 'rev')) { const strip = s.m === 'agi' && trial([a], [b], 'secure', 'defending', 'passing').res === 'win'; /* (the swipe won: and the ball, if he cannot hold it) */ release(mu); rushOn = null; if (strip) { fumble(b, a); tag('strip'); return; } car = b; b.state = 'd'; b.downTo = t + 2; for (const x of mu.as) { x.state = 'd'; x.downTo = t + 2; hitOn(x); } tk = a; tag('sack'); moves.at(-1).all = mu.as.map((x) => x.i); endPlay('sack', a); return; } // (all of them down on him together: one pile)
        if (s.res === 'rev' || (W === 'E' && past(mu))) { release(mu); rushOn = null; for (const x of mu.as) { x.state = 'k'; x.beatTo = t + rec(x) * 1.3; } b.loose = true; b.escaped = true; tag(s.res === 'rev' ? 'escape' : 'stepup'); const sp = D.find((x) => x.job === 'spy'); if (sp) check(b, sp, 'escape', 'spy'); return; } // (read him: he is out of it, and on the move (qb): the spy reads it or bites)
        // a hand on him, one man: he gets rid of it to the open man if there is one; held long enough, anywhere. Two or
        // more on him: no throw, he is going down unless he wins it
        if (mu.as.length > 1) return;
        const o = open(); mu.n = (mu.n || 0) + 1; if (o || (mu.n >= 3 && awayOk(b))) { release(mu); rushOn = null; if (o) throwTo(o, 1); else throwAway(); tag('hurry'); } /* (GM-13h held: away only through his reads with the drive not on the line; else he fights on in it) */
        return;
      }
      case 'tackle': { // GM-10: the tacklers on the runner; he wants through, they want him down
        const r = b, W = ground(mu, s);
        if (W === 'E' && (s.res === 'rev' || past(mu)) && holds(a, r)) { r.state = 'w'; mu.along = Math.min(mu.along, 0); return; } // (GM-32 a tackler stronger in it than the runner does not let go: still wrapped)
        // (MX-26 a low tackle from in front answered by his agility is a hurdle: over him, then the landing against gravity;
        // a quick man lands running, a slower one loses his momentum)
        if (mu.tk2 === 'tackle' && !mu.sure && s.m === 'spd' && s.c === 'agi' && (s.res === 'rev' || s.res === 'hold')) { /* (GM-10c no hurdle out of a sure tackle: his momentum is gone) */ release(mu); for (const x of mu.as) { x.state = 'd'; x.downTo = t + 0.9; } moves.push({ tt: t, kind: 'hurdle', by: a.i, of: r.i, m: 'agi', miss: true }); if (keepFeet(r, 'agi', a)) { const keep = clamp(0.4 + 0.6 * r.ef.agi, 0.4, 1); r.vd *= keep / 0.55; r.vw *= keep / 0.55; } return; }
        if (W === 'E' && (s.res === 'rev' || past(mu))) { release(mu); const m = s.res === 'rev' ? OPP[s.m] : s.m; for (const x of mu.as) { const flat = m === 'pow' || mu.dive || s.m === 'spd'; /* (GM-31e a man who went for the legs, or dove, is on the grass and has to get up) */ x.state = flat ? 'd' : 'k'; x.downTo = flat ? t + (mu.dive ? 1.1 : 0.9) : -1; x.beatTo = t + rec(x) * 2; } /* (GM-31e a dive that misses leaves him on the grass) */ moves.push({ tt: t, kind: MOVE_NAMES.carry[m], by: a.i, of: r.i, m, miss: true }); if (MOVE_NAMES.carry[m] === 'spin') { r.vd = 0; r.vw = 0; } else if (MOVE_NAMES.carry[m] === 'cut') { const sd = r.w >= a.w ? 1 : -1; r.cutTo = { d: a.d + sign() * (body(a) + body(r)), w: clamp(a.w + sd * (reachOf(a, r) + body(a) + body(r)), 0.5, WID - 0.5), of: a, t: t + 1.5 }; } /* (GM-46f a spin is a whole turn on his feet: it costs him all his way, and his power has to get it back) */ if (s.m === 'spd' || mu.dive || mu.ground) keepFeet(r, mu.dive ? s.m : mu.ground ? 'pow' : mu.tk2 === 'tackleBehind' ? 'spd' : mu.tk2 === 'tackleSide' ? 'agi' : 'pow', a); return; } /* (MX-26a clipped at the legs on the way out of it: his feet against gravity) */ // (made to miss: a stiff arm leaves him on the grass, a cut or a spin turning round)
        if (mu.ground && W !== 'H') { release(mu); keepFeet(r, 'pow', a); return; } // (GM-10d from the grass he cannot hold him: not won, it is the runner's feet against gravity)
        if (W !== 'H' || s.res === 'nil') { r.state = 'w'; return; } // (wrapped up and still going: the ground goes by power, a step at a time)
        if (!mu.dive && !mu.whole && !mu.sure && !mu.ground && (mu.phase ?? 0) === 0 && mu.as.length === 1) { mu.phase = 1; r.state = 'w'; moves.push({ tt: t, kind: 'wrapped', by: a.i, of: r.i, m: s.m }); return; } // (MX-8 two phases: the first won is a hold of him (wrapped, still going); the second puts him down)
        release(mu);
        if (s.m === 'spd' && (mu.tk2 === 'tackleSide' || mu.tk2 === 'tackleBehind')) { r.d += sign() * fallFwd(r); r.state = 'd'; r.downTo = t + 3; for (const x of mu.as) { x.state = 'd'; x.downTo = t + 1; } tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, with: mu.as.slice(1).map((x) => x.i), /* (WN-6 the others on him: an assisted tackle) */ of: r.i, m: 'spd', trip: true }); endPlay('tackle', a); return; } /* (MX-26a a trip won is a man down: the tackle was won) */ // (MX-26 the trip: his balance against gravity; down, he still falls forward)
        const strip = (s.m === 'agi' || s.m === 'pow') && trial([a], [r], 'secure', 'tackling', 'carrying').res === 'win'; // (MX-21 a strip or a hit won: the ball out only if he loses the fight for it)
        if (strip) { fumble(r, a); moves.push({ tt: t, kind: 'strip', by: a.i, of: r.i }); return; }
        if (s.m === 'pow' && a.disc < 0.5 && trial([a], [r], 'grab', 'tackling', 'carrying').res === 'win' && seenBy(a, r)) pens.push({ ...seen, kind: 'mask', who: a.i, side: a.side });
        if (ctx.dclock !== 'keep' && Math.min(r.w, WID - r.w) < T.pushOut * (ctx.dclock === 'stop' ? 1.8 : 1) && s.m !== 'spd') { r.w = r.w < MID ? -0.4 : WID + 0.4; r.state = 'r'; tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, of: r.i, m: s.m, out: true }); endPlay('oob', a); return; } // (by the sideline: driven out of bounds)
        // down: a big hit stops him where he stands or drives him back; a wrap-up or a dive, he falls forward by his power
        const hp = holdOf(mu.as, 'pow'), low = s.m === 'spd' || mu.dive, rs = hyp(r.vd, r.vw), len = heightOf(r.p) / 36, edge = clamp((capIn(r, 'carrying')[s.m] - capIn(a, 'tackling')[s.m]) * T.downEdge, 0, 1), fall = mu.sure ? len * edge : s.m === 'pow' && mu.tk2 !== 'tackleBehind' && mu.tk2 !== 'tackleSide' ? -T.gPow * hp * (1 - T.powHold * r.ef.pow) * (0.6 + s.by) : (reachOf(a, r) + len) * edge; /* (GM-10e down: the roll decided it, his number in the move against the tackler's (frames on) decides how far on: none when the tackler's is the more; at most his own length in a sure tackle, the tackler's reach and his length in any other; a big hit head on still drives him back) */ // (GM-36a a hit head on drives him back (the ball at his forward progress); any other way down, he falls forward as far as the speed he still had carries him in the fall, never more than his own length)
        r.d += sign() * fall;
        // GM-39 going down with it, the ball reached or kept: a man with the line to gain or the goal line within his
        // arm's length on the way down reaches for it by his aggression (the less elusive the readier) against how much it
        // decides (the goal line and fourth down most, third down some, else never) reaches it out past his body
        // for the ground; the men on him go for it (their tackling against his carrying: the ball kept, as at the passer's arm): won, it
        // comes loose where he reached it; else the ground is his. Anyone else, or with nothing in reach, tucks it and
        // goes down on it (the coaches' rule: reach only when it decides something)
        if (poss === 0 && r.side === 0) { const arm = 0.6 + 0.3 * r.ef.agi, line = Math.min(ctx.togo ?? 99, goal), short = line - r.d, need = line === goal || (ctx.down ?? 1) >= 4 ? 0.35 : (ctx.down ?? 1) === 3 ? 0.2 : 0, will = 1 - (r.p.el ?? 0.5) + need; /* (his aggression, the less elusive the more, and how much the ground decides: the goal line and fourth down most) */
          if (short > 0 && short <= arm && need > 0 && will > 0.45) { const st = trial(mu.as, [r], 'secure', 'tackling', 'carrying'); r.d += arm; moves.push({ tt: t, kind: 'reach', by: a.i, of: r.i, lost: st.res === 'win' }); // (the ball kept out there: a matchup of its own, as the strip at the passer's arm is)
            if (st.res === 'win') { fumble(r, a); moves.push({ tt: t, kind: 'strip', by: a.i, of: r.i }); return; } } }
        r.state = 'd'; r.downTo = t + 3; for (const x of mu.as) { x.state = 'd'; x.downTo = t + 2; } tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, of: r.i, m: s.m, hit: s.m === 'pow', low, sure: mu.sure || undefined, v: Math.round(Math.max(rs, mu.v0 ?? 0) * 10) / 10, edge: Math.round(edge * 100) / 100, dif: Math.round((capIn(r, 'carrying')[s.m] - capIn(a, 'tackling')[s.m]) * 100) / 100, len: Math.round(heightOf(r.p) / 36 * 100) / 100, fall: Math.round(fall * 10) / 10, from: mu.tk2, n: mu.as.length, all: mu.as.map((x) => x.i) });
        // (GR-20a the pile going down rolls up a man in a block where it lands: a leg under the falling bodies)
        for (const x of A) if (x !== r && !mu.as.includes(x) && x.eng && x.state !== 'd' && hyp(x.d - r.d, x.w - r.w) < 1.3) moves.push({ tt: t, kind: 'rollup', by: a.i, of: x.i, v: Math.round(Math.max(rs, mu.v0 ?? 0) * 10) / 10 });
        endPlay('tackle', a); return;
      }
      case 'ball': { // GM-14, GM-25 the play on the ball at the catch point: the cover (one man, or two: a double) against
        // the receiver. Won by the cover: he is at the ball first, and then his catch is a second shoot (the receiver
        // still going for it, read by him: a pick; else knocked away, a pass defensed). Held: the catch, and the cover wraps him up as it comes in. Nothing in
        // it: the catch, the cover on him (a tackle starts). Turned round: the catch, the man beaten
        const f = mu.flight; release(mu);
        const f0 = mu.flight?.from ?? [QB.d, QB.w], under = a.atSpot != null && t - a.atSpot >= react(a) && hyp(a.d - f0[0], a.w - f0[1]) < hyp(b.d - f0[0], b.w - f0[1]); /* (GM-50b jumped the route: set under it a reaction or more before it came, and in front of the receiver on its way in, the receiver not getting to it past him) */
        // GM-14b the four outcomes even between them: the cover's win is his (a hand to it, knocked away; a pick only on a route
        // he jumped); held, both have it and the hands decide (the receiver's stronger: his, wrapped up as it comes; else
        // knocked away); nothing in it, the receiver's catch with the cover on him; turned round, the receiver's clean
        if (s.res === 'hold' && !holds(b, a)) { thr.by = a.i; thr.res = 'pbu'; moves.push({ tt: t, kind: 'pbu', by: a.i, of: b.i, held: true }); endPlay('inc'); return; }
        if (s.res === 'win' || s.res === 'through') { const pick = under && picks(a, b); // (GM-50b a ball the two of them both go up for: his win is a hand to it, knocked away; only a route jumped is his to catch, with his own hands)
          if (s.m === 'pow' && a.disc < 0.64 + 0.16 * (1 - (a.p.sk?.defending?.tec ?? a.p.tec ?? 0.5)) && trial([a], [b], 'interfere', 'defending', 'catching').res === 'win' && seenBy(a, b)) pens.push({ ...seen, kind: 'dpi', who: a.i, side: 1, at: f.to[0] });
          thr.by = a.i; if (pick) { thr.res = 'int'; poss = 1; becomeCarrier(a); moves.push({ tt: t, kind: 'int', by: a.i, of: b.i }); return; } thr.res = 'pbu'; moves.push({ tt: t, kind: 'pbu', by: a.i, of: b.i }); endPlay('inc'); return; }
        // (GM-17 GR-10c beaten at the catch point, or nothing in it: a worn or unskilled cover may grab him to save it, his
        // hands against the receiver's catch; won, the ball comes down, and an official who saw it throws the flag)
        if (s.res === 'nil' && a.disc < 0.64 + 0.16 * (1 - (a.p.sk?.defending?.tec ?? a.p.tec ?? 0.5)) && trial([a], [b], 'interfere', 'defending', 'catching').res === 'win') { if (seenBy(a, b)) pens.push({ ...seen, kind: 'dpi', who: a.i, side: 1, at: f.to[0] }); thr.by = a.i; thr.res = 'pbu'; moves.push({ tt: t, kind: 'pbu', by: a.i, of: b.i, grab: true }); endPlay('inc'); return; }
        catchIt(b, s.res === 'rev');
        if (s.res === 'rev') { for (const x of mu.as) x.beatTo = t + rec(x) * 1.4; return; }
        if (s.res === 'hold' && b.d < goal) { b.state = 'd'; b.downTo = t + 2; tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, of: b.i, m: s.m, n: mu.as.length, all: mu.as.map((x) => x.i), catch: true }); endPlay('tackle', a); return; } // (caught, and hit as it came in)
        for (const x of mu.as) if (!x.eng && car === b) { engage('tackle', x, [b]); break; } // (caught, a man on him already)
        return;
      }
      case 'scramble': { if (s.res === 'win' || s.res === 'rev') { ballLoose = null; poss = a.side === 0 ? poss : 1; becomeCarrier(a); if (a.side === 0) { poss = 0; endPlay('tackle'); } } return; }
      default:
    }
  }
  function tackleOn(x, reach = false, grounded = false) { if (!car || car.eng || x.eng) return; // (reach: from the edge of his reach, not square to him)
    const ram = !reach && rams(car, x); // (GM-30 the runner going at him too: two rams; no lean on either's pick)
    // (GM-10b the runner's blockers: a team-mate of his on his feet and not in a block of his own, with the tackler in his
    // reach (the man who was blocking him, or anyone there), is in the tackle on the runner's side, his own counter beside
    // the runner's, as a double team is: the runner slowed in it, not so often put down)
    const help = A.filter((y) => y !== car && y.side === car.side && !y.eng && t >= y.downTo && y.state !== 'd' && y !== QB && dist(y, x) < reachOf(y, x) + body(x)).sort((p2, q2) => dist(p2, x) - dist(q2, x)).slice(0, 2);
    const mu = engage('tackle', x, [car, ...help]); if (help.length) moves.push({ tt: t, kind: 'helps', by: help[0].i, of: x.i, n: help.length });
    // GM-10c the clean tackle: nobody of the runner's in it, the tackler not off a block within his reaction, the runner
    // coming at him and he squared to the runner (going at him, or set): a sure tackle. In it the runner's way is stopped
    // (his momentum gone but what his power over the tackler's keeps), an escape stalls him where he is, and a win puts
    // him down on the spot
    if (grounded) { mu.ground = true; mu.out = ['pow', 'spd']; moves.push({ tt: t, kind: 'grab', by: x.i, of: car.i }); return; }
    const sq = spdOf(x) < 1 || ((car.d - x.d) * x.vd + (car.w - x.w) * x.vw) / ((dist(car, x) || 1) * spdOf(x)) > 0.4;
    if (!reach && !help.length && t - (x.offBlock ?? -9) > rec(x) && tackleFrom(x, car) === 'tackle' && sq) { mu.sure = true; const keep = clamp(capIn(car, 'carrying').pow - capIn(x, 'tackling').pow, 0, 1); /* (GM-10e with their frames on them) */ car.vd *= keep; car.vw *= keep; moves.push({ tt: t, kind: 'sure', by: x.i, of: car.i }); } if (reach) mu.dive = true; if (ram) { mu.ram = true; moves.push({ tt: t, kind: 'ram', by: x.i, of: car.i, v: Math.round((spdOf(car) + spdOf(x)) * 10) / 10 }); } }
  function catchIt(r, clean) { thr.res = 'catch'; becomeCarrier(r); for (const x of O) if (x !== r && x !== QB) { if (x.eng && x.eng.kind === 'passrush') release(x.eng); x.job = 'climb'; } /* (the rest block for him) */ r.state = 'c'; if (clean) for (const x of D) if (x.mark === r || x.zoneOn === r) { x.beatTo = t + rec(x) * 1.2; x.state = 'k'; } }
  // the ball arriving (GM-14). Off him, he gets to it only by beating the throw (an adjustment: a shoot of his route
  // running against the passer's passing, worth the ground his move gets him); a ball he cannot reach falls. At the catch
  // a defender at him plays the ball (the defender the aggressor); one a few yards off must first win the ground to him
  // (a shoot, its ground against the gap) to get a hand in; nobody there, his hands decide.
  // GM-28 a defender catching it is two shoots: getting to the ball (or a hand on it), then the man it was meant for
  // still going for it (his route running against the defender's covering): the defender reads him, and has it; else
  // it is knocked down
  function picks(x, of) { const s2 = step({ kind: 'pick', as: [of], rs: [x], tb: 'catching' }); return s2.res === 'rev'; } // (GM-50a the defender's catch is his catching, not his covering: a back's hands are not a receiver's) // (MX-6 only his counter is a catch: an escape, it is knocked away)
  function intBy(x, of) { if (x.eng) release(x.eng); thr.res = 'int'; thr.by = x.i; poss = 1; becomeCarrier(x); moves.push({ tt: t, kind: 'int', by: x.i, of: of.i }); }
  function arrive(f) {
    let r = f.r;
    // GK-9 the heave comes down among them all: the receiver nearest it goes up for it against whoever is round him;
    // none of them near it, it falls to the grass or into a defender's hands
    if (P.hail && !f.tip && r) { r = recv.filter((x) => x.pts).sort((x, y) => hyp(x.d - f.to[0], x.w - f.to[1]) - hyp(y.d - f.to[0], y.w - f.to[1]))[0]; f.r = r; thr.tgt = r.i; thr.on = true; for (const x of recv) x.adjust = null;
      if (hyp(r.d - f.to[0], r.w - f.to[1]) > lookOf(r)) { const x = D.filter((y) => !y.eng && hyp(y.d - f.to[0], y.w - f.to[1]) < reachOf(y))[0]; if (x && picks(x, r)) { intBy(x, r); return; } thr.res = 'inc'; endPlay('inc'); return; }
      r.d = f.to[0]; r.w = f.to[1];
      // (a crowd under it: every hand up but the nearest defender's has its own go at batting it down)
      const crowd = D.filter((y) => !y.eng && hyp(y.d - f.to[0], y.w - f.to[1]) < reachOf(y) + body(r) + leap(y, f.to) + 0.5).sort((x, y) => dist(x, r) - dist(y, r)); // (GM-40 those there as it comes down: in reach of it with their leap, not those who could still run to it)
      const cs = crowd.length ? step({ kind: 'ball', as: crowd, rs: [r] }).res : null;
      if (cs === 'nil') { const s4 = step({ kind: 'ball', as: [r], rs: crowd }).res; if (s4 !== 'win' && s4 !== 'through') { thr.res = 'inc'; endPlay('inc'); return; } } // (GM-40 nobody batted it down: his going up for it against all their hands, off them all to the grass unless he wins it, and then the man on him for it as any catch)
      if (cs === 'win' || cs === 'through') { /* (MX-10 all of them up for it against him, one matchup, the many's numbers raised: their going up beats his, it is batted down) */ const x = crowd[0]; thr.res = 'pbu'; thr.by = x.i; moves.push({ tt: t, kind: 'pbu', by: x.i, of: r.i, n: crowd.length }); endPlay('inc'); return; } }
    if (f.tip) { const x = f.tip, s2 = step({ kind: 'ball', as: [x], rs: [QB] }); if ((s2.res === 'win' || s2.res === 'through') && picks(x, QB)) intBy(x, QB); else endPlay('inc'); return; } // (tipped: it pops up, and comes down to whoever is under it, or the grass)
    if (!r) { thr.res = 'away'; endPlay('inc'); return; }
    const far = hyp(r.d - f.to[0], r.w - f.to[1]); thr.far = Math.round(far * 10) / 10; /* (the receiver from the ball as it comes, and his last lunge for it: the route report) */ thr.grab = Math.round((reachOf(r) + body(r) + leap(r, f.to)) * 10) / 10;
    if (!thr.on || far > reachOf(r) + body(r) + leap(r, f.to)) { // (GM-31 within his reach, a body's width and his leap: his last lunge for it) // (off him, or he did not get there in time: he has to beat the throw to it)
      r.adjust = null;
      // GM-27 which way it is off him (deeper, shorter, to one side or the other) is a side the cover may be on: a defender
      // there, near where it comes down, turns from covering to catching. His catch against the receiver, who has to make
      // a play on it in defence: the defender wins it, a pick; the receiver reads it, he knocks it away; turned round,
      // the receiver makes the extra play and comes down with it; nothing in it, it falls between them
      const ox = f.to[0] - r.d, ow = f.to[1] - r.w, db = D.filter((x) => !x.eng && t >= x.downTo && hyp(x.d - f.to[0], x.w - f.to[1]) < reachOf(x) + groundTo(x, f.to, 0.2 + react(x)) && ox * (x.d - r.d) + ow * (x.w - r.w) > 0).sort((p, q) => hyp(p.d - f.to[0], p.w - f.to[1]) - hyp(q.d - f.to[0], q.w - f.to[1]))[0];
      // (GM-28 the receiver going back for it against the defender reading it: won, he is there first, and still has to
      // get to it, the adjustment below; nothing in it, it falls between them; read, the defender is there first and
      // knocks it away; turned round, he has gone from covering to catching: a pick)
      if (db) { const s3 = step({ kind: 'pick', as: [r], rs: [db] }); moves.push({ tt: t, kind: 'pick', by: db.i, of: r.i, res: s3.res, m: s3.m });
        if (s3.res === 'rev') { db.d = f.to[0]; db.w = f.to[1]; intBy(db, r); return; }
        if (s3.res === 'hold') { thr.res = 'pbu'; thr.by = db.i; moves.push({ tt: t, kind: 'pbu', by: db.i, of: r.i }); endPlay('inc'); return; }
        if (s3.res === 'nil') { thr.res = 'inc'; endPlay('inc'); return; } }
      if (far > lookOf(r)) { thr.res = 'inc'; endPlay('inc'); return; } // (GM-31 out of what he can see coming: it lands behind him)
      // (the adjustment, GM-28: won, or nothing in it, he gets there if his move covers the ground; the throw read his
      // move, it beats him to the grass; turned round, it comes off his hands, up for whoever is near)
      const s2 = step({ kind: 'adjust', as: [r], rs: [QB] }), m = s2.m, gain = m === 'spd' ? T.gSpd * r.ef.spd : m === 'agi' ? T.gAgi * r.ef.agi : m === 'pow' ? T.gPow * r.ef.pow : 0.5 * (T.gSpd + T.gAgi) * r.ef.tec;
      moves.push({ tt: t, kind: 'adjust', of: r.i, res: s2.res, m });
      if (!((s2.res === 'win' || s2.res === 'nil' || s2.res === 'hold') && gain * (0.6 + s2.by) * 2.5 >= far - 0.8)) { if (s2.res === 'rev') { const x = D.filter((y) => !y.eng && dist(y, r) < 3).sort((p, q) => dist(p, r) - dist(q, r))[0]; if (x && picks(x, r)) { intBy(x, r); return; } } thr.res = 'inc'; endPlay('inc'); return; }
      r.d = f.to[0]; r.w = f.to[1]; // (he got there)
    }
    const near = D.filter((x) => !x.eng && t >= x.downTo).map((x) => [x, dist(x, r)]).filter(([x, l]) => l < reachOf(x) + groundTo(x, [r.d, r.w], 0.2 + react(x))).sort((p, q) => p[1] - q[1])[0];
    if (near) {
      const [x, l] = near;
      let there = l < reachOf(x) + body(r) + leap(x, f.to);
      /* (GM-49c he is there or he is not: the flight was his time to get there, GM-49c) */
      if (there && thr.open) { x.beatTo = t + rec(x); there = false; } // (thrown him open: away from the man, GM-28)
      if (there) { const mu = engage('ball', x, [r], { flight: f }); const two = D.find((y) => y !== x && !y.eng && t >= y.downTo && dist(y, r) < reachOf(y) + body(r) + leap(y, f.to)); if (two) join(mu, two); mu.at = t; settle(mu, step(mu)); return; } // (a second man there too: a double at the catch point)
    }
    // (catching: nobody on the ball, it is still a catch to make: his hands against the ball as it comes, a drop when the
    // ball beats him; the harder the further he has to reach for it and with a man at his back)
    { const hard = clamp(0.3 + 0.35 * clamp((thr.far ?? 0) / Math.max(0.5, thr.grab ?? 1.5), 0, 1) + (D.some((x) => !x.eng && dist(x, r) < 3) ? 0.1 : 0), 0.15, 0.9);
      if (situ(r, 'hands', hard).res === 'rev') { thr.drop = true; moves.push({ tt: t, kind: 'drop', of: r.i }); endPlay('inc'); return; } }
    catchIt(r, false);
  }
  function fumble(r, by) { car = null; ballLoose = { d: r.d, w: r.w, h: 1, vd: r.vd * 0.6 + sign() * (1 + rng.next() * 3), vw: r.vw * 0.6 + (rng.next() - 0.5) * 6, vh: 1 + rng.next() * 2.5 }; r.state = 'd'; r.downTo = t + 1.5; for (const x of A) if (x.eng) release(x.eng); moves.push({ tt: t, kind: 'fumble', by: by.i, of: r.i }); }
  // GM-11, GM-27 a loose ball goes as a football does on grass: in the air under gravity, then off the ground every which
  // way (its points send it off at an angle, and it comes up less each time), skidding and rolling to a stop
  function roll(b) {
    if (b.vh == null) return;
    b.d += b.vd * DT; b.w += b.vw * DT;
    if (b.h > 0 || b.vh > 0) { b.vh -= T.gravity * DT; b.h += b.vh * DT;
      if (b.h <= 0) { b.h = 0; if (b.landT == null) b.landT = t; bounceOf(b); } } // (KP-11 every bounce the ball's spin against the ground: a matchup, not a die)
    else { const k = Math.max(0, 1 - T.rollDrag * DT); b.vd *= k; b.vw *= k; }
    if ((b.w < 0 || b.w > WID) && !(b.kick && b.h > 0.05)) endPlay('oob'); // (a kick in the air over the sideline is out where it comes down)
  }
  // GM-11 the loose ball: the first there (two together: a scramble) comes up with it
  function loose() {
    const near = A.filter((x) => t >= x.downTo && (ballLoose.h ?? 0) < 1.2 && hyp(x.d - ballLoose.d, x.w - ballLoose.w) < 0.8);
    if (!near.length) return;
    const o = near.find((x) => x.side === 0), d = near.find((x) => x.side === 1);
    let got = near[0];
    if (o && d) { const s = duel(d, o, 'scramble'); got = s.res === 'win' ? d : o; }
    ballLoose = null; poss = got.side === 0 ? 0 : 1; becomeCarrier(got); moves.push({ tt: t, kind: 'recover', by: got.i, side: got.side });
    if (got.side === 0) { got.state = 'd'; endPlay('tackle', null); } // (the offence falls on it: down where it is)
  }
  // GM-17 a beaten lineman holds to save it: more for the tired, the frustrated, the undisciplined; seen or not
  // A flag is thrown because an official saw it, not because it happened. The crew stand where officials stand (the
  // referee behind and beside the passer, the umpire behind the defensive line, a judge on each sideline at the line,
  // the back judge deep), each looking at his part of the field. A foul is seen by one who has it within his look (his
  // reach by his technique), within his eyes' span from where he is facing, and in clear sight: no body between him and
  // the hands, the fouling man's own body hiding them as often as anyone's. Seen, he throws it by how sharp he is.
  // GR-10a holding is not a move anyone makes: it is what a beaten blocker's hands do when his discipline has worn thin
  // (tired, frustrated, already flagged: ctx.disc), the man he had going by him. Called only if an official sees it: each
  // official looks where the ball is (the referee and the umpire at the passer or the runner, the judges across at the
  // ball), watches one thing at a time (once he has his eyes on one, the next second is that), and cannot see through
  // bodies, so what is called is mostly in the open, behind the line, near the ball.
  function flagHold(blk, def) { if (!blk || blk.side !== 0 || !def) return false; if (blk.disc >= 0.5 || blk.disc > (blk.p.disc ?? 0.5) * 0.7) return false; /* (worn: his discipline three tenths or more below his own, by his legs and his side's mood) */ if (seenBy(blk, def)) pens.push({ ...seen, kind: 'hold', who: blk.i, side: 0 }); return true; }
  function seenBy(foul, on) {
    const sp = { d: on.d + (foul.d - on.d) * 0.35, w: on.w + (foul.w - on.w) * 0.35 }; // (the hands: on the man held, just his side of him)
    const bp = car ? [car.d, car.w] : ball.flight ? [ball.flight.to[0], ball.flight.to[1]] : [QB.d, QB.w];
    for (const o of crew) {
      if ((o.busyTo ?? -1) > t) continue; // (his eyes are on something else)
      const vd = sp.d - o.d, vw = sp.w - o.w, l = hyp(vd, vw) || 1e-3; if (l > T.refLook * (0.6 + 0.4 * o.tec)) continue;
      const fd = bp[0] - o.d, fw = bp[1] - o.w, fl = hyp(fd, fw) || 1; // (looking at the ball)
      if ((vd * fd + vw * fw) / (l * fl) < Math.cos(T.refSpan)) continue; // (not where he is looking)
      let clear = true; for (const x of A) { if (x === on) continue; const u = ((x.d - o.d) * vd + (x.w - o.w) * vw) / (l * l); if (u <= 0 || u >= 1) continue; const px = o.d + vd * u - x.d, pw = o.w + vw * u - x.w; if (hyp(px, pw) < body(x) * 1.4) { clear = false; break; } /* (a body, his pads and his arms, in the way) */ }
      if (clear) { o.busyTo = t + 1; seen = { ref: crew.indexOf(o), ft: Math.round(t * 100) / 100, fd: Math.round(sp.d * 10) / 10, fw: Math.round(sp.w * 10) / 10 }; return true; } }
    return false; }
}
