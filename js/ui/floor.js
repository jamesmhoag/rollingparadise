// The floor: a map of places to visit between bouts, each opening as a panel.
import { h, syncList, openPanel, closePanel, toast, btn, tween, pulse, swapText, guided, tip, listenWhile } from './core.js';
import { tv } from './tv.js';
import { devShopRow, devOn } from './dev.js';
import { sportnetChannel } from './channels/sportnet.js';
import { follow, finishIfOver, startAtFor, gameNow, betTracker, remoteEl, ticketEl, draftEl, parlayChain, historyHtml, liftable, loungeScreens, ticketsOn, putBack, heldSet, liftUp, bookWallet, warmBook, openBook } from './bookui.js';
import { holdUp } from './spin.js';
import { sfx } from './sfx.js';
import { openPack } from './foilpack.js';
import { bookBar, bookView, onBook, pouchBar, pouchView, onPouch } from './bookbar.js';
import { app, hud, oppTip, trickTag, diceSummary, nameTag, markWanted } from './app.js';
import { faceList, dieName, canMelt, matOf, rollDie, boutCopy } from '../dice.js';
import { meltVolume, castNeed, castFor, mixDyes, mixOpen } from '../forge.js';
import { dieEl, dieTip, trickTip, trickWords, drinkTip, cardTip, chipEl, chipTip, cardEl, drinkEl, feltStyle, passEl, keyEl, claimEl, cardRule, cursorPicker } from './parts.js';
import { walletEl, jacketEl } from './gear.js';
import * as D from '../data.js';
import * as R from '../run.js';
import { traitRule } from '../bout.js';
import { planner, loadoutBox, oppPreview } from './prep.js';
import { rollerCard } from './rollercard.js';
import { trickItem as trickListItem } from './trickcard.js';
import { cents } from '../util.js';
import { petName, PET_MAX } from '../dice.js';
import { t } from '../text.js';
import { iconKids } from './icons.js';
import { t as tx } from '../text.js';
import { brandSign } from './brand.js';
import { athleteCard } from './athletecards.js';
import * as AC from '../athletes.js';
import { brandOfRoom } from '../content/brands.js';
import { playRest, restPending, restDone } from './dayrest.js';
import './channels/derive.js'; // (what each game leaves, taken as it is played: SIM-B)

let rerender = () => {};

// Floor plans, in a 900 x 620 space. Each floor lays the same features out differently, after the
// workbook's sketch: stairs up behind the head table, game tables in the middle, shops on one
// wall, the House's book and the Lounge on the other, the way in at the bottom by the dodgy corner.
const mirror = (plan) => Object.fromEntries(Object.entries(plan).map(([k, [x, y, w, hh]]) => [k, [900 - x - w, y, w, hh]]));
const BASEMENT = { dice: [20, 494, 200, 96], stairs: [390, 8, 120, 62], boss: [335, 84, 230, 132], kit: [40, 26, 190, 112], t0: [357, 376, 185, 124], t1: [245, 236, 185, 124], t2: [470, 236, 185, 124],
  smith: [690, 26, 190, 122], trader: [690, 160, 190, 122], exchange: [690, 294, 190, 112], book: [20, 164, 200, 150], lounge: [20, 328, 200, 150], exit: [690, 418, 190, 96], search: [716, 528, 164, 82], entry: [380, 544, 140, 66] };
const PLANS = {
  1: BASEMENT, 2: mirror(BASEMENT),
  3: { dice: [716, 500, 164, 100], smith: [20, 20, 190, 116], trader: [222, 20, 190, 116], exchange: [424, 20, 190, 116], stairs: [760, 14, 120, 62], boss: [656, 92, 224, 140], t1: [124, 176, 185, 124], t2: [344, 176, 185, 124], t0: [244, 340, 185, 124],
    book: [20, 500, 210, 104], lounge: [452, 330, 240, 150], kit: [20, 330, 200, 112], exit: [716, 276, 164, 96], search: [716, 404, 164, 86], entry: [396, 544, 140, 66] },
  4: { dice: [20, 152, 112, 200], stairs: [390, 6, 120, 58], boss: [325, 72, 250, 136], t1: [140, 214, 185, 124], t0: [357, 270, 185, 124], t2: [575, 214, 185, 124], smith: [20, 26, 190, 116], trader: [20, 366, 190, 116], exchange: [690, 26, 190, 116],
    book: [690, 366, 190, 124], lounge: [240, 398, 205, 130], kit: [460, 398, 190, 112], exit: [690, 506, 190, 92], search: [20, 500, 170, 92], entry: [380, 548, 140, 62] },
};
const FLOOR_HUE = { 1: '#7dffb5', 2: '#ff86ea', 3: '#7df3ff', 4: '#ffd76a' };
const at = { floor: 0, k: 'entry' }; // where your Roller is standing
const kindOf = (k) => (/^t\d/.test(k) ? 'table' : k); // (a room's kind: each game table is a table)
function furniture(kind) {
  const s = (cls, n = 1) => Array.from({ length: n }, () => h('i', { class: cls }));
  switch (kind) {
    case 'table': return [h('i', { class: 'felt' }), ...s('seat', 4), h('i', { class: 'opp' })];
    case 'boss': return [h('i', { class: 'dais' }), h('i', { class: 'felt' }), ...s('seat', 4), h('i', { class: 'opp' })];
    case 'smith': return [h('i', { class: 'forge' }), h('i', { class: 'anvil' }, ...iconKids('room:smith', '⚒'))];
    case 'trader': return [...s('shelf', 3), h('i', { class: 'glyph' }, ...iconKids('room:trader', '🃏'))];
    case 'dice': return [...s('shelf', 2), h('i', { class: 'glyph' }, ...iconKids('room:dice', '🎲'))];
    case 'exchange': return [h('i', { class: 'cage' }), h('i', { class: 'glyph' }, ...iconKids('room:exchange', '🪙'))];
    case 'lounge': return [h('i', { class: 'barc' }), ...s('stool', 4), h('i', { class: 'glyph' }, ...iconKids('room:lounge', '🍹'))];
    case 'book': return [...s('screen', 4), h('i', { class: 'glyph' }, ...iconKids('room:book', '🏇'))];
    case 'search': return [h('i', { class: 'lamp' }), h('i', { class: 'glyph' }, ...iconKids('room:search', '🔎'))];
    case 'kit': return [...s('locker', 4), h('i', { class: 'glyph' }, ...iconKids('room:kit', '🎒'))];
    case 'exit': return [h('i', { class: 'door' }), h('i', { class: 'exitsign', text: tx('floor.exit') })];
    default: return [h('i', { class: 'steps' })];
  }
}

