// Athlete cards on screen (docs/ATHLETE-CARDS.md): a card's front (the athlete posed, drawn in the TV's six tones) and
// back (the season's line and the career), turned over with a click; an Athlete Pack opened; the binder in the Library.
import { h } from './core.js';
import { screen, W, E, S, K, H, M } from './pix.js';
import { bigHead } from './channels/packing.js';
import * as R from '../run.js';
import * as AC from '../athletes.js';
import { t } from '../text.js';

const CW = 48, CH = 64, Z = 3;
const SPORT_BG = { packing: M, globall: E, kickball: E, dribblehoops: S, gridiron: E, fastcar: S, beast: M };
// the front: the athlete in their side's colours, head and shoulders, the number on the shirt, the name along the foot
function front(card) {
  const scr = screen(CW, CH), dark = card.kit?.shirt === 'dark', shirt = dark ? S : H, trim = dark ? H : S;
  scr.fill(SPORT_BG[card.sport] ?? M); for (let y = 2; y < CH; y += 5) scr.rect(0, y, CW, 1, darkOf(SPORT_BG[card.sport] ?? M));
  scr.rect(1, 1, CW - 2, 1, W); scr.rect(1, CH - 2, CW - 2, 1, W); scr.rect(1, 1, 1, CH - 2, W); scr.rect(CW - 2, 1, 1, CH - 2, W); // (the border)
  scr.ellipse(24, 50, 19, 13, K); scr.ellipse(24, 50, 18, 12, shirt);
  if (card.kit?.pattern === 'stripes') for (let x = 8; x < 42; x += 5) scr.rect(x, 39, 2, 14, trim);
  if (card.kit?.pattern === 'hoops') for (let y = 41; y < 54; y += 4) scr.rect(7, y, 34, 2, trim);
  if (card.num != null) { const n = String(card.num); scr.text(n, 24 - n.length * 2, 44, dark ? W : K); }
  if (card.animal) bigHead(scr, 24, 22, card.animal, 2, 1);
  else { scr.ellipse(24, 26, 12, 12, K); scr.ellipse(24, 26, 11, 11, H); const k = String(card.kind || '?').slice(0, 1).toUpperCase(); scr.text(k, 22, 23, K); } // (a runner: its kind's mark)
  scr.rect(2, CH - 11, CW - 4, 8, K); const nm = String(card.name).toUpperCase().slice(0, 11); scr.text(nm, Math.max(3, 24 - nm.length * 2), CH - 9, W);
  const cv = h('canvas', { class: 'ac-front', width: CW, height: CH }), cx = cv.getContext('2d'), img = cx.createImageData(CW, CH); scr.toImage(img); cx.putImageData(img, 0, 0);
  cv.style.width = `${CW * Z}px`; cv.style.height = `${CH * Z}px`; return cv;
}
const darkOf = (c) => (c === M ? S : c === E ? M : c === S ? K : c === H ? E : c);
// a card: its front, turned over (a click) its back. owned: how many you have (0: an empty sleeve)
export function athleteCard(card, owned = 1) {
  if (!owned) return h('div', { class: 'ac-card ac-missing', title: t('ac.missing', { rank: card.rank }) }, h('b', { text: `#${card.rank}` }), h('small', { text: t(`ac.sport.${card.sport}`) }));
  const back = h('div', { class: 'ac-back' }, h('b', { text: card.name }), h('small', { class: 'dim', text: `${t(`ac.sport.${card.sport}`)} · ${t('ac.rank', { rank: card.rank, season: card.id.split(':')[0] })}` }),
    ...R.athleteBack(card).map(([k, v]) => h('div', { class: 'row between ac-line' }, h('span', { class: 'dim', text: k }), h('span', { text: v }))));
  const el = h('div', { class: 'ac-card clickable', title: t('ac.flip') }, front(card), back, owned > 1 ? h('i', { class: 'ac-count', text: `×${owned}` }) : null);
  el.onclick = () => el.classList.toggle('flipped');
  return el;
}
// a pack just opened: its cards, new ones marked
export function packReveal(cards, fresh) {
  return h('div', { class: 'row wrap ac-pack' }, ...cards.map((c) => { const e = athleteCard(c, 1); if (fresh.has(c.id)) e.append(h('i', { class: 'ac-new', text: t('ac.new') })); return e; }));
}
// the binder: the season's set, its seven collections, what you have of each
export function binder() {
  const set = R.athleteSet(), have = AC.collection().have;
  return [h('p', { class: 'sub ac-binder-sub', text: t('ac.binder.sub', { season: set.season }) }),
    ...set.collections.map((c) => { const p = AC.progress(set, c.sport);
      return h('div', { class: 'col ac-coll' }, h('div', { class: 'row between' }, h('h3', { text: t(`ac.sport.${c.sport}`) }), h('span', { class: p.done ? 'good' : 'dim', text: p.done ? t('ac.complete') : t('ac.progress', { got: p.got, of: p.of }) })),
        h('div', { class: 'row wrap ac-row' }, ...c.cards.map((x) => athleteCard(x, have[x.id] || 0)))); })];
}
