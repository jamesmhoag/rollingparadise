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

## Follow-up (25 December): tackles, the short game, YAC, placement, the linebackers deep

Same 35 league games, plus 12 probe games on the current game recording each miss's distance, the target's route and
the covering man's job.

### Runs

**Where he is met:** 0.6 yards past the line (median). Spread of first-contact points:

| | Behind the line | 0–2 yards | 2–5 yards | 5+ yards |
|-|-|-|-|-|
| Share of runs | 26% | 46% | 13% | 15% |

The 10th to 90th percentile runs from −1.5 to 7.0 yards.

**When the first man brings him down (79%):**
- Yards after contact, 10th / 25th / 50th / 75th / 90th percentile: −0.4 / 0.1 / 0.7 / 1.8 / 2.7 (mean 1.0).
- 24% gain nothing after the hit; 22% fall forward 2 or more.

**The play-ending tackle by kind (GM-10c)**, with the mean yards after first contact:

| Kind | Tackles | Yards after first contact |
|-|-|-|
| sure (clean, head on) | 303 | 0.9 |
| pile, ended by the whistle | 273 | 1.0 |
| from the side or behind | 248 | 2.2 |
| standard head-on, not clean | 195 | 1.2 |
| tripped | 181 | 1.3 |
| diving at the legs | 174 | 5.6 |

- The third kind in GM-10c, the weak tackle with the runner's own men in it, isn't recorded on the tackle's move, so
  it can't be counted from the saved games.
- Dives are the one kind as often by a later man as the first: 86 by the first man, 88 by a later one.

### Passes

| Air yards | Share | Caught | Defended | YAC a catch, mean (median) | Yards a throw | Moved the chains |
|-|-|-|-|-|-|-|
| behind | 17% | 75% | 7% | 3.5 (2.0) | 2.6 | 12% |
| 0–2 | 26% | 76% | 10% | 3.5 (2.8) | 3.8 | 14% |
| 3–5 | 11% | 66% | 20% | 3.2 (2.3) | 4.7 | 19% |
| 6–9 | 8% | 52% | 36% | 3.8 (2.3) | 6.4 | 38% |
| 10–14 | 16% | 51% | 38% | 6.2 (2.6) | 9.1 | 48% |
| 15–19 | 7% | 49% | 34% | 8.7 (2.4) | 13.0 | 48% |
| 20+ | 15% | 52% | 29% | 11.1 (4.6) | 22.8 | 51% |

**The short game:**
- 54% of throws are 5 air yards or less. They are caught 66–76% of the time but move the chains only 12–19% of the
  time.
- From 6 yards out the catch rate falls to 49–52% and stays there however deep the ball goes, with 29–38% defended.

**YAC:**
- 5.1 a catch in these games (median 2.6); 5.86 over S24.
- The deep mean, 11.1, comes from a few long runs after the catch: its median is 4.6.
- S24's yards a reception were 12.75, against the NFL's 10.92 in 2024 (NFL.com team receiving totals). The NFL's YAC a
  reception isn't on that page; "about 5" is unverified.

**Placement (GM-28):**
- The placement matchup against the cover went 14% won, 60% nothing in it, 5% held, 21% lost.
- 23% of throws were off the man (lost, or hurried). The miss distance is the receiver's top speed × the air time ×
  the margin. Median 0.6 yards, 90th percentile 4.6; deep throws 3.7 at the median.
- A miss goes toward the cover who read it, or, hurried, by the move.
- **The receiver's correction:** he always runs to where the ball is going (`adjust`). Whether he gets there is his
  ground in its air time: the median throw needed 6.6 yards of him and he could make 7.6. On 23% of throws he couldn't
  make it, and 55% of those were caught anyway.
- Caught when off the man:

| Air yards | Caught anyway | Picked |
|-|-|-|
| short | 52–54% | – |
| 6–9 | 7% | 7% |
| 10–19 | 22% | 16% |
| 20+ | 24% | – |

  On the man: 71%.

