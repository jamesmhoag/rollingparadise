// Build → Logo maker (GT-6): each Grid Iron team's mark, from its settings: the letter and its font, the graphic worked
// into it and where, a frame, the colours; seen as it is, as the TV shows it (its greens, by how light each colour is),
// and on a jacket and a wallet. Edits go into the build draft (LOGOS).
import { h, btn } from './core.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { draftForm } from './form.js';
import { t } from '../text.js';
import { GRID } from '../content/gridteams.js';
import { logoGrid, partColour, lightOf, logoSvg, LOGO_FONTS, LOGO_FRAMES, MOTIFS, ART, LOGO_N, defaultLogo } from '../content/gridlogos.js';

const GREENS = ['#0f1f14', '#2b4a2e', '#4f7a4a', '#7fa673', '#b6d29b', '#e6f2cf']; // (the TV's six, darkest first)
const tvTone = (hex) => { const l = lightOf(hex); return l > 0.78 ? GREENS[5] : l > 0.55 ? GREENS[4] : l > 0.35 ? GREENS[3] : GREENS[2]; };
function picture(spec, px, tv) {
  const c = h('canvas', { width: 11 * px, height: 11 * px, class: 'lg-pic' }), x = c.getContext('2d'), g = logoGrid(spec), q = (11 * px) / LOGO_N;
  x.fillStyle = tv ? GREENS[0] : '#1b1d24'; x.fillRect(0, 0, c.width, c.height);
  for (let v = 0; v < LOGO_N; v++) for (let u = 0; u < LOGO_N; u++) if (g[v][u]) { const col = partColour(spec, g[v][u]); x.fillStyle = tv ? tvTone(col) : col; x.fillRect(Math.floor(u * q), Math.floor(v * q), Math.ceil(q), Math.ceil(q)); }
  return c;
}
export const logoKeys = () => GRID.map((tm) => tm.code);
export function logoList(key, pick) {
  return GRID.map((tm) => h('button', { class: `b-item ${key === tm.code ? 'on' : ''} ${B.changed(D.subPath('LOGOS', tm.code)) ? 'ch' : ''}`, onclick: () => pick(tm.code) }, h('span', { class: 'row' }, picture(D.LOGOS[tm.code], 2, false), h('b', { text: ` ${tm.name}` })), h('small', { text: tm.code })));
}
export function logoMaker(code, redraw) {
  const S = D.LOGOS[code], F = draftForm(D.subPath('LOGOS', code), redraw), row = (k, el) => F.field(t(`logo.${k}`), el, [k]);
  const offs = (k) => F.number([k], S[k] ?? 0, { step: 1, min: -4, max: 4 });
  const fields = [
    row('art', F.select(['art'], Object.keys(ART).map((x) => [x, t(`logo.art.${x}`)]), S.art ?? 'none', { parse: (x) => x })),
    row('letter', F.text(['letter'], S.letter, { max: 1 })), row('font', F.select(['font'], LOGO_FONTS.map((x) => [x, t(`logo.font.${x}`)]), S.font, { parse: (x) => x })),
    row('lx', offs('lx')), row('ly', offs('ly')),
    row('motif', F.select(['motif'], Object.keys(MOTIFS).map((x) => [x, t(`logo.motif.${x}`)]), S.motif, { parse: (x) => x })), row('mx', offs('mx')), row('my', offs('my')),
    row('frame', F.select(['frame'], LOGO_FRAMES.map((x) => [x, t(`logo.frame.${x}`)]), S.frame, { parse: (x) => x })),
    row('letterColour', F.colour(['letterColour'], S.letterColour)), row('motifColour', F.colour(['motifColour'], S.motifColour)), row('frameColour', F.colour(['frameColour'], S.frameColour)),
  ];
  const jacket = h('div', { class: 'lg-gear lg-jacket' }); jacket.innerHTML = logoSvg(S, 26);
  const wallet = h('div', { class: 'lg-gear lg-wallet' }); wallet.innerHTML = logoSvg(S, 18);
  const reset = btn(t('logo.reset'), () => { const d = defaultLogo(code); if (d) for (const [k, v] of Object.entries(d)) F.set([k], v); }, () => t('logo.reset.tip'), 'small');
  return h('div', { class: 'b-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('logo.about') }), reset, ...fields),
    h('div', { class: 'lg-side' }, h('span', { class: 'cap', text: t('logo.asIs') }), picture(S, 14, false), h('span', { class: 'cap', text: t('logo.onTv') }), picture(S, 14, true),
      h('span', { class: 'cap', text: t('logo.onGear') }), h('div', { class: 'row' }, jacket, wallet)));
}
