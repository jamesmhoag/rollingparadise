// The Sports Book's pieces (docs/BOOKIE.md): a TV following a game on the wall (its show before the bet, the cut to the
// match at the end of the segment on screen, the match live, its finish), a ticket as it lies in the wallet's fold, and
// one being drawn up.
import { DEBUG } from './debugflags.js';
import { h, btn, tip } from './core.js';
import { tv } from './tv.js';
import { beforeBet, liveGame, cutAt, snow, forgetStudios } from './channels/index.js';
import { sportnetChannel } from './channels/sportnet.js';
import { playedOn, forgetPlayed } from '../played.js';
import { devOn } from './dev.js';
import { ready, soon } from './channels/soon.js';
import * as D from '../data.js';
import { GRID } from '../content/gridteams.js';
import { frame } from '../sport/packing.js';
import { onAir } from './channels/onair.js';
import * as R from '../run.js';
import { cents } from '../util.js';
import { t as tx } from '../text.js';

const sportOf = (id) => D.SPORTS.find((s) => s.id === id) || { id, name: id, unit: 'team' };
// Follow a game on a set: before a ticket, what the sport has on; with one, that show until its segment ends (WV-4),
// then the match, live from then; at its end the game finishes (its ticket waits in the wallet, TK-5). r: the set's own
// state, kept between calls ({ set, pre }). onFinal: when the game finishes on this set.
// The Book opens. Its games were played once, when the floor opened (played.js, TV-15); in developer mode they are
// played again each time it opens, so a change to a sport shows (the results stand: the tickets are on the games as
// first played, and a sport played the same way plays them the same)
export function openBook(run) {
  playedOn(run);
  if (devOn()) { forgetPlayed(); forgetStudios(); }
}
// A set's channel is made a slice at a time (ui/channels/soon.js): until it is, the set shows snow, and the game's
// clock runs on regardless, so it comes in where the game has got to.
export function follow(run, ev, r, onFinal, instant = false) {
  const { set } = r, sp = sportOf(ev.sport), now = Date.now();
  const starting = ev.match && ev.match.on > now && !ev.done;
  if (!ev.bet || starting) {
    if (!r.pre) { r.pre = true; ev.showAt ??= now; tuneSoon(r, `pre:${run.seed}:${ev.key}`, () => beforeBet(run, ev, sp), (ch) => set.tune(ch, () => (Date.now() - ev.showAt) / 1000)); set.power(true, instant); }
    return;
  }
  if (!set.channel || r.pre || r.key !== ev.key) {
    r.pre = false; r.key = ev.key; r.ch = null;
    const live = () => (Date.now() - (ev.match?.on ?? ev.betAt ?? Date.now())) / 1000;
    tuneSoon(r, `live:${run.seed}:${ev.key}`, () => liveGame(ev, sp, run), (ch) => { r.ch = ch; onAir(ev.key, ch); /* (TV-24 for SportNet's live play by play) */
      const clk = () => { const s = live(); return ev.done && ev.doneAt && ch.finale != null && s < ch.finale ? ch.finale + (Date.now() - ev.doneAt) / 1000 : s; }, end = () => { if (R.settleWatched(run, ev.key)) onFinal?.(ev); };
      r.live = [ch, clk, end]; set.tune(ch, clk, end); });
    set.power(true, instant);
  }
}
// tune r's set to build()'s channel: at once if it is ready, else snow until it is (unless r has moved on by then)
function tuneSoon(r, key, build, tune) {
  const ask = r.ask = {}, ch = ready(key, build, false);
  if (ch) return tune(ch);
  r.set.tune(snow); soon(key, build, (c) => { if (r.ask === ask) tune(c); });
}
// The Book's shows, made before you walk in (a slice at a time while you are on the floor): what is on each set
export function warmBook(run) {
  playedOn(run);
  for (const ev of run.fs?.book?.events || []) { const sp = sportOf(ev.sport); if (!ev.bet) soon(`pre:${run.seed}:${ev.key}`, () => beforeBet(run, ev, sp)); }
  // (a FastCar wall's every circuit's ground, made ahead: its shows cut between them, TV-18)
  if ((run.fs?.book?.events || []).some((ev) => ev.sport === 'fastcar')) import('./channels/fastcar.js').then((F) => F.warmCircuits()).catch(() => {});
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
// TK-12 a ticket is a receipt: narrow, printed top to bottom, each line item (its game, its bet, its price, its
// stake) wrapping onto as many lines as it takes rather than cut off or spread wide; the stake and what it pays at the
// foot. It does not track the game: how each bet stands now is on the Book's bet tracker beside the set (BK-30). Once
// the game is over each line is stamped won or lost. Check and give-up are the Book's, beside it.
export function ticketEl(run, tk, o = {}) {
  const ready = R.ticketReady(run, tk), starting = !ready && tk.legs.some((l) => { const ev = R.eventOf(run, l.key); return ev?.match && ev.match.on > Date.now(); });
  const legs = tk.legs.map((l) => { const ev = R.eventOf(run, l.key), st = '', sp = ev && D.SPORTS.find((x) => x.id === ev.sport); /* (TK-12a printed: nothing on it changes after it comes out of the printer) */
    const li = h('li', { class: `tk-leg${st ? ` st-${st}` : ''}` }, h('span', { class: 'tk-game', text: ev ? [...new Set([sp?.name ?? '', R.eventName(ev, sp)])].filter(Boolean).join(' · ') : '?' }), h('span', { class: 'tk-bet', text: ev ? R.betName(ev, l) : '?' }),
      h('span', { class: 'tk-dots' }, h('span', { class: 'tk-price num', text: `@ ${l.label}` }), !tk.parlay ? h('b', { class: 'num', text: cents(l.stake) }) : null), st ? h('span', { class: 'tk-stamp', text: tx(`book.leg.${st}`) }) : null);
    const why = R.legWhy(run, l); if (why) tip(li, () => why); return li; });
  const pays = tk.parlay ? Math.round(tk.stake * (1 + tk.pay)) : tk.legs.reduce((n, l) => n + Math.round(l.stake * (1 + l.pay)), 0);
  const state = ''; void starting;
  const el = h('div', { class: `bticket receipt${tk.parlay ? ' parlay' : ''}${tk.found ? ' found' : ''}${o.fresh ? ' printing' : ''}` },
    h('div', { class: 'tk-head' }, h('b', { text: tx('book.tk.house') }), h('span', { text: tk.parlay ? tx('book.tk.parlay', { n: tk.legs.length, label: tk.label }) : tx('book.tk.plain') }), h('small', { class: 'dim', text: `№ ${String(tk.id).slice(-6).toUpperCase()}` })),
    h('ul', { class: 'tk-legs' }, ...legs),
    h('div', { class: 'tk-foot' }, h('div', { class: 'tk-tot' }, h('span', { text: tk.found ? tx('book.tk.found') : tx('book.tk.stakeL') }), h('b', { class: 'num', text: tk.found ? '' : cents(tk.stake) })),
      h('div', { class: 'tk-tot' }, h('span', { text: tx('book.tk.paysL') }), h('b', { class: 'num', text: cents(pays) })), state ? h('span', { class: `tk-state${ready ? ' gold-t' : ''}`, text: state }) : null),
    h('div', { class: 'tk-bar' }));
  tip(el.firstChild, () => tx(tk.parlay ? 'book.tk.parlay.tip' : 'book.tk.plain.tip'));
  if (!o.check && !o.toss && !o.nowOf) return el;
  // (TK-12b the ticket in your hand, and beside it how each of its bets stands on the set now, live; Check once it is
  // over, or give it up)
  return h('div', { class: 'tk-held' }, el, h('div', { class: 'tk-side' }, o.nowOf ? trackRows(run, tk, o.nowOf) : null, h('div', { class: 'tk-acts' }, o.check && ready ? btn(tx('book.tk.check'), () => o.check(tk), () => tx('book.tk.check.tip'), 'small go') : null, o.toss ? btn('✕', () => o.toss(tk), () => tx('book.tk.toss.tip'), 'small tk-toss') : null)));
}
// BK-30a one ticket's bets as they stand on the set now (beside the ticket held): → the element
export function trackRows(run, tk, nowOf) {
  return h('div', { class: 'bet-tracker tk-track' }, ...tk.legs.map((l) => { const ev = R.eventOf(run, l.key); return ev ? trackRow(run, tk, l, ev, nowOf(l.key)) : null; }).filter(Boolean));
}
function trackRow(run, tk, l, ev, now) {
  const st = R.legNow(run, l, now), names = ev.field.map((x) => (ev.sport === 'gridiron' ? GRID[x.team ?? 0]?.code : null) ?? x.name);
  const how = st.state === 'starting' ? tx('book.tr.starting') : st.state === 'live' ? tx('book.tr.live') : st.count != null ? tx('book.tr.count', { n: st.count, line: st.line }) : st.by != null ? tx(st.state === 'level' ? 'book.tr.level' : 'book.tr.by', { by: Number.isInteger(st.by) ? st.by : st.by.toFixed(1) }) : '';
  const sc = now?.score && ev.field.length === 2 ? `${names[0]} ${now.score[0]} – ${now.score[1]} ${names[1]}` : '';
  return h('div', { class: `tr-row st-${st.state}` }, h('span', { class: 'tr-state', text: tx(`book.leg.${st.state}`) }), h('div', { class: 'tr-what' }, h('b', { text: R.betName(ev, l) }), h('small', { class: 'dim', text: [sc, how].filter(Boolean).join(' · ') })));
}
// BK-30 the bet tracker beside the set: every bet you hold on the games, each with how it would go if the game ended on
// the play the set is showing live: WINNING or LOSING (or LEVEL), by how much (points against the line, a count against
// a prop's line), the score; WON or LOST once it is over. nowOf(key): gameNow() for that game. → the element
export function betTracker(run, keys, nowOf) {
  const rows = [];
  for (const tk of R.ticketsHeld(run)) for (const l of tk.legs) { if (!keys.includes(l.key)) continue; const ev = R.eventOf(run, l.key); if (ev) rows.push(trackRow(run, tk, l, ev, nowOf(l.key))); }
  if (!rows.length) return null;
  return h('div', { class: 'bet-tracker' }, h('div', { class: 'tr-head' }, h('b', { text: tx('book.tr.head') }), h('small', { class: 'dim', text: tx('book.tr.sub') })), ...rows);
}
// TV-20 the remote beside the big board's set: a game back or on (the channels), pause and play, ten seconds back, back
// to live; in developer mode, on to the next segment. step(d): the channel change. → { el, update }
// TV-20 the remote beside the big board's set: a game back or on (the channels), pause and play, ten seconds back, back
// to live; in developer mode, on to the next segment. Once a Grid Iron game is over, the Stat Network (TV-21): a press
// takes the set to it and back to the game, and on it the page buttons page and scroll it. getRow(): the focused
// game's row ({ set, ev, live: its channel and clock }). → { el, update }
// TV-20 the remote: a handset beside the set, as a remote is: the power-red LIVE at the top, a channel button for
// every sport on the wall (its number and its name: press it and the set is on that game), the channel rocker, the
// transport (back ten, pause/play), the Stat Network and its pad (pages left and right, scroll up and down), and the
// developer's skip and rings. o: { channels: () => [{ key, num, name, on }], tune: (key) => … }
export function remoteEl(getRow, step, dev = false, o = {}) {
  const set = () => getRow()?.set, b = (txt, fn, tipKey, cls = '') => btn(txt, () => { const s0 = set(); if (s0) fn(s0, getRow()); upd(); }, () => tx(tipKey), `rm-b ${cls}`);
  const pp = b('❚❚', (s0) => (s0.remote.paused ? s0.remote.play() : s0.remote.pause()), 'book.rm.pause.tip', 'rm-round'), liveB = b(tx('book.rm.live'), (s0) => s0.remote.live(), 'book.rm.live.tip', 'rm-live');
  // (TV-25 on the network, the button takes the set back to the game it left, wherever the remote had it)
  const statB = b(tx('book.rm.stats'), (s0, r) => { if (s0.channel?.statNet) { if (!s0.back() && r?.live) s0.tune(...r.live); o.left?.(); return; } if (!r?.ev) return; r.statCh ??= sportnetChannel({ events: o.events || (() => [r.ev]) }, { game: r.ev }); s0.tune(r.statCh, () => (Date.now() / 1000) % 1e6); }, 'book.rm.stats.tip', 'rm-stats');
  // TV-25 the Book's own button: the big board on the game the set is showing, to bet on it or check a ticket
  const bookB = o.book ? btn(tx('book.rm.book'), () => { o.book(getRow()); upd(); }, () => tx('book.rm.book.tip'), 'rm-b rm-book') : null;
  const pg = (dp, ds, txt, tipKey, cls) => b(txt, (s0) => s0.channel?.statNet && s0.channel.nav(dp, ds), tipKey, `rm-pad ${cls}`);
  const pad = h('div', { class: 'rm-dpad' }, pg(0, -1, '▲', 'book.rm.scroll.tip', 'up'), pg(-1, 0, '◀', 'book.rm.page.tip', 'lt'), h('span', { class: 'rm-ok', text: 'PG' }), pg(1, 0, '▶', 'book.rm.page.tip', 'rt'), pg(0, 1, '▼', 'book.rm.scroll.tip', 'dn'));
  const chans = h('div', { class: 'rm-chans' });
  // GM-31d the developer's rings: every man on the field drawn with his body, reach, look, aim, read and turn
  const ringsB = btn(DEBUG.rings === 2 ? '◉' : '◎', () => { DEBUG.rings = (DEBUG.rings + 1) % 3; ringsB.classList.toggle('on', !!DEBUG.rings); ringsB.textContent = DEBUG.rings === 2 ? '◉' : '◎'; }, () => tx('book.rm.rings.tip'), `rm-b rm-round rm-dev${DEBUG.rings ? ' on' : ''}`);
  const rocker = h('div', { class: 'rm-rocker' }, btn('CH ▲', () => { step(-1); upd(); }, () => tx('book.rm.ch.tip'), 'rm-b'), btn('CH ▼', () => { step(1); upd(); }, () => tx('book.rm.ch.tip'), 'rm-b'));
  const el = h('div', { class: 'remote' }, h('div', { class: 'rm-eye' }), liveB, chans, rocker,
    h('div', { class: 'rm-row' }, b('⟲10', (s0) => s0.remote.back(10), 'book.rm.back.tip', 'rm-round'), pp,
      dev ? b('⏭', (s0) => { let to = s0.remote.shown(); try { to = cutAt(s0.channel, to + 0.05); } catch { /* none */ } s0.remote.skip(to + 0.01); }, 'book.rm.skip.tip', 'rm-round rm-dev') : null,
      dev ? ringsB : null),
    statB, bookB, pad, h('div', { class: 'rm-brand', text: 'PARADISE' }));
  let chSig = '';
  const upd = () => { const r = getRow(), s0 = r?.set, onStats = !!s0?.channel?.statNet; pp.textContent = s0?.remote.paused ? '▶' : '❚❚'; liveB.classList.toggle('on', !!s0 && !s0.remote.behind);
    const can = !!r?.ev || onStats; statB.disabled = !can; statB.classList.toggle('off', !can); statB.textContent = onStats ? tx('book.rm.game') : tx('book.rm.stats');
    pad.classList.toggle('off', !onStats); pad.querySelectorAll('button').forEach((x) => { x.disabled = !onStats; });
    const list = o.channels?.() || [], sig = list.map((c) => `${c.key}:${c.on}:${c.bet ? 1 : 0}:${c.locked ? 1 : 0}`).join('|');
    if (sig !== chSig) { chSig = sig; chans.replaceChildren(...list.map((c) => h('button', { class: `btn rm-ch${c.on ? ' on' : ''}${c.bet ? ' bet' : ''}${c.locked ? ' locked' : ''}${c.net ? ' net' : ''}`, ...(c.locked ? { 'aria-disabled': 'true' } : {}), onclick: () => { o.tune?.(c.key); upd(); }, tip: () => `<b>${c.num}. ${c.name}</b><p>${c.status || ''}</p>` }, h('i', { text: String(c.num) }), h('span', { text: c.name })))); } };
  return { el, update: upd };
}
// (the score a game's set is showing now, from its broadcast: null when it is not on one)
export const scoreOnSet = (ch, ev) => gameNow(ch, ev)?.score ?? null;
// BK-30 the game as it stands on its set now, live: the score on the bug, and (Grid Iron) each side's players' lines
// from every play finished so far (a play still running counts once it is over). → { score, players } or null
export function gameNow(ch, ev) {
  const show = ch?.show || ch?.inner?.show; if (!show?.beats || !ev?.match) return null;
  const sec = (Date.now() - (ev.match.on ?? ev.betAt ?? Date.now())) / 1000 - (ch.pregame || 0); if (sec < 0) return null;
  const B = show.beats, lo = frame(show, sec).i, score = B[lo]?.score ?? null; if (ev.sport !== 'gridiron') return score && { score };
  const seen = new Set(), done = []; for (let i = 0; i <= lo; i++) { const e = B[i].e; if (e && !B[i].rp && !seen.has(e)) { seen.add(e); done.push(e); } }
  const cur = B[lo], playing = cur?.e && !cur.rp && ['snap', 'kick', 'punt', 'fg'].includes(cur.e.act) && sec < cur.t + (cur.dur || 0); if (playing && done[done.length - 1] === cur.e) done.pop();
  const lines = [new Map(), new Map()]; for (const e of done) for (const [k, w, st, d] of e.cr || []) { const L = lines[k].get(w) || {}; L[st] = (L[st] || 0) + d; lines[k].set(w, L); }
  const squad = (k) => { const tm = GRID[ev.field[k]?.team ?? 0]; return [...(tm?.squad || []), ...(tm?.bench || [])]; };
  return { score, players: [0, 1].map((k) => [...lines[k]].map(([w, line]) => ({ name: squad(k)[w]?.name || '', line }))) };
}
// The wallet on the big board: every ticket held, wherever its games are (this floor, an earlier one), each with its
// state, Check ticket once over and ✕ to give it up; click one to bring its game up (go). When the fold is full it
// says so, so there is always a way to make room (TK-11). o: { check, toss, go, focus (a game's key) }
export function bookWallet(run, o = {}) {
  const tks = R.ticketsHeld(run), own = R.ownTickets(run).length, cap = R.ticketCap(run), full = own >= cap;
  const item = (tk) => { const ready = R.ticketReady(run, tk), gone = tk.legs.some((l) => !R.eventOf(run, l.key)), starting = !ready && tk.legs.some((l) => R.eventOf(run, l.key)?.match?.on > Date.now());
    return h('div', { class: `wl-tk${ready ? ' ready' : ''}${tk.parlay ? ' parlay' : ''}${tk.found ? ' found' : ''}${tk.legs.some((l) => l.key === o.focus) ? ' here' : ''}`, onclick: (e) => { if (!e.target.closest('button')) o.go?.(tk); } },
      h('div', { class: 'wl-top' }, h('b', { text: tk.parlay ? tx('book.tk.parlay', { n: tk.legs.length, label: tk.label }) : tx('book.tk.plain') }), h('span', { class: 'tk-state', text: gone ? tx('book.wallet.gone') : ready ? tx('book.tk.ready') : starting ? tx('book.tk.starting') : tx('book.tk.live') })),
      h('small', { class: 'dim', text: R.ticketName(run, tk) }),
      h('small', { class: 'wl-bets', text: tk.legs.map((l) => { const ev = R.eventOf(run, l.key); return ev ? `${R.betName(ev, l)} ${l.label}` : '?'; }).join(' · ') }),
      h('div', { class: 'wl-act' }, ready && o.check ? btn(tx('book.tk.check'), () => o.check(tk), () => tx('book.tk.check.tip'), 'small go') : null, o.toss ? btn('✕', () => o.toss(tk), () => tx('book.tk.toss.tip'), 'small tk-toss') : null)); };
  const el = h('div', { class: `wallet${full ? ' full' : ''}` }, h('div', { class: 'wl-head' }, h('span', { class: 'cap', text: tx('book.wallet', { n: own, cap }) }), full ? h('span', { class: 'wl-full', text: tx('book.wallet.full') }) : null),
    tks.length ? h('div', { class: 'wl-list' }, ...tks.map(item)) : h('small', { class: 'dim', text: tx('book.wallet.empty') }));
  tip(el.firstChild, () => tx('book.wallet.tip'));
  el._sig = `${o.focus}|${cap}|${tks.map((tk) => `${tk.id}:${R.ticketReady(run, tk)}:${tk.legs.map((l) => R.eventOf(run, l.key)?.match?.on > Date.now()).join()}`).join(';')}`;
  return el;
}
// The tickets you hold on a game, as they come out with its set held up close (BK-17); null for none. o: ticketEl's
export function ticketsOn(run, key, o = {}) {
  const tks = R.ticketsHeld(run).filter((x) => x.legs.some((l) => l.key === key)); if (!tks.length) return null;
  const el = h('div', { class: 'tk-hand' }, ...tks.map((tk) => ticketEl(run, tk, o)));
  el._sig = (o.nowOf ? el.textContent : '') + tks.map((tk) => `${tk.id}:${R.ticketReady(run, tk)}:${tk.legs.map((l) => R.eventOf(run, l.key)?.match?.on > Date.now()).join()}`).join(';'); return el;
}
// A ticket being drawn up above a game's board (TK-1): its bets so far, with their prices, and what Place puts on
// TK-14 buying a bet: a plain form, not a ticket. The bets picked (each with its price), the stake, what it pays, and
// Buy: the ticket is printed and handed over only once it is bought
export function draftEl(run, legs, { parlay, stake, price, place, clear, why }) {
  const pr = price || R.slipPrice(run, legs), pays = Math.round(stake * (1 + pr.pay));
  const rows = legs.map((l) => { const ev = R.eventOf(run, l.key), p2 = R.priceOf(ev.field[l.pick], l.market); return h('tr', {}, h('td', { text: R.betName(ev, l) }), h('td', { class: 'num', text: p2.label })); });
  return h('div', { class: 'buy-form' },
    h('table', {}, h('tr', {}, h('th', { text: tx(parlay ? 'book.buy.parlay' : 'book.buy.bets') }), h('th', { class: 'num', text: tx('book.buy.price') })), ...rows,
      h('tr', { class: 'buy-sum' }, h('td', { text: tx('book.buy.stake') }), h('td', { class: 'num', text: cents(stake) })), h('tr', { class: 'buy-sum' }, h('td', { text: tx('book.buy.pays') }), h('td', { class: 'num gold-t', text: cents(pays) }))),
    why ? h('small', { class: 'warn-t', text: why }) : null,
    h('div', { class: 'row' }, btn(tx('book.buy.go', { stake: cents(stake) }), place, () => tx(parlay ? 'book.draft.place.parlay' : 'book.draft.place.tip'), `go${why ? ' off' : ''}`), btn(tx('floor.slip-clear'), clear, null, 'small')));
}
// A parlay as it is drawn up (BK-9): its legs linked game to game, the price climbing as each link goes on: each game a
// link with its bet and price, the running price after it, a bar that grows with it. → the chain, and each game's
// place on it (key → { n, label }) for its board to wear
export function parlayChain(run, legs) {
  const games = [], at = new Map();
  for (const l of legs) { if (!at.has(l.key)) { at.set(l.key, games.length); games.push([]); } games[at.get(l.key)].push(l); }
  const marks = new Map(), links = []; let back = 1, n = 0;
  games.forEach((gl, k) => {
    const ev = R.eventOf(run, gl[0].key);
    for (const l of gl) back *= 1 + R.priceOf(ev.field[l.pick], l.market).pay; n += gl.length; // (every pick multiplies, BK-21)
    const so = k === games.length - 1 ? R.parlayPrice(run, legs) : { pay: back * Math.pow(1 - (D.TUNING.book.parlayVig ?? 0.05), Math.max(0, n - 1)) - 1 };
    const x = `×${(1 + so.pay).toFixed(1)}`, lift = Math.min(1, Math.log(1 + so.pay) / Math.log(40));
    marks.set(gl[0].key, { n: k + 1, label: x });
    if (k) links.push(h('span', { class: 'pl-link', text: '⛓' }));
    links.push(h('div', { class: 'pl-node' }, h('div', { class: 'pl-bar', style: { height: `${Math.round(10 + lift * 34)}px` } }), h('small', { class: 'pl-game', text: sportOf(ev.sport).name }),
      ...gl.map((l) => h('span', { class: 'pl-bet', text: `${R.betName(ev, l)} ${R.priceOf(ev.field[l.pick], l.market).label}` })), h('b', { class: 'pl-x num gold-t', text: x })));
  });
  return { el: h('div', { class: 'parlay-chain' }, ...links), marks };
}
// Hold a TV up close (WV-3): left-click it and it lifts toward you, filling three quarters of the window's height (kept
// 4:3); right-click (anywhere), click off it or press Escape and it goes back to its place (a left click on the held
// set does nothing: it stays up). The pointer never turns into a magnifier. It plays on through the lift. A set showing a
// game you hold a ticket on comes up with the ticket out beside it, in your other hand (BK-17): ticketOf() → an element
// for it (or null), drawn again while it is held, so Check comes up on it once the game is over.
let held = null;
// TV-25 remote: what the remote in your other hand does with the set held up (the same remote as the big board's: every
// game's channel, live or still to start, the rocker, SportNet and back, the Book's board): { getRow, step, dev,
// channels, tune, events, book } (remoteEl's), or null for the set's own transport only
export function liftable(set, ticketOf = null, evOf = null, remote = null) {
  const el = set.el; el.classList.add('liftable'); el._ticketOf = ticketOf; el._set = set; el._evOf = evOf; el._remote = remote; // (evOf: its game, for the remote's Stat Network)
  el.addEventListener('click', (e) => { if (e.target.closest('button, a')) return; e.stopPropagation(); if (held?.el !== el) lift(el); });
  return set;
}
// the ticket held out beside the set: right of it where there is room, else over its lower corner
function heldTicket(el, W, H) {
  const make = el._ticketOf; if (!make) return null;
  const hand = h('div', { class: 'held-ticket' }), vw = window.innerWidth, vh = window.innerHeight, right = (vw - W) / 2;
  if (right >= 250) Object.assign(hand.style, { left: `${(vw + W) / 2 + 12}px`, top: `${(vh - H) / 2 + 24}px`, width: `${Math.min(300, right - 24)}px` });
  else Object.assign(hand.style, { right: '12px', bottom: '12px', width: `${Math.min(300, vw - 24)}px` });
  let sig = null; const draw = () => { const t = make(); const k = t?._sig ?? (t ? t.textContent : ''); if (k === sig) return; sig = k; hand.replaceChildren(...(t ? [t] : [])); hand.style.display = t ? '' : 'none'; };
  draw(); document.body.append(hand); return { hand, draw };
}
// TV-22 the remote in your other hand: left of the set where there is room, else over its lower left corner (the set's
// own transport: back ten, pause and play, back to live, the Stat Network once a Grid Iron game is over)
function heldRemote(el, W, H) {
  if (!el._set?.remote) return null; const vw = window.innerWidth, vh = window.innerHeight, left = (vw - W) / 2;
  const R0 = typeof el._remote === 'function' ? el._remote() : el._remote, own = () => ({ set: el._set, ev: el._evOf?.() ?? null });
  const rm = remoteEl(R0?.getRow ? () => R0.getRow(el._set) || own() : own, R0?.step || (() => {}), !!R0?.dev, R0 || {}); rm.el.classList.add('held-remote');
  if (left >= 140) Object.assign(rm.el.style, { left: `${Math.max(8, left - 128)}px`, top: `${(vh - H) / 2 + 24}px` }); else Object.assign(rm.el.style, { left: '12px', bottom: '12px' });
  document.body.append(rm.el); rm.update(); return rm;
}
function lift(el) {
  putBack();
  const r = el.getBoundingClientRect(), place = h('div', { class: 'tv-place', style: { width: `${r.width}px`, height: `${r.height}px` } });
  el.parentNode.insertBefore(place, el);
  const vh = window.innerHeight, vw = window.innerWidth, H = Math.min(vh * 0.95, (vw * 0.95 * 3) / 4), W = (H * 4) / 3; // (TV-22 held up close: 95% of the screen, so a figure on it reads; the remote and the ticket over its edges where there is no room beside it)
  const veil = h('div', { class: 'tv-veil', onclick: () => putBack() }); document.body.append(veil);
  document.body.append(el);
  Object.assign(el.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, zIndex: 9000 });
  el.classList.add('held');
  void el.getBoundingClientRect(); // (laid out where it was, then off to the middle)
  setTimeout(() => Object.assign(el.style, { left: `${(vw - W) / 2}px`, top: `${(vh - H) / 2}px`, width: `${W}px` }), 16);
  const tk = heldTicket(el, W, H), rm = heldRemote(el, W, H);
  held = { el, place, veil, tk, rm, watch: setInterval(() => { if (held?.place === place && !place.isConnected) return putBack(); tk?.draw(); rm?.update(); }, 300) };
}
// TV-25 the set held up now (null for none), and a set held up as a click on it would (a channel changed from the remote
// in your hand brings that game's set up in its place)
export const heldSet = () => held?.el?._set ?? null;
export function liftUp(set) { if (set?.el?.isConnected && held?.el !== set.el) lift(set.el); }
export function putBack(now = false) {
  if (!held) return false; const { el, place, veil, watch, tk, rm } = held; held = null; clearInterval(watch); tk?.hand.remove(); rm?.el.remove();
  const r = place.isConnected ? place.getBoundingClientRect() : null;
  if (r) Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
  veil.remove();
  const done = () => { el.classList.remove('held'); Object.assign(el.style, { position: '', left: '', top: '', width: '', zIndex: '' }); if (place.isConnected) place.replaceWith(el); else el.remove(); };
  if (r && !now) setTimeout(done, 260); else done();
  return true;
}
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) { e.stopImmediatePropagation(); e.preventDefault(); putBack(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (held) { e.preventDefault(); putBack(); } }, true);
}

