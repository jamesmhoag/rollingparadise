// Grid Iron, does the caller learn inside a game (GK-42b): a season played as the browser plays it (camp, preseason,
// each week's practice against the opponent's film), then every drive's calls: how often a play that failed (no gain
// or a sack) is called again in the same drive, and after a sack on a five- or seven-step drop how often the next call
// is one again; and the first drives, call by call, against what the defence called.
//   node tools/grid-season-calls.mjs [weeks = 3] [camp games = 10] [seed = 1] [first drives to show = 6]
import { GRID } from '../js/content/gridteams.js';
import { sitIndex } from '../js/content/gridplaybook.js';
import { unfix } from '../js/sport/gridstaff.js';
import { camp, preseason, weekPractice, runWhole } from '../js/sport/gridpractice.js';
import { logGame } from '../js/sport/gridsave.js';
import * as GI from '../js/sport/gridiron.js';
import { offenceBook, defenceBook } from '../js/content/gridbook.js';
import { RNG } from '../js/util.js';
const [WEEKS = 3, CAMP = 10, SEED = 1, SHOW = 6] = process.argv.slice(2).map(Number);
sitIndex(); const N = GRID.length, rng = new RNG(SEED >>> 0), games = [];
for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); }
for (let wk = 0; wk < WEEKS; wk++) { const order = rng.shuffle([...Array(N).keys()]);
  for (let g = 0; g < N / 2; g++) { const [a, b] = [order[2 * g], order[2 * g + 1]];
    runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
    const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]); logGame(m, [a, b], wk * 7 + 4);
    games.push({ wk, teams: [a, b], snaps: m.ev.filter((e) => e.act === 'snap' && !e.try && e.res !== 'pen' && e.pid).map((e) => ({ off: e.off, down: e.down, togo: e.togo, form: e.form, pid: e.pid, dplay: e.dplay, kind: e.kind, yds: e.yds ?? 0, q: e.q })) }); } }
const OB = new Map(offenceBook().map((p) => [p.id, p])), DB = new Map(defenceBook().map((d) => [d.id, d]));
const drop = (e) => { const d = OB.get(e.pid)?.design?.pass; return d ? (d.screen ? 'screen' : d.drop) : null; }, con = (e) => OB.get(e.pid)?.concept ?? e.pid;
let rep = 0, repN = 0, sk = 0, skL = 0, skLagain = 0, all = 0, longN = 0; const firsts = [];
for (const g of games) { let dr = []; const seen = [0, 0]; const flush = () => { if (!dr.length) return; if (!seen[dr[0].off]) { seen[dr[0].off] = 1; firsts.push(dr); }
    for (let i = 0; i + 1 < dr.length; i++) { const e = dr[i]; if (e.kind === 'sack' || e.yds <= 0) { repN++; if (dr.slice(i + 1).some((x) => con(x) === con(e))) rep++; } if (e.kind === 'sack') { sk++; if (drop(e) >= 5) { skL++; if (drop(dr[i + 1]) >= 5) skLagain++; } } }
    dr = []; };
  for (const e of g.snaps) { all++; if (drop(e) >= 5) longN++; if (dr.length && dr.at(-1).off !== e.off) flush(); dr.push(e); } flush(); }
const pc = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(0)}%`;
console.log(`${games.length} games, ${all} snaps; five- and seven-step drops ${longN} (${pc(longN, all)}); sacks ${sk} (${skL} on a five- or seven-step drop: the next call in the drive one again ${skLagain}, ${pc(skLagain, skL)}); a play that failed called again in the same drive ${rep} of ${repN} (${pc(rep, repN)})`);
for (const dr of firsts.slice(0, SHOW)) console.log('--\n' + dr.map((e) => { const dd = DB.get(e.dplay); return `${e.down}&${e.togo} ${e.form} ${con(e)} ${drop(e) == null ? 'run' : drop(e) === 'screen' ? 'screen' : `${drop(e)}-step`} vs ${dd?.call}/${dd?.cover}/${dd?.rushers} rushing → ${e.kind} ${e.yds}`; }).join('\n'));
