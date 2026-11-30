// The TV lab (tv.html): one Prize Packing match on a Sports Book TV with a clock you control — play, pause, speed,
// scrub, jump to any beat — and a small wall of sets (off, a test card, live) to see the glow. For checking each
// requirement in docs/SPORTS-TV.md by eye. A developer page: not part of the game.
import { h } from './core.js';
import { tv } from './tv.js';
import { packingChannel, testCard } from './channels/packing.js';
import { script, broadcast, frame, PARTS } from '../sport/packing.js';
import { RACER_WORDS } from '../data.js';

const q = new URLSearchParams(location.search), gl = q.get('gl') !== '0';
let seed = Number(q.get('seed') || 7), fav = Number(q.get('p') || 0.6);
let sec = 0, speed = 1, playing = true, bc, names, last = performance.now();
const lab = document.getElementById('lab');
const main = tv({ gl, label: 'Prize Packing' }), wall = [tv({ gl, label: 'Gridiron' }), tv({ gl, label: 'Fastcar 500' }), tv({ gl, label: 'Prize Packing' })];
const slider = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 0, oninput: (e) => { sec = Number(e.target.value); } });
const readout = h('div', { class: 'readout' }), beats = h('div', { class: 'beats' });
const btnEl = (text, on) => h('button', { class: 'btn small', onclick: on, text });
const num = (label, value, on, attrs = {}) => h('label', {}, label, h('input', { type: 'number', value, style: { width: '80px' }, onchange: (e) => on(Number(e.target.value)), ...attrs }));

function load() {
  names = [RACER_WORDS[seed % RACER_WORDS.length], RACER_WORDS[(seed * 7 + 3) % RACER_WORDS.length]]; if (names[0] === names[1]) names[1] = RACER_WORDS[(seed + 1) % RACER_WORDS.length];
  bc = broadcast(script(seed, [{ p: fav }, { p: 1 - fav }])); sec = 0; slider.max = bc.total;
  main.tune(packingChannel(bc, names), () => sec, () => {}); wall[2].tune(packingChannel(bc, names), () => sec);
  wall[1].tune(testCard('Fastcar 500'), () => sec);
  beats.replaceChildren(...bc.beats.map((b, i) => h('div', { 'data-i': i, onclick: () => { sec = b.t + 0.01; }, text: `${b.t.toFixed(1).padStart(6)}s ${b.kind.padEnd(8)} ${String(b.pose).padEnd(14)} ref:${b.ref}${b.ex ? `  ${b.ex.res} ${PARTS[b.ex.move]}${b.ex.hold ? ` (${b.ex.hold})` : ''}` : ''}` })));
}
const play = btnEl('Pause', () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; });
lab.append(h('div', { class: 'lab' },
  h('div', {}, main.el,
    h('div', { class: 'ctl' }, play, ...[0.25, 1, 2, 4, 8, 16].map((s) => btnEl(`${s}×`, () => { speed = s; })),
      btnEl('Power', () => main.power(!main.on)), btnEl(gl ? 'CRT off' : 'CRT on', () => { q.set('gl', gl ? '0' : '1'); location.search = q; })),
    h('div', { class: 'ctl' }, slider),
    h('div', { class: 'ctl' }, num('Seed', seed, (v) => { seed = v; load(); }), num('Favourite odds', fav, (v) => { fav = v; load(); }, { step: 0.05, min: 0.05, max: 0.95 }), btnEl('Next match', () => { seed++; load(); })),
    readout,
    h('div', { class: 'book-wall' }, wall.map((s) => s.el))),
  beats));
load(); main.power(true); wall[1].power(true); wall[2].power(true);
// the lab's clock: runs at the chosen speed while playing, and the readout follows it
(function tick(now) {
  if (playing) sec = Math.min(bc.total, sec + ((now - last) / 1000) * speed); last = now;
  slider.value = sec; const f = frame(bc, sec), b = f.b;
  readout.textContent = `${sec.toFixed(1)} / ${bc.total.toFixed(1)}s   beat ${f.i} ${b.kind} (${(f.k * 100).toFixed(0)}%)   pose ${b.pose}   ref ${b.ref}   hype ${b.hype.toFixed(2)}\nround ${b.r + 1}  clock ${f.clock.toFixed(1)}  score ${b.score.join('–')}   ends: ${bc.match.end} to ${names[bc.match.winner]}`;
  for (const el of beats.querySelectorAll('.at')) el.classList.remove('at');
  const at = beats.children[f.i]; if (at) { at.classList.add('at'); if (playing) at.scrollIntoView({ block: 'nearest' }); }
  requestAnimationFrame(tick);
})(performance.now());
