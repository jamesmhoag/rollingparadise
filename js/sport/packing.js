// Prize Packing: the Sports Book's wrestling, played out for its TV. Pure logic, no DOM (docs/SPORTS-TV.md).
//
// A match is a run of shoots. One packer attacks and the other defends, and at every depth both pick one of the same
// four body parts: waist, leg, head, arm.
//   Neutral: the attacker grabs a part; the defender protects one. Right: blocked, and the other packer attacks next.
//     Wrong: a takedown into that grip (T1).
//   From a grip: the attacker goes for a part, and the grip and the part make the hold (HOLDS: from the waist, going
//     for the arm, is an armlock behind the back). Right: an escape, scoring for the attacker, and the escaper attacks
//     next. Wrong: the hold goes on (T2).
//   From a hold: the attacker works a part to control it ("getting the head controlled"); the defender slips it.
//     Right: an escape. Wrong: the hold finishes, a pin or a submission (its end state, fought over to the last).
// With no finish, the score decides after the last round.
//
// simulate() plays a match from a seed; script() finds the match that ends with the winner drawn from the odds;
// broadcast() lays a match out as timed beats for the screen and frame() reads it at a moment.
import { RNG, clamp } from '../util.js';
import { CALIBRATION } from '../content/calibration.js';
import { TUNING } from '../content/tuning.js';
import { ANIMALS } from '../content/packers.js';

// the four parts: each depth is a guess between them (text: `packing.part.<id>`, the grab `packing.move.<id>`, the
// defense at neutral `packing.guard.<id>`)
export const PARTS = ['waist', 'leg', 'head', 'arm'];
// the holds that go on through the air (a slam, a throw, a trip): the defender up off the mat and down again
export const AIR_HOLDS = new Set(['suplex', 'trip', 'leglift', 'legslam', 'frontslam', 'dragsweep', 'headthrow']);
// each part's opposite, the one a move is turned with: head against the waist, arm against the leg (by index)
export const OPPOSITE = [2, 3, 0, 1];
// who a shoot's points went to: the reverser on a reversal, the attacker otherwise
export const scorerOf = (e) => (e.res === 'reverse' ? 1 - e.att : e.att);
// the holds: from each grip, going for each part → [id, how it finishes: 'pin' or 'sub' (a submission)] (text:
// `packing.hold.<id>`)
export const HOLDS = {
  waist: { waist: ['suplex', 'pin'], arm: ['armlock', 'sub'], leg: ['trip', 'sub'], head: ['nelson', 'sub'] },
  leg: { leg: ['leglift', 'pin'], arm: ['fireman', 'sub'], waist: ['legslam', 'pin'], head: ['legcrank', 'pin'] },
  head: { head: ['headlock', 'pin'], arm: ['halfnelson', 'pin'], leg: ['cradle', 'pin'], waist: ['frontslam', 'pin'] },
  arm: { arm: ['armbar', 'sub'], waist: ['armwrap', 'sub'], leg: ['dragsweep', 'pin'], head: ['headthrow', 'pin'] },
};
export const HOLD_IDS = Object.values(HOLDS).flatMap((row) => Object.values(row).map(([id]) => id));
// the hold a grip (a part's index) makes going for a part (an index), and how a hold finishes
export const holdAt = (grip, part) => HOLDS[PARTS[grip]][PARTS[part]][0];
export const finishOf = (hold) => Object.values(HOLDS).flatMap(Object.values).find(([id]) => id === hold)?.[1];
const P = () => TUNING.packing;
// points go to the attacker for what they do: a takedown into a grip, then a hold put on
export const movePoints = (res) => (res === 'takedown' ? P().ptsTakedown : res === 'hold' ? P().ptsHoldOn : 0);
// what an escape is worth to the attacker, by the depth it was made from
export const escapePoints = (depth) => (depth >= 2 ? P().ptsDanger : P().ptsHold);
// the seconds each shoot takes off the clock
export const shootSecs = () => P().roundClock / Math.max(1, P().shoots);
// the chance the defense reads the move: the depth's read, shifted by the gap in strength (each -1 … 1, from the odds)
export const readChance = (depth, gap) => clamp(P()[`read${Math.min(depth, 2)}`] + (P().edge * gap) / 2, 0, 1);
// A packer's strength from their chance to win: 0 at evens, ±1 at certain. The match is played, not drawn, so the
// strength is the one at which the packer wins about that often when matches are played (measured at the stock reads
// and edge: [chance, strength] points, a straight line between them).
const WINS_AT = [[0.5, 0], [0.549, 0.05], [0.58, 0.1], [0.617, 0.15], [0.658, 0.2], [0.728, 0.3], [0.789, 0.4], [0.887, 0.6], [0.949, 0.8], [0.988, 1], [1, 1.2]]; // (measured with reversals on)
export const strengthOf = (p) => { const q = clamp(Math.abs(p - 0.5) + 0.5, 0.5, 1), k = Math.max(1, WINS_AT.findIndex(([w]) => w >= q)), [w0, s0] = WINS_AT[k - 1], [w1, s1] = WINS_AT[k]; return Math.sign(p - 0.5) * (s0 + ((s1 - s0) * (q - w0)) / (w1 - w0)); };

