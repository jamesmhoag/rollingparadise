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
import { K_AT } from '../content/gridteams.js';
import { wpaOf } from './gridepa.js';
import { archive } from '../archive.js';
import { vaultPut, vaultDel } from '../vault.js';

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
  if (m.rx && m.tk - (m.ta ?? m.tk) > NEAR) return [m.tk - 1.2, m.tk + 0.5]; // (KB-45 a kickball play slowed where it was decided, the turn, the catch or the slide, not at the kick)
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
  // (KB-45: a kickball play as the reference highlight packages cut it: on through how it ended and the reaction (m.rx,
  // the end of the bench's shot or the runner at the bag after it), at most REACT_MAX past the key moment)
  if (m.rx) return { live: [m.t0, Math.min(m.rx, m.tk + REACT_MAX)], slow: slowOf(m), speed: SLOW, zoom: ZOOM };
  return { live, slow: slowOf(m), speed: SLOW, zoom: ZOOM };
}
export const REACT_MAX = 6;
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

// Globall's players by place on the pitch, as substitutions change them: the squad index of whoever holds each place at
// each event (the event → [team 0's places, team 1's])
export function glLineups(m) {
  const cur = [0, 1].map(() => Array.from({ length: 11 }, (_, i) => i)), at = new Map();
  for (const e of m.ev || []) { for (const c of e.changes || []) for (const g of c.subs) cur[c.team][g.slot] = g.on; at.set(e, [cur[0].slice(), cur[1].slice()]); }
  return at;
}
function globall(bc) {
  const B = bc.beats, out = [], onPitch = (b) => b.scene === 'pitch' && !!b.e, LU = glLineups(bc.match), pl = (e, team, slot) => (slot == null || slot < 0 ? null : LU.get(e)?.[team]?.[slot] ?? slot);
  const lastShot = B.findLastIndex((b) => b.kind === 'shot');
  let lastPlay = B.findLastIndex((b) => b.scene === 'pitch' && b.e && b.e.act !== 'whistle');
  B.forEach((b, i) => {
    const e = b.e;
    if (b.kind === 'setup' && b.set === 'wall') { // a free kick at a wall: the wall lined up, the kick, where it went
      const j = B[i + 1]?.kind === 'restart' ? i + 2 : i + 1, nx = B[j], then = nx?.kind === 'shot' ? nx : B[j + 1]?.kind === 'shot' ? B[j + 1] : nx; if (!nx) return; // (past the taker's close-up: BC-31)
      out.push(mk('globall', 'freekick', { side: e.s0.team, pl: pl(e, e.s0.team, then.e?.who ?? e.s0.who), t0: Math.max(b.t, nx.t - 1.6), ta: nx.t, tk: nx.t + 0.2, t1: endOf(then) + 0.8, score: (then.e?.res === 'goal' ? then.e.score : b.score).slice(), w: then.e?.res === 'goal' ? 3 : then.e?.wall && then.e.res !== 'miss' ? 2.5 : 2, tags: then.e?.wallHit ? ['wall'] : [] }));
      return;
    }
    if (b.kind === 'card' && e) { // a booking: the foul, the card
      out.push(mk('globall', 'card', { side: e.team, pl: pl(e, e.team, e.by), t0: Math.max(playStart(B, i, onPitch, 2.5), b.t - 2.5), tk: b.t + Math.min(0.3, b.dur * 0.5), t1: endOf(B[i + 1]?.kind === 'booking' ? B[i + 1] : b), score: b.score.slice(), w: e.card === 'yellow' ? 2.5 : 4, tags: [e.card] })); // (through the card shown: BC-31)
      return;
    }
    if (!e || b.kind !== e.act && !(b.kind === 'shot' && e.act === 'shot') && !(b.kind === 'pen') && !(b.kind === 'spot')) return;
    if (b.kind === 'spot') { // a penalty in play, scored: a goal (its kick close up)
      if (e.res === 'goal' && B[i + 1]?.kind === 'spotRes') out.push(mk('globall', 'goal', { side: e.team, pl: pl(e, e.team, e.who), t0: b.t, ta: B[i + 1].t - 0.3, tk: B[i + 1].t + 0.2, t1: endOf(B[i + 1]) + (B[i + 2]?.kind === 'celebrate' ? Math.min(2.5, B[i + 2].dur) : 0), score: e.score.slice(), tags: ['penalty'] }));
      return;
    }
    if (b.kind === 'shot') {
      const t0 = playStart(B, i, onPitch, 7), tk = b.t + b.dur * 0.8, ta = b.t + Math.min(0.25, b.dur * 0.15), d = 100 - e.s0.x;
      if (e.res === 'goal') {
        let n = i + 1; while (n < B.length - 1 && ['goalreact', 'celebrate'].includes(B[n].kind)) n++; // (through the celebration, not its replay)
        const x = mk('globall', e.header ? 'header' : 'goal', { side: e.team, pl: pl(e, e.team, e.who), t0, ta, tk, t1: B[n].t, score: e.score.slice() });
        if (!inBox(d, e.s0.y)) { x.tags.push('outside'); x.w += 2; }
        out.push(x);
      } else if (e.res === 'miss' && (d <= 9 || e.open)) out.push(mk('globall', 'miss', { side: e.team, pl: pl(e, e.team, e.who), t0, ta, tk, t1: endOf(b) + 1.2, score: b.score.slice() }));
      else if (i === lastShot) out.push(mk('globall', 'last', { side: e.team, pl: pl(e, e.team, e.who), t0, ta, tk, t1: endOf(B[i + 1] || b), score: b.score.slice() }));
      return;
    }
    if (b.kind === 'corner') out.push(mk('globall', 'corner', { side: e.s0.team, pl: pl(e, e.s0.team, e.s0.who), t0: B[i - 2]?.kind === 'setup' ? B[i - 2].t + Math.max(0, B[i - 2].dur - 1.2) : b.t - 0.6, tk: b.t + b.dur * 0.5, t1: endOf(B[i + 1] || b) + 1.5, score: b.score.slice(), w: e.res === 'chance' ? 2 : 1.5 }));
    else if (b.kind === 'face' && (e.res === 'tackled' || e.res === 'poked' || e.res === 'intercept') || b.kind === 'pass' && e.res === 'intercept') {
      const late = (e.ph % 2 === 1 || e.ph === 3) && e.c1 > phaseLen(e.ph) - 120;
      out.push(mk('globall', 'steal', { side: 1 - (e.s0?.team ?? e.team), pl: e.s1 && e.s1.team !== e.s0?.team ? pl(e, e.s1.team, e.s1.who) : e.s0 && (e.by ?? e.s0.mk) >= 0 ? pl(e, 1 - e.s0.team, e.by ?? e.s0.mk) : null, t0: Math.max(B[i - 1]?.t ?? b.t, b.t - 2.5) /* (a ball poked or cut out: the man who did it) */, tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.6, score: b.score.slice(), tags: late ? ['late'] : [] }));
    } else if (b.kind === 'pen' && B[i + 1]?.kind === 'penRes') {
      const last = !B.slice(i + 2).some((x) => x.kind === 'pen');
      if (last) out.push(mk('globall', 'shootout', { side: bc.match.winner, t0: b.t, tk: B[i + 1].t + 0.3, t1: endOf(B[i + 1]), score: b.score.slice(), tags: ['shootout'] }));
    }
  });
  // the last play of the match (when its last shot was not a goal already counted), and the winners celebrating
  if (lastPlay >= 0 && !out.some((x) => x.kind === 'last' || x.kind === 'shootout') && lastPlay !== lastShot) {
    const b = B[lastPlay], sd = b.e.s0?.team ?? b.e.team ?? 0; out.push(mk('globall', 'last', { side: sd, pl: pl(b.e, sd, b.e.s0?.who ?? b.e.who), t0: playStart(B, lastPlay, onPitch, 6), tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.8, score: b.score.slice() }));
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
      if (e.end === 'k') { const c = B[i + 1]; out.push(mk('kickball', 'k', { side: 1 - e.kt, pl: e.rl, t0: b.t, tk: c.t + 0.2, t1: endOf(c), score: e.after.score.slice(), last: final })); }
      if (final) out.push(mk('kickball', 'last', { side: 1 - e.kt, pl: e.rl, t0: b.t, tk: B[i + 1].t + 0.2, t1: endOf(B[i + 1]), score: e.after.score.slice() }));
      continue;
    }
    const p = e.play; if (p.took && !p.err) hits[e.kt]++;
    // the play: from the roll, through its last shot of the play (field or close), key at the moment a close camera was there for
    let n = i + 1; while (n < B.length && B[n].e === e && ['play', 'settle'].includes(B[n].kind)) n++;
    const close = B.slice(i + 1, n).find((x) => x.scene === 'close' && x.at != null), wind = b.wind ?? 0;
    // (the reaction after it: the runner at the bag and the bench, the shots before its replay)
    let r = n; while (r < B.length && ((B[r].e === e && B[r].kind === 'settle') || B[r].scene === 'dugout')) r++;
    const rx = r > n ? endOf(B[r - 1]) : null;
    const tk = close ? close.t + ((close.at - close.pt[0]) / (close.pt[1] - close.pt[0])) * close.dur : (B[i + 1]?.t ?? endOf(b)) + 0.6;
    const ta = b.t + wind * (b.dur / (b.wind + b.travel || 1)), t0 = ta - 0.4, t1 = endOf(B[n - 1]), side = e.kt, score = e.after.score.slice();
    const walkoff = final && e.half === 1 && e.after.score[1] > e.after.score[0], lead = p.runs > 0 && Math.sign(e.after.score[e.kt] - e.after.score[1 - e.kt]) !== Math.sign(e.score[e.kt] - e.score[1 - e.kt]);
    const tags = []; if (walkoff) tags.push('walkoff', 'decider'); if (lead && !walkoff) tags.push('lead');
    if (p.res === 'dinger') { const x = mk('kickball', 'dinger', { side, pl: e.who, t0, ta, tk, t1, rx, score, runs: p.runs, tags }); if (p.runs >= 4) { x.tags.push('grandslam'); x.w += 3; } out.push(x); }
    else if (p.dp) out.push(mk('kickball', 'dp', { side: 1 - e.kt, pl: e.rl, t0, ta, tk, t1, rx, score, tags }));
    else if (p.runs > 0) out.push(mk('kickball', 'score', { side, pl: e.who, t0, ta, tk, t1, rx, score, runs: p.runs, tags, w: KINDS.kickball.score + (lead ? 1 : 0) }));
    if (final && !walkoff) out.push(mk('kickball', 'last', { side: 1 - e.kt, pl: e.rl, t0, ta, tk, t1, score }));
    else if (walkoff) { const x = out.at(-1); if (x?.tk !== tk) out.push(mk('kickball', 'last', { side, pl: e.who, t0, ta, tk, t1, score, tags })); else x.w = Math.max(x.w, 7); }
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
    const sq = (side, slot) => (slot == null || slot < 0 ? null : e.on?.[side]?.[slot] ?? slot), shooter = sq(e.off, e.who), stopper = sq(1 - e.off, e.by);
    if (b.kind === 'shot') {
      const made = e.res === 'make' || e.res === 'and1', tags = [];
      if (e.look && e.look !== 'open') tags.push(e.look === 'marked' ? 'traffic' : 'covered');
      if (e.buzzer) tags.push('buzzer');
      if (made && e.kind === 'dunk') out.push(mk('dribblehoops', 'dunk', { side: e.off, pl: shooter, t0, ta, tk, t1, score, tags, w: 3 + (e.look === 'marked' ? 2 : e.look === 'covered' ? 1 : 0) }));
      else if (made && e.pts === 3) out.push(mk('dribblehoops', 'three', { side: e.off, pl: shooter, t0, ta, tk, t1, score, tags, w: 2.5 + (e.look === 'marked' ? 2 : e.look === 'covered' ? 1 : 0) + (e.buzzer ? 2 : 0) }));
      else if (made && e.brk) out.push(mk('dribblehoops', 'break', { side: e.off, pl: shooter, t0, ta, tk, t1, score, tags }));
      else if (e.res === 'block') out.push(mk('dribblehoops', 'block', { side: 1 - e.off, pl: stopper, t0, ta, tk, t1, score, tags }));
      if (i === lastShot) out.push(mk('dribblehoops', 'last', { side: e.off, pl: shooter, t0, ta, tk, t1: t1 + 0.8, score, tags: tags.slice() }));
    } else if ((b.kind === 'face' && e.res === 'strip') || (b.kind === 'pass' && e.res === 'cut')) out.push(mk('dribblehoops', 'steal', { side: 1 - e.off, pl: stopper, t0: Math.max(t0, b.t - 3), tk: b.t + b.dur * 0.6, t1: endOf(b) + 0.8, score }));
  });
  // the game winner: the basket that put the winner ahead for good, in the last minute
  const w = m.winner; let go = null, prev = [0, 0];
  for (const i of shots) { const b = B[i], s = (B[i + 1]?.score || b.score); if (s[w] > s[1 - w] && prev[w] <= prev[1 - w] && b.e.off === w) go = { i, s: s.slice() }; prev = s; }
  if (go) { const b = B[go.i], e = b.e, late = e.q >= 4 && e.t >= periodSecs(e.q) - 60;
    if (late) { const at = out.find((x) => x.kind !== 'last' && Math.abs(x.tk - (b.t + b.dur * 0.75)) < 1e-6); const tags = ['decider', ...(at?.tags || [])];
      out.push(mk('dribblehoops', 'winner', { side: w, pl: e.on?.[e.off]?.[e.who] ?? e.who, t0: playStart(B, go.i, isPlay, 7), ta: b.t + b.dur * 0.4, tk: b.t + b.dur * 0.75, t1: endOf(b) + 2, score: go.s, tags })); if (at) at.w = 0; } }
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
    // (who made it: the ball carrier or catcher on offence, the one who picked it, sacked or knocked it loose on defence,
    // the kicker; places on the field turned into the squad by the lineup the play had: GR-20)
    const lu = b.lu || [], sq = (k, place) => (place == null || place < 0 ? null : lu[k]?.[place] ?? place);
    const carrier = sq(e.act === 'kick' ? e.rec : e.act === 'punt' ? d : e.off, e.car ?? e.runner), tackler = sq(d, e.tk), picker = sq(d, e.picked);
    const stripper = sq(d, (e.moves || []).find((x) => x.kind === 'fumble')?.by);
    if (e.td) out.push(mk('gridiron', 'td', { side: e.pick6 ? d : e.act === 'kick' ? e.rec : e.act === 'punt' ? d : e.off, pl: e.pick6 ? picker : carrier, size: e.yds >= 60 ? 2 : e.yds >= 40 ? 1 : 0, t0, ta, tk, t1, score, tags: e.pick6 ? ['pick6'] : [] }));
    else if (e.res === 'int') out.push(mk('gridiron', 'pick', { side: d, pl: picker, t0, ta, tk, t1, score }));
    else if (e.res === 'fum' && e.lost) out.push(mk('gridiron', 'fumble', { side: d, pl: stripper, t0, ta, tk, t1, score }));
    else if (e.res === 'sack') out.push(mk('gridiron', 'sack', { side: d, pl: tackler, t0, ta, tk, t1, score }));
    else if (e.act === 'fg' && e.kind === 'fg' && e.good && e.dist >= 45) out.push(mk('gridiron', 'fg', { side: e.off, pl: sq(e.off, K_AT), size: e.dist >= 55 ? 2 : e.dist >= 50 ? 1 : 0, t0, ta, tk, t1, score }));
    else if (e.downs) out.push(mk('gridiron', 'stop', { side: d, pl: tackler, t0, ta, tk, t1, score }));
    else if (e.act === 'snap' && e.yds >= 25) out.push(mk('gridiron', 'big', { side: e.off, pl: carrier, size: e.yds >= 60 ? 2 : e.yds >= 40 ? 1 : 0, t0, ta, tk, t1, score }));
    const s = b.e.score || score, w = m.winner;
    if (s[w] > s[1 - w] && prev[w] <= prev[1 - w]) go = { i, t0, ta, tk, t1, s: s.slice(), pl: e.pick6 ? picker : e.act === 'fg' ? sq(e.off, K_AT) : carrier };
    prev = s;
  });
  if (go) { const at = out.find((x) => Math.abs(x.tk - go.tk) < 1e-6); out.push(mk('gridiron', 'winner', { side: m.winner, pl: go.pl, t0: go.t0, ta: go.ta, tk: go.tk, t1: go.t1 + 1, score: go.s, tags: ['decider', ...(at?.tags || [])] })); if (at) at.w = 0; }
  return out.filter((x) => x.w > 0).sort((a, c) => a.tk - c.tk);
}