// ---------- screens away from the Book (WV-1, WV-2) ----------
// The games to show away from the Book: those your tickets ride on (newest first), then the rest of the wall
function gamesToShow(run) {
  const evs = run.fs?.book?.events || [], mine = [...R.ticketsHeld(run)].reverse().flatMap((t) => t.legs.map((l) => R.eventOf(run, l.key))).filter(Boolean);
  return [...new Set([...mine, ...evs])];
}
// The lounge's screens over the bar: up to n, each showing a game you hold a ticket on (live, its finish, its post-game
// show), the spares the rest of the Book's wall; a switch under each picks its game. Every set can be held up close.
export function loungeScreens(run, n = 3) {
  const games = gamesToShow(run), picks = games.slice(0, n).map((ev) => ev.key), slots = [];
  const root = h('div', { class: 'lounge-screens' });
  const mk = (k) => {
    const r = { set: tv({ label: '' }), key: picks[k] }, pickGame = (key) => { if (r.set.channel?.statNet) r.set.back(); if (key === r.key) return; r.key = key; r.pre = false; r.set.tune(null); draw(); };
    // (TV-25 the remote in your hand, as the Book's: every game on the wall a channel, the rocker, SportNet and back)
    const remote = { getRow: () => ({ set: r.set, ev: R.eventOf(run, r.key), live: r.live }), events: () => run.fs?.book?.events || [],
      channels: () => [{ key: 'net', num: 0, name: tx('book.rm.net'), net: true, on: !!r.set.channel?.statNet, status: tx('book.rm.net.tip') }, ...gamesToShow(run).map((e, n) => ({ key: e.key, num: n + 1, name: sportOf(e.sport).name, on: e.key === r.key && !r.set.channel?.statNet, bet: R.ticketsHeld(run).some((t2) => t2.legs.some((l) => l.key === e.key)), status: R.eventName(e, sportOf(e.sport)) }))],
      tune: (key) => { if (key !== 'net') return pickGame(key); r.netCh ??= sportnetChannel({ events: () => run.fs?.book?.events || [] }); r.set.tune(r.netCh, () => (Date.now() / 1000) % 1e6); },
      step: (d) => { const ks = gamesToShow(run).map((e) => e.key); if (ks.length) pickGame(ks[(ks.indexOf(r.key) + d + ks.length) % ks.length]); } };
    liftable(r.set, () => ticketsOn(run, r.key, { nowOf: (k) => { const e2 = R.eventOf(run, k); return r.set.channel && e2?.bet ? gameNow(r.set.channel, e2) : null; } }), () => R.eventOf(run, r.key), remote); const sel = h('select', { onchange: (e) => pickGame(Number(e.target.value)) });
    r.el = h('div', { class: 'ls-slot' }, r.set.el, sel); r.sel = sel; return r;
  };
  for (let k = 0; k < Math.min(n, games.length); k++) slots.push(mk(k));
  const draw = () => {
    const all = gamesToShow(run);
    for (const r of slots) {
      const ev = R.eventOf(run, r.key) || all[0]; if (!ev) continue;
      const held = R.ticketsHeld(run).some((t) => t.legs.some((l) => l.key === ev.key));
      const sig = `${ev.key}|${all.map((e) => `${e.key}:${R.ticketsHeld(run).some((t) => t.legs.some((l) => l.key === e.key))}`).join()}`;
      if (r.sel._sig !== sig) r.sel._sig = sig, r.sel.replaceChildren(...all.map((e) => { const sp = sportOf(e.sport), o = h('option', { value: String(e.key), text: `${R.eventName(e, sp)}${R.ticketsHeld(run).some((t) => t.legs.some((l) => l.key === e.key)) ? ' · ' + tx('lounge.screen.yours') : ''}` }); if (e.key === ev.key) o.selected = true; return o; }));
      finishIfOver(run, ev, r.ch); follow(run, ev, r, null, !r.seen); r.seen = true;
      tip(r.set.el, () => tx(held ? 'lounge.screen.tip.yours' : 'lounge.screen.tip', { sport: sportOf(ev.sport).name }) + tx('book.tv.lift'));
    }
  };
  if (!slots.length) root.append(h('small', { class: 'dim', text: tx('lounge.screens.dark') })); else root.append(...slots.map((r) => r.el));
  draw();
  const tick = setInterval(() => { if (!root.isConnected) return clearInterval(tick); draw(); }, 2000);
  return root;
}
// A bar bout in the lounge keeps the lounge's screen in view at the edge of the table (WV-2): your game, if you hold a
// ticket, else the first game on the wall
export function boutScreen(run) {
  const ev = gamesToShow(run)[0]; if (!ev) return null;
  const r = { set: liftable(tv({ label: R.eventName(ev, sportOf(ev.sport)) }), () => ticketsOn(run, ev.key, { nowOf: (k) => { const e2 = R.eventOf(run, k); return r.set.channel && e2?.bet ? gameNow(r.set.channel, e2) : null; } }), () => ev) }, el = h('div', { class: 'bout-screen' }, r.set.el);
  follow(run, ev, r, null, true);
  const tick = setInterval(() => { if (!el.isConnected) return clearInterval(tick); finishIfOver(run, ev, r.ch); follow(run, ev, r, null); }, 2000);
  return el;
}

