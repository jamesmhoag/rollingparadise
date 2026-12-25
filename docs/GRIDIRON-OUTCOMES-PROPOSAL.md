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

## Questions

1. **Picks leaning to strengths (MX-9).** Keep them (a strong man plays his strength, so a league's results drift from
   the 25s), or pick evenly so the base shows through and the PAST only places within the ranges?
2. **Which tables first?** I'd start with the ones that decide the yards: the tackle (all three directions), the run
   block, the pass rush, the placement and the catch.
3. **The first ranges.** Should I draft them from NFL signals (yards after contact, YAC by depth, completion by depth)
   for you to set, or will you set them?
