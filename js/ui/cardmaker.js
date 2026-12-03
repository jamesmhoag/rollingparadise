// Build mode: Cards. Every card in the game by kind (content/cards.js): coupons, punch and membership cards for each
// shop, Suite Keys (one design a floor: the key itself is a pass, named for its room), notes, trading cards and the rest, and the High
// Rollers' business cards (their traits). New coupons, punch, membership, note and trading cards are made here. Each
// card's rule is written from its numbers; its print (colours, pattern, border, symbols, ink, font) is designed here
// with a preview. The Dodgy Corner page sets which cards turn up there and how often.
import { finishPicker } from './finish.js';
import { draftForm, fieldRow, numIn, colourIn, tick, typed, askId, makerPage, previewCol } from './form.js';
import { h, btn, lab, toast, guided } from './core.js';
import { cardEl, cardRule, itemName, cardTip, shopName, cardBackEl, passEl, passBackEl, passLook, backLook, BACK_SHOWS } from './parts.js';
import { symbolPicker } from './neonmaker.js';
import { flavorField } from './rostermaker.js';
import { traitRule } from '../bout.js';
import { effectsEditor } from './cardfx.js';
import { NEW_EFFECT } from '../content/bosstraits.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { t } from '../text.js';
import { NEW_CARD, CARD_PATTERNS, CARD_BORDERS, CARD_EDGE_AT } from '../content/cards.js';

