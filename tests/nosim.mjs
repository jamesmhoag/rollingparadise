import { quickFloors, memStore } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
// SIM (docs/SIM.md): every game of a run is played once, as its floor opens; nothing is played again after that. With
// the page's derivation (ui/channels/derive.js): the run's games are kept cut down (no full playing held), each game's
// SportNet page and each kept play's footage are in the vault, and betting, the live games, the studio shows and the
// classics play nothing again (RESIMS stays where it was).
const mem = new Map(); globalThis.localStorage = memStore(mem); // (a new player's storage: no season of history replayed, TS-12)
const R = await import('../js/run.js'), D = await import('../js/data.js'), T = await import('../js/today.js'), V = await import('../js/vault.js'), SH = await import('../js/sport/highlights.js');
await import('../js/ui/channels/derive.js'); const HL = await import('../js/ui/channels/highlights.js'), IX = await import('../js/ui/channels/index.js'), { screen, TV_W, TV_H } = await import('../js/ui/pix.js');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const run = R.newRun(Object.keys(D.ROLLERS)[0], 'standard', 999); run.purse = 1e7;
for (let f = 1; f <= 3; f++) R.enterFloor(run, f);
const recs = T.todayRecs().filter((r) => r.sport !== 'packing');
ok(recs.length > 0 && recs.every((r) => !r.match?.ev && r.cut?.beats?.length), `the run's games kept cut down, no full playing held (${recs.length})`);
ok(recs.every((r) => V.vaultPeek(`page:${r.key}`)?.box), 'each game\'s SportNet page kept as it was played');
const kept = ['kickball', 'globall', 'dribblehoops', 'gridiron'].flatMap((sp) => SH.legacyOf(sp));
ok(kept.length > 0 && kept.every((e) => V.vaultPeek(`clip:${e.id}`)?.show), `each kept play's footage kept (${kept.length})`);
const before = HL.RESIMS.n, scr = screen(TV_W, TV_H);
for (const ev of run.fs.book.events) R.placeBet(run, ev.key, 0, run.fs.book.min, 'win');
for (const ev of run.fs.book.events) { const ch = IX.liveGame(ev, { name: ev.sport }, run); if (ch) for (let s = 0; s < 120; s += 13) ch.draw(scr, s); }
for (const sp of ['kickball', 'globall', 'dribblehoops', 'gridiron', 'packing']) { const ev = run.fs.book.events.find((e) => e.sport === sp) || R.bookEvent(run, sp); const ch = IX.beforeBet(run, ev, { name: sp }); if (ch) for (let s = 0; s < 600; s += 37) ch.draw(scr, s); }
ok(['kickball', 'globall', 'dribblehoops', 'gridiron'].flatMap((sp) => HL.classicsOf(sp, 3)).length > 0, 'the classics air from their footage');
ok(HL.RESIMS.n === before, `nothing played again after the floor opened (${HL.RESIMS.n - before}, ${HL.RESIMS.last})`);
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
console.log('ok, every game played once as its floor opens: kept cut down, its page and its plays\' footage kept, nothing played again');
