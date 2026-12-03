// Highlights for every sport on the Sports Book's TV (docs/HIGHLIGHTS.md): the key moments a game's simulation marks as
// it is played, how each is replayed, the story the game told, the recap built from them, and the legacy reel (the
// best moments ever aired, kept in this browser across runs). Pure logic, no drawing: the pictures are in
// ui/channels/highlights.js, which plays these moments back off each sport's own broadcast.
//
// A moment: { sport, kind, side (the team or runner it was for), t0 (the play starts: the lead-up the replay opens on),
// ta (the action that made it: the kick, the release, the move; HL-13's slow motion is on it), tk (the key instant: the
// ball in the net, the run home, the finish), t1 (the play is over), w (how much it mattered), tags, score (after it, a team game) }. Times
// are seconds into the game's broadcast, so a moment is replayed by drawing that broadcast's own channel from t0.
import { finishOf, AIR_HOLDS } from './packing.js';
import { beatSecs as fcBeatSecs } from './fastcar.js';
import { orderAt as fcOrderAt } from './fastcar-broadcast.js';
import { beatSecs as brBeatSecs } from './beastrace.js';
import { orderAt as brOrderAt } from './beastrace-broadcast.js';
import { inBox, phaseLen } from './globall.js';
import { periodSecs } from './dribblehoops.js';

export const SPORTS = ['packing', 'fastcar', 'globall', 'kickball', 'beast', 'dribblehoops', 'gridiron'];
export const RACES = new Set(['fastcar', 'beast']);

// Each sport's key moments (docs/HIGHLIGHTS.md, HL-2): kind → its weight (what it does to a game), and whether it is a
// game's decider (the last word: a finish, the flag, the wire, the final out, the game winner).
export const KINDS = {
  packing: { takedown: 2, slam: 4, slamEscape: 4, escape: 3, reversal: 4, pin: 6, sub: 6, celebrate: 2 },
  fastcar: { pass: 2, lead: 4, crash: 4, flag: 6 },
  beast: { pass: 2, lead: 4, bump: 2, wire: 6 },
  globall: { goal: 5, header: 5, corner: 2, freekick: 2.5, card: 2.5, miss: 2, steal: 1, last: 3, shootout: 5, celebrate: 2 },
  kickball: { dinger: 5, score: 3, dp: 4, k: 1.5, last: 4 },
  dribblehoops: { dunk: 3, three: 2.5, steal: 2, break: 2.5, block: 2, winner: 6, last: 4 },
  gridiron: { td: 5, pick: 4, fumble: 3, sack: 2, fg: 2.5, big: 2.5, stop: 2.5, winner: 6 },
};
export const DECIDERS = new Set(['pin', 'sub', 'flag', 'wire', 'last', 'shootout', 'winner']);

// ---------- the replay rules (HL-3) ----------
// How a moment is shown again: the whole play at speed from its lead-up (live: [from, to]), then the key instant close
// up and slowed (slow: [from, to] of the broadcast, played at `speed`, framed `zoom` times closer). Most kinds share the
// one rule; a strikeout is the strike three alone (they are cut together, one after another); a race's moment opens a
// few seconds before it (the run up to the pass); a celebration is not slowed.
export const SLOW = 0.4, ZOOM = 2;
// HL-13: a clip ends as its key instant lands and a few hundred ms more (AFTER); the slow motion is on the action that
// made it (from just before ta), through the key instant when that follows close on (within NEAR), else just the action
export const AFTER = 0.4, BEFORE = 0.4, NEAR = 1.3, ACTION = 0.9;
export function slowOf(m) {
  const ta = m.ta ?? m.tk - 0.5, a = ta - BEFORE;
  return m.tk - ta <= NEAR ? [a, m.tk + 0.35] : [a, ta + ACTION];
}
export function replayOf(m) {
  const k = m.kind, live = [m.t0, m.tk + AFTER];
  if (k === 'k') return { live: [m.tk - 1.6, m.tk + 1.1], slow: null };
  if (k === 'celebrate') return { live: [m.t0, m.t1], slow: null };
  if (RACES.has(m.sport)) {
    const lead = k === 'flag' || k === 'wire' ? 5 : 3.2;
    return { live: [m.tk - lead, m.tk + (k === 'crash' ? 1.6 : AFTER + 0.1)], slow: [m.tk - (k === 'crash' ? 1.2 : 0.9), m.tk + 0.4], speed: k === 'flag' || k === 'wire' ? 0.3 : SLOW, zoom: ZOOM };
  }
  return { live, slow: slowOf(m), speed: SLOW, zoom: ZOOM };
}
// how long a moment's replay runs on screen
export const replaySecs = (m, r = replayOf(m)) => r.live[1] - r.live[0] + (r.slow ? (r.slow[1] - r.slow[0]) / r.speed : 0);

