// GT-6l the design studios. Every club's marks are drawn by studios, each with design principles of its own that
// everything it makes follows (its hand: how its letters are drawn; its grounds: the badges it will and won't use; its
// colours; how it treats the animal; how it works a letter), so no two studios' marks for a club look made by one team.
// Each studio makes, for every club in every league, a symbol (the club's animal or thing, its way) and a letter (the
// club's letter drawn in its hand, the animal's most telling part made into the letter itself: the squirrel's tail is
// the S, the dolphin's body the C, the crab's claws the arms of the U). A studio tries the club's letter, two letters
// together, and three or four other letters the animal makes best, each with a place name to go with it (a club can
// be renamed to fit a mark it likes: the place is a suggestion, never made). tools/studios.mjs draws them all, holds
// each up to its studio's principles and the trade's (it still reads as the letter, the animal reads, it holds up
// small, it is not another's), writes its notes, and keeps everything (content/marklib.js): any mark can be any club's
// in any league (MARK_OF).
import { L, up } from './markconcepts.js';
import { SYMBOLS } from './marklib.js';
import { HANDS as DRAW_HANDS, tonesFor, variantOf, light } from './drawn.js';
// ---- what each animal or thing gives a letter: its telling parts, the letters each suits best (by the stroke it
// becomes: a curve, a hook, a straight), and ornaments for the whole letter ----
// part: a letterforms.js PARTS id; letters: the ones it makes best (most fitting first); on: 'all' (any letter: a cut
// or an ornament); o: its options
export const SUBJECTS = {
  // Kickball's
  anteater: [{ part: 'trunk', letters: 'JLT', o: { curl: 0.15, big: 1.2 } }, { part: 'tail', letters: 'SCG', o: { big: 2.4 } }],
  beaver: [{ part: 'paddle', letters: 'LJIT' }, { orn: 'ears', o: { ear: 'round', r: 0.12 } }],
  lion: [{ part: 'mane', letters: 'COGSQ' }, { orn: 'ears', o: { ear: 'round', r: 0.1 } }],
  badger: [{ part: 'streak', letters: 'IHLTAUM', o: { w: 0.45 } }, { orn: 'ears', o: { ear: 'round', r: 0.1 } }],
  rooster: [{ orn: 'comb' }, { part: 'feather', letters: 'LIFT' }],
  flamingo: [{ part: 'neck', letters: 'SJ2C', o: {} }, { part: 'neck', letters: 'LF', stroke: 0, o: { rev: true } }],
  tortoise: [{ part: 'chips', letters: 'OCDUG', o: { n: 6 } }, { orn: 'ears', o: { ear: 'round', r: 0.08 } }],
  squirrel: [{ part: 'tail', letters: 'SJCG', o: {} }, { orn: 'ears', o: { ear: 'pointed', r: 0.1 } }],
  penguin: [{ part: 'streak', letters: 'OUDPB', o: { w: 0.6, off: -0.15 } }, { orn: 'eyes', o: { r: 0.06 } }],
  panda: [{ orn: 'patches' }, { orn: 'ears', o: { ear: 'round', r: 0.16 } }, { part: 'streak', letters: 'OUBD', o: { w: 0.5 } }],
  hedgehog: [{ part: 'spines', letters: 'CSOGBD', o: {} }],
  tiger: [{ part: 'stripes', letters: 'all', o: { n: 4 } }, { orn: 'ears', o: { ear: 'round', r: 0.1 } }],
  armadillo: [{ part: 'bands', letters: 'all', o: { n: 5 } }, { part: 'chips', letters: 'COSU', o: { n: 7 } }],
  toucan: [{ part: 'bill', letters: 'TF7EZ', stroke: 0, o: { big: 1.6 } }, { part: 'bill', letters: 'CG', o: { rev: true, big: 1.4 } }],
  octopus: [{ part: 'tentacle', letters: 'JSCGU', o: {} }],
  porcupine: [{ part: 'quills', letters: 'ILTHEFK', o: { n: 4 } }, { part: 'spines', letters: 'CSO', o: { big: 1.6 } }],
  otter: [{ part: 'tail', letters: 'JSL', o: { big: 1.4, curl: 0.4 } }, { orn: 'ears', o: { ear: 'round', r: 0.08 } }],
  sloth: [{ part: 'hooks', letters: 'JLTIUCF', o: {} }],
  hummingbird: [{ part: 'needle', letters: 'LTFE7JZ', o: { len: 0.8 } }, { part: 'feather', letters: 'IVY' }],
  koala: [{ orn: 'ears', o: { ear: 'fluffy', r: 0.18 } }, { part: 'hooks', letters: 'JL' }],
  snail: [{ part: 'spiral', letters: 'CGSJ', o: { turns: 1.6 } }, { orn: 'ears', o: { ear: 'long', r: 0.04 } }],
  dolphin: [{ part: 'body', letters: 'CJSUG', o: {} }],
  crab: [{ part: 'pincer', letters: 'CUVYG', o: {}, every: true }],
  mammoth: [{ part: 'tusk', letters: 'UV', o: { pair: true }, every: true }, { part: 'tusk', letters: 'CJ', o: {} }, { part: 'trunk', letters: 'JLS', o: {} }],
  // Grid Iron's
  bear: [{ part: 'hooks', letters: 'JLTUF' }, { orn: 'ears', o: { ear: 'round', r: 0.14 } }],
  stag: [{ orn: 'antlers' }],
  wolf: [{ orn: 'ears', o: { ear: 'pointed', r: 0.13 } }, { part: 'tail', letters: 'SJ', o: { big: 2 } }],
  crocodile: [{ part: 'jaws', letters: 'CUVLZ', o: {} }],
  condor: [{ part: 'feather', letters: 'LIFTV' }, { part: 'bill', letters: 'CJ', o: { big: 1.2 } }],
  panther: [{ part: 'slash', letters: 'all' }, { orn: 'ears', o: { ear: 'pointed', r: 0.1 } }],
  scorpion: [{ part: 'stinger', letters: 'JLSC', o: {} }],
  hawk: [{ part: 'feather', letters: 'LIVFT' }, { part: 'bill', letters: 'CG', o: { rev: true, big: 1.1 } }],
  ram: [{ part: 'horn', letters: 'CGSJ', o: {} }, { orn: 'horns', o: {} }],
  shark: [{ part: 'fin', letters: 'all', o: {} }],
  raven: [{ part: 'feather', letters: 'LIVFT' }],
  stallion: [{ part: 'mane', letters: 'SCJ', o: { big: 1.3 } }],
  jackrabbit: [{ orn: 'ears', o: { ear: 'long', r: 0.09 } }],
  rhino: [{ orn: 'horns', o: { h: 0.8 } }, { part: 'tusk', letters: 'JL', o: { dark: true } }],
  bison: [{ orn: 'horns', o: { h: 0.35 } }, { part: 'mane', letters: 'BDP' }],
  gorilla: [{ part: 'hooks', letters: 'MUHN' }],
  boar: [{ part: 'tusk', letters: 'UVCJ', o: { pair: true } }],
  cougar: [{ part: 'slash', letters: 'all' }, { part: 'tail', letters: 'JS', o: { big: 1.5 } }],
  cobra: [{ part: 'wisp', letters: 'SJ' }],
  hornet: [{ part: 'bands', letters: 'all', o: { n: 3 } }, { part: 'stinger', letters: 'JL' }],
  bull: [{ orn: 'horns', o: {} }],
  falcon: [{ part: 'feather', letters: 'LIFT' }, { part: 'bill', letters: 'CG', o: { rev: true } }],
  mallard: [{ part: 'bill', letters: 'TFE7', stroke: 0 }],
  marlin: [{ part: 'needle', letters: 'LTF7', o: { len: 1 } }, { part: 'fin', letters: 'all' }],
  // the House's own: Globall's and DribbleHoops' clubs
  'th.ghost': [{ part: 'wisp', letters: 'BGJSU' }, { orn: 'eyes', o: { r: 0.08 } }],
  'th.dice': [{ part: 'pips', letters: 'all', o: { n: 3 } }],
  'th.pool': [{ part: 'cue', letters: 'ILTHJF' }],
  'th.mask': [{ orn: 'mask' }],
  'th.shark': [{ part: 'fin', letters: 'all' }],
  'th.pips': [{ part: 'pips', letters: 'all', o: { n: 3 } }],
  'th.snakeeyes': [{ orn: 'eyes', o: { r: 0.1 } }, { part: 'pips', letters: 'all', o: { n: 2 } }],
  'th.boxcars': [{ part: 'pips', letters: 'all', o: { n: 6 } }],
  'th.tophat': [{ orn: 'hat' }],
  'th.chip': [{ part: 'chips', letters: 'all', o: { n: 5 } }, { part: 'coin', letters: 'OCGS' }],
  'th.marker': [{ part: 'tail', letters: 'SJ', o: { big: 1.2, curl: 0.3 } }],
  'th.eye': [{ orn: 'eyes', o: { r: 0.12, sep: 0.0 } }],
  'th.vault': [{ part: 'coin', letters: 'OCGBD' }, { part: 'bands', letters: 'all', o: { n: 3 } }],
  'th.slot': [{ part: 'pips', letters: 'all', o: { n: 3 } }, { part: 'coin', letters: 'OCGJ' }],
  'th.ace': [{ part: 'suit', letters: 'all', o: { suit: 'spade' } }],
  'th.rake': [{ part: 'rake', letters: 'ILTJF' }],
  'th.hilo': [{ part: 'arrow', letters: 'IHL', o: {} }],
  'th.joker': [{ orn: 'jester' }],
  'th.horseshoe': [{ part: 'arrow', letters: 'IL', o: {} }],
  'th.cards': [{ part: 'suit', letters: 'all', o: { suit: 'club' } }],
  'th.double': [{ part: 'arrow', letters: 'IL', o: { at: 1 } }, { part: 'suit', letters: 'all', o: { suit: 'heart' } }],
  'th.crown': [{ orn: 'crown' }],
  'th.clover': [{ orn: 'clover' }],
  'th.stack': [{ part: 'chips', letters: 'all', o: { n: 6 } }],
};
// ---- places, by letter: other towns a club could be from, for a studio that wants another letter ----
export const PLACES = {
  A: ['Arcade', 'Amber', 'Alder'], B: ['Boardwalk', 'Bayou', 'Brass'], C: ['Copper', 'Coral', 'Cascade'], D: ['Driftwood', 'Dune', 'Derby'], E: ['Ember', 'Eastgate', 'Elm Row'],
  F: ['Foundry', 'Fairway', 'Ferris'], G: ['Gilded', 'Gaslamp', 'Greystone'], H: ['Highline', 'Harrow', 'Hollow'], I: ['Ironside', 'Isle', 'Inlet'], J: ['Juniper', 'Jetty', 'Jubilee'],
  K: ['Keystone', 'Kingsway', 'Kettle'], L: ['Lagoon', 'Lamplight', 'Larkspur'], M: ['Marquee', 'Mill Race', 'Mirage'], N: ['Northgate', 'Nightfall', 'Narrows'], O: ['Oasis', 'Old Pier', 'Overlook'],
  P: ['Pier', 'Palisade', 'Pinewood'], Q: ['Quarry', 'Quayside', 'Quill'], R: ['Riverside', 'Rampart', 'Redstone'], S: ['Silver', 'Starlight', 'Sandbar'], T: ['Tinsel', 'Tidewater', 'Tollgate'],
  U: ['Uptown', 'Upland', 'Union'], V: ['Vista', 'Vale', 'Valley'], W: ['Wharf', 'Westgate', 'Windmill'], Y: ['Yardley', 'Yarrow', 'Yuma'], Z: ['Zenith', 'Zephyr', 'Zinc'], 7: ['Seven Mile', 'Sevens', 'Seventh'],
};

