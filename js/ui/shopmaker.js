// Build mode: the Shops. Every shop's prices and stock, floor by floor, in one place (content/shops.js), with what
// each one sells laid out the way the player will see it on each floor: the price it will cost there and how many
// are in stock. A blank floor keeps the shop's default for it. The tables a shop sells from (chip tiers, the dice and
// their materials, drinks, foil packs) are linked from each page.
import { h, btn, lab, guided } from './core.js';
import { chipEl, dieEl } from './parts.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { draftForm, numIn } from './form.js';
import { t } from '../text.js';

export const SHOP_PAGES = ['exchange', 'dice', 'trader', 'lounge', 'smith', 'door'];
const RELATED = { exchange: ['SHOP_CHIPS', 'CHIP_TIERS'], dice: ['DICE_SHOP', 'MATERIALS', 'BONE'], trader: ['PACKS', 'CONDITIONS'], lounge: ['DRINKS'], smith: ['DICE', 'DYES', 'MELT'], door: ['ROLLERS'] };
const FLOORS = [1, 2, 3, 4];

export function shopMaker(page, redraw, openTable) {
  const base = D.subPath('SHOPS', page), S = D.SHOPS[page] || {};
  const relBtn = (tb) => btn(t(`build.table.${tb}`), () => openTable(tb), t('shops.related.tip'), 'small');
  const F = draftForm(base, redraw), { P } = F;
  const num = (v, on, ph = '', w = '64px') => numIn(v, on, { step: 'any', ph, w });
  // a value for each floor: [f1, f2, f3, f4]
  // (ks: the key, or a group's key and its own, as the Dice Shop's shelf has them: ['basic', 'stock'])
  const floors = (k, ks = [k], v = S[k]) => { const arr = Array.isArray(v) ? v : FLOORS.map(() => v);
    return F.field(lab(`shops.${page}.${ks.join('.')}`), h('div', { class: 'row b-floors' }, ...FLOORS.map((f, i) => h('label', { class: 'b-floor' }, h('small', { text: D.FLOORS[f]?.name || f }), num(arr[i], (x) => { const out = arr.slice(); out[i] = x ?? 0; F.set(ks, out); })))), ks); };
  // a group of settings (a part of the Dice Shop's shelf): its numbers by floor, and the sizes or materials it draws from
  const group = (k, G) => h('div', { class: 'b-fields' }, h('span', { class: 'cap', text: t(`shops.${page}.${k}`) }),
    ...Object.entries(G).map(([sub, v]) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? F.field(lab(`shops.${page}.${k}.${sub}`), h('small', { text: v.map((x) => D.MATERIALS[x]?.name || x).join(', ') }), [k, sub])
      : Array.isArray(v) ? floors(k, [k, sub], v) : null)));
  const one = (k) => { const v = S[k]; return F.field(lab(`shops.${page}.${k}`), typeof v === 'boolean' ? F.check([k], v) : num(v, (x) => F.set([k], x ?? 0), '', '90px'), [k]); };
  const head = h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t(`shops.${page}.about`) }), ...Object.entries(S).filter(([k]) => k !== 'chips').map(([k, v]) => (Array.isArray(v) ? floors(k) : v && typeof v === 'object' ? group(k, v) : one(k))));
  // what the player sees, floor by floor
  const cols = h('tr', {}, h('th', { text: t('shops.item') }), ...FLOORS.map((f) => h('th', { text: D.FLOORS[f]?.name || `${f}` })));
  let rows = [];
  if (page === 'exchange') rows = D.SHOP_IDS().sort((a, b) => D.SHOP_CHIPS[a].tier - D.SHOP_CHIPS[b].tier).map((id) => {
    const own = S.chips?.[id] || {}, path = (k) => D.subPath(D.subPath(P('chips'), id), k), X = D.SHOP_CHIPS[id], T = D.CHIP_TIERS[X.tier];
    const setOwn = (k, i, x) => { const arr = FLOORS.map((_, j) => own[k]?.[j] ?? null); arr[i] = x; B.setValue(path(k), arr.every((y) => y == null) ? null : arr); redraw(); };
    return h('tr', { class: B.changed(D.subPath(P('chips'), id)) ? 'ch' : '' }, h('td', {}, h('span', { class: 'row' }, chipEl({ kind: 'std', value: 1, resist: id }, 'sm'), h('b', { text: X.name }), h('small', { class: 'tier', style: { '--tc': T.color }, text: T.name }))),
      ...FLOORS.map((f, i) => { const open = f >= D.shopFloor(id);
        return h('td', { class: open ? '' : 'dim' }, open ? h('span', { class: 'col b-cell' },
          h('label', { class: 'row', guide: 'build-option', tip: t('shops.cell.price.tip') }, h('small', { text: '¢' }), num(own.price?.[i], (x) => setOwn('price', i, x), D.shopPrice(id, f), '70px')),
          h('label', { class: 'row', guide: 'build-option', tip: t('shops.cell.stock.tip') }, h('small', { text: '×' }), num(own.stock?.[i], (x) => setOwn('stock', i, x), D.shopStock(id, f), '70px'))) : h('small', { text: t('shops.notYet', { floor: D.shopFloor(id) }) })); })); });
  // the Dice Shop: each part of its shelf, with the die it would be on each floor (sizes opening as the floor does)
  const dieRow = (label, die, k, priceOf) => h('tr', {}, h('td', {}, h('span', { class: 'row' }, dieEl(die, '', 'mini'), h('b', { text: label }))),
    ...FLOORS.map((f) => { const n = k === 'bone' ? D.perFloor(S.bone, f, 0) : D.perFloor(S[k]?.count ?? 1, f, 1) && D.perFloor(S[k]?.stock, f, 0), at = priceOf(f);
      return at == null || !n ? h('td', { class: 'dim', text: '—' }) : h('td', { text: `${at}¢ ×${k === 'bone' ? 1 : n}` }); }));
  const dPrice = (type, mat, dyes = 0) => (f) => (f >= (D.DICE_SHOP.from[type] || 1) && D.DICE_SHOP.base[type] ? Math.round((D.DICE_SHOP.base[type] * (mat === 'bone' ? D.DICE_SHOP.boneMult : D.DICE_SHOP.mat[mat] || 1) + dyes) * D.perFloor(S.priceMult, f, 1)) : null);
  const dyeCost = D.DYES[D.PRIMARY_DYES[0]]?.price || 0;
  if (page === 'dice') rows = [
    ...(S.basic?.types || []).flatMap((type) => D.BASIC_MATS.map((mat) => dieRow(`${type} ${D.MATERIALS[mat].name}`, { type, mat, up: [] }, 'basic', dPrice(type, mat)))),
    ...(S.complex?.types || []).flatMap((type) => D.BASIC_MATS.map((mat) => dieRow(`${type} ${D.MATERIALS[mat].name}`, { type, mat, up: [] }, 'complex', dPrice(type, mat)))),
    ...(S.colours?.types || []).flatMap((type) => D.BASIC_MATS.map((mat) => dieRow(t('shops.dice.dyed', { type, mat: D.MATERIALS[mat].name }), { type, mat, up: [], dyes: [D.PRIMARY_DYES[0]] }, 'colours', dPrice(type, mat, dyeCost)))),
    ...(S.mixed?.mats || []).filter((m) => D.MATERIALS[m]).flatMap((mat) => Object.keys(D.DICE_SHOP.base).map((type) => dieRow(`${type} ${D.MATERIALS[mat].name}`, { type, mat, up: [] }, 'mixed', dPrice(type, mat)))),
    ...(D.perFloor(S.bone, 4, 0) || D.perFloor(S.bone, 1, 0) ? D.COMPLEXITY.map((type) => dieRow(`${type} ${t('shops.bone')}`, { type, mat: 'bone', up: [] }, 'bone', dPrice(type, 'bone'))) : [])];
  if (page === 'trader') rows = [1, 2, 3, 4].map((q) => h('tr', {}, h('td', { text: t('shops.trader.q', { q: D.QNAME[q] }) }), ...FLOORS.map((f) => h('td', { text: `${D.perFloor(S.price, f, 50) * q}¢ ×${D.perFloor(S.stock, f, 1)}` }))))
    .concat(D.PACKS.slice(1).map((Pk) => h('tr', {}, h('td', { text: Pk.name }), ...FLOORS.map((f) => (f >= Pk.floor ? h('td', { text: `${D.perFloor(S.packPrice, f, 200) * Pk.q}¢ ×${D.perFloor(S.packStock, f, 1)}` }) : h('td', { class: 'dim', text: '—' }))))));
  if (page === 'lounge') rows = D.DRINKS.map((d) => h('tr', {}, h('td', { text: d.name }), ...FLOORS.map((f) => h('td', { text: `${Math.round(d.cost * D.perFloor(S.priceMult, f, 1))}¢ ×${D.perFloor(S.stock, f, 3)}` }))));
  if (page === 'smith') rows = Object.entries(D.DICE).filter(([, X]) => X.forge).map(([k, X]) => h('tr', {}, h('td', { text: t('shops.smith.cast', { type: k }) }), ...FLOORS.map((f) => (f >= X.forge.floor ? h('td', { text: `${Math.round(X.forge.chips * D.perFloor(S.priceMult, f, 1))}¢` }) : h('td', { class: 'dim', text: '—' })))));
  if (page === 'door') rows = Object.entries(D.ROLLERS).map(([k, X]) => h('tr', {}, h('td', { text: X.name }), h('td', { colspan: 4, text: X.worth != null ? t('shops.door.own', { n: X.worth }) : t('shops.door.default', { n: S.welcome }) })));
  return h('div', { class: 'b-maker' }, h('div', {}, head, h('span', { class: 'cap', text: t('shops.preview') }), h('table', { class: 'b-shop' }, cols, ...rows)),
    h('div', {}, h('span', { class: 'cap', text: t('tuner.related') }), h('div', { class: 'b-related' }, ...(RELATED[page] || []).filter((tb) => D.TABLES[tb]).map((tb) => guided(relBtn(tb), 'build-option')))));
}