const BY = { packing, globall, kickball, dribblehoops, gridiron, fastcar, beast };
// A game's key moments, in the order they happened, each with what it did to the game (`swing`: 'lead' it put its side
// in front, 'tie' it drew them level, 'extend' it added to a lead; `late`: in the last tenth of the game) and its merit
// (meritOf). show: the sport's broadcast (sport/<sport>.js broadcast(), or a race's raceShow()).
export function momentsOf(sport, show) {
  const f = BY[sport]; if (!f) return [];
  const out = f(show).map((x) => ({ ...x, id: `${x.kind}@${Math.round(x.tk * 10)}` })).sort((a, c) => a.tk - c.tk);
  const B = show.beats || [], end = show.finale ?? show.total ?? out.at(-1)?.tk ?? 0;
  const before = (t) => { let sc = null; for (const b of B) { if (b.t > t) break; if (b.score) sc = b.score; } return sc; };
  for (const x of out) {
    if (!RACES.has(sport) && x.score && x.side != null && x.side >= 0) {
      const a = before(x.t0 ?? x.tk) || [0, 0], s0 = a[x.side] - a[1 - x.side], s1 = x.score[x.side] - x.score[1 - x.side];
      x.swing = s1 > s0 ? (s0 <= 0 && s1 > 0 ? 'lead' : s0 < 0 && s1 === 0 ? 'tie' : 'extend') : null;
    }
    x.late = end > 0 && x.tk >= end * 0.9;
    x.merit = meritOf(x);
  }
  return out;
}

