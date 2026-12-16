// Build → Playbook (GK-17): plays drawn up as a coach draws them, offence and defence, on the field as they line up.
// Click a man and give him his assignment: a lineman's block (on the man across, a double on the point of attack, a
// down block, a reach, a pull to lead, kick out or trap, a climb to the backers, pass protection); a back's or an end's
// (the carry, a fake, a lead or kick-out block, a stalk block, a route from the tree, a check release); a defender's
// (a rush through a gap, man on a receiver, a zone, a spy). The play's own settings: the personnel and formation, run or
// pass, the side, the run's carrier, gap and type, the pass's drop, reads, play action, screen; before the snap its flip
// and its checks against what the defence shows; after it the hot route and a receiver's sight adjust. Try it: the play
// run against every defence, as the game would. Saved plays go into the book every team runs (the DESIGNS table).
import { h, btn } from './core.js';
import * as D from '../data.js';
import * as B from '../build/draft.js';
import { pick, textIn, checkIn } from './form.js';
import { t } from '../text.js';
import { lineUp, playSnap } from '../sport/gridsim.js';
import * as GI from '../sport/gridiron.js';
import { FORMS_OF, PLAYBOOK, playbook } from '../content/gridplaybook.js';
import { defenceBook, FORMATIONS, sided, PACKAGES } from '../content/gridbook.js';
import { tagAll } from '../sport/gridstaff.js';
import { SPECIAL } from '../content/gridspecial.js';
import { sitIndex } from '../content/gridplaybook.js';
import { offName, DEF_NAMES, GAPS, RUN_TYPES, ROUTES, AREAS, OL_JOBS, BACK_JOBS, engineOf } from '../content/griddesigns.js';
import { TUNING } from '../content/tuning.js';
import { RNG } from '../util.js';
import { GRID } from '../content/gridteams.js';
import { openPlaySim } from './playsim.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const MID = GI.MID, CALLS = ['pow', 'agi', 'spd', 'tec'], FAMS = ['box', 'zone', 'man', 'blitz', 'prevent'];
export const playKeys = () => Object.keys(D.DESIGNS).filter((k) => D.DESIGNS[k]);
export function playList(key, pickKey, filter = '') {
  const item = (k) => { const z = D.DESIGNS[k]; return h('button', { class: `b-item ${key === k ? 'on' : ''} ${B.changed(D.subPath('DESIGNS', k)) ? 'ch' : ''}`, onclick: () => pickKey(k) }, h('b', { text: z.name || k }), h('small', { text: z.side === 'def' ? t('pb.def', { fam: t(`pb.fam.${z.call}`) }) : t('pb.off', { kind: t(`pb.kind.${z.kind}`), pers: z.pers, form: t(`pb.form.${z.form}`) }) })); };
  const ks = playKeys().filter((k) => !filter || `${k} ${D.DESIGNS[k].name}`.toLowerCase().includes(filter));
  // GK-29 the book every team runs, read only: searched by name, concept, personnel, formation, front, cover or what it is
  // for (it is too long to list whole); a play of it copied into the plays above to be changed
  const words = filter.split(/\s+/).filter(Boolean), hit = (x) => words.every((w) => `${x.name} ${x.concept || ''} ${x.pers || ''} ${x.formation || ''} ${x.front || ''} ${x.cover || ''} ${x.pkg ? PACKAGES[x.pkg]?.name : ''} ${x.call || ''} ${x.unit || ''} ${x.for || ''} ${(x.beats || []).join(' ')} ${(x.tags || []).join(' ')} ${(x.books || []).join(' ')}`.toLowerCase().includes(w)); // (GK-33 its situation tags, GK-34 the teams whose book it is in)
  const bk = bookAll(), inTeam = (x) => !BOOK_TEAM || (x.books || []).includes(BOOK_TEAM) || x.side === 'st', mine = bk.filter(inTeam), found = words.length ? mine.filter(hit).slice(0, 200) : [];
  const bItem = (x) => h('button', { class: `b-item ${key === `bk:${x.id}` ? 'on' : ''}`, onclick: () => pickKey(`bk:${x.id}`) }, h('b', { text: x.name }), h('small', { text: x.side === 'off' ? `${x.pers} · ${FORMATIONS[x.formation]?.name || x.form}` : x.for || '' }));
  // GK-29a the whole book to browse: the offence by concept, the defence by front, the special teams by unit, each group
  // opened to its plays; a team picked shows only that team's own book (GK-34)
  const groups = (side, by) => { const G = new Map(); for (const x of mine.filter((y) => y.side === side)) { const g = by(x); if (!G.has(g)) G.set(g, []); G.get(g).push(x); } return [...G.entries()].sort((a, b) => a[0].localeCompare(b[0])); };
  const group = ([name, xs]) => { const d = h('details', { class: 'pb-group', open: OPEN.has(name) ? 'open' : null }, h('summary', { text: `${name} (${xs.length})` }), ...xs.map(bItem)); d.addEventListener('toggle', () => { if (d.open) OPEN.add(name); else OPEN.delete(name); }); return d; };
  const team = pick([['', t('pb.book.every')], ...GRID.map((tm) => [tm.code, `${tm.code} ${tm.name}`])], BOOK_TEAM, (v) => { BOOK_TEAM = v; pickKey(key); }, { parse: (x) => x });
  const browse = [h('span', { class: 'cap', text: t('pb.book.off', { n: mine.filter((x) => x.side === 'off').length }) }), ...groups('off', (x) => x.concept || x.sim || '?').map(group),
    h('span', { class: 'cap', text: t('pb.book.def', { n: mine.filter((x) => x.side === 'def').length }) }), ...groups('def', (x) => `${x.front || x.call}`).map(group),
    h('span', { class: 'cap', text: t('pb.book.st') }), ...groups('st', (x) => x.unit || '?').map(group)];
  return [h('span', { class: 'cap', text: t('pb.offence') }), ...ks.filter((k) => D.DESIGNS[k].side !== 'def').map(item), h('span', { class: 'cap', text: t('pb.defence') }), ...ks.filter((k) => D.DESIGNS[k].side === 'def').map(item),
    h('span', { class: 'cap', text: t('pb.book', { off: bk.filter((x) => x.side === 'off').length, def: bk.filter((x) => x.side === 'def').length }) }), h('p', { class: 'sub', text: t('pb.book.hint') }), h('div', { class: 'b-field' }, h('label', { text: t('pb.book.team') }), team),
    ...(words.length ? (found.length ? found.map(bItem) : [h('p', { class: 'sub', text: t('pb.book.none') })]) : browse)];
}
let BOOK_ALL = null, BOOK_TEAM = ''; const OPEN = new Set(); // (the team whose book is shown, and the groups left open)
const bookAll = () => { if (BOOK_ALL) return BOOK_ALL; sitIndex(); tagAll(); return (BOOK_ALL = [...playbook().filter((p) => p.gen).map((p) => Object.assign(p, { side: 'off' })), ...defenceBook(), ...Object.entries(SPECIAL).map(([id, c]) => ({ id, ...c, side: 'st', pers: '', tags: [c.unit], beats: c.beats || ['everyday'], beatenBy: c.beatenBy || ['-'] }))]); };
// a play of the book, read: what it is for, what it beats and what beats it, its practice grade; copied to be changed
export function bookPlay(id, redraw, pickKey) {
  const x = bookAll().find((p) => p.id === id); if (!x) return h('p', { class: 'sub', text: t('pb.empty') });
  const line = (k, v) => h('div', { class: 'b-field' }, h('label', { text: t(`pb.book.${k}`) }), h('span', { text: v }));
  const dz = x.side === 'off' ? sided(x.design, 1) : x, copy = x.side === 'st' ? h('span') : btn(t('pb.book.copy'), () => { let n = 1; while (D.DESIGNS[`play${n}`]) n++; const nid = `play${n}`; const z = clone(dz); for (const k of ['gen', 'spots', 'beats', 'beatenBy', 'for', 'concept', 'formation', 'strong', 'line', 'deepest', 'front', 'cover', 'pressure', 'shell', 'rushers', 'id']) delete z[k]; z.dir = 'call'; z.name = x.name.slice(0, 32); B.setValue(D.subPath('DESIGNS', nid), z); pickKey(nid); }, null, 'small go');
  // (GK-29a the play drawn as it lines up, and tried against every defence as your own plays are)
  let pic = null; if (x.side !== 'st') { try { pic = h('div', { class: 'pb-side' }, field({ ...dz, side: x.side === 'def' ? 'def' : 'off' }, -1, () => {})); } catch { pic = null; } }
  const tryBox = h('div', { class: 'pb-tryBox' }), tryB = x.side === 'st' ? h('span') : btn(t('pb.try'), () => { tryBox.replaceChildren(tryIt({ ...dz, side: x.side === 'def' ? 'def' : 'off' })); }, () => t('pb.try.tip'), 'small go');
  const simB = x.side === 'st' ? h('span') : btn(t('pb.sim'), () => openPlaySim(x.side === 'def' ? { dfn: `bd:${x.id}`, run: true } : { off: `bk:${x.id}`, run: true }), () => t('pb.sim.tip'), 'small go');
  return h('div', {}, h('h2', { text: x.name }), line('for', x.for || ''), line('pers', x.side === 'off' ? `${x.pers} · ${FORMATIONS[x.formation]?.name || x.form}` : x.side === 'st' ? x.unit : `${PACKAGES[x.pkg]?.name || x.pkg} · ${t(`pb.fam.${x.call}`)}`), line('beats', (x.beats || []).join(', ')), line('beatenBy', (x.beatenBy || []).join(', ')), line('tags', (x.tags || []).join(', ')), line('books', (x.books || []).join(' ')),
    ...(x.grade != null ? [line('grade', `${x.grade} yds`)] : []), h('div', { class: 'row' }, copy, tryB, simB), tryBox, pic);
}
// a new play: an offence (the gun, everyone in protection or on a hitch) or a defence (a cover 3 to start from)
export function newPlay(side) {
  let n = 1; while (D.DESIGNS[`play${n}`]) n++; const id = `play${n}`;
  const off = { side: 'off', name: t('pb.newName', { n }), pers: '11', form: 'gun', kind: 'pass', call: 'tec', dir: 'call', pass: { drop: 5, reads: [2, 3] }, jobs: { 1: { job: 'check', route: 'flat' }, 2: { job: 'route', route: 'hitch' }, 3: { job: 'route', route: 'hitch' }, 4: { job: 'route', route: 'slant' }, 5: { job: 'route', route: 'out' }, 6: { job: 'pro' }, 7: { job: 'pro' }, 8: { job: 'pro' }, 9: { job: 'pro' }, 10: { job: 'pro' } } };
  const def = { ...clone(D.DESIGNS.cover3 || {}), side: 'def', name: t('pb.newName', { n }), call: 'zone' };
  B.setValue(D.subPath('DESIGNS', id), side === 'def' ? def : off); return id;
}

