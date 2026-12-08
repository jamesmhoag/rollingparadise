// Build mode: the Gear maker, the one place each piece of gear is set up and looks: wallets, jackets, drinks and foil
// packs. What they do (a wallet's card slots, pass slots and alley roll; a jacket's stat changes, its class and when it
// is sold; a drink's effect, price and sips, with what every drink shares; a pack's floor, with what every pack
// shares), and how they look: what they are made of (any
// finish: the dice materials, and the cloths and hides), their colour and trim, a clasp or a collar, stitching or
// buttons, an emblem, a glint and a sparkle. The look is drawn as you change it, three times its size. Numbers keep to
// what the drawn shapes can show (LOOK_BOUNDS).
import { h, btn, toast, lab, guided } from './core.js';
import { draftForm, numIn, askId, makerPage, previewCol } from './form.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { t } from '../text.js';
import { cardEl, passEl, drinkEl } from './parts.js';
import { walletEl, jacketEl } from './gear.js';
import { finishOn } from './finish.js';
import { MARK_HOWS, JACKET_BADGES, JACKET_TIES, SILK_PATTERNS, FINISHES, JACKET_CLOSURES, JACKET_CUFFS, JACKET_COLLARS, JACKET_STYLES, LOOK_BOUNDS, NEW_JACKET, NEW_WALLET, WALLET_CLASPS, WALLET_TYPES, jacketLook, walletLook, packLook, PACK_PATTERNS, drinkLook, DRINK_VESSELS, DRINK_LIQUIDS, DRINK_FOAMS, DRINK_STEAMS, DRINK_GARNISHES, DRINK_CRUSTS, DRINK_TOYS, DRINK_ART, DRINK_SPRINKLES, DRINK_PICKS, DRINK_BITS, DRINK_TOASTS, DRINK_SWORDS, DRINK_WHIPS } from '../content/finishes.js';
import { packStage } from './gear3d.js';
import { cardInside } from './foilpack.js';
import { SYMBOLS } from './symbols.js';

