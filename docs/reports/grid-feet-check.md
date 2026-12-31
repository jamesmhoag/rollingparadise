# Grid Iron: throwing on the move (GM-28f), the check (31 December)

> **Withdrawn the same day.** The version checked here lowered the passer's numbers by his speed. That's a modifier
> outside the matchup (MX-12), and not what the owner asked for. He asked for the matchup's outcomes to go less his way.
> It's replaced by the `placeMove` table (GM-28f as it now stands). The new version's first read is at the end.

GM-28f (game `b158c61`, docs/GRIDIRON.md): a passer moving as he throws has his passing numbers in the placement, and
the pace off his arm, lowered by `feetCost` (0.4) × his speed over his own top speed.

It was checked two ways:
- **Two seasons from the fresh league.** Seasons 20 and 21 were played forward from the live league, on two branches of
  the data repo:
  - `forward/feet-1231`, with GM-28f;
  - `forward/control-1231`, on the game before it (`a9669ac`).

  Both started from the same S19 league, with the market between seasons. These runs keep the season lines, not the
  play-by-play.
- **Local games, play by play.** The same seeds were run on both games (`GI.script`, the stock teams): 40 games first,
  then 160 more on new seeds.

## The league, S20–S21 (per team, per game, the mean of the two seasons)

| | Control | Throwing on the move | Difference |
|-|-|-|-|
| points | 29.8 | 30.1 | +0.3 |
| passing yards | 296.9 | 289.1 | −7.8 |
| rushing yards | 116.7 | 123.6 | +6.9 |
| run share | 38.8% | 40.6% | +1.8 |
| completion % | 62.2% | 61.8% | −0.4 |
| yards an attempt | 8.14 | 8.18 | +0.04 |
| yards a carry | 5.02 | 5.11 | +0.09 |
| sacks | 3.52 | 3.48 | −0.04 |
| interceptions thrown | 1.34 | 1.33 | −0.01 |
| passer EPA a game | 4.21 | 3.96 | −0.25 |

**At league scale, throwing on the move made no measurable difference to the passing.**
- Yards an attempt, completions, interceptions and sacks are all within what the control itself moved from S20 to S21:
  yards an attempt 8.04 to 8.24, completions 61.9% to 62.5%.
- The one shift is a little more running: run share +1.8 points, rushing yards +7. That's about the size of a
  season-to-season swing, so two seasons can't separate it from noise.

## The local games, play by play

| | Throws | Caught | Yards an attempt | Placement lost | Picked |
|-|-|-|-|-|-|
| before (40 games) | | | 7.98 | 21.3% | 3.2% |
| after (40 games) | | | 7.10 | 23.2% | 3.9% |
| before (160 games) | 10,943 | 63.1% | 7.65 | 21.7% | 3.8% |
| after (160 games) | 10,819 | 62.9% | 7.89 | 23.1% | 3.9% |

After, by how set his feet were (160 games):

| Feet (`thr.feet`) | Throws | Share | Caught | Yards an attempt | Placement lost | Picked |
|-|-|-|-|-|-|-|
| set (0.97+) | 5,359 | 50% | 65.7% | 7.10 | 21.0% | 3.6% |
| drifting (0.90–0.97) | 4,126 | 38% | 61.4% | 8.80 | 24.5% | 3.9% |
| moving (0.80–0.90) | 1,151 | 11% | 57.0% | 8.43 | 26.6% | 5.2% |
| on the run (under 0.80) | 183 | 2% | 50.8% | 7.11 | 30.1% | 6.0% |

- **The 40-game drop in yards an attempt (7.98 to 7.10) was noise.** The larger sample on new seeds went the other way
  (7.65 to 7.89).
- **The one change that holds in every sample is the placement.** It's lost about 1.5 points more often overall. Within
  a game it's lost more the faster he's moving: 21% set, 24.5% drifting, 26.6% moving, 30% on the run. Catch rate and
  picks follow the same gradient.
- **It doesn't show in yards because the drifting throws are the deep ones.** He drifts while he holds the ball, and he
  holds it for the deep routes (docs/reports/grid-league-fresh-20-throw-moments.md, section C). So the drifting throws
  gain more per attempt (8.80) than the set ones (7.10), even though each is a little worse.
- Half of all throws are made with his feet less than set (0.97). Drifting is the common case, not the rare one.

## Why so small

- With the picks even (MX-7), a man's numbers enter the placement in only two ways: the opposite-trait shift, and the
  margin (how far an escaped ball lands toward the cover, how far a miss goes).
- Drifting lowers his numbers by about 4–10%, so each of those moves only a little. The result is a small, honest
  gradient, not a big change.