// ---- the field: the play drawn ----
const SC = 11, W = 600, HT = 400, LOS = 250; // (pixels a yard; the picture; the line of scrimmage's height in it)
const X = (w) => W / 2 + (w - MID) * SC, Y = (d) => LOS - d * SC;
const svg = (tag, a = {}) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
const line = (pts, o = {}) => svg('polyline', { points: pts.map(([d, w]) => `${X(w).toFixed(1)},${Y(d).toFixed(1)}`).join(' '), fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...o });
// the end of a line: an arrow (going somewhere) or a T (a block)
function cap(g, a, b, kind, col) {
  const dx = X(b[1]) - X(a[1]), dy = Y(b[0]) - Y(a[0]), l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, x = X(b[1]), y = Y(b[0]);
  if (kind === 'T') g.append(svg('line', { x1: x - uy * 7, y1: y + ux * 7, x2: x + uy * 7, y2: y - ux * 7, stroke: col, 'stroke-width': 3 }));
  else g.append(svg('polygon', { points: `${x},${y} ${x - ux * 9 - uy * 5},${y - uy * 9 + ux * 5} ${x - ux * 9 + uy * 5},${y - uy * 9 - ux * 5}`, fill: col }));
}
const path = (g, pts, col, end = 'arrow', o = {}) => { g.append(line(pts, { stroke: col, 'stroke-width': 2.5, ...o })); if (pts.length > 1) cap(g, pts.at(-2), pts.at(-1), end, col); };
function field(z, sel, onPick) {
  const off = z.side !== 'def', form = off ? z.form || 'gun' : 'gun', pers = off ? String(z.pers || '11') : '11', fam = off ? 'zone' : z.call || 'zone';
  const { OF, DF } = lineUp(form, pers, MID, fam === 'prevent' ? 'prevent' : fam, fam === 'prevent' ? 7 : 0, false, null, off ? z.spots || null : null, off ? null : z.spots || null); // (a book play: where its formation puts each man)
  const s = svg('svg', { viewBox: `0 0 ${W} ${HT}`, class: 'pb-field' }), g = svg('g');
  s.append(svg('rect', { x: 0, y: 0, width: W, height: HT, fill: '#2f5b37' }));
  for (let d = -20; d <= 40; d += 5) s.append(svg('line', { x1: 0, x2: W, y1: Y(d), y2: Y(d), stroke: 'rgba(255,255,255,.18)', 'stroke-width': d % 10 ? 1 : 2 }));
  for (const sd of [-1, 1]) s.append(svg('line', { x1: X(MID + sd * 6.2), x2: X(MID + sd * 6.2), y1: 0, y2: HT, stroke: 'rgba(255,255,255,.1)', 'stroke-dasharray': '3 6' })); // (the hashes)
  s.append(svg('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: '#9fd0ff', 'stroke-width': 2 }));
  const dir = z.dir === 'left' ? -1 : 1, J = z.jobs || {}, E = off ? engineOf(z) : null, hole = MID + dir * (E?.P?.hole ?? 0), front = DF.slice(0, 4);
  const OFFC = '#f4e9c8', DEFC = '#ffb0a0', ROUTEC = '#ffd85a', BLKC = '#cfe6ff', RUNC = '#7dff9a', ZONEC = 'rgba(255,160,140,.22)';
  if (off) { // (each man's assignment drawn from where he lines up)
    for (const [slot, j] of Object.entries(J)) { const n = +slot, at = OF[n], col = n === sel ? '#ffffff' : null; if (!at) continue; const out = at[1] >= MID ? 1 : -1;
      if (j.job === 'route' || j.job === 'check') { const pts = [at, ...(ROUTES[j.route] || []).map(([dd, o]) => [at[0] + dd, at[1] + o * out])]; path(g, pts, col || ROUTEC, 'arrow', j.job === 'check' ? { 'stroke-dasharray': '6 4' } : {}); }
      else if (j.job === 'carry' && E?.run) { const mesh = [-2.6, MID + dir * 0.5]; path(g, [at, mesh, [0, hole], [6, hole + dir * (RUN_TYPES[z.run?.type]?.reach ? 3 : 0)]], col || RUNC); }
      else if (j.job === 'fake') path(g, [at, [-2.5, MID - dir * 2], [-1, MID - dir * 4]], col || RUNC, 'arrow', { 'stroke-dasharray': '4 5' });
      else if (j.job === 'pull-lead' || j.job === 'pull-trap' || j.job === 'lead') path(g, [at, [-2.2, at[1]], [-2.2, hole - dir], [2.5, hole]], col || BLKC, 'T');
      else if (j.job === 'pull-kick' || j.job === 'kick') path(g, [at, [-2.2, at[1]], [-1.5, MID + dir * 6], [0.5, MID + dir * 7]], col || BLKC, 'T');
      else if (j.job === 'down') path(g, [at, [at[0] + 1.6, at[1] - dir * 1.4]], col || BLKC, 'T');
      else if (j.job === 'reach') path(g, [at, [at[0] + 1.6, at[1] + dir * 1.4]], col || BLKC, 'T');
      else if (j.job === 'double') path(g, [at, [at[0] + 1.6, (at[1] + (front.slice().sort((a, b) => Math.abs(a[1] - hole) - Math.abs(b[1] - hole))[0]?.[1] ?? hole)) / 2]], col || BLKC, 'T');
      else if (j.job === 'climb') path(g, [at, [at[0] + 1.5, at[1]], [4.5, at[1] + (MID - at[1]) * 0.2]], col || BLKC, 'T');
      else if (j.job === 'man') path(g, [at, [at[0] + 1.6, at[1]]], col || BLKC, 'T');
      else if (j.job === 'pro') path(g, [at, [at[0] - 1.6, at[1]]], col || BLKC, 'T');
      else if (j.job === 'stalk') path(g, [at, [at[0] + 5, at[1]]], col || BLKC, 'T'); }
    // (the gap the run goes through, marked on the line; the reads numbered)
    if (E?.run) g.append(svg('circle', { cx: X(hole), cy: Y(0), r: 6, fill: 'none', stroke: RUNC, 'stroke-width': 2 }));
    (z.pass?.reads || []).slice(0, 2).forEach((n, k) => { const at = OF[n]; if (at && z.kind === 'pass') { const tx = svg('text', { x: X(at[1]) + 9, y: Y(at[0]) + 16, fill: '#ffe680', 'font-size': 14, 'font-weight': 800 }); tx.textContent = String(k + 1); g.append(tx); } });
  } else {
    const sg = (at) => (at === 'L' ? -1 : at === 'R' ? 1 : 0);
    for (const [place, j] of Object.entries(J)) { const n = +place, at = DF[n], col = n === sel ? '#ffffff' : null; if (!at) continue;
      if (j.job === 'rush') { const gw = MID + sg(j.at) * (GAPS[j.gap] ?? 1); path(g, [at, [0.2, gw], [-5, MID + (gw - MID) * 0.3]], col || '#ff7a6a'); }
      else if (j.job === 'man' && OF[j.on]) path(g, [at, OF[j.on]], col || '#ffb0a0', 'arrow', { 'stroke-dasharray': '5 5' });
      else if (j.job === 'zone') { const a = AREAS[j.area] || AREAS.hook, c = [a[0] + (fam === 'prevent' ? 7 : 0), MID + sg(j.at) * a[1]], deep = a[0] >= 14; g.append(svg('ellipse', { cx: X(c[1]), cy: Y(c[0]), rx: (deep ? 9 : 5) * SC, ry: (deep ? 4 : 2.6) * SC, fill: ZONEC, stroke: col || 'rgba(255,170,150,.7)' })); path(g, [at, c], col || '#ffb0a0'); }
      else if (j.job === 'spy') path(g, [at, [-1.5, MID]], col || '#ffb0a0', 'arrow', { 'stroke-dasharray': '2 4' }); }
  }
  s.append(g);
  // the men: the side being drawn as buttons (picked: ringed), the other side faint
  OF.forEach((at, n) => { const c = svg('g', { class: off ? 'pb-man' : '' }); c.append(svg('circle', { cx: X(at[1]), cy: Y(at[0]), r: 9, fill: off ? (n === sel ? '#fff' : OFFC) : 'rgba(244,233,200,.35)', stroke: '#1a1a1a', 'stroke-width': 1.5 })); const tx = svg('text', { x: X(at[1]), y: Y(at[0]) + 4, 'text-anchor': 'middle', 'font-size': 8, 'font-weight': 700, fill: '#1a1a1a' }); tx.textContent = offName(n, pers, form).slice(0, 3); c.append(tx); if (off) c.addEventListener('click', () => onPick(n)); s.append(c); });
  DF.forEach((at, n) => { const c = svg('g', { class: off ? '' : 'pb-man' }), x = X(at[1]), y = Y(at[0]); c.append(svg('polygon', { points: `${x},${y + 10} ${x - 10},${y - 7} ${x + 10},${y - 7}`, fill: off ? 'rgba(255,176,160,.35)' : n === sel ? '#fff' : DEFC, stroke: '#1a1a1a', 'stroke-width': 1.5 })); const tx = svg('text', { x, y: y + 1, 'text-anchor': 'middle', 'font-size': 7, 'font-weight': 700, fill: '#1a1a1a' }); tx.textContent = DEF_NAMES[n].slice(0, 4); c.append(tx); if (!off) c.addEventListener('click', () => onPick(n)); s.append(c); });
  return s;
}

// ---- try it: the play against each defence, as the game plays it (the same engine, the same men) ----
function tryIt(z, n = 60) {
  const T = TUNING.gridiron, rows = [], off = z.side !== 'def';
  const opp = off ? [...FAMS.filter((f) => f !== 'prevent').map((f) => ({ name: t(`pb.fam.${f}`), def: f })), ...Object.entries(D.DESIGNS).filter(([, d]) => d?.side === 'def').map(([, d]) => ({ name: d.name, def: d.call, dd: d }))]
    : ['dive', 'offtackle', 'sweep', 'quick', 'smash', 'verticals'].map((p) => ({ name: t(`pb.base.${p}`), play: p, form: PLAYBOOK.find((x) => x.sim === p)?.form || 'gun', pers: PLAYBOOK.find((x) => x.sim === p)?.pers || '11' }));
  for (const o of opp) { let y = 0, ok = 0, bad = 0, sacks = 0, ints = 0;
    for (let k = 0; k < n; k++) { const r = playSnap({ rng: new RNG(k * 7919 + 13), T, play: off ? (z.kind === 'run' ? 'dive' : 'quick') : o.play, design: off ? z : null, ddesign: off ? o.dd || null : z, def: off ? o.def : z.call || 'zone', yl: 35, w0: MID, form: off ? z.form : o.form, pers: off ? String(z.pers) : o.pers, dir: z.dir === 'left' ? -1 : z.dir === 'right' ? 1 : undefined, down: 1, togo: 10, off: Array.from({ length: 11 }, (_, i) => GI.playerOf(k % 12, i)), dfn: Array.from({ length: 11 }, (_, i) => GI.playerOf((k + 5) % 12, 11 + i)), num: () => 1, lite: true });
      const yd = r.poss === 1 ? -10 : r.d; y += yd; if (yd >= 4) ok++; if (yd <= 0) bad++; if (r.res === 'sack') sacks++; if (r.thr?.res === 'int') ints++; }
    rows.push([o.name, (y / n).toFixed(1), `${Math.round((ok / n) * 100)}%`, `${Math.round((bad / n) * 100)}%`, String(sacks), String(ints)]); }
  return h('table', { class: 'pb-try' }, h('tr', {}, ...['vs', 'yds', '4+', '≤0', 'sk', 'int'].map((x) => h('th', { text: t(`pb.try.${x}`) }))), ...rows.map((r) => h('tr', {}, ...r.map((x, i) => h(i ? 'td' : 'th', { text: x })))));
}

const SEL = new Map(); let LAST_TRY = null;
export function playMaker(id, redraw) {
  const z = clone(D.DESIGNS[id]), off = z.side !== 'def', P = D.subPath('DESIGNS', id);
  const commit = (fn) => { const z2 = clone(D.DESIGNS[id]); fn(z2); B.setValue(P, z2); redraw(); };
  let sel = SEL.get(id) ?? (off ? 1 : 0); const pickMan = (n) => { SEL.set(id, n); redraw(); };
  const row = (k, el) => h('div', { class: 'b-field' }, h('label', { text: t(`pb.${k}`) }), el, h('span'));
  const sel1 = (list, v, on, lab = (x) => x) => pick(list.map((x) => [x, lab(x)]), v, on, { parse: (x) => (/^-?\d+$/.test(x) ? +x : x) });
  const plays = () => [['', t('pb.none')], ...playKeysOf('off').filter((k) => k !== id).map((k) => [k, D.DESIGNS[k].name])];
  // ---- the play's own settings ----
  const top = [row('name', textIn(z.name ?? '', (v) => commit((q) => { q.name = v.slice(0, 32) || q.name; })))];
  if (off) {
    top.push(row('call', sel1(CALLS, z.call, (v) => commit((q) => { q.call = v; }), (x) => t(`pb.call.${x}`))),
      row('pers', sel1(['10', '11', '12', '13', '20', '21', '22'], String(z.pers), (v) => commit((q) => { q.pers = String(v); if (!FORMS_OF[q.pers].includes(q.form)) q.form = FORMS_OF[q.pers][0]; }), (x) => t(`pb.pers.${x}`))),
      row('form', sel1(FORMS_OF[z.pers] || ['gun'], z.form, (v) => commit((q) => { q.form = v; }), (x) => t(`pb.form.${x}`))),
      row('kind', sel1(['run', 'pass'], z.kind, (v) => commit((q) => { q.kind = v; if (v === 'run') { q.run ??= { carrier: 1, gap: 'B', type: 'dive' }; q.jobs[1] = { job: 'carry' }; for (const n of [6, 7, 8, 9, 10]) if (q.jobs[n]?.job === 'pro') q.jobs[n] = { job: 'man' }; } else { q.pass ??= { drop: 5, reads: [2, 3] }; for (const n of [6, 7, 8, 9, 10]) q.jobs[n] = { job: 'pro' }; if (q.jobs[1]?.job === 'carry') q.jobs[1] = { job: 'check', route: 'flat' }; } }), (x) => t(`pb.kind.${x}`))),
      row('dir', sel1(['call', 'left', 'right'], z.dir || 'call', (v) => commit((q) => { q.dir = v; }), (x) => t(`pb.dir.${x}`))));
    if (z.kind === 'run') top.push(row('carrier', sel1([1, ...(z.form === 'iform' || z.form === 'jumbo' ? [4] : []), 2], z.run?.carrier ?? 1, (v) => commit((q) => { for (const [n, j] of Object.entries(q.jobs)) if (j.job === 'carry') q.jobs[n] = { job: 'stalk' }; q.run.carrier = v; q.jobs[v] = { job: 'carry' }; }), (x) => (x === 2 ? t('pb.endAround') : offName(x, z.pers, z.form)))),
      row('gap', sel1(Object.keys(GAPS), z.run?.gap ?? 'B', (v) => commit((q) => { q.run.gap = v; }), (x) => t(`pb.gap.${x}`))), row('type', sel1(Object.keys(RUN_TYPES), z.run?.type ?? 'dive', (v) => commit((q) => { q.run.type = v; }), (x) => t(`pb.type.${x}`))));
    else { const runners = Object.entries(z.jobs || {}).filter(([, j]) => j.job === 'route' || j.job === 'check').map(([n]) => +n);
      top.push(row('drop', sel1([1, 3, 5, 7], z.pass?.drop ?? 5, (v) => commit((q) => { q.pass.drop = v; }), (x) => t(`pb.drop.${x}`))),
        row('read1', sel1(runners, z.pass?.reads?.[0] ?? runners[0], (v) => commit((q) => { q.pass.reads = [v, ...(q.pass.reads || []).filter((x) => x !== v)].slice(0, 2); }), (x) => offName(x, z.pers, z.form))),
        row('read2', sel1(runners, z.pass?.reads?.[1] ?? runners[1], (v) => commit((q) => { q.pass.reads = [(q.pass.reads || [])[0], v]; }), (x) => offName(x, z.pers, z.form))),
        row('pa', checkIn(!!z.pass?.pa, (v) => commit((q) => { q.pass.pa = v; if (v) q.jobs[1] = { job: 'fake' }; }))), row('screen', checkIn(!!z.pass?.screen, (v) => commit((q) => { q.pass.screen = v; if (v) q.jobs[1] = { job: 'route', route: 'screen' }; }))));
      // (after the snap: the hot route against pressure; a receiver's sight adjust, his route by the coverage he reads)
      top.push(h('h4', { text: t('pb.post') }), row('hot', sel1(['', ...runners], z.post?.hot ?? '', (v) => commit((q) => { q.post = { ...q.post, hot: v === '' ? undefined : v }; }), (x) => (x === '' ? t('pb.none') : offName(x, z.pers, z.form)))),
        row('sight', sel1(['', ...runners], z.post?.sight?.slot ?? '', (v) => commit((q) => { q.post = { ...q.post, sight: v === '' ? undefined : { slot: v, zone: q.post?.sight?.zone || 'hitch', man: q.post?.sight?.man || 'fade' } }; }), (x) => (x === '' ? t('pb.none') : offName(x, z.pers, z.form)))));
      if (z.post?.sight) top.push(row('sightZone', sel1(Object.keys(ROUTES), z.post.sight.zone, (v) => commit((q) => { q.post.sight.zone = v; }), (x) => t(`pb.route.${x}`))), row('sightMan', sel1(Object.keys(ROUTES), z.post.sight.man, (v) => commit((q) => { q.post.sight.man = v; }), (x) => t(`pb.route.${x}`)))); }
    // (before the snap: what it flips to when the down says the defence has it covered; what he checks to against each front he reads)
    top.push(h('h4', { text: t('pb.pre') }), row('flip', pick(plays(), z.flip ?? '', (v) => commit((q) => { q.flip = v || null; }), { parse: (x) => x })),
      ...FAMS.map((f) => row(`check.${f}`, pick(plays(), z.pre?.checks?.[f] ?? '', (v) => commit((q) => { q.pre = { ...q.pre, checks: { ...(q.pre?.checks || {}), [f]: v || undefined } }; }), { parse: (x) => x }))));
  } else top.push(row('fam', sel1(FAMS, z.call, (v) => commit((q) => { q.call = v; }), (x) => t(`pb.fam.${x}`))));
  // ---- the man picked: his assignment ----
  const J = z.jobs?.[sel] || {}, setJ = (j) => commit((q) => { q.jobs = { ...q.jobs, [sel]: j }; });
  const who = off ? offName(sel, z.pers, z.form) : DEF_NAMES[sel], man = [h('h4', { text: t('pb.man', { who }) })];
  if (off && sel === 0) man.push(h('p', { class: 'sub', text: t(z.kind === 'run' ? 'pb.qbRun' : 'pb.qbPass') }));
  else if (off) { const ol = sel >= 6, jobs = ol ? OL_JOBS : BACK_JOBS;
    man.push(row('job', sel1(jobs, jobs.includes(J.job) ? J.job : jobs[0], (v) => setJ({ job: v, ...(v === 'route' || v === 'check' ? { route: J.route || 'hitch' } : {}) }), (x) => t(`pb.job.${x}`))));
    if (J.job === 'route' || J.job === 'check') man.push(row('route', sel1(Object.keys(ROUTES), J.route || 'hitch', (v) => setJ({ ...J, route: v }), (x) => t(`pb.route.${x}`)))); }
  else { man.push(row('job', sel1(['rush', 'man', 'zone', 'spy'], J.job || 'rush', (v) => setJ(v === 'rush' ? { job: v, gap: 'B', at: 'L' } : v === 'man' ? { job: v, on: 2 } : v === 'zone' ? { job: v, area: 'hook', at: 'M' } : { job: v }), (x) => t(`pb.djob.${x}`))));
    if (J.job === 'rush') man.push(row('gap', sel1(['A', 'B', 'C', 'D'], J.gap || 'B', (v) => setJ({ ...J, gap: v }), (x) => t(`pb.gap.${x}`))), row('at', sel1(['L', 'R'], J.at || 'L', (v) => setJ({ ...J, at: v }), (x) => t(`pb.at.${x}`))));
    if (J.job === 'man') man.push(row('on', sel1([1, 2, 3, 4, 5], J.on ?? 2, (v) => setJ({ ...J, on: v }), (x) => offName(x))));
    if (J.job === 'zone') man.push(row('area', sel1(Object.keys(AREAS), J.area || 'hook', (v) => setJ({ ...J, area: v }), (x) => t(`pb.area.${x}`))), row('at', sel1(['L', 'M', 'R'], J.at || 'M', (v) => setJ({ ...J, at: v }), (x) => t(`pb.at.${x}`)))); }
  const tryBox = h('div', { class: 'pb-tryBox' }, LAST_TRY?.id === id && LAST_TRY.v === JSON.stringify(z) ? LAST_TRY.el : null);
  const go = btn(t('pb.try'), () => { const el = tryIt(z); LAST_TRY = { id, v: JSON.stringify(z), el }; tryBox.replaceChildren(el); }, () => t('pb.try.tip'), 'small go');
  const del = btn(t('pb.delete'), () => { const used = B.removeEntry('DESIGNS', id); if (Array.isArray(used) && used.length) return; redraw(); }, () => t('pb.delete.tip'), 'small danger');
  const simB = btn(t('pb.sim'), () => openPlaySim(off ? { off: `dz:${id}`, run: true } : { dfn: `dz:${id}`, run: true }), () => t('pb.sim.tip'), 'small go'); // (PS-1 run it in the play sim, watched)
  return h('div', { class: 'b-maker pb-maker' }, h('div', { class: 'b-fields' }, h('p', { class: 'sub', text: t('pb.about') }), ...top, ...man, h('div', { class: 'row' }, go, simB, del), tryBox),
    h('div', { class: 'pb-side' }, field(z, sel, pickMan), h('small', { class: 'dim', text: t(off ? 'pb.clickOff' : 'pb.clickDef') })));
}
const playKeysOf = (side) => playKeys().filter((k) => (D.DESIGNS[k].side === 'def') === (side === 'def'));
