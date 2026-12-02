// The Sports Book's pieces (docs/BOOKIE.md): a TV following a game on the wall (its show before the bet, the cut to the
// match at the end of the segment on screen, the match live, its finish), a ticket as it lies in the wallet's fold, and
// one being drawn up.
import { h, btn, tip } from './core.js';
import { beforeBet, liveGame, cutAt } from './channels/index.js';
import * as D from '../data.js';
import * as R from '../run.js';
import { cents } from '../util.js';
import { t as tx } from '../text.js';

const sportOf = (id) => D.SPORTS.find((s) => s.id === id) || { id, name: id, unit: 'team' };
// Follow a game on a set: before a ticket, what the sport has on; with one, that show until its segment ends (WV-4),
// then the match, live from then; at its end the game finishes (its ticket waits in the wallet, TK-5). r: the set's own
// state, kept between calls ({ set, pre }). onFinal: when the game finishes on this set.
export function follow(run, ev, r, onFinal, instant = false) {
  const { set } = r, sp = sportOf(ev.sport), now = Date.now();
  const starting = ev.match && ev.match.on > now && !ev.done;
  if (!ev.bet || starting) {
    if (!r.pre) { r.pre = true; ev.showAt ??= now; set.tune(beforeBet(run, ev, sp), () => (Date.now() - ev.showAt) / 1000); set.power(true, instant); }
    return;
  }
  if (!set.channel || r.pre || r.key !== ev.key) {
    r.pre = false; r.key = ev.key;
    const ch = liveGame(ev, sp, run), live = () => (Date.now() - (ev.match?.on ?? ev.betAt ?? Date.now())) / 1000;
    r.ch = ch;
    set.tune(ch, () => { const s = live(); return ev.done && ev.doneAt && ch.finale != null && s < ch.finale ? ch.finale + (Date.now() - ev.doneAt) / 1000 : s; }, () => { if (R.settleWatched(run, ev.key)) onFinal?.(ev); });
    set.power(true, instant);
  }
}
// A game whose broadcast has run its length finishes, whether or not a set is showing it (TV-9)
export function finishIfOver(run, ev, ch) {
  if (!ev.match || ev.done || !ch || !Number.isFinite(ch.total)) return false;
  return (Date.now() - ev.match.on) / 1000 >= ch.total ? R.settleWatched(run, ev.key) : false;
}
// When a ticket placed now should start its games: at the end of the segment each game's set has on (at most the
// Book's wait), else at once (WV-4). sets: key → the set showing that game
export function startAtFor(sets) {
  const wait = Math.max(0, D.TUNING.book.cutWait ?? 20) * 1000;
  return (ev) => {
    const set = sets.get(ev.key), ch = set?.channel, now = Date.now(); if (!ch || !ev.showAt) return now;
    const sec = (now - ev.showAt) / 1000; let at;
    try { at = cutAt(ch, sec); } catch { at = sec; }
    return now + Math.min(wait, Math.max(0, (at - sec) * 1000));
  };
}
// A ticket as it lies in the fold: the games and bets on it, their prices, the stake, and how it stands (Live, Starting,
// or ready to check). o.check: what Check does (the Book); without it the ticket only says it is ready.
export function ticketEl(run, tk, o = {}) {
  const ready = R.ticketReady(run, tk), starting = !ready && tk.legs.some((l) => { const ev = R.eventOf(run, l.key); return ev?.match && ev.match.on > Date.now(); });
  const legs = tk.legs.map((l) => { const ev = R.eventOf(run, l.key); return h('li', {}, h('span', { class: 'tk-bet', text: ev ? R.betName(ev, l) : '?' }), h('span', { class: 'tk-price num', text: l.label }), !tk.parlay ? h('b', { class: 'num', text: cents(l.stake) }) : null); });
  const pays = tk.parlay ? Math.round(tk.stake * (1 + tk.pay)) : tk.legs.reduce((n, l) => n + Math.round(l.stake * (1 + l.pay)), 0);
  const state = ready ? tx('book.tk.ready') : starting ? tx('book.tk.starting') : tx('book.tk.live');
  const el = h('div', { class: `bticket${tk.parlay ? ' parlay' : ''}${ready ? ' ready' : ''}${tk.found ? ' found' : ''}` },
    h('div', { class: 'tk-head' }, h('b', { text: tk.parlay ? tx('book.tk.parlay', { n: tk.legs.length, label: tk.label }) : tx('book.tk.plain') }), h('small', { class: 'dim', text: R.ticketName(run, tk) })),
    h('ul', { class: 'tk-legs' }, ...legs),
    h('div', { class: 'tk-foot' }, h('span', { class: 'cap', text: tk.found ? tx('book.tk.found') : tx('book.tk.stake', { stake: cents(tk.stake) }) }), h('span', { class: 'dim', text: tx('book.tk.pays', { pay: cents(pays) }) }), h('span', { class: `tk-state${ready ? ' gold-t' : ''}`, text: state }),
      o.check && ready ? btn(tx('book.tk.check'), () => o.check(tk), () => tx('book.tk.check.tip'), 'small go') : null,
      o.toss ? btn('✕', () => o.toss(tk), () => tx('book.tk.toss.tip'), 'small tk-toss') : null));
  tip(el, () => tx(tk.parlay ? 'book.tk.parlay.tip' : 'book.tk.plain.tip'));
  return el;
}
// A ticket being drawn up above a game's board (TK-1): its bets so far, with their prices, and what Place puts on
export function draftEl(run, legs, { parlay, stake, price, place, clear, why }) {
  const rows = legs.map((l) => { const ev = R.eventOf(run, l.key), pr = R.priceOf(ev.field[l.pick], l.market); return h('li', {}, h('span', { class: 'tk-bet', text: R.betName(ev, l) }), h('span', { class: 'tk-price num', text: pr.label }), !parlay ? h('b', { class: 'num', text: cents(l.stake) }) : null); });
  const cost = parlay ? stake : legs.reduce((n, l) => n + l.stake, 0), pays = parlay && price ? Math.round(stake * (1 + price.pay)) : legs.reduce((n, l) => { const ev = R.eventOf(run, l.key); return n + Math.round(l.stake * (1 + R.priceOf(ev.field[l.pick], l.market).pay)); }, 0);
  return h('div', { class: `bticket draft${parlay ? ' parlay' : ''}` },
    h('div', { class: 'tk-head' }, h('b', { text: parlay ? tx('book.draft.parlay', { n: legs.length, label: price?.label ?? '—' }) : tx('book.draft.plain', { n: legs.length, max: R.legsAGame() }) })),
    h('ul', { class: 'tk-legs' }, ...rows),
    h('div', { class: 'tk-foot' }, h('b', { class: 'num gold-t', text: cents(cost) }), h('span', { class: 'dim', text: tx('book.tk.pays', { pay: cents(pays) }) }), why ? h('small', { class: 'warn-t', text: why }) : null,
      btn(tx('book.draft.place'), place, () => tx(parlay ? 'book.draft.place.parlay' : 'book.draft.place.tip'), `small go${why ? ' off' : ''}`), btn(tx('floor.slip-clear'), clear, null, 'small')));
}