// ---- the studios: their principles, written (shown with every mark they make), and their ways ----
// hand: their letters (letterforms.js HANDS); grounds: what they put behind a mark (or none); colours: how many of
// the club's they use; keyline: what goes round their marks; view: the animal as they draw it; frame: their way with
// a letter; prefers: the kinds of letter-work they reach for first
export const STUDIOS = {
  varsity: { name: 'Varsity Works', hand: 'varsity', view: 'body', colours: 3, keyline: 'double', grounds: ['shield', 'none'],
    principles: ['The letter comes first and is the biggest thing in the mark.', 'Heavy slab letters, always keylined twice: the ground colour, then the trim.', 'Three colours, used flat; no gradients, no thin lines.', 'The animal at full stretch, never a cameo.'] },
  pro: { name: 'Proline', hand: 'pro', view: 'front', colours: 2, keyline: 'heavy', grounds: ['none'],
    principles: ['No badge, ever: the mark is its own shape.', 'Everything leans forward; ends are cut to a point.', 'One heavy keyline in the ground colour.', 'Aggression over charm: the animal\'s weapon (claw, horn, tusk, fin) is the letter.'] },
  heritage: { name: 'Heritage & Co.', hand: 'heritage', view: 'side', colours: 2, keyline: 'none', grounds: ['roundel'],
    principles: ['Restraint: two colours, thin lines, plenty of room.', 'A roundel with a fine ring; the place and the name round it in Roman capitals.', 'Symmetry where it can be had.', 'The animal side on, as on an old coin.'] },
  comic: { name: 'Splash Studio', hand: 'comic', view: 'front', colours: 3, keyline: 'black', grounds: ['burst', 'none'],
    principles: ['Fat, round, bouncy letters with a black outline on everything.', 'A burst behind, not a badge.', 'Exaggerate the one thing everyone knows about the animal.', 'The face on, with character.'] },
  script: { name: 'Banner & Script', hand: 'script', view: 'body', colours: 3, keyline: 'ground', grounds: ['banner', 'none'],
    principles: ['The ball club\'s way: a leaning script with a tail that sweeps back under.', 'The animal\'s part is the tail of the letter.', 'Banners and underlines, never shields.', 'The animal in action, over the words.'] },
  deco: { name: 'Deco House', hand: 'deco', view: 'front', colours: 3, keyline: 'none', grounds: ['octagon'],
    principles: ['Symmetry, steps and hairlines against heavy stems.', 'Octagons and bands; gold on the dark.', 'Pick letters that sit square (A H M O U V W X Y).', 'The face on, as a medallion.'] },
  frontier: { name: 'Frontier Signs', hand: 'frontier', view: 'side', colours: 2, keyline: 'none', grounds: ['plank'],
    principles: ['Painted-sign letters, flared at the ends.', 'A plank and a star; earthy colours.', 'The animal side on, like a brand burnt in.', 'Words in a western face.'] },
  guild: { name: 'Old Guild', hand: 'guild', view: 'side', colours: 2, keyline: 'none', grounds: ['crest'],
    principles: ['Heraldry: a crest, colour on metal, metal on colour.', 'A broad-nib letter with pointed flares.', 'The letter behind the animal, as a charge on a field.', 'Nothing cute.'] },
  block: { name: 'Blockhaus', hand: 'block', view: 'body', colours: 2, keyline: 'none', grounds: ['hexagon', 'none'],
    principles: ['Geometry: even, heavy strokes cut square.', 'Take away, don\'t add: the animal is cut into the letter (stripes, pips, bands) where it can be.', 'Flat, two colours, no outline.', 'A hexagon or nothing.'] },
  tube: { name: 'Tubeworks', hand: 'neon', view: 'body', colours: 3, keyline: 'glow', grounds: ['night'],
    principles: ['The House\'s own: every line a neon tube, even and round-ended, a line down its middle.', 'Night behind it, always.', 'Two tube colours and the glow.', 'The animal drawn as an outline, as a sign would bend it.'] },
};
export const STUDIO_IDS = Object.keys(STUDIOS);