// One match from a seed. s: both packers' strengths. → { ex: [the exchanges], score, winner, end, tie, first }, end
// being 'pin' | 'sub' | 'tech' | 'decision'. Each exchange: { r: round, i: shoot in round, att, depth, grip (the
// grip held, from T1), hold (the hold tried at T1, or held at T2), move, guard (parts' indexes), res, pts }, res being
// 'block' | 'takedown' | 'hold' | 'escape' | 'finish' | 'bell' (in control when the round ran out).
export function simulate(seed, s = [0, 0]) {
  const T = P(), rng = new RNG(seed), ex = [], score = [0, 0], best = [0, 0], all = [0, 1, 2, 3];
  // each packer's taste for each part at each depth, so two matches between them feel different
  const taste = [0, 1].map(() => [0, 1, 2].map(() => all.map(() => 0.5 + rng.next())));
  let att = rng.int(2), depth = 0, grip = -1, hold = null, end = null, winner = null, last = null;
  const scoreFor = (who, pts) => { score[who] += pts; best[who] = Math.max(best[who], pts); last = who; };
  for (let r = 0; r < T.rounds && !end; r++) {
    for (let i = 0; i < T.shoots && !end; i++) {
      const def = 1 - att, move = rng.weighted(all, (m) => taste[att][depth][m]);
      const guard = rng.chance(readChance(depth, s[def] - s[att])) ? move : rng.pick(all.filter((m) => m !== move));
      const e = { r, i, att, depth, grip, hold: depth === 1 ? holdAt(grip, move) : hold, move, guard, res: '', pts: 0 };
      if (guard === move) {
        // read right: the defender breaks out through one of the three other parts (by their taste). Through the part
        // opposite the one attacked, it is a reversal: the defender turns the move into their own, a grip (from a grab
        // or a hold going on: T1) or a hold (from a finish going on: T2, the hold their grip makes on the part worked),
        // scored as that takedown is; the other way, a block or an escape as ever. The reversed packer gets the usual
        // chance to escape it (or reverse it back) on the next shoot.
        const route = rng.weighted(all.filter((m) => m !== move), (m) => taste[def][depth][m] * (m === OPPOSITE[move] ? T.reverse ?? 1 : 1)); e.route = route;
        if (route === OPPOSITE[move]) {
          e.res = 'reverse'; e.rev = depth === 2 ? 2 : 1; grip = route; hold = e.rev === 2 ? holdAt(route, move) : null; depth = e.rev; e.revHold = hold;
          e.pts = movePoints('takedown') + (e.rev === 2 ? movePoints('hold') : 0); scoreFor(def, e.pts);
        } else if (depth === 0) e.res = 'block';
        else { e.res = 'escape'; e.pts = escapePoints(depth); scoreFor(att, e.pts); depth = 0; grip = -1; hold = null; }
        att = def;
      } else if (depth === 0) { e.res = 'takedown'; depth = 1; grip = move; e.pts = movePoints('takedown'); scoreFor(att, e.pts); }
      else if (depth === 1) { e.res = 'hold'; depth = 2; hold = e.hold; e.pts = movePoints('hold'); scoreFor(att, e.pts); }
      else { e.res = 'finish'; end = finishOf(hold); winner = att; }
      ex.push(e);
      if (!end && T.techLead > 0 && Math.abs(score[0] - score[1]) >= T.techLead) { end = 'tech'; winner = score[0] > score[1] ? 0 : 1; }
    }
    // the round runs out with a packer in control (their points already scored): they stand up for the next round
    if (!end && depth > 0) { ex.push({ r, i: T.shoots, att, depth, grip, hold, move: -1, guard: -1, res: 'bell', pts: 0 }); depth = 0; grip = -1; hold = null; att = 1 - att; }
  }
  let tie = null;
  if (!end) {
    end = 'decision';
    if (score[0] !== score[1]) winner = score[0] > score[1] ? 0 : 1;
    // tied: the higher-value move, then the last to score, then the referee's call
    else if (best[0] !== best[1]) { winner = best[0] > best[1] ? 0 : 1; tie = 'best'; }
    else if (last != null) { winner = last; tie = 'last'; }
    else { winner = rng.int(2); tie = 'ref'; }
  }
  return { seed, s, ex, score, winner, end, tie, first: ex[0]?.att ?? 0 };
}

