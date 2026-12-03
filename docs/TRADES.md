# Trick trades, the Offer, and the take

Two changes to how tricks move between bouts. **The Trick Trader trades**: a few named deals a floor, each asking for
specific tricks (from your Book, from the floor's foil packs, or from the Books of the Rollers at this floor's tables)
plus a fee, and handing back one better trick; and an **Offer**, one trick handed in for a choice of better ones,
dearer. **The take** after a bout: the winner goes through the loser's Pit chips, Book and dice and takes as many as
the loser's jacket has pockets. The two meet: a trick taken off a Roller can be the piece that finishes a trade.

Same checks as the other docs: **Auto** (`npm test`), **Tuner** (every number in Build mode, with a hover), **Game**
(on the floor). Same rule as everywhere: what is on offer comes from the run's seed and the floor, so a reload shows
the same trades.

## What the code does now

- **The Trader** (`content/shops.js` `trader`, DESIGN "Between bouts"): a shelf of one trick per class plus one
  generic (Excellent), restocks, foil packs by quality (five Mint tricks, one rarer print), sell or trash, the
  Membership Card and the Secret Shelf. Tricks are no longer upgraded; nothing turns lower tricks into a better one.
- **Quality** I–IV opens by floor; **print** is Basic, Foil (plays a quality up), Misprint or Reprint; **condition**
  (Gem Mint … Poor) sets only the sale price.
