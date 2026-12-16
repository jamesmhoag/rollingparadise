// What Build's two sims share (docs/PLAYSIM.md): the page they open on over Build, a clock to play them by (play,
// pause, speed, a step at a time), and the file a sim is kept in to be shared.
import { h, btn } from './core.js';
import { t } from '../text.js';

// a page over the whole window: its title bar (title, what is on it, its own buttons, Close) and its body. → { root, body, info, close }
export function labPage(title, tools = [], onClose = null) {
  const info = h('span', { class: 'lab-info' }), body = h('div', { class: 'lab-body' });
  const close = () => { root.remove(); document.removeEventListener('keydown', esc, true); onClose?.(); };
  const esc = (e) => { if (e.key === 'Escape' && !e.target.closest('input, select, textarea')) { e.stopImmediatePropagation(); close(); } };
  const root = h('div', { class: 'lab-page' }, h('div', { class: 'lab-bar' }, h('h2', { text: title }), info, h('span', { class: 'lab-gap' }), ...tools, btn(t('lab.close'), close, () => t('lab.close.tip'), 'small')), body);
  document.addEventListener('keydown', esc, true); document.body.append(root);
  return { root, body, info, close };
}
// a clock for a sim: t from 0 to end, played at a speed, paused, stepped; tick(fn) calls fn(t) every frame while the
// page is up (fn decides what to draw). o: { end, step (seconds a step), onEnd }
export function labClock(root, o = {}) {
  const c = { t: 0, end: o.end ?? 1, speed: 1, playing: false, loop: false, step: o.step ?? 0.1, listeners: [] };
  let last = performance.now();
  c.seek = (x) => { c.t = Math.max(0, Math.min(c.end, x)); };
  c.stepBy = (n) => { c.playing = false; c.seek(Math.round((c.t + n * c.step) / c.step) * c.step); };
  c.toggle = () => { if (!c.playing && c.t >= c.end - 1e-6) c.t = 0; c.playing = !c.playing; };
  c.tick = (fn) => c.listeners.push(fn);
  const frame = (now) => {
    if (!root.isConnected) return; const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (c.playing) { c.t += dt * c.speed; if (c.t >= c.end) { if (c.loop) c.t = 0; else { c.t = c.end; c.playing = false; o.onEnd?.(); } } }
    for (const fn of c.listeners) fn(c.t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return c;
}
// the clock's buttons: to the start, a step back, play/pause, a step on, to the end, the speeds, a slider. → { el, update }
export function transport(c, speeds = [0.1, 0.25, 0.5, 1, 2]) {
  const pp = btn('▶', () => { c.toggle(); upd(); }, () => t('lab.play.tip'), 'small lab-pp');
  const slider = h('input', { type: 'range', class: 'lab-scrub', min: 0, max: c.end, step: 0.01, value: 0, oninput: (e) => { c.playing = false; c.seek(+e.target.value); } });
  const sp = h('select', { class: 'lab-speed', onchange: (e) => { c.speed = +e.target.value; } }, ...speeds.map((s) => h('option', { value: s, text: `${s}×`, ...(s === c.speed ? { selected: 'selected' } : {}) })));
  const time = h('span', { class: 'lab-time mono' });
  const el = h('div', { class: 'lab-transport' }, btn('⏮', () => { c.playing = false; c.seek(0); }, () => t('lab.start.tip'), 'small'), btn('◀', () => c.stepBy(-1), () => t('lab.back.tip'), 'small'), pp,
    btn('▶︎|', () => c.stepBy(1), () => t('lab.fwd.tip'), 'small'), btn('⏭', () => { c.playing = false; c.seek(c.end); }, () => t('lab.end.tip'), 'small'), sp, slider, time);
  const upd = () => { pp.textContent = c.playing ? '❚❚' : '▶'; slider.max = c.end; if (document.activeElement !== slider) slider.value = c.t; time.textContent = `${c.t.toFixed(2)}s / ${c.end.toFixed(1)}s`; };
  c.tick(upd);
  return { el, update: upd, slider };
}
// keep a sim as a file to share (JSON), downloaded
export function download(name, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