// ---------- a bet's history, on its hover (docs/BOOK.md, BK-15) ----------
// R.betHistory(ev, pick, market) as html for the hover under the bet's own lines: the league's table with the side
// picked marked (and the side it plays), each side's count a game for a side's or the game's prop, a player's line a
// game against the league's average at their position for a player's
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (x) => (x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toFixed(2));
const PER_GAME = new Set(['pyd', 'ryd', 'cyd', 'pts', 'reb', 'ast']);
export function historyHtml(hs) {
  if (!hs) return '';
  if (hs.kind === 'table') {
    const rows = hs.rows.map((r, k) => `<tr class="${r.name === hs.pick ? 'bh-pick' : r.name === hs.other ? 'bh-other' : ''}"><td>${k + 1}</td><td>${esc(r.name)}</td><td class="num">${r.w}-${r.l}${r.d ? `-${r.d}` : ''}</td><td class="num">${r.form > 0 ? '+' : ''}${r.form ?? ''}</td></tr>`).join('');
    const ha = [hs.pick, hs.other].map((n) => hs.rows.find((r) => r.name === n)).filter((r) => r && r.hw != null).map((r) => `<div class="bh-note">${esc(tx('book.hist.homeRoad', r))}</div>`).join('');
    return `<div class="bh"><div class="bh-h">${esc(tx('book.hist.table'))} <span class="dim">${esc(tx('book.hist.table.cols'))}</span></div><table class="bh-t">${rows}</table>${ha}</div>`;
  }
  // (BK-14a season totals and games played, as a fan reads them; yards and a basketball side's counts with their per
  // game beside, as the broadcasts give those)
  const tot = (x) => Math.round(x).toLocaleString('en-US'), pg = (k, per) => (PER_GAME.has(k) ? ` <span class="dim">${num(per)}/g</span>` : '');
  if (hs.kind === 'team') {
    const rows = hs.rows.map((r) => `<tr class="${r.on ? 'bh-pick' : ''}"><td>${esc(r.name)}</td><td class="num">${r.show ?? tot(r.tot)}${pg(hs.key, r.gp ? r.tot / r.gp : 0)}</td><td class="num dim">${esc(tx(r.last ? 'book.hist.gpLast' : 'book.hist.gpN', { n: r.gp }))}</td></tr>`).join('');
    return `<div class="bh"><div class="bh-h">${esc(tx('book.hist.teamTot', { stat: hs.stat }))}</div><table class="bh-t">${rows}</table></div>`;
  }
  const rows = hs.rows.map((r) => `<tr class="${r.on ? 'bh-pick' : ''}"><td>${esc(r.stat)}</td><td class="num">${r.show ?? tot(r.tot)}${pg(r.key, r.per)}</td></tr>`).join('');
  return `<div class="bh"><div class="bh-h">${esc(tx('book.hist.playerTot', hs))}</div><table class="bh-t">${rows}</table><div class="bh-note">${esc(hs.gp ? tx(hs.last ? 'book.hist.gpLast' : 'book.hist.gpN', { n: hs.gp }) : tx('book.hist.gp0'))}</div></div>`;
}