export const CORNER = '@corner';
const MAKE = ['coupon', 'punch', 'membership', 'note', 'trading'];
// the list: grouped by kind, then the business cards
export function cardList(sel, pick, filter = '') {
  const hit = (k, name) => !filter || `${k} ${name}`.toLowerCase().includes(filter);
  const item = (k, name, sub) => h('button', { class: `b-item ${sel === k ? 'on' : ''} ${B.changed(D.subPath('CARDS', k)) ? 'ch' : ''}`, onclick: () => pick(k) }, h('b', { text: name }), h('small', { text: sub }));
  const groups = D.CARD_KINDS.map((kind) => [kind, Object.keys(D.CARDS).filter((k) => D.CARDS[k] && (D.CARDS[k].kind || 'other') === kind && hit(k, D.CARDS[k].name))]);
  return [h('div', { class: 'row wrap' }, ...MAKE.map((kind) => btn(t(`cards.new.${kind}`), () => { const id = newCard(kind); if (id) pick(id); }, t('cards.new.tip', { kind: t(`card.kind.${kind}`) }), 'small go'))),
    h('button', { class: `b-item ${sel === CORNER ? 'on' : ''}`, onclick: () => pick(CORNER) }, h('b', { text: t('cards.corner') }), h('small', { text: t('cards.corner.sub', { n: D.FIND_CARDS.length }) })),
    ...groups.flatMap(([kind, ids]) => (ids.length ? [h('span', { class: 'cap', text: t(`cards.group.${kind}`) }), ...ids.map((k) => item(k, D.CARDS[k].name, D.CARDS[k].shop ? shopName(D.CARDS[k].shop) : D.CARDS[k].kind === 'key' ? D.FLOORS[D.CARDS[k].floor]?.name || '' : k))] : [])),
    h('span', { class: 'cap', text: t('cards.group.pass') }), ...D.PASSES.map((P, f) => (P && hit(`pass${f}`, P.name) ? h('button', { class: `b-item ${sel === `pass:${f}` ? 'on' : ''} ${B.changed(D.subPath('PASSES', f)) ? 'ch' : ''}`, onclick: () => pick(`pass:${f}`) }, h('b', { text: P.name }), h('small', { text: D.FLOORS[f - 1]?.name || '' })) : null)),
    h('span', { class: 'cap', text: t('cards.group.traits') }), h('div', { class: 'row wrap' }, btn(t('cards.biz.new'), () => { const id = newTrait(); if (id) pick(`biz:${id}`); }, t('cards.biz.new.tip'), 'small go')), ...Object.entries(D.BOSS_TRAITS).filter(([k, T]) => hit(k, T.name)).map(([k, T]) => item(`biz:${k}`, T.name, T.title))];
}
// The print design of anything printed as a card is (a card, a pass): its face, what it and its lettering and symbols
// are made of, and its back. F: the form of the entry (its look is at `look`); L: the look as it is drawn now.
function designFields(F, L, { orient = false } = {}) {
  const { set } = F, field = (key, el, ks) => F.field(lab(`cards.f.${key}`), el, ks), select = (ks, list, value) => F.select(ks, list, value, { parse: typed }), colour = (ks, value) => F.colour(ks, value, { fallback: '#ffffff' });
  const two = (ks, bg) => h('div', { class: 'row' }, ...[0, 1].map((i) => colourIn((bg || [])[i], (v) => { const out = [...(bg || ['#888888', '#444444'])]; out[i] = v; set(ks, out); })));
  const patterns = CARD_PATTERNS.map((k) => [k, t(`cards.pattern.${k}`)]), borders = CARD_BORDERS.map((k) => [k, t(`cards.border.${k}`)]), edges = CARD_EDGE_AT.map((k) => [k, t(`cards.edgeAt.${k}`)]);
  const LP = (k) => ['look', k], BP = (k) => ['look', 'back', k], Bk = backLook(L);
  return [
    h('span', { class: 'cap', text: t('cards.design') }),
    orient ? field('wide', select(LP('wide'), [[false, t('cards.wide.tall')], [true, t('cards.wide.wide')]], !!L.wide), LP('wide')) : null,
    field('bg', two(LP('bg'), L.bg), LP('bg')),
    field('pattern', select(LP('pattern'), patterns, L.pattern || 'plain'), LP('pattern')),
    field('border', select(LP('border'), borders, L.border || 'plain'), LP('border')),
    field('borderColor', colour(LP('borderColor'), L.borderColor), LP('borderColor')),
    field('symbol', symbolPicker(L.symbol, (g) => set(LP('symbol'), g)), LP('symbol')),
    field('symColor', colour(LP('symColor'), L.symColor), LP('symColor')),
    field('edgeAt', select(LP('edgeAt'), edges, L.edgeAt || 'none'), LP('edgeAt')),
    L.edgeAt && L.edgeAt !== 'none' ? field('edge', symbolPicker(L.edge, (g) => set(LP('edge'), g)), LP('edge')) : null,
    L.edgeAt && L.edgeAt !== 'none' ? field('edgeColor', colour(LP('edgeColor'), L.edgeColor), LP('edgeColor')) : null,
    field('ink', colour(LP('ink'), L.ink), LP('ink')),
    field('font', select(LP('font'), [...Object.keys(D.FONTS).map((f) => [f, t(`font.${f}`)]), ['body', t('cards.font.body')]], L.font || 'display'), LP('font')),
    ...['bg', 'ink', 'symbol'].map((part) => { const at = ['look', 'finish', part], Fn = L.finish?.[part] || {};
      return field(`finish.${part}`, finishPicker(Fn, (v) => set(at, { ...Fn, ...v }), () => set(at, null), { none: t(part === 'bg' ? 'cards.finish.stock' : 'cards.finish.print'), colour: false }), at); }),
    // the back
    h('span', { class: 'cap', text: t('cards.back') }),
    field('back.show', F.checks(BP('show'), BACK_SHOWS.map((k) => [k, t(`cards.back.show.${k}`)]), Bk.show), BP('show')),
    Bk.show.includes('note') ? field('back.note', F.text(BP('note'), Bk.note, { long: true, rows: 2 }), BP('note')) : null,
    field('back.bg', two(BP('bg'), Bk.bg), BP('bg')),
    field('back.pattern', select(BP('pattern'), patterns, Bk.pattern), BP('pattern')),
    field('back.border', select(BP('border'), borders, Bk.border), BP('border')),
    field('back.borderColor', colour(BP('borderColor'), Bk.borderColor), BP('borderColor')),
    field('back.symbol', symbolPicker(Bk.symbol, (g) => set(BP('symbol'), g)), BP('symbol')),
    field('back.symColor', colour(BP('symColor'), Bk.symColor), BP('symColor')),
    field('back.edgeAt', select(BP('edgeAt'), edges, Bk.edgeAt), BP('edgeAt')),
    field('back.ink', colour(BP('ink'), Bk.ink), BP('ink'))];
}
// a printed thing shown for the maker: its face and its back, side by side (drag either for a close look)
const bothSides = (front, back) => h('div', { class: 'card-preview' }, front, h('span', { class: 'card-preview-back' }, back));
// a pass: its name, what it says, its colour and glyph, and its print design
function passPage(f, redraw) {
  const P = D.PASSES[f]; if (!P) return h('p', { class: 'sub', text: t('maker.none') });
  const F = draftForm(D.subPath('PASSES', f), redraw), field = (key, el, ks) => F.field(lab(`cards.f.${key}`), el, ks);
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('span', { class: 'cap', text: t('cards.rule') }), field('name', F.text(['name'], P.name), ['name']), field('passText', F.text(['text'], P.text, { long: true }), ['text']),
    field('passColor', F.colour(['color'], P.color), ['color']), flavorField('PASSES', f, redraw), ...designFields(F, passLook(P))),
    h('div', { class: 'col' }, h('span', { class: 'cap', text: t('maker.preview') }), bothSides(passEl(f, 'big'), passBackEl(f, 'big')), h('p', { class: 'sub', text: P.text })));
}
export function newCard(kind) {
  const id = askId(t('cards.newId'), `${kind}_new`, D.CARDS); if (!id) return null;
  B.setValue(D.subPath('CARDS', id), JSON.parse(JSON.stringify(NEW_CARD[kind]))); B.setValue(D.subPath(D.subPath('FLAVOR', 'CARDS'), id), ''); return id;
}

