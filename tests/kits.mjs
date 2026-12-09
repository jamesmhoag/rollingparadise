// The clubs' kits (docs/GRIDIRON.md GT-4d): Build mode's changes read through to every league's clubs, the patterns,
// the print where the kit puts it, and the Kit maker's pictures at the TV's sizes.
import * as D from '../js/data.js';
import { MARKED } from '../js/content/gridlogos.js';
import { KIT_PATTERNS, PRINT_DEFAULTS } from '../js/content/kits.js';
import { patternAt, printer } from '../js/ui/athlete.js';
import { printFor } from '../js/ui/kitprint.js';
import { kitPicture, KIT_SIZES } from '../js/ui/kitmaker.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');
// a club's kit: its own until Build mode changes it, then the change, everywhere it is read
{ const tm = MARKED.find((x) => x.key === 'DH_NEO'), was = tm.kit.pattern; D.setPath('KITS.DH_NEO', { pattern: 'chevron', print: { front: 'none' } }); const now = tm.kit; D.setPath('KITS.DH_NEO', null);
  ok(now.pattern === 'chevron' && now.print.front === 'none' && now.print.back === PRINT_DEFAULTS.back && tm.kit.pattern === was, 'GT-4d a club\'s kit changed in Build mode is its kit at once, the rest kept; and back'); }
ok(MARKED.every((x) => KIT_PATTERNS.includes(x.kit.pattern) && ['light', 'dark'].includes(x.kit.shirt)), 'GT-4d every club of the four leagues has a kit');
// every pattern marks some of the shirt and not all of it
{ const bad = KIT_PATTERNS.filter((p) => { if (p === 'plain') return false; let on = 0, n = 0; for (let u = -1.6; u <= 1.6; u += 0.1) for (let v = 0; v <= 3; v += 0.1) { n++; if (patternAt(p, u, v, 3, 1)) on++; } return on === 0 || on === n; });
  ok(!bad.length, `GT-4d every pattern marks part of the shirt (${bad.join(', ')})`); }
// the print goes where the kit says
{ const P = { num: 7, kin: 'FOX', tone: 1, edge: 2 }, count = (layout, facing) => { const f = printer({ ...P, layout: { ...PRINT_DEFAULTS, ...layout } }, 3); let n = 0; for (let u = -1.6; u <= 1.6; u += 0.05) for (let v = 0; v <= 3; v += 0.05) if (f(u, v, facing) != null) n++; return n; };
  ok(count({}, 1) > 0 && count({ front: 'none' }, 1) === 0 && count({ name: 'none', back: 'none' }, -1) === 0 && count({ outline: true }, -1) > count({}, -1), 'GT-4d the print where the kit puts it: front, back, none, outlined'); }
// every league's players printed, and the Kit maker's pictures at its sizes
ok(MARKED.every((tm) => { const p = printFor(tm, tm.squad?.[0] || { num: 1, animal: 'fox' }, true); return p && p.layout && p.tone != null; }), 'GT-4c every club\'s players have their print');
{ const tm = MARKED.find((x) => x.league === 'kickball'), lit = (s) => s.px.filter((c) => c !== 1).length; ok(KIT_SIZES.every(([, z]) => ['front', 'back', 'turned'].every((v) => lit(kitPicture(tm, v, z)) > 20)), 'GT-4d the Kit maker shows the kit front, back and turned at the TV\'s three sizes'); }
ok(KIT_PATTERNS.every((p) => named(`kit.pat.${p}`)) && named('kit.title'), 'GT-4d the kit maker\'s words');

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log(`ok, kits: ${MARKED.length} clubs' kits from Build mode, ${KIT_PATTERNS.length} patterns, the print where the kit puts it`);
