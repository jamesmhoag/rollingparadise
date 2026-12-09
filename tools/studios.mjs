// GT-6l the studios at work: every studio's marks for every club (content/studios.js), each held up to its studio's
// principles and the trade's, with notes; the best of each studio's letters picked for each club; written to
// js/content/marklib.js (MARK_NOTES: { id: [score, note codes …] }, PICKS: { club key: { studio: letter id } }).
// Nothing is thrown away: every mark stays in the library, the notes say what holds up and what doesn't.
//   RP_CONTENT=stock node tools/studios.mjs           → writes js/content/marklib.js and prints the review
//   RP_CONTENT=stock node tools/studios.mjs --sheet   … and a review page, tools/out/studios.html
// The checks (the trade's, the studios', and the owner's own critiques):
//   letter    the letter still reads as itself: most of the plain letter's ink is still there with the animal in it
//   part      the animal's part is the letter (a stroke made into it), not stuck on; or cut into it; or an ornament
//   reads     the part is big enough to read as the animal (not a C with a nub on it)
//   small     it holds up at 24 and 11 pixels: few specks (one or two pixel islands) left when it is drawn that small
//   contrast  its colours stand off each other
//   fit       the studio's own principles: the letters it likes, the parts it reaches for
//   own       not the same as another studio's mark for the club (the same letter with the same part)
import { writeFileSync, mkdirSync } from 'node:fs';
import { MARKED, HOUSES, coloursOf, logoMask, logoSvg, lightOf } from '../js/content/gridlogos.js';
import { STUDIOS, STUDIO_IDS, studioMarks, partsFor } from '../js/content/studios.js';
import { letterParts, HANDS } from '../js/content/letterforms.js';
import { fill, bounds } from '../js/content/vector.js';

// (the studios' leanings: the parts each reaches for, the letters each likes)
const LIKES = {
  pro: { parts: ['pincer', 'claw', 'horn', 'tusk', 'fin', 'stinger', 'jaws', 'slash', 'trunk'] },
  script: { parts: ['tail', 'neck', 'needle', 'body', 'tentacle', 'wisp', 'trunk', 'spiral', 'stinger'] },
  comic: { parts: ['tail', 'body', 'tentacle', 'mane', 'spines', 'pincer', 'hooks'] },
  heritage: { parts: ['feather', 'neck', 'tusk', 'horn', 'spiral', 'needle'] },
  deco: { letters: 'AHIMOTUVWXY', parts: ['bands', 'stripes', 'tusk', 'feather'] },
  frontier: { parts: ['horn', 'tail', 'mane', 'cue', 'arrow', 'hooks'] },
  guild: { parts: ['mane', 'horn', 'pincer', 'claw', 'feather', 'tusk'] },
  block: { parts: ['stripes', 'pips', 'bands', 'slash', 'coin', 'chips'] },
  tube: { parts: ['neck', 'tail', 'spiral', 'wisp', 'cue', 'tentacle', 'needle', 'body'] },
  varsity: { parts: [] },
};
const CUTS = ['stripes', 'pips', 'bands', 'slash', 'coin'], OWN = ['tail', 'body', 'pincer', 'claw', 'tusk', 'trunk', 'horn', 'tentacle', 'neck', 'quills', 'feather', 'bill', 'wisp', 'cue', 'paddle', 'mane', 'spines', 'hooks', 'needle', 'spiral', 'jaws', 'stinger', 'chips', 'streak'];
// raster of parts in the letter's own units (for comparing a letter with and without its animal)
function ink(parts, box, n = 72) { const map = (ps) => ps.map((p) => p.map(([x, y]) => [(x - box[0]) / (box[2] - box[0]), (y - box[1]) / (box[3] - box[1])])), on = new Uint8Array(n * n);
  for (const [ps, k] of parts) { const m = fill(map(ps), n); for (let i = 0; i < m.length; i++) if (m[i]) on[i] = k === 'x' ? 0 : 1; } return on; }
// islands of the mark's own colours (not its ground) of a pixel or two, at a size
function specks(mask, n) { const seen = new Uint8Array(n * n); let small = 0;
  for (let i = 0; i < n * n; i++) { if (!mask[i] || seen[i]) continue; const c = mask[i], st = [i]; seen[i] = 1; let size = 0; while (st.length) { const j = st.pop(); size++; const x = j % n, y = (j / n) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + dx, v = y + dy, k = v * n + u; if (u >= 0 && v >= 0 && u < n && v < n && !seen[k] && mask[k] === c) { seen[k] = 1; st.push(k); } } } if (size <= 2) small++; }
  return small; }
