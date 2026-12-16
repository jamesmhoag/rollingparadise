// A run: one Roller climbing the Royal Paradise. Everything outside a bout lives here —
// floors, opponents, shops, the lounge, the sports book, wagers and tilts, winnings and the Ascent.
import { RNG, sum, clamp } from './util.js';
import * as D from './data.js';
import { createBout, summary, barCapacity, pitOf } from './bout.js';
import { rollDie, boutCopy, matOf, dieName, boneDie, facesOf, upgrade } from './dice.js';
import { forgePlan, castOut, castFaces, dyePrice, dyedFaces } from './forge.js';
import { t as tx } from './text.js';
import { script as scriptPacking, packHit, PACK_MARKETS, covers } from './sport/packing.js';
import * as PL from './sport/packleague.js';
import * as LN from './sport/lines.js';
import * as F from './sport/form.js';
import * as FC from './sport/fastcar.js';
import { qualiPlan, qualiDone } from './sport/fastcar-broadcast.js';
import { statsOf as sheetOf, addSeason, keyPlayers as keyOf } from './sport/stats.js';
import * as AC from './athletes.js';
import * as GL from './sport/globall.js';
import { CLUBS, HOME_CLUBS, leagueClubs } from './content/clubs.js';
import { SEASON0 } from './content/season0.js';
import * as KB from './sport/kickball.js';
import { TEAMS } from './content/teams.js';
import * as DH from './sport/dribblehoops.js';
import * as GI from './sport/gridiron.js';
import * as GSV from './sport/gridsave.js';
import * as GY from './sport/gridyear.js';
import { HOOPS } from './content/hoopteams.js';
import { GRID } from './content/gridteams.js';
import { DRIVERS } from './content/drivers.js';
import { CIRCUIT, TRACKS, REF_LAP } from './sport/track.js';
import * as BR from './sport/beastrace.js';
import { playedOn, once, simKey } from './played.js';
import { runJob } from './sport/work.js';
import { CONFERENCES, playoffField } from './content/conferences.js';
import { BEASTS, styleOf } from './content/beasts.js';
import { JOCKEYS, SILKS } from './content/jockeys.js';
import { archive } from './archive.js';
import { todayOpen, todayPut, todayDay } from './today.js';
import { derive } from './sport/derive.js';

const META_KEY = 'rollingparadise.meta.v1', RUN_KEY = 'rollingparadise.run.v1';
// the run in play and the profile stay in localStorage; everything else this file keeps is history, in the archive
const local = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const store = archive;
export function loadMeta() {
  const base = { jackets: ['standard'], wallets: ['worn_cloth', 'duct_tape'], kept: [], atm: 0, debit: false, ladder: [], runs: 0, best: 0, crowns: 0 };
  try { return { ...base, ...JSON.parse(local()?.getItem(META_KEY) || '{}') }; } catch { return base; }
}
export const saveMeta = (m) => { try { local()?.setItem(META_KEY, JSON.stringify(m)); } catch { /* storage unavailable */ } };
export const saveRun = (run) => { try { local()?.setItem(RUN_KEY, JSON.stringify({ ...run, rng: run.rng.s })); } catch { /* storage unavailable */ } };
export const clearRun = () => { try { local()?.removeItem(RUN_KEY); } catch { /* storage unavailable */ } };
// shop chips renamed after the workbook's chip list: carry owned counts over to the new ids
function migrate(run) {
  if (!run.tickets) { // bets placed before tickets were kept in the wallet: each game's become a plain ticket, settled or not
    run.tickets = [];
    for (const ev of run.fs?.book?.events || []) if (ev.bets?.length || ev.bet) { const bets = ev.bets || [ev.bet];
      if (ev.done) continue; // (those were paid out as they settled)
      run.tickets.push({ id: (run.nextTicket = (run.nextTicket || 0) + 1), parlay: false, stake: bets.reduce((n, b) => n + (b.stake || 0), 0), at: Date.now(), floor: run.floor,
        legs: bets.map((b) => { const pr = ev.field[b.pick]?.mk?.[b.market || 'win'] || ev.field[b.pick] || {}; return { key: ev.key, sport: ev.sport, pick: b.pick, market: b.market || 'win', stake: b.stake, pay: pr.pay ?? 1, label: pr.label ?? '', real: pr.real ?? pr.p ?? 0.5, p: pr.p ?? 0.5 }; }) });
      ev.bets = run.tickets[run.tickets.length - 1].legs; }
  }
  if (run.pass == null) { // the Royal Card became the Casino Pass; a run already on a floor holds that floor's pass, unless the card was dropped
    run.pass = run.cards?.includes('royal') ? Math.max(1, run.floor || 0) : 0; if (run.cards) run.cards = run.cards.filter((c) => c !== 'royal'); }
  if (run.cards) run.cards = run.cards.filter((c) => !D.RETIRED_CARDS.includes(c)); // Business Cards became High Roller traits; Paradise and Resist cards are gone; discount cards became coupons
  if (!Array.isArray(run.coupons)) run.coupons = []; // coupons came after the ticket fold
  if (run.cards) run.cards = run.cards.map((c) => D.RENAMED_CARDS[c] || c);
  if (run.cards?.includes('suite')) run.cards = run.cards.filter((c) => c !== 'suite'); // the one Suite Key became a key per floor
  // Suite Keys are passes now (run.keys, each cut for a room); a key card held by an older save moves over
  if (run.cards?.some((c) => /^suite_\d$/.test(c))) { run.keys = run.keys || []; for (const c of run.cards.filter((x) => /^suite_\d$/.test(x))) { const f = +c.slice(6); if (!run.keys.some((k) => k.floor === f)) run.keys.push({ floor: f, room: `${f}${String((run.nextId * 37 + f * 11) % 100).padStart(2, '0')}` }); } run.cards = run.cards.filter((x) => !/^suite_\d$/.test(x)); }
  // business cards were a list of traits with one carried; they are cards now, in the wallet (as many as it has room for, the carried one first)
  if (run.bizCards) { const ids = [run.trait, ...run.bizCards].filter((t, i, a) => t && a.indexOf(t) === i).map((t) => Object.keys(D.ROSTER).find((r) => D.ROSTER[r].boss && D.ROSTER[r].trait === t)).filter(Boolean).map(D.bizCardId);
    run.cards = run.cards || []; for (const id of ids) if (D.CARDS[id] && !run.cards.includes(id) && walletCards(run).length < walletOf(run).slots) run.cards.push(id); delete run.bizCards; delete run.trait; }
  if (run.suiteKey && run.floor && !(run.keys || []).some((k) => k.floor === run.floor)) (run.keys = run.keys || []).push({ floor: run.floor, room: `${run.floor}${String((run.nextId * 37) % 100).padStart(2, '0')}` });
  if (typeof run.punches === 'number') { run.punch = run.punches && D.CARDS.punch ? { punch: run.punches } : {}; delete run.punches; } // punch cards count their own punches
  if (!Array.isArray(run.passes)) run.passes = run.pass ? [run.pass] : []; // a wallet can hold more than one pass
  if (!(run.v >= 2)) { for (const t of run.tricks || []) if (t.id === 'advance') t.id = 'fallback'; run.v = 2; } // the workbook's Advance became Fall Back when the Owl's Advance came
  for (const t of run.tricks || []) { // Trick Trader upgrades are gone: an upgraded trick becomes the foil it played as
    if (t.wear == null) t.wear = D.WEAR.good;
    if (t.up) { t.foil = Math.max(t.foil || 0, t.up); t.rar = 'foil'; } delete t.up; if (!t.rar) t.rar = t.foil ? 'foil' : 'basic';
    if (t.foil > 1) t.foil = 1; // Holo and Prism are gone: a Foil is one tier stronger
    delete t.q; } // quality is rated from the trick, never kept on a copy (an old save's tiered copies are the one trick)
  for (const box of [run.chips, run.plan?.resist]) { if (!box) continue;
    for (const [old, now] of Object.entries(D.SHOP_RENAMES)) if (old in box) { if (now) box[now] = (box[now] || 0) + box[old]; delete box[old]; } }
}
export function loadRun() {
  try { const raw = local()?.getItem(RUN_KEY); if (!raw) return null; const run = JSON.parse(raw); const s = run.rng; run.rng = new RNG(0); run.rng.s = s; migrate(run); return run; } catch { return null; }
}

// A trick: its wear (its condition) and its print: rarity, Foil, a Misprint's changes, Gem Mint. It carries no quality:
// there is one of each trick, and its quality is always rated from what it is (data.js rateTrick, read with qOf).
// A Foil is the upgrade (a print that plays a tier stronger), never a second version of the trick.
const mkTrick = (run, id, o = {}) => { const t = { uid: run.nextId++, id, wear: o.wear ?? D.WEAR.good, rar: o.rar || (o.foil ? 'foil' : 'basic') };
  if (o.foil) t.foil = o.foil; if (o.mis) t.mis = o.mis; if (o.gem) t.gem = true; return t; };
const printOf = (t) => ({ foil: t.foil, rar: t.rar, mis: t.mis }); // a copy keeps the print, not the wear
const mkDie = (run, type, mat = D.DEFAULT_MAT) => ({ id: run.nextId++, type, mat, up: [] });
const ledger = (run, label, amt) => { run.ledger.push({ label, amt, floor: run.floor }); if (run.ledger.length > 200) run.ledger.shift(); };
export const hasCard = (run, id) => run.cards.includes(id);
// The wallet: everything you collect is a card or a pass. A card (punch cards, memberships, notes, trading
// cards...) takes one of the wallet's card slots; a pass (a floor's pass, a Suite Key) takes one of its pass slots.
// Coupons ride in the wallet's ticket fold, beside the Sports Book's tickets (see coupons below). Nothing rides anywhere
// else: there is no lanyard.
// The traits you play by: one for every High Roller's business card in your wallet. Each High Roller has their own
// card, and one whose card you hold stays away for the run (newFloor), so no card is ever held twice; two cards with
// the same kind of trait both count.
export const bizRollers = (run) => [...new Set((run.cards || []).filter((c) => D.CARDS[c]?.kind === 'business').map((c) => D.CARDS[c].roller))];
export const traitsOf = (run) => bizRollers(run).map((r) => D.ROSTER[r]?.trait).filter(Boolean);
export const walletCards = (run) => run.cards.filter((id) => D.CARDS[id]?.kind !== 'key');
export const walletOf = (run) => D.WALLETS[run.wallet] || D.WALLETS.worn_cloth;
export const walletFull = (run) => walletCards(run).length >= walletOf(run).slots;
// returns false and holds the card as pending when the wallet has no room
export function addCard(run, id) {
  if (hasCard(run, id)) return true;
  if (D.CARDS[id]?.kind === 'key') return false; // a Suite Key is a pass (addKey)
  if (walletFull(run)) { run.pendingCard = id; return false; }
  run.cards.push(id); return true;
}
export function resolvePending(run, dropId) {
  const id = run.pendingCard; run.pendingCard = null; if (!id || !dropId) return;
  run.cards = run.cards.filter((x) => x !== dropId); run.cards.push(id);
}
export function dropCard(run, id) { if (!hasCard(run, id)) return false; run.cards = run.cards.filter((x) => x !== id); return true; }
// ---------- shop cards ----------
// the cards you hold of one kind for one shop (content/cards.js)
const cardsFor = (run, kind, shop) => run.cards.filter((id) => D.CARDS[id]?.kind === kind && D.CARDS[id].shop === shop);
export const memberOf = (run, shop) => cardsFor(run, 'membership', shop).length > 0;
// how many floors early a membership opens that shop's items
export const earlyAt = (run, shop) => Math.max(0, ...cardsFor(run, 'membership', shop).map((id) => D.CARDS[id].early || 0));
// the percentage off at a shop: a shop's discount comes with its membership (the best one you hold)
export const offAt = (run, shop) => Math.max(0, ...cardsFor(run, 'membership', shop).map((id) => D.CARDS[id].pct || 0));
// ---------- coupons ----------
// A coupon (content/cards.js kind 'coupon') is exchanged at its shop for the one item it names: that item costs nothing
// and the coupon is spent. Coupons ride in the wallet's ticket fold (run.coupons), beside the Sports Book's tickets: the
// fold has room for as many coupons as it has for tickets (the wallet's `tickets`), and they never take a card slot.
// They are dealt at the start of a run (STARTER_COUPONS) and found in the Dodgy Corner; like tickets, they do not
// outlast the run.
export const couponsOf = (run) => (run.coupons || []).filter((id) => D.CARDS[id]?.kind === 'coupon' || D.CARDS[id]?.kind === 'gift');
// ---------- gift cards ----------
// A gift card (kind 'gift') is for one shop's own special gift, not on its shelf: brought to that shop it is traded for
// the gift, the cost covered. It rides in the ticket fold beside the coupons.
export const giftsAt = (run, shop) => (run.coupons || []).filter((id) => D.CARDS[id]?.kind === 'gift' && D.CARDS[id].shop === shop);
export function redeemGift(run, id) {
  const c = D.CARDS[id]; if (c?.kind !== 'gift' || !dropCoupon(run, id)) return null; const G = c.give || {};
  if (G.k === 'trick') { const q = Math.min(4, run.floor || 1), pool = D.TRICK_IDS.filter((t) => D.qualityOf(D.TRICKS[t]) === q && (!D.TRICKS[t].cls || D.TRICKS[t].cls === run.cls) && !D.TRICKS[t].retired);
    const t = mkTrick(run, run.rng.pick(pool.length ? pool : D.TRICK_IDS), { foil: G.foil ? 1 : 0, wear: D.WEAR.mint, gem: !!G.gem }); run.tricks.push(t); run.news.push(tx('run.gift-got', { name: D.TRICKS[t.id].name })); return { trick: t }; }
  if (G.k === 'die') { const d = mkDie(run, G.type || 'd6', G.mat || D.DEFAULT_MAT); run.dice.push(d); run.news.push(tx('run.gift-got', { name: `${G.mat || ''} ${d.type}`.trim() })); return { die: d }; }
  if (G.k === 'drink') { const d = D.DRINKS.find((x) => x.id === G.id) || D.DRINKS[D.DRINKS.length - 1]; pourDrink(run, d); run.news.push(tx('run.gift-got', { name: d.name })); return { drink: d }; }
  if (G.k === 'chips') { run.chips[G.id] = owned(run, G.id) + (G.n || 1); run.news.push(tx('run.gift-got', { name: `${G.n || 1} ${D.SHOP_CHIPS[G.id]?.name || G.id}` })); return { chips: G.id }; }
  return {};
}
export const couponCap = (run) => ticketCap(run);
export const couponRoom = (run) => couponsOf(run).length < couponCap(run);
export function addCoupon(run, id) { if (!['coupon', 'gift'].includes(D.CARDS[id]?.kind) || !couponRoom(run)) return false; (run.coupons ||= []).push(id); return true; }
export function dropCoupon(run, id) { const i = (run.coupons || []).indexOf(id); if (i < 0) return false; run.coupons.splice(i, 1); return true; }
// whether a coupon names this item. A die size names any die of that size (and a cast of it at the Diesmith).
const couponFits = (c, item) => item != null && c.item != null && String(c.item) === String(item);
// a coupon you hold that is good for this item at this shop
export const couponFor = (run, shop, item) => (item == null ? null : couponsOf(run).find((id) => D.CARDS[id].shop === shop && couponFits(D.CARDS[id], item)) || null);
// a full punch card for this shop whose free item this is (free 'any', or the item's id)
const punchReady = (run, shop, item) => (item == null ? null : cardsFor(run, 'punch', shop).find((id) => { const c = D.CARDS[id]; return (run.punch?.[id] || 0) >= (c.punches || 5) && (c.free === 'any' || !c.free || c.free === item); }) || null);
export const punchesOf = (run, id) => run.punch?.[id] || 0;
// a price at a shop, with your wallet: free on a full punch card or a coupon for it, else the membership's discount.
// item: what is bought (for punches and coupons)
export const price = (run, shop, base, item = null) => (devFree(run) || freeBy(run, shop, item) ? 0 : Math.max(1, Math.round(base * (1 - offAt(run, shop) / 100))));
// what makes this item free here: 'punch' (a full punch card), 'coupon' (a coupon for it), or null
export const freeBy = (run, shop, item) => (punchReady(run, shop, item) ? 'punch' : couponFor(run, shop, item) ? 'coupon' : null);
// after buying at a shop: punch cards take their punch (or are spent on a free item), and memberships earned are given
function bought(run, shop, item, cost) {
  run.punch = run.punch || {}; const byPunch = cost === 0 && !devFree(run) ? punchReady(run, shop, item) : null;
  const byCoupon = cost === 0 && !devFree(run) && !byPunch ? couponFor(run, shop, item) : null;
  if (byCoupon) { dropCoupon(run, byCoupon); run.news.push(tx('run.coupon-used', { name: D.CARDS[byCoupon].name })); }
  for (const id of cardsFor(run, 'punch', shop)) { const c = D.CARDS[id];
    if (id === byPunch) { run.punch[id] = 0; continue; }
    if (c.per === 'visit') { run.fs.punched = run.fs.punched || {}; if (run.fs.punched[id]) continue; run.fs.punched[id] = true; }
    run.punch[id] = Math.min(c.punches || 5, (run.punch[id] || 0) + 1); }
  run.fs.boughtAt = run.fs.boughtAt || {}; const n = (run.fs.boughtAt[shop] = (run.fs.boughtAt[shop] || 0) + 1);
  for (const [id, c] of Object.entries(D.CARDS)) if (c?.kind === 'membership' && c.shop === shop && c.earn?.buys && n >= c.earn.buys && !hasCard(run, id)) {
    run.cards.push(id); run.news.push(tx('run.membership-earned', { name: c.name, n })); }
}
// what a shop has left of something on this floor (it restocks on the next): its stock less what you have bought here
export const stockLeft = (run, key, max) => Math.max(0, max - (run.fs?.taken?.[key] || 0));
const takeStock = (run, key) => { run.fs.taken = run.fs.taken || {}; run.fs.taken[key] = (run.fs.taken[key] || 0) + 1; };
function spend(run, amt, label) { if (run.purse < amt) return false; run.purse -= amt; run.stats.spent += amt; ledger(run, label, -amt); return true; }

// who: a Roller id (ROLLERS), or a class id for the first Roller of that class
import * as CAL from './content/calendar.js';
export function newRun(who, jacketReq = 'standard', seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, gear = {}) {
  const roller = D.rollerOf(who), Rl = D.ROLLERS[roller], cls = Rl.cls;
  const jacket = jacketFits(cls, jacketReq) ? jacketReq : 'standard'; // a level 0 jacket only fits the class it was cut for
  const kept = [].concat(gear.passes ?? gear.pass ?? []).filter((f) => f > 0);
  const run = { v: 2, rng: new RNG(seed), seed, cls, roller, worth0: Rl.worth ?? D.SHOPS.door.welcome ?? 200, crownCase: [], wearing: null, jacket, wallet: gear.wallet || 'worn_cloth', pass: 0, passes: [], pendingCard: null, floor: 0, purse: 0, nextId: 1, dice: [], tricks: [], chips: {},
    drink: null, cards: [], punch: {}, rest: null, suiteKey: false, phase: 'intro', fs: null, bets: [], news: [], ledger: [], ascent: null,
    plan: { spacing: 'row', stacking: 'maxed', counts: null, resist: {}, layout: Rl.layout?.length ? JSON.parse(JSON.stringify(Rl.layout)) : null }, // your Roller's own position, to change before each bout
    stats: { bouts: 0, wins: 0, losses: 0, spent: 0, won: 0, turns: 0, dd: 0 } };
  // Coat Check passes kept in the wallet from the last run (as many as its pass slots hold, before the floor passes)
  run.claims = (gear.claims || []).filter((c) => c && c.no && c.lot).slice(0, passCap(run.wallet)).map((c) => ({ no: c.no, lot: c.lot }));
  for (const f of kept) addPass(run, f);
  for (const [type, n] of Object.entries(Rl.dice || {})) for (let i = 0; i < n; i++) run.dice.push(mkDie(run, type));
  run.tricks = (Rl.tricks || []).filter((id) => D.TRICKS[id]).map((id) => mkTrick(run, id));
  // cards kept from the last run are on the dresser; starters top the wallet up to two
  const slots = walletOf(run).slots; run.cards = (gear.kept || []).map((id) => D.RENAMED_CARDS[id] || id).filter((id) => D.CARDS[id]).slice(0, slots);
  for (const id of run.rng.shuffle(D.STARTER_CARDS)) { if (run.cards.length >= Math.min(2, slots)) break; if (!run.cards.includes(id)) run.cards.push(id); }
  // two starter coupons go into the ticket fold
  run.coupons = []; for (const id of run.rng.shuffle(D.STARTER_COUPONS)) { if (run.coupons.length >= Math.min(2, couponCap(run))) break; if (!run.coupons.includes(id)) addCoupon(run, id); }
  pocketMoney(run); // a jacket worn in finds its money
  run.day = CAL.nextDay(); startDay(run); // (SL-1 a run is a day: the calendar moves on one, and the day's early games are played before you get to the Book)
  return run;
}

// Where Balance, Versatility and Depth come from, for the position's hover text: [[source, amount], ...]
export function dimsWhy(run, extra = {}) {
  const K = D.CLASSES[run.cls], out = { balance: [], versatility: [], depth: [] };
  const add = (src, mods) => { for (const k of Object.keys(out)) if (mods?.[k]) out[k].push([src, mods[k]]); };
  add(`${K.name} class`, K.bvd); add(`${D.JACKETS[run.jacket]?.name} jacket`, D.JACKETS[run.jacket]?.mods);
  for (const id of run.cards) add(D.CARDS[id]?.name, D.CARDS[id]?.mods);
  const keys = Object.keys(out); for (let i = 0; i < (extra.position || 0); i++) add('Position tilt', { [keys[i % 3]]: 1 });
  return out;
}
// effective attributes: class + jacket + cards + rest + cheat tilts
export function rollerStats(run, extra = {}) {
  const K = D.CLASSES[run.cls], v = { ...K.tip, charisma: 0, cunning: 0, conviction: 0, ...K.bvd }; // CCC: only what gear adds (the table earns the rest)
  const add = (mods) => { for (const [k, n] of Object.entries(mods || {})) v[k] = (v[k] || 0) + n; };
  add(D.JACKETS[run.jacket]?.mods); for (const id of run.cards) add(D.CARDS[id]?.mods);
  if (run.rest && run.rest.bouts > 0) add({ [K.primary]: run.rest.amt });
  const bvdKeys = ['balance', 'versatility', 'depth'];
  for (let i = 0; i < (extra.position || 0); i++) v[bvdKeys[i % 3]] += 1;
  const dims = { cols: D.BASE_DIMS.cols, stackMax: Math.max(1, D.BASE_DIMS.stackMax + v.balance), meterRows: Math.max(1, D.BASE_DIMS.meterRows + v.versatility), barRows: Math.max(1, D.BASE_DIMS.barRows + v.depth) };
  return { v, dims, tip: { trickery: Math.max(1, v.trickery), ingenuity: Math.max(1, v.ingenuity), proficiency: Math.max(1, v.proficiency) },
    c: { charisma: v.charisma, cunning: v.cunning, conviction: v.conviction }, keep: { vigor: Math.max(0, v.vigor || 0), tenacity: Math.max(0, v.tenacity || 0) } }; // can be below 0: a jacket's cost comes off what the table earns
}
export const maxDenom = (floor) => Math.max(...D.DENOMS.filter((d) => d.floor <= Math.max(1, floor)).map((d) => d.value));
export const denomsFor = (floor) => D.DENOMS.filter((d) => d.floor <= Math.max(1, floor)).map((d) => d.value);
export const noCounts = () => Object.fromEntries(D.DENOM_VALUES.map((v) => [v, 0]));
// the floor a run's chips come from: the Ascent opens every chip
export const chipFloor = (run) => (run.phase === 'ascent' ? D.ASCENT_FLOOR : run.floor || 1);

// ---------- opponents ----------
// The roster (content/roster.js): the opponents who can sit at a floor's tables, or at its head table
export const rosterFor = (floor, table) => Object.entries(D.ROSTER).filter(([, X]) => (table === 'boss' ? X.boss : !X.boss) && (!X.floors || X.floors.includes(floor)) && (table === 'boss' || !X.tables || X.tables.includes(table))).map(([id]) => id);
// the generation options a roster entry sets
// a High Roller dealt by name from BOSSES (no roster entry) takes the trait of the roster entry with that name
// the roster entry an opponent was made from (by its id, or for a High Roller met by name, by that name)
export const rosterIdOf = (o) => (o?.roster && D.ROSTER[o.roster] ? o.roster : Object.keys(D.ROSTER).find((k) => D.ROSTER[k].boss && D.ROSTER[k].name === o?.name) || null);
const bossTraitByName = (name) => Object.values(D.ROSTER).find((x) => x.boss && x.name === name)?.trait || null;
function rosterOpts(id, o = {}) { const X = D.ROSTER[id]; if (!X) return o; return { ...o, name: X.name, roster: id, ...(X.cls && D.CLASSES[X.cls] ? { cls: X.cls } : {}) }; }
export function genOpponent(run, floor, worthTarget, o = {}) {
  const X = o.roster ? D.ROSTER[o.roster] : null; if (X?.purse > 0) worthTarget = X.purse;
  const rng = run.rng, cls = o.cls || rng.pick(Object.keys(D.CLASSES)), K = D.CLASSES[cls], f = clamp(floor, 1, 4);
  const tip = { ...K.tip }, c = { charisma: 0, cunning: 0, conviction: 0 }, bvd = { ...K.bvd };
  for (const [k, v] of Object.entries(D.JACKETS[X?.jacket]?.mods || {})) { if (k in tip) tip[k] += v; else if (k in c) c[k] += v; else if (k in bvd) bvd[k] += v; } // its jacket
  if (floor >= 2) tip.proficiency++; if (floor >= 3) tip.ingenuity++; if (floor >= 4) tip.trickery++;
  const why = { balance: [[tx('run.class', { name: K.name }), K.bvd.balance]].filter((x) => x[1]), versatility: [[tx('run.class', { name: K.name }), K.bvd.versatility]].filter((x) => x[1]), depth: [[tx('run.class', { name: K.name }), K.bvd.depth]].filter((x) => x[1]) };
  if (o.boss) { if (floor === 2 || floor === 3) tip[K.primary]++; bvd.balance++; why.balance.push([tx('run.high-roller'), 1]); }
  if (o.weak) { tip.trickery = 1; tip.proficiency = 1; tip.ingenuity = 1; }
  const dims = dimsOf(bvd, o.cols);
  const pools = [null, ['d4', 'd6'], ['d6', 'd8'], ['d6', 'd8', 'd10'], ['d8', 'd8', 'd10', 'd10', 'd20']];
  // its own starting Pouch and Book when the roster gives them; otherwise dice and tricks for the floor
  const ownDice = !o.weak && X?.dice && Object.values(X.dice).some((n) => n > 0) ? Object.entries(X.dice).flatMap(([type, n]) => Array.from({ length: n }, () => type)).filter((k) => D.DICE[k]) : null;
  const dice = ownDice ? ownDice.map((type) => mkDie(run, type)) : Array.from({ length: o.weak ? 3 : 5 + f * 2 + (o.boss ? 2 : 0) }, () => mkDie(run, o.weak ? 'd4' : rng.pick(pools[f])));
  const kit = D.ROLLERS[D.rollerOf(cls)]?.tricks || ['charge'], ownTricks = !o.weak && X?.tricks?.length ? X.tricks.filter((id) => D.TRICKS[id]) : null;
  let ids = o.weak ? ['charge'] : ownTricks ? [...ownTricks] : [...kit];
  if (!o.weak && !ownTricks) { const extra = rng.shuffle(D.TRICK_IDS.filter((id) => !ids.includes(id) && (!D.TRICKS[id].cls || D.TRICKS[id].cls === cls))); ids = ids.concat(extra.slice(0, f + (o.boss ? 1 : 0))); }
  const tricks = ids.map((id) => mkTrick(run, id, { foil: (o.boss ? rng.int(2) : 0) + (o.foil || 0) }));
  // chips: a little petty cash in 1¢ for bidding, the rest in the biggest chips the floor allows
  const md = o.maxDenom || maxDenom(floor), cap = barCapacity(dims);
  let W = worthTarget;
  if (D.BOARD_RULES.scaleOppWorth) {
    const B1 = D.BASE_DIMS_DEFAULT, cap0 = barCapacity({ cols: o.cols || B1.cols, stackMax: Math.max(1, B1.stackMax + bvd.balance), barRows: Math.max(1, B1.barRows + bvd.depth) });
    W = Math.max(1, Math.round(W * cap / cap0));
  }
  let petty = Math.min(W, Math.max(6, Math.round(cap * 0.12)));
  // the big chip: up to 10¢ as before, or the smallest bigger one that fits the worth into the position
  const allowed = D.DENOM_VALUES.filter((v) => v <= md), fits = (v) => petty + Math.ceil(Math.max(0, W - petty) / v) <= cap;
  let big = Math.max(...allowed.filter((v) => v <= 10)); if (!fits(big)) big = allowed.find((v) => v > big && fits(v)) || Math.max(...allowed);
  let nBig = big > 1 ? Math.floor((W - petty) / big) : 0;
  if (nBig + petty > cap) { nBig = cap - petty; }
  if (big === 1) { petty = Math.min(W, cap); nBig = 0; }
  const groups = [{ value: big, count: nBig }, { value: 1, count: petty }].filter((g) => g.count > 0);
  if (K.deploy === 'end') groups.reverse();
  if (o.cols) why.note = tx('run.a-bar-table-only');
  for (const [id, n] of Object.entries(X?.chips || {})) if (n > 0 && D.SHOP_CHIPS[id]) groups.push({ value: 1, count: n, resist: id }); // its own chips
  const drink = X?.drink ? D.DRINKS.find((d) => d.id === X.drink) : null;
  return { name: o.name || rng.pick(D.OPPONENTS), title: o.title || '', cls, floor, ai: true, tip, c, dims, why, deploy: K.deploy, dice, tricks,
    plan: { chips: groups, spacing: X?.deploy?.spacing || 'row', stacking: X?.deploy?.stacking || 'maxed', ...(X?.layout?.length ? { layout: fitLayout(X.layout, dims) } : {}) },
    worth: X?.layout?.length ? layoutWorth(fitLayout(X.layout, dims)) : nBig * big + petty,
    roster: o.roster || null, jacket: X?.jacket || null, sign: X?.sign || null, trait: X?.boss || o.boss ? X?.trait || bossTraitByName(o.name) : null, boss: !!(o.boss || X?.boss), wallet: X?.wallet || null, drink: drink ? { ...drink } : null,
    behave: { ...D.DEFAULT_BEHAVE, ...(X?.behave || {}) }, phases: X?.phases ? JSON.parse(JSON.stringify(X.phases)) : null };
}

// ---------- floors ----------
export function enterFloor(run, floor) {
  const rng = run.rng, F = D.FLOORS[floor], names = rng.shuffle(D.OPPONENTS);
  // roster entries take their seats in the shuffled name order, so an unchanged roster deals the floor as before
  const byName = new Map(names.map((n, i) => [n, i])), pool = rosterFor(floor, null).sort((x, y) => (byName.get(D.ROSTER[x].name) ?? 1e9) - (byName.get(D.ROSTER[y].name) ?? 1e9)), seat = (i) => { const k = pool.findIndex((id) => !D.ROSTER[id].tables || D.ROSTER[id].tables.includes(i)); return k < 0 ? null : pool.splice(k, 1)[0]; };
  // a High Roller whose business card you hold (won this run, or kept and brought back in) does not sit down again
  const held = bizRollers(run), every = rosterFor(floor, 'boss'), free = every.filter((id) => !held.includes(id)), bosses = free.length ? free : every;
  keepGames(run); // (the games your tickets ride on come with you)
  closeSlate(run); // (SL-2 the day's games the last floor offered that nobody bet on: played and in the records, as of the floor left)
  run.floor = floor; run.phase = 'floor'; run.suiteKey = false;
  playedOn(run); // (the games played on the floors before it let go, played.js)
  // (each floor is a day of the calendar: past the run's first floor, the calendar moves on a day and that day's morning
  // games are played before you get to the Book; docs: claude/sports-sim-memory-readout.md)
  if (run.dayFloor != null && run.dayFloor !== floor) { run.day = CAL.nextDay(); startDay(run); }
  run.dayFloor = floor;
  leagueDay(run); // (a new floor, a new stage of the Prize Packing league's tournament: everything before it wrestled)
  beastDay(run, null, -1); // (and a card run at Paradise Downs)
  run.fs = {
    tables: F.worth.map((w, i) => ({ opp: genOpponent(run, floor, Math.round(w * (0.9 + rng.next() * 0.2)), rosterOpts(seat(i), { name: names[i] })), beaten: false, seen: i === 0, felt: rng.pick(D.FELT_POOL) })),
    boss: { opp: genOpponent(run, floor, F.boss, bosses.length ? rosterOpts(rng.pick(bosses), { boss: true, title: tx('run.high-roller') }) : { boss: true, name: rng.pick(D.BOSSES[floor]), title: tx('run.high-roller') }), beaten: false, felt: 'royal' },
    bossOpen: false, lastWin: null, ddStreak: 0, tiers: { challenge: 0, cheat: 0 },
    shop: null, restocks: 0, bought: 0, secret: null, pack: null,
    lounge: genLounge(run, floor), book: genBook(run, floor), searched: false, dice: null, day: run.day ?? 0,
  };
  run.fs.shop = genShelf(run);
  run.fs.packRolls = sealPacks(run); run.fs.trades = genTrades(run); run.fs.offered = 0; // (after the tables: a trade asks for what they hold)
  run.news = [tx('run.floor', { floor, name: F.name, line: F.line })];
  addPass(run, floor); // each floor's pass goes in the wallet (taking the lowest one's slot when the wallet is full)
  return run.fs;
}
// The floor is a short path: table 1 first, then a choice between tables 2 and 3 (playing one closes the other), then
// the High Roller. A table is played once: win or lose, it is closed (TUNING.wager.rematch lets a lost one be played
// again). The High Roller sits down once both of your tables are played, whoever won them (bossNeedsWins: only if you
// won them), and the stairs open once the High Roller has been played (bossToClimb: only once beaten).
const W = () => D.TUNING.wager;
export const tableDone = (t) => !!t.beaten || (!!t.lost && !W().rematch); // closed: nothing more to play there
export const choiceMade = (run) => run.fs.tables.slice(1).some(tableDone);
export function tableState(run, i) {
  const t = run.fs.tables[i];
  if (t.beaten) return 'beaten';
  if (tableDone(t)) return 'lost';
  if (i === 0) return 'open';
  if (!tableDone(run.fs.tables[0])) return 'later';
  return choiceMade(run) ? 'passed' : 'open';
}
export const tableOpen = (run, i) => tableState(run, i) === 'open';
// how many more tables stand between you and the High Roller
export const tablesLeft = (run) => (tableDone(run.fs.tables[0]) ? 0 : 1) + (choiceMade(run) ? 0 : 1);
const tablesWon = (run) => run.fs.tables[0].beaten && run.fs.tables.slice(1).some((t) => t.beaten);
// the High Roller will sit down: both tables played (won, if the House asks for wins), or a Double Down won
export const bossReady = (run) => !!run.fs.bossOpen || (!tablesLeft(run) && (!W().bossNeedsWins || tablesWon(run)));
export const bossDone = (run) => !!run.fs.boss.beaten || (!!run.fs.boss.lost && !W().rematch);
// the stairs are open: the High Roller played (beaten, if the House asks for that)
export const stairsOpen = (run) => !!run.fs.boss.beaten || (!!run.fs.boss.lost && !W().bossToClimb);
// ---------- what a seat costs ----------
// A table's wager is its own (FLOORS[floor].wager, by table; unset: a quarter of its Roller's worth): you put it up to
// sit down, the multiplier pays on it, and it is lost with your position when you lose. The rest of your purse goes
// into your Stake as far as you choose, and what you leave in the purse is yours whatever happens.
// At the High Roller (bossAllIn) there is no set wager: everything you leave off the table is wagered, and matched.
export const allIn = (kind) => kind === 'boss' && !!W().bossAllIn;
export function wagerOf(run, kind, idx = 0) {
  if (kind !== 'table' && kind !== 'boss') return 0;
  if (allIn(kind)) return 0; // set by what is left off the table (startTable)
  const F = D.FLOORS[run.floor] || {}, entry = kind === 'boss' ? run.fs.boss : run.fs.tables[idx];
  const own = kind === 'boss' ? F.bossWager : Array.isArray(F.wager) ? F.wager[idx] : F.wager;
  return Math.max(0, Math.round((own ?? (entry?.opp?.worth || 0) / 4) * (1 + (D.JACKETS[run.jacket]?.wager || 0) / 100))); // a jacket's wager modifier, a percent up or down
}
// A table's Pit is sunk by its own Balance (FLOORS[floor].pit, by table; bossPit for the High Roller); unset, the tuner's
export const pitBalanceOf = (run, kind, idx = 0) => { const F = D.FLOORS[run.floor] || {}, own = kind === 'boss' ? F.bossPit : Array.isArray(F.pit) ? F.pit[idx] : F.pit; return own ?? undefined; };
// Money in the pocket: a jacket with a purse pays it the first time it is worn in a run (walking in wearing it, or
// putting it on in the Suite), once per jacket per run. → what it paid
export function pocketMoney(run) {
  const J = D.JACKETS[run.jacket], n = Math.max(0, J?.purse | 0); run.pocketed = run.pocketed || [];
  if (!n || run.pocketed.includes(run.jacket)) return 0; run.pocketed.push(run.jacket); run.purse += n; ledger(run, tx('run.pocket-money', { name: J.name }), n); return n;
}
// What you bring to a bout: your Book and Pouch less what you leave out (run.leave: trick uids and die ids, set at the
// Coat Check or when you sit down). What is left out is still yours; it just is not played that match. There is no cap.
export const leftOut = (run) => (run.leave ||= { tricks: [], dice: [] });
export const broughtTricks = (run) => run.tricks.filter((x) => !leftOut(run).tricks.includes(x.uid));
export const broughtDice = (run) => run.dice.filter((x) => !leftOut(run).dice.includes(x.id));
// leave a trick or a die out of the next bouts, or bring it back (the last of either always comes) → false if refused
export function toggleBring(run, kind, id) {
  const L = leftOut(run), list = L[kind], i = list.indexOf(id), bring = kind === 'tricks' ? broughtTricks(run) : broughtDice(run);
  if (i >= 0) { list.splice(i, 1); return true; }
  if (bring.length <= 1) return false; list.push(id); return true;
}
// the least purse that gets you a seat: the wager, and something to put on the table
export const buyIn = (run, kind, idx = 0) => wagerOf(run, kind, idx) + Math.max(1, W().minStake ?? 1);
export const canAfford = (run, kind, idx = 0) => run.purse >= buyIn(run, kind, idx);
// what the purse can put into the Stake for the bout being set up (run.hold: the wager set aside for it)
export const stakeBudget = (run) => Math.max(0, run.purse - (run.hold || 0));
// every game still open on this floor, and whether you can afford any of them
export function gamesOpen(run) {
  const out = []; if (!run.fs) return out;
  run.fs.tables.forEach((t, i) => { if (tableOpen(run, i)) out.push({ kind: 'table', idx: i, cost: buyIn(run, 'table', i) }); });
  if (bossReady(run) && !bossDone(run)) out.push({ kind: 'boss', idx: 0, cost: buyIn(run, 'boss', 0) });
  return out;
}
// Shown the door: there is still a game to play here, you cannot afford any of them, and the stairs are not open.
// (Selling a die or a trick, or a bet coming in, can still get you back to a table: the floor says so first.)
export const stranded = (run) => { if (!W().forcedExit || run.phase !== 'floor' || !run.fs || stairsOpen(run)) return false; const g = gamesOpen(run); return g.length > 0 && !g.some((x) => run.purse >= x.cost); };