// ---------- the bets ----------
// The ladder, each a longer price than the one before: to win; to win by a finish (a pin or a submission); to win by a
// finish in a named round. A ticket comes in only if every part does.
// Each round's own result: who won it (more points in it; level, the last to score in it; nobody scoring, nobody) and
// what each packer did in it: points, takedowns, holds put on, escapes, reversals. A mechanism of the match, for the broadcast
// (the round's stats, the desk's word on it, the round winner's highlights); the match itself is still won on the
// whole (the finish, or the points). → [{ r, pts, td, holds, esc, winner }], one a round they wrestled
export function roundsOf(m) {
  const out = [];
  for (const e of m.ex) {
    const R = out[e.r] || (out[e.r] = { r: e.r, pts: [0, 0], td: [0, 0], holds: [0, 0], esc: [0, 0], rev: [0, 0], last: null, winner: null });
    if (e.pts) { R.pts[scorerOf(e)] += e.pts; R.last = scorerOf(e); }
    if (e.res === 'takedown') R.td[e.att]++; else if (e.res === 'hold') R.holds[e.att]++; else if (e.res === 'escape') R.esc[1 - e.att]++; else if (e.res === 'reverse') R.rev[1 - e.att]++;
  }
  for (const R of out) if (R) R.winner = R.pts[0] !== R.pts[1] ? (R.pts[0] > R.pts[1] ? 0 : 1) : R.last;
  return out.filter(Boolean);
}
export const PACK_MARKETS = ['win', 'finish', 'r1', 'r2', 'r3'];
export function packHit(m, pick, market = 'win') {
  if (m.winner !== pick) return false;
  if (market === 'win') return true;
  if (m.end !== 'pin' && m.end !== 'sub') return false;
  return market === 'finish' || m.ex.at(-1).r === Number(market.slice(1)) - 1;
}
// Each of two sides' chance of landing each bet (markets) at strengths s, by sampling N games between them with sim
// (seed, s), each landing or not by hit(game, side, market) → [{ market: chance, … }, …]. Also Globall's.
export function sampleChances(sim, hit, markets, s, seed, N, step = 0x2c1b3c6d) {
  const got = [0, 1].map(() => Object.fromEntries(markets.map((k) => [k, 0]))), margins = [];
  for (let k = 0; k < N; k++) { const m = sim((seed + Math.imul(k + 1, step)) >>> 0, s); for (const i of [0, 1]) for (const mk of markets) if (hit(m, i, mk)) got[i][mk]++; if (m.score) margins.push(m.score[0] - m.score[1]); }
  // (and how the first side finished against the second, match by match: the spread's line is set from it)
  return Object.assign(got.map((g) => Object.fromEntries(markets.map((k) => [k, g[k] / N]))), { margins });
}
// The spread (docs/BOOK.md, BK-10): the half-point line that makes a game about even to cover, from the first side's
// margins in sampled matches. A side covers when its margin plus its line is above 0: the favourite gives the line
// (−), the underdog takes it (+). → { line (the first side's), cover: [the first side's chance, the second's] }
export function spreadOf(margins) {
  if (!margins?.length) return { line: -0.5, cover: [0.5, 0.5] };
  const n = margins.length, over = (x) => margins.filter((d) => d + x > 0).length / n, lo = Math.min(...margins), hi = Math.max(...margins);
  let best = 0.5, gap = Infinity;
  for (let k = -hi - 1; k <= -lo; k++) { const x = k + 0.5, g = Math.abs(over(x) - 0.5); if (g < gap - 1e-9 || (Math.abs(g - gap) < 1e-9 && Math.abs(x) < Math.abs(best))) { gap = g; best = x; } }
  return { line: best, cover: [over(best), 1 - over(best)] };
}
// whether a side covered a line (its margin plus the line above 0)
export const covers = (m, pick, line) => m.score[pick] - m.score[1 - pick] + line > 0;
// Each packer's chance of landing each bet at strengths s, by sampling matches between them → [{ win, finish, r1, … }]
export const packChances = (s, seed = 1, N = 300) => sampleChances(simulate, packHit, PACK_MARKETS, s, seed, N);