// ---------- the moments, sport by sport (HL-2) ----------
const mk = (sport, kind, o) => ({ sport, kind, w: KINDS[sport][kind], tags: [], ...o });
// the start of the play a beat belongs to: back through the beats before it while they are play (not a break, a card
// or the desk), no further than `max` seconds
function playStart(B, i, isPlay, max = 6) { let s = i; while (s > 0 && isPlay(B[s - 1]) && B[i].t - B[s - 1].t <= max) s--; return B[s].t; }
const endOf = (b) => b.t + b.dur;

function packing(bc) {
  const B = bc.beats, out = [], m = bc.match;
  B.forEach((b, i) => {
    if (b.kind !== 'move' || !b.ex) return;
    const e = b.ex, t0 = Math.max(B[i - 1]?.t ?? b.t, b.t - 2.2), tk = b.t + b.dur * 0.75, ta = b.t + b.dur * 0.35, react = B[i + 1] ? endOf(B[i + 1]) : endOf(b), side = e.att;
    if (e.res === 'takedown') out.push(mk('packing', 'takedown', { side, t0, ta, tk, t1: react, hold: null }));
    else if (e.res === 'hold' && AIR_HOLDS.has(e.hold)) out.push(mk('packing', 'slam', { side, t0, ta, tk, t1: react, hold: e.hold })); // (a pin hold goes up through the air and lands)
    else if (e.res === 'reverse') out.push(mk('packing', 'reversal', { side: 1 - e.att, t0, ta, tk, t1: react, hold: e.revHold || e.hold }));
    else if (e.res === 'escape' && e.depth >= 1) { const slam = e.depth === 1 && AIR_HOLDS.has(e.hold); out.push(mk('packing', slam ? 'slamEscape' : 'escape', { side: 1 - e.att, t0, ta, tk, t1: react, hold: e.hold })); }
    else if (e.res === 'finish') { let n = i + 1; while (n < B.length - 1 && B[n].kind !== 'end') n++; out.push(mk('packing', finishOf(e.hold) === 'pin' ? 'pin' : 'sub', { side: e.att, t0, ta: B[n].t - 0.3, tk: B[n].t + 0.4, t1: endOf(B[n]), hold: e.hold })); }
  });
  for (const x of out) { const b = B.find((y) => y.t >= x.t1 - 1e-6) || B.at(-1); x.score = (b.score || m.score).slice(); }
  // won on points: the winner's last score is the decider; then the arm raised
  if (!out.some((x) => x.kind === 'pin' || x.kind === 'sub')) { const x = out.filter((y) => y.side === m.winner && y.kind !== 'escape').at(-1) || out.filter((y) => y.side === m.winner).at(-1); if (x) x.tags.push('decider'); }
  const raise = B.find((b) => b.kind === 'result'); if (raise) out.push(mk('packing', 'celebrate', { side: m.winner, t0: raise.t, tk: raise.t + 1, t1: endOf(B.at(-1)), score: m.score.slice() }));
  return out;
}