export function hubScene(root) {
  playRest(app.run); // (SIM-A the rest of the floor's run, played as the floor opens)
  const run = app.run, fs = run.fs, F = D.FLOORS[run.floor], P = PLANS[run.floor] || BASEMENT;
  delete run.hold; // no bout is being set up here: the whole purse is yours to spend
  const H = hud(F.name, tx('floor.floor-of-4', { floor: run.floor }));
  if (at.floor !== run.floor) { at.floor = run.floor; at.k = 'entry'; }
  const trades = h('div', { class: 'box col floor-trades' }), hover = h('div', { class: 'opp-hover' });
  const news = h('ul', { class: 'news list' }), book = h('div', { class: 'inv list' }), pouch = h('div', { class: 'row wrap hub-pouch' }), hint = h('p', { class: 'sub fade-t' });
  const plan = h('div', { class: 'plan', style: { '--fc': FLOOR_HUE[run.floor] } }, h('div', { class: 'carpet' }));
  const rooms = {}, me = h('div', { class: 'pawn', style: { '--cc': D.CLASSES[run.cls].color }, tip: () => tx('floor.you-click-anywhere-on', { heroName: D.heroName(run.cls, run.roller) }) }, h('i', {}), h('b', { text: tx('floor.you') }));
  const spot = (k) => { const [x, y, w, hh] = P[k]; return { x: x + w / 2 - 15, y: y + hh - 34 }; };
  const stand = (k) => { const p = spot(k); me.style.transform = `translate(${p.x}px, ${p.y}px)`; };
  let walking = false;
  // the Dodgy Corner, searched (and, in developer mode, searched again: the DEV panel's reroll)
  function searchCorner() { const id = R.searchFloor(run, app.meta); if (!id) return toast(t('floor.search.again')); if (id === 'none') { render(); return toast(t('floor.search.nothing')); } if (id === 'bone') { render(); return foundBonePanel(); } if (id === 'ticket') { render(); sfx('chip', { n: 1 }); return toast(t(run.fs.found ? 'floor.search.ticket' : 'floor.search.nothing')); } if (id === 'claim') { render(); const got = run.fs.foundClaim; run.fs.foundClaim = null; return foundClaimPanel(got); } if (run.pendingCard) { render(); return walletFullPanel(); } toast(t('floor.search.found', { card: D.CARDS[id].name })); render(); }
  app.devHooks = { corner: () => { R.devUnsearch(run); searchCorner(); } };
  function visit(k, fn) { if (walking) return; if (at.k === k) return fn(); walking = true; at.k = k; stand(k); me.classList.add('walk'); setTimeout(() => { walking = false; me.classList.remove('walk'); fn(); }, 720); }
  for (const [k, [x, y, w, hh]] of Object.entries(P)) {
    const kind = kindOf(k);
    const el = h('div', { class: `room r-${kind}`, role: 'button', style: { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` } }, h('span', { class: 'furn' }, furniture(kind)), h('b', { class: 'rname' }), h('small', { class: 'rsub' }), h('span', { class: 'tag fade-t' }));
    rooms[k] = el; plan.append(el);
  }
  plan.append(me); stand(at.k);
  // the floor: you on the left (your name plate, large, then your Book and your Pouch), the plan in the middle, the
  // word on the floor on the right
  root.classList.add('on-floor');
  root.append(H.el, h('div', { class: 'page' }, h('div', { class: 'hub' },
    h('div', { class: 'side hub-me' }, nameTag('big'),
      h('div', { class: 'box scroll', style: { flex: '1' } }, h('div', { class: 'row between book-head' }, h('span', { class: 'cap', text: t('floor.yourBook') }), bookBar()), book, h('div', { class: 'row between book-head' }, h('span', { class: 'cap', text: tx('floor.your-pouch') }), pouchBar(() => app.run.dice)), pouch, hint)),
    h('div', { class: 'plan-fit' }, plan),
    h('div', { class: 'side' }, trades, h('div', { class: 'box scroll', style: { flex: '1' } }, h('span', { class: 'cap', text: t('floor.news') }), news)))), hover);
  // the hover over a table: the Roller at it (oppPreview), held beside the plan while the pointer is on the table
  function peek(opp, el) {
    if (!opp) { hover.classList.remove('on'); return; }
    // (the table's own words, the wager and when it opens, under them: the pointer's hover would cover the panel)
    hover.replaceChildren(oppPreview(opp)); const more = h('div', { class: 'opp-hover-more' }); more.innerHTML = el._more?.() || ''; hover.firstChild.append(more);
    const r = el.getBoundingClientRect(), page = root.getBoundingClientRect(), s = root.offsetWidth / page.width || 1;
    const left = (r.left - page.left) * s, right = (r.right - page.left) * s, w = 460;
    hover.style.left = `${right + w + 16 < root.offsetWidth ? right + 12 : Math.max(8, left - w - 12)}px`; hover.style.top = `${Math.max(70, Math.min((r.top - page.top) * s - 40, root.offsetHeight - hover.offsetHeight - 12))}px`;
    hover.classList.add('on');
  }
  // the trades posted on this floor, once you have seen them at the Trader: what each gives and how much of it you hold
  function tradeRows() {
    if (!R.traderSeen(run) || !R.tradesOf(run).some((T) => !T.done)) { trades.style.display = 'none'; return []; }
    trades.style.display = '';
    return [h('span', { class: 'cap', text: tx('floor.trades.hud') }), ...R.tradesOf(run).map((T, i) => { const held = R.tradeHold(run, T).filter(Boolean).length;
      const row = h('div', { class: `col trade-hud ${T.done ? 'done' : ''}` }, h('div', { class: 'row' }, h('i', { class: 'want-tab', text: tx('trade.mark', { n: i + 1 }) }), trickTag(T.prize, run.cls)),
        h('small', { class: held === T.asks.length ? 'good' : 'dim', text: T.done ? tx('floor.trade.done') : tx('floor.trade.held', { n: held, of: T.asks.length }) }));
      row._tip = () => `<b>${tx('floor.trade.n', { n: i + 1 })}</b><p>${T.asks.map((a, k) => `${D.TRICKS[a.id].name}: ${R.tradeHold(run, T)[k] ? tx('floor.trade.ask.held') : tx('floor.trade.ask.missing')}`).join('<br>')}</p>`; row.classList.add('has-tip'); return row; })];
  }

  function tiles() {
    const out = [], buyin = (min) => toast(t('floor.buyin', { min: cents(min) }), 'warn');
    fs.tables.forEach((tb, i) => { const st = R.tableState(run, i);
      const lock = { later: t('floor.table.later'), passed: t('floor.table.passed') }[st], wager = R.wagerOf(run, 'table', i), over = st === 'beaten' || st === 'lost';
      const more = () => `${over ? '' : t('floor.table.wagerTip', { wager: cents(wager), need: cents(R.buyIn(run, 'table', i)), mult: D.TUNING.wager.base })}${lock ? `<p class="bad keep">${lock}</p>` : `<p class="keep">${t(i ? 'floor.table.choiceTip' : 'floor.table.firstTip')}</p>`}`;
      out.push({ k: 't' + i, unseen: !tb.seen, opp: tb.seen ? tb.opp : null, cls: `table ${over ? 'done' : ''} ${lock ? 'locked' : ''}`, ico: '🎴', name: tb.seen ? tb.opp.name : t('floor.table.name', { n: i + 1 }), tag: t('floor.table.tag', { choice: i ? t('floor.table.choice') : '', felt: D.feltOf(tb.felt).name }), felt: tb.felt,
        sub: st === 'beaten' ? t('floor.table.beaten') : st === 'lost' ? t('floor.table.lost') : st === 'passed' ? t('floor.table.packed') : st === 'later' ? t('floor.table.opensAfter') : (tb.seen ? t('floor.table.seen', { cls: D.CLASSES[tb.opp.cls].name, worth: cents(tb.opp.worth), closes: i ? t('floor.table.closesOther') : '' }) : t('floor.table.stranger')) + t('floor.table.wager', { wager: cents(wager) }),
        tip: () => `${tb.seen ? oppTip(tb.opp) : t('floor.table.unknown')}${more()}`,
        more,
        on: () => { if (over) return toast(t('floor.table.closed')); if (lock) return toast(lock, 'warn'); if (!R.canAfford(run, 'table', i)) return buyin(R.buyIn(run, 'table', i)); app.nav.prep('table', i); } }); });
    const b = fs.boss, bossOn = R.bossReady(run), bossOver = R.bossDone(run), allIn = R.allIn('boss');
    out.push({ k: 'boss', opp: bossOn ? b.opp : null, felt: b.felt || 'royal', cls: `boss ${bossOn ? '' : 'locked'} ${bossOver ? 'done' : ''}`, ico: '👑', name: b.opp.name, tag: t('floor.boss.tag'),
      sub: bossOver ? t(b.beaten ? 'floor.boss.beaten' : 'floor.boss.lost') : bossOn ? t(allIn ? 'floor.boss.allIn' : 'floor.boss.open', { worth: cents(b.opp.worth), mult: allIn ? 1 + (D.TUNING.wager.bossMatch ?? 1) : D.TUNING.wager.boss }) : t(R.tablesLeft(run) === 2 ? 'floor.boss.need2' : 'floor.boss.need1'),
      tip: () => (bossOn ? oppTip(b.opp) + (bossOver ? '' : t(allIn ? 'floor.boss.allInTip' : 'floor.boss.wagerTip', { wager: cents(R.wagerOf(run, 'boss')), match: D.TUNING.wager.bossMatch ?? 1 })) : t('floor.boss.hidden', { name: b.opp.name })),
      more: () => (bossOver ? '' : t(allIn ? 'floor.boss.allInTip' : 'floor.boss.wagerTip', { wager: cents(R.wagerOf(run, 'boss')), match: D.TUNING.wager.bossMatch ?? 1 })),
      on: () => { if (bossOver) return toast(t('floor.table.closed')); if (!bossOn) return toast(t('floor.boss.notYet'), 'warn'); if (!R.canAfford(run, 'boss')) return buyin(R.buyIn(run, 'boss')); app.nav.prep('boss', 0); } });
    out.push({ k: 'smith', ico: '⚒️', name: t('floor.smith.name'), sub: t('floor.smith.sub'), tip: t('floor.smith.tip'), on: () => smithPanel() });
    out.push({ k: 'dice', ico: '🎲', name: t('floor.dice.name'), sub: t('floor.dice.sub', { n: R.diceShop(run).length }), tip: t('floor.dice.tip'), on: () => diceShopPanel() });
    out.push({ k: 'trader', ico: '🃏', name: t('floor.trader.name'), sub: t('floor.trader.sub', { n: fs.shop.length }), tag: R.memberOf(run, 'trader') ? t('floor.trader.member') : null, tip: t('floor.trader.tip'), on: () => traderPanel() });
    out.push({ k: 'exchange', ico: '🪙', name: t('floor.exchange.name'), sub: t('floor.exchange.sub', { max: R.maxDenom(run.floor) }), tip: t('floor.exchange.tip'), on: () => exchangePanel() });
    out.push({ k: 'lounge', ico: '🍹', name: t('floor.lounge.name'), sub: t(fs.lounge.happy ? 'floor.lounge.happy' : 'floor.lounge.sub'), tag: run.drink ? `${run.drink.name}` : null, tip: t('floor.lounge.tip'), on: () => loungePanel() });
    const open = R.ticketsHeld(run).length;
    out.push({ k: 'book', ico: '🏇', name: t('floor.book.name'), sub: open ? t('floor.book.riding', { n: open }) : t('floor.book.sub'), tip: t('floor.book.tip'), on: () => bookPanel() });
    out.push({ k: 'search', cls: fs.searched ? 'done' : '', ico: '🔎', name: t('floor.search.name'), sub: t(fs.searched ? 'floor.search.done' : 'floor.search.sub'), tip: t('floor.search.tip'),
      on: () => searchCorner() });
    out.push({ k: 'kit', ico: '🎒', name: t('floor.kit.name'), sub: t('floor.kit.sub', { dice: run.dice.length, tricks: run.tricks.length, cards: run.cards.length }), tip: t('floor.kit.tip'), on: () => kitPanel() });
    out.push({ k: 'exit', cls: 'exit', ico: '🚪', name: t('floor.exit.name'), sub: t('floor.exit.sub'), tip: t('floor.exit.tip'), on: () => exitPanel() });
    const up = t(run.floor < 4 ? 'floor.stairs.up' : 'floor.stairs.lift');
    // the stairs: beaten, the High Roller sends you up from the settlement; played and lost, you walk up from here
    const climb = R.climbAfterLoss(run);
    out.push({ k: 'stairs', cls: climb ? '' : 'locked', name: up, sub: run.floor < 4 ? t('floor.stairs.to', { floor: D.FLOORS[run.floor + 1].name }) : t('floor.stairs.toPenthouse'),
      tip: t('floor.stairs.tip', { name: up }) + (climb ? t('floor.stairs.openTip') : ''),
      on: () => { if (!climb) return toast(t(fs.boss.lost ? 'floor.stairs.crownOnly' : 'floor.stairs.blocked', { boss: fs.boss.opp.name }), 'warn'); R.enterFloor(run, run.floor + 1); app.nav.hub(); } });
    out.push({ k: 'entry', name: t(run.floor > 1 ? 'floor.entry.down' : 'floor.entry.door'), sub: t('floor.entry.sub'), tip: t('floor.entry.tip'),
      on: () => { R.saveRun(run); toast(t('floor.entry.saved')); app.nav.title(); } });
    return out.filter((x) => !D.TUNING.rooms[x.k] || D.TUNING.rooms[x.k].includes(run.floor)); // rooms the tuner keeps off this floor
  }
  function render() {
    H.update();
    const live = tiles(); for (const [k, el] of Object.entries(rooms)) el.style.display = D.TUNING.rooms[k] && !live.some((x) => x.k === k) ? 'none' : '';
    for (const t of live) { const el = rooms[t.k]; if (!el) continue;
      for (const c of ['done', 'locked']) el.classList.toggle(c, (t.cls || '').split(' ').includes(c));
      const [, nm, sub, tag] = el.children, brand = brandOfRoom(kindOf(t.k)); // (a shop's name is its brand's neon sign: content/brands.js)
      if (brand) { if (!nm.firstChild?.classList?.contains('brand-sign')) { nm.replaceChildren(brandSign(brand)); nm.classList.add('branded'); el.classList.add('branded'); } } else swapText(nm, t.name); swapText(sub, t.sub); if (t.tag) tag.textContent = t.tag; tag.style.opacity = t.tag ? 1 : 0;
      if (t.felt) for (const [p, v] of Object.entries(feltStyle(t.felt))) el.style.setProperty(p, v);
      el.classList.toggle('unseen', !!t.unseen); el.onclick = () => visit(t.k, t.on); el._tip = t.opp ? null : t.tip; el.classList.toggle('has-tip', !t.opp); el._more = t.opp ? t.more : null;
      // a table with someone you can see at it: on hover, them as they will sit down (their sign and gear, how they
      // stake their position, their numbers, Book and dice), trades' tricks ringed
      el.onmouseenter = t.opp ? () => peek(t.opp, el) : null; el.onmouseleave = t.opp ? () => peek(null) : null; }
    trades.replaceChildren(...tradeRows());
    syncList(news, run.news.slice(-7).map((text, i) => ({ text, k: run.news.length - Math.min(7, run.news.length) + i })).reverse(), (n) => n.k, (n) => h('li', { text: n.text }));
    syncList(book, bookView(run.tricks), (t) => t.uid + ':' + D.qOf(t) + ':' + D.condOf(t), (t) => trickTag(t, run.cls), (e, t) => markWanted(e, t.id));
    // your dice: point at one for what it is, click it to hold it up close
    syncList(pouch, pouchView(run.dice), (d) => d.id + ':' + faceList(d).join(), (d) => { const el = dieEl(d); el._tip = () => dieTip(d); el.classList.add('has-tip'); el.addEventListener('click', () => holdUp(el)); return el; });
    swapText(hint, R.brokeHint(run) || t('floor.pouchHint', { dice: diceSummary(run.dice) }));
    R.saveRun(run);
  }
  rerender = render; render(); onBook(book, () => render()); onPouch(pouch, () => render());
  // (the Book's shows are made while you are on the floor, a slice at a time, so its wall comes on as you walk in)
  if (!D.TUNING.rooms.book || D.TUNING.rooms.book.includes(run.floor)) setTimeout(() => { if (root.isConnected) warmBook(run); }, 1200);
  listenWhile(root, document, 'rp:dev', () => render()); // developer mode changed the run
  // no game left here that the purse covers: the House shows you the door (sell something first if you can)
  if (R.stranded(run)) setTimeout(() => { if (app.run === run && R.stranded(run)) doorPanel(); }, 900);
  if (run.pendingCard) setTimeout(() => { if (app.run === run && run.pendingCard) walletFullPanel(); }, 700);
}

// ---------- panels ----------
// a panel's heading, its purse and Done; for a shop (room), developer mode's row too (free prices, restock), which
// opens the shop again on what it changed
// (a shop heads its panel with its brand's sign: brand, or the room's own)
const head = (title, sub, room, brand = brandOfRoom(room)) => h('div', { style: { marginBottom: '12px' } }, h('div', { class: 'row between' }, h('div', {}, brand ? brandSign(brand, 'panel-brand') : null, h('h2', { class: brand ? 'panel-brand-name' : '', text: title }), h('p', { class: 'sub', text: sub })),
  h('div', { class: 'row' }, purseEl(), btn(tx('floor.done'), () => closePanel(), null, 'small'))),
  room ? giftRow(room) : null, room ? devShopRow(room, () => { closePanel(true); SHOPS[room](); rerender(); }) : null);
// a gift card you hold for this shop: traded here for its gift (docs: OPEN-QUESTIONS 6)
const ROOM_SHOP = { smith: 'diesmith', dice: 'dice', trader: 'trader', exchange: 'exchange', lounge: 'lounge' };
function giftRow(room) {
  const run = app.run, ids = run && ROOM_SHOP[room] ? R.giftsAt(run, ROOM_SHOP[room]) : []; if (!ids.length) return null;
  return h('div', { class: 'col gift-row' }, ...ids.map((id) => h('div', { class: 'row between box' }, h('span', { class: 'row' }, cardEl(id), h('span', { text: D.CARDS[id].text })),
    btn(tx('floor.gift.trade'), () => { if (R.redeemGift(run, id)) { sfx('earn', 0, { n: 10 }); toast(tx('floor.gift.done', { name: D.CARDS[id].name })); closePanel(true); SHOPS[room](); rerender(); } }, null, 'go small'))));
}
let purseNum = null;
function purseEl() { purseNum = h('b', { class: 'num gold-t' }); tween(purseNum, app.run.purse, cents); return h('span', { class: 'stat' }, h('em', { text: tx('result.purse') }), purseNum); }
function after(render) { return () => { render(); if (purseNum) tween(purseNum, app.run.purse, cents); rerender(); }; }
const item = (cls = '') => h('div', { class: `item ${cls}` }, h('div', { class: 'main' }, h('b', {}), h('small', {})), h('span', { class: 'price' }));
const setItem = (el, name, sub, price) => { el.querySelector('.main b').innerHTML = name; el.querySelector('.main small').innerHTML = sub; el.querySelector('.price').textContent = price ?? ''; };
// how many of a thing a shop has left, beside its name; and a row's state: locked when not sold here or sold out, its
// button off when you cannot pay
const leftTag = (n) => `<span class="left dim">${tx('shop.left', { n })}</span>`;
// a shop price as shown: in cents, or what makes it free (a coupon in your ticket fold, a full punch card)
const costTag = (shop, item, cost) => (cost ? cents(cost) : tx(R.freeBy(app.run, shop, item) === 'coupon' ? 'floor.free-coupon' : 'floor.free-punch-card'));
const stocked = (el, open, n, cost) => { el.classList.toggle('locked', !open || n <= 0); el.lastChild.classList.toggle('off', !open || n <= 0 || app.run.purse < cost); };
function tryDo(ok, el, msg) { if (!ok) { toast(msg || tx('shop.cantAfford'), 'warn'); if (el) pulse(el, 'shake'); } return ok; }

// the shops by room, for developer mode to open again after a restock
const SHOPS = { smith: () => smithPanel(), dice: () => diceShopPanel(), trader: () => traderPanel(), exchange: () => exchangePanel(), lounge: () => loungePanel(), book: () => bookPanel() };
function smithPanel() {
  const run = app.run; let type = 'd6', melt = [], dyes = [], last = null;
  const sizes = h('div', { class: 'row wrap' }), pouch = h('div', { class: 'dicebox list' }), volume = h('p', { class: 'sub' }), castLine = h('p', {});
  const dyeBox = h('div', { class: 'row wrap' }), chosen = h('div', { class: 'row wrap' }), rollLine = h('p', { class: 'sub' }), go = h('div', { class: 'items list' }), result = h('div', { class: 'forge-log' });
  const done = after(render);
  const pouchEl = new Map(); let curCast = null; // the cast as last shown, for the dye buttons
  const meltDice = () => melt.map((id) => run.dice.find((d) => d.id === id)).filter(Boolean);
  function render() {
    melt = melt.filter((id) => run.dice.some((d) => d.id === id));
    syncList(sizes, D.COMPLEXITY, (t) => t, (t) => { const el = btn('', () => { type = t; render(); }, null, 'small'); el.append(dieEl({ type: t })); return guided(el, 'btn:cast'); },
      (el, t) => { el.classList.toggle('on', t === type); el.classList.toggle('off', run.floor < R.forgeFloor(t)); el._tip = () => tx('floor.cast-a-needs-melted', { t, castNeed: castNeed(t), forgeCost: cents(R.forgeCost(run, t)), v: run.floor < R.forgeFloor(t) ? tx('floor.from-floor', { forgeFloor: R.forgeFloor(t) }) : '' }); el.classList.add('has-tip'); });
    syncList(pouch, run.dice, (d) => d.id + ':' + faceList(d).join(), (d) => { const el = dieEl(d); pouchEl.set(d.id, el);
      el.onclick = () => { if (!canMelt(d)) return toast(tx('floor.dice-cannot-be-melted', { name: D.MATERIALS[d.mat].name }), 'warn'); melt = melt.includes(d.id) ? melt.filter((x) => x !== d.id) : [...melt, d.id]; render(); };
      el._tip = () => dieTip(d, canMelt(d) ? tx('floor.melts-to-volume-click', { meltVolume: meltVolume([d]) }) : tx('floor.it-cannot-be-melted')); el.classList.add('has-tip'); return el; },
    (el, d) => { el.classList.toggle('sel', melt.includes(d.id)); el.classList.toggle('off', !canMelt(d)); });
    const md = meltDice(), vol = meltVolume(md), need = castNeed(type), ck = md.length ? castFor(md.map(matOf)) : null;
    swapText(volume, md.length ? tx('floor.melting-volume-of-the', { diceSummary: diceSummary(md), vol, need, type }) : tx('floor.pick-dice-to-melt', { type, need }));
    const plan = R.forgePlanFor(run, type, melt, dyes), C = ck && D.CASTS[ck], U = D.MELT.unlock; curCast = C;
    castLine.innerHTML = C ? `<span class="k">${C.name}</span> ${C.text} <span class="dim">${t(C.needs ? 'smith.cast.rolls.diamond' : 'smith.cast.rolls', { type, mats: C.mats.map((m) => D.MATERIALS[m].name).join(' + ') })}</span>`
      : `<span class="dim">${t('smith.cast.how')}</span>`;
    castLine.append(h('span', { class: 'dim', html: ` ${t('smith.unlocks', { mix: U.mix, complex: U.complex })}${mixOpen('mix', run.floor) ? '' : ` ${t('smith.unlocks.notYet')}`}` }));
    const primaries = Object.keys(D.DYES).filter((k) => !D.DYES[k].from), mixes = Object.keys(D.DYES).filter((k) => D.DYES[k].from);
    const mixTip = (k) => mixes.filter((m) => D.DYES[m].from.includes(k)).map((m) => t('smith.dye.mixes', { other: D.DYES[D.DYES[m].from.find((x) => x !== k)].name, mix: D.DYES[m].name, text: D.DYES[m].text })).join('');
    syncList(dyeBox, primaries, (k) => k, (k) => btn(D.DYES[k].name, () => { const C = curCast, cap = C?.needs ? C.needs.length * 2 : D.MELT.maxDyes; if ((C?.needs ? dyes.length + 1 : mixDyes([...dyes, k], mixOpen('mix', run.floor)).length) > cap) return toast(t(C?.needs ? 'smith.dye.diamond' : 'smith.dye.full', { n: D.MELT.maxDyes }), 'warn'); dyes = [...dyes, k]; render(); },
      () => `<b>${D.DYES[k].name}</b><p>${D.DYES[k].text}</p>${mixTip(k)}<p class="dim">${t('smith.dye.rolls', { n: D.DYES[k].dice, price: cents(D.DYES[k].price) })}</p>`, 'small dye'), (el, k) => el.style.setProperty('--dye', D.DYES[k].color));
    // what the chosen primaries play as: mixes where two different ones meet
    const played = mixDyes(dyes, mixOpen('mix', run.floor));
    syncList(chosen, played.map((k, i) => ({ k, i })), (x) => x.i + ':' + x.k, (x) => btn(`${D.DYES[x.k].name} ✕`, () => { const take = D.DYES[x.k].from || [x.k]; for (const k of take) { const j = dyes.lastIndexOf(k); if (j >= 0) dyes.splice(j, 1); } dyes = [...dyes]; render(); },
      () => `<b>${D.DYES[x.k].name}</b><p>${D.DYES[x.k].text}</p>${D.DYES[x.k].from ? `<p class="dim">${t('smith.dye.mixed', { a: D.DYES[D.DYES[x.k].from[0]].name, b: D.DYES[D.DYES[x.k].from[1]].name })}</p>` : ''}<p class="dim">${t('smith.dye.remove')}</p>`, 'small dye on'), (el, x) => el.style.setProperty('--dye', D.DYES[x.k].color));
    // the dice the cast rolls, from the pouch
    const rolled = plan.rolled.filter(Boolean), short = plan.reqs.filter((_, i) => !plan.rolled[i]);
    rollLine.innerHTML = !D.MELT.castFromPouch || !plan.reqs.length ? '' : short.length ? t('smith.rolls.short', { type, need: plan.reqs.map((q) => (q.mat ? D.MATERIALS[q.mat].name : t('smith.rolls.any'))).join(', '), missing: short.map((q) => (q.mat ? D.MATERIALS[q.mat].name : t('smith.rolls.any'))).join(', ') })
      : t('smith.rolls', { n: plan.reqs.length, type, dice: diceSummary(rolled) });
    for (const el of pouch.children) el.classList.toggle('rolls', rolled.some((d) => el === pouchEl.get(d.id)));
    const why = R.forgeWhy(run, type, melt, dyes), cost = R.forgeCost(run, type, dyes);
    const acts = [{ k: 'forge', name: tx('floor.cast-a', { type }), sub: why ? `<span class="bad">${why}</span>` : tx('floor.melts', { diceSummary: diceSummary(md), v: played.length ? tx('floor.with', { join: played.map((k) => D.DYES[k].name).join(', ') }) : '' }), price: costTag('diesmith', type, cost), label: tx('floor.forge'), off: !!why,
      go: () => { const r = R.forge(run, type, melt, dyes); if (!r) return toast(why || tx('floor.the-diesmith-cannot-cast'), 'warn'); last = r; melt = []; dyes = []; } }];
    if (!why && rolled.length) acts[0].sub += ` ${t('smith.rolls.lost', { dice: diceSummary(rolled) })}`;
    if (melt.length === 1) { const d = run.dice.find((x) => x.id === melt[0]); acts.push({ k: 'sell', name: tx('floor.sell-this', { dieName: dieName(d) }), sub: tx('floor.the-diesmith-pays-in'), price: `+${cents(R.dieSellValue(d))}`, label: tx('floor.sell'), go: () => { tryDo(R.sellDie(run, d.id), null, tx('floor.keep-at-least-one')); melt = []; } }); }
    syncList(go, acts, (a) => a.k, (a) => { const el = item(); el.append(btn(a.label, () => { el._go(); done(); }, null, 'small')); return el; }, (el, a) => { setItem(el, a.name, a.sub, a.price); el._go = a.go; el.lastChild.classList.toggle('off', !!a.off); });
    result.replaceChildren(...(last ? [h('span', { class: 'cap', text: tx('floor.fresh-from-the-forge') }), h('div', { class: 'row' }, dieEl(last.die), h('b', { text: `${dieName(last.die)}: ${faceList(last.die).join(' ')}` })),
      nameField(run, last.die, () => {}),
      ...last.log.map((l) => h('p', { class: l.missed ? 'dim' : '', html: tx('floor.rolled', { name: l.name, join: l.rolls.join(', '), text: l.text, join2: l.after.join(' ') }) }))] : []));
  }
  render();
  openPanel(h('div', {}, head('Diesmith', tx('floor.melts-your-dice-down'), 'smith'),
    h('div', { class: 'cols2' },
      h('div', {}, h('span', { class: 'cap', text: tx('floor.size-to-cast') }), sizes, h('span', { class: 'cap', text: tx('floor.your-pouch-pick-dice') }), pouch, volume, castLine),
      h('div', {}, h('span', { class: 'cap', text: t('smith.dyes', { n: D.MELT.maxDyes }) }), dyeBox, chosen, rollLine, go, result))), { wide: true });
}

// a Bone die bought: it was rolled there and then, its trait set on the face it came up; it is held up to see
function boneSet(got) { toast(tx('floor.bone-rolled', { name: dieName(got.die), n: got.rolled }), 'good');
  requestAnimationFrame(() => { const el = [...document.querySelectorAll('.die')].find((x) => x._die?.id === got.die.id); if (el) holdUp(el); }); }
function diceShopPanel() {
  const run = app.run, shelf = h('div', { class: 'items list' }), done = after(render);
  function render() {
    syncList(shelf, R.diceShop(run), (it) => it.key, (it) => { const el = item(it.die.mat === 'bone' ? 'bone' : '');
      el.append(btn(tx('shop.buy'), () => { const got = R.buyShopDie(run, it.key); tryDo(got, el); if (got?.rolled != null) boneSet(got); done(); }, null, 'small')); el.prepend(dieEl(it.die)); el._tip = () => dieTip(it.die); el.classList.add('has-tip'); return el; },
    (el, it) => { const B = it.die.bone && D.BONE[it.die.bone];
      setItem(el, `${dieName(it.die)}${(it.die.dyes || []).map((k) => ` <span class="dim">· ${D.DYES[k]?.name || k}</span>`).join('')} ${`<span class="left dim">${tx('shop.left', { n: it.left ?? 1 })}</span>`}`, B ? tx(it.die.unset ? 'floor.bone-unset' : 'floor.cannot-be-melted-or', { join: faceList(it.die).join(' '), upgradeText: D.upgradeText(B.up) }) : `${faceList(it.die).join(' ')} <span class="dim">${(it.die.dyes || []).map((k) => D.DYES[k]?.text || '').join(' ')} ${D.MATERIALS[it.die.mat].text}</span>`, costTag('dice', it.die.type, R.dieCost(run, it)));
      el.lastChild.classList.toggle('off', run.purse < R.dieCost(run, it)); });
    if (!R.diceShop(run).length) syncList(shelf, [{ k: 0 }], (x) => x.k, () => h('p', { class: 'sub', text: tx('floor.sold-out-until-the') }));
  }
  render();
  openPanel(h('div', {}, head(tx('tuner.rooms.dice'), tx('floor.plain-dice-in-glass'), 'dice'), shelf));
}

function trickItem(run, getT) {
  const el = item(); el._tip = () => trickTip(getT(el), run.cls); el.classList.add('has-tip'); return el;
}
const trickLine = (t) => { const def = D.defOf(t); return [trickListItem(t).outerHTML, `${D.TYPES[def.type].name} · ${def.cls ? D.CLASSES[def.cls].name : tx('maker.anyClass')} · ${def.count}${def.die} · ${D.CONDITIONS[D.condOf(t)].name}`]; };
// a shop row showing trick `t`: its type's colour, and → [its name, its line of detail]
const showTrick = (el, t) => { el._t = t; el.style.setProperty('--tc', D.TYPES[D.TRICKS[t.id].type].color); return trickLine(t); };
function traderPanel() {
  R.sawTrader(app.run); rerender?.(); // (the trades' marks show from now on this floor)
  const run = app.run, fs = run.fs;
  const shelf = h('div', { class: 'items list' }), mine = h('div', { class: 'items list' }), secret = h('div', { class: 'items list' }), secretWrap = h('div', { class: 'fade-t' }, h('span', { class: 'cap', text: tx('floor.secret-shelf-the-trader') }), secret);
  const restockBtn = btn('', () => { tryDo(R.restock(run), restockBtn); done(); }, tx('floor.restock-clears-the-shelf'), 'small');
  const packs = h('div', { class: 'items list' }), pulled = h('div', { class: 'items list' }), pulledWrap = h('div', { class: 'fade-t' }, h('span', { class: 'cap', text: tx('floor.your-last-pack-now') }), pulled);
  const trades = h('div', { class: 'col trades' });
  const done = after(render);
  // a posted trade: the trick it gives, what it asks for and where each is, the fee, and Trade
  function tradeEl(T, n) {
    const hold = R.tradeHold(run, T), cost = R.tradeCost(run, T), need = hold.filter((x) => !x).length;
    const where = (a, i) => { const st = R.askState(run, T, i);
      if (st === 'held') return [st, tx('floor.trade.ask.held')]; if (st === 'gone') return [st, tx('floor.trade.ask.gone')];
      if (st === 'pack') return [st, tx('floor.trade.ask.pack', { name: D.PACKS[a.q].name })];
      return [st, a.k === 'boss' ? tx('floor.trade.ask.boss', { name: fs.boss.opp.name }) : tx('floor.trade.ask.table', { name: fs.tables[a.k].opp.name, n: a.k + 1 })]; };
    const go = btn(T.done ? tx('floor.trade.done') : tx('floor.trade.go'), () => { if (tryDo(R.doTrade(run, T.key), go, need ? tx('floor.trade.need', { n: need }) : null)) sfx('earn', 0, { n: cost }); done(); }, null, 'small go');
    go.classList.toggle('off', T.done || !R.tradeReady(run, T));
    return h('div', { class: `trade ${T.done ? 'done' : ''}` },
      h('div', { class: 'row between' }, h('span', { class: 'cap', text: tx('floor.trade.n', { n }) }), h('span', { class: 'row' }, h('b', { class: 'num gold-t', text: cents(cost) }), go)),
      h('div', { class: 'row trade-prize' }, trickTag(T.prize, run.cls), h('span', { class: 'dim', text: tx('floor.trade.for') })),
      h('div', { class: 'row wrap trade-asks' }, ...T.asks.map((a, i) => { const [st, label] = where(a, i), x = hold[i] || { id: a.id, wear: D.WEAR.mint, rar: 'basic' };
        return h('span', { class: `trade-ask ${st}` }, trickTag(x, run.cls), h('small', { text: label })); })));
  }
  function render() {
    const posted = R.tradesOf(run);
    trades.replaceChildren(...(posted.length ? posted.map((T, i) => tradeEl(T, i + 1)) : [h('span', { class: 'dim', text: tx('floor.trades.none') })]));
    syncList(shelf, fs.shop, (it) => it.key, (it) => { const el = trickItem(run, (e) => e._t); el.append(btn(tx('shop.buy'), () => { tryDo(R.buyTrick(run, it.key), el); done(); }, null, 'small')); return el; },
      (el, it) => { const [n, s] = showTrick(el, it.trick); const cost = R.price(run, 'trader', it.cost, it.trick.id); setItem(el, `${n} ${leftTag(it.left ?? 1)}`, s, costTag('trader', it.trick.id, cost)); el.lastChild.classList.toggle('off', run.purse < cost); });
    syncList(mine, bookView(run.tricks), (t) => t.uid, (t) => { const el = trickItem(run, (e) => e._t);
      el.append(btn(tx('floor.offer'), () => { if (!R.offersLeft(run)) return tryDo(false, el, tx('floor.offer.used')); offerPanel(el._t.uid); },
        () => tx('floor.offer.tip', { n: R.offerCount(run), fee: cents(R.price(run, 'trader', D.perFloor(D.SHOPS.trader.offerFee, run.floor, 100))), left: R.offersLeft(run) }), 'small'));
      el.append(btn(tx('floor.sell'), () => { const poor = !R.canSell(el._t); tryDo(poor ? R.trashTrick(run, t.uid) : R.sellTrick(run, t.uid), el, tx('floor.keep-at-least-one-2')); done(); },
        () => (R.canSell(el._t) ? `<b>Sell</b><p>${cents(R.trickValue(run, el._t))}: ${D.CONDITIONS[D.condOf(el._t)].name} sells at ${Math.round(D.CONDITIONS[D.condOf(el._t)].sell * 100)}% of its price.</p>` : tx('floor.trash-poor-tricks-cannot')), 'small danger')); return el; },
      (el, t) => { const [n, s] = showTrick(el, t), sells = R.canSell(t);
        setItem(el, n, s, sells ? `sells ${cents(R.trickValue(run, t))}` : 'Poor'); swapText(el.lastChild, sells ? 'Sell' : 'Trash'); el.lastChild.classList.toggle('off', run.tricks.length <= 1); el.lastChild.previousSibling.classList.toggle('off', !R.offersLeft(run)); });
    syncList(packs, D.PACKS.slice(1), (P) => P.q, (P) => { const el = item(); el.append(btn(tx('floor.open'), () => { const got = R.buyPack(run, P.q); tryDo(got, el, !R.packOpen(run, P.q) ? tx('floor.sold-from-floor', { floor: P.floor }) : null); done(); if (got) openPack(P.q, got, run.cls).then(() => rerender()); }, null, 'small'));
      el._tip = () => tx('floor.foil-pack-five-tricks', { name: P.name, QNAME: D.QNAME[P.q] }); el.classList.add('has-tip'); return el; },
      (el, P) => { const open = R.packOpen(run, P.q), n = R.packLeft(run, P.q); setItem(el, `${P.name} <span class="dim">· foil pack</span>${open ? ` ${leftTag(n)}` : ''}`, `Five ${D.QNAME[P.q]} tricks, Mint, one rarer`, !open ? `floor ${P.floor}` : n > 0 ? costTag('trader', `pack:${P.q}`, R.packCost(run, P.q)) : tx('shop.soldOut'));
        stocked(el, open, n, R.packCost(run, P.q)); });
    const got = fs.pack ? fs.pack.uids.map((u) => run.tricks.find((t) => t.uid === u)).filter(Boolean) : [];
    pulledWrap.classList.toggle('gone', !got.length);
    syncList(pulled, got, (t) => t.uid, (t) => { const el = trickItem(run, (e) => e._t); return el; },
      (el, t) => { const [n, s] = showTrick(el, t); setItem(el, n, s, D.CONDITIONS[D.condOf(t)].name); });
    const member = R.memberOf(run, 'trader'); secretWrap.classList.toggle('gone', !member);
    if (member) syncList(secret, R.secretShelf(run), (it) => it.key, (it) => { const el = item(); el.append(btn(tx('shop.buy'), () => { tryDo(R.buySecret(run, it.key), el); done(); }, null, 'small')); if (it.trick) { el._tip = () => trickTip(it.trick, run.cls); el.classList.add('has-tip'); } return el; },
      (el, it) => { if (it.die) setItem(el, `1${it.die}`, 'A rare die.', cents(it.cost)); else { const [n, s] = trickLine(it.trick); setItem(el, n, s, cents(it.cost)); } el.lastChild.classList.toggle('off', run.purse < it.cost); });
    swapText(restockBtn, tx('floor.restock', { restockCost: cents(R.restockCost(run)) })); restockBtn.classList.toggle('off', run.purse < R.restockCost(run));
  }
  render(); onBook(mine, render);
  openPanel(h('div', {}, head(tx('tuner.rooms.trader'), tx('floor.tricks-that-match-your'), 'trader'),
    h('div', { class: 'cols2' }, h('div', { class: 'col' }, h('span', { class: 'cap', text: tx('floor.trades') }), trades, h('div', { class: 'row between' }, h('span', { class: 'cap', text: tx('floor.on-the-shelf-5', { bought: fs.bought }) }), restockBtn), shelf, h('span', { class: 'cap', text: tx('floor.foil-packs-better-sets') }), packs, pulledWrap, secretWrap), h('div', { class: 'col' }, h('div', { class: 'row between book-head' }, h('span', { class: 'cap', text: tx('floor.your-book') }), bookBar()), mine))), { wide: true });
}

// The Offer: one of your tricks handed in for one of the better ones laid out (or backed out of, for nothing)
function offerPanel(uid) {
  const run = app.run, give = run.tricks.find((x) => x.uid === uid); if (!give) return;
  const offers = R.offerFor(run, uid), back = () => { closePanel(true); traderPanel(); };
  const rows = offers.map((o, k) => { const cost = R.offerCost(run, o), take = btn(tx('floor.offer.take'), () => { if (tryDo(R.takeOffer(run, uid, k), take)) { sfx('earn', 0, { n: cost }); back(); rerender(); } }, null, 'small go');
    take.classList.toggle('off', run.purse < cost);
    return h('div', { class: 'row between offer-row' }, trickTag(o.trick, run.cls), h('span', { class: 'row' }, h('b', { class: 'num gold-t', text: cents(cost) }), take)); });
  openPanel(h('div', { class: 'col' }, head(tx('floor.offer.head', { name: D.TRICKS[give.id].name }), tx('floor.offer.sub'), null, brandOfRoom('trader')),
    h('span', { class: 'cap', text: tx('floor.offer.head', { name: D.TRICKS[give.id].name }) }), h('div', { class: 'row' }, trickTag(give, run.cls)),
    h('div', { class: 'col offers' }, ...(rows.length ? rows : [h('span', { class: 'dim', text: tx('floor.offer.none') })])),
    h('div', { class: 'row' }, btn(tx('floor.offer.back'), back))), { modal: true });
}

function exchangePanel() {
  const run = app.run, list = h('div', { class: 'items list' });
  const done = after(render);
  const ids = D.SHOP_IDS().sort((a, b) => D.SHOP_CHIPS[a].tier - D.SHOP_CHIPS[b].tier); // effect chips made by tricks, tilts or bees are not sold
  function render() {
    syncList(list, ids, (k) => k, (k) => { const el = item(); el.prepend(chipEl({ kind: 'std', value: 1, resist: k })); el.append(btn(tx('shop.buy'), () => { tryDo(R.buyShopChip(run, k), el, !R.shopChipOpen(run, k) ? tx('floor.sold-from-floor-2', { shopFloor: D.shopFloor(k) }) : null); done(); }, null, 'small')); el._tip = () => chipTip({ kind: 'std', value: 1, resist: k }) + (R.shopChipOpen(run, k) ? '' : tx('floor.sold-from-floor-3', { shopFloor: D.shopFloor(k) })); el.classList.add('has-tip'); return el; },
      (el, k) => { const X = D.SHOP_CHIPS[k], T = D.CHIP_TIERS[X.tier], open = R.shopChipOpen(run, k);
        const n = R.chipLeft(run, k), cost = R.chipCost(run, k);
        setItem(el, `${X.name} <span class="tier" style="--tc:${T.color}">${T.name}</span> <span class="dim">· you own ${R.owned(run, k)}</span>${open ? ` ${leftTag(n)}` : ''}`, D.shopText(k), !open ? (X.members && !R.memberOf(run, 'exchange') ? tx('shop.membersOnly') : `floor ${Math.max(1, D.shopFloor(k) - R.earlyAt(run, 'exchange'))}`) : n > 0 ? costTag('exchange', k, cost) : tx('shop.soldOut'));
        stocked(el, open, n, cost); });
  }
  render();
  openPanel(h('div', {}, head(tx('tuner.rooms.exchange'), tx('floor.your-purse-is-changed'), 'exchange'),
    h('span', { class: 'cap', text: tx('floor.standard-chips-on-this') }),
    h('div', { class: 'row wrap', style: { margin: '8px 0 14px' } }, D.DENOMS.map((d) => h('div', { class: `box row ${run.floor < d.floor ? 'off' : ''}`, tip: () => `${chipTip({ kind: 'std', value: d.value })}${run.floor < d.floor ? `<p class="bad">${d.floor >= D.ASCENT_FLOOR ? tx('floor.dealt-in-the-paradise') : tx('floor.dealt-from-floor', { floor: d.floor })}</p>` : ''}` }, chipEl({ kind: 'std', value: d.value }), h('span', {}, `${d.value}¢`, h('small', { class: 'dim', text: run.floor < d.floor ? `  floor ${d.floor}` : '' }))))),
    h('p', { class: 'sub', style: { marginBottom: '12px' }, text: tx('floor.a-big-chip-pays') }),
    h('span', { class: 'cap', guide: 'shop:tiers', tip: tx('floor.shop-chip-tiers-priced', { join: D.CHIP_TIERS.slice(1).map((t) => `${t.name} ${cents(t.price)}${t.floor > 1 ? tx('floor.floor', { floor: t.floor }) : ''}`).join(' · ') }), text: tx('floor.shop-chips-deployed-at') }), list), { wide: true });
}

function loungePanel() {
  const run = app.run, L = run.fs.lounge, list = h('div', { class: 'items list' }), mine = h('p', { class: 'sub fade-t' }), refill = h('div', { class: 'items list' });
  const done = after(render);
  function render() {
    syncList(list, L.drinks, (d) => d.id, (d) => { const el = item(); el._tip = () => drinkTip(d); el.classList.add('has-tip');
      el.append(btn(tx('shop.buy'), () => { tryDo(R.buyDrink(run, d.id), el); done(); }, null, 'small'),
        btn(tx('floor.play-for-it'), () => { if (L.challenged) return toast(tx('floor.the-barfly-has-had'), 'warn'); if (run.purse < R.price(run, 'lounge', d.cost)) return toast(tx('floor.you-must-be-able'), 'warn'); closePanel(true); app.nav.lounge(d.id); },
          () => tx('floor.bar-bout-against-a', { name: L.challenger.name, oppTip: oppTip(L.challenger) }), 'small')); return el; },
      (el, d) => { const cost = R.drinkCost(run, d), n = R.drinkLeft(run, d); setItem(el, `${d.name} <span class="dim">${d.verb}</span> ${`<span class="left dim">${tx('shop.left', { n: n })}</span>`}`, `${Object.entries(d.mods).map(([k, n]) => `+${n} ${D.STATS[k].name}`).join(', ')} per sip · ${d.sips} sips`, !R.drinkOpen(run, d) ? tx('shop.membersOnly') : costTag('lounge', d.id, cost));
        el.children[2].classList.toggle('off', !R.drinkOpen(run, d) || n <= 0 || run.purse < cost); el.children[3].classList.toggle('off', L.challenged); });
    swapText(mine, run.drink ? tx('floor.in-your-hand-left', { name: run.drink.name, sips: run.drink.sips }) : tx('floor.you-are-not-carrying'));
    // (a refill of the drink in your hand, if the lounge pours it: its own price, from that drink's stock)
    const d = R.refillable(run); if (!d) { refill.replaceChildren(); return; }
    const el = refill.firstChild || item(), cost = R.refillCost(run, d), n = R.drinkLeft(run, d);
    if (!refill.firstChild) { el.append(btn(tx('shop.buy'), () => { const dd = R.refillable(run); tryDo(R.refillDrink(run), el, dd && R.drinkLeft(run, dd) <= 0 ? tx('floor.refill-out') : null); done(); }, null, 'small')); refill.append(el); }
    setItem(el, `${tx('floor.refill', { name: d.name })} <span class="left dim">${tx('shop.left', { n })}</span>`, tx('floor.refill-sub', { sips: run.drink.max }), costTag('lounge', `refill:${d.id}`, cost));
    el.lastChild.classList.toggle('off', n <= 0 || run.purse < cost);
  }
  render();
  openPanel(h('div', {}, head('Lounge', L.happy ? tx('floor.happy-hour-everything-is') : tx('floor.loosen-up-before-your'), 'lounge'), loungeScreens(run), list, refill, mine), { wide: true });
}

// The Sports Book (docs/BOOKIE.md, BK-16, BK-17): a wall of TVs, one per game on offer, all on, each showing what its
// sport has on until a ticket goes on it. The wall is only for watching: on it, Done, the Big board and the sets
// (click one to hold it up close; a game you hold a ticket on comes up with the ticket out). Every bet goes through the
// big board, one game at a time: that game's set in frame beside its board, every line and prop it takes, the stake,
// plain ticket or parlay (its legs carried from game to game as you step through them), and the tickets you hold on it,
// Checked there once it is over. Games your tickets need from earlier floors are on the big board too, to check.
// An Athlete Pack at the counter (docs/ATHLETE-CARDS.md): a foil pack of the season's set, torn open as a trick pack is
// (ui/foilpack.js), five cards inside, the chase card at the back, each new one marked
// AC-9 a pack for each sport: its own collection's cards only, its own colourway
function packBtn() {
  const run = app.run, cost = R.athletePackPrice(run), season = R.cardSeason(), sports = R.athleteSet().collections.map((c) => c.sport);
  const one = (sport) => { const name = D.SPORTS.find((x) => x.id === sport)?.name ?? sport;
    const b = btn(name, async () => {
      const before = new Set(Object.keys(AC.collection().have).filter((k) => AC.owned(k) > 0)), got = R.buyAthletePack(run, sport);
      if (!got) return tryDo(false, b, tx('book.athletePack.short'));
      sfx('earn', 0, { n: cost }); hud(); closePanel(true);
      await openPack(1, got, run.cls, { pack: AC.packOf(season, sport), done: tx('book.athletePack.done'), fanned: tx('book.athletePack.fanned'), spread: 150, card: (c) => { const e = athleteCard(c, 1); if (!before.has(c.id)) e.append(h('i', { class: 'ac-new', text: tx('ac.new') })); return e; } });
      bookPanel();
    }, () => tx('book.athletePack.sportTip', { amt: cents(cost), n: D.TUNING.athletes.perPack, season, sport: name }), 'small');
    return b; };
  return h('span', { class: 'row ac-packs', style: { gap: '4px', alignItems: 'center' } }, h('small', { class: 'dim', text: tx('book.athletePack.row', { amt: cents(cost), season }) }), ...sports.map(one));
}
function bookPanel() {
  // (every game of the run is played before the Book takes a bet: SIM-A, docs/SIM.md)
  if (restPending()) { toast(t('book.setting')); restDone().then(() => { if (app.run?.fs) bookPanel(); }); return; }
  const run = app.run, B = run.fs.book; openBook(run); let stake = Math.min(Math.max(B.min, 0), run.purse), parlay = false;
  const stakeNum = h('b', { class: 'num gold-t' });
  const done = after(render);
  const setStake = (v) => { stake = Math.max(B.min, Math.min(run.purse, Math.round(v))); render(); };
  // the ticket being drawn up: plain, a game's own (key → legs); a parlay, one across the games
  const drafts = new Map(), draftOf = (ev) => drafts.get(ev.key) || [];
  let par = [];
  const sets = new Map(), whyText = (c) => (c.ok ? '' : tx(c.why, { n: c.n }));
  const OK_DRAFT = ['book.why.parlay1', 'book.why.short', 'book.why.min', 'book.why.wallet']; // (a ticket still being drawn up)
  let fresh = null; // (the ticket just printed: it comes out of the printer and is torn off)
  const place = (slip, clear) => { const c = R.slipCheck(run, slip); if (!c.ok) { if (c.why === 'book.why.wallet') { bbWallet.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); bbWallet.classList.remove('flash'); void bbWallet.offsetWidth; bbWallet.classList.add('flash'); } return toast(whyText(c), 'warn'); }
    const tk = R.placeTicket(run, slip, startAtFor(sets)); if (!tk) return toast(tx('book.why.off'), 'warn');
    clear(); sfx('chip', { n: 2 }); fresh = tk.id; setTimeout(() => { if (fresh === tk.id) { fresh = null; render(); } }, 2600); toast(tx(tk.parlay ? 'book.placed.parlay' : 'book.placed', { label: tk.label ?? '', n: tk.legs.length })); // (TK-12c it prints, and is torn off and handed over)
    stake = Math.min(stake, Math.max(B.min, run.purse)); done(); };
  const pick = (ev, i, m) => {
    if (ev.bet || R.priceOf(ev.field[i], m).off) return;
    if (stake > run.purse || stake < B.min) return toast(tx('floor.the-minimum-bet-is', { min: cents(B.min) }), 'warn');
    // (BK-21: a pick in a tier taken swaps it, a side taken off takes its stats with it; only what the board cannot fix
    // is refused)
    const list = parlay ? par : draftOf(ev), next = R.pickLeg(run, list, { key: ev.key, pick: i, market: m });
    if (next.length > list.length) { const c = R.slipCheck(run, { parlay, stake, legs: next.map((l) => ({ ...l })) }); if (!c.ok && !OK_DRAFT.includes(c.why)) return toast(whyText(c), 'warn'); }
    if (parlay) par = next; else drafts.set(ev.key, next); render(); };
  const check = (tk) => { const r = R.checkTicket(run, tk.id); if (!r) return;
    sfx(r.won ? 'pay' : 'lost', { n: 4 }); toast(r.won ? tx('book.checked.won', { pay: cents(r.pay), name: R.ticketName(run, tk) }) : tx('book.checked.lost', { name: R.ticketName(run, tk) }), r.won ? '' : 'warn'); done(); };
  const toss = (tk) => { if (!R.loseTicket(run, tk.id, app.meta)) return; sfx('lost', { n: 1 }); toast(tx('book.tossed', { name: R.ticketName(run, tk) })); done(); };
  const ticketTip = (ev, i, m) => { const x = ev.field[i], pr = R.priceOf(x, m); return pr.off ? tx('floor.no-bet-tip', { name: x.name }) : tx(parlay || draftOf(ev).length ? 'book.pick.parlay.tip' : 'floor.a-winning-ticket-slip', { name: R.betName(ev, { pick: i, market: m }), label: pr.label, next: R.slipPrice(run, R.pickLeg(run, parlay ? par : draftOf(ev), { key: ev.key, pick: i, market: m })).label, legs: R.pickLeg(run, parlay ? par : draftOf(ev), { key: ev.key, pick: i, market: m }).length, chance: Math.round(1 + R.slipPrice(run, R.pickLeg(run, parlay ? par : draftOf(ev), { key: ev.key, pick: i, market: m })).pay), stake: cents(stake), stake2: cents(Math.round(stake * (1 + pr.pay))), n: R.legsAGame() }) + historyHtml(R.betHistory(ev, i, m)); }; // (BK-15: what the bet rests on)
  // one set a game, made once; it moves between its place on the wall and the big board's frame (the same picture)
  const rows = [], rowOf = new Map();
  const mkRow = (ev, away = false) => { const sp = D.SPORTS.find((s) => s.id === ev.sport), status = h('small', { class: 'dim fade-t' });
    const set = liftable(tv({ label: R.eventName(ev, sp) }), () => ticketsOn(run, ev.key, { check, nowOf }), () => ev, heldRemote); sets.set(ev.key, set);
    const frame = h('div', { class: 'book-frame' }, set.el);
    const r = { ev, sp, set, status, frame, away, board: null, el: h('div', { class: 'book-slot' }, frame, h('div', { class: 'row between' }, h('div', {}, h('h3', { text: R.eventName(ev, sp) }), h('small', { class: 'dim', text: `“${R.eventLine(ev, sp)}”` })), status)) };
    rows.push(r); rowOf.set(ev.key, r); follow(run, ev, r, () => done(), true); return r; };
  B.events.forEach((ev) => mkRow(ev));
  // (games on tickets from earlier floors: not on this wall, but on the big board to check)
  const awayGames = () => { for (const tk of R.ticketsHeld(run)) for (const l of tk.legs) { if (rowOf.has(l.key)) continue; const ev = R.eventOf(run, l.key); if (ev) mkRow(ev, true); } return rows; };
  awayGames();
  // (an element redrawn only when what it shows has changed, so a button under the pointer stays put)
  const put = (el, sig, make) => { if (el._sig === sig) return; el._sig = sig; el.replaceChildren(...make()); };
  const stateOf = (tk) => `${tk.id}:${R.ticketReady(run, tk)}:${tk.legs.map((l) => R.eventOf(run, l.key)?.match?.on > Date.now()).join()}`;
  const legsOn = (ev) => (parlay ? par.filter((l) => l.key === ev.key) : draftOf(ev)), heldOn = (key) => R.ticketsHeld(run).filter((tk) => tk.legs.some((l) => l.key === key));
  const statusOf = (ev, legs = []) => ev.done ? tx('book.final') : ev.bet ? (ev.match && ev.match.on > Date.now() ? tx('book.starting') : tx('book.live')) : legs.length ? tx('book.bb.drawing') : tx('floor.no-bet-placed');
  // ---------- the big board: one game ----------
  let view = 'wall', focus = null;
  const BIG_VIEW = 'rp.book.view';
  const bbClosed = h('p', { class: 'dim bb-closed' }), bbWallet = h('div', { class: 'bb-wallet' }), bbPick = h('div', { class: 'bb-pick' }), bbFrame = h('div', { class: 'bb-frame' }), bbTitle = h('div', { class: 'bb-title' }), bbStatus = h('small', { class: 'dim fade-t' });
  const bbBoard = h('div', { class: 'bb-odds' }), bbBadge = h('div', { class: 'book-badge' }), bbDraft = h('div', { class: 'book-draft' }), bbTickets = h('div', { class: 'bb-tickets' });
  const modeBtns = h('div', { class: 'row seg' }), parBar = h('div', { class: 'book-parlay' });
  const stakeRow = h('div', { class: 'row wrap bb-stake' }, modeBtns, h('span', { class: 'cap', text: tx('floor.stake-per-ticket') }), btn('−', () => setStake(stake / 2), null, 'small'), stakeNum, btn('+', () => setStake(stake * 2), null, 'small'), btn(tx('floor.min'), () => setStake(B.min), null, 'small'), btn(tx('floor.10-of-purse'), () => setStake(run.purse * 0.1), null, 'small'), btn(tx('floor.half'), () => setStake(run.purse / 2), null, 'small'),
    h('small', { class: 'dim', text: `${tx('floor.minimum-on-this-floor', { min: cents(B.min) })} · ${tx('book.rules', { n: R.legsAGame(), cap: R.ticketCap(run) })}` }));
  const bbBet = h('div', { class: 'bb-bet' }, stakeRow, bbBadge, bbDraft, parBar, bbBoard);
  // BK-30 the bet tracker: every bet held on these games, how it would go if each game ended on the play its set shows
  const nowOf = (key) => { const rr = rowOf.get(key); const ch = rr?.ch || rr?.set?.channel; return ch && rr.ev.bet ? gameNow(ch, rr.ev) : null; };
  const bbTrack = h('div', { class: 'bb-track' }), wallTrack = h('div', { class: 'bb-track' });
  const trackOn = (box) => { const keys = rows.map((r) => r.ev.key), el = betTracker(run, keys, nowOf), sig = el ? el.textContent : ''; if (box._sig === sig) return; box._sig = sig; box.replaceChildren(...(el ? [el] : [])); };
  // (TV-20a the remote's channels: a button for every game on the board, and (SL-4) the Stat Network as a channel of its
  // own; only the games you hold a ticket on and the network can be tuned, the rest are on the slate to bet on)
  const mine = (r) => R.ticketsHeld(run).some((tk) => tk.legs.some((l) => l.key === r.ev.key)) || !!r.ev.bet;
  // (TV-25 every game on the board is a channel, live or still to start, whether or not a ticket rides on it: a game not
  // bet on yet comes up with its board under it, to bet on; held up close, the lit channel is the set in your hand's)
  const chans = (list, big2, inHand = null) => { const lit = (r) => (inHand ? r.set === inHand : big2 && view === 'big' && r.ev.key === focus);
    return [{ key: 'net', num: 0, name: tx('book.rm.net'), net: true, on: inHand ? !!inHand.channel?.statNet : big2 && view === 'big' && netOn, bet: false, status: tx('book.rm.net.tip') },
      ...list.map((r, n) => ({ key: r.ev.key, num: n + 1, name: r.sp.name, on: lit(r) && !r.set.channel?.statNet && !(netOn && !inHand), bet: mine(r), locked: false, status: statusOf(r.ev) }))]; };
  let netOn = false;
  // (TV-23 the network: SportNet's front page, on the set in view, or the first on the board)
  const bookEvents = () => run.fs?.book?.events || [];
  const tuneNet = () => { const r = rowOf.get(focus) || rows[0];
    if (!r) { toast(tx('book.rm.net.none'), 'warn'); return; } netOn = true; goView('big', r.ev.key); r.netCh ??= sportnetChannel({ events: bookEvents }); r.set.tune(r.netCh, () => (Date.now() / 1000) % 1e6); };
  // (TV-25 off the network: every set it was on goes back to the game it left, where the remote had it)
  const offNet = () => { for (const x of rows) if (x.set.channel?.statNet && !x.set.back() && x.live) x.set.tune(...x.live); netOn = false; };
  const tuneTo = (key) => { if (key === 'net') return tuneNet(); const r = rowOf.get(key); if (!r) return; offNet(); goView('big', key); };
  const toBook = (r) => { putBack(true); goView('big', r?.ev?.key ?? focus); };
  const remote = remoteEl(() => rowOf.get(focus), (d) => step(d), devOn(), { channels: () => chans(rows, true), tune: tuneTo, events: bookEvents, left: () => { netOn = false; render(); }, book: toBook });
  // TV-25 the remote in your hand with a set held up: the same remote; a channel changed brings that game's set up instead
  const rehold = (r) => { if (r) requestAnimationFrame(() => liftUp(r.set)); };
  function heldRemote() { return { getRow: (s) => rows.find((x) => x.set === s), dev: devOn(), events: bookEvents, channels: () => chans(rows, true, heldSet()), left: () => { netOn = false; },
    tune: (key) => { const s = heldSet(), r0 = rows.find((x) => x.set === s); if (key === 'net') { if (r0) { r0.netCh ??= sportnetChannel({ events: bookEvents }); r0.set.tune(r0.netCh, () => (Date.now() / 1000) % 1e6); } return; } const r = rowOf.get(key); if (!r || r === r0) { if (r0?.set.channel?.statNet && !r0.set.back() && r0.live) r0.set.tune(...r0.live); return; } tuneTo(key); rehold(r); },
    step: (d) => { step(d); rehold(rowOf.get(focus)); }, book: toBook }; }
  // (BK-31 the big screen as tall as the window lets it be, top to bottom; the remote and the bet tracker down its left,
  // your receipts down its right; the board to bet on under it)
  void bbTrack; const big = h('div', { class: 'bigboard' }, bbPick, h('div', { class: 'bb-stage' }, h('div', { class: 'bb-side bb-left' }, remote.el), h('div', { class: 'bb-screen' }, bbFrame), h('div', { class: 'bb-side bb-right' }, bbWallet, bbTickets)),
    h('div', { class: 'bb-main' }, h('div', { class: 'row between' }, bbTitle, bbStatus), bbClosed, bbBet));
  // (SL-4 the wall shows your games and only them, however many screens that takes; with none yet, the day's slate:
  // every game on the board with its line, to pick one and bet)
  const wall = h('div', { class: 'book-wall' });
  const slateList = () => h('div', { class: 'slate' }, h('h3', { text: tx('book.slate', { day: R.dayName ? R.dayName(run) : '' }) }), ...rows.filter((r) => !r.away).map((r) => h('button', { class: 'slate-row', onclick: () => { focus = r.ev.key; goView('big', r.ev.key); } }, h('b', { text: r.sp.name }), h('span', { text: r.ev.field.length === 2 ? `${r.ev.field[0].name} v ${r.ev.field[1].name}` : R.eventName(r.ev, r.sp) }), h('small', { class: 'dim', text: r.ev.field.length === 2 ? r.ev.field.map((x) => `${x.name.split(" ").at(-1)} ${x.label ?? ""}`).join(" · ") || `“${R.eventLine(r.ev, r.sp)}”` : `“${R.eventLine(r.ev, r.sp)}”` }))));
  const wallOn = () => { const my = rows.filter(mine), sig = my.map((r) => r.ev.key).join(','); if (wall._sig === sig) return; wall._sig = sig; wall.classList.toggle('slate-on', !my.length); wall.replaceChildren(...(my.length ? my.map((r) => { if (r.set.el.parentNode !== r.frame) r.frame.append(r.set.el); return r.el; }) : rows.length ? [slateList()] : [h('p', { class: 'sub', text: tx('floor.book-dark') })])); };
  const boardOf = (r) => r.board ??= oddsBoard(r.ev, r.sp, (i, m) => pick(r.ev, i, m), (i, m) => ticketTip(r.ev, i, m));
  // the set in frame: the focused game's own, taken off the wall (and put back when the board moves on or closes)
  const home = (r) => { if (r && r.set.el.parentNode !== r.frame) { putBack(true); r.frame.append(r.set.el); } };
  const frameOn = (r) => { if (r.set.el.parentNode === bbFrame) return; putBack(true); for (const x of rows) if (x !== r) home(x); bbFrame.append(r.set.el); };
  const firstFocus = () => (rows.find((r) => !r.away && !r.ev.bet) || rows.find((r) => R.ticketsOf(r.ev).length && R.ticketsHeld(run).some((tk) => R.ticketReady(run, tk) && tk.legs.some((l) => l.key === r.ev.key))) || rows[0])?.ev.key ?? null;
  const goView = (v, key = focus) => { view = rows.length ? v : 'wall'; focus = key ?? firstFocus(); try { localStorage.setItem(BIG_VIEW, view); } catch { /* per-viewer only */ }
    if (view === 'wall') for (const r of rows) home(r); else { const r = rowOf.get(focus); if (r) frameOn(r); }
    wallBox.style.display = view === 'wall' ? '' : 'none'; big.style.display = view === 'big' ? '' : 'none'; viewBtn.textContent = view === 'big' ? tx('book.wall') : tx('book.big');
    viewBtn.classList.toggle('on', view === 'big'); root.closest('.panel')?.classList.toggle('book-big', view === 'big'); render(); requestAnimationFrame(fitStage); };
  // (BK-31 the set's height: what the panel has left under its head, so the picture runs top to bottom of it)
  const fitStage = () => { const st = big.querySelector('.bb-stage'), pn = root.closest('.panel'); if (!st || !pn || view !== 'big') return; const top = st.getBoundingClientRect().top - pn.getBoundingClientRect().top + pn.scrollTop, pad = parseFloat(getComputedStyle(pn).paddingBottom) || 0; st.style.setProperty('--tvh', `${Math.max(300, pn.clientHeight - top - pad - 24)}px`); };
  if (typeof window !== 'undefined') queueMicrotask(() => listenWhile(root, window, 'resize', () => fitStage())); // (taken off with the Book: core.js listenWhile; root is made below)
  const step = (d) => { const list = rows.map((r) => r.ev.key); if (!list.length) return; const at = list.indexOf(focus); tuneTo(list[(at + d + list.length) % list.length]); }; // (TV-25 the rocker: through every game on the board)
  const viewBtn = btn(tx('book.big'), () => goView(view === 'big' ? 'wall' : 'big'), () => tx(view === 'big' ? 'book.wall.tip' : 'book.big.tip'), 'small book-view'); viewBtn.dataset.guide = 'btn:book-big';
  const wallRemote = remoteEl(() => null, (d) => step(d), false, { channels: () => chans(rows.filter((r) => !r.away), false), tune: tuneTo, book: toBook });
  const wallBox = h('div', { class: 'book-wallbox' }, wall, rows.some((r) => !r.away) ? h('div', { class: 'wall-side' }, wallRemote.el, wallTrack) : null); /* (TV-20 the remote by the wall too: a channel picks that game's set up close) */
  const root = h('div', { class: 'book' }, head(tx('tuner.book'), tx('floor.are-you-here-to'), 'book'), h('div', { class: 'row book-top' }, viewBtn, packBtn()), wallBox, big);
  function render() {
    tween(stakeNum, stake, cents, 250); awayGames();
    for (const r of rows) {
      const { ev, status, set, sp } = r;
      finishIfOver(run, ev, r.ch); follow(run, ev, r, () => done());
      const legs = legsOn(ev), held = heldOn(ev.key);
      swapText(status, held.length ? `${tx('book.bb.ticket')} · ${statusOf(ev)}` : statusOf(ev, legs));
      tip(set.el, () => tx(ev.bet ? 'floor.tv-on' : ev.sport === 'fastcar' ? 'floor.tv-quali' : ev.sport === 'beast' ? 'floor.tv-paddock' : R.tvGame(ev.sport) ? 'floor.tv-studio' : 'floor.tv-test', { sport: sp.name }) + tx('book.tv.lift'));
    }
    if (view !== 'big') { wallOn(); wallRemote.update(); trackOn(wallTrack); return; }
    const r = rowOf.get(focus); if (!r) return;
    const { ev, sp } = r, legs = legsOn(ev), held = heldOn(ev.key);
    remote.update();
    // the wallet: every ticket, checked or given up from here; a ticket brings its game up (TK-5, TK-11)
    // (TK-12b no wallet list: the tickets themselves are what you hold. The fold's count, so you know when it is full)
    put(bbWallet, `${R.ownTickets(run).length}/${R.ticketCap(run)}`, () => [h('div', { class: 'cap', text: tx('book.wallet', { n: R.ownTickets(run).length, cap: R.ticketCap(run) }) })]);
    // the games to step through: each a chip (its ticket, a check waiting, a leg of the parlay on it)
    put(bbPick, rows.map((x) => `${x.ev.key}:${x.ev.key === focus}:${x.ev.bet ? 1 : 0}:${x.ev.done ? 1 : 0}:${heldOn(x.ev.key).map(stateOf).join()}:${par.some((l) => l.key === x.ev.key)}`).join('|'), () => [
      btn('‹', () => step(-1), () => tx('book.bb.prev'), 'small'),
      h('div', { class: 'bb-chips' }, ...rows.map((x) => { const tks = heldOn(x.ev.key), ready = tks.some((tk) => R.ticketReady(run, tk));
        return btn(`${x.sp.name}${x.away ? ` · ${tx('book.bb.earlier')}` : ''}`, () => goView('big', x.ev.key), () => `<b>${R.eventName(x.ev, x.sp)}</b><p>${statusOf(x.ev)}</p>`, `small bb-chip${x.ev.key === focus ? ' on' : ''}${tks.length ? ' tk' : ''}${ready ? ' ready' : ''}${par.some((l) => l.key === x.ev.key) ? ' linked' : ''}`); })),
      btn('›', () => step(1), () => tx('book.bb.next'), 'small')]);
    put(bbTitle, `${ev.key}`, () => [h('h3', { text: R.eventName(ev, sp) }), h('small', { class: 'dim', text: `“${R.eventLine(ev, sp)}”` })]);
    swapText(bbStatus, statusOf(ev, legs));
    // the tickets you hold on it, Check once it is over (TK-5)
    const allReady = R.ticketsHeld(run).filter((tk) => R.ticketReady(run, tk));
    // (TK-12b every ticket you hold, in your hand beside the set: the printed receipt, and next to it how its bets stand on
    // the set now; the one for this game first)
    const hand = [...held, ...R.ticketsHeld(run).filter((tk) => !held.includes(tk))], trackSig = hand.map((tk) => tk.legs.map((l) => { const st = R.legNow(run, l, nowOf(l.key)); return `${st.state}:${st.by ?? ''}:${st.count ?? ''}`; }).join()).join(';');
    put(bbTickets, `${hand.map(stateOf).join(';')}|${allReady.length}|${trackSig}|${fresh}`, () => [
      ...(allReady.length > 1 ? [btn(tx('book.tk.checkAll', { n: allReady.length }), () => allReady.forEach((tk) => check(tk)), () => tx('book.tk.checkAll.tip'), 'small go tk-all')] : []),
      h('div', { class: 'tk-rack' }, ...hand.map((tk) => ticketEl(run, tk, { check, toss, nowOf, fresh: tk.id === fresh })))]);
    // its board: every line and prop, until a ticket goes on it (TK-4); a game from an earlier floor only checks
    bbBet.style.display = ev.bet || r.away ? 'none' : '';
    swapText(bbClosed, r.away ? tx('book.bb.closed.away') : ev.done ? tx(held.length ? 'book.bb.closed.final' : 'book.bb.closed.settled') : ev.bet ? tx('book.bb.closed.live') : ''); bbClosed.style.display = ev.bet || r.away ? '' : 'none';
    put(modeBtns, String(parlay), () => [btn(tx('book.mode.plain'), () => { parlay = false; par = []; render(); }, () => tx('book.mode.plain.tip', { n: R.legsAGame() }), `small${parlay ? '' : ' on'}`),
      btn(tx('book.mode.parlay'), () => { parlay = true; drafts.clear(); render(); }, () => tx('book.mode.parlay.tip', { n: R.ticketCap(run), legs: R.legsAGame() }), `small${parlay ? ' on' : ''}`)]);
    if (ev.bet || r.away) { put(bbBoard, '', () => []); put(bbDraft, '', () => []); put(parBar, '', () => []); put(bbBadge, '', () => []); return; }
    const board = boardOf(r); if (board.el.parentNode !== bbBoard) { bbBoard.replaceChildren(board.el); bbBoard._sig = null; }
    board.update?.(); board.el.classList.toggle('idle', !legs.length);
    board.open?.(legs.some((l) => R.legTier(ev, l) === R.sideTier(ev))); // (BK-21: the game's and players' stats once a side is picked)
    // (drawing up a parlay: a game it cannot take is shut, saying why; one on it is linked, its place on the chain)
    const parlayShut = () => { const x = ev.field.findIndex((f) => !R.priceOf(f, 'win').off); if (x < 0) return tx('book.why.off');
      const c = R.slipCheck(run, { parlay: true, stake, legs: [...par.map((l) => ({ ...l })), { key: ev.key, pick: x, market: 'win', stake }] });
      return c.ok || OK_DRAFT.includes(c.why) ? '' : whyText(c); };
    const chain = parlay && par.length ? parlayChain(run, par) : { marks: new Map() };
    const shut = parlay && !legs.length ? parlayShut() : '', link = parlay && legs.length ? chain.marks.get(ev.key) : null;
    board.el.classList.toggle('locked', !!shut);
    put(bbBadge, `${shut}|${link?.n}|${link?.label}`, () => (shut ? [h('small', { class: 'dim', text: shut })] : link ? [h('span', { class: 'pl-badge', text: tx('book.parlay.link', { n: link.n, x: link.label }) })] : []));
    for (const c of board.cells) { const picked = legs.some((l) => l.pick === c.i && l.market === c.m);
      // (drawing up a parlay: each price shows what the whole parlay would pay with it on, BK-9)
      const cur = parlay ? par : legs, with_ = !picked && !c.off && !shut && cur.length ? R.pickLeg(run, cur, { key: ev.key, pick: c.i, market: c.m }) : null;
      const next = with_ && with_.length > 1 ? `${c.lead}${R.parlayPrice(run, with_).label}` : c.std;
      if (c.b.textContent !== next) c.b.textContent = next; c.b.classList.toggle('pl-next', next !== c.std);
      const tierC = R.legTier(ev, { key: ev.key, pick: c.i, market: c.m }), swaps = !picked && legs.some((l) => R.legTier(ev, l) === tierC); c.b.classList.toggle('swaps', swaps); // (BK-26 a price that would swap the pick already in its tier: greyed, still a click; one that adds to the ticket stays bright)
      c.b.classList.toggle('picked', picked); c.b.classList.toggle('off', !picked && (c.off || run.purse < B.min)); c.row.classList.toggle('mine', c.prop ? legs.some((l) => l.market === c.m) : legs.some((l) => l.pick === c.i && !String(l.market).startsWith('prop:'))); }
    // the ticket being drawn up on this game; a parlay's whole chain under it, its legs from every game
    if (legs.length && !parlay) { const slip = { stake, legs: legs.map((l) => ({ ...l })) }, c = R.slipCheck(run, slip);
      put(bbDraft, `p|${ev.key}|${stake}|${run.purse}|${JSON.stringify(legs)}|${c.why}`, () => [draftEl(run, legs, { parlay: legs.length > 1, stake, price: R.slipPrice(run, legs), why: whyText(c), place: () => place(slip, () => drafts.delete(ev.key)), clear: () => { drafts.delete(ev.key); render(); } })]); }
    else put(bbDraft, '', () => []);
    if (parlay && par.length) { const slip = { parlay: true, stake, legs: par.map((l) => ({ ...l })) }, c = R.slipCheck(run, slip);
      put(parBar, `${stake}|${run.purse}|${JSON.stringify(par)}|${c.why}`, () => [parlayChain(run, par).el, draftEl(run, par, { parlay: true, stake, price: R.parlayPrice(run, par), why: whyText(c), place: () => place(slip, () => { par = []; }), clear: () => { par = []; render(); } })]); }
    else put(parBar, '', () => []);
  }
  const tick = setInterval(() => { if (!root.isConnected) { clearInterval(tick); for (const r of rows) home(r); return; } render(); }, 2000); // (Starting turns Live, a game runs out its length)
  openPanel(root, { wide: true });
  let was = 'wall'; try { was = localStorage.getItem(BIG_VIEW) === 'big' ? 'big' : 'wall'; } catch { /* per-viewer only */ }
  goView(was);
}

// The odds board under a set: a row for each runner (Fastcar's in grid order, with the car's number), a column for each
// bet the game takes (the winner; Packing's ladder; Fastcar's places), each cell a ticket at its price. A bet the House
// will not take is a dash. Long fields scroll under a header that stays put.
function oddsBoard(ev, sp, onPick, tipFor) {
  const markets = R.boardMarkets(ev.sport), cells = [];
  const col = (m) => tx(`floor.col.${m}`, { n: R.marketN(ev.sport, m) });
  const head = h('tr', {}, h('th', { class: 'runner', text: tx(`floor.col.unit.${sp.unit}`) }), ...markets.map((m) => guided(h('th', { text: col(m), tip: () => tx('floor.market.tip', { market: col(m), what: R.marketName(ev.sport, m) }) }), 'btn:betkind')));
  const gridAt = [], timeAt = [];
  const body = ev.field.map((x, i) => {
    const ga = x.grid != null ? h('span', { class: 'grid-at', text: `P${x.grid + 1}` }) : null, tm = x.time != null ? h('small', { class: 'dim q-time', text: '' }) : null; gridAt[i] = ga; timeAt[i] = tm;
    const tr = h('tr', {}, h('td', { class: 'runner' }, ga, x.num != null ? h('span', { class: 'car-no', text: String(x.num) }) : null, x.name, x.note ? h('small', { class: 'dim', text: ` ${x.note}` }) : null));
    for (const m of markets) { const pr = R.priceOf(x, m), b = guided(btn(pr.off ? '—' : pr.cell ?? pr.label, () => onPick(i, m), () => tipFor(i, m), `small odd${pr.off ? ' none' : ''}`), 'btn:bet'); cells.push({ i, m, b, off: pr.off, row: tr, std: b.textContent, lead: pr.cell ? `${pr.cell.slice(0, pr.cell.lastIndexOf(' '))} ` : '' }); tr.append(h('td', {}, b)); }
    if (tm) tr.firstChild.append(tm);
    return tr;
  });
  // (a card of races: a header row over each race's runners)
  const rows = body.flatMap((tr, i) => { const x = ev.field[i]; return x.group && x.group !== ev.field[i - 1]?.group ? [h('tr', { class: 'odds-group' }, h('th', { colspan: String(markets.length + 1), text: x.group })), tr] : [tr]; });
  const tbody = h('tbody', {}, ...rows), lines = h('div', { class: `odds-wrap${ev.field.length > 8 ? ' long' : ''}` }, h('table', { class: 'odds' }, h('thead', {}, head), tbody));
  // FastCar's field as qualifying goes on the set (FQ-7): those with a time ranked by it, their place and time; the
  // rest under them in the order they will run, no place yet
  let qAt = -1;
  const update = () => {
    const qs = R.qualiStanding(ev); if (!qs || qs.done === qAt) return; qAt = qs.done;
    const rank = (i) => qs.places.get(ev.field[i].driver), order = ev.field.map((_, i) => i).sort((a, b) => (rank(a)?.place ?? 99 + qs.runOrder.indexOf(ev.field[a].driver)) - (rank(b)?.place ?? 99 + qs.runOrder.indexOf(ev.field[b].driver)));
    for (const i of order) { const rk = rank(i); if (gridAt[i]) gridAt[i].textContent = rk ? `P${rk.place}` : '—'; if (timeAt[i]) timeAt[i].textContent = rk ? ` ${rk.time.toFixed(3)}` : qs.done < qs.n ? ` ${tx('floor.q-waiting')}` : ''; tbody.append(body[i]); }
  };
  update();
  // the props (BK-12), a tier each: T2 the game's and each side's counts, T3 a player's; each a line, over or under
  const props = R.propsOn(ev.sport) ? ev.props || [] : [];
  if (!props.length) return { el: h('div', { class: 'odds-board' }, lines), cells, update };
  const tier = (n) => {
    const trs = props.filter((p) => p.tier === n).map((p) => { const m = `prop:${p.id}`, tr = h('tr', {}, h('td', { class: 'runner', text: R.propWhat(ev, p) }), h('td', { class: 'pl-line num', text: String(p.line) }));
      for (const i of [0, 1]) { const pr = R.priceOf(ev.field[i], m), b = guided(btn(pr.off ? '—' : `${tx(i ? 'book.prop.under' : 'book.prop.over')} ${pr.label}`, () => onPick(i, m), () => tipFor(i, m), `small odd${pr.off ? ' none' : ''}`), 'btn:bet'); cells.push({ i, m, b, off: pr.off, row: tr, prop: true, std: b.textContent, lead: `${tx(i ? 'book.prop.under' : 'book.prop.over')} ` }); tr.append(h('td', {}, b)); }
      return tr; });
    return h('div', { class: 'odds-wrap' }, h('table', { class: 'odds proptab' }, h('thead', {}, h('tr', {}, h('th', { class: 'runner', text: tx(`book.tier.${n}.head`) }), h('th', { text: tx('book.prop.line') }), h('th', { text: tx('book.prop.over') }), h('th', { text: tx('book.prop.under') }))), h('tbody', {}, ...trs)));
  };
  // (BK-21: the stats open once a side is picked: three of the game's, three of the players', a pick each)
  const stats = h('div', { class: 'odds-stats' }, tier(2), tier(3)), shut = h('p', { class: 'dim odds-stats-shut', text: tx(ev.sport === 'gridiron' ? 'book.stats.shut.line' : 'book.stats.shut') });
  const open = (on) => { stats.style.display = on ? '' : 'none'; shut.style.display = on ? 'none' : ''; };
  open(false);
  return { el: h('div', { class: 'odds-board' }, lines, shut, stats), cells, update, open };
}

// a pet name for one of your dice: a field that names it as you type (empty: no pet name, it goes by what it is)
function nameField(run, d, onChange) {
  const inp = h('input', { type: 'text', class: 'die-name-in', maxlength: PET_MAX, value: petName(d), placeholder: tx('floor.die-name.placeholder', { name: dieName(d) }), oninput: (e) => { R.nameDie(run, d.id, e.target.value); onChange(); }, onkeydown: (e) => e.stopPropagation() });
  return h('label', { class: 'row die-name-row', guide: 'die', tip: tx('floor.die-name.tip') }, h('span', { class: 'cap', text: tx('floor.die-name') }), inp);
}
// a card or coupon in the wallet: the first click arms it, the second throws it away
const dropOnSecond = (el, id, drop) => { el.onclick = () => { if (!el._armed) { el._armed = true; el.classList.add('armed'); return toast(tx('floor.click-again-to-drop', { name: D.CARDS[id].name }), 'warn'); } drop(); }; };
function kitPanel() {
  const run = app.run, st = R.rollerStats(run);
  // your Roller's card, with the run's own numbers (gear included) and what you hold now
  openPanel(h('div', {}, head(tx('floor.coat-check'), tx('floor.coat-check.sub'), null, 'kit'),
    h('div', { class: 'row', style: { alignItems: 'flex-start', gap: '18px' } }, rollerCard({ rid: run.roller || D.rollerOf(run.cls), v: st.v, dice: run.dice, tricks: run.tricks, crown: R.crownWorn(run) }),
    h('div', { class: 'col', style: { minWidth: 0, flex: 1 } },
      coatCounter(),
      h('span', { class: 'cap', text: tx('floor.wallet-slots-plus-one', { name: R.walletOf(run).name, walletCardN: R.walletCards(run).length, slots: R.walletOf(run).slots, used: R.passSlotsUsed(run), passes: R.passCap(run.wallet) }) }),
      // your jacket, then under it your wallet: click the wallet to hold it up, click again to open it on the cards and passes you carry
      // (point at one to raise it, click to pull it out; click a pulled card twice to drop it); its cash slot shows your purse
      h('div', { class: 'coat-gear' }, jacketEl(run.jacket, 'coat-jacket'), walletEl(run.wallet, 'coat-wallet', { cash: run.purse, passes: [...R.passesOf(run).map((f) => passEl(f)), ...R.keysOf(run).map((k) => keyEl(k)), ...R.claimsOf(run).map((c) => claimEl(c))],
        cards: R.walletCards(run).map((c) => { const el = cardEl(c, '', { punched: R.punchesOf(run, c) }); el._tip = () => cardTip(c, R.rollerStats(run).v) + tx('floor.takes-a-wallet-slot'); el.classList.add('has-tip');
          dropOnSecond(el, c, () => { if (!R.dropCard(run, c)) return toast(tx('floor.you-need-that-one'), 'warn'); closePanel(); rerender(); toast(tx('floor.dropped', { name: D.CARDS[c].name })); }); return el; }) }),
        run.drink ? drinkEl(run.drink, run.drink.sips, run.drink.max) : null),
      // the ticket fold: the coupons you carry (each exchanged at its shop for the one thing it names); click one twice to throw it away
      h('span', { class: 'cap', text: tx('floor.coupons', { n: R.couponsOf(run).length, cap: R.couponCap(run) }) }),
      R.couponsOf(run).length ? h('div', { class: 'row wrap coupons' }, R.couponsOf(run).map((c) => { const el = cardEl(c, 'small'); el._tip = () => cardTip(c) + tx('floor.coupon-in-fold'); el.classList.add('has-tip');
        dropOnSecond(el, c, () => { R.dropCoupon(run, c); kitPanel(); toast(tx('floor.dropped', { name: D.CARDS[c].name })); }); return el; }))
        : h('p', { class: 'sub', text: tx('floor.no-coupons') }),
      // your dice by name: click one to give it a pet name, change it or take it away
      h('div', { class: 'row between book-head' }, h('span', { class: 'cap', text: tx('floor.die-names') }), pouchBar(() => run.dice)), (() => { const edit = h('div', {}), list = h('div', { class: 'dicebox named' });
        const draw = () => list.replaceChildren(...pouchView(run.dice).map((d) => { const el = dieEl(d); el._tip = () => dieTip(d) + tx('floor.die-name.click'); el.classList.add('has-tip');
          const w = h('span', { class: `named-die ${petName(d) ? 'has' : ''}`, onclick: () => { edit.replaceChildren(nameField(run, d, draw)); edit.querySelector('input').focus(); } }, el, h('small', { text: petName(d) || '' })); return w; }));
        draw(); onPouch(list, draw); return h('div', { class: 'col', style: { gap: '6px' } }, list, edit); })(),
      h('span', { class: 'cap', text: tx('floor.position') }), h('p', { class: 'sub', text: tx('floor.bet-rows-and-stake', { meterRows: st.dims.meterRows, barRows: st.dims.barRows, stackMax: st.dims.stackMax, barRows2: st.dims.barRows * 5 * st.dims.stackMax }) }),
      // your starting position, changed here as well as before each bout (it is the one every table starts from)
      (() => { const P = planner(() => ({}), null, { maxW: 300 }); P.update(); return h('div', { class: 'box' }, P.el); })(),
      h('div', { class: 'box' }, loadoutBox(run)), // what comes to the table: changed here as well as when you sit down
      cursorPicker()))));
}

// The Coat Check counter: check anything you carry under one pass, or show a pass to have its lot back. Each pass
// you hold is listed by its number only; throwing one away takes two clicks (and the lot is lost to you).
function coatCounter() {
  const run = app.run, claims = R.claimsOf(run), cost = R.checkCost(run), gives = R.claimCosts(run);
  const list = claims.map((c) => { const el = claimEl(c, 'small'); let armed = false;
    return h('div', { class: 'row claim-row' }, el, btn(tx('floor.claim.show'), () => { const got = R.redeemClaim(run, c.no, app.meta); if (!got) return; sfx('earn'); claimBackPanel(got); }, null, 'small go'),
      btn(tx('floor.claim.toss'), (ev) => { if (!armed) { armed = true; ev.currentTarget.classList.add('armed'); return toast(tx('floor.claim.toss.sure', { no: c.no }), 'warn'); } R.loseClaim(run, c.no, app.meta); toast(tx('floor.claim.tossed', { no: c.no }), 'warn'); kitPanel(); }, null, 'small danger')); });
  return h('div', { class: 'box col coat-counter' }, h('span', { class: 'cap', text: tx('floor.claim.counter') }),
    h('p', { class: 'sub', text: tx(gives ? 'floor.claim.sub.full' : 'floor.claim.sub', { cost: cents(cost), pass: gives ? D.PASSES[gives].name : '' }) }),
    ...list, R.climbLosesClaim(run) ? h('p', { class: 'warn-t', text: tx('floor.claim.climb', { no: claims[0].no }) }) : null,
    h('div', { class: 'row' }, btn(tx('floor.claim.check', { cost: cents(cost) }), () => checkPanel(), null, `small ${R.claimRoom(run) ? 'go' : 'off'}`)));
}
// back to the Coat Check, or done
const backToCoat = () => h('div', { class: 'row' }, btn(tx('floor.claim.back-to-coat'), () => kitPanel(), null, 'go'), btn(tx('floor.done'), () => closePanel(), null, ''));
// what to check: any mix of cash, dice, tricks, cards and chips (keeping a die and a trick to play with)
function checkPanel() {
  const run = app.run, cost = R.checkCost(run);
  if (!R.claimRoom(run)) return toast(tx('floor.claim.no-room'), 'warn');
  const pick = { cash: 0, dice: new Set(), tricks: new Set(), cards: new Set(), chips: {} };
  const toggle = (set, k, el) => { if (set.has(k)) set.delete(k); else set.add(k); el.classList.toggle('picked', set.has(k)); sum(); };
  const total = h('p', { class: 'sub' });
  const sum = () => { const n = pick.dice.size + pick.tricks.size + pick.cards.size + Object.values(pick.chips).reduce((a, b) => a + b, 0); total.textContent = tx('floor.claim.picked', { cash: cents(pick.cash), n }); };
  const maxCash = Math.max(0, run.purse - cost), cashOut = h('b', { class: 'num', text: cents(0) });
  const cash = h('input', { type: 'range', min: 0, max: maxCash, step: Math.max(1, Math.round(maxCash / 100)), value: 0, oninput: (e) => { pick.cash = Number(e.target.value); cashOut.textContent = cents(pick.cash); sum(); } });
  const dice = run.dice.map((d) => { const el = dieEl(d); el._tip = () => dieTip(d); el.classList.add('has-tip', 'pickable'); el.onclick = () => toggle(pick.dice, d.id, el); return el; });
  const tricks = run.tricks.map((tr) => { const el = trickTag(tr, run.cls); el.classList.add('pickable'); el.onclick = () => toggle(pick.tricks, tr.uid, el); return el; });
  const cards = R.walletCards(run).map((c) => { const el = cardEl(c, 'small', { punched: R.punchesOf(run, c) }); el._tip = () => cardTip(c); el.classList.add('has-tip', 'pickable'); el.onclick = () => toggle(pick.cards, c, el); return el; });
  const chips = Object.entries(run.chips || {}).filter(([id, n]) => n > 0 && D.SHOP_CHIPS[id]).map(([id, n]) => { const out = h('b', { class: 'num', text: '0' });
    const step = (k) => { pick.chips[id] = Math.max(0, Math.min(n, (pick.chips[id] || 0) + k)); out.textContent = pick.chips[id]; sum(); };
    return h('div', { class: 'row claim-chip', tip: () => chipTip({ kind: 'std', value: 1, resist: id }) }, chipEl({ kind: 'std', value: 1, resist: id }), h('span', { text: `${D.SHOP_CHIPS[id].name} ×${n}` }), btn('−', () => step(-1), null, 'small'), out, btn('+', () => step(1), null, 'small')); });
  const go = () => {
    const got = R.checkItems(run, { cash: pick.cash, dice: [...pick.dice], tricks: [...pick.tricks], cards: [...pick.cards], chips: pick.chips });
    if (got.why) return toast(tx(`floor.claim.why.${got.why}`), 'warn');
    sfx('earn'); rerender();
    const el = claimEl(got, 'big');
    openPanel(h('div', { class: 'col claim-got' }, h('h2', { text: tx('floor.claim.yours', { no: got.no }) }), h('p', { class: 'sub', text: tx('floor.claim.careful') }),
      h('div', { class: 'row', style: { justifyContent: 'center', margin: '10px 0' } }, el), backToCoat()));
    holdUp(el);
  };
  const part = (cap, kids, none) => [h('span', { class: 'cap', text: cap }), kids.length ? h('div', { class: 'row wrap claim-pick' }, kids) : h('p', { class: 'dim', text: none })];
  sum();
  openPanel(h('div', { class: 'col check-panel' }, head(tx('floor.claim.title'), tx('floor.claim.title.sub', { cost: cents(cost) })),
    h('span', { class: 'cap', text: tx('floor.claim.cash') }), h('div', { class: 'row' }, cash, cashOut),
    ...part(tx('floor.claim.dice'), dice, ''), ...part(tx('floor.claim.tricks'), tricks, ''), ...part(tx('floor.claim.cards'), cards, tx('floor.claim.none')), ...part(tx('floor.claim.chips'), chips, tx('floor.claim.none')),
    total, h('div', { class: 'row' }, btn(tx('floor.claim.check.go', { cost: cents(cost) }), go, null, 'go'), btn(tx('floor.claim.back-to-coat'), () => kitPanel(), null, ''))));
}
// what a shown pass gave back
export function lotKids(got) {
  const out = [];
  if (got.cash) out.push(h('span', { class: 'tag-t claim-cash', text: cents(got.cash) }));
  for (const d of got.dice || []) { const el = dieEl(d); el._tip = () => dieTip(d); el.classList.add('has-tip'); out.push(el); }
  for (const tr of got.tricks || []) out.push(trickTag(tr, app.run?.cls));
  // cards: click one to hold it up (a note opens to read); any that would not fit are shown too, still checked
  const card = (c, left) => { const el = cardEl(c, `small ${left ? 'left-behind' : ''}`); el._tip = () => cardTip(c); el.classList.add('has-tip', 'hold-up'); el.onclick = () => holdUp(el); return el; };
  for (const c of got.cards || []) out.push(card(c));
  for (const c of got.left || []) out.push(card(c, true));
  for (const [id, n] of Object.entries(got.chips || {})) out.push(h('span', { class: 'row claim-chip', tip: () => chipTip({ kind: 'std', value: 1, resist: id }) }, chipEl({ kind: 'std', value: 1, resist: id }), h('span', { text: `${D.SHOP_CHIPS[id]?.name || id} ×${n}` })));
  if (got.jacket) out.push(h('span', { class: 'tag-t', text: tx('floor.claim.jacket', { name: D.JACKETS[got.jacket].name }) }));
  if (got.wallet) out.push(h('span', { class: 'tag-t', text: tx('floor.claim.wallet', { name: D.WALLETS[got.wallet].name }) }));
  return out;
}
function claimBackPanel(got) {
  rerender();
  openPanel(h('div', { class: 'col claim-back' }, h('h2', { text: tx('floor.claim.back', { no: got.no }) }), h('p', { class: 'sub', text: tx('floor.claim.back.sub') }),
    h('div', { class: 'row wrap claim-lot' }, lotKids(got)),
    got.left?.length ? h('p', { class: 'dim', text: tx('floor.claim.left', { n: got.left.length }) }) : null,
    backToCoat()));
}
// a Coat Check pass found lying about (the Dodgy Corner, the Suite's drawer): just its number
export function foundClaimPanel(found, where = 'corner') {
  const c = found.claim || found.full, el = claimEl(c, 'big');
  openPanel(h('div', { class: 'col claim-found' }, h('h2', { text: tx('floor.claim.found', { no: c.no }) }),
    h('p', { class: 'sub', text: tx(found.full ? 'floor.claim.found.full' : where === 'drawer' ? 'floor.claim.found.drawer' : 'floor.claim.found.corner') }),
    h('div', { class: 'row', style: { justifyContent: 'center', margin: '10px 0' } }, el), h('div', { class: 'row' }, btn(tx('floor.done'), () => closePanel(), null, 'go'))));
  if (!found.full) holdUp(el);
}
// the High Rollers' business cards you have won: pick the one you play by
// what you give up by dropping a card, in plain words
function dropText(run, c) {
  const card = D.CARDS[c], v = R.rollerStats(run).v;
  if (!card.mods) return card.text;
  return Object.entries(card.mods).map(([k, n]) => tx('floor.drop-it-and-goes', { name: D.STATS[k].name, v: v[k], v2: v[k] - n, replace: D.STATS[k].per(n).replace(/\bmore\b/, 'fewer') })).join(' ');
}
// a found card with no free slot: drop one or leave it
// A Bone die found in the Shady Corner, already rolled (its trait set where it came up). Pick it up and you give it
// a toss in your hand: it lands where it lands, and its faces stay as they are.
function foundBonePanel() {
  const run = app.run, die = run.dice.find((d) => d.id === run.fs.foundDie); if (!die) return;
  const el = dieEl(die); el._tip = () => dieTip(die); el.classList.add('has-tip', 'found-die');
  openPanel(h('div', { class: 'col found-bone' }, h('h2', { text: tx('floor.found', { name: dieName(die) }) }), h('p', { class: 'sub', text: tx('floor.found-bone', { up: D.upgradeText(D.BONE[die.bone].up) }) }),
    h('div', { class: 'row', style: { justifyContent: 'center', margin: '10px 0' } }, el),
    h('div', { class: 'row' }, btn(tx('floor.pick-it-up'), (ev) => { const v = rollDie(run.rng, boutCopy(die)); toast(tx('floor.tossed', { name: dieName(die), n: v }), 'good'); holdUp(el); ev.currentTarget.remove(); }, null, 'go'),
      btn(tx('floor.done'), () => closePanel(), null, ''))));
}
function walletFullPanel() {
  const run = app.run, id = run.pendingCard, Wl = R.walletOf(run);
  const done = (drop) => { R.resolvePending(run, drop); closePanel(); rerender(); toast(drop ? tx('floor.goes-in-your-wallet', { name: D.CARDS[id].name }) : tx('floor.you-leave-it-where')); };
  openPanel(h('div', { class: 'col' }, h('h2', { text: tx('floor.found', { name: D.CARDS[id].name }) }), h('p', { class: 'sub', html: D.CARDS[id].mods ? Object.entries(D.CARDS[id].mods).map(([k, n]) => tx('floor.keep-it-and-goes', { name: D.STATS[k].name, v: R.rollerStats(run).v[k], v2: R.rollerStats(run).v[k] + n, per: D.STATS[k].per(n) })).join(' ') : cardRule(id) }),
    h('p', { text: tx('floor.your-wallet-holds-and', { name: Wl.name, slots: Wl.slots }) }),
    h('div', { class: 'items' }, R.walletCards(run).map((c) => h('div', { class: 'item', tip: () => cardTip(c, R.rollerStats(run).v) }, cardEl(c, '', { punched: R.punchesOf(run, c) }), h('div', { class: 'main' }, h('b', { text: D.CARDS[c].name }), h('small', { html: dropText(run, c) })), btn(tx('floor.drop-this'), () => done(c), null, 'small danger')))),
    h('div', { class: 'row' }, btn(tx('floor.leave-the-new-card'), () => done(null), null, ''))));
}

// the two ways out of a leaving panel: stay (closes it), or leave through the gift shop
const stayOrLeave = (stay) => h('div', { class: 'row' }, btn(stay, () => closePanel(), null, 'go'), btn(tx('test.tools.leave'), () => { closePanel(true); app.nav.gift(); }, null, 'danger'));
// shown the door: every game still open on the floor costs more than you hold
function doorPanel() {
  const run = app.run, cheapest = Math.min(...R.gamesOpen(run).map((g) => g.cost));
  openPanel(h('div', { class: 'col' }, h('h2', { text: tx('floor.door.title') }),
    h('p', { class: 'sub', text: tx('floor.door.text', { purse: cents(run.purse), need: cents(cheapest) }) }),
    h('p', { text: tx('floor.door.sell') }),
    stayOrLeave(tx('floor.door.stay'))));
}
function exitPanel() {
  const run = app.run;
  openPanel(h('div', { class: 'col' }, brandSign('gift', 'panel-brand'), h('h2', { text: tx('floor.exit-through-the-gift') }),
    h('p', { class: 'sub', text: tx('floor.leaving-ends-this-run') }),
    h('p', { text: tx('floor.you-would-walk-in', { purse: cents(run.purse) }) }),
    stayOrLeave(tx('floor.stay-at-the-tables'))));
}
