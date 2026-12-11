// Build mode: the gameplay tuner (row 15). The numbers behind the game's systems, section by section, plus links to
// the tables that tune the rest (drinks, wallets, jackets, sports, odds, chip tiers, floors). Edits go into the
// build draft, and export with everything else.
import { h, btn, lab } from './core.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { draftForm, numIn } from './form.js';
import { t } from '../text.js';
import { LASTS } from '../content/chipmaker.js';
import { PACK_TUNING } from './gearmaker.js';

// fields that pick one of a few words: the choices for each section
const CHOICES = { chipLife: ['paid', 'turn', 'match'], pit: ['spot', 'footprint', 'break'] };
const PIT_BIG = { spot: 'One spot, as it is', footprint: 'Its 2×2 footprint', break: 'Breaks into its worth' };
const choiceName = (section, v) => (section === 'chipLife' ? LASTS[v]?.name : section === 'pit' ? PIT_BIG[v] : null) || v;
// fields holding a number for each floor (the rest of the lists are which floors something is on)
const PER_FLOOR = { book: ['screens'] };

// the tables each section also depends on, opened in the table editor
const RELATED = {
  wager: ['TILTS', 'FLOORS'], penalty: [], shops: ['CHIP_TIERS', 'SHOP_CHIPS', 'DICE_SHOP', 'MELT', 'CASTS', 'DYES', 'PACKS', 'DRINKS'], // (the gear's open in the Gear maker)
  rooms: [], tables: ['BASE_DIMS', 'FLOORS'], chipLife: ['SHOP_CHIPS', 'CHIPS'], book: ['SPORTS', 'ODDS'], bookTvs: ['SPORTS'],
};
// what belongs to the gear is tuned in the Gear maker, with the gear: the drinks' table settings (on every drink's
// page) and the foil packs' (on every pack's page); not here as well
const IN_GEAR = { drinks: true, shops: PACK_TUNING };
const MATCH_OF = { gridMatch: 'gridiron', kbMatch: 'kickball', glMatch: 'globall' }; // (each sport's matchup tables, and the section they follow)
export const TUNER_SECTIONS = (() => { const ks = Object.keys(D.TUNING).filter((k) => IN_GEAR[k] !== true && !MATCH_OF[k]); for (const [m, sp] of Object.entries(MATCH_OF)) { if (!D.TUNING[m]) continue; const at = ks.indexOf(sp); ks.splice(at < 0 ? ks.length : at + 1, 0, m); } return ks; })(); // (the matchups right after their sport's numbers)

