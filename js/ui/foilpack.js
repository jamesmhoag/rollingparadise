// Opening a foil pack. The pack comes up before you, a body of foil (ui/gear3d.js packStage) in its set's look
// (content/finishes.js packLook, set in Build mode's Gear maker). Take hold of it anywhere: a seam tears down from the
// top to your hand, and the narrower side folds back off the pack, the top trick there inside. Drag down and the tear
// follows, wider open, until it rips open (both faces, front and back). Opened, the rest of the pack crumples up and
// drops away off the bottom of the screen, and the tricks come forward, fanned. Point at one and it comes forward. The rare one is
// always at the back, as it is packed. Without WebGL the tricks come straight out.
import { h, btn } from './core.js';
import { packStage } from './gear3d.js';
import { trickCard } from './trickcard.js';
import { packLook } from '../content/finishes.js';
import { sfx } from './sfx.js';
import * as D from '../data.js';
import { t as tx } from '../text.js';

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim = (ms, step) => new Promise((res) => { const t0 = performance.now(); const f = (now) => { const k = Math.min(1, (now - t0) / ms); step(k); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });

// got: the tricks pulled (the rare one last, as rollPack makes them). o: another kind of pack (the Book's Athlete
// Packs): { pack: its { name, look }, card: (x) → the element for what is in it }. → a promise, settled when the hand
// is put away.
export function openPack(q, got, cls, o = {}) { // (o.done, o.fanned: its own words; o.spread: how far apart the cards fan)
  const P = o.pack || D.PACKS[q] || {}, look = packLook(q, P), cardOf = o.card || ((x) => trickCard(x, cls));
  return new Promise((done) => {
    const hint = h('p', { class: 'pack-hint', text: tx('pack.hint') }), stage = h('div', { class: 'pack-stage' }), fan = h('div', { class: 'pack-fan' });
    const finish = btn(o.done || tx('pack.done'), () => { root.classList.add('leaving'); setTimeout(() => { root.remove(); done(); }, still() ? 0 : 260); }, null, 'big go off');
    const skip = btn(tx('pack.tear-button'), () => tearAll(), null, 'small');
    const root = h('div', { class: 'pack-open' }, h('h2', { class: 'pack-title', text: tx('pack.title', { name: P.name || '' }) }), stage, hint, h('div', { class: 'row pack-buttons' }, skip, finish), fan);
    document.body.append(root);
    let S = null, opened = false, ripping = false, inside = null;
    // the hand fanned: the first in front, each after it a little behind, the rare one at the very back
    const reveal = async () => {
      if (opened) return; opened = true; hint.textContent = o.fanned || tx('pack.fanned'); skip.remove(); root.classList.add('fanned'); inside?.classList.add('out');
      const n = got.length;
      got.forEach((tr, i) => {
        const card = cardOf(tr), c = i - (n - 1) / 2, wrap = h('div', { class: `fan-card ${i === n - 1 ? 'rare' : ''}` }, card);
        wrap.style.setProperty('--x', `${c * (o.spread || 92)}px`); wrap.style.setProperty('--y', `${Math.abs(c) * Math.abs(c) * 9}px`); wrap.style.setProperty('--r', `${c * 7}deg`);
        wrap.style.zIndex = String(n - i); wrap.style.transitionDelay = `${(n - 1 - i) * 90}ms`;
        fan.append(wrap);
      });
      requestAnimationFrame(() => requestAnimationFrame(() => fan.classList.add('out')));
      sfx('card'); finish.classList.remove('off');
    };
    // ripped the rest of the way open, the top trick showing in it a moment, then the hand of them out
    async function ripOpen() {
      if (ripping || opened) return; ripping = true; sfx('tear');
      if (!still()) await anim(480, (k) => S.rip(1 - (1 - k) ** 2)); else S.rip(1);
      if (!still()) await anim(420, () => {});
      // done with: the trick lifted out in front, the rest of the pack crumpling up as it drops off the bottom of the screen
      // (held where it is on the screen as the hand fans out round it, then gone)
      const r = stage.getBoundingClientRect(); Object.assign(stage.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, margin: '0', zIndex: '5', pointerEvents: 'none' }); stage.classList.add('dropping');
      if (!still()) { const cv = S.canvas, drop = innerHeight - r.top; setTimeout(reveal, 380); await anim(820, (k) => { S.away(Math.min(1, k * 1.6));
        cv.style.transform = `translateY(${drop * k * k}px) rotate(${k * k * 24}deg)`; }); } reveal(); stage.remove();
    }
    // ("just tear it": a tear down from the top right, as a hand would, then ripped open)
    async function tearAll() {
      if (opened) return; if (!S) return reveal();
      if (S.torn() < 0.7) { const from = S.torn(); if (!still()) await anim(520, (k) => { S.tearAt(0.68, 0.16 + (from + (0.72 - from) * k) * 0.62); }); else S.tearAt(0.68, 0.7); sfx('tear'); }
      ripOpen();
    }
    packStage(look, Math.min(300, Math.round(innerHeight * 0.42))).then((st) => {
      S = st; if (!S) { stage.remove(); hint.remove(); return reveal(); }
      stage.append(S.canvas);
      if (got[0]) inside = cardInside(stage, S, got[0], cls, cardOf);
      // the hand on it: take hold anywhere and a seam tears down from the top to it; drag down and it tears on after
      // the hand, the narrower side folding back, until it rips open. The pack leans toward the pointer.
      let hold = false, lastSound = 0, lean = [0, 0];
      const turn = () => new DOMMatrix().rotateSelf(-8 + lean[0], 16 + lean[1], 0);
      const at = (ev) => { const r = S.canvas.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; };
      const pull = (x, y) => { const before = S.torn(), f = S.tearAt(x, y); const now = performance.now(); if (f > before + 0.01 && now - lastSound > 90) { lastSound = now; sfx('tear'); }
        hint.textContent = tx('pack.keep-going'); if (f >= 0.72) { hold = false; ripOpen(); } };
      S.canvas.addEventListener('pointerdown', (ev) => { if (opened || ripping) return; hold = true; S.canvas.setPointerCapture(ev.pointerId); sfx('crinkle'); pull(...at(ev)); });
      S.canvas.addEventListener('pointermove', (ev) => { const [x, y] = at(ev); lean = [(y - 0.5) * -14, (x - 0.5) * 22];
        if (hold && !ripping) pull(x, y); else if (!opened) S.draw(turn()); });
      const let_go = () => { hold = false; };
      S.canvas.addEventListener('pointerup', let_go); S.canvas.addEventListener('pointercancel', let_go);
      S.canvas.addEventListener('pointerleave', () => { lean = [0, 0]; if (!opened && !ripping) S.draw(turn()); });
    });
  });
}

// The top trick inside a pack: the card itself, drawn behind the pack's canvas, turned as the pack is, as big as the
// card-shaped hole in it (seen as the face is torn away). → the element
export function cardInside(stage, S, trick, cls, cardOf = (x) => trickCard(x, cls)) {
  const el = h('div', { class: 'pack-inside' }, cardOf(trick)); stage.prepend(el);
  const I = S.inside, cw = el.offsetWidth || 1, ch = el.offsetHeight || 1, k = Math.min((I.w * I.k) / cw, (I.h * I.k) / ch);
  I.onDraw((m) => { el.style.transform = `translate(-50%, -50%) ${m.toString()} scale(${k})`; }); return el;
}