## If the owner wants it to bite (not done)

- **A larger `feetCost`.** For example, 0.8 would make drifting × 0.8 and on the run × 0.2. That's the simplest lever,
  and it's in the tuner.
- **Make the feet change the outcome table, not just the numbers.** For example, a throw off moving feet can't win the
  placement, or its escape counts as a loss. That's a design call (MX-21: by the table).
- **Look at what the drifting does.** The passer drifting for 3+ seconds is where the deep ball comes from. If set feet
  should matter, so should how long he's been moving. That's a question about the pocket, not the throw.

## The replacement: the `placeMove` table (31 December)

**What it is:**
- A passer moving at 1 yard a second or more as he lets go throws off `placeMove`: the same plays and counters as
  `place`, with these outcomes changed:
  - the fastball's and the touch's wins become escapes;
  - one escape each on the lead and the back shoulder becomes a counter.
- That's 0 wins, 8 escapes and 8 counters in 16, against 2, 8 and 6 set.
- His numbers aren't touched. How bad a lost or escaped throw is comes from the result and his numbers in it, as any
  throw's does.

**First read, 160 local games on the same seeds:**

| | Throws | Caught | Yards an attempt | Placement lost | Picked |
|-|-|-|-|-|-|
| before | 10,943 | 63.1% | 7.65 | 21.7% | 3.8% |
| after | 10,537 | 60.6% | 7.36 | 28.6% | 4.0% |

After, by the passer's speed at the release:

| Speed (yd/s) | Throws | Caught | Yards an attempt | Placement lost | Picked |
|-|-|-|-|-|-|
| set (under 1) | 5,227 | 63.9% | 6.95 | 22.2% | 3.5% |
| drifting (1–3) | 4,368 | 57.6% | 7.83 | 35.1% | 4.6% |
| moving (3–5) | 784 | 57.5% | 7.69 | 34.4% | 4.0% |
| on the run (5+) | 158 | 50.0% | 6.23 | 32.3% | 6.3% |

This bites where the numbers didn't: throws on the move lose the placement about a third of the time, against a fifth
set. The league check (two seasons against the control) is to be run.

**The league check: two seasons (S20, S21) from the fresh league,** `forward/placemove-1231` (game `054f172`) against
`forward/control-1231` (game `a9669ac`). Both started from the same S19 league, with the market between seasons. Per
team, per game; each season is shown, then the two-season mean.

| | Control S20 / S21 | placeMove S20 / S21 | Control mean | placeMove mean | Difference |
|-|-|-|-|-|-|
| points | 29.9 / 29.7 | 29.0 / 29.2 | 29.8 | 29.1 | −0.7 |
| passing yards | 296.0 / 297.7 | 270.6 / 267.3 | 296.9 | 269.0 | −27.9 |
| rushing yards | 119.2 / 114.1 | 129.1 / 133.1 | 116.7 | 131.1 | +14.4 |
| run share | 38.7 / 38.9% | 42.4 / 42.4% | 38.8% | 42.4% | +3.6 |
| completion % | 61.9 / 62.5% | 59.0 / 60.4% | 62.2% | 59.7% | −2.5 |
| yards an attempt | 8.04 / 8.24 | 7.83 / 7.80 | 8.14 | 7.82 | −0.32 |
| yards a carry | 5.12 / 4.92 | 5.03 / 5.25 | 5.02 | 5.14 | +0.12 |
| sacks | 3.54 / 3.50 | 3.16 / 3.10 | 3.52 | 3.13 | −0.39 |
| interceptions thrown | 1.38 / 1.29 | 1.42 / 1.35 | 1.34 | 1.39 | +0.05 |
| passer EPA a game | 3.62 / 4.79 | 2.88 / 2.65 | 4.21 | 2.77 | −1.44 |

**This time it shows at league scale.** In both seasons, the placeMove league completed fewer passes, gained less an
attempt and had a lower passer EPA than the control. The gaps are larger than the control's own swing from S20 to S21.
- **Teams run more.** Run share is +3.6 points and rushing yards +14 a game. Why the calls shifted (the staff's
  read of what works, or the market changing rosters) isn't shown by season lines; I haven't checked.
- **Fewer sacks** (−0.4 a game). Fewer drop-backs account for some of it. Why the rest moved isn't shown by season lines.
- **Points barely move** (−0.7), because the running makes up much of it.
- **Against the NFL signal** (unverified): yards an attempt 7.8 against about 7.0, completion 59.7% against about 65%.
  The passing is less rich, but completions are now further from the signal.
