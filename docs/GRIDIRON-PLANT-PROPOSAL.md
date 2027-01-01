# Grid Iron: setting the feet before the throw (proposal, 31 December)

The owner, after the throwing-on-the-move check:

> "is there a behavior where a quarterback tries to plant their feet before they throw? … if their pocket is empty, then
> they would plant first and throw. And the planting is an action that has time derived by … their agility … quarterbacks
> that run well also should be able to pass on the run better … use the system that exists to do that rather than just
> some weird fake it numbers."

## How it works now (the code, and 80 games measured)

- **No plant before the throw.** When a read says "throw to him", the passer readies the throw (`ready`, gridsim.js
  line 1810): a wind-up of `0.3 × (1 − his reading power)` seconds. During it the passer code returns without moving him
  (line 1704). He keeps whatever speed he had (from a slide, a step up, a drift) and lets it go moving.
- **The only plant is at the end of the drop** (GM-33c, GM-33d). He pulls up at his depth, by the motion model's plant,
  which comes from his agility (GM-40). After that, every slide and step away from pressure leaves him moving. Nothing
  brings him to a stop again before he throws.
- **Measured** (80 local games on the current game, 5,407 throws):
  - 48% of throws are made moving (1 yd/s or more). That matches the 160-game read: 50% set, 50% moving.
  - Of the moving throws, 65% are **in the pocket** and 35% out of it.
  - Of those in the pocket, **75% had no free defender within 3 yards** when he let go (median 3.9 yards; a set throw's
    is 5.8).
  - Half of them were already moving when he decided to throw, and the wind-up was short (median 0.1 s). There was no
    moment in which he could have planted.

So most throws on the move are made in a clean pocket, by a passer who simply never stops. That's the missing behaviour.

*(A correction to the last report: the 22% was set throws' placement-lost rate, the lowest. Set throws are about half of
all throws.)*

## Proposal

**GM-28g set the feet.** When his read says throw, the passer sets his feet first, unless he can't afford to. Everything
comes from systems that already exist. Nothing changes a number.

1. **The plant is movement, not a modifier.** Readying the throw, he means to stop where he is. He decelerates through
   the motion model's plant (GM-40: the turn and the plant are his agility's, getting going his power's), exactly as he
   pulls up at the end of his drop.
   - How long it takes is how long his own body takes to come down from his speed below `moveAt`. A drift is a step to
     stop; a full run takes longer.
   - The wind-up runs alongside it. The ball goes when both are done.
2. **Which body stops him is his skill in the moment** (MX-2, `JOB_SKILL`):
   - in the pocket (`drop`), his passing skill's agility and power;
   - out of the pocket (`scramble`), his **running** skill's.

   So a passer who runs well plants and squares up faster on the move, and throws set more often. This is the owner's
   "quarterbacks that run well … pass on the run better", through the plant, not a bonus.
