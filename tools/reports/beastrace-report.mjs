// Beast Racing's balance report (docs/BEASTRACE.md: the Report checks). Runs races as the Book would card them and
// prints what the rules are tuned from: who wins by kind, style, post, going and nerve; how the early pace sets up the
// finish; the moves, the trouble and the stewards; the times.
//   npm run report:beastrace [races]
import { TUNING } from '../../js/content/tuning.js';
import * as BR from '../../js/sport/beastrace.js';
import { BEASTS, KIND_IDS, STYLES, styleOf } from '../../js/content/beasts.js';
import { JOCKEYS } from '../../js/content/jockeys.js';
import { GOAL } from '../../js/sport/course.js';

const N = Number(process.argv[2] || 600), T = TUNING.beast, pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`, f1 = (x) => x.toFixed(1);
const tally = () => ({ runs: 0, win: 0, place: 0, show: 0, fin: 0 });
const byKind = Object.fromEntries(KIND_IDS.map((k) => [k, tally()])), byStyle = Object.fromEntries(STYLES.map((k) => [k, tally()])), byPost = Array.from({ length: 12 }, tally), byGoing = BR.GOINGS.map(() => Object.fromEntries(KIND_IDS.map((k) => [k, tally()]))), byNerve = [tally(), tally(), tally()];
const hot = { n: 0, closers: 0, speed: 0 }, slow = { n: 0, closers: 0, speed: 0 }, bySection = {};
let beats = 0, secs = 0, leads = 0, wire = 0, photos = 0, inquiries = 0, downs = 0, bumps = 0, shuts = 0, passes = 0, boxed = 0, asks = 0, askAt = 0, tiring = 0, margin1 = 0, spread = 0; const fr = [0, 0, 0, 0], goings = [0, 0, 0, 0];
const mark = (t, place) => { t.runs++; t.fin += place + 1; if (place === 0) t.win++; if (place < 2) t.place++; if (place < 3) t.show++; };
for (let s = 1; s <= N; s++) {
  const c = BR.card(s * 7919), runners = BR.runnersOf(c), r = BR.simulate(s * 104729, { runners, day: c });
  goings[c.going]++;
  r.finish.official.forEach((i, place) => { const b = BEASTS[c.runners[i].beast], nv = JOCKEYS[c.runners[i].jockey].nerve; mark(byKind[b.kind], place); mark(byStyle[styleOf(b)], place); mark(byPost[i], place); mark(byGoing[c.going][b.kind], place); mark(byNerve[nv < 0.34 ? 0 : nv < 0.67 ? 1 : 2], place); });
  beats += r.finish.b; secs += r.finish.secs; r.fracs.forEach((x, k) => { fr[k] += x; });
  const ld = r.events.filter((e) => e.kind === 'lead'); leads += ld.length - 1; if (ld.length === 1 && ld[0].i === r.finish.order[0]) wire++;
  if (r.finish.photo) photos++; if (r.finish.inquiry) inquiries++; if (r.finish.inquiry?.down) downs++;
  for (const e of r.events) { if (e.kind === 'bump') bumps++; if (e.kind === 'shut') shuts++; if (e.kind === 'boxed') boxed++; if (e.kind === 'tiring') tiring++; if (e.kind === 'asked') { asks++; askAt += GOAL() - e.at; }
    if (e.kind === 'pass') { passes++; const at = r.P[e.b * r.n + e.i], sec = at < 180 ? '1 to the turn' : at < 340 ? '2 clubhouse turn' : at < 500 ? '3 backstretch' : at < 660 ? '4 far turn' : '5 stretch'; bySection[sec] = (bySection[sec] || 0) + 1; } }
  margin1 += r.finish.margins[1]; spread += r.finish.margins.reduce((a, b) => a + b, 0);
  const st = styleOf(BEASTS[c.runners[r.finish.winner].beast]), bucket = runners.filter((x) => x.style === 'speed').length >= 3 ? hot : slow; bucket.n++; if (st === 'closer' || st === 'midpack') bucket.closers++; if (st === 'speed') bucket.speed++;
}
const line = (name, t) => `${name.padEnd(11)} win ${pct(t.win / Math.max(1, t.runs)).padStart(6)}  place ${pct(t.place / Math.max(1, t.runs)).padStart(6)}  show ${pct(t.show / Math.max(1, t.runs)).padStart(6)}  avg finish ${f1(t.fin / Math.max(1, t.runs)).padStart(4)}  (${t.runs} runs)`;
console.log(`Beast Racing: ${N} Derbies\n`);
console.log('By kind (even: win 8.3%, place 16.7%, show 25%)'); for (const k of KIND_IDS) console.log('  ' + line(k, byKind[k]));
console.log('\nBy style'); for (const k of STYLES) console.log('  ' + line(k, byStyle[k]));
console.log('\nBy post'); byPost.forEach((t, k) => console.log('  ' + line(`post ${k + 1}`, t)));
console.log('\nBy nerve'); ['cautious', 'middling', 'bold'].forEach((k, i) => console.log('  ' + line(k, byNerve[i])));
console.log('\nWins by kind on each going (share of that going\'s races)');
BR.GOINGS.forEach((g, k) => console.log(`  ${g.padEnd(7)} (${goings[k]} races)  ${KIND_IDS.map((id) => `${id.slice(0, 4)} ${pct(byGoing[k][id].win / Math.max(1, goings[k]), 0)}`).join('  ')}`));
console.log(`\nThe pace: with three or more speed beasts in the field (${hot.n} races) one of them wins ${pct(hot.speed / Math.max(1, hot.n))} and one from midpack or the back ${pct(hot.closers / Math.max(1, hot.n))}; with fewer (${slow.n}): speed ${pct(slow.speed / Math.max(1, slow.n))}, from behind ${pct(slow.closers / Math.max(1, slow.n))}`);
console.log(`Time: ${f1(secs / N)}s on the clock (${f1(beats / N)} beats, ${f1((beats / N) * BR.beatSecs())}s on screen); fractions ${fr.map((x) => f1(x / N)).join(' / ')}`);
console.log(`A race: ${f1(leads / N)} changes of the called leader; wire to wire ${pct(wire / N)}; ${f1(passes / N)} passes, ${f1(shuts / N)} shut off, ${f1(boxed / N)} boxed in, ${f1(tiring / N)} tiring before the wire`);
console.log(`Passes by section: ${Object.keys(bySection).sort().map((k) => `${k.slice(2)} ${f1(bySection[k] / N)}`).join(', ')}`);
console.log(`The ask: ${f1(askAt / Math.max(1, asks))} lengths from the wire on average; the winner by ${f1(margin1 / N)} lengths, first to last ${f1(spread / N)}`);
console.log(`Trouble: ${f1(bumps / N)} bumps a race; a photo ${pct(photos / N)}; an inquiry ${pct(inquiries / N)}; taken down ${pct(downs / N)}`);