function globall(bc) {
  const B = bc.beats, out = [], onPitch = (b) => b.scene === 'pitch' && !!b.e;
  const lastShot = B.findLastIndex((b) => b.kind === 'shot');
  let lastPlay = B.findLastIndex((b) => b.scene === 'pitch' && b.e && b.e.act !== 'whistle');
  B.forEach((b, i) => {
    const e = b.e;
    if (b.kind === 'setup' && b.set === 'wall') { // a free kick at a wall: the wall lined up, the kick, where it went
      const nx = B[i + 1], then = nx?.kind === 'shot' ? nx : B[i + 2]?.kind === 'shot' ? B[i + 2] : nx; if (!nx) return;
      out.push(mk('globall', 'freekick', { side: e.s0.team, t0: b.t + Math.max(0, b.dur - 1.6), ta: nx.t, tk: nx.t + 0.2, t1: endOf(then) + 0.8, score: (then.e?.res === 'goal' ? then.e.score : b.score).slice(), w: then.e?.res === 'goal' ? 3 : then.e?.wall && then.e.res !== 'miss' ? 2.5 : 2, tags: then.e?.wallHit ? ['wall'] : [] }));
      return;
    }
    if (b.kind === 'card' && e) { // a booking: the foul, the card
      out.push(mk('globall', 'card', { side: e.team, t0: Math.max(playStart(B, i, onPitch, 2.5), b.t - 2.5), tk: b.t + 0.3, t1: endOf(b), score: b.score.slice(), w: e.card === 'yellow' ? 2.5 : 4, tags: [e.card] }));
      return;
    }
    if (!e || b.kind !== e.act && !(b.kind === 'shot' && e.act === 'shot') && !(b.kind === 'pen') && !(b.kind === 'spot')) return;
    if (b.kind === 'spot') { // a penalty in play, scored: a goal (its kick close up)
      if (e.res === 'goal' && B[i + 1]?.kind === 'spotRes') out.push(mk('globall', 'goal', { side: e.team, t0: b.t, ta: B[i + 1].t - 0.3, tk: B[i + 1].t + 0.2, t1: endOf(B[i + 1]) + (B[i + 2]?.kind === 'celebrate' ? Math.min(2.5, B[i + 2].dur) : 0), score: e.score.slice(), tags: ['penalty'] }));
      return;
    }
    if (b.kind === 'shot') {
      const t0 = playStart(B, i, onPitch, 7), tk = b.t + b.dur * 0.8, ta = b.t + Math.min(0.25, b.dur * 0.15), d = 100 - e.s0.x;
      if (e.res === 'goal') {
        let n = i + 1; while (n < B.length - 1 && ['goalreact', 'celebrate'].includes(B[n].kind)) n++; // (through the celebration, not its replay)
        const x = mk('globall', e.header ? 'header' : 'goal', { side: e.team, t0, ta, tk, t1: B[n].t, score: e.score.slice() });
        if (!inBox(d, e.s0.y)) { x.tags.push('outside'); x.w += 2; }
        out.push(x);
      } else if (e.res === 'miss' && (d <= 9 || e.open)) out.push(mk('globall', 'miss', { side: e.team, t0, ta, tk, t1: endOf(b) + 1.2, score: b.score.slice() }));
      else if (i === lastShot) out.push(mk('globall', 'last', { side: e.team, t0, ta, tk, t1: endOf(B[i + 1] || b), score: b.score.slice() }));
      return;
    }
    if (b.kind === 'corner') out.push(mk('globall', 'corner', { side: e.s0.team, t0: B[i - 2]?.kind === 'setup' ? B[i - 2].t + Math.max(0, B[i - 2].dur - 1.2) : b.t - 0.6, tk: b.t + b.dur * 0.5, t1: endOf(B[i + 1] || b) + 1.5, score: b.score.slice(), w: e.res === 'chance' ? 2 : 1.5 }));
    else if (b.kind === 'face' && (e.res === 'tackled' || e.res === 'poked' || e.res === 'intercept') || b.kind === 'pass' && e.res === 'intercept') {
      const late = (e.ph % 2 === 1 || e.ph === 3) && e.c1 > phaseLen(e.ph) - 120;
      out.push(mk('globall', 'steal', { side: 1 - (e.s0?.team ?? e.team), t0: Math.max(B[i - 1]?.t ?? b.t, b.t - 2.5), tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.6, score: b.score.slice(), w: late ? 2.5 : 1, tags: late ? ['late'] : [] }));
    } else if (b.kind === 'pen' && B[i + 1]?.kind === 'penRes') {
      const last = !B.slice(i + 2).some((x) => x.kind === 'pen');
      if (last) out.push(mk('globall', 'shootout', { side: bc.match.winner, t0: b.t, tk: B[i + 1].t + 0.3, t1: endOf(B[i + 1]), score: b.score.slice(), tags: ['shootout'] }));
    }
  });
  // the last play of the match (when its last shot was not a goal already counted), and the winners celebrating
  if (lastPlay >= 0 && !out.some((x) => x.kind === 'last' || x.kind === 'shootout') && lastPlay !== lastShot) {
    const b = B[lastPlay]; out.push(mk('globall', 'last', { side: b.e.s0?.team ?? b.e.team ?? 0, t0: playStart(B, lastPlay, onPitch, 6), tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.8, score: b.score.slice() }));
  }
  const fin = B.find((b) => b.kind === 'final'); if (fin) out.push(mk('globall', 'celebrate', { side: bc.match.winner, t0: fin.t, tk: fin.t + 1, t1: endOf(fin), score: bc.match.score.slice() }));
  // a goal that won it late: the decider
  const g = winningScore(out.filter((x) => x.kind === 'goal' || x.kind === 'header'), bc.match);
  if (g) { g.tags.push('decider'); if (g.tk > bc.finale - 60) g.tags.push('late'); }
  return out.sort((a, c) => a.tk - c.tk);
}
// the score that put the winner ahead for good (the last time they went from level to in front)
function winningScore(scores, m) {
  const w = m.winner; let found = null;
  for (const x of scores) { if (x.side !== w) continue; const s = x.score; if (s[w] === s[1 - w] + 1) found = x; }
  return found && found.score[w] - found.score[1 - w] >= 1 ? found : null;
}