3. **Whether he can afford it** is a race the engine already runs (PE-1 and GM-13's chasers): the nearest free man
   after him against his time to stop and throw.
   - He would be set and throw before the man gets to him: he plants.
   - He wouldn't: he throws as he is, on the move, off `placeMove` (GM-28f).

   This is the owner's "sometimes you just can't, so you do your best".
4. **Nothing else changes.** Not the set throw's table, not its numbers, not the completion rate of set throws. If set
   throws should be a little better, that's a separate question for the `place` table.

**What to expect, not a target:**
- Many more set throws in a clean pocket (most of the 65% in-pocket moving throws).
- On-the-move throws left mostly where they belong: out of the pocket, and with a man on him.
- Mobile passers throwing set more often on the run than slow ones.
- The wind-up gets a little longer for a drifting passer, so the rush has a little more time. That's the cost of planting.

**To check:**
- An automated test that a passer readying a throw with no man near him throws set.
- That out of the pocket a better running agility gets set sooner (the same seeds, his running agility swapped).
- 160 local games before and after: share of set throws, placement lost, catch rate, sacks, by in or out of the pocket.
- Then two seasons against the control, as before.

## For the owner

1. Go ahead with GM-28g as written?
2. In the pocket, is the plant his **passing** skill's body (as his drop is now)? Or his running skill's everywhere, so
   footwork is one skill?

## Built (31 December), as GM-28g, with the owner's two caveats

The owner's answer: yes, with these changes.
- The plant uses movement, not passing: his **running** skill's body, in the pocket too.
- Throwing on the move should be better for a passer who is good at both passing and running, and worse for a poor
  passer: `placeMove` now brings `throwOnRun`, each trait the geometric mean of his passing and running.
- The check before the throw uses the pocket's feel area (PE-2): is someone going to be on him before he can be set?

**What was built:**
- Readying a throw, he plants: he means to stop where he is, and the motion model's plant does it. The ball goes when
  he's ready and set.
- Still moving when he's ready, he lets it go as he is only if a man in his feel would be on him before he could be set.
- Out of the pocket, the same check: plant and throw, or throw on the run.
- His pocket movement pauses while he plants. Throws his duress read makes at once (GM-13g) still go as he is.

**160 local games on the same seeds** (table-only GM-28f, then with GM-28g):

| | Throws | Set (under 1 yd/s) | Caught | Yards an attempt | Placement lost | Picked | Sacked (per drop-back) | Scrambles |
|-|-|-|-|-|-|-|-|-|
| GM-28f only | 10,537 | 50% | 60.6% | 7.36 | 28.6% | 4.0% | 10.1% | 4.0% |
| with GM-28g | 10,936 | 83% | 61.7% | 7.96 | 25.4% | 3.7% | 9.8% | 3.6% |

With GM-28g, by his speed at the release:

| Speed (yd/s) | Throws | Caught | Yards an attempt | Placement lost | Picked |
|-|-|-|-|-|-|
| set (under 1) | 9,090 | 62.7% | 8.17 | 22.7% | 3.3% |
| drifting (1–3) | 1,471 | 57.6% | 7.15 | 37.7% | 5.8% |
| moving (3–5) | 362 | 53.0% | 6.18 | 42.3% | 6.9% |
| on the run (5+) | 13 | 61.5% | 3.00 | 38.5% | 15.4% |

- **Passers now plant: 83% of throws are set,** up from 50%. The throws left on the move are the ones a man forced. They
  lose the placement 38–42% of the time.
- **Sacks didn't go up** (9.8% against 10.1%). The plant from a drift takes a tenth or two.
- **Passing is richer again: 7.96 yards an attempt, against 7.36.** That's above the 7.65 before GM-28f. Set throws
  gain 8.17 an attempt, and now they're most of them. Whether to look at the set throw (`place`) for that
  is the owner's call.

**The league check: two seasons (S20, S21) from the fresh league.** All three branches started from the same S19 league,
with the market between seasons:
- `forward/control-1231`: game `a9669ac`, before throwing on the move;
- `forward/placemove-1231`: game `054f172`, the on-the-move table only;
- `forward/plant-1231`: game `61ef706`, with set-the-feet and `throwOnRun`.

Per team, per game: S20 / S21 (the mean).

| | Control | placeMove only | With the plant |
|-|-|-|-|
| points | 29.9 / 29.7 (29.8) | 29.0 / 29.2 (29.1) | 30.3 / 30.3 (30.3) |
| passing yards | 296.0 / 297.7 (296.9) | 270.6 / 267.3 (269.0) | 300.8 / 298.8 (299.8) |
| rushing yards | 119.2 / 114.1 (116.7) | 129.1 / 133.1 (131.1) | 119.7 / 120.3 (120.0) |
| run share | 38.7 / 38.9% (38.8%) | 42.4 / 42.4% (42.4%) | 39.3 / 39.9% (39.6%) |
| completion % | 61.9 / 62.5 (62.2) | 59.0 / 60.4 (59.7) | 59.6 / 59.8 (59.7) |
| yards an attempt | 8.04 / 8.24 (8.14) | 7.83 / 7.80 (7.81) | 8.29 / 8.39 (8.34) |
| yards a carry | 5.12 / 4.92 (5.02) | 5.03 / 5.25 (5.14) | 5.13 / 5.02 (5.07) |
| sacks | 3.54 / 3.50 (3.52) | 3.16 / 3.10 (3.13) | 4.02 / 3.67 (3.84) |
| interceptions thrown | 1.38 / 1.29 (1.33) | 1.42 / 1.35 (1.39) | 1.44 / 1.40 (1.42) |
| passer EPA a game | 3.62 / 4.79 (4.21) | 2.88 / 2.65 (2.76) | 3.92 / 5.16 (4.54) |
| QB carries (yards) | 2.06 (10.2) / 2.33 (11.8) | 2.18 (10.8) / 2.25 (10.7) | 2.19 (11.6) / 2.29 (11.2) |

**With the plant, the league passes as much as the control and gains a little more an attempt, but completes less.**
- Yards an attempt is 8.34 against 8.14, and passing yards are back at the control's level.
- Completion stays at the placeMove level (59.7% against 62.2%). The throws left on the move are the hardest ones, and
  they're still incomplete more often.
- Teams run about as often as the control (39.6%).
- **Sacks are up:** 3.84 against 3.52 a game. The plant is time the rush gets. The 160 local games didn't show this
  (9.8% against 10.1% of drop-backs); the league does, in both seasons.
- Interceptions are a little up (1.42 against 1.33). Passer EPA is a little up (4.54 against 4.21).
- QB running barely moves: about 2.2 carries and 11 yards a game in all three.

**Against the NFL signal** (unverified): yards an attempt 8.3 against about 7.0, completion 59.7% against about 65%,
sacks 3.8 against about 2.3. The passing is as rich as before throwing on the move was touched. What's changed is how it
gets there: more set throws, fewer completions, longer gains on each.