// ---- a club's letters to try: its own, its two together, and the animal's best others (with a town for each) ----
export function lettersFor(tm, subject) {
  const own = up(tm.place || tm.name)[0], nick = up(tm.nick || '')[0], recipes = SUBJECTS[subject] || [], out = [{ str: own, place: null }];
  if (nick && nick !== own) out.push({ str: own + nick, place: null });
  const pool = recipes.filter((r) => r.letters && r.letters !== 'all').flatMap((r) => [...r.letters]);
  for (const c of pool) if (!out.some((x) => x.str === c) && PLACES[c] && out.length < 7) out.push({ str: c, place: PLACES[c][(tm.key?.length ?? 0) % PLACES[c].length] });
  // (a thing that suits any letter, or too few letters yet: the name's own initial, then the letters that hold a mark best)
  if (nick && !out.some((x) => x.str === nick)) out.push({ str: nick, place: null, nick: true });
  for (const c of 'HMUAOWV') if (out.length < 7 && !out.some((x) => x.str === c)) out.push({ str: c, place: PLACES[c][(tm.key?.length ?? 0) % PLACES[c].length] });
  return out;
}
// the parts a subject gives a letter (or two): its own part on the letter it suits, else a part for any letter, and
// its ornaments
export function partsFor(subject, str, variant = 0) {
  const R = SUBJECTS[subject] || [], chars = [...str], parts = [], orn = [];
  chars.forEach((c, ch) => { const fits = R.filter((r) => r.part && (r.letters === 'all' || r.letters.includes(c))), r = fits[variant % Math.max(1, fits.length)];
    if (r && (ch === 0 || r.every || chars.length > 1)) parts.push({ ch, part: r.part, ...(r.stroke != null ? { stroke: r.stroke } : {}), ...(r.o || {}) }); });
  for (const r of R) if (r.orn && orn.length < 1) orn.push({ kind: r.orn, ...(r.o || {}) });
  return { parts, orn };
}