function kickball(bc) {
  const B = bc.beats, out = [], m = bc.match, lastRoll = B.findLastIndex((b) => b.kind === 'roll');
  const hits = [0, 0];
  for (let i = 0; i < B.length; i++) {
    const b = B[i], e = b.e; if (!e || b.kind !== 'roll') continue;
    const final = i === lastRoll;
    if (e.res !== 'play') {
      if (e.end === 'k') { const c = B[i + 1]; out.push(mk('kickball', 'k', { side: 1 - e.kt, t0: b.t, tk: c.t + 0.2, t1: endOf(c), score: e.after.score.slice(), last: final })); }
      if (final) out.push(mk('kickball', 'last', { side: 1 - e.kt, t0: b.t, tk: B[i + 1].t + 0.2, t1: endOf(B[i + 1]), score: e.after.score.slice() }));
      continue;
    }
    const p = e.play; if (p.took && !p.err) hits[e.kt]++;
    // the play: from the roll, through its last shot of the play (field or close), key at the moment a close camera was there for
    let n = i + 1; while (n < B.length && B[n].e === e && ['play', 'settle'].includes(B[n].kind)) n++;
    const close = B.slice(i + 1, n).find((x) => x.scene === 'close' && x.at != null), wind = b.wind ?? 0;
    const tk = close ? close.t + ((close.at - close.pt[0]) / (close.pt[1] - close.pt[0])) * close.dur : (B[i + 1]?.t ?? endOf(b)) + 0.6;
    const ta = b.t + wind * (b.dur / (b.wind + b.travel || 1)), t0 = ta - 0.4, t1 = endOf(B[n - 1]), side = e.kt, score = e.after.score.slice();
    const walkoff = final && e.half === 1 && e.after.score[1] > e.after.score[0], lead = p.runs > 0 && Math.sign(e.after.score[e.kt] - e.after.score[1 - e.kt]) !== Math.sign(e.score[e.kt] - e.score[1 - e.kt]);
    const tags = []; if (walkoff) tags.push('walkoff', 'decider'); if (lead && !walkoff) tags.push('lead');
    if (p.res === 'dinger') { const x = mk('kickball', 'dinger', { side, t0, ta, tk, t1, score, runs: p.runs, tags }); if (p.runs >= 4) { x.tags.push('grandslam'); x.w += 3; } out.push(x); }
    else if (p.dp) out.push(mk('kickball', 'dp', { side: 1 - e.kt, t0, ta, tk, t1, score, tags }));
    else if (p.runs > 0) out.push(mk('kickball', 'score', { side, t0, ta, tk, t1, score, runs: p.runs, tags, w: KINDS.kickball.score + (lead ? 1 : 0) }));
    if (final && !walkoff) out.push(mk('kickball', 'last', { side: 1 - e.kt, t0, ta, tk, t1, score }));
    else if (walkoff) { const x = out.at(-1); if (x?.tk !== tk) out.push(mk('kickball', 'last', { side, t0, ta, tk, t1, score, tags })); else x.w = Math.max(x.w, 7); }
  }
  // a game where a side never got a hit: the no-hitter, told on the last out
  const nohit = [0, 1].filter((s) => hits[s] === 0 && m.score[s] === 0).map((s) => 1 - s);
  if (nohit.length) { const x = out.find((y) => y.kind === 'last'); if (x) { x.tags.push('nohitter'); x.w += 4; } }
  return out.sort((a, c) => a.tk - c.tk);
}

function dribblehoops(bc) {
  const B = bc.beats, out = [], m = bc.match, isPlay = (b) => b.scene === 'court' && !!b.e && b.kind === b.e.act;
  const shots = []; B.forEach((b, i) => { if (b.kind === 'shot' && b.e) shots.push(i); });
  const lastShot = shots.at(-1);
  B.forEach((b, i) => {
    const e = b.e; if (!e || b.kind !== e.act) return;
    const t0 = playStart(B, i, isPlay, 6), tk = b.t + b.dur * 0.75, ta = b.t + b.dur * 0.4, t1 = endOf(b) + 1.2, score = (B[i + 1]?.score || b.score).slice();
    if (b.kind === 'shot') {
      const made = e.res === 'make' || e.res === 'and1', tags = [];
      if (e.look && e.look !== 'open') tags.push(e.look === 'marked' ? 'traffic' : 'covered');
      if (e.buzzer) tags.push('buzzer');
      if (made && e.kind === 'dunk') out.push(mk('dribblehoops', 'dunk', { side: e.off, t0, ta, tk, t1, score, tags, w: 3 + (e.look === 'marked' ? 2 : e.look === 'covered' ? 1 : 0) }));
      else if (made && e.pts === 3) out.push(mk('dribblehoops', 'three', { side: e.off, t0, ta, tk, t1, score, tags, w: 2.5 + (e.look === 'marked' ? 2 : e.look === 'covered' ? 1 : 0) + (e.buzzer ? 2 : 0) }));
      else if (made && e.brk) out.push(mk('dribblehoops', 'break', { side: e.off, t0, ta, tk, t1, score, tags }));
      else if (e.res === 'block') out.push(mk('dribblehoops', 'block', { side: 1 - e.off, t0, ta, tk, t1, score, tags }));
      if (i === lastShot) out.push(mk('dribblehoops', 'last', { side: e.off, t0, ta, tk, t1: t1 + 0.8, score, tags: tags.slice() }));
    } else if ((b.kind === 'face' && e.res === 'strip') || (b.kind === 'pass' && e.res === 'cut')) out.push(mk('dribblehoops', 'steal', { side: 1 - e.off, t0: Math.max(t0, b.t - 3), tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.8, score }));
  });
  // the game winner: the basket that put the winner ahead for good, in the last minute
  const w = m.winner; let go = null, prev = [0, 0];
  for (const i of shots) { const b = B[i], s = (B[i + 1]?.score || b.score); if (s[w] > s[1 - w] && prev[w] <= prev[1 - w] && b.e.off === w) go = { i, s: s.slice() }; prev = s; }
  if (go) { const b = B[go.i], e = b.e, late = e.q >= 4 && e.t >= periodSecs(e.q) - 60;
    if (late) { const at = out.find((x) => x.kind !== 'last' && Math.abs(x.tk - (b.t + b.dur * 0.75)) < 1e-6); const tags = ['decider', ...(at?.tags || [])];
      out.push(mk('dribblehoops', 'winner', { side: w, t0: playStart(B, go.i, isPlay, 7), ta: b.t + b.dur * 0.4, tk: b.t + b.dur * 0.75, t1: endOf(b) + 2, score: go.s, tags })); if (at) at.w = 0; } }
  return out.filter((x) => x.w > 0).sort((a, c) => a.tk - c.tk);
}

