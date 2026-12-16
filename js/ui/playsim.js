// Build → Play sim (docs/PLAYSIM.md): a play from the playbook run against any front by the game's own engine, the
// matchups rolled fresh every run, and watched as X's and O's moving at each man's own pace (the engine's record of
// the snap, every tenth of a second), at full speed, slowed, or a tenth at a time, paused anywhere. The bodies can be
// laid over them from overhead, and the same snap seen from any of the broadcast's cameras, drawn by the broadcast's
// own renderer from the same record. Every man in every view shows all he is on hover. Either side can be run alone,
// or any men left off. A run is kept (one at a time) to be saved as a file and shared, then dumped.
import { h, btn, toast } from './core.js';
import { t } from '../text.js';
import * as L from '../sport/playlab.js';
import { WID } from '../sport/gridsim.js';
import { offName, DEF_NAMES } from '../content/griddesigns.js';
import { GRID } from '../content/gridteams.js';
import { gridironChannel } from './channels/gridiron.js';
import { screen, TV_W, TV_H } from './pix.js';
import { labPage, labClock, transport, download } from './labkit.js';
import { DEBUG } from './debugflags.js';

const STATE = { s: 'set', r: 'moving', b: 'blocking / in contact', k: 'beaten (stumbling)', d: 'down', w: 'wrapped up', t: 'throwing', c: 'catching', p: 'in the pocket' };
const RES_C = { win: '#6fdc8c', through: '#6fdc8c', hold: '#ffd166', nil: '#a9b4b8', rev: '#ff6b6b' };
const OFF_C = '#f4e9c8', DEF_C = '#ff9a8a', GRASS = '#2c5a35';
const RING_NAMES = ['body (half-width, yd)', 'reach (yd)', 'look (yd)', 'top speed (yd/s)', 'turn', 'reach per speed', 'air', 'layout (yd)'];
const ATTRS = ['spd', 'str', 'agi', 'tec', 'hands', 'blk', 'rush', 'cov', 'tkl', 'arm', 'acc', 'leg', 'aim', 'disc', 'stam'];
// (the last spec run, so the page comes back as it was left)
let SPEC = { off: 'base:smash/11/gun', side: 'call', dfn: 'fam:zone', offTeam: 0, defTeam: 1, down: 1, togo: 10, yl: 35, hash: 'M', absent: [], seed: null, lock: false };

