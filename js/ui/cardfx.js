// Build mode: a business card's effects, edited part by part. Each effect is a box: When (the event that sets it
// off), If (its conditions), Do (what it does), its target (To) and, for a move, where it takes from (From), and how
// many times a match it may go off. Its rule is written under it as it changes. The whole list is one draft value
// (BOSS_TRAITS.<id>.effects), set again on every change.
import { h, btn, lab } from './core.js';
import { pick, numIn, tick, tickList } from './form.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { cardLine, cardChipIds, cardChipName, CARD_KINDS, cardEffects } from '../bout.js';
import { t } from '../text.js';
import { TRIGGERS, CARD_PHASES, WHO, WHOSE, CONDITIONS, CMP, ZONES, PILES, SPACE_HOLDS, EFFECTS, CARD_STATS, HOW_LONG, PER_OF, CARRY, MOVE_TO, PIT_UNIT, CHANGE_WHAT, CHANGE_INTO, MATERIALS, ELEMENTS,
  SIDES, PICKS, NEW_EFFECT, NEW_CONDITION, STACK_TARGET } from '../content/bosstraits.js';
import { MOVE_DIRS } from '../content/chipmaker.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const sel = (o, value, on, head) => pick(Array.isArray(o) ? o : Object.entries(o), value ?? '', (v) => on(v === '' ? undefined : v), { parse: (x) => x, ...(head ? { head } : {}) });
const num = (value, on, o = {}) => numIn(value, on, { w: '64px', whole: true, ...o });
// a row or column, shown from 1 (stored from 0); blank: any
const place = (value, on, title, key) => cap(key, num(value == null || value === '' ? null : Number(value) + 1, (v) => on(v == null ? undefined : Math.max(0, v - 1)), { min: 1, ph: t('cards.fx.any'), title }));
const part = (key, ...kids) => h('div', { class: 'b-li' }, lab(`cards.fx.${key}`), h('div', { class: 'b-ctl' }, ...kids));
// a small input with its word beside it
const cap = (key, el) => h('label', { class: 'b-mini' }, h('small', { text: t(`cards.fx.cap.${key}`) }), el);
// every chip a card can lay or name, grouped as the test table's rack groups them
const chipOpts = (extra = []) => [...extra, [t('cards.fx.chips.table'), CARD_KINDS.map((id) => [id, id === 'std' ? t('cards.fx.chips.std') : cardChipName(id)])],
  [t('cards.fx.chips.made'), Object.keys(D.MADE_CHIPS).map((id) => [id, cardChipName(id)])], [t('cards.fx.chips.effect'), cardChipIds().filter((id) => id.startsWith('shop:')).map((id) => [id, cardChipName(id)])]];
const cmpNum = (x, upd, o) => [sel(CMP, x.cmp || '>=', (v) => upd({ ...x, cmp: v })), num(x.n ?? 0, (v) => upd({ ...x, n: v ?? 0 }), o)];
const whose = (x, upd) => sel(WHOSE, x.who || 'self', (v) => upd({ ...x, who: v === 'self' ? undefined : v }));
const zone = (x, upd, list = ['any', 'stake', 'bet']) => sel(list.map((k) => [k, ZONES[k]]), x.zone || 'any', (v) => upd({ ...x, zone: v === 'any' ? undefined : v }));