// ---------- the merit of a play (what makes it a highlight) ----------
// A play's merit: its kind's weight (KINDS: what it does in the sport), what made it special (TAG_BONUS: a photo, a
// buzzer beater, a grand slam, a shot from distance, a three in coverage …), what it did to the game (SWING: a play that
// put its side in front counts most, one that drew level next, one that added to a lead a little), when (LATE_BONUS in
// the last tenth of the game), and its size (`size`: a long touchdown, a long field goal). A play is a highlight when its
// merit reaches its sport's bar (BAR): a goal, a home run, a dunk through traffic, a slam, a lead change at the front are;
// a throw-in, a tackle in midfield, a strikeout, a plain made two are not.
export const TAG_BONUS = { photo: 3, buzzer: 4, grandslam: 3, walkoff: 4, outside: 2, covered: 1, traffic: 2, nohitter: 4, late: 2, decider: 2, shootout: 2, comeback: 2, pick6: 2, red: 1.5, penalty: 0.5 };
export const SWING = { lead: 2, tie: 1.5, extend: 0.5 }, LATE_BONUS = 1.5;
export const BAR = { packing: 4, fastcar: 4, beast: 4, globall: 4, kickball: 4, dribblehoops: 4, gridiron: 4 };
export function meritOf(m) {
  let v = m.w + (m.tags || []).reduce((n, t) => n + (TAG_BONUS[t] || 0), 0) + (SWING[m.swing] || 0) + (m.size || 0);
  if (m.late && !(m.tags || []).includes('late')) v += LATE_BONUS;
  return Math.round(v * 10) / 10;
}
export const isHighlight = (m) => (m.merit ?? meritOf(m)) >= (BAR[m.sport] ?? 4);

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
  const m = show.match, tie = m.winner == null || m.winner < 0, w = tie ? 0 : m.winner, l = 1 - w, B = show.beats, S = STORY[sport]; // (GR-19a a tie: told from the first side's, kind 'tie')
  let down = 0, ahead = false, changes = 0, lead = 0;
  for (const b of B) { if (!b.score) continue; const d = b.score[w] - b.score[l]; down = Math.max(down, -d); if (d > 0) ahead = true; const s = Math.sign(d); if (s && lead && s !== lead) changes++; if (s) lead = s; }
  const score = m.score.slice(), margin = score[w] - score[l];
  const kind = tie ? 'tie' : down >= S.come ? 'comeback' : margin >= S.rout && down < S.come / 2 ? 'dominant' : 'battle';
  const decider = moments.find((x) => x.tags.includes('decider')) || moments.filter((x) => DECIDERS.has(x.kind)).at(-1) || null;
  return { sport, kind, winner: tie ? null : w, loser: tie ? null : l, tie, score, margin, down, changes, ahead, end: m.end ?? null, pens: m.pens ?? null, decider: decider?.id ?? null };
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
// A game's top plays, by the players who made them: every play whose merit reaches its sport's bar (BAR), the best
// MATCH_MAX of them at most (a game with fewer than MATCH_MIN reaching it gets its best MATCH_MIN all the same: a quiet
// game still has a reel), a mix of kinds (KIND_MAX), the decider always; shown in the order they happened, each at speed in the match's own
// cameras; the MATCH_SLOW best scoring plays among them again, slowed. Plays that run into each other are one stretch.
// The celebration closes it. Inside `budget` seconds: past it, the least merit goes first.
// (KB-45 a sport whose every play in the reel is shown again slowed, as the reference packages do, budget allowing)
export const EVERY_SLOW = new Set(['kickball']), slowCap = (sport) => (EVERY_SLOW.has(sport) ? MATCH_MAX : MATCH_SLOW);
export const MATCH_SECS = 150, MATCH_GAP = 0.8, MATCH_SLOW = 4, MATCH_MAX = 10, MATCH_MIN = 3, KIND_MAX = 3, KIND_MAX_BIG = 6;
export const SCORING = { packing: ['slam', 'pin', 'sub', 'reversal'], fastcar: ['lead', 'flag', 'crash'], beast: ['lead', 'wire'], globall: ['goal', 'header', 'shootout'], kickball: ['dinger'], dribblehoops: ['dunk', 'three', 'winner'] , gridiron: ['td', 'fg', 'winner', 'pick'] };
export const isScoring = (m) => SCORING[m.sport]?.includes(m.kind) || m.tags.includes('decider') || m.tags.includes('walkoff') || m.tags.includes('grandslam') || (m.kind === 'score' && (m.runs >= 2 || m.tags.includes('lead')));
// the plays a game's reel is made of: its top plays by merit, the decider among them → moments, in the order they happened
export function topPlays(sport, moments, max = MATCH_MAX) {
  const meritOfM = (m) => m.merit ?? meritOf(m), pool = moments.filter((m) => m.kind !== 'celebrate' && m.kind !== 'k').sort((a, c) => meritOfM(c) - meritOfM(a) || a.tk - c.tk);
  // (a mix of what the game had: no more than KIND_MAX of a lesser kind, KIND_MAX_BIG of a scoring one; past that the
  // next best play of another kind takes the place)
  const per = new Map(), cap = (m) => (KINDS[sport][m.kind] >= 5 ? KIND_MAX_BIG : KIND_MAX);
  let pick = pool.filter((m) => meritOfM(m) >= (BAR[sport] ?? 4)).filter((m) => { const n = per.get(m.kind) || 0; if (n >= cap(m)) return false; per.set(m.kind, n + 1); return true; }).slice(0, max);
  if (pick.length < MATCH_MIN) pick = pool.slice(0, Math.min(MATCH_MIN, pool.length));
  const dec = moments.find((m) => m.tags.includes('decider') && m.kind !== 'celebrate');
  if (dec && !pick.includes(dec)) { if (pick.length >= max) pick.pop(); pick.push(dec); }
  return pick.sort((a, c) => a.tk - c.tk);
}
export function matchReelOf(sport, show, moments = momentsOf(sport, show), budget = MATCH_SECS) {
  const meritOfM = (m) => m.merit ?? meritOf(m);
  let keep = topPlays(sport, moments);
  const cel = moments.find((m) => m.kind === 'celebrate');
  const build = () => {
    const clips = [];
    for (const m of [...keep, ...(cel ? [cel] : [])].sort((a, c) => a.tk - c.tk)) {
      const live = replayOf(m).live, prev = clips.at(-1);
      if (prev && live[0] <= prev.live[1] + MATCH_GAP && m.kind !== 'celebrate') { prev.live[1] = Math.max(prev.live[1], live[1]); prev.ms.push(m); }
      else clips.push({ live: live.slice(), ms: [m] });
    }
    for (const c of clips) { c.m = c.ms.slice().sort((a, b) => meritOfM(b) - meritOfM(a))[0]; c.slow = null; }
    const slows = clips.filter((c) => c.m.kind !== 'celebrate' && (EVERY_SLOW.has(sport) || isScoring(c.m) || meritOfM(c.m) >= (BAR[sport] ?? 4) + 3) && replayOf(c.m).slow).sort((a, b) => meritOfM(b.m) - meritOfM(a.m)).slice(0, slowCap(sport));
    for (const c of slows) { const r = replayOf(c.m); c.slow = { slow: r.slow, speed: r.speed, zoom: r.zoom }; }
    return clips;
  };
  const secs = (cs) => cs.reduce((n, c) => n + c.live[1] - c.live[0] + (c.slow ? (c.slow.slow[1] - c.slow.slow[0]) / c.slow.speed : 0), 0);
  let clips = build();
  while (secs(clips) > budget && keep.length > 1) {
    const drop = keep.filter((m) => !m.tags.includes('decider')).sort((a, c) => meritOfM(a) - meritOfM(c))[0]; if (!drop) break;
    keep = keep.filter((m) => m !== drop); clips = build();
  }
  return { clips, secs: secs(clips), story: storyOf(sport, show, moments) };
}

