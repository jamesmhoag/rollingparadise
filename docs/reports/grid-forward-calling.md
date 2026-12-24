# Grid Iron: ten seasons forward on the new play calling (23 December)

The live league (seasons 0–4) was played forward ten seasons (5–14) on the game with calls worth what they net (CI-1 to
CI-5, game `ee89b17`, forward/calling-1223). It sits beside the run on the pocket game just before it (game `9e5a7bb`,
forward/pocket-1223, docs/reports/grid-forward-pocket.md), which used the same league, the same off-season and the old
GK-46 order of kinds. The only difference between the two runs is how a call is chosen. Nothing here is a target; the
NFL column is a signal and is copied from the pocket report.

## Where the league stands (means over seasons 5–14, per team a game)

| | Pocket run (old calling) | Calling run | NFL (a signal) |
|-|-|-|-|
| points | 22.0 | 29.3 | about 22–23 |
| passing yards / rushing yards | 152 / 175 | 289 / 124 | about 220 / 115 |
| run share | 62.4% | 41.3% | about 42% |
| completion % | 63.3% | 63.4% | about 65% |
| yards an attempt | 7.20 | 8.25 | about 7.0 |
| yards a carry | 4.94 | 5.01 | about 4.3 |
| sacks | 2.10 | 3.62 | about 2.3 |
| interceptions thrown | 0.63 | 1.07 | about 0.75 |
| passer EPA a game | 1.2 | 5.3 | – |

The share of plays that are runs flipped at once: it was 41.5% in the first season and stayed between 38.3% and 42.6%
for all ten. The league now runs on about the NFL's share of its plays, which nothing in CI-1 to CI-5 aims at.

Points rose by 7.3 a team. Completion % and yards a carry did not move. Each attempt gained a yard more.

Sacks and interceptions rose with the volume of drop-backs, not their rate. Worked out from the totals (attempts are
passing yards over yards an attempt):

| | Pocket run | Calling run |
|-|-|-|
| drop-backs a game (attempts + sacks) | about 23 | about 39 |
| sacks per drop-back | about 9.0% | about 9.4% |
| interceptions per attempt | about 3.0% | about 3.0% |

**Over the ten seasons the league drifted, rather than settling, on three counts:**

| | S5–S7 | S12–S14 |
|-|-|-|
| run share | 42.0% | 39.3% |
| yards an attempt | 8.01 | 8.42 |
| passing yards | 277 | 307 |
| passer EPA a game | 4.2 | 6.8 |
| points | 28.0 | 30.5 |

Starters' ratings rose at QB (0.794 to 0.834), K (0.744 to 0.813) and P (0.699 to 0.769). The league mean went from
0.656 to 0.674.

## Against the test played without film

The standalone test of `ee89b17` (16 games with practice, no film carried between games) gave 68% passes and 61 points a
game for the two teams together, or about 30.5 a team.

In the league:
- **Scoring is the same, not lower.** It averaged 29.3 a team, ending at 30.5–30.8. An earlier note in this
  conversation said the league's scoring had settled below the standalone figure. That compared one team with two and
  was wrong.
- **Pass share is lower:** 58.7% in S5, rising to 61.7% by S14. That's still short of the standalone 68%.

## What went with winning (correlation with win % across the 24 teams, mean over S5–S14)

| | Pocket run | Calling run | Calling, S5–S7 | Calling, S12–S14 |
|-|-|-|-|-|
| points | +0.70 | +0.63 | +0.62 | +0.65 |
| points allowed | −0.55 | −0.54 | −0.56 | −0.52 |
| yards an attempt | +0.52 | +0.53 | +0.53 | +0.47 |
| passer EPA | +0.62 | +0.62 | +0.61 | +0.59 |
| yards a carry | +0.36 | +0.26 | +0.07 | +0.30 |
| run share | +0.37 | +0.08 | −0.27 | +0.10 |
| sacks (the defence's) | +0.20 | +0.45 | +0.44 | +0.43 |
| takeaways | +0.18 | +0.28 | +0.25 | +0.28 |
| interceptions thrown | −0.30 | −0.21 | −0.02 | −0.19 |
| starters' rating | +0.25 | +0.19 | +0.17 | +0.36 |

- **Passing well goes with winning as much as before.** Yards an attempt and passer EPA hold the same links.
- **How much a team runs:**
  - On the old calling, running more went with winning in every season (+0.11 to +0.55).
  - On the new calling it went against winning in S5–S8 (−0.03 to −0.37), then with winning from S9 (+0.60, +0.39, +0.32, +0.13, +0.03, +0.13).
  - Its mean is +0.08.
- **The defence's sacks matter more:** +0.45 against +0.20. Defences now face about 39 drop-backs a game, not 23.

## How even the league is, and what teams carry

| | Pocket run | Calling run |
|-|-|-|
| win % spread (sd) | 0.14 | 0.15 |
| win % carried from last season | +0.08 | +0.11 |
| points carried | +0.18 | +0.17 |
| run share carried | +0.16 | +0.54 |

The league is as even as before. The best record in a season ranged from 10 to 12 wins, and only two team-seasons out of 240 ended at 2 wins or
fewer.

How much a team runs now carries from one season to the next (+0.25 to +0.82, against −0.01 to +0.37 before). Teams
keep a style. Each team's calls come from its own personnel, grades and practice nets, so that is where a style would
come from. The run doesn't show which of those carries it.

## Pay by place (share of the league's pay)

| | Pocket run, mean | Calling run, mean | Calling S5 | Calling peak | Calling S14 |
|-|-|-|-|-|-|
| QB | 10.6 | 10.6 | 5.7 | 13.5 (S13) | 13.1 |
| WR | 15.1 | 15.9 | 12.0 | 20.8 (S10) | 12.9 |
| OL | 14.5 | 15.0 | 15.9 | 20.0 (S7) | 14.9 |
| CB | 10.1 | 10.7 | 9.8 | 14.8 (S9) | 7.9 |
| RB | 7.9 | 5.1 | 5.8 | 7.0 (S14) | 7.0 |
| TE | 4.3 | 5.1 | 6.1 | 6.4 (S14) | 6.4 |
| DT | 4.5 | 6.4 | 6.1 | 8.7 (S12) | 6.3 |
| DE | 7.4 | 7.9 | 9.6 | 9.6 (S5) | 8.2 |
| OLB | 8.6 | 7.1 | 7.5 | 8.0 (S14) | 8.0 |

Averaged over ten seasons, the two runs pay much the same, apart from RB (less) and DT (more). The path differs:

1. On the new calling, money went first to WR and CB (S7–S10).
2. Then it went back to OL, RB and TE (S11–S14).
3. QB's share rose through both phases.

The league's own read followed the same path:
- WR and QB led the importance list in S6–S9.
- RB first appeared in S10, at the top (0.64).
- From S11, QB led, with RB in the wants every season.

The pocket run's read had RB near the top throughout.

Roster shapes did not change: the men at each place on a 53 match the pocket run to a tenth.

## Open, from this run alone

- Sacks per drop-back (about 9%) and interceptions per attempt (about 3%) are unchanged by the calling. Their league
  totals are now well above the NFL signal, because the league drops back about 39 times a game.
- Run share, passing yards and passer EPA were still moving at S14. Ten seasons don't show whether they settle.
- The swing in what running went with (against winning in S5–S8, with it from S9) came with the league's read turning
  to RB in S10. One run can't tell whether the read followed the results, the results followed the read, or both are
  noise.
