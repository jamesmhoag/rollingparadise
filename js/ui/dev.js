// Developer mode: a way through the main game without grinding out the wins, for testing floors, wagers, rewards and
// what comes after them. Switched on from the title screen (it stays on in this browser), or with ?dev in the address.
//
//   the DEV button    in the top bar of the floor, the pre-bout page and your suite, and in the alley: set your purse
//                     to any amount, jump to a floor, seat the High Roller
//   at a table        beside Sit down: Clear it (a win, with a number of ¢ lost on the way) or Lose it, settled at once
//                     with the tilts and Double Down you have set, then the usual settlement: pick your prize as if you
//                     had played it. A cleared table opens the next one, so a Double Down on the second works as in play
//
//   in a shop         a DEV row under the heading: Free (every price 0 while it is on), Restock (the shop as if you
//                     had just walked in), +10,000¢; in the Sports Book, New games (fresh odds, Prize Packing always
//                     on, open tickets refunded) and End live games (the TVs jump to the final whistle and settle)
//   in a bout         a DEV bar: Win it or Lose it now (settled as usual), and Free moves (no limit on draws, rolls
//                     or bids this bout)
//   the DEV panel     also Free, and the Dodgy Corner searched again (what it gave you taken back first)
//
// Nothing here changes the content or the rules: it sets up a run's state and calls the same settlement the game does.
import { h, btn, toast, openPanel, closePanel, guided } from './core.js';
import { numIn } from './form.js';
import { app } from './app.js';
import * as D from '../data.js';
import * as R from '../run.js';
import { cents } from '../util.js';
import { t } from '../text.js';

const KEY = 'rollingparadise.dev';
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const devOn = () => { try { return store()?.getItem(KEY) === '1' || new URLSearchParams(globalThis.location?.search || '').has('dev'); } catch { return false; } };
export const setDev = (on) => { try { if (on) store()?.setItem(KEY, '1'); else store()?.removeItem(KEY); } catch { /* storage unavailable */ } return devOn(); };

// a whole number kept in `box.v` as it is typed
const num = (box) => { const el = numIn(box.v, (v) => { box.v = v; }, { min: 0, whole: true, blank: 0 }); el.classList.add('dev-num'); return el; };
// the panel: purse, floor, the High Roller. `redraw` puts the screen you are on back up with the new state
export function devPanel(redraw = () => {}) {
  const run = app.run; if (!run) return;
  const want = { v: run.purse }, purse = num(want), done = (msg) => { closePanel(true); R.saveRun(run); toast(msg); redraw(); };
  const onFloor = run.phase === 'floor' && run.fs;
  openPanel(h('div', { class: 'col dev-panel' }, h('h2', { text: t('dev.title') }), h('p', { class: 'sub', text: t('dev.sub') }),
    h('div', { class: 'b-field' }, h('label', { text: t('dev.purse') }), purse, btn(t('dev.set'), () => { run.purse = want.v; done(t('dev.purse.done', { purse: cents(run.purse) })); }, null, 'small go')),
    h('div', { class: 'row wrap' }, ...[100, 1000, 10000, 1000000].map((n) => btn(`+${cents(n)}`, () => { run.purse += n; done(t('dev.purse.done', { purse: cents(run.purse) })); }, null, 'small'))),
    onFloor ? h('div', { class: 'b-field' }, h('label', { text: t('dev.floor') }), h('div', { class: 'row' }, ...[1, 2, 3, 4].map((f) => btn(String(f), () => { R.enterFloor(run, f); closePanel(true); R.saveRun(run); toast(t('dev.floor.done', { name: D.FLOORS[f].name })); app.nav.hub(); }, null, `small ${f === run.floor ? 'on' : ''}`)))) : null,
    h('div', { class: 'b-field' }, h('label', { text: t('dev.free') }), freeBtn(() => done(t(R.devFree(run) ? 'dev.free.on' : 'dev.free.off')))),
    onFloor && app.devHooks?.corner ? h('div', { class: 'b-field' }, h('label', { text: t('dev.corner') }), btn(t('dev.corner.reroll'), () => { closePanel(true); app.devHooks.corner(); R.saveRun(run); redraw(); }, t('dev.corner.tip'), 'small')) : null,
    onFloor && !R.bossReady(run) ? h('div', { class: 'b-field' }, h('label', { text: t('dev.boss') }), btn(t('dev.boss.seat'), () => { run.fs.bossOpen = true; done(t('dev.boss.done', { name: run.fs.boss.opp.name })); }, null, 'small')) : null,
    h('div', { class: 'row' }, btn(t('dev.close'), () => closePanel(), null, 'small'))));
}
// the DEV button for a screen's top bar (nothing when developer mode is off)
export function devButton(redraw) { if (!devOn() || !app.run) return null; const b = btn(t('dev.btn'), () => devPanel(redraw), null, 'small dev-btn'); return guided(b, 'dev'); }
// beside Sit down: settle this table now, as a win (with ¢ lost on the way) or a loss, with the tilts and Double Down set
export function devPrepRow(prep) {
  if (!devOn()) return null;
  const loss = { v: 0 }, lost = num(loss), go = (win) => app.nav.result(R.autoClear(app.run, prep, { win, lost: loss.v }));
  const row = h('div', { class: 'row dev-row' }, h('span', { class: 'cap', text: t('dev.btn') }), h('label', { class: 'sub', text: t('dev.lost') }), lost,
    btn(t('dev.clear'), () => go(true), null, 'small go'), btn(t('dev.lose'), () => go(false), null, 'small danger'));
  return guided(row, 'dev');
}