// the chips a jacket can give for unused draws, rolls or bids: value and shield chips, made chips that owe nothing, effect chips
const rewardChips = () => ['std', 'opp', 'block', 'counter', ...Object.keys(D.MADE_CHIPS).filter((k) => !(D.MADE_CHIPS[k].value < 0)), ...Object.keys(D.SHOP_CHIPS)];
const STATS = ['trickery', 'ingenuity', 'proficiency', 'charisma', 'cunning', 'conviction', 'balance', 'versatility', 'depth', 'vigor', 'tenacity'];
// (the settings every foil pack shares, kept with the shop's numbers in TUNING.shops but tuned here)
export const PACK_TUNING = ['packSize', 'packFoil', 'gemChance'];
export const gearKeys = () => [...Object.keys(D.WALLETS).map((k) => `w:${k}`), ...Object.keys(D.JACKETS).map((k) => `j:${k}`), ...packQs().map((q) => `p:${q}`), ...D.DRINKS.map((d, i) => `d:${i}`)];
// (each drink's glass in the maker, as far as it has been drunk: sips left, refills left)
const SIPPING = new Map();
const packQs = () => D.PACKS.map((P, q) => (P ? q : 0)).filter(Boolean);
// the table and id a gear key names (w: a wallet, j: a jacket, p: a foil pack, by its quality, d: a drink, by its place on the menu)
export const gearTable = (key) => ({ w: 'WALLETS', j: 'JACKETS', p: 'PACKS', d: 'DRINKS' })[key?.[0]] || 'WALLETS';
export function gearList(sel, pick, filter = '') {
  const hit = (k, n) => !filter || `${k} ${n}`.toLowerCase().includes(filter);
  const item = (key, name, sub) => h('button', { class: `b-item ${sel === key ? 'on' : ''} ${B.changed(D.subPath(gearTable(key), key.slice(2))) ? 'ch' : ''}`, onclick: () => pick(key) }, h('b', { text: name }), h('small', { text: sub }));
  return [h('div', { class: 'row' }, btn(t('gear.new.wallet'), () => { const id = newGear('WALLETS'); if (id) pick(`w:${id}`); }, null, 'small go'), btn(t('gear.new.jacket'), () => { const id = newGear('JACKETS'); if (id) pick(`j:${id}`); }, null, 'small go'), btn(t('gear.new.drink'), () => { const i = newDrink(); if (i != null) pick(`d:${i}`); }, null, 'small go')),
    h('span', { class: 'cap', text: t('gear.wallets') }), ...Object.entries(D.WALLETS).filter(([k, W]) => hit(k, W.name)).map(([k, W]) => item(`w:${k}`, W.name, t('gear.wallet.sub', { slots: W.slots, passes: W.passes ?? 1, keep: W.keep }))),
    h('span', { class: 'cap', text: t('gear.jackets') }), ...Object.entries(D.JACKETS).filter(([k, J]) => hit(k, J.name)).map(([k, J]) => item(`j:${k}`, J.name, J.effect || '')),
    h('span', { class: 'cap', text: t('gear.drinks') }), ...D.DRINKS.map((d, i) => [d, i]).filter(([d]) => hit(d.id, d.name)).map(([d, i]) => item(`d:${i}`, d.name, DRINK_VESSELS[drinkLook(d).vessel])),
    h('span', { class: 'cap', text: t('gear.packs') }), ...packQs().filter((q) => hit(String(q), D.PACKS[q].name)).map((q) => item(`p:${q}`, D.PACKS[q].name, t('gear.pack.sub', { floor: D.PACKS[q].floor })))];
}
// a new drink on the menu: the first one's numbers, a plain glass of something, under an id of its own
function newDrink() {
  const ids = D.DRINKS.map((d) => d.id), id = askId(t('gear.newId'), 'new_drink', (x) => ids.includes(x)); if (!id) return null;
  const n = D.DRINKS.length; B.setValue(D.subPath('DRINKS', String(n)), { ...JSON.parse(JSON.stringify(D.DRINKS[0])), id, name: t('gear.drink.new'), look: { vessel: 'tumbler', ice: 2 } }); return n;
}
export function newGear(table) {
  const id = askId(t('gear.newId'), table === 'WALLETS' ? 'new_wallet' : 'new_jacket', D.TABLES[table]); if (!id) return null;
  B.setValue(D.subPath(table, id), JSON.parse(JSON.stringify(table === 'WALLETS' ? NEW_WALLET : NEW_JACKET))); B.setValue(D.subPath(D.subPath('FLAVOR', table), id), ''); return id;
}
// what every piece's form shares: a labelled field, a live colour, every finish as a swatch in the piece's colour
// (click one to make the piece of it), and the opening of its look (material, colour, glint and sparkle)
function pieceForm(F) {
  const field = (k, el, ks) => F.field(lab(`gear.f.${k}`), el, ks), colour = (ks, v) => F.colour(ks, v, { live: true });
  const mats = (ks, cur, col) => h('div', { class: 'row wrap fin-pick' }, ...Object.entries(FINISHES).map(([k, Fi]) => { const sw = finishOn(h('span', { class: 'fin-swatch' }), { m: k, color: col });
    const b = btn('', () => F.set(ks, k), `<b>${Fi.name}</b><p>${Fi.text}</p>`, `small fin-btn ${cur === k ? 'on' : ''}`); b.append(sw, h('small', { text: Fi.name })); return guided(b, 'build-option'); }));
  const made = (L, shine = true) => [h('span', { class: 'cap', text: t('gear.part.made') }), field('mat', mats(['look', 'mat'], L.mat, L.color), ['look', 'mat']), field('color', colour(['look', 'color'], L.color), ['look', 'color']),
    ...(shine ? [field('glint', F.check(['look', 'glint'], L.glint), ['look', 'glint']), field('sparkle', F.check(['look', 'sparkle'], L.sparkle), ['look', 'sparkle']),
      // (how worn, and, worn, how: its colour faded, scuffed, torn where it is most worn)
      ...('wear' in L ? [field('wear', F.range(['look', 'wear'], L.wear, { min: 0, max: 1, step: 0.05 }), ['look', 'wear']),
        ...(L.wear > 0 ? ['wearFade', 'wearScuff', 'wearTear'].map((k) => field(k, F.range(['look', k], L[k], { min: 0, max: 1, step: 0.05 }), ['look', k])) : [])] : [])] : [])];
  // the emblem: a symbol, its colour (and, given `mats`, what it is made of)
  const emblem = (L, withMat) => [h('span', { class: 'cap', text: t('gear.part.emblem') }), field('symbol', F.select(['look', 'symbol', 'id'], syms, L.symbol?.id || null), ['look', 'symbol']),
    L.symbol ? field('symbolColor', colour(['look', 'symbol', 'color'], L.symbol.color), ['look', 'symbol', 'color']) : null,
    field('teamMark', F.select(['look', 'teamMark', 'code'], [['', t('gear.symbol.none')], ...Object.keys(D.LOGOS || {}).map((k) => [k, k])], L.teamMark?.code || ''), ['look', 'teamMark', 'code']),
    L.teamMark?.code ? field('teamMarkColor', colour(['look', 'teamMark', 'color'], L.teamMark.color || ''), ['look', 'teamMark', 'color']) : null,
    L.symbol && withMat ? field('symbolMat', F.select(['look', 'symbol', 'mat'], [[null, t('gear.symbol.plain')], ...Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name])], L.symbol.mat || null), ['look', 'symbol', 'mat']) : null];
  const syms = [[null, t('gear.symbol.none')], ...Object.keys(SYMBOLS).map((k) => [k, k])];
  const preview = (el, key) => h('div', {}, h('span', { class: 'cap', text: t('maker.preview') }), el, h('p', { class: 'sub', text: t(key) }));
  // a mark worked into its surface: words, a symbol, and how it is put there
  const mark = (M) => [h('span', { class: 'cap', text: t('gear.part.mark') }), field('markText', F.text(['look', 'mark', 'text'], M?.text || ''), ['look', 'mark', 'text']),
    field('markSymbol', F.select(['look', 'mark', 'symbol'], [['', t('gear.symbol.none')], ...Object.keys(SYMBOLS).map((k) => [k, k])], M?.symbol || ''), ['look', 'mark', 'symbol']),
    field('markHow', F.select(['look', 'mark', 'how'], Object.entries(MARK_HOWS), M?.how || 'engrave'), ['look', 'mark', 'how']), faceField(['look', 'mark', 'font'], M?.font || 'formal')];
  // a face for words on the piece: any the game has, as a sign's name can have (content/assets.js)
  const faceField = (ks, v) => field('font', F.select(ks, Object.keys(D.FONTS).map((f) => [f, t(`font.${f}`)]), v), ks);
  // settings every piece of its kind shares (TUNING: one section, some of its keys), tuned here with the pieces
  const shared = (sec, keys, cap) => { const S = draftForm(D.subPath('TUNING', sec), F.redraw), T = D.TUNING[sec] || {};
    return [h('span', { class: 'cap', text: t(cap) }), ...keys.map((k) => S.field(lab(`tuner.${sec}.${k}`), numIn(T[k], (n) => n != null && S.set([k], n), { step: 'any' }), [k]))]; };
  return { field, colour, mats, made, preview, emblem, mark, faceField, shared };
}
export function gearMaker(key, redraw) {
  if (key?.[0] === 'p') return packMaker(+key.slice(2), redraw);
  if (key?.[0] === 'd') return drinkMaker(+key.slice(2), redraw);
  const wallet = key?.[0] === 'w', table = wallet ? 'WALLETS' : 'JACKETS', id = key?.slice(2), X = D.TABLES[table]?.[id]; if (!X) return h('p', { class: 'sub', text: t('maker.none') });
  const F = draftForm(D.subPath(table, id), redraw), { set, text, select, check } = F, L = wallet ? walletLook(id, X) : jacketLook(id, X);
  const { field, colour, made, preview: shown, emblem, mark, faceField } = pieceForm(F);
  const num = (ks, v, lo = 0, hi = 1e12) => F.number(ks, v ?? 0, { min: lo, max: hi, w: '110px', blank: 0 });
  const bounded = (ks, v, b) => F.range(ks, v, { min: LOOK_BOUNDS[b][0], max: LOOK_BOUNDS[b][1] });
  // one part of the piece: what it is made of (or as the piece is) and its colour
  const matList = [[null, t('gear.part.same')], ...Object.entries(FINISHES).map(([k, F]) => [k, F.name])];
  const part = (k, P, key = k === 'wadLook' ? 'wad' : k) => field(k, h('span', { class: 'row wrap' }, select(['look', key, 'mat'], matList, X.look?.[key]?.mat || null), colour(['look', key, 'color'], P.color || L.color)), ['look', key]);
  const lookFields = [
    ...made(L),
    h('span', { class: 'cap', text: t('gear.part.cut') }),
    ...(wallet ? [field('type', select(['look', 'type'], Object.entries(WALLET_TYPES), L.type), ['look', 'type']), part('pocket', L.pocket),
      field('trim', colour(['look', 'trim'], L.trim || L.color), ['look', 'trim']), field('lining', colour(['look', 'lining'], L.lining || '#1a1410'), ['look', 'lining']),
      field('stitch', check(['look', 'stitch'], L.stitch), ['look', 'stitch']), field('round', bounded(['look', 'round'], L.round, 'round'), ['look', 'round']),
      // a clip's wad under its arm: off unless turned on, then made of any material
      ...(L.type === 'clip' ? [field('wad', check(['look', 'wad', 'on'], !!L.wad), ['look', 'wad', 'on']), ...(L.wad ? [part('wadLook', L.wad)] : [])] : []),
      ...(L.type === 'clasped' ? [field('flap', bounded(['look', 'flap'], L.flap, 'flap'), ['look', 'flap'])] : []),
      // hardware: its closure (a pouch's or a clutch's), what all its hardware is made of and how big, a chain at its side, rivets
      ...(L.type === 'clip' ? [] : [h('span', { class: 'cap', text: t('gear.part.hardware') }),
        ...(L.type === 'clasped' || L.type === 'clutch' ? [field('clasp', select(['look', 'clasp'], Object.entries(WALLET_CLASPS), L.clasp), ['look', 'clasp'])] : []),
        field('hardware', h('span', { class: 'row wrap' }, select(['look', 'hardware', 'mat'], matList.slice(1), L.hardware.mat), colour(['look', 'hardware', 'color'], L.hardware.color)), ['look', 'hardware']),
        field('hwSize', bounded(['look', 'hardware', 'size'], L.hardware.size, 'hwSize'), ['look', 'hardware', 'size']),
        field('chain', h('span', { class: 'row wrap' }, check(['look', 'chain', 'on'], !!L.chain), ...(L.chain ? [select(['look', 'chain', 'mat'], matList.slice(1), L.chain.mat), colour(['look', 'chain', 'color'], L.chain.color)] : [])), ['look', 'chain']),
        ...(L.chain ? [field('links', bounded(['look', 'chain', 'links'], L.chain.links, 'links'), ['look', 'chain', 'links'])] : []),
        field('rivets', check(['look', 'rivets'], L.rivets), ['look', 'rivets'])]), ...(L.type === 'clip' ? [] : mark(L.mark))]
      : [field('style', select(['look', 'style'], Object.entries(JACKET_STYLES), L.style), ['look', 'style']), field('sleeveless', h('span', { class: 'row wrap' }, check(['look', 'sleeveless'], L.sleeveless), ...(L.sleeveless ? [h('label', { class: 'b-check' }, t('gear.f.torn'), check(['look', 'torn'], L.torn))] : [])), ['look', 'sleeveless']), ...(L.sleeveless ? [] : [part('sleeves', L.sleeves)]), part('trim', L.trim),
        // (its lining: a colour, what it is made of, a pattern on it in a second colour)
        field('lining', h('span', { class: 'row wrap' }, colour(['look', 'lining'], L.lining || '#000000'), select(['look', 'liningMat'], matList.slice(1), L.liningMat), select(['look', 'liningPattern'], Object.entries(SILK_PATTERNS), L.liningPattern),
          ...(L.liningPattern !== 'plain' ? [colour(['look', 'liningInk'], L.liningInk)] : [])), ['look', 'lining']), field('collar', select(['look', 'collar'], Object.entries(JACKET_COLLARS), L.collar), ['look', 'collar']),
        field('closure', select(['look', 'closure'], Object.entries(JACKET_CLOSURES), L.closure), ['look', 'closure']),
        ...(L.closure === 'buttons' ? [field('buttons', bounded(['look', 'buttons'], L.buttons, 'buttons'), ['look', 'buttons']), field('buttonColor', colour(['look', 'buttonColor'], L.buttonColor || '#f1e7c8'), ['look', 'buttonColor'])] : []),
        field('cuff', select(['look', 'cuff'], Object.entries(JACKET_CUFFS), L.cuff), ['look', 'cuff']), ...(L.cuff === 'none' ? [] : [field('cuffDepth', bounded(['look', 'cuffDepth'], L.cuffDepth, 'cuffDepth'), ['look', 'cuffDepth'])]),
        field('ribbed', check(['look', 'ribbed'], L.ribbed), ['look', 'ribbed']), field('pockets', bounded(['look', 'pockets'], L.pockets, 'pockets'), ['look', 'pockets']), field('length', bounded(['look', 'length'], L.length, 'length'), ['look', 'length']),
        // patches and lettering: at the elbows, a letter on the chest, a club's patch on the back
        h('span', { class: 'cap', text: t('gear.part.work') }),
        field('elbows', h('span', { class: 'row wrap' }, check(['look', 'elbows', 'on'], !!L.elbows), ...(L.elbows ? [select(['look', 'elbows', 'mat'], matList.slice(1), L.elbows.mat), colour(['look', 'elbows', 'color'], L.elbows.color)] : [])), ['look', 'elbows']),
        field('letter', check(['look', 'letter', 'on'], !!L.letter), ['look', 'letter', 'on']),
        ...(L.letter ? [field('letterText', text(['look', 'letter', 'text'], L.letter.text), ['look', 'letter', 'text']), field('letterColor', h('span', { class: 'row wrap' }, select(['look', 'letter', 'mat'], matList.slice(1), L.letter.mat), colour(['look', 'letter', 'color'], L.letter.color)), ['look', 'letter', 'color']),
          field('letterEdge', colour(['look', 'letter', 'edge'], L.letter.edge), ['look', 'letter', 'edge']), faceField(['look', 'letter', 'font'], L.letter.font)] : []),
        field('patch', check(['look', 'patch', 'on'], !!L.patch), ['look', 'patch', 'on']),
        ...(L.patch ? [field('patchTop', text(['look', 'patch', 'top'], L.patch.top), ['look', 'patch', 'top']), field('patchSymbol', select(['look', 'patch', 'symbol'], [['', t('gear.symbol.none')], ...Object.keys(SYMBOLS).map((k) => [k, k])], L.patch.symbol || ''), ['look', 'patch', 'symbol']),
          field('patchBottom', text(['look', 'patch', 'bottom'], L.patch.bottom), ['look', 'patch', 'bottom']), faceField(['look', 'patch', 'font'], L.patch.font),
          field('patchColors', h('span', { class: 'row wrap' }, colour(['look', 'patch', 'color'], L.patch.color), colour(['look', 'patch', 'ink'], L.patch.ink), colour(['look', 'patch', 'edge'], L.patch.edge)), ['look', 'patch', 'color'])] : []),
        field('badges', select(['look', 'badges'], Object.entries(JACKET_BADGES), L.journey ? 'journey' : String(L.badges)), ['look', 'badges']),
        // what is worn with it: a shirt front, a tie, a pocket square
        h('span', { class: 'cap', text: t('gear.part.worn') }),
        field('shirt', h('span', { class: 'row wrap' }, check(['look', 'shirtOn'], !!L.shirt), ...(L.shirt ? [colour(['look', 'shirt'], L.shirt), select(['look', 'shirtMat'], matList.slice(1), L.shirtMat)] : [])), ['look', 'shirt']),
        field('tie', h('span', { class: 'row wrap' }, select(['look', 'tie'], Object.entries(JACKET_TIES), L.tie), ...(L.tie !== 'none' ? [colour(['look', 'tieColor'], L.tieColor), select(['look', 'tiePattern'], Object.entries(SILK_PATTERNS), L.tiePattern), ...(L.tiePattern !== 'plain' ? [colour(['look', 'tieInk'], L.tieInk)] : [])] : [])), ['look', 'tie']),
        field('square', h('span', { class: 'row wrap' }, check(['look', 'squareOn'], !!L.square), ...(L.square ? [colour(['look', 'square'], L.square), select(['look', 'squarePattern'], Object.entries(SILK_PATTERNS), L.squarePattern), ...(L.squarePattern !== 'plain' ? [colour(['look', 'squareInk'], L.squareInk)] : [])] : [])), ['look', 'square'])]),
    ...emblem(L, true)];
  const sold = [field('price', num(['price'], X.price), ['price']), field('level', num(['level'], X.level, 0, 4), ['level'])]; // what it costs, and the floor it is sold from
  const rules = wallet ? [
    field('name', text(['name'], X.name), ['name']),
    field('slots', bounded(['slots'], Math.min(LOOK_BOUNDS.slots[1], X.slots ?? 0), 'slots'), ['slots']), field('passes', bounded(['passes'], Math.max(1, Math.min(LOOK_BOUNDS.passes[1], X.passes ?? 1)), 'passes'), ['passes']),
    field('tickets', bounded(['tickets'], Math.max(LOOK_BOUNDS.tickets[0], Math.min(LOOK_BOUNDS.tickets[1], X.tickets ?? 3)), 'tickets'), ['tickets']),
    field('keep', bounded(['keep'], Math.max(LOOK_BOUNDS.keep[0], Math.min(LOOK_BOUNDS.keep[1], X.keep ?? 10)), 'keep'), ['keep']),
    ...sold, field('crown', check(['crown'], X.crown), ['crown'])]
    : [field('name', text(['name'], X.name), ['name']), field('effect', text(['effect'], X.effect), ['effect']),
      field('mods', h('div', { class: 'row wrap' }, ...STATS.map((k) => h('label', { class: 'b-check' }, D.STATS[k]?.name || k, numIn(X.mods?.[k] ?? 0, (n) => { const m = { ...(X.mods || {}) }; if (n) m[k] = n; else delete m[k]; set(['mods'], m); }, { min: -3, max: 3, whole: true, blank: 0, w: '52px' })))), ['mods']),
      field('cls', select(['cls'], [[null, t('maker.anyClass')], ...Object.entries(D.CLASSES).map(([k, K]) => [k, K.name])], X.cls || null), ['cls']),
      // what it brings to the table besides its stats: money in its pocket, a wager modifier, its own reward chips
      field('purse', num(['purse'], X.purse ?? 0), ['purse']),
      field('pockets', F.number(['pockets'], X.pockets ?? D.TUNING.take.pockets ?? 2, { min: 0, max: 6, whole: true, w: '70px' }), ['pockets']),
      field('wager', F.number(['wager'], X.wager ?? 0, { min: -90, max: 200, whole: true, blank: 0, w: '70px' }), ['wager']),
      field('reward', h('div', { class: 'col' }, ...['draw', 'roll', 'bid'].map((k) => h('label', { class: 'row' }, h('span', { class: 'dim', text: t(`gear.reward.${k}`) }),
        F.select(['reward', k], [['', t('gear.reward.none')], ...rewardChips().map((id) => [id, D.layName(id)])], X.reward?.[k] || '', { parse: (x) => x || null })))), ['reward']),
      ...sold];
  // a wallet is shown holding a few things, as it will open in play: as many sample cards as it has slots (three at most) and a pass
  const sample = () => ({ cards: D.STARTER_CARDS.slice(0, Math.min(3, X.slots || 0)).map((c) => cardEl(c)), passes: [passEl(1)] });
  const preview = h('div', { class: 'gear-preview' }, wallet ? walletEl(id, '', sample()) : jacketEl(id));
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('span', { class: 'cap', text: t('gear.part.rules') }), ...rules, ...lookFields.filter(Boolean)),
    shown(preview, wallet ? 'gear.preview.wallet' : 'gear.preview.jacket'));
}

