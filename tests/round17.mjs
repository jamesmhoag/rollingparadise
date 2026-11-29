// Round 17: trick condition (wear, sale price), rarity (Foil tiers, Misprint, Reprint), quality dice, foil packs.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exit(1); } };
const drain = (g) => { const out = []; for (const st of g) out.push(st); return out; };
function table(seed = 3, cls = 'hustler', floor = 2) {
  const run = R.newRun(cls, 'standard', seed); R.enterFloor(run, floor); run.purse = 30000;
  const { bout } = R.startTable(run, R.newPrep(run, 'table', 0)); return { run, bout, me: bout.sides[0], opp: bout.sides[1] };
}
const entry = (trick, vals, extra = {}) => ({ uid: 'x' + trick.id, trick, dice: vals.map((v, i) => ({ id: `d${trick.id}${i}`, type: D.defOf(trick).die, value: v, up: [] })), bid: [], bidValue: 1, state: 'play', lingerLeft: 0, lingerTotal: 0, ...extra });

// ---------- condition: wear thresholds and sale prices ----------
{
  const c = (wear, gem) => D.condOf({ wear, gem });
  assert(c(100, true) === 'gem' && c(100) === 'mint' && c(99) === 'excellent' && c(75) === 'excellent' && c(74) === 'good' && c(50) === 'good' && c(49) === 'poor' && c(0) === 'poor', 'wear thresholds: Mint 100, Excellent 75, Good 50, Poor below');
  const run = R.newRun('hustler', 'standard', 2); R.enterFloor(run, 1);
  assert(run.tricks.every((t) => D.condOf(t) === 'good' && t.rar === 'basic'), 'your first Book is Good, plain prints');
  assert(run.fs.shop.every((it) => D.condOf(it.trick) === 'excellent'), 'tricks off the shelf are Excellent');
  const t = { id: D.TRICK_IDS.find((id) => D.qualityOf(D.TRICKS[id]) === 2), wear: 100 }, base = 25 * run.floor * D.qOf(t);
  assert(R.trickValue(run, t) === base && R.trickValue(run, { ...t, gem: true }) === base * 2 && R.trickValue(run, { ...t, wear: 80 }) === Math.round(base * 0.75) && R.trickValue(run, { ...t, wear: 60 }) === base * 0.5, 'Mint sells at the base, Gem Mint 200%, Excellent 75%, Good 50%');
  run.tricks[0].wear = 10; const n = run.tricks.length, uid = run.tricks[0].uid;
  assert(!R.sellTrick(run, uid) && run.tricks.length === n, 'a Poor trick cannot be sold');
  assert(R.trashTrick(run, uid) && run.tricks.length === n - 1, 'the Trader trashes it instead');
  assert(!R.trashTrick(run, run.tricks[0].uid), 'only Poor tricks are trashed');
}
// ---------- wear: one per play, kept after the bout; condition never changes power ----------
{
  const { run, bout, me } = table(4);
  const t = me.book[0], w0 = t.wear, m0 = B.multOf(t);
  B.draw(bout, me, t.uid); B.advance(bout, true); B.advance(bout, true);
  const spot = B.biddable(me)[0]; B.bid(bout, me, me.run[0], spot.r, spot.c);
  bout.phase = 'aim'; drain(B.resolve(bout));
  assert(t.wear === w0 - 1 && B.multOf(t) === m0, 'a trick loses 1 wear each time it plays, and plays just as hard');
  R.settle(run, { kind: 'intro' }, bout);
  assert(run.tricks.find((x) => x.uid === t.uid).wear === w0 - 1, 'the wear stays with the trick after the bout');
  const poor = { id: 'charge', wear: 0 }; assert(B.multOf(poor) === B.multOf({ id: 'charge', wear: 100 }), 'a Poor trick plays forever, at full strength');
}
// ---------- rarity: foil tiers multiply; Upgrade chips step the foil ----------
{
  assert(B.trickMult({ id: 'charge' }) === 1 && B.trickMult({ id: 'topple' }) === 1 && B.trickMult({ id: 'charge', foil: 1 }) === 2 && B.trickMult({ id: 'topple', foil: 1 }) === 2, 'quality has no effect on what a trick does; a Foil plays a tier stronger (no Holo or Prism)');
  assert(B.trickMult(B.effTrick({ trick: { id: 'charge', foil: 1 }, upBoost: 1 })) === 3, 'an Upgrade chip bid plays the trick one tier higher (a Foil and a chip: two)');
}
// ---------- Misprints: a changed die or effect value ----------
{
  const t = { id: 'charge', rar: 'misprint', mis: { die: 'd8', trait: 3 } };
  assert(D.defOf(t).die === 'd8' && D.TRICKS.charge.die === 'd6', 'a Misprint prints its own die; the plain print is untouched');
  assert(B.misPlus(t) === 3 && B.misPlus({ id: 'charge' }) === 0, 'a Misprint changes the effect value');
  const { bout, me } = table(5);
  const e = entry(t, [3, 3], { dice: [{ id: 'a', type: 'd6', value: 3 }, { id: 'b', type: 'd6', value: 3 }] }); assert(!B.bonusMet(me, e) && B.bonusMet(me, entry(t, [3, 3])), 'its Bonus asks for its printed die');
  void bout;
}
// ---------- Reprints: older rules ----------
{
  const { bout, me, opp } = table(6);
  const plain = { id: 'charge' }, re = { ...plain, rar: 'reprint' };
  const st = drain(B._test.play(bout, me, entry(re, [2, 3], { paid: [1] })));
  assert(st.filter((x) => /Charge \(/.test(x.text)).length === 2, 'a Reprint plays its roll effect once per die');
  assert(st.filter((x) => /bid/.test(x.text)).length === 1, 'the bid joins the first instance only');
  void opp;
}
// ---------- quality: rated from what the trick is, never set, never tiered, no effect ----------
{
  const { bout, me } = table(7, 'hustler', 3);
  const t = me.book[0], e = B.draw(bout, me, t.uid);
  assert(!('q' in t) && e.qroll === undefined, 'a copy carries no quality and rolls no quality die');
  assert(D.qOf({ id: 'charge', q: 4 }) === D.qOf({ id: 'charge' }) && D.qOf({ id: 'charge' }) === D.rateTrick(D.TRICKS.charge), 'a stray quality on a copy is ignored: the trick has one quality');
  assert(B.multOf({ id: 'charge', q: 4 }) === B.multOf({ id: 'charge' }), 'quality does not change the multiplier');
  const def = D.TRICKS.charge, more = { ...def, count: def.count + 2 }, easier = { ...def, bonus: { ...def.bonus, cond: 'over:2' } }, harder = { ...def, bonus: { ...def.bonus, cond: 'over:12' } };
  assert(D.rateTrick(more) >= D.rateTrick(def) && D.rateTrick({ ...def, count: 4, die: 'd8' }) > D.rateTrick(def), 'more dice rate higher');
  assert(D.bonusOdds('over:2', 2, 6) > D.bonusOdds('over:12', 2, 6) && D.rateTrick(easier) >= D.rateTrick(harder), 'an easier Bonus rates higher');
  assert(D.bonusOdds('match', 2, 6) === 1 / 6 && D.bonusOdds('evens', 2, 6) === 1 / 4, 'the Bonus odds are counted over every face');
  const ids = D.TRICK_IDS.map((id) => D.TRICKS[id].name); assert(new Set(ids).size === ids.length, 'one of each trick: no tiered versions');
}
// ---------- foil packs ----------
{
  const run = R.newRun('rascal', 'standard', 8); R.enterFloor(run, 2); run.purse = 50000;
  assert(R.packOpen(run, 2) && !R.packOpen(run, 3), 'better sets open with the floors');
  assert(R.packCost(run, 2) > R.packCost(run, 1), 'better sets cost more');
  for (const q of [1, 2]) assert(R.packCost(run, q) > 5 * R.trickValue(run, { id: D.TRICK_IDS.find((id) => D.qualityOf(D.TRICKS[id]) === q), wear: 100 }), 'a pack costs more than its five tricks sell for at Mint');
  let rare = 0, gems = 0, all = 0;
  for (let k = 0; k < 40; k++) {
    run.fs.taken = {}; // (a floor's packs are in stock: this test opens many)
    const got = R.buyPack(run, 1 + (k % 2));
    assert(got.length === 5 && got.every((t) => t.wear === 100 && !('q' in t)), 'a pack holds five Mint tricks, each at its own quality: there are no tiered copies');
    assert(['misprint', 'reprint'].includes(got[4].rar) || got[4].foil === 1, 'one of them is a rarer print');
    rare += got.filter((t) => t.rar !== 'basic').length; gems += got.filter((t) => t.gem).length; all += 5;
  }
  assert(gems > 0 && gems < all / 4, 'Gem Mint comes now and then');
  assert(!R.buyPack(run, 4), 'a set not open yet cannot be bought');
  assert(typeof R.upgradeTrick === 'undefined', 'the Trader no longer upgrades tricks');
}
// ---------- an old save: upgrades become the foil they played as ----------
{
  const run = R.newRun('hustler', 'standard', 9); run.tricks = [{ uid: 1, id: 'charge', q: 2, up: 2 }];
  globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; }, removeItem(k) { delete this.s[k]; } };
  R.saveRun(run); const back = R.loadRun();
  assert(back, 'the save loads'); { const t = back.tricks[0]; assert(t.foil === 1 && t.rar === 'foil' && t.up === undefined && t.wear === D.WEAR.good && !('q' in t) && B.trickMult(t) === 2, 'an upgraded trick loads as a Foil, a tier stronger (its old tier is gone: one quality per trick)'); }
}
// ---------- passes: one slot per wallet, the Bouncer, and passes kept with the wallet ----------
{
  const run = R.newRun('hustler', 'standard', 21);
  assert(run.pass === 0 && !D.CARDS.royal, 'no Royal Card: you start with no pass');
  R.enterFloor(run, 1); assert(run.pass === 1, 'the casino entrance is a pass, in the wallet\'s pass slot');
  assert(R.walletCards(run).length <= R.walletOf(run).slots, 'a pass does not take a card slot');
  R.enterFloor(run, 2); assert(run.pass === 2, 'reaching a floor puts its pass in the slot, in place of the last');
  assert(!R.needsBouncer(run), 'with the pass for your floor, a saved run walks straight back in');
  run.pass = 1; assert(R.needsBouncer(run), 'without it, the Bouncer stops you');
  const b = R.startBouncer(run); assert(b.ctx.kind === 'bouncer' && b.ctx.wager === 0, 'the Bouncer is a bout at the door, with nothing staked');
  run.purse = 777; const tricks = run.tricks.length;
  R.enterFloor(run, 1); assert(run.floor === 1 && run.purse === 777 && run.tricks.length === tricks, 'back in at the Boogey Basement with all your things');
}
{ // an old save: the Royal Card becomes the pass for the floor it was on; dropped, the Bouncer waits
  globalThis.localStorage = { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = v; }, removeItem(k) { delete this.s[k]; } };
  const run = R.newRun('hustler', 'standard', 22); R.enterFloor(run, 3); delete run.pass; run.cards = ['royal']; R.saveRun(run);
  const a = R.loadRun(); assert(a.pass === 3 && !a.cards.includes('royal') && !R.needsBouncer(a), 'a Royal Card in an old save becomes the pass for its floor');
  delete run.pass; run.cards = []; R.saveRun(run); assert(R.needsBouncer(R.loadRun()), 'an old save that dropped the Royal Card meets the Bouncer');
}
{ // the alley: the pass stays with the wallet
  const meta = { jackets: ['standard'], wallets: ['worn_cloth'], kept: [], atm: 0, ladder: [], runs: 0, best: 0, crowns: 0 };
  const run = R.newRun('hustler', 'standard', 23); R.enterFloor(run, 3); run.cards = [];
  const roll = R.alleyRoll(run); assert(roll.pass === 3, 'the alley roll is for the wallet and the pass in it');
  R.endRun(run, meta, 'You', [], 3); assert(meta.keptPass === 3, 'a wallet held on to keeps its pass');
  const next = R.newRun('hustler', 'standard', 24, { kept: meta.kept, pass: meta.keptPass });
  assert(next.pass === 3 && R.startFloor(next) === 3, 'in the next run the pass gets you past the floor checks to its floor');
  R.endRun(next, meta, 'You', [], 0); assert(meta.keptPass === 0, 'lose the wallet and the pass goes with it');
}
console.log('ok, round 17: condition, rarity, quality dice, foil packs, passes');