// ---- each studio's marks for a club: its symbol, its words (the name and the town), its two letters, its letters ----
// (Tubeworks bends its tubes in the club's lighter colours: the brightest of the three first)
const lum = light;
// (the words' and letters' ink: the club's first colour, unless it is too pale to read on a pale ground)
const inkOf = (col) => (lum(col?.p) > 0.72 ? (lum(col?.s) < lum(col?.a) ? 's' : 'a') : 'p');
const tubes = (col) => { const lt = (h) => { const n = parseInt(String(h || '#888888').slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); }; return ['p', 'a', 's'].sort((a, b) => lt(col?.[b]) - lt(col?.[a])); };
// GT-6m the symbol: the studio's own drawing of the club's animal or thing (drawn.js), alone, in up to four of the
// club's tones; the variant, colourway and line the studio's critique kept (marklib.js SYMBOLS), else its first
export function studioSymbol(studio, tm, HOUSES, col, pick) {
  const [v, tones, line] = pick || SYMBOLS[tm.key]?.[studio] || [0, null, 0], H = DRAW_HANDS[studio] || {}, t = tones || tonesFor(col || {}, studio, variantOf(studio, v).pal, tm.mascot), ln = line ?? H.line ?? 0;
  return [L('draw', { studio, id: tm.mascot, v, tones: t, size: 0.94, ...(ln ? { line: ln, lineFill: t[3] } : {}) })];
}
// a studio's way with type and with a letter, with nothing behind it: its face, how it sits, its lines and shadows
const TYPE = {
  varsity: { font: 'graduate', arc: 1.1, track: 0.05, lines: [['s', 0.06], ['a', 0.03]] },
  pro: { font: 'didact', skew: -14, track: 0.02, lines: [['s', 0.035]] },
  heritage: { font: 'cinzel', track: 0.16, lines: [] },
  comic: { font: 'bangers', r: -6, track: 0.03, lines: [['k', 0.03]], shadow: ['k', 0.025, 0.03] },
  script: { font: 'lobster', r: -7, track: 0.01, lines: [['s', 0.025]], tail: true },
  deco: { font: 'limelight', track: 0.24, lines: [['s', 0.012]] },
  frontier: { font: 'rye', arc: 0.8, track: 0.05, lines: [], shadow: ['s', 0.018, 0.022] },
  guild: { font: 'pirata', track: 0.03, lines: [['k', 0.012]] },
  block: { font: 'bungee', track: 0.02, lines: [], shadow: ['s', 0.03, 0.03], depth: 3 },
  tube: { font: 'didact', track: 0.1, lines: [['t2', 0.014]] },
};
const dressed = (studio, base, col) => { const T = TYPE[studio] || TYPE.varsity, [t1, t2] = tubes(col), k = (c) => (c === 't1' ? t1 : c === 't2' ? t2 : c), out = [];
  if (T.shadow) for (let i = T.depth || 1; i >= 1; i--) out.push({ ...base, x: base.x + T.shadow[1] * i / (T.depth || 1), y: base.y + T.shadow[2] * i / (T.depth || 1), fill: k(T.shadow[0]), detail: k(T.shadow[0]) });
  T.lines.forEach(([c, w], i) => out.push({ ...base, line: w, lineFill: k(c), ...(i < T.lines.length - 1 ? { fill: k(c), detail: k(c) } : {}) }));
  if (!T.lines.length) out.push(base); return out; };