// The match a bet will watch: the one the seed plays, between the two as strong as their real chances make them. Nothing
// is drawn first and nothing is steered: the tickets are on, the match is played, and the result is the result.
// (also a team game's, Globall's and Kickball's: sim(seed, strengths) plays one)
export function scriptBet(seed, field, sim, str = null) { return firstOnLine(seed, str ? str(field[0].win ?? field[0].p) : field.map((x) => strengthOf(x.win ?? x.p)), sim, () => true, 1); }
// A two-sided team game's strengths for the first side's chance p, calibrated (content/calibration.js, docs/BOOK.md
// BK-1): the first side at the strength that wins p of the time over the league's pairings, the other at the opposite.
// table: [[how often the first side wins, its strength] …], rising. → (p) → [s, −s]
export const calibrated = (table) => (p) => {
  if (!table?.length) { const s = clamp((p - 0.5) * 2, -1, 1); return [s, -s]; }
  const q = clamp(p, table[0][0], table.at(-1)[0]); let i = 1; while (i < table.length - 1 && table[i][0] < q) i++;
  const [p0, s0] = table[i - 1], [p1, s1] = table[i], s = p1 > p0 ? s0 + ((q - p0) / (p1 - p0)) * (s1 - s0) : (s0 + s1) / 2;
  return [s, -s];
};
// the strengths a packer priced at p is played at (docs/BOOK.md BK-1): calibrated, so they win about p of the time
export const strengthsFor = (p) => calibrated(CALIBRATION.packing)(p);
export const script = (seed, field) => scriptBet(seed, field, simulate, strengthsFor);
// the end of a team game's broadcast (Globall's and Kickball's): the winners, then the result card; and the whole of it
// at its pace
// The end (PO-1, PO-3): the camera held back on the winners celebrating for WIDE_FINAL seconds, then the close-ups, longer
// after a home win (the team and the fans stay at it). home: the side at home
export const WIDE_FINAL = 2.5;
export function wrapUp(add, beats, pace, winner, call, home = null) {
  add('final', WIDE_FINAL + (winner === home ? 8.5 : 5.5), { scene: 'final', team: winner, hype: 1, cheer: winner, call, home: winner === home, wide: WIDE_FINAL });
  add('result', 4.5, { scene: 'card', card: 'result', team: winner, hype: 0.8, cheer: winner });
  for (const b of beats) { b.t /= pace; b.dur /= pace; }
}
// The first game on a seed's line (sim(seed + k·φ, s) for k = 1, 2, …) that ok(game) accepts, or the last one tried.
// Also Globall's and Kickball's.
export function firstOnLine(seed, s, sim, ok, tries) {
  let m = null;
  for (let k = 0; k < tries; k++) { m = sim((seed + Math.imul(k + 1, 0x9e3779b1)) >>> 0, s); if (ok(m)) return m; }
  return m;
}

