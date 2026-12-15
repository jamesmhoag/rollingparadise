// Globall's balance report (docs/GLOBALL.md, GS-7): how matches play with the tuner's settings, to tune against rather
// than pass or fail. npm run report:globall [matches]
import * as G from '../../js/sport/globall.js';

const N = Number(process.argv[2] || 400), sum = {};
const add = (k, v = 1) => { sum[k] = (sum[k] || 0) + v; };
const goals = {}, mins = [], forms = {};
for (let k = 1; k <= N; k++) {
  const m = G.simulate(Math.imul(k, 7919) >>> 0), g = m.reg[0] + m.reg[1];
  goals[g] = (goals[g] || 0) + 1; add('goals', m.score[0] + m.score[1]); add('reg', g);
  for (const e of m.ev) {
    if (e.act === 'shot') { add('shots'); add(`shot.${e.res}`); if (e.header) add('headers'); if (e.post) { add('post'); if (e.res === 'goal') add('post.in'); if (e.back) add('post.back'); } if (e.spill) add('spill'); if (e.skid) add('skid'); if (e.snap) { add('snaps'); if (e.res === 'goal') add('snaps.goal'); } }
    if (e.act === 'run') add('runs'); if (e.act === 'back' || (e.act === 'face' && e.back)) add('backs'); if (e.act === 'out') add('outs'); if (e.act === 'throwin') add('throws');
    if (e.s0 && ['run', 'pass', 'face', 'back', 'shot'].includes(e.act)) add(e.s0.mk >= 0 ? 'marked' : 'free');
    if (e.act === 'corner') add('corners');
    if (e.act === 'back') { add('backs'); if (e.recycle) add('recycles'); }
    if (e.cross && e.act !== 'corner' && e.act !== 'fkcross') { add('crosses'); if (e.res === 'intercept') add('crossesCut'); }
    if (e.quick) add('dfquick');
    if (e.act === 'card') add(`card.${e.card}`);
    if (e.act === 'foul' || e.act === 'card') add('fouls'); if (e.act === 'penalty') { add('pens'); if (e.res === 'goal') add('pens.goal'); }
    if (e.act === 'fk') add('fk.shot'); if (e.act === 'fkcross') add('fk.cross'); if (e.wallHit) add('fk.wall'); if (e.act === 'shot' && e.wall && e.res === 'goal') add('fk.goal');
    if (e.act === 'clear') { add('clears'); add(`clear.${e.res}`); } if (e.loft) { add('lofts'); if (e.res === 'intercept') add('lofts.cut'); }
    if (e.act === 'hold') add('holds'); if (e.act === 'punt' && e.boot) add('boots'); if (e.act === 'goalkick') add('goalkicks');
    if (e.act === 'pass' || (e.act === 'face' && e.c === 'pass')) { add('passes'); if (e.res === 'pass') add('passes.made'); }
    if (e.act === 'shot' && e.s0) add(`angle.${G.ANGLES[G.angleOf(e.s0.y)]}`);
    if (e.act === 'face') { add('faceoffs'); add(`face.${e.res}`); }
    for (const c of e.changes || []) { add('windows'); add('subs', c.subs.length); add('subMin', c.subs.length * (G.phaseBase(e.ph) + e.c0) / 60); }
  }
  add('legsEnd', m.legs.flat().reduce((x, v) => x + v, 0) / 22);
  add(`end.${m.end}`); if (m.winner === 0) add('club0'); for (const f of m.formations) forms[f] = (forms[f] || 0) + 1;
  if (k <= 60) mins.push(G.broadcast(m).total / 60);
}
const per = (k) => ((sum[k] || 0) / N).toFixed(2), pc = (k) => `${(((sum[k] || 0) / N) * 100).toFixed(1)}%`;
console.log(`Globall, ${N} matches`);
console.log(`goals a match ${per('reg')} in normal time (${per('goals')} with extra time)`);
console.log(`shots ${per('shots')}: goals ${per('shot.goal')}, saved ${(((sum['shot.caught'] || 0) + (sum['shot.parried'] || 0)) / N).toFixed(2)}, missed ${per('shot.miss')}, blocked ${per('shot.blocked')}; headers ${per('headers')}`);
console.log(`the ball (BP-4): saves held ${per('shot.caught')}, parried ${per('shot.parried')} (spilled loose ${per('spill')}); saves off a bounce in front of the keeper ${per('skid')}; off the woodwork ${per('post')} (in ${per('post.in')}, back into play ${per('post.back')})`);
console.log(`passes ${per('passes')} (${per('passes.made')} found their man); shots by angle ${G.ANGLES.map((a) => `${a} ${per(`angle.${a}`)}`).join(', ')}`);
console.log(`unmarked runs ${per('runs')}; balls back to the man behind ${per('backs')}; plays made under a mark ${(((sum.marked || 0) / ((sum.marked || 0) + (sum.free || 0))) * 100).toFixed(0)}%; shots straight off a beaten mark ${per('snaps')} (goals ${per('snaps.goal')}); pokes out of play ${per('outs')} (throw-ins ${per('throws')})`);
console.log(`formations (sides): ${Object.keys(forms).sort().map((f) => `${f} ${forms[f]}`).join(', ')}`);
console.log(`balls back ${per('backs')} (${per('recycles')} kept in the other half), defenders' quick balls ${per('dfquick')}, crosses ${per('crosses')} (${per('crossesCut')} cut out)`);
console.log(`fouls ${per('fouls')}; penalties ${per('pens')} (${per('pens.goal')} scored); free kicks at a wall: struck ${per('fk.shot')} (${per('fk.wall')} into the wall, ${per('fk.goal')} goals), crossed ${per('fk.cross')}`);
console.log(`clearances ${per('clears')} (won ${per('clear.won')}, lost ${per('clear.lost')}, into touch ${per('clear.touch')}, over the end line ${per('clear.long')}); lofted passes ${per('lofts')} (${per('lofts.cut')} cut out)`);
console.log(`goal kicks ${per('goalkicks')}; goalkeeper holds ${per('holds')}, quick boots ${per('boots')}`);
console.log(`substitutions ${per('subs')} a match in ${per('windows')} stoppages, on average at minute ${((sum.subMin || 0) / (sum.subs || 1)).toFixed(0)}; legs at the end ${per('legsEnd')} (fresh 1)`);
console.log(`cards: yellow ${per('card.yellow')}, second yellow ${per('card.second')}, straight red ${per('card.red')}`);
console.log(`corners ${per('corners')}; faceoffs ${per('faceoffs')} (tackled ${per('face.tackled')}, poked ${per('face.poked')}, dodged ${per('face.dodged')})`);
console.log(`settled in normal time ${pc('end.reg')}, in extra time ${pc('end.et')}, on penalties ${pc('end.pens')}; the first club wins ${pc('club0')}`);
console.log(`goals in normal time: ${Object.keys(goals).sort((a, b) => a - b).map((g) => `${g}: ${goals[g]}`).join('  ')}`);
console.log(`minutes on screen (first 60): ${(mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1)} on average, ${Math.min(...mins).toFixed(1)}-${Math.max(...mins).toFixed(1)}`);