// WN-8 a Grid Iron game's full-game highlights: the game told through the plays that moved who would win the most (the
// win probability, gridepa.js wpaOf, from the league's own games), in the order they came. Each play whose swing reaches
// CUT_BAR is in, the biggest CUT_MAX of them, the game winner always; past CUT_SECS the smallest swings go first. The
// CUT_SLOW biggest are shown again slowed. A play that is a highlight already (a touchdown, a pick …) is that moment;
// any other is named by what it was (a run, a catch, a field goal, a punt, a return). Made from the whole game (its
// plays: the cut that keeps a game has none). → the plays, each a moment with its swing (wp: 0 … 1) and the side it
// favoured, in game order; [] without the plays
export const CUT_BAR = 0.05, CUT_MAX = 18, CUT_SECS = 300, CUT_SLOW = 3;
export function gridCutOf(show, moments = momentsOf('gridiron', show)) {
  const B = show?.beats, m = show?.match; if (!B?.length || !m?.ev) return [];
  const W = wpaOf(m), isPlay = (b) => !!b.e && (b.kind === b.e.act || b.kind === 'line'), out = [];
  B.forEach((b, i) => {
    const e = b.e; if (!e || b.kind !== e.act || b.rp) return; const w = W.get(e); if (!w) return;
    const d = w.w1 - w.w0, wp = Math.abs(d); if (wp < CUT_BAR) return;
    const t0 = playStart(B, i, isPlay, 4), ta = b.t + b.dur * 0.3, tk = b.t + b.dur * 0.85, t1 = endOf(b) + 1;
    const at = moments.filter((x) => Math.abs(x.tk - tk) < 1e-6), had = at.find((x) => x.kind === 'winner') || at[0];
    if (had) { out.push({ ...had, wp, wpSide: d > 0 ? 0 : 1 }); return; }
    const lu = b.lu || [], sq = (k, place) => (place == null || place < 0 ? null : lu[k]?.[place] ?? place), dS = 1 - e.off;
    const kind = e.act === 'kick' ? 'ret' : e.act === 'punt' ? 'punt' : e.act === 'fg' ? 'kick' : e.res === 'kneel' ? 'kneel' : e.o === 'spike' ? 'spike' : e.kind === 'pass' && e.res === 'inc' ? 'inc' : e.kind === 'pass' && e.res !== 'inc' && (e.car ?? e.runner) != null ? 'catch' : e.kind === 'run' || e.kind === 'scramble' ? 'run' : 'play';
    const side = e.act === 'kick' ? e.rec ?? dS : e.act === 'punt' ? e.off : d > 0 ? 0 : 1;
    const pl = e.act === 'kick' ? sq(e.rec ?? dS, e.car ?? e.runner) : e.act === 'fg' ? sq(e.off, K_AT) : kind === 'run' || kind === 'catch' ? sq(e.off, e.car ?? e.runner) : null;
    out.push({ sport: 'gridiron', kind, w: 0, tags: [], side, pl, t0, ta, tk, t1, score: (B[i + 1]?.score || b.score || [0, 0]).slice(), id: `${kind}@${Math.round(tk * 10)}`, wp, wpSide: d > 0 ? 0 : 1 });
  });
  let pick = out.slice().sort((a, c) => c.wp - a.wp).slice(0, CUT_MAX);
  const dec = moments.find((x) => x.kind === 'winner'); if (dec && !pick.some((x) => Math.abs(x.tk - dec.tk) < 1e-6)) pick.push({ ...dec, wp: 0, wpSide: dec.side });
  const len = (xs) => xs.reduce((n, x) => { const r = replayOf(x); return n + r.live[1] - r.live[0]; }, 0);
  while (len(pick) > CUT_SECS && pick.length > 1) { const drop = pick.filter((x) => x.kind !== 'winner').sort((a, c) => a.wp - c.wp)[0]; if (!drop) break; pick = pick.filter((x) => x !== drop); }
  return pick.sort((a, c) => a.tk - c.tk);
}
// those plays as a reel (as matchReelOf's): each at speed, those near each other run together, the CUT_SLOW biggest
// slowed after → { clips, secs }
export function cutReelOf(picks) {
  const clips = [];
  for (const m of picks) { const live = replayOf(m).live, prev = clips.at(-1);
    if (prev && live[0] <= prev.live[1] + MATCH_GAP) { prev.live[1] = Math.max(prev.live[1], live[1]); prev.ms.push(m); } else clips.push({ live: live.slice(), ms: [m] }); }
  for (const c of clips) { c.m = c.ms.slice().sort((a, b) => b.wp - a.wp)[0]; c.slow = null; }
  for (const c of clips.filter((c) => replayOf(c.m).slow).sort((a, b) => b.m.wp - a.m.wp).slice(0, CUT_SLOW)) { const r = replayOf(c.m); c.slow = { slow: r.slow, speed: r.speed, zoom: r.zoom }; }
  return { clips, secs: clips.reduce((n, c) => n + c.live[1] - c.live[0] + (c.slow ? (c.slow.slow[1] - c.slow.slow[0]) / c.slow.speed : 0), 0) };
}