function genShelf(run) {
  const rng = run.rng, f = run.floor, out = [];
  const own = new Set(run.tricks.map((t) => t.id));
  for (const cls of ['hustler', 'rascal', 'technician', null]) {
    const pool = D.TRICK_IDS.filter((id) => D.TRICKS[id].cls === cls); const fresh = pool.filter((id) => !own.has(id));
    // the shelf leans toward tricks of the floor's quality (a step up or down by the tuner's chances): it picks among the
    // tricks nearest that quality, and each sells at its own
    const S = D.TUNING.shops, want = clamp(f + (rng.chance(S.shelfUp) ? 1 : 0) - (rng.chance(S.shelfDown) ? 1 : 0), 1, 4), from = fresh.length ? fresh : pool;
    const gap = Math.min(...from.map((x) => Math.abs(D.qualityOf(D.TRICKS[x]) - want))), id = rng.pick(from.filter((x) => Math.abs(D.qualityOf(D.TRICKS[x]) - want) === gap)), q = D.qualityOf(D.TRICKS[id]);
    out.push({ key: run.nextId++, trick: mkTrick(run, id, { wear: D.WEAR.excellent }), cost: D.perFloor(D.SHOPS.trader.price, f, 50) * q, left: D.perFloor(D.SHOPS.trader.stock, f, 1) }); // off the shelf: Excellent
  }
  return out;
}
export const restockCost = (run) => price(run, 'trader', D.perFloor(D.SHOPS.trader.restock, run.floor, 100) + (D.SHOPS.trader.restockStep ?? 100) * run.fs.restocks);
export function restock(run) { if (!spend(run, restockCost(run), tx('run.trick-trader-restock'))) return false; run.fs.restocks++; run.fs.shop = genShelf(run); return true; }
export function buyTrick(run, key) {
  const it = run.fs.shop.find((x) => x.key === key), cost = it && price(run, 'trader', it.cost, it.trick.id); if (!it || !spend(run, cost, tx('run.bought', { name: D.TRICKS[it.trick.id].name }))) return false;
  // the shelf has `left` of each: you take a copy (the last one off the shelf)
  it.left = (it.left ?? 1) - 1; run.tricks.push(it.left > 0 ? { ...it.trick, uid: run.nextId++ } : it.trick); if (it.left <= 0) run.fs.shop = run.fs.shop.filter((x) => x !== it); run.fs.bought++;
  bought(run, 'trader', it.trick.id, cost);
  return true;
}
// Foil packs: no more upgrades at the Trader; better tricks come in better sets. Five tricks of the set's quality,
// all Mint (each may be Gem Mint); four plain prints (some Foil) and one rarer: a Misprint, a Reprint or a high foil.
export const packOpen = (run, q) => run.floor + earlyAt(run, 'trader') >= D.PACKS[q].floor;
export const packCost = (run, q) => price(run, 'trader', D.perFloor(D.SHOPS.trader.packPrice, run.floor, 200) * q, `pack:${q}`);
export const packLeft = (run, q) => stockLeft(run, `pack:${q}`, D.perFloor(D.SHOPS.trader.packStock, run.floor, 1));
// a misprint: one fault, picked by weight from the kinds of fault (D.MISPRINTS) that can happen to this trick
function misprint(rng, id) {
  const def = D.TRICKS[id], kinds = Object.keys(D.MISPRINTS);
  for (let tries = 0; tries < 6; tries++) { const k = rng.weighted(kinds, (x) => D.MISPRINTS[x].weight || 1), m = D.MISPRINTS[k].roll(rng, def); if (m) return m; }
  return { trait: 1 };
}
export function rollPack(run, q, rng = run.rng) {
  // a pack is a set by quality: its tricks are the ones made at that quality (or the nearest there is)
  const all = D.TRICK_IDS.filter((id) => !D.TRICKS[id].cls || D.TRICKS[id].cls === run.cls || rng.chance(0.3)), near = Math.min(...all.map((id) => Math.abs(D.qualityOf(D.TRICKS[id]) - q)));
  const pool = all.filter((id) => Math.abs(D.qualityOf(D.TRICKS[id]) - q) === near);
  const S = D.TUNING.shops;
  return Array.from({ length: S.packSize }, (_, k) => {
    const id = rng.pick(pool), o = { wear: D.WEAR.mint, gem: rng.chance(S.gemChance) };
    if (k < S.packSize - 1) { if (rng.chance(S.packFoil)) o.foil = 1; }
    // the rare slot: a Misprint, a Reprint (of a trick marked for reprint, retired ones included) or a Foil
    else { const r = rng.next(), rp = D.reprintable(); if (r < 0.35) { o.rar = 'misprint'; o.mis = misprint(rng, id); } else if (r < 0.65 && rp.length) { o.rar = 'reprint'; return mkTrick(run, rng.pick(rp), o); } else { o.foil = 1; o.gem = o.gem || rng.chance(0.1 * q); } }
    return mkTrick(run, id, o);
  });
}
export function buyPack(run, q) {
  const cost = D.PACKS[q] && packCost(run, q);
  if (!D.PACKS[q] || !packOpen(run, q) || packLeft(run, q) <= 0 || !spend(run, cost, tx('run.opened-a-foil-pack', { name: D.PACKS[q].name }))) return null;
  // the floor's packs were sealed when it was made (so a trade can point into one): the next of this set, else a fresh one
  const k = run.fs.taken?.[`pack:${q}`] || 0, sealed = run.fs.packRolls?.[q]?.[k];
  takeStock(run, `pack:${q}`); bought(run, 'trader', `pack:${q}`, cost);
  const got = sealed ? sealed.map((t) => ({ ...t, uid: run.nextId++ })) : rollPack(run, q); run.tricks.push(...got); run.fs.pack = { q, uids: got.map((t) => t.uid) }; return got;
}
// what a trick sells for: its quality and the floor, times its condition (Poor does not sell)
export const trickValue = (run, t) => Math.round(25 * Math.max(1, run.floor) * D.qOf(t) * D.CONDITIONS[D.condOf(t)].sell);
export const canSell = (t) => D.condOf(t) !== 'poor';
export function sellTrick(run, uid) {
  const i = run.tricks.findIndex((x) => x.uid === uid); if (i < 0 || run.tricks.length <= 1 || !canSell(run.tricks[i])) return false;
  const v = trickValue(run, run.tricks[i]); ledger(run, tx('run.sold', { name: D.TRICKS[run.tricks[i].id].name }), v); run.tricks.splice(i, 1); run.purse += v; return true;
}
// a Poor trick cannot be sold: the Trader trashes it for you
export function trashTrick(run, uid) {
  const i = run.tricks.findIndex((x) => x.uid === uid); if (i < 0 || run.tricks.length <= 1 || canSell(run.tricks[i])) return false;
  run.tricks.splice(i, 1); return true;
}
export function secretShelf(run) {
  if (!run.fs.secret) { const rng = run.rng; const id = rng.pick(D.TRICK_IDS);
    run.fs.secret = [{ key: run.nextId++, die: 'd10', cost: 5000 }, { key: run.nextId++, die: 'd10', cost: 5000 }, { key: run.nextId++, die: 'd20', cost: 100000 },
      { key: run.nextId++, trick: mkTrick(run, id, { foil: 1, wear: D.WEAR.mint }), cost: 10000 }]; }
  return run.fs.secret;
}
export function buySecret(run, key) {
  const it = run.fs.secret?.find((x) => x.key === key); if (!it || !memberOf(run, 'trader') || !spend(run, devFree(run) ? 0 : it.cost, tx('run.secret-shelf'))) return false;
  if (it.die) run.dice.push(mkDie(run, it.die)); else run.tricks.push(it.trick);
  run.fs.secret = run.fs.secret.filter((x) => x !== it); return true;
}

// ---------- Trick trades and the Offer (docs/TRADES.md) ----------
// Everything here is drawn from its own generator, seeded by the run and the floor, so the floor's other draws (the
// shelf, the tables, the Book) are as they were, and a trade or an offer is the same however often it is looked at.
const sideRng = (run, ...salt) => new RNG(salt.reduce((h, x) => (Math.imul(h ^ (x >>> 0), 0x9e3779b1) + 0x7f4a7c15) >>> 0, (run.seed >>> 0) ^ 0x5bd1e995));
const TS = () => D.SHOPS.trader;
const qOfId = (id) => D.qualityOf(D.TRICKS[id]);
// the best quality this floor deals (a trade's prize may go one above it on a big trade: `peek`)
export const floorQuality = (run) => clamp(run.floor || 1, 1, 4);
// a print better than Basic: Foil, a Misprint (most faults are for the better), or a Reprint where one is marked
function rarePrint(rng, id) {
  const rp = D.reprintable(), r = rng.next();
  if (rp.includes(id) && r < 0.2) return { rar: 'reprint' };
  if (r < 0.3) return { rar: 'misprint', mis: misprint(rng, id) };
  return { foil: 1 };
}
const isRare = (t) => !!(t.foil || (t.rar && t.rar !== 'basic'));
// The floor's packs, sealed when it is made: for each set open here, as many packs as the Trader stocks
function sealPacks(run) {
  const out = {}, rng = sideRng(run, run.floor, 1), id0 = run.nextId;
  for (const P of D.PACKS.slice(1)) if (packOpen(run, P.q)) out[P.q] = Array.from({ length: packLeft(run, P.q) }, () => rollPack(run, P.q, rng));
  run.nextId = id0; // (sealed tricks take their uids when they come out: the run's other ids are as they were)
  return out;
}
// where a trick can be found on this floor: { id, src: 'book' | 'pack' | 'table', q (a pack's set), k (pack or table) }
function tradeSources(run) {
  const fs = run.fs, out = [];
  for (const t of run.tricks) out.push({ id: t.id, src: 'book' });
  for (const [q, packs] of Object.entries(fs.packRolls || {})) packs.forEach((p, k) => { for (const t of p) out.push({ id: t.id, src: 'pack', q: +q, k }); });
  fs.tables.forEach((T, k) => { for (const t of T.opp.tricks) out.push({ id: t.id, src: 'table', k }); });
  for (const t of fs.boss.opp.tricks) out.push({ id: t.id, src: 'table', k: 'boss' });
  return out;
}
// How a trade of n tricks steps up: 2 → a rarer print or a quality up; 3 → a quality up (maybe a rarer print); 4 → a
// quality up in a rarer print, and now and then (`leap`) two. Never past the floor's reach (a 4-trick trade may `peek`
// one above it): a step that cannot go up is taken as a rarer print instead. The step is from the best trick asked for.
function tradeShape(run, n, rng) {
  const reach = Math.min(4, floorQuality(run) + (n >= 4 ? TS().peek ?? 1 : 0));
  const up = n <= 2 ? (rng.chance(0.5) ? 1 : 0) : n === 3 ? 1 : rng.chance(TS().leap ?? 0.1) ? 2 : 1;
  return { reach, up, rare: up === 0 || (n === 3 && rng.chance(0.5)) || n >= 4, inQ: Math.max(1, reach - up) };
}
function genTrade(run, n, rng, taken) {
  const { reach, up, rare, inQ } = tradeShape(run, n, rng), all = tradeSources(run).filter((x) => qOfId(x.id) <= inQ);
  const W = { book: TS().srcBook ?? 1, pack: TS().srcPack ?? 1, table: TS().srcTable ?? 1.5 }, asks = [];
  for (let i = 0; i < n; i++) {
    const used = new Set(asks.map((a) => a.id)), left = all.filter((x) => !used.has(x.id) && !taken.has(x.id));
    let srcs = [...new Set(left.map((x) => x.src))];
    // spread the trade: the last trick asked comes from somewhere else if every other one came from one place
    const one = asks.length && asks.every((a) => a.src === asks[0].src) ? asks[0].src : null;
    if (i === n - 1 && one && srcs.some((s) => s !== one)) srcs = srcs.filter((s) => s !== one);
    if (!srcs.length) break;
    const src = rng.weighted(srcs, (s) => W[s] || 0.01), from = left.filter((x) => x.src === src);
    asks.push({ ...rng.weighted(from, (x) => qOfId(x.id) ** 2) });
  }
  if (asks.length < 2) return null;
  // the prize: up from the best trick asked for (as far as the floor reaches), a trick of that quality (the nearest
  // there is, never below it), not one asked for, yours or anyone's class
  const top = Math.max(...asks.map((a) => qOfId(a.id))), prizeQ = Math.min(reach, top + up);
  const fits = (id) => !asks.some((a) => a.id === id) && !taken.has(id) && (!D.TRICKS[id].cls || D.TRICKS[id].cls === run.cls) && !D.TRICKS[id].retired && qOfId(id) >= top && qOfId(id) <= top + up;
  const pool = D.TRICK_IDS.filter(fits); if (!pool.length) return null;
  const gap = Math.min(...pool.map((id) => Math.abs(qOfId(id) - prizeQ))), id = rng.pick(pool.filter((x) => Math.abs(qOfId(x) - prizeQ) === gap));
  const print = rare || qOfId(id) <= top ? rarePrint(rng, id) : {};
  return { key: 0, prize: mkTrick(run, id, { ...print, wear: D.WEAR.mint }), asks, fee: D.perFloor(TS().tradeFee, run.floor, 25) * Math.max(1, qOfId(id)), done: false };
}
// 1 to 3 trades a floor (`trades`), of different sizes where there are several: a cheap one and a better one
function genTrades(run) {
  const rng = sideRng(run, run.floor, 2), n = clamp(D.perFloor(TS().trades, run.floor, 3), 0, 3);
  const sizes = n >= 3 ? [2, 3, 4] : n === 2 ? rng.pick([[2, 3], [3, 4], [2, 4]]) : n === 1 ? [rng.range(2, 4)] : [];
  const out = [], taken = new Set(), id0 = run.nextId;
  for (const k of sizes) { const T = genTrade(run, k, rng, taken); if (T) { T.key = out.length + 1; out.push(T); for (const a of T.asks) taken.add(a.id); taken.add(T.prize.id); } }
  run.nextId = id0; // (the prize takes its uid when it is traded for: the run's other ids are as they were)
  return out;
}
// the copies of your Book a trade would take: for each trick asked, the least valuable copy you hold (what it would
// sell for: a worn one before a fresh one, a Basic before a rarer print), each copy used once. Condition does not
// count for or against what goes in; what comes out is Mint. → [trick | null] in the order asked
export function tradeHold(run, T) {
  const used = new Set();
  return T.asks.map((a) => { const mine = run.tricks.filter((t) => t.id === a.id && !used.has(t.uid)).sort((x, y) => (trickValue(run, x) - trickValue(run, y)) || (isRare(x) - isRare(y)) || ((x.wear ?? 100) - (y.wear ?? 100)));
    const t = mine[0] || null; if (t) used.add(t.uid); return t; });
}
// where a trick asked for stands: 'held', or where it is ('pack', 'table') or 'gone' (out of reach)
export function askState(run, T, i) {
  if (tradeHold(run, T)[i]) return 'held';
  const a = T.asks[i], fs = run.fs;
  if (a.src === 'table') { const e = a.k === 'boss' ? fs.boss : fs.tables[a.k]; return e.beaten || e.lost || (a.k !== 'boss' && tableState(run, a.k) === 'passed') ? 'gone' : 'table'; }
  if (a.src === 'pack') return (fs.taken?.[`pack:${a.q}`] || 0) > a.k ? 'gone' : 'pack'; // that pack was opened (and the trick sold since)
  return 'gone'; // it was in your Book
}
// The trades' marks (the tricks they ask for, on the floor, in a Roller's Book, in the take) show once you have been
// to the Trader on this floor and seen what is posted.
export const traderSeen = (run) => !!run.fs?.traderSeen;
export const sawTrader = (run) => { if (run.fs) run.fs.traderSeen = true; };
// which open trades ask for this trick, by number on the board (1, 2, 3): [] before the Trader is seen
export const wantedBy = (run, id) => (traderSeen(run) ? tradesOf(run).map((T, i) => (!T.done && T.asks.some((a) => a.id === id) ? i + 1 : 0)).filter(Boolean) : []);
export const tradeCost = (run, T) => price(run, 'trader', T.fee, `trade:${T.key}`);
export const tradeReady = (run, T) => !T.done && tradeHold(run, T).every(Boolean) && run.purse >= tradeCost(run, T);
export const tradesOf = (run) => run.fs?.trades || [];
// which posted trades ask for this trick (by id): → [{ T, n (its number on the board), done (it would finish it) }]
export function tradesFor(run, id, extra = []) {
  if (!traderSeen(run)) return [];
  return tradesOf(run).map((T, i) => ({ T, n: i + 1 })).filter(({ T }) => !T.done && T.asks.some((a) => a.id === id)).map((x) => {
    const pretend = { ...run, tricks: [...run.tricks, ...extra, { uid: -1, id }] }; return { ...x, done: tradeHold(pretend, x.T).every(Boolean) && !tradeHold({ ...run, tricks: [...run.tricks, ...extra] }, x.T).every(Boolean) }; });
}
export function doTrade(run, key) {
  const T = tradesOf(run).find((x) => x.key === key); if (!T || !tradeReady(run, T)) return false;
  const give = tradeHold(run, T), cost = tradeCost(run, T);
  if (run.tricks.length - give.length + 1 < 1 || !spend(run, cost, tx('run.traded-for', { name: D.TRICKS[T.prize.id].name }))) return false;
  run.tricks = run.tricks.filter((t) => !give.includes(t)); run.tricks.push({ ...T.prize, uid: run.nextId++ });
  T.done = true; run.fs.bought++; bought(run, 'trader', `trade:${T.key}`, cost);
  return true;
}
// The Offer: hand in one trick, pick one of as many better ones as your Charisma, Cunning and Conviction come to
export const offerCount = (run) => { const c = rollerStats(run).c; return clamp(c.charisma + c.cunning + c.conviction, 1, TS().offerMax ?? 6); };
export const offersLeft = (run) => Math.max(0, (TS().offers ?? 1) - (run.fs?.offered || 0));
// what the Trader lays out for this trick: each one step better (a rarer print at its quality, or a quality up in
// Basic, within the floor), of its type, none the same trick and print. The same trick laid out again shows the same.
export function offerFor(run, uid) {
  const t = run.tricks.find((x) => x.uid === uid); if (!t) return [];
  const def = D.TRICKS[t.id], q = qOfId(t.id), rng = sideRng(run, run.floor, 3, uid), top = floorQuality(run);
  const kin = D.TRICK_IDS.filter((id) => D.TRICKS[id].type === def.type && !D.TRICKS[id].retired && (!D.TRICKS[id].cls || D.TRICKS[id].cls === run.cls));
  const cands = [];
  if (q + 1 <= top) for (const id of kin.filter((x) => qOfId(x) === q + 1)) cands.push({ id, print: {} });
  if (!isRare(t)) for (const id of kin.filter((x) => qOfId(x) === q)) cands.push({ id, print: null });
  return rng.shuffle(cands).slice(0, offerCount(run)).map((c, k) => { const print = c.print || rarePrint(rng, c.id);
    const trick = { uid: -1 - k, id: c.id, wear: D.WEAR.mint, rar: print.rar || (print.foil ? 'foil' : 'basic'), ...(print.foil ? { foil: 1 } : {}), ...(print.mis ? { mis: print.mis } : {}) };
    return { trick, fee: D.perFloor(TS().offerFee, run.floor, 100) * Math.max(1, qOfId(c.id)) }; });
}
export const offerCost = (run, o) => price(run, 'trader', o.fee, 'offer');
export function takeOffer(run, uid, k) {
  const o = offerFor(run, uid)[k], i = run.tricks.findIndex((x) => x.uid === uid); if (!o || i < 0 || !offersLeft(run)) return false;
  if (!spend(run, offerCost(run, o), tx('run.offered', { name: D.TRICKS[run.tricks[i].id].name, name2: D.TRICKS[o.trick.id].name }))) return false;
  run.tricks.splice(i, 1, { ...o.trick, uid: run.nextId++ }); run.fs.offered = (run.fs.offered || 0) + 1; run.fs.bought++; bought(run, 'trader', 'offer', offerCost(run, o));
  return true;
}

// ---------- The take (after a table bout) ----------
// The winner takes up to as many of the loser's things as the loser's jacket has pockets: their chips in the Pit,
// their tricks, their dice. A jacket with no pockets gives up nothing.
export const pocketsOf = (jacket) => Math.max(0, D.JACKETS[jacket]?.pockets ?? D.TUNING.take.pockets ?? 2);
// a Pit chip that can be taken: a plain one is its ¢, a shop chip is that chip (back to your rack)
const takeable = (ch) => ch.kind === 'std' && (ch.value > 0 || ch.resist);
function lootOf(bout, si, opp) {
  const K = D.TUNING.take, chips = K.chips === false ? [] : pitOf(bout, si).filter(takeable).map(({ id, value, resist, gold }) => ({ id, value, ...(resist && D.SHOP_CHIPS[resist] ? { resist } : {}), ...(gold ? { gold } : {}) }));
  return { chips, tricks: K.tricks === false ? [] : opp.tricks.map((t) => ({ ...t })), dice: K.dice === false ? [] : opp.dice.map((d) => ({ ...d, up: [...(d.up || [])] })) };
}
// what a taken thing is worth to the AI taking from you: its own class's tricks and its quality, the dice's size
const aiScore = (opp, kind, x) => kind === 'tricks' ? (D.TUNING.take.aiTricks ?? 1) * (D.qOf(x) * 10 + (D.TRICKS[x.id].cls === opp.cls ? 6 : 0) + (opp.tricks.some((t) => t.id === x.id) ? -8 : 0))
  : kind === 'dice' ? (D.TUNING.take.aiDice ?? 1) * (D.DICE[x.type]?.faces || 6) * 1.5 : (D.TUNING.take.aiChips ?? 1) * (x.resist ? 12 : x.value);
// You lost: the winner picks from your things (you keep a trick and a die). → [{ kind, x }]
function aiTake(run, ctx) {
  const n = pocketsOf(run.jacket), K = D.TUNING.take, loot = { tricks: K.tricks === false ? [] : run.tricks, dice: K.dice === false ? [] : run.dice }, opp = ctx.opp;
  const all = ['tricks', 'dice'].flatMap((kind) => loot[kind].map((x) => ({ kind, x, s: aiScore(opp, kind, x) }))).sort((a, b) => b.s - a.s);
  const out = [], left = { tricks: run.tricks.length - 1, dice: run.dice.length - 1 };
  for (const it of all) { if (out.length >= n) break; if (left[it.kind] <= 0) continue; left[it.kind]--; out.push(it); }
  return out;
}

// Diesmith: melt dice and cast a new one (forge.js). The old upgrades are retired; they live on as Bone dice.
export const forgeCost = (run, type, dyes = []) => price(run, 'diesmith', Math.round((D.DICE[type].forge.chips + dyePrice(dyes)) * D.perFloor(D.SHOPS.smith.priceMult, run.floor, 1)), type);
export const forgeFloor = (type, run = null) => D.DICE[type].forge.floor - (run ? earlyAt(run, 'diesmith') : 0);
// the whole plan for a forge on this floor with this pouch (see forge.js forgePlan). melt: die ids
export function forgePlanFor(run, type, melt, dyes = []) {
  const dice = melt.map((id) => run.dice.find((d) => d.id === id)).filter(Boolean);
  return forgePlan({ type, melt: dice, dyes, floor: run.floor, pouch: D.MELT.castFromPouch ? run.dice : null });
}
// the pouch dice this forge would roll into the cast (and lose)
export const castRollers = (run, type, melt, dyes = []) => forgePlanFor(run, type, melt, dyes).rolled.filter(Boolean);
// why this forge cannot happen right now, or null. melt: die ids
export function forgeWhy(run, type, melt, dyes = []) {
  if (run.floor < forgeFloor(type, run)) return tx('run.the-diesmith-casts-s', { type, forgeFloor: forgeFloor(type, run) });
  if (melt.some((id) => !run.dice.some((d) => d.id === id))) return tx('run.pick-dice-from-your');
  const why = forgePlanFor(run, type, melt, dyes).why; if (why) return why;
  if (run.purse < forgeCost(run, type, dyes)) return tx('shop.cantAfford');
  return null;
}
// Melt the dice, pay, cast. Returns { die, log, rolled } or null.
export function forge(run, type, melt, dyes = []) {
  if (forgeWhy(run, type, melt, dyes)) return null;
  const P = forgePlanFor(run, type, melt, dyes), dice = melt.map((id) => run.dice.find((d) => d.id === id)), mat = castOut(P.castKey);
  const cost = forgeCost(run, type, dyes); spend(run, cost, tx('run.cast-a', { name: D.MATERIALS[mat].name, type })); bought(run, 'diesmith', type, cost);
  const rolled = P.rolled.filter(Boolean);
  const { faces, log } = castFaces(run.rng, type, P.castKey, P.played, D.MELT.castFromPouch ? P.rolled : null);
  run.dice = run.dice.filter((d) => !dice.includes(d) && !rolled.includes(d));
  const die = { ...mkDie(run, type, mat), faces: faces.map((v) => ({ v })), cast: P.castKey, dyes: [...P.played] };
  run.dice.push(die); return { die, log, rolled };
}
export function sellDie(run, id) {
  const i = run.dice.findIndex((d) => d.id === id); if (i < 0 || run.dice.length <= 1) return false;
  const v = dieSellValue(run.dice[i]); ledger(run, tx('run.sold-a', { dieName: dieName(run.dice[i]) }), v); run.dice.splice(i, 1); run.purse += v; return true;
}
// give one of your dice a pet name, change it, or (with nothing) take it away
export function nameDie(run, id, name) { const d = run.dice.find((x) => x.id === id); if (!d) return false; const n = String(name ?? '').replace(/[<>]/g, '').trim().slice(0, 20); if (n) d.name = n; else delete d.name; return true; }
export const RETIRED = tx('run.the-diesmith-no-longer');
export const dieUpgradeBlock = () => RETIRED;
export const upgradeDie = () => false;
// Dice Shop (content/shops.js SHOPS.dice): a d4, d6 and d8 in Plastic, Glass and Metal (one material each); one complex
// die (d10, d12 or d20) in a random material; two dice of one other material dyed two different primary colours; one
// die of a complex material (Sparkling, Glimmering or Swirling); and any Bone dice the floor lists
export const dieSellValue = (d) => Math.round(D.DICE[d.type].sell * (d.mat === 'bone' ? D.DICE_SHOP.boneMult / 2 : D.DICE_SHOP.mat[d.mat || D.DEFAULT_MAT] || 1));
const diePrice = (floor, type, mat, dyes = []) => Math.round((D.DICE_SHOP.base[type] * (mat === 'bone' ? D.DICE_SHOP.boneMult : D.DICE_SHOP.mat[mat] || 1) + dyePrice(dyes)) * D.perFloor(D.SHOPS.dice.priceMult, floor, 1));
export function genDiceShop(run, floor = run.floor) {
  const rng = run.rng, S = D.DICE_SHOP, Z = D.SHOPS.dice, early = earlyAt(run, 'dice');
  const open = (list) => (list || []).filter((t) => D.DICE[t] && S.base[t] && (S.from[t] || 1) <= floor + early);
  const opened = open(Object.keys(S.base)), out = [];
  const list = (die, stock) => { if (stock > 0) out.push({ key: run.nextId++, die, cost: diePrice(floor, die.type, die.mat, die.dyes), left: stock }); };
  // the three basic sizes, one in each basic material
  const mats = rng.shuffle([...D.BASIC_MATS]), basic = open(Z.basic?.types);
  basic.forEach((type, i) => list({ type, mat: mats[i % mats.length], up: [] }, D.perFloor(Z.basic?.stock, floor, 0)));
  // the complex die: a random material
  const cTypes = open(Z.complex?.types), cMat = rng.pick(D.BASIC_MATS);
  if (cTypes.length) for (let i = 0; i < D.perFloor(Z.complex?.count, floor, 0); i++) list({ type: rng.pick(cTypes), mat: cMat, up: [] }, D.perFloor(Z.complex?.stock, floor, 0));
  // the coloured dice: one size, one material that is not the complex die's, each a different primary
  const kTypes = open(Z.colours?.types), kMats = D.BASIC_MATS.filter((m) => m !== cMat), kN = Math.min(D.PRIMARY_DYES.length, D.perFloor(Z.colours?.count, floor, 0));
  if (kTypes.length && kN > 0) { const type = rng.pick(kTypes), mat = rng.pick(kMats), dyes = rng.shuffle([...D.PRIMARY_DYES]).slice(0, kN);
    for (const dye of dyes) list({ type, mat, up: [], faces: dyedFaces(rng, type, dye).map((v) => ({ v })), dyes: [dye] }, D.perFloor(Z.colours?.stock, floor, 0)); }
  // the mixed die: a complex material, any size open on this floor
  const xMats = (Z.mixed?.mats || []).filter((m) => D.MATERIALS[m]);
  if (xMats.length && opened.length) for (let i = 0; i < D.perFloor(Z.mixed?.count, floor, 0); i++) list({ type: rng.pick(opened), mat: rng.pick(xMats), up: [] }, D.perFloor(Z.mixed?.stock, floor, 0));
  // a Bone die is one of a kind (stock 1), carved but not yet set: its trait goes on the face it rolls when bought
  const bTypes = open(D.COMPLEXITY);
  if (bTypes.length) for (let i = 0; i < D.perFloor(Z.bone, floor, 0); i++) list({ type: rng.pick(bTypes), mat: 'bone', bone: rng.pick(Object.keys(D.BONE)), up: [], unset: true }, 1);
  return out;
}
export const diceShop = (run) => { if (!run.fs.dice) run.fs.dice = genDiceShop(run); return run.fs.dice; }; // stocked on the first visit to each floor's Dice Shop
export const dieCost = (run, it) => price(run, 'dice', it.cost, it.die.type);
// Buying sets an unset Bone die there and then: it is rolled as a standard die of its size, and its trait goes on the
// face that came up. → the die bought, and (a Bone die) the face it rolled: { die, rolled }
export function setBone(run, die) {
  const fs = facesOf({ type: die.type, up: [] }), i = run.rng.int(fs.length), { unset, ...rest } = die; // a standard die: every face as likely
  return { die: upgrade({ ...rest, up: [] }, D.BONE[die.bone].up, i, run.rng), rolled: fs[i].v };
}
export function buyShopDie(run, key) {
  const it = diceShop(run).find((x) => x.key === key), cost = it && dieCost(run, it); if (!it || !spend(run, cost, tx('run.bought-a', { dieName: dieName(it.die) }))) return false; bought(run, 'dice', it.die.type, cost);
  const set = it.die.unset ? setBone(run, it.die) : { die: it.die }, die = { ...set.die, id: run.nextId++, up: [...set.die.up], tgt: set.die.tgt && [...set.die.tgt], faces: set.die.faces?.map((f) => ({ ...f })), ...(set.die.dyes ? { dyes: [...set.die.dyes] } : {}) };
  run.dice.push(die); it.left = (it.left ?? 1) - 1; if (it.left <= 0) run.fs.dice = run.fs.dice.filter((x) => x !== it);
  return { die, rolled: set.rolled };
}

// Chip Exchange: shop chips are priced by their tier (D.CHIP_TIERS) and unlocked by the tier's floor
export const owned = (run, id) => run.chips[id] || 0;
// a shop chip is on the counter from its floor (sooner with a membership) while in stock; members-only chips need one
export const shopChipOpen = (run, id) => run.floor + earlyAt(run, 'exchange') >= D.shopFloor(id) && D.shopStock(id, run.floor) > 0 && (!D.SHOP_CHIPS[id].members || memberOf(run, 'exchange'));
export const chipCost = (run, id) => price(run, 'exchange', D.shopPrice(id, run.floor), id);
export const chipLeft = (run, id) => stockLeft(run, `chip:${id}`, D.shopStock(id, run.floor));
export function buyShopChip(run, id) {
  const cost = D.soldInShop(id) && chipCost(run, id);
  if (!D.soldInShop(id) || !shopChipOpen(run, id) || chipLeft(run, id) <= 0 || !spend(run, cost, tx('run.bought-a-2', { name: D.SHOP_CHIPS[id].name }))) return false; // chips a trick or the table makes are not sold
  takeStock(run, `chip:${id}`); bought(run, 'exchange', id, cost); run.chips[id] = owned(run, id) + 1; return true;
}
export const buyResist = buyShopChip;