// ---------- the broadcast ----------
// Beats, each { kind, t, dur, ... } in seconds from the screen turning on. What each carries for the screen:
// scene ('pre' | 'ad' | 'match' | 'final'), pose (the pair's pose at the end of the beat: 'stance', 'grip:<part>',
// 'hold:<hold>', 'end:<hold>' and the rest) and from (at its start), att (who is attacking, so who leads the pose) and
// attFrom, cx (where on the mat they are), ref (the referee's signal), hype (0 … 1: how loud the crowd and the desk
// are), score (after the beat), r (round), clock ([start, end] in clock seconds), call (the overlay's line from here
// on: { key, w (who it names), w2, move | guard | part (a part's id), hold }), ads (a commercial break's three ads).
// Beside the beats: cast, the referee's and the two announcers' animals.
export const PRE_SECS = 7, ENTRANCE_SECS = 7.5, ADS = 13, AD_EACH = 12, AD_CARD = 1.4, AD_SECS = AD_CARD + 3 * AD_EACH;
const WON = { pin: 'tv.call.won.pin', sub: 'tv.call.won.sub', tech: 'tv.call.won.tech', decision: 'tv.call.won.decision' };
// the pose of a packer in control: holding a grip at T1, a hold at T2
// the holds that put the defender up over the attacker's shoulder: escaped, they come down over it, on the far side
export const OVER_SHOULDER = new Set(['fireman']);
// Every break (a grab blocked, a grip or a hold escaped) shows what was being done first: the grab lands, the hold goes
// on (a slam goes up and lands), the hold goes deeper. Then the escaper breaks out the way their momentum takes them:
// through or past the attacker to the far side (they change sides), or out the side they are on. Which way, by the
// state they break from (breakKey): standing, the way they face (a packer held from behind breaks away forward);
// lying, a roll over the shoulder their head is on; up over the shoulder, down the far side. (Worked out from the
// drawings' own poses; tests/packing.mjs checks the two agree.)
export const breakKey = (e) => (e.res === 'block' ? `grip:${PARTS[e.move]}` : e.depth === 1 ? `hold:${e.hold}` : `end:${e.hold}`);
export const BREAK_ACROSS = new Set(['grip:leg', 'grip:head', 'hold:suplex', 'end:suplex', 'hold:fireman', 'end:fireman', 'hold:legslam', 'end:legslam', 'hold:legcrank', 'hold:headlock', 'end:headlock', 'end:halfnelson', 'hold:cradle', 'end:cradle', 'hold:frontslam', 'end:frontslam', 'hold:armbar', 'end:armbar', 'hold:dragsweep', 'end:dragsweep', 'hold:headthrow', 'end:headthrow']);
export const poseOf = (depth, grip, hold) => (depth >= 2 ? `hold:${hold}` : depth === 1 ? `grip:${PARTS[grip]}` : 'stance');

// Who is working a broadcast (the referee's and the two announcers' animals), and its commercial breaks: each a break
// of three, added with add(kind, dur, o), no ad twice in a broadcast until all have run. Also Globall's.
export function crew(rng, add) {
  const cast = { ref: rng.pick(ANIMALS), desk: [rng.pick(ANIMALS), rng.pick(ANIMALS)] }, reel = rng.shuffle([...Array(ADS).keys()]);
  const adBreak = () => { const ads = reel.splice(0, 3); if (ads.length < 3) ads.push(...rng.shuffle([...Array(ADS).keys()]).slice(0, 3 - ads.length)); add('ad', AD_SECS, { scene: 'ad', ads }); };
  return { cast, adBreak };
}

