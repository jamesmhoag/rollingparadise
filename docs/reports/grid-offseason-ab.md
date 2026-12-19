# Grid Iron off-season A/B (OS-12): the read-out

19 December. The same league was played twice from a fresh season 0, ten seasons each, with game commit 86a0c5f:
- **Stage 33's off-season** (`market: 0`), on the data repo's branch `ab/market-0`
- **the market's** (`market: 1`), on `ab/market-1`

The tables below are `tools/league/compare.mjs`, as pushed to `ab/report`. Section 0 is a check of the raw seasons
made afterwards.

## 0. Summary

- **Turnover moved to the target.**
  - men kept by their team a year on: 79% under the market, 90% under Stage 33's
  - a man on a 53 has 4.2 years in the league, against 5.5
  - the median stint that ended lasted 3 seasons, against 5
- **The league's numbers move about the same.**
  - points move a little more under the market (0.98 a season against 0.72)
  - yards an attempt and a carry move a little less
  - there's no drift in either
- **Teams carry less from one year to the next, not more.**
  - win % correlation, mean of the transitions: +0.02 under the market, against +0.19
  - points allowed: +0.13 against +0.39
- **Talent is even and gets more even.** The starters' rating spread between teams falls from 0.009 to 0.006 under
  the market. It stays at 0.007–0.009 under Stage 33's.
- **The market inflates talent.** The league's mean starter rating rises from 0.658 to 0.675 over the ten seasons.
  It stays at about 0.658 under Stage 33's. Both sides of every game rise together, so scoring is unchanged.
- **The wants are real but noisy, and the chase is weak.**
  - the league's top wants cycle: pass rush and quarterback, the line in S4, the secondary in S6, the run game in S7
  - the draft class leans with them
  - a team's top want changes 93% of the time from one off-season to the next
  - how wanted a man is goes with how early he's picked by only +0.08 to +0.17
- **Nothing runs away.**
  - teams with 2 wins or fewer / 12 or more: 2 / 2 under the market, 3 / 2 under Stage 33's
  - places on a 53 vary within limits: linemen 7–10, quarterbacks 2–4, corners 2–6
- **Why stories don't stick.** The starters' rating barely predicts a season's record under either off-season (from
  −0.16 to +0.43 by season). With teams this close on paper, a 14-game season is mostly the games' own chance. Under
  Stage 33's, last season's winners keep slightly better starters (+0.12 on average). The market washes that out:
  - every team reads, chases and cuts the same way
  - the free-agent supply is deep (888 cut a year)
  - the worst teams pick first

  So any team can rebuild to about the league's level in one off-season, and none can pull away.

## 0b. The check (from the raw seasons)

| | Stage 33 | market |
|-|-|-|
| win % carry, by transition | 0.09 0.08 0.19 0.19 0.18 0.18 0.35 0.14 0.31 | 0.14 −0.01 0.48 −0.24 0.07 −0.05 −0.14 −0.09 0.00 |
| mean starter rating, S0 → S9 | 0.658 → 0.660 | 0.658 → 0.675 |
| starters' rating vs that season's win % | 0.16 −0.10 0.04 0.14 0.43 −0.01 0.05 0.10 0.41 0.37 | 0.16 0.42 0.13 0.22 −0.11 −0.16 0.33 0.02 0.25 −0.08 |
| last season's win % vs this season's starters | 0.05 −0.21 0.16 0.23 0.21 −0.04 −0.08 0.02 0.37 | 0.06 0.40 0.06 0.01 0.09 0.04 0.20 −0.05 0.17 |

## 0c. What it suggests (for the owner to decide; nothing changed)

The market does what it was built for: turnover, wants that move and a class that leans with them. It doesn't make
team stories, because the league has no source of lasting difference between teams. Each of these would be a process
every team runs, with no target. They aren't requirements yet:
1. **Front offices that differ.** A staff's eye (how far off its film reads), its patience (how much it weighs
   upside) and its development (how fast its young men grow). These would be drawn per team, as styles are, and could
   change when a team changes hands.
2. **A cost to keep men** (the cap question, Q2). A winner can't keep everyone, and a loser can buy. That's the
   usual way talent gathers and scatters.
3. **Steadier wants.** A team keeps a want until it's met: a several-season read, not one season's. Today the top
   want changes 93% of the time.
