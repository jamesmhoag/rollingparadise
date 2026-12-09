// Build → Kit maker (GT-4d): each club's kit in all four leagues, as the TV draws it. The shirt (light or dark), its
// pattern in the side's accent (how big its repeat, how broad its bands), and the print: what goes across the back
// (his kind, the club's name, nothing) and where, how big and how arched; the number on the back and on the front
// (in the middle, at his left or his right, or none); the club's mark on the chest; the letters (the club's own face,
// the TV's, or any display face) and a line round them. Beside it the kit on a player, front, back and turned, at the
// three sizes the TV shows players (a close-up, the play, far off) and zoomed in. Edits go into the build draft (KITS).
import { h, btn } from './core.js';
import * as D from '../data.js';
import { draftForm, rangeIn, pick, checkIn } from './form.js';
import { t } from '../text.js';
import { screen, W, E, S, K, H, M } from './pix.js';
import { athlete, BUILDS } from './athlete.js';
import { head3 } from './heads3d.js';
import { F } from './channels/globall.js';
import { printFor } from './kitprint.js';
import { MARKED } from '../content/gridlogos.js';
import { leagueList } from './logomaker.js';
import { KIT_PATTERNS, PRINT_DEFAULTS } from '../content/kits.js';
import { LOGO_FACES } from '../content/logofonts.js';