// ---------- lounge ----------
// tipping the band (the music buttons): what is 'request', 'swap' or 'stop'; paid from the purse, in the ledger
export const tipBand = (run, what, title = '') => spend(run, D.TUNING.band[what], tx(`run.band.${what}`, { title }));
function drinkMods(run, d) {
  const all = ['trickery', 'ingenuity', 'proficiency', 'charisma', 'cunning', 'conviction'], rng = run.rng;
  if (d.stat === 'random') return { [rng.pick(all)]: d.amt };
  if (d.stat === 'tip') return Object.fromEntries(rng.shuffle(all).slice(0, 3).map((k) => [k, d.amt]));
  if (d.stat === 'all') return Object.fromEntries(all.map((k) => [k, d.amt]));
  return { [d.stat]: d.amt };
}
function genLounge(run, floor) {
  const rng = run.rng; const basic = rng.shuffle(D.DRINKS.slice(0, 6)); const list = [basic[0], basic[1]];
  list.push(floor >= 4 && rng.chance(0.5) ? D.DRINKS[8] : floor >= 2 ? rng.pick([D.DRINKS[6], D.DRINKS[7]]) : basic[2]);
  for (const d of D.DRINKS) if (d.members && !list.includes(d)) list.push(d); // members-only drinks are always on the menu, for members
  const happy = rng.chance(0.2);
  const at = (c) => Math.round(c * (happy ? 0.5 : 1) * D.perFloor(D.SHOPS.lounge.priceMult, floor, 1));
  return { happy, challenged: false, drinks: list.map((d) => ({ ...d, mods: drinkMods(run, d), cost: at(d.cost), refill: at(D.refillOf(d)) })),
    challenger: genOpponent(run, floor, D.TUNING.tables.barChallengerWorth * maxDenom(floor), { cols: D.TUNING.tables.barCols, name: rng.pick(D.OPPONENTS), title: 'Barfly' }) };
}
export const drinkCost = (run, d) => price(run, 'lounge', d.cost, d.id);
export const drinkOpen = (run, d) => !d.members || memberOf(run, 'lounge');
export const drinkLeft = (run, d) => stockLeft(run, `drink:${d.id}`, D.perFloor(D.SHOPS.lounge.stock, run.floor, 3));
function pourDrink(run, d) { run.drink = { id: d.id, name: d.name, verb: d.verb, sips: d.sips, max: d.sips, mods: d.mods }; }
export function buyDrink(run, id) {
  const d = run.fs.lounge.drinks.find((x) => x.id === id); if (!d || !drinkOpen(run, d) || drinkLeft(run, d) <= 0) return false; const cost = drinkCost(run, d);
  if (!spend(run, cost, tx('run.bought-a-2', { name: d.name }))) return false; takeStock(run, `drink:${d.id}`); bought(run, 'lounge', d.id, cost);
  pourDrink(run, d); return true;
}
// A refill: the drink in your hand poured full again, at its own price, from the same stock. Only that drink (the
// lounge must have it on its menu, and some left), and only once you have drunk some of it.
export const refillable = (run) => { const d = run.drink && run.fs?.lounge?.drinks.find((x) => x.id === run.drink.id); return d && drinkOpen(run, d) && run.drink.sips < run.drink.max ? d : null; };
export const refillCost = (run, d) => price(run, 'lounge', d.refill, `refill:${d.id}`);
export function refillDrink(run) {
  const d = refillable(run); if (!d || drinkLeft(run, d) <= 0) return false; const cost = refillCost(run, d);
  if (!spend(run, cost, tx('run.refilled', { name: d.name }))) return false; takeStock(run, `drink:${d.id}`); bought(run, 'lounge', `refill:${d.id}`, cost);
  run.drink.sips = run.drink.max; return true;
}