// one condition's parameters
function condParams(x, upd) {
  switch (x.k) {
    case 'worth': return [whose(x, upd), ...cmpNum(x, upd), sel([['¢', '¢'], ['%', '%']], x.unit || '¢', (v) => upd({ ...x, unit: v === '¢' ? undefined : v }))];
    case 'lead': case 'turn': case 'amount': case 'pit': return [...(x.k === 'pit' ? [whose(x, upd)] : []), ...cmpNum(x, upd)];
    case 'every': return [cap('every', num(x.n ?? 2, (v) => upd({ ...x, n: v ?? 2 }), { min: 1, title: t('cards.fx.every') }))];
    case 'stacks': return [whose(x, upd), zone(x, upd), ...cmpNum(x, upd)];
    case 'chips': return [whose(x, upd), zone(x, upd), sel(chipOpts([['value', t('cards.fx.chips.value')]]), x.chip || 'value', (v) => upd({ ...x, chip: v })), ...cmpNum(x, upd)];
    case 'space': return [whose(x, upd), place(x.r ?? 0, (v) => upd({ ...x, r: v ?? 0 }), t('cards.fx.row'), 'row'), place(x.c ?? 0, (v) => upd({ ...x, c: v ?? 0 }), t('cards.fx.col'), 'col'),
      tick(t('cards.fx.not'), x.not, (v) => upd({ ...x, not: v || undefined })), sel(chipOpts(Object.entries(SPACE_HOLDS)), x.holds || 'stack', (v) => upd({ ...x, holds: v }))];
    case 'focus': return [whose(x, upd), zone(x, upd, ['stake', 'bet']), ...cmpNum(x, upd, { min: 0, max: 2 })];
    case 'hand': return [whose(x, upd), sel(PILES, x.pile || 'run', (v) => upd({ ...x, pile: v })), ...cmpNum(x, upd)];
    case 'chance': return [num(x.n ?? 50, (v) => upd({ ...x, n: v ?? 0 }), { min: 0, max: 100, title: t('cards.fx.chance') }), h('small', { text: '%' })];
    default: return [];
  }
}
// a target: whose position, which zone, how it picks, how many, a row or column, and what a space must (not) hold
function targetEditor(T0, upd, { pit = false, base = {} } = {}) {
  const T = { ...base, ...(T0 || {}) }, set = (k, v) => upd({ ...T, [k]: v }), holds = chipOpts([['any', t('cards.fx.anything')], ...Object.entries(SPACE_HOLDS)]);
  return [sel(SIDES, T.side || 'either', (v) => set('side', v)), zone(T, upd, pit ? ['any', 'stake', 'bet', 'pit'] : ['any', 'stake', 'bet']),
    ...(T.zone === 'pit' ? [] : [sel(PICKS, T.pick || 'random', (v) => set('pick', v)), ['all', 'colFront', 'colBack'].includes(T.pick) ? null : cap('spaces', num(T.n ?? 1, (v) => set('n', v ?? 0), { min: 0, title: t('cards.fx.n'), ph: t('cards.fx.each') })),
      place(T.row, (v) => set('row', v), t('cards.fx.row'), 'row'), place(T.col, (v) => set('col', v), t('cards.fx.col'), 'col'),
      lab('cards.fx.has'), sel(holds, T.has || 'any', (v) => set('has', v === 'any' ? undefined : v)), lab('cards.fx.lacks'), sel(holds, T.lacks || 'any', (v) => set('lacks', v === 'any' ? undefined : v))])];
}
const amount = (D0, set) => [cap('n', num(D0.n ?? 1, (v) => set('n', v ?? 0), { min: 0, title: t('cards.fx.amount') })), lab('cards.fx.per'), num(D0.per, (v) => set('per', v || undefined), { min: 0, ph: '—' }),
  sel(PER_OF, D0.of || 'worth', (v) => set('of', v)), lab('cards.fx.max'), num(D0.max, (v) => set('max', v || undefined), { min: 0, ph: '—' })];
const lasting = (D0, set) => [sel(HOW_LONG, D0.how || 'turn', (v) => set('how', v)), D0.how === 'turns' ? cap('turns', num(D0.turns ?? 2, (v) => set('turns', v ?? 1), { min: 1, title: t('cards.fx.turns') })) : null,
  sel(WHOSE, D0.who || 'self', (v) => set('who', v === 'self' ? undefined : v))];