// A foil pack's look: the foil, its label and lettering, the crimps, an emblem, how crumpled it is and the notch. The
// preview is the pack itself: drag across its top to tear it, as in play (a fresh one each time the look changes).
function packMaker(q, redraw) {
  const P = D.PACKS[q]; if (!P) return h('p', { class: 'sub', text: t('maker.none') });
  const F = draftForm(D.subPath('PACKS', String(q)), redraw), { text, select } = F, L = packLook(q, P);
  const { field, colour, made, preview: shown, emblem, faceField, shared } = pieceForm(F);
  const matList = Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name]);
  const part = (k, Pt) => field(k, h('span', { class: 'row wrap' }, select(['look', k, 'mat'], matList, Pt.mat), colour(['look', k, 'color'], Pt.color)), ['look', k]);
  const fields = [
    h('span', { class: 'cap', text: t('gear.part.rules') }), field('name', text(['name'], P.name), ['name']),
    field('floor', F.number(['floor'], P.floor ?? q, { min: 1, max: 4, whole: true, w: '70px' }), ['floor']), ...shared('shops', PACK_TUNING, 'gear.part.everyPack'), ...made(L, false),
    field('wrinkle', F.range(['look', 'wrinkle'], L.wrinkle, { min: 0, max: 1, step: 0.1 }), ['look', 'wrinkle']),
    h('span', { class: 'cap', text: t('gear.part.print') }), field('pattern', select(['look', 'print', 'pattern'], Object.entries(PACK_PATTERNS), L.print.pattern), ['look', 'print', 'pattern']),
    field('inks', h('span', { class: 'row wrap' }, colour(['look', 'print', 'colors', 0], L.print.colors[0]), colour(['look', 'print', 'colors', 1], L.print.colors[1])), ['look', 'print', 'colors']),
    field('fade', h('span', { class: 'row wrap' }, F.check(['look', 'print', 'fade'], !!L.print.fade), ...(L.print.fade ? [colour(['look', 'print', 'fade'], L.print.fade)] : [])), ['look', 'print', 'fade']),
    field('inkFade', h('span', { class: 'row wrap' }, F.check(['look', 'print', 'inkFade'], !!L.print.inkFade), ...(L.print.inkFade ? [colour(['look', 'print', 'inkFade'], L.print.inkFade)] : [])), ['look', 'print', 'inkFade']),
    ...(L.print.fade || L.print.inkFade ? [field('angle', F.range(['look', 'print', 'angle'], L.print.angle, { min: 0, max: 360, step: 15 }), ['look', 'print', 'angle'])] : []),
    field('clear', F.range(['look', 'print', 'clear'], L.print.clear, { min: 0, max: 1, step: 0.05 }), ['look', 'print', 'clear']),
    field('shine', F.range(['look', 'print', 'shine'], L.print.shine, { min: 0, max: 1, step: 0.05 }), ['look', 'print', 'shine']),
    h('span', { class: 'cap', text: t('gear.part.cut') }), field('label', colour(['look', 'label', 'color'], L.label.color), ['look', 'label']), field('ink', colour(['look', 'ink'], L.ink), ['look', 'ink']), faceField(['look', 'font'], L.font), part('crimp', L.crimp),
    field('tear', colour(['look', 'tear'], L.tear), ['look', 'tear']),
    ...emblem(L, false),
    ...(L.symbol ? [field('symbolSize', F.range(['look', 'symbol', 'size'], L.symbol.size, { min: 0.4, max: 2.5, step: 0.1 }), ['look', 'symbol', 'size']),
      field('symbolAt', h('span', { class: 'row wrap' }, F.range(['look', 'symbol', 'x'], L.symbol.x, { min: -1, max: 1, step: 0.05 }), F.range(['look', 'symbol', 'y'], L.symbol.y, { min: -1, max: 1, step: 0.05 })), ['look', 'symbol', 'x'])] : [])];
  const preview = h('div', { class: 'gear-preview pack-preview' });
  // (with a trick of its quality in it, seen as it is torn: take hold anywhere and pull down, as in play; a fresh pack each time the look changes)
  packStage(L, 220).then((S) => { if (!S) return; preview.append(S.canvas); let hold = false;
    const id = D.TRICK_IDS.find((k) => D.qualityOf(D.TRICKS[k]) === q) || D.TRICK_IDS[0]; cardInside(preview, S, { id, uid: 0, wear: 100 });
    const at = (e) => { const r = S.canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    S.canvas.onpointerdown = (e) => { hold = true; S.canvas.setPointerCapture(e.pointerId); S.tearAt(...at(e)); };
    S.canvas.onpointerup = () => { hold = false; };
    S.canvas.onpointermove = (e) => { const [x, y] = at(e); if (hold) { if (S.tearAt(x, y) >= 0.72) S.rip(1); } else S.draw(new DOMMatrix().rotateSelf(-8 - (y - 0.5) * 20, 16 + (x - 0.5) * 30, 0)); }; });
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, ...fields.filter(Boolean)),
    shown(preview, 'gear.preview.pack'));
}