**The linebackers on deep throws:** 19 of 141 throws of 20+ air yards.
- 7 were in man on a WR who was his man, running a seam, wheel, corner or go. The matchup put a backer on a receiver.
- 12 were in zone: the man nearest the ball was a backer dropping, not his man (seams, posts, corners, slants carried
  deep).
- They were real deep throws. Of the 106 completions of 20+ yards, 71 were thrown 20+ in the air, 28 from 10–19 with
  YAC, and 7 from under 10.

## Follow-up 2 (25 December): the tackle table, YAC in full, the passer's error, the man matching

### Tackles: the tackler's move against the runner's counter

From 2,854 tackle matchup steps in 12 probe games on the current game. "Yards" are from that step to the end of the
play.

| Tackler's move vs runner's counter | Steps | Tackler wins / holds / nothing / runner wins | Yards after, mean (median, 90th percentile) |
|-|-|-|-|
| big hit vs sprint | 357 | 0 / 46 / 54 / 0% | 1.4 (0.2, 2.7) |
| dive at the legs vs sprint | 331 | 100 / 0 / 0 / 0% | 1.4 (0.1, 2.4) |
| big hit vs spin | 266 | 26 / 25 / 32 / 17% | 2.2 (0.0, 3.5) |
| strip vs spin | 261 | 100 / 0 / 0 / 0% | 1.7 (1.3, 2.5) |
| strip vs sprint | 252 | 0 / 56 / 44 / 0% | 2.9 (0.0, 5.4) |
| dive at the legs vs spin | 224 | 0 / 29 / 71 / 0% | 1.9 (0.1, 2.4) |
| big hit vs stiff arm | 179 | 100 / 0 / 0 / 0% | −0.5 (0.0, 0.9) |
| dive at the legs vs stiff arm | 174 | 0 / 22 / 78 / 0% | 1.1 (0.1, 2.5) |
| big hit vs cut | 130 | 0 / 13 / 87 / 0% | 2.0 (0.2, 2.7) |
| strip vs stiff arm | 126 | 17 / 10 / 32 / 42% | 5.7 (0.6, 7.2) |
| wrap vs spin | 117 | 0 / 61 / 39 / 0% | 4.2 (0.1, 4.5) |
| strip vs cut | 109 | 0 / 10 / 90 / 0% | 2.2 (0.0, 2.8) |
| wrap vs sprint | 104 | 12 / 20 / 12 / 57% | 2.7 (0.3, 5.0) |
| dive at the legs vs cut | 102 | 51 / 7 / 36 / 6% | −0.1 (0.0, 2.5) |
| wrap vs stiff arm | 68 | 0 / 47 / 53 / 0% | 0.9 (0.0, 1.7) |
| wrap vs cut | 54 | 100 / 0 / 0 / 0% | 0.0 (0.0, 2.4) |

By result alone:

| Result | Yards after, mean (25th / median / 75th / 90th) |
|-|-|
| tackler wins | 0.9 (0.0 / 0.0 / 1.9 / 2.4) |
| holds | 2.5 (−0.1 / 0.1 / 1.7 / 4.2) |
| nothing in it | 1.6 (−0.3 / 0.1 / 0.7 / 2.6) |
| runner wins | 7.0 (0.1 / 1.5 / 4.7 / 19.6) |

- **Most pairs come out the same way every time** (100% or 0% wins). The table's play against its counter fixes the
  result; the margin only decides hold against nothing.
- **Except where the runner wins, the yards after are 0–3 at the 90th percentile.** The ground a result gives is
  narrow.
- The "tripped" count in the first follow-up was a result flag (the ankle trip), not a move, so it double-counted the
  dives. This table is by action.

### YAC by air depth, in full

35 league games.

