# Grid Iron off-season A/B, third run (Stage 90): the read-out

20 December. Game 4a4d1ec (Stage 90: importance from the players' own lines), with Stage 33's off-season (`ab/market-0`)
against the market's (`ab/market-1`), from a fresh season 0. Stage 33's side reached GitHub's 6-hour job limit after
season 8, so the comparison is nine seasons each. The tables are `tools/league/compare.mjs` (branch `ab/report`).
Section 0 is a check of the raw seasons.

## 0. Summary

- **No place is important every season.** The league's top four places change each season (section 5): corners,
  receivers and backs in S1, the passer in S2–S3, the safeties in S4, the outside linebackers in S5 and S8. The passer
  is in the top four in 6 of 8 seasons, from the passers' own lines.
- **Two flaws.**
  1. **The kicker is credited with the offence's scoring.** His extra points a game go with winning at +0.48 to +0.77
     every season, because they count the team's touchdowns again; his field goal % goes with it at −0.10 to +0.38.
     That's the repeated stat the owner ruled out. It's why K is in the top four in 6 of 8 seasons.
  2. **A conference of 12 teams is too few to read importance from one season.** A correlation over 12 teams moves
     about ±0.3 by chance, so a one-stat place (the punter: 0.56 in S6) or a quiet one can top the list in any season.
     That noise is a large part of why the list reshuffles every year.
- **The league trended.** The backs led the league's wants in S5–S8. In S8 rushing yards rose to 177 a game (from
  144–158), yards a carry to 5.22 and run share to 61%. It's the league trend the market was for, though one season
  isn't a pattern yet.