function fastcar(show) {
  const r = show.r, bs = fcBeatSecs(), T = (b) => show.t0 + b * bs, out = [], rank = (b, c) => fcOrderAt(r, b).indexOf(c);
  const onAir = (b, cars) => { const rs = b * bs, sh = show.shots.find((s) => rs >= s.t0 && rs < s.t1); return !!sh && (cars.includes(sh.car) || ['pass', 'lead', 'crash', 'attack'].some((w) => String(sh.why).includes(w))); };
  for (const e of r.events) {
    if (e.b >= r.finish.b) continue;
    if (e.kind === 'pass' && rank(e.b, e.car) < 5 && onAir(e.b, [e.car, ...(e.over || [])])) out.push(mk('fastcar', 'pass', { side: e.car, tk: T(e.b), w: rank(e.b, e.car) < 2 ? 3 : 2, other: e.over?.[0] }));
    else if (e.kind === 'lead' && e.b > 2 && onAir(e.b, [e.car])) out.push(mk('fastcar', 'lead', { side: e.car, tk: T(e.b) }));
    else if (e.kind === 'crash') out.push(mk('fastcar', 'crash', { side: e.cars[0], cars: e.cars, tk: T(e.b), w: e.cars.length > 1 ? 5 : 4 }));
  }
  const photo = show.shots.find((s) => s.cam === 'photo');
  out.push(mk('fastcar', 'flag', { side: r.finish.winner, tk: T(r.finish.b), tags: photo ? ['photo', 'decider'] : ['decider'], w: photo ? 9 : 6, photo: !!photo }));
  for (const x of out) { x.t0 = x.tk - 3.2; x.t1 = x.tk + 1.4; }
  return out;
}

function beast(show) {
  const r = show.r, bs = brBeatSecs(), T = (b) => show.t0 + b * bs, out = [], rank = (b, i) => brOrderAt(r, b).indexOf(i);
  for (const e of r.events) {
    if (e.b >= r.finish.b) continue;
    if (e.kind === 'pass' && rank(e.b, e.i) < 4) out.push(mk('beast', 'pass', { side: e.i, other: e.y, tk: T(e.b), w: rank(e.b, e.i) < 2 ? 3 : 2 }));
    else if (e.kind === 'lead' && !e.first) out.push(mk('beast', 'lead', { side: e.i, tk: T(e.b) }));
    else if (e.kind === 'bump' && rank(e.b, e.by) < 6) out.push(mk('beast', 'bump', { side: e.by, other: e.on, tk: T(e.b) }));
  }
  const fin = r.finish;
  out.push(mk('beast', 'wire', { side: fin.official[0], tk: T(fin.b), tags: fin.photo ? ['photo', 'decider'] : ['decider'], w: fin.photo ? 9 : 6, photo: !!fin.photo }));
  for (const x of out) { x.t0 = x.tk - 3.2; x.t1 = x.tk + 1.4; }
  return out;
}

