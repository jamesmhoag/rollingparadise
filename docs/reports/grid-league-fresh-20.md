# Grid Iron: the fresh league, 20 seasons on even picks (25–26 December)

The owner asked, on 25 December, for all the league data to be removed and a fresh league of 20 seasons to be played.
All the old data was invalid.

The live league was wiped and played again from season 0 to season 19:
- on game `a9669ac`, which has no lean on the matchup roll (OT-6, docs/GRIDIRON-OUTCOMES-PROPOSAL.md);
- with 24 teams, 14 weeks and 168 games a season;
- with the off-season (the market) between seasons.

The run took 14 hours 20 minutes and every job succeeded. The data repo's main is now a single commit with seasons
0–19; the live season is 18.

Every table in full, by season and by place, is in `docs/reports/grid-league-fresh-20-tables.md`.

Nothing here is a target. The NFL column is a signal only. Its figures are copied from the earlier reports and were
not checked again for this one, so treat them as unverified.

## Where the league stands (per team, per game)

| | S0–4 | S5–14 | S15–19 | NFL (a signal, unverified) |
|-|-|-|-|-|
| points | 29.2 | 32.0 | 31.4 | about 22–23 |
| passing yards | 279 | 318 | 321 | about 220 |
| rushing yards | 123 | 120 | 113 | about 115 |
| run share | 41.7% | 38.6% | 37.5% | about 42% |
| completion % | 60.8% | 62.3% | 62.1% | about 65% |
| yards an attempt | 8.12 | 8.69 | 8.58 | about 7.0 |
| yards a carry | 5.00 | 5.22 | 5.00 | about 4.3 |
| sacks | 3.65 | 3.47 | 3.44 | about 2.3 |
| interceptions thrown | 1.27 | 1.32 | 1.32 | about 0.75 |
| passer EPA a game | 3.0 | 7.3 | 7.4 | – |

**Against the NFL signal:**
- The passing game is too rich. Each attempt gains about 1.5 yards more than the signal, and passing yards are about
  100 a game too many.
- Points are about 9 a team too many.
- Sacks are about 50% too many, and interceptions about 75% too many.
- Completion % is a little low. Yards a carry is about 0.7 high.
- Of all these, the run share comes closest at the start and drifts away from it.

**A rough comparison with the last run on the old game.** The forward/calling-1223 run averaged 29.3 points, 8.25 yards
an attempt, 3.62 sacks and 1.07 interceptions over its seasons 5–14 (docs/reports/grid-forward-calling.md). The fresh
league's seasons 5–14 average 32.0, 8.69, 3.47 and 1.32. This isn't a clean A/B: that run started from a different
league and was played on an older game. It does suggest that even picks made passing a little richer and turnovers a
little more common. A same-start A/B is the only way to be sure.

## The league drifted, then levelled out

The league didn't settle at once. It drifted for about twelve seasons:

| | S0 | S6 | S12 | S14 | S19 |
|-|-|-|-|-|-|
| points | 27.8 | 31.7 | 32.2 | 34.7 | 28.5 |
| yards an attempt | 7.97 | 8.58 | 8.61 | 9.08 | 8.12 |
| run share | 43.9% | 41.1% | 37.4% | 36.1% | 39.2% |
| sacked per drop-back | 10.2% | 9.0% | 8.5% | 8.3% | 8.9% |
| starting QBs' rating | 0.785 | 0.830 | 0.871 | 0.881 | 0.869 |
| league mean starter rating | 0.658 | 0.661 | 0.682 | 0.684 | 0.681 |

The drift follows the talent:
- Starting QBs rose from 0.785 to 0.88, peaking at S15, and passing rose with them.
- Kickers (0.739 to about 0.82) and punters (0.704 to 0.79 at S14) rose too.
- The league's mean starter rating stopped rising at S12 and has been flat since.

The league read QB as its most important place in almost every off-season, and wanted QBs most in 17 of 19 drafts. The
talent flowed there.