function review(m, col) {
  const notes = [], spec = { colours: col, layers: m.layers }; let score = 50;
  const s24 = specks(logoMask(spec, 24), 24), s11 = specks(logoMask(spec, 11), 11); score -= Math.min(20, s24 + s11 * 0.5); if (s24 > 10) notes.push('small-busy'); else if (s24 <= 2 && s11 <= 3) { notes.push('small-clean'); score += 6; }
  const cols = [...new Set(m.layers.flatMap((L) => [L.fill, L.lineFill, L.detail].filter(Boolean)))].map((k) => col[k] || (k === 'w' ? '#f4f1e6' : k === 'k' ? '#16161a' : null)).filter(Boolean), lt = cols.map(lightOf).sort((a, b) => a - b);
  if (lt.length > 1 && lt[lt.length - 1] - lt[0] < 0.3) { notes.push('low-contrast'); score -= 10; }
  if (m.kind === 'letter') { const L = m.layers.find((x) => x.k === 'letter'), S = STUDIOS[m.studio], likes = LIKES[m.studio] || {};
    const plain = letterParts({ ...L, parts: [], orn: [] }), dressed = letterParts(L), box = bounds(dressed.filter(([, k]) => k !== 'x').flatMap(([p]) => p)), a = ink(plain, box), b = ink(dressed, box);
    let pa = 0, kept = 0, extra = 0; for (let i = 0; i < a.length; i++) { if (a[i]) { pa++; if (b[i]) kept++; } else if (b[i]) extra++; }
    const keep = kept / Math.max(1, pa), grow = extra / Math.max(1, pa), parts = L.parts || [], own = parts.some((q) => OWN.includes(q.part)), cut = parts.some((q) => CUTS.includes(q.part));
    if (keep < 0.72) { notes.push('letter-lost'); score -= 18; } else if (keep > 0.9) score += 4;
    // (a letter clogged into a blob reads as nothing: how much of its own box the ink fills, against the plain letter's)
    let ib = 0, ip = 0; for (let i = 0; i < b.length; i++) { if (b[i]) ib++; if (a[i]) ip++; } const fillB = ib / b.length;
    if (fillB > 0.62 && ib > ip * 1.25) { notes.push('clogged'); score -= 16; }
    if (own) { notes.push('part-is-letter'); score += 16; } else if (cut) { notes.push('part-cut'); score += 8; } else if ((L.orn || []).length) { notes.push('part-ornament'); score += 2; } else { notes.push('no-part'); score -= 16; }
    if ((own || cut) && grow < 0.12 && !cut) { notes.push('part-faint'); score -= 10; } else if (grow > 1.6) { notes.push('part-swamps'); score -= 8; }
    if (parts.some((q) => (likes.parts || []).includes(q.part))) { notes.push('studio-likes-part'); score += 8; }
    if (likes.letters) { if ([...m.str].every((c) => likes.letters.includes(c))) { notes.push('studio-likes-letter'); score += 6; } else score -= 4; }
    if (m.str.length > 1) { notes.push('two-letters'); score += 2; }
    if (m.place) notes.push('new-place'); }
  return [Math.round(score), notes];
}
const NOTES = {}, PICKS = {}, lines = [];
for (const tm of MARKED) {
  const col = coloursOf(tm.key), chosen = []; PICKS[tm.key] = {};
  for (const st of STUDIO_IDS) {
    const ms = studioMarks(st, tm, HOUSES, col); let best = null;
    for (const m of ms) { const [sc, nt] = review(m, col); NOTES[m.id] = [sc, ...nt]; if (m.kind === 'letter' && (!best || sc > best[0])) best = [sc, m]; }
    // (each studio its own: a letter with the same part another studio already took for this club counts for much less,
    // the same letter for a little less; so the picks spread, and the note says where one gave way)
    if (best) { const sig = (m) => `${m.str}:${JSON.stringify(m.layers.find((x) => x.k === 'letter')?.parts?.map((q) => q.part))}`, taken = chosen.map(sig), letters = chosen.map((m) => m.str);
      const worth = (m) => NOTES[m.id][0] - (taken.includes(sig(m)) ? 40 : 0) - (letters.includes(m.str) ? 12 : 0), cand = ms.filter((m) => m.kind === 'letter').sort((a, b) => worth(b) - worth(a))[0];
      if (cand.id !== best[1].id) { NOTES[best[1].id].push('same-as-another'); NOTES[cand.id].push('picked-to-differ'); best = [NOTES[cand.id][0], cand]; }
      PICKS[tm.key][st] = best[1].id; chosen.push(best[1]); }
  }
  lines.push(`${tm.name.padEnd(28)} ${STUDIO_IDS.map((s) => `${s}:${PICKS[tm.key][s].split('/').pop()}(${NOTES[PICKS[tm.key][s]][0]})`).join(' ')}`);
}
// (kept: the notes on each club's symbols and picked letters, as codes; the rest are drawn again on asking)
const CODES = [...new Set(Object.values(NOTES).flatMap(([, ...n]) => n))].sort(), keep = new Set(Object.values(PICKS).flatMap((p) => Object.values(p)));
for (const id of Object.keys(NOTES)) if (id.includes('/symbol')) keep.add(id);
const packed = Object.fromEntries([...keep].map((id) => [id, [NOTES[id][0], ...NOTES[id].slice(1).map((n) => CODES.indexOf(n))]]));
const body = `// GT-6l the studios' library: each club's symbol and picked letter from each studio, their scores and notes (note\n// codes: NOTE_CODES, text: logo.note.*), written by tools/studios.mjs: run it again after changing the studios, the\n// subjects or the letters\nexport const NOTE_CODES = ${JSON.stringify(CODES)};\nexport const MARK_NOTES = ${JSON.stringify(packed)};\nexport const PICKS = ${JSON.stringify(PICKS)};\n`;
writeFileSync(new URL('../js/content/marklib.js', import.meta.url), body);
console.log(lines.join('\n')); console.log(Object.keys(NOTES).length, 'marks;', (body.length / 1024).toFixed(0), 'KB');
if (process.argv.includes('--sheet')) {
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true }); let h = '<html><body style="font:11px system-ui;background:#f3f0e8"><table style="border-collapse:collapse">';
  for (const tm of MARKED) { h += `<tr><td><b>${tm.name}</b></td>${STUDIO_IDS.map((st) => { const col = coloursOf(tm.key), ms = studioMarks(st, tm, HOUSES, col), pk = ms.find((m) => m.id === PICKS[tm.key][st]); return `<td style="background:#fff;border:1px solid #ddd;text-align:center">${logoSvg({ colours: col, layers: ms[0].layers }, 56)}${logoSvg({ colours: col, layers: pk.layers }, 56)}<br>${pk.str}${pk.place ? ` (${pk.place})` : ''}</td>`; }).join('')}</tr>`; }
  writeFileSync(new URL('./out/studios.html', import.meta.url), h + '</table></body></html>'); }