// Grid Iron (docs/GRIDIRON.md): touchdowns, takeaways, sacks, long field goals, big plays, a stop on downs; the score
// that put the winner ahead for good is the game winner
function gridiron(bc) {
  const B = bc.beats, out = [], m = bc.match, isPlay = (b) => !!b.e && (b.kind === b.e.act || b.kind === 'line');
  let go = null, prev = [0, 0];
  B.forEach((b, i) => {
    const e = b.e; if (!e || b.kind !== e.act || b.rp) return;
    const t0 = playStart(B, i, isPlay, 4), ta = b.t + b.dur * 0.3, tk = b.t + b.dur * 0.85, t1 = endOf(b) + 1, score = (B[i + 1]?.score || b.score).slice(), d = 1 - e.off;
    if (e.td) out.push(mk('gridiron', 'td', { side: e.pick6 ? d : e.act === 'kick' ? e.rec : e.act === 'punt' ? d : e.off, t0, ta, tk, t1, score, tags: e.pick6 ? ['pick6'] : [], w: 5 + (e.yds >= 30 ? 1 : 0) }));
    else if (e.res === 'int') out.push(mk('gridiron', 'pick', { side: d, t0, ta, tk, t1, score }));
    else if (e.res === 'fum' && e.lost) out.push(mk('gridiron', 'fumble', { side: d, t0, ta, tk, t1, score }));
    else if (e.res === 'sack') out.push(mk('gridiron', 'sack', { side: d, t0, ta, tk, t1, score }));
    else if (e.act === 'fg' && e.kind === 'fg' && e.good && e.dist >= 45) out.push(mk('gridiron', 'fg', { side: e.off, t0, ta, tk, t1, score }));
    else if (e.downs) out.push(mk('gridiron', 'stop', { side: d, t0, ta, tk, t1, score }));
    else if (e.act === 'snap' && e.yds >= 25) out.push(mk('gridiron', 'big', { side: e.off, t0, ta, tk, t1, score }));
    const s = b.e.score || score, w = m.winner;
    if (s[w] > s[1 - w] && prev[w] <= prev[1 - w]) go = { i, t0, ta, tk, t1, s: s.slice() };
    prev = s;
  });
  if (go) { const at = out.find((x) => Math.abs(x.tk - go.tk) < 1e-6); out.push(mk('gridiron', 'winner', { side: m.winner, t0: go.t0, ta: go.ta, tk: go.tk, t1: go.t1 + 1, score: go.s, tags: ['decider', ...(at?.tags || [])] })); if (at) at.w = 0; }
  return out.filter((x) => x.w > 0).sort((a, c) => a.tk - c.tk);
}

const BY = { packing, globall, kickball, dribblehoops, gridiron, fastcar, beast };
// A game's key moments, in the order they happened. show: the sport's broadcast (sport/<sport>.js broadcast(), or a
// race's raceShow()).
export function momentsOf(sport, show) { const f = BY[sport]; return f ? f(show).map((x) => ({ ...x, id: `${x.kind}@${Math.round(x.tk * 10)}` })).sort((a, c) => a.tk - c.tk) : []; }

// ---------- the story (HL-4) ----------
// What the game was: a 'comeback' (the winner was behind by `come` or more), a 'dominant' win (never behind, and by
// `rout` or more), or a 'battle' (anything closer). A race: the winner came from `from`th or further back (a
// comeback), led `share` of the way and won clear (dominant), or a battle (a photo, or the lead changing hands).
export const STORY = {
  packing: { come: 4, rout: 8 }, globall: { come: 2, rout: 3 }, kickball: { come: 3, rout: 6 }, dribblehoops: { come: 10, rout: 16 }, gridiron: { come: 10, rout: 17 },
  fastcar: { from: 5, share: 0.7 }, beast: { from: 5, share: 0.7 },
};
export function storyOf(sport, show, moments = momentsOf(sport, show)) {
  if (RACES.has(sport)) return raceStory(sport, show, moments);
  const m = show.match, w = m.winner, l = 1 - w, B = show.beats, S = STORY[sport];
  let down = 0, ahead = false, changes = 0, lead = 0;
  for (const b of B) { if (!b.score) continue; const d = b.score[w] - b.score[l]; down = Math.max(down, -d); if (d > 0) ahead = true; const s = Math.sign(d); if (s && lead && s !== lead) changes++; if (s) lead = s; }
  const score = m.score.slice(), margin = score[w] - score[l];
  const kind = down >= S.come ? 'comeback' : margin >= S.rout && down < S.come / 2 ? 'dominant' : 'battle';
  const decider = moments.find((x) => x.tags.includes('decider')) || moments.filter((x) => DECIDERS.has(x.kind)).at(-1) || null;
  return { sport, kind, winner: w, loser: l, score, margin, down, changes, ahead, end: m.end ?? null, pens: m.pens ?? null, decider: decider?.id ?? null };
}
function raceStory(sport, show, moments) {
  const r = show.r, isFc = sport === 'fastcar', order = isFc ? fcOrderAt : brOrderAt, fin = r.finish, B = fin.b;
  const w = isFc ? fin.winner : fin.official[0], second = isFc ? fin.order[1] : fin.official[1];
  let led = 0, worst = 0, n = 0, changes = 0, prev = -1;
  for (let b = 1; b <= B; b += Math.max(1, Math.floor(B / 200))) { const o = order(r, b), k = o.indexOf(w); n++; if (k === 0) led++; if (b > B * 0.15) worst = Math.max(worst, k); if (prev >= 0 && o[0] !== prev) changes++; prev = o[0]; }
  if (isFc) worst = order(r, 1).indexOf(w); // (FastCar: from where the winner started; the pit stops shuffle the order mid-race)
  const S = STORY[sport], share = led / Math.max(1, n), photo = moments.some((x) => x.photo);
  const kind = worst + 1 >= S.from ? 'comeback' : share >= S.share && !photo ? 'dominant' : 'battle';
  return { sport, kind, winner: w, loser: second, place: worst + 1, share: Math.round(share * 100), changes, photo, decider: moments.at(-1)?.id ?? null };
}