| Air yards | Catches | YAC mean | 10th | 25th | Median | 75th | 90th | Max | 0 or less | 5+ | 10+ | 20+ |
|-|-|-|-|-|-|-|-|-|-|-|-|-|
| behind | 306 | 3.8 | −1.0 | 0.0 | 2.0 | 6.0 | 11.0 | 59 | 30% | 31% | 12% | 3% |
| 0–2 | 466 | 3.6 | 0.2 | 1.3 | 2.8 | 4.6 | 7.4 | 60 | 7% | 21% | 5% | 0% |
| 3–5 | 166 | 3.2 | −0.3 | 0.0 | 2.3 | 4.4 | 8.0 | 42 | 26% | 23% | 5% | 2% |
| 6–9 | 103 | 4.0 | −0.2 | 0.8 | 2.3 | 4.5 | 9.7 | 33 | 14% | 23% | 10% | 2% |
| 10–14 | 190 | 6.2 | 0.0 | 0.8 | 2.6 | 5.7 | 16.3 | 69 | 15% | 32% | 17% | 8% |
| 15–19 | 86 | 8.7 | −0.2 | 0.5 | 1.9 | 7.0 | 31.9 | 67 | 16% | 37% | 21% | 13% |
| 20+ | 181 | 10.7 | 0.0 | 0.8 | 4.6 | 16.9 | 31.3 | 68 | 10% | 48% | 35% | 22% |
| all | 1,498 | 5.1 | −0.2 | 0.8 | 2.7 | 5.6 | 12.4 | | | | | |

- S24 season lines: 12.75 yards a reception, 5.86 of them after the catch.
- NFL 2024 team totals: 10.92 yards a reception (NFL.com). The NFL's player receiving page (with YAC a reception) was
  not reachable from here.

### The passer's error range (GM-28)

- **Won placement:** where he aimed.
- **Nothing in it or held:** moved by at most 1.5 yards (`placeEdge` 4 × the margin), away from the cover or toward
  him.
- **Lost, or hurried:** off by the receiver's top speed × the air time × the margin.
  - The margin is 0.05–0.6 when lost (the cover's number over his), 0.6 when hurried.
  - A star arm's miss is 25% smaller.
  - The miss goes toward the cover who read it, or, hurried, in the direction of the losing move.
- **The most it can be:** about 0.6 × 9 yd/s × the air time. That is 3.8 yards on a 0.7 s throw, 5.4 at 1.0 s, 8.1 at
  1.5 s and 10.8 at 2.0 s.

Measured in 12 games (852 throws, 23% off):

| Air yards | Throws | Off | Miss median | 90th | Max | Air time (median) |
|-|-|-|-|-|-|-|
| behind | 160 | 27 | 0.4 | 0.6 | 1.9 | 0.7 s |
| 0–5 | 310 | 56 | 0.4 | 2.6 | 6.5 | 0.8 s |
| 6–9 | 64 | 14 | 0.4 | 2.1 | 2.3 | 0.9 s |
| 10–14 | 130 | 39 | 1.2 | 3.8 | 5.4 | 1.1 s |
| 15–19 | 47 | 11 | 0.7 | 2.8 | 3.0 | 1.3 s |
| 20–29 | 71 | 16 | 2.2 | 4.0 | 6.2 | 1.6 s |
| 30+ | 70 | 29 | 4.6 | 6.4 | 7.5 | 2.0 s |

### Linebackers in man on receivers: the matching is by slot, not by personnel

- **A designed defence's man jobs are fixed pairs**, defender n on offensive slot k (`ddesign.jobs`). Who stands in a
  slot changes with the offence's personnel: slot 4 is a wide receiver in 11 personnel and a tight end in 12. Nothing
  re-pairs by who is there.
- **The swap that keeps a man on his own side only trades two men of the same position**, so a corner never trades with
  a linebacker.
- **The package rule (GK-46) keeps the base 4-3 on against three receivers on early downs.**

In 624 man-coverage snaps:

| Offence vs defence | Snaps | Snaps with a LB in man on a WR |
|-|-|-|
| 3 WR vs 4 DB, 3 LB | 256 | 60% (OLB on a WR 128 times, OLB on the back 283) |
| 4 WR vs 5 DB, 2 LB | 94 | 63% (MLB on a WR 53 times) |
| 3 WR vs 5 DB, 2 LB | 96 | 20% |
| 2 WR vs 4 DB, 3 LB | 54 | 2% |

With enough DBs on the field the backer still gets a receiver, because the slot he is paired with holds one.
