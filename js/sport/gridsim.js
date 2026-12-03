// Grid Iron's play engine (docs/GRIDIRON.md, Stage 23): one snap played out on the field. Twenty-two players, each with
// a job, move every tenth of a second; every meeting of two of them is a matchup, played as Prize Packing's shoot is
// played: the aggressor picks one of four moves (power, speed, agility, technique), the reader guesses it at once. Read
// wrong, the move goes through only if the aggressor's number in it beats the reader's; read right, the reader holds, or
// reverses through the opposite move and wins outright (GM-2). The yards, sacks, picks and tackles are what the matchups
// make, and the play records where everyone was and what he was doing, so the picture plays back what happened (GM-18).
//
// Coordinates: d is yards past the line of scrimmage toward the goal the offence attacks; w is yards across, 0 the far
// sideline, WID the near one. Times are seconds from the snap. The offence's eleven are its squad places 0 … 10, the
// defence's 11 … 21 (content/gridteams.js OFFENCE, DEFENCE).
import { clamp } from '../util.js';

const hyp = (x, y) => Math.sqrt(x * x + y * y); // (Math.hypot, without its care for overflow: this runs a great many times)

export const WID = 160 / 3, MID = WID / 2;
export const MOVES = ['pow', 'spd', 'agi', 'tec'], OPP = { pow: 'agi', agi: 'pow', spd: 'tec', tec: 'spd' };
// each kind of matchup (what a win means): the matchup type (content/gridteams.js TYPES) that multiplies the four moves
// for the aggressors and for the readers, the steps to win (GM-3), the seconds a step takes; MOVE_NAMES: what each move
// is called in it
const KINDS = {
  runblock: { a: 'runblock', b: 'shed', steps: 'stepsLine', secs: 0.45 },
  passrush: { a: 'rush', b: 'protect', steps: null, secs: 0.36 }, // (its steps: the yards to the passer, needOf; inside, the rush is pushing the pocket)
  climb: { a: 'runblock', b: 'shed', steps: 'stepsClimb', secs: 0.4 },
  stalk: { a: 'runblock', b: 'shed', steps: 'stepsClimb', secs: 0.4 },
  tackle: { a: 'tackle', b: 'carry', steps: 'stepsTackle', secs: 0.3, rev: 'breakTackle' },
  route: { a: 'route', b: 'cover', steps: 'stepsRoute', secs: 0.35 },
  sack: { a: 'rush', b: 'pass', steps: 'stepsSack', secs: 0.35 },
  ball: { a: 'cover', b: 'route', steps: 'stepsBall', secs: 0.25 },
  scramble: { a: 'carry', b: 'carry', steps: 'stepsBall', secs: 0.3 },
};
export const MOVE_NAMES = {
  runblock: { pow: 'drive', spd: 'reach', agi: 'scoop', tec: 'leverage' }, passrush: { pow: 'bull', spd: 'speed', agi: 'spin', tec: 'hands' },
  tackle: { pow: 'hit', spd: 'dive', agi: 'strip', tec: 'wrap' }, carry: { pow: 'stiff', spd: 'sprint', agi: 'spin', tec: 'cut' },
  route: { pow: 'release', spd: 'stem', agi: 'break', tec: 'craft' }, sack: { pow: 'bull', spd: 'chase', agi: 'swipe', tec: 'contain' },
  pocket: { pow: 'stepup', spd: 'rollout', agi: 'slide', tec: 'getitout' }, ball: { pow: 'hit', spd: 'undercut', agi: 'rake', tec: 'highpoint' },
};
const SKILL_POS = new Set(['QB', 'RB', 'WR', 'TE']);

// ---------- the plays (GM-16) ----------
// A run: its hole (across from the ball: + toward the near sideline when it goes right), whether it fakes the other way
// first (a counter), the handoff (a toss for the sweep). A pass: the drop (yards behind the line), how many protect
// (five: the line; six: and the back; seven: and the tight end), each receiver's route ([d, across] points from where he
// lines up, across turned toward the outside of his side), its first and second read and when they come.
export const RUNS = {
  dive: { hole: 0.8, counter: false, hand: 0.55 }, divecounter: { hole: 0.8, counter: true, hand: 0.7 },
  offtackle: { hole: 3.6, counter: false, hand: 0.6 }, offtacklecounter: { hole: 3.6, counter: true, hand: 0.75 },
  sweep: { hole: 9.5, counter: false, hand: 0.45, toss: true }, sweepcounter: { hole: 9.5, counter: true, hand: 0.6, toss: true },
};
const R = { // routes, [d, out] (out: toward the near sideline of his side)
  slant: [[2, 0], [7, -5]], flat: [[1, 3], [3, 9]], go: [[6, 0], [30, 1]], hitch: [[6, 0], [5, 0]], corner: [[10, 0], [18, 7]], post: [[10, 0], [22, -7]],
  stick: [[6, 0], [6, 1]], cross: [[2, -2], [5, -22]], dig: [[12, 0], [13, -10]], out: [[10, 0], [10, 6]], wheel: [[2, 5], [20, 7]], check: [[2, -2], [4, -3]],
  screen: [[1, 3], [2, 7]], seam: [[8, 0], [26, 0]], block: null,
};
export const PASSES = {
  quick: { drop: 4, protect: 5, routes: { 2: 'slant', 3: 'slant', 4: 'flat', 5: 'stick', 1: 'check' }, reads: [2, 4], at: [1.4, 1.9] },
  stick: { drop: 5, protect: 5, routes: { 2: 'go', 3: 'hitch', 4: 'flat', 5: 'stick', 1: 'check' }, reads: [5, 4], at: [1.8, 2.4] },
  mesh: { drop: 5, protect: 5, routes: { 2: 'corner', 3: 'cross', 4: 'cross', 5: 'dig', 1: 'flat' }, reads: [3, 2], at: [2.1, 2.7] },
  smash: { drop: 6, protect: 6, routes: { 2: 'hitch', 3: 'corner', 4: 'corner', 5: 'seam', 1: 'block' }, reads: [3, 2], at: [2.3, 2.9] },
  verticals: { drop: 7, protect: 6, routes: { 2: 'go', 3: 'go', 4: 'seam', 5: 'seam', 1: 'block' }, reads: [2, 5], at: [2.8, 3.4] },
  pashot: { drop: 7, protect: 7, fake: true, routes: { 2: 'post', 3: 'dig', 4: 'go', 5: 'block', 1: 'block' }, reads: [2, 3], at: [3.0, 3.6] },
  screen: { drop: 7, protect: 5, screen: true, routes: { 2: 'go', 3: 'go', 4: 'slant', 5: 'block', 1: 'screen' }, reads: [1, 1], at: [1.1, 1.5] },
};
// which plays answer each call (GR-3's categories)
export const PLAYS_OF = { in: ['dive', 'divecounter'], out: ['offtackle', 'offtacklecounter', 'sweep', 'sweepcounter'], quick: ['quick', 'stick', 'mesh'], deep: ['smash', 'verticals'], screen: ['screen'], pa: ['pashot'] };