// ---------- the recap (HL-5) ----------
// The replays that tell a game: the decider always; the rest by what they mattered, the losing side's best among them
// if it had one worth showing; strikeouts cut together (at most four); in the order they happened, inside `budget`
// seconds of replay. → moments, each with its replay.
export const RECAP_SECS = 60;
export function recapOf(sport, show, budget = RECAP_SECS, moments = momentsOf(sport, show)) {
  const st = storyOf(sport, show, moments), pick = new Set(), w = st.winner;
  let left = budget;
  const take = (x) => { if (!x || pick.has(x)) return; pick.add(x); left -= replaySecs(x); };
  const ranked = moments.filter((x) => x.kind !== 'k' && x.kind !== 'celebrate').sort((a, c) => c.w - a.w || a.tk - c.tk);
  take(moments.find((x) => x.id === st.decider) || ranked.find((x) => DECIDERS.has(x.kind)) || ranked[0]);
  if (!RACES.has(sport)) take(ranked.find((x) => x.side !== w && x.w >= 2.5)); // (the other side's best: a battle has two sides)
  // (no more than two of a lesser kind, and never two whose plays overlap: the bigger keeps its place)
  const clash = (x) => [...pick].some((y) => { const a = replayOf(x).live, b = replayOf(y).live; return a[0] < b[1] && b[0] < a[1]; });
  const many = (x) => [...pick].filter((y) => y.kind === x.kind).length >= (x.w >= 4 ? 6 : 2);
  for (const x of ranked) if (replaySecs(x) <= left && !clash(x) && !many(x)) take(x);
  const ks = moments.filter((x) => x.kind === 'k');
  if (ks.length >= 3) { const best = [0, 1].map((s) => ks.filter((x) => x.side === s)).sort((a, c) => c.length - a.length)[0].slice(-4); for (const x of best) take(x); }
  const cel = moments.find((x) => x.kind === 'celebrate'); if (cel) take(cel);
  // in the order they happened, but the strikeouts cut together, one after another, where the first of them falls
  const out = [...pick].sort((a, c) => a.tk - c.tk), k0 = out.findIndex((x) => x.kind === 'k');
  if (k0 >= 0) { const kk = out.filter((x) => x.kind === 'k'), rest = out.filter((x) => x.kind !== 'k'); rest.splice(out.slice(0, k0).length, 0, ...kk); return { story: st, clips: rest }; }
  return { story: st, clips: out };
}

// ---------- the match highlights (HL-10) ----------
// Every highlight of a game, in the order it happened, each play at speed as the match's own cameras saw it; the bigger
// scoring plays (SCORING: a goal, a home run or a run that takes the lead, a dunk, a three, the game winner, a slam, a
// pin, a submission, a lead change, the flag, the wire, any decider) then again slowed. Plays that run into each other
// are one stretch. Inside `budget` seconds.
export const MATCH_SECS = 150, MATCH_GAP = 0.8, MATCH_SLOW = 6;
export const SCORING = { packing: ['slam', 'pin', 'sub'], fastcar: ['lead', 'flag', 'crash'], beast: ['lead', 'wire'], globall: ['goal', 'header', 'shootout'], kickball: ['dinger'], dribblehoops: ['dunk', 'three', 'winner'] , gridiron: ['td', 'fg', 'winner'] };
export const isScoring = (m) => SCORING[m.sport]?.includes(m.kind) || m.tags.includes('decider') || m.tags.includes('walkoff') || m.tags.includes('grandslam') || (m.kind === 'score' && (m.runs >= 2 || m.tags.includes('lead')));
// The slowed stretches: the biggest scoring plays (the decider first), MATCH_SLOW of them at most
export function matchReelOf(sport, show, moments = momentsOf(sport, show), budget = MATCH_SECS) {
  const keep = moments.slice(), must = (m) => m.kind === 'celebrate' || m.kind === 'last' || DECIDERS.has(m.kind) || m.tags.includes('decider');
  const big = (m) => m.w + legacyScore(m) / 10 + (must(m) ? 10 : 0);
  const build = () => {
    const clips = [];
    for (const m of keep.slice().sort((a, c) => a.tk - c.tk)) {
      const live = replayOf(m).live, prev = clips.at(-1);
      if (prev && live[0] <= prev.live[1] + MATCH_GAP && m.kind !== 'celebrate') { prev.live[1] = Math.max(prev.live[1], live[1]); prev.ms.push(m); }
      else clips.push({ live: live.slice(), ms: [m] });
    }
    for (const c of clips) { c.m = c.ms.slice().sort((a, b) => (isScoring(b) - isScoring(a)) || b.w - a.w)[0]; c.slow = null; }
    const slows = clips.filter((c) => isScoring(c.m) && replayOf(c.m).slow).sort((a, b) => big(b.m) - big(a.m)).slice(0, MATCH_SLOW);
    for (const c of slows) { const r = replayOf(c.m); c.slow = { slow: r.slow, speed: r.speed, zoom: r.zoom }; }
    return clips;
  };
  const secs = (cs) => cs.reduce((n, c) => n + c.live[1] - c.live[0] + (c.slow ? (c.slow.slow[1] - c.slow.slow[0]) / c.slow.speed : 0), 0);
  let clips = build();
  // (over the time: the plays that matter least go, the lesser kinds before the scoring ones; of a kind there are many
  // of, the one nearest another of its kind, so what is left is every kind of play the game had, spread through it)
  while (secs(clips) > budget) {
    const count = (k) => keep.filter((m) => m.kind === k).length, gap = (m) => Math.min(...keep.filter((x) => x !== m && x.kind === m.kind).map((x) => Math.abs(x.tk - m.tk)), Infinity);
    const drop = keep.filter((m) => !must(m)).sort((a, c) => (isScoring(a) - isScoring(c)) || a.w - c.w || count(c.kind) - count(a.kind) || gap(a) - gap(c))[0]; if (!drop) break;
    keep.splice(keep.indexOf(drop), 1); clips = build();
  }
  return { clips, secs: secs(clips), story: storyOf(sport, show, moments) };
}

