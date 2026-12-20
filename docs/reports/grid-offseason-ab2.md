# Grid Iron off-season A/B, second run (Stage 89): the read-out

20 December. The same league was played twice from a fresh season 0, ten seasons each, with game 5adfebf (Stage 89:
front offices, the salary cap, plans, the class's range):
- **Stage 33's off-season** (`market: 0`), on the data repo's branch `ab/market-0`
- **the market's**, on `ab/market-1`

The tables below are `tools/league/compare.mjs` (branch `ab/report`). Section 0 is a check of the raw seasons. The
first run is `grid-offseason-ab.md`.

## 0. Summary

- **Teams carry over as much as under Stage 33's now, not less.**
  - win % correlation, mean of the transitions: +0.19 market, +0.19 Stage 33 (first run: +0.02 market)
  - points carry more (+0.22 against +0.05), and so do run share (+0.22 against +0.12) and passing yards
  - points allowed (+0.12 against +0.39) and rushing yards (+0.02 against +0.26) carry less
- **Talent spread is back to Stage 33's.** The starters' sd between teams is 0.007–0.009 on both sides (first run:
  falling to 0.006). Records spread the same (sd 0.153 against 0.152), and nothing runs away: 2 / 3 seasons of 2 wins
  or fewer / 12 or more, against 3 / 2.
- **Turnover is in the owner's range.**
  - men kept by their team a year on: 67%, against 90%
  - years in the league of a man on a 53: 3.8, against 5.5
  - a stint that ended: median 2 seasons, mean 2.7
- **The cap works without strain.**
  - the cap runs 234–241 (the average team's asking)
  - payrolls: 180–234 in S1, then 140–237
  - releases under contract: about 140–190 a season
  - in the first off-season, 62 re-signings failed for cap room (the league as written priced at once); later, 2–17
  - payroll goes a little with winning (mean +0.11 by season)
- **Plans hold more than the reads do.**
  - the season's read changes a team's top want 88% of the time
  - its plan's top want stays 42–58% of the time from one off-season to the next
  - the planning rolls spread (S5: 8 won, 8 held, 1 nil, 7 countered)
- **Front offices don't decide much.** An office's mean rating against its team's record is +0.01 (pooled, nine
  seasons): scouting +0.08, planning −0.01, dealing −0.05. A misread costs a few hundredths of a man's worth, and the
  teams are only a hundredth apart on paper.
- **The starters' rating still rises under the market:** 0.658 to 0.675 by S9, still climbing. Stage 33's stays at
  0.657–0.661. The class is in range (OS-16), so this is selection: the best 53 of 90, and the free agents left retiring.
  Twenty-four off-seasons without games levelled off at about 0.675. Both sides of every game rise together, so the
  numbers on the field don't move: points 25.3 against 24.7, yards a carry 4.76 against 4.64 in S9.

## 0b. The check (from the raw seasons)

| | Stage 33 | market |
|-|-|-|
| win % carry, by transition | 0.09 0.08 0.19 0.19 0.18 0.18 0.35 0.14 0.31 | 0.40 0.35 0.18 0.04 0.21 0.04 0.22 0.18 0.08 |
| mean starter rating, S0 → S9 | 0.658 → 0.660 | 0.658 → 0.675 |
| starters' rating vs that season's win % | 0.16 −0.10 0.04 0.14 0.43 −0.01 0.05 0.10 0.41 0.37 | 0.16 0.12 −0.14 0.04 0.09 0.17 0.36 0.45 0.26 0.18 |
| front office (mean) vs that season's win % | – | 0.06 0.18 0.22 −0.23 0.04 0.12 −0.28 −0.06 −0.02 |
| payroll vs win % | – | 0.15 −0.15 0.03 0.25 0.14 0.24 0.15 0.03 0.17 |

## 0c. Open (for the owner)

1. **Offices that matter more.** Their rolls are in place, but what a roll moves is small. A misread is about ±0.04
   of a man's worth, a trade's edge about 0.01, and terms ±10–15% of pay. Larger stakes would be tuning: how far a
   misread goes (`tapeVet`), how much a trade may cost the loser, and the terms' range.
2. **The rise in the starters' rating** (selection, levelling off at about 0.675). Leave it, or hold the league at its
   level as written, which would be a pull toward a number.
3. **Even teams.** Starters are within a hundredth of each other, so a 14-game season is mostly the games' own chance.
   The market keeps that spread; it doesn't widen it.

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
| points | 24.55 | 24.33 | 25.88 | 26.29 | 24.98 | 24.77 | 25.84 | 25.90 | 25.07 | 25.26 | 0.65 |
| passing yards | 205.67 | 203.84 | 200.53 | 211.83 | 214.87 | 202.84 | 204.40 | 207.38 | 190.63 | 206.59 | 7.64 |
| rushing yards | 150.79 | 144.74 | 152.84 | 156.55 | 148.72 | 153.34 | 157.27 | 159.70 | 167.52 | 153.96 | 6.45 |
| run share | 57.5 | 57.4 | 58.5 | 57.4 | 56.7 | 58.1 | 57.5 | 58.4 | 60.9 | 57.6 | 1.28 |
| yards an attempt | 8.79 | 8.58 | 8.77 | 8.86 | 8.94 | 8.82 | 8.50 | 8.97 | 8.88 | 8.68 | 0.20 |
| yards a carry | 4.73 | 4.51 | 4.69 | 4.85 | 4.71 | 4.78 | 4.80 | 4.87 | 5.00 | 4.76 | 0.14 |
| sacks | 1.40 | 1.26 | 1.24 | 1.30 | 1.34 | 1.32 | 1.37 | 1.37 | 1.27 | 1.29 | 0.05 |
| interceptions | 0.51 | 0.49 | 0.42 | 0.45 | 0.40 | 0.38 | 0.41 | 0.44 | 0.39 | 0.48 | 0.05 |

## 2. How much a team's season carries to its next (correlation across the 24 teams, mean of the transitions)

| | Stage 33 | market |
|-|-|-|
| win % | +0.19 | +0.19 |
| points | +0.05 | +0.22 |
| points allowed | +0.39 | +0.12 |
| run share | +0.12 | +0.22 |
| passing yards | +0.30 | +0.37 |
| rushing yards | +0.26 | +0.02 |
| sacks | +0.12 | +0.08 |

## 3. Talent and records

| | Stage 33 | market |
|-|-|-|
| starters' rating, spread between teams (sd), by season | 0.009 0.009 0.008 0.007 0.007 0.008 0.009 0.009 0.009 0.009 | 0.009 0.009 0.008 0.008 0.007 0.007 0.008 0.008 0.008 0.008 |
| win % spread (sd), mean | 0.152 | 0.153 |
| seasons of 2 wins or fewer / 12 or more | 3 / 2 | 2 / 3 |

## 4. Turnover and careers

| | Stage 33 | market |
|-|-|-|
| men kept by their team a year on | 90% | 67% |
| years in the league, a man on a 53 (mean) | 5.52 | 3.78 |
| a stint on the 53s that ended: median / mean seasons (from his first seen) | 5 / 4.75 | 2 / 2.74 |

## 5. The market (where it ran)

**Stage 33**: no market off-seasons.

**market**

| season | top league wants (class lean) | picks: corr of a man's want with how early he went | trades | signed | cut | free agents left / retired from the pool |
|-|-|-|-|-|-|-|
| S1 | DE 0.60, OL 0.57, OLB 0.56, CB 0.56 | +0.11 | 1 | 72 | 888 | 155 / 451 |
| S2 | CB 0.54, OL 0.50, QB 0.47, FS 0.44 | +0.11 | 7 | 167 | 888 | 161 / 559 |
| S3 | CB 0.73, QB 0.64, OLB 0.61, FS 0.60 | +0.15 | 7 | 169 | 888 | 155 / 573 |
| S4 | CB 0.76, FS 0.64, OLB 0.59, SS 0.57 | +0.13 | 7 | 160 | 888 | 156 / 567 |
| S5 | QB 0.83, CB 0.70, FS 0.58, WR 0.53 | +0.08 | 7 | 176 | 888 | 158 / 569 |
| S6 | OL 0.92, QB 0.87, CB 0.80, OLB 0.67 | +0.28 | 3 | 175 | 888 | 166 / 556 |
| S7 | OL 0.89, QB 0.86, CB 0.74, DE 0.70 | +0.09 | 4 | 176 | 888 | 152 / 573 |
| S8 | CB 1.00, FS 0.78, OL 0.66, OLB 0.66 | +0.05 | 7 | 172 | 888 | 153 / 573 |
| S9 | CB 0.78, OL 0.72, FS 0.59, OLB 0.51 | +0.22 | 3 | 180 | 888 | 156 / 560 |

A team's top want changes from one off-season to the next 88% of the time.

Men at each place on a 53 (fewest – most, any team any season): CB 2–6, DE 2–5, DT 2–5, FB 1–2, FS 1–3, K 1–2, LS 1–2, MLB 1–4, NT 1–2, OL 7–10, OLB 2–5, P 1–2, QB 2–4, RB 1–4, SS 1–3, TE 1–4, WR 3–7

