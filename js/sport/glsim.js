// Globall on the matchup engine (docs/GLOBALL.md Stage 11, GE-1 … GE-25; docs/MATCHUPS.md). A match played by its
// twenty-two: every man has a place on the pitch and a body that gets him about (GE-2 … GE-7: his top speed, his
// acceleration, the pace he keeps through a turn, his technique under all of it), and every moment is the men's own:
// the man on the ball reads the pitch (GE-8) and plays the best of what he sees by his position's ways (GE-13 … GE-16),
// and whatever then happens between two men is a matchup from js/content/glmatch.js or a race (who gets to the ball,
// to the pass's line, to the place a shot is going). No chances: where the old game had a rate, this has a read, a
// matchup or a race (GE-22).
//
// The match comes out as the old one did (sport/globall.js's broadcast and channel read it): a list of plays, each
// { act, c0, c1, s0, s1, res, … } with the ball's man before and after in the frame of the side on it (x up the pitch
// from its own goal line 0 to the other's 100, y across from its left touchline 0 to its right 1), and now, on every
// play, where all twenty-two are as it ends (pos: [[x, y] × 11, [x, y] × 11], pitch frame: club 0 attacking right in
// the first half) and what each man did (acts), so the cameras can play the sim (GE-23).
//
// Units: the pitch is 100 m long and 60 m wide; y is a share of the width (× 60 for metres). Times are match seconds.
import { RNG, clamp } from '../util.js';
import { TUNING } from '../content/tuning.js';
import { GL_MATCH } from '../content/glmatch.js';
import { anonSquad } from '../content/glskills.js';
import { roll, tablePhase, sideValue, LOSE, ESCAPE, COUNTER } from './matchup.js';
import * as GL from './globall.js';
import { CLUBS } from '../content/clubs.js';

const W = 60;
const T = () => TUNING.globall;
// GE-20 the plans a side can play (its manager's, by its formation and its players): line (how far up its back line
// stands, metres, against the plain shape), compact (how narrow it gets without the ball, 1 the plain shape), press
// (how far up the pitch it closes the ball down: 1 everywhere, 0 only at its own box), risk (how much it will put a
// pass forward at risk for the ground it gains), long (how much it likes the ball over the top), wide (how much it
// plays it out wide and crosses), carry (whether its defenders bring it out themselves against a side sat deep)
export const PLANS = {
  possession: { line: 2, compact: 0.9, press: 0.55, risk: 0.8, long: 0.6, wide: 0.9, carry: 1 },
  direct: { line: -2, compact: 1, press: 0.45, risk: 1.25, long: 1.7, wide: 1, carry: 0 },
  counter: { line: -8, compact: 0.8, press: 0.3, risk: 1.15, long: 1.4, wide: 1, carry: 0 },
  press: { line: 7, compact: 0.85, press: 0.85, risk: 1.05, long: 0.9, wide: 1, carry: 1 },
  wing: { line: 0, compact: 1, press: 0.5, risk: 1, long: 1, wide: 1.6, carry: 0 },
  lowblock: { line: -13, compact: 0.72, press: 0.25, risk: 0.9, long: 1.25, wide: 1, carry: 0 },
};
export const PLAN_OF = { '4-4-2': 'wing', '4-3-3': 'possession', '3-5-2': 'possession', '5-3-2': 'lowblock', '3-4-3': 'press', '5-2-3': 'counter', '4-2-4': 'direct', '3-3-4': 'direct' };
const SIT_DEEP = new Set(['lowblock', 'counter']);
const TIRE_ROLE = { gk: 0.25, df: 0.85, mf: 1.1, fw: 1 }, NEXT_ROLE = { fw: ['mf'], mf: ['fw', 'df'], df: ['mf'] };
// the goal's targets as points on the goal (u across from its centre, metres, + to the shooter's near side; h up)
const AIM = { highPost: [3.1, 2.0], lowPost: [3.2, 0.3], highCorner: [-3.1, 2.1], lowCorner: [-3.2, 0.3], high: [0, 2.25], legs: [0, 0.15], farPost: [-3.2, 0.4], farCorner: [-3.0, 2.0] };
const PHASE = Object.fromEntries(Object.entries(GL_MATCH).map(([k, tb]) => [k, tablePhase(tb)]));
const SURE_REL = { pow: 'LEEE', agi: 'ELEE', spd: 'EELE', tec: 'EECL' };
const PEN_STRIKE = tablePhase({ ...GL_MATCH.strike, rel: SURE_REL });
const sig = (x) => 1 / (1 + Math.exp(-x));
const d2 = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * W);

// GE-2 … GE-4 a body's numbers, for the checks: its top speed (metres a second) by its running PAST and its legs, the
// seconds it takes to get to it from a stand, and how much of its pace it keeps through a turn (cos: the cosine of the
// angle turned)
export const paceOf = (run, legs = 1) => (T().vMin + T().vSpan * run.spd) * (0.78 + 0.22 * legs);
export const accelSecs = (run, legs = 1) => Math.max(0.6, T().accMax - T().accSpan * run.pow * (0.85 + 0.15 * legs));
export const turnKeeps = (run, cos) => 1 - ((1 - cos) / 2) * (1 - run.agi) * T().turnCost;