// ---------- the legacy reel (HL-6) ----------
// The best moments ever aired, by sport, kept in this browser across runs. A moment's legacy score is its weight and
// what made it special (a photo finish, a buzzer beater, a grand slam, a walk-off, a shot from outside the box, a three
// in coverage, a dunk through traffic, a no-hitter, a comeback's decider). A moment scoring LEGACY_MIN or more is kept;
// each sport keeps its best LEGACY_BEST and its newest LEGACY_NEW past those, so the reel stays the best and the newest.
export const TAG_BONUS = { photo: 3, buzzer: 4, grandslam: 3, walkoff: 4, outside: 2, covered: 1, traffic: 2, nohitter: 4, late: 2, decider: 2, shootout: 2, comeback: 2 };
export const LEGACY_MIN = 7, LEGACY_BEST = 8, LEGACY_NEW = 4, LEGACY_KEY = 'rp.legacy.v1';
export const legacyScore = (m) => Math.round((m.w + m.tags.reduce((n, t) => n + (TAG_BONUS[t] || 0), 0)) * 10) / 10;
const memory = new Map();
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
function readAll() { const s = store(); if (!s) return memory.get(LEGACY_KEY) || {}; try { return JSON.parse(s.getItem(LEGACY_KEY) || '{}') || {}; } catch { return {}; } }
function writeAll(v) { const s = store(); if (!s) { memory.set(LEGACY_KEY, v); return; } try { s.setItem(LEGACY_KEY, JSON.stringify(v)); } catch { memory.set(LEGACY_KEY, v); } }
// keep the best and the newest: → the kept list, best first
export function keepBest(list, best = LEGACY_BEST, fresh = LEGACY_NEW) {
  const byScore = list.slice().sort((a, c) => c.score - a.score || c.at - a.at), top = byScore.slice(0, best);
  const rest = byScore.slice(best).sort((a, c) => c.at - a.at).slice(0, fresh);
  return [...top, ...rest];
}
// Offer a game's moments to the legacy reel. rec: how to play the game again ({ sport, match, who }: ui/channels/
// highlights.js builds its channel from it); story: storyOf(). → how many were kept
export function offerLegacy(sport, rec, moments, story = null, now = Date.now()) {
  const all = readAll(), had = all[sport] || [], key = rec.key;
  const fresh = moments.filter((m) => m.kind !== 'k' && m.kind !== 'celebrate').map((m) => {
    const tags = story?.kind === 'comeback' && m.id === story.decider ? [...m.tags, 'comeback'] : m.tags;
    return { id: `${key}:${m.id}`, sport, kind: m.kind, side: m.side, tags, score: legacyScore({ ...m, tags }), at: now, m: { kind: m.kind, sport, t0: m.t0, tk: m.tk, t1: m.t1, side: m.side, tags, w: m.w, photo: !!m.photo }, rec };
  }).filter((x) => x.score >= LEGACY_MIN && !had.some((y) => y.id === x.id));
  if (!fresh.length) return 0;
  const kept = keepBest([...had, ...fresh]); all[sport] = kept; writeAll(all);
  return fresh.filter((x) => kept.includes(x)).length;
}
export const legacyOf = (sport) => (readAll()[sport] || []).slice();
export const clearLegacy = () => writeAll({});