const LOOK = { light: { skin: H, sleeve: W, suit: W, thigh: K, legs: W, shoes: K }, dark: { skin: H, sleeve: K, suit: K, thigh: W, legs: K, shoes: K } }, ACCENT = { light: E, dark: M };
const BUILD = { gridiron: 'gridiron', kickball: 'kickball', globall: 'globall', dribblehoops: 'hoops' };
// the TV's three sizes for a player (pixels a unit of the body): a close-up, the play's camera, far off
export const KIT_SIZES = [['close', 2.6], ['play', 1.3], ['far', 0.7]];
const VIEWS = [['front', Math.PI / 2], ['back', -Math.PI / 2], ['turned', 0.75]];
// the kit on its club's first player, in a view, at a size → a TV picture (pix.js screen) just big enough for him
export function kitPicture(tm, view, z) {
  const kit = tm.kit, light = kit.shirt !== 'dark', p = tm.squad?.[0] || { num: 10, animal: 'fox' }, w = Math.ceil(16 * z) + 4, hgt = Math.ceil(30 * z) + 4, s = screen(w, hgt); s.fill(E); s.rect(0, hgt - 2, w, 2, M);
  athlete(s, F.stand, LOOK[light ? 'light' : 'dark'], { x: w / 2, y: hgt - 3, z, build: BUILDS[BUILD[tm.league]] || BUILDS.globall, yaw: VIEWS.find((x) => x[0] === view)[1], pat: kit.pattern, accent: ACCENT[light ? 'light' : 'dark'], print: printFor(tm, p, light), head3: head3(p.animal, { size: 1.3 }) });
  return s;
}
const canvasOf = (s, zoom, title) => { const c = h('canvas', { width: s.w ?? s.width, height: s.h ?? s.height, class: 'lg-pic', title }), x = c.getContext('2d'), img = x.createImageData(c.width, c.height); s.toImage(img); x.putImageData(img, 0, 0); c.style.width = `${c.width * zoom}px`; c.style.height = `${c.height * zoom}px`; return c; };
export const kitKeys = () => MARKED.map((tm) => tm.key);
export const kitList = (key, pick2) => leagueList(key, pick2, 'KITS', (tm) => [h('b', { text: tm.name }), h('small', { text: `${t(`kit.shirt.${tm.kit.shirt}`)} · ${t(`kit.pat.${tm.kit.pattern}`)}` })]);
export function kitMaker(key, redraw) {
  const tm = MARKED.find((x) => x.key === key) || MARKED[0], kit = tm.kit, P = kit.print, F2 = draftForm(D.subPath('KITS', key), redraw);
  const row = (k, el) => h('div', { class: 'b-field' }, h('label', { text: t(`kit.${k}`) }), el, h('span'));
  const set = (ks, v) => F2.set(ks, v), slider = (ks, v, min, max, step) => rangeIn(Math.round(v * 1000) / 1000, (x) => set(ks, x), { min, max, step });
  const sel = (ks, list, v) => pick(list.map((x) => (Array.isArray(x) ? x : [x, t(`kit.${ks[ks.length - 1]}.${x}`)])), v, (x) => set(ks, x), { parse: (x) => x });
  const fields = [
    h('h4', { text: t('kit.shirt') }), row('shirt', sel(['shirt'], ['light', 'dark'], kit.shirt)),
    row('pattern', sel(['pattern'], KIT_PATTERNS.map((x) => [x, t(`kit.pat.${x}`)]), kit.pattern)), row('scale', slider(['scale'], kit.scale, 0.5, 2, 0.05)), row('width', slider(['width'], kit.width, 0.3, 1.6, 0.05)),
    h('h4', { text: t('kit.back') }), row('name', sel(['print', 'name'], ['kin', 'nick', 'none'], P.name)), row('nameAt', slider(['print', 'nameAt'], P.nameAt, 0.02, 0.4, 0.01)), row('nameSize', slider(['print', 'nameSize'], P.nameSize, 0.08, 0.3, 0.01)), row('nameArc', slider(['print', 'nameArc'], P.nameArc, -1, 1, 0.05)),
    row('backNum', sel(['print', 'back'], ['num', 'none'], P.back)), row('backAt', slider(['print', 'backAt'], P.backAt, 0.3, 0.75, 0.01)), row('backSize', slider(['print', 'backSize'], P.backSize, 0.15, 0.5, 0.01)),
    h('h4', { text: t('kit.frontH') }), row('front', sel(['print', 'front'], ['chest', 'left', 'right', 'none'], P.front)), row('frontAt', slider(['print', 'frontAt'], P.frontAt, 0.15, 0.7, 0.01)), row('frontSize', slider(['print', 'frontSize'], P.frontSize, 0.1, 0.45, 0.01)),
    row('mark', sel(['print', 'mark'], ['left', 'right', 'centre', 'none'], P.mark)), row('markAt', slider(['print', 'markAt'], P.markAt, 0.15, 0.85, 0.01)), row('markSize', slider(['print', 'markSize'], P.markSize, 0.08, 0.4, 0.01)),
    h('h4', { text: t('kit.letters') }), row('face', pick([['club', t('kit.face.club')], ['tv', t('kit.face.tv')], ...Object.keys(LOGO_FACES).map((x) => [x, LOGO_FACES[x].name])], P.face, (x) => set(['print', 'face'], x), { parse: (x) => x })),
    row('outline', checkIn(!!P.outline, (v) => set(['print', 'outline'], v))),
    h('div', { class: 'row' }, btn(t('kit.reset'), () => set([], null), () => t('kit.reset.tip'), 'small'), btn(t('kit.resetPrint'), () => set(['print'], null), () => t('kit.resetPrint.tip'), 'small'))];
  // the kit at the TV's sizes, front, back and turned; and the close-up zoomed in
  const sizes = KIT_SIZES.map(([k, z]) => h('div', { class: 'kt-size' }, h('span', { class: 'cap', text: t(`kit.size.${k}`) }), h('div', { class: 'row' }, ...VIEWS.map(([v]) => canvasOf(kitPicture(tm, v, z), z < 1 ? 3 : z < 2 ? 2 : 1, t(`kit.view.${v}`))))));
  const zoom = h('div', { class: 'kt-size' }, h('span', { class: 'cap', text: t('kit.zoom') }), h('div', { class: 'row' }, canvasOf(kitPicture(tm, 'front', 2.6), 3, t('kit.view.front')), canvasOf(kitPicture(tm, 'back', 2.6), 3, t('kit.view.back'))));
  return h('div', { class: 'b-maker lg-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('kit.about') }), ...fields), h('div', { class: 'lg-side kt-side' }, zoom, ...sizes));
}
export { PRINT_DEFAULTS };
