# Effect value, Power and reach

Every chip gets an explicit **effect value**: a count of what it does, written on its definition, separate from its
worth in ¢. Power chips raise it. This doc sets the rule for what a chip's effect touches, how movers in one stack
behave, and how a chip that grows takes up more of the table.

Status (December 2026): everything marked **Decided** is built, except where a row says otherwise. **Play-test** rows
(growth in size) and **Open** rows wait on the questions at the end.

## The self rule

| ID | Requirement | Status |
| --- | --- | --- |
| SR-1 | **A chip's effect works on itself and on the other chips it reaches.** A guard protects its stack, itself included. A life cycle (Seed → Flower, a Tree growing, an Egg hatching) is an effect on itself only, and its growth rate is its effect value. | Built (Egg: a hatch step more per Power) |
| SR-2 | **A chip takes no effect from other chips of its own kind.** A Power chip doesn't raise another Power chip. | Built |
| SR-3 | **It can take its own type of effect from a chip of another kind.** A made chip whose action raises effect value can raise a Power chip, and that Power chip then lends more. | Built |
| SR-4 | **Same-kind chips scale the stack's effect by how many there are.** | Built (each chip counts) |
| SR-5 | **Power's base is 0.** A Power chip lends 1 to itself and to every other chip in its stack, but not to its twins. | Built |
| SR-6 | **Combinations merge.** Chips that complete each other must be touching, and they merge into one chip. | Built: Fib and Prime (as before); Bun, Hamburger, Bun now merge into one Burger chip |
| SR-7 | **Hits are strength, not effect value.** | Built |

## Effect value is not worth

| ID | Requirement | Status |
| --- | --- | --- |
| EV-1 | **Every chip states its effect value**: a count and what +1 does, or *none*, or *a switch*. Its hover shows it, with the Power its stack adds at the table. | Built (`EFFECT_VALUE` in js/data.js; `effectLine` in js/ui/parts.js) |
| EV-2 | **¢ is worth, not effect value.** | Built (worth chips state none) |
| EV-3 | **A chip with no effect value is valid.** Plain, gold, Big, Fib, Prime and Opportunity chips are worth chips. Clay, Little, Petal and Flower are strength chips. Power leaves them alone. | Built |
| EV-4 | **Power chips** raise every chip in the stack that is not a Power chip by 1 each, up to the Roller's stack height. Empower piles them up and spills; Press's bonus aims them. | Built |

Power now reaches every chip that counts something (bout.js `LIFTED`): Reducer, Rebound, Zap, Block and Counter (1¢
more absorbed each), Crown, Harmony, Absorption, Tesla, Uranium (a mutation more), Ward, Control, Lucky, Boosted,
Cheapened, Battery (one more instance to what is above it), Repeater, Forgetter, Mimic (a repeat more), Sprinkler,
Hive (a bee more a send), Egg (a hatch step more), Nest Egg (its payout once more), food (its bonus once more), and made
chips (what they were made with).

### The Reducer

| ID | Requirement | Status |
| --- | --- | --- |
| RD-1 | **The Reducer's effect value is how much it reduces.** +1 reduces by one more. | Built |
| RD-2 | **The reduction is temporary**: only while the Reducer is in the stack. | Built (on each fee as it lands; on worth each time Debt comes to take a chip) |
| RD-3 | **It can bring a value to 0, but no lower.** | Built |
| RD-4 | **Both, on both sides.** In any stack it is in, yours or your opponent's, a fee landing there is smaller and every chip there counts less worth when Debt comes to take it. Pierce goes through both. | Built (`reductionIn`) |

## Movers and the Anchor

| ID | Requirement | Status |
| --- | --- | --- |
| MV-1 | **The Anchor chip itself can't be moved**, by anything. | Built |
| MV-2 | **The Anchor stops consequential moves**: carried by a mover, pushed by a slide, swept by the Tornado, pulled by the Black Hole, reshuffled by a Correction. | Built |
| MV-3 | **The Anchor doesn't stop a direct move.** A creature or Scatter picks chips: an anchored stack no longer shelters, but the Anchor itself stays. A direct move out of an anchored stack takes only the chip picked. | Built |
| MV-4 | **Heli is a mover too**: the lifted end of the family, the Anchor the still one. | Built: an Anchor in its stack keeps a Heli-Chipter's stack on the ground |
| MV-5 | **A mover's effect value is how much it carries.** | Built (`carryMove`) |
| MV-6 | **Same-kind movers, same direction, move together.** | Built (its own kind rides free, and does not move again that turn) |
| MV-7 | **Same-kind movers, opposite directions, separate.** | Built: a kind with one way (or a way worked out from the same space) always goes together; a kind that picks its way at random (Jumping) rolls it for each, and one going another way stays behind with what lies on it (`sameWay`) |
| MV-8 | **Chips on top ride with a mover**, except what an Anchor holds. | Built |
| MV-9 | **Movers of different kinds resolve from the bottom up.** | Built (made chips work bottom first) |

## Size and reach

| ID | Requirement | Status |
| --- | --- | --- |
| SZ-1 – SZ-3, SZ-6 | **Switch chips grow to a flat 2×2.** A resist (Burn, Frost, Shock, Acid, Corrupt, Poison, Boom) or Transpara with Power in its stack covers a 2×2 laid inward from its space, and works on every stack under it. Binary: one size up, however much Power. Only where all four spaces are free of Holes, big chips and other flat chips. A made chip reaching its own stack grows the same way. | Built for play (`grows`, `grownAt`; the chip is still drawn in its own stack) |
| SZ-5 | **Lane and column chips widen** to the next lane or column inward with Power in their stack. | Built for play (made chips' lane and column reach) |
| SZ-7 | **Whole-position chips** grow by count only. | Built (nothing to grow) |
| SZ-8 | **A grown chip may lie across the Bet/Stake line.** | Built (the 2×2 goes inward wherever that is) |
| SZ-4 | **The ring chips reach a flat 2×2 laid inward.** Harmony, Absorption and Uranium work on their own stack and the three toward the middle of the position (`inward()`), not the 8 around them. | Built (the reach; the chip is still drawn in its own stack) |
| ST-1 | **It slides off, else it falls.** A chip pushed or carried onto a space where it can't sit goes to the nearest space that takes it (closest ring first, never back where it came from); with nowhere to go, it falls in the Pit, a chip with a value going in as a fee. For now: play it and see. | Built (`slideOff`, for what a mover carries) |

**Pointing at a stack outlines what it reaches** beyond itself (`coverOf`): a ring chip's flat 2×2, a switch chip grown
with Power, a made chip's reach with its lane or column widened. The chips themselves are still drawn in their own
stacks.

**Big chips into the Pit** sit behind a tuner switch (Gameplay tuner → Pit → *Big chips falling in*): *One spot, as it
is* (the default, as before), *Its 2×2 footprint* (it stands on a 2×2 block of the Pit's spots, drawn across them; one
spot when no block has room) or *Breaks into its worth* in basic chips. A chip on a footprint is counted on all four
spots for room; a slide inside the Pit still moves it by its own spot.

**Decided 3 December:** the Sprinkler gets one more shot per Power (as built). The Chip maker's *Chips of its own type*
reach stays: it will be used soon.

## Questions to confirm

None open.