- **Records carry less again:** win % from one season to the next +0.03 (Stage 33's +0.18; second run +0.19). The
  starters' spread between teams falls to 0.006 by S6–S8. There were 4 seasons of 2 wins or fewer and none of 12 or
  more.
- **The chase is still weak.** How much a team wanted a man went with how early he was picked at +0.04 to +0.18 a
  season. A team's first want changes 49% of the time.
- **Turnover stays in range.** 66% of men are kept, 3.8 years in the league, a stint 2 seasons at the median.

## 0b. The check: the kicker's stats against his team's win % (market, by season)

| season | field goal % | field goals a game | extra points a game | net a punt (punter) |
|-|-|-|-|-|
| S0 | −0.10 | −0.08 | +0.54 | +0.04 |
| S1 | +0.01 | +0.15 | +0.61 | +0.34 |
| S2 | +0.23 | −0.11 | +0.77 | −0.04 |
| S3 | +0.12 | +0.35 | +0.58 | −0.07 |
| S4 | −0.07 | +0.13 | +0.52 | −0.30 |
| S5 | +0.20 | −0.06 | +0.69 | +0.56 |
| S6 | +0.38 | −0.05 | +0.70 | +0.05 |
| S7 | −0.06 | +0.10 | +0.73 | +0.13 |
| S8 | +0.10 | +0.15 | +0.48 | −0.16 |

## 0c. Proposed (not built)

1. **Volume stats a role doesn't make.** The kicker's are field goal % and extra point % (his own), not counts that
   follow the offence's scoring. The same check goes over the other count stats.
2. **Read importance from more than one season, and from the league.** Pool the league's 24 teams over the last two or
   three seasons. The division and conference still pick whose winners a team measures itself against; only the
   question of what matters uses more data.
3. **Split the A/B run's jobs** so ten seasons fit inside GitHub's 6-hour limit (five a job).

---

# Grid Iron off-season A/B (OS-12)

Stage 33: `a` · market: `b` · 9 seasons each

## 1. The league by season (per team, per game)

**Stage 33**

| | S0 | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | moves (mean change a season) |
|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.55 | 24.27 | 24.55 | 25.87 | 24.18 | 24.94 | 25.13 | 25.89 | 24.94 | 0.78 |
| passing yards | 205.67 | 202.47 | 197.65 | 204.95 | 212.61 | 212.58 | 202.54 | 218.06 | 199.23 | 8.42 |
| rushing yards | 150.79 | 145.53 | 158.47 | 159.19 | 135.52 | 149.67 | 153.03 | 148.48 | 160.32 | 9.56 |
| run share | 57.5 | 58.1 | 60.1 | 58.3 | 55.3 | 57.3 | 57.7 | 56.9 | 57.9 | 1.46 |
| yards an attempt | 8.79 | 8.71 | 9.03 | 8.92 | 8.57 | 9.05 | 8.63 | 9.09 | 8.56 | 0.35 |
| yards a carry | 4.73 | 4.49 | 4.77 | 4.94 | 4.39 | 4.71 | 4.76 | 4.66 | 4.97 | 0.25 |
| sacks | 1.40 | 1.28 | 1.27 | 1.40 | 1.52 | 1.34 | 1.35 | 1.48 | 1.38 | 0.10 |
| interceptions | 0.51 | 0.46 | 0.38 | 0.50 | 0.52 | 0.43 | 0.43 | 0.40 | 0.46 | 0.06 |

**market**

| | S0 | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | moves (mean change a season) |
|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.55 | 24.54 | 26.26 | 25.57 | 24.79 | 25.59 | 26.42 | 25.38 | 25.42 | 0.74 |
| passing yards | 205.67 | 195.60 | 222.54 | 210.52 | 211.21 | 205.90 | 211.12 | 207.34 | 184.96 | 10.80 |
| rushing yards | 150.79 | 155.18 | 144.93 | 153.88 | 144.14 | 157.98 | 156.34 | 151.63 | 177.50 | 9.93 |
| run share | 57.5 | 58.8 | 55.6 | 58.0 | 56.9 | 59.1 | 57.3 | 58.1 | 61.4 | 2.01 |
| yards an attempt | 8.79 | 8.59 | 8.95 | 8.97 | 8.78 | 9.06 | 8.86 | 8.89 | 8.69 | 0.19 |
| yards a carry | 4.73 | 4.72 | 4.63 | 4.76 | 4.54 | 4.78 | 4.86 | 4.67 | 5.22 | 0.19 |
| sacks | 1.40 | 1.28 | 1.25 | 1.31 | 1.20 | 1.36 | 1.22 | 1.37 | 1.23 | 0.11 |
| interceptions | 0.51 | 0.41 | 0.46 | 0.43 | 0.42 | 0.39 | 0.35 | 0.39 | 0.38 | 0.04 |

## 2. How much a team's season carries to its next (correlation across the 24 teams, mean of the transitions)

| | Stage 33 | market |
|-|-|-|
| win % | +0.18 | +0.03 |
| points | +0.03 | +0.08 |
| points allowed | +0.38 | +0.12 |
| run share | +0.13 | +0.12 |
| passing yards | +0.30 | +0.20 |
| rushing yards | +0.24 | +0.22 |
| sacks | +0.14 | +0.12 |

## 3. Talent and records

| | Stage 33 | market |
|-|-|-|
| starters' rating, spread between teams (sd), by season | 0.009 0.009 0.008 0.007 0.007 0.008 0.009 0.009 0.009 | 0.009 0.008 0.007 0.008 0.008 0.007 0.006 0.006 0.006 |
| win % spread (sd), mean | 0.153 | 0.153 |
| seasons of 2 wins or fewer / 12 or more | 2 / 2 | 4 / 0 |

## 4. Turnover and careers

| | Stage 33 | market |
|-|-|-|
| men kept by their team a year on | 90% | 66% |
| years in the league, a man on a 53 (mean) | 5.56 | 3.82 |
| a stint on the 53s that ended: median / mean seasons (from his first seen) | 4 / 4.31 | 2 / 2.60 |

## 5. The market (where it ran)

**Stage 33**: no market off-seasons.

**market**

| season | the league's importance a place (top four) | top league wants (class lean) | picks: corr of a man's want with how early he went | trades | signed | cut | free agents left / retired from the pool |
|-|-|-|-|-|-|-|-|
| S1 | CB 0.43, WR 0.40, RB 0.38, OL 0.36 | WR 1.00, CB 0.79, P 0.75, QB 0.70 | +0.04 | 6 | 59 | 888 | 162 / 441 |
| S2 | QB 0.61, K 0.45, CB 0.37, SS 0.35 | P 1.00, QB 0.64, CB 0.57, WR 0.40 | +0.07 | 2 | 22 | 888 | 165 / 565 |
| S3 | QB 0.72, K 0.55, OL 0.50, FS 0.48 | QB 1.00, NT 0.50, K 0.47, RB 0.46 | +0.06 | 3 | 185 | 888 | 164 / 568 |
| S4 | FS 0.49, CB 0.47, K 0.46, MLB 0.28 | QB 1.00, K 0.85, RB 0.82, CB 0.64 | +0.17 | 10 | 166 | 888 | 161 / 576 |
| S5 | OLB 0.57, RB 0.51, QB 0.39, K 0.33 | RB 1.00, QB 0.85, OLB 0.81, OL 0.55 | +0.13 | 10 | 162 | 888 | 152 / 572 |
| S6 | P 0.56, QB 0.54, MLB 0.52, RB 0.51 | RB 1.00, QB 0.84, P 0.71, OLB 0.62 | +0.06 | 6 | 160 | 888 | 160 / 555 |
| S7 | K 0.55, OL 0.40, CB 0.38, WR 0.38 | RB 1.00, P 0.69, QB 0.62, K 0.53 | +0.18 | 10 | 165 | 888 | 148 / 573 |
| S8 | OLB 0.56, QB 0.48, K 0.46, FS 0.38 | RB 1.00, P 0.73, QB 0.63, K 0.60 | +0.17 | 8 | 159 | 888 | 152 / 559 |

A team's top want (its plan's first) changes from one off-season to the next 49% of the time.

Men at each place on a 53 (fewest – most, any team any season): CB 4–6, DE 3–4, DT 2–4, FB 1–2, FS 1–2, K 1–2, LS 1–2, MLB 2–4, NT 1–2, OL 7–9, OLB 3–5, P 1–2, QB 2–4, RB 3–5, SS 1–3, TE 2–3, WR 5–10