// a chip's value in ¢, and how many turns something lasts (blank: its own)
const valueIn = (D0, set) => cap('value', num(D0.value ?? 1, (v) => set('value', v ?? 1), { min: 1, title: t('cards.fx.value') }));
const turnsIn = (D0, set) => cap('turns', num(D0.turns, (v) => set('turns', v || undefined), { min: 1, ph: '—', title: t('cards.fx.turns') }));
const TIMED = ['burn', 'acid', 'shock', 'corrupt', 'poison', 'boom', 'frost', 'lava', 'hard'];
// what it does, by kind; a new kind starts from its own defaults
const DO_NEW = { stat: { k: 'stat', stats: ['trickery'], n: 1, how: 'turn' }, add: { k: 'add', chip: 'std', value: 1, n: 1 }, move: { k: 'move', carry: 'top', to: 'target' },
  change: { k: 'change', what: 'value', into: 'material', mat: 'wet' }, immune: { k: 'immune', elements: ['burn'], how: 'while' } };
function doParams(E, D0, set, fromPit) {
  switch (D0.k) {
    case 'stat': return [tickList(Object.entries(CARD_STATS), [].concat(D0.stats || []), (v) => set('stats', v)), cap('by', num(D0.n ?? 1, (v) => set('n', v ?? 0), { title: t('cards.fx.by') })), ...lasting(D0, set)];
    case 'immune': return [tickList(Object.entries(ELEMENTS), [].concat(D0.elements || []), (v) => set('elements', v)), ...lasting(D0, set)];
    case 'add': return [sel(chipOpts(), D0.chip || 'std', (v) => set('chip', v)), ['std', 'opp', 'debt'].includes(D0.chip || 'std') ? valueIn(D0, set) : null,
      TIMED.includes(D0.chip) ? turnsIn(D0, set) : null, ...amount(D0, set)];
    case 'move': return fromPit ? [sel(PIT_UNIT, D0.unit || 'chips', (v) => set('unit', v)), ...amount(D0, set), tick(t('cards.fx.bids'), D0.bids, (v) => set('bids', v || undefined))]
      : [sel(CARRY, D0.carry || 'top', (v) => set('carry', v)), D0.carry === 'some' ? cap('n', num(D0.n ?? 2, (v) => set('n', v ?? 1), { min: 1 })) : null, sel(MOVE_TO, D0.to || 'target', (v) => set('to', v)),
        ...(D0.to === 'shift' ? [sel(Object.entries(MOVE_DIRS).filter(([k]) => ['up', 'down', 'left', 'right'].includes(k)), D0.dir || 'up', (v) => set('dir', v)), cap('steps', num(D0.steps ?? 1, (v) => set('steps', v ?? 1), { min: 1, title: t('cards.fx.steps') })),
          tick(t('cards.fx.spill'), D0.spill, (v) => set('spill', v || undefined))] : [])];
    case 'change': return [sel(CHANGE_WHAT, D0.what || 'value', (v) => set('what', v)), D0.what === 'named' ? sel(chipOpts(), D0.chip || 'std', (v) => set('chip', v)) : null, sel(CHANGE_INTO, D0.into || 'material', (v) => set('into', v)),
      D0.into === 'chip' ? sel(chipOpts(), D0.as || 'std', (v) => set('as', v)) : null, D0.into === 'chip' && (!D0.as || D0.as === 'std') ? valueIn(D0, set) : null,
      D0.into === 'material' ? sel(MATERIALS, D0.mat || 'wet', (v) => set('mat', v)) : null, D0.into === 'material' && ['wet', 'feather', 'hard'].includes(D0.mat) ? turnsIn(D0, set) : null];
    default: return [];
  }
}
// one effect, as a box
function effectBox(E, i, list, save) {
  const upd = (nE) => save(list.map((x, j) => (j === i ? nE : x))), W = E.when || {}, D0 = E.do || {}, F = E.from || {};
  const setW = (k, v) => upd({ ...E, when: { ...W, [k]: v } }), setD = (k, v) => upd({ ...E, do: { ...D0, [k]: v } }), conds = E.if || [];
  const fromPit = D0.k === 'move' && F.zone === 'pit', wantsTo = D0.k === 'add' || D0.k === 'change' || (D0.k === 'move' && (fromPit || D0.to !== 'shift'));
  const updCond = (j, nx) => upd({ ...E, if: conds.map((x, k) => (k === j ? nx : x)) });
  return h('div', { class: 'b-card b-fx' },
    h('div', { class: 'row' }, h('b', { text: t('cards.fx.effect', { n: i + 1 }) }), h('span', { class: 'grow' }),
      btn('↑', () => { if (i) { const L = list.slice(); [L[i - 1], L[i]] = [L[i], L[i - 1]]; save(L); } }, t('cards.fx.up'), 'small'),
      btn('⧉', () => save([...list.slice(0, i + 1), copy(E), ...list.slice(i + 1)]), t('cards.fx.copy'), 'small'), btn('✕', () => save(list.filter((_, j) => j !== i)), t('cards.fx.remove'), 'small')),
    part('when', sel(TRIGGERS, W.on || 'turn', (v) => upd({ ...E, when: { on: v } })),
      W.on === 'phase' || W.on === 'phaseEnd' ? sel([['', t('cards.fx.anyPhase')], ...Object.entries(CARD_PHASES)], W.phase || '', (v) => setW('phase', v)) : null,
      W.on === 'played' ? sel([['', t('cards.fx.anyType')], ...Object.entries(D.TYPES).map(([k, v]) => [k, v.name])], W.type || '', (v) => setW('type', v)) : null,
      ['drawn', 'rolled', 'bid', 'tapped', 'played', 'paid'].includes(W.on) ? sel(WHO, W.who || 'self', (v) => setW('who', v === 'self' ? undefined : v)) : null),
    ...conds.map((x, j) => part('if', sel(CONDITIONS, x.k, (v) => updCond(j, { k: v, ...NEW_CONDITION[v] })), ...condParams(x, (nx) => updCond(j, nx)), btn('✕', () => upd({ ...E, if: conds.filter((_, k) => k !== j) }), t('cards.fx.remove'), 'small'))),
    part('if', sel([['', t('cards.fx.addIf')], ...Object.entries(CONDITIONS)], '', (v) => { if (v) upd({ ...E, if: [...conds, { k: v, ...NEW_CONDITION[v] }] }); })),
    part('do', sel(EFFECTS, D0.k || 'stat', (v) => upd({ ...E, do: copy(DO_NEW[v]), ...(v === 'move' ? {} : { from: undefined }) })), ...doParams(E, D0, setD, fromPit)),
    D0.k === 'move' ? part('from', ...targetEditor(E.from, (v) => upd({ ...E, from: v }), { pit: true, base: STACK_TARGET })) : null,
    wantsTo ? part('to', ...targetEditor(E.to, (v) => upd({ ...E, to: v }), { pit: D0.k === 'move' && !fromPit, base: D0.k === 'change' ? STACK_TARGET : {} })) : null,
    part('limit', num(E.limit, (v) => upd({ ...E, limit: v || undefined }), { min: 0, ph: t('cards.fx.noLimit') })),
    h('p', { class: 'dim', html: cardLine(E) }));
}
// every effect of a business card, and a button for another
export function effectsEditor(id, redraw) {
  const T = D.BOSS_TRAITS[id], path = D.subPath(D.subPath('BOSS_TRAITS', id), 'effects'), list = copy(cardEffects(T));
  const save = (L) => { B.setValue(path, L); redraw(); };
  return h('div', { class: 'col b-fxs' }, ...list.map((E, i) => effectBox(E, i, list, save)),
    h('div', { class: 'row' }, btn(t('cards.fx.add'), () => save([...list, copy(NEW_EFFECT)]), t('cards.fx.add.tip'), 'small go'), B.changed(path) ? btn('↺', () => { B.revert(path); redraw(); }, t('cards.fx.revert'), 'small b-revert') : null));
}
