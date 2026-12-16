// Build mode → Animations (docs/ANIMATION.md, AN-9): every animation in the game (ui/animlib.js), played on one body or
// several at the speed the game plays it, stopped, stepped a frame at a time, its frame numbers and drawings read off;
// and any one run into another it can blend with, by the game's own blending, to judge the transition.
// The list goes in the build screen's middle column (animList), the viewer in its editor (animViewer).
import { h, btn } from './core.js';
import { screen } from './pix.js';
import { library, entryById, frameOf, transition, canBlend, blendInfo, BLENDS, FPS, SCR_W, SCR_H, BUILD_KEYS, ANIMALS, castJoints, GROUND_Y, CAMERAS, camerasFor } from './animlib.js';
import { judge, SPEED, TURN } from './animqa.js';
import { HEAD, HIP, HB, HF, FB, FF } from './pix.js';

// what the viewer is doing, kept across the build screen's redraws
const V = { cam: 'close', sport: null, id: null, t: 0, playing: true, speed: 1, loop: true, builds: [], animal: 'fox', yaw: 0, zoom: 1, follow: true, ground: true, film: true, onion: false, arcs: false,
  tr: null, to: null, nA: 2, nB: 2, blend: null, windup: '', settle: 0, back: true };
const SPEEDS = [[1, 'Game speed (1×)'], [0.5, '½×'], [0.25, '¼×'], [0.125, '⅛×'], [2, '2×']];
const VIEWS = [[0, 'Side on'], [0.75, 'Three-quarter'], [Math.PI / 2, 'Front'], [-Math.PI / 2, 'Back']];
const ZOOMS = [1, 1.5, 2, 3];
const sel = (value, opts, on, attrs = {}) => h('select', { onchange: (e) => on(e.target.value), ...attrs }, ...opts.map(([v, label]) => h('option', { value: String(v), text: label, selected: String(v) === String(value) })));
const check = (label, on, set) => h('label', { class: 'av-check' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => set(e.target.checked) }), ` ${label}`);
const pad = (n, w) => String(n).padStart(w, ' ');

// ---------- the list ----------
export function animList(current, pick, filter = '') {
  const L = library(), sports = L.sports; if (!V.sport) V.sport = sports[0];
  const f = filter.trim().toLowerCase(), shown = L.entries.filter((e) => (f ? `${e.sport} ${e.group} ${e.name} ${e.id}`.toLowerCase().includes(f) : e.sport === V.sport));
  const groups = []; for (const e of shown) { const g = f ? `${e.sport}: ${e.group}` : e.group; let G = groups.find((x) => x[0] === g); if (!G) groups.push(G = [g, []]); G[1].push(e); }
  return [h('div', { class: 'av-sports' }, sel(V.sport, sports.map((s) => [s, `${s} (${L.entries.filter((e) => e.sport === s).length})`]), (s) => { V.sport = s; pick(null); }, { disabled: f ? 'disabled' : null })),
    h('p', { class: 'sub', text: `${L.entries.length} animations in all${f ? `, ${shown.length} found` : ''}.` }),
    ...groups.flatMap(([g, list]) => [h('span', { class: 'cap', text: g }), ...list.map((e) => h('button', { class: `b-item ${current === e.id ? 'on' : ''}`, onclick: () => pick(e.id) }, h('b', { text: e.name }),
      h('small', { text: `${e.kind === 'still' ? 'still' : `${e.frames} frames · ${e.secs.toFixed(2)} s`}${e.figures > 1 || e.family === 'pair' && !e.at(0)[0].P.single ? ' · two bodies' : ''}${e.onAir ? '' : ' · not on air'}` })))])];
}
export const firstAnim = () => library().entries.find((e) => e.sport === (V.sport || library().sports[0]))?.id;