// ---------- one snap ----------
// A kick's return is played the same way (GM-19): ctx.kick = { kind: 'kick' | 'punt', land (the receiving side's
// yard line where he catches it, which is yl), w, los (a punt's line of scrimmage, in the receiving side's yards) },
// the receiving side's eleven as `off` (the returner first), the kicking side's as `dfn`; d counts from the catch.
// ctx: { rng, T (the tuning), play (a RUNS or PASSES name), def (the defence's call), yl (the ball's spot from the
// offence's own goal), w0 (the ball across), form ('gun' | 'under'), off: [11 players], dfn: [11 players], num(k, i):
// the edge and the legs and the mood folded in (a multiplier), lite (no tracks) }. A player: the squad's numbers
// (spd, str, agi, tec, hands, blk, rush, cov, tkl, arm, acc, …) and pos.
// → { kind, res, d, w, tt, car (the carrier's place; on the defence's side if it changed hands), tk (the tackler's), thr,
// moves (the play's matchups worth a call), pens (flags the matchups drew), poss (0: the offence has it at the end, 1:
// the defence), td (the side that scored, or -1), tracks, ball, states }
export function playSnap(ctx) {
  const { rng, T, yl, play, kick } = ctx, w0 = ctx.w0 ?? MID, goal = 100 - yl, back = -yl, isRun = !!RUNS[play], P = RUNS[play] || PASSES[play];
  const DT = 0.1, END = 30, gun = ctx.form === 'gun';
  // ---- the players: where they line up, their numbers, their jobs ----
  const A = [...ctx.off, ...ctx.dfn].map((p, i) => ({ i, side: i < 11 ? 0 : 1, p, pos: p.pos, d: 0, w: w0, vd: 0, vw: 0, job: 'set', state: 's', eng: null, free: false, downTo: -1, beatTo: -1, mark: null, trail: 0, route: null, rt: 0, zone: null, out: false }));
  const O = A.slice(0, 11), D = A.slice(11);
  for (const a of A) a.nm = ctx.num(a.side, a.i); // (his edge, legs and mood: fixed for the play)
  const side = (dw) => clamp(w0 + dw, 2, WID - 2), defc = ctx.def;
  // the offence (squad places): QB 0, RB 1, WR 2, 3, 4, TE 5, LT 6, LG 7, C 8, RG 9, RT 10
  const OF = [[gun ? -5 : -1.2, w0], gun ? [-5, w0 + 1.6] : [-7, w0], [-1, side(-17)], [-1, side(17)], [-1.6, side(-9)], [-1, side(4.6)], [-1, side(-3)], [-1, side(-1.5)], [-0.5, w0], [-1, side(1.5)], [-1, side(3)]];
  const deep = defc === 'prevent' ? 7 : 0, box = defc === 'box';
  const DF = [[1, side(-3.8)], [1, side(-1)], [1, side(1.2)], [1, side(3.8)], [4.5 + deep * 0.4, side(-5)], [4.5 + deep * 0.4, w0], [4.5 + deep * 0.4, side(5)], [6 + deep, OF[2][1]], [6 + deep, OF[3][1]], [13 + deep, side(-6)], [box ? 5 : 11 + deep, side(box ? 3 : 6)]];
  A.forEach((a, n) => { const f = n < 11 ? OF[n] : DF[n - 11]; a.d = f[0]; a.w = f[1]; a.home = f.slice(); });
  const dist = (a, b) => hyp(a.d - b.d, a.w - b.w);
  // a player's number for a move in a matchup (GM-1): the move's own number (power, speed, agility, technique), times
  // his number in the matchup's type, times his edge, legs and mood (ctx.num)
  const core = (p, m) => (m === 'pow' ? p.str : m === 'spd' ? p.spd : m === 'agi' ? p.agi : p.tec ?? 0.5);
  // (inside, a pass rush is pushing the pocket: a tackle's bull rush, not an end's race round the edge)
  const tyOf = (a, ty) => (ty === 'rush' && a.pos === 'DT' ? 'pocket' : ty);
  const num = (a, ty, m) => core(a.p, m) * (0.4 + 0.6 * (a.p.ty?.[tyOf(a, ty)] ?? 0.3)) * a.nm;
  const K = T.pickSharp;
  // ---- a matchup and its steps (GM-1 … GM-5) ----
  // One rule, whoever is in it: a matchup is the men pressing (the aggressors, as) against the men reading them (rs),
  // one or more a side, about one thing (its kind: what a win means). Each step every aggressor picks a move and every
  // reader guesses the lead aggressor's. The many against the one: if all the many took the same move and the one took
  // its opposite, he goes through them all. Else a reader who read it holds it (one on one, he may turn it round); else
  // the numbers in the move decide it, a side's best man in it counting whole and each other a part (crowdShare).
  // → { m, res: 'win' | 'nil' | 'hold' | 'rev' (the readers turned it) | 'through' (the aggressors carried it at once), by }
  const pick = (a, kind, lean = null) => rng.weighted(MOVES, (x) => num(a, KINDS[kind].a, x) ** K * (lean?.[x] ?? 1) + 1e-6);
  const guess = (b, a, kind) => { const ka = KINDS[kind].a, sharp = clamp((b.p.tec ?? 0.5) * T.readSharp, 0, 0.95), tot = MOVES.reduce((s2, y) => s2 + num(a, ka, y) ** K, 0); return rng.weighted(MOVES, (x) => (1 - sharp) * 0.25 + sharp * num(a, ka, x) ** K / tot); };
  const sideNum = (xs, sk, m) => { const v = xs.map((x) => num(x, sk, m)).sort((p, q) => q - p); return v.length ? v[0] + v.slice(1).reduce((s2, x) => s2 + x * T.crowdShare, 0) : 0; };
  const step = (mu) => {
    const { kind, as, rs } = mu, ka = KINDS[kind].a, kb = KINDS[kind].b, lead = as[0];
    const picks = as.map((x, j) => pick(x, kind, j ? null : mu.lean)), m = picks[0], reads = rs.map((b) => guess(b, lead, kind));
    if (as.length > 1 && rs.length === 1 && picks.every((x) => x === m) && reads[0] === OPP[m]) return { m, res: 'rev', by: 0.5, star: true };
    if (rs.length > 1 && as.length === 1 && reads.every((x) => x === reads[0]) && m === OPP[reads[0]]) return { m, res: 'through', by: 0.5, star: true };
    const right = reads.findIndex((x) => x === m);
    if (right >= 0) {
      if (as.length > 1 || rs.length > 1) return { m, res: 'hold', by: 0 };
      const b = rs[right], rev = clamp((T[KINDS[kind].rev] ?? T.reverse) * (num(b, kb, OPP[m]) / Math.max(0.05, num(lead, ka, m))) * (kind === 'tackle' && Math.min(b.w, WID - b.w) < 3 ? T.sideline : 1), 0.02, 0.6);
      return { m, res: rng.chance(rev) ? 'rev' : 'hold', by: 0 };
    }
    const gap = sideNum(as.filter((x, j) => picks[j] === m), ka, m) - sideNum(rs, kb, m);
    return { m, res: rng.chance(clamp(0.5 + gap * T.contest, 0.05, 0.95)) ? 'win' : 'nil', by: clamp(gap + 0.15, 0.05, 0.6) };
  };
  const duel = (a, b, kind, lean = null) => step({ kind, as: [a], rs: [b], lean });
  // ---- the matchups ----
  const live = [], moves = [], pens = [];
  let t = 0, over = false, res = null, car = null, tk = null, thr = null, td = -1, poss = 0, ballLoose = null, ball = { d: OF[8][0], w: w0, h: 0.4 }, rushOn = null, threw = false, hand = false;
  // the steps a matchup takes to win (GM-3): what it is about and where (a rusher has as many as the yards to the
  // passer's spot over stepYds), one more for each man the readers have over the aggressors, one fewer the other way
  const needOf = (mu) => {
    const base = mu.kind === 'passrush' ? Math.max(1, Math.round(hyp(mu.as[0].d - (QB.depth ?? QB.d), mu.as[0].w - QB.w) / T.stepYds)) : T[KINDS[mu.kind].steps];
    return clamp(Math.round(base + (mu.rs.length - mu.as.length) * T.crowdSteps), 1, 6);
  };
  const engage = (kind, a, rs, extra = {}) => { const mu = { kind, a, as: [a], rs, won: 0, at: t + KINDS[kind].secs, ...extra }; mu.need = needOf(mu); mu.left = mu.need + T.extraSteps; live.push(mu); a.eng = mu; for (const b of rs) b.eng = mu; return mu; };
  // (a man joins a matchup on a side, or comes off it: the steps it needs follow the numbers in it)
  const join = (mu, x, readers = false) => { (readers ? mu.rs : mu.as).push(x); x.eng = mu; const was = mu.need; mu.need = needOf(mu); mu.left += mu.need - was; };
  const leave = (mu, x) => { const l = mu.as.includes(x) ? mu.as : mu.rs; if (l.length > 1) l.splice(l.indexOf(x), 1); if (x.eng === mu) x.eng = null; mu.a = mu.as[0]; const was = mu.need; mu.need = needOf(mu); mu.left += mu.need - was; };
  const release = (mu) => { const k = live.indexOf(mu); if (k >= 0) live.splice(k, 1); for (const x of [...mu.as, ...mu.rs]) if (x.eng === mu) x.eng = null; };
  // ---- the jobs at the snap (GM-6) ----
  const QB = O[0], RB = O[1], line = O.slice(6, 11), dl = D.slice(0, 4), lbs = D.slice(4, 7), cbs = D.slice(7, 9), sfs = D.slice(9, 11);
  const blitzers = defc === 'blitz' ? [lbs[0], rng.chance(0.4) ? sfs[1] : rng.chance(0.5) ? lbs[2] : null].filter(Boolean) : []; // (the backer with the back comes: nobody has the back)
  const rushers = [...dl, ...blitzers];
  // coverage: man (each his man), zone (areas), prevent (deep areas); the box and the blitz play man behind
  const manCover = defc === 'man' || defc === 'box' || defc === 'blitz';
  const recv = [2, 3, 4, 5, 1].map((n) => O[n]);
  if (manCover) { const pairs = [[cbs[0], O[2]], [cbs[1], O[3]], [sfs[1], O[4]], [lbs[1], O[5]], [blitzers.includes(lbs[0]) ? null : lbs[0], O[1]]]; for (const [dfd, r] of pairs) if (dfd && !blitzers.includes(dfd)) { dfd.job = 'man'; dfd.mark = r; dfd.trail = 0.6; }
    for (const x of [...lbs, ...sfs]) if (x.job === 'set') { x.job = 'zone'; x.zone = [x === sfs[0] ? 14 + deep : 6, x === sfs[0] ? w0 : x.home[1]]; } } // (the one with no man: a robber underneath, or the deep middle)
  else { const areas = [[cbs[0], [8, side(-16)]], [cbs[1], [8, side(16)]], [lbs[0], [6, side(-7)]], [lbs[1], [7, w0]], [lbs[2], [6, side(7)]], [sfs[0], [16, side(-9)]], [sfs[1], [16, side(9)]]];
    for (const [dfd, at] of areas) if (!blitzers.includes(dfd)) { dfd.job = 'zone'; dfd.zone = [at[0] + deep, at[1]]; } }
  for (const s of sfs) if (s.job === 'set') { s.job = 'zone'; s.zone = [14 + deep, s.home[1]]; }
  for (const b of blitzers) b.job = 'rush';
  for (const x of dl) x.job = 'rush';
  // the offence's jobs: the line blocks the front (a double on the nose when there are more blockers than rushers), the
  // backs and ends by the play
  const plan = (a, job, extra = {}) => Object.assign(a, { job, ...extra });
  if (isRun) {
    const dir = rng.chance(0.5) ? 1 : -1, hole = w0 + dir * P.hole, fake = P.counter ? -dir : 0;
    plan(RB, 'carry', { hole, fake, handAt: P.hand + (gun ? -0.1 : 0) });
    plan(QB, 'hand', { boot: -dir });
    // each lineman his man across, the spare one doubling and climbing (GM-5, GM-6); the tight end the edge
    const front = [...dl, ...(box ? [lbs[0]] : [])].sort((a, b) => a.w - b.w), ol = [...line].sort((a, b) => a.w - b.w);
    ol.forEach((x, n) => { const target = front[Math.min(front.length - 1, Math.round(n * (front.length - 1) / 4))]; plan(x, 'runblock', { target }); });
    const used = new Map(); for (const x of ol) used.set(x.target, (used.get(x.target) || 0) + 1);
    for (const x of ol) if (used.get(x.target) > 2) { x.target = null; x.job = 'climb'; }
    plan(O[5], 'runblock', { target: dir > 0 ? dl[3] : lbs[2] });
    for (const r of [O[2], O[3], O[4]]) plan(r, 'stalk', { target: null });
  } else if (!kick) {
    const PP = P, dir = rng.chance(0.5) ? 1 : -1;
    plan(QB, 'drop', { depth: -(PP.drop + (gun ? 0 : 1)), reads: PP.reads.map((n) => O[n]), at: PP.at, readN: 0 });
    // protection: the five on the four rushers (a double where one is spare), the back and the end by the play
    const ol = [...line].sort((a, b) => a.w - b.w), rs = [...rushers].sort((a, b) => a.w - b.w);
    ol.forEach((x, n) => plan(x, 'pro', { target: rs[Math.min(rs.length - 1, Math.round(n * (rs.length - 1) / 4))] }));
    for (const [slot, rt] of Object.entries(PP.routes)) { const r = O[+slot]; if (rt === 'block') plan(r, 'pro', { target: null }); else plan(r, 'route', { route: R[rt], rname: rt, outSign: r.home[1] >= w0 ? 1 : -1 }); }
    if (RB.rname === 'check') plan(RB, 'pro', { target: null, check: true }); // (the back checks for the blitz first, then out to his route: GM-12)
    if (PP.fake) plan(RB, 'fake', { fakeTo: [-4, w0 + dir * 2] });
    if (PP.screen) { RB.screenAt = 0.5; for (const x of ol) x.screenOff = T.screenOff; } // (the screen: the line sets, lets them through, and leaks out in front of the back)
  }
  // ---- a kick's return (GM-19): the same matchups, from the catch. The returner carrying it against the cover's
  // tackling; his ten blocking (run blocking) the nearest cover men, who get off blocks to get to him. Where they all
  // are as he catches it: a kickoff's, by the kickoff's rule (the cover at the receiving side's 40, the blockers in the
  // setup zone at the 30 and the 35, nobody moving till it comes down); a punt's, the gunners on him and the rest
  // coming down the field with the return's blockers among them ----
  if (kick) {
    const L = kick.land, wc = clamp(kick.w ?? MID, 4, WID - 4), at = (a, d, w) => { a.d = d; a.w = clamp(w, 1, WID - 1); a.home = [a.d, a.w]; };
    if (kick.kind === 'punt') {
      const near = Math.max(8, (kick.los - L) * 0.45);
      at(O[0], 0, wc); at(D[0], kick.los - L + 12, MID); at(D[1], 7 + rng.next() * 4, wc - 4); at(D[2], 7 + rng.next() * 4, wc + 4); at(O[1], D[1].d + 1.5, wc - 5); at(O[2], D[2].d + 1.5, wc + 5); // (the jammers a step behind the gunners)
      for (let j = 3; j < 11; j++) { at(D[j], near + rng.next() * 6, MID + (j - 6.5) * 4); at(O[j], near - 2 + rng.next() * 4, MID + (j - 6.5) * 4 + 1.5); }
    } else {
      at(O[0], 0, wc); at(O[1], 3, wc + (wc > MID ? -8 : 8)); at(D[0], 45 - L, MID);
      for (let j = 2; j < 6; j++) at(O[j], 30 - L, 10 + (j - 2) * 11); for (let j = 6; j < 11; j++) at(O[j], 35 - L, 6 + (j - 6) * 10.3);
      for (let j = 1; j < 11; j++) at(D[j], 40 - L, 2.5 + (j - 1) * 5.4);
    }
    for (const a of A) { a.job = a.side ? 'cover' : 'climb'; a.mark = null; a.zone = null; }
  }
  // ---- the tracks (GM-18) ----
  const tracks = ctx.lite ? null : A.map(() => []), states = ctx.lite ? null : A.map(() => []), ballT = ctx.lite ? null : [];
  const record = () => { if (!tracks) return; A.forEach((a, n) => { tracks[n].push(Math.round(a.d * 10) / 10, Math.round(a.w * 10) / 10); states[n].push(a.state); }); ballT.push(Math.round(ball.d * 10) / 10, Math.round(ball.w * 10) / 10, Math.round(ball.h * 10) / 10); };
  // ---- moving ----
  const vmax = (a) => (4.6 + 4.6 * a.p.spd) * (a.state === 'k' ? 0.4 : 1) * (a === car ? (SKILL_POS.has(a.pos) ? T.carrySpeed : T.carrySpeed * 0.85) : 1) * a.nm;
  const go = (a, td2, tw, slow = 1) => { const dd = td2 - a.d, dw = tw - a.w, l = hyp(dd, dw); if (l < 1e-3) { a.vd *= 0.5; a.vw *= 0.5; return; } const v = Math.min(vmax(a) * slow, l / DT), acc = T.accel * DT; a.vd += clamp(dd / l * v - a.vd, -acc, acc); a.vw += clamp(dw / l * v - a.vw, -acc, acc); };
  const stepMove = () => { for (const a of A) { a.pd = a.d; a.pw = a.w; if (t < a.downTo) { a.vd = 0; a.vw = 0; continue; } a.d += a.vd * DT; a.w += a.vw * DT; } };
  // the closest two came in this tenth (both moving: a fast meeting does not pass through)
  const swept = (a, b) => { const rd0 = a.pd - b.pd, rw0 = a.pw - b.pw, rd1 = a.d - b.d, rw1 = a.w - b.w, ed = rd1 - rd0, ew = rw1 - rw0, l2 = ed * ed + ew * ew;
    const u = l2 < 1e-9 ? 1 : clamp(-(rd0 * ed + rw0 * ew) / l2, 0, 1); return hyp(rd0 + ed * u, rw0 + ew * u); };
  const ahead = (a, x) => (poss === 0 ? x.d - a.d : a.d - x.d); // (how far x is up the field of a, the way the ball is going)
  const sign = () => (poss === 0 ? 1 : -1);
  // where to aim to cut a runner off: his place a little on, by how far off I am
  // (the pursuit angle: the soonest point he can meet him at, run flat out; none, then on his line ahead of him)
  const cut = (a, r) => {
    const pd = r.d - a.d, pw = r.w - a.w, sp = vmax(a) * 0.95, qa = r.vd * r.vd + r.vw * r.vw - sp * sp, qb = 2 * (pd * r.vd + pw * r.vw), qc = pd * pd + pw * pw;
    let tau = 2.5;
    if (Math.abs(qa) < 1e-6) { if (qb < 0) tau = -qc / qb; } else { const disc = qb * qb - 4 * qa * qc; if (disc >= 0) { const r1 = (-qb - Math.sqrt(disc)) / (2 * qa), r2 = (-qb + Math.sqrt(disc)) / (2 * qa), pos = [r1, r2].filter((x) => x > 0); if (pos.length) tau = Math.min(...pos); } }
    if (tau >= 2.5) { let best = 1e9; for (let u = 0.2; u <= 3; u += 0.2) { const g = hyp(pd + r.vd * u, pw + r.vw * u) / sp - u; if (g < best) { best = g; tau = u; } } } // (can't get there first: the angle that loses least)
    return [r.d + r.vd * tau, r.w + r.vw * tau];
  };
  // ---- the ball carrier (GM-9) ----
  const becomeCarrier = (a) => { car = a; a.job = 'carry'; a.state = 'r'; if (a.eng) release(a.eng); };
  const runnerAim = (a) => {
    // to the hole first, then up the field to the side with fewest free defenders in front (a cutback when it fills)
    if (a.hole != null && ahead(a, { d: 0 }) < 0 && poss === 0 && !a.past) { a.past = a.d >= -0.2; return [Math.max(a.d + 2, 0.5), a.hole]; }
    a.past = true;
    let best = 0, bestS = -1e9;
    for (const dw of [-6, -3, 0, 3, 6]) { const pt = { d: a.d + sign() * 5, w: clamp(a.w + dw, 1, WID - 1) }; let s = -Math.abs(dw) * 0.15 + (dw === a.lane ? 0.6 : 0);
      for (const x of A) if (x.side !== poss && !x.eng && t >= x.downTo) { const l = hyp(x.d - pt.d, x.w - pt.w); s -= 6 / (1 + l * l * 0.25); }
      if (s > bestS) { bestS = s; best = dw; } }
    a.lane = best; return [a.d + sign() * 6, clamp(a.w + best, 0.6, WID - 0.6)];
  };
  // ---- ends ----
  const endPlay = (r, who = null) => { if (over) return; over = true; res = r; if (who) tk = who; };
  // ---- the pass ----
  const openOf = (r) => { if (r.eng && r.eng.kind === 'route') return false; let near = 9; for (const x of D) if (!x.eng || x.eng.kind === 'route') { const l = dist(x, r); if (l < near) near = l; } const cover = D.find((x) => x.mark === r && x.job === 'man'); return (cover ? cover.trail >= T.openTrail : true) && near >= T.openNear; };
  const throwTo = (r, hurry = 0) => {
    const air = 0.3 + hyp(r.d - QB.d, r.w - QB.w) / (17 + 9 * QB.p.arm), lead = [r.d + r.vd * air, r.w + r.vw * air];
    const acc = clamp(T.acc + T.accSkill * (QB.p.acc - 0.7) - hurry * T.hurry - Math.max(0, lead[0] - 12) * T.accFall, 0.1, 0.97);
    thr = { t: Math.round(t * 100) / 100, from: [QB.d, QB.w], to: lead.map((x) => Math.round(x * 10) / 10), air: Math.round(air * 100) / 100, tgt: r.i, on: rng.chance(acc), res: null, by: -1 };
    threw = true; QB.state = 't'; ball.flight = { t0: t, from: [QB.d, QB.w], to: lead, air, r };
    // a hand up at the line (GM-13): a rusher in front of him, still in his block, gets a finger on it
    const tipper = D.find((x) => x.eng?.kind === 'passrush' && ahead(QB, x) > 0 && ahead(QB, x) < 4 && Math.abs(x.w - QB.w) < 2.5);
    if (tipper && rng.chance(T.tip)) { thr.res = 'tip'; thr.by = tipper.i; thr.on = false; ball.flight = { t0: t, from: [QB.d, QB.w], to: [tipper.d + 1.5 * sign(), tipper.w + (rng.next() - 0.5) * 3], air: 0.7, r: null, tip: tipper }; moves.push({ tt: t, kind: 'tip', by: tipper.i }); }
  };
  const throwAway = () => { thr = { t: Math.round(t * 100) / 100, from: [QB.d, QB.w], to: [QB.d + 12, QB.w < MID ? -3 : WID + 3], air: 1, tgt: -1, res: 'away', on: false, by: -1 }; threw = true; ball.flight = { t0: t, from: [QB.d, QB.w], to: thr.to, air: 1, r: null }; };
  // ---- the loop ----
  if (kick) becomeCarrier(O[0]); // (caught: he has it)
  record();
  while (!over && t < END) {
    t = Math.round((t + DT) * 100) / 100;
    // the snap and the handoff
    if (!hand && !threw && !car) { ball.d = QB.d; ball.w = QB.w; ball.h = 1.1; }
    if (isRun && !hand && t >= RB.handAt) { hand = true; becomeCarrier(RB); }
    // the matchups due a step (GM-2, GM-3)
    for (const mu of [...live]) {
      if (t < mu.at || !live.includes(mu)) continue;
      const s = step(mu); mu.at = t + KINDS[mu.kind].secs; mu.left--;
      if (s.res === 'win') mu.won++; else if (s.res === 'through') mu.won = mu.need;
      settle(mu, s);
    }
    // everyone's job
    for (const a of A) if (!over) job(a);
    stepMove();
    // the ball
    if (ball.flight) {
      const f = ball.flight, u = (t - f.t0) / f.air;
      if (thr?.on && f.r && !f.r.eng) { const k = Math.min(1, DT / Math.max(DT, f.t0 + f.air - t + DT)); f.to = [f.to[0] + (f.r.d + f.r.vd * DT - f.to[0]) * k, f.to[1] + (f.r.w + f.r.vw * DT - f.to[1]) * k]; } // (on target: thrown to where he will be, so it finds him)
      ball.d = f.from[0] + (f.to[0] - f.from[0]) * Math.min(1, u); ball.w = f.from[1] + (f.to[1] - f.from[1]) * Math.min(1, u); ball.h = 1.8 + Math.sin(Math.PI * Math.min(1, u)) * f.air * 4;
      if (u >= 1) { ball.flight = null; if (thr.on) thr.to = f.to.map((x) => Math.round(x * 10) / 10); arrive(f); }
    } else if (car) { ball.d = car.d; ball.w = car.w; ball.h = 1; } else if (ballLoose) { ball.d = ballLoose.d; ball.w = ballLoose.w; ball.h = 0.2; }
    // the carrier's ends: out of bounds, in the end zone (either), the tackle comes in settle()
    if (car && !over) {
      if (car.w < 0 || car.w > WID) endPlay('oob');
      else if (poss === 0 && car.d >= goal) { td = 0; endPlay('td'); } else if (poss === 1 && car.d <= back) { td = 1; endPlay('td'); }
      else for (const x of A) if (x.side !== poss && !x.eng && t >= x.downTo && t >= x.beatTo && x.job !== 'block') {
        const l = swept(x, car);
        if (car.eng) { if (car.eng.kind === 'tackle' && l < T.reach && car.eng.as.length < 3) join(car.eng, x); continue; } // (a second and a third man in on him: a gang tackle, GM-10)
        if (l < T.reach) { tackleOn(x); break; }
        if (l < T.diveReach && rng.chance(T.diveTry)) { tackleOn(x, { spd: 4 }); break; } // (a step short: he leaves his feet, a dive at the legs)
      }
    }
    if (ballLoose && !over) loose();
    if (ctx.debug) ctx.debug(t, A, car);
    record();
  }
  if (!over) endPlay(car ? 'tackle' : 'inc');
  // the result, in the offence's yards (GM-18's tracks in the play's own)
  const at = car ? [car.d, car.w] : thr ? [0, w0] : [QB.d, QB.w];
  const kind = kick ? 'return' : isRun ? 'run' : res === 'sack' ? 'sack' : QB === car && !threw ? 'scramble' : 'pass';
  const fumbled = moves.some((x) => x.kind === 'fumble'), last = car || QB;
  return { kind, res: fumbled && res !== 'td' ? 'fum' : res, lost: fumbled && poss === 1 && thr?.res !== 'int', d: at[0], w: clamp(at[1], 0, WID), tt: Math.round(t * 100) / 100, car: last.i, carSide: last.side, tk: tk ? tk.i : -1, thr, moves, pens, poss, td, caught: thr?.res === 'catch', picked: thr?.res === 'int' ? thr.by : -1, tracks, states, ball: ballT, play };

  // ---------- what each player does this tenth (GM-7) ----------
  function job(a) {
    if (t < a.downTo) { a.state = 'd'; return; }
    if (a.state === 'd' || a.state === 'k' && t >= a.beatTo) a.state = 'r';
    if (a === car) { if (a.eng) { a.state = 'w'; go(a, a.d + sign() * 0.3, a.w, 0.25); return; } const [d2, w2] = runnerAim(a); a.state = 'r'; go(a, d2, w2); return; }
    // the combo (GM-5): the second man on a double comes off it to the second level once the first has his man
    if (a.eng && isRun && a.eng.kind === 'runblock' && a.eng.as.length > 1 && a.eng.as[0] !== a && t >= T.comboOff) { leave(a.eng, a); a.job = 'climb'; }
    if (a.screenOff && t >= a.screenOff) { a.screenOff = 0; if (a.eng) release(a.eng); a.job = 'screen'; }
    if (a.eng) { const mu = a.eng, o = mu.as.includes(a) ? mu.rs[0] : mu.a; a.state = mu.kind === 'route' ? 'r' : 'b'; if (mu.kind !== 'route') go(a, o.d + (a.side === 0 ? -0.9 : 0.9), o.w, 0.25); return; } // (face to face: the offence's man on his own side of it)
    // the ball changed hands: everyone after the new runner, or blocking for him (GM-7)
    if (poss === 1 && car) { if (a.side === 0) { const [cd, cw] = cut(a, car); a.state = 'r'; go(a, cd, cw); } else { const near = O.filter((x) => !x.eng && t >= x.downTo).sort((x, y) => dist(x, car) - dist(y, car))[0]; if (near && dist(a, near) < 2 && a !== car) block(a, near, 'stalk'); else go(a, car.d - 3, car.w + (a.i % 2 ? 2 : -2)); } return; }
    if (ballLoose) { a.state = 'r'; go(a, ballLoose.d, ballLoose.w); return; }
    const S = a.side === 0;
    if (S) offenceJob(a); else defenceJob(a);
  }
  // a block on the move: into his path to the ball (a yard off him, between him and the carrier), the matchup on contact
  function block(a, target, kind) {
    if (!target || target.eng) return;
    if (dist(a, target) <= 1.5) { engage(kind, a, [target]); return; }
    const ref = car || RB, l = Math.max(0.5, dist(target, ref)), k = Math.min(1, 1.2 / l), lead = 0.25;
    go(a, target.d + target.vd * lead + (ref.d - target.d) * k, target.w + target.vw * lead + (ref.w - target.w) * k);
  }
  function offenceJob(a) {
    a.state = 'r';
    if (t < a.beatTo) { a.state = 'k'; go(a, a.d, a.w, 0.3); return; } // (beaten: off balance a moment, no block in him)
    switch (a.job) {
      case 'hand': // the handoff, then the fake the other way (a bootleg)
        if (t < RB.handAt) go(a, a.home[0] - 1, a.home[1]); else { a.state = 'r'; go(a, a.home[0] - 3, a.home[1] + a.boot * 6, 0.7); } return;
      case 'carry': // the back to the mesh point (a counter steps the other way first)
        if (t < 0.35 && a.fake) go(a, a.d, a.w + a.fake * 2); else go(a, -3, a.hole); return;
      case 'runblock': case 'pro': {
        const tg = a.target;
        if (!tg || tg.out || (tg.eng && tg.eng.a !== tg && !tg.eng.rs.includes(a) && !tg.eng.as.includes(a))) { // (his man is taken: help the nearest, or climb)
          if (a.job === 'pro') { // (a man free to block: pick up a rusher nobody has (a blitzer), or help on the nearest: a double)
            const loose2 = D.find((x) => !x.eng && (x.job === 'rush' || x.job === 'free') && t >= x.downTo && dist(x, QB) < 9 && !O.some((y) => y !== a && y.target === x));
            if (loose2) { a.target = loose2; return; }
            if (a.check && t > T.checkOut) { a.job = 'route'; a.check = false; return; }
            const h = D.find((x) => x.eng && x.eng.kind === 'passrush' && x.eng.rs.length === 1 && dist(a, x) < 3); if (h && t < 2.5) { join(h.eng, a, true); return; } go(a, a.home[0] - 1.5, a.home[1]); a.state = 's'; return; }
          a.job = 'climb'; return;
        }
        if (a.job === 'pro') { if (dist(a, tg) < 1.3) engage('passrush', tg, [a]); else go(a, Math.max(a.home[0] - 1.6, (tg.d + QB.d) / 2), tg.w * 0.6 + a.home[1] * 0.4); return; }
        if (dist(a, tg) < 1.3) { const two = O.find((x) => x !== a && x.target === tg && x.eng?.a === x); if (two && two.eng.kind === 'runblock' && two.eng.as.length === 1) join(two.eng, a); else engage('runblock', a, [tg]); } else go(a, tg.d, tg.w);
        return;
      }
      case 'climb': // to the second level: the nearest linebacker or safety in front of the ball, not yet blocked (GM-15)
      case 'stalk': { const ref = car || RB, taken = (x) => O.some((y) => y !== a && y.ctg === x && !y.eng), keep = a.ctg && !a.ctg.eng && t < a.ctgAt && t >= a.ctg.downTo; // (he looks again every few tenths)
        const tg = keep ? a.ctg : D.filter((x) => !x.eng && t >= x.downTo && (x.d > a.d - 1 || (car && dist(x, car) < 8)) && !taken(x) && (a.job !== 'stalk' || car !== RB || cbs.includes(x) || sfs.includes(x))).sort((x, y) => dist(x, ref) + dist(a, x) * 0.7 - dist(y, ref) - dist(a, y) * 0.7)[0]; if (!keep) { a.ctg = tg; a.ctgAt = t + 0.3; } if (tg && (a.job === 'climb' || t > 0.6)) block(a, tg, a.job); else go(a, a.d + 1, a.w); return; }
      case 'screen': { const sw = RB.home[1] + (RB.outSign || 1) * 7; if (t < T.screenOff + 0.6) go(a, -0.5, sw + (a.i - 8) * 1.3 * (RB.outSign || 1)); else a.job = 'climb'; return; } // (a wall in front of the back's spot)
      case 'fake': if (t < 0.9) go(a, a.fakeTo[0], a.fakeTo[1]); else { a.job = 'pro'; a.target = null; } return;
      case 'drop': return qb(a);
      case 'route': return runRoute(a);
      case 'scramble': { const back2 = T.scrambleBack; go(a, Math.max(QB.d + 2, a.d - back2), QB.w + (a.w > QB.w ? 4 : -4)); return; }
      default: go(a, a.d, a.w); a.state = 's';
    }
  }
  function runRoute(a) {
    if (!a.route) return;
    if (a === RB && a.screenAt && t < a.screenAt) { go(a, a.home[0], a.home[1]); return; }
    const pts = a.pts ??= a.route.map(([d, o]) => [a.home[0] + d, clamp(a.home[1] + o * a.outSign, 1, WID - 1)]), wp = pts[Math.min(a.rt, pts.length - 1)];
    if (hyp(a.d - wp[0], a.w - wp[1]) < 0.8 && a.rt < pts.length - 1) { a.rt++; routeStep(a, 'break'); }
    if (a.rt === 0 && !a.released && t > 0.25) { a.released = true; routeStep(a, 'release'); }
    const last = pts[pts.length - 1], tgt = a.rt >= pts.length - 1 && hyp(a.d - last[0], a.w - last[1]) < 1 ? [last[0] + (a.rname === 'go' || a.rname === 'seam' ? 4 : 0), last[1]] : wp;
    go(a, tgt[0], tgt[1]);
  }
  // a route's step against the man on him (GM-14): won, open by the win; read right, still on him; reversed, under it
  function routeStep(a, stage) {
    const c = D.find((x) => (x.mark === a && x.job === 'man') || (x.job === 'zone' && x.zoneOn === a)); if (!c || dist(a, c) > T.routeReach) return;
    const s = duel(a, c, 'route', stage === 'release' ? { pow: 1.6, spd: 1.2 } : { agi: 1.5, tec: 1.3 });
    if (s.res === 'win') c.trail = Math.min(5, c.trail + T.routeWin + s.by * 4); else if (s.res === 'rev') c.trail = -1; else if (s.res === 'hold') c.trail = Math.max(0.2, c.trail - 0.3);
    if (s.res === 'win' || s.res === 'rev') moves.push({ tt: t, kind: s.res === 'win' ? 'open' : 'jumped', by: c.i, of: a.i, m: s.m });
  }
  function qb(a) {
    if (threw) { a.state = 's'; go(a, a.d, a.w, 0.3); return; }
    if (car === a) return;
    const depth = a.depth, set = a.d <= depth + 0.3;
    if (!set) { go(a, depth, a.home[1]); return; }
    a.state = 's'; go(a, a.d, a.w); // (set: his feet under him)
    if (PASSES[play].screen && t >= a.at[0] && RB.route) { if (a.eng) release(a.eng); rushOn = null; throwTo(RB, a.eng ? 0.5 : 0); return; } // (the screen: it goes out with them on him, that is the point of it)
    // the rush on him (GM-13): a rusher free and in reach is a matchup; read right he steps up or gets out
    { const r = D.find((x) => !x.eng && t >= x.downTo && t >= x.beatTo && (x.job === 'rush' || x.job === 'free') && dist(x, a) < T.reach + 0.4); if (r) { if (rushOn && live.includes(rushOn)) join(rushOn, r); else { rushOn = engage('sack', r, [a]); return; } } } // (a second man there: in on him together)
    if (a.eng) return;

    const n = a.readN, r = a.reads[n];
    if (n < 2 && t >= a.at[n]) { if (r && r.route && openOf(r)) { throwTo(r, 0); moves.push({ tt: t, kind: 'read', of: r.i, n }); return; } a.readN++; return; }
    if (n >= 2) { // both reads covered (GM-13): run if there is room, read again with the receivers coming back, or throw it away
      for (const x of recv) if (x.job === 'route' && t > a.at[1] + 0.4) x.job = 'scramble';
      const room = !D.some((x) => !x.eng && t >= x.downTo && ahead(a, x) > -1 && ahead(a, x) < 5 && Math.abs(x.w - a.w) < 3);
      if (room && rng.chance(T.qbRun * (a.p.spd + a.p.agi) * DT * 2)) { becomeCarrier(a); moves.push({ tt: t, kind: 'scramble', of: a.i }); return; }
      const open = recv.filter((x) => (x.job === 'route' || x.job === 'scramble') && openOf(x)).sort((x, y) => y.d - x.d)[0];
      if (open && rng.chance(0.35)) { throwTo(open, 0.3); return; }
      if (t > a.at[1] + T.holdOn) { throwAway(); return; }
    }
  }
  function defenceJob(a) {
    a.state = 'r';
    if (car && !isRun && !a.eng) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; } // (caught, or the quarterback away: all after him)
    // the ball in the air: the coverage breaks on it once he sees it out (GM-14), to where it is coming down
    const f = ball.flight; if (f && f.r && (a.job === 'man' || a.job === 'zone') && t >= f.t0 + T.breakOn && hyp(a.d - f.to[0], a.w - f.to[1]) < T.breakRange) { go(a, f.to[0] + 0.5, f.to[1]); return; }
    // a run (GM-15): the second level reads the handoff and fits a moment after it, the safeties come down, the corners shed their
    // man once it is a run; the back's first step is what they read, so a counter's fake pulls them the wrong way
    // (play action: the backers bite on the fake handoff the same way, till they see the back has nothing)
    const fooled = P?.fake && lbs.includes(a) && t < T.paBite && !threw;
    if ((isRun || fooled) && poss === 0 && (a.job === 'man' || a.job === 'zone')) {
      const lb = lbs.includes(a), sf = sfs.includes(a), wait = (RB.handAt ?? 0.6) + (lb ? T.fitLB : sf ? T.fitS : T.fitCB), ref = car || RB;
      if (t < wait) { go(a, a.home[0] - (lb ? 0.3 : 0), a.home[1] + (ref.w - w0) * 0.5 + ref.vw * 0.25, 0.6); return; }
      const [cd, cw] = cut(a, ref); go(a, cd, cw); return;
    }
    switch (a.job) {
      case 'rush': case 'free': {
        if (car && car !== QB) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; } // (a run, or the ball out: after the ball)
        go(a, QB.d, QB.w); return; }
      case 'man': { // on his man, trailing him by what the routes have won (GM-14); a run and he comes up to it
        const r = a.mark; if (car) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; }
        const sp = hyp(r.vd, r.vw) || 1; go(a, r.d - (r.vd / sp) * a.trail + 0.4, r.w - (r.vw / sp) * a.trail, 1.08); return; }
      case 'zone': {
        if (car && (isRun ? t > 0.6 : car !== QB || t > 0.2 && car === QB)) { const [cd, cw] = cut(a, car); go(a, cd, cw); return; }
        // the area: the deepest threat in a deep one (wide: a third or a half of the field), the nearest in an underneath one
        const deepZ = a.zone[0] >= 12, rad = deepZ ? 14 : 7, inZ = (r) => hyp((r.d - a.zone[0]) * (deepZ && r.d > a.zone[0] - 10 ? 0.4 : 1), r.w - a.zone[1]) < rad;
        const inArea = recv.filter((r) => (r.job === 'route' || r.job === 'scramble') && inZ(r)).sort((x, y) => (deepZ ? y.d - x.d : dist(x, a) - dist(y, a)))[0];
        if (inArea && a.zoneOn !== inArea) { a.zoneOn = inArea; a.trail = Math.max(0.6, dist(a, inArea) * 0.4); }
        if (a.zoneOn && !inZ(a.zoneOn) && hyp(a.zoneOn.d - a.zone[0], a.zoneOn.w - a.zone[1]) > rad + 3) a.zoneOn = null;
        // a deep area keeps everything in front of him (over the top of the deepest in it); an underneath one sits under his man
        if (a.zoneOn) { const r = a.zoneOn; if (a.zone[0] >= 12) go(a, Math.max(a.zone[0] - 2, r.d + 2.5 + Math.max(0, r.vd) * 0.3), (r.w + a.zone[1]) / 2 * 0.3 + r.w * 0.7); else go(a, r.d + 0.6 - a.trail * 0.3, r.w); } else go(a, a.zone[0], a.zone[1]); return; }
      default: go(a, a.d, a.w); a.state = 's';
    }
  }
  // ---------- a step settled (GM-2 … GM-8) ----------
  function settle(mu, s) {
    const a = mu.a, b = mu.rs[0], tag = (kind) => moves.push({ tt: t, kind, by: b.i, of: a.i, m: s.m, kn: mu.kind, n: mu.as.length + mu.rs.length });
    switch (mu.kind) {
      case 'runblock': case 'climb': case 'stalk': { // the blocker drives; the defender holds, sheds or reverses (GM-8)
        const push = sign() * (a.side === 0 ? 1 : -1);
        if (s.res === 'win') { b.d += push * 0.5; b.vd = 0; }
        if (s.res === 'rev') { flagHold(a, b); release(mu); b.free = true; a.state = 'k'; a.beatTo = t + 0.6; tag('shed'); if (car && dist(b, car) < 3.5) tackleOn(b); return; }
        if (mu.won >= mu.need) { release(mu); b.downTo = s.by > 0.35 ? t + 1.1 : -1; b.beatTo = t + 0.8; b.state = 'k'; if (a.side === 0) a.job = 'climb'; tag(s.by > 0.35 ? 'pancake' : 'drove'); return; }
        if (mu.left <= 0) { mu.left = 99; mu.won = 0; } // (a stalemate: the block holds while the play goes on)
        return;
      }
      case 'passrush': { // the rusher against the protection: beaten, he is free at the quarterback; reversed, he is stoned
        const pro = mu.rs;
        if ((s.res === 'win' || s.res === 'through') && mu.won >= mu.need) { const hold = flagHold(pro[0], a); if (hold) { mu.won = 0; return; } release(mu); a.job = 'free'; for (const x of pro) { x.state = 'k'; x.beatTo = t + 0.7; } a.d -= 0.8; tag('beat'); return; } // (past him: a step on toward the passer)
        if (s.res === 'rev') { release(mu); a.state = 'k'; a.beatTo = t + 0.9; a.downTo = rng.chance(0.4) ? t + 0.8 : -1; tag('stoned'); return; }
        if (mu.left <= 0) { mu.left = 99; mu.won = Math.max(0, mu.won - 1); }
        return;
      }
      case 'sack': { // the rusher on the quarterback (GM-13)
        const open = () => recv.filter((x) => (x.job === 'route' || x.job === 'scramble') && x.route && openOf(x))[0];
        if (mu.won >= mu.need) { const strip = s.m === 'agi' && rng.chance(T.sackStrip); release(mu); rushOn = null; if (strip) { fumble(b, a); tag('strip'); return; } car = b; b.state = 'd'; b.downTo = t + 2; tk = a; tag('sack'); endPlay('sack', a); return; }
        if (s.res === 'rev') { release(mu); rushOn = null; for (const x of mu.as) { x.state = 'k'; x.beatTo = t + 1; } a.downTo = t + 0.7; b.d += 1.5; b.w += b.w > MID ? -1 : 1; tag('escape'); return; } // (he spins out of it)
        if (s.res === 'hold') { release(mu); rushOn = null; for (const x of mu.as) x.beatTo = t + 0.5; b.d += 1; tag('stepup'); return; } // (he steps up past it, and reads on)
        // a hand on him: he gets rid of it to the open man if there is one; at the last of it, anywhere
        const o = open(); if (o || mu.left <= 0) { release(mu); rushOn = null; if (o) throwTo(o, 1); else if (!PASSES[play].screen) throwAway(); tag('hurry'); }
        return;
      }
      case 'tackle': { // GM-10: read right, through; read wrong, down (or wrapped, a second step)
        const r = b; if (s.res === 'through') s = { ...s, res: 'win' };
        // read right and held: wrapped up, a second step (GM-10), the runner dragging him on; wrapped and held again, down
        if (s.res === 'hold' && !mu.wrapped) { mu.wrapped = true; mu.need = 1; mu.left = 1; r.state = 'w'; r.d += sign() * (0.3 + r.p.str * 0.6) * T.fallOn; return; }
        if (s.res === 'hold') s = { ...s, res: 'nil' };
        if (s.res === 'rev') { release(mu); a.state = s.res === 'rev' ? 'd' : 'k'; a.downTo = s.res === 'rev' ? t + 1 : -1; a.beatTo = t + (s.res === 'rev' ? 1.2 : 0.7); moves.push({ tt: t, kind: MOVE_NAMES.carry[OPP[s.m]], by: a.i, of: r.i, m: OPP[s.m], miss: true }); return; }
        if (s.res === 'nil' && !mu.wrapped) { mu.wrapped = true; mu.need = 1; mu.left = 1; r.state = 'w'; return; } // (wrapped up: one more step)
        release(mu);
        if (s.res === 'win') {
          const strip = (s.m === 'agi' && rng.chance(T.strip * (1.6 - r.p.hands))) || (s.m === 'pow' && rng.chance(T.hitFumble * (1.6 - r.p.hands)));
          if (strip) { fumble(r, a); moves.push({ tt: t, kind: 'strip', by: a.i, of: r.i }); return; }
          if (s.m === 'pow' && rng.chance(T.maskFlag * (1.7 - a.p.disc))) pens.push({ kind: 'mask', who: a.i, side: a.side });
          if (Math.min(r.w, WID - r.w) < T.pushOut && s.m !== 'spd') { r.w = r.w < MID ? -0.4 : WID + 0.4; r.state = 'r'; tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, of: r.i, m: s.m, out: true }); endPlay('oob', a); return; } // (by the sideline: driven out of bounds)
          const fall = (s.m === 'pow' ? -(0.2 + s.by * 2) : s.m === 'tec' ? 0.6 + rng.next() * (0.8 + r.p.str) : 0.4 + rng.next() * 0.8) * T.fallOn; r.d += sign() * fall; // (a hit stops him where he stands, or drives him back; a wrap-up or a dive, he falls forward)
        } else r.d += sign() * -(0.3 + rng.next() * 0.6); // (lost the second step: driven back, nothing more)
        r.state = 'd'; r.downTo = t + 3; for (const x of mu.as) { x.state = 'd'; x.downTo = t + 2; } tk = a; moves.push({ tt: t, kind: 'tackle', by: a.i, of: r.i, m: s.m, hit: s.m === 'pow', n: mu.as.length });
        endPlay('tackle', a); return;
      }
      case 'ball': { // GM-14 the play on the ball at the catch point
        const f = mu.flight; release(mu);
        if (s.res === 'win') { const pick = (s.m === 'spd' || s.m === 'tec') && rng.chance(T.pickAt * (0.6 + a.p.hands)); if (s.m === 'pow' && rng.chance(T.dpi * (1.7 - a.p.disc))) pens.push({ kind: 'dpi', who: a.i, side: 1, at: f.to[0] });
          thr.by = a.i; if (pick) { thr.res = 'int'; poss = 1; becomeCarrier(a); moves.push({ tt: t, kind: 'int', by: a.i, of: b.i }); return; } thr.res = 'pbu'; endPlay('inc'); return; }
        catchIt(b, s.res === 'rev'); return;
      }
      case 'scramble': { if (s.res === 'win' || s.res === 'rev') { ballLoose = null; poss = a.side === 0 ? poss : 1; becomeCarrier(a); if (a.side === 0) { poss = 0; endPlay('tackle'); } } return; }
      default:
    }
  }
  function tackleOn(x, lean = null) { if (!car || car.eng || x.eng) return; const mu = engage('tackle', x, [car], { lean }); if (lean) mu.dive = true; }
  function catchIt(r, clean) { thr.res = 'catch'; becomeCarrier(r); for (const x of O) if (x !== r && x !== QB) { if (x.eng && x.eng.kind === 'passrush') release(x.eng); x.job = 'climb'; } /* (the rest block for him) */ r.state = 'c'; if (clean) for (const x of D) if (x.mark === r || x.zoneOn === r) { x.beatTo = t + 0.6; x.state = 'k'; } }
  // the ball arriving (GM-14): off target it falls; on target, a defender in reach plays the ball, else his hands decide
  function arrive(f) {
    const r = f.r;
    if (f.tip) { if (rng.chance(T.tipPick)) { const x = f.tip; if (x.eng) release(x.eng); thr.res = 'int'; poss = 1; becomeCarrier(x); moves.push({ tt: t, kind: 'int', by: x.i, of: QB.i }); } else endPlay('inc'); return; } // (tipped: it pops up, and comes down to whoever is under it, or the grass)
    if (!r || !thr.on) { thr.res = thr.res || 'inc'; if (!r) thr.res = 'away'; endPlay('inc'); return; }
    const near = D.filter((x) => !x.eng && t >= x.downTo && hyp(x.d - f.to[0], x.w - f.to[1]) < T.ballReach).sort((x, y) => dist(x, r) - dist(y, r))[0];
    if (near && hyp(r.d - f.to[0], r.w - f.to[1]) < 2) { const mu = engage('ball', near, [r], { flight: f }); mu.at = t; const s = step(mu); mu.won += s.res === 'win' ? 1 : 0; settle(mu, s); return; }
    if (hyp(r.d - f.to[0], r.w - f.to[1]) > 2.2 || !rng.chance(clamp(T.catchOn + T.handsSkill * (r.p.hands - 0.7), 0.3, 0.98))) { thr.res = 'inc'; endPlay('inc'); return; }
    catchIt(r, false);
  }
  function fumble(r, by) { car = null; ballLoose = { d: r.d + sign() * (0.5 + rng.next() * 2), w: r.w + (rng.next() - 0.5) * 3 }; r.state = 'd'; r.downTo = t + 1.5; for (const x of A) if (x.eng) release(x.eng); moves.push({ tt: t, kind: 'fumble', by: by.i, of: r.i }); }
  // GM-11 the loose ball: the first there (two together: a scramble) comes up with it
  function loose() {
    const near = A.filter((x) => t >= x.downTo && hyp(x.d - ballLoose.d, x.w - ballLoose.w) < 0.8);
    if (!near.length) return;
    const o = near.find((x) => x.side === 0), d = near.find((x) => x.side === 1);
    let got = near[0];
    if (o && d) { const s = duel(d, o, 'scramble'); got = s.res === 'win' ? d : o; }
    ballLoose = null; poss = got.side === 0 ? 0 : 1; becomeCarrier(got); moves.push({ tt: t, kind: 'recover', by: got.i, side: got.side });
    if (got.side === 0) { got.state = 'd'; endPlay('tackle', null); } // (the offence falls on it: down where it is)
  }
  // GM-17 a beaten lineman holds to save it: more for the tired, the frustrated, the undisciplined; seen or not
  function flagHold(blk, def) { if (!blk || blk.side !== 0) return false; const p = T.holdTry * (1.7 - blk.p.disc) * (2 - blk.nm); if (!rng.chance(p)) return false; if (rng.chance(T.holdSeen)) pens.push({ kind: 'hold', who: blk.i, side: 0 }); void def; return true; }
}
