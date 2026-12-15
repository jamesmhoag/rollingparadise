// The clubs' marks across the four leagues (docs/GRIDIRON.md GT-6i … GT-6l): the teams' fixed keys and their
// changeable names and letters, the small versions turned off only by hand, letters drawn with the animal in them, the
// studios' marks and their notes, and any mark given to any club.
import * as D from '../js/data.js';
import { MARKED, LOGOS, logoSpec, logoMask, studioMark, HOUSES } from '../js/content/gridlogos.js';
import { letterParts, LETTERS, HANDS, PART_IDS, ORN_IDS } from '../js/content/letterforms.js';
import { STUDIOS, STUDIO_IDS, SUBJECTS, studioMarks } from '../js/content/studios.js';
import { PICKS, MARK_NOTES, NOTE_CODES, SYMBOLS } from '../js/content/marklib.js';
import { DRAWN_SUBJECTS, HANDS as DRAW_HANDS } from '../js/content/drawn.js';
import { duoOf } from '../js/content/studios.js';
import { MASCOT_ART } from '../js/content/logoart.js';
import { CLUBS } from '../js/content/clubs.js';
import { HOOPS } from '../js/content/hoopteams.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');

// the four leagues' teams, each by a key of its own (Globall's and DribbleHoops' codes are the others', so theirs are GL_, DH_)
const keys = MARKED.map((x) => x.key);
// (counted from the leagues' own lists, so a league that grows is checked as it is, not held to an old count)
import { GRID as GRID_TEAMS } from '../js/content/gridteams.js';
import { TEAMS as KB_LIST } from '../js/content/teams.js';
import { HOME_CLUBS as GL_LIST } from '../js/content/clubs.js';
const LEAGUE_SIZE = { gridiron: GRID_TEAMS.length, kickball: KB_LIST.length, globall: GL_LIST.length, dribblehoops: HOOPS.length };
ok(MARKED.length === Object.values(LEAGUE_SIZE).reduce((a, n) => a + n, 0) && new Set(keys).size === MARKED.length && Object.entries(LEAGUE_SIZE).every(([l, n]) => n > 0 && MARKED.filter((x) => x.league === l).length === n) && keys.every((k) => LOGOS[k]), 'GT-6l every club of the four leagues has a key of its own and a mark');
ok(CLUBS.every((c) => c.mascot?.startsWith('th.') && MASCOT_ART[c.mascot]) && HOOPS.every((c) => c.mascot?.startsWith('th.') && MASCOT_ART[c.mascot]), 'GT-6l Globall\'s and DribbleHoops\' clubs each have a symbol of the House\'s own (dice, chips, cards …)');
ok(CLUBS.find((c) => c.code === 'LUN')?.nick === 'Snake Eyes' && HOOPS.find((c) => c.code === 'LAG')?.nick === 'Lucky Sevens', 'GT-6l a name of two words is the club\'s name, not its last word');
// the club's letters (its code) changed in Build mode: shown everywhere, its key and its mark unchanged
{ const tm = CLUBS.find((c) => c.key === 'GL_LUN'); D.setPath('CLUB_NAMES.GL_LUN', { abbr: 'SNK' }); const code = tm.code, mk = logoSpec(tm); D.setPath('CLUB_NAMES.GL_LUN', null);
  ok(code === 'SNK' && tm.code === 'LUN' && tm.key === 'GL_LUN' && mk.layers?.length, 'GT-6l a club\'s letters changed: shown at once, its key and its mark kept'); }
// GT-6i nothing is left out small unless its owner turned it off
ok(MARKED.every((x) => (logoSpec(x).layers || []).every((L) => !L.hide && !L.from)), 'GT-6i no mark has anything turned off at a small size unless its owner did it');
// GT-6k every letter drawn in every hand; every part and ornament draws on a letter that suits it
ok(LETTERS.every((c) => Object.keys(HANDS).every((hd) => letterParts({ str: c, hand: hd }).some(([p, k]) => k === 'f' && p.length))), 'GT-6k every letter in every studio\'s hand');
{ const bad = PART_IDS.filter((p) => !letterParts({ str: 'J', hand: 'varsity', parts: [{ part: p }] }).some(([ps]) => ps.length)), badO = ORN_IDS.filter((o) => !letterParts({ str: 'H', hand: 'block', orn: [{ kind: o }] }).some(([ps]) => ps.length));
  ok(!bad.length && !badO.length, `GT-6k every animal's part and ornament draws (${[...bad, ...badO].join(', ')})`); }