// ---------- the viewer ----------
export function animViewer(id, redraw) {
  const e = entryById(id); if (!e) return h('p', { class: 'sub', text: 'Pick an animation from the list.' });
  if (V.id !== id) { V.id = id; V.t = 0; V.tr = null; V.to = null; V.blend = null; V.playing = e.kind !== 'still'; }
  const SW = e.family === 'fig' && V.builds.length > 1 && !CAMERAS[V.cam]?.mini ? SCR_W * 2 : SCR_W; // (every body side by side: a picture twice as wide)
  const cvs = h('canvas', { class: 'av-screen', width: SW, height: SCR_H }), ctx = cvs.getContext('2d'), img = ctx.createImageData(SW, SCR_H), scr = screen(SW, SCR_H);
  const readout = h('div', { class: 'av-readout mono' }), idLine = h('div', { class: 'av-id mono' }), film = h('div', { class: 'av-film' });
  const slider = h('input', { type: 'range', class: 'av-scrub', min: 0, step: 1, oninput: (ev) => { V.playing = false; V.t = Number(ev.target.value) / FPS; paint(); } });
  const cams = camerasFor(e), cam = cams.includes(V.cam) ? V.cam : cams[0];
  const view = () => ({ builds: e.family === 'fig' ? V.builds : [], animal: V.animal, yaw: V.yaw, zoom: V.zoom, follow: V.follow, ground: V.ground, cam });
  // the thing playing: the animation, or a transition out of it
  const T = () => (V.tr ? V.tr : { total: e.kind === 'still' ? 1 / FPS : e.secs, frames: e.frames, at: e.at, idAt: e.idAt, segs: null });
  const drawAt = (t, s) => { const tr = V.tr; return tr ? frameOf({ ...e, at: tr.at }, t, view(), s) : frameOf(e, t, view(), s); };
  const frameNo = () => Math.min(T().frames - 1, Math.floor(V.t * FPS + 1e-6));
  function paint() {
    const tr = T(), n = Math.max(1, tr.frames), i = frameNo(), t = i / FPS;
    drawAt(t, scr); scr.toImage(img); ctx.putImageData(img, 0, 0);
    if (V.onion && n > 1) onion(i, n);
    if (V.arcs) arcs(i, n);
    const q = QA(); if (q) { flagLine.textContent = q.flagged.has(i) ? `⚑ frame ${i + 1}: ${flagsAt(q, i)}` : ''; }
    slider.max = n - 1; slider.value = i;
    const pass = e.kind === 'still' || V.tr ? null : Math.floor(V.t / e.secs) + 1;
    readout.textContent = `frame ${pad(i + 1, 3)} / ${n}   ${t.toFixed(3)} s${pass ? `   pass ${pass}` : ''}${e.rate ? `   drawing ${Math.floor(t * e.rate) % Math.max(1, Math.round(e.secs * e.rate)) + 1} of ${Math.round(e.secs * e.rate)}` : ''}`;
    idLine.textContent = `id: ${tr.idAt(t)}`;
    if (V.film) filmstrip(i, n);
  }
  // ONION SKIN (spacing): the frames either side drawn faint over this one
  function onion(i, n) { const g = document.createElement('canvas'); g.width = SW; g.height = SCR_H; const gx = g.getContext('2d'), im = gx.createImageData(SW, SCR_H);
    ctx.save(); for (const [k, a] of [[i - 2, 0.15], [i - 1, 0.3], [i + 1, 0.3], [i + 2, 0.15]]) { if (k < 0 || k >= n) continue; drawAt(k / FPS, screen(SW, SCR_H)).toImage(im); gx.putImageData(im, 0, 0); ctx.globalAlpha = a; ctx.drawImage(g, 0, 0); } ctx.restore(); }
  // ARCS: the head, the hands and the feet traced through the whole pass, the frame shown marked on each path
  function arcs(i, n) {
    if (e.family !== 'fig' || V.builds.length > 1 || cam !== 'close') return; const tr = T(), z = 3.1 * V.zoom, at0 = tr.at(i / FPS), hip0 = at0[0].pose[HIP][0] * at0[0].dir + at0[0].dx, cx = SW / 2 - (V.follow !== false ? hip0 * z : 0);
    const paths = [[HEAD, '#f6d36b'], [HB, '#7df3ff'], [HF, '#ff7ad9'], [FB, '#a6ff7d'], [FF, '#ffa65c']].map(([j, c]) => [j, c, []]);
    for (let k = 0; k < n; k++) { const J = castJoints(e, tr.at(k / FPS), k / FPS)[0]; for (const pth of paths) pth[2].push([cx + J[pth[0]][0] * z, GROUND_Y + J[pth[0]][1] * z]); }
    ctx.save(); ctx.lineWidth = 0.6; for (const [, c, pts] of paths) { ctx.strokeStyle = c; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.fillStyle = c; for (const [x, y] of pts) ctx.fillRect(x - 0.3, y - 0.3, 0.6, 0.6); const [x, y] = pts[i]; ctx.fillRect(x - 1, y - 1, 2, 2); } ctx.restore();
  }
  // THE PRINCIPLES: the frames judged (animqa.js), worked out once for what is playing
  let qa = null, qaKey = '';
  const QA = () => { const key = `${e.id}|${V.tr ? `${V.to}|${V.tr.total}|${V.tr.blend}` : ''}`; if (key !== qaKey) { qaKey = key; qa = null; setTimeout(() => { if (qaKey !== key) return; const tr = V.tr; try { qa = tr ? judge(e, { at: tr.at, frames: tr.frames, loop: false, keys: tr.segs.slice(1).flatMap((g) => [Math.round(g.t * FPS), Math.round((g.t + tr.blend) * FPS)]) }) : judge(e); } catch (err) { qa = { error: err.message }; } principles(); paint(); }, 30); } return qa && !qa.error ? qa : null; };
  const flagsAt = (q, i) => [...q.dups.filter((f) => f === i).map(() => 'held (the same as the frame before)'), ...q.fast.filter((x) => x.frame === i).map((x) => `${x.what} ${x.value} m/s (a body: ${x.limit})`), ...q.turns.filter((x) => x.frame === i).map((x) => `${x.what} folds ${x.value}°/s (a body: ${TURN})`), ...q.jitter.filter((x) => x.frame === i).map((x) => `${x.what} jitters`), ...q.corners.filter((x) => x.frame === i).map((x) => `${x.what} turns a corner`), ...(q.keyJumps || []).filter((x) => x.k === i).map(() => 'starts or stops dead')].join('; ');
  const flagLine = h('div', { class: 'av-flag mono' }), prinEl = h('div', { class: 'av-prin' });
  function principles() {
    if (!qa) { prinEl.replaceChildren(h('p', { class: 'sub', text: 'Judging every frame…' })); return; }
    if (qa.error) { prinEl.replaceChildren(h('p', { class: 'sub', text: `Could not judge it: ${qa.error}` })); return; }
    const icon = { pass: '✓', seen: '✓', fail: '✗', none: '–', eye: '◉' }, nflag = qa.flagged.size;
    prinEl.replaceChildren(h('span', { class: 'cap', text: 'The twelve principles' }),
      h('p', { class: 'mono av-uniq', text: qa.unique == null ? 'Judged by eye.' : `${qa.unique} of ${qa.frames} frames their own${qa.dups.length ? ` · ${qa.dups.length} held` : ''} · ${nflag} frame${nflag === 1 ? '' : 's'} flagged` }),
      ...qa.principles.map((p) => h('div', { class: `av-p ${p.status}` }, h('b', { text: `${icon[p.status]} ${p.n}. ${p.name}` }), h('span', { text: ` ${p.msg}` }))),
      nflag ? h('div', { class: 'row' }, btn('Next flagged frame ▶', () => { const n = T().frames, i = frameNo(); for (let k = 1; k <= n; k++) { const f = (i + k) % n; if (qa.flagged.has(f)) { V.playing = false; play.textContent = '▶'; V.t = f / FPS; paint(); return; } } }, null, 'small')) : null,
      h('p', { class: 'sub', text: `Limits: ${Object.entries(SPEED).map(([k, v]) => `${k} ${v}`).join(', ')} m/s (the hips against the ground, the rest against the hips); a knee or elbow ${TURN}°/s. ◉ by eye; – not in this one.` }));
  }
  principles();
  // a strip of the frames round the one shown, each a place to jump to (a flagged frame outlined)
  function filmstrip(i, n) {
    const N = Math.min(n, 12), from = Math.max(0, Math.min(n - N, i - 5)), kids = [];
    const q = QA(); for (let k = from; k < from + N; k++) { const c = h('canvas', { class: `av-thumb ${k === i ? 'on' : ''} ${q?.flagged.has(k) ? 'flag' : ''}`, title: q?.flagged.has(k) ? flagsAt(q, k) : null, width: SW, height: SCR_H, onclick: () => { V.playing = false; V.t = k / FPS; paint(); } }), s = drawAt(k / FPS, screen(SW, SCR_H)), im = c.getContext('2d').createImageData(SW, SCR_H); s.toImage(im); c.getContext('2d').putImageData(im, 0, 0);
      kids.push(h('div', { class: 'av-cell' }, c, h('small', { class: 'mono', text: `${k + 1} · ${String(T().idAt(k / FPS)).slice(0, 18)}` }))); }
    film.replaceChildren(...kids);
  }
  // the clock: the game's own 24 frames a second, times the speed asked for
  let last = performance.now(), live = true;
  const tick = (now) => {
    if (!cvs.isConnected) { if (!live) return; live = false; return; } // (the viewer was closed or redrawn)
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (V.playing) { const tot = T().total, before = frameNo(); V.t += dt * V.speed; if (V.t >= tot) { if (V.loop) V.t %= tot; else { V.t = tot - 1 / FPS; V.playing = false; play.textContent = '▶'; } } if (frameNo() !== before) paint(); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(() => { last = performance.now(); paint(); requestAnimationFrame(tick); });
  const step = (d) => { V.playing = false; play.textContent = '▶'; const n = T().frames; V.t = (((frameNo() + d) % n) + n) % n / FPS; paint(); };
  const play = btn(V.playing ? '❚❚' : '▶', () => { V.playing = !V.playing; play.textContent = V.playing ? '❚❚' : '▶'; last = performance.now(); }, null, 'small go');
  const transport = h('div', { class: 'row av-transport' },
    btn('⏮', () => { V.playing = false; play.textContent = '▶'; V.t = 0; paint(); }, null, 'small'), btn('◀ frame', () => step(-1), null, 'small'), play, btn('frame ▶', () => step(1), null, 'small'), btn('⏭', () => { V.playing = false; play.textContent = '▶'; V.t = (T().frames - 1) / FPS; paint(); }, null, 'small'),
    sel(V.speed, SPEEDS, (v) => { V.speed = Number(v); }), check('Loop', V.loop, (v) => { V.loop = v; }), check('Filmstrip', V.film, (v) => { V.film = v; if (!v) film.replaceChildren(); paint(); }),
    check('Onion skin', V.onion, (v) => { V.onion = v; paint(); }), e.family === 'fig' ? check('Arcs', V.arcs, (v) => { V.arcs = v; paint(); }) : null);
  // its speed in the game (its base state)
  const game = h('div', { class: 'av-game' },
    h('span', { class: 'cap', text: 'In the game' }),
    h('p', { class: 'mono', text: e.kind === 'still' ? `A key pose: one frame. The moves blend between key poses at ${FPS} frames a second.` : `${FPS} frames a second, the one rate every animation plays at (the TV's picture), every frame posed afresh. One pass: ${e.secs.toFixed(3)} s = ${e.frames} frames. ${e.kind === 'loop' ? 'Loops while it lasts on air.' : 'Played once, timed by the play.'}` }),
    h('p', { class: 'sub', text: e.note || '' }), h('p', { class: 'sub mono', text: e.src || '' }), e.onAir ? null : h('p', { class: 'sub', text: 'Not on air now: kept in the code, drawn by nothing the broadcasts show.' }),
    btn('Back to the base state', () => { V.speed = 1; V.t = 0; V.tr = null; V.playing = e.kind !== 'still'; redraw(); }, null, 'small'));
  // what to show it on
  const bodyOpts = e.family === 'fig' ? [['own', 'Its own body'], ...BUILD_KEYS.map((b) => [b, b]), ['all', 'Every body, side by side']] : null;
  const bodyVal = !V.builds.length ? 'own' : V.builds.length > 1 ? 'all' : V.builds[0];
  const render = h('div', { class: 'row av-render' }, h('span', { class: 'cap', text: 'Show it on' }),
    cams.length > 1 ? sel(cam, cams.map((c) => [c, CAMERAS[c].name]), (v) => { V.cam = v; V.zoom = 1; redraw(); }) : null,
    bodyOpts ? sel(bodyVal, bodyOpts, (v) => { V.builds = v === 'own' ? [] : v === 'all' ? BUILD_KEYS.slice() : [v]; redraw(); }) : null,
    e.family !== 'steed' ? sel(V.animal, ANIMALS.map((a) => [a, a]), (v) => { V.animal = v; paint(); }) : null,
    sel(V.yaw, VIEWS, (v) => { V.yaw = Number(v); paint(); }), sel(V.zoom, ZOOMS.map((z) => [z, `${z}× the game's size`]), (v) => { V.zoom = Number(v); paint(); }),
    check('Follow the body', V.follow, (v) => { V.follow = v; paint(); }), check('Ground marks', V.ground, (v) => { V.ground = v; paint(); }));
  return h('div', { class: 'av' },
    h('h2', { text: e.name }), h('p', { class: 'sub', text: `${e.sport} · ${e.group} · ${e.kind === 'still' ? 'key pose' : e.kind === 'move' ? 'move (played once)' : 'loop'}${e.figures > 1 || (e.family === 'pair' && !e.at(0)[0].P.single) ? ' · two bodies drawn as one' : ''}` }),
    h('div', { class: 'av-stage' }, h('div', { class: 'av-left' }, cvs, prinEl), h('div', { class: 'av-side' }, readout, idLine, flagLine, slider, transport, render, game)),
    film, transitions(e, () => { V.t = 0; V.playing = true; play.textContent = '❚❚'; paint(); }, redraw));
}

// ---------- transitions: this animation into another ----------
function transitions(e, restart, redraw) {
  const L = library(), targets = L.entries.filter((b) => canBlend(e, b)), how = BLENDS[e.family];
  if (!targets.length) return h('div', { class: 'av-tr' }, h('span', { class: 'cap', text: 'Transitions' }), h('p', { class: 'sub', text: 'Nothing this blends into.' }));
  if (!V.to || !targets.some((b) => b.id === V.to)) V.to = (targets.find((b) => b.sport === e.sport && b.kind !== 'still') || targets[0]).id;
  const to = entryById(V.to), bi = blendInfo(e, to), auto = bi.secs;
  const groups = []; for (const b of targets) { const g = `${b.sport}: ${b.group}`; let G = groups.find((x) => x[0] === g); if (!G) groups.push(G = [g, []]); G[1].push(b); }
  const pickTo = h('select', { onchange: (ev) => { V.to = ev.target.value; V.blend = null; V.tr = null; redraw(); } }, ...groups.map(([g, list]) => h('optgroup', { label: g }, ...list.map((b) => h('option', { value: b.id, text: b.name, selected: b.id === V.to })))));
  const num = (label, val, set, attrs) => h('label', { class: 'av-num' }, `${label} `, h('input', { type: 'number', value: val, style: { width: '64px' }, onchange: (ev) => set(Number(ev.target.value)), ...attrs }));
  const go = () => { V.tr = transition(e, to, { nA: V.nA, nB: V.nB, blend: V.blend ?? auto, windup: V.windup || null, settle: V.settle, back: V.back }); restart(); info(); };
  const infoEl = h('div', { class: 'mono av-segs' });
  const info = () => { const tr = V.tr; infoEl.replaceChildren(...(tr ? tr.segs.map((s) => h('div', { text: `frame ${pad(Math.floor(s.t * FPS) + 1, 4)}  ${s.t.toFixed(2)} s  ${s.label}` })).concat(h('div', { text: `${tr.frames} frames in all; the blend is ${Math.round(tr.blend * FPS)} frames` })) : [])); };
  info();
  return h('div', { class: 'av-tr' }, h('span', { class: 'cap', text: 'Transitions' }),
    h('p', { class: 'sub', text: `Plays this ${V.nA} times, then runs into the one picked, plays that, ${V.back ? 'and back again' : 'and stops'}. ${how.how}` }),
    h('div', { class: 'row' }, h('span', {}, 'Into '), pickTo),
    h('div', { class: 'row' }, num('Passes before', V.nA, (v) => { V.nA = Math.max(1, v); }, { min: 1, max: 8 }), num('Passes after', V.nB, (v) => { V.nB = Math.max(1, v); }, { min: 1, max: 8 }),
      bi.fixed ? h('span', { class: 'sub', text: `Blend ${bi.game} s (the game's own; a body needs ${bi.need} s)` }) : num(`Blend s (game ${bi.game}, a body needs ${bi.need})`, V.blend ?? auto, (v) => { V.blend = Math.max(bi.need, v); }, { min: bi.need, max: 3, step: 0.02 }),
      e.family === 'fig' ? sel(V.windup, [['', 'No wind-up'], ...how.windups.map((w) => [w, `Wind-up: ${w}`])], (v) => { V.windup = v; }) : null,
      e.family === 'fig' ? num('Settle', V.settle, (v) => { V.settle = Math.max(0, Math.min(0.3, v)); }, { min: 0, max: 0.3, step: 0.05 }) : null,
      check('And back', V.back, (v) => { V.back = v; })),
    h('div', { class: 'row' }, btn(V.tr ? 'Play the transition again' : 'Play the transition', () => { go(); }, null, 'small go'), V.tr ? btn('Just this animation', () => { V.tr = null; redraw(); }, null, 'small') : null), infoEl);
}