// Free purchases, on or off (every shop price is 0 while it is on)
function freeBtn(then) {
  const run = app.run, b = btn(t(R.devFree(run) ? 'dev.free.on' : 'dev.free.off'), () => { R.setDevFree(run, !R.devFree(run)); then(); }, t('dev.free.tip'), `small dev-toggle${R.devFree(run) ? ' on' : ''}`);
  return b;
}
// under a shop's heading: Free, Restock (where the shop has stock), +10,000¢, and in the Sports Book its games.
// `reopen` opens the shop again on what changed. Nothing when developer mode is off.
export function devShopRow(room, reopen) {
  const run = app.run; if (!devOn() || !run?.fs) return null;
  const did = (msg) => { R.saveRun(run); toast(msg); reopen(); };
  const row = h('div', { class: 'row dev-row dev-shop' }, h('span', { class: 'cap', text: t('dev.btn') }), freeBtn(() => did(t(R.devFree(run) ? 'dev.free.on' : 'dev.free.off'))),
    R.devRestockable(room) && room !== 'book' ? btn(t('dev.restock'), () => { R.devRestock(run, room); did(t('dev.restock.done')); }, t('dev.restock.tip'), 'small') : null,
    room === 'book' ? btn(t('dev.book.new'), () => { R.devRestock(run, 'book'); did(t('dev.book.new.done')); }, t('dev.book.new.tip'), 'small') : null,
    room === 'book' ? h('span', { class: 'row', style: { gap: '4px', alignItems: 'center' } }, btn('−', () => { R.devSetDay(run, (run.day ?? 0) - 1); did(t('dev.day.done', { day: R.dayName(run) })); }, t('dev.day.tip'), 'small'), h('small', { class: 'dim', text: t('dev.day', { day: R.dayName(run) }) }), btn('+', () => { R.devSetDay(run, (run.day ?? 0) + 1); did(t('dev.day.done', { day: R.dayName(run) })); }, t('dev.day.tip'), 'small')) : null, // (SL-5 another day: its slate)
    room === 'book' ? btn(t('dev.book.dump'), () => dumpGames(run), t('dev.book.dump.tip'), 'small') : null,
    room === 'book' ? btn(t('dev.book.end'), () => { const n = R.devEndGames(run); did(t('dev.book.end.done', { n })); }, t('dev.book.end.tip'), 'small') : null,
    btn(`+${cents(10000)}`, () => { run.purse += 10000; did(t('dev.purse.done', { purse: cents(run.purse) })); }, null, 'small'));
  return guided(row, 'dev');
}
// in a bout (not the test table): Win it, Lose it, Free moves. decide(win) ends the bout as the table would; `sync`
// shows the change
export function devBoutBar(bout, decide, sync) {
  if (!devOn() || !app.run) return null;
  const me = bout.sides[0], free = btn(t('dev.bout.free'), () => { me.free = !me.free; free.classList.toggle('on', !!me.free); toast(t(me.free ? 'dev.bout.free.on' : 'dev.bout.free.off')); sync(); }, t('dev.bout.free.tip'), `small dev-toggle${me.free ? ' on' : ''}`);
  const bar = h('div', { class: 'row dev-row dev-bout' }, h('span', { class: 'cap', text: t('dev.btn') }),
    btn(t('dev.bout.win'), () => decide(true), t('dev.bout.win.tip'), 'small go'), btn(t('dev.bout.lose'), () => decide(false), t('dev.bout.lose.tip'), 'small danger'), free);
  return guided(bar, 'dev');
}

// SL-15 the day's games dumped to a file to share: every Book game of the day (live, to come, over), with its whole
// playing as its set shows it (a team game's plays from the one playing the run keeps, ui/channels/highlights.js
// playsOf; Grid Iron's with each play's tracks, moves and links), and the build's season. A game is played here if it
// has not been yet (a game to come: as it will be when it is bet)
export async function dumpGames(run) {
  toast(t('dev.book.dump.wait'));
  try {
    const { playsOf } = await import('./channels/highlights.js'), GY = await import('../sport/gridyear.js').catch(() => null);
    const games = R.devDayGames(run).map(({ ev, match, state }) => {
      const base = { key: ev.key, sport: ev.sport, state, bet: !!ev.bet, field: ev.field, slate: ev.slate ?? null, match: match ? { ...match, ev: undefined } : null };
      if (!match || !['gridiron', 'globall', 'kickball', 'dribblehoops'].includes(ev.sport)) return base;
      try { const full = playsOf(ev.sport, match); return { ...base, played: full }; } catch (e) { return { ...base, error: String(e?.message || e) }; }
    });
    const dump = { at: new Date().toISOString(), day: run.day ?? null, dayName: R.dayName?.(run) ?? null, floor: run.floor ?? null, seed: run.seed, season: GY?.seasonOn?.() ?? null, games };
    const text = JSON.stringify(dump, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v, (x) => Math.round(x * 100) / 100) : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v)), a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: `games-day${run.day ?? 0}-${Date.now()}.json` });
    document.body.append(a); a.click(); a.remove();
    toast(t('dev.book.dump.done', { n: games.length, mb: (text.length / 1e6).toFixed(1) }));
  } catch (e) { console.error('dump', e); toast(String(e?.message || e), 'warn'); }
}