// MX-21 Grid Iron's matchups: each its plays and counters (named, and what each does), how many phases, and the grid of
// how each counter stands to each play (a click turns it: L the counter loses, E it escapes, C it counters)
const REL_NEXT = { L: 'E', E: 'C', C: 'L' }, TR = ['pow', 'agi', 'spd', 'tec'];
const OPEN_MX = new Set();
function matchTuner(redraw, section = 'gridMatch') {
  const M = D.TUNING[section] || {}, F = draftForm(D.subPath('TUNING', section), redraw);
  const one = (kind, tb) => {
    const side = (part) => h('table', { class: 'mx-side' }, h('tr', {}, h('th', { text: t(`tuner.mx.${part}`) }), h('th', { text: t('tuner.mx.name') }), h('th', { text: t('tuner.mx.does') })),
      ...TR.map((m) => h('tr', {}, h('td', { class: `mx-tr mx-${m}`, text: t(`tuner.mx.trait.${m}`) }), h('td', {}, F.text([kind, part, m, 'name'], tb[part]?.[m]?.name ?? '')), h('td', {}, F.text([kind, part, m, 'does'], tb[part]?.[m]?.does ?? '')))));
    const grid = h('table', { class: 'mx-grid' }, h('tr', {}, h('th', { text: t('tuner.mx.playVs') }), ...TR.map((c) => h('th', { text: tb.counters?.[c]?.name ?? c }))),
      ...TR.map((p) => h('tr', {}, h('th', { text: tb.plays?.[p]?.name ?? p }), ...TR.map((c, j) => { const v = (tb.rel?.[p] ?? 'EEEE')[j] ?? 'E';
        return h('td', {}, btn(v, () => { const cur = (tb.rel?.[p] ?? 'EEEE').split(''); cur[j] = REL_NEXT[cur[j]] ?? 'E'; F.set([kind, 'rel', p], cur.join('')); }, () => t(`tuner.mx.rel.${v}`), `small mx-rel mx-${v}`)); }))));
    const n = Object.values(tb.rel || {}).join(''), cnt = (x) => n.split('').filter((y) => y === x).length;
    // (MX-21a the open ones stay open while you edit them: the form is redrawn on every change)
    const det = h('details', { class: 'mx-kind', ...(OPEN_MX.has(`${section}:${kind}`) ? { open: true } : {}) }, h('summary', {}, h('b', { text: kind }), ' ', h('span', { class: 'dim', text: tb.about ?? '' })),
      h('div', { class: 'row wrap' }, h('span', { class: 'dim', text: t('tuner.mx.skills', { a: tb.a, b: tb.b }) }), F.field(t('tuner.mx.phases'), F.number([kind, 'phases'], tb.phases ?? 1, { step: 1, min: 1 }), [kind, 'phases']),
        F.field(t('tuner.mx.then'), F.select([kind, 'then'], [['', t('tuner.mx.thenNone')], ...Object.keys(M).filter((x) => x !== kind).map((x) => [x, x])], tb.then ?? '', { parse: (x) => x || undefined }), [kind, 'then']),
        h('span', { class: 'dim', text: t('tuner.mx.mix', { l: cnt('L'), e: cnt('E'), c: cnt('C') }) })),
      h('div', { class: 'row wrap mx-sides' }, side('plays'), side('counters')), grid);
    det.addEventListener('toggle', () => { if (det.open) OPEN_MX.add(`${section}:${kind}`); else OPEN_MX.delete(`${section}:${kind}`); });
    return det;
  };
  return h('div', { class: 'b-maker mx' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t(`tuner.${section}.about`) }), ...Object.entries(M).map(([k, tb]) => one(k, tb))));
}
export function tuner(section, redraw, openTable) {
  if (MATCH_OF[section]) return matchTuner(redraw, section);
  const T = D.TUNING[section] || {}, F = draftForm(D.subPath('TUNING', section), redraw);
  const row = (k, el) => F.field(lab(`tuner.${section}.${k}`), el, [k]);
  const input = (k, v) => {
    if (typeof v === 'boolean') return F.check([k], v);
    if (Array.isArray(v) && PER_FLOOR[section]?.includes(k)) return h('span', { class: 'row wrap' }, ...[1, 2, 3, 4].map((n, i) => h('label', { class: 'row' }, h('span', { class: 'dim', text: D.FLOORS[n].name }),
      numIn(v[i] ?? v.at(-1) ?? 0, (x) => { if (x == null) return; const all = [1, 2, 3, 4].map((_, j) => (j === i ? x : v[j] ?? v.at(-1) ?? 0)); F.set([k], all); }, { step: 1, min: 0 }))));
    if (Array.isArray(v)) return F.checks([k], [1, 2, 3, 4].map((n) => [n, D.FLOORS[n].name]), v, { sort: true });
    if (typeof v === 'string') return F.select([k], (CHOICES[section] || [v]).map((o) => [o, choiceName(section, o)]), v, { parse: (x) => x });
    return numIn(v, (n) => n != null && F.set([k], n), { step: 'any' });
  };
  const fields = Object.entries(T).filter(([k]) => !IN_GEAR[section]?.includes?.(k)).map(([k, v]) => row(k, input(k, v)));
  return h('div', { class: 'b-maker' },
    h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t(`tuner.${section}.about`) }), ...fields),
    h('div', {}, (RELATED[section] || []).length ? h('span', { class: 'cap', text: t('tuner.related') }) : null,
      h('div', { class: 'b-related' }, ...(RELATED[section] || []).filter((tb) => D.TABLES[tb]).map((tb) => btn(t(`build.table.${tb}`), () => openTable(tb), null, 'small')))));
}
