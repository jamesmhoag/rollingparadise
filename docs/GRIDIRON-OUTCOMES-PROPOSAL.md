# Grid Iron: base tables, and outcomes designed as effects with ranges (proposal for review, 25 December)

## The owner's direction (25 December)

- Every table is the base pattern: by design a quarter won, a quarter held, a quarter escaped (nothing in it), a
  quarter countered.
- An outcome is moved by designing its effect and its range, and by how the PAST comparison places the result in that
  range. The matchup's table is changed only when the set of outcomes itself must be controlled.
- The yards are the outcome, decided by what the result is: down where he is, another roll to get out, or a range of
  forward progress. Each of these is moved between its stated value and something else by the PAST comparison. Whether
  he was tackled is a yes or no, not a long interaction of physics.

## What is there now (checked 25 December)

- **12 of the 50 Grid Iron tables are not the base pattern** (js/content/gridmatch.js): runblock, passrush, tackle,
  tackleSide, tackleBehind, tackleTripped, duress, balance, sack, ball, place and call.
  - The tackle table has no counter on the Hit or the Dive (`pow: 'LEEE'`, `spd: 'EELE'`, "a square hit and a dive at
    the legs cannot be counter-punched").
  - From the side or behind, nothing counters at all.
  - So in 3,073 tackle steps the runner won 6%, against the base's 25%.
- **Picks lean to a man's best trait (MX-9, `pickSharp` 3).**
  - Tacklers picked the Hit 32%, the Dive 30%, the Strip 26% and the Wrap 12%.
  - Runners picked the Sprint 36%, the Spin 31%, the Stiff arm 19% and the Cut 14%.
  - So even a base table doesn't come out 25/25/25/25 across a league. It does for evenly matched men picking evenly
    (MX-7).
- **Each cell is one relation by design** (a play and a counter: won, countered or escaped). The 25s are across the
  sixteen cells. The tackles came out:

| Won | Held | Nothing in it | Countered |
|-|-|-|-|
| 35% | 23% | 37% | 6% |

- **The yards after a tackle's result don't come from a designed range.** They come from the engine's motion and its
  fall forward. A won tackle fell him forward by his length × the edge, a hit not at all, a dive by his momentum. So
  every result except the runner's win ended within 0–3 yards (90th percentile), and the runner's win ran on by open
  field (mean 7.0, 90th percentile 19.6).

## Requirements

| ID | Requirement | Check |
| --- | --- | --- |
| OT-1 | **Every table at the base pattern** (MX-7): the 12 above are set back to it. A table leaves the base only where the owner names an outcome set that must be controlled, and the file says why. | Auto |
| OT-2 | **Every result has a designed effect and a range.** For each table, each result (won, held, nothing in it, countered) says what happens and over what range. A tackle: won, down there, falling forward 0 … X yards; held, wrapped and a second roll, a yard or two of progress each; nothing in it, he slips it and goes on with his speed cut by a range; countered, free, the tackler beaten or on the grass. The same for a run block, a pass rush, a placement, a catch, a route's release. | Auto |
| OT-3 | **The PAST comparison places the result in its range.** The margin between the two men's numbers on the traits in play picks where in the range it lands: a stronger runner's fall forward toward the top, a stronger tackler's toward the bottom (MX-9, MX-13). | Auto |
| OT-4 | **The effects and ranges are data in the tuner**, beside each table (MX-21), so an outcome is tuned there and not in the engine's code. | Auto |
| OT-5 | **Measured, not chased** (MX-12): the report prints each table's results (won, held, nothing in it, countered) across the league, and each effect's yards against the NFL's signals (yards before and after contact, YAC by depth, completion by depth). | Report |

## The owner's answers (25 December, afternoon)

1. **"Can't be countered" means the defender has no counter to play against it, not a cell with no counter in it.**
   A table where one play can't be countered leaves that counter out of the defender's options. He picks evenly from
   the three he has, and the attacker still picks evenly from all four, his uncounterable play no more often than the
   others. (Today's tackle rows with no counter only turn a quarter's chance of the runner winning into the escape's
   half.)
2. **Picks are random: each of the four equally likely.** Leaning toward a man's strengths (MX-9 as written, "each
   side picks toward the plays its numbers are good at", `pickSharp` 3) goes. Tendencies, and studying them, would be
   their own system, defined and built when wanted.
3. **The yards after a tackle start at 0, never negative.** A negative is a systemic problem. 19% of tackle steps
   ended with the runner behind where that step met him (5th percentile −0.9 yards). The two rules that put him there
   are:
   - GM-10e: a big hit stops him or drives him back, `gPow`.
   - The wrap's ground going by power a step at a time.
   (A tackle's yards are its own, not the play's gain: the tackle can be behind or beyond the line.)
4. **The run's range looks right.** What's off is how often it ends at the line. The suspicion is the offensive line:
   see "The line at the second level" below.

| ID | Requirement | Check |
| --- | --- | --- |
| OT-6 | **Even picks** (replacing MX-9's lean): each side picks each of its options with the same chance; the PAST comparison acts only where MX-9 says the numbers are set against each other (opposite traits) and in placing a result within its range (OT-3). | Auto |
| OT-7 | **A play with no counter** is made by leaving that counter out of the defender's options (three, picked evenly), never by a cell without a counter. | Auto |
| OT-8 | **A tackle's yards start at 0**: every tackle result's range is 0 or forward from where it met him; the driven-back hit and the wrap's push backward go. | Auto |

## The line at the second level (16 probe games, 639 runs by a back, 25 December)

**How many linebackers a blocker had engaged before the runner was first met:**

| Linebackers engaged | Runs | Met at (median) | Gain median | Gain mean | 4+ yards |
|-|-|-|-|-|-|
| 0 | 32% | 0.3 | 1.1 | 1.8 | 14% |
| 1 | 29% | 0.5 | 1.7 | 3.8 | 23% |
| 2 | 23% | 0.7 | 2.4 | 4.9 | 36% |
| 3 | 16% | 2.9 | 4.5 | 8.8 | 52% |

- A linebacker made the first contact on 59% of runs. At that moment a median of one climbing lineman was free, on
  nobody.
- The run's outcome follows the line's work at the second level step by step. In a third of runs no linebacker is
  touched, and those runs gain a median 1.1 yards.

**The first tackle:**
- The first man brought him down on 88% of runs. When a second man was needed (12%), the run went a median 1.7 yards
  past the first contact, mean 5.0, 90th percentile 6.8, 9% 10 or more.
- **What got him away** (the first tackler's last step, how often another man was needed, the yards past contact then):

| First tackler's last step | Got away | Yards past contact |
|-|-|-|
| wrap vs sprint, countered | 70% of 37 | 5.4 |
| strip vs stiff arm, countered | 61% of 38 | 5.4 |
| hit vs spin, countered | 77% of 13 | 7.0 |
| strip vs sprint, nothing in it | 29% of 14 | 7.3 |
| strip vs cut, nothing in it | 21% of 14 | 2.5 |
| dive vs sprint, tackler won | 2% of 133 | – |
| strip vs spin, hit vs stiff arm, dive vs cut, won | 0% | – |

  Getting away is almost only the countered cells, and the tackle table has fewer of them than the base (OT-1).

## Questions

1. With OT-6 and OT-7, should I go ahead with OT-1 … OT-8 (base tables, effects and ranges, even picks, no negative
   tackle yards), starting with the tackle, the run block and the climb?
2. The first ranges: drafted from NFL signals for you to set, or set by you?

## Done: OT-6, even picks (25 December)

The owner: "the is no LEAN on roll. the only lean I ever approved or required was in what PLAYs are in each playcall."
OT-6 is built. The rest of OT-1 … OT-8 is not.

What changed in the code:

- `js/sport/matchup.js` `roll()`: each side picks one of its options with `rng.int`, every option as likely. `sharp`
  and `lean` are gone. A new `out` option lists traits not open to the engager in the moment (a man on the grass has no
  hit or sprint); he picks evenly from the rest. That replaces the grounded runner's lean of 0 on power and speed.
- `js/sport/gridsim.js`: removed every lean fed into the roll. That covers the style lean (GM-21, `styled`), the
  blocker's lean by how he is moving (`blockLean`), two rams' power, the press, ride and release leans on routes, the
  dive's speed lean, and the late-strip lean (GK-6). The other weighted move picks are now uniform too: `pick()`, used
  by the trip, the carry and the pickup, and a double team's second man.
- `js/sport/kbplay.js`: the kickball roll no longer passes `sharp`. Globall's rolls never passed a lean, and they are
  even now through `roll()`.
- The settings `pickSharp` (Grid Iron and kickball), `styleLean` and `stripLate` are removed from the tuner, along
  with their text.
- Docs: MX-7 and MX-9 (`docs/MATCHUPS.md`), and GM-2, GM-21 and GK-6 (`docs/GRIDIRON.md`).
- Test: MX-9's "each side picks toward what it is good at" is replaced by MX-7. It checks that a lopsided man picks
  each option a quarter of the time, and an option not open to him is never picked.

What is still weighted:

- The play call's sheet (the approved lean).
- Kickball's pitch: the roller's approach, aim, pace and delivery (`kickball.js` lines 82–86). That isn't a matchup
  roll, so I left it.

Measured: 30 Grid Iron games, the same seeds, every roll counted, before and after.

| | Before | After |
|-|-|-|
| Rolls | 362,409 | 345,465 |
| Engager's pick (pow / agi / spd / tec) | 38.6 / 23.8 / 23.8 / 13.8% | 25.1 / 25.0 / 24.9 / 25.0% |
| Engaged's pick (pow / agi / spd / tec) | 32.9 / 22.9 / 25.2 / 19.0% | 25.0 / 24.8 / 25.1 / 25.1% |
| Outcome (win / escape / counter) | 31.6 / 53.3 / 15.1% | 26.2 / 56.6 / 17.2% |
| Run yards a carry (median) | 4.46 (2.0) | 5.10 (2.0) |
| Runs lost yards / 10+ | 10% / 10% | 10% / 12% |
| Completion | 64.3% | 62.2% |
| Passing yards an attempt | 7.61 | 7.75 |
| Sacks a game | 7.3 | 7.8 |
| Interceptions a game | 2.30 | 2.33 |

The outcome split is still not 25/50/25, for two reasons. The non-basic tables (the 12 listed above) are a decision
for OT-1. MX-9's opposite-trait shift is the other.