// a word (the club's name, or its town) in the studio's type
export function studioWord(studio, tm, which, col) {
  const T = TYPE[studio] || TYPE.varsity, str = which === 'city' ? (tm.place || tm.name) : (tm.nick || tm.name), up1 = studio === 'script' ? str : up(str), [t1] = tubes(col);
  const base = L('text', { str: up1, font: T.font, size: 0.22, y: 0.5, track: T.track, fit: 0.94, ...(T.arc && up1.length > 3 ? { arc: T.arc } : {}), ...(T.skew ? { skew: T.skew } : {}), ...(T.r ? { r: T.r } : {}), fill: studio === 'tube' ? t1 : inkOf(col) });
  const out = dressed(studio, base, col); if (T.tail) out.push(L('shape', { id: 'swoosh', w: 0.9, h: 0.22, y: 0.66, r: T.r, fill: 's' })); return out;
}
// the letter (or two): the club's (or one tried) in the studio's hand, the animal's part in it
export function studioLetter(studio, tm, { str, variant = 0 } = {}, col) {
  const S = STUDIOS[studio], { parts, orn } = partsFor(tm.mascot, str, variant), two = str.length > 1, [t1, t2] = tubes(col);
  const base = L('letter', { str, hand: S.hand, parts, orn, fill: studio === 'tube' ? t1 : 'p', detail: studio === 'tube' ? t2 : studio === 'comic' ? 'w' : 'a', ...(two ? { second: studio === 'tube' ? t2 : 'd' } : {}), size: 0.9 });
  return dressed(studio, base, col);
}
// every mark a studio makes for a club: [{ id, studio, kind: 'symbol' | 'word' | 'letter', str, place, layers }]
// (its two letters: the town's and the name's, the animal in them; then the letters it tried)
export const duoOf = (tm) => up(tm.place || tm.name)[0] + up(tm.nick || '')[0];
export function studioMarks(studio, tm, HOUSES, col) {
  const out = [{ id: `${studio}/${tm.key}/symbol`, studio, kind: 'symbol', team: tm.key, layers: studioSymbol(studio, tm, HOUSES, col) }];
  for (const w of ['nick', 'city']) out.push({ id: `${studio}/${tm.key}/word/${w}`, studio, kind: 'word', team: tm.key, str: w, layers: studioWord(studio, tm, w, col) });
  const duo = duoOf(tm), tried = lettersFor(tm, tm.mascot); if (duo.length === 2 && !tried.some((x) => x.str === duo)) tried.splice(1, 0, { str: duo, place: null });
  tried.forEach(({ str, place }) => out.push({ id: `${studio}/${tm.key}/letter/${str}`, studio, kind: 'letter', team: tm.key, str, place, layers: studioLetter(studio, tm, { str }, col) }));
  return out;
}
// a mark by its id ('studio/team key/symbol', '…/word/nick' or '…/word/city', '…/letter/S'), drawn from the club it
// was made for (a word spells the name of the club wearing it, if one is given)
export function markById(id, MARKED, HOUSES, coloursOf, wearer) {
  const [studio, key, kind, n] = String(id).split('/'), tm = MARKED.find((x) => x.key === key); if (!tm || !STUDIOS[studio]) return null; const col = coloursOf(key);
  if (kind === 'symbol') return { colours: col, layers: studioSymbol(studio, tm, HOUSES, col) };
  if (kind === 'word') return { colours: col, layers: studioWord(studio, wearer || tm, n === 'city' ? 'city' : 'nick', col) };
  return { colours: col, layers: studioLetter(studio, tm, { str: String(n || up(tm.place)[0]) }, col) }; // (the letters it was made with, whatever the club is called now)
}
