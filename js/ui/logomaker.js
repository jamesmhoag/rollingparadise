// Build → Logo maker (GT-6, GT-6e): each Grid Iron team's mark as vector art, built as any icon tool builds one:
// layers over one another (shapes, the mascots side on, words in the display faces), each placed (or dragged on the
// big view), sized (or the wheel), turned, flipped, filled in one of the mark's three colours or white or black, with
// an outline of its own; raised, lowered, copied, taken off; templates to start from and the team's own mark to go
// back to. Beside it the mark sharp, and as the TV draws it (its pixels and its greens) at the bug's six pixels, at
// eleven, on a card and on the wall; and on a jacket and a wallet. Nothing is cut off unless it is moved or sized
// past the mark's square. Edits go into the build draft (LOGOS), the whole mark at once.
import { h, btn } from './core.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { draftForm, rangeIn, colourIn, textIn, pick, checkIn } from './form.js';
import { t } from '../text.js';
import { logoSpec, logoSvg, logoMask, partColour, lightOf, defaultLogo, SHAPE_IDS, ART_IDS, FACE_IDS, FILLS, MARKED } from '../content/gridlogos.js';
import { LOGO_FACES } from '../content/logofonts.js';

const GREENS = ['#0f1f14', '#2b4a2e', '#4f7a4a', '#7fa673', '#b6d29b', '#e6f2cf']; // (the TV's six, darkest first)
const tvTone = (hex) => { const l = lightOf(hex); return l > 0.78 ? GREENS[5] : l > 0.55 ? GREENS[4] : l > 0.35 ? GREENS[3] : GREENS[2]; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const specOf = (code) => clone(logoSpec({ code, name: MARKED.find((x) => x.code === code)?.name }));
// the mark as the TV draws it, n pixels across, shown z times bigger
function tvPicture(spec, n, z, bare = false) {
  const c = h('canvas', { width: n, height: n, class: 'lg-pic', title: t('logo.tvAt', { n }) }), x = c.getContext('2d'), m = logoMask(spec, n, { bare });
  x.fillStyle = GREENS[0]; x.fillRect(0, 0, n, n); for (let i = 0; i < n * n; i++) if (m[i]) { x.fillStyle = tvTone(partColour(spec, m[i])); x.fillRect(i % n, Math.floor(i / n), 1, 1); }
  c.style.width = c.style.height = `${n * z}px`; return c;
}
const svgBox = (spec, w, cls = '') => { const d = h('div', { class: `lg-svg ${cls}` }); d.innerHTML = logoSvg(spec, w); return d; };
export const logoKeys = () => MARKED.map((tm) => tm.code);
// the teams by league, each league under its name (Grid Iron's twelve, Kickball's twenty-four)
export function logoList(key, pick2) {
  return MARKED.flatMap((tm, i) => [...(i === 0 || MARKED[i - 1].league !== tm.league ? [h('h4', { class: 'lg-league', text: t(`logo.league.${tm.league}`) })] : []), h('button', { class: `b-item ${key === tm.code ? 'on' : ''} ${B.changed(D.subPath('LOGOS', tm.code)) ? 'ch' : ''}`, onclick: () => pick2(tm.code) }, h('span', { class: 'row' }, svgBox(specOf(tm.code), 26, 'lg-thumb'), h('b', { text: ` ${tm.name}` })), h('small', { text: tm.code }))]);
}
// starting points, from the team's own animal and colours
const TEMPLATES = {
  roundel: (A) => [{ k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.98, r: 0, fill: 's', line: 0.03, lineFill: 'p' }, { k: 'art', id: A, x: 0.5, y: 0.52, size: 0.74, r: 0, fill: 'p' }],
  shield: (A) => [{ k: 'shape', id: 'shield', x: 0.5, y: 0.5, w: 0.86, h: 0.96, r: 0, fill: 's', line: 0.03, lineFill: 'a' }, { k: 'art', id: A, x: 0.5, y: 0.46, size: 0.68, r: 0, fill: 'p' }],
  badge: (A, name) => [{ k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.98, r: 0, fill: 's', line: 0.03, lineFill: 'a' }, { k: 'shape', id: 'ring', x: 0.5, y: 0.5, w: 0.98, r: 0, fill: 'p' }, { k: 'art', id: A, x: 0.5, y: 0.5, size: 0.56, r: 0, fill: 'p' }, { k: 'text', str: name.toUpperCase(), font: 'graduate', x: 0.5, y: 0.06, size: 0.075, track: 0.12, arc: 2.27, r: 0, fill: 's' }],
  wordmark: (A, name) => [{ k: 'art', id: A, x: 0.5, y: 0.36, size: 0.62, r: 0, fill: 'p', line: 0.02, lineFill: 'a' }, { k: 'shape', id: 'banner', x: 0.5, y: 0.78, w: 1, h: 0.5, r: 0, fill: 's', line: 0.015, lineFill: 'a' }, { k: 'text', str: name, font: 'lobster', x: 0.5, y: 0.78, size: 0.1, track: 0.02, r: 0, fill: 'a' }],
  sun: (A) => [{ k: 'shape', id: 'burst', x: 0.5, y: 0.5, w: 1, r: 0, fill: 'a' }, { k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.8, r: 0, fill: 's' }, { k: 'art', id: A, x: 0.5, y: 0.52, size: 0.62, r: 0, fill: 'p' }],
};
const NEW = { shape: () => ({ k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.6, h: 0.6, r: 0, fill: 'a' }), art: (A) => ({ k: 'art', id: A, x: 0.5, y: 0.5, size: 0.6, r: 0, fill: 'p' }), text: (_, code) => ({ k: 'text', str: code, font: 'graduate', x: 0.5, y: 0.5, size: 0.22, track: 0.06, arc: 0, r: 0, fill: 'w', line: 0.015, lineFill: 'k' }) };
const SEL = new Map(); // (the layer picked, by team)
const VIEW = 320;
export function logoMaker(code, redraw) {
  const tm = MARKED.find((x) => x.code === code) || { name: code, mascot: 'bear' }, F = draftForm(D.subPath('LOGOS', code), redraw), spec = specOf(code), L = spec.layers;
  const animal = ART_IDS.includes(tm.mascot) ? tm.mascot : ART_IDS[0], city = tm.name.split(' ').slice(-1)[0];
  let sel = Math.min(SEL.get(code) ?? L.length - 1, L.length - 1); const pickL = (i) => { SEL.set(code, i); redraw(); };
  const commit = (s2) => F.set([], s2), edit = (fn) => { const s2 = clone(spec); fn(s2); commit(s2); };
  const setL = (k, v) => edit((s2) => { s2.layers[sel][k] = v; }), cur = L[sel];
  // ---- the big view: sharp, the square's edge dashed; drag the picked layer, the wheel sizes it ----
  const view = svgBox(spec, VIEW, 'lg-view'), frame = h('div', { class: 'lg-stage' }, view, h('i', { class: 'lg-edge' }));
  if (cur) { let drag = null, live = null;
    frame.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, x0: cur.x ?? 0.5, y0: cur.y ?? 0.5 }; live = clone(spec); frame.setPointerCapture(e.pointerId); };
    frame.onpointermove = (e) => { if (!drag) return; live.layers[sel].x = Math.round((drag.x0 + (e.clientX - drag.x) / VIEW) * 1000) / 1000; live.layers[sel].y = Math.round((drag.y0 + (e.clientY - drag.y) / VIEW) * 1000) / 1000; view.innerHTML = logoSvg(live, VIEW); };
    frame.onpointerup = () => { if (drag && live) { drag = null; commit(live); } };
    frame.onwheel = (e) => { e.preventDefault(); const k = e.deltaY < 0 ? 1.05 : 1 / 1.05; edit((s2) => { const x = s2.layers[sel]; if (x.k === 'shape') { x.w = Math.round((x.w ?? 1) * k * 1000) / 1000; x.h = Math.round((x.h ?? x.w) * k * 1000) / 1000; } else x.size = Math.round((x.size ?? 0.5) * k * 1000) / 1000; }); }; }
  // ---- the layers ----
  const kindName = (x) => (x.k === 'shape' ? t(`logo.shape.${x.id}`) : x.k === 'art' ? t(`logo.art.${x.id}`) : `“${x.str}”`);
  const move2 = (i, d) => edit((s2) => { const j = i + d; if (j < 0 || j >= s2.layers.length) return; [s2.layers[i], s2.layers[j]] = [s2.layers[j], s2.layers[i]]; SEL.set(code, j); });
  const layers = h('div', { class: 'lg-layers' }, ...L.map((x, i) => i).reverse().map((i) => { const x = L[i];
    return h('div', { class: `lg-layer${i === sel ? ' on' : ''}`, onclick: () => pickL(i) }, h('i', { class: 'lg-swatch', style: { background: partColour(spec, FILLS.indexOf(x.fill || 'p') + 1) } }), h('span', { class: 'lg-kind', text: t(`logo.kind.${x.k}`) }), h('b', { text: kindName(x) }),
      h('span', { class: 'row' }, btn('▲', (e) => { e?.stopPropagation?.(); move2(i, 1); }, () => t('logo.up'), 'small'), btn('▼', (e) => { e?.stopPropagation?.(); move2(i, -1); }, () => t('logo.down'), 'small'),
        btn('⧉', (e) => { e?.stopPropagation?.(); edit((s2) => { s2.layers.splice(i + 1, 0, clone(x)); SEL.set(code, i + 1); }); }, () => t('logo.copy'), 'small'), btn('✕', (e) => { e?.stopPropagation?.(); edit((s2) => { s2.layers.splice(i, 1); SEL.set(code, Math.max(0, i - 1)); }); }, () => t('logo.remove'), 'small'))); }));
  const adds = h('div', { class: 'row wrap' }, ...['shape', 'art', 'text'].map((k) => btn(t(`logo.add.${k}`), () => edit((s2) => { s2.layers.push(NEW[k](animal, city.toUpperCase())); SEL.set(code, s2.layers.length - 1); }), null, 'small')));
  // ---- the picked layer's settings ----
  const row = (k, el) => h('div', { class: 'b-field' }, h('label', { text: t(`logo.${k}`) }), el, h('span'));
  const slider = (k, v, min, max, step) => rangeIn(Math.round((v ?? 0) * 1000) / 1000, (x) => setL(k, x), { min, max, step });
  const fills = (k, v) => h('div', { class: 'lg-fills' }, ...FILLS.map((f, n) => h('button', { class: `lg-fill${(v || '') === f ? ' on' : ''}`, title: t(`logo.fill.${f}`), style: { background: partColour(spec, n + 1) }, onclick: () => setL(k, f) })));
  const props = !cur ? [] : [
    ...(cur.k === 'shape' ? [row('shapeId', pick(SHAPE_IDS.map((x) => [x, t(`logo.shape.${x}`)]), cur.id, (v) => setL('id', v), { parse: (x) => x })), row('w', slider('w', cur.w ?? 1, 0.05, 1.6, 0.01)), row('h', slider('h', cur.h ?? cur.w ?? 1, 0.05, 1.6, 0.01))] : []),
    ...(cur.k === 'art' ? [row('artId', pick(ART_IDS.map((x) => [x, t(`logo.art.${x}`)]), cur.id, (v) => setL('id', v), { parse: (x) => x })), row('size', slider('size', cur.size ?? 0.6, 0.05, 1.6, 0.01)), row('flip', checkIn(!!cur.flip, (v) => setL('flip', v))), row('detail', fills('detail', cur.detail || 'w'))] : []),
    ...(cur.k === 'text' ? [row('str', textIn(cur.str ?? '', (v) => setL('str', v.slice(0, 24)))), row('face', pick(FACE_IDS.map((x) => [x, LOGO_FACES[x].name]), cur.font, (v) => setL('font', v), { parse: (x) => x })), row('size', slider('size', cur.size ?? 0.2, 0.03, 0.8, 0.005)), row('track', slider('track', cur.track ?? 0.06, -0.1, 0.6, 0.01)), row('arc', slider('arc', cur.arc ?? 0, -5, 5, 0.1))] : []),
    row('x', slider('x', cur.x ?? 0.5, -0.3, 1.3, 0.005)), row('y', slider('y', cur.y ?? 0.5, -0.3, 1.3, 0.005)), row('r', slider('r', cur.r ?? 0, -180, 180, 1)),
    row('fill', fills('fill', cur.fill || 'p')), row('line', slider('line', cur.line ?? 0, 0, 0.1, 0.002)), row('lineFill', fills('lineFill', cur.lineFill || 'k'))];
  // ---- the colours, the templates, back to the team's own ----
  const colours = h('div', { class: 'row wrap lg-colours' }, ...['p', 's', 'a'].map((k) => h('label', { class: 'lg-col' }, h('span', { text: t(`logo.fill.${k}`) }), colourIn(spec.colours?.[k], (v) => edit((s2) => { s2.colours = { ...s2.colours, [k]: v }; })))));
  const templates = h('div', { class: 'row wrap' }, ...Object.keys(TEMPLATES).map((k) => btn(t(`logo.tpl.${k}`), () => edit((s2) => { s2.layers = TEMPLATES[k](animal, city); SEL.set(code, s2.layers.length - 1); }), () => t('logo.tpl.tip'), 'small')),
    btn(t('logo.reset'), () => { const d = defaultLogo(code); if (d) { SEL.delete(code); commit(d); } }, () => t('logo.reset.tip'), 'small'));
  return h('div', { class: 'b-maker lg-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('logo.about') }), templates, h('h4', { text: t('logo.colours') }), colours,
    h('h4', { text: t('logo.layers') }), layers, adds, cur ? h('h4', { text: t('logo.this', { what: kindName(cur) }) }) : null, ...props),
    h('div', { class: 'lg-side' }, h('span', { class: 'cap', text: t('logo.asIs') }), frame, h('small', { class: 'dim', text: t('logo.drag') }),
      h('span', { class: 'cap', text: t('logo.onTv') }), h('div', { class: 'row lg-tvs' }, tvPicture(spec, 6, 6, true), tvPicture(spec, 11, 5), tvPicture(spec, 24, 3), tvPicture(spec, 48, 2)),
      h('span', { class: 'cap', text: t('logo.onGear') }), h('div', { class: 'row' }, h('div', { class: 'lg-gear lg-jacket' }, svgBox(spec, 44)), h('div', { class: 'lg-gear lg-wallet' }, svgBox(spec, 30)))));
}