// a new business card (a trait for a High Roller to carry): one effect to start from
function newTrait() {
  const id = askId(t('cards.newId'), 'card_new', D.BOSS_TRAITS); if (!id) return null;
  B.setValue(D.subPath('BOSS_TRAITS', id), { name: t('cards.biz.newName'), title: '', flavor: '', effects: [JSON.parse(JSON.stringify(NEW_EFFECT))] }); return id;
}
export function cardMaker(id, redraw, openTable) {
  if (id === CORNER) return cornerPage(redraw);
  if (id?.startsWith('biz:')) return bizPage(id.slice(4), redraw, openTable);
  if (id?.startsWith('pass:')) return passPage(Number(id.slice(5)), redraw);
  const C = D.CARDS[id]; if (!C) return h('p', { class: 'sub', text: t('maker.none') });
  const F = draftForm(D.subPath('CARDS', id), redraw), { set } = F;
  const field = (key, el, ks) => F.field(lab(`cards.f.${key}`), el, ks);
  const select = (ks, list, value) => F.select(ks, list, value, { parse: typed });
  const num = (ks, value, o = {}) => F.number(ks, value, { min: 0, w: '80px', ...o });
  const text = (ks, value, long) => F.text(ks, value, { long });
  const { check } = F, colour = (ks, value) => F.colour(ks, value, { fallback: '#ffffff' });
  const L = C.look || {}, kind = C.kind || 'other', shops = D.CARD_SHOPS.map((k) => [k, shopName(k)]);
  // what a punch card's free item can be: anything, or one thing that shop sells
  const itemOpts = () => [...(C.shop === 'lounge' ? D.DRINKS.map((d) => [d.id, d.name]) : C.shop === 'exchange' ? D.SHOP_IDS().map((k) => [k, D.SHOP_CHIPS[k].name])
    : C.shop === 'dice' || C.shop === 'diesmith' ? D.COMPLEXITY.map((k) => [k, k]) : C.shop === 'trader' ? [...D.PACKS.slice(1).map((P, i) => [`pack:${i + 1}`, itemName(`pack:${i + 1}`)]), ...Object.entries(D.TRICKS).map(([k, T]) => [k, T.name])] : [])];
  const freeOpts = () => [['any', t('card.free.any')], ...itemOpts()];
  const pctOf = (w) => { const tot = D.FIND_CARDS.reduce((n, k) => n + (D.CARDS[k].corner || 0), 0) + (D.SHADY.nothing || 0); return tot ? Math.round((100 * (w || 0)) / tot) : 0; };
  const rule = [
    field('name', text(['name'], C.name), ['name']),
    fieldRow(lab('cards.f.kind'), h('b', { text: t(`card.kind.${kind}`) })),
    ['coupon', 'punch', 'membership'].includes(kind) ? field('shop', select(['shop'], shops, C.shop), ['shop']) : null,
    kind === 'coupon' ? field('item', select(['item'], itemOpts(), C.item), ['item']) : null,
    kind === 'membership' ? field('pct', num(['pct'], C.pct, { max: 100 }), ['pct']) : null,
    kind === 'punch' ? field('punches', num(['punches'], C.punches, { min: 1 }), ['punches']) : null,
    kind === 'punch' ? field('per', select(['per'], [['purchase', t('cards.per.purchase')], ['visit', t('cards.per.visit')]], C.per || 'purchase'), ['per']) : null,
    kind === 'punch' ? field('free', select(['free'], freeOpts(), C.free || 'any'), ['free']) : null,
    kind === 'membership' ? field('early', num(['early'], C.early), ['early']) : null,
    kind === 'membership' ? field('earn', num(['earn', 'buys'], C.earn?.buys, { min: 0 }), ['earn']) : null,
    kind === 'membership' ? membersOnly(C.shop, redraw) : null,
    kind === 'key' ? field('floor', select(['floor'], [1, 2, 3, 4].map((f) => [f, D.FLOORS[f]?.name || f]), C.floor), ['floor']) : null,
    ['note', 'trading', 'other'].includes(kind) ? field('text', text(['text'], C.text, true), ['text']) : null,
    ...(kind === 'business' ? [fieldRow(lab('cards.f.roller'), h('b', { text: D.ROSTER[C.roller]?.name || '' }))] : [field('starter', check(['starter'], C.starter), ['starter']),
    field('corner', h('div', { class: 'row' }, num(['corner'], C.corner, { step: 0.01 }), h('small', { class: 'dim', text: C.corner ? t('cards.corner.pct', { pct: pctOf(C.corner) }) : t('cards.corner.never') })), ['corner'])]),
    flavorField('CARDS', id, redraw)];
  const design = designFields(F, L, { orient: kind !== 'business' }); // (a business card always lies the long way)
  const big = cardEl(id, 'big'); big._tip = () => cardTip(id); big.classList.add('has-tip');
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('span', { class: 'cap', text: t('cards.rule') }), ...rule, ...design),
    h('div', { class: 'col' }, h('span', { class: 'cap', text: t('maker.preview') }), bothSides(big, cardBackEl(id, 'big')), h('p', { class: 'sub', html: cardRule(id) }),
      h('p', { class: 'dim', text: t(C.kind === 'key' ? 'cards.on.pass' : C.kind === 'coupon' ? 'cards.on.fold' : 'cards.on.wallet') })));
}
// the shop's members-only items, switched on and off here (they are kept on the items themselves)
function membersOnly(shop, redraw) {
  const list = shop === 'exchange' ? D.SHOP_IDS().map((k) => [D.subPath(D.subPath('SHOP_CHIPS', k), 'members'), D.SHOP_CHIPS[k].name, !!D.SHOP_CHIPS[k].members])
    : shop === 'lounge' ? D.DRINKS.map((d, i) => [D.subPath(D.subPath('DRINKS', i), 'members'), d.name, !!d.members]) : null;
  if (!list) return fieldRow(lab('cards.f.members'), h('small', { class: 'dim', text: shop === 'trader' ? t('cards.members.trader') : t('cards.members.none') }));
  return fieldRow(lab('cards.f.members'), h('div', { class: 'b-checks' }, ...list.map(([path, name, on]) => tick(name, on, (v) => { B.setValue(path, v || null); redraw(); }))));
}
// the Dodgy Corner: each card's chance, and the chance of finding nothing
function cornerPage(redraw) {
  const ids = Object.keys(D.CARDS).filter((k) => D.CARDS[k]), tot = ids.reduce((n, k) => n + (D.CARDS[k].corner || 0), 0) + (D.SHADY.nothing || 0);
  const pct = (w) => (tot ? `${((100 * (w || 0)) / tot).toFixed(1)}%` : '0%');
  const num = (path, v) => numIn(v ?? 0, (x) => { B.setValue(path, x); redraw(); }, { step: 0.01, min: 0, w: '80px', blank: 0 });
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('cards.corner.about') }),
    fieldRow(lab('cards.corner.nothing'), h('div', { class: 'row' }, num('SHADY.nothing', D.SHADY.nothing), h('small', { class: 'dim', text: pct(D.SHADY.nothing) }))),
    fieldRow(lab('cards.corner.ticket'), h('div', { class: 'row' }, num('SHADY.ticket', D.SHADY.ticket))), fieldRow(lab('cards.corner.ticketWin'), h('div', { class: 'row' }, num('SHADY.ticketWin', D.SHADY.ticketWin))),
    h('table', { class: 'b-shop' }, h('tr', {}, h('th', { text: t('cards.corner.card') }), h('th', { text: t('cards.corner.weight') }), h('th', { text: t('cards.corner.chance') })),
      ...ids.map((k) => { const c = cardEl(k, 'mini'); c._tip = () => cardTip(k); c.classList.add('has-tip');
        return h('tr', {}, h('td', {}, h('span', { class: 'row' }, c, h('b', { text: D.CARDS[k].name }))), h('td', {}, num(D.subPath(D.subPath('CARDS', k), 'corner'), D.CARDS[k].corner)), h('td', { text: D.CARDS[k].corner ? pct(D.CARDS[k].corner) : '—' })); }))), h('div'));
}
// a High Roller's business card: their trait (its rule written from its numbers), title and flavour
function bizPage(id, redraw, openTable) {
  const T = D.BOSS_TRAITS[id]; if (!T) return h('p', { class: 'sub', text: t('maker.none') });
  const tableBtn = () => btn(t('cards.biz.table'), () => openTable('BOSS_TRAITS'), t('cards.biz.table.tip'), 'small');
  const F = draftForm(D.subPath('BOSS_TRAITS', id), redraw), text = (k, long) => F.text([k], T[k], { long }), field = (k, el) => F.field(lab(`cards.biz.${k}`), el, [k]);
  // the card of the first High Roller who carries this trait (each has their own, with their own name sign)
  const rid = Object.keys(D.ROSTER).find((r) => D.ROSTER[r].boss && D.ROSTER[r].trait === id), card = rid && D.CARDS[D.bizCardId(rid)] ? cardEl(D.bizCardId(rid), 'big') : h('span', { class: 'sub', text: t('cards.biz.nobody') });
  card._tip = () => t('trait.card-tip', { name: '', title: T.title, trait: T.name, rule: traitRule(T), flavor: T.flavor }); card.classList.add('has-tip'); guided(card, 'boss-trait');
  const who = Object.entries(D.ROSTER).filter(([, X]) => X.trait === id).map(([, X]) => X.name);
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('cards.biz.about') }), field('name', text('name')), field('title', text('title')), field('flavor', text('flavor', true)),
    fieldRow(lab('cards.biz.rule'), h('p', { html: traitRule(T) })), fieldRow(lab('cards.biz.who'), h('p', { text: who.join(', ') || t('cards.biz.nobody') })),
    h('span', { class: 'cap', text: t('cards.biz.effects') }), effectsEditor(id, redraw),
    h('div', { class: 'row' }, guided(tableBtn(), 'build-option'))),
  h('div', { class: 'col' }, h('span', { class: 'cap', text: t('maker.preview') }), h('div', { class: 'card-preview' }, card)));
}