// ---------- the library: the legacy reel, every team's top plays, every player's (HL-6) ----------
// Every play good enough to be a highlight (its merit at its sport's bar, BAR) is offered to the library, kept in this
// browser across runs:
//  - the **classics**, by sport: the best LEGACY_BEST plays ever aired and the newest LEGACY_NEW past those, so the reel
//    is the best and keeps up with newer, better plays (LEGACY_MAX a sport at most);
//  - each **team's top plays** (TEAM_TOP: its best 50) and each **player's** (PLAYER_TOP: their best 10), by merit,
//    so a show can pick from a side's or a star's best;
//  - plays no list keeps any more are let go. Footage with no merit of its own (kept before merit was scored: the first
//    version of the library) is re-scored from what was kept with it, and let go when it no longer reaches the bar.
// With each play is kept what it takes to play its game again (its seed and sides), not the pictures, and how many
// times it has aired: picks go round the best (pickPlays), the less aired first, so the reel cycles.
export const LEGACY_BEST = 6, LEGACY_NEW = 3, LEGACY_MAX = LEGACY_BEST + LEGACY_NEW, TEAM_TOP = 50, PLAYER_TOP = 10;
export const GAMES_MAX = 240, LEGACY_MIN = 4, LEGACY_KEY = 'rp.library.v2', OLD_KEY = 'rp.legacy.v1';
export const legacyScore = (m) => m.merit ?? meritOf(m);
const memory = new Map();
const store = archive; // (history: IndexedDB in a page, js/archive.js)
const empty = () => ({ plays: {}, classics: {}, teams: {}, players: {}, games: {}, real: 1 });
// (every game's plays are offered now (SIM-B), so a game's rec is kept once, under its key, and its plays name it (g)
// rather than each carrying a copy; read back, a play has its rec again)
const recOfPlay = (lib, e) => (!e || e.rec || !e.g ? e : { ...e, rec: lib.games?.[e.g] || null });
// (the library as last read: parsed once while what is stored is the same, not on every look)
let cache = { raw: null, lib: null };
function readLib() {
  const s = store(); let lib = null;
  if (!s) lib = memory.get(LEGACY_KEY) || null; else { const raw = s.getItem(LEGACY_KEY) || 'null'; if (raw === cache.raw && cache.lib) lib = cache.lib; else try { lib = JSON.parse(raw); cache = { raw, lib }; } catch { lib = null; } }
  if (lib && !lib.games) lib.games = {};
  if (!lib || !lib.plays) { lib = empty(); migrate(lib, s); }
  if (!lib.real) { lib.real = 1; if (dropMadeUp(lib)) writeLib(lib); } // (once: the plays of games made up for a show let go)
  return lib;
}
// Every play in the library is from a game played on the calendar (SIM-A): the plays a show once kept from the
// matches it made up for itself (their keys 'sport:league:seed') are let go, from every list.
function dropMadeUp(lib) {
  const bad = new Set(Object.keys(lib.plays).filter((id) => /^[a-z]+:league:/.test(lib.plays[id]?.rec?.key || lib.plays[id]?.g || id))); if (!bad.size) return false;
  const keep = (ids) => ids.filter((id) => !bad.has(id));
  for (const o of [lib.classics, lib.teams, lib.players]) for (const k of Object.keys(o)) o[k] = keep(o[k]);
  prune(lib); return true;
}
// (a write that fails is not kept in memory instead: nothing reads it there while there is a store, so it was a copy of
// the library held for nothing. The library stands as last written, and the console says so.)
function writeLib(lib) { const s = store(); if (!s) { memory.set(LEGACY_KEY, lib); return; } try { const raw = JSON.stringify(lib); s.setItem(LEGACY_KEY, raw); cache = { raw: s.getItem(LEGACY_KEY), lib }; } catch (e) { console.warn('highlights: the library could not be saved (storage full?)', e); } }
// the first library's reel: re-scored from the moment kept with each, the ones that still reach the bar taken in
function migrate(lib, s) {
  let old = null; try { old = s ? JSON.parse(s.getItem(OLD_KEY) || 'null') : memory.get(OLD_KEY) || null; } catch { old = null; }
  if (!old) return;
  for (const [sport, list] of Object.entries(old)) for (const e of list || []) { const m = { ...e.m, sport, tags: e.m?.tags || e.tags || [] }; if (m.w == null) continue; addPlay(lib, { ...e, sport, kind: m.kind, tags: m.tags, m, merit: meritOf(m), score: meritOf(m), aired: 0, team: null, player: null }); }
  for (const sport of Object.keys(lib.classics)) trimClassics(lib, sport);
  prune(lib);
  try { if (s) s.removeItem(OLD_KEY); else memory.delete(OLD_KEY); } catch { /* (gone either way) */ }
}
// keep the best and the newest of a list of plays: → the kept, best first
export function keepBest(list, best = LEGACY_BEST, fresh = LEGACY_NEW) {
  const byScore = list.slice().sort((a, c) => c.merit - a.merit || c.at - a.at), top = byScore.slice(0, best);
  const rest = byScore.slice(best).sort((a, c) => c.at - a.at).slice(0, fresh);
  return [...top, ...rest];
}
const topOf = (ids, lib, n) => ids.map((id) => lib.plays[id]).filter(Boolean).sort((a, c) => c.merit - a.merit || c.at - a.at).slice(0, n).map((e) => e.id);
function addPlay(lib, e) {
  if (e.merit < LEGACY_MIN || lib.plays[e.id]) return false;
  if (e.rec?.key) { (lib.games ||= {})[e.rec.key] ??= e.rec; const { rec, ...rest } = e; void rec; e = { ...rest, g: e.rec.key }; }
  lib.plays[e.id] = e; (lib.classics[e.sport] ||= []).push(e.id);
  if (e.team) { const k = `${e.sport}:${e.team}`; lib.teams[k] = topOf([...(lib.teams[k] || []), e.id], lib, TEAM_TOP); }
  if (e.player) { const k = `${e.sport}:${e.team || ''}:${e.player}`; lib.players[k] = topOf([...(lib.players[k] || []), e.id], lib, PLAYER_TOP); }
  return true;
}
// a sport's classics down to its best and newest
const trimClassics = (lib, sport) => { lib.classics[sport] = keepBest(lib.classics[sport].map((id) => lib.plays[id]).filter(Boolean)).map((e) => e.id); };
// let go of every play no list keeps any more
function prune(lib) {
  const before = new Set(Object.keys(lib.plays));
  pruneTo(lib);
  const gone = [...before].filter((id) => !lib.plays[id]); if (gone.length) vaultDel(gone.map((id) => `clip:${id}`)); // (a play let go: its footage too)
}
function pruneTo(lib) {
  const used = new Set([...Object.values(lib.classics), ...Object.values(lib.teams), ...Object.values(lib.players)].flat());
  for (const id of Object.keys(lib.plays)) if (!used.has(id)) delete lib.plays[id];
  // (SIM-J the library has room for GAMES_MAX games: every sport's classics' games first, then the games with the best
  // plays; the plays of the rest let go from the teams' and the players' lists, so it never grows past that)
  const best = new Map(); for (const e of Object.values(lib.plays)) if (e.g) best.set(e.g, Math.max(best.get(e.g) ?? 0, e.merit || 0));
  if (best.size > GAMES_MAX) { const keepG = new Set(Object.values(lib.classics).flat().map((id) => lib.plays[id]?.g).filter(Boolean));
    for (const [g] of [...best].sort((x, y) => y[1] - x[1])) { if (keepG.size >= GAMES_MAX) break; keepG.add(g); }
    const ok = (id) => { const e = lib.plays[id]; return !e?.g || keepG.has(e.g); };
    for (const o of [lib.teams, lib.players]) for (const k of Object.keys(o)) { o[k] = o[k].filter(ok); if (!o[k].length) delete o[k]; }
    const used2 = new Set([...Object.values(lib.classics), ...Object.values(lib.teams), ...Object.values(lib.players)].flat());
    for (const id of Object.keys(lib.plays)) if (!used2.has(id)) delete lib.plays[id]; }
  const named = new Set(Object.values(lib.plays).map((e) => e.g).filter(Boolean)); for (const k of Object.keys(lib.games || {})) if (!named.has(k)) delete lib.games[k];
}
// Offer a game's plays to the library. rec: how to play the game again ({ sport, key, match, who }); story: storyOf();
// whoOf(m) → { player, team } (the names the play goes under: ui/channels/highlights.js playerOfPlay). → how many of
// its plays the classics kept
// footage(m): the play's footage, cut from the game's broadcast as it is played (kept in the vault under clip:<id>, so
// the play airs from it and its game is never played again: SIM-J); without it the play airs only while its game is
// held (today's)
export function offerLegacy(sport, rec, moments, story = null, now = Date.now(), whoOf = null, footage = null) {
  const lib = readLib(), key = rec.key, fresh = [];
  for (const m of moments) {
    if (m.kind === 'k' || m.kind === 'celebrate') continue;
    const tags = story?.kind === 'comeback' && m.id === story.decider ? [...m.tags, 'comeback'] : m.tags, merit = meritOf({ ...m, tags });
    const who = whoOf ? whoOf(m) : {};
    const e = { id: `${key}:${m.id}`, sport, kind: m.kind, side: m.side, tags, merit, score: merit, at: now, aired: 0, team: who.team || null, player: who.player || null,
      m: { kind: m.kind, sport, t0: m.t0, ta: m.ta, tk: m.tk, t1: m.t1, side: m.side, pl: m.pl ?? null, tags, w: m.w, swing: m.swing ?? null, late: !!m.late, size: m.size || 0, merit, photo: !!m.photo, other: m.other, cars: m.cars }, rec };
    if (addPlay(lib, e)) fresh.push(e.id);
  }
  if (!fresh.length) return 0;
  trimClassics(lib, sport);
  prune(lib); writeLib(lib);
  if (footage) for (const id of fresh) { const e = lib.plays[id]; if (!e) continue; try { const f = footage(e.m, id); if (f) vaultPut(`clip:${id}`, f); } catch (err) { console.warn('a play\'s footage was not cut', id, err); } }
  return fresh.filter((id) => lib.classics[sport].includes(id)).length;
}
// a sport's classics, best first (each { id, sport, kind, merit, score, at, aired, team, player, m, rec })
export const legacyOf = (sport) => { const lib = readLib(); return (lib.classics[sport] || []).map((id) => recOfPlay(lib, lib.plays[id])).filter(Boolean).sort((a, c) => c.merit - a.merit || c.at - a.at); };
export const teamTop = (sport, team) => { const lib = readLib(); return (lib.teams[`${sport}:${team}`] || []).map((id) => recOfPlay(lib, lib.plays[id])).filter(Boolean); };
export const playerTop = (sport, team, player) => { const lib = readLib(); return (lib.players[`${sport}:${team || ''}:${player}`] || []).map((id) => recOfPlay(lib, lib.plays[id])).filter(Boolean); };
export const clearLegacy = () => writeLib(empty());
// a game's plays the library keeps (key: the game's), best first
export const gamePlays = (key) => { const lib = readLib(); return Object.values(lib.plays).filter((e) => (e.g ?? e.rec?.key) === key).map((e) => recOfPlay(lib, e)).sort((a, c) => c.merit - a.merit); };
// Pick n plays to air: from a sport's classics (sport null: every sport's), or a team's or a player's best (from:
// { teams: [names], players: [[team, name]] }). Round the best: the less aired first, then by merit, a game's plays
// no more than `games` games (so one great game does not fill it); mode 'random' weights by merit instead (seed: the
// draw). Each pick counts as aired. → plays
export function pickPlays(sport = null, n = 4, o = {}) {
  const lib = readLib(), games = o.games ?? 3, sports = sport ? [sport] : SPORTS;
  let ids = sports.flatMap((sp) => lib.classics[sp] || []);
  if (o.teams) ids = sports.flatMap((sp) => o.teams.flatMap((tm) => lib.teams[`${sp}:${tm}`] || []));
  if (o.players) ids = sports.flatMap((sp) => o.players.flatMap(([tm, pl]) => lib.players[`${sp}:${tm || ''}:${pl}`] || []));
  const pool = [...new Set(ids)].map((id) => lib.plays[id]).filter(Boolean);
  let order;
  if (o.mode === 'random') { let x = (o.seed >>> 0) || 1; const r = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); order = pool.map((e) => [e, -Math.log(r() || 1e-9) / Math.max(0.1, e.merit) ** 2]).sort((a, c) => a[1] - c[1]).map((y) => y[0]); }
  else order = pool.slice().sort((a, c) => (a.aired || 0) - (c.aired || 0) || c.merit - a.merit || c.at - a.at);
  const keys = new Set(), out = [];
  for (const e of order) { const gk = e.g ?? e.rec?.key; if (out.length >= n) break; if (!keys.has(gk) && keys.size >= games) continue; keys.add(gk); out.push(e); }
  if (o.mark !== false && out.length) { for (const e of out) { e.aired = (e.aired || 0) + 1; e.last = Date.now(); } writeLib(lib); }
  return out.map((e) => recOfPlay(lib, e));
}
