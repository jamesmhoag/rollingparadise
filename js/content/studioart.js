// GT-6n the studios' symbols at full size. Each studio designs every club's symbols at 512 × 512, in its own palette,
// to its written brief (docs/STUDIO-BRIEFS.md): five marks a set (the subject in action; its head close up, in
// profile or head on; the club's letter in its theme; the letter with the subject in it; the club's two letters), in three batches (1: the club's own; 2:
// the studio's own pick of subject for the town; 3: the club's subject for another town of the studio's choosing).
// No words: the name and the town are put on in the Logo maker. Each set is its own file
// (assets/studioart/b<batch>/<CLUB>.json, written by tools/studio-art.mjs from the studios' SVGs), fetched when it is
// looked at, so the game carries none of it until a club wears one: given to a club, the mark is copied whole into
// the club's own (LOGOS), its drawing with it. A mark is one 'art' layer placed exactly where the studio drew it in
// its 512 square, so nothing the studio drew is ever cut off or moved.
export const KINDS = ['action', 'head', 'theme', 'subject', 'dual']; // (9 Dec, owner: the subject in action AND its head close up, as two marks)
export const BATCHES = [1, 2, 3];
export const BOX = 512, MARGIN = 16;
export const INKS = ['p', 's', 'a', 'w', 'k', 'e'];

// a set's mark (its drawing: { parts: [[d, ink] …], b: [x0, y0, x1, y1] in the 512 box }) as a mark spec
export function studioArtSpec(set, kind, id) {
  const m = set?.marks?.[kind]; if (!m) return null; const [x0, y0, x1, y1] = m.b;
  return { own: true, colours: { ...set.palette }, studioSet: id, layers: [{ k: 'art', id, art: { box: [BOX, BOX], parts: m.parts }, x: (x0 + x1) / 2 / BOX, y: (y0 + y1) / 2 / BOX, size: Math.max(x1 - x0, y1 - y0) / BOX, r: 0, fill: 'p' }] };
}
export const artId = (batch, club, studio, kind) => `b${batch}/${club}/${studio}/${kind}`;

// ---- fetched when looked at (the browser), once each ----
const SETS = new Map();
let INDEX = null;
export function studioIndex(onLoad) {
  if (INDEX) return INDEX; if (INDEX === null && typeof fetch === 'function') { INDEX = false; fetch('assets/studioart/index.json').then((r) => (r.ok ? r.json() : {})).then((j) => { INDEX = j; onLoad?.(); }).catch(() => { INDEX = {}; onLoad?.(); }); }
  return null;
}
// a club's sets in a batch: { studio: set } or null while it comes
export function studioSets(batch, club, onLoad) {
  const k = `${batch}/${club}`; if (SETS.has(k)) return SETS.get(k);
  SETS.set(k, null); if (typeof fetch === 'function') fetch(`assets/studioart/b${batch}/${club}.json`).then((r) => (r.ok ? r.json() : {})).then((j) => { SETS.set(k, j); onLoad?.(); }).catch(() => { SETS.set(k, {}); onLoad?.(); });
  return null;
}
export const putSets = (batch, club, j) => SETS.set(`${batch}/${club}`, j); // (the checks, read from disk)

// the studios' moods (docs/STUDIO-BRIEFS.md, second direction), shown in the Logo maker's review
export const STUDIO_MOOD = {
  varsity: 'Proud, tough, traditional: collegiate primaries, double keylines, snarling mascots and block letters.',
  pro: 'Fast, modern, aggressive: a tight palette with a hot accent, sculpted facets, italic slab letters.',
  heritage: 'Timeless and dignified: muted classics, refined shading, Roman capitals, power in reserve.',
  comic: 'Joyful and loud: bright colour, glossy round forms, big personality, fat bouncy letters.',
  script: 'Nostalgic Americana: ballpark colours, motion, tail scripts and swashes.',
  deco: 'Glamorous and metropolitan: metals on jewel grounds, symmetry and sunrays, deco capitals.',
  frontier: 'Rugged and outdoors: earth tones, carved texture, western and ranch-brand letters.',
  guild: 'Ceremonial heraldry: tinctures, shields and charges, blackletter, fierce attitudes.',
  block: 'Clever and reduced: flat contrast, geometric simplification, negative-space ideas.',
  tube: 'Electric nightlife: neon and chrome on night, cinematic glow, retro-futurist speed.',
};
