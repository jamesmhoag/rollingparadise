# Grid Iron: why the offence is boom or bust, and the ends off their blocks (25 December)

Follow-up to docs/reports/grid-league-issues.md, on the owner's questions of 25 December.

## Data

- **The 35 league games** played on the forward run's game (`ee89b17`) from its final state (S25, three weeks). Each
  play keeps its first contact (where, when, who), its tackler, its throw (depth, placement, the man covering, the
  result) and the moves the game keeps, including each defender's escape from a block.
- **The current game with a probe:** 6 games on the local teams, with a hook in a scratch copy of the engine. At the
  runner's first contact it records:
  - every defender's engagements so far;
  - every blocker's job and engagement at that moment;
  - which defender each blocker was assigned at the snap.
  The current game differs from `ee89b17` only in the kicks.
- NFL figures here are unverified unless sourced.

## The ends off their blocks: never random by side, and the code is mirrored, but the formations aren't

- **Which way a rusher comes off a block is set by how he won the matchup** (PC-5, `landRush` in
  js/sport/gridsim.js):
  - speed: round the arc on the outside, past the passer's depth, then in;
  - agility: over the top (a swim) if he is already inside his man, otherwise a spin across;
  - power: straight through, driving his man back;
  - technique: off the block where it stood.
  - Which of these wins is the matchup's own pick, leaning to the rusher's strengths. An end's path before that is
    always the edge, round the outside of the man set against him.
- **All of it is by side relative to the passer or the ball:** the same code either way, no left or right in it.
- **The formations are never mirrored.** Every formation's spots (GK-21) are "positive: the strong side", and the
  engine never flips them. So the tight end, the back beside the passer in the gun, trips and the bunch are always on
  the offence's right.
  - The right side always has the extra blockers. The left tackle and left guard always face the open side.
  - The defence's base front is lopsided to match: its left end 4.9 yards out, its right end 5.6, outside the tight end.
  - Real offences flip their strength play by play (to the field, to the boundary, to the side of the play).
- **Who lines up there adds to it.** Each team's better end (0.704) and better tackle (0.579) are on the offence's left,
  against 0.677 and 0.540 on the right.
- **Both point the same way.** In the 35 games:

| | Left of the offence | Right of the offence |
|-|-|-|
| End's sacks | 111 | 51 |
| End's pressures | 279 | 143 |
| Tackle's sacks | 45 | 17 |
| Tackle's pressures | 91 | 41 |

## Defensive tackles: what the job is, and what we can measure

- **The job:** "strength in the run lanes, pushing the pocket" (GRIDIRON.md, the places table). Per play it is:
  - GM-9a: the man over the hole holding a double team;
  - GM-9e/v: holding his gap against the run;
  - GK-17b: the designed rush through his gap on a pass.
- **What we record against it:**
  - Pressures, sacks, tackles and tackles for loss: flat for twenty seasons.
  - Blocks are counted only on the blocker's line (won, lost, doubled). A defender's own line has no blocks.
  - The plays he is "in on" (for EPA) are the ones he finishes.
- **What we can't say from it:** whether he held his gap, how often he was doubled and held the double, or whether he
  freed a linebacker.

The owner's suggestion, a grade each play against each man's responsibility in the call, is written up for review in
docs/GRIDIRON-GRADES-PROPOSAL.md.

## Boom or bust

### Runs: stopped by men nobody blocked; the breakaways run on into empty space

| Gain | Share | First contact (median, yards) | Yards after contact (mean) | First contact by DL / LB / DB | Missed tackles (mean) |
|-|-|-|-|-|-|
| 0 or less | 20% | −0.7 | 0.0 | 42 / 50 / 7% | 0.44 |
| 1–3 | 40% | 0.5 | 1.3 | 21 / 71 / 9% | 0.54 |
| 4–9 | 27% | 3.9 | 2.3 | 19 / 39 / 43% | 0.57 |
| 10–19 | 7% | 8.6 | 4.0 | 8 / 15 / 77% | 0.74 |
| 20+ | 5% | 0.9 | 36.5 | 19 / 40 / 40% | 1.26 |

- **The busts:**
  - 60% of runs end within 3 yards. Half of the stuffs and 71% of the 1–3 yard runs are first hit by a linebacker.
  - The probe says how: 128 of the 145 linebackers who first hit the runner had never been engaged by a blocker on the
    play.
  - Only 5 of the 145 were any blocker's assigned man at the snap. The zone and climb blocks pick their men on the
    move, so this may only say the assignment isn't fixed at the snap.
- **The climbs don't get there.** At first contact (median 2.0 s after the snap), of the five linemen on those runs:
  - 319 were climbing and free, on nobody;
  - 130 were climbing but caught on a defensive lineman;
  - 89 were on a linebacker or a back.
  - The nearest blocker to the man who made first contact was 1.7 yards off (median).
  - Most of the line's second-level blocks haven't arrived when the linebacker fills.
- **The booms:**
  - The first man to hit the runner brings him down 79% of the time (DL 70%, LB 79%, DB 85%). When he doesn't, the run
    goes 3.3 yards more (median) but 9.5 on average, and 16% go 10 or more.
  - The 20+ yard runs are first hit near the line (0.9 yards) and go 36 yards after it, through 1.3 missed tackles.
  - Behind the first wave of the defence there is usually nobody close enough.
- **By concept** (0 or less / 10+): every concept has both tails.
  - counter: 39% / 4%
  - trap: 29% / 8%
  - duo: 27% / 12%
  - jet sweep: 12% / 24%

### Passes: the middle depth is the hard one; deep throws are as easy as intermediate and run free after the catch

| Depth thrown | Share | Caught | Broken up or tipped | Placed on the man | Yards after the catch (mean) |
|-|-|-|-|-|-|
| behind the line | 17% | 75% | 5% | 75% | 3.5 |
| 0–9 | 45% | 69% | 14% | 76% | 3.6 |
| 10–19 | 23% | 50% | 33% | 74% | 7.1 |
| 20+ | 15% | 52% | 26% | 67% | 11.3 |

- **Intermediate throws are broken up a third of the time;** deep ones are caught as often as intermediate. In the
  NFL deep throws are completed well below intermediate ones (unverified).
- **The cover man is as close on deep throws as intermediate:** 0.78 yards off against 0.62.
  - Linebackers were the covering man on 68 of 353 deep throws.
  - Against zone, deep throws were caught 57% of the time.
- **The 294 completions of 20+ yards averaged 25 yards in the air and 14.5 after the catch, with 0.1 missed tackles a
  play.** After a deep catch nobody is there to tackle him: the yards come from space, not broken tackles.
- **Most plain incompletions (no hand on the ball) are bad placements:** 166 of 232 were the passer losing his
  placement matchup ("rev", off the man).

### The common shape

Runs and passes share it:
- The first wave of the defence wins near the line, against blocks that haven't arrived and in a crowded middle depth.
- Once a runner or receiver is past it, the defence behind is too far away.
- The middle outcome, the 4–9 yard run and the completed 10–19 yard throw, is the one the engine produces least.

Nothing has been changed. Two leads to look at, if you want them looked at:
- The climb's timing against the linebacker's fill (GM-9a, GM-9v).
- The depth and angles of the safeties and corners behind the first wave, on runs and deep throws.