// A drink's look: the vessel (its shape, what it is made of, a band round its lip, a crust on it), the drink (what it
// is like, its colour, a layer floating on it, a head, ice, another drink sunk in it, a light in it), how it lives
// (fizz, sparks, steam, slosh), and what goes on it and in it (a straw, a garnish, a toy). The preview is the drink as
// it is everywhere, alive: hold it up to see it close.
function drinkMaker(i, redraw) {
  const d = D.DRINKS[i]; if (!d) return h('p', { class: 'sub', text: t('maker.none') });
  const F = draftForm(D.subPath('DRINKS', String(i)), redraw), { text, select, check } = F, L = drinkLook(d);
  const { field, colour, mats, preview: shown, mark, shared } = pieceForm(F);
  const range = (ks, v, hi, step = 1) => F.range(ks, v, { min: 0, max: hi, step });
  // (a material's colour, as chosen, and how strongly it is coloured: its strength's key beside the colour's)
  const tinted = (ks, key, sk) => [colour(ks, L.raw[key]), h('span', { class: 'dim', text: t('gear.drink.strength') }), range(sk, L.str[key] ?? 1, 1, 0.05)];
  // what it does: the attribute a sip raises (one, a random one, three at random, or all of them), by how much, what it
  // costs and how many sips are in it, and the word for it in the feed ("Soda Pop tickles …")
  const stats = [...Object.keys(D.STATS).map((k) => [k, D.STATS[k].name || k]), ...['random', 'tip', 'all'].map((k) => [k, t(`gear.drink.stat.${k}`)])];
  const opt = (o) => [[null, t('gear.drink.none')], ...Object.entries(o)];
  const fields = [
    h('span', { class: 'cap', text: t('gear.part.rules') }), field('name', text(['name'], d.name), ['name']), field('color', colour(['color'], d.color || '#ff86ea'), ['color']),
    field('verb', text(['verb'], d.verb || ''), ['verb']), field('stat', select(['stat'], stats, d.stat || 'trickery', { parse: (x) => x }), ['stat']),
    field('amt', F.number(['amt'], d.amt ?? 1, { min: 0, max: 9, whole: true, w: '70px' }), ['amt']), field('cost', F.number(['cost'], d.cost ?? 0, { min: 0, w: '110px' }), ['cost']),
    field('sips', F.number(['sips'], d.sips ?? 1, { min: 1, max: 12, whole: true, w: '70px' }), ['sips']), field('refill', F.number(['refill'], D.refillOf(d), { min: 0, w: '110px' }), ['refill']),
    ...shared('drinks', Object.keys(D.TUNING.drinks || {}), 'gear.part.everyDrink'),
    h('span', { class: 'cap', text: t('gear.drink.vessel') }), field('vessel', select(['look', 'vessel'], Object.entries(DRINK_VESSELS), L.vessel), ['look', 'vessel']),
    field('mat', mats(['look', 'mat'], L.mat, L.color), ['look', 'mat']), field('vesselColor', h('span', { class: 'row wrap' }, ...tinted(['look', 'color'], 'color', ['look', 'colorStrength'])), ['look', 'color']),
    field('rim', h('span', { class: 'row wrap' }, check(['look', 'rim', 'on'], !!L.rim), ...(L.rim ? [select(['look', 'rim', 'mat'], Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name]), L.rim.mat), ...tinted(['look', 'rim', 'color'], 'rim', ['look', 'rim', 'strength'])] : [])), ['look', 'rim']),
    field('crust', h('span', { class: 'row wrap' }, select(['look', 'crust'], opt(DRINK_CRUSTS), L.crust), ...(L.crust ? [colour(['look', 'crustColor'], L.crustColor)] : [])), ['look', 'crust']),
    ...mark(L.mark),
    h('span', { class: 'cap', text: t('gear.drink.drink') }), field('liquid', select(['look', 'liquid', 'mat'], Object.entries(DRINK_LIQUIDS), L.liquid.mat), ['look', 'liquid', 'mat']),
    field('liquidColor', colour(['look', 'liquid', 'color'], L.liquid.color), ['look', 'liquid', 'color']), field('liquidAlpha', range(['look', 'liquid', 'alpha'], L.liquid.alpha ?? 1, 1, 0.05), ['look', 'liquid', 'alpha']),
    ...(L.liquid.mat === 'liquid' ? [field('milk', h('span', { class: 'row wrap' }, range(['look', 'liquid', 'milk'], L.liquid.milk, 1, 0.05), ...(L.liquid.milk ? [colour(['look', 'liquid', 'milkColor'], L.liquid.milkColor)] : [])), ['look', 'liquid', 'milk'])] : []),
    field('gradient', h('span', { class: 'row wrap' }, check(['look', 'liquid', 'gradient'], !!L.liquid.bottom), ...(L.liquid.bottom ? [colour(['look', 'liquid', 'bottom'], L.liquid.bottom), range(['look', 'liquid', 'blend'], L.liquid.blend, 1, 0.05)] : [])), ['look', 'liquid', 'bottom']),
    field('layer', h('span', { class: 'row wrap' }, check(['look', 'liquid', 'layer'], !!L.liquid.top), ...(L.liquid.top ? [colour(['look', 'liquid', 'top'], L.liquid.top)] : [])), ['look', 'liquid', 'top']),
    field('foam', h('span', { class: 'row wrap' }, range(['look', 'foam'], L.foam, 1, 0.05), ...(L.foam ? [select(['look', 'foamStyle'], Object.entries(DRINK_FOAMS), L.foamStyle), colour(['look', 'foamColor'], L.foamColor)] : [])), ['look', 'foam']),
    ...(L.foam ? [field('art', h('span', { class: 'row wrap' }, select(['look', 'art'], opt(DRINK_ART), L.art), ...(L.art ? [colour(['look', 'artColor'], L.artColor)] : [])), ['look', 'art'])] : []),
    field('marsh', h('span', { class: 'row wrap' }, range(['look', 'marsh'], L.marsh, 6), ...(L.marsh ? [select(['look', 'marshToast'], Object.entries(DRINK_TOASTS), L.marshToast)] : [])), ['look', 'marsh']),
    field('whip', h('span', { class: 'row wrap' }, check(['look', 'whip'], L.whip), ...(L.whip ? [...tinted(['look', 'whipColor'], 'whipColor', ['look', 'whipStrength']), select(['look', 'whipFinish'], Object.entries(DRINK_WHIPS), L.whipFinish)] : [])), ['look', 'whip']),
    field('sprinkles', h('span', { class: 'row wrap' }, select(['look', 'sprinkles'], opt(DRINK_SPRINKLES), L.sprinkles), ...(L.sprinkles === 'one' ? [colour(['look', 'sprinkleColor'], L.sprinkleColor)] : [])), ['look', 'sprinkles']),
    field('ice', h('span', { class: 'row wrap' }, range(['look', 'ice'], L.ice, 16), ...(L.ice ? [check(['look', 'iceTinted'], !!L.iceColor), ...(L.iceColor ? tinted(['look', 'iceColor'], 'iceColor', ['look', 'iceStrength']) : [])] : [])), ['look', 'ice']),
    field('boba', h('span', { class: 'row wrap' }, range(['look', 'boba'], L.boba, 30), ...(L.boba ? [check(['look', 'bobaMix'], L.bobaMix), ...(L.bobaMix ? [] : [colour(['look', 'bobaColor'], L.bobaColor)])] : [])), ['look', 'boba']),
    field('inner', h('span', { class: 'row wrap' }, check(['look', 'inner', 'on'], !!L.inner), ...(L.inner ? [colour(['look', 'inner', 'color'], L.inner.color)] : [])), ['look', 'inner']),
    field('glow', check(['look', 'glow'], L.glow), ['look', 'glow']),
    h('span', { class: 'cap', text: t('gear.drink.life') }), field('fizz', h('span', { class: 'row wrap' }, check(['look', 'fizz'], L.fizz), ...(L.fizz ? [colour(['look', 'fizzColor'], L.fizzColor)] : [])), ['look', 'fizz']), field('sparkle', check(['look', 'sparkle'], L.sparkle), ['look', 'sparkle']),
    field('steam', h('span', { class: 'row wrap' }, check(['look', 'steam'], L.steam), ...(L.steam ? [select(['look', 'steamStyle'], Object.entries(DRINK_STEAMS), L.steamStyle), colour(['look', 'steamColor'], L.steamColor), F.range(['look', 'steamHeight'], L.steamHeight, { min: 0.4, max: 2, step: 0.1 })] : [])), ['look', 'steam']), field('slosh', check(['look', 'slosh'], L.slosh), ['look', 'slosh']),
    field('frost', range(['look', 'frost'], L.frost, 1, 0.05), ['look', 'frost']), field('condense', range(['look', 'condense'], L.condense, 1, 0.05), ['look', 'condense']), field('residue', range(['look', 'residue'], L.residue, 1, 0.05), ['look', 'residue']),
    h('span', { class: 'cap', text: t('gear.drink.extras') }),
    field('straw', h('span', { class: 'row wrap' }, check(['look', 'strawOn'], !!L.straw), ...(L.straw ? [...tinted(['look', 'straw'], 'straw', ['look', 'strawStrength']), select(['look', 'strawMat'], [[null, t('gear.pick.plastic')], ...Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name])], L.strawMat),
      check(['look', 'strawStripeOn'], !!L.strawStripe), ...(L.strawStripe ? tinted(['look', 'strawStripe'], 'strawStripe', ['look', 'strawStripeStrength']) : [])] : [])), ['look', 'straw']),
    field('garnish', h('span', { class: 'row wrap' }, select(['look', 'garnish'], opt(DRINK_GARNISHES), L.garnish), ...(L.garnish ? [colour(['look', 'garnishColor'], L.garnishColor)] : [])), ['look', 'garnish']),
    // (what is skewered, on what: up to three things on it, from the top; and what is dropped loose in it)
    field('pick', h('span', { class: 'row wrap' }, select(['look', 'pick'], opt(DRINK_PICKS), L.pick), ...(L.pick && L.pick !== 'straw' ? tinted(['look', 'pickColor'], 'pickColor', ['look', 'pickStrength']) : []),
      ...(L.pick === 'sword' ? [select(['look', 'swordStyle'], Object.entries(DRINK_SWORDS), L.swordStyle)] : []),
      ...(L.pick === 'sword' || L.pick === 'pick' ? [select(['look', 'pickMat'], [[null, t(L.pick === 'sword' ? 'gear.pick.plastic' : 'gear.pick.wood')], ...Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name])], L.pickMat)] : [])), ['look', 'pick']),
    ...(L.pick === 'sword' || L.garnish === 'celery' ? [field('reach', range(['look', 'reach'], L.reach, 1, 0.05), ['look', 'reach'])] : []),
    ...(L.pick ? [field('skewer', h('span', { class: 'row wrap' }, ...[0, 1, 2].map((k) => select(['look', 'skewer', k], opt(DRINK_BITS), L.skewer[k] || null))), ['look', 'skewer'])] : []),
    field('loose', h('div', { class: 'col' }, ...Object.entries(DRINK_BITS).map(([k, name]) => h('label', { class: 'row' }, h('span', { class: 'dim', text: name }), range(['look', 'loose', k], L.loose[k], 6)))), ['look', 'loose']),
    field('spice', h('span', { class: 'row wrap' }, range(['look', 'spice'], L.spice, 1, 0.05), ...(L.spice ? [colour(['look', 'spiceColor'], L.spiceColor)] : [])), ['look', 'spice']),
    field('toy', h('span', { class: 'row wrap' }, select(['look', 'toy'], opt(DRINK_TOYS), L.toy), ...(L.toy ? [...tinted(['look', 'toyColor'], 'toyColor', ['look', 'toyStrength']), select(['look', 'toyMat'], Object.entries(FINISHES).map(([k, Fi]) => [k, Fi.name]), L.toyMat)] : [])), ['look', 'toy']),
    field('gems', h('span', { class: 'row wrap' }, range(['look', 'gems'], L.gems, 3), ...(L.gems ? [colour(['look', 'gemColor'], L.gemColor)] : [])), ['look', 'gems']),
    field('coins', h('span', { class: 'row wrap' }, range(['look', 'coins'], L.coins, 6), ...(L.coins ? [colour(['look', 'coinColor'], L.coinColor)] : [])), ['look', 'coins'])];
  // (the glass as it would be in your hand: click its number to take a sip, and once it is empty, to have it refilled, once)
  const max = d.sips || 3, P = SIPPING.get(d.id) || { left: max, refills: 1 }; SIPPING.set(d.id, P); P.left = Math.min(P.left, max);
  const glass = h('div', { class: 'gear-preview drink-preview' });
  const pour = () => { const el = drinkEl(d, P.left, max), num = el.querySelector('b'); glass.replaceChildren(el); if (!num) return;
    num.classList.add('sip-num'); num.title = t(P.left > 0 ? 'gear.drink.sip' : P.refills > 0 ? 'gear.drink.refill' : 'gear.drink.dry');
    num.onpointerdown = (e) => e.stopPropagation();
    num.onclick = (e) => { e.stopPropagation(); if (P.left > 0) P.left--; else if (P.refills > 0) { P.refills--; P.left = max; } else { P.left = max; P.refills = 1; } pour(); }; };
  pour();
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, ...fields), shown(glass, 'gear.preview.drink'));
}