export function simulate(seed, s = [0, 0], formations = null, o = {}) {
  const Tn = T(), quick = !!o.quick, rng = new RNG(seed), // (quick: a match nobody will watch, played without keeping where everyone stood)
    ev = [], score = [0, 0], stop = [], first = rng.int(2);
  formations ??= GL.drawnFormations(seed);
  const L = GL.lineups({ seed, formations }), cards = [new Map(), new Map()];
  // the two squads (each club's own, GE-1; a match with no clubs named plays two made from its seed) and their plans (GE-20)
  const club = (t) => (o.clubs ? CLUBS[o.clubs[t]] : null);
  const SQ = [0, 1].map((t) => o.squads?.[t] ?? club(t)?.squad ?? anonSquad(formations[t], (seed ^ (0x2b5 * (t + 1))) >>> 0));
  const plan0 = [0, 1].map((t) => o.plans?.[t] ?? club(t)?.plan ?? PLAN_OF[formations[t]] ?? 'possession');
  const fit = new RNG((seed ^ 0x7a11f00d) >>> 0);
  L.forEach((x) => { x.off = new Set(); x.sq = x.roles.map((_, i) => i); x.legs = x.roles.map(() => 1); x.engine = Array.from({ length: 16 }, () => 0.8 + fit.next() * 0.4); x.used = new Set(); x.subs = 0; x.windows = 0; });
  const league = !!o.league; // (GC-8: a league match can be drawn; no extra time, no penalties)
  const man = (t, i) => SQ[t][L[t].sq[i]];
  const sk = (t, i, k) => man(t, i).eff[k];
  // ---- where everyone is: pitch frame (club 0 attacking right in the first half) ----
  const P = [0, 1].map(() => Array.from({ length: 11 }, () => ({ x: 50, y: 0.5, vx: 0, vy: 0, down: -1 })));
  let ph = 0, clock = 0;
  const right = (t) => GL.attacksRight(t, ph);
  const fr = (t, x, y) => (right(t) ? [x, y] : [100 - x, 1 - y]); // (pitch ↔ a side's frame: the same either way)
  const at = (t, i) => fr(t, P[t][i].x, P[t][i].y); // (where a man is, in his side's frame)
  const on = (t, i) => !L[t].off.has(i);
  const outfield = (t) => [...Array(11).keys()].filter((i) => i > 0 && on(t, i));
  // ---- bodies: GE-2 … GE-7 ----
  const topOf = (t, i, ball = false) => { const r = sk(t, i, 'running'), legs = L[t].legs[i]; let v = Tn.vMin + Tn.vSpan * r.spd; v *= 0.78 + 0.22 * legs; if (ball) v *= 0.8 + 0.12 * sk(t, i, 'dribbling').spd; return v; };
  const accOf = (t, i) => topOf(t, i) / Math.max(0.6, Tn.accMax - Tn.accSpan * sk(t, i, 'running').pow * (0.85 + 0.15 * L[t].legs[i]));
  const reactOf = (t, i) => Tn.react - Tn.reactSpan * sk(t, i, 'reading').spd;
  // how long a man needs to get to a point (pitch frame) from where he is, going the way he is going: his reaction, the
  // turn it costs him (GE-4), his acceleration up to his top speed (GE-3)
  function reach(t, i, px, py, react = true) {
    const p = P[t][i], dx = px - p.x, dy = (py - p.y) * W, D = Math.hypot(dx, dy); if (D < 0.4) return 0;
    const top = topOf(t, i), a = accOf(t, i), v = Math.hypot(p.vx, p.vy), along = v > 0.1 ? (p.vx * dx + p.vy * dy) / (v * D) : 1;
    const v0 = Math.max(0, v * along), turn = v > 1 ? ((1 - along) / 2) * (1 - sk(t, i, 'running').agi) * Tn.turnSecs : 0;
    const ta = Math.max(0, (top - v0) / a), da = ((v0 + top) / 2) * ta;
    const run = D <= da ? (-v0 + Math.sqrt(v0 * v0 + 2 * a * D)) / a : ta + (D - da) / top;
    return (react ? reactOf(t, i) : 0) + turn + run + Math.max(0, p.down - clock);
  }
  // ---- the shape and the plan: where each man goes when he is not the one the ball is about ----
  const foulsBy = new Map(); let shields = 0, sideways = 0, poss = 0, hold = null, ball = { x: 50, y: 0.5 }, mark = [new Map(), new Map()], presser = [-1, -1], focus = new Map();
  const planOf = (t) => {
    let k = plan0[t]; const late = ph % 2 === 1 && clock > GL.phaseLen(ph) * 0.6, d = score[t] - score[1 - t];
    if (late && d < 0) k = PLANS[k].long > 1.2 ? 'direct' : 'wing'; else if (late && d > 0 && clock > GL.phaseLen(ph) * 0.75) k = 'lowblock';
    return PLANS[k];
  };
  // the last line a forward can stand on (his side's frame): level with the other side's second-last man
  let lineAt = -1; const lineMemo = [0, 0];
  const lineOf = (t) => { if (lineAt !== clock) { lineAt = clock; lineMemo[0] = lineOf0(0); lineMemo[1] = lineOf0(1); } return lineMemo[t]; };
  const lineOf0 = (t) => { const xs = [...Array(11).keys()].filter((i) => on(1 - t, i)).map((i) => 100 - at(1 - t, i)[0]).sort((a, b) => b - a); return Math.max(50, xs[1] ?? 50); };
  function shapeOf(t, i) {
    const att = poss === t, [bx, by] = fr(t, ball.x, ball.y), X = L[t], pl = planOf(t);
    let [x, y] = GL.homeOf(i, bx, by, att, X);
    if (i === 0) { // (the goalkeeper on the line from the ball to the middle of his goal, off it as far as the ball is away)
      const d = d2(bx, by, 0, 0.5), k = att ? clamp(4 + (bx - 30) * 0.2, 4, 18) : clamp(1.2 + (d - 12) * 0.1, 1, 9); const ang = Math.atan2((by - 0.5) * W, bx);
      return [Math.min(k * Math.cos(ang), 18), 0.5 + (k * Math.sin(ang)) / W];
    }
    if (!att) { y = 0.5 + (y - 0.5) * pl.compact; if (X.roles[i] === 'df') x += pl.line; else x += pl.line * 0.6; }
    if (att && X.roles[i] === 'fw') x = Math.min(x, lineOf(t) - 0.8);
    if (att && X.roles[i] !== 'gk') { const p = at(t, i), hb = hold && hold.t === t ? at(t, hold.i) : null; if (hb && d2(p[0], p[1], hb[0], hb[1]) < 26) { x += (hb[0] - x) * 0.18; y += (hb[1] - y) * 0.2; } } // (near the man on the ball: closer, to give him the pass)
    return [clamp(x, 1, 99), clamp(y, 0.03, 0.97)];
  }
  function targetOf(t, i) {
    const f = focus.get(t * 11 + i); if (f) return f;
    if (poss !== t && presser[t] === i && hold) { const c = P[hold.t][hold.i], g = right(t) ? 0 : 100, k = 1.1 / Math.max(1, Math.abs(c.x - g)); return [c.x + (g - c.x) * k, c.y, 1]; }
    if (poss !== t && mark[t].has(i)) { const j = mark[t].get(i), a = P[1 - t][j], g = right(t) ? 0 : 100, home = fr(t, ...shapeOf(t, i)), tight = 1.6 + 2.6 * (1 - sk(t, i, 'marking').tec);
      const gx = a.x + Math.sign(g - a.x) * tight, gy = a.y + (0.5 - a.y) * 0.08; if (d2(gx, gy, home[0], home[1]) < 20) return [gx, gy, 0.85]; }
    const [x, y] = shapeOf(t, i), p = fr(t, x, y); return [p[0], p[1], 0.55];
  }
  // GE-7 everyone a little at a time: each to where he is going, at the pace he goes, up to it by his power, through a
  // turn by his agility; the man on the ball carries it
  const stepOn = (p, dt) => { p.x = clamp(p.x + p.vx * dt, 0.5, 99.5); p.y = clamp(p.y + (p.vy * dt) / W, 0.01, 0.99); };
  function moveAll(secs) {
    const n = Math.max(1, Math.ceil(secs / 0.3)), dt = secs / n;
    for (let s = 0; s < n; s++) {
      for (const t of [0, 1]) for (let i = 0; i < 11; i++) {
        if (!on(t, i)) continue;
        const p = P[t][i];
        if (p.dec && p.down > clock) { // (GB-27 a slide: on along the line he went in on, slowing evenly to a stop on the grass as it ends)
          const v = Math.hypot(p.vx, p.vy), h = Math.max(0, Math.min(dt, p.decEnd - clock)), nv = Math.max(0, v - p.dec * h), go = ((v + nv) / 2) * h, ux = v ? p.vx / v : 0, uy = v ? p.vy / v : 0;
          p.x = clamp(p.x + ux * go, 0.5, 99.5); p.y = clamp(p.y + (uy * go) / W, 0.01, 0.99); p.vx = ux * nv; p.vy = uy * nv; if (p.down <= clock + dt) p.dec = 0; continue; } // (then down on the grass a moment, still, and up)
        if (p.down > clock) { p.vx *= 0.5; p.vy *= 0.5; stepOn(p, dt); continue; } // (down or committed: his momentum carries him on, slowing)
        const [tx, ty, k] = targetOf(t, i), dx = tx - p.x, dy = (ty - p.y) * W, D = Math.hypot(dx, dy), withBall = hold && hold.t === t && hold.i === i;
        const top = topOf(t, i, withBall) * k, a = accOf(t, i), v = Math.hypot(p.vx, p.vy);
        if (D < 0.25) { const nv = Math.max(0, v - 2 * a * dt); p.vx = v ? (p.vx / v) * nv : 0; p.vy = v ? (p.vy / v) * nv : 0; }
        else {
          const ux = dx / D, uy = dy / D, cos = v > 0.2 ? (p.vx * ux + p.vy * uy) / v : 1, keep = 1 - ((1 - cos) / 2) * (1 - sk(t, i, 'running').agi) * Tn.turnCost;
          const want = Math.min(top, D / 0.5); let nv = v * keep; nv = nv < want ? Math.min(want, nv + a * dt) : Math.max(want, nv - 2 * a * dt);
          p.vx = ux * nv; p.vy = uy * nv;
        }
        stepOn(p, dt);
        if (Math.hypot(p.vx, p.vy) > 5.5) L[t].legs[i] = Math.max(0.05, L[t].legs[i] - (dt * Tn.sprintTire) / L[t].engine[L[t].sq[i]]);
      }
      if (hold) { const c = P[hold.t][hold.i], v = Math.hypot(c.vx, c.vy); ball.x = c.x + (v > 0.5 ? (c.vx / v) * 0.6 : 0); ball.y = c.y + (v > 0.5 ? (c.vy / v) * 0.6 / W : 0); }
      clock += dt; tire(dt);
      if (!quick) trkBuf.push([clock, packNow()]); // (GV-1, TV-24 where everyone was at every step (0.3 s at most): the cameras play the match from it, so nobody is drawn anywhere he did not run to)
    }
  }
  const tire = (dt) => { if (ph > 3) return; for (const X of L) X.roles.forEach((r, i) => { if (!X.off.has(i)) X.legs[i] = Math.max(0.05, X.legs[i] - (dt * Tn.tireRate * TIRE_ROLE[r]) / X.engine[X.sq[i]]); }); };
  // GE-9 marks: the side without the ball, each outfield man on the attacker nearest his place (the most dangerous
  // first), the nearest to the ball by time going to it (the press) where his side's plan presses
  function setMarks() {
    const t = 1 - poss; mark[t] = new Map(); presser[t] = -1; mark[poss] = new Map(); presser[poss] = -1;
    if (hold && hold.t === poss) {
      const c = P[poss][hold.i], [cx] = fr(poss, c.x, c.y), pl = planOf(t);
      let best = -1, bt = Infinity; for (const i of outfield(t)) { const r = reach(t, i, c.x, c.y, false); if (r < bt) { bt = r; best = i; } }
      if (best >= 0 && (cx > 62 * (1 - pl.press) || bt < 1.2)) presser[t] = best;
    }
    const atk = outfield(poss).filter((j) => !(hold && hold.t === poss && hold.i === j)).sort((a, b) => at(poss, b)[0] - at(poss, a)[0]);
    const free = new Set(outfield(t).filter((i) => i !== presser[t]));
    for (const j of atk) {
      const a = P[poss][j]; let best = -1, bd = 22;
      for (const i of free) { const h = fr(t, ...shapeOf(t, i)), d = d2(h[0], h[1], a.x, a.y); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { mark[t].set(best, j); free.delete(best); }
    }
  }
  // ---- the record ----
  let st = null, changes = null, subFrom = null, restart = null, reg = null, possAt = { team: -1, x: 50, at: 0 };
  let lastPos = null, trkBuf = [];
  const posNow = () => P.map((S) => S.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 1000) / 1000]));
  // (a track's step, packed: x, y for each of the twenty-two, club 0's first; a step every 0.3 s of a match is a lot of them)
  // (as whole numbers: x × 300 and y × 30000, to a third of a centimetre; GL.unpackStep reads one back)
  const packNow = () => { const a = new Int16Array(44); let k = 0; for (const S of P) for (const p of S) { a[k++] = Math.round(p.x * 300); a[k++] = Math.round(p.y * 30000); } return a; };
  const push = (act, c0, s1, e = {}) => {
    if (changes) { e = { ...e, changes, subSecs: Tn.subSecs * changes.length }; changes = null; if (subFrom != null) c0 = Math.min(c0, subFrom); }
    subFrom = null; const trk = trkBuf.filter((k) => k[0] > c0 + 1e-6 && k[0] < clock - 1e-6); trkBuf = [];
    const p = { ph, c0, c1: clock, rest: 0, act, s0: st && { ...st }, s1: s1 && { ...s1 }, ...e, ...(quick ? {} : { pos0: lastPos, pos: (lastPos = posNow()) }), ...(trk.length ? { trk } : {}) };
    if (s1) { if (s1.team !== possAt.team) possAt = { team: s1.team, x: s1.x, at: clock }; st = { ...s1 }; }
    p.score = score.slice(); ev.push(p); return p;
  };
  // (the dead time after a play, the scorer away to the corner, the shooter's hands on his head: the play's own, and match time)
  const rested = (p, secs) => { const k0 = p.c1; moveAll(secs); (p.trk ||= []).push([k0, p.pos], ...trkBuf.filter((k) => k[0] < clock - 1e-6)); trkBuf = []; p.rest = secs; p.c1 = clock; p.pos = lastPos = posNow(); return p; };
  const stOf = (t, i, mk = -1, extra = {}) => { const [x, y] = at(t, i); return { team: t, who: i, x, y, mk, ...extra }; };
  const setHold = (t, i) => { if (!hold || hold.t !== t || hold.i !== i) shields = 0; if (t !== poss) sideways = 0; hold = { t, i }; poss = t; const c = P[t][i]; ball.x = c.x; ball.y = c.y; focus.clear(); setMarks(); };
  // GE-11 who is on the man with the ball (his side's frame): the nearest by time if he can be on him in a moment, and a
  // second if he can be too
  function markersOf(t, i) {
    const c = P[t][i], out = [];
    for (const j of outfield(1 - t)) { const r = reach(1 - t, j, c.x, c.y, false), d = d2(c.x, c.y, P[1 - t][j].x, P[1 - t][j].y); if (d < Tn.markDist || r < Tn.engage) out.push({ j, r: d < 2 ? 0 : r }); }
    return out.sort((a, b) => a.r - b.r);
  }
  // ---- the value of the ball at a place (the danger it is in for the side without it) ----
  // V: how dangerous a place on the pitch is for the side on the ball there (its frame): near the goal and in front of
  // it most (the lever Tn.danger: how quickly a place's worth falls away with its distance from the goal)
  const V = (x, y) => { const d = d2(x, y, 100, 0.5), front = Math.max(0.15, Math.cos(Math.atan2(Math.abs(y - 0.5) * W, Math.max(0.1, 100 - x)))); return 0.006 + 0.32 * Math.exp(-d / Tn.danger) * front; };
  // a pass's ball: along the grass struck to arrive with some pace (GE-16 for its pace off the foot), or lofted
  const groundV0 = (t, i, D) => Math.min(Tn.passV0 + Tn.passV0Span * sk(t, i, 'passing').pow, Math.sqrt(Tn.passArrive ** 2 + 2 * Tn.roll * D));
  const groundT = (v0, D) => { const disc = v0 * v0 - 2 * Tn.roll * D; return disc <= 0 ? Infinity : (v0 - Math.sqrt(disc)) / Tn.roll; };
  const loftT = (D) => Tn.loftBase + D / Tn.loftV;
  // the race for a pass's line: the opponent who can be on it soonest before the ball has gone by, and by how much
  // (his margin: the ball's time there less his; more than nought, he is there first)
  function lineRace(t, from, to, v0, loft) {
    const D = d2(from[0], from[1], to[0], to[1]), out = { j: -1, m: -Infinity, at: null };
    const samples = loft ? [1] : [0.25, 0.5, 0.75, 0.92, 1], tMax = loft ? loftT(D) : groundT(v0, D), sx = to[0] - from[0], sy = (to[1] - from[1]) * W;
    for (const j of [...Array(11).keys()].filter((k) => on(1 - t, k))) {
      { const p = P[1 - t][j], qx = p.x - from[0], qy = (p.y - from[1]) * W, f = clamp((qx * sx + qy * sy) / Math.max(1, sx * sx + sy * sy), 0, 1), off = Math.hypot(qx - sx * f, qy - sy * f); if (off > 3 + 9.5 * (isFinite(tMax) ? tMax : 4)) continue; } // (too far from its line to get there in its time)
      for (const f of samples) {
        const px = from[0] + (to[0] - from[0]) * f, py = from[1] + (to[1] - from[1]) * f, tb = loft ? loftT(D) : groundT(v0, D * f);
        const tj = reach(1 - t, j, px, py) - (loft ? 0.25 : 0.55); // (a leg out, a stretch: he need not get his body there)
        if (tb - tj > out.m) { out.m = tb - tj; out.j = j; out.at = [px, py]; out.f = f; }
      }
    }
    return out;
  }
  // ---- GE-8 the read: the man on the ball against the men round him; what he sees ----
  function vision(t, i) { const mk = markersOf(t, i)[0], r = roll(rng, PHASE.vision, { val: sk(t, i, 'reading'), lead: sk(t, i, 'reading') }, mk ? { val: sk(1 - t, mk.j, 'marking'), lead: sk(1 - t, mk.j, 'marking') } : null); return r.rel; }
  // ---- what a man on the ball can do, and what each is worth to him (GE-13 … GE-16) ----
  function options(t, i, marked, doubled) {
    const role = L[t].roles[i], c = P[t][i], [cx, cy] = at(t, i), pl = planOf(t), opp = planOf(1 - t), out = [], lost = (x, y) => V(100 - x, 1 - y); // (what it is worth to them if they win it there)
    const legs = L[t].legs[i];
    // the shot
    const dG = d2(cx, cy, 100, 0.5);
    if (role !== 'gk' && dG < Tn.shootFrom && cx > 70) { const q = shotQ(t, i) * (marked ? (doubled ? 0.25 : 0.45) : 1); /* (with a man on him: snatched, and likely into him) */ out.push({ k: 'shoot', ev: q * (role === 'fw' ? 1.15 : role === 'df' ? 0.8 : 1), q }); }
    // the passes: to each man he can see, along the grass or over the top, to him or into the space in front of his run
    for (const j of outfield(t).concat(role === 'df' || role === 'gk' ? [] : [0])) {
      if (j === i) continue;
      const p = P[t][j], [jx, jy] = at(t, j), back = jx < cx - 3;
      if (back && role === 'df') continue; // (GE-13 a defender never plays it back)
      if (j === 0 && cx > 45) continue;
      const D = d2(c.x, c.y, p.x, p.y); if (D < 4 || D > 62) continue;
      const kinds = [];
      if (D < 38) kinds.push('ground');
      if (D > 18) kinds.push('loft');
      // a ball into the space ahead of a man running in behind (a forward or a wide man with room past the line)
      const line = lineOf(t), runIn = (L[t].roles[j] === 'fw' || (L[t].roles[j] === 'mf' && Math.abs(jy - 0.5) > 0.3)) && jx > line - 6 && jx < 96 && cx < line;
      for (const k of kinds.concat(runIn ? ['through'] : [])) {
        let rx = p.x, ry = p.y;
        if (k === 'through') { const ahead = fr(t, Math.min(97, line + 7), jy); rx = ahead[0]; ry = ahead[1]; }
        const loft = k === 'loft' || (k === 'through' && D > 28), RD = d2(c.x, c.y, rx, ry), v0 = groundV0(t, i, RD), tb = loft ? loftT(RD) : groundT(v0, RD);
        if (!isFinite(tb)) continue;
        if (k === 'through' && reach(t, j, rx, ry) > tb + 0.6) continue;
        const race = lineRace(t, [c.x, c.y], [rx, ry], v0, loft), [ex, ey] = fr(t, rx, ry);
        const press = Math.min(...outfield(1 - t).map((q) => reach(1 - t, q, rx, ry) - tb)); // (how much time he will have on it)
        const ok = sig(-race.m / Tn.passRead) * sig((press + Tn.passRoom) / 0.5) * (loft ? Tn.loftSure : 1);
        let worth = V(ex, ey) * (press < 0.3 ? 0.75 : 1) * (ex > cx + 4 ? pl.risk : 1) * (loft ? pl.long : 1) * (Math.abs(ey - 0.5) > 0.32 ? pl.wide : 1);
        if (ex <= cx + 4) worth -= Tn.patience * Math.pow(sideways, 1.3); /* (GE-21: the ball moved about without going anywhere wears thin: the side wants it forward) */
        if (role === 'mf') worth *= 1.06;
        if (role === 'df' && ex > cx + 15) worth *= 1.05;
        const ip = race.at ? fr(t, race.at[0], race.at[1]) : [ex, ey];
        out.push({ k: 'pass', kind: k, to: j, R: [rx, ry], loft, v0, tb, ev: ok * worth - (1 - ok) * lost(ip[0], ip[1]), ok, back, race, press });
      }
    }
    // carrying it into the room in front of him (unmarked), or (a defender, against a side sat deep) bringing it out steadily
    const room = Math.min(...outfield(1 - t).map((q) => reach(1 - t, q, c.x, c.y)));
    if (!marked && (role !== 'df' || (room > 1.6 && (SIT_DEEP.has(plan0[1 - t]) || pl.carry)) || cx > 50) && role !== 'gk') {
      const len = role === 'df' ? 9 : 10;
      for (const a of [-0.6, -0.3, 0, 0.3, 0.6]) {
        const ex = clamp(cx + Math.cos(a) * len, 2, 97), ey = clamp(cy + (Math.sin(a) * len) / W, 0.04, 0.96), p = fr(t, ex, ey);
        const tC = len / topOf(t, i, true), mine = Math.min(...outfield(1 - t).map((q) => reach(1 - t, q, p[0], p[1]))) - tC;
        const ok = sig((mine + 0.3) / 0.4);
        out.push({ k: 'carry', to: p, ev: ok * V(ex, ey) * (role === 'df' ? 0.85 : 1) * (0.7 + 0.3 * legs) - (1 - ok) * lost(cx, cy) * 0.5, ok });
      }
    }
    // taking his man on, or keeping it from him (GE-10, GE-12, GE-14)
    if (marked && role !== 'gk') {
      const mk = marked.j, a = sk(t, i, 'dribbling'), b = sk(1 - t, mk, 'tackling'), avg = (s) => (s.pow + s.agi + s.spd + s.tec) / 4;
      const pw = clamp(0.3 + 0.8 * (avg(a) - avg(b)) - (doubled ? 0.15 : 0), 0.05, 0.7), past = fr(t, clamp(cx + 6, 2, 97), cy);
      const keen = role === 'df' ? 0.25 : role === 'fw' ? 1 : 0.95;
      out.push({ k: 'duel', ev: (pw * V(Math.min(97, cx + 6), cy) - (1 - pw) * lost(cx, cy)) * keen * (0.6 + 0.4 * legs), pw });
      if (!doubled && role !== 'df' && shields < 2) { const ps = clamp(0.75 + 0.35 * (a.pow - b.pow), 0.4, 0.95); out.push({ k: 'shield', ev: (ps * V(cx, cy) * (role === 'fw' ? 0.92 : 0.75) * (shields ? 0.6 : 1) - (1 - ps) * lost(cx, cy)) }); }
    }
    // a defender clears it to a place up the field (the space ahead of his forwards, a channel, into touch with nothing on)
    if (role === 'df' && cx < 45) {
      for (const ty of [0.25, 0.5, 0.75]) { const ex = Math.min(78, cx + 40), p = fr(t, ex, ty); out.push({ k: 'clear', to: p, ev: 0.3 * V(ex, ty) - 0.4 * V(100 - ex, 1 - ty) - (marked ? 0 : 0.02) + Tn.patience * sideways * 0.3 }); }
    }
    if (role === 'df' && marked && cx < 40) { const ty = cy < 0.5 ? -0.03 : 1.03, ex = Math.min(70, cx + 22); out.push({ k: 'clear', to: fr(t, ex, ty), touch: true, ev: -0.35 * V(100 - ex, cy < 0.5 ? 0.02 : 0.98) - 0.004 }); }
    // a cross from out wide in the last third
    if (role !== 'gk' && cx > 72 && Math.abs(cy - 0.5) > 0.27) {
      for (const z of ['near', 'spot', 'far']) { const spot = { near: [94, cy < 0.5 ? 0.42 : 0.58], spot: [89, 0.5], far: [93, cy < 0.5 ? 0.6 : 0.4] }[z], p = fr(t, spot[0], spot[1]);
        const us = Math.min(...outfield(t).map((q) => reach(t, q, p[0], p[1]))), them = Math.min(...[...Array(11).keys()].filter((q) => on(1 - t, q)).map((q) => reach(1 - t, q, p[0], p[1])));
        out.push({ k: 'cross', zone: z, to: p, ev: sig((them - us) / 0.5) * 0.11 * pl.wide - 0.003 }); }
    }
    return out;
  }
  // a shot's worth to the man on the ball (his own reckoning: the goal he can see past the men and the keeper)
  function shotQ(t, i) {
    const [cx, cy] = at(t, i), d = d2(cx, cy, 100, 0.5), ang = Math.abs(Math.atan2(3.66, d) * 2), sh = sk(t, i, 'shooting');
    const g = fr(1 - t, ...at(1 - t, 0)), kd = d2(100 - g[0], 1 - g[1], 100, 0.5);
    let cover = 0; for (const j of outfield(1 - t)) { const [ox, oy] = at(1 - t, j), px = 100 - ox, py = 1 - oy; if (px > cx && px < 100) { const f = (px - cx) / (100 - cx), ly = cy + (0.5 - cy) * f; if (Math.abs((py - ly) * W) < 1.2 + f) cover += 1; } }
    return clamp(Tn.shotSee * Math.pow(ang / 1.09, 1.7) * (0.55 + 0.45 * sh.tec) * (0.75 + 0.35 * sh.pow) * Math.pow(0.6, cover) * clamp(0.6 + kd / 8, 0.7, 1.5), 0, 0.85); // (the goal he can see: a shot's worth falls away faster than its angle)
  }
  // ---- the plays (each records itself) ----
  function decide() {
    const { t, i } = hold, c0 = clock; setMarks();
    const ms = markersOf(t, i), marked = ms[0] && (ms[0].r < 0.35 || d2(P[t][i].x, P[t][i].y, P[1 - t][ms[0].j].x, P[1 - t][ms[0].j].y) < 2.4) ? ms[0] : null, doubled = marked && ms[1] && ms[1].r < 0.9 ? ms[1] : null;
    // the read (GE-8), and his moment to decide while everyone carries on
    const read = vision(t, i), think = Tn.think - Tn.thinkSpan * sk(t, i, 'reading').spd + (read === ESCAPE ? 0.3 : 0);
    moveAll(think);
    const opts = options(t, i, marked, doubled); if (!opts.length) return carryOn(c0, marked);
    // fooled (the side without it countered his read): he plays the one they wanted him to (the best-looking ball forward,
    // never mind who is on it); else the best of what he sees, his own way
    let pick = opts.reduce((a, b) => (b.ev > a.ev ? b : a));
    if (read === COUNTER) { const fwd = opts.filter((x) => x.k === 'pass' && !x.back); if (fwd.length) pick = fwd.reduce((a, b) => (V(...fr(t, ...b.R)) > V(...fr(t, ...a.R)) ? b : a)); }
    const mk = marked ? marked.j : -1;
    if (pick.k === 'shoot') return shoot(c0, { snap: !!marked, contested: !!marked });
    if (pick.k === 'pass') return pass(c0, pick, mk);
    if (pick.k === 'carry') return carry(c0, pick.to);
    if (pick.k === 'duel') return duel(c0, marked, doubled);
    if (pick.k === 'shield') return shield(c0, marked);
    if (pick.k === 'clear') return clear(c0, pick.to, mk);
    if (pick.k === 'cross') return cross(c0, pick.to, mk);
    return carryOn(c0, marked);
  }
  // a beat with nothing better on: he holds it and turns it round (a step, the ball moved on)
  function carryOn(c0, marked) { const { t, i } = hold; moveAll(0.8); return push(marked ? 'face' : 'run', c0, stOf(t, i, marked ? marked.j : -1), marked ? { c: 'press', m: 'chase', res: 'chased', play: 'hold' } : {}); }
  // GE-7 the carry: on into the room in front of him until a man comes to him
  function carry(c0, to) {
    const { t, i } = hold; focus.set(t * 11 + i, [to[0], to[1], 1]);
    for (let k = 0; k < 14; k++) { moveAll(0.25); const ms = markersOf(t, i); if (ms[0] && ms[0].r < 0.3) break; if (d2(P[t][i].x, P[t][i].y, to[0], to[1]) < 0.8) break; }
    focus.delete(t * 11 + i); const ms = markersOf(t, i);
    return push('run', c0, stOf(t, i, ms[0] && ms[0].r < 0.4 ? ms[0].j : -1));
  }
  // GE-15 the pass: struck, raced for along its line, taken (or not) at the other end
  function pass(c0, o, mk) {
    const { t, i } = hold, from = [P[t][i].x, P[t][i].y], [cx] = at(t, i), j = o.to, [rx, ry] = o.R, [ex, ey] = fr(t, rx, ry);
    const act = o.as ?? (mk >= 0 ? 'face' : o.back ? 'back' : 'pass'), base = mk >= 0 ? { c: 'pass', m: d2(P[t][i].x, P[t][i].y, P[1 - t][mk].x, P[1 - t][mk].y) < 2.2 ? 'tackle' : 'chase' } : {}, loft = o.loft; // (a man on top of him lunges at it as it goes)
    const extra = { ...(o.extra || {}), ...base, to: j, ...(loft ? { loft: true } : {}), ...(o.kind === 'through' ? { through: true } : {}), ...(L[t].roles[i] === 'df' && cx < 50 ? { quick: true } : {}), ...(o.back && mk >= 0 ? { back: true } : {}) };
    if (base.m === 'tackle') { const q = P[1 - t][mk], dx = ball.x - q.x, dy = (ball.y - q.y) * W, d = Math.hypot(dx, dy) || 1, v = Math.min(topOf(1 - t, mk), (2 * (d + 2.5)) / 0.7), T = (2 * (d + 2.5)) / v; q.vx = (dx / d) * v; q.vy = (dy / d) * v; q.decEnd = clock + T; q.down = q.decEnd + 0.45; q.dec = v / T; extra.lunge = [clock, T, ball.x, ball.y, (1 - t) * 11 + mk]; } // (when, for how long, where the ball was, and who: the one who went in) // (the lunge: committed, one way, on through where the ball was by a couple of metres, never quicker than his legs; a moment to get up: GB-27)
    // offside (GE-8's line): a ball to a man past the line as it is played
    const line = lineOf(t), [jx] = at(t, j);
    if (ex > 50 && ex > cx) {
      if (o.kind === 'through' || jx > line + 0.3) {
        const best = [...Array(11).keys()].filter((q) => q > 0 && on(1 - t, q)).sort((a, b) => (100 - at(1 - t, b)[0]) - (100 - at(1 - t, a)[0]))[0];
        const r = jx > line + 2 && o.kind !== 'through' ? { rel: COUNTER } : roll(rng, PHASE.line, { val: sk(t, j, 'running'), lead: sk(t, j, 'running') }, { val: sk(1 - t, best, 'reading'), lead: sk(1 - t, best, 'reading') });
        if (r.rel === COUNTER) { const [qx, qy] = at(t, i), FD = Math.hypot(ex - qx, (ey - qy) * W); moveAll(Math.max(0.6, Math.min(3, loft ? loftT(FD) : FD / 14))); hold = null; // (TV-24 the flag is up as the ball arrives: as long as the pass takes to get there)
          restart = { kind: 'free', team: 1 - t, ...xyFor(1 - t, rx, ry) }; return push(act, c0, null, { ...extra, res: 'offside', tx: ex, ty: ey }); }
      }
    }
    // the pass itself (GE-15): struck true, a little off (harder to take), or misplaced (GE-17: whoever gets to it)
    const RD = d2(from[0], from[1], rx, ry), mkNear = markersOf(t, i)[0], hard = { pow: clamp(RD / 55, 0.05, 0.95), agi: clamp(mkNear ? 1 - mkNear.r : 0.1, 0.05, 0.9), spd: o.kind === 'through' ? 0.5 : 0.2, tec: loft ? 0.5 : 0.2 };
    const ex1 = roll(rng, PHASE.kick, { val: sk(t, i, 'passing'), lead: sk(t, i, 'passing') }, { val: hard, lead: hard });
    if (ex1.rel === COUNTER) {
      const k = ex1.counter.m, off = 3 + 10 * hard.pow, dirx = (rx - from[0]) / Math.max(1, RD), diry = ((ry - from[1]) * W) / Math.max(1, RD);
      const [mx, my] = k === 'pow' ? [dirx * off, diry * off] : k === 'spd' ? [-dirx * off * 0.6, -diry * off * 0.6] : [(k === 'agi' ? -1 : 1) * diry * off, (k === 'agi' ? 1 : -1) * dirx * off];
      hold = null; ball.x = rx + mx; ball.y = ry + my / W; moveAll(Math.min(3, (loft ? loftT(RD) : RD / 14))); push(act, c0, null, { ...extra, res: 'intercept', by: -1, tx: ex, ty: ey, misplaced: k });
      return looseAt(ball.x, ball.y, 'pass', t, [ball.x - from[0], (ball.y - from[1]) * W, k === 'spd' ? 1 : loft ? 2 : Tn.passArrive + (k === 'pow' ? 3 : 0)]);
    }
    hold = null; ball.x = rx; ball.y = ry; // (everyone reads where it is going)
    const flight = o.tb, race = o.race;
    // the race for its line: a man who gets there first is a matchup (GE-15, MX-18); one who only gets a foot to it, less
    let cut = null;
    if (race.j >= 0 && race.m > -0.25) {
      const cl = race.m > 0.15, val = sk(1 - t, race.j, 'reading'), lead = cl ? val : Object.fromEntries(Object.entries(val).map(([k, v]) => [k, v * 0.75]));
      const r = roll(rng, PHASE.cut, { val: sk(t, i, 'passing'), lead: sk(t, i, 'passing') }, { val: lead, lead });
      if (r.rel === COUNTER || (r.rel === ESCAPE && cl)) cut = { j: race.j, at: race.at, f: race.f, rel: r.rel === COUNTER && cl ? 'won' : 'touch' };
    }
    if (cut) {
      const tAt = (loft ? loftT(d2(from[0], from[1], rx, ry)) : groundT(o.v0, d2(from[0], from[1], rx, ry) * cut.f));
      focus.set((1 - t) * 11 + cut.j, [cut.at[0], cut.at[1], 1]); focus.set(t * 11 + j, [rx, ry, 1]); moveAll(Math.max(0.3, Math.min(tAt, 4))); focus.clear();
      ball.x = cut.at[0]; ball.y = cut.at[1]; const [bx, by] = fr(t, ball.x, ball.y);
      if (cut.rel === 'won') { setHold(1 - t, cut.j); return push(act, c0, stOf(1 - t, cut.j, markersOf(1 - t, cut.j)[0]?.r < 0.4 ? markersOf(1 - t, cut.j)[0].j : -1), { ...extra, res: 'intercept', by: cut.j, tx: bx, ty: by }); }
      // a touch off him: loose where it came off him
      push(act, c0, null, { ...extra, res: 'intercept', by: cut.j, tx: bx, ty: by, deflect: true });
      // (off a shin it keeps half its pace, turned off its line by up to a right angle)
      const da = (rng.next() - 0.5) * Math.PI, dx0 = rx - from[0], dy0 = (ry - from[1]) * W;
      return looseAt(ball.x, ball.y, 'deflect', 1 - t, [dx0 * Math.cos(da) - dy0 * Math.sin(da), dx0 * Math.sin(da) + dy0 * Math.cos(da), clamp((o.v0 ?? 12) * 0.45, 4, 9)]);
    }
    // through: the receiver to it (the space ahead of his run, or where he is), everyone else on
    focus.set(t * 11 + j, [rx, ry, 1]); moveAll(Math.max(0.3, Math.min(flight, 5))); focus.delete(t * 11 + j);
    // GE-17 the first touch: against the ball as it comes and the man on him
    const near = Math.min(...[...Array(11).keys()].filter((q) => on(1 - t, q)).map((q) => d2(P[1 - t][q].x, P[1 - t][q].y, rx, ry)));
    const arrive = loft ? 0.5 : Math.max(0, (o.v0 - Tn.roll * flight) / 22), dist = d2(P[t][j].x, P[t][j].y, rx, ry);
    if (dist > 3.5) { push(act, c0, null, { ...extra, res: 'intercept', by: -1, tx: ex, ty: ey, short: true }); return looseAt(rx, ry, 'pass', t, [rx - from[0], (ry - from[1]) * W, Tn.passArrive]); } // (he never got there: it runs on loose)
    const thing = { pow: clamp(arrive + (loft ? 0.15 : 0), 0.05, 0.95), agi: (loft ? 0.55 : 0.2) + (ex1.rel === ESCAPE ? 0.3 : 0), spd: clamp(1 - near / 6, 0.05, 0.9), tec: o.kind === 'through' ? 0.45 : 0.25 };
    const r = roll(rng, PHASE.receive, { val: sk(t, j, 'receiving'), lead: sk(t, j, 'receiving') }, { val: thing, lead: thing });
    if (r.rel === COUNTER) { push(act, c0, null, { ...extra, res: 'pass', miscontrol: true, tx: ex, ty: ey }); return looseAt(rx + (right(t) ? 2.5 : -2.5), ry + (rng.next() - 0.5) * 0.06, 'touch', t); }
    if (ex > cx + 8) sideways = 0; else sideways++;
    if (r.rel === ESCAPE && (ry < 0.04 || ry > 0.96)) { push(act, c0, null, { ...extra, res: 'pass', heavy: true }); return looseAt(rx, ry, 'touch', t, [rx - from[0], (ry - from[1]) * W, 3]); }
    setHold(t, j); if (r.rel === ESCAPE) { P[t][j].down = clock + 0.35; } // (a heavy touch: a moment to get it back under him)
    const ms = markersOf(t, j);
    // a man arriving with the ball: he has to hold him off as he takes it (the shield, and a foul in it now and then)
    if (ms[0] && ms[0].r < 0.15 && d2(P[t][j].x, P[t][j].y, P[1 - t][ms[0].j].x, P[1 - t][ms[0].j].y) < 1.8 && L[t].roles[j] !== 'gk') {
      push(act, c0, stOf(t, j, ms[0].j, o.kind === 'through' ? { through: true } : {}), { ...extra, res: 'pass', heavy: r.rel === ESCAPE || undefined });
      return shield(clock, ms[0], true);
    }
    return push(act, c0, stOf(t, j, ms[0] && ms[0].r < 0.4 ? ms[0].j : -1, o.kind === 'through' ? { through: true } : {}), { ...extra, res: 'pass', heavy: r.rel === ESCAPE || undefined });
  }
  const xyFor = (team, px, py) => { const [x, y] = fr(team, px, py); return { x, y }; };
  // GE-12 the duel: the carrier takes his man on (a second man on him a crowd, MX-10)
  function duel(c0, marked, doubled) {
    const { t, i } = hold, j = marked.j, def = 1 - t, booked = cards[def].get(j) === 1;
    const tk = sk(def, j, 'tackling'), lead = booked ? { ...tk, pow: tk.pow * 0.6, spd: tk.spd * 0.6 } : tk, eng = { val: sk(t, i, 'dribbling'), lead: sk(t, i, 'dribbling') };
    const engd = doubled ? { val: Object.fromEntries(['pow', 'agi', 'spd', 'tec'].map((m) => [m, sideValue([tk[m], sk(def, doubled.j, 'tackling')[m]], 0.4)])), lead, n: 2 } : { val: tk, lead };
    const r = roll(rng, PHASE.duel, eng, engd), C = { pow: 'press', agi: 'juke', spd: 'press', tec: 'juke' }[r.play.m], M = { pow: 'tackle', agi: 'chase', spd: 'tackle', tec: 'poke' }[r.counter.m];
    const o = { c: C, m: M, play: r.play.name, counter: r.counter.name, late: r.play.m === 'spd' || undefined };
    moveAll(0.6);
    if (r.rel === LOSE) {
      // past him: the man beaten has to turn (MX-20); a committing tackle that missed may have taken the man (GE-19)
      if ((r.counter.m === 'pow' || r.counter.m === 'spd') && foulBy(t, i, def, j, 'dribbling', at(t, i))) { return foul(c0, t, i, def, j, o, r.counter.m === 'spd' ? 'slide' : 'shoulder', true); }
      { const [bx] = at(t, i); if (bx > 45 && foulBy(t, i, def, j, 'dribbling', at(t, i))) return foul(c0, t, i, def, j, o, 'pull', true); }
      P[def][j].down = clock + Tn.beaten - 0.4 * sk(def, j, 'marking').agi; if (doubled) P[def][doubled.j].down = clock + 0.25;
      const g = right(t) ? 1 : -1; focus.set(t * 11 + i, [clamp(P[t][i].x + g * 5, 1, 99), P[t][i].y, 1]); moveAll(0.6); focus.delete(t * 11 + i);
      return push('face', c0, stOf(t, i, -1), { ...o, res: 'dodged' });
    }
    if (r.rel === ESCAPE) { moveAll(0.4); return push('face', c0, stOf(t, i, j), { ...o, res: C === 'press' ? 'press' : 'chased' }); }
    // the marker's: by his counter, won clean (the shoulder, the jockey), slid in (won, loose), poked loose
    if ((r.counter.m === 'spd' || r.counter.m === 'pow') && foulBy(t, i, def, j, 'dribbling', at(t, i))) return foul(c0, t, i, def, j, o, r.counter.m === 'spd' ? 'slide' : 'shoulder', false);
    if (r.counter.m === 'pow' || r.counter.m === 'agi') { P[t][i].down = clock + 0.4; setHold(def, j); return push('face', c0, stOf(def, j, -1), { ...o, res: 'tackled' }); }
    P[t][i].down = clock + (r.counter.m === 'spd' ? 0.9 : 0.3); if (r.counter.m === 'spd') P[def][j].down = clock + 1.0;
    push('face', c0, null, { ...o, res: r.counter.m === 'spd' ? 'tackled' : 'poked', slide: r.counter.m === 'spd' || undefined });
    // (the foot sweeps it away from his goal; near the line a tackler takes the safe way, out over it)
    const g = right(def) ? 1 : -1, py0 = P[t][i].y, edge = clamp(1 - Math.min(py0, 1 - py0) / 0.22, 0, 1), a = (rng.next() - 0.5) * 2 + (py0 < 0.5 ? -1 : 1) * edge * 1.1;
    return looseAt(P[t][i].x, P[t][i].y, r.counter.m === 'spd' ? 'tackle' : 'poke', t, [g * Math.cos(a), Math.sin(a), r.counter.m === 'spd' ? 7 : 6.5]);
  }
  // GE-10 keeping it: the carrier's back to his man, waiting for the help to come
  function shield(c0, marked, arriving = false) {
    if (!arriving) shields++;
    const { t, i } = hold, j = marked.j, def = 1 - t, eng = { val: sk(t, i, 'dribbling'), lead: sk(t, i, 'dribbling') }, tk = sk(def, j, 'tackling');
    const r = roll(rng, PHASE.shield, eng, { val: tk, lead: tk }), o = { c: 'press', m: r.counter.m === 'pow' ? 'tackle' : r.counter.m === 'tec' ? 'poke' : 'chase', play: r.play.name, counter: r.counter.name, shield: true };
    focus.set(t * 11 + i, [P[t][i].x, P[t][i].y, 0.3]); moveAll(1.1); focus.delete(t * 11 + i);
    if (r.rel !== COUNTER) { if (r.rel === ESCAPE) { const g = right(t) ? -1 : 1; focus.set(t * 11 + i, [clamp(P[t][i].x + g * 2, 1, 99), P[t][i].y, 0.5]); moveAll(0.5); focus.delete(t * 11 + i); } return push('face', c0, stOf(t, i, j), { ...o, res: 'chased' }); }
    if (r.counter.m === 'pow') { if (foulBy(t, i, def, j, 'dribbling', at(t, i))) return foul(c0, t, i, def, j, o, 'push', false); setHold(def, j); return push('face', c0, stOf(def, j, -1), { ...o, res: 'tackled' }); }
    push('face', c0, null, { ...o, res: 'poked' }); const g = right(def) ? 1 : -1, a = (rng.next() - 0.5) * 2;
    return looseAt(P[t][i].x, P[t][i].y, 'poke', t, [g * Math.cos(a), Math.sin(a), 5.5]);
  }
  // GE-19 did a challenge take the man? (the foul matchup; in his own box a defender goes in carefully: it must take
  // him twice over)
  function foulBy(t, i, def, j, skill, [x, y]) {
    const a = { val: sk(t, i, skill === 'heading' ? 'heading' : 'dribbling'), lead: sk(t, i, skill === 'heading' ? 'heading' : 'dribbling') }, b = { val: sk(def, j, 'tackling'), lead: sk(def, j, 'tackling') };
    if (roll(rng, PHASE.foul, a, b).rel !== LOSE) return false;
    return !GL.inBox(100 - x, y) || [0, 1, 2].every(() => roll(rng, PHASE.foul, a, b).rel === LOSE);
  }
  // GE-19 a foul: the whistle, a free kick where it happened (a penalty in the box); the card by what it was (the last
  // man through on goal: a red; a slide from behind or the break stopped: a yellow)
  function foul(c0, t, i, def, j, o, how, past) {
    const [x, y] = at(t, i), lastMan = x > 76 && Math.abs(y - 0.5) < 0.25 && past && how !== 'pull' && ![...Array(11).keys()].some((q) => q > 0 && q !== j && on(def, q) && 100 - at(def, q)[0] > x);
    const behind = (100 - at(def, j)[0]) < x - 0.5, booked = cards[def].get(j) === 1, cover = [...Array(11).keys()].filter((q) => q > 0 && q !== j && on(def, q) && 100 - at(def, q)[0] > x - 2).length, breakOn = past && x > 40 && cover <= 2 && outfield(t).filter((q) => at(t, q)[0] > x - 5).length >= 2; // (a break on: few of them back, his own men going with him)
    const fouls = (foulsBy.get(def * 100 + L[def].sq[j]) ?? 0) + 1; foulsBy.set(def * 100 + L[def].sq[j], fouls);
    const card = lastMan ? 'red' : (how === 'slide' && behind && o.late) || breakOn || fouls === 4 ? (booked ? 'second' : 'yellow') : null; // (the last man: red; a slide from behind or late, the break stopped, the third foul: yellow)
    P[t][i].down = clock + 1.6; moveAll(0.5); hold = null;
    restart = GL.inBox(100 - x, y) ? { kind: 'pen', team: t } : { kind: 'free', team: t, x, y, foul: true };
    const stop = card ? 14 + rng.next() * 6 : 5 + rng.next() * 3;
    if (card) { cards[def].set(j, card === 'red' ? 2 : (cards[def].get(j) ?? 0) + 1); if (card !== 'yellow') L[def].off.add(j); }
    moveAll(stop);
    const e = push(card ? 'card' : 'foul', c0, null, { ...o, stop, res: 'foul', by: j, team: def, on: i, how, ...(card ? { card, off: [...L[def].off] } : {}) });
    restart.cause = ev.length - 1; if (card) restart.carded = true; return e;
  }
  // a defender's clearance to a place (GE-13): up and away, whoever gets to it has it
  const kickFrom = (to) => { const { t, i } = hold, from = [P[t][i].x, P[t][i].y]; return { t, i, from, acc: sk(t, i, 'passing'), D: d2(from[0], from[1], to[0], to[1]) }; };
  function clear(c0, to, mk) {
    const { t, i, from, acc, D } = kickFrom(to);
    const err = D * (0.15 + 0.3 * (1 - acc.tec)) * (mk >= 0 ? 1.4 : 1), // (a long ball's miss grows with its length: technique keeps it tight, a man on him opens it)
      tx = to[0] + (rng.next() - 0.5) * err, ty = clamp(to[1] + ((rng.next() - 0.5) * err) / W, -0.05, 1.05);
    hold = null; moveAll(Math.min(4, loftT(D)));
    const [ex, ey] = fr(t, tx, ty), base = mk >= 0 ? { c: 'clear', m: 'chase' } : {};
    if (ty < 0 || ty > 1) { push('clear', c0, null, { ...base, res: 'touch', tx: ex, ty: ey < 0.5 ? 0 : 1 }); restart = { kind: 'throw', team: 1 - t, ...xyFor(1 - t, tx, ty < 0 ? 0 : 1) }; return; }
    if (ex >= 99) { push('clear', c0, null, { ...base, res: 'long', tx: 100, ty: ey }); restart = { kind: 'goalkick', team: 1 - t }; return; }
    return aerialAt(c0, t, tx, ty, 'clear', base);
  }
  // a ball dropping at a place: whoever gets under it first (the race), two there together a header duel (GE-18)
  // (who of a side gets to a place first, by time; the goalkeeper only if it is near him)
  const firstTo = (side, px, py, gkNear) => [...Array(11).keys()].filter((q) => on(side, q) && (q > 0 || d2(P[side][q].x, P[side][q].y, px, py) < gkNear)).map((q) => ({ q, r: reach(side, q, px, py) })).sort((a, b) => a.r - b.r)[0];
  function aerialAt(c0, t, px, py, act, base = {}) {
    const time = (side) => firstTo(side, px, py, 8);
    const us = time(t), them = time(1 - t); ball.x = px; ball.y = py;
    const [ex, ey] = fr(t, px, py);
    if (!them || (us && us.r < them.r - 0.6)) { focus.set(t * 11 + us.q, [px, py, 1]); moveAll(clamp(us.r, 0.3, 4)); focus.clear(); setHold(t, us.q); return push(act, c0, stOf(t, us.q, -1), { ...base, res: 'won', tx: ex, ty: ey }); }
    if (!us || them.r < us.r - 0.6) { focus.set((1 - t) * 11 + them.q, [px, py, 1]); moveAll(clamp(them.r, 0.3, 4)); focus.clear(); setHold(1 - t, them.q); return push(act, c0, stOf(1 - t, them.q, -1), { ...base, res: 'lost', tx: ex, ty: ey }); }
    const r = roll(rng, PHASE.aerial, { val: sk(t, us.q, 'heading'), lead: sk(t, us.q, 'heading') }, { val: sk(1 - t, them.q, 'heading'), lead: sk(1 - t, them.q, 'heading') });
    if (r.counter?.m === 'pow' && r.rel !== COUNTER && foulBy(t, us.q, 1 - t, them.q, 'heading', [ex, ey])) return foul(c0, t, us.q, 1 - t, them.q, { header: true }, 'back', false);
    const win = r.rel === LOSE ? [t, us.q] : r.rel === COUNTER ? [1 - t, them.q] : null;
    if (win) { const [w, q] = win; focus.set(t * 11 + us.q, [px, py, 1]); focus.set((1 - t) * 11 + them.q, [px, py, 1]); moveAll(clamp(w === t ? us.r : them.r, 0.3, 4)); focus.clear(); P[1 - w][w === t ? them.q : us.q].down = clock + 0.4; setHold(w, q); return push(act, c0, stOf(w, q, -1), { ...base, res: w === t ? 'won' : 'lost', tx: ex, ty: ey, header: true }); }
    moveAll(clamp(Math.min(us.r, them.r), 0.3, 2)); push(act, c0, null, { ...base, res: 'lost', tx: ex, ty: ey, header: true, flick: true }); // (up together: it comes off a head)
    return looseAt(px + (rng.next() - 0.5) * 8, py + (rng.next() - 0.5) * 0.12, 'header', t);
  }
  // GE-5 a loose ball: whoever gets to it first, either side (the race; nobody is handed it)
  function looseAt(px, py, why, last, way = null) {
    const c0 = clock;
    // a ball going somewhere runs on to where the grass stops it (its pace² / twice the roll), unless someone gets there first
    if (way) { const [wx, wy, v] = way, n = Math.hypot(wx, wy) || 1, run = (v * v) / (2 * Tn.roll); px += (wx / n) * run; py += ((wy / n) * run) / W; }
    if (px > 0.2 && px < 99.8) px = clamp(px, 0.2, 99.8);
    if (py < 0 || py > 1 || px < 0.5 || px > 99.5) { const ox = clamp(px, 0, 100), oy = clamp(py, -0.02, 1.02), d = Math.hypot(ox - ball.x, (oy - ball.y) * W); hold = null; ball.x = ox; ball.y = oy; moveAll(clamp(d / Tn.outPace, 1.2, 6)); } // (it runs out: everyone sees it go, for as long as a ball takes to go that far, TV-24)
    if (py < 0 || py > 1) { const side = 1 - last, [tx] = fr(side, px, py); restart = { kind: 'throw', team: side, x: tx, y: fr(side, px, py)[1] < 0.5 ? 0 : 1 }; return push('out', c0, null, { why, tx: fr(st ? st.team : last, px, py)[0], ty: fr(st ? st.team : last, px, py)[1] < 0.5 ? 0 : 1 }); }
    if (px < 0.5 || px > 99.5) { const goalOf = px < 50 ? (right(0) ? 0 : 1) : right(0) ? 1 : 0, att = 1 - goalOf; restart = last === goalOf ? { kind: 'corner', team: att, y: fr(att, px, py)[1] } : { kind: 'goalkick', team: goalOf }; return push('out', c0, null, { why, tx: fr(st ? st.team : last, px, py)[0], ty: fr(st ? st.team : last, px, py)[1] }); /* (in the frame of the side the play is told from, s0's: the broadcast places it from there) */ }
    hold = null; ball.x = px; ball.y = py;
    const best = (side) => firstTo(side, px, py, 14);
    const a = best(0), b = best(1), win = !b || (a && a.r <= b.r) ? [0, a] : [1, b];
    focus.set(win[0] * 11 + win[1].q, [px, py, 1]); const other = win[0] === 0 ? b : a; if (other) focus.set((1 - win[0]) * 11 + other.q, [px, py, 1]);
    moveAll(clamp(win[1].r, 0.4, 4)); focus.clear();
    setHold(win[0], win[1].q);
    const ms = markersOf(win[0], win[1].q), [sx, sy] = fr(last, px, py);
    return push('loose', c0, stOf(win[0], win[1].q, ms[0] && ms[0].r < 0.4 ? ms[0].j : -1), { why, far: 4, tx: sx, ty: sy });
  }
  // GE-18 a cross: into a place in the box, the goalkeeper coming for what he can reach, a header duel for the rest
  function cross(c0, to, mk, set = 0, act = 'pass', extra = {}) {
    const { t, i, from, acc, D } = kickFrom(to), err = (1 - acc.tec) * 6;
    const tx = to[0] + (rng.next() - 0.5) * err, ty = to[1] + ((rng.next() - 0.5) * err) / W, [ex, ey] = fr(t, tx, ty), flight = loftT(D);
    hold = null; const base = { ...(mk >= 0 ? { c: 'pass', m: 'chase' } : {}), cross: true, ...extra, ...(set ? { set } : {}) };
    // the box fills: the attackers to the ball's place, the defenders with them
    const atk = outfield(t).filter((q) => q !== i).sort((a, b) => d2(P[t][a].x, P[t][a].y, tx, ty) - d2(P[t][b].x, P[t][b].y, tx, ty)).slice(0, 3);
    atk.forEach((q, n) => focus.set(t * 11 + q, [tx + (n - 1) * 2 * (right(t) ? -1 : 1), ty + (n - 1) * 0.05, 1]));
    moveAll(Math.min(3.5, flight)); focus.clear();
    // the goalkeeper's: a ball he can get to first, near his goal (GE-24)
    const gk = P[1 - t][0], gR = reach(1 - t, 0, tx, ty) - 0.3, gd = d2(gk.x, gk.y, tx, ty);
    const crowdA = atk.map((q) => sk(t, q, 'heading'));
    if (on(1 - t, 0) && ex > 92 && gR < Math.min(...atk.map((q) => reach(t, q, tx, ty))) + 0.2 && gd < 8) {
      const r = roll(rng, PHASE.claim, { val: sk(1 - t, 0, 'keeping'), lead: sk(1 - t, 0, 'keeping') }, crowdA.length ? { val: crowdA[0], lead: crowdA[0], n: crowdA.length } : null);
      if (r.rel === LOSE) { setHold(1 - t, 0); hold = null; push(act, c0, stOf(1 - t, 0, -1), { ...base, res: 'intercept', by: 0, tx: ex, ty: ey, claimed: true }); keeperBall(1 - t); return; }
      if (r.rel === ESCAPE) { push(act, c0, null, { ...base, res: 'intercept', by: 0, tx: ex, ty: ey, punch: true }); return looseAt(tx + (right(t) ? -18 : 18), ty + (rng.next() - 0.5) * 0.2, 'punch', 1 - t); }
    }
    const us = atk.map((q) => ({ q, r: reach(t, q, tx, ty) })).sort((a, b) => a.r - b.r)[0], them = outfield(1 - t).map((q) => ({ q, r: reach(1 - t, q, tx, ty) })).sort((a, b) => a.r - b.r)[0];
    if (!us) return looseAt(tx, ty, 'cross', t);
    if (them && them.r < us.r - 0.5) { push(act, c0, null, { ...base, res: 'intercept', by: them.q, tx: ex, ty: ey }); return looseAt(tx + (right(t) ? -22 : 22), ty + (rng.next() - 0.5) * 0.3, 'clear', 1 - t); }
    const r = them ? roll(rng, PHASE.aerial, { val: sk(t, us.q, 'heading'), lead: sk(t, us.q, 'heading'), n: atk.length }, { val: sk(1 - t, them.q, 'heading'), lead: sk(1 - t, them.q, 'heading') }) : { rel: LOSE };
    if (them && r.counter?.m === 'pow' && r.rel !== COUNTER && foulBy(t, us.q, 1 - t, them.q, 'heading', [ex, ey])) { hold = { t, i: us.q }; return foul(c0, t, us.q, 1 - t, them.q, { header: true, cross: true }, 'back', false); }
    if (r.rel === COUNTER) { push(act, c0, null, { ...base, res: 'intercept', by: them.q, tx: ex, ty: ey }); return looseAt(tx + (right(t) ? -20 : 20), ty + (rng.next() - 0.5) * 0.3, 'clear', 1 - t); }
    if (r.rel === ESCAPE) { push(act, c0, null, { ...base, res: 'intercept', by: them?.q ?? -1, tx: ex, ty: ey, flick: true }); return looseAt(tx + (rng.next() - 0.5) * 6, ty + (rng.next() - 0.5) * 0.1, 'header', t); }
    setHold(t, us.q);
    push(act, c0, stOf(t, us.q, -1, { crossed: true }), { ...base, res: act === 'pass' ? 'pass' : 'chance', to: us.q });
    return shoot(clock, { header: true, crossed: true });
  }
  // ---- GE-16, GE-24 the shot ----
  function shoot(c0, o = {}) {
    const { t, i } = hold, def = 1 - t, [cx, cy] = at(t, i), d = d2(cx, cy, 100, 0.5), sh = sk(t, i, o.header ? 'heading' : 'shooting'), viable = GL.targetsFrom(cy);
    const e = { team: t, who: i, res: '', header: !!o.header, open: false, snap: !!o.snap, target: null, dive: null, covered: [], ...(o.header ? { finish: o.dive ? 'diving' : 'header' } : {}), ...(o.wall ? { wall: o.wall } : {}) };
    const fast = possAt.team === t && possAt.x < 50 && clock - possAt.at < Tn.breakSecs;
    hold = null;
    // the keeper's place, and which target is furthest from what he can reach
    const gk = at(def, 0), kx = 100 - gk[0], ky = 1 - gk[1];
    const near = cy < 0.5 ? -1 : 1, aimAt = (tg) => { const [u, h] = AIM[tg]; return [0.5 + (near * u) / W, h]; }; // (+u toward the shooter's near post)
    const vs = o.header ? Tn.headV0 + Tn.headVSpan * sk(t, i, 'heading').pow : Tn.shotV0 + Tn.shotVSpan * sh.pow;
    const gapTo = (tg) => { const [gy, h] = aimAt(tg), f = (kx - cx) / Math.max(1, 100 - cx), ly = cy + (gy - cy) * f; return Math.hypot((ly - ky) * W, (h - 1.1) * 0.55); };
    const pick = viable.reduce((a, b) => (gapTo(b) * (0.6 + 0.4 * sh.tec) > gapTo(a) * (0.6 + 0.4 * sh.tec) ? b : a));
    e.target = pick;
    // blocks: a man in its line close enough to get in the way (GE-16's counters)
    if (!o.wall) {
      const inLine = outfield(def).map((q) => { const [ox, oy] = at(def, q), px = 100 - ox, py = 1 - oy; if (px <= cx + 0.8 || px > 99) return null; const f = (px - cx) / (100 - cx), ly = cy + (0.5 - cy) * f; const off = Math.abs((py - ly) * W); return off < 1.3 + f * 1.2 && px - cx < 14 ? { q, f } : null; }).filter(Boolean).sort((a, b) => a.f - b.f);
      if (inLine.length) {
        const q = inLine[0].q, r = roll(rng, PHASE.block, { val: sh, lead: sh }, { val: sk(def, q, 'tackling'), lead: sk(def, q, 'tackling'), n: Math.min(2, inLine.length) });
        e.covered = [pick];
        if (r.rel !== LOSE) {
          e.res = 'blocked'; e.by = q; e.block = r.counter.m === 'pow' ? 'body' : o.header ? 'header' : 'foot'; moveAll(0.6);
          rested(push('shot', c0, null, e), 3);
          if (r.rel === ESCAPE || (cx > 84 && Math.abs(cy - 0.5) < 0.3 && r.counter.m !== 'tec')) { restart = { kind: 'corner', team: t, y: cy }; return; }
          const [bx, by] = fr(t, cx + 5, cy); return looseAt(bx, by + (rng.next() - 0.5) * 0.15, 'block', def);
        }
        e.covered = [];
      }
    }
    // a free kick over the wall: the wall a crowd in its way (GE-16's block, the men in it as many)
    if (o.wall) {
      const wl = { pow: 0.55, agi: 0.5, spd: 0.55, tec: 0.5 }, r = roll(rng, PHASE.block, { val: sh, lead: sh }, { val: wl, lead: wl, n: o.wall });
      if (r.rel === COUNTER) { e.res = 'blocked'; e.wallHit = true; e.block = r.counter.m === 'pow' ? 'body' : 'header'; e.by = nearTo(def, ...fr(t, cx + 9, cy)); moveAll(0.6); rested(push('shot', c0, null, e), 3);
        if (r.counter.m === 'pow') { restart = { kind: 'corner', team: t, y: cy }; return; } const [bx, by] = fr(t, cx + 7, cy); return looseAt(bx, by, 'block', def); }
    }
    // the strike: on target as meant, less well placed, or off target (GE-16), against how hard a shot it is
    const mkd = markersOf(t, i)[0];
    const thing = { pow: clamp(o.contested ? 0.75 : mkd && mkd.r < 0.5 ? 0.55 : 0.15, 0, 1), agi: clamp(Math.abs(cy - 0.5) * 2 - 0.25, 0.05, 0.95), spd: o.header || o.snap ? 0.6 : o.wall ? 0.5 : 0.2, tec: clamp((d - 6) / 28, 0.05, 0.95) };
    const str = roll(rng, o.pen ? PEN_STRIKE : PHASE.strike, { val: sh, lead: sh }, { val: thing, lead: thing });
    const flight = d / vs;
    focus.set(def * 11, [...fr(t, 98.8, aimAt(pick)[0]), 1]);
    if (str.rel === COUNTER) {
      e.res = 'miss'; e.target = str.counter.m === 'pow' || str.counter.m === 'spd' ? 'over' : 'wide';
      if (Math.abs(str.gap) < 0.04) e.post = e.target === 'over' ? 'bar' : 'post';
      moveAll(Math.min(2.5, flight + 0.6)); focus.clear();
      rested(push('shot', c0, null, e), Tn.restShot); restart = { kind: 'goalkick', team: def }; return;
    }
    // the keeper's read (GE-24) and his reach: how far he can get across to it in the time the ball takes to him
    const aim = aimAt(pick), placed = str.rel === LOSE ? 1 : 0.55, gy = 0.5 + (aim[0] - 0.5) * placed, gh = 1.1 + (aim[1] - 1.1) * placed;
    let reachM = 0, early = 0;
    {
      const kp = sk(def, 0, 'keeping'), rd = roll(rng, PHASE.read, { val: sh, lead: sh }, { val: kp, lead: kp });
      early = rd.rel === LOSE ? -0.18 : rd.rel === COUNTER ? 0.1 : 0;
      const tK = Math.max(0, (kx - cx) / vs) + Tn.keepFloat, react = Tn.keepReact - 0.1 * kp.spd - early;
      reachM = Tn.keepStand + Math.min(Tn.keepDive + Tn.keepDiveSpan * kp.pow, Math.max(0, tK - react) * (Tn.keepV + Tn.keepVSpan * kp.agi)) + (rd.rel === LOSE ? -0.8 : 0);
    }
    const f = (kx - cx) / Math.max(1, 100 - cx), ly = cy + (gy - cy) * f, need = Math.hypot((ly - ky) * W, (gh - 1.1) * 0.5);
    e.dive = need <= reachM ? pick : viable.find((x) => x !== pick) ?? pick; // (beaten: he went, but not there)
    moveAll(Math.min(2.5, flight + 0.4)); focus.clear();
    let res;
    if (need > reachM) res = 'goal';
    else if (need < Tn.keepStand * 0.9 && vs < 26) res = 'caught';
    else { const kp = sk(def, 0, 'keeping'), r = roll(rng, PHASE.save, { val: sh, lead: sh }, { val: kp, lead: kp }); res = r.rel === LOSE ? (need > reachM * 0.55 ? 'goal' : 'parried') : r.rel === ESCAPE ? 'parried' : 'caught'; }
    e.res = res; e.pace = Math.round(vs * 3.28);
    if (res === 'goal') { score[t]++; celebrate(push('shot', c0, null, e), t, i, def, Tn.restGoal); restart = { kind: 'kickoff', team: def }; return; }
    if (res === 'parried' && aim[1] < 1.0 && rng.next() < 0.5) e.spill = true; // (a low one pushed back out in front of him, or round the post: where it came off his hands)
    rested(push('shot', c0, null, e), e.spill ? 0.6 : Tn.restShot * 0.6);
    if (res === 'caught') { setHold(def, 0); hold = null; keeperBall(def, fast); return; }
    if (e.spill) { const [bx, by] = fr(t, 94, 0.5 + (cy - 0.5) * 0.3); return looseAt(bx, by, 'spill', def); }
    restart = { kind: 'corner', team: t, y: cy };
  }
  // ---- restarts ----
  const keeperBall = (t, fast = false) => { const pl = planOf(t); restart = fast && pl.long > 1.1 ? { kind: 'punt', team: t, boot: true } : { kind: pl.long > 1.2 ? 'punt' : 'roll', team: t, hold: true }; };
  const bring = (t, i, x, y, secs, k = 0.8) => { focus.set(t * 11 + i, [...fr(t, x, y), k]); moveAll(secs); focus.clear(); place(t, i, x, y); }; // (a taker walked to his spot as the rest get where the restart puts them)
  const place = (t, i, x, y) => { const [px, py] = fr(t, x, y); P[t][i].x = px; P[t][i].y = py; P[t][i].vx = 0; P[t][i].vy = 0; };
  // where everyone stands for a kickoff (each in the frame of his own side)
  const kickoffSpots = (team) => { const out = []; for (const t of [0, 1]) for (let i = 0; i < 11; i++) { let [x, y] = GL.homeOf(i, 50, 0.5, t === team, L[t]); x = Math.min(x, 47); out.push([t, i, x, y]); }
    const fw = L[team].fw.filter((q) => on(team, q))[0] ?? outfield(team)[0], mf = L[team].mf.filter((q) => on(team, q))[0] ?? outfield(team)[1];
    for (const o of out) if (o[0] === team && o[1] === fw) { o[2] = 50; o[3] = 0.5; } else if (o[0] === team && o[1] === mf) { o[2] = 46; o[3] = 0.45; }
    return { out, fw, mf }; };
  // TV-24 after a goal: the scorer away to the near touchline and his team-mates after him, the side scored on back to
  // its half; then everyone back to his half for the kickoff. All of it run and walked over the restart's time, the
  // cameras playing it (the celebration is the sim's, so the picture shows it where it happened)
  function celebrate(p, t, i, def, secs) {
    const cel = Math.min(Tn.celebSecs ?? 25, secs * 0.4), [sx, sy] = at(t, i), tx = Math.min(sx + 6, 88), ty = sy < 0.5 ? 0.05 : 0.95;
    focus.set(t * 11 + i, [...fr(t, tx, ty), 0.9]);
    for (const q of outfield(t)) if (q !== i && on(t, q)) focus.set(t * 11 + q, [...fr(t, tx - 1.5 + ((q * 7) % 5) * 0.6, ty + (ty < 0.5 ? 0.02 : -0.02) * ((q % 3) + 1)), 0.85]);
    for (const [tt, q, x, y] of kickoffSpots(def).out) if (tt === def && on(tt, q)) focus.set(tt * 11 + q, [...fr(tt, x, y), 0.45]);
    rested(p, cel); focus.clear(); walkBack(def); rested(p, secs - cel); focus.clear(); p.rest = secs; return p;
  }
  // TV-24 after a goal everyone walks back to his half for the kickoff over the time the restart takes (never put there)
  const walkBack = (team) => { for (const [t, i, x, y] of kickoffSpots(team).out) if (on(t, i)) focus.set(t * 11 + i, [...fr(t, x, y), 0.55]); };
  function kickoffSet(team) {
    const { out, fw, mf } = kickoffSpots(team);
    for (const [t, i, x, y] of out) place(t, i, x, y);
    ball.x = 50; ball.y = 0.5; lastPos = posNow(); trkBuf = []; // (the kickoff's play starts from the line-up: a new half's sides come out to it, they are not run there from the other end)
    st = stOf(team, fw); poss = team; hold = null; const c0 = clock; moveAll(1.2); setHold(team, mf); moveAll(0.4);
    push('kickoff', c0, stOf(team, mf));
  }
  const nearTo = (t, px, py, out = [0]) => outfield(t).filter((q) => !out.includes(q)).sort((a, b) => d2(P[t][a].x, P[t][a].y, px, py) - d2(P[t][b].x, P[t][b].y, px, py))[0] ?? outfield(t)[0];
  function doRestart() {
    if (ph >= 1 && ph < 4 && restart.kind !== 'pen') subsAt();
    const r = restart; restart = null; const setOf = (k) => k * (0.8 + rng.next() * 0.4), calm = (set) => (r.cause != null ? { set, cause: r.cause } : { set });
    if (r.kind === 'kickoff') return kickoffSet(r.team);
    const t = r.team;
    if (r.kind === 'goalkick') {
      const q = calm(setOf(Tn.setGoalKick)), c0 = clock; poss = t; hold = null; [ball.x, ball.y] = fr(t, 5.5, 0.5); bring(t, 0, 5.5, 0.5, q.set); st = stOf(t, 0);
      setHold(t, 0); const pl = planOf(t), dfs = L[t].df.filter((x) => on(t, x)).sort((a, b) => Math.abs(at(t, b)[1] - 0.5) - Math.abs(at(t, a)[1] - 0.5));
      const open = dfs.find((x) => markersOf(t, x).every((m) => m.r > 1.2));
      if (pl.long < 1.1 && open != null) { const [ox, oy] = at(t, open); return pass(c0, { k: 'pass', kind: 'ground', to: open, R: [P[t][open].x, P[t][open].y], loft: false, v0: groundV0(t, 0, d2(5.5, 0.5, ox, oy)), tb: groundT(groundV0(t, 0, d2(5.5, 0.5, ox, oy)), d2(5.5, 0.5, ox, oy)), race: { j: -1, m: -9 }, as: 'goalkick', extra: q }, -1); }
      hold = null; const [lx, ly] = fr(t, 58 + rng.next() * 12, 0.3 + rng.next() * 0.4); moveAll(Math.min(3.5, loftT(d2(5.5, 0.5, ...fr(t, lx, ly))))); return aerialAt(c0, t, lx, ly, 'goalkick', q); // (in the air while they get under it)
    }
    if (r.kind === 'corner') {
      const side = laneOf3(r.y), taker = nearTo(t, ...fr(t, 99, side)), set = setOf(Tn.setCorner), c0 = clock; poss = t; hold = null; [ball.x, ball.y] = fr(t, 99, side); bring(t, taker, 99, side, set); st = stOf(t, taker); setHold(t, taker);
      const zone = ['near', 'spot', 'far'].map((z) => ({ z, p: { near: [94, side < 0.5 ? 0.42 : 0.58], spot: [89, 0.5], far: [93, side < 0.5 ? 0.6 : 0.4] }[z] })).map((x) => ({ ...x, w: outfield(t).reduce((a, q) => a + sk(t, q, 'heading').pow * (d2(...at(t, q), ...x.p) < 9 ? 1 : 0), 0) })).sort((a, b) => b.w - a.w)[0];
      return cross(c0, fr(t, ...zone.p), -1, set, 'corner', { side, cross: zone.z });
    }
    if (r.kind === 'pen') return penalty(t, r.cause);
    if (r.kind === 'free') {
      const taker = nearTo(t, ...fr(t, r.x, r.y)), d = 100 - r.x, set0 = clock; poss = t; hold = null; [ball.x, ball.y] = fr(t, r.x, r.y);
      if (r.foul && d <= Tn.fkRange && Math.abs(r.y - 0.5) < 0.34) {
        const wall = clamp(Math.round(5 - (d - 17) / 4), 2, 5), q = calm(setOf(Tn.setWall));
        bring(t, taker, r.x, r.y, q.set); st = stOf(t, taker); setHold(t, taker);
        const direct = shotQ(t, taker) * 1.2 > 0.04 && Math.abs(r.y - 0.5) < 0.22;
        if (direct) { push('fk', set0, null, { wall, how: 'shot', ...q }); setHold(t, taker); return shoot(clock, { wall }); }
        return cross(set0, fr(t, 91, 0.5), -1, q.set, 'fkcross', { wall, ...(q.cause != null ? { cause: q.cause } : {}) });
      }
      const q = calm(setOf(Tn.setFree)); bring(t, taker, r.x, r.y, q.set); st = stOf(t, taker); setHold(t, taker);
      const opts = options(t, taker, null, null).filter((x) => x.k === 'pass' && !x.loft);
      if (!opts.length) return push('free', set0, stOf(t, taker), q);
      const b = opts.reduce((a, c) => (c.ev > a.ev ? c : a)); return pass(set0, { ...b, as: 'free', extra: q }, -1);
    }
    if (r.kind === 'throw') {
      const side = r.y < 0.5 ? 0.01 : 0.99, taker = nearTo(t, ...fr(t, r.x, side)), set0 = clock; poss = t; hold = null; [ball.x, ball.y] = fr(t, r.x, side);
      const q = calm(setOf(Tn.setThrow)); bring(t, taker, r.x, side, q.set); st = stOf(t, taker); setHold(t, taker);
      const to = outfield(t).filter((x) => x !== taker).map((x) => ({ x, d: d2(...at(t, x), r.x, side), m: Math.min(...outfield(1 - t).map((k) => d2(P[1 - t][k].x, P[1 - t][k].y, P[t][x].x, P[t][x].y))) })).filter((x) => x.d < 22).sort((a, b) => b.m - a.m - (b.d - a.d) * 0.05)[0];
      if (!to) return push('throwin', set0, stOf(t, taker), q);
      const R = [P[t][to.x].x, P[t][to.x].y], D = d2(P[t][taker].x, P[t][taker].y, R[0], R[1]);
      return pass(set0, { k: 'pass', kind: 'ground', to: to.x, R, loft: true, v0: 12, tb: 0.6 + D / 14, race: lineRace(t, [P[t][taker].x, P[t][taker].y], R, 12, true), as: 'throwin', extra: q }, -1);
    }
    // the goalkeeper's own ball: held (walked up to the edge of his box while they get back), then rolled out or punted
    poss = t; st = stOf(t, 0); const c0 = clock;
    if (r.hold) { const q = calm(Tn.holdMin + rng.next() * (Tn.holdMax - Tn.holdMin)); focus.set(t * 11, [...fr(t, GL.HOLD_X, 0.5), 0.3]); hold = null; moveAll(q.set); focus.clear(); place(t, 0, GL.HOLD_X, 0.5); push('hold', c0, stOf(t, 0), { ...q, then: r.kind }); }
    setHold(t, 0);
    if (r.kind === 'roll') { const dfs = L[t].df.filter((x) => on(t, x)), to = dfs.sort((a, b) => Math.min(...markersOf(t, b).map((m) => m.r), 9) - Math.min(...markersOf(t, a).map((m) => m.r), 9))[0];
      if (to != null) { const R = [P[t][to].x, P[t][to].y], D = d2(P[t][0].x, P[t][0].y, R[0], R[1]), v0 = groundV0(t, 0, D); return pass(clock, { k: 'pass', kind: 'ground', to, R, loft: false, v0, tb: groundT(v0, D), race: lineRace(t, [P[t][0].x, P[t][0].y], R, v0, false), as: 'roll' }, -1); } }
    hold = null; const [lx, ly] = fr(t, r.boot ? 70 + rng.next() * 10 : 55 + rng.next() * 15, 0.3 + rng.next() * 0.4);
    const c1 = clock, PD = Math.hypot(lx - P[t][0].x, (ly - P[t][0].y) * W); moveAll(loftT(PD)); /* (TV-24 in the air as long as a ball takes to go that far) */ push('punt', c1, null, { tx: fr(t, lx, ly)[0], ty: fr(t, lx, ly)[1], boot: !!r.boot }); st = { team: t, who: 0, x: fr(t, lx, ly)[0], y: fr(t, lx, ly)[1], mk: -1 };
    return aerialAt(clock, t, lx, ly, 'loose', { why: 'punt' });
  }
  const laneOf3 = (y) => (y < 0.5 ? 0.02 : 0.98);
  // a penalty (in play): the kicker against the goalkeeper (the pen matchup), the strike as a shot's (GE-16)
  function penKick(t) { const who = GL.penOrder(L[t]).find((q) => on(t, q)) ?? 1; return { who, ...penKickBy(t, who, 0.3) }; }
  function penalty(t, cause = null) {
    const set = Tn.setPen * (0.8 + rng.next() * 0.4), c0 = clock, k = penKick(t), caught = k.res === 'saved' && sk(1 - t, 0, 'keeping').tec > 0.55;
    hold = null; poss = t; [ball.x, ball.y] = fr(t, 89, 0.5); bring(t, k.who, 89, 0.5, set); st = stOf(t, k.who); moveAll(GL.PEN_KICK);
    if (k.res === 'goal') score[t]++;
    const rest = k.res === 'goal' ? Tn.restGoal : Tn.restShot, p0 = push('penalty', c0, null, { team: t, who: k.who, res: k.res, target: k.target, dive: k.dive, n: 1, set, caught, ...(cause != null ? { cause } : {}) });
    const e = k.res === 'goal' ? celebrate(p0, t, k.who, 1 - t, rest) : rested(p0, rest); // (TV-24 a penalty scored: celebrated, then back to their halves, as after any goal)
    if (k.res === 'goal') restart = { kind: 'kickoff', team: 1 - t }; else if (k.res === 'miss') restart = { kind: 'goalkick', team: 1 - t }; else if (caught) keeperBall(1 - t); else restart = { kind: 'corner', team: t, y: 0.5 };
  }
  // GL-1 substitutions (as before: the tired off for fresh legs of their place, at a stoppage) and GL-2 all out
  const pullFor = (t, X) => {
    if (X.pulled || ph % 2 === 0 || score[1 - t] - score[t] !== 1 || clock < GL.phaseLen(ph) - Tn.pullMins * 60 || X.off.has(0) || league) return null;
    const j = ['fw', 'mf'].map((r) => GL.BENCH_ROLES.findIndex((b, k) => b === r && !X.used.has(11 + k))).find((k) => k >= 0), d = X.df.find((i) => !X.off.has(i));
    if (j == null || d == null || planOf(t).risk < 1) return null;
    return [{ slot: 0, off: X.sq[0], on: X.sq[d], move: true }, { slot: d, off: X.sq[d], on: 11 + j, move: true }];
  };
  const subsAt = () => {
    for (const t of [0, 1]) {
      const X = L[t], et = ph >= 2 ? 1 : 0; if (X.subs >= Tn.subs + et || X.windows >= Tn.subWindows + et) continue;
      const all = pullFor(t, X);
      if (all) { X.windows++; X.subs++; X.pulled = true; X.used.add(all[1].on); (changes ||= []).push({ team: t, subs: all, pulled: true }); X.sq[0] = all[0].on; X.sq[all[1].slot] = all[1].on; X.legs[0] = X.legs[all[1].slot]; X.legs[all[1].slot] = 1; cards[t].set(0, cards[t].get(all[1].slot)); cards[t].delete(all[1].slot); L[t].pulledGK = true; continue; }
      const fresh = X.roles.map((_, i) => i).filter((i) => i > 0 && !X.off.has(i)), worst = Math.min(...fresh.map((i) => X.legs[i])); if (!(worst < Tn.subLegs)) continue;
      const tired = fresh.filter((i) => X.legs[i] < Tn.subLegs + 0.06).sort((a, b) => X.legs[a] - X.legs[b]), go = [];
      for (const i of tired) {
        if (X.subs + go.length >= Tn.subs + et) break;
        const pick = (role) => GL.BENCH_ROLES.findIndex((r, j) => r === role && !X.used.has(11 + j) && !go.some((g) => g.on === 11 + j));
        const j = [X.roles[i], ...(NEXT_ROLE[X.roles[i]] || [])].map(pick).find((k) => k >= 0); if (j == null) continue;
        go.push({ slot: i, off: X.sq[i], on: 11 + j });
      }
      if (!go.length) continue;
      X.windows++; (changes ||= []).push({ team: t, subs: go });
      for (const g of go) { X.used.add(g.on); X.sq[g.slot] = g.on; X.legs[g.slot] = 1; X.subs++; cards[t].delete(g.slot); }
    }
    if (changes && subFrom == null) { subFrom = clock; moveAll(Tn.subSecs * changes.length); } // (the board up, the men off and on: match time the next play carries)
  };
  // ---- the match ----
  for (ph = 0; ph < 4; ph++) {
    if (ph === 2) { reg = score.slice(); if (score[0] !== score[1] || league) break; }
    clock = 0; restart = { kind: 'kickoff', team: ph % 2 === 0 ? first : 1 - first }; stop[ph] = rng.range(Tn.stopMin, Tn.stopMax);
    if (ph > 0) for (const X of L) X.legs = X.legs.map((v) => Math.min(1, v + Tn.tireRest));
    for (const S of P) for (const p of S) { p.down = -1; p.dec = 0; } trkBuf = []; // (the clock starts again: nobody is still down from the last half)
    let guard = 0;
    while (clock < GL.phaseLen(ph) + stop[ph] * 60 && guard++ < 20000) {
      const before = clock;
      if (restart) doRestart(); else if (hold) decide(); else looseAt(ball.x, ball.y, 'scramble', poss);
      if (clock <= before) moveAll(0.2);
    }
    hold = null; restart = null; push('whistle', clock, null);
  }
  reg ??= score.slice();
  let pens = null, kicks = null, end = reg[0] !== reg[1] ? 'reg' : league ? 'draw' : 'et', kfirst = 0;
  if (score[0] === score[1] && !league) {
    end = 'pens'; pens = [0, 0]; kicks = [[], []]; kfirst = rng.int(2); ph = 4; clock = 0;
    const over = () => { const n = [kicks[0].length, kicks[1].length]; if (n[0] < 5 || n[1] < 5) return pens[0] + (5 - n[0]) < pens[1] || pens[1] + (5 - n[1]) < pens[0]; return n[0] === n[1] && pens[0] !== pens[1]; };
    for (let k = kfirst, n = 0; !over() && n < 80; k = 1 - k, n++) {
      const order = GL.penOrder(L[k]), who = order[kicks[k].length % 11], kk = penKickBy(k, who);
      if (kk.res === 'goal') pens[k]++; kicks[k].push(kk.res === 'goal');
      push('pen', clock, null, { team: k, who, res: kk.res, target: kk.target, dive: kk.dive, n: kicks[k].length, pens: pens.slice() });
    }
  }
  // the strike (against the moment: pressure, more in a shootout), then the kicker against the goalkeeper (the pen matchup)
  function penKickBy(t, who, pressure = 0.45) {
    const sh = sk(t, who, 'shooting'), def = 1 - t, kp = on(def, 0) ? sk(def, 0, 'keeping') : { pow: 0.2, agi: 0.2, spd: 0.2, tec: 0.2 }, thing = { pow: pressure, agi: 0.15, spd: pressure * 0.55 + 0.03, tec: 0.25 }, target = rng.pick(GL.TARGETS);
    const s1 = roll(rng, PEN_STRIKE, { val: sh, lead: sh }, { val: thing, lead: thing }); if (s1.rel === COUNTER) return { res: 'miss', target, dive: rng.pick(GL.TARGETS) };
    const r = roll(rng, PHASE.pen, { val: sh, lead: sh }, { val: kp, lead: kp }), saved = r.rel === COUNTER;
    return { res: saved ? 'saved' : 'goal', target, dive: saved ? target : rng.pick(GL.TARGETS.filter((x) => x !== target)) };
  }
  const winner = score[0] !== score[1] ? (score[0] > score[1] ? 0 : 1) : pens ? (pens[0] > pens[1] ? 0 : 1) : -1;
  return { seed, s, ev, score, reg, pens, kicks, winner, end, stop, first, kfirst, formations, plans: plan0, ...(o.clubs ? { clubs: o.clubs.slice() } : {}), off: L.map((x) => [...x.off]), legs: L.map((x) => x.legs.slice()), league };
}
