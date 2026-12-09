// GT-6g more design houses (beside gridlogos.js's nine): the ones that work the club's letter, place, name or code
// into the mark — a stamp, a varsity letter, a monogram, a script, a crest and banner, a head over its code, a
// breakout, a letter and its animal, a pennant, a letter behind, a sunburst, a wordmark. Each is a recipe (club,
// options) → the mark's layers, from the club's own animal in any of its three views (the whole of it; its head side
// on, id.side; face on, id.front: logoart.js), and any club of any league may be drawn by any of them. Kickball's
// clubs are each one (gridlogos.js CLUB), with their own options: font (a face, logofonts.js), view ('body' |
// 'side' | 'front'), shape (a badge, gridlogos.js SHAPES), flip, detail (the animal's light parts: 'w', 'a' …),
// text (the colour of a ring's words). Words round a ring, small stars and a pennant's words are left out of the
// small versions (from: 24, GT-6i).
import { MASCOT_ART } from './logoart.js';

const L = (k, o) => ({ k, x: 0.5, y: 0.5, r: 0, ...o });
const up = (s) => String(s ?? '').toUpperCase();
// (the animal in a view, or its whole self where it has no such view)
const idOf = (m, v) => (v && v !== 'body' && MASCOT_ART[`${m}.${v}`] ? `${m}.${v}` : m);
const art = (c, o, at) => { const { view, ...rest } = at; return L('art', { fill: 'p', ...rest, id: idOf(c.animal, o.view ?? view), flip: o.flip ?? at.flip, detail: o.detail ?? at.detail ?? 'w', ...(o.art || {}) }); };

// (an animal's part to build into a letter where its club has not had one drawn: the Logo maker's emblem for any club)
const SYM_OF = { bear: [{ t: 'ears' }], stag: [{ t: 'horn', light: false }], wolf: [{ t: 'ears', kind: 'pointed' }], crocodile: [{ t: 'snout' }, { t: 'plates' }], condor: [{ t: 'bill' }], panther: [{ t: 'ears', kind: 'pointed' }],
  scorpion: [{ t: 'tail', kind: 'thin' }], hawk: [{ t: 'bill', len: 0.6 }], ram: [{ t: 'horn' }], shark: [{ t: 'fin' }], raven: [{ t: 'bill', len: 0.7 }], stallion: [{ t: 'mane' }], jackrabbit: [{ t: 'ears', kind: 'pointed', r: 0.16 }],
  rhino: [{ t: 'horn', turns: 0.2 }], bison: [{ t: 'horn' }, { t: 'mane' }], gorilla: [{ t: 'eye' }], boar: [{ t: 'horn', turns: 0.35 }], cougar: [{ t: 'ears', kind: 'pointed' }], cobra: [{ t: 'tail', kind: 'swash' }],
  hornet: [{ t: 'bands', n: 3 }], bull: [{ t: 'horn' }], falcon: [{ t: 'bill', len: 0.5 }], mallard: [{ t: 'bill', len: 0.6 }], marlin: [{ t: 'bill', kind: 'needle' }, { t: 'fin' }] };