ok(letterParts({ str: 'SD', hand: 'varsity' }).some(([, k]) => k === 'x'), 'GT-6k two letters drawn one through the other, a gap cut where they cross');
// GT-6l the studios: their principles written, a symbol and letters from each for every club, the picks noted
ok(STUDIO_IDS.length >= 10 && STUDIO_IDS.every((s) => STUDIOS[s].principles.length >= 3 && STUDIOS[s].name && HANDS[STUDIOS[s].hand]), 'GT-6l ten studios, each with its principles written');
ok(MARKED.every((tm) => SUBJECTS[tm.mascot]), 'GT-6l every club\'s animal or thing says what it gives a letter');
{ let bad = 0; for (const tm of MARKED) for (const st of STUDIO_IDS) { const ms = studioMarks(st, tm, HOUSES); if (!ms.some((m) => m.kind === 'symbol') || ms.filter((m) => m.kind === 'letter').length < 3) bad++; }
  ok(!bad, `GT-6l every studio makes a symbol and three letters or more for every club (${bad} short)`); }
ok(MARKED.every((tm) => STUDIO_IDS.every((st) => PICKS[tm.key]?.[st] && MARK_NOTES[PICKS[tm.key][st]] && studioMark(PICKS[tm.key][st])?.layers?.length)), 'GT-6l each club has a letter picked from each studio, with its score and notes (run tools/studios.mjs)');
ok(MARKED.every((tm) => new Set(STUDIO_IDS.map((st) => { const L = studioMark(PICKS[tm.key][st]).layers.find((x) => x.k === 'letter'); return `${L.str}:${JSON.stringify(L.parts)}`; })).size >= 6), 'GT-6l a club\'s picks are mostly different letters or different parts, studio to studio');
ok(NOTE_CODES.every((c) => named(`logo.note.${c}`)) && STUDIO_IDS.every((s) => named(`logo.tpl.${s}`) || s === 'tube'), 'GT-6l the notes have their words');
// GT-6m each studio draws its own symbol: nothing behind it, its own drawing in up to four tones, kept by its critique;
// the name, the town and the two letters in its type, with no badge
ok(STUDIO_IDS.every((st) => DRAW_HANDS[st]) && ['lion', 'mammoth', 'flamingo', 'crab', 'panda', 'th.ghost'].every((s) => DRAWN_SUBJECTS.includes(s)), 'GT-6m every studio has a hand, and the first subjects are drawn');
ok(MARKED.every((tm) => STUDIO_IDS.every((st) => { const k = SYMBOLS[tm.key]?.[st], sp = studioMark(`${st}/${tm.key}/symbol`); return k && /^[psawk]{4}$/.test(k[1]) && sp.layers.length === 1 && sp.layers[0].k === 'draw' && MARK_NOTES[`${st}/${tm.key}/symbol`]; })), 'GT-6m every club has a symbol from every studio, drawn alone and judged (run tools/studios.mjs)');
{ const tm = MARKED.find((x) => x.key === 'ROY'), m = logoMask(studioMark('varsity/ROY/symbol'), 24), shapes = (id) => studioMark(id, tm).layers.filter((L) => L.k === 'shape' && L.id !== 'swoosh').length;
  ok(m.some((c) => c) && STUDIO_IDS.every((st) => !shapes(`${st}/ROY/symbol`) && !shapes(`${st}/ROY/word/nick`) && !shapes(`${st}/ROY/word/city`) && !shapes(`${st}/ROY/letter/${duoOf(tm)}`)), 'GT-6m the symbol, the name, the town and the two letters have nothing behind them');
  ok(new Set(STUDIO_IDS.map((st) => JSON.stringify(logoMask(studioMark(`${st}/ROY/symbol`), 24)))).size === STUDIO_IDS.length, 'GT-6m no two studios\' symbols for a club are the same'); }
// any mark to any club: a line in MARK_OF, nothing else
{ const tm = HOOPS.find((c) => c.key === 'DH_NEO'), id = PICKS.BRN.pro; D.setPath('MARK_OF.DH_NEO', id); const mk = logoSpec(tm); D.setPath('MARK_OF.DH_NEO', null);
  ok(mk === studioMark(id) && logoSpec(tm) !== mk && logoMask(mk, 24).some(Boolean), 'GT-6l a Kickball club\'s mark given to a DribbleHoops club, and taken back'); }

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log(`ok, the marks: ${MARKED.length} clubs in four leagues, ${STUDIO_IDS.length} studios, every letter in every hand, any mark to any club`);
