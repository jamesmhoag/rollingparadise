# Coupons, memberships and the Dice Shop shelf

Discount cards are gone. In their place are coupons, each good for one specific product at one shop. Shop
discounts now come only with that shop's membership. The Dice Shop stocks the same shelf on every floor, rolled
fresh each time. Built 3 December 2026. **Auto** means `npm test` checks it (`tests/coupons.mjs`, `tests/round18.mjs`,
`tests/tuner.mjs`).

## Coupons and memberships

| ID | Requirement | Check |
| --- | --- | --- |
| CP-1 | No discount cards. The five old ones are retired (`RETIRED_CARDS`): an old save loses them, and the Build-mode design of the Diesmith's card carries over to its coupon. | Auto |
| CP-2 | A coupon (`kind: 'coupon'`, `shop`, `item`) is exchanged at its shop for the one item it names. That item costs nothing there, and buying it spends the coupon. An item can be a drink, a chip, a die size (`'d6'`: a die at the Dice Shop, or a cast of that size at the Diesmith), a trick, or `'pack:Q'` (a foil pack). | Auto |
| CP-3 | Coupons ride in the wallet's ticket fold (`run.coupons`), beside the Sports Book tickets. They never take a card slot. The fold holds as many coupons as it holds tickets (the wallet's `tickets`), and coupons do not take a ticket's place. | Auto |
| CP-4 | Starter coupons (`starter: true`): two go into the fold at the start of a run. Starter cards still fill the card slots, but no card is a starter now. | Auto |
| CP-5 | The Dodgy Corner can find coupons (their `corner` weight), but only when the fold has room. Developer mode's search-again takes a found coupon back. | Auto |
| CP-6 | Shops show a coupon item's price as **Coupon**, and the news says when one is exchanged. A full punch card goes before a coupon, so the coupon is kept. Developer mode's free purchases never spend a coupon. | Auto · Game |
| CP-7 | The Coat Check shows the fold's coupons (*Ticket fold: n/cap*). Clicking one twice throws it away. | Game |
| CP-8 | A shop's discount comes only from its membership (`pct`). Every shop has a membership (10% off, its stock open a floor early, earned by buying 5 there on one floor). The Lounge has a stock membership now (`membership_lounge`); the Paradise Lounge membership made in Build mode moved onto that id, at 10%, and old saves carry it over. | Auto |
| CP-9 | Build mode Cards: **+ Coupon** makes a coupon. Its fields are the shop and what it is exchanged for. Percent off is now a membership field only. | Game |

The shipped coupons are Foil Pack (Trick Trader, starter), Soda Pop (Lounge, starter), d6 Cast (Diesmith, starter in
stock content, switched off in the shipped overrides as the old card was), Dice Shop d6 (corner) and Red Chip
(Chip Exchange, corner).

## The Dice Shop shelf (`SHOPS.dice`)

| ID | Requirement | Check |
| --- | --- | --- |
| DS-1 | Basic: one d4, one d6 and one d8. One is Plastic, one Glass and one Metal, so all three materials are always on the shelf (shuffled each floor). 10 of each. | Auto |
| DS-2 | Complex: one die, a d10, d12 or d20, in a random basic material. 5 in stock. | Auto |
| DS-3 | Coloured: two dice of one size (d4, d6 or d8) in one basic material that is not the complex die's. Each is dyed a different primary colour (red, blue, yellow). 3 of each. The dye plays on the die the way a forge plays it (one face moved), and the die keeps its dye when bought. | Auto |
| DS-4 | Mixed: one die of any size open on the floor, in Swirling, Glimmering or Sparkling. 3 in stock. | Auto |
| DS-5 | Floor variations: a size is sold from its `DICE_SHOP.from` floor (a d10 from floor 1, a d12 from 2, a d20 from 3; a Dice Shop membership opens them a floor sooner). This changes which complex and mixed sizes can appear. Prices rise with `priceMult` by floor. Every count and stock is a per-floor list in Build mode's Shops section. | Auto |
| DS-6 | Bone dice are no longer on the shelf by default (`bone: [0,0,0,0]`). Set a floor's count to list them again. | Auto |
| DS-7 | Prices: `DICE_SHOP.base[size] × mat[material] (+ the dye's price) × priceMult`. The d10 is 110¢ and the mixed materials are ×2.5. | Auto |

## Decisions made without the designer

- **Coupons in the fold.** Coupons have room of their own (as many as the wallet's tickets) and don't share it with
  bets. That way the starter coupons can't block the Sports Book.
- **Coupons are used automatically.** Buying a coupon's item uses the coupon. No separate "exchange" button.
- **Mixed dice have plain faces.** They are made of the complex material (so they can melt toward a Diamond), but
  the mix's cast effect is not on them.
- **The d10** is sold in the Dice Shop but is still not cast by the Diesmith (`COMPLEXITY` is unchanged).
