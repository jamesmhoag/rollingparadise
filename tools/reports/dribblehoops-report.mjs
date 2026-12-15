// DribbleHoops' balance report (docs/DRIBBLEHOOPS.md, DS-7): how matches play with the tuner's settings, to tune
// against rather than pass or fail. npm run report:dribblehoops [matches]
import * as DH from '../../js/sport/dribblehoops.js';
import { HOOPS, POSITIONS } from '../../js/content/hoopteams.js';

const N = Number(process.argv[2] || 200), sum = {}, mins = [];
const add = (k, v = 1) => { sum[k] = (sum[k] || 0) + v; };
const made = (e) => e.res === 'make' || e.res === 'and1';
for (let n = 1; n <= N; n++) {
  const teams = [n % 12, (n + 5) % 12], m = DH.simulate(Math.imul(n, 7919) >>> 0, [0, 0], teams), gap = Math.abs(m.score[0] - m.score[1]);
  add('pts', m.score[0] + m.score[1]); if (m.periods > 4) add('ot'); if (m.winner === 1) add('home'); if (gap >= 6) add('by6'); if (gap >= 12) add('by12');
  let pick = null, had = -1, play = null;
  m.ev.forEach((e, i) => {
    if (e.off >= 0 && e.off !== had && !['sub', 'foul', 'period', 'end', 'to'].includes(e.act)) { had = e.off; add('poss'); if (pick) add(`pp.${pick}.n`); }
    if (e.act === 'inb' && e.kind === 'base') { pick = e.pick; add(`pick.${pick}`); } else if (e.act === 'inb' || e.act === 'reb' || e.act === 'tip') pick = e.act === 'reb' && !e.offb ? null : pick;
    if (e.act === 'shot') {
      add('fga'); add(`k.${e.kind}`); { const sc = Math.min(e.sc, DH.periodSecs(e.q) - e.t); add(sc >= 10 ? 'sc.10' : sc > 4 ? 'sc.5' : 'sc.4'); } if (e.bank) { add('bank'); if (made(e)) add('bankm'); } if (e.res === 'foul' || e.res === 'and1') add(`fouled.${e.kind}`); add(`l.${e.look}`); add(`kl.${e.kind}.${e.look}`); if (e.res === 'block') add('blocks'); if (e.res === 'charge') add('charges'); if (e.res === 'and1') add('and1'); if (e.step) add('step');
      if (made(e)) { add('fgm'); add(`m.${e.kind}`); add(`ml.${e.kind}.${e.look}`); add(`pos.${e.who}`, e.pts); if (e.brk) add('brkpts', e.pts); if (e.kind === 'dunk' || e.kind === 'layup' || e.kind === 'close') add('paint', e.pts); if (m.ev[i - 1]?.act === 'pass') add('assists'); if (pick) add(`pp.${pick}.pts`, e.pts); if (e.step) add('stepm'); }
      if (e.post) { add('post'); if (made(e)) add('postm'); } if (e.brk) { add('brkfga'); }
      if (e.buzzer && e.q >= 4 && Math.abs(e.score[0] - e.score[1]) <= 3) { add('buzz'); if (made(e)) add('buzzm'); }
      if (e.play) { add(`play.${e.play}.shots`); if (made(e)) add(`play.${e.play}.made`); }
    }
    if (e.act === 'play') add(`play.${e.play}.n`);
    if (e.act === 'ft') { add('fta'); if (e.made) add('ftm'); }
    if (e.act === 'reb') add(e.offb ? 'oreb' : 'dreb');
    if (e.act === 'face') { add('faces'); add(`f.${e.res}`); }
    if (e.act === 'pass') { add('passes'); add(`p.${e.res}`); if (e.over && e.res === 'ok') add('long'); if (e.dead) add('deadpass'); }
    if (e.act === 'shot' && e.dead) add('deadshot');
    if (e.act === 'viol') add(`v.${e.kind}`);
    if (e.act === 'foul') { add('fouls'); add(`foul.${e.kind}`); if (e.out) add('fouledout'); }
    if (e.act === 'sub') add(`sub.${e.why}`);
    if (e.act === 'to') add('timeouts');
    if (e.act === 'fetch' || e.act === 'carry') add('fetch', e.rt);
    if (e.act === 'inb' && e.kind === 'base') add('baseIns');
    if (e.act === 'inb' && e.kind === 'play') { add('inbplay'); add(`inb.${e.res}`); }
    if (e.act === 'loose' && !e.oob && e.team !== e.off) add('loosewon');
  });
  m.players.forEach((side) => side.forEach((p, id) => add(id < 5 ? 'secs.start' : 'secs.bench', p.secs)));
  if (n <= 12) mins.push(DH.broadcast(m).total / 60);
}
const per = (k, d = 1) => ((sum[k] || 0) / N).toFixed(d), pc = (a, b) => `${(((sum[a] || 0) / Math.max(1, sum[b] || 0)) * 100).toFixed(0)}%`, share = (k) => `${(((sum[k] || 0) / N) * 100).toFixed(0)}%`;
console.log(`DribbleHoops, ${N} matches (both sides together unless said)`);
console.log(`points a side ${(sum.pts / N / 2).toFixed(1)}; possessions a side ${(sum.poss / N / 2).toFixed(0)}; shots ${per('fga')} (${pc('fgm', 'fga')} made); free throws ${per('fta')} (${pc('ftm', 'fta')}); baskets through a foul ${per('and1', 2)}`);
console.log(`by kind, tried and made: ${DH.KINDS.map((k) => `${k} ${per(`k.${k}`)} ${pc(`m.${k}`, `k.${k}`)}`).join(', ')}`);
console.log(`by look: ${DH.LOOKS.map((l) => `${l} ${per(`l.${l}`)}`).join(', ')}; made by kind and look: ${DH.KINDS.map((k) => `${k} ${DH.LOOKS.map((l) => pc(`ml.${k}.${l}`, `kl.${k}.${l}`)).join('/')}`).join(', ')}`);
console.log(`the shot clock at the shot (DR-44): 10 or more ${pc('sc.10', 'fga')}, 5 to 9 ${pc('sc.5', 'fga')}, 4 or fewer ${pc('sc.4', 'fga')}; fouled shots by kind (DR-29): ${DH.KINDS.map((k) => `${k} ${per(`fouled.${k}`, 2)}`).join(', ')}; bank shots (DB-33) ${per('bank')} (${pc('bankm', 'bank')} made)`);
console.log(`after a basket, the referee getting the ball out (DB-35): ${((sum.fetch || 0) / Math.max(1, sum.baseIns || 0)).toFixed(1)} seconds on average`);
console.log(`threes off a step back ${per('step')} (${pc('stepm', 'step')}); points in the paint ${per('paint')}; fast-break points ${per('brkpts')} (shots off a break ${per('brkfga')}); post moves ${per('post')} (${pc('postm', 'post')}); assists ${per('assists')}`);
console.log(`rebounds: defensive ${per('dreb')}, offensive ${per('oreb')} (the defence takes ${(((sum.dreb || 0) / Math.max(1, (sum.dreb || 0) + (sum.oreb || 0))) * 100).toFixed(0)}%)`);
console.log(`faceoffs ${per('faces')}: stripped ${per('f.strip')}, stopped ${per('f.stop')}, a few feet ${per('f.gain')}, by them ${per('f.by')}, dodged ${per('f.dodge')}, stayed with ${per('f.stay')}, fouled ${per('f.foul')}`);
console.log(`passes ${per('passes')}: cut out ${per('p.cut')}, tipped ${per('p.tip')}, over a press ${per('long', 2)}; with the dribble picked up: passes ${per('deadpass')}, shots ${per('deadshot')}; loose balls won by the defence ${per('loosewon')}; blocks ${per('blocks')}; charges ${per('charges')}`);
console.log(`violations: shot clock ${per('v.shot', 2)}, eight seconds ${per('v.eight', 2)}; fouls ${per('fouls')} (on the mark ${per('foul.mark')}, on a shot ${per('foul.shot')}, blocking ${per('foul.block')}, charges ${per('foul.charge')}); fouled out ${per('fouledout', 2)}`);
console.log(`changes: for wind ${per('sub.wind')}, back on ${per('sub.back')}, sat for fouls ${per('sub.fouls')}, fouled out ${per('sub.out', 2)}; starters on the court ${((sum['secs.start'] / (sum['secs.start'] + sum['secs.bench'])) * 100).toFixed(0)}% of the time`);
console.log(`plays called, shots off them and made: ${['reset', 'screen', 'givego', 'loop', 'triangle', 'wing'].map((p) => `${p} ${per(`play.${p}.n`)} / ${per(`play.${p}.shots`)} / ${pc(`play.${p}.made`, `play.${p}.shots`)}`).join(', ')}`);
console.log(`pick-up after a basket, how often and points a possession: ${DH.PICKUPS.map((p) => `${p} ${per(`pick.${p}`)} ${((sum[`pp.${p}.pts`] || 0) / Math.max(1, sum[`pp.${p}.n`] || 0)).toFixed(2)}`).join(', ')}`);
console.log(`timeouts ${per('timeouts', 2)}; inbounds plays ${per('inbplay', 2)} (got there ${pc('inb.ok', 'inbplay')}); shots at the buzzer to tie or win ${share('buzz')} of matches, made ${pc('buzzm', 'buzz')}`);
console.log(`overtime ${share('ot')}; the home side wins ${share('home')}; won by 6 or more ${share('by6')}, by 12 or more ${share('by12')} (either side)`);
console.log(`points a match by position: ${POSITIONS.map((p, i) => `${p} ${per(`pos.${i}`)}`).join(', ')} (${HOOPS.length} teams)`);
console.log(`minutes on screen (first 12): ${(mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1)} on average, ${Math.min(...mins).toFixed(1)}-${Math.max(...mins).toFixed(1)}`);
