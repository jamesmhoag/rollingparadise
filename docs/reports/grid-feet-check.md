# Grid Iron: throwing on the move (GM-28f), the check (31 December)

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