S19 fell back (28.5 points, 8.12 yards an attempt), with no change in the game. One season is too few to say whether it
is noise or a turn.

## Parity: talent barely predicts winning

| | mean over S1–19 | range |
|-|-|-|
| win % spread between teams (sd) | 0.15 | 0.12–0.17 |
| starters' rating spread between teams (sd) | 0.007 | 0.004–0.009 |
| starters' rating with win % (corr) | +0.13 | −0.29 to +0.41 |
| win % carried to next season (corr) | +0.17 | −0.13 to +0.57 |
| points carried to next season (corr) | +0.37 | +0.10 to +0.64 |
| run share carried (corr) | +0.60 | +0.18 to +0.85 |
| last season's top 4 still top 4 | 1.2 of 4 | 0–2 |

The teams' rosters are almost identical: the spread in starters' rating between teams is under 0.01. So a team's
rating says little about its record, and a record carries little to the next season.
- The best record in any season was 13 wins; the worst was 1.
- About 35% of games were decided by 8 points or fewer, and the mean margin was 16 points.
- Each team's style (its run share) carries from season to season much more than its results do.

**What goes with winning, every season:**
- points scored: +0.39 to +0.82;
- passer EPA: +0.35 to +0.82;
- yards an attempt: −0.04 to +0.81;
- points allowed: −0.38 to −0.71;
- the defence's sacks: +0.19 to +0.72.

Yards a carry and run share go with winning only weakly, and swing from season to season.

## Kicking, fumbles and the schedule

| | S0–4 | S15–19 |
|-|-|-|
| field goals made | 87.8% | 90.2% |
| field goal attempts a team-game | 1.61 | 1.74 |
| extra points made | 96.1% | 97.1% |
| punts a team-game | 6.93 | 6.59 |
| yards a punt | 42.1 | 43.3 |
| fumbles a team-game (lost) | 0.34 (0.26) | 0.31 (0.25) |

- Kickers got better as their ratings rose.
- Punts are many: about 6.5 a team a game against the NFL's 4 or so (unverified). That fits drives that stall more
  often, together with the high sack count.
- Ties: 17 in 3,360 games.
- The first-listed team won 45–57% of games in each season, with no steady lean either way.

## Rosters and careers

- Teams kept 63% of their men from the first season to the second. By S7 they kept about 70%, and stayed there.
- Completed stints grew from 1 season (S1, which had no history) to about 5.3 seasons on average by S17, with a median of
  3.
- A 53's mean years in the league fell from 5.1 to 3.4 by S6, as the seeded veterans left, then rose back to about 4.1.
- Each off-season had 6–11 trades. From S2 on there were 150–210 signings a year (64 in S1).

Pay followed what the league valued:
- WR's share of pay fell from 25% to 15–18%.
- OL's share swung between about 9% and 22%, twice.
- CB's share doubled, from 5% to 11%.
- TE's share fell from 9% to under 3%.

**Unexplained:** exactly 888 cuts in every off-season. That looks like a fixed count, not a choice. I haven't looked at
why.

## What this says, and what is open

1. **On even picks the league is a passing league that drifts richer as QBs improve.** Passing gains too much per
   attempt, and points, sacks, interceptions and punts all run high against the signal. Picks are now even, so what
   remains to tune is the outcome tables and their ranges: OT-1 to OT-8 in docs/GRIDIRON-OUTCOMES-PROPOSAL.md.
2. **Teams are nearly identical in talent, and results barely carry.** Whether that much parity is wanted is the
   owner's call. It comes from the off-season and the rosters, not from the roll.
3. **The drift levels out by about S12–S15.** Any A/B from here should start from a league that has drifted (S12 on),
   or compare like seasons.
4. **Not checked here:** the matchup splits inside the games. They need the game playbacks, and only S18 and S19 keep
   those. A read of the win/escape/counter split by table over S18–S19 would show what the 12 non-basic tables are doing
   at league scale.