export function broadcast(m) {
  const T = P(), rng = new RNG((m.seed ^ 0x5bd1e995) >>> 0), beats = [], step = shootSecs();
  // swap: the packers have changed sides (the waist grab goes round behind; a slam escaped lands on the far side)
  let t = 0, score = [0, 0], call = null, pose = 'out', att = m.first, cx = 0, clock = T.roundClock, r = 0, swap = false;
  const add = (kind, dur, o = {}) => {
    const b = { kind, t, dur, scene: 'match', from: pose, attFrom: att, cxFrom: cx, swapFrom: swap, pose, att, cx, swap, ref: 'watch', hype: 0.15, r, clock: [clock, clock], call, ...o };
    b.score = score.slice(); beats.push(b); t += dur; pose = b.pose; att = b.att; cx = b.cx; call = b.call; swap = b.swap; return b;
  };
  // how long a shoot is wriggled before it resolves: some fast, most a while, never the same twice
  const wriggle = () => (rng.chance(T.quick) ? T.holdMin * (0.3 + rng.next() * 0.5) : T.holdMin + (T.holdMax - T.holdMin) * Math.pow(rng.next(), 1.4));
  // closing in from apart: a step or two in, hand fighting; sometimes they shoot straight off it
  const engage = () => add('engage', 0.6 + rng.next() * 0.7, { pose: 'stance', hype: 0.3 });
  // out from the chairs: walk to the middle, shake hands, back off into the crouch apart, and close in
  const walkOut = () => { add('walk', 2.6 + rng.next(), { pose: 'center', cx: 0, swap: false }); add('shake', 1.6 + rng.next() * 0.6, { pose: 'shake' }); add('ready', 1.1, { pose: 'apart', ref: 'start', hype: 0.4 }); engage(); };
  const drift = (n) => clamp(cx + (rng.next() - 0.5) * n, -14, 14);
  // who is working the match, and the commercials: a break of three before the match and after each round, no ad twice
  const { cast, adBreak } = crew(rng, add);
  // from the bet: the commercials, then the packers sat by their chairs while the match is introduced, a close-up of
  // each with their card (name, record, height, weight), then out
  adBreak();
  // the entrances (BC-25): each in from their tunnel in their robe, down to their chair, their card up; then sat
  for (const w of [0, 1]) add('entrance', ENTRANCE_SECS, { scene: 'entrance', w, pose: w ? 'sit' : 'enter0', ref: 'idle', hype: 0.55, call: { key: 'tv.call.enters', w } });
  add('pre', PRE_SECS, { scene: 'pre', pose: 'sit', ref: 'idle', hype: 0.2, call: { key: 'tv.call.shortly' } });
  for (const w of [0, 1]) add('intro', 4.2, { scene: 'intro', w, hype: 0.25 });
  walkOut();
  // between rounds, before the break: a close-up of both at their chairs with the round's stats and the match's, the
  // desk on the round, then the round winner's best moments in it again (BC-19)
  const rounds = roundsOf(m), moves = [];
  const roundBreak = (n) => {
    const R = rounds[n]; if (!R) return;
    add('roundstats', 5.5, { scene: 'stats', rs: R, hype: 0.25 });
    add('rounddesk', 6, { scene: 'desk', rs: R, total: score.slice(), hype: 0.2 });
    if (R.winner == null) return;
    // (the winner's moves in it, the best first: a finish, a hold, an escape from a hold, a takedown, an escape, a block)
    const did = (x) => (x.e.res === 'escape' || x.e.res === 'block' || x.e.res === 'reverse' ? 1 - x.e.att : x.e.att) === R.winner;
    const worth = (x) => ({ reverse: 5, hold: 5, takedown: 3, escape: x.e.depth >= 2 ? 4 : 2, block: 1 }[x.e.res] ?? 0);
    const best = moves.filter((x) => x.e.r === n && did(x) && worth(x) > 0).sort((p, q) => worth(q) - worth(p) || p.b.t - q.b.t).slice(0, 2).sort((p, q) => p.b.t - q.b.t);
    for (const x of best) { const t0 = Math.max(x.prev.t, x.b.t - 1.6), t1 = x.after.t + x.after.dur; add('replay', t1 - t0, { scene: 'replay', src: [t0, t1], rs: R }); }
  };
  for (const e of m.ex) {
    if (e.r !== r) { // between rounds: back to the chairs, then out again
      add('corner', 8.5 + rng.next() * 2, { pose: 'sit', ref: 'idle', hype: 0.2, call: { key: 'tv.call.round', n: e.r + 1 } });
      roundBreak(r); adBreak(); r = e.r; clock = T.roundClock; walkOut();
    }
    const c0 = clock, c1 = Math.max(0, clock - step), here = poseOf(e.depth, e.grip, e.hold), hype = 0.15 + e.depth * 0.2, def = 1 - e.att;
    if (e.res === 'bell') { add('bell', 2.2, { ref: 'idle', w: e.att, hype: 0.6, clock: [0, 0], call: { key: 'tv.call.bell', w: e.att } }); add('reset', 1, { pose: 'escape', att: e.att }); add('apart', 1, { pose: 'apart', att: def }); continue; }
    const mid = c0 - (c0 - c1) * 0.8, part = PARTS[e.move];
    add('idle', wriggle(), { pose: here, att: e.att, hype, clock: [c0, mid] });
    // the move, and its call: a grab blocked or taken down, a hold escaped or put on, a part worked for the finish
    const brk = e.res === 'block' || (e.res === 'escape' && e.depth > 0), across = brk && BREAK_ACROSS.has(breakKey(e));
    const rev = e.res === 'reverse', next = rev ? (e.rev === 2 ? `hold:${e.revHold}` : `grip:${PARTS[e.route]}`) : brk ? (across ? 'escapeX' : 'escape') : e.res === 'escape' ? 'escape' : e.res === 'takedown' ? `grip:${part}` : e.res === 'hold' ? `hold:${e.hold}` : `end:${e.hold}`;
    const said = rev ? (e.rev === 2 ? { key: 'tv.call.reversesHold', w: def, w2: e.att, hold: e.revHold } : { key: 'tv.call.reverses', w: def, w2: e.att, move: PARTS[e.route] })
      : e.depth === 2 ? { key: 'tv.call.works', w: e.att, part }
      : e.res === 'block' ? { key: 'tv.call.blocks', w: def, guard: PARTS[e.guard] }
      : e.depth === 0 ? { key: 'tv.call.executes', w: e.att, move: part }
      : { key: e.res === 'escape' ? 'tv.call.escapes' : 'tv.call.puts', w: e.res === 'escape' ? def : e.att, hold: e.hold };
    const slam = e.res === 'hold' && AIR_HOLDS.has(e.hold); // (a slam goes up through the air and lands: a longer move)
    // A shoot plays out in order: the attacker's move to its end (the grab lands; the hold goes on, a slam up and down;
    // the hold goes deeper), then the defender's answer from there: held (the next shoot starts in it), an escape out
    // with the momentum (across to the far side or out their own side: BREAK_ACROSS), or a reversal (from there to the
    // start of their own move, then that move played out). So a break or a reversal is a longer move.
    const fought = brk, lands = e.res === 'escape' && e.depth === 1 && AIR_HOLDS.has(e.hold);
    const prev = beats.at(-1);
    // (a reversal: the move goes on, then the defender turns it, coming round into their own grip or hold: the sides
    // kept, unless their grip goes round behind)
    const behind = (p) => p === 'waist' || p === 'arm', turns = rev ? e.rev === 1 && behind(PARTS[e.route]) : (e.res === 'takedown' && behind(part)) || across;
    // (each in time for the attacker's move played out in full, as long as it takes when it lands, then the answer: BC-30)
    const attempt = e.depth === 0 ? 0.6 : e.depth === 1 && AIR_HOLDS.has(e.hold) ? 1.3 : 0.8, behindTD = e.res === 'takedown' && turns;
    const mv = add('move', (rev ? attempt + 0.3 + 0.9 + 1.0 + (e.rev === 2 && AIR_HOLDS.has(e.revHold) ? 0.4 : 0) : slam ? 1.1 : lands ? attempt + 0.3 + 1.6 : e.res === 'block' ? attempt + 0.3 + 1.3 : fought ? attempt + 0.3 + 1.5 : behindTD ? 1.3 : 0.5) + rng.next() * 0.35, { swap: turns ? !swap : swap, pose: next, att: rev ? def : e.att, ex: e, hype: hype + 0.15, clock: [mid, c1], call: said });
    clock = c1; moves.push({ e, b: mv, prev, get after() { return beats[beats.indexOf(mv) + 1] || mv; } });
    if (e.res === 'block') {
      // the break: the blocker shoves off, they settle into the crouch apart, and close in again
      add('react', 0.9 + rng.next() * 0.6, { pose: 'apart', att: def, ref: 'block', hype: 0.35, cx: drift(14), clock: [c1, c1] }); engage();
    } else if (e.res === 'escape') {
      score[e.att] += e.pts;
      add('react', 1.8 + rng.next() * 0.7, { pose: 'apart', att: def, ref: 'escape', pts: e.pts, w: e.att, hype: 0.85, cx: drift(10), clock: [c1, c1],
        ...(e.depth === 2 ? { call: { key: 'tv.call.slips', w: def, part } } : {}) }); engage();
    } else if (rev) { // the reverser scores as the takedown they landed (a grip, or a hold)
      score[def] += e.pts;
      add('react', 1.3 + rng.next() * 0.6, { ref: e.rev === 2 ? 'danger' : 'takedown', pts: e.pts, w: def, hype: 0.9, clock: [c1, c1] });
    } else if (e.res === 'finish') { // the end state of the hold, fought to the last: the shoulders down, or the tap
      const pin = finishOf(e.hold) === 'pin';
      add('endfight', 3.6 + rng.next() * 1.6, { ref: pin ? 'down' : 'close', hype: 1, clock: [c1, c1] });
      add('end', 2.2, { ref: pin ? 'pin' : 'stop', hype: 1, call: { key: pin ? 'tv.call.pins' : 'tv.call.taps', w: pin ? e.att : def, w2: pin ? def : e.att, hold: e.hold }, clock: [c1, c1] });
    } else {
      score[e.att] += e.pts; // (the points go up as the referee signals them)
      add('react', 1.1 + rng.next() * 0.7, { ref: e.res === 'takedown' ? 'takedown' : 'danger', pts: e.pts, w: e.att, hype: 0.7 + e.depth * 0.15, clock: [c1, c1] });
    }
  }
  const lastClock = beats.at(-1).clock[1];
  // the end: the referee raises the winner's arm; the winner flexes to the front stands, then turns to the back ones,
  // while the loser trudges back to the chair and sits, head in hands
  add('result', 2.6, { scene: 'final', pose: 'raise', att: m.winner, ref: 'raise', hype: 1, score: m.score.slice(), clock: [lastClock, lastClock], call: { key: WON[m.end], w: m.winner, tie: m.tie } });
  beats.at(-1).score = m.score.slice();
  add('flex', 3.6, { scene: 'final', pose: 'flex', ref: 'idle', hype: 1 });
  add('flexback', 3.6, { scene: 'final', pose: 'flexback', ref: 'idle', hype: 0.9 });
  for (const b of beats) { b.t /= T.pace || 1; b.dur /= T.pace || 1; if (b.src) b.src = b.src.map((x) => x / (T.pace || 1)); }
  return { beats, total: t / (T.pace || 1), match: m, cast };
}

