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
import { renameTeam } from '../run.js';
import { STUDIOS, STUDIO_IDS, duoOf } from '../content/studios.js';
import { PICKS, MARK_NOTES, NOTE_CODES } from '../content/marklib.js';
import { SYM_KINDS } from '../content/marksym.js';
import { SIZES, studioMark, logoSpec, logoSvg, logoMask, partColour, lightOf, defaultLogo, HOUSES, HOUSE_IDS, SHAPE_IDS, ART_IDS, FACE_IDS, FILLS, MARKED } from '../content/gridlogos.js';
import { LOGO_FACES } from '../content/logofonts.js';
import { KINDS as ART_KINDS, BATCHES, studioSets, studioArtSpec, artId as studioArtId, STUDIO_MOOD } from '../content/studioart.js';

const GREENS = ['#0f1f14', '#2b4a2e', '#4f7a4a', '#7fa673', '#b6d29b', '#e6f2cf']; // (the TV's six, darkest first)
const tvTone = (hex) => { const l = lightOf(hex); return l > 0.78 ? GREENS[5] : l > 0.55 ? GREENS[4] : l > 0.35 ? GREENS[3] : GREENS[2]; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const specOf = (code) => clone(logoSpec(MARKED.find((x) => x.key === code) || { key: code, code }));
// the mark as the TV draws it, n pixels across, shown z times bigger
function tvPicture(spec, n, z, bare = false) {
  const c = h('canvas', { width: n, height: n, class: 'lg-pic', title: t('logo.tvAt', { n }) }), x = c.getContext('2d'), m = logoMask(spec, n, { bare });
  x.fillStyle = GREENS[0]; x.fillRect(0, 0, n, n); for (let i = 0; i < n * n; i++) if (m[i]) { x.fillStyle = tvTone(partColour(spec, m[i])); x.fillRect(i % n, Math.floor(i / n), 1, 1); }
  c.style.width = c.style.height = `${n * z}px`; return c;
}
const svgBox = (spec, w, cls = '') => { const d = h('div', { class: `lg-svg ${cls}` }); d.innerHTML = logoSvg(spec, w); return d; };
export const logoKeys = () => MARKED.map((tm) => tm.key);
// the teams by league, each league under its name (Grid Iron's twelve, Kickball's twenty-four)
// (the clubs by league under their leagues' names, each its button: table, the build table its changes are in; body: the
// button's own content)
export const leagueList = (key, pick2, table, body) => MARKED.flatMap((tm, i) => [...(i === 0 || MARKED[i - 1].league !== tm.league ? [h('h4', { class: 'lg-league', text: t(`logo.league.${tm.league}`) })] : []),
  h('button', { class: `b-item ${key === tm.key ? 'on' : ''} ${B.changed(D.subPath(table, tm.key)) ? 'ch' : ''}`, onclick: () => pick2(tm.key) }, ...body(tm))]);
export function logoList(key, pick2) {
  return leagueList(key, pick2, 'LOGOS', (tm) => [h('span', { class: 'row' }, svgBox(specOf(tm.key), 26, 'lg-thumb'), h('b', { text: ` ${tm.name}` })), h('small', { text: tm.code })]);
}
// starting points: the design houses (content/gridlogos.js HOUSES), from the team's own animal, name and colours
const NEW = { sym: (_, code, tm) => ({ k: 'sym', str: (tm?.place || code || '?')[0], font: 'graduate', treat: [], x: 0.5, y: 0.5, size: 0.7, r: 0, fill: 'p', detail: 'a', line: 0.02, lineFill: 'a' }), shape: () => ({ k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.6, h: 0.6, r: 0, fill: 'a' }), art: (A) => ({ k: 'art', id: A, x: 0.5, y: 0.5, size: 0.6, r: 0, fill: 'p' }), text: (_, code) => ({ k: 'text', str: code, font: 'graduate', x: 0.5, y: 0.5, size: 0.22, track: 0.06, arc: 0, r: 0, fill: 'w', line: 0.015, lineFill: 'k' }) };
// GT-6i what might be turned off at a small size, for the owner to look at and decide (nothing is turned off unless
// they say): words under three pixels tall there, or a badge filling the square at the bug's size
function smallTips(spec) {
  const out = [];
  for (const n of [11, 24]) (spec.layers || []).forEach((L, i) => { if ((L.hide || []).includes(n) || spec.checked?.[n]) return; if (L.k === 'text' && (L.size ?? 0.2) * n < 3) out.push([n, i, 'words']); });
  (spec.layers || []).forEach((L, i) => { if (L.k === 'shape' && !(L.hide || []).includes(11) && !spec.checked?.[11] && i === 0 && (L.w ?? 1) >= 0.9 && (spec.layers || []).length > 2) out.push([11, i, 'ground']); });
  return out.slice(0, 4);
}
const SEL = new Map(); // (the layer picked, by team)
const BROWSE = new Map(); // (whose studio marks are shown, by team: its own unless another club's are being looked at)
// GT-6l/GT-6m the studios' marks for a club: each studio's own drawing, the name and the town in its type, its two
// letters, and its picked letter; a click gives it to the team being
// made (MARK_OF), the pencil copies it in to be edited as the team's own
function studioPanel(code, tm, redraw, edit) {
  const src = BROWSE.get(code) || code, from = MARKED.find((x) => x.key === src) || tm, M = draftForm(D.subPath('MARK_OF', code), redraw), cur = D.MARK_OF?.[code];
  const noteText = (id) => { const n = MARK_NOTES[id]; return n ? `${t('logo.score', { n: n[0] })}: ${n.slice(1).map((c) => t(`logo.note.${NOTE_CODES[c]}`)).join(' · ')}` : ''; };
  const thumb = (id, st) => { const sp = studioMark(id, tm); if (!sp) return null; const el = svgBox(sp, 44, `lg-thumb lg-lib${cur === id ? ' on' : ''}`); el.title = `${STUDIOS[st].name}\n${STUDIOS[st].principles.join('\n')}\n\n${noteText(id)}`; el.onclick = () => M.set([], cur === id ? null : id);
    return h('span', { class: 'lg-libcell' }, el, btn('✎', () => { const c = JSON.parse(JSON.stringify(sp)); edit((s2) => { s2.colours = c.colours; s2.layers = c.layers; }); M.set([], null); }, () => t('logo.lib.copy'), 'small')); };
  const pickFrom = pick(MARKED.map((x) => [x.key, `${x.name} (${t(`logo.league.${x.league}`)})`]), src, (v) => { BROWSE.set(code, v); redraw(); }, { parse: (x) => x });
  const cells = STUDIO_IDS.map((st) => h('div', { class: 'lg-studio' }, h('small', { text: STUDIOS[st].name, title: STUDIOS[st].principles.join('\n') }), h('div', { class: 'row wrap' }, thumb(`${st}/${from.key}/symbol`, st), thumb(`${st}/${from.key}/word/nick`, st), thumb(`${st}/${from.key}/word/city`, st), thumb(`${st}/${from.key}/letter/${duoOf(from)}`, st), PICKS[from.key]?.[st] !== `${st}/${from.key}/letter/${duoOf(from)}` ? thumb(PICKS[from.key]?.[st], st) : null)));
  const on = cur ? h('div', { class: 'lg-libnow' }, h('small', { text: t('logo.lib.now', { studio: STUDIOS[cur.split('/')[0]]?.name || '', club: MARKED.find((x) => x.key === cur.split('/')[1])?.name || '' }) }), h('small', { class: 'dim', text: noteText(cur) }), btn(t('logo.lib.off'), () => M.set([], null), null, 'small')) : null;
  return h('div', {}, h('h4', { text: t('logo.lib') }), h('div', { class: 'row wrap' }, h('small', { text: t('logo.lib.from') }), pickFrom), on, h('div', { class: 'lg-studios' }, ...cells));
}
// GT-6n the studios' symbols at full size, one studio at a time: the batch (1 the club's own, 2 the studio's own pick
// of subject for the town, 3 the club's subject for another town), the studio, its five marks big (in action, the head close up, the
// letter in its theme, the letter with the subject in it, the two letters), what it says of each, its ideas and its
// notes; a click on a mark gives it to the club (copied whole into its own mark, its drawing and the studio's colours with it)
const REVIEW = new Map(); // (by team: { batch, at (the studio's place in the line) })
function studioReview(code, tm, redraw, commit) {
  const R = REVIEW.get(code) || { batch: 1, at: 0 }, sets = studioSets(R.batch, code, redraw), ids = sets ? STUDIO_IDS.filter((st) => sets[st]) : [];
  const go = (o) => { REVIEW.set(code, { ...R, ...o }); redraw(); };
  const tabs = h('div', { class: 'row wrap' }, ...BATCHES.map((b) => btn(t(`logo.art.batch${b}`), () => go({ batch: b, at: 0 }), () => t(`logo.art.batch${b}.tip`), `small${b === R.batch ? ' on' : ''}`)));
  const head = [h('h4', { text: t('logo.art.title') }), h('p', { class: 'sub', text: t('logo.art.about') }), tabs];
  if (!sets) return h('div', { class: 'lg-art' }, ...head, h('small', { class: 'dim', text: t('logo.art.loading') }));
  if (!ids.length) return h('div', { class: 'lg-art' }, ...head, h('small', { class: 'dim', text: t('logo.art.none') }));
  const at = ((R.at % ids.length) + ids.length) % ids.length, st = ids[at], set = sets[st], S = STUDIOS[st] || { name: st, principles: [] }, dir = `assets/studio-work/b${R.batch}/${code}/${st}`;
  const nav = h('div', { class: 'row lg-art-nav' }, btn('◀', () => go({ at: at - 1 }), () => t('logo.art.prev'), 'small'), h('b', { text: `${S.name}` }), h('small', { class: 'dim', text: t('logo.art.of', { n: at + 1, of: ids.length }) }), btn('▶', () => go({ at: at + 1 }), () => t('logo.art.next'), 'small'));
  const brief = h('small', { class: 'dim', text: [set.subject && t('logo.art.subject', { s: set.subject }), set.town && t('logo.art.town', { s: set.town })].filter(Boolean).join(' · ') });
  const pal = h('span', { class: 'row' }, ...Object.values(set.palette || {}).map((c) => h('i', { class: 'lg-swatch', style: { background: c }, title: c })));
  const cards = ART_KINDS.map((k) => { const id = studioArtId(R.batch, code, st, k), sp = studioArtSpec(set, k, id); if (!sp) return null; const box = svgBox(sp, 220, 'lg-art-mark');
    box.title = t('logo.art.give'); box.onclick = () => { const c = clone(sp); commit({ ...c, from: id }); };
    return h('div', { class: 'lg-art-card' }, box, h('b', { text: `${t(`logo.art.kind.${k}`)}${set.letters?.[k] ? ` · ${set.letters[k]}` : ''}` }), h('small', { text: set.about?.[k] || '' })); });
  const links = h('div', { class: 'row wrap' }, h('a', { href: `${dir}/style.svg`, target: '_blank', text: t('logo.art.style') }), h('a', { href: `${dir}/ideas.svg`, target: '_blank', text: t('logo.art.ideas') }), h('a', { href: `${dir}/notes.md`, target: '_blank', text: t('logo.art.notes') }));
  return h('div', { class: 'lg-art' }, ...head, nav, h('small', { class: 'dim', text: STUDIO_MOOD[st] || S.principles.join(' ') }), h('div', { class: 'row wrap' }, brief, pal), set.pick ? h('p', { class: 'sub', text: set.pick }) : null, h('div', { class: 'lg-art-cards' }, ...cards), links);
}
const VIEW = 320;
export function logoMaker(code, redraw) {
  const tm = MARKED.find((x) => x.key === code) || { name: code, code, key: code, mascot: 'bear' }, F = draftForm(D.subPath('LOGOS', code), redraw), spec = specOf(code), L = spec.layers;
  const animal = ART_IDS.includes(tm.mascot) ? tm.mascot : ART_IDS[0], city = tm.name.split(' ').slice(-1)[0];
  let sel = Math.min(SEL.get(code) ?? L.length - 1, L.length - 1); const pickL = (i) => { SEL.set(code, i); redraw(); };
  const commit = (s2) => F.set([], s2), edit = (fn) => { const s2 = clone(spec); delete s2.auto; fn(s2); commit(s2); }; // (edited: no longer redrawn by its house)
  const setL = (k, v) => edit((s2) => { s2.layers[sel][k] = v; }), cur = L[sel];
  // ---- the big view: sharp, the square's edge dashed; drag the picked layer, the wheel sizes it ----
  const view = svgBox(spec, VIEW, 'lg-view'), frame = h('div', { class: 'lg-stage' }, view, h('i', { class: 'lg-edge' }));
  if (cur) { let drag = null, live = null;
    frame.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, x0: cur.x ?? 0.5, y0: cur.y ?? 0.5 }; live = clone(spec); frame.setPointerCapture(e.pointerId); };
    frame.onpointermove = (e) => { if (!drag) return; live.layers[sel].x = Math.round((drag.x0 + (e.clientX - drag.x) / VIEW) * 1000) / 1000; live.layers[sel].y = Math.round((drag.y0 + (e.clientY - drag.y) / VIEW) * 1000) / 1000; view.innerHTML = logoSvg(live, VIEW); };
    frame.onpointerup = () => { if (drag && live) { drag = null; commit(live); } };
    frame.onwheel = (e) => { e.preventDefault(); const k = e.deltaY < 0 ? 1.05 : 1 / 1.05; edit((s2) => { const x = s2.layers[sel]; if (x.k === 'shape') { x.w = Math.round((x.w ?? 1) * k * 1000) / 1000; x.h = Math.round((x.h ?? x.w) * k * 1000) / 1000; } else x.size = Math.round((x.size ?? 0.5) * k * 1000) / 1000; }); }; }
  // ---- the layers ----
  const kindName = (x) => (x.k === 'sym' ? t('logo.symOf', { ch: x.str }) : x.k === 'shape' ? t(`logo.shape.${x.id}`) : x.k === 'art' && x.art ? `${STUDIOS[x.id.split('/')[2]]?.name || ''} · ${t(`logo.art.kind.${x.id.split('/')[3]}`)}` : x.k === 'art' ? t(`logo.art.${x.id}`) : `“${x.str}”`);
  const move2 = (i, d) => edit((s2) => { const j = i + d; if (j < 0 || j >= s2.layers.length) return; [s2.layers[i], s2.layers[j]] = [s2.layers[j], s2.layers[i]]; SEL.set(code, j); });
  const layers = h('div', { class: 'lg-layers' }, ...L.map((x, i) => i).reverse().map((i) => { const x = L[i];
    return h('div', { class: `lg-layer${i === sel ? ' on' : ''}`, onclick: () => pickL(i) }, h('i', { class: 'lg-swatch', style: { background: partColour(spec, FILLS.indexOf(x.fill || 'p') + 1) } }), h('span', { class: 'lg-kind', text: t(`logo.kind.${x.k}`) }), h('b', { text: kindName(x) }),
      h('span', { class: 'row' }, btn('▲', (e) => { e?.stopPropagation?.(); move2(i, 1); }, () => t('logo.up'), 'small'), btn('▼', (e) => { e?.stopPropagation?.(); move2(i, -1); }, () => t('logo.down'), 'small'),
        btn('⧉', (e) => { e?.stopPropagation?.(); edit((s2) => { s2.layers.splice(i + 1, 0, clone(x)); SEL.set(code, i + 1); }); }, () => t('logo.copy'), 'small'), btn('✕', (e) => { e?.stopPropagation?.(); edit((s2) => { s2.layers.splice(i, 1); SEL.set(code, Math.max(0, i - 1)); }); }, () => t('logo.remove'), 'small'))); }));
  const adds = h('div', { class: 'row wrap' }, ...['shape', 'art', 'text', 'sym'].map((k) => btn(t(`logo.add.${k}`), () => edit((s2) => { s2.layers.push(NEW[k](animal, city.toUpperCase(), tm)); SEL.set(code, s2.layers.length - 1); }), null, 'small')));
  // ---- the picked layer's settings ----
  const row = (k, el) => h('div', { class: 'b-field' }, h('label', { text: t(`logo.${k}`) }), el, h('span'));
  const slider = (k, v, min, max, step) => rangeIn(Math.round((v ?? 0) * 1000) / 1000, (x) => setL(k, x), { min, max, step });
  const fills = (k, v) => h('div', { class: 'lg-fills' }, ...FILLS.map((f, n) => h('button', { class: `lg-fill${(v || '') === f ? ' on' : ''}`, title: t(`logo.fill.${f}`), style: { background: partColour(spec, n + 1) }, onclick: () => setL(k, f) })));
  const props = !cur ? [] : [
    ...(cur.k === 'shape' ? [row('shapeId', pick(SHAPE_IDS.map((x) => [x, t(`logo.shape.${x}`)]), cur.id, (v) => setL('id', v), { parse: (x) => x })), row('w', slider('w', cur.w ?? 1, 0.05, 1.6, 0.01)), row('h', slider('h', cur.h ?? cur.w ?? 1, 0.05, 1.6, 0.01))] : []),
    ...(cur.k === 'art' && !cur.art ? [row('artId', pick(ART_IDS.map((x) => [x, t(`logo.art.${x}`)]), cur.id, (v) => setL('id', v), { parse: (x) => x })), row('size', slider('size', cur.size ?? 0.6, 0.05, 1.6, 0.01)), row('flip', checkIn(!!cur.flip, (v) => setL('flip', v))), row('detail', fills('detail', cur.detail || 'w'))] : []),
    // GT-6j the club's letter with its animal built in: the letter, its face, and which parts of the animal go into it
    ...(cur.k === 'sym' ? [row('str', textIn(cur.str ?? '', (v) => setL('str', [...String(v)][0] || '?'))), row('face', pick(FACE_IDS.map((x) => [x, LOGO_FACES[x].name]), cur.font, (v) => setL('font', v), { parse: (x) => x })), row('size', slider('size', cur.size ?? 0.7, 0.05, 1.6, 0.01)), row('flip', checkIn(!!cur.flip, (v) => setL('flip', v))), row('detail', fills('detail', cur.detail || 'w')),
      row('treat', h('div', { class: 'row wrap' }, ...SYM_KINDS.map((k) => h('label', { class: 'lg-col' }, checkIn((cur.treat || []).some((x) => x.t === k), (on) => setL('treat', on ? [...(cur.treat || []), { t: k }] : (cur.treat || []).filter((x) => x.t !== k))), h('span', { text: t(`logo.sym.${k}`) })))))] : []),
    ...(cur.k === 'text' ? [row('str', textIn(cur.str ?? '', (v) => setL('str', v.slice(0, 24)))), row('face', pick(FACE_IDS.map((x) => [x, LOGO_FACES[x].name]), cur.font, (v) => setL('font', v), { parse: (x) => x })), row('size', slider('size', cur.size ?? 0.2, 0.03, 0.8, 0.005)), row('track', slider('track', cur.track ?? 0.06, -0.1, 0.6, 0.01)), row('arc', slider('arc', cur.arc ?? 0, -5, 5, 0.1))] : []),
    row('x', slider('x', cur.x ?? 0.5, -0.3, 1.3, 0.005)), row('y', slider('y', cur.y ?? 0.5, -0.3, 1.3, 0.005)), row('r', slider('r', cur.r ?? 0, -180, 180, 1)),
    row('hide', h('div', { class: 'row wrap' }, ...SIZES.map((n) => h('label', { class: 'lg-col' }, checkIn((cur.hide || []).includes(n), (on) => setL('hide', on ? [...new Set([...(cur.hide || []), n])].sort((a, b) => a - b) : (cur.hide || []).filter((x) => x !== n))), h('span', { text: t('logo.hide.n', { n }) }))))),
    row('fill', fills('fill', cur.fill || 'p')), row('line', slider('line', cur.line ?? 0, 0, 0.1, 0.002)), row('lineFill', fills('lineFill', cur.lineFill || 'k'))];
  // ---- the colours, the templates, back to the team's own ----
  const colours = h('div', { class: 'row wrap lg-colours' }, ...['p', 's', 'a'].map((k) => h('label', { class: 'lg-col' }, h('span', { text: t(`logo.fill.${k}`) }), colourIn(spec.colours?.[k], (v) => edit((s2) => { s2.colours = { ...s2.colours, [k]: v }; })))));
  const templates = h('div', { class: 'row wrap' }, ...HOUSE_IDS.map((k) => btn(t(`logo.tpl.${k}`), () => edit((s2) => { s2.layers = HOUSES[k](tm); SEL.set(code, s2.layers.length - 1); }), () => t('logo.tpl.tip'), 'small')),
    btn(t('logo.reset'), () => { const d = defaultLogo(code); if (d) { SEL.delete(code); commit(d); } }, () => t('logo.reset.tip'), 'small'));
  // ---- the club's place and name (CLUB_NAMES): kept everywhere at once, its season carried over to the new name ----
  const N = draftForm(D.subPath('CLUB_NAMES', code), redraw), named = (k, n = 24) => (v) => { const was = tm.name, cur0 = D.CLUB_NAMES?.[code] || {}, nx = { place: cur0.place, nick: cur0.nick, abbr: cur0.abbr, [k]: (k === 'abbr' ? String(v ?? '').toUpperCase() : String(v ?? '')).trim().slice(0, n) || undefined };
    N.set([], nx.place || nx.nick || nx.abbr ? nx : null); renameTeam(tm.league, was, tm.name); };
  const names = h('div', { class: 'row wrap' }, h('label', { class: 'lg-col' }, h('span', { text: t('logo.place') }), textIn(tm.place ?? '', named('place'))), h('label', { class: 'lg-col' }, h('span', { text: t('logo.nick') }), textIn(tm.nick ?? '', named('nick'))), h('label', { class: 'lg-col' }, h('span', { text: t('logo.abbr') }), textIn(tm.code ?? '', named('abbr', 4))));
  return h('div', { class: 'b-maker lg-maker' }, h('div', { class: 'b-fields' }, h('h4', { text: t('logo.names') }), names, studioReview(code, tm, redraw, commit), studioPanel(code, tm, redraw, edit), h('p', { class: 'sub', text: t('logo.about') }), templates, h('h4', { text: t('logo.colours') }), colours,
    h('h4', { text: t('logo.layers') }), layers, adds, cur ? h('h4', { text: t('logo.this', { what: kindName(cur) }) }) : null, ...props),
    h('div', { class: 'lg-side' }, h('span', { class: 'cap', text: t('logo.asIs') }), frame, h('small', { class: 'dim', text: t('logo.drag') }),
      h('span', { class: 'cap', text: t('logo.onTv') }), h('div', { class: 'row lg-tvs' }, ...[[6, 6, true], [11, 5], [24, 3], [48, 2]].map(([n, z, bare]) => h('div', { class: 'lg-tvsize' }, tvPicture(spec, n, z, bare),
        h('label', { class: 'lg-col' }, checkIn(!!spec.checked?.[n], (on) => edit((s2) => { s2.checked = { ...(s2.checked || {}), [n]: on || undefined }; })), h('span', { text: t('logo.checked', { n }) }))))),
      ...smallTips(spec).map(([n, i, why]) => h('div', { class: 'row lg-tip' }, h('small', { text: t(`logo.tip.${why}`, { n, what: kindName(L[i]) }) }), btn(t('logo.tip.hide'), () => edit((s2) => { s2.layers[i].hide = [...new Set([...(s2.layers[i].hide || []), n])]; }), null, 'small'))),
      h('span', { class: 'cap', text: t('logo.onGear') }), h('div', { class: 'row' }, h('div', { class: 'lg-gear lg-jacket' }, svgBox(spec, 44)), h('div', { class: 'lg-gear lg-wallet' }, svgBox(spec, 30)))));
}
