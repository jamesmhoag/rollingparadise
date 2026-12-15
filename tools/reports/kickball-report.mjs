// Kickball's balance report (docs/KICKBALL.md, KS-7): how matches play with the tuner's settings, to tune against
// rather than pass or fail. npm run report:kickball [matches]
import * as KB from '../../js/sport/kickball.js';

const N = Number(process.argv[2] || 400), sum = {}, mins = [];
const add = (k, v = 1) => { sum[k] = (sum[k] || 0) + v; };
const slot = Array.from({ length: 9 }, () => ({ pa: 0, ob: 0, tb: 0, hr: 0, k: 0 })), byQ = {};
for (let n = 1; n <= N; n++) {
  const m = KB.simulate(Math.imul(n, 7919) >>> 0, [0, 0], [n % 12, (n + 5) % 12]), gap = Math.abs(m.score[0] - m.score[1]);
  add('runs', m.score[0] + m.score[1]); if (m.innings > 9) add('extras'); if (m.winner === 0) add('away'); if (gap >= 2) add('by2'); if (gap >= 5) add('by5');
  add('relief', m.rollers[0].length + m.rollers[1].length - 2);
  for (const e of m.ev) {
    if (e.act !== 'roll') continue;
    if (e.steal) add(e.steal.safe ? 'sb' : 'cs'); if (e.wild) add('wildroll'); if (e.play?.star) add('star'); if (e.play?.dive) add('dive');
    add('rolls'); add(`res.${e.res}`); if (e.q) add(`q.${e.q}`); if (!e.take && e.guess === e.del) add('read');
    if (e.play && !e.play.foul) { const a = (byQ[e.q] ||= { n: 0, h: 0 }); a.n++; if (e.play.took) a.h++; }
    if (!e.end) continue;
    const S = slot[e.slot]; S.pa++; add('pa'); add(`end.${e.end}`); if (e.end === 'walk') S.ob++; if (e.end === 'k') S.k++;
    if (e.res !== 'play') continue;
    const p = e.play; add(`kind.${p.kind}`); add(`res2.${p.res}`);
    if (p.took) { add('hits'); add(`took.${p.took}`); S.ob++; S.tb += p.took; if (p.res === 'dinger') S.hr++; }
    if (p.dp) add('dp'); if (p.sac) add('sac'); if (p.err) add('err'); if (p.robbed) add('robbed');
    for (const r of p.runners) if (r.out && r.from > 0) add(`out.${r.out.how}`);
    for (const r of p.runners) if (r.end === 4) add(`home.${KB.homeHow(p, r)}`); for (const c of p.calls) if (c.charge) add(c.safe ? 'jar' : 'held'); add(`back.${p.back.length}`);
  }
  if (n <= 40) mins.push(KB.broadcast(m).total / 60);
}
const per = (k) => ((sum[k] || 0) / N).toFixed(2), pc = (k) => `${(((sum[k] || 0) / N) * 100).toFixed(1)}%`;
console.log(`Kickball, ${N} matches`);
console.log(`runs a match ${per('runs')}; hits ${per('hits')} (singles ${per('took.1')}, doubles ${per('took.2')}, triples ${per('took.3')}, all the way ${per('took.4')}); dingers ${per('res2.dinger')}; bounced over ${per('res2.gr2')}; robbed at the wall ${per('robbed')}`);
console.log(`rolls ${per('rolls')}, kickers ${per('pa')}: balls ${per('res.ball')}, called strikes ${per('res.called')}, misses ${per('res.miss')}, fouls ${per('res.foul')} (caught ${per('res.foulout')}), in play ${per('res.play')}`);
console.log(`kicks: square ${per('q.square')}, a step off ${per('q.off')}, hooked ${per('q.hook')}, weak ${per('q.weak')}; the delivery read on ${((sum.read / (sum.rolls - sum['res.ball'] - sum['res.called'])) * 100).toFixed(0)}% of kicks; hits of balls in play: ${Object.keys(byQ).map((q) => `${q} ${(byQ[q].h / byQ[q].n).toFixed(2)}`).join(', ')}`);
console.log(`walks ${per('end.walk')}, strikeouts ${per('end.k')}; caught ${per('res2.caught')}; double plays ${per('dp')}, sac flies ${per('sac')}, errors ${per('err')}; runners out: forced ${per('out.force')}, tagged ${per('out.tag')}, doubled off ${per('out.doubled')}`);
console.log(`on the bases: stolen ${per('sb')}, caught stealing ${per('cs')}, wild rolls ${per('wildroll')}, doubled off ${per('out.doubled')}; catches with a dive ${per('dive')}, that only a dive or a leap reached ${per('star')}`);
console.log(`runs home: at a run ${per('home.clear')}, at a trot ${per('home.trot')}, sliding ${per('home.slide')}, off the catcher ${per('home.charge')}; into the catcher ${((sum.jar || 0) + (sum.held || 0)) / N} a match, the ball jarred loose ${per('jar')}; the ball back to the roller: carried ${per('back.0')}, one throw ${per('back.1')}, by the cut-off ${per('back.2')}`);
console.log(`in play: ${['fly', 'liner', 'grounder', 'bunt', 'slice', 'pop', 'dribbler'].map((k) => `${k} ${per(`kind.${k}`)}`).join(', ')}`);
console.log(`relief changes ${per('relief')}; extra innings ${pc('extras')}; the visitors win ${pc('away')}; won by two or more ${pc('by2')}, by five or more ${pc('by5')} (either side)`);
console.log('by spot in the order (on base, slugging, dingers a match, strikeouts):');
slot.forEach((S, i) => console.log(`  ${i + 1}: ${(S.ob / S.pa).toFixed(3)}  ${(S.tb / S.pa).toFixed(3)}  ${(S.hr / N).toFixed(2)}  ${(S.k / S.pa).toFixed(2)}`));
console.log(`minutes on screen (first 40): ${(mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1)} on average, ${Math.min(...mins).toFixed(1)}-${Math.max(...mins).toFixed(1)}`);