// The highlights of a broadcast: any escape or reversal from a grip or a hold (T2 and up), any hold put on and any finish (a T2
// execution and up). Each a clip [t0, t1]: a moment before the move, through the call after it (the pin or the tap).
export const isHighlight = (e) => !!e && (((e.res === 'escape' || e.res === 'reverse') && e.depth >= 1) || (e.res === 'hold' && e.depth === 1) || e.res === 'finish');
export function highlights(bc) {
  const B = bc.beats, out = [];
  B.forEach((b, i) => {
    if (b.kind !== 'move' || !isHighlight(b.ex)) return;
    let n = i + 1; if (b.ex.res === 'finish') while (n < B.length - 1 && B[n].kind !== 'end') n++;
    const last = B[Math.min(n, B.length - 1)];
    out.push({ t0: Math.max(B[i - 1]?.t ?? b.t, b.t - 2.2), t1: last.t + last.dur, ex: b.ex });
  });
  return out;
}

// The broadcast at `sec` seconds in: the beat, how far through it (k, 0 … 1) and the clock then. Past the end: the
// last beat, held.
export function frame(bc, sec) {
  const B = bc.beats; if (!B?.length) return { b: { t: 0, dur: 1, clock: [0, 0], kind: 'none' }, i: -1, k: 0, clock: 0, over: true }; // (no beats yet, or none at all: an empty picture, never a crash)
  let lo = 0, hi = B.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid].t <= sec) lo = mid; else hi = mid - 1; }
  const b = B[lo], k = clamp((sec - b.t) / (b.dur || 1), 0, 1);
  return { b, i: lo, k, clock: b.clock[0] + (b.clock[1] - b.clock[0]) * k, over: sec >= bc.total };
}
