// Prize Packing and the Sports Book's TV (docs/SPORTS-TV.md): the rules, the broadcast's order and timing, the
// palette, and the bets the TV settles. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as K from '../js/sport/packing.js';
import * as R from '../js/run.js';
import { PALETTE } from '../js/ui/pix.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.packing, keep = { ...T };
const withRules = (o, f) => { Object.assign(T, o); try { return f(); } finally { Object.assign(T, keep); } };

// PP-1: four moves a side at each depth, every one named, defense i stops offense i
ok(K.MOVES.length === 3 && K.MOVES.every((d) => d.length === 4), 'PP-1 four moves at each of three depths');
for (const d of K.MOVES) for (const id of d) { ok(!t(`packing.move.${id}`).startsWith('packing.'), `PP-1 offense ${id} has a name`); ok(!t(`packing.guard.${id}`).startsWith('packing.'), `PP-1 defense ${id} has a name`); }

// PP-2: always read → every shoot is blocked, attackers alternate, nobody scores
withRules({ read0: 1, read1: 1, read2: 1, edge: 0 }, () => {
  const m = K.simulate(11);
  ok(m.ex.every((e) => e.res === 'block'), 'PP-2 a read shoot is blocked');
  ok(m.ex.every((e, i) => i === 0 || e.att !== m.ex[i - 1].att), 'PP-2 after a block the other packer attacks');
  ok(m.ex.length === T.rounds * T.shoots && m.end === 'decision', 'PP-6 3 rounds of 20 shoots with no pin');
  ok(m.tie === 'ref' && (m.winner === 0 || m.winner === 1), 'PP-6 a 0-0 is the referee\'s call');
});
// PP-3, PP-5: never read → takedown into the picked grip, the attacker stays on, then a hold, then the pin
withRules({ read0: 0, read1: 0, read2: 0, edge: 0 }, () => {
  for (let seed = 1; seed < 40; seed++) {
    const m = K.simulate(seed), [a, b, c] = m.ex;
    ok(m.ex.length === 3 && a.res === 'takedown' && b.res === 'hold' && c.res === 'pin', 'PP-5 three misses pin');
    ok(b.depth === 1 && b.line === a.move && c.depth === 2 && c.line === b.move, 'PP-3 the takedown goes into the grip picked, the hold into the hold picked');
    ok(a.att === b.att && b.att === c.att && m.winner === a.att && m.end === 'pin', 'PP-3 the attacker keeps control and wins by the pin');
  }
});
// PP-4: missed at neutral, read from the grip → an escape, points to the attacker, the escaper attacks next
withRules({ read0: 0, read1: 1, read2: 1, edge: 0, techLead: 0 }, () => {
  const m = K.simulate(5), [a, b, c] = m.ex;
  ok(a.res === 'takedown' && b.res === 'escape' && b.pts === T.ptsHold, 'PP-4 an escape from a grip scores the grip\'s points for the attacker');
  ok(c.att === 1 - b.att && c.depth === 0, 'PP-4 the escaper attacks next, from neutral');
  ok(m.score[0] + m.score[1] === m.ex.filter((e) => e.res === 'escape' || e.res === 'bell').reduce((s, e) => s + e.pts, 0), 'PP-4 the score is the sum of escapes');
});
withRules({ read0: 0, read1: 0, read2: 1, edge: 0, techLead: 0 }, () => {
  const m = K.simulate(9); ok(m.ex[2].res === 'escape' && m.ex[2].pts === T.ptsDanger, 'PP-4 an escape from a hold scores the danger points');
});
// holds follow the grip when the tuner says so
withRules({ read0: 0, read1: 0, read2: 0, gripHolds: true }, () => {
  for (let seed = 1; seed < 20; seed++) { const [a, b, c] = K.simulate(seed).ex; ok(b.move === a.move && c.move === a.move, 'Holds follow the grip: one line from grip to finish'); }
});
// PP-7: a lead of the margin ends it
withRules({ read0: 0, read1: 0.5, read2: 1, techLead: 6, edge: 0 }, () => {
  let seen = 0; for (let seed = 1; seed < 60; seed++) { const m = K.simulate(seed); if (m.end === 'tech') { seen++; ok(Math.abs(m.score[0] - m.score[1]) >= 6 && m.score[m.winner] > m.score[1 - m.winner], 'PP-7 technical superiority goes to the leader'); } }
  ok(seen > 0, 'PP-7 a big enough lead ends a match');
});
// PP-6: with no pin the higher score wins
for (let seed = 1; seed < 400; seed++) { const m = K.simulate(seed); if (m.end === 'decision' && m.score[0] !== m.score[1]) ok(m.score[m.winner] > m.score[1 - m.winner], 'PP-6 the higher score wins'); ok(m.ex.length <= T.rounds * (T.shoots + 1), 'PP-6 never more than the rounds\' shoots'); }
// PP-8: the same seed, the same match
ok(JSON.stringify(K.simulate(1234, [0.3, -0.3])) === JSON.stringify(K.simulate(1234, [0.3, -0.3])), 'PP-8 a seed always plays the same match');
// PP-9: the scripted winner holds to the odds
{ let fav = 0; const N = 1500; for (let i = 0; i < N; i++) { const m = K.script(i * 977 + 5, [{ p: 0.7 }, { p: 0.3 }]); fav += m.winner === 0; ok(K.simulate(m.seed, m.s).winner === m.winner, 'PP-9 the scripted match ends with the drawn winner'); }
  ok(Math.abs(fav / N - 0.7) < 0.05, `PP-9 the favourite at 70% wins about 70% (${(fav / N * 100).toFixed(1)}%)`); }
