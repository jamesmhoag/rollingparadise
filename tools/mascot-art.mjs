// GT-6f writes js/content/logoart.js: each club's animal three ways — in action (its own key), its head side on
// (`${id}.side`) and its head face on (`${id}.front`) — from drawn icon art where a set has it and built
// (tools/mascotbuild.mjs) where none does; the art already there for other animals is kept for the logo maker.
// Needs the icon sets: ICONS=<a folder with node_modules/@iconify/json> node tools/mascot-art.mjs
import fs from 'fs';
import path from 'path';
import { actionOf, headOf, frontOf } from './mascotbuild.mjs';
import { MASCOT_ART as OLD } from '../js/content/logoart.js';

const ICONS = process.env.ICONS || '.', SETS = new Map();
const set = (pre) => { if (!SETS.has(pre)) SETS.set(pre, JSON.parse(fs.readFileSync(path.join(ICONS, 'node_modules/@iconify/json/json', `${pre}.json`), 'utf8'))); return SETS.get(pre); };
const BY = { 'game-icons': 'gi', coolicons: 'cc', 'emojione-monotone': 'eo', 'fluent-emoji-high-contrast': 'fl' };
// an icon → { box, parts, by } (every path of it as the animal)
function icon(ref) {
  const [pre, n] = ref.split(':'), j = set(pre), ic = j.icons[n]; if (!ic) throw new Error(`no icon ${ref}`);
  const ds = [...ic.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  return { box: [ic.width || j.width || 16, ic.height || j.height || 16], parts: [[ds.join(' '), 'f']], by: BY[pre] };
}
// built parts (unit box) → { box, parts, by: 'rp' }
const D = (polys) => polys.map((p) => { const q = p.map(([x, y]) => [Math.round(x * 512), Math.round(y * 512)]).filter(([x, y], k, a) => k === 0 || x !== a[k - 1][0] || y !== a[k - 1][1]); return q.length > 2 ? 'M' + q.map(([x, y]) => `${x} ${y}`).join(' ') + 'Z' : ''; }).join(''); // (whole pixels of a 512 box: far finer than any mark is drawn)
const built = (parts) => ({ box: [512, 512], parts: parts.map(([P, t]) => [D(P), t]), by: 'rp' });

// the league's twenty-four: [action, side, front], each an icon ref, 'old' (the art already there under that id), or
// null (built)
const CLUBS = {
  bear: [null, 'game-icons:bear-head', 'game-icons:bear-face'],
  stag: [null, null, 'game-icons:stag-head'],
  wolf: [null, 'game-icons:wolf-head', 'coolicons:wolf-fill'],
  crocodile: ['old', 'game-icons:croc-jaws', null],
  condor: [null, null, 'game-icons:condor-emblem'],
  panther: [null, 'game-icons:saber-toothed-cat-head', null],
  scorpion: ['old', 'game-icons:scorpion-tail', 'fluent-emoji-high-contrast:scorpion'],
  hawk: [null, 'game-icons:eagle-head', 'game-icons:hawk-emblem'],
  ram: [null, 'game-icons:ram-profile', null],
  shark: [null, null, 'game-icons:shark-jaws'],
  raven: ['game-icons:crow-dive', null, null],
  stallion: [null, 'game-icons:horse-head', null],
  jackrabbit: [null, null, 'game-icons:rabbit-head'],
  rhino: [null, null, null],
  bison: [null, 'game-icons:buffalo-head', null],
  gorilla: [null, null, 'game-icons:mandrill-head'],
  boar: [null, null, 'game-icons:boar-tusks'],
  cougar: [null, null, null],
  cobra: [null, null, 'game-icons:cobra'],
  hornet: [null, null, 'game-icons:wasp-sting'],
  bull: [null, null, 'game-icons:bull'],
  falcon: [null, null, 'game-icons:eagle-emblem'],
  mallard: [null, null, null],
  marlin: [null, null, null],
};
const out = {};
for (const [id, [a, s, f]] of Object.entries(CLUBS)) {
  out[id] = a === 'old' ? OLD[id] : a ? icon(a) : built(actionOf(id));
  out[`${id}.side`] = s ? icon(s) : built(headOf(id));
  out[`${id}.front`] = f ? icon(f) : built(frontOf(id));
  for (const v of ['', '.side', '.front']) if (!out[id + v]?.parts?.length) throw new Error(`no art for ${id}${v}`);
}
for (const [k, v] of Object.entries(OLD)) if (!(k in out)) out[k] = v; // (every other animal's art kept: the logo maker's extras, Kickball's mascots)
let js = `// GT-6c/GT-6f the mascots' marks, as solid silhouettes (as a club's crest is), in SVG path data in their own box. Each
// club's animal three ways: in action (its id), its head side on (id.side) and face on (id.front); then the art for
// other animals. parts: [path, 'f' the animal | 'd' its light detail (teeth, wings) | 'x' cut out of it (an eye, a
// mouth)]. by: where it is from: 'gi' game-icons.net (Lorc, Delapouite and contributors, CC BY 3.0), 'fa' Font Awesome
// Free (Fonticons, CC BY 4.0), 'cc' coolicons (Kryston Schwarze, MIT), 'fl' Fluent Emoji
// (Microsoft, MIT), 'rp' drawn or built for this game (tools/mascotbuild.mjs). Written by tools/mascot-art.mjs; credits
// in assets/README.md.
export const MASCOT_ART = {\n`;
for (const [k, v] of Object.entries(out)) js += `  '${k}': ${JSON.stringify(v)},\n`;
js += '};\n';
fs.writeFileSync(new URL('../js/content/logoart.js', import.meta.url), js);
console.log(Object.keys(out).length, 'arts', js.length, 'bytes');
