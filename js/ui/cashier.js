// TK-13 the Cashier's window (docs/BOOKIE.md): a finished ticket is not settled on the ticket. You take it to the
// window: the clerk behind the glass takes it under the grille, runs it past the reader (the scan, a beep), and a
// winner's cash is counted out across the counter into your hand; a loser is stamped NO WIN and goes in the clerk's
// bin. Every ticket you hold is in your hand along the counter: the finished ones to pass under, the ones still
// being played greyed (not yet). "Cash them all" passes each finished one in turn.
import { h, btn } from './core.js';
import { ticketEl } from './bookui.js';
import { sfx } from './sfx.js';
import * as R from '../run.js';
import { cents } from '../util.js';
import { t as tx } from '../text.js';
import { screen, K } from './pix.js';
import { portrait } from './portrait.js';

const SCAN_MS = 1100, COUNT_MS = 900;
let open = null;
// open the window. onDone: once it closes (the book redraws what you hold)
export function openCashier(run, onDone = () => {}) {
  if (open) return;
  const hand = h('div', { class: 'cs-hand' }), slot = h('div', { class: 'cs-slot' }), tray = h('div', { class: 'cs-tray' }), bin = h('div', { class: 'cs-bin', title: tx('book.cs.bin') });
  // (the clerk: one of the floor's own, in the visor and the white shirt, drawn as the TV draws a face, breathing)
  const PW = 44, PH = 52, cv = h('canvas', { class: 'cs-face', width: PW, height: PH }), cx = cv.getContext('2d'), img = cx.createImageData(PW, PH), scr = screen(PW, PH);
  const who = { animal: ['badger', 'owl', 'hog', 'fox', 'yak'][(run.seed ?? 0) % 5], kit: { shirt: 'light' }, sport: 'globall' };
  const paint = (sec) => { portrait(scr, 0, 0, PW, PH, who, sec, { bg: K, plain: true }); scr.toImage(img); cx.putImageData(img, 0, 0); };
  const clerk = h('div', { class: 'cs-clerk' }, cv, h('div', { class: 'cs-say', text: tx('book.cs.next') }));
  const paidL = h('b', { class: 'num gold-t' }), purseL = h('b', { class: 'num' });
  let paid = 0, busy = false, passing = null;
  const say = (k, o) => { clerk.lastChild.textContent = tx(k, o); };
  const tally = () => { paidL.textContent = cents(paid); purseL.textContent = cents(run.purse); };
  const finished = () => R.ticketsHeld(run).filter((tk) => R.ticketReady(run, tk));
  const drawHand = () => {
    hand.replaceChildren(...R.ticketsHeld(run).filter((tk) => tk.id !== passing).map((tk) => { const ok = R.ticketReady(run, tk), el = h('div', { class: `cs-tk${ok ? ' ok' : ' wait'}` }, ticketEl(run, tk), h('small', { class: ok ? 'gold-t' : 'dim', text: tx(ok ? 'book.cs.slide' : 'book.cs.wait') }));
      if (ok) el.onclick = () => pass(tk); return el; }));
    allBtn.disabled = !finished().length || busy; allBtn.textContent = tx('book.cs.all', { n: finished().length });
    if (!R.ticketsHeld(run).length) hand.append(h('p', { class: 'dim cs-empty', text: tx('book.cs.none') }));
  };
  // one ticket through the window: under the grille, scanned, then paid across the counter or stamped and binned
  const pass = (tk) => new Promise((done) => {
    if (busy || !R.ticketReady(run, tk)) return done();
    busy = true; passing = tk.id; const paper = ticketEl(run, tk); paper.classList.add('cs-in'); slot.replaceChildren(paper, h('i', { class: 'cs-beam' })); say('book.cs.reading'); sfx('chip', { n: 1 });
    setTimeout(() => {
      const r = R.checkTicket(run, tk.id); slot.querySelector('.cs-beam')?.remove(); if (!r) { busy = false; drawHand(); return done(); }
      sfx(r.won ? 'pay' : 'lost', { n: r.won ? 4 : 1 });
      if (r.won) { say('book.cs.winner', { pay: cents(r.pay) }); paper.append(h('span', { class: 'cs-stamp paid', text: tx('book.cs.paid') }));
        const cash = h('div', { class: 'cs-cash' }, h('i'), h('i'), h('i'), h('b', { class: 'num', text: cents(r.pay) })); tray.replaceChildren(cash);
        const from = paid, t0 = performance.now(); const step = (now) => { const u = Math.min(1, (now - t0) / COUNT_MS); paid = Math.round(from + r.pay * u); paidL.textContent = cents(paid); if (u < 1) requestAnimationFrame(step); else tally(); }; requestAnimationFrame(step); }
      else { say('book.cs.loser'); paper.append(h('span', { class: 'cs-stamp lost', text: tx('book.cs.nowin') })); setTimeout(() => { paper.classList.add('cs-binned'); bin.classList.add('got'); setTimeout(() => bin.classList.remove('got'), 400); }, 450); }
      setTimeout(() => { busy = false; passing = null; slot.replaceChildren(); drawHand(); tally(); say(finished().length ? 'book.cs.next' : 'book.cs.thanks'); done(); }, r.won ? COUNT_MS + 500 : 1000);
    }, SCAN_MS); drawHand();
  });
  const allBtn = btn(tx('book.cs.all', { n: 0 }), async () => { for (const tk of finished()) await pass(tk); }, () => tx('book.cs.all.tip'), 'go');
  const close = () => { if (busy) return; root.remove(); open = null; cancelAnimationFrame(raf); onDone(); };
  let raf = 0; const tick = (now) => { paint(now / 1000); raf = requestAnimationFrame(tick); };
  const root = h('div', { class: 'cashier-wrap' }, h('div', { class: 'cashier' },
    h('div', { class: 'cs-sign' }, h('b', { text: tx('book.cs.sign') }), h('small', { text: tx('book.cs.sub') })),
    h('div', { class: 'cs-window' }, h('div', { class: 'cs-glass' }, clerk, h('div', { class: 'cs-grille' })), slot, bin),
    h('div', { class: 'cs-counter' }, tray, h('div', { class: 'cs-sum' }, h('span', { text: tx('book.cs.today') }), paidL, h('span', { text: tx('book.cs.purse') }), purseL)),
    h('div', { class: 'row between cs-acts' }, h('span', { class: 'sub', text: tx('book.cs.howto') }), h('div', { class: 'row' }, allBtn, btn(tx('book.cs.leave'), close, null, ''))), hand));
  root.onclick = (e) => { if (e.target === root) close(); };
  document.body.append(root); open = root; tally(); drawHand(); raf = requestAnimationFrame(tick);
}