export function openPlaySim(pre = {}) {
  const { run: autorun, ...given } = pre; Object.assign(SPEC, given);
  const page = labPage(t('ps.title'), [btn(t('ps.save'), () => save(), () => t('ps.save.tip'), 'small go'), btn(t('ps.dump'), () => { L.dump(); sim = null; drawAll(); toast(t('ps.dumped')); }, () => t('ps.dump.tip'), 'small danger')]);
  let sim = L.current(), hover = null, liveCh = null, liveCam = 'sky', liveKey = '';
  const picks = new Set(), aoe = { body: true, reach: true, dive: false, look: true, read: true, turn: false, touch: true }; // (PS-11 the men picked; which of their rings are shown)
  const opts = { zoom: 1, bodies: false, trails: true, aims: false, links: true, marks: true, live: true, bar: false };
  const clock = labClock(page.root, { step: 0.1 });

  // ---------- the controls ----------
  const offList = L.offenceChoices(), defList = L.defenceChoices();
  const chooser = (list, val, on) => { const q = h('input', { class: 'b-filter', placeholder: t('ps.search') }), s = h('select', { class: 'ps-pick', size: 7, onchange: (e) => on(e.target.value) });
    const fill = () => { const words = q.value.toLowerCase().split(/\s+/).filter(Boolean), hit = list.filter((x) => words.every((w) => `${x.name} ${x.group} ${x.key}`.toLowerCase().includes(w))).slice(0, 400), groups = new Map();
      for (const x of hit) { if (!groups.has(x.group)) groups.set(x.group, []); groups.get(x.group).push(x); }
      s.replaceChildren(...[...groups].map(([g, xs]) => h('optgroup', { label: g }, ...xs.map((x) => h('option', { value: x.key, text: x.name, ...(x.key === val() ? { selected: 'selected' } : {}) }))))); };
    q.addEventListener('input', fill); fill(); return h('div', { class: 'ps-chooser' }, q, s); };
  const field = (k, el) => h('label', { class: 'ps-field' }, h('span', { text: t(`ps.${k}`) }), el);
  const sel1 = (list, v, on) => h('select', { onchange: (e) => on(e.target.value) }, ...list.map(([k, lab]) => h('option', { value: k, text: lab, ...(String(k) === String(v) ? { selected: 'selected' } : {}) })));
  const num = (v, on, min, max) => h('input', { type: 'number', value: v, min, max, style: { width: '56px' }, onchange: (e) => on(Math.max(min, Math.min(max, Math.round(+e.target.value || min)))) });
  const teams = GRID.map((tm, i) => [i, `${tm.code} ${tm.name}`]);
  const seedIn = h('input', { type: 'number', value: SPEC.seed ?? '', placeholder: t('ps.seed.new'), style: { width: '110px' }, onchange: (e) => { SPEC.seed = e.target.value === '' ? null : +e.target.value >>> 0; } });
  const men = h('div', { class: 'ps-men' });
  const labelOf = (n, s = sim) => (n < 11 ? offName(n, s?.o.pers ?? '11', s?.o.form ?? 'gun') : s?.d.places?.[n - 11] ?? DEF_NAMES[n - 11]);
  // (PS-9 each place with the man the depth chart puts there for this play and this front)
  const drawMen = () => { const off = L.offenceOf(SPEC.off, SPEC.side), W = L.whoPlays(off, L.defenceOf(SPEC.dfn), SPEC.offTeam, SPEC.defTeam), ab = new Set(SPEC.absent);
    const chip = (n) => { const p = n < 11 ? W.off[n] : W.dfn[n - 11], pl = n < 11 ? offName(n, off.pers, off.form) : W.places?.[n - 11] ?? DEF_NAMES[n - 11];
      return h('button', { class: `btn small ps-man${ab.has(n) ? '' : ' on'}${n === 0 ? ' locked' : ''}`, onclick: () => { if (n === 0) return; ab.has(n) ? ab.delete(n) : ab.add(n); SPEC.absent = [...ab]; drawMen(); }, tip: () => `<b>${pl} · ${p?.name ?? ''} #${p?.num ?? ''}</b> <span class="dim">${p?.pos ?? ''}</span><p>${n === 0 ? t('ps.men.qb') : t('ps.men.tip')}</p>` }, pl); };
    const preset = (k, list) => btn(t(`ps.men.${k}`), () => { SPEC.absent = list; drawMen(); }, () => t(`ps.men.${k}.tip`), 'small');
    const rng = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
    men.replaceChildren(h('div', { class: 'ps-men-row' }, h('b', { text: t('ps.offence') }), ...rng(0, 11).map(chip)), h('div', { class: 'ps-men-row' }, h('b', { text: t('ps.defence') }), ...rng(11, 22).map(chip)),
      h('div', { class: 'row wrap' }, preset('full', []), preset('offOnly', rng(11, 22)), preset('defOnly', rng(1, 11)), preset('lines', [1, 2, 3, 4, 5, 15, 16, 17, 18, 19, 20]), preset('skill', [6, 7, 8, 9, 10, 11, 12, 13, 14]))); };
  const runB = btn(t('ps.run'), () => run(), () => t('ps.run.tip'), 'go ps-run');
  const lockIn = h('input', { type: 'checkbox', ...(SPEC.lock ? { checked: 'checked' } : {}), onchange: (e) => { SPEC.lock = e.target.checked; } });
  const controls = h('div', { class: 'ps-controls' },
    h('h4', { text: t('ps.offence') }), chooser(offList, () => SPEC.off, (v) => { SPEC.off = v; drawMen(); }), field('side', sel1([['call', t('ps.side.call')], ['left', t('ps.side.left')], ['right', t('ps.side.right')]], SPEC.side, (v) => { SPEC.side = v; })),
    field('offTeam', sel1(teams, SPEC.offTeam, (v) => { SPEC.offTeam = +v; drawMen(); })),
    h('h4', { text: t('ps.defence') }), chooser(defList, () => SPEC.dfn, (v) => { SPEC.dfn = v; drawMen(); }), field('defTeam', sel1(teams, SPEC.defTeam, (v) => { SPEC.defTeam = +v; drawMen(); })),
    h('h4', { text: t('ps.situation') }), h('div', { class: 'row wrap' }, field('down', num(SPEC.down, (v) => { SPEC.down = v; }, 1, 4)), field('togo', num(SPEC.togo, (v) => { SPEC.togo = v; }, 1, 99)), field('yl', num(SPEC.yl, (v) => { SPEC.yl = v; }, 1, 99)),
      field('hash', sel1([['L', t('ps.hash.L')], ['M', t('ps.hash.M')], ['R', t('ps.hash.R')]], SPEC.hash, (v) => { SPEC.hash = v; }))),
    h('h4', { text: t('ps.men') }), h('p', { class: 'sub', text: t('ps.men.about') }), men,
    h('h4', { text: t('ps.seed') }), h('div', { class: 'row' }, seedIn, h('label', { class: 'row', tip: () => t('ps.lock.tip') }, lockIn, h('span', { text: t('ps.lock') }))), runB);
  drawMen();

  // ---------- the views ----------
  const xo = h('canvas', { class: 'ps-xo' }), live = h('canvas', { class: 'ps-live', width: TV_W, height: TV_H }), card = h('div', { class: 'ps-card' });
  const toggle = (k) => h('label', { class: 'ps-tog', tip: () => t(`ps.v.${k}.tip`) }, h('input', { type: 'checkbox', ...(opts[k] ? { checked: 'checked' } : {}), onchange: (e) => { opts[k] = e.target.checked; liveBox.style.display = opts.live ? '' : 'none'; liveKey = ''; } }), h('span', { text: t(`ps.v.${k}`) }));
  const camSel = sel1(L.CAMS.map((c) => [c, t(`ps.cam.${c}`)]), liveCam, (v) => { liveCam = v; liveCh = null; liveKey = ''; });
  const liveBox = h('div', { class: 'ps-livebox' }, h('div', { class: 'row' }, h('b', { text: t('ps.live') }), camSel, toggle('bar')), live, h('small', { class: 'dim', text: t('ps.live.about') }));
  const tp = transport(clock);
  const jumps = h('div', { class: 'row' }, btn(t('ps.prevRoll'), () => jumpRoll(-1), () => t('ps.prevRoll.tip'), 'small'), btn(t('ps.nextRoll'), () => jumpRoll(1), () => t('ps.nextRoll.tip'), 'small'), h('label', { class: 'ps-tog' }, h('input', { type: 'checkbox', onchange: (e) => { clock.loop = e.target.checked; } }), h('span', { text: t('ps.loop') })));
  const zoomSel = h('label', { class: 'ps-tog', tip: () => t('ps.zoom.tip') }, h('span', { text: t('ps.zoom') }), sel1([[1, t('ps.zoom.fit')], [2, '2×'], [3, '3×'], [5, '5×']], opts.zoom, (v) => { opts.zoom = +v; }));
  const ringSel = h('span', { class: 'row wrap ps-aoes', tip: () => t('ps.rings.tip') }, h('b', { text: t('ps.rings') }), ...Object.keys(aoe).map((k) => h('label', { class: 'ps-tog' }, h('input', { type: 'checkbox', ...(aoe[k] ? { checked: 'checked' } : {}), onchange: (e) => { aoe[k] = e.target.checked; liveKey = ''; } }), h('span', { text: t(`ps.aoe.${k}`) }))), btn(t('ps.picks.clear'), () => { picks.clear(); liveKey = ''; drawLog(); }, () => t('ps.picks.clear.tip'), 'small'));
  const toggles = h('div', { class: 'row wrap ps-togs' }, zoomSel, ...['bodies', 'trails', 'links', 'aims', 'marks', 'live'].map(toggle));
  const summary = h('div', { class: 'ps-summary' }), log = h('div', { class: 'ps-log' }), tabs = h('div', { class: 'row seg' });
  let tab = 'rolls';
  const views = h('div', { class: 'ps-views' }, h('div', { class: 'ps-xobox' }, xo), liveBox);
  page.body.append(h('div', { class: 'ps-grid' }, controls, h('div', { class: 'ps-main' }, summary, views, tp.el, h('div', { class: 'row between wrap' }, jumps, toggles), ringSel, tabs, log)), card);

  function run() {
    if (!SPEC.lock) SPEC.seed = null; else if (SPEC.seed == null && sim) SPEC.seed = sim.seed;
    try { sim = L.runPlay(SPEC); } catch (e) { console.error(e); toast(t('ps.failed', { why: e.message }), 'warn'); return; }
    if (SPEC.lock) SPEC.seed = sim.seed; seedIn.value = String(sim.seed); for (const n of [...picks]) if (sim.absent.has(n)) picks.delete(n); liveCh = null; liveKey = ''; clock.end = sim.e.rt + 2; clock.seek(0); clock.playing = true; fitXo(); drawAll();
  }
  function save() { if (!sim) return toast(t('ps.none'), 'warn'); download(`play-sim-${sim.seed}.json`, L.saveFile(sim)); toast(t('ps.saved')); }

  // ---------- the X's and O's ----------
  let V = null, BASE = null; // (the window on the field: yards → pixels; BASE fitted to the play, V as it is drawn now)
  function fitXo() {
    const box = xo.parentNode, W = Math.max(320, box.clientWidth), H = Math.max(300, Math.min(620, window.innerHeight - 330)), dpr = Math.min(2, devicePixelRatio || 1);
    xo.width = W * dpr; xo.height = H * dpr; xo.style.width = `${W}px`; xo.style.height = `${H}px`;
    // (fitted to where the men on the field went over the whole play, never narrower than 24 yards either way)
    let d0 = -12, d1 = 22, w0 = 0, w1 = WID;
    if (sim) { const ab = sim.absent; d0 = w0 = Infinity; d1 = w1 = -Infinity; for (let n = 0; n < 22; n++) { if (ab.has(n)) continue; const tr = sim.r.tracks[n]; for (let i = 0; i < tr.length; i += 2) { d0 = Math.min(d0, tr[i]); d1 = Math.max(d1, tr[i]); w0 = Math.min(w0, tr[i + 1]); w1 = Math.max(w1, tr[i + 1]); } }
      d0 = Math.min(d0, -4) - 3; d1 = Math.max(d1, sim.togo + 2) + 3; w0 -= 3; w1 += 3; }
    const grow = (a, b, min) => (b - a >= min ? [a, b] : [(a + b) / 2 - min / 2, (a + b) / 2 + min / 2]); [d0, d1] = grow(d0, d1, 24); [w0, w1] = grow(w0, w1, 24);
    const sc = Math.min(W / (w1 - w0), H / (d1 - d0)); BASE = { sc: sc * dpr, dpr, W: W * dpr, H: H * dpr, x0: (W * dpr - (w1 + w0) * sc * dpr) / 2, top: (d1 + d0) / 2 + H / sc / 2 }; V = BASE;
  }
  // (zoomed in: the window follows the ball)
  const view = (tm) => { if (!BASE || opts.zoom <= 1 || !sim) return (V = BASE); const b = L.ballAt(sim, tm), sc = BASE.sc * opts.zoom; return (V = { ...BASE, sc, x0: BASE.W / 2 - b[1] * sc, top: b[0] + BASE.H / 2 / sc }); };
  const X = (w) => V.x0 + w * V.sc, Y = (d) => (V.top - d) * V.sc;
  function drawXo(tm) {
    const g = xo.getContext('2d'), { W, H, sc, dpr } = V; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#183d22'; g.fillRect(0, 0, W, H); g.fillStyle = GRASS; g.fillRect(X(0), 0, X(WID) - X(0), H);
    const yl = sim?.yl ?? 35, line = (x1, y1, x2, y2, c, w = 1, dash = null) => { g.strokeStyle = c; g.lineWidth = w * dpr; g.setLineDash(dash ? dash.map((x) => x * dpr) : []); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    g.font = `${11 * dpr}px ui-monospace, monospace`; g.textAlign = 'center';
    for (let d = Math.ceil((V.top - H / sc) / 5) * 5 - (yl % 5); d <= V.top; d += 1) { const Yd = yl + d; if (Yd < -10 || Yd > 110) continue; if (Yd % 5 === 0) { line(X(0), Y(d), X(WID), Y(d), Yd % 10 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.32)', Yd % 10 ? 1 : 1.5); if (Yd % 10 === 0 && Yd > 0 && Yd < 100) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(String(Yd <= 50 ? Yd : 100 - Yd), X(4), Y(d) - 3 * dpr); g.fillText(String(Yd <= 50 ? Yd : 100 - Yd), X(WID - 4), Y(d) - 3 * dpr); } }
      else for (const hw of [0.6, 23.58, 29.75, WID - 0.6]) line(X(hw - 0.4), Y(d), X(hw + 0.4), Y(d), 'rgba(255,255,255,.22)'); }
    line(X(0), 0, X(0), H, '#fff', 2); line(X(WID), 0, X(WID), H, '#fff', 2);
    line(X(0), Y(0), X(WID), Y(0), '#7fc4ff', 2); if (sim) line(X(0), Y(sim.togo), X(WID), Y(sim.togo), '#ffe14d', 2);
    if (!sim) { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `${15 * dpr}px system-ui`; g.fillText(t('ps.empty'), W / 2, H / 2); return; }
    const S = sim, ab = S.absent, now = Array.from({ length: 22 }, (_, n) => (ab.has(n) ? null : L.manAt(S, n, tm))), ball = L.ballAt(S, tm), r = S.r;
    // (the throw: its line once it is in the air)
    if (r.thr && tm >= r.thr.t) { const f = r.thr.from, to = r.thr.to; line(X(f[1]), Y(f[0]), X(to[1]), Y(to[0]), 'rgba(255,240,170,.55)', 1.5, [6, 5]); }
    // (each man's path so far)
    if (opts.trails) for (let n = 0; n < 22; n++) { if (!now[n]) continue; const tr = r.tracks[n], k = Math.min(tr.length / 2 - 1, Math.floor(tm / 0.1)); g.strokeStyle = n < 11 ? 'rgba(244,233,200,.33)' : 'rgba(255,154,138,.33)'; if (picks.has(n)) g.strokeStyle = '#fff'; g.lineWidth = (picks.has(n) ? 2 : 1.2) * dpr; g.setLineDash([]); g.beginPath(); g.moveTo(X(tr[1]), Y(tr[0])); for (let i = 1; i <= k; i++) g.lineTo(X(tr[i * 2 + 1]), Y(tr[i * 2])); g.lineTo(X(now[n].w), Y(now[n].d)); g.stroke(); }
    if (opts.aims) for (let n = 0; n < 22; n++) { const m = now[n]; if (m && m.aim[0] != null && Math.hypot(m.aim[0] - m.d, m.aim[1] - m.w) > 0.4) line(X(m.w), Y(m.d), X(m.aim[1]), Y(m.aim[0]), n < 11 ? 'rgba(244,233,200,.5)' : 'rgba(255,154,138,.5)', 1, [2, 4]); }
    if (opts.links) for (let n = 0; n < 22; n++) { const m = now[n]; if (m && m.link >= 0 && now[m.link] && n < m.link) line(X(m.w), Y(m.d), X(now[m.link].w), Y(now[m.link].d), 'rgba(255,255,255,.85)', 3); }
    // (where the rolls happened: every one so far faint, the last moment's ringed in its result's colour)
    if (opts.marks) for (const x of S.log) { if (x.t > tm + 1e-6) break; const age = tm - x.t, col = RES_C[x.res] || '#ccc'; g.fillStyle = col; g.globalAlpha = age < 0.35 ? 1 : 0.28; g.beginPath(); g.arc(X(x.at[1]), Y(x.at[0]), (age < 0.35 ? 3.5 : 2) * dpr, 0, 7); g.fill();
      if (age < 0.35) { g.strokeStyle = col; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(X(x.at[1]), Y(x.at[0]), (9 + age * 20) * dpr, 0, 7); g.stroke(); g.font = `${10 * dpr}px system-ui`; g.fillText(`${x.kind} ${x.res}`, X(x.at[1]), Y(x.at[0]) - 12 * dpr); } g.globalAlpha = 1; }
    // (the bodies from overhead: the engine's own size of each man (his shoulders' half-width), turned the way he is going
    // or facing the man he is in contact with; down, laid out his height along the grass)
    const heading = (n, m) => { if (m.link >= 0 && now[m.link]) return [now[m.link].d - m.d, now[m.link].w - m.w]; const a = L.manAt(S, n, Math.max(0, tm - 0.15)); const v = [m.d - a.d, m.w - a.w]; if (Math.hypot(...v) > 0.05) return v; return n < 11 ? [1, 0] : [-1, 0]; };
    if (opts.bodies) for (let n = 0; n < 22; n++) { const m = now[n]; if (!m) continue; const [hd, hw] = heading(n, m), l = Math.hypot(hd, hw) || 1, ud = hd / l, uw = hw / l, sh = r.rings?.[n]?.[0] ?? 0.32, down = m.state === 'd';
      g.save(); g.translate(X(m.w), Y(m.d)); g.rotate(Math.atan2(-ud, uw)); // (x along his heading, y across)
      g.fillStyle = n < 11 ? 'rgba(236,224,190,.9)' : 'rgba(200,70,60,.9)'; g.strokeStyle = '#111'; g.lineWidth = 1 * dpr;
      if (down) { g.beginPath(); g.ellipse(0, 0, 0.95 * sc, sh * 0.8 * sc, 0, 0, 7); g.fill(); g.stroke(); }
      else { g.beginPath(); g.ellipse(0, 0, sh * 0.55 * sc, sh * sc, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = n < 11 ? '#e8d7a8' : '#d7d7d7'; g.beginPath(); g.arc(0.06 * sc, 0, 0.17 * sc, 0, 7); g.fill(); g.stroke(); // (shoulders and helmet)
        g.strokeStyle = n < 11 ? 'rgba(236,224,190,.9)' : 'rgba(200,70,60,.9)'; g.lineWidth = 0.14 * sc; g.beginPath(); g.moveTo(0, -sh * 0.8 * sc); g.lineTo(0.35 * sc, -sh * 0.55 * sc); g.moveTo(0, sh * 0.8 * sc); g.lineTo(0.35 * sc, sh * 0.55 * sc); g.stroke(); } // (arms out in front)
      g.restore(); }
    // (PS-11 the X's and O's solid: the offence a filled circle, the defence a filled square; the man with the ball gold,
    // a man down grey, beaten faded; a picked man ringed white; in contact a thin ring round him)
    const carrier = (() => { let best = -1, bl = 1.3; if (ball[2] <= 1.4 && tm > 0.05) now.forEach((m, n) => { if (m) { const l = Math.hypot(m.d - ball[0], m.w - ball[1]); if (l < bl) { bl = l; best = n; } } }); return best; })();
    const R = (opts.bodies ? 4 : 7) * dpr; // (a fixed size on the screen at any zoom, so the rings round him read)
    for (let n = 0; n < 22; n++) { const m = now[n]; if (!m) continue; const x = X(m.w), y = Y(m.d), col = m.state === 'd' ? '#9a9a9a' : n === carrier ? '#ffd34d' : n < 11 ? OFF_C : DEF_C, on = picks.has(n);
      g.globalAlpha = m.state === 'k' ? 0.55 : 1; g.fillStyle = col; g.strokeStyle = on ? '#fff' : n === hover?.n ? '#ddd' : '#111'; g.lineWidth = (on ? 2.6 : n === hover?.n ? 2 : 1.2) * dpr; g.setLineDash([]); g.beginPath();
      if (n < 11) g.arc(x, y, R, 0, 7); else g.rect(x - R * 0.9, y - R * 0.9, R * 1.8, R * 1.8); g.fill(); g.stroke();
      if (m.state === 'b' || m.state === 'w') { g.strokeStyle = m.state === 'w' ? '#ff6b6b' : '#8fd0ff'; g.lineWidth = 1.2 * dpr; g.beginPath(); g.arc(x, y, R + 3 * dpr, 0, 7); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = on ? '#fff' : col; g.font = `700 ${9 * dpr}px system-ui`; g.fillText(labelOf(n), x, y + R + 10 * dpr); }
    // PS-10, PS-11 the engine's rings, on top, for the men picked only (click to add a man, click him again to drop him),
    // each kind shown or not: his body (the collision radius), his reach at his pace, a tackler's dive (dashed), his look
    // (dotted: a range all round him; the engine has no field of view), how far through his read (the arc, white once
    // read), how far round he can turn in half a second (the spokes); and where his rings meet another man's: bodies
    // touching (red), a reach on a body (amber)
    if (picks.size) { const ring = (x, y, rad, col, w = 1, dash = null, a0 = 0, a1 = 7) => { g.strokeStyle = col; g.lineWidth = w * dpr; g.setLineDash(dash ? dash.map((q) => q * dpr) : []); g.beginPath(); g.arc(x, y, Math.max(0.5, rad * sc), a0, a1); g.stroke(); g.setLineDash([]); };
      for (const n of picks) { const m = now[n], q = L.ringsAt(S, n, tm); if (!m || !q) continue; const x = X(m.w), y = Y(m.d);
        if (aoe.look) { g.fillStyle = 'rgba(160,220,255,.06)'; g.beginPath(); g.arc(x, y, q.look * sc, 0, 7); g.fill(); ring(x, y, q.look, 'rgba(160,220,255,.6)', 1.2, [1, 4]); }
        if (aoe.dive && n >= 11 && q.dive > q.reach + 0.15) ring(x, y, q.dive, 'rgba(255,255,255,.55)', 1.2, [4, 4]);
        if (aoe.reach) ring(x, y, q.reach, '#ffffff', 1.6);
        if (aoe.body) ring(x, y, q.body, '#000', 2.4);
        if (aoe.read) ring(x, y, q.body + 0.15, q.read >= 0.99 ? '#fff' : '#38a8ff', 3, null, -Math.PI / 2, -Math.PI / 2 + q.read * 2 * Math.PI);
        if (aoe.turn) { const [hd, hw] = heading(n, m), a = Math.atan2(-hd, hw); for (const sg of [-1, 1]) line(x, y, x + Math.cos(a + sg * q.turn) * q.reach * 1.6 * sc, y + Math.sin(a + sg * q.turn) * q.reach * 1.6 * sc, 'rgba(255,255,255,.75)', 1.4); }
        if (aoe.touch) for (const o of L.aroundAt(S, n, tm)) { const b = now[o.m]; if (!b) continue; if (o.touch) line(x, y, X(b.w), Y(b.d), '#ff4d4d', 2.5); else if (o.foe && (o.reaches || o.reached)) line(x, y, X(b.w), Y(b.d), '#ffb347', 1.6, [3, 3]); } } }
    // (the ball, its shadow on the grass and itself raised by its height)
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(X(ball[1]), Y(ball[0]), 4 * dpr, 2.5 * dpr, 0, 0, 7); g.fill();
    g.fillStyle = '#8a4b22'; g.strokeStyle = '#fff'; g.lineWidth = 1 * dpr; g.beginPath(); g.ellipse(X(ball[1]), Y(ball[0]) - ball[2] * sc * 0.35, 4.5 * dpr + ball[2] * 0.4 * dpr, 3 * dpr + ball[2] * 0.25 * dpr, -0.5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'left'; g.font = `${11 * dpr}px ui-monospace, monospace`; g.fillText(`t ${tm.toFixed(2)}s · tick ${Math.min(L.ticks(S) - 1, Math.floor(tm / 0.1))}/${L.ticks(S) - 1}`, 8 * dpr, 16 * dpr); g.textAlign = 'center';
  }

  // ---------- the broadcast's renderer, the same snap ----------
  const scr = screen(TV_W, TV_H), img = live.getContext('2d').createImageData(TV_W, TV_H);
  function drawLive(tm) {
    if (!sim || !opts.live) return; const key = `${sim.seed}:${sim.made}:${liveCam}:${tm.toFixed(3)}:${opts.bar}:${[...picks].join('.')}:${Object.values(aoe).map(Number).join('')}`; if (key === liveKey) return; liveKey = key;
    try { if (!liveCh) { const s = L.snapShow(sim, liveCam); liveCh = gridironChannel(s.bc, s.who, s.opts); }
      scr.notes = []; scr.noteN = 0; scr.clean = !opts.bar; const was = [DEBUG.rings, DEBUG.pick]; if (picks.size) { DEBUG.rings = 1; DEBUG.pick = { men: picks, show: aoe }; } /* (PS-11 the same picks' rings drawn by the broadcast on the picture, from the same record) */ try { liveCh.draw(scr, tm); } finally { [DEBUG.rings, DEBUG.pick] = was; } scr.toImage(img); live.getContext('2d').putImageData(img, 0, 0); live._notes = scr.notes.filter((x) => x.kind === 'actor' && (x.side === 0 || x.side === 1) && !x.bench); }
    catch (e) { console.error(e); liveKey = key; }
  }

  // ---------- hover: everything about a man ----------
  const rows = (o) => Object.entries(o).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
  const f2 = (x) => (typeof x === 'number' ? (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)) : x ?? '');
  function manCard(n, tm) {
    const S = sim, p = S.men[n], m = L.manAt(S, n, tm), rr = S.r.rings?.[n] || [], [job, mk] = (m.job || '').split(':'), team = GRID[n < 11 ? S.offTeam : S.defTeam];
    const partner = m.link >= 0 ? `${labelOf(m.link)} ${S.men[m.link]?.name ?? ''}` : '—', rolls = S.log.filter((x) => (x.a.includes(n) || x.b.includes(n)) && x.t <= tm + 1e-6);
    const sk = Object.entries(p.sk || {}).map(([k, v]) => `<tr><th>${k}</th><td>${['pow', 'agi', 'spd', 'tec'].map((q) => f2(v[q])).join(' · ')}</td></tr>`).join('');
    return `<b>${labelOf(n)} · ${p.name} #${p.num}</b> <span class="dim">${p.pos} · ${team?.code ?? ''} ${n < 11 ? t('ps.offence') : t('ps.defence')}</span>
      <table>${rows({ [t('ps.c.state')]: STATE[m.state] || m.state, [t('ps.c.job')]: job || '—', [t('ps.c.matchup')]: mk || '—', [t('ps.c.contact')]: partner, [t('ps.c.at')]: `${f2(m.d)} yd past the line, ${f2(m.w)} across`, [t('ps.c.speed')]: `${f2(L.speedAt(S, n, tm))} yd/s`, [t('ps.c.aim')]: m.aim[0] != null ? `${f2(m.aim[0])}, ${f2(m.aim[1])}` : '—', [t('ps.c.read')]: `${m.read}/9`, [t('ps.c.rolls')]: `${rolls.length} (${rolls.filter((x) => (x.a.includes(n) ? x.res === 'win' || x.res === 'through' : x.res === 'rev')).length} won)` })}</table>
      ${ringsCard(n, tm)}
      <div class="ps-cols"><table><tr><th colspan="2">${t('ps.c.attrs')}</th></tr>${rows(Object.fromEntries(ATTRS.filter((k) => p[k] != null).map((k) => [k, f2(p[k])])))}</table>
      <table><tr><th colspan="2">${t('ps.c.skills')}</th></tr>${sk}<tr><th colspan="2">${t('ps.c.engine')}</th></tr>${rows(Object.fromEntries(rr.map((v, i) => [RING_NAMES[i] || i, f2(v)])))}</table></div>`;
  }
  // PS-10 his rings as a readout: each one's size, how it stands now, and what it meets (distance, which rings overlap)
  function ringsCard(n, tm) {
    const q = L.ringsAt(sim, n, tm), rr = sim.r.rings?.[n] || []; if (!q) return '';
    const yd = (x) => `${f2(x)} yd`, pct = Math.round(q.read * 100), ar = L.aroundAt(sim, n, tm).filter((x) => x.sees || x.seen || x.reached);
    const meets = (x) => [x.touch && t('ps.r.touch'), x.foe && x.reaches && t('ps.r.reaches'), x.foe && x.reached && t('ps.r.reached'), n >= 11 && x.foe && x.dive && !x.reaches && t('ps.r.inDive'), x.sees && t('ps.r.sees'), x.seen && t('ps.r.seen')].filter(Boolean).join(', ');
    return `<table class="ps-rings"><tr><th colspan="2">${t('ps.r.head')}</th></tr>${rows({ [t('ps.r.body')]: `${yd(q.body)} <span class="dim">${t('ps.r.body.how')}</span>`, [t('ps.r.reach')]: `${yd(q.reach)} <span class="dim">${t('ps.r.reach.how', { still: f2(rr[1]), per: f2(rr[5]) })}</span>`,
      [t('ps.r.dive')]: `${yd(q.dive)} <span class="dim">${t('ps.r.dive.how', { lay: f2(rr[7]), air: f2(rr[6]) })}</span>`, [t('ps.r.look')]: `${yd(q.look)} <span class="dim">${t('ps.r.look.how', { still: f2(rr[2]) })}</span>`,
      [t('ps.r.read')]: `${pct}% ${q.read >= 0.99 ? t('ps.r.read.done') : ''} <span class="dim">${t('ps.r.read.how', { react: f2(q.react) })}</span>`, [t('ps.r.turn')]: `${Math.round((q.turn * 180) / Math.PI)}° <span class="dim">${t('ps.r.turn.how')}</span>` })}</table>`
      + (ar.length ? `<table class="ps-rings"><tr><th>${t('ps.r.near')}</th><th>${t('ps.r.dist')}</th><th>${t('ps.r.meets')}</th></tr>${ar.slice(0, 8).map((x) => `<tr><td>${labelOf(x.m)} ${sim.men[x.m]?.name ?? ''}</td><td>${yd(x.dist)}</td><td>${meets(x)}</td></tr>`).join('')}</table>` : '');
  }
  const showCard = (n, ev) => { if (n == null || !sim) { card.style.display = 'none'; return; } card.innerHTML = manCard(n, clock.t); card.style.display = 'block'; const x = Math.min(window.innerWidth - card.offsetWidth - 10, ev.clientX + 16), y = Math.min(window.innerHeight - card.offsetHeight - 10, ev.clientY + 12); card.style.left = `${Math.max(6, x)}px`; card.style.top = `${Math.max(6, y)}px`; };
  const nearXo = (ev) => { if (!sim || !V) return null; const r = xo.getBoundingClientRect(), px = (ev.clientX - r.left) * V.dpr, py = (ev.clientY - r.top) * V.dpr; let best = null, bl = 16 * V.dpr; for (let n = 0; n < 22; n++) { if (sim.absent.has(n)) continue; const m = L.manAt(sim, n, clock.t), l = Math.hypot(X(m.w) - px, Y(m.d) - py); if (l < bl) { bl = l; best = n; } } /* (PS-10 rings on: anywhere inside a man's reach is him) */ if (best == null) for (const n of picks) { if (sim.absent.has(n)) continue; const m = L.manAt(sim, n, clock.t), q = L.ringsAt(sim, n, clock.t), l = Math.hypot(X(m.w) - px, Y(m.d) - py) / V.sc; if (q && l <= q.reach && l < (bl / V.sc)) { bl = l * V.sc; best = n; } } return best; };
  const nearLive = (ev) => { const ns = live._notes; if (!ns?.length) return null; const r = live.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * TV_W, py = ((ev.clientY - r.top) / r.height) * TV_H; let best = null, bl = 9; for (const x of ns) { const cy = x.y - Math.min(x.h || 6, 30) * 0.45, l = Math.hypot(x.x - px, cy - py); if (l < bl) { bl = l; best = x.side === 1 && x.id < 11 ? x.id + 11 : x.id; } } return best != null && best < 22 && !sim.absent.has(best) ? best : null; };
  for (const [el, near] of [[xo, nearXo], [live, nearLive]]) {
    el.addEventListener('pointermove', (ev) => { const n = near(ev); hover = n == null ? null : { n, ev }; showCard(n, ev); });
    el.addEventListener('pointerleave', () => { hover = null; showCard(null); });
    el.addEventListener('click', (ev) => { const n = near(ev); if (n == null) return; picks.has(n) ? picks.delete(n) : picks.add(n); liveKey = ''; drawLog(); }); // (PS-11 a click adds him to the picks, another drops him)
  }

  // ---------- the rolls and the events ----------
  const nm = (list) => list.map((n) => `${labelOf(n)} ${sim.men[n]?.name ?? ''}`).join(' + ');
  function jumpRoll(d) { if (!sim?.log.length) return; const ts = [...new Set(sim.log.map((x) => x.t))]; const tm = clock.t; const to = d > 0 ? ts.find((x) => x > tm + 1e-3) : [...ts].reverse().find((x) => x < tm - 1e-3); if (to != null) { clock.playing = false; clock.seek(to); } }
  function drawLog() {
    tabs.replaceChildren(...['rolls', 'events'].map((k) => btn(t(`ps.tab.${k}`, { n: k === 'rolls' ? sim?.log.length ?? 0 : sim?.r.moves.length ?? 0 }), () => { tab = k; drawLog(); }, null, `small${tab === k ? ' on' : ''}`)), ...(picks.size ? [btn(t('ps.only', { who: [...picks].map((n) => labelOf(n)).join(', ') }), () => { picks.clear(); liveKey = ''; drawLog(); }, () => t('ps.only.tip'), 'small')] : []));
    if (!sim) { log.replaceChildren(h('p', { class: 'sub', text: t('ps.none') })); return; }
    const mine = (x) => !picks.size || (x.a ? [...x.a, ...x.b].some((n) => picks.has(n)) : picks.has(x.by) || picks.has(x.of));
    const seek = (tm) => () => { clock.playing = false; clock.seek(tm); };
    if (tab === 'rolls') log.replaceChildren(h('table', { class: 'ps-rolls' }, h('tr', {}, ...['t', 'kind', 'a', 'brings', 'b', 'brings', 'res', 'by', 'where'].map((k) => h('th', { text: t(`ps.col.${k}`) }))),
      ...sim.log.filter(mine).map((x) => h('tr', { class: `res-${x.res}`, onclick: seek(x.t) }, h('td', { class: 'num', text: x.t.toFixed(1) }), h('td', { text: x.kind }), h('td', { text: nm(x.a) }), h('td', { class: 'dim', text: `${x.ka ?? ''} ${x.m ?? ''}` }), h('td', { text: nm(x.b) }), h('td', { class: 'dim', text: `${x.kb ?? ''} ${x.c ?? ''}` }),
        h('td', { style: { color: RES_C[x.res] || '' }, text: x.res }), h('td', { class: 'num', text: x.by ?? '' }), h('td', { class: 'num dim', text: `${x.at[0].toFixed(1)}, ${x.at[1].toFixed(1)}` })))));
    else log.replaceChildren(h('table', { class: 'ps-rolls' }, h('tr', {}, ...['t', 'kind', 'a', 'b', 'more'].map((k) => h('th', { text: t(`ps.col.${k}`) }))),
      ...sim.r.moves.filter(mine).map((x) => { const { tt, kind, by, of, ...rest } = x; return h('tr', { onclick: seek(tt) }, h('td', { class: 'num', text: tt?.toFixed?.(1) ?? '' }), h('td', { text: kind }), h('td', { text: by >= 0 ? nm([by]) : '' }), h('td', { text: of >= 0 ? nm([of]) : '' }), h('td', { class: 'dim mono', text: JSON.stringify(rest) })); })));
  }
  function drawSummary() {
    if (!sim) { summary.replaceChildren(h('p', { class: 'sub', text: t('ps.about') })); page.info.textContent = ''; return; }
    const r = sim.r, out = r.res;
    page.info.textContent = t('ps.info', { off: sim.o.name, def: sim.d.name, seed: sim.seed });
    summary.replaceChildren(h('div', { class: 'row wrap' }, h('b', { class: 'gold-t', text: `${out} · ${r.d >= 0 ? '+' : ''}${r.d.toFixed(1)} ${t('ps.yds')}` }), h('span', { class: 'dim', text: t('ps.sum', { tt: r.tt.toFixed(1), rolls: sim.log.length, off: GRID[sim.offTeam].code, def: GRID[sim.defTeam].code }) }), sim.absent.size ? h('span', { class: 'warn-t', text: t('ps.gone', { n: sim.absent.size }) }) : null,
      r.thr ? h('span', { class: 'dim', text: t('ps.thr', { to: labelOf(r.thr.tgt >= 0 ? r.thr.tgt : 0), res: r.thr.res, air: r.thr.air }) }) : null));
  }
  function drawAll() { drawSummary(); drawLog(); fitXo(); liveBox.style.display = opts.live ? '' : 'none'; }
  clock.tick((tm) => { if (BASE) { view(tm); drawXo(tm); } drawLive(tm); if (hover) showCard(hover.n, hover.ev); });
  window.addEventListener('resize', () => { if (page.root.isConnected) fitXo(); });
  if (sim) { clock.end = sim.e.rt + 2; } drawAll();
  requestAnimationFrame(() => { fitXo(); if (autorun) run(); });
}