// a sensible spread of endings on the shipped numbers (not every match a pin, not none)
{ const end = { pin: 0, tech: 0, decision: 0 }; for (let i = 0; i < 600; i++) end[K.simulate(i * 31 + 7).end]++;
  ok(end.pin > 60 && end.pin < 480 && end.decision > 60, `endings spread: ${JSON.stringify(end)}`); }

// ---------- the broadcast ----------
const m = K.script(4242, [{ p: 0.55 }, { p: 0.45 }]), bc = K.broadcast(m), B = bc.beats;
// BC-3, BC-4: before the match (2:00, both by their chairs, "starts shortly"), a commercial, then out, a handshake and on
ok(B[0].kind === 'pre' && B[0].clock[0] === T.roundClock && B[0].pose === 'corner' && B[0].call.key === 'tv.call.shortly', 'BC-3 the match opens on 2:00 by the chairs, starting shortly');
ok(B[1].kind === 'ad' && B[2].kind === 'walk' && B[3].kind === 'shake' && B[4].kind === 'ready', 'BC-4 then a commercial, the walk out, the handshake');
ok(B.at(-1).kind === 'result' && B.at(-1).score.join() === m.score.join(), 'BC-11 it ends on the result and the final score');
// beats run end to end, every one with a pose the screen draws
ok(B.every((b, i) => i === 0 || Math.abs(b.t - (B[i - 1].t + B[i - 1].dur)) < 1e-9) && Math.abs(bc.total - (B.at(-1).t + B.at(-1).dur)) < 1e-9, 'beats run end to end');
// BC-6: the wriggle before a shoot varies, some quick, some long, never one fixed time
{ const holds = []; for (let s = 1; s < 30; s++) holds.push(...K.broadcast(K.simulate(s * 13)).beats.filter((b) => b.kind === 'idle').map((b) => b.dur));
  const lo = Math.min(...holds), hi = Math.max(...holds), distinct = new Set(holds.map((x) => x.toFixed(3))).size;
  ok(lo < T.holdMin && hi > T.holdMin * 2 && distinct > holds.length * 0.8 && hi <= T.holdMax + 1e-9, `BC-6 the wriggle varies (${lo.toFixed(2)}–${hi.toFixed(2)}s, ${distinct} lengths)`); }
// BC-10: every shoot that lands or is escaped is called by name; the clock runs down a shoot at a time within a round
{ const calls = B.filter((b) => b.kind === 'move').map((b) => b.call?.key);
  ok(calls.every((k) => ['tv.call.executes', 'tv.call.escapes', 'tv.call.blocks'].includes(k)), 'BC-10 every shoot is called');
  for (const b of B.filter((x) => x.kind === 'move' && x.ex)) { const want = K.MOVES[b.ex.depth][b.ex.move]; if (b.call.key !== 'tv.call.blocks') ok(K.moveId(b.call.move) === want, 'BC-10 the call names the move'); }
  const round1 = B.filter((b) => b.r === 0 && b.kind === 'move'); ok(round1.every((b, i) => i === 0 || b.clock[1] <= round1[i - 1].clock[1]), 'BC-10 the clock only runs down');
  ok(Math.abs(round1[0].clock[1] - (T.roundClock - K.shootSecs())) < 1e-9, 'BC-10 a shoot takes a shoot\'s seconds off the clock'); }
// frame(): reads the right beat at any moment, and holds the last
{ const mid = B[10], f = K.frame(bc, mid.t + mid.dur / 2); ok(f.b === mid && Math.abs(f.k - 0.5) < 1e-9, 'frame finds the beat'); ok(K.frame(bc, bc.total + 99).over && K.frame(bc, bc.total + 99).b === B.at(-1), 'frame holds the end'); }
// pace scales the whole broadcast
withRules({ pace: 2 }, () => ok(Math.abs(K.broadcast(m).total * 2 - bc.total) < 1e-6, 'pace plays it faster'));
// every call fills in
for (const b of B) if (b.call) ok(!t(b.call.key, { name: 'X', move: 'Y', guard: 'Z', n: 1 }).startsWith('tv.'), `call text ${b.call.key}`);

// TV-6: four colours, the white short of white and the black short of black
ok(Object.keys(PALETTE).length === 4, 'TV-6 four colours');
{ const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); const w = lum(PALETTE.white), k = lum(PALETTE.black);
  ok(Math.max(...w) < 255 && Math.min(...w) > 180 && Math.max(...k) > 0 && Math.max(...k) < 40, 'TV-6 white and black stop short'); }

// TV-10: a bet on Prize Packing plays its match; watched to the end it settles once, and the table does not settle it again
{
  const run = R.newRun('hustler', 'standard', 77); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 100000;
  const ev = run.fs.book.events.find((e) => e.sport === 'packing') || Object.assign(run.fs.book.events[0], { sport: 'packing' });
  ok(R.tvGame('packing') && !R.tvGame('gridiron'), 'TV-8 only Prize Packing has a game on the TV so far');
  ok(R.placeBet(run, ev.key, 0, run.fs.book.min) && ev.match && ev.match.on > 0, 'TV-3 a bet turns the match on');
  ok(K.simulate(ev.match.seed, ev.match.s).winner === ev.match.winner, 'PP-8 the stored match replays from its seed');
  const before = run.purse, ticket = R.settleWatched(run, ev.key);
  ok(ticket && ev.done && ev.winner === ev.match.winner, 'TV-10 watching to the end settles the ticket with the TV\'s winner');
  ok(run.purse === before + ticket.pay, 'TV-10 a won ticket is paid in at once');
  ok(R.settleWatched(run, ev.key) === null && R.resolveBets(run).tickets.length === 0, 'TV-10 never settled twice');
}

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Prize Packing: rules, broadcast, palette and TV bets');