// ---------- sports book ----------
// BW-5 (15 December): there is no House margin. The Book is not a bank to protect: a price is the fair price of the
// chance the season's data gives, and nothing is taken off it (BK-3's margins withdrawn). Kept as a function so every
// caller reads one place.
export function marginOf() { return 0; }
// a margin as the overround the board shows (its prices' chances add to about this)
export const overround = (n = 2, ctx = {}) => 1 + marginOf({ n, ...ctx });
// The price for a bet (BK-4, BW-5): the fair price of its chance, nothing added, shown as the step of the bookmaker's
// ladder (D.ODDS: [profit per 1 staked, as shown], shortest first) nearest to it, neither side's way. A chance too short
// for the ladder's first step is not offered. (vig, N and shade are no longer used: kept so callers need not change.)
export function quote(real) {
  const r = clamp(real, 0, 1), fair = 1 / Math.max(r, 1e-6) - 1;
  let o = null, best = Infinity; for (const x of D.ODDS) { const d = Math.abs(Math.log((x[0] + 1e-9) / (fair + 1e-9))); if (d < best) { best = d; o = x; } }
  const short = fair < D.ODDS[0][0] * 0.5; // (shorter than half the first step: not a bet worth offering)
  return { q: r, pay: o[0], label: o[1], short };
}
// the plain price of a chance known exactly (a sport with no TV game yet: its winner is drawn from it)
export function oddsFor(p, n = 2, ctx = {}) { const o = quote(p, marginOf({ n, ...ctx })); return { pay: o.pay, label: o.label }; }
// A bet's price → { p, real, pay, label, off, vig }. real: its real chance; N: the games it was counted from. off: not
// offered (too short for the ladder, a bet up the ladder that would pay even money or less, or one the House has never
// seen happen). gated: whether the up-the-ladder rules apply (a plain win always stands unless it is too short).
function offer(p, real, gated, n = 2, ctx = {}) {
  const vig = ctx.vig ?? marginOf({ n, ...ctx }), o = quote(real, vig, ctx.N, ctx.shade);
  return { p: o.q, real, pay: o.pay, label: o.label, vig, off: o.short || real < 0.002 || (gated && o.pay <= 1) };
}
// BK-25 Grid Iron's line: the House guesses the score from what it knows before the game (each side's points for and
// against a game from the records, the streak each is on pulling them), its margin the line. How sure it is (the games behind each
// record, how much they swing, how big a margin it is calling: the bigger, the less sure) only judges the line, never
// makes it: an unsure House pulls its line in toward even and hangs it on the half point so nothing pushes. Both
// sides priced even, the House's edge its margin. → [mk.spread for each side] with guess: { score: [a, b], margin, sure }
// (KS-2 Kickball's line the same way, in runs, from this season's table (SL-5): o: { home (runs the home side is given),
// streak (runs a game of streak), known (games for a record to be known), big (a margin that big halves how sure) })
const LINE_SCALE = { gridiron: { home: null, streak: 0.25, known: 40, big: 28 }, kickball: { home: 0.25, streak: 0.12, known: 30, big: 6 } };
function gridLine(A, B, vig, sport = 'gridiron') {
  const o = LINE_SCALE[sport], g = (x) => Math.max(1, (x.w || 0) + (x.l || 0)), pf = (x) => (x.gf || 0) / g(x), pa = (x) => (x.ga || 0) / g(x), form = (x) => Math.max(-5, Math.min(5, x.streak || 0)) * o.streak, /* (football's way: the streak a side is on, not form) */ home = o.home ?? D.TUNING.book.homePts ?? 1.5;
  const sa = (pf(A) + pa(B)) / 2 + form(A) / 2 + home / 2, sb = (pf(B) + pa(A)) / 2 + form(B) / 2 - home / 2, margin = sa - sb;
  const known = Math.min(1, Math.min(g(A), g(B)) / o.known), swing = Math.min(1, (Math.min(5, Math.abs(A.streak || 0)) + Math.min(5, Math.abs(B.streak || 0))) / 10), sure = Math.max(0.2, Math.min(1, (0.55 + 0.45 * known) * (1 - 0.25 * swing) * (1 - Math.min(0.5, Math.abs(margin) / o.big))));
  const shaded = margin * (0.6 + 0.4 * sure), half = (x) => Math.floor(Math.abs(x)) + 0.5, line = [-Math.sign(shaded || 1) * half(shaded), Math.sign(shaded || 1) * half(shaded)]; // (the favourite gives the points)
  const even = offer(0.5, 0.5, false, 2, { vig });
  const out = [0, 1].map((i) => ({ ...even, line: line[i], cell: `${fmtLine(line[i])} ${even.label}` }));
  out.guess = { score: [Math.round(sa), Math.round(sb)], margin: Math.round(margin * 10) / 10, sure: Math.round(sure * 100) / 100 }; return out;
}
// A two-sided game's spread (BK-10), on both sides: the half-point line nearest the model's margin (sport/lines.js), each
// side priced from its chance of covering. → [mk.spread for the first side, for the second]
function spreadMarket(sport, p, vig) {
  const sp = LN.spreadOf(sport, p), line = [sp.line, -sp.line];
  return [0, 1].map((i) => { const o = offer(sp.cover[i], sp.cover[i], false, 2, { vig }); return { ...o, line: line[i], cell: `${fmtLine(line[i])} ${o.label}` }; });
}
// A two-sided game's props (BK-12): each over (on the first side's entry) and under (the second's), as markets
// `prop:<id>`; the props themselves on the game (ev.props: what each counts, its line). → the props
// Which props a game has and their lines come from the two sides' and their players' history and season (BK-14),
// picked by the game's own seed (its two names): a few of each tier, different game to game
const seedOfNames = (names) => { let x = 2166136261; for (const ch of names.join('|')) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };
// (the whole pool is priced here; settleProps() keeps the ones the board shows, once the game's key is known)
function propMarkets(sport, field, who, vig) {
  const props = LN.propsOf(sport, field[0].p, who, { seed: seedOfNames(field.map((x) => x.name)), season: season() });
  for (const pr of props) priceProp(field, pr, pr.over, vig);
  return props.map(({ id, tier, group, stat, side, player, line, n, mean }) => ({ id, tier, group, stat, side, player, line, n, mean, vig }));
}
const priceProp = (field, pr, over, vig) => { const m = `prop:${pr.id}`; field[0].mk[m] = offer(over, over, false, 2, { vig }); field[1].mk[m] = offer(1 - over, 1 - over, false, 2, { vig }); };
// The props a game's board shows (BK-18, "two truths and a lie"): the game is played from its seed already, so the
// Book knows how it goes. Of each three it shows (the game's, the players'), `propTrue` (2) come true over their
// line and the rest (1) do not; which is which is not marked. Each is picked from the pool at the House's own line where
// one fits, else the nearest pool prop's line is moved just enough (re-priced at its new line). With book.propTell off,
// or a sport with no game played yet, the House's own pick. → ev.props (the markets of the rest taken off)
function settleProps(run, ev) {
  const pool = ev.props || []; if (!pool.length) return;
  const B = D.TUNING.book, tell = B.propTell !== false && TV_GAMES[ev.sport];
  let shown;
  if (!tell) shown = LN.pickProps(pool.filter((x) => !ev.field.some((f) => f.mk?.[`prop:${x.id}`]?.off))); // (a prop with a side not on the board is not one to show)
  else {
    const m = TV_GAMES[ev.sport](matchSeed(run, ev.key), ev, { main: true }), sheet = sheetOf(ev.sport, m, { clubs: ev.field.map((x) => x.club), names: ev.field.map((x) => x.name) });
    const count = new Map(pool.map((pr) => [pr, LN.propCount(ev.sport, pr, sheet, m)])); shown = [];
    for (const g of ['game', 'pl']) {
      const grp = pool.filter((x) => x.group === g), used = new Set(), took = [], free = (x) => !took.includes(x) && !(x.player && used.has(x.player) && ev.sport !== 'packing');
      const size = Math.min(g === 'game' ? LN.SHOWN_GAME : LN.SHOWN_PLAYERS, ev.sport === 'packing' ? grp.length : new Set(grp.map((x) => x.player ?? x.id)).size); // (Prize Packing: the one packer a side, each of their counts)
      const lies = size >= 2 ? Math.max(0, size - Math.round(size * clamp(B.propTrue ?? 2, 0, 3) / 3)) : 0;
      const take = (x, n) => { const y = n === x.n ? x : { ...x, n, line: n - 0.5, moved: true }; took.push(x); if (x.player) used.add(x.player); shown.push(y); };
      const want = (truth, k) => { // (at its own line first, then a line moved to fit)
        for (const x of grp) { if (k <= 0) return 0; if (!free(x) || ev.field.some((f) => f.mk?.[`prop:${x.id}`]?.off)) continue; /* (a side of it not on the board: not one to show) */ const c = count.get(x); if (truth ? c >= x.n : c < x.n) { take(x, x.n); k--; } }
        // (a line moved: the one whose new line is nearest an even bet, so both sides stay on the board)
        const moves = grp.filter((x) => free(x) && (truth ? count.get(x) >= 1 : true)).map((x) => { const n = truth ? count.get(x) : count.get(x) + 1; const o = LN.overAt(x.stat, x.mean, n); return { x, n, o, d: Math.abs(o - 0.45) }; }).filter((m) => m.o > 0.1 && m.o < 0.9) /* (both sides still on the ladder at their fair price: BW-5, no margin to make room for) */.sort((a, b) => a.d - b.d); // (a line so far off its price is not worth showing)
        for (const mv of moves) { if (k <= 0) return 0; if (!free(mv.x)) continue; take(mv.x, mv.n); k--; }
        return k; };
      const short = want(true, size - lies); want(false, Math.min(lies, Math.ceil((size - lies - short) / 2))); // (a truth missing: fewer lies too, never a lie alone)
    }
    shown.sort((a, b) => pool.findIndex((x) => x.id === a.id) - pool.findIndex((x) => x.id === b.id)); // (in the pool's order: the lie's place tells nothing)
  }
  const keep = new Set(shown.map((x) => x.id));
  for (const pr of pool) if (!keep.has(pr.id)) for (const x of ev.field) delete x.mk[`prop:${pr.id}`];
  for (const pr of shown) if (pr.moved) priceProp(ev.field, pr, LN.overAt(pr.stat, pr.mean, pr.n), pr.vig);
  shown = shown.filter((pr) => { const off = ev.field.some((f) => f.mk?.[`prop:${pr.id}`]?.off); if (off) for (const x of ev.field) delete x.mk[`prop:${pr.id}`]; return !off; }); // (a moved line priced off the board, once the margin is on: not shown)
  ev.props = shown.map(({ id, tier, stat, side, player, line, n }) => ({ id, tier, stat, side, player, line, n }));
}
// a line as the board writes it: −1.5, +1.5
export const fmtLine = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x)}`;
// a two-sided game's price held inside the Book's band (BK-2: most games live, an upset common)
// (BK-2's parity band is withdrawn, BW-5: the price is what the data says; only a certainty is kept off the board)
const banded = (p) => clamp(p, 0.02, 0.98);
// BW-6 a record as the price reads it: this season's, and while a season is young (under `book.priorGames` games played)
// the rest made up from before it at the same rate: the side's past seasons (its career), or, before its first season
// with the House, its record from before the House kept count (the content's). The board and the tables still show this
// season's record alone (BW-2); only the price leans on the rest.
function priced(now, past, base = {}) {
  const P = Math.max(0, D.TUNING.book.priorGames ?? 6), gp = (now.w || 0) + (now.l || 0) + (now.d || 0), k = Math.max(0, P - gp);
  if (!k) return now;
  const src = (past.w || 0) + (past.l || 0) > 0 ? past : base, g = (src.w || 0) + (src.l || 0) + (src.d || 0);
  if (!g) return now;
  return { ...now, w: (now.w || 0) + (k * (src.w || 0)) / g, l: (now.l || 0) + (k * (src.l || 0)) / g, gf: (now.gf || 0) + (k * (src.gf || 0)) / g, ga: (now.ga || 0) + (k * (src.ga || 0)) / g, form: gp ? now.form ?? 0 : ((base.form ?? 0) * k) / P };
}
// the bets each sport takes: the winner, or a ladder (Packing) or places (Fastcar)
export const MARKETS = { packing: [...PACK_MARKETS, 'spread'], fastcar: FC.MARKET_IDS, globall: [...GL.GL_MARKETS, 'draw', 'spread'], kickball: [...KB.KB_MARKETS, 'spread'], dribblehoops: [...DH.DH_MARKETS, 'spread'], gridiron: [...GI.GI_MARKETS, 'spread'], beast: BR.MARKET_IDS };
// which of them the Book takes: each bet past the plain win has its switch in the sport's tuning (all priced either way)
const OFFERED = { packing: { finish: 'betFinish', r1: 'betRound', r2: 'betRound', r3: 'betRound', spread: 'betSpread' }, fastcar: { podium: 'betPodium', top10: 'betTop' }, globall: { reg: 'betReg', by2: 'betBy', spread: 'betSpread' }, kickball: { runs2: 'betRuns', runs5: 'betRunsBig', spread: 'betSpread' }, dribblehoops: { by6: 'betBy', by12: 'betByBig', spread: 'betSpread' }, gridiron: { by7: 'betBy', by14: 'betByBig', spread: 'betSpread' }, beast: { place: 'betPlace', show: 'betShow' } };
export const marketsOf = (sport) => (MARKETS[sport] || ['win']).filter((m) => { const k = OFFERED[sport]?.[m]; return !k || D.TUNING[sport]?.[k] !== false; });
// how many places or how big a margin a bet asks for, as its name says it (the tuned number)
export const marketN = (sport, market) => ({ podium: () => FC.placesOf('podium'), top10: () => FC.placesOf('top10'), by2: () => D.TUNING.globall.byGoals ?? 2,
  runs2: () => D.TUNING.kickball.runsLow ?? 2, runs5: () => D.TUNING.kickball.runsHigh ?? 5, by6: () => D.TUNING.dribblehoops.byLow ?? 6, by12: () => D.TUNING.dribblehoops.byHigh ?? 12, by7: () => D.TUNING.gridiron.byLow ?? 7, by14: () => D.TUNING.gridiron.byHigh ?? 14, place: () => BR.placesOf('place'), show: () => BR.placesOf('show') })[market]?.() ?? null;
// the Book's games on a floor: the sports whose TVs the tuner puts there (floors past the fourth as the fourth), at
// most as many as that floor's screens
const tvFloor = (floor) => Math.max(1, Math.min(4, floor | 0));
export const bookSports = (floor) => D.SPORTS.filter((sp) => (D.TUNING.bookTvs?.[sp.id] ?? [1, 2, 3, 4]).includes(tvFloor(floor)));
const screensOn = (floor) => Math.max(0, D.TUNING.book.screens?.[tvFloor(floor) - 1] ?? 5);
const seedOf = (...xs) => xs.reduce((h, x) => Math.imul(h ^ (typeof x === 'number' ? x : [...String(x)].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261)), 0x9e3779b1) >>> 0, 0x811c9dc5);
function genBook(run, floor, sports = null) {
  const rng = run.rng;
  // (SIM-G, SIM-H the floor's N events (its screens): every sport on today, the rarest first, then the rest of the slate)
  const pick = sports ? { games: [], others: sports } : pickSlate(run, floor), slate = pick.games, others = pick.others;
  const slateEvents = slate.map((g) => { const L = LEAGUES[g.sport](), field = L.field(rng, g.sport === 'globall' ? 'club' : 'team', g.pair, { league: leagueGameOn(g.sport, run.day ?? 0) });
    const ev = { key: run.nextId++, sport: g.sport, field: Object.assign(field.map((x) => ({ ...x, ...oddsFor(x.p, 2) })), field.line ? { line: field.line } : {}), /* (the House's guess behind a line kept with it: TK-13) */ bet: null, slate: { day: run.day ?? 0, j: g.j, pair: g.pair, sport: g.sport }, ...(field.props ? { props: field.props } : {}) }; settleProps(run, ev); return ev; });
  const events = [...slateEvents, ...others.map((sp) => {
    let field, extra = {};
    if (sp.id === 'packing') { const pc = packingCard(rng, run, floor); field = pc.field; extra = { card: pc.card }; }
    else if (sp.id === 'globall') field = globallField(rng);
    else if (sp.id === 'kickball') field = kickballField(rng);
    else if (sp.id === 'dribblehoops') field = hoopsField(rng);
    else if (sp.id === 'gridiron') field = gridField(rng);
    else if (sp.id === 'fastcar') { const fc = fastcarField(run, floor); field = fc.field; extra = { qseed: fc.qseed, forms: fc.forms, track: fc.track, round: fc.round, season: fc.season, cards: fc.cards }; }
    else if (sp.id === 'beast') { const bf = beastField(run, floor); field = bf.field; extra = { bseed: bf.bseed, card: bf.card }; }
    else if (sp.field === 2) { const p = 0.25 + rng.next() * 0.5; const names = sp.unit === 'team' ? rng.shuffle(D.TEAM_WORDS[0]).slice(0, 2).map((a) => `${a} ${rng.pick(D.TEAM_WORDS[1])}`) : rng.shuffle(D.RACER_WORDS).slice(0, 2); field = [{ name: names[0], p }, { name: names[1], p: 1 - p }]; }
    else { const ws = Array.from({ length: sp.field }, (_, i) => Math.pow(0.72, i) * (0.6 + rng.next() * 0.8)); const tot = sum(ws); const names = rng.shuffle(D.RACER_WORDS); field = ws.map((w, i) => ({ name: names[i], p: w / tot })); }
    const ev = { key: run.nextId++, sport: sp.id, field: Object.assign(field.map((x) => ({ ...x, ...oddsFor(x.p, x.bout != null ? 2 : field.length) })), field.line ? { line: field.line } : {}), bet: null, ...(field.props ? { props: field.props } : {}), ...extra };
    settleProps(run, ev); // (BK-18)
    return ev;
  })];
  return { events, min: (D.TUNING.book.minStake ?? 10) * floor * floor };
}
// SIM-G, SIM-H what the floor's Book offers: N events (the floor's screens, the tuner's book.screens), every sport that
// is on today getting one before any sport gets a second, the rarest first (BOOK_RARITY: how seldom a side of the sport
// plays; FastCar's race and the Grid Iron week the rarest, Kickball's every day the commonest, which gives way, even
// entirely, to the rest). A card of bouts or a meet of races is one event, every bet on it riding one broadcast. Then
// the slots left go to the sports with the most games still on the slate. A sport's games best matched first (the
// House's price nearest even). → { games: the day's slate games on the Book, others: the cards and races (D.SPORTS) }
export const BOOK_RARITY = ['fastcar', 'gridiron', 'globall', 'dribblehoops', 'beast', 'packing', 'kickball'];
export function pickSlate(run, floor = run.floor) {
  const N = screensOn(floor), rank = (id) => { const R = D.TUNING.book.rarity || BOOK_RARITY, i = R.indexOf(id); return i < 0 ? R.length : i; };
  const Q = new Map(), even = (g) => { const L = LEAGUES[g.sport]?.(); return L ? Math.abs(L.price(g.pair[0], g.pair[1]) - 0.5) : 0; };
  for (const g of dayGames(run.day ?? 0)) if (!g.early) (Q.get(g.sport) || Q.set(g.sport, []).get(g.sport)).push(g);
  for (const q of Q.values()) q.sort((a, b) => even(a) - even(b) || a.j - b.j);
  for (const sp of bookSports(floor)) if (!CAL.SEASONS[sp.id] && (sp.id !== 'packing' || packingOn(run, floor))) Q.set(sp.id, [sp]);
  const out = [], order = [...Q.keys()].sort((a, b) => rank(a) - rank(b));
  for (const id of order) if (out.length < N) out.push(Q.get(id).shift());
  while (out.length < N) { const id = order.filter((x) => Q.get(x).length).sort((a, b) => Q.get(b).length - Q.get(a).length || rank(a) - rank(b))[0]; if (!id) break; out.push(Q.get(id).shift()); }
  return { games: out.filter((x) => x.pair), others: out.filter((x) => !x.pair) };
}
// one sport's game for the Book, fresh (developer mode, and the checks)
export const bookEvent = (run, id) => genBook(run, run.floor, [D.SPORTS.find((x) => x.id === id)]).events[0];
// ---------- Prize Packing's league ----------
// Every packer has a lifetime record and a streak (+n: n straight wins, -n: n straight losses): their career
// (content/packers.js) and every match since, kept in this browser across runs. The odds come from the streaks: the
// packer on the better streak is the favourite, by more the further apart the streaks are, so a packer on a losing run
// pays well. Two packers on the same streak are priced on their records instead (wins less losses), more gently. The
// odds are only the House's price: how likely a packer really is to win is TUNING.packing.trueOdds of the way from a
// coin flip to that price (0: a coin flip whatever the price says).
// BW-4 a record kept by season (what the price leans on, BW-2), each season folded into a career as the next one starts:
// nothing is thrown away. seasonNow() → the league's season. → { now() (this season's records by name), put(all),
// career(name) (every season's numbers added up, this one too, and how many seasons) }
function seasonal(key, seasonNow) {
  const read = () => { try { const o = JSON.parse(store()?.getItem(key) || '{}'); return o && typeof o === 'object' && 'r' in o ? o : { career: {} }; } catch { return { career: {} }; } };
  const add = (into, g) => { for (const [f, v] of Object.entries(g || {})) if (typeof v === 'number' && !['form', 'streak', 's'].includes(f)) into[f] = (into[f] || 0) + v; return into; };
  const roll = (o) => { if (o.r && o.season !== seasonNow()) { o.career ||= {}; for (const [n, g] of Object.entries(o.r)) { const c = (o.career[n] ||= { seasons: 0 }); c.seasons++; add(c, g); } o.r = {}; } o.season = seasonNow(); return o; };
  return {
    now: () => { const o = read(); return o.season === seasonNow() && o.r ? o.r : {}; },
    put: (all) => { const o = roll(read()); o.r = all; try { store()?.setItem(key, JSON.stringify(o)); } catch { /* storage unavailable */ } },
    career: (name) => { const o = read(), c = add({ seasons: o.career?.[name]?.seasons || 0, ...(o.career?.[name] || {}) }, o.r?.[name]); if (o.r?.[name]) c.seasons++; return c; },
  };
}
const RECORD_KEY = 'rollingparadise.packers.v1';
// BW-2 this season's only: the records start again with every season of the league (no career, no history)
const packSeason = () => PL.phaseAt(PL.stageAt(CAL.calendar().day ?? 0, 1), PK()).season;
const PACK_REC = seasonal(RECORD_KEY, packSeason), savedRecords = PACK_REC.now, writeRecords = PACK_REC.put;
// CA-1 a packer's career: every season's wins and losses, and their tournaments: how many, ladder (playoff) appearances,
// their record on the ladder, their wins in each of its rounds, and titles → { seasons, w, l, tourneys, ladders, lw, ll,
// rounds: { W1, W2, WF, L1, L2, L3, LF, GF, GF2 }, titles }
const CAREER_KEY = 'rollingparadise.packcareer.v1';
const careerBook = () => { try { return JSON.parse(store()?.getItem(CAREER_KEY) || '{}'); } catch { return {}; } };
export function packerCareer(name) { const c = PACK_REC.career(name), t = careerBook()[name] || {}; return { seasons: c.seasons || 0, w: c.w || 0, l: c.l || 0, tourneys: t.tourneys || 0, ladders: t.ladders || 0, lw: t.lw || 0, ll: t.ll || 0, rounds: t.rounds || {}, titles: t.titles || 0 }; }
// a tournament over (or left behind): its classes' ladders and champions into the careers, once
function foldTournament(L) {
  if (!L?.id || L.folded || !Object.keys(L.res || {}).length || !store()) return; const book = careerBook();
  for (const c of D.PACKER_CLASSES) {
    const res = Object.values(L.res).flatMap((r) => r[c.id] || []), seeds = new Set(PL.standings(c.id, res.filter((r) => r.id.startsWith('rr'))).slice(0, PL.SEEDED).map((x) => x.name)), champ = PL.championOf(c.id, res), ladder = res.filter((r) => !r.id.startsWith('rr'));
    for (const n of PL.classPackers(c.id)) { const k = (book[n] ||= { tourneys: 0, ladders: 0, lw: 0, ll: 0, rounds: {}, titles: 0 }); k.tourneys++; if (ladder.length && seeds.has(n)) k.ladders++; if (champ === n) k.titles++; }
    for (const r of ladder) { const W = book[r.w], L2 = book[r.w === r.a ? r.b : r.a], rd = r.id.replace(/[a-d]$/, ''); if (W) { W.lw++; W.rounds[rd] = (W.rounds[rd] || 0) + 1; } if (L2) L2.ll++; }
  }
  L.folded = true; try { store()?.setItem(CAREER_KEY, JSON.stringify(book)); } catch { /* storage unavailable */ }
}
const PK = () => D.TUNING.packing;
// a packer's lifetime numbers: { w, l, s } (wins, losses, the streak)
export function packerStats(name) {
  const g = savedRecords()[name] || {};
  return { w: g.w || 0, l: g.l || 0, s: g.s ?? 0 };
}
export const packerRecord = (name) => { const st = packerStats(name); return [st.w, st.l]; };
// BW-3 the House's price on packer a beating packer b: this season's records only (wins less losses), loosely, and
// never anything more. A price only, never the match.
const packerPast = (name) => { const c = PACK_REC.career(name), n = savedRecords()[name] || {}; return { w: (c.w || 0) - (n.w || 0), l: (c.l || 0) - (n.l || 0) }; };
export function packingPrice(a, b) { const A = priced(packerStats(a), packerPast(a)), B = priced(packerStats(b), packerPast(b)), T = PK(); return banded(0.5 + (T.seasonLean ?? 0.15) * Math.tanh((A.w - A.l - (B.w - B.l)) / (T.seasonScale ?? 6))); }
// how likely the packer priced at p really is to win, as the House reckons it: its price
export const packingChance = (p) => p;
// Prize Packing's two packers: two of the roster in the same weight class, never the same animal. p: the price (the odds); win: the real chance.
// Each packer's price on the ladder: the plain win from the odds, the rest that far down by how often matches between
// them end that way (sampled at the price's strengths for the price, at the real ones for the real chance).
// PP-14 the fight card: a bout in each of the tuner's *Bouts* weight classes, every one priced on its own; bet on any
// of them, as Beast Racing's races. The main event is the pair the Book drew as ever (its class, its props: the card's);
// the undercard the other classes, the heaviest first, drawn by the card's own seed. ev.field: every packer on the
// card, each with its bout (0: the main event) and its class's header (group); ev.card.bouts[k]: { cls, at: the bout's
// first entry in the field }.
export function packingCard(run0, run = null, floor = run?.floor ?? 1) {
  // (LG-4 the tournament's bouts today, one a class, the heaviest first; with no tournament to hand (the checks), a
  // pair drawn as ever)
  const today = run ? todaysBouts(run, floor) : null, rng = run0 && run0.next ? run0 : new RNG(1);
  const pick = (cls) => { const l = today?.bouts[cls] || []; if (!l.length) return null; const x = rng.pick(l); return [D.PACKERS.find((p) => p.name === x.a), D.PACKERS.find((p) => p.name === x.b), x.id]; };
  const n = clamp(Math.round(PK().bouts ?? 5), 1, D.PACKER_CLASSES.length), classes = D.PACKER_CLASSES.slice().reverse(), field = [], bouts = [];
  const order = today ? classes.filter((c) => today.bouts[c.id]?.length).slice(0, n) : null;
  if (order && !order.length) return packingCard(run0); // (no bouts today: a pair drawn, for the checks and the corner's strangers)
  const main = today ? pick(order[0].id) : null, first = main ? packingField(rng, main[0], true, main[1]) : packingField(run0), cls0 = D.classOf(D.PACKERS.find((x) => x.name === first[0].name));
  const rest = today ? order.slice(1) : classes.filter((c) => c.id !== cls0).slice(0, n - 1), r2 = new RNG(seedOfNames(first.map((x) => x.name)));
  const stage = today ? tx(PL.stageName(today.stage, PK()).key, PL.stageName(today.stage, PK())) : '';
  [{ id: cls0, f: first, bout: main?.[2] }, ...rest.map((c) => ({ id: c.id }))].forEach((c, k) => {
    const pr = c.f ? null : pick(c.id), f = c.f || (pr ? packingField(rng, pr[0], false, pr[1]) : packingField(r2, r2.pick(D.PACKERS.filter((x) => D.classOf(x) === c.id)), false));
    bouts.push({ cls: c.id, at: field.length, id: c.bout ?? pr?.[2] ?? null });
    f.forEach((x) => field.push({ ...x, bout: k, group: tx(k === 0 ? 'book.pk.main' : 'book.pk.bout', { cls: tx(`packing.class.${c.id}`) }) + (stage ? ` · ${stage}` : '') }));
  });
  field.props = first.props; field.vig = first.vig;
  return { field, card: { bouts, stage: today?.stage ?? null } };
}
// a bout's two in the field, and which of them a pick is (0, 1)
export const boutField = (ev, k) => ev.field.slice(ev.card.bouts[k].at, ev.card.bouts[k].at + 2);
const boutPick = (ev, pick) => { const k = ev.field[pick].bout; return { k, i: pick - ev.card.bouts[k].at }; };
// the bouts bet on, the card's order (the undercard first, the main event last), and the last of them: the set's own
export const packingBouts = (ev) => [...new Set((ev.bets || []).map((b) => ev.field[b.pick]?.bout).filter((x) => x != null))].sort((a, b) => b - a);
export const packingFeature = (ev) => packingBouts(ev).at(-1) ?? 0;
function packingField(rng, a = rng.pick(D.PACKERS), props = true, b = rng.pick(D.rivalsOf(a))) {
  const p = packingPrice(a.name, b.name);
  const field = [{ name: a.name, animal: a.animal, past: a.past, p, win: packingChance(p) }, { name: b.name, animal: b.animal, past: b.past, p: 1 - p, win: 1 - packingChance(p) }];
  // the margin from what the House knows of the two: their lifetime matches, and how far their streaks pull (BK-3)
  const vig = 0; // (BW-3 no margin: loose odds, in the player's favour either way)
  // every price made up from the price alone (sport/lines.js, BK-11): no matches played to set them
  const ch = LN.marketChances('packing', field[0].p, PACK_MARKETS), real = LN.marketChances('packing', field[0].win, PACK_MARKETS);
  field.forEach((x, i) => { x.mk = Object.fromEntries(PACK_MARKETS.map((m) => [m, offer(ch[i][m], real[i][m], m !== 'win', 2, { vig })])); });
  spreadMarket('packing', field[0].p, vig).forEach((sp, i) => { field[i].mk.spread = sp; }); // (on points: BK-10)
  if (props) field.props = propMarkets('packing', field, { names: field.map((x) => x.name) }, vig); field.vig = vig; // (a card's props are its main event's)
  return field;
}
// a match counted: a win and a streak for the winner, a loss and a streak for the loser
function recordMatch(field, winner, all = savedRecords(), save = true) {
  field.forEach((x, i) => {
    const st = packerStats(x.name), got = all[x.name], g = Array.isArray(got) ? { w: got[0], l: got[1] } : { w: 0, l: 0, ...(got || {}) }, won = i === winner;
    g.w = (g.w || 0) + (won ? 1 : 0); g.l = (g.l || 0) + (won ? 0 : 1); g.s = won ? Math.max(0, g.s ?? st.s) + 1 : Math.min(0, g.s ?? st.s) - 1; all[x.name] = g;
  });
  if (save) writeRecords(all);
  return all;
}
// The league's tournaments (LG-1 … LG-6, sport/packleague.js), kept in this browser: the tournament under way and every
// result in it ({ id, stage (the last one wrestled), res: { [stage]: { [cls]: [{ id, a, b, w }] } } }). The stage a
// floor of a day is (its bouts on the Book's card) is today; everything before it is wrestled on the way there, each
// bout a match played from its own seed, the records and streaks moving on with it. A bout watched on a TV counts as
// the TV played it (noteBout).
const LEAGUE_KEY = 'rollingparadise.packleague.v1';
const loadLeague = () => { try { return JSON.parse(store()?.getItem(LEAGUE_KEY) || 'null'); } catch { return null; } };
let leagueSeen = 0, leagueMemo = null; // (a league worked out ahead without saving it, kept until the stored one changes)
const saveLeague = (L) => { leagueSeen++; leagueMemo = null; try { store()?.setItem(LEAGUE_KEY, JSON.stringify(L)); } catch { /* storage unavailable */ } };
// (a stage a day: each floor is a day, so the tournament moves on one stage a floor, as it did when a run was a day of
// floors; floor: kept for the callers, the day says it)
const stageOf = (run, floor = run.floor) => { void floor; const d = Math.max(0, run.day ?? CAL.calendar().day ?? 0); return PL.stageAt(Math.floor(d / PL.STAGES_PER_DAY), (d % PL.STAGES_PER_DAY) + 1); };
const netBouts = [];
// the league brought up to (not including) `stage`: each stage before it wrestled, in order → the league
function leagueTo(stage, save = true) {
  if (!save && leagueMemo?.stage === stage && leagueMemo.seen === leagueSeen) return leagueMemo.L;
  const ph = PL.phaseAt(stage, PK()); let L = loadLeague();
  if (!L || (ph.id && L.id !== ph.id) || L.stage >= stage + PL.STAGES) { if (save) foldTournament(L); L = { id: ph.id, stage: ph.start != null ? ph.start - 1 : stage - 1, res: {} }; } // (a new tournament, or the offseason: started afresh; the one before folded into the careers: CA-1)
  if (!ph.id) return L;
  const all = savedRecords();
  for (let st = Math.max(L.stage + 1, ph.start); st < stage; st++) {
    const on = PL.boutsAt(st, L.res, PK()); L.res[st] ||= {};
    for (const [cls, list] of Object.entries(on)) {
      const had = L.res[st][cls] || [], out = [];
      for (const x of list) {
        const got = had.find((r) => r.id === x.id); if (got) { out.push(got); continue; } // (watched on a TV: counted when it finished)
        const a = D.PACKERS.find((q) => q.name === x.a), b = D.PACKERS.find((q) => q.name === x.b), p = packingChance(packingPrice(a.name, b.name)), sd = seedOf('pk', L.id, st, x.id, cls);
        const M = scriptPacking(sd, [{ name: a.name, past: a.past, p }, { name: b.name, past: b.past, p: 1 - p }]);
        recordMatch([a, b], M.winner, all, false); out.push({ ...x, w: M.winner ? b.name : a.name, end: M.end, sc: M.score.slice() }); // (LG-5 how it was won counts in the seeding)
        netBouts.push({ f: [a, b].map((q, k) => ({ name: q.name, animal: q.animal, p: k ? 1 - p : p })), w: M.winner, seed: sd, cls });
        if (save && st === stage - 1) played1('packing', `packing:${sd}`, M, null, CAL.calendar().day ?? null, { names: [a.name, b.name], animals: [a.animal, b.animal] }); // (SIM-A: wrestled in full; today's, its highlights taken)
      }
      L.res[st][cls] = out;
    }
    L.stage = st;
  }
  if (save && ph.id && L.stage >= ph.start + PL.STAGES - 1) foldTournament(L); // (its last stage wrestled: into the careers now)
  if (save && netBouts.length) netEvent({ sport: 'packing', league: true, day: CAL.calendar().day ?? 0, bouts: netBouts.splice(0) }); // (TV-23 the league's day, for SportNet)
  netBouts.length = 0;
  if (save) { writeRecords(all); saveLeague(L); }
  else leagueMemo = { stage, seen: leagueSeen, L };
  return L;
}
// A new floor: the league wrestled up to today's stage. → how many stages were wrestled
export function leagueDay(run) {
  if (!store()) return 0; // (nowhere to keep it: nothing to play for)
  const before = loadLeague()?.stage ?? -1, L = leagueTo(stageOf(run)); return Math.max(0, L.stage - before);
}
// today's stage and its bouts, by class → { stage, bouts: { [cls]: [{ id, a, b }] } }
export function todaysBouts(run, floor = run.floor) { const stage = stageOf(run, floor), L = store() ? leagueTo(stage, false) : { res: {} }; return { stage, bouts: PL.boutsAt(stage, L.res, PK()) }; }
// whether the league has bouts on today (off season, or a spare day: the Book shows none)
export const packingOn = (run, floor = run.floor) => Object.values(todaysBouts(run, floor).bouts).some((l) => l.length);
// a bout watched on a TV, counted in the tournament as it went
// (→ false when the league had already wrestled it without the TV: counted already)
function noteBout(stage, cls, id, field, winner, M = null) {
  if (stage == null || !id || !store()) return true; const L = loadLeague(); if (!L || L.id !== PL.phaseAt(stage, PK()).id) return true; const at = ((L.res[stage] ||= {})[cls] ||= []);
  if (at.some((r) => r.id === id) || L.stage >= stage) return false;
  at.push({ id, a: field[0].name, b: field[1].name, w: field[winner].name, end: M?.end, sc: M?.score?.slice() }); saveLeague(L); return true;
}
// the tournament as it stands: each class's round robin table, its ladder's results so far and its champion
export function tournamentNow(run) {
  const stage = stageOf(run), L = store() ? leagueTo(stage, false) : { res: {} }, ph = PL.phaseAt(stage, PK());
  return { ph, name: PL.stageName(stage, PK()), classes: D.PACKER_CLASSES.map((c) => { const res = Object.values(L.res).flatMap((r) => r[c.id] || []); return { cls: c.id, table: PL.standings(c.id, res.filter((r) => r.id.startsWith('rr'))), ladder: res.filter((r) => !r.id.startsWith('rr')), champion: PL.championOf(c.id, res) }; }) };
}
// ---------- Globall's league, and Kickball's ----------
// A league of sides: every one's record (content/clubs.js, content/teams.js) and every match since, kept in this browser
// across runs: won, lost (every match is settled), scored for and against (goals, or runs), and form (−2 … +2: a win
// lifts it, a loss drops it). The odds lean to form and the records; how likely a side really is to win is its
// tuning's trueOdds of the way from a coin flip to that price (docs/GLOBALL.md, GS-4; docs/KICKBALL.md, KS-4).
// league(key, list, tune, G, markets, primes, tally): where it is kept, its sides, its tuning, its game ({ id, play,
// as }), the bets it takes, the primes its league days are seeded by, and a made-up score for a match
// nobody watched (the winner's, then the loser's).
function league(key, list, tune, G, markets, [pf, pd]) {
  // BW-2 this season only: the record starts again with each of the league's seasons (no career, no history carried over)
  const REC = seasonal(key, () => CAL.phaseOf(G.id, CAL.calendar().day ?? 0).season), saved = REC.now, keep = REC.put; // (BW-2, BW-4: this season's, past ones kept as the career)
  const stats = (name) => {
    const g = saved()[name] || {}; void list;
    return { w: g.w || 0, l: g.l || 0, d: g.d || 0, gf: g.gf || 0, ga: g.ga || 0, form: g.form ?? 0, streak: g.streak ?? 0, hw: g.hw || 0, hl: g.hl || 0, aw: g.aw || 0, al: g.al || 0 };
  };
  // the House's price on side a beating side b, and how likely the side priced at p really is to win. The home side
  // (the first listed; Kickball's second: it kicks last, as its game plays it) gets the Book's homeEdge (HA-2).
  const pastOf = (name) => { const c = REC.career(name), n = saved()[name] || {}, less = (f) => (c[f] || 0) - (n[f] || 0); return { w: less('w'), l: less('l'), d: less('d'), gf: less('gf'), ga: less('ga') }; };
  const forPrice = (name) => priced(stats(name), pastOf(name), list.find((x) => x.name === name) || {});
  const price = (a, b) => { const A = forPrice(a), B = forPrice(b), T = tune(); return banded(0.5 + (G.home === 1 ? -1 : 1) * (D.TUNING.book.homeEdge ?? 0.03) + T.formEdge * Math.tanh((A.form - B.form) / T.formScale) + T.recordEdge * Math.tanh((A.w - A.l - (B.w - B.l)) / T.recordScale)); };
  const chance = (p) => 0.5 + (p - 0.5) * (tune().trueOdds ?? 0);
  // two sides, never the same one. p: the price; win: the real chance. Each side's price on the ladder: the plain win
  // from the odds, the rest that far down by how often matches between them end that way. as: what a side's index is
  // called on its field entry.
  const field = (rng, as, pair = null, opt = {}) => {
    const pool = G.members ?? list, a = pair ? list.find((x) => x.name === pair[0]) : rng.pick(pool), b = pair ? list.find((x) => x.name === pair[1]) : rng.pick(pool.filter((x) => x !== a)), p = price(a.name, b.name);
    const A = stats(a.name), B = stats(b.name), H = G.home ?? 0, note = (st, home) => (home ? tx('run.home-note', { w: st.hw, l: st.hl }) : tx('run.road-note', { w: st.aw, l: st.al }));
    const out = [{ name: a.name, [as]: list.indexOf(a), p, win: chance(p), home: H === 0, note: note(A, H === 0) }, { name: b.name, [as]: list.indexOf(b), p: 1 - p, win: 1 - chance(p), home: H === 1, note: note(B, H === 1) }];
    // the margin from what the House knows: the sides' lifetime records, how far form pulls, and whether either side's key
    // player has barely played this season (BK-3)
    const fa = stats(a.name), fb = stats(b.name), kp = (n) => (G.id ? keyPlayers(G.id, n, 1)[0] : null);
    const ctx = { known: Math.min(fa.w + fa.l, fb.w + fb.l), swing: Math.min(1, (Math.abs(fa.form || 0) + Math.abs(fb.form || 0)) / 6), thin: !!G.id && [a.name, b.name].some((n) => (kp(n)?.gp ?? 0) < 3) }, vig = marginOf(ctx);
    // every price made up from the price alone (sport/lines.js, BK-11): no matches played to set them
    // (GC-8 a league match: the win is in ninety minutes and the draw is a bet of its own, no 'in normal time'; the cup's
    // as the ladder was)
    const mks = opt.league ? [...new Set([...markets.filter((m) => m !== 'reg'), 'draw'])] : markets.filter((m) => m !== 'draw');
    const by = (m) => marketN(G.id, m) ?? 1, ch = LN.marketChances(G.id, p, mks, by, opt), real = LN.marketChances(G.id, out[0].win, mks, by, opt);
    out.forEach((x, i) => { x.mk = Object.fromEntries(mks.map((m) => [m, offer(ch[i][m], real[i][m], m !== 'win', 2, { vig })])); for (const m of markets) x.mk[m] ??= { p: 0, real: 0, pay: 0, label: '', off: true }; }); // (a bet this match does not take: off)
    if (opt.league) { out[1].mk.draw = { ...out[1].mk.draw, off: true }; out.league = true; } // (the draw is one bet: on the first row)
    spreadMarket(G.id, p, vig).forEach((sp, i) => { out[i].mk.spread = sp; }); // (BK-10)
    if (G.id === 'gridiron') { const L = gridLine(forPrice(a.name), forPrice(b.name), vig); /* (BW-6: the line reads the records the price does) */ L.forEach((sp, i) => { out[i].mk.spread = sp; }); out.line = L.guess; } // (BK-25 Grid Iron: the House's own line, from what it knows, before a snap is played)
    if (keeps(G.id) && LINE_SCALE[G.id]) { const T = seasonTable(G.id), at = (n) => { const x = T.find((y) => y.name === n) || {}, p = priced({ w: x.w || 0, l: x.l || 0, d: x.d || 0, gf: x.gf || 0, ga: x.ga || 0, form: x.form ?? 0 }, pastOf(n), list.find((y) => y.name === n) || {}); return { ...x, ...p, streak: x.streak || 0 }; }; // (BW-6: a young season filled in from before it, as the price is)
      // (H: which listed side is at home; gridLine gives the first listed the home runs, so for Kickball (the second at home) the sides go in turned round)
      const L = H === 1 ? gridLine(at(b.name), at(a.name), vig, G.id) : gridLine(at(a.name), at(b.name), vig, G.id), lines = H === 1 ? [L[1], L[0]] : L; lines.forEach((sp, i) => { out[i].mk.spread = sp; }); out.line = { ...L.guess, score: H === 1 ? [L.guess.score[1], L.guess.score[0]] : L.guess.score, margin: H === 1 ? -L.guess.margin : L.guess.margin }; } // (KS-2 a kept league's line: the House's guess from this season's table, both sides even)
    out.props = propMarkets(G.id, out, { [`${as}s`]: out.map((x) => x[as]) }, vig); // (BK-12)
    return out;
  };
  // a match counted: a win or a loss, the score and the form, for both sides
  const record = (names, score, winner, all = saved(), save = true) => {
    names.forEach((name, i) => {
      const g = all[name] || {}, base = list.find((x) => x.name === name) || {}, won = i === winner;
      if (winner == null || winner < 0) { g.d = (g.d || 0) + 1; g.gf = (g.gf || 0) + score[i]; g.ga = (g.ga || 0) + score[1 - i]; g.streak = 0; all[name] = g; return; } // (GC-8 a draw, GR-19a a tie: neither won nor lost)
      g.w = (g.w || 0) + (won ? 1 : 0); g.l = (g.l || 0) + (won ? 0 : 1); g.gf = (g.gf || 0) + score[i]; g.ga = (g.ga || 0) + score[1 - i];
      if (i === (G.home ?? 0)) { g.hw = (g.hw || 0) + (won ? 1 : 0); g.hl = (g.hl || 0) + (won ? 0 : 1); } else { g.aw = (g.aw || 0) + (won ? 1 : 0); g.al = (g.al || 0) + (won ? 0 : 1); } // (HA-1)
      g.form = clamp((g.form ?? base.form ?? 0) + (won ? 1 : -1), -2, 2); g.streak = won ? Math.max(0, g.streak ?? 0) + 1 : Math.min(0, g.streak ?? 0) - 1; all[name] = g;
    });
    if (save) keep(all);
    return all;
  };
  // a league day: the other sides play too, paired at random, every one of them a match played out from a seed
  // (G.play), never a result drawn
  const day = (run, played = [], n = 0) => {
    if (!store()) return 0;
    const rng = new RNG(((run.seed >>> 0) + Math.imul(run.floor || 1, pf) + Math.imul(n + 1, pd)) >>> 0), all = saved();
    const go = rng.shuffle((G.members ?? list).filter((x) => !played.includes(x.name))); if (go.length % 2) go.pop();
    for (let i = 0; i < go.length; i += 2) {
      const [a, b] = [go[i].name, go[i + 1].name], p = chance(price(a, b)), m = G.play(rng.int(2 ** 31), [go[i], go[i + 1]].map((x, k) => ({ name: x.name, [G.as]: list.indexOf(x), p: k ? 1 - p : p })));
      record([a, b], m.score, m.winner, all, false); if (G.id) seasonGame(G.id, [a, b], m, [list.indexOf(go[i]), list.indexOf(go[i + 1])]);
    }
    keep(all);
    return go.length / 2;
  };
  // SL-2 one game of the day played out where nobody bet on it (or before the Book opened): from a seed, never drawn
  // (a game made ready to play: its own seed and its field, each side's chance as the league prices it now; and a game
  // played put down: its result in the records, its players' numbers in the season. SL-11 the games before a new game's
  // first day are played the same way on another core: prep here, the playing there, apply here)
  const prep = (seed, names) => { const go = names.map((n) => list.find((x) => x.name === n)), rng = new RNG(seed >>> 0), p = chance(price(names[0], names[1]));
    return { seed: rng.int(2 ** 31), field: go.map((x, k) => ({ name: x.name, [G.as]: list.indexOf(x), p: k ? 1 - p : p })) }; };
  const apply = (names, m, fld) => { const all = saved(); last = { seed: m.seed ?? last?.seed, field: fld }; record(names, m.score, m.winner, all, false); if (G.id) seasonGame(G.id, names, m, fld.map((x) => x[G.as])); keep(all); return m; };
  const playOne = (seed, names, opt = {}) => {
    if (!store()) return null; const { seed: inner, field: fld } = prep(seed, names), m = G.play(inner, fld, opt);
    apply(names, m, fld); last = { seed: inner, field: fld }; // (TV-23 what plays it again: SportNet's game pages and highlights)
    return m;
  };
  let last = null;
  return { stats, career: REC.career, price, chance, field, record, day, playOne, prep, apply, list, members: G.members ?? list, home: G.home ?? 0, get last() { return last; } };
}
const GLL = league('rollingparadise.clubs.v1', CLUBS, () => D.TUNING.globall, { id: 'globall', play: (sd, f, o) => GL.script(sd, f, false, !!o?.league), as: 'club', members: HOME_CLUBS }, [...GL.GL_MARKETS, 'draw'], [6271, 92821]); // (CLUBS: every club, at home and abroad, by its index; members: the home league's)
export const clubCareer = GLL.career, clubStats = GLL.stats, globallPrice = GLL.price, globallChance = GLL.chance, clubDay = GLL.day;
export const clubRecord = (name) => { const st = clubStats(name); return [st.w, st.l]; };
export const clubResult = (names, score, winner) => GLL.record(names, score, winner); // (a match's result put in the clubs' records, as a settled bet does)
// a side's home and road records (HA-1), by sport: [home won, home lost, road won, road lost]
export const homeAway = (sport, name) => { const st = (sport === 'globall' ? clubStats : sport === 'kickball' ? teamStats : sport === 'gridiron' ? gridStats : hoopStats)(name); return [st.hw, st.hl, st.aw, st.al]; };
// a finished game's stats sheet and player of the game (ST-, MV-; sport/stats.js), or null (not over, or a race: its
// sheet is read off its broadcast's moments, ui/channels/highlights.js)
export const statsOf = (ev) => (ev?.done && ev.match ? sheetOf(ev.sport, ev.match, { clubs: ev.field.map((x) => x.club), names: ev.field.map((x) => x.name) }) : null);
export const mvpOf = (ev) => statsOf(ev)?.mvp || null;
// Players' season stats (ST-7): every game played since, yours and the league's, kept in this browser across runs
const SEASON_KEY = 'rollingparadise.season.v1';
export const season = () => { try { return JSON.parse(store()?.getItem(SEASON_KEY) || '{}'); } catch { return {}; } };
export function seasonGame(sport, names, match, idx = null) {
  if (!store() || !['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(sport)) return;
  const sheet = match.__sheet || sheetOf(sport, match, { clubs: idx }); if (!sheet) return; // (a game played on another core: its numbers made there)
  try { store().setItem(SEASON_KEY, JSON.stringify(addSeason(season(), sport, names, sheet))); } catch { /* storage unavailable */ }
  netSeasonGame(sport, names, sheet);
}
// a side's key players this season, best first ({ name, num, gp, say }), for the pregame and the desk
export const keyPlayers = (sport, team, n = 2) => keyOf(season(), sport, team, n);
// A Globall club's players this season (GB-39): the season the league played before the House kept count and every match
// since, added up → { [player]: { gp, min, goals, … } }; a match keeps the two clubs' as it kicks off
export function clubSeason(name) {
  const out = {}, add = (P) => { for (const [nm, x] of Object.entries(P || {})) { const q = (out[nm] ||= {}); for (const [k, v] of Object.entries(x)) if (k !== 'num') q[k] = (q[k] || 0) + v; } };
  add(SEASON0.players[name]); add(season().globall?.[name]); return out;
}
// ---------- Athlete cards (docs/ATHLETE-CARDS.md) ----------
// The leagues' season is the circuit's (a lap of FastCar's tracks); its set is made from the top performers the first
// time a pack of it is opened, and kept.
export const cardSeason = () => seasonOf(circuitRound());
export const athleteSet = () => AC.setOf(cardSeason(), { season: season(), drivers: driverStats, packers: packerStats, beasts: (n) => beastStats(n) });
export const athletePackPrice = (run) => D.perFloor(D.TUNING.athletes.packPrice, run.floor, 15);
// the back of a card: this season's line and the career, where the leagues keep them → [[label, value]]
// AC-10 the back of a card as a sports card's is: the season's line in the columns its sport's fans read (Grid Iron's
// by position), the season before it on the row above (where there is one), as totals. → { cols, rows: [[label, …]] }
const BACK_COLS = {
  gridiron: { QB: [['G', 'gp'], ['CMP', 'cmp'], ['ATT', 'att'], ['YDS', 'pyd'], ['TD', 'ptd'], ['INT', 'int']], RB: [['G', 'gp'], ['CAR', 'car'], ['YDS', 'ryd'], ['AVG', 'ryd/car'], ['TD', 'rtd'], ['BT', 'bt'], ['REC', 'rec']], WR: [['G', 'gp'], ['REC', 'rec'], ['YDS', 'cyd'], ['AVG', 'cyd/rec'], ['TD', 'ctd']], TE: [['G', 'gp'], ['REC', 'rec'], ['YDS', 'cyd'], ['AVG', 'cyd/rec'], ['TD', 'ctd']], DEF: [['G', 'gp'], ['TKL', 'tkl'], ['TFL', 'tfl'], ['SK', 'sk'], ['PRS', 'prs'], ['QBH', 'qbh'], ['PD', 'pd'], ['INT', 'pick'], ['FF', 'ff']], K: [['G', 'gp'], ['FGM', 'fgm'], ['FGA', 'fga'], ['XP', 'xp']], OL: [['G', 'gp']] },
  globall: { _: [['G', 'gp'], ['GLS', 'goals'], ['AST', 'assists'], ['SH', 'shots'], ['TKL', 'tackles']], GK: [['G', 'gp'], ['SV', 'saves']] },
  kickball: { _: [['G', 'gp'], ['H', 'h'], ['HR', 'hr'], ['RBI', 'rbi'], ['R', 'r'], ['SO', 'so']], R: [['G', 'gp'], ['K', 'k'], ['OUTS', 'outs']] },
  dribblehoops: { _: [['G', 'gp'], ['PTS', 'pts'], ['PPG', 'pts/gp'], ['REB', 'reb'], ['AST', 'ast'], ['STL', 'stl'], ['3PM', 'tpm']] },
};
const DEF_POS = new Set(['DE', 'DT', 'OLB', 'MLB', 'CB', 'FS', 'SS']), OL_POS = new Set(['LT', 'LG', 'C', 'RG', 'RT', 'P']);
// AC-12 every back the same sections: a table of the sport's columns, the career or the seasons as its rows
const CAREER_COLS = { fastcar: [['ST', 'starts'], ['W', 'wins'], ['POD', 'podiums'], ['FORM', 'form']], packing: [['W', 'w'], ['L', 'l'], ['TTL', 'titles']], beast: [['ST', 'starts'], ['1ST', 'wins'], ['2ND', 'places'], ['3RD', 'shows']] };
export function athleteLine(card) {
  const sp = card.sport, C = BACK_COLS[sp];
  if (!C) { const K = CAREER_COLS[sp]; if (!K) return null; const r = sp === 'fastcar' ? driverStats(card.name) : sp === 'packing' ? packerCareer(card.name) : beastStats(card.name);
    return { cols: K.map(([c]) => c), rows: [[tx('ac.career'), ...K.map(([, k]) => String(r?.[k] ?? 0))]] }; }
  const pos = sp === 'gridiron' ? (DEF_POS.has(card.pos) ? 'DEF' : OL_POS.has(card.pos) ? 'OL' : card.pos) : card.pos, cols = C[pos] || C._ || C.OL;
  const list = LEAGUE_STATS[sp]?.[0], team = list ? list.findIndex((x) => x.name === card.team) : -1;
  if (team < 0) return { cols: cols.map(([c]) => c), rows: [[tx('ac.back.now', { season: cardSeason() }), ...cols.map(() => '–')], [tx('ac.career'), ...cols.map(() => '–')]] };
  const val = (T, k) => { if (k === 'gp') return T.gp; if (k.includes('/')) { const [a, b] = k.split('/'), d = b === 'gp' ? T.gp : T.tot[b]; return d ? (T.tot[a] || 0) / d : 0; } return T.tot[k] ?? 0; };
  const fmt = (k, v) => (k.includes('/') ? v.toFixed(1) : String(Math.round(v))); // (no separators: the columns are narrow, as a card's are)
  // AC-12a a card is of a season played: its line for that season, and the career under it (every season before it too)
  const now = F.playerSeason(sp, team, card.name, season()), before = F.playerSeason(sp, team, card.name, null), rows = [];
  const career = { gp: (before.gp || 0) + (now.last ? 0 : now.gp || 0), tot: Object.fromEntries([...new Set([...Object.keys(before.tot || {}), ...Object.keys(now.tot || {})])].map((k) => [k, (before.tot?.[k] || 0) + (now.last ? 0 : now.tot?.[k] || 0)])) };
  rows.push([tx('ac.back.now', { season: cardSeason() }), ...(now.last ? cols.map(() => '–') : cols.map(([, k]) => fmt(k, val(now, k))))]);
  rows.push([tx('ac.career'), ...cols.map(([, k]) => fmt(k, val(career, k)))]);
  return { cols: cols.map(([c]) => c), rows };
}
export function athleteBack(card) {
  const out = [];
  if (['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(card.sport)) { const p = keyOf(season(), card.sport, card.team, 99).find((x) => x.name === card.name);
    out.push([tx('ac.season'), p ? `${p.say}` : tx('ac.no-games')], [tx('ac.games'), String(p?.gp || 0)], [tx('ac.team'), card.team]); }
  else if (card.sport === 'fastcar') { const r = driverStats(card.name); out.push([tx('ac.career'), tx('ac.driver', { starts: r.starts, wins: r.wins, podiums: r.podiums })], [tx('ac.form'), String(r.form)]); }
  else if (card.sport === 'packing') { const r = packerStats(card.name); out.push([tx('ac.record'), `${r.w}–${r.l}`], [tx('ac.streak'), String(r.s ?? 0)]); }
  else if (card.sport === 'beast') { const r = beastStats(card.name); out.push([tx('ac.career'), tx('ac.beast', { starts: r.starts, wins: r.wins, places: r.places, shows: r.shows })], [tx('ac.kind'), card.kind]); }
  return out;
}
// an Athlete Pack from the Book: its cards go straight into the collection (kept across runs) → [card] or null
export function buyAthletePack(run, sport = null) {
  const cost = athletePackPrice(run); if (!spend(run, cost, tx('run.athlete-pack'))) return null;
  return AC.openPack(athleteSet(), run.rng.int(2 ** 31), D.TUNING.athletes.perPack || 5, sport); // (AC-9 a sport's own pack)
}
// the home side of a game on the wall (its index), or null (a race, a bout)
export const homeOf = (ev) => { const i = ev?.field?.findIndex((x) => x.home); return i >= 0 ? i : null; };
const globallField = (rng) => GLL.field(rng, 'club'), recordClubs = GLL.record;
const KBL = league('rollingparadise.teams.v1', TEAMS, () => D.TUNING.kickball, { id: 'kickball', home: 1, play: (seed, field) => KB.script(seed, field), as: 'team' }, KB.KB_MARKETS, [5449, 81611]);
export const teamCareer = KBL.career, teamStats = KBL.stats, kickballPrice = KBL.price, kickballChance = KBL.chance, teamDay = KBL.day;
export const teamRecord = (name) => seasonRecord('kickball', name); // (SL-5 this season's: the league keeps its seasons)
const kickballField = (rng) => KBL.field(rng, 'team');
// DribbleHoops' league (docs/DRIBBLEHOOPS.md, DC-5, DS-4): twelve teams of its own; a match nobody watches is played without keeping where everyone stood
const DHL = league('rollingparadise.hoops.v1', HOOPS, () => D.TUNING.dribblehoops, { id: 'dribblehoops', play: (seed, field) => DH.script(seed, field), as: 'team' }, DH.DH_MARKETS, [4409, 70123]);
export const hoopCareer = DHL.career, hoopStats = DHL.stats, hoopsPrice = DHL.price, hoopsChance = DHL.chance, hoopDay = DHL.day;
export const hoopRecord = (name) => { const st = hoopStats(name); return [st.w, st.l]; };
const hoopsField = (rng) => DHL.field(rng, 'team');
// Grid Iron's league (docs/GRIDIRON.md, GT-3): twelve teams of its own; a game nobody watches is played without the paths
// GL-5 the league's men for the day: a season's rosters from the start of the off-season before it (the off-season is
// the next season's: its signings, its draft, its camp)
export const gridSeasonOf = (day) => { const ph = CAL.phaseOf('gridiron', day); return ph.phase === 'off' ? ph.season + 1 : ph.season; };
const gridToday = () => GI.setSeason(gridSeasonOf(CAL.calendar().day ?? 0));
// GL-7 GL-8 every game the league plays is kept in Grid Iron's save (its result in the season's table, its pin, its
// reel and its calls); a Book game's result counts once it is settled
const gridLog = (m, field, done) => { GSV.logGame(m, field.map((x) => x.team), CAL.calendar().day ?? 0, done); return m; };
const GIL = league('rollingparadise.grid.v1', GRID, () => D.TUNING.gridiron, { id: 'gridiron', play: (seed, field) => { gridToday(); return gridLog(GI.script(seed, field), field, true); }, as: 'team' }, GI.GI_MARKETS, [3613, 60317]);
export const gridCareer = GIL.career, gridStats = GIL.stats, gridPrice = GIL.price, gridChance = GIL.chance, gridDay = GIL.day;
export const gridRecord = (name) => { const st = gridStats(name); return st.d ? [st.w, st.l, st.d] : [st.w, st.l]; }; // (GR-19a a record with ties says them: 8-5-1)
const gridField = (rng) => GIL.field(rng, 'team');
// ---------- SL-1 … SL-4 the day's games ----------
// Each team league's games today (content/calendar.js): Grid Iron's from the week's schedule (every team once a week,
// the pairs drawn for the week and played out over its days), the rest a fresh pairing each day; the first of a day's
// games (a third of them, at least one where there are two or more) are played before you get to the Book, the rest
// are the slate, spread over the run's floors (a floor's Book offers its share: several games of a sport at once).
const LEAGUES = { globall: () => GLL, kickball: () => KBL, dribblehoops: () => DHL, gridiron: () => GIL };
export function gamesToday(sport, day) {
  const L = LEAGUES[sport]?.(), S = CAL.SEASONS[sport]; if (!L) return [];
  if ((S?.playoff || S?.cup) && CAL.phaseOf(sport, day).phase === 'post') return playoffGames(sport, day); // (SL-6 the series still on)
  const n = CAL.gamesOn(sport, day); if (!n) return [];
  const names = L.members.map((x) => x.name), wd = CAL.weekdayOf(day);
  if (S.pairs === 'week') { const wk = new RNG(seedOf(sport, 'week', CAL.weekOf(day))).shuffle(names), pairs = []; for (let i = 0; i + 1 < wk.length; i += 2) pairs.push([wk[i], wk[i + 1]]); const from = S.perDay.slice(0, wd).reduce((a, x) => a + x, 0); return pairs.slice(from, from + n); }
  if (S.pairs === 'round') return roundOf(sport, day, names).slice(0, n);
  if (S.pairs === 'halfround') { const ph = CAL.phaseOf(sport, day), per = Math.floor(names.length / 4); return roundOf(sport, day, names, Math.floor(ph.day / 2)).slice((ph.day % 2) * per, (ph.day % 2) * per + per).slice(0, n); } // (SIM-I half a round a day: every side once every two days, 2–3 games a loop of five, the same number over the season)
  if (S.pairs === 'weekround') { const ph = CAL.phaseOf(sport, day), from = S.perDay.slice(0, wd).reduce((a, x) => a + x, 0); return roundOf(sport, day, names, Math.floor(ph.day / CAL.WEEK_DAYS)).slice(from, from + n); } // (GC-6 a round a week, its matches over the week's days)
  const sh = new RNG(seedOf(sport, 'day', day)).shuffle(names), pairs = []; for (let i = 0; i + 1 < sh.length && pairs.length < n; i += 2) pairs.push([sh[i], sh[i + 1]]); return pairs;
}
// SL-3 a kept league's regular season as a round robin (the circle: one team fixed, the rest turned a place a day), so
// every team plays every other in each turn of it (twenty-three days for twenty-four teams), home and away swapped
// from one turn to the next; the season's order of teams drawn from its own seed, and the days past the last whole
// turn (a hundred is four turns and eight days) the first days of a fifth
function roundOf(sport, day, names, k = null, tag = null) {
  const ph = CAL.phaseOf(sport, day), t = new RNG(tag == null ? seedOf(sport, 'round', ph.season) : seedOf(sport, 'round', ph.season, tag)).shuffle(names), N = t.length - (t.length % 2), R = N - 1, at0 = k ?? ph.day; // (k: the round, where it is not the day's)
  const turn = Math.floor(at0 / R), r = at0 % R, ring = t.slice(1, N), at = (i) => ring[(((i + r) % R) + R) % R], pairs = [];
  for (let i = 0; i < N / 2; i++) { let a = i ? at(i - 1) : t[0], b = at(R - 1 - i); if (i === 0 && r % 2) [a, b] = [b, a]; if ((turn + i) % 2) [a, b] = [b, a]; pairs.push([a, b]); }
  return pairs;
}
// ---------- SL-5 … SL-9 a league that keeps its season (Kickball, 9 December) ----------
// A hundred games a team over the regular season (every team every day), its standings from its own games; then the
// playoffs, the best eight by record in a bracket (1 v 8, 4 v 5, 2 v 7, 3 v 6), a series best of three, then five, then
// seven, the better seed at home; a champion; then the off-season. Every game of every day is played: the early ones as
// the day begins, the slate's as each floor is left (or by its broadcast, bet on), and any still unplayed when the next
// day begins (the floors not visited), before anything else, so the standings and the bracket are always whole. Each
// season goes into the annals when it is over (its table, its playoffs, its champion, its leaders), and the next starts
// from nothing.
const SEASON_STORE = (sport) => `rollingparadise.league.${sport}.v1`, ANNALS_KEY = 'rollingparadise.annals.v1';
const keeps = (sport) => !!(CAL.SEASONS[sport]?.playoff || CAL.SEASONS[sport]?.cup);
// GC-8 a game of a league with a cup in its season (not the cup's): it can be drawn
export const leagueGameOn = (sport, day) => day != null && !!CAL.SEASONS[sport]?.cup && CAL.phaseOf(sport, day).phase === 'season';
const readJSON = (k, d) => { try { return JSON.parse(store()?.getItem(k) || 'null') ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { store()?.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
export const annals = (sport) => readJSON(ANNALS_KEY, {})[sport] || [];
// the season's store, for the season the day is in: a new season puts the last one in the annals first
function seasonState(sport, no) {
  let st = readJSON(SEASON_STORE(sport), null);
  if (!st || st.season !== no) {
    const was = !!st; if (st && Object.keys(st.games || {}).length && !annals(sport).some((a) => a.season === st.season)) toAnnals(sport, st);
    st = { season: no, games: {} }; writeJSON(SEASON_STORE(sport), st);
    const sea = season(); if (was && sea[sport]) { delete sea[sport]; try { store()?.setItem(SEASON_KEY, JSON.stringify(sea)); } catch { /* storage unavailable */ } } // (the players' numbers start again)
  }
  return st;
}
// a team renamed in Build mode (Logo maker): what this browser keeps under its old name goes under its new one (its
// record since, this season's games and its players' numbers), so the season goes on as it was; the annals keep the
// names the seasons were played under
export function renameTeam(sport, was, now) {
  if (!was || !now || was === now || !store()) return;
  const mv = (o) => { if (o && was in o && !(now in o)) { o[now] = o[was]; delete o[was]; return true; } return false; };
  const lk = { kickball: 'rollingparadise.teams.v1', gridiron: 'rollingparadise.grid.v1', globall: 'rollingparadise.clubs.v1', dribblehoops: 'rollingparadise.hoops.v1' }[sport];
  if (lk) { const a = readJSON(lk, null); if (mv(a)) writeJSON(lk, a); }
  const st = readJSON(SEASON_STORE(sport), null); if (st) { for (const g of Object.values(st.games || {})) g.p = g.p.map((n) => (n === was ? now : n)); writeJSON(SEASON_STORE(sport), st); }
  const sea = season(); if (mv(sea[sport])) writeJSON(SEASON_KEY, sea);
}
// SL-5 a game of a kept league's day counted for its season (its day and place in the day: its key)
function noteResult(sport, day, j, pair, score, winner) {
  if (!keeps(sport) || !store()) return; const ph = CAL.phaseOf(sport, day); if (!ph.on) return;
  const st = seasonState(sport, ph.season); st.games[`${day}:${j}`] = { p: pair, s: score, w: winner }; writeJSON(SEASON_STORE(sport), st);
  if (ph.phase === 'post') { const b = postOf(sport, st); if (b?.champion && !annals(sport).some((a) => a.season === st.season)) toAnnals(sport, st); } // (the final out: into the annals at once)
}
// (a kept league's season opened (the last put away) before a game of the day is played, so its numbers start clean)
const opened = (sport, day) => { if (keeps(sport) && store()) { const ph = CAL.phaseOf(sport, day); if (ph.on) seasonState(sport, ph.season); } };
const played = (sport, day, j) => { const st = readJSON(SEASON_STORE(sport), null), ph = CAL.phaseOf(sport, day); return !!(st && st.season === ph.season && st.games[`${day}:${j}`]); };
// SL-5 the table: every team's record from this season's regular games (won, lost, runs for and against, home and road,
// the streak, the last ten), best first by winning share, then the run difference, then the name
// GR-19a the winning share, a tie as half a win (football's way)
export const winPct = (x) => { const g = (x.w || 0) + (x.l || 0) + (x.d || 0); return g ? ((x.w || 0) + (x.d || 0) / 2) / g : 0; };
export function seasonTable(sport, seasonNo = null, st = null, members = null) {
  const L = LEAGUES[sport]?.(); if (!L) return [];
  const M = members ?? L.members, blank = (x) => ({ name: x.name, w: 0, l: 0, d: 0, pts: 0, gf: 0, ga: 0, hw: 0, hl: 0, aw: 0, al: 0, streak: 0, last: [] });
  st ||= readJSON(SEASON_STORE(sport), null); if (!st || (seasonNo != null && st.season !== seasonNo)) return M.map(blank);
  const games = members ? st.abroad?.[M[0]?.league] || {} : st.games; // (a league abroad: its own games, GC-5)
  const T = Object.fromEntries(M.map((x) => [x.name, blank(x)])), home = L.home ?? 0;
  const keys = Object.keys(games).map((k) => k.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [d, j] of keys) { if (CAL.phaseOf(sport, d).phase !== 'season') continue; const g = games[`${d}:${j}`];
    g.p.forEach((name, i) => { const x = T[name]; if (!x) return; x.gf += g.s[i]; x.ga += g.s[1 - i];
      if (g.w == null || g.w < 0) { x.d++; x.pts += 1; x.streak = 0; x.last.push(0.5); if (x.last.length > 10) x.last.shift(); return; } // (GC-7 a draw: a point each)
      const won = g.w === i; x[won ? 'w' : 'l']++; x.pts += won ? 3 : 0; if (i === home) x[won ? 'hw' : 'hl']++; else x[won ? 'aw' : 'al']++;
      x.streak = won ? Math.max(0, x.streak) + 1 : Math.min(0, x.streak) - 1; x.last.push(won ? 1 : 0); if (x.last.length > 10) x.last.shift(); }); }
  // (GC-7 a league that can draw goes by points, then goal difference, then goals scored; the others by winning share)
  const byPts = !!CAL.SEASONS[sport]?.cup;
  return Object.values(T).sort((a, b) => (byPts ? b.pts - a.pts : winPct(b) - winPct(a)) || (b.gf - b.ga) - (a.gf - a.ga) || (byPts ? b.gf - a.gf : 0) || a.name.localeCompare(b.name));
}
// SL-6 the bracket, once the regular season is played out: each round's series ({ hi, lo, wins: [hi's, lo's], winner }),
// and the champion. Round r is played on the playoffs' days from the sum of the rounds before it, one game a day a series
// still on, the better seed (hi) at home
export function bracketOf(sport, st = readJSON(SEASON_STORE(sport), null)) {
  const S = CAL.SEASONS[sport]; if (!S?.playoff || !st) return null;
  const regular = S.weeks * CAL.WEEK_DAYS, games = Object.entries(st.games), regDone = games.filter(([k]) => CAL.phaseOf(sport, +k.split(':')[0]).phase === 'season').length;
  if (regDone < regular * (S.perDay[0] ?? 0)) return null; // (not until every regular game is in)
  // (SL-12 by conference: each league's division winners, then its wild cards, each side of the bracket its own)
  const tab = seasonTable(sport, st.season, st), pf = playoffField(sport, tab, LEAGUES[sport]().list, S.playoff.teams), start = CAL.seasonStart(sport, st.season) + regular;
  const seeds = pf ? pf.seeds : tab.slice(0, S.playoff.teams).map((x) => x.name), per = pf ? S.playoff.teams / CONFERENCES[sport].confs : S.playoff.teams, rank = (n) => tab.findIndex((x) => x.name === n);
  const order = (pf ? pf.order : [[0, 7], [3, 4], [1, 6], [2, 5]]).filter(([a, b]) => b < seeds.length), rounds = []; let field = order.map(([a, b]) => [seeds[a], seeds[b]]), from = 0;
  for (const [r, best] of S.playoff.bestOf.entries()) {
    if (!field.length) break;
    const need = Math.ceil(best / 2), series = field.map(([hi, lo]) => ({ hi, lo, wins: [0, 0], winner: null, games: [] }));
    for (let g = 0; g < best; g++) { const day = start + from + g, that = Object.entries(st.games).filter(([k]) => +k.split(':')[0] === day).map(([, v]) => v); series.forEach((x) => { const res = that.find((v) => v.p.includes(x.hi) && v.p.includes(x.lo)); if (!res || x.winner) return; const hiWon = res.p[res.w] === x.hi; x.wins[hiWon ? 0 : 1]++; x.games.push({ day, s: res.p[0] === x.hi ? res.s : [res.s[1], res.s[0]] }); if (x.wins[0] >= need) x.winner = x.hi; else if (x.wins[1] >= need) x.winner = x.lo; }); }
    rounds.push({ best, from, series }); from += best;
    if (series.some((x) => !x.winner)) break;
    const won = series.map((x) => x.winner); field = []; for (let i = 0; i + 1 < won.length; i += 2) { const a = won[i], b = won[i + 1], sa = seeds.indexOf(a), sb = seeds.indexOf(b), better = Math.floor(sa / per) === Math.floor(sb / per) ? sa <= sb : rank(a) <= rank(b); field.push(better ? [a, b] : [b, a]); }
  }
  const last = rounds.at(-1), champion = last && last.series.length === 1 && last.series[0].winner && rounds.length === S.playoff.bestOf.length ? last.series[0].winner : null;
  return { seeds, rounds, champion };
}
// ---------- GC-5 … GC-10 Globall's leagues abroad and the cup (10 December) ----------
// The three leagues abroad play their seasons alongside the home league's, a round a week, every match played out from
// its seed (quick: nobody watches them) as the day begins; their games are kept with the home league's season
// (st.abroad[league]['day:j']). After the season, the cup: each league's top two; the quarter-finals on the cup's first
// day (each league's winner at home to the next league's runner-up), the semi-finals a week on, the final a week after.
const ABROAD = [1, 2, 3];
export const postOf = (sport, st) => (CAL.SEASONS[sport]?.cup ? cupOf(sport, st) : bracketOf(sport, st));
const perWeek = (sport) => CAL.SEASONS[sport].perDay.reduce((a, x) => a + x, 0);
// a league abroad's games on a day (its round that week, as the home league's)
function abroadToday(sport, k, day) {
  const S = CAL.SEASONS[sport], ph = CAL.phaseOf(sport, day); if (!S?.cup || ph.phase !== 'season') return [];
  const n = S.perDay[CAL.weekdayOf(day)] ?? 0, from = S.perDay.slice(0, CAL.weekdayOf(day)).reduce((a, x) => a + x, 0);
  return roundOf(sport, day, leagueClubs(k).map((c) => c.name), Math.floor(ph.day / CAL.WEEK_DAYS), k).slice(from, from + n);
}
function playAbroad(sport, day) {
  if (!CAL.SEASONS[sport]?.cup || !store()) return 0; const ph = CAL.phaseOf(sport, day); if (ph.phase !== 'season') return 0;
  const st = seasonState(sport, ph.season); let n = 0;
  for (const k of ABROAD) abroadToday(sport, k, day).forEach((pair, j) => {
    const A = (st.abroad ||= {})[k] ||= {}; if (A[`${day}:${j}`]) return;
    const ix = pair.map((nm) => CLUBS.findIndex((c) => c.name === nm)), m = GL.script(seedOf(sport, 'abroad', k, day, j, ...pair), ix.map((club, i) => ({ name: pair[i], club, p: 0.5 })), false, true);
    A[`${day}:${j}`] = { p: pair, s: m.score, w: m.winner }; n++; played1(sport, `${sport}:a${k}:${day}:${j}`, m, ix.map((club) => ({ club })), day); // (SIM-A, SIM-F: played in full, watchable, its highlights taken)
  });
  if (n) writeJSON(SEASON_STORE(sport), st);
  return n;
}
export function cupOf(sport, st = readJSON(SEASON_STORE(sport), null)) {
  const S = CAL.SEASONS[sport]; if (!S?.cup || !st) return null;
  const isReg = (k) => CAL.phaseOf(sport, +k.split(':')[0]).phase === 'season', need = S.weeks * perWeek(sport);
  if (Object.keys(st.games).filter(isReg).length < need || ABROAD.some((k) => Object.keys(st.abroad?.[k] || {}).filter(isReg).length < need)) return null; // (not until every league's season is in)
  const tables = [seasonTable(sport, st.season, st), ...ABROAD.map((k) => seasonTable(sport, st.season, st, leagueClubs(k)))], W = tables.map((t) => t[0].name), R = tables.map((t) => t[1].name);
  const start = CAL.seasonStart(sport, st.season) + S.weeks * CAL.WEEK_DAYS, rounds = [];
  const result = (day, a, b) => { const g = Object.entries(st.games).find(([k, v]) => +k.split(':')[0] === day && v.p.includes(a) && v.p.includes(b)); return g ? { s: g[1].p[0] === a ? g[1].s : [g[1].s[1], g[1].s[0]], winner: g[1].p[g[1].w] ?? null } : null; };
  let ties = W.map((w, k) => ({ a: w, b: R[(k + 1) % W.length] }));
  for (let r = 0; r < 3; r++) {
    const day = start + r * CAL.WEEK_DAYS; ties.forEach((x) => { if (!x.a || !x.b) return; const g = result(day, x.a, x.b); if (g) { x.s = g.s; x.winner = g.winner; } });
    rounds.push({ day, ties }); const won = ties.map((x) => x.winner ?? null); if (won.length < 2) break;
    ties = []; for (let i = 0; i + 1 < won.length; i += 2) ties.push({ a: won[i], b: won[i + 1] });
  }
  const fin = rounds.at(-1).ties.length === 1 ? rounds.at(-1).ties[0] : null;
  return { leagues: tables.map((t) => t.slice(0, 2).map((x) => x.name)), rounds, champion: fin?.winner ?? null, runnerUp: fin?.winner ? (fin.winner === fin.a ? fin.b : fin.a) : null };
}
// GC-9 into the annals: each league's table and champion, the cup and its winner
function cupAnnals(sport, st, all, list) {
  const tab = seasonTable(sport, st.season, st), c = cupOf(sport, st), sea = season()[sport] || {}, players = Object.entries(sea).flatMap(([team, P]) => Object.entries(P).map(([name, x]) => ({ name, team, ...x })));
  const lead = (k) => { const best = players.filter((x) => (x[k] || 0) > 0).sort((a, b) => (b[k] || 0) - (a[k] || 0))[0]; return best ? { name: best.name, team: best.team, n: best[k] } : null; };
  const row = ({ name, w, d, l, gf, ga, pts }) => ({ name, w, d, l, gf, ga, pts });
  list.push({ season: st.season, table: tab.map(row), champion: tab[0]?.name ?? null, runnerUp: tab[1]?.name ?? null, abroad: ABROAD.map((k) => ({ league: k, champion: seasonTable(sport, st.season, st, leagueClubs(k))[0]?.name ?? null })),
    cup: c ? { winner: c.champion, runnerUp: c.runnerUp, rounds: c.rounds.map((r) => r.ties.map(({ a, b, s, winner }) => ({ a, b, s, winner }))) } : null, leaders: { goals: lead('goals'), assists: lead('assists') } });
  writeJSON(ANNALS_KEY, all);
}
// the playoffs' games on a day: each series still on in the round that day falls in (the lower seed listed first, the
// better seed at home: Kickball's home side is the second)
function playoffGames(sport, day) {
  const ph = CAL.phaseOf(sport, day), st = readJSON(SEASON_STORE(sport), null); if (!st || st.season !== ph.season) return [];
  if (CAL.SEASONS[sport]?.cup) { const c = cupOf(sport, st), r = c?.rounds.find((x) => x.day === day); return r ? r.ties.filter((x) => x.a && x.b).map((x) => [x.a, x.b]) : []; } // (GC-9 the cup's ties that day)
  const b = bracketOf(sport, st); if (!b) return [];
  const r = b.rounds.find((x) => ph.day >= x.from && ph.day < x.from + x.best); if (!r) return [];
  const today = Object.entries(st.games).filter(([k]) => +k.split(':')[0] === day).map(([, v]) => v);
  return r.series.filter((x) => !x.winner || today.some((v) => v.p.includes(x.hi) && v.p.includes(x.lo))).map((x) => [x.lo, x.hi]); // (a series won today still has today's game)
}
// SL-7 into the annals: a season's table, its playoffs, its champion, and its leaders (from the players' numbers)
function toAnnals(sport, st) {
  const all = readJSON(ANNALS_KEY, {}), list = (all[sport] ||= []); if (list.some((a) => a.season === st.season)) return;
  if (CAL.SEASONS[sport]?.cup) return cupAnnals(sport, st, all, list);
  const tab = seasonTable(sport, st.season, st), b = bracketOf(sport, st), sea = season()[sport] || {}, players = Object.entries(sea).flatMap(([team, P]) => Object.entries(P).map(([name, x]) => ({ name, team, ...x })));
  const lead = (k, min = 0) => { const best = players.filter((x) => (x[k] || 0) > min).sort((a, c) => (c[k] || 0) - (a[k] || 0))[0]; return best ? { name: best.name, team: best.team, n: best[k] } : null; };
  list.push({ season: st.season, table: tab.map(({ name, w, l, gf, ga }) => ({ name, w, l, gf, ga })), champion: b?.champion ?? null, runnerUp: b?.champion ? b.rounds.at(-1).series[0][b.rounds.at(-1).series[0].winner === b.rounds.at(-1).series[0].hi ? 'lo' : 'hi'] : null,
    playoffs: b ? b.rounds.map((r) => r.series.map((x) => ({ hi: x.hi, lo: x.lo, wins: x.wins, winner: x.winner }))) : [], leaders: sport === 'kickball' ? { hits: lead('h'), homers: lead('hr'), rbi: lead('rbi'), strikeouts: lead('k') } : {} });
  writeJSON(ANNALS_KEY, all);
}
// SL-8 every game of the days before today in the season played (the floors not visited, a day missed), in order, so
// the table and the bracket are whole before today's games are drawn up
export function catchUp(sport, today) {
  if (!keeps(sport) || !store()) return 0; const ph = CAL.phaseOf(sport, today), from = Math.max(CAL.seasonStart(sport, ph.season), today - CAL.yearOf(sport), CAL.calendar().first ?? -Infinity); let n = 0; // (SL-11 before a new game's first day: fillDay's)
  for (let d = from; d < today; d++) { n += playAbroad(sport, d); gamesToday(sport, d).forEach((pair, j) => { if (played(sport, d, j)) return; if (playKept(sport, d, j, pair, gameSeed(d, { sport, j, pair }))) n++; }); }
  n += playAbroad(sport, today); // (GC-5 the leagues abroad: all of today's as the day begins)
  return n;
}
// where a kept league stands on a day, for the screens: { phase, season, week, day, table, bracket }
export function leagueNow(sport, day) { const ph = CAL.phaseOf(sport, day); return { ...ph, table: seasonTable(sport, ph.season), bracket: ph.phase === 'post' || ph.phase === 'off' ? postOf(sport) : null, cup: ph.phase === 'post' || ph.phase === 'off' ? cupOf(sport) : null, abroad: CAL.SEASONS[sport]?.cup ? [1, 2, 3].map((k) => seasonTable(sport, ph.season, null, leagueClubs(k))) : null }; } // (GC-9 the cup, GC-5 the leagues abroad)
// a team's record this season ([won, lost]) in a kept league
export const seasonRecord = (sport, name) => { const x = seasonTable(sport).find((t) => t.name === name); return x ? (x.d ? [x.w, x.l, x.d] : [x.w, x.l]) : [0, 0]; };
// the day's games: [{ sport, pair, early, j }] (j: its place in the league's day)
export const dayName = (run) => tx('book.day', { w: CAL.weekOf(run.day ?? 0), d: CAL.weekdayOf(run.day ?? 0) + 1 });
export function dayGames(day) { return CAL.TEAM_SPORTS.flatMap((sport) => { const g = gamesToday(sport, day), early = g.length >= 2 ? Math.max(1, Math.floor(g.length / 3)) : 0; return g.map((pair, j) => ({ sport, pair, early: j < early, j })); }); }
const gameSeed = (day, g) => seedOf(g.sport, day, g.j, ...g.pair);
// SIM-A … SIM-J a game played in full: today's (its playing, for the day's TV: today.js) and its highlights taken from
// it (sport/derive.js). field: its sides as the sport lists them ({ club } or { team }); a game of a day before today
// (the fill, the catch-up) leaves its highlights but is not today's
// DERIVE (ui/channels/derive.js, set as the page loads): everything a game leaves taken from its playing (its page, its
// plays and their footage, the run's cut of it), → the game as the run keeps it; without it (the tests, the tools) the
// highlights only (sport/derive.js) and the game kept whole
let DERIVE = null, KEEP = null;
export const setDerive = (fn, keep = null) => { DERIVE = fn; KEEP = keep; };
export function played1(sport, key, m, field, day = null, who = null) {
  if (!m || (!field && !who)) return m; who ??= sport === 'globall' ? { clubs: field.map((x) => x.club) } : { teams: field.map((x) => x.team) }; const rec = { sport, key, match: m, who };
  let kept = rec; try { kept = DERIVE ? DERIVE(rec) || rec : (derive(rec), rec); } catch (e) { console.warn('derive: what a game leaves was not taken', key, e); }
  if (day != null && day === todayDay()) todayPut(kept); // (only a game of the run open: none piles up)
  return m;
}
// a game of a league's day played (nobody's bet on it): its season opened, the game played from its seed, counted for a
// kept league's season, and into SportNet's ledger with what plays it again (TV-23)
function playKept(sport, day, j, pair, seed) {
  const o = { league: leagueGameOn(sport, day) }; opened(sport, day); netAt = day; const L = LEAGUES[sport](), m = L.playOne(seed, pair, o); netAt = null;
  if (m) { noteResult(sport, day, j, pair, m.score, m.winner); netGame(sport, day, j, pair, m, { k: 'L', seed: L.last?.seed, f: L.last?.field, o }); played1(sport, `${sport}:${day}:${j}`, m, L.last?.field, day); }
  return m;
}
// The rest of the floor's day (its games no Book offers): played on the other cores while the floor is played
// (ui/dayrest.js), each put down as it comes back, as playKept puts one down; any still out when the floor is left are
// played then (closeSlate). → [{ key, job, put(match) }]
export function dayRest(run) {
  const day = run.fs?.day ?? run.day ?? 0, c = CAL.calendar(), on = new Set((run.fs?.book?.events || []).filter((e) => e.slate).map((e) => `${e.sport}:${e.slate.day}:${e.slate.j}`)), out = [];
  for (const g of dayGames(day)) { const k = `${g.sport}:${day}:${g.j}`; if (on.has(k) || c.played?.[k] || played(g.sport, day, g.j)) continue; // (the early games too, when the page sent them here: ON_PAGE)
    // (Grid Iron's are played here: its playing keeps its save as it goes, gridLog; a job holds only its seed and sides)
    if (g.sport === 'gridiron') { out.push({ key: `rest:${k}`, here: () => { const c2 = CAL.calendar(); if (c2.played?.[k] || played(g.sport, day, g.j)) return; playKept(g.sport, day, g.j, g.pair, gameSeed(day, g)); (c2.played ||= {})[k] = true; CAL.saveCalendar(c2); } }); continue; }
    const o = { league: leagueGameOn(g.sport, day) }, pr = LEAGUES[g.sport]().prep(gameSeed(day, g), g.pair);
    out.push({ key: `rest:${k}`, job: ['played', g.sport, pr.seed, pr.field, o, k], put: (res) => { const m = res?.m; const c2 = CAL.calendar(); if (!m || c2.played?.[k] || played(g.sport, day, g.j)) return; opened(g.sport, day); netAt = day; LEAGUES[g.sport]().apply(g.pair, m, pr.field); netAt = null;
      noteResult(g.sport, day, g.j, g.pair, m.score, m.winner); netGame(g.sport, day, g.j, g.pair, m, { k: 'L', seed: pr.seed, f: pr.field, o }); if (res.parts && KEEP) { const kept = KEEP(res.parts); if (kept && day === todayDay()) todayPut(kept); } else played1(g.sport, k, m, pr.field, day); /* (derived on the other core: what it left kept here) */ (c2.played ||= {})[k] = true; CAL.saveCalendar(c2); } }); }
  return out;
}
// ---------- SL-11 the season before a new game's first day ----------
// A new game starts part way through the year (calendar.js firstDay): the leagues in season have played the weeks before
// it, and a league in its offseason the season just ended. Those games are played behind the game, a day at a time, a
// league at a time, in order (each day's prices as the records stand at its start), each one on another core where
// there are workers (ui/backfill.js); then put down as any game of the day is (its record, its season, the ledger).
// Grid Iron's are not (its seasons' men: gridyear.js), so its last season is the one written before this browser.
export const FILL_SPORTS = ['kickball', 'globall', 'dribblehoops'];
// the days to fill for a league: [from, to) (none for a game that began on day 1, or once filled)
export function fillRange(sport) {
  const c = CAL.calendar(); if (c.first == null || !store()) return null; const first = c.first, ph = CAL.phaseOf(sport, first - 1);
  const from = Math.max(CAL.seasonStart(sport, ph.season), first - CAL.yearOf(sport) + 1), done = c.filled?.[sport] ?? from;
  return done < first ? { from: done, to: first } : null;
}
// a day's games still to fill, each { key, job (to play it anywhere: sport/work.js), put(match) }; at once, the day's
// prices as the league stands
export function fillDay(sport, d) {
  const L = LEAGUES[sport](), out = [], quick = { league: leagueGameOn(sport, d) }, ledger = netLedger(sport).seasons[CAL.phaseOf(sport, d).season]?.games || {};
  opened(sport, d);
  gamesToday(sport, d).forEach((pair, j) => { if (keeps(sport) ? played(sport, d, j) : ledger[`${d}:${j}`]) return; const pr = L.prep(gameSeed(d, { sport, j, pair }), pair);
    out.push({ key: `fill:${sport}:${d}:${j}`, job: ['league', sport, pr.seed, pr.field, quick], put: (m) => { netAt = d; L.apply(pair, m, pr.field); netAt = null; noteResult(sport, d, j, pair, m.score, m.winner); netGame(sport, d, j, pair, m, { k: 'L', seed: pr.seed, f: pr.field, o: quick }); played1(sport, `${sport}:${d}:${j}`, m, pr.field, d); } }); });
  if (CAL.SEASONS[sport]?.cup && CAL.phaseOf(sport, d).phase === 'season') { const st = seasonState(sport, CAL.phaseOf(sport, d).season);
    for (const k of ABROAD) abroadToday(sport, k, d).forEach((pair, j) => { if (st.abroad?.[k]?.[`${d}:${j}`]) return; const ix = pair.map((nm) => CLUBS.findIndex((c) => c.name === nm));
      out.push({ key: `fill:${sport}:a${k}:${d}:${j}`, job: ['league', sport, seedOf(sport, 'abroad', k, d, j, ...pair), ix.map((club, i) => ({ name: pair[i], club, p: 0.5 })), { league: true }],
        put: (m) => { const s0 = seasonState(sport, CAL.phaseOf(sport, d).season), A = (s0.abroad ||= {})[k] ||= {}; A[`${d}:${j}`] = { p: pair, s: m.score, w: m.winner }; writeJSON(SEASON_STORE(sport), s0); played1(sport, `${sport}:a${k}:${d}:${j}`, m, ix.map((club) => ({ club })), d); } }); }); }
  return out;
}
// a day filled: the next to fill from
export function filled(sport, d) { const c = CAL.calendar(); (c.filled ||= {})[sport] = d + 1; CAL.saveCalendar(c); }
// (everything to fill, played here at once: the tests, and a page with no workers that wants it done)
export function fillAll(play = (job) => runJob(job)) { let n = 0; for (const sp of FILL_SPORTS) { const r = fillRange(sp); if (!r) continue; for (let d = r.from; d < r.to; d++) { for (const g of fillDay(sp, d)) { g.put(play(g.job)); n++; } filled(sp, d); } } return n; }
// ---------- TV-23 SportNet's ledger: every league game played, by season, kept in this browser ----------
// For each team league, a season's games as a kept league's season store has them ({ 'day:j': { p, s, w } }: the
// standings are read off them the same way, sport by sport) and, for each, what plays it again (r: a league game's
// seed and field, or a Book game's match). The seasons before the last two are let go. Every finished game on the
// Book of every other sport (a card of bouts, a race, a card of races) goes in its events, the newest first, as do the
// Prize Packing league's matches; and each team league's players' numbers by season (seasonGame), so the leaders and
// the team stats are this season's.
const NET_KEY = (sport) => `rollingparadise.league.net.${sport}`, NET_EVENTS = 'rollingparadise.league.net.events', NET_STATS = 'rollingparadise.league.net.stats', NET_KEEP = 2, NET_EVENTS_MAX = 120;
let netAt = null; // (the day of the game being played, for its players' numbers' season)
export const netLedger = (sport) => readJSON(NET_KEY(sport), { seasons: {} });
const keepRecent = (o, n) => { for (const k of Object.keys(o).map(Number).sort((a, b) => b - a).slice(n)) delete o[k]; return o; };
function netGame(sport, day, j, pair, m, r) {
  if (!store() || !m) return; const ph = CAL.phaseOf(sport, day); if (!ph.on) return;
  const L = netLedger(sport), S = (L.seasons[ph.season] ||= { games: {} }); S.games[`${day}:${j}`] = { p: pair, s: m.score, w: m.winner, r };
  keepRecent(L.seasons, NET_KEEP); writeJSON(NET_KEY(sport), L);
}
export const netEvents = () => readJSON(NET_EVENTS, []);
function netEvent(e) { if (!store()) return; const all = netEvents(); all.unshift({ ...e, at: Date.now() }); writeJSON(NET_EVENTS, all.slice(0, NET_EVENTS_MAX)); }
// a team league's players' numbers in a season ({ [team]: { [player]: line } }); null where none are kept
export const netStats = (sport, season) => readJSON(NET_STATS, {})[sport]?.[season] || null;
function netSeasonGame(sport, names, sheet) {
  const day = netAt ?? CAL.calendar().day ?? 0, ph = CAL.phaseOf(sport, day); if (!ph.on) return;
  const all = readJSON(NET_STATS, {}), S = (all[sport] ||= {}); S[ph.season] = addSeason(S[ph.season] ? { [sport]: S[ph.season] } : {}, sport, names, sheet)[sport] || {};
  keepRecent(S, NET_KEEP); writeJSON(NET_STATS, all);
}
// a team league as SportNet reads it: its sides, where it is kept, which is at home
export const leagueOf = (sport) => LEAGUES[sport]?.() || null;
// a kept league's own season store (Kickball's: every game of its season, as its table reads them), and Grid Iron's men
// in a season (the off-season played: gridyear.js), for SportNet's pages
export const keptSeason = (sport) => (keeps(sport) ? readJSON(SEASON_STORE(sport), null) : null);
export const gridRosters = (n) => GY.rostersFor(n);
// the early games: played once (kept against the day in the calendar, so a reload or a second run that day does not play them again)
// (on the page, the run's early games go to the other cores with the rest (ui/dayrest.js): ON_PAGE.away)
export const ON_PAGE = { away: false };
export function startDay(run) { todayOpen(run.day ?? 0); for (const sp of CAL.TEAM_SPORTS) catchUp(sp, run.day ?? 0); const c = CAL.calendar(); c.played ??= {}; for (const g of dayGames(run.day ?? 0)) { const k = `${g.sport}:${run.day}:${g.j}`; if (!g.early || (ON_PAGE.away && g.sport !== 'gridiron') || c.played[k] || played(g.sport, run.day ?? 0, g.j)) continue; playKept(g.sport, run.day ?? 0, g.j, g.pair, gameSeed(run.day, g)); c.played[k] = true; } CAL.saveCalendar(c); }
// a floor left: its slate games nobody bet on are played (bet ones are played by their broadcast, finishGame)
// (SIM-B, SIM-E) a Book game nobody bet on resolves by the Book's own playing of it: the one its odds and props were
// read from and its set would have aired, never another; then the rest of the day's games, the ones no Book offered
export function closeSlate(run) {
  const evs = run.fs?.book?.events || [], c = CAL.calendar(); c.played ??= {}; const on = new Set();
  for (const ev of evs) { if (!ev.slate) continue; on.add(`${ev.sport}:${ev.slate.day}:${ev.slate.j}`); if (ev.bet || ev.done) continue; const k = `${ev.sport}:${ev.slate.day}:${ev.slate.j}`; if (c.played[k] || played(ev.sport, ev.slate.day, ev.slate.j)) continue;
    if (TV_GAMES[ev.sport] && ev.field) { ev.match = { ...TV_GAMES[ev.sport](matchSeed(run, ev.key), ev), on: Date.now() }; finishGame(run, ev, true); } else playKept(ev.sport, ev.slate.day, ev.slate.j, ev.slate.pair, gameSeed(ev.slate.day, ev.slate));
    c.played[k] = true; }
  const day = run.fs?.day; if (day == null) { CAL.saveCalendar(c); return; } // (no floor before this one: nothing of a day left behind)
  for (const g of dayGames(day)) { const k = `${g.sport}:${day}:${g.j}`; if (on.has(k) || c.played[k] || played(g.sport, day, g.j)) continue; playKept(g.sport, day, g.j, g.pair, gameSeed(day, g)); c.played[k] = true; }
  CAL.saveCalendar(c);
}
// ---------- FastCar's drivers, and its circuit ----------
// Every driver's career (content/drivers.js) and every race since, kept in this browser across runs: starts, wins,
// podiums, and form (−2 … +2: a podium lifts it, the back half of the field drops it). Qualifying is run from a seed
// when the Book opens, so its grid, and the odds that follow it, are posted before anyone bets (docs/FASTCAR.md, FQ-5).
const DRIVER_KEY = 'rollingparadise.drivers.v1';
const savedDrivers = () => { try { return JSON.parse(store()?.getItem(DRIVER_KEY) || '{}'); } catch { return {}; } };
export function driverStats(name) {
  const base = DRIVERS.find((x) => x.name === name) || {}, g = savedDrivers()[name] || {};
  return { starts: (base.starts || 0) + (g.starts || 0), wins: (base.wins || 0) + (g.wins || 0), podiums: (base.podiums || 0) + (g.podiums || 0), form: g.form ?? base.form ?? 0 };
}
// The circuit: a race at each of its tracks in turn, round and round: each FastCar event the Book posts goes to the
// next track (a new Book in developer mode too). The place in the circuit is kept with the records; with nowhere to
// keep it, it counts on from the seed.
let circuitAt = null;
export const circuitRound = () => savedDrivers()._round || 0;
function trackFor(qseed) {
  const all = savedDrivers(), k = store() ? all._round || 0 : (circuitAt ??= qseed % CIRCUIT.length);
  if (store()) { all._round = k + 1; try { store().setItem(DRIVER_KEY, JSON.stringify(all)); } catch { /* storage unavailable */ } } else circuitAt = k + 1;
  return { track: CIRCUIT[k % CIRCUIT.length], round: k };
}
// A season is a lap of the circuit: one race at each of its tracks. Points by place, as IndyCar gives them.
export const SEASON_POINTS = [50, 40, 35, 32, 30, 28, 26, 24, 22, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5];
export const seasonOf = (round) => Math.floor(round / CIRCUIT.length) + 1;
// A driver's card for the grid (docs/FASTCAR.md FB-31), as it stands before a race at a track in a season: their points
// this season, and at this track their best finish, their best lap, their best race time and how many times they
// have raced there. A
// driver's years before the game (content/drivers.js: their career) count at every track, drawn from their record (a
// winner has won somewhere); the races since are kept with the records. → { pts, best (a place, or null), lap (seconds,
// or null), race (seconds, or null), races }
// (a winning race's time at each track, about, in seconds: what the years before the game are drawn round)
const lapShare = (track) => (TRACKS.find((x) => x.id === track)?.lap ?? REF_LAP) / REF_LAP, RACE_TYPICAL = (track) => D.TUNING.fastcar.laps * D.TUNING.fastcar.lapSecs * 0.78 * lapShare(track); // (about: the field runs a little quicker than two cells a beat)
export function driverCard(name, track, season, all = savedDrivers()) {
  const base = DRIVERS.find((x) => x.name === name) || {}, g = all[name] || {}, here = g.tracks?.[track] || {}, T = D.TUNING.fastcar;
  const h = (k) => { let x = 2166136261; for (const ch of `${name}:${track}:${k}`) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 10000) / 10000; };
  const starts = base.starts || 0, was = Math.floor(starts / CIRCUIT.length + h(0) * 0.99);
  let wasBest = null; if (was > 0) { const u = h(1); wasBest = u < (5 * (base.wins || 0)) / Math.max(1, starts) ? 1 : u < (5 * (base.podiums || 0)) / Math.max(1, starts) ? 2 + Math.floor(h(2) * 2) : 4 + Math.floor(h(3) * 12); }
  const wasRace = was > 0 ? Math.round(RACE_TYPICAL(track) * (1.004 + 0.025 * h(5)) * 10) / 10 : null;
  const wasLap = was > 0 ? Math.round((T.qualiBase + T.qualiSpread * (0.25 + 0.75 * h(4)) - (base.form || 0) * 0.06) * lapShare(track) * 1000) / 1000 : null;
  const best = [wasBest, here.best].filter((x) => x != null), lap = [wasLap, here.lap].filter((x) => x != null), race = [wasRace, here.race].filter((x) => x != null);
  return { pts: g.season?.n === season ? g.season.pts : 0, best: best.length ? Math.min(...best) : null, lap: lap.length ? Math.min(...lap) : null, race: race.length ? Math.min(...race) : null, races: was + (here.n || 0) };
}
// an event's name on the Book: FastCar at the Paradise 100; the rest by their sport's
export const eventName = (ev, sp) => (ev.sport === 'packing' && ev.card ? tx('book.pk.event', { sport: sp.name, n: ev.card.bouts.length }) : ev.sport === 'fastcar' ? tx('tv.fc.event', { track: tx(`tv.fc.track.${ev.track || CIRCUIT[0]}`) }) : ev.sport === 'beast' ? tx('tv.br.event', { sport: sp.name, n: ev.card?.races?.length ?? 4 }) : sp.name);
export const eventLine = (ev, sp) => (ev.sport === 'fastcar' ? tx(`tv.fc.line.${ev.track || CIRCUIT[0]}`) : sp.line);
function fastcarField(run, floor) {
  const qseed = seedOf(run.seed >>> 0, floor, run.nextId, 'fastcar'), { track, round } = trackFor(qseed), drivers = DRIVERS.map((d) => ({ ...d, form: driverStats(d.name).form })), q = FC.qualify(qseed, drivers, track);
  const pr = FC.prices(q.grid.map((i) => drivers[i].form), qseed ^ 0x5f3759df), n = q.grid.length;
  const known = Math.round(q.grid.reduce((t, dr) => t + driverStats(DRIVERS[dr].name).starts, 0) / n), vig = marginOf({ n, known }); // (the field's average career starts: how well the House knows them)
  const field = q.grid.map((dr, k) => { const d = DRIVERS[dr], mk = Object.fromEntries(FC.MARKET_IDS.map((m) => [m, offer(pr[k][m], FC.realChance(pr[k][m], m, n), true, n, { vig, N: 600 })])); return { name: d.name, driver: dr, num: d.num, animal: d.animal, grid: k, time: q.times[dr], p: pr[k].win, win: mk.win.real, mk }; });
  const season = seasonOf(round), cards = Object.fromEntries(DRIVERS.map((d) => [d.name, driverCard(d.name, track, season)])); // (the grid's cards, as they stand when the Book posts the race)
  return { field, qseed, track, round, season, cards, forms: Object.fromEntries(drivers.map((d) => [d.name, d.form])) };
}
// How far FastCar's qualifying has got on the Book's set (it runs from when the set first showed it, never stopped:
// docs/FASTCAR.md FQ-6, FQ-7): { done: how many have their time, n, places: driver → { place, time } for those who do }.
// Before the set has shown it, nobody; with a ticket on, or once it is over, everyone.
const QPLANS = new Map();
export function qualiStanding(ev, now = Date.now()) {
  if (ev.sport !== 'fastcar' || ev.qseed == null) return null;
  const q = fastcarQuali(ev), n = q.runOrder.length, key = `${ev.qseed}:${ev.track}`; let plan = QPLANS.get(key); if (!plan) { plan = qualiPlan(q); QPLANS.set(key, plan); }
  const done = ev.bet || ev.done ? n : ev.showAt == null ? 0 : qualiDone(plan, Math.max(0, (now - ev.showAt) / 1000));
  const ran = q.runOrder.slice(0, done).sort((a, b) => q.times[a] - q.times[b] || a - b), places = new Map(ran.map((dr, k) => [dr, { place: k + 1, time: q.times[dr] }]));
  return { done, n, places, runOrder: q.runOrder };
}
export const fastcarQuali = (ev) => FC.qualify(ev.qseed, DRIVERS.map((d) => ({ ...d, form: ev.forms?.[d.name] ?? driverStats(d.name).form })), ev.track);
// a race counted: a start for everyone, a win for the winner, podiums for the top three, form up or down; at its track
// a race more, the best finish and the best lap (qualifying's) kept; the season's points
function recordRace(field, order, ev = null, all = savedDrivers()) {
  const times = ev?.qseed != null ? fastcarQuali(ev).times : null;
  order.forEach((car, place) => {
    const name = field[car].name, g = all[name] || {}, base = DRIVERS.find((x) => x.name === name) || {};
    g.starts = (g.starts || 0) + 1; if (place === 0) g.wins = (g.wins || 0) + 1; if (place < 3) g.podiums = (g.podiums || 0) + 1;
    if (ev?.track) { const tr = ((g.tracks ||= {})[ev.track] ||= {}), lap = times?.[field[car].driver]; tr.n = (tr.n || 0) + 1; tr.best = Math.min(tr.best ?? 99, place + 1); if (lap != null) tr.lap = Math.min(tr.lap ?? 999, lap); const rt = ev.match?.times?.[car]; if (rt != null) tr.race = Math.min(tr.race ?? Infinity, rt); }
    if (ev?.season != null) { if (g.season?.n !== ev.season) g.season = { n: ev.season, pts: 0 }; g.season.pts += SEASON_POINTS[place] ?? 0; }
    g.form = clamp((g.form ?? base.form ?? 0) + (place < 3 ? 1 : place >= order.length / 2 ? -1 : 0), -2, 2); all[name] = g;
  });
  try { store()?.setItem(DRIVER_KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
  return all;
}

// ---------- Beast Racing's stable and its jockeys ----------
// Every beast's career (content/beasts.js) and every race since, kept in this browser across runs: starts, wins,
// places (seconds), shows (thirds) and form (−2 … +2: in the first three lifts it, the back half drops it); every
// jockey's rides and wins. The day, the field, the rides and the posts are drawn from a seed when the Book opens, so
// the card, and the odds, are posted before anyone bets (docs/BEASTRACE.md, BJ-4, BS-5).
const BEAST_KEY = 'rollingparadise.beasts.v1';
const savedBeasts = () => { try { return JSON.parse(store()?.getItem(BEAST_KEY) || '{}'); } catch { return {}; } };
// A beast's record: its career (from before the House kept count, and since) and its season (only the races the House
// has counted: starts, wins, places, shows, its last six finishes, newest first, each a place out of the field). The same for a jockey: rides and wins, career and season, and the season's
// places and shows.
export function beastStats(name, all = savedBeasts()) {
  const base = BEASTS.find((x) => x.name === name) || {}, g = all.b?.[name] || {};
  const season = { starts: g.starts || 0, wins: g.wins || 0, places: g.places || 0, shows: g.shows || 0, last: g.last || [] };
  return { starts: (base.starts || 0) + season.starts, wins: (base.wins || 0) + season.wins, places: (base.places || 0) + season.places, shows: (base.shows || 0) + season.shows, form: g.form ?? base.form ?? 0, season };
}
export function jockeyStats(name, all = savedBeasts()) {
  const base = JOCKEYS.find((x) => x.name === name) || {}, g = all.j?.[name] || {};
  return { rides: (base.rides || 0) + (g.rides || 0), wins: (base.wins || 0) + (g.wins || 0), season: { rides: g.rides || 0, wins: g.wins || 0, places: g.places || 0, shows: g.shows || 0 } };
}
// A card of heats (docs/BEASTRACE.md, BC-1): the dry land, the wet and the flying heats, then the zoo heat. The board is
// one long list, race by race (each runner's race on its entry, its number its post in that race); a bet is on a
// runner in one race. ev.card: { races: [heat card] }; ev.cards: the races as cards (the same).
function beastField(run, floor) {
  const bseed = seedOf(run.seed >>> 0, floor, run.nextId, 'beast'), M = BR.meet(bseed), all = savedBeasts(), field = [];
  M.races.forEach((c, race) => {
    const st = c.runners.map((x) => beastStats(BEASTS[x.beast].name, all)), runners = BR.runnersOf(c).map((x, k) => ({ ...x, form: st[k].form }));
    // the House's price: how the heat ran when the House ran it (sport/beastrace.js chances()); the price is the chance
    const pr = BR.chances(runners, c, (bseed ^ 0x5f3759df ^ Math.imul(race + 1, 0x27d4eb2d)) >>> 0);
    const nR = c.runners.length, vig = marginOf({ n: nR, known: Math.round(st.reduce((t, x) => t + x.starts, 0) / nR), swing: Math.min(1, st.reduce((t, x) => t + Math.abs(x.form || 0), 0) / nR / 3) });
    c.runners.forEach((x, k) => { const b = BEASTS[x.beast], j = JOCKEYS[x.jockey], mk = Object.fromEntries(BR.MARKET_IDS.map((m) => [m, offer(pr[k][m], pr[k][m], true, nR, { vig, N: D.TUNING.beast?.priceRaces ?? 100, shade: D.TUNING.beast?.shade })]));
      field.push({ name: b.name, beast: x.beast, jockey: x.jockey, kind: b.kind, num: k + 1, race, at: k, group: raceName(c, race), note: tx('run.beast-note', { kind: tx(`tv.br.kind.${b.kind}`), jockey: j.name }), record: [st[k].starts, st[k].wins, st[k].places, st[k].shows], season: st[k].season, jstats: jockeyStats(j.name, all), form: st[k].form, p: pr[k].win, win: pr[k].win, mk }); });
  });
  return { field, bseed, card: M };
}
// a heat as the board and the TV name it: "Race 2 · The Wet Heat · 9F · Sloppy"
export const raceName = (c, race) => tx('tv.br.raceName', { n: race + 1, heat: tx(`tv.br.heat.${c.heat || 'zoo'}`), f: fmtFurlongs(c.furlongs ?? 10), going: tx(`tv.br.going.${BR.GOINGS[c.going | 0]}`) });
export const fmtFurlongs = (f) => `${Math.floor(f)}${f % 1 ? '½' : ''}F`;
// a Beast Racing game's runners in one race: the entries on the board for it (in post order)
export const raceField = (ev, race) => ev.field.filter((x) => x.race === race);
// the runners of a race as its simulation needs them: the card's, with their form as it stood when it was posted
const beastRunners = (ev, race) => { const f = raceField(ev, race); return BR.runnersOf(ev.card.races[race]).map((x, k) => ({ ...x, form: f[k].form })); };
// who is in a race, as its pictures need them (ui/channels/beastrace.js)
export const beastWho = (ev, race = beastFeature(ev)) => { const c = ev.card.races[race]; return { race, of: ev.card.races.length, heat: c.heat, furlongs: c.furlongs, day: { going: c.going, wind: c.wind, furlongs: c.furlongs, heat: c.heat }, title: raceName(c, race),
  runners: raceField(ev, race).map((x, k) => ({ name: x.name, kind: x.kind, num: x.num, silks: SILKS[k % SILKS.length], jockey: JOCKEYS[x.jockey], record: x.record, season: x.season, jstats: x.jstats, form: x.form, style: styleOf(BEASTS[x.beast]),
    odds: x.mk.win.label, price: x.mk.win.p, pays: BR.MARKET_IDS.map((m) => (x.mk[m].off ? '' : x.mk[m].label)) })) }; };
// the races a ticket has bets in, in the card's order (they are run on the TV one after another), and the last of them
export const beastRaces = (ev) => [...new Set((ev.bets || []).map((b) => ev.field[b.pick]?.race).filter((x) => x != null))].sort((a, b) => a - b);
export const beastFeature = (ev) => beastRaces(ev).at(-1) ?? ev.card.races.length - 1;
// a race counted: a start for every beast, a win, place or show for the first three, form up or down; a ride for
// every jockey and a win for the winner's
function recordBeasts(runners, order, all = savedBeasts()) {
  all.b ||= {}; all.j ||= {};
  order.forEach((i, place) => {
    const b = BEASTS[runners[i].beast], j = JOCKEYS[runners[i].jockey], g = all.b[b.name] || {}, h = all.j[j.name] || {};
    g.starts = (g.starts || 0) + 1; if (place === 0) g.wins = (g.wins || 0) + 1; if (place === 1) g.places = (g.places || 0) + 1; if (place === 2) g.shows = (g.shows || 0) + 1;
    g.form = clamp((g.form ?? b.form ?? 0) + (place < 3 ? 1 : place >= order.length / 2 ? -1 : 0), -2, 2); g.last = [[place + 1, order.length], ...(g.last || [])].slice(0, 6); all.b[b.name] = g;
    h.rides = (h.rides || 0) + 1; if (place === 0) h.wins = (h.wins || 0) + 1; if (place === 1) h.places = (h.places || 0) + 1; if (place === 2) h.shows = (h.shows || 0) + 1; all.j[j.name] = h;
  });
  try { store()?.setItem(BEAST_KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
  return all;
}
// The meet (BA-6): whenever a card settles, and on every new floor, the undercard is run too: the beasts not on the
// card (not on a card drawn for the day, on a new floor), in zoo heats of up to twenty, under any jockeys.
export function beastDay(run, M = null, day = 0) {
  const seed = seedOf(run.seed >>> 0, run.floor | 0, day, 'undercard'), main = M || BR.meet(seed), rng = new RNG(seed);
  const inB = new Set(main.races.flatMap((c) => c.runners.map((x) => x.beast))), bs = rng.shuffle(BEASTS.map((_, i) => i).filter((i) => !inB.has(i))), cap = Math.max(2, D.TUNING.beast?.heatMax ?? 20);
  let all = savedBeasts();
  for (let k = 0; k + 1 < bs.length; k += cap) {
    const c0 = main.races.at(-1), js = rng.shuffle(JOCKEYS.map((_, i) => i)), under = { going: c0.going, wind: c0.wind, runners: bs.slice(k, k + cap).map((b, j) => ({ beast: b, jockey: js[j % js.length] })) };
    const r = BR.simulate((seed ^ Math.imul(k + 1, 0x2c1b3c6d)) >>> 0, { runners: BR.runnersOf(under), day: under });
    all = recordBeasts(under.runners, r.finish.official, all);
  }
  return all;
}

// the sports with a game on the Sports Book's TV: id → the match it plays, simulated from its seed when the tickets go
// on. Nothing is drawn first and nothing is steered: the game is played and the tickets win or lose by its result.
// (each game is played once a run, played.js: the Book plays it in full when the floor opens, for its props (BK-18),
// and the same playing is what its ticket watches and its set shows: it is kept, not played out again)
const TV_GAMES = {
  packing: (seed, ev, o = {}) => {
    const one = (sd, f) => ({ ...scriptPacking(sd, f), records: f.map((x) => packerRecord(x.name)), streaks: f.map((x) => packerStats(x.name).s) });
    if (!ev.card) return one(seed, ev.field);
    if (o.main) return one(seed, boutField(ev, 0)); // (the main event alone: its props)
    // (PP-14 every bout on the card wrestled, each from its own seed; the top of the match is the main event's, for its
    // props and the result; the set shows the bouts bet on, one after another)
    const bouts = ev.card.bouts.map((_, k) => one(k ? (seed ^ Math.imul(k + 1, 0x632be5ab)) >>> 0 : seed, boutField(ev, k))), watch = packingBouts(ev);
    return { ...bouts[0], bouts, watch: watch.length ? watch : [0] };
  },
  fastcar: (seed, ev) => ({ kind: 'fastcar', ...FC.script(seed, ev.field.map((x) => DRIVERS[x.driver].aggr), ev.track) }),
  // (kept in the run without its plays: the screen has them from the one playing, played.js)
  globall: (seed, ev) => { const { ev: _plays, ...m } = GL.script(seed, ev.field, true, leagueGameOn('globall', ev.slate?.day)); return { kind: 'globall', ...m, records: ev.field.map((x) => clubRecord(x.name)), forms: ev.field.map((x) => clubStats(x.name).form), seasons: ev.field.map((x) => clubSeason(x.name)) }; },
  kickball: (seed, ev) => { const { ev: _plays, ...m } = KB.script(seed, ev.field, true); return { kind: 'kickball', ...m, records: ev.field.map((x) => teamRecord(x.name)), forms: ev.field.map((x) => teamStats(x.name).form) }; },
  dribblehoops: (seed, ev) => { const { ev: _plays, ...m } = DH.script(seed, ev.field, false, true); return { kind: 'dribblehoops', ...m, records: ev.field.map((x) => hoopRecord(x.name)), forms: ev.field.map((x) => hoopStats(x.name).form) }; },
  gridiron: (seed, ev) => { gridToday(); const { ev: _plays, ...m } = gridLog(GI.script(seed, ev.field, false, true), ev.field, false); return { kind: 'gridiron', ...m, season: GY.seasonOn(), records: ev.field.map((x) => gridRecord(x.name)), streaks: ev.field.map((x) => gridStats(x.name).streak) }; }, // (football speaks of records and streaks, never form)
  // (every race on the card is run, each from its own seed; the TV shows the ones bet on, one after another, and the
  // last of them is the game's own for its highlights. The screen runs the same playing: BR.replay(), played.js)
  beast: (seed, ev) => { const races = ev.card.races.map((c, k) => BR.script((seed ^ Math.imul(k + 1, 0x632be5ab)) >>> 0, beastRunners(ev, k), { going: c.going, wind: c.wind, furlongs: c.furlongs, heat: c.heat }));
    const watch = beastRaces(ev), fk = beastFeature(ev), f = races[fk]; return { kind: 'beast', ...f, winner: ev.field.findIndex((x) => x.race === fk && x.at === f.winner), races, watch: watch.length ? watch : [ev.card.races.length - 1] }; },
};
export const tvGame = (sport) => !!TV_GAMES[sport];
// a field entry's price on a bet (its plain odds where the sport has no others)
export const priceOf = (x, market = 'win') => x.mk?.[market] || { p: x.p, pay: x.pay, label: x.label, off: false, real: x.p };

// ---------- tickets (docs/BOOKIE.md, Stage 2) ----------
// Bets go on as tickets, kept in the wallet's large fold (run.tickets) until you settle them at the Book. A game's picks
// come in tiers (BK-21), one pick a tier:
//   a game between two: 1 a side (to win, or the spread), 2 one of the game's stats, 3 one of the players' (the props
//     open once a side is picked);
//   a race: a winner, a podium (Beast Racing: place) and a top ten (show), a runner once (each race of a card its own).
// One pick is a plain bet; more, on one game or across games (a parlay, as many games as the wallet holds tickets), one
// stake paying only if every pick lands, at their prices multiplied (BW-5: nothing taken off). A pick in
// a tier taken swaps the one there (pickLeg), and what no longer stands goes with it.
// One ticket a game (a game with a ticket on it takes no more), never more than the wallet holds; several games of one
// sport can each have a ticket, on one floor or across floors. Placing a ticket starts its games (each played out from
// its seed there and then, SB-5); a game finishes when its broadcast does (watched or not) or while you are at a table,
// and a ticket is settled only when you check it at the Book (TK-5). Found tickets (the Dodgy Corner, TK-8) sit in the
// same fold and settle the same way, but take no room in it. A game a ticket needs that is gone (none should be) voids
// its legs: the ticket can still be checked, a plain bet's stake handed back, a parlay's if every other leg landed.
export const ticketCap = (run) => Math.max(1, walletOf(run).tickets ?? 3);
export const legsAGame = () => Math.max(1, D.TUNING.book.maxBets ?? 3);
const nextTicketId = (run) => (run.nextTicket = (run.nextTicket || 0) + 1);
// an event by its key: on this floor's wall, or one a ticket still holds from an earlier floor (run.games)
export const eventOf = (run, key) => run.fs?.book?.events.find((e) => e.key === key) || run.games?.[key] || null;
export const ticketsHeld = (run) => (run.tickets || []);
export const ownTickets = (run) => ticketsHeld(run).filter((t) => !t.found);
// a game's tickets: every leg on it, from every ticket in the wallet
export const ticketsOf = (ev) => ev.bets || [];
// the board's bets (BK-21): a game between two, the winner and the spread; a race, win, podium (place) and top ten
// (show). The sports' other bets are still priced (and each its tuner switch), but not on the board.
const BOARD = ['win', 'spread', 'podium', 'top10', 'place', 'show'];
export const boardMarkets = (sport) => marketsOf(sport).filter((m) => BOARD.includes(m) && !((sport === 'gridiron' || sport === 'kickball') && m === 'win')); // (BK-25 Grid Iron, KS-2 Kickball: the line only)
// a pick's tier on its game (BK-21): 1, 2, 3 for a game between two; a race's, the market (in its race)
const RACE_TIER = { win: 1, podium: 2, place: 2, top10: 3, show: 3 };
export function legTier(ev, leg) {
  const m = leg.market || 'win';
  if (m.startsWith('prop:')) return propOf(ev, m)?.tier ?? 2;
  if (ev.field.length === 2) return 1;
  if (ev.sport === 'packing') return `${ev.field[leg.pick]?.bout ?? 0}:1`; // (PP-14: a pick a bout)
  return `${ev.sport === 'beast' ? ev.field[leg.pick]?.race ?? 0 : 0}:${RACE_TIER[m] ?? m}`;
}
const sameGame = (a, b) => a.key === b.key;
// a game whose props go with a side picked (a game between two; Prize Packing's card, by its main event's) and that side's tier
export const twoSided = (ev) => ev.field.length === 2 || (ev.sport === 'packing' && !!ev.card);
export const sideTier = (ev) => (ev.field.length === 2 ? 1 : '0:1');
const raceOf = (ev, leg) => (ev?.sport === 'beast' ? ev.field[leg.pick]?.race ?? 0 : ev?.sport === 'packing' ? ev.field[leg.pick]?.bout ?? 0 : 0);
// Pick a bet onto a slip's legs, the way the board does (BK-21): the same pick again takes it off; a pick in a tier
// already taken swaps it; a runner already on in another tier comes off; a side taken off takes its game's stats with
// it. → the new legs (the slip's own are left as they are)
export function pickLeg(run, legs, leg) {
  const ev = eventOf(run, leg.key); if (!ev) return legs;
  const m = leg.market || 'win', same = (l) => sameGame(l, leg) && l.pick === leg.pick && (l.market || 'win') === m, t = legTier(ev, leg);
  let out;
  if (legs.some(same)) out = legs.filter((l) => !same(l));
  else {
    const race = ev.field.length > 2 && !m.startsWith('prop:') && ev.sport !== 'packing';
    out = legs.filter((l) => !(sameGame(l, leg) && (legTier(ev, l) === t || (race && l.pick === leg.pick && raceOf(ev, l) === raceOf(ev, leg)))));
    out.push({ ...leg, market: m });
  }
  // (a game between two: its stats only with a side picked)
  if (twoSided(ev) && !out.some((l) => sameGame(l, leg) && legTier(ev, l) === sideTier(ev))) out = out.filter((l) => !sameGame(l, leg) || !String(l.market).startsWith('prop:'));
  return out;
}
// the ladder's step at or below a payout (D.ODDS: [profit per 1 staked, as shown], shortest first)
// (the ladder's step nearest a price, neither side's way: BW-5)
function stepBelow(pay) { let o = D.ODDS[0], best = Infinity; for (const x of D.ODDS) { const d = Math.abs(Math.log((x[0] + 1e-9) / (pay + 1e-9))); if (d < best) { best = d; o = x; } } return { pay: o[0], label: o[1] }; }
// a parlay's price from its legs (BK-9, BK-21): every pick's price multiplied, on one game or across games, each after
// nothing taken off (BW-5); the ladder's nearest step. → { pay, label, real }
export function parlayPrice(run, legs) {
  let back = 1, real = 1, n = 0;
  for (const l of legs) { const ev = eventOf(run, l.key); if (!ev) continue; const pr = priceOf(ev.field[l.pick], l.market); back *= 1 + pr.pay; real *= pr.real ?? pr.p; n++; }
  return { ...stepBelow(Math.max(0, back - 1)), real };
}
// what a slip's picks pay: one, its own price; more, the parlay's
export const slipPrice = (run, legs) => (legs.length === 1 ? (() => { const ev = eventOf(run, legs[0].key), pr = priceOf(ev.field[legs[0].pick], legs[0].market); return { pay: pr.pay, label: pr.label, real: pr.real ?? pr.p }; })() : parlayPrice(run, legs));
// Can this slip go on? slip: { parlay (across games), stake, legs: [{ key, pick, market }] } (a leg's own stake is
// taken for the slip's when it has none). → { ok, why (a text key), cost, price }
export function slipCheck(run, slip) {
  const legs = slip.legs || [], min = run.fs?.book?.min ?? 0, no = (why, o = {}) => ({ ok: false, why, ...o }), stake = slip.stake ?? legs[0]?.stake;
  if (!legs.length) return no('book.why.empty');
  const keys = [...new Set(legs.map((l) => l.key))], evs = keys.map((k) => eventOf(run, k));
  if (evs.some((ev) => !ev || ev.bet || ev.done)) return no('book.why.live');
  for (const l of legs) { const ev = eventOf(run, l.key); l.market ||= 'win'; if (!ev.field[l.pick] || !(marketsOf(ev.sport).includes(l.market) || (propOf(ev, l.market) && propsOn(ev.sport))) || priceOf(ev.field[l.pick], l.market).off) return no('book.why.off'); l.sport = ev.sport; }
  if (new Set(legs.map((l) => `${l.key}:${l.pick}:${l.market}`)).size < legs.length) return no('book.why.twice');
  for (const k of keys) { const on = legs.filter((l) => l.key === k), ev = eventOf(run, k), tiers = on.map((l) => String(legTier(ev, l)));
    if (new Set(tiers).size < tiers.length) return no('book.why.tier'); // (one pick a tier)
    const runs = on.filter((l) => !String(l.market).startsWith('prop:')); // (a prop's over and under are not runners)
    if (ev.field.length > 2 && new Set(runs.map((l) => `${raceOf(ev, l)}:${l.pick}`)).size < runs.length) return no('book.why.opposed'); // (a runner once)
    if (twoSided(ev) && on.some((l) => String(l.market).startsWith('prop:')) && !on.some((l) => legTier(ev, l) === sideTier(ev))) return no('book.why.first'); }
  if (ownTickets(run).length >= ticketCap(run)) return no('book.why.wallet', { n: ticketCap(run) });
  if (slip.parlay && keys.length > ticketCap(run)) return no('book.why.parlayGames', { n: ticketCap(run) });
  if (!slip.parlay && keys.length > 1) return no('book.why.oneGame');
  if (slip.parlay && legs.length < 2) return no('book.why.parlay1');
  if (!(stake >= min)) return no('book.why.min');
  if (stake > run.purse) return no('book.why.short');
  return { ok: true, cost: stake, stake, price: slipPrice(run, legs) };
}
// Put a slip on as a ticket: stakes paid, prices kept on it, and its games started (live from now, or from when the
// screen is ready to cut to them: startAt(ev) → a time). → the ticket, or null
export function placeTicket(run, slip, startAt = null) {
  const chk = slipCheck(run, slip); if (!chk.ok) return null;
  const many = slip.legs.length > 1, legs = slip.legs.map((l) => { const ev = eventOf(run, l.key), pr = priceOf(ev.field[l.pick], l.market); return { key: l.key, sport: ev.sport, pick: l.pick, market: l.market, stake: many ? 0 : chk.stake, pay: pr.pay, label: pr.label, real: pr.real ?? pr.p, p: pr.p }; });
  if (!spend(run, chk.cost, tx('run.bet-on', { name: legs.map((l) => eventOf(run, l.key).field[l.pick].name).join(', ') }))) return null;
  const ticket = { id: nextTicketId(run), parlay: many, stake: chk.stake, legs, at: Date.now(), floor: run.floor, ...(many ? { pay: chk.price.pay, label: chk.price.label } : {}) };
  (run.tickets ||= []).push(ticket);
  for (const key of new Set(legs.map((l) => l.key))) {
    const ev = eventOf(run, key);
    ev.bets = legs.filter((l) => l.key === key); ev.bet = ev.bets[0]; ev.ticket = ticket.id; // (the game has a ticket on it: it is closed to more)
    if (TV_GAMES[ev.sport]) ev.match = { ...TV_GAMES[ev.sport](matchSeed(run, ev.key), ev), on: startAt ? startAt(ev) : Date.now() };
  }
  return ticket;
}
// the seed a game is played from: the run's and the game's own (the same game whenever it is played, BK-18)
const matchSeed = (run, key) => ((run.seed >>> 0) ^ Math.imul(key + 1, 0x85ebca6b)) >>> 0;
// One bet on a game, and several on one game (a same-game parlay, staked the first's), as a ticket (the checks and
// developer mode)
export const placeBet = (run, key, pick, stake, market = 'win') => !!placeTicket(run, { stake, legs: [{ key, pick, market }] });
export const placeBets = (run, key, slip) => !!placeTicket(run, { stake: slip[0]?.stake, legs: slip.map((b) => ({ key, pick: b.pick, market: b.market })) });
// a game's prop by its market (prop:<id>), and how many of its stat the game had (counted once off its stats sheet,
// kept on the game)
export const propOf = (ev, m) => ev.props?.find((p) => `prop:${p.id}` === m) || null;
function propCountOf(ev, pr) {
  if (!pr || !ev.match) return null; ev.propCounts ||= {};
  if (!(pr.id in ev.propCounts)) { const sheet = sheetOf(ev.sport, ev.match, { clubs: ev.field.map((x) => x.club), names: ev.field.map((x) => x.name) }); ev.propCounts[pr.id] = LN.propCount(ev.sport, pr, sheet, ev.match); }
  return ev.propCounts[pr.id];
}
// whether a settled game's result lands a bet
// GR-19a a game that ends in a tie: a bet on either side to win is neither won nor lost, its stake back (a push), as a
// leg off a parlay is when its game goes
const pushes = (ev, bet) => !!ev?.done && ev.field?.length === 2 && ev.match && ev.sport === 'gridiron' && ev.match.score?.[0] === ev.match.score?.[1] && (ev.match.winner == null || ev.match.winner < 0) && (bet.market || 'win') === 'win'; // (Globall's league draw is its own market: a win bet on it loses, GC-8)
function betHits(ev, bet) {
  const m = bet.market || 'win';
  if (ev.sport === 'packing' && ev.match?.bouts && !m.startsWith('prop:')) { const { k, i } = boutPick(ev, bet.pick), M = ev.match.bouts[k]; return m === 'spread' ? !!M.score && covers(M, i, ev.field[bet.pick].mk.spread.line) : packHit(M, i, m); } // (PP-14: by its own bout)
  if (m === 'spread') return !!ev.match?.score && covers(ev.match, bet.pick, ev.field[bet.pick].mk.spread.line); // (BK-10)
  if (m.startsWith('prop:')) { const pr = propOf(ev, m), n = propCountOf(ev, pr); return n != null && (bet.pick === 0 ? n > pr.line : n < pr.line); } // (BK-12: 0 over, 1 under)
  if (ev.sport === 'fastcar' && ev.match) return FC.hits(ev.match.order, bet.pick, m);
  if (ev.sport === 'beast' && ev.match) { const x = ev.field[bet.pick]; return BR.hits(ev.match.races[x.race].order, x.at, m); }
  if (ev.sport === 'packing' && ev.match) return packHit(ev.match, bet.pick, m);
  if (ev.sport === 'globall' && ev.match) return GL.globHit(ev.match, bet.pick, m);
  if (ev.sport === 'kickball' && ev.match) return KB.kickHit(ev.match, bet.pick, m);
  if (ev.sport === 'dribblehoops' && ev.match) return DH.hoopHit(ev.match, bet.pick, m);
  if (ev.sport === 'gridiron' && ev.match) return GI.gridHit(ev.match, bet.pick, m);
  return ev.winner === bet.pick;
}
// A game finishes, once: its winner (the TV's, or drawn from the odds for a sport with no game yet), the records and
// the league's day. Nothing is paid: tickets wait to be checked. → whether it finished just now
export function finishGame(run, ev, unbet = false) {
  if (!ev || ev.done || (!ev.bet && !unbet)) return false;
  netAt = ev.slate?.day ?? run.day ?? null; // (its players' numbers count for the season it was played in: TV-23)
  const winner = ev.match ? ev.match.winner : run.rng.weighted(ev.field.map((_, i) => i), (i) => ev.field[i].p); ev.done = true; ev.winner = winner; ev.doneAt = Date.now();
  if (ev.sport === 'packing' && ev.match?.bouts) ev.match.bouts.forEach((M, k) => { if (noteBout(ev.card.stage, ev.card.bouts[k].cls, ev.card.bouts[k].id, boutField(ev, k), M.winner, M)) recordMatch(boutField(ev, k), M.winner); }); // (PP-14: every bout on the card counts, in the tournament too)
  else if (ev.sport === 'packing') recordMatch(ev.field, winner);
  if (ev.sport === 'fastcar' && ev.match) recordRace(ev.field, ev.match.order, ev);
  if (ev.sport === 'beast' && ev.match) { ev.card.races.forEach((c, k) => recordBeasts(c.runners, ev.match.races[k].order)); beastDay(run, ev.card, ev.key); } // (every race on the card counts, and the undercard is run too)
  if (ev.slate) opened(ev.sport, ev.slate.day);
  if (['globall', 'kickball', 'dribblehoops'].includes(ev.sport) && ev.match) seasonGame(ev.sport, ev.field.map((x) => x.name), ev.match, ev.field.map((x) => x.club ?? x.team)); // (ST-7)
  if (ev.sport === 'globall' && ev.match) { recordClubs(ev.field.map((x) => x.name), ev.match.score, winner); if (ev.slate && !played('globall', ev.slate.day, ev.slate.j)) noteResult('globall', ev.slate.day, ev.slate.j, ev.field.map((x) => x.name), ev.match.score, winner); }
  if (ev.sport === 'kickball' && ev.match) { KBL.record(ev.field.map((x) => x.name), ev.match.score, winner); if (ev.slate && !played('kickball', ev.slate.day, ev.slate.j)) noteResult('kickball', ev.slate.day, ev.slate.j, ev.field.map((x) => x.name), ev.match.score, winner); } // (SL-5 a slate game watched or bet on counts for the season)
  if (ev.sport === 'dribblehoops' && ev.match) { DHL.record(ev.field.map((x) => x.name), ev.match.score, winner); }
  if (ev.sport === 'gridiron' && ev.match) { GIL.record(ev.field.map((x) => x.name), ev.match.score, winner); if (ev.match.season != null) GSV.settle(ev.match.season, ev.match.seed, ev.field.map((x) => x.team)); }
  netBook(run, ev); netAt = null;
  // SIM-B, SIM-E: the game's own playing (the one its set showed, or would have) into today's games, its highlights taken
  if (FULL[ev.sport] && ev.match) { const day = ev.slate?.day ?? run.day ?? 0; played1(ev.sport, ev.slate ? `${ev.sport}:${day}:${ev.slate.j}` : `${ev.sport}:b${ev.key}:${day}`, FULL[ev.sport](matchSeed(run, ev.key), ev), ev.field, day); }
  return true;
}
// a team game of the Book's, with its plays: the same playing TV_GAMES keeps without them (played.js holds it, so it is
// not played again)
const FULL = {
  globall: (seed, ev) => GL.script(seed, ev.field, true, leagueGameOn('globall', ev.slate?.day)),
  kickball: (seed, ev) => KB.script(seed, ev.field, true),
  dribblehoops: (seed, ev) => DH.script(seed, ev.field, false, true),
  gridiron: (seed, ev) => GI.script(seed, ev.field, false, true),
};
// TV-23 a Book game into SportNet's ledger: a team game with its season's (and its players' numbers, Grid Iron's too),
// what plays it again (its match, as the Book keeps it); a card or a race into its events, with who finished where
function netBook(run, ev) {
  if (!ev.match) return; const day = ev.slate?.day ?? run.day ?? 0, names = ev.field.map((x) => x.name);
  if (LEAGUES[ev.sport]) {
    if (ev.sport === 'gridiron') { netAt = day; const sh = sheetOf('gridiron', { ...ev.match, ...once(simKey('gridiron', ev.match.seed, ev.match.s, ev.match.teams), () => GI.keptSim(ev.match.seed, ev.match.s, ev.match.teams)) }, { teams: ev.match.teams }); if (sh) netSeasonGame('gridiron', names, sh); }
    netGame(ev.sport, day, ev.slate?.j ?? 1000 + (ev.key | 0), names, ev.match, { k: 'B', m: ev.match, c: ev.field.map((x) => x.club ?? x.team) }); return;
  }
  const base = { sport: ev.sport, day, key: ev.key };
  if (ev.sport === 'packing') { const bouts = ev.match.bouts ? ev.match.bouts.map((M, k) => [M, boutField(ev, k)]) : [[ev.match, ev.field]];
    netEvent({ ...base, bouts: bouts.map(([M, f]) => ({ f: f.map((x) => ({ name: x.name, animal: x.animal, p: x.win ?? x.p })), w: M.winner, seed: M.seed, cls: D.classOf(D.PACKERS.find((y) => y.name === f[0].name) || { lb: 0 }), end: M.end ?? null })) }); return; }
  if (ev.sport === 'fastcar') { netEvent({ ...base, track: ev.track, season: ev.season ?? null, order: (ev.match.order || []).map((i) => ev.field[i]?.name), d: ev.field.map((x) => x.driver), seed: ev.match.simSeed ?? ev.match.seed }); return; }
  if (ev.sport === 'beast' && ev.card) netEvent({ ...base, races: ev.card.races.map((c, k) => ({ title: raceName(c, k), order: (ev.match.races[k]?.order || []).slice(0, 4).map((i) => raceField(ev, k)[i]?.name) })) });
}
// a ticket is ready to check when every game on it has finished
// TK-12 how a leg stands now: 'won' / 'lost' once its game is over; while it is on, a side's bet (the win, the line) by
// the score on the set at the moment (score: [a, b] or null): 'winning', 'losing' or 'level'; otherwise 'live' or
// 'starting'. The score is the broadcast's, as the set shows it, not the result
export function legState(run, leg, now = null) { return legNow(run, leg, now).state; }
// BK-30 a bet as the game stands now: what would happen to it if the game ended on the play the set is showing.
// now: { score: [a, b], players: [[{ name, line }] …] (each side's lines so far) } or just the score. → { state
// ('winning', 'losing', 'level', 'won', 'lost', 'starting', 'live'), by (how far it is in or out: points against the
// line, or the count against a prop's line), count (a prop's count so far) }
export function legNow(run, leg, now = null) {
  const ev = eventOf(run, leg.key); if (!ev) return { state: 'void' };
  if (ev.done) return { state: pushes(ev, leg) ? 'void' : betHits(ev, leg) ? 'won' : 'lost' };
  if (!ev.bet || (ev.match && ev.match.on > Date.now())) return { state: 'starting' };
  const m = leg.market || 'win', score = Array.isArray(now) ? now : now?.score, players = Array.isArray(now) ? null : now?.players;
  const of = (d) => ({ state: d > 0 ? 'winning' : d < 0 ? 'losing' : 'level', by: Math.abs(d) });
  if (score && ev.field.length === 2 && (m === 'win' || m === 'spread')) return { ...of(score[leg.pick] - score[1 - leg.pick] + (m === 'spread' ? ev.field[leg.pick].mk.spread?.line ?? 0 : 0)), score };
  if (m.startsWith('prop:') && players) { const pr = propOf(ev, m); if (pr) { const n = LN.propCount(ev.sport, pr, { players }, null); return { ...of(leg.pick === 0 ? n - pr.line : pr.line - n), count: n, line: pr.line }; } }
  return { state: 'live' };
}
// TK-13 what a leg rests on, for its hover: the House's guess behind a Grid Iron line (BK-25), a prop's line and the
// average it was set from
export function legWhy(run, leg) {
  const ev = eventOf(run, leg.key); if (!ev) return '';
  const m = leg.market || 'win', g = ev.field.line;
  if (m === 'spread' && g) return tx('book.why.line', { a: ev.field[0].name, b: ev.field[1].name, sa: g.score[0], sb: g.score[1], sure: Math.round(g.sure * 100) });
  if (m.startsWith('prop:')) { const pr = propOf(ev, m); if (pr) return tx('book.why.prop', { line: pr.line, mean: Math.round((pr.mean ?? pr.line) * 10) / 10 }); }
  return '';
}
export const ticketReady = (run, t) => t.legs.every((l) => { const ev = eventOf(run, l.key); return !ev || ev.done; }); // (a game gone: void)
// how a ticket went: each leg landed or not, whether it pays and what. → { won, pay, legs: [bool] }
export function ticketResult(run, t) {
  const gone = t.legs.map((l) => { const ev = eventOf(run, l.key); return !ev || pushes(ev, l); }), hit = t.legs.map((l, i) => { const ev = eventOf(run, l.key); return !gone[i] && !!ev.done && betHits(ev, l); });
  if (t.parlay) { const won = hit.every((x, i) => x || gone[i]), all = !gone.some(Boolean); return { won, pay: won ? (all ? Math.round(t.stake * (1 + t.pay)) : t.stake) : 0, legs: hit }; }
  const pay = t.legs.reduce((n, l, i) => n + (gone[i] ? l.stake : hit[i] ? Math.round(l.stake * (1 + l.pay)) : 0), 0);
  return { won: pay > 0, pay, legs: hit };
}
// Check a ticket at the Book (TK-5): a winner pays into your purse, a loser is thrown out; either way it leaves the
// wallet, once. → { ticket, won, pay, legs } or null (not yours to check, or not ready)
export function checkTicket(run, id) {
  const t = ticketsHeld(run).find((x) => x.id === id); if (!t || !ticketReady(run, t)) return null;
  const r = ticketResult(run, t);
  run.tickets = run.tickets.filter((x) => x !== t);
  if (r.won) { run.purse += r.pay; ledger(run, tx('run.bet-won', { name: ticketName(run, t) }), r.pay); }
  pruneGames(run);
  return { ticket: t, ...r };
}
// a ticket's name: its game, or its games
export const ticketName = (run, t) => [...new Set(t.legs.map((l) => { const ev = eventOf(run, l.key), sp = D.SPORTS.find((s) => s.id === l.sport) || { name: l.sport }; return ev ? eventName(ev, sp) : sp.name; }))].join(' · ');
// a game an old floor's ticket still needs is kept; once no ticket needs it, it goes
function pruneGames(run) { if (!run.games) return; const need = new Set(ticketsHeld(run).flatMap((t) => t.legs.map((l) => l.key))); for (const k of Object.keys(run.games)) if (!need.has(Number(k))) delete run.games[k]; }
// a ticket's name: the runner, and the bet when it is more than the plain win ("Hogan, to win by two or more")
export const betName = (ev, bet) => { const mine = ev.field[bet.pick], m = bet.market || 'win'; if (m.startsWith('prop:')) return propName(ev, propOf(ev, m), bet.pick); return m === 'win' ? mine.name : m === 'spread' ? tx('run.bet-spread', { name: mine.name, line: fmtLine(mine.mk.spread.line) }) : tx('run.bet-market', { name: mine.name, market: marketName(ev.sport, m) }); };
export const marketName = (sport, m) => tx(`run.market.${m}`, { n: marketN(sport, m) });
// whether a sport takes its props (each sport's tuner: Take bets: the props)
export const propsOn = (sport) => D.TUNING[sport]?.betProps !== false;
// what a prop counts, in words (the game's, a side's, or a player's), and a bet on it: Stout (Hawks) strikeouts kicking: 2 or more
export const propWhat = (ev, pr) => tx(`run.prop.${pr.tier === 3 && pr.player !== ev.field[pr.side]?.name ? 'player' : pr.side == null ? 'game' : 'side'}`, { stat: tx(`run.prop.stat.${ev.sport}.${pr.stat}`), side: pr.side == null ? '' : ev.field[pr.side]?.name ?? '', player: pr.player ?? '' });
export const propName = (ev, pr, pick) => (pr ? tx(pick === 0 ? 'run.prop.over' : 'run.prop.under', { line: pr.line, n: pr.n ?? Math.ceil(pr.line), what: propWhat(ev, pr) }) : '');
// What a bet's hover shows, to decide on it (docs/BOOK.md, BK-15). A line on a game between two: the league's table
// (every side's record, best first), the side picked and the side it plays marked, and both sides' home or road record
// and form. A side's or the game's prop: each side's count per game (its history and this season, BK-14) and the
// league's average side. A player's prop: their line per game at what their position is judged by, against the
// league's average at that position, and how many games this season it rests on. → null (a race: its own hover)
const LEAGUE_STATS = { globall: [HOME_CLUBS, (n) => clubStats(n)], kickball: [TEAMS, (n) => teamStats(n)], dribblehoops: [HOOPS, (n) => hoopStats(n)], gridiron: [GRID, (n) => gridStats(n)] };
export function standings(sport, names = null) {
  if (sport === 'packing') { const list = names ? [...new Set(names.flatMap((n) => { const p = D.PACKERS.find((x) => x.name === n); return p ? [p, ...D.rivalsOf(p)] : []; }))] : D.PACKERS;
    return list.map((p) => { const st = packerStats(p.name); return { name: p.name, w: st.w, l: st.l, form: st.s }; }).sort((a, b) => b.w - b.l - (a.w - a.l) || b.w - a.w); }
  if (keeps(sport)) return seasonTable(sport).map((x) => ({ name: x.name, w: x.w, l: x.l, form: Math.sign(x.streak) * Math.min(2, Math.abs(x.streak)), hw: x.hw, hl: x.hl, aw: x.aw, al: x.al })); // (SL-5 a kept league's table is this season's)
  const L = LEAGUE_STATS[sport]; if (!L) return [];
  return L[0].map((x) => { const st = L[1](x.name); return { name: x.name, w: st.w, l: st.l, d: st.d || 0, form: st.form ?? 0, hw: st.hw, hl: st.hl, aw: st.aw, al: st.al }; }).sort((a, b) => winPct(b) - winPct(a) || b.w - a.w);
}
export function betHistory(ev, pick, m) {
  if (!ev || ev.field.length !== 2) return null;
  const sport = ev.sport, S = season(), ids = ev.field.map((x) => x.club ?? x.team ?? 0), pr = String(m || '').startsWith('prop:') ? propOf(ev, m) : null, stat = (k) => tx(`run.prop.stat.${sport}.${k}`);
  if (pr?.tier === 3) {
    const team = sport === 'packing' ? 0 : ids[pr.side], L = F.playerLine(sport, team, pr.player, S), pos = F.posOf(sport, team, pr.player), avg = F.leagueAvg(sport, pos);
    const keys = [pr.stat, ...(F.SHOWN[sport]?.[pos] || []).filter((k) => k !== pr.stat)].slice(0, 4);
    const T = F.playerSeason(sport, team, pr.player, S); // (BK-14a the season as fans read it: totals, the games, a few per game)
    return { kind: 'player', name: pr.player, side: ev.field[pr.side].name, pos: tx(`run.pos.${sport}.${pos}`), gp: T.gp, last: T.last, rows: keys.map((k) => ({ stat: stat(k), key: k, tot: T.tot[k] ?? 0, show: F.statStr(sport, k, T.tot[k] ?? 0), per: T.gp ? (T.tot[k] ?? 0) / T.gp : 0, avg: avg[k] ?? 0, on: k === pr.stat })) };
  }
  if (pr) {
    const per = (i) => (sport === 'packing' ? F.playerLine('packing', 0, ev.field[i].name, S) : F.teamLine(sport, ids[i], S))[pr.stat] ?? 0;
    const all = sport === 'packing' ? F.leagueAvg('packing', 'P')[pr.stat] ?? 0 : (() => { const L = LEAGUE_STATS[sport][0]; return L.reduce((n, _, i) => n + (F.teamLine(sport, i, S)[pr.stat] ?? 0), 0) / L.length; })();
    const tots = [0, 1].map((i) => (sport === 'packing' ? F.playerSeason('packing', 0, ev.field[i].name, S) : F.teamSeason(sport, ids[i], S)));
    return { kind: 'team', stat: stat(pr.stat), key: pr.stat, side: pr.side, rows: [0, 1].map((i) => ({ name: ev.field[i].name, per: per(i), tot: tots[i].tot[pr.stat] ?? 0, show: F.statStr(sport, pr.stat, tots[i].tot[pr.stat] ?? 0), gp: tots[i].gp, last: tots[i].last, on: pr.side == null || pr.side === i })), avg: all, game: pr.side == null ? per(0) + per(1) : null };
  }
  const names = ev.field.map((x) => x.name), table = standings(sport, names);
  return { kind: 'table', pick: names[pick], other: names[1 - pick], rows: table, home: ev.field.findIndex((x) => x.home) };
}

// Games are played while you are at a table: every game with a ticket on it finishes. Nothing is paid; the news says
// each is final, and your tickets wait in the wallet. → the news lines
export function resolveBets(run) {
  const out = []; out.tickets = [];
  for (const ev of run.fs?.book.events || []) if (finishGame(run, ev)) { const sp0 = D.SPORTS.find((s) => s.id === ev.sport); out.push(tx('run.game-final', { name: eventName(ev, sp0), winner: ev.field[ev.winner].name })); }
  return out;
}
// a game watched to its end on the TV finishes there and then → true if it did just now (its ticket waits to be checked)
export function settleWatched(run, key) { const ev = eventOf(run, key); return ev?.match ? finishGame(run, ev) : false; }
// A game watched to its end and every ticket on it that is now ready checked at once (the checks, developer mode).
// → { won, pay, legs, tickets: each checked ticket's result } or null (no ticket on it was ready)
export function finishAndCheck(run, key) {
  settleWatched(run, key);
  const got = ticketsHeld(run).filter((t) => t.legs.some((l) => l.key === key) && ticketReady(run, t)).map((t) => checkTicket(run, t.id)).filter(Boolean);
  if (!got.length) return null;
  return { won: got.some((g) => g.won), pay: got.reduce((n, g) => n + g.pay, 0), legs: got.flatMap((g) => g.legs), tickets: got };
}
// ---------- tickets in the Dodgy Corner (TK-8 … TK-10) ----------
// A ticket given up (thrown away from the fold) or lost (left in the wallet when the run ends) goes on the world's lost
// pile, with the games it needs, and can turn up in a Dodgy Corner, in this run or a later one (like a lost pass)
const LOST_TICKETS = 12;
function lostTicketPile(run, meta, tk) {
  if (!meta) return; const games = Object.fromEntries(tk.legs.map((l) => [l.key, eventOf(run, l.key)]).filter(([, ev]) => ev?.match));
  if (!Object.keys(games).length) return;
  for (const ev of Object.values(games)) finishGame(run, ev); // (played out by the time anyone finds it)
  meta.lostTickets = [...(meta.lostTickets || []), { ticket: { ...tk, found: true }, games: JSON.parse(JSON.stringify(games)) }].slice(-LOST_TICKETS);
}
// give a ticket up: out of the fold and onto the lost pile
export function loseTicket(run, id, meta) {
  const tk = ticketsHeld(run).find((x) => x.id === id); if (!tk) return false;
  run.tickets = run.tickets.filter((x) => x !== tk); lostTicketPile(run, meta, tk); pruneGames(run); if (meta) saveMeta(meta); return true;
}
// a stranger's ticket: on one of today's games (one of this floor's sports, played out from its seed now, a game of
// the league's), mostly a loser: a winner turns up D.SHADY.ticketWin of the time, its stake a floor's minimum or two
function strangerTicket(run) {
  const rng = run.rng, sports = bookSports(run.floor).filter((sp) => TV_GAMES[sp.id] && sp.id !== 'fastcar'); if (!sports.length) return null; // (a race takes too long to run here)
  const ev = genBook(run, run.floor, [rng.pick(sports)]).events[0], bets = [];
  for (const [i, x] of ev.field.entries()) for (const m of boardMarkets(ev.sport)) if (!priceOf(x, m).off) bets.push({ pick: i, market: m });
  if (!bets.length) return null;
  ev.match = { ...TV_GAMES[ev.sport](((run.seed >>> 0) ^ Math.imul(ev.key + 7, 0x85ebca6b)) >>> 0, ev), on: Date.now() - 864e5 };
  ev.bets = [bets[0]]; ev.bet = bets[0]; finishGame(run, ev); // (a game of the day, played out: the league's records count it)
  const want = rng.chance(D.SHADY.ticketWin ?? 1 / 6), fit = bets.filter((b) => betHits(ev, b) === want), b = rng.pick(fit.length ? fit : bets);
  const stake = (run.fs.book?.min || 10) * (1 + rng.int(2)), leg = { key: ev.key, sport: ev.sport, pick: b.pick, market: b.market, stake, ...(({ pay, label, real, p }) => ({ pay, label, real: real ?? p, p }))(priceOf(ev.field[b.pick], b.market)) };
  ev.bets = [leg]; ev.bet = leg; (run.games ||= {})[ev.key] = ev;
  return { id: nextTicketId(run), parlay: false, stake, legs: [leg], at: Date.now(), floor: run.floor, found: true };
}
// a ticket found in the corner: one lost (D.SHADY.mine the chance, when any are), else a stranger's. Into the fold.
export function findTicket(run, meta) {
  const lost = meta?.lostTickets || []; let tk = null;
  if (lost.length && run.rng.chance(D.SHADY.mine ?? 0.5)) {
    const got = run.rng.pick(lost); meta.lostTickets = lost.filter((x) => x !== got); if (meta) saveMeta(meta);
    for (const [k, ev] of Object.entries(got.games)) if (!eventOf(run, Number(k))) (run.games ||= {})[k] = ev;
    tk = { ...got.ticket, id: nextTicketId(run), found: true };
  } else tk = strangerTicket(run);
  if (!tk) return null;
  (run.tickets ||= []).push(tk); return tk;
}
// Leaving a floor: the games your tickets ride on are played out on the way (finished), and kept with the run so the
// tickets can be checked at the next Book
function keepGames(run) {
  for (const ev of run.fs?.book?.events || []) if (ev.bet && ticketsHeld(run).some((t) => t.legs.some((l) => l.key === ev.key))) { finishGame(run, ev); (run.games ||= {})[ev.key] = ev; }
}
// ---------- developer mode (ui/dev.js) ----------
// Nothing here is reachable in play. Free: every shop price is 0 while it is on (run.dev.free). The rest put a shop,
// the Book or the Dodgy Corner back as if you had just walked in; what you already own stays yours.
export const devFree = (run) => !!run?.dev?.free;
export function setDevFree(run, on) { run.dev = { ...(run.dev || {}), free: !!on }; return devFree(run); }
// the shops (and the Book) developer mode can restock, and what restocking does to each
const RESTOCK = {
  trader: (run, fs) => { fs.shop = genShelf(run); fs.secret = null; fs.restocks = 0; fs.pack = null; untake(fs, 'pack:'); fs.packRolls = sealPacks(run); fs.trades = genTrades(run); fs.offered = 0; },
  dice: (run, fs) => { fs.dice = genDiceShop(run); },
  exchange: (run, fs) => { untake(fs, 'chip:'); },
  lounge: (run, fs) => { fs.lounge = genLounge(run, run.floor); untake(fs, 'drink:'); },
  // the Book: new games and new odds. Open tickets are handed back (the stake refunded), and Prize Packing is always on
  // the board so a match can be watched again
  book: (run, fs) => {
    const here = new Set(fs.book.events.filter((ev) => ev.bet && !ev.done).map((ev) => ev.key));
    for (const t of ticketsHeld(run)) if (!t.found && t.legs.some((l) => here.has(l.key))) run.purse += t.stake; // (every open ticket on the old wall handed back)
    run.tickets = ticketsHeld(run).filter((t) => t.found || !t.legs.some((l) => here.has(l.key)));
    for (const ev of fs.book.events) if (ev.done && ticketsHeld(run).some((t) => t.legs.some((l) => l.key === ev.key))) (run.games ||= {})[ev.key] = ev; // (a game over, its ticket not yet checked, stays to be checked)
    fs.book = genBook(run, run.floor);
    if (TV_GAMES.packing && !fs.book.events.some((e) => e.sport === 'packing')) fs.book.events[0] = bookEvent(run, 'packing');
  },
};
const untake = (fs, pre) => { for (const k of Object.keys(fs.taken || {})) if (k.startsWith(pre)) delete fs.taken[k]; };
// SL-5 developer mode: the run moved to another day of the calendar, its early games played, the Book dealt that day's slate
export function devSetDay(run, day) { const d = Math.max(0, Math.round(day)), c = CAL.calendar(); c.day = d; CAL.saveCalendar(c); run.day = d; startDay(run); if (run.fs?.book) RESTOCK.book(run, run.fs); return d; }
export const devRestockable = (shop) => !!RESTOCK[shop];
export function devRestock(run, shop) { if (!run.fs || !RESTOCK[shop]) return false; RESTOCK[shop](run, run.fs); return true; }
// every live game on the Book's TVs jumps to its end (the screens then settle them as if watched)
export function devEndGames(run) {
  let n = 0; for (const ev of [...(run.fs?.book.events || []), ...Object.values(run.games || {})]) if (ev.match && !ev.done) { ev.match.on = Date.now() - 24 * 3600e3; n++; }
  return n;
}
// the Dodgy Corner, searched again: what it gave is taken back (a card, a Bone die, a Coat Check pass) and the corner
// is unsearched
export function devUnsearch(run) {
  const fs = run.fs, f = fs?.found; if (!fs) return false;
  if (f?.kind === 'card') { if (run.pendingCard === f.id) run.pendingCard = null; else dropCard(run, f.id); }
  if (f?.kind === 'coupon') dropCoupon(run, f.id);
  if (f?.kind === 'bone') run.dice = run.dice.filter((d) => d.id !== f.id);
  if (f?.kind === 'claim' && f.no != null) run.claims = (run.claims || []).filter((c) => c.no !== f.no);
  fs.searched = false; fs.found = null; fs.foundDie = null; fs.foundClaim = null; return true;
}
export function searchFloor(run, meta) {
  if (run.fs.searched) return null; run.fs.searched = true;
  // the Dodgy Corner: each card's chance weight against finding nothing (content/cards.js)
  // (or a Bone die someone left behind, already rolled: its trait is set where it came up, D.SHADY.bone its weight)
  // (a coupon is only found with room for it in the ticket fold)
  const pool = D.FIND_CARDS.filter((id) => (D.CARDS[id]?.kind === 'coupon' ? couponRoom(run) : !hasCard(run, id))), none = D.SHADY.nothing || 0;
  // (or a Coat Check pass: one you lost, or a High Roller's; D.SHADY.claim its weight)
  // (or a betting ticket: a stranger's, or one you lost; D.SHADY.ticket its weight, TK-8)
  const id = run.rng.weighted([...pool, '__none', '__bone', '__claim', '__ticket'], (x) => (x === '__none' ? none : x === '__bone' ? D.SHADY.bone || 0 : x === '__claim' ? D.SHADY.claim || 0 : x === '__ticket' ? (run.fs.book?.events.some((e) => TV_GAMES[e.sport]) ? D.SHADY.ticket || 0 : 0) : D.CARDS[x].corner || 0));
  // (what was found is kept in fs.found, so developer mode can put it back and search again)
  run.fs.found = { kind: 'none' };
  if (!id || id === '__none') return 'none';
  if (id === '__ticket') { const tk = findTicket(run, meta); if (!tk) return 'none'; run.fs.found = { kind: 'ticket', id: tk.id }; return 'ticket'; }
  if (id === '__claim') { const got = findClaim(run, meta); if (!got) return 'none'; run.fs.foundClaim = got; run.fs.found = { kind: 'claim', no: got.claim?.no }; return 'claim'; }
  if (id === '__bone') { const types = D.COMPLEXITY.filter((t) => (D.DICE_SHOP.from[t] || 1) <= run.floor), b = setBone(run, { type: run.rng.pick(types), mat: 'bone', bone: run.rng.pick(Object.keys(D.BONE)), up: [] }).die;
    const die = { ...b, id: run.nextId++ }; run.dice.push(die); run.fs.foundDie = die.id; run.fs.found = { kind: 'bone', id: die.id }; return 'bone'; }
  if (D.CARDS[id]?.kind === 'coupon') { addCoupon(run, id); run.fs.found = { kind: 'coupon', id }; return id; }
  addCard(run, id); run.fs.found = { kind: 'card', id }; return id;
}

// ---------- wagers, tilts, position ----------
// tilts are on (1) or off (0)
// The test table (Build mode): a throwaway run and bout, never saved. o: { cls, floor, tricks: [ids], dice: { d6: 7 },
// purse, roster (an opponent id, or null for a generated one), rules: true for match rules, false for a sandbox }
export function testTable(o) {
  const floor = clamp(o.floor || 1, 1, 4), run = newRun(o.cls || 'hustler', 'standard', o.seed || 7);
  run.phase = 'floor'; enterFloor(run, floor); run.purse = Math.max(10, o.purse || 500);
  if (o.tricks?.length) run.tricks = o.tricks.filter((id) => D.TRICKS[id]).map((id) => mkTrick(run, id));
  if (o.dice && Object.keys(o.dice).length) run.dice = Object.entries(o.dice).flatMap(([type, n]) => (D.DICE[type] ? Array.from({ length: n }, () => mkDie(run, type)) : []));
  const worth = D.FLOORS[floor].worth[0];
  run.fs.tables[0].opp = genOpponent(run, floor, worth, o.roster && D.ROSTER[o.roster] ? { name: D.ROSTER[o.roster].name, roster: o.roster, ...(D.ROSTER[o.roster].cls ? { cls: D.ROSTER[o.roster].cls } : {}), ...(D.ROSTER[o.roster].boss ? { boss: true } : {}) } : {});
  const { bout, ctx } = startTable(run, newPrep(run, 'table', 0));
  if (!o.rules) { bout.rules.sandbox = true; bout.rules.maxTurns = 999; }
  return { bout, ctx: { ...ctx, kind: 'test', test: true, sandbox: !o.rules }, run };
}
// setting up a bout: the table's wager is set aside (run.hold), so the planner fills your Stake from the rest
export const newPrep = (run, kind, idx) => { if (run.fs && (kind === 'table' || kind === 'boss')) run.hold = wagerOf(run, kind, idx); else delete run.hold;
  return { kind, idx, tilts: Object.fromEntries(Object.keys(D.TILTS).map((k) => [k, 0])), dd: false }; };
export const tiltOpen = (run, key) => (run.floor || 1) >= D.TILTS[key].floor;
export function setTilt(run, prep, key, on) { if (on && !tiltOpen(run, key)) return false; prep.tilts[key] = on ? 1 : 0; return true; }
// the tilts' net share: + for Challenges, − for Cheats
export const tiltNet = (prep) => sum(Object.entries(prep.tilts), ([k, n]) => (n ? (D.TILTS[k].kind === 'challenge' ? 1 : -1) * D.TILTS[k].mult : 0));
// what a won table pays for its tilts (a House bounty for Challenges, a House cut for Cheats) and for staked shop chips
export const tiltPay = (ctx) => Math.round(D.TUNING.wager.tiltWorthShare * (ctx.tiltNet || 0) * (ctx.opp?.worth || 0));
export const chipStake = (resist) => sum(Object.entries(resist || {}), ([id, n]) => (D.SHOP_CHIPS[id] && D.soldInShop(id) ? n * D.shopPrice(id) : 0));
export const chipStakePay = (ctx) => (D.SHOP_CHIP_STAKE ? Math.round(chipStake(ctx.resist) * (ctx.mult - 1)) : 0);
export function multiplier(run, prep) {
  // all-in at the High Roller: they match what you put up (1 + bossMatch), before the tilts
  const W = D.TUNING.wager, base = allIn(prep.kind) ? 1 + (W.bossMatch ?? 1) : prep.kind === 'boss' ? W.boss : W.base; let m = base;
  for (const [k, n] of Object.entries(prep.tilts)) if (n) m += (D.TILTS[k].kind === 'challenge' ? 1 : -1) * D.TILTS[k].mult;
  m = clamp(m, 1, Math.max(3, base));
  if (prep.dd) m = Math.min(W.doubleDownMax, m * 2);
  return Math.round(m * 100) / 100;
}
// default chip mix: fill the Stake with the best chips the purse affords, keeping some 1¢ chips to bid with
// `reserve`: spaces kept for shop chips
export function autoCounts(run, dims, purse = run.purse, reserve = 0) {
  const cap = Math.max(0, barCapacity(dims) - reserve), all = denomsFor(chipFloor(run));
  const counts = noCounts(); let slots = cap, money = purse;
  const ones = Math.min(slots, money, Math.max(6, Math.round(cap * 0.15)));
  // chips up to 10¢ as before; bigger ones only as far as the purse needs them to fit in the Stake (more, smaller stacks)
  const fits = (d) => ones + Math.ceil(Math.max(0, money - ones) / d) <= cap, small = Math.max(...all.filter((v) => v <= 10));
  const top = fits(small) ? small : all.find((v) => v > small && fits(v)) || Math.max(...all), denoms = all.filter((v) => v <= top).sort((a, b) => b - a); counts[1] = ones; slots -= ones; money -= ones;
  for (const v of denoms) { if (v === 1) continue; const n = Math.min(slots, Math.floor(money / v)); counts[v] += n; slots -= n; money -= n * v; }
  const more = Math.min(slots, money); counts[1] += more;
  return counts;
}
// the saved chip mix, or a fresh one if it no longer fits the purse or the position
export function validCounts(run, dims) {
  if (validLayout(run, dims)) return layoutCounts(run.plan.layout);
  const c = run.plan.counts, shop = sum(Object.entries(run.plan.resist || {}), ([k, n]) => Math.min(n, owned(run, k)) * (D.SHOP_CHIPS[k]?.place === 'space' ? dims.stackMax : D.SHOP_CHIPS[k]?.place === 'big' ? 3 * dims.stackMax + 1 : D.SHOP_CHIPS[k]?.place === 'sky' ? 0 : 1)) // a Tree needs a whole space, a Big chip four
    + run.cards.filter((id) => D.CARDS[id]?.resist).length; // and room for Resist chips (a card that lays one)
  if (c && planWorth(c) <= stakeBudget(run) && sum(Object.values(c)) + shop <= barCapacity(dims) && planWorth(c) > 0) return c;
  return autoCounts(run, dims, stakeBudget(run), shop);
}
// The shape of a Roller's or an opponent's position before the table changes it: its class, its jacket, and (for a
// High Roller) the extra chip a stack takes. The Build-mode Stake editors draw from this, so they always show the
// right number of rows and stack height for whatever the class and gear add up to.
// a position's shape from Balance, Versatility and Depth: the base shape with each added (never less than 1)
function dimsOf(bvd, cols) { const B0 = D.BASE_DIMS; return { cols: cols || B0.cols, stackMax: Math.max(1, B0.stackMax + bvd.balance), meterRows: Math.max(1, B0.meterRows + bvd.versatility), barRows: Math.max(1, B0.barRows + bvd.depth) }; }
export function posDims({ cls, jacket, boss } = {}) {
  const K = D.CLASSES[cls] || D.CLASSES.hustler, bvd = { ...K.bvd };
  for (const [k, v] of Object.entries(D.JACKETS[jacket]?.mods || {})) if (k in bvd) bvd[k] += v;
  if (boss) bvd.balance++;
  return dimsOf(bvd);
}
const itemWorth = (it) => (typeof it === 'number' ? it : 0); // effect chips are owned, not paid for from the purse
export const layoutWorth = (layout) => sum(layout || [], (sp) => sum(sp.chips || [], itemWorth));
// A laid-out position fitted to a position and a purse: spaces outside it and chips over a stack's height are left
// out; and if the purse cannot cover all of it, it is built again from the bottom up (every stack's first chip, front
// to back, then every second chip...) for as long as the next chip can be afforded.
export function fitLayout(layout, dims, purse = Infinity) {
  const inside = (layout || []).filter((sp) => sp.r >= 0 && sp.r < dims.barRows && sp.c >= 0 && sp.c < dims.cols).map((sp) => ({ r: sp.r, c: sp.c, chips: (sp.chips || []).slice(0, dims.stackMax) }));
  if (layoutWorth(inside) <= purse) return inside.filter((sp) => sp.chips.length);
  const order = inside.slice().sort((a, b) => a.r - b.r || a.c - b.c), out = order.map((sp) => ({ r: sp.r, c: sp.c, chips: [] }));
  let spent = 0;
  fill: for (let lvl = 0; lvl < dims.stackMax; lvl++) for (let i = 0; i < order.length; i++) { const it = order[i].chips[lvl]; if (it === undefined) continue;
    if (spent + itemWorth(it) > purse) break fill; spent += itemWorth(it); out[i].chips.push(it); }
  return out.filter((sp) => sp.chips.length);
}
// A painted position (click and hold in the planner): [{ r, c, chips: [values] }], r counted from the Stake's front.
// Its counts are what is painted; it holds only if the purse covers it and every stack fits.
export const layoutCounts = (layout) => { const c = noCounts(); for (const sp of layout || []) for (const v of sp.chips) if (typeof v === 'number') c[v] = (c[v] || 0) + 1; return c; };
// The position laid out for this bout: the one you set (your Roller's to begin with), fitted to the position and
// the purse you have now (filled from the bottom up when the purse falls short). null when nothing of it is left.
export function validLayout(run, dims) {
  const L = run.plan.layout; if (!L?.length) return null;
  const left = {}; // effect chips: as many as you own
  const F = fitLayout(L.map((sp) => ({ ...sp, chips: sp.chips.filter((v) => typeof v === 'number' || (D.SHOP_CHIPS[v] && (left[v] = (left[v] ?? owned(run, v)) - 1) >= 0)) })), dims, stakeBudget(run));
  return F.some((sp) => sp.chips.length) ? F : null;
}
export const planWorth = (counts) => sum(Object.entries(counts), ([v, n]) => v * n);
export const planCount = (counts, resist) => sum(Object.values(counts)) + sum(Object.values(resist || {}));
function planGroups(run, counts, resist) {
  const order = D.CLASSES[run.cls].deploy === 'end' ? D.DENOM_VALUES : D.DENOM_VALUES.slice().reverse();
  const groups = Object.entries(resist || {}).filter(([, n]) => n > 0).map(([el, n]) => ({ value: 1, count: n, resist: el }));
  for (const v of order) if (counts[v] > 0) groups.push({ value: v, count: counts[v] });
  return groups;
}

// ---------- bouts ----------
function playerSpec(run, counts, extra = {}, dimsOverride) {
  const st = rollerStats(run, extra), K = D.CLASSES[run.cls];
  return { name: 'You', title: K.name, cls: run.cls, roller: run.roller || D.rollerOf(run.cls), trait: traitsOf(run), crown: crownWorn(run), sign: D.ROLLERS[run.roller]?.sign || null, tip: st.tip, c: st.c, keep: st.keep, reward: D.JACKETS[run.jacket]?.reward || null, dims: dimsOverride || st.dims, why: dimsOverride ? { note: tx('run.a-bar-table-one') } : dimsWhy(run, extra), deploy: K.deploy, tricks: broughtTricks(run), dice: broughtDice(run),
    plan: { chips: planGroups(run, counts, extra.resist), spacing: run.plan.spacing, stacking: run.plan.stacking, ...(validLayout(run, dimsOverride || st.dims) ? { layout: validLayout(run, dimsOverride || st.dims) } : {}), resistChips: run.cards.map((id) => D.CARDS[id]?.resist).filter(Boolean) }, drink: run.drink && run.drink.sips > 0 ? run.drink : null, ...extra.side };
}
const committed = (bout) => sum(bout.sides[0].grid.flat().flatMap((c) => c.chips).filter((ch) => ch.kind === 'std' && !ch.resist), (ch) => ch.value);

// ---------- passes ----------
// the floor a pass in the wallet takes you to; coming back to a saved run without one, the Bouncer stops you
// (a Suite Key stands in for its floor's pass: holding the key for floor 2, you need no floor 2 pass)
export const passFloor = (run) => Math.max(run.pass || 0, ...keysOf(run).map((k) => k.floor));
// A wallet holds up to its `passes` (WALLETS, tuned in Build mode's tables), each in a pass slot that cards never use.
// Reaching a floor adds its pass; a full wallet gives up its lowest pass for it. run.pass is the highest one held.
export const passCap = (id) => Math.max(1, Math.round(D.WALLETS[id]?.passes ?? 1));
export const passesOf = (run) => { const top = run.pass || 0, list = (run.passes || []).filter((f) => f > 0 && f <= top);
  if (top && !list.includes(top)) list.push(top); return list.sort((a, b) => b - a); };
// Suite Keys are passes too: each takes a pass slot. A key is cut for a room: its floor's number and two more digits
// (floor 2: 200 to 299), drawn when you win it, and that is its name.
export const keysOf = (run) => (run.keys || []).filter((k) => k && k.floor > 0);
export const hasKey = (run, floor) => keysOf(run).some((k) => k.floor === floor);
export const claimsOf = (run) => (run.claims || []).filter((c) => c && c.no);
export const passSlotsUsed = (run) => passesOf(run).length + keysOf(run).length + claimsOf(run).length;
export function addPass(run, f) {
  // (a Suite Key for this floor, or above, is pass enough)
  if (!(f > 0) || keysOf(run).some((k) => k.floor >= f)) return;
  const list = passesOf(run); if (!list.includes(f)) list.push(f);
  list.sort((a, b) => b - a); const cap = passCap(run.wallet);
  // the newest floor's pass always has a slot: lower passes give theirs up first, then the oldest keys
  // and last the oldest Coat Check passes: lost (run.lostClaims, into the world's lost pile when the run ends)
  const held = () => claimsOf(run).length;
  while (list.length + keysOf(run).length + held() > cap && list.length > 1) list.pop();
  run.keys = keysOf(run); while (list.length + run.keys.length + held() > cap && run.keys.length) run.keys.shift();
  while (list.length + run.keys.length + held() > cap && held()) { const [gone, ...rest] = claimsOf(run); run.claims = rest; run.lostClaims = [...(run.lostClaims || []), gone]; }
  run.passes = list.slice(0, cap); run.pass = run.passes[0] || 0;
}
// A Suite Key for this floor, into a pass slot: a free one, or the slot of a pass for a floor below this one (you are
// already past its door). With neither, there is nowhere to put it and it stays at the desk. Returns the key, or null.
export function addKey(run, floor = run.floor) {
  if (hasKey(run, floor)) return keysOf(run).find((k) => k.floor === floor);
  const cap = passCap(run.wallet), list = passesOf(run); run.keys = keysOf(run);
  // a full wallet: the key takes the slot of the lowest floor pass, even the last one when it is for this floor or below
  if (list.length + run.keys.length + claimsOf(run).length >= cap) { if (list.length > 1 || (list.length && list[0] <= floor)) { list.pop(); run.passes = list; run.pass = list[0] || 0; } else return null; }
  const key = { floor, room: `${floor}${String(run.rng.int(100)).padStart(2, '0')}` }; run.keys.push(key); return key;
}
// ---------- the Coat Check ----------
// Check anything you carry (cash, dice, tricks, cards, chips: any amount and mix) under one Coat Check pass, a pass
// in a pass slot with a number on it and nothing else. Show it at any floor's Coat Check and they hand the lot back
// (and keep the pass). Lose the pass and the lot is gone for you, though not from the world: a lost pass may turn up
// again in a Dodgy Corner (meta.lost). The High Rollers check their coats too, and their passes turn up the same way.
// run.claims: [{ no, lot: { cash, dice, tricks, cards, chips, jacket, wallet } }]
export const checkCost = (run) => D.perFloor(D.SHOPS.coat?.price, run.floor, 20);
const claimNo = (run) => 1000 + run.rng.int(9000);
const LOST_MAX = 12;
// a slot for a Coat Check pass: a free one, or a floor pass's (the lowest; with your last one gone the Bouncer checks you if
// you come back to this run later). Keys and other Coat Check passes are never given up for one. Returns false with no room.
export const claimRoom = (run) => passSlotsUsed(run) < passCap(run.wallet) || passesOf(run).length > 0;
function makeRoom(run) {
  if (passSlotsUsed(run) < passCap(run.wallet)) return true;
  const list = passesOf(run); if (!list.length) return false;
  list.pop(); run.passes = list; run.pass = list[0] || 0; return true;
}
// what checking would give up for its slot (a floor's pass), or 0
// climbing with a full wallet: the next floor's pass pushes out the oldest Coat Check pass (when no lower pass or key goes first)
export const climbLosesClaim = (run) => claimsOf(run).length >= passCap(run.wallet);
export const claimCosts = (run) => (passSlotsUsed(run) < passCap(run.wallet) ? 0 : passesOf(run).slice(-1)[0] || 0);
const emptyLot = () => ({ cash: 0, dice: [], tricks: [], cards: [], chips: {} });
export const lotEmpty = (L) => !L || !(L.cash > 0 || L.dice?.length || L.tricks?.length || L.cards?.length || Object.values(L.chips || {}).some((n) => n > 0) || L.jacket || L.wallet);
// pick: { cash, dice: [die ids], tricks: [trick uids], cards: [card ids], chips: { id: n } }. You keep one die and one
// trick at least (you cannot sit at a table without them). Pays the check; returns the claim, or { why }.
export function checkItems(run, pick = {}) {
  const cost = checkCost(run), dice = new Set(pick.dice || []), tricks = new Set(pick.tricks || []), cards = (pick.cards || []).filter((c) => walletCards(run).includes(c));
  const chips = Object.fromEntries(Object.entries(pick.chips || {}).map(([id, n]) => [id, clamp(Math.floor(n) || 0, 0, run.chips[id] || 0)]).filter(([, n]) => n > 0));
  const cash = clamp(Math.floor(pick.cash) || 0, 0, Math.max(0, run.purse - cost));
  const lot = { cash, dice: run.dice.filter((d) => dice.has(d.id)), tricks: run.tricks.filter((t) => tricks.has(t.uid)), cards, chips };
  if (lotEmpty(lot)) return { why: 'empty' };
  if (lot.dice.length >= run.dice.length) return { why: 'dice' };
  if (lot.tricks.length >= run.tricks.length) return { why: 'tricks' };
  if (run.purse < cost) return { why: 'cost' };
  if (!makeRoom(run)) return { why: 'room' };
  spend(run, cost, tx('run.coat-check')); run.purse -= cash;
  run.dice = run.dice.filter((d) => !dice.has(d.id)); run.tricks = run.tricks.filter((t) => !tricks.has(t.uid)); run.cards = run.cards.filter((c) => !cards.includes(c));
  for (const [id, n] of Object.entries(chips)) { run.chips[id] -= n; if (run.chips[id] <= 0) delete run.chips[id]; }
  const claim = { no: claimNo(run), lot }; run.claims = [...claimsOf(run), claim]; return claim;
}
// Show the pass at this floor's Coat Check: the lot comes back (new ids on its dice and tricks; a jacket or a wallet you
// do not own is yours, kept between runs). Cards with no room in your wallet stay checked under the same number.
// Returns what came back, or null.
export function redeemClaim(run, no, meta) {
  const claim = claimsOf(run).find((c) => c.no === no); if (!claim) return null;
  const L = claim.lot, got = { ...emptyLot(), no };
  if (L.cash > 0) { run.purse += L.cash; ledger(run, tx('run.coat-check-back'), L.cash); got.cash = L.cash; }
  for (const d of L.dice || []) { const die = { ...d, id: run.nextId++ }; run.dice.push(die); got.dice.push(die); }
  for (const t of L.tricks || []) { const tr = { ...t, uid: run.nextId++ }; run.tricks.push(tr); got.tricks.push(tr); }
  for (const [id, n] of Object.entries(L.chips || {})) if (n > 0) { run.chips[id] = (run.chips[id] || 0) + n; got.chips[id] = n; }
  const left = [];
  for (const c of L.cards || []) { if (!D.CARDS[c]) continue; if (hasCard(run, c)) continue; if (walletFull(run)) left.push(c); else { run.cards.push(c); got.cards.push(c); } }
  if (meta) {
    if (L.jacket && D.JACKETS[L.jacket]) { if (!meta.jackets.includes(L.jacket)) { meta.jackets.push(L.jacket); got.jacket = L.jacket; } }
    if (L.wallet && D.WALLETS[L.wallet]) { if (!meta.wallets.includes(L.wallet)) { meta.wallets.push(L.wallet); got.wallet = L.wallet; } }
    saveMeta(meta);
  }
  if (left.length) { claim.lot = { ...emptyLot(), cards: left }; got.left = left; }
  else run.claims = claimsOf(run).filter((c) => c !== claim);
  return got;
}
// a pass thrown away (or left behind when the run ends): lost to you, into the world's lost pile
export function loseClaim(run, no, meta) {
  const claim = claimsOf(run).find((c) => c.no === no); if (!claim) return false;
  run.claims = claimsOf(run).filter((c) => c !== claim); if (meta) { lostPile(meta, claim); saveMeta(meta); } return true;
}
function lostPile(meta, claim) { meta.lost = [...(meta.lost || []).filter((c) => c.no !== claim.no), { no: claim.no, lot: claim.lot }].slice(-LOST_MAX); }
// a High Roller's coat (content/claims.js), as the floor it plays on would leave it
export function bossLot(run, rid) {
  const L = D.BOSS_LOTS[rid], X = D.ROSTER[rid]; if (!L || !X) return null;
  const f = clamp(Math.min(...(X.floors || [run.floor || 1])), 1, 4), rng = run.rng, lot = emptyLot();
  if (L.cash) lot.cash = Math.round(L.cash * f * (0.75 + rng.next() * 0.5));
  const tr = rng.shuffle((L.tricks || []).filter((id) => D.TRICKS[id] && !D.TRICKS[id].retired)).slice(0, 1 + rng.int(2));
  lot.tricks = tr.map((id) => mkTrick(run, id, rng.chance(L.foil ?? 0.25) ? { foil: 1 } : {}));
  if (L.bone && D.BONE[L.bone]) { const types = D.COMPLEXITY.filter((t) => (D.DICE_SHOP.from[t] || 1) <= f); lot.dice.push({ ...setBone(run, { type: rng.pick(types), mat: 'bone', bone: L.bone, up: [] }).die, id: run.nextId++ }); }
  lot.chips = Object.fromEntries(Object.entries(L.chips || {}).filter(([id, n]) => D.SHOP_CHIPS[id] && n > 0));
  lot.cards = [D.bossNoteId(rid), ...(L.cards || []), ...(rng.chance(L.biz ?? 0) ? [D.bizCardId(rid)] : [])].filter((c) => D.CARDS[c]);
  if (L.jacket && D.JACKETS[L.jacket] && rng.chance(0.6)) lot.jacket = L.jacket;
  if (L.wallet && D.WALLETS[L.wallet] && rng.chance(0.4)) lot.wallet = L.wallet;
  return { no: claimNo(run), lot, boss: rid };
}
// a found pass: one you lost (mine: the chance, when you have lost any), else a High Roller's (one of `floor`'s, when
// given). Into your wallet if it has room; else it stays where it lay (yours, back in the lost pile). Returns
// { claim } or { full: claim }.
export function findClaim(run, meta, floor) {
  const lost = meta?.lost || [], rng = run.rng;
  let claim = null;
  if (lost.length && rng.chance(D.SHADY.mine ?? 0.5)) { claim = rng.pick(lost); meta.lost = lost.filter((c) => c !== claim); }
  else {
    const ids = Object.keys(D.BOSS_LOTS).filter((rid) => D.ROSTER[rid]?.boss), here = floor ? ids.filter((rid) => (D.ROSTER[rid].floors || []).includes(floor)) : [];
    claim = bossLot(run, rng.pick(here.length ? here : ids));
  }
  if (!claim) return null;
  if (!makeRoom(run)) { if (meta && !claim.boss) lostPile(meta, claim); if (meta) saveMeta(meta); return { full: claim }; }
  run.claims = [...claimsOf(run), { no: claim.no, lot: claim.lot }]; if (meta) saveMeta(meta); return { claim };
}
// the Suite's drawer: opened once a stay; a pass (D.SHADY.drawer the chance), or nothing
export function searchDrawer(run, meta) {
  if (run.drawer === run.floor) return null; run.drawer = run.floor;
  if (!run.rng.chance(D.SHADY.drawer ?? 0.5)) return 'none';
  return findClaim(run, meta, run.floor) || 'none';
}
export const keyName = (k) => tx('run.suite-key-name', { room: k.room });
export const needsBouncer = (run) => run.phase === 'floor' && run.floor >= 1 && passFloor(run) < run.floor;
// after the Doorman, a pass kept from the last run skips the floor checks up to its floor
export const startFloor = (run) => Math.max(1, Math.min(4, passFloor(run)));
export function startBouncer(run) {
  const opp = genOpponent(run, 1, 30, { name: tx('run.the-bouncer'), title: 'Bouncer', cls: 'hustler' });
  return doorBout(run, 'bouncer', opp, 30);
}
// a bout at the door (the Doorman's lesson, the Bouncer's check): 1¢ chips only, as many as `chips` and your Stake hold, no wager
function doorBout(run, kind, opp, chips) {
  const n = Math.min(chips, barCapacity(rollerStats(run).dims));
  const bout = createBout({ seed: run.rng.int(2 ** 31), a: playerSpec(run, { ...noCounts(), 1: n }), b: opp, rules: { maxDenom: 1 } });
  return { bout, ctx: { kind, opp, felt: 'house', wager: 0, mult: 1, committed: n } };
}
export function startIntro(run) {
  const Dr = D.SHOPS.door, opp = genOpponent(run, 1, Dr.oppWorth ?? 18, { weak: true, name: tx('run.low-ball'), title: 'Doorman', cls: 'technician' });
  return doorBout(run, 'intro', opp, Dr.chips ?? 30);
}
// Developer mode: this table settled without playing it. The bout is set up exactly as Sit down would (your position,
// the wager, the tilts, a Double Down), then ended: a win sends every chip across the table to the House as fees (they
// are paid to you) and takes `lost` ¢ of your own chips as bids spent on the way; a loss takes your whole position.
// What comes back goes through settle() like any other bout, so the settlement and the prizes are the real ones.
export function autoClear(run, prep, { win = true, lost = 0 } = {}) {
  const start = startTable(run, prep); decideBout(start.bout, start.ctx, { win, lost }); return start;
}
// A bout decided now (developer mode's Clear and Lose, at the table or in the middle of a bout): the loser's Worth is
// taken to the Stage, and a winner gives up `lost` ¢ on the way (keeping a chip), then it is over.
export function decideBout(bout, ctx, { win = true, lost = 0 } = {}) {
  const [me, opp] = bout.sides;
  const take = (s, max = Infinity) => { let got = 0; for (const cell of s.grid.flat()) for (const ch of cell.chips.slice().reverse()) { if (ch.kind !== 'std' || ch.resist || got + ch.value > max) continue; cell.chips.splice(cell.chips.indexOf(ch), 1); got += ch.value; } return got; };
  if (win) { bout.stage.paid[1] += take(opp); me.bidsPaid += take(me, Math.min(Math.max(0, lost), Math.max(0, (ctx?.committed ?? 1) - 1))); } // you keep a chip: you won
  else bout.stage.paid[0] += take(me);
  bout.over = true; bout.winner = win ? 0 : 1; bout.turn = Math.max(1, bout.turn); bout.auto = true;
  return bout;
}
// what you sat down with: Restore in the planner puts it back before the next bout
export function rememberSeat(run) { const L = validLayout(run, rollerStats(run).dims); if (L) run.plan.sat = JSON.parse(JSON.stringify(L)); }
export function startTable(run, prep) {
  const entry = prep.kind === 'boss' ? run.fs.boss : run.fs.tables[prep.idx], t = prep.tilts;
  const set = wagerOf(run, prep.kind, prep.idx); run.hold = set; // the table's wager is set aside before the Stake is filled
  const on = (k) => (t[k] ? 1 : 0); // a tilt that is on opens the bout once, then the House may play it again as the bout goes
  const extra = { position: on('position'), resist: { ...run.plan.resist }, side: { tilts: Object.fromEntries(Object.keys(D.TILTS).filter((k) => t[k]).map((k) => [k, true])), positionTilt: on('position'), holes: on('hazard'), creatures: on('creature'), spawners: on('spawner'),
    shields: on('shield'), familiars: on('familiar'), interventions: on('intervention'), calamities: on('calamity') ? [run.rng.pick(Object.keys(D.CALAMITIES))] : [] } };
  const st = rollerStats(run, extra); const counts = validCounts(run, st.dims);
  for (const el of Object.keys(extra.resist)) extra.resist[el] = Math.min(extra.resist[el], owned(run, el));
  const bout = createBout({ seed: run.rng.int(2 ** 31), a: playerSpec(run, counts, extra), b: entry.opp, rules: { maxDenom: maxDenom(run.floor), felt: prep.kind === 'boss' ? 'royal' : D.feltId(entry.felt), pitBalance: pitBalanceOf(run, prep.kind, prep.idx) } });
  const com = committed(bout); delete run.hold;
  // a table: its own wager (as much of it as the purse still covers); the High Roller, all-in: everything left off the table
  const wager = allIn(prep.kind) ? Math.max(0, run.purse - com) : Math.max(0, Math.min(set, run.purse - com));
  return { bout, ctx: { kind: prep.kind, idx: prep.idx, opp: entry.opp, felt: prep.kind === 'boss' ? 'royal' : D.feltId(entry.felt), prep, wager, kept: Math.max(0, run.purse - com - wager), allIn: allIn(prep.kind), mult: multiplier(run, prep), tiltNet: tiltNet(prep), committed: com, resist: extra.resist } };
}
export function startLounge(run, drinkId) {
  const L = run.fs.lounge, st = rollerStats(run), d = L.drinks.find((x) => x.id === drinkId);
  const dims = { cols: D.TUNING.tables.barCols, stackMax: Math.max(2, st.dims.stackMax - 1), meterRows: Math.max(1, st.dims.meterRows - 1), barRows: Math.max(2, st.dims.barRows - 1) };
  const n = Math.min(16, barCapacity(dims)), md = maxDenom(run.floor), counts = noCounts();
  counts[1] = Math.min(4, n); counts[md] += n - counts[1]; // house chips: a few 1¢ to bid with, the rest in the floor's biggest chip
  const bout = createBout({ seed: run.rng.int(2 ** 31), a: playerSpec(run, counts, {}, dims), b: L.challenger, rules: { maxDenom: md, maxTurns: 20 } });
  L.challenged = true;
  return { bout, ctx: { kind: 'lounge', opp: L.challenger, felt: 'house', drink: d, wager: 0, mult: 1, committed: 0 } };
}
export function startAscent(run) {
  const A = run.ascent, opp = A.ladder[A.step].opp, st = rollerStats(run); const counts = validCounts(run, st.dims);
  const bout = createBout({ seed: run.rng.int(2 ** 31), a: playerSpec(run, counts, { resist: { ...run.plan.resist } }), b: opp, rules: { maxDenom: maxDenom(D.ASCENT_FLOOR), maxTurns: 50 } });
  const com = committed(bout);
  return { bout, ctx: { kind: 'ascent', opp, felt: 'paradise', wager: 0, mult: 1, committed: com, resist: run.plan.resist } };
}

// Turn a finished bout into chips. Returns the breakdown and, on a win, the prizes on offer.
// Dice upgrades are permanent, including faces that change with use (Rig, Enchant, Encase): copy the bout's dice
// back to the run. Upgrade chip effects were rolled on throwaway copies and never get here.
function keepDiceState(run, bout) {
  const s = bout.sides[0], all = [...s.pouch, ...s.tray, ...s.run.flatMap((e) => e.dice), ...(s.tapped?.dice || []).map((x) => x.die)];
  for (const d of run.dice) { const x = all.find((y) => y.id === d.id); if (x?.faces) d.faces = x.faces.map((f) => ({ ...f })); }
  const tricks = [...s.book, ...s.run.map((e) => e.trick), ...(s.tapped?.tricks || []).map((x) => x.trick)]; // the wear from this bout's plays
  for (const t of run.tricks) { const x = tricks.find((y) => y.uid === t.uid); if (x && x.wear != null) t.wear = x.wear; }
}
export function settle(run, ctx, bout) {
  keepDiceState(run, bout); delete run.hold;
  const sm = summary(bout, 0), lines = [], res = { win: sm.win, lines, take: null, news: [], sm };
  run.stats.bouts++; run.stats.turns += sm.turns; if (sm.win) run.stats.wins++; else run.stats.losses++;
  if (run.drink) { run.drink.sips = bout.sides[0].drink ? bout.sides[0].drink.sips : run.drink.sips; if (run.drink.sips <= 0) run.drink = null; }
  if (ctx.kind === 'intro') {
    if (sm.win) { const fees = D.SHOPS.door.keepFees === false ? 0 : sm.oppFees; run.purse = (run.worth0 ?? 200) + fees; addPass(run, 1); lines.push([tx('run.welcome-stake-from-the'), run.worth0 ?? 200], [tx('run.fees-your-opponent-paid'), fees], [run.pass > 1 ? tx('run.your-gets-you-past', { name: D.PASSES[run.pass].name }) : tx('run.the-doorman-hands-you'), 0]); ledger(run, tx('run.intro-bout'), run.purse); }
    else lines.push([tx('run.the-doorman-shrugs-try'), 0]);
    res.total = run.purse; return res;
  }
  if (ctx.kind === 'bouncer') { // no stake either way: only the way back in
    if (sm.win) { addPass(run, 1); lines.push([tx('run.the-bouncer-steps-aside'), 0]); }
    else lines.push([tx('run.the-bouncer-will-not'), 0]);
    res.total = run.purse; return res;
  }
  if (ctx.kind === 'lounge') {
    const d = ctx.drink;
    if (sm.win) { pourDrink(run, d); lines.push([tx('run.buys-you-a', { name: ctx.opp.name, name2: d.name }), 0]); }
    else if (D.TUNING.penalty.barLossPaysDrink) { const cost = Math.min(run.purse, price(run, 'lounge', d.cost)); run.purse -= cost; ledger(run, tx('run.lost-a-bar-bout'), -cost); lines.push([tx('run.you-buy-a', { name: ctx.opp.name, name2: d.name }), -cost]); }
    res.total = run.purse; return res;
  }
  for (const [el, n] of Object.entries(ctx.resist || {})) run.chips[el] = Math.max(0, owned(run, el) - n + (sm.win ? sm.resist[el] || 0 : 0));
  if (run.rest && run.rest.bouts > 0) run.rest.bouts--;
  const start = run.purse;
  if (ctx.kind === 'ascent') {
    const safe = run.purse - ctx.committed;
    if (sm.win) { run.purse = safe + sm.survivors + sm.gold + sm.ownFees + sm.pendingBids + sm.oppFees + sm.opportunity + sm.nest + sm.seq + (sm.made || 0);
      lines.push([tx('run.chips-kept-off-the'), safe], [tx('run.chips-left-in-your'), sm.survivors], [tx('run.your-fees-restored'), sm.ownFees + sm.pendingBids], [tx('run.s-fees', { name: ctx.opp.name }), sm.oppFees], [tx('run.gold-opportunity-and-nest'), sm.gold + sm.opportunity + sm.nest + sm.seq + (sm.made || 0)], [tx('run.bids-lost-to-the'), -sm.bids + sm.pendingBids]);
      run.ascent.step++; if (run.ascent.step >= run.ascent.ladder.length) run.phase = 'paradise';
    } else { run.purse = safe; lines.push([tx('run.chips-kept-off-the'), safe], [tx('run.position-lost'), -ctx.committed]); run.phase = 'fallen'; }
    res.total = run.purse; ledger(run, sm.win ? tx('run.ascent-beat', { name: ctx.opp.name }) : tx('run.ascent-lost-to', { name: ctx.opp.name }), run.purse - start); return res;
  }
  // Bounty chips still on your table pay their worth and a Unique Prize, win or lose
  const bounty = sum(sm.bounties || [], (x) => x.value);
  for (const x of sm.bounties || []) res.news.push(tx('run.bounty-chip-cashed-in', { name: D.CREATURES[x.creature].name, value: x.value }));
  // table or High Roller
  const entry = ctx.kind === 'boss' ? run.fs.boss : run.fs.tables[ctx.idx];
  const wager = sm.intervened ? Math.floor(ctx.wager * (1 - D.TUNING.penalty.interventionShare)) : ctx.wager;
  if (sm.win) {
    const kept = ctx.kept || 0; // what you left in your purse: never at the table
    const base = kept + sm.survivors + sm.gold + sm.ownFees + sm.pendingBids + sm.opportunity + sm.nest + sm.seq + (sm.made || 0) + bounty + wager;
    if (kept) lines.push([tx('run.kept-in-purse'), kept]);
    const tilt = tiltPay(ctx), chipsWon = chipStakePay(ctx);
    const winnings = Math.max(0, sm.oppFees + Math.round(wager * (ctx.mult - 1)) + tilt + chipsWon);
    lines.push([tx('run.chips-left-in-your'), sm.survivors], [tx('run.your-fees-restored-from'), sm.ownFees + sm.pendingBids]);
    if (sm.gold) lines.push([tx('run.gold-chips-pay-double'), sm.gold]);
    if (sm.opportunity) lines.push([tx('run.a-chip-for-every'), sm.opportunity]);
    if (sm.nest) lines.push([tx('run.nest-egg-chips-hatch'), sm.nest]);
    if (sm.seq) lines.push([tx('run.fibonacci-and-prime-chips'), sm.seq]);
    if (sm.made) lines.push([tx('run.made-chips-count-back'), sm.made]);
    if (bounty) lines.push([tx('run.bounty-chips-cashed-in'), bounty]);
    lines.push([tx('run.wager-returned'), wager]);
    if (sm.intervened) lines.push([`Intervention took ${Math.round(D.TUNING.penalty.interventionShare * 100)}% of your wager`, -(ctx.wager - wager)]);
    lines.push([tx('run.fees-paid-to-the', { name: ctx.opp.name }), sm.oppFees], [tx('run.wager-winnings', { mult: ctx.mult }), Math.round(wager * (ctx.mult - 1))]);
    if (chipsWon) lines.push([tx('run.shop-chips-staked', { chipStake: chipStake(ctx.resist), mult: ctx.mult }), chipsWon]);
    if (tilt) lines.push([tilt > 0 ? tx('run.house-bounty-for-your') : tx('run.house-cut-for-your'), tilt]);
    lines.push([tx('run.bids-lost-to-the'), -(sm.bids - sm.pendingBids)]);
    if (sm.destroyed) lines.push([tx('run.chips-destroyed-by-hazards'), -sm.destroyed]);
    if (sm.gone) lines.push([tx('run.gone-down-the-pit'), -sm.gone]); // fell into the bottomless pit: not restored
    entry.beaten = true; entry.lost = false;
    if (ctx.kind === 'table' && ctx.idx === 0) { run.fs.tables[1].seen = run.fs.tables[2].seen = true; res.news.push(tx('run.table-1-is-closed')); }
    else if (ctx.kind === 'table') { const other = run.fs.tables[3 - ctx.idx]; other.passed = true; res.news.push(tx('run.you-chose-table-at', { idx: ctx.idx + 1, name: other.opp.name, v: 4 - ctx.idx })); }
    res.base = base; res.winnings = winnings;
    res.take = { pockets: pocketsOf(ctx.opp.jacket), ...lootOf(bout, 1, ctx.opp) }; // the take: up to their pockets of their Pit chips, tricks and dice
    if (ctx.kind === 'table') {
      if (ctx.prep.dd) { run.fs.ddStreak++; run.stats.dd++; run.fs.bossOpen = true; const key = addKey(run, run.floor); run.suiteKey = !!key; // the key is a pass: it needs a pass slot
        res.news.push(key ? tx('run.double-down-won-a', { room: key.room }) : tx('run.double-down-no-slot')); }
      run.fs.lastWin = { tilts: { ...ctx.prep.tilts }, mult: ctx.mult };
      if (bossReady(run) && !run.fs.bossOpen) { run.fs.bossOpen = true; res.news.push(tx('run.the-high-roller-is')); }
    } else { res.news.push(tx('run.is-dethroned-the-stairs', { name: ctx.opp.name }));
      // a High Roller's business card: yours to keep, and to play by (one at a time, picked on the floor)
      // and their crown: yours to keep, and to wear from your suite (style only)
      run.crownCase = run.crownCase || []; run.crownCase.push({ floor: ctx.opp.floor || run.floor, from: ctx.opp.name, roster: ctx.opp.roster || null });
      res.news.push(tx('run.crown-claimed', { name: ctx.opp.name }));
      const rid = rosterIdOf(ctx.opp), card = rid ? D.bizCardId(rid) : null; if (card && D.CARDS[card]) { const kept = addCard(run, card); // a card like any other: it wants a wallet slot
        res.news.push(tx(kept ? 'run.biz-card-kept' : 'run.biz-card-full', { name: ctx.opp.name, trait: D.BOSS_TRAITS[D.ROSTER[rid].trait].name })); } }
  } else {
    // a loss takes your position and your wager; what you left in your purse is still yours
    const kept = ctx.kept || 0; run.purse = kept + bounty;
    lines.push([tx('run.chips-in-your-position'), -ctx.committed], [tx('run.wager-lost'), -ctx.wager]);
    if (kept) lines.push([tx('run.kept-in-purse'), kept]);
    if (bounty) lines.push([tx('run.bounty-chips-cashed-in'), bounty]);
    // no rematches: the table is closed all the same, and the floor moves on
    entry.lost = true;
    if (!D.TUNING.wager.rematch) {
      if (ctx.kind === 'table' && ctx.idx === 0) { run.fs.tables[1].seen = run.fs.tables[2].seen = true; res.news.push(tx('run.table-lost-closed', { name: ctx.opp.name })); }
      else if (ctx.kind === 'table') { const other = run.fs.tables[3 - ctx.idx]; other.passed = true; res.news.push(tx('run.table-lost-closed', { name: ctx.opp.name })); }
      else res.news.push(tx(stairsOpen(run) ? 'run.boss-lost-stairs' : 'run.boss-lost', { name: ctx.opp.name }));
      if (ctx.kind === 'table' && bossReady(run) && !run.fs.bossOpen) { run.fs.bossOpen = true; res.news.push(tx('run.the-high-roller-is')); }
    }
    // the take, the other way: the winner goes through your things, up to your jacket's pockets
    const took = aiTake(run, ctx); res.taken = took.map(({ kind, x }) => ({ kind, x: { ...x } }));
    for (const { kind, x } of took) { if (kind === 'tricks') run.tricks = run.tricks.filter((t) => t !== x); else run.dice = run.dice.filter((d) => d !== x);
      lines.push([tx(kind === 'tricks' ? 'run.trick-taken' : 'run.die-taken', { name: kind === 'tricks' ? D.TRICKS[x.id].name : x.type, who: ctx.opp.name }), 0]); }
    if (!took.length) lines.push([tx(pocketsOf(run.jacket) ? 'run.nothing-taken' : 'run.no-pockets-yours'), 0]);
    if (run.fs) run.fs.lastWin = null;
    ledger(run, tx('run.lost-to', { name: ctx.opp.name }), -start);
  }
  { const bets = resolveBets(run); res.news.push(...bets); res.tickets = []; }
  res.total = sm.win ? res.base + res.winnings : run.purse;
  return res;
}
// You always keep the winnings (and the bonus money, PRIZES.bonus of their starting worth: 0 unless set). Then the take:
// picks { chips: [i], tricks: [i], dice: [i] } into res.take, no more in all than its pockets. A plain Pit chip pays its
// ¢, a shop chip goes back to your rack as that chip, a trick into your Book as it was, a die into your Pouch.
export const prizeBonus = (ctx) => Math.round((ctx.opp?.worth || 0) * D.PRIZES.bonus);
export const takeTotal = (res, picks = {}) => sum(picks.chips || [], (i) => (res.take.chips[i]?.resist ? 0 : res.take.chips[i]?.value || 0));
export function claimTake(run, ctx, res, picks = {}) {
  const start = run.purse, bets = run.purse, L = res.take, cap = L.pockets;
  const got = { chips: [], tricks: [], dice: [] }; let n = 0;
  for (const kind of ['chips', 'tricks', 'dice']) for (const i of [...new Set(picks[kind] || [])]) { const x = L[kind][i]; if (!x || n >= cap) continue; n++; got[kind].push(x); }
  for (const x of got.tricks) { const { uid, ...rest } = x; void uid; run.tricks.push({ ...rest, uid: run.nextId++ }); }
  for (const x of got.dice) run.dice.push({ ...x, id: run.nextId++, up: [...(x.up || [])] });
  for (const x of got.chips) if (x.resist) run.chips[x.resist] = owned(run, x.resist) + 1;
  const cash = sum(got.chips.filter((x) => !x.resist), (x) => x.value);
  // settle() left the pre-bout purse in place apart from bet payouts; replace the staked part with the result
  run.purse = res.base + res.winnings + prizeBonus(ctx) + cash + (bets - ctx.committed - ctx.wager);
  run.stats.won += Math.max(0, run.purse - start); ledger(run, tx('run.beat', { name: ctx.opp.name }), run.purse - start);
  res.took = got; return run.purse;
}
export const brokeHint = (run) => (run.purse < D.FLOORS[run.floor].cut ? tx('run.a-smart-roller-knows') : '');

// ---------- suite, gift shop, ascent ----------
export function suiteOffer(run) {
  const rng = run.rng, f = run.floor, pool = D.TRICK_IDS.filter((id) => !D.TRICKS[id].cls || D.TRICKS[id].cls === run.cls);
  return [mkTrick(run, rng.pick(pool)), mkTrick(run, rng.pick(pool), { foil: 1 })];
}
export function goToBed(run, penthouse) { run.rest = penthouse ? { bouts: 2, amt: 2 } : { bouts: 1, amt: 1 }; }
// after a High Roller: the Penthouse at the top; a Suite when you hold this floor's Suite Key (won with a Double Down)
export function nextAfterBoss(run) { return run.floor >= 4 ? 'penthouse' : hasKey(run, run.floor) ? 'suite' : 'floor'; }
// the stairs after a High Roller you did not beat: straight up to the next floor (no suite, and no Penthouse or Ascent
// from the top floor: those are for the Roller who dethroned its High Roller)
export const climbAfterLoss = (run) => (stairsOpen(run) && !run.fs.boss.beaten && run.floor < 4 ? 'floor' : null);

export function netWorth(run) { return run.purse + sum(run.dice, (d) => D.DICE[d.type].sell) + sum(run.tricks, (t) => trickValue(run, t)); }
export function buildAscent(run, meta) {
  const worths = [1100, 1300, 1500, 1800, 2200], nominal = [1e6, 1e7, 1e9, 1e11, 1e12];
  const ladder = D.ASCENT_NAMES.map((name, i) => ({ name, networth: nominal[i], legend: true,
    opp: genOpponent(run, 4, worths[i], { boss: i >= 3, name, title: ['Millionaire', 'Millionaire', 'Billionaire', 'Billionaire', 'Trillionaire'][i], foil: Math.floor(i / 2), maxDenom: maxDenom(D.ASCENT_FLOOR) }) }));
  for (const bld of meta.ladder || []) {
    const opp = genOpponent(run, 4, clamp(bld.worth, 600, 2000), { cls: bld.cls, name: bld.name, title: tx('run.remnant-roller'), maxDenom: maxDenom(D.ASCENT_FLOOR) });
    opp.tricks = bld.tricks.map((t) => mkTrick(run, t.id, { ...printOf(t), foil: t.foil || t.up || 0 })); opp.dice = bld.dice.map((d) => ({ ...mkDie(run, d.type), up: d.up || [], faces: d.faces }));
    ladder.push({ name: bld.name, networth: bld.networth, legend: false, opp });
  }
  ladder.sort((a, b) => a.networth - b.networth);
  const step = clamp(ladder.filter((l) => l.networth <= netWorth(run)).length, 0, Math.max(0, ladder.length - 3));
  run.ascent = { ladder, step, start: step }; run.phase = 'ascent'; run.floor = 5; run.fs = null; run.cards = []; run.jacket = 'standard';
  return run.ascent;
}
// the business card you play by: one of the High Rollers' cards you have won (null: none)
// wear one of the crowns you have claimed (index into run.crownCase), or none (null): it shows on your sign
export function wearCrown(run, i) { if (i != null && !run.crownCase?.[i]) return false; run.wearing = i ?? null; return true; }
export const crownWorn = (run) => (run.wearing != null ? run.crownCase?.[run.wearing] || null : null);
// how you wear a crown: its fit (tilt, place, size) is set in your suite when you put it on, and kept with the crown
export function fitCrown(run, i, fit) { const c = run.crownCase?.[i]; if (!c) return false; c.fit = { ...(c.fit || {}), ...fit }; return true; }
export const jacketFits = (cls, id) => !D.JACKETS[id].cls || D.JACKETS[id].cls === cls;
export const jacketAvailable = (run, id) => D.JACKETS[id].level <= Math.max(0, run.floor - 1);
export function buyJacket(run, meta, id) {
  const J = D.JACKETS[id]; if (meta.jackets.includes(id) || !jacketAvailable(run, id)) return false;
  let need = J.price; const fromAtm = meta.debit ? Math.min(meta.atm, Math.max(0, need - run.purse)) : 0;
  if (run.purse + fromAtm < need) return false;
  meta.atm -= fromAtm; run.purse -= need - fromAtm; meta.jackets.push(id); ledger(run, tx('run.gift-shop-jacket', { name: J.name }), -(need - fromAtm)); saveMeta(meta); return true;
}
export function deposit(run, meta) { if (!meta.debit && !hasCard(run, 'debit')) return 0; meta.debit = true; const n = run.purse; meta.atm += n; run.purse = 0; if (n) ledger(run, tx('run.atm-deposit'), -n); saveMeta(meta); return n; }
export const walletAvailable = (run, meta, id) => { const Wl = D.WALLETS[id]; return Wl.level <= Math.max(0, run.floor - 1) && (!Wl.crown || meta.crowns > 0); };
export function buyWallet(run, meta, id) {
  const Wl = D.WALLETS[id]; if (meta.wallets.includes(id) || !walletAvailable(run, meta, id)) return false;
  const fromAtm = meta.debit ? Math.min(meta.atm, Math.max(0, Wl.price - run.purse)) : 0;
  if (run.purse + fromAtm < Wl.price) return false;
  meta.atm -= fromAtm; run.purse -= Wl.price - fromAtm; meta.wallets.push(id); ledger(run, tx('run.gift-shop-wallet', { name: Wl.name }), -(Wl.price - fromAtm)); saveMeta(meta); return true;
}
// In the alley you are robbed. Two of your best dice decide whether you hold on to your wallet and its cards.
export function alleyRoll(run) {
  const dice = run.dice.slice().sort((a, b) => D.DICE[b.type].faces - D.DICE[a.type].faces).slice(0, 2).map((d) => ({ type: d.type, up: d.up, faces: d.faces, value: rollDie(run.rng, boutCopy(d)) }));
  const total = dice.reduce((n, d) => n + d.value, 0), need = walletOf(run).keep, cards = walletCards(run);
  const passes = passesOf(run), pass = passes[0] || 0, claims = claimsOf(run);
  return { dice, total, need, kept: total >= need && (cards.length > 0 || pass > 0 || claims.length > 0), cards, pass, passes, claims };
}
// leaving through the alley ends the run
export function endRun(run, meta, name = 'You', kept = [], keptPass = 0, keptClaims = []) {
  meta.kept = kept; meta.keptPass = keptPass; // a wallet held on to in the alley keeps its passes (a floor, or a list of them)
  // and its Coat Check passes; any not held on to are lost (and may turn up again in a Dodgy Corner)
  const still = new Set((keptClaims || []).map((c) => c.no)); meta.keptClaims = claimsOf(run).filter((c) => still.has(c.no));
  for (const c of [...(run.lostClaims || []), ...claimsOf(run)]) if (!still.has(c.no)) lostPile(meta, c);
  for (const tk of ownTickets(run)) lostTicketPile(run, meta, tk); // (and the tickets in its fold, unchecked: TK-9)
  if (hasCard(run, 'debit')) meta.debit = true;
  meta.runs++; meta.best = Math.max(meta.best, run.floor);
  const reached = run.phase === 'paradise' || run.phase === 'fallen' || run.phase === 'ascent';
  if (run.phase === 'paradise') meta.crowns++;
  if (reached) {
    meta.ladder.push({ name: `${name} #${meta.runs}`, cls: run.cls, networth: netWorth(run), worth: Math.min(2000, Math.max(600, run.purse)), tricks: run.tricks.map(({ id, foil, rar, mis }) => ({ id, foil, rar, mis })), dice: run.dice.map(({ type, up, faces }) => ({ type, up, faces })) });
    if (meta.ladder.length > 12) meta.ladder.shift();
  }
  saveMeta(meta); clearRun();
  return { floor: run.floor, phase: run.phase, stats: run.stats, ledger: run.ledger, networth: netWorth(run) };
}

// a dry run of the deployment, for the position planner
// how an opponent will be laid out when the bout starts (their deployment is fixed before you sit down)
export function previewOpponent(opp) { return createBout({ seed: 7, a: opp, b: opp }).sides[1]; }
export function previewPosition(run, counts, extra = {}) {
  const dummy = { name: '', cls: run.cls, tip: { trickery: 1, ingenuity: 1, proficiency: 1 }, c: { charisma: 0, cunning: 0, conviction: 0 }, dims: { cols: 5, stackMax: 1, meterRows: 1, barRows: 1 }, deploy: 'start', tricks: [], dice: [], plan: { chips: [], spacing: 'row', stacking: 'maxed' } };
  return createBout({ seed: 7, a: playerSpec(run, counts, { position: extra.position, resist: extra.resist }), b: dummy }).sides[0];
}
