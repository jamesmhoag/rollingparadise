// Grid Iron's weight (js/ui/weight.js, docs/ANIMATION.md "Weight in every pose") as sheets, each a strip of frames:
//   heft     the same stance on a light man, a middling one and a heavy one (his flesh and how deep he sits)
//   ath      a stand, then athletic: half and whole
//   push     a block through its rhythm, 12 frames a second for two seconds: driving, even, losing ground
//   land     down on the grass at 24 frames a second, a light man and a heavy one: the squash, the rebound, the arms
//            and legs following through and settling
//   lean     a stand leaning on what moves him: a start, a stop, a cut to his right
//   node tools/grid-weight.mjs <out.png> [heft|ath|push|land|lean] [z]
import { screen, W, E, S, K, H, M } from '../js/ui/pix.js';
import { BUILDS } from '../js/ui/athlete.js';
import { drawSport } from '../js/ui/sportbody.js';
import { head3, GEAR } from '../js/ui/heads3d.js';
import { gridOld, lieOld } from '../js/ui/gridmoves.js';
import { roundSize } from '../js/ui/channels/packing.js';
import { sheet } from './tv-shots.mjs';

const [out = 'grid-weight.png', what = 'heft', zS = '2.6'] = process.argv.slice(2);
const LOOK = { skin: H, sleeve: W, suit: W, thigh: H, legs: W, shoes: K }, z = +zS, frames = [];
const cell = (label, pose, o = {}, yaws = [0, 0.75]) => { const s = screen(110, 100); s.fill(E); s.rect(0, 90, 110, 10, M); s.text(label.toUpperCase(), 2, 2, K);
  yaws.forEach((yaw, i) => drawSport(s, pose, LOOK, { x: 26 + i * 54, y: 90, z, yaw, build: BUILDS.gridiron, head3: head3('yak', { size: roundSize('yak'), gear: GEAR.helmet(S, W) }), print: { num: 84, kin: 'YAK', tone: S }, ...o })); frames.push(s); };
if (what === 'heft') for (const m of [0.1, 0.5, 1]) { cell(`heft ${m}`, gridOld('square'), { heft: m, wt: { m } }); cell(`set ${m}`, gridOld('st2LB'), { heft: m, wt: { m, ath: 1 } }); }
if (what === 'ath') for (const [l, a] of [['stand', 0], ['half', 0.5], ['whole', 1]]) { cell(`${l} sq`, gridOld('square'), { heft: 0.5, wt: { m: 0.5, ath: a } }); cell(`${l} db`, gridOld('stDB'), { heft: 0.3, wt: { m: 0.3, ath: a } }); }
if (what === 'push') for (const f of [1, 0, -1]) for (let i = 0; i < 8; i++) { const t = i / 4; cell(`${f > 0 ? 'drive' : f < 0 ? 'lose' : 'even'} ${t.toFixed(2)}`, gridOld('drive'), { heft: 0.9, wt: { m: 0.9, push: { f, ph: t, n: 3, d: 1.0 } } }, [0, Math.PI / 2]); }
if (what === 'land') for (const m of [0.15, 0.95]) for (let i = 0; i < 12; i++) { const t = i / 24; cell(`m${m} ${t.toFixed(2)}`, lieOld('chest'), { heft: m, wt: { m, land: { t, v: 7 } } }, [0, 0.75]); }
if (what === 'lean') for (const [l, acc] of [['start', [6, 0]], ['stop', [-7, 0]], ['cut R', [0, 7]], ['cut L', [0, -7]]]) cell(l, gridOld('square'), { heft: 0.5, wt: { m: 0.5, acc } }, [0, Math.PI / 2]);
if (what === 'ant') for (const k of ['go', 'leap', 'hit']) for (let i = 0; i < 8; i++) { const u = i / 7; cell(`${k} ${u.toFixed(2)}`, gridOld(k === 'hit' ? 'st2LB' : 'square'), { heft: 0.5, wt: { m: 0.5, ant: { k, u } } }, [0, Math.PI / 2]); }
if (what === 'ft') for (const k of ['stop', 'hit', 'go', 'arrive']) for (let i = 0; i < 8; i++) { const t = i / 16; cell(`${k} ${t.toFixed(2)}`, gridOld('st2LB'), { heft: 0.5, wt: { m: 0.5, ft: { k, t } } }, [0, Math.PI / 2]); }
if (what === 'breath') for (let i = 0; i < 8; i++) { const t = i * 0.5; cell(`hold ${t.toFixed(1)}`, gridOld('square'), { heft: 0.9, wt: { m: 0.9, breath: t, hard: 1 } }, [0, Math.PI / 2]); }
if (what === 'pile') for (let i = 0; i < 4; i++) cell(`pile ${i}`, lieOld('chest'), { heft: 0.8, wt: { m: 0.8, lie: i } }, [0, 0.75]);
if (what === 'wrap') for (let i = 0; i < 4; i++) cell(`wrap ${i}`, gridOld('wrap'), { heft: 0.6, wt: { m: 0.6, push: { f: 0.5, ph: i * 0.3, n: 2, d: 0.6, wrap: true } } }, [0, Math.PI / 2]);
sheet(frames, out, what === 'land' ? 6 : ['push', 'ant', 'ft', 'breath'].includes(what) ? 8 : 4, 2);
console.log(frames.length, 'frames');