4. **Inflation (worth checking first).** Draft lift and camp of 90 raise the league's starters every year. It may
   need the class's level to follow the league's (the class drawn against the league's mean, not fixed tiers).

---

# Grid Iron off-season A/B (OS-12)

Stage 33: `a` · market: `b` · 10 seasons each

## 1. The league by season (per team, per game)

**Stage 33**

| | S0 | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | moves (mean change a season) |
|-|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.55 | 24.27 | 24.55 | 25.87 | 24.18 | 24.94 | 25.13 | 25.89 | 24.94 | 24.65 | 0.72 |
| passing yards | 205.67 | 202.47 | 197.65 | 204.95 | 212.61 | 212.58 | 202.54 | 218.06 | 199.23 | 206.04 | 8.25 |
| rushing yards | 150.79 | 145.53 | 158.47 | 159.19 | 135.52 | 149.67 | 153.03 | 148.48 | 160.32 | 146.63 | 10.02 |
| run share | 57.5 | 58.1 | 60.1 | 58.3 | 55.3 | 57.3 | 57.7 | 56.9 | 57.9 | 56.8 | 1.42 |
| yards an attempt | 8.79 | 8.71 | 9.03 | 8.92 | 8.57 | 9.05 | 8.63 | 9.09 | 8.56 | 8.61 | 0.31 |
| yards a carry | 4.73 | 4.49 | 4.77 | 4.94 | 4.39 | 4.71 | 4.76 | 4.66 | 4.97 | 4.64 | 0.26 |
| sacks | 1.40 | 1.28 | 1.27 | 1.40 | 1.52 | 1.34 | 1.35 | 1.48 | 1.38 | 1.33 | 0.10 |
| interceptions | 0.51 | 0.46 | 0.38 | 0.50 | 0.52 | 0.43 | 0.43 | 0.40 | 0.46 | 0.40 | 0.06 |

**market**

| | S0 | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | moves (mean change a season) |
|-|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.55 | 25.19 | 23.63 | 25.35 | 25.63 | 24.87 | 26.31 | 25.76 | 24.74 | 25.64 | 0.98 |
| passing yards | 205.67 | 208.19 | 207.12 | 199.58 | 199.62 | 209.70 | 216.77 | 194.03 | 205.05 | 200.41 | 7.42 |
| rushing yards | 150.79 | 152.13 | 144.43 | 158.71 | 165.11 | 149.26 | 152.22 | 171.90 | 148.91 | 158.87 | 11.24 |
| run share | 57.5 | 58.0 | 58.1 | 58.6 | 59.4 | 56.2 | 55.9 | 59.6 | 56.2 | 59.5 | 1.77 |
| yards an attempt | 8.79 | 8.82 | 8.94 | 8.64 | 8.83 | 8.54 | 8.69 | 8.60 | 8.48 | 8.88 | 0.19 |
| yards a carry | 4.73 | 4.65 | 4.50 | 4.85 | 4.95 | 4.72 | 4.79 | 5.15 | 4.78 | 4.78 | 0.19 |
| sacks | 1.40 | 1.41 | 1.35 | 1.37 | 1.27 | 1.35 | 1.34 | 1.24 | 1.43 | 1.20 | 0.09 |
| interceptions | 0.51 | 0.46 | 0.37 | 0.40 | 0.49 | 0.45 | 0.42 | 0.37 | 0.37 | 0.38 | 0.04 |

## 2. How much a team's season carries to its next (correlation across the 24 teams, mean of the transitions)

| | Stage 33 | market |
|-|-|-|
| win % | +0.19 | +0.02 |
| points | +0.05 | -0.00 |
| points allowed | +0.39 | +0.13 |
| run share | +0.12 | +0.11 |
| passing yards | +0.30 | +0.21 |
| rushing yards | +0.26 | +0.16 |
| sacks | +0.12 | +0.06 |

## 3. Talent and records

| | Stage 33 | market |
|-|-|-|
| starters' rating, spread between teams (sd), by season | 0.009 0.009 0.008 0.007 0.007 0.008 0.009 0.009 0.009 0.009 | 0.009 0.009 0.009 0.007 0.007 0.007 0.007 0.007 0.007 0.006 |
| win % spread (sd), mean | 0.152 | 0.150 |
| seasons of 2 wins or fewer / 12 or more | 3 / 2 | 2 / 2 |

## 4. Turnover and careers

| | Stage 33 | market |
|-|-|-|
| men kept by their team a year on | 90% | 79% |
| years in the league, a man on a 53 (mean) | 5.52 | 4.20 |
| a stint on the 53s that ended: median / mean seasons (from his first seen) | 5 / 4.75 | 3 / 3.50 |

## 5. The market (where it ran)

**Stage 33**: no market off-seasons.

**market**

| season | top league wants (class lean) | picks: corr of a man's want with how early he went | trades | signed | cut | free agents left / retired from the pool |
|-|-|-|-|-|-|-|
| S1 | DE 0.60, OL 0.57, OLB 0.56, CB 0.56 | +0.14 | 0 | 11 | 888 | 164 / 433 |
| S2 | QB 0.93, DE 0.80, OLB 0.71, CB 0.60 | +0.11 | 7 | 170 | 888 | 159 / 570 |
| S3 | DE 0.63, QB 0.57, OLB 0.53, DT 0.45 | +0.09 | 5 | 171 | 888 | 165 / 566 |
| S4 | OL 0.76, QB 0.71, RB 0.46, WR 0.37 | +0.17 | 8 | 173 | 888 | 152 / 582 |
| S5 | QB 0.70, OL 0.50, WR 0.45, RB 0.41 | +0.13 | 9 | 175 | 888 | 150 / 567 |
| S6 | CB 0.78, FS 0.70, SS 0.61, OLB 0.38 | +0.17 | 7 | 180 | 888 | 163 / 553 |
| S7 | QB 0.67, OL 0.64, RB 0.64, DT 0.45 | +0.13 | 4 | 183 | 888 | 154 / 572 |
| S8 | QB 0.88, DE 0.80, OLB 0.68, DT 0.54 | +0.11 | 6 | 184 | 888 | 157 / 564 |
| S9 | DE 0.43, CB 0.42, QB 0.41, OLB 0.39 | +0.08 | 6 | 176 | 888 | 164 / 561 |

A team's top want changes from one off-season to the next 93% of the time.

Men at each place on a 53 (fewest – most, any team any season): CB 2–6, DE 2–5, DT 2–5, FB 1–2, FS 1–3, K 1–2, LS 1–2, MLB 1–4, NT 1–2, OL 7–10, OLB 2–5, P 1–2, QB 2–4, RB 1–4, SS 1–3, TE 1–4, WR 3–7