- **After a win** (`settle()` / `claimPrize()` in `run.js`, the prize box in `ui/prep.js`): the winnings, then one
  prize: bonus money (a quarter of the opponent's starting worth) with one die, or two dice, or one trick, each picked
  from a random few (three of their dice, two of their tricks). **After a loss**: the position, the wager and two
  random dice.
- **Jackets** have a style with pockets drawn on (`JACKET_CUT`), money found in the pocket (`purse`), but no pocket
  count that does anything (OPEN-QUESTIONS 4 asked about pocket limits).

## Stage T — Trick trades

| ID | Requirement | Check |
| --- | --- | --- |
| TR-1 | **A few trades a floor.** The Trader posts 1 to 3 trades on each floor (`trader.trades`, by floor; 3 on every floor by default, floor 1 included), made when the floor is made, from the seed. Each trade can be done once. They stay until you leave the floor; restocking the shelf does not change them. | Auto · Tuner |
| TR-2 | **A trade is specific.** Each names the trick it gives (the **prize**: a named trick, its quality and its print) and the 2 to 4 tricks it asks for, each by name, with the lowest quality it will take. Any print and any condition of the named trick will do (a Poor copy included). | Auto · Game |
| TR-3 | **Always up.** The prize is always better than what goes in: a higher quality than every trick asked for, or the same quality in a rarer print (Basic → Foil, Misprint or Reprint), or both. Never a trick asked for in the same trade. | Auto |
| TR-4 | **More in, more out, by steps.** How good the prize is follows how many tricks it asks for: **2** tricks: the same quality in a rarer print, or one quality up in Basic; **3** tricks: one quality up, maybe in a rarer print; **4** tricks: one quality up in a rarer print, and only rarely (`trader.leap`, 10%) two qualities up. A trade never asks two for a two-step leap (I → III). When a floor has more than one trade, they differ in size, so there is a cheaper and a better one. | Auto · Tuner |
| TR-5 | **Within the floor's reach.** The prize's quality is at most the floor's top quality (I on floor 1, IV on floor 4), except a 4-trick trade, which may reach one above (`trader.peek`). Floor 1's trades are therefore mostly trades for prints: Basic Commons in, a Foil, Misprint or Reprint Common out (and the odd Fine from a 4-trick trade). | Auto · Tuner |
| TR-6 | **Spread over three places.** Each trick asked for is drawn from one of: **your Book** (what you hold now), **the foil packs** the Trader stocks on this floor (their contents rolled when the floor is made, so a trade can point into a sealed pack), and **the Rollers' Books** at this floor's tables and its High Roller. A trade's tricks come from at least two of the three where it can; one you already hold is allowed, a whole trade already in hand is not aimed for. Weights per source in the tuner (`trader.sources`). | Auto · Tuner |
| TR-7 | **A fee that grows by floor.** On top of the tricks, a small fee: `trader.tradeFee` per floor (25 / 50 / 100 / 200¢ to start) × the prize's quality. Well under the shelf price of the prize. | Auto · Tuner |
| TR-8 | **The trade card.** Each trade is shown as the prize's full card with the tricks asked for beside it as list items, each marked **Held** (in your Book, ticked), **In a pack** (which set's pack), or **At a table** (which table's Roller, or the High Roller), the fee, and *Trade* lit only when every trick is held and the fee is in the purse. Hover any of them for its full card. | Game |
| TR-9 | **Which copy goes.** Condition is no factor in what a trade takes: where you hold more than one copy of a trick asked for, it takes the least valuable one (what it would sell for: a worn one before a fresh one, a Basic before a rarer print). No picker. | Auto |
| TR-10 | **Doing it.** *Trade* takes the tricks out of your Book and the fee from the purse, and puts the prize in your Book in Mint. The trade is marked done for the floor. It counts as a purchase for the Membership and punch cards. | Auto · Game |
| TR-11 | **The trades are seen elsewhere, once you have been to the Trader.** From your first visit to the Trader on a floor (not before): the floor lists the trades posted (T1, T2, T3, the prize and how many of its tricks you hold); every trick a posted trade asks for is ringed with its trades' numbers in your Book on the floor, in a Roller's Book (the table hover, TR-13, and across the table when you sit down), and in the take (TA-7). | Auto · Game |
| TR-13 | **A table on hover.** Pointing at a table whose Roller you can see (and the High Roller once open) holds up them as they will sit down, beside the table: their sign, jacket, drink and business card, how they stake their position (the chip formation), their six numbers, worth and rows, their Book (trade targets ringed, TR-11) and their dice, with the table's wager and when it opens underneath. | Game |
| TR-12 | **Gone is gone.** A trick asked for that is only in a Roller's Book at a table you can no longer play (the other of tables 2 and 3 once one is beaten) stays asked for; the trade card marks it *Out of reach*. It is not swapped out. | Auto · Game |

## Stage O — The Offer

| ID | Requirement | Check |
| --- | --- | --- |
| OF-1 | **One in, a choice out.** At the Trader, *Offer*: pick one trick from your Book, and the Trader lays out as many tricks for it as your **Charisma + Cunning + Conviction** come to (as the stat sheet shows them between bouts), at least 1 and at most `trader.offerMax` (6). Pick one; it replaces the trick handed in. | Auto · Game |
| OF-2 | **Better, and kin.** Every trick offered is one step better than the one handed in, by TR-4's 2-trick step (the same quality in a rarer print, or one quality up in Basic), within the floor's reach (TR-5), and of the same type (Investment, Insurance, Expense). No two offered are the same trick and print. | Auto |
| OF-3 | **Dearer than a trade.** The fee is `trader.offerFee` per floor (100 / 200 / 400 / 800¢ to start) × the offered quality, shown before you pick the trick. It is paid when you pick from what is laid out; backing out before then costs nothing and hands nothing in. | Auto · Tuner |
| OF-4 | **Once a floor** (`trader.offers`, 1 by default). The tricks laid out come from the seed, the trick handed in and the floor, so backing out and offering the same trick again lays out the same ones. | Auto · Tuner |

## Stage A — The take

| ID | Requirement | Check |
| --- | --- | --- |
| TA-1 | **Pockets.** Every jacket has a **pockets** number (Gear maker, `pockets` on each jacket in `JACKETS`): 2 by default, 1 and 0 allowed (and more, for a later jacket). Opponents' jackets have it too; a Roller with no jacket has 2. Shown in the jacket's hover and the Library (*Pockets: 2*). | Auto · Tuner |
| TA-2 | **The take replaces the prize.** After a won bout, once the winnings are counted, the winner takes up to as many of the loser's things as **the loser's jacket has pockets**. The prize choice (bonus money with a die / two dice / a trick) goes. | Auto · Game |
| TA-3 | **Everything they brought is on the table.** The take screen shows all of the loser's bout things at once, each open to hover and pick: **their chips in the Pit** (laid out as the Pit had them, chip for chip, with the bottomless pit's losses not among them), **their Book** (every trick, as list items, tapped or not, with print and condition), and **their dice** (each die as it is, material and upgrades). Nothing is hidden or sampled. | Auto · Game |
| TA-4 | **Pick, unpick, commit.** Click a thing to put it in a pocket (it lifts and a pocket fills on the jacket drawn at the side: *1 of 2*), click again to put it back. With every pocket full, the rest dim; unpicking frees one. *Take* commits and moves on; taking fewer than the pockets allow asks once (*Leave a pocket empty?*). Nothing is taken until *Take*. | Game |
| TA-5 | **What a taken thing becomes.** A trick goes into your Book as it was (quality, print, condition, wear); a die into your dice; a chip into your rack as the chip it is (a shop chip stays that chip; a plain chip is its ¢), on top of what the winnings already paid. | Auto |
| TA-6 | **No pockets, no take.** A loser in a 0-pocket jacket gives up nothing: the screen shows their things, says *No pockets*, and *Continue*. | Auto · Game |
| TA-7 | **The take and the trades.** In the take, any trick a posted trade asks for (TR-11) wears the trade's mark (*For Trade 2*), and a trick that would finish a trade says so (*Completes Trade 2*). After *Take*, a finished trade is flagged on the floor's HUD for the Trader. | Game |
| TA-8 | **Losing is the same rule the other way.** When you lose, the opponent takes up to as many of your things as **your** jacket has pockets, picked by the AI (what is worth most to it: its class's tricks, its dice size, its best chips), and the screen shows what went. This replaces the two random dice lost. | Auto · Game |
| TA-9 | **Every number in the tuner** (Gameplay tuner, Wagers): the default pockets, whether chips, tricks and dice can each be taken, and the AI's taste for each. | Tuner |

## Order of work

1. TA-1 (pockets on jackets) and the take (TA-2 – TA-6), since the trades lean on it.
2. The trades (TR-1 – TR-10), then their marks elsewhere (TR-11, TR-12, TA-7).
3. The Offer (OF-1 – OF-4), then the loser's side of the take (TA-8).

## Interpretations to confirm

1. **Whose pockets.** Read as the **loser's** jacket: it holds what can be taken, so a 0-pocket jacket is a defensive
   pick and a 2-pocket one a risk (TA-2, TA-8). The other reading: the winner's pockets are how much they can carry
   off.
2. **The take replaces the prize** (TA-2), bonus money included. Keep the bonus money on top of the take?
3. **Pit chips** taken come as the chips themselves on top of the winnings (TA-5), which already pay the fees the
   opponent lost. Is a taken chip meant to be its ¢ again (a double), or should it be the way to win back a
   **special** chip (a shop chip or a made one) only?
4. **Losing a bout costs your things too** (TA-8), in place of the two random dice. Or does the take only run on a win?
5. **"A rare type"** read as a rarer **print** (Foil, Misprint, Reprint), not a trick type (Investment, Insurance,
   Expense). Gem Mint stays a pack-only condition.
6. **Floor 1 has no Fine to give** under the floor-quality rule, so its trades are mostly prints, with `peek` letting a
   4-trick trade reach a Fine (TR-5).
7. **The Offer's count** uses Charisma + Cunning + Conviction as they stand between bouts (gear, food, the run), which
   can be 0 for a fresh Roller: floored at 1, capped at 6 (OF-1).
8. **Foil packs as a source** (TR-6): their contents are fixed when the floor is made so a trade can point into one;
   the trade card says which set's pack but not which of the packs of that set.

## As built (December 2026)

On main; `tests/trades.mjs` in `npm test`.

- **Trades** (`run.js`, "Trick trades and the Offer"): posted when the floor is made, from a generator of their own
  (seeded by the run and the floor, so the floor's other draws are unchanged and a reload shows the same trades). The
  floor's foil packs are **sealed** at the same time (`fs.packRolls`): the first pack of a set you open is the one a
  trade pointed into. Each trade: 2, 3 and 4 tricks on a floor with three (TR-1, TR-4); the step is taken from the best
  trick asked for, so a trade never leaps two qualities unless it asks for four (`leap`); a 4-trick trade may reach a
  quality above the floor (`peek`), which makes floor 1's big trade a Fine; a step with no room up is a rarer print
  (TR-3, TR-5). Sources weighted `srcBook` / `srcPack` / `srcTable`, the last trick from elsewhere if the rest share a
  place (TR-6). Fee `tradeFee` × the prize's quality (TR-7). The trade card shows the prize, each trick asked with
  *Held*, *In a Common set pack*, *Name's Book · table 2*, *High Roller* or *Out of reach* (TR-8, TR-12); the least
  valuable copy you hold goes, condition no factor (TR-9); the prize is Mint; no two trades give the same trick; a
  trade counts as a purchase (TR-10).
- **Marks** (TR-11), from the first visit to the Trader on a floor (`fs.traderSeen`): a *Trades posted* box above the
  word on the floor (T1–T3, the prize, *1 of 3 held*); tricks a trade asks for ringed gold with a *T2* tab in your Book,
  a Roller's Book on the table hover and across the table, and the take.
- **The table hover** (TR-13): pointing at a seen table (or the open High Roller) holds up the opponent panel beside
  it, with their six numbers, worth and rows, their dice, and the table's wager words at the foot (the pointer's
  own tooltip is left off those tables so it does not cover the panel).
- **The Offer**: *Offer* beside each trick in your Book at the Trader. It lays out Charisma + Cunning + Conviction
  tricks (at least 1, `offerMax` 6) of the same type, each a rarer print at its quality (for a Basic) or a quality up
  in Basic (within the floor), at `offerFee` × the quality taken; once a floor (`offers`) (OF-1 – OF-4).
- **The take**: every jacket has `pockets` (Gear maker; unset: the tuner's *The take → Pockets*, 2). After a won
  table or High Roller bout the result screen lays out the loser's Pit chips, whole Book and dice; click to pocket, click
  again to put back, the rest dim when the pockets are full, *Take* asks once before leaving a pocket empty. A trick a
  posted trade asks for says *For trade 2*, and *Completes trade 2* when, with what you hold and have pocketed, it would
  finish it (TA-1 – TA-7). Losing: the winner takes up to your pockets of your tricks and dice by its taste
  (`aiTricks`, `aiDice`), you keep one of each, and the result screen shows what went (TA-8). This replaces the old
  prize (bonus money and a die, two dice, or a trick) and the two random dice lost.
- Interpretations taken (from the list above): the **loser's** pockets; the take **replaces** the prize, the bonus
  money kept as a tuner number set to 0; a plain Pit chip pays its ¢ (a shop chip comes back as the chip); losing
  costs your things too; "rare" is a rarer print.