export const MORE_HOUSES = {
  // a stamp: the ring with the place round the top and the name round the bottom, the head face on in the middle
  stamp: (c, o = {}) => [L('shape', { id: 'circle', w: 0.98, fill: 'p', line: 0.02, lineFill: 'a' }), L('shape', { id: 'circle', w: 0.7, fill: 's' }),
    art(c, o, { view: 'front', size: 0.5, y: 0.51 }),
    L('text', { str: up(c.place), font: o.font ?? 'graduate', y: 0.105, size: 0.082, track: 0.14, arc: 2.6, from: 24, fit: 0.62, fill: 's' }),
    L('text', { str: up(c.nick), font: o.font ?? 'graduate', y: 0.895, size: 0.082, track: 0.14, arc: -2.6, from: 24, fit: 0.62, fill: 's' }),
    L('shape', { id: 'star', w: 0.07, x: 0.09, fill: 'a', from: 24 }), L('shape', { id: 'star', w: 0.07, x: 0.91, fill: 'a', from: 24 })],
  // the varsity letter: the place's letter, big, outlined twice, and the head side on tucked into its corner
  letterman: (c, o = {}) => [L('text', { str: up(c.letter), font: o.font ?? 'graduate', size: 0.8, y: 0.48, fill: 'k', line: 0.07, lineFill: 'k' }),
    L('text', { str: up(c.letter), font: o.font ?? 'graduate', size: 0.8, y: 0.48, fill: 'p', line: 0.035, lineFill: 'a' }),
    art(c, o, { view: 'side', size: 0.44, x: 0.74, y: 0.74, fill: 's', line: 0.025, lineFill: 'a' })],
  // the monogram: the letter on a badge, the head face on above it, as if looking over it
  monogram: (c, o = {}) => [L('shape', { id: o.shape ?? 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }),
    art(c, o, { view: 'front', size: 0.42, y: 0.3 }),
    L('text', { str: up(c.letter), font: o.font ?? 'didact', size: 0.46, y: 0.66, fill: 'a', line: 0.03, lineFill: 's' })],
  // the script: the name written across, a swash under it, the animal over it
  signature: (c, o = {}) => [L('shape', { id: 'swoosh', w: 0.98, h: 0.5, y: 0.78, fill: 'a' }),
    art(c, o, { view: o.view ?? 'side', size: 0.46, y: 0.3, fill: 's' }),
    L('text', { str: c.nick, font: o.font ?? 'lobster', size: 0.24, y: 0.66, r: -8, track: 0.01, fit: 0.96, fill: 'p', line: 0.025, lineFill: 's' })],
  // the crest: the head face on over a banner with the club's code
  crest: (c, o = {}) => [L('shape', { id: o.shape ?? 'crest', w: 0.84, h: 0.94, y: 0.47, fill: 's', line: 0.03, lineFill: 'a' }),
    art(c, o, { view: 'front', size: 0.5, y: 0.4 }),
    L('shape', { id: 'banner', w: 1, h: 0.5, y: 0.74, fill: 'a', line: 0.015, lineFill: 's' }),
    L('text', { str: up(c.code), font: o.font ?? 'cinzel', size: 0.11, y: 0.74, track: 0.2, fill: 's' })],
  // the lockup: the head face on, bare, its outline round it, the code under it in a heavy face
  lockup: (c, o = {}) => [art(c, o, { view: 'front', size: 0.62, y: 0.36, line: 0.03, lineFill: 's' }),
    L('text', { str: up(c.code), font: o.font ?? 'bungee', size: 0.22, y: 0.82, track: 0.04, fit: 0.9, fill: 'a', line: 0.03, lineFill: 's' })],
  // breaking out: a ring, the head face on bigger than it, out over its top
  breakout: (c, o = {}) => [L('shape', { id: 'circle', w: 0.84, y: 0.56, fill: 's' }), L('shape', { id: 'ring', w: 0.84, y: 0.56, fill: 'a' }),
    L('text', { str: up(c.place), font: o.font ?? 'limelight', size: 0.064, y: 0.93, track: 0.16, arc: -2.7, from: 24, fit: 0.5, fill: o.text ?? 's' }),
    art(c, o, { view: 'front', size: 0.72, y: 0.4, line: 0.025, lineFill: 's' })],
  // the letter and the animal as one: the letter big and plain, the animal whole standing on its foot
  perch: (c, o = {}) => [L('shape', { id: o.shape ?? 'rounded', w: 0.98, fill: 's', line: 0.025, lineFill: 'a' }),
    L('text', { str: up(c.letter), font: o.font ?? 'cinzel', size: 0.46, y: 0.68, fill: 'a' }),
    art(c, o, { size: 0.58, y: 0.3, line: 0.02, lineFill: 's' })],
  // the pennant: the place along a pennant, the head side on at its hoist
  pennant: (c, o = {}) => [L('shape', { id: 'pennant', w: 1, h: 0.62, fill: 's', line: 0.02, lineFill: 'a' }), L('shape', { id: 'stripe', w: 0.04, h: 3.1, x: 0.04, fill: 'a' }),
    art(c, o, { view: 'side', size: 0.3, x: 0.22, y: 0.5, fill: 'p' }),
    L('text', { str: up(c.place), font: o.font ?? 'graduate', size: 0.1, x: 0.56, y: 0.5, fit: 0.42, fill: 'p', from: 24 })],
  // the sunburst: rays behind a disc, the animal on it
  sun: (c, o = {}) => [L('shape', { id: 'burst', w: 1, fill: 'a' }), L('shape', { id: 'circle', w: 0.78, fill: 's' }), art(c, o, { size: 0.6 })],
  // behind: the letter big on the badge, the head side on in front of it, out past its edge
  behind: (c, o = {}) => [L('shape', { id: o.shape ?? 'diamond', w: 1, fill: 's', line: 0.025, lineFill: 'a' }),
    L('text', { str: up(c.letter), font: o.font ?? 'bangers', size: 0.46, x: 0.36, y: 0.48, fill: 'a' }),
    art(c, o, { view: 'side', size: 0.44, x: 0.66, y: 0.6, fill: 'p', line: 0.025, lineFill: 's' })],
  // the emblem: the club's own letter with its animal built in (marksym.js: o.sym, its treatments; o.font), laid out
  // by o.frame: 'alone' (the letter big, outlined twice), 'badge' (on o.shape), 'ring' (a ring round it, the place and
  // the name on it), 'banner' (a crest, the code on a banner across), 'word' (the name in script under it), 'code' (the
  // code in heavy letters under it)
  emblem: (c, o = {}) => { const fr = o.frame ?? 'alone', sym = (at) => L('sym', { str: c.letter, font: o.font ?? 'graduate', treat: o.sym || SYM_OF[c.animal] || [{ t: 'ears' }], fill: 'p', detail: o.detail ?? 'a', ...at });
    if (fr === 'badge') return [L('shape', { id: o.shape ?? 'circle', w: 0.98, h: o.shape === 'shield' || o.shape === 'crest' ? 0.98 : undefined, fill: 's', line: 0.03, lineFill: 'a' }), sym({ size: 0.72, line: 0.02, lineFill: 'a' })];
    if (fr === 'ring') return [L('shape', { id: 'circle', w: 0.98, fill: 'a' }), L('shape', { id: 'circle', w: 0.72, fill: 's' }), sym({ size: 0.56, line: 0.015, lineFill: 'a' }),
      L('text', { str: up(c.place), font: o.wordFont ?? 'graduate', y: 0.1, size: 0.075, track: 0.14, arc: 2.6, from: 24, fit: 0.62, fill: o.text ?? 's' }), L('text', { str: up(c.nick), font: o.wordFont ?? 'graduate', y: 0.9, size: 0.075, track: 0.14, arc: -2.6, from: 24, fit: 0.62, fill: o.text ?? 's' })];
    if (fr === 'banner') return [L('shape', { id: o.shape ?? 'crest', w: 0.84, h: 0.94, y: 0.47, fill: 's', line: 0.03, lineFill: 'a' }), sym({ size: 0.56, y: 0.4, line: 0.015, lineFill: 'a' }),
      L('shape', { id: 'banner', w: 1, h: 0.46, y: 0.78, fill: 'a', line: 0.015, lineFill: 's' }), L('text', { str: up(c.code), font: o.wordFont ?? 'cinzel', size: 0.1, y: 0.78, track: 0.2, fill: 's', from: 24 })];
    if (fr === 'word') return [sym({ size: 0.62, y: 0.34, line: 0.025, lineFill: 's' }), L('text', { str: c.nick, font: o.wordFont ?? 'lobster', size: 0.2, y: 0.8, r: -6, fit: 0.96, fill: 'a', line: 0.025, lineFill: 's', from: 24 })];
    if (fr === 'code') return [sym({ size: 0.6, y: 0.34, line: 0.025, lineFill: 's' }), L('text', { str: up(c.code), font: o.wordFont ?? 'bungee', size: 0.22, y: 0.82, track: 0.04, fit: 0.9, fill: 'a', line: 0.03, lineFill: 's', from: 24 })];
    return [sym({ size: 0.9, line: 0.06, lineFill: 'k' }), sym({ size: 0.9, line: 0.03, lineFill: 'a' })]; },
  // the wordmark: the code big in a display face, the animal over its top
  wordmark: (c, o = {}) => [art(c, o, { size: 0.5, y: 0.3 }),
    L('text', { str: up(c.code), font: o.font ?? 'graduate', size: 0.3, y: 0.74, track: 0.02, fit: 0.96, fill: 'a', line: 0.03, lineFill: 's' })],
};

// a club's words for the houses, from the team ({ name: 'Burien Anteaters', code: 'BRN', mascot })
export const clubOf = (tm) => { const w = String(tm?.name ?? '').trim().split(/\s+/); return { animal: tm?.mascot, place: w.slice(0, -1).join(' ') || w[0] || '', nick: w[w.length - 1] || '', letter: (w[0] || '?')[0], code: tm?.code ?? '' }; };
// (each as gridlogos.js's houses are: (team, options) → layers)
for (const k of Object.keys(MORE_HOUSES)) { const f = MORE_HOUSES[k]; MORE_HOUSES[k] = (tm, o = {}) => f(clubOf(tm), o); }
