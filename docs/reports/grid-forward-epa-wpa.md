# Grid Iron: the league played forward ten seasons under the EPA/WPA off-season

22 December 2026, the owner's question: say the league just got hot on the new stats. The past seasons are past, and
this season and the next ten are new. How do the major statistics and team-quality heuristics shift?

**How it was played.** Two runs went from the live league as it stands: seasons 0–4 as played, the save at the end of
season 4. Both used the same game (0a20c03), playing seasons 5–14 on GitHub (the data repo's `forward.yml` and
`forward-more.yml`, branches `forward/epa-wpa` and `forward/control`):
- **Market:** the current off-season. Teams read last season's EPA and WPA by position, and draft, sign, trade and
  cut toward it, under the cap, with the 90-man camp.
- **Control:** the Stage 33 off-season (fill fixed quotas, keep the best), on the same game from the same start.

The difference between them is the off-season's doing. The live seasons 0–4 were played on an older engine. Season 4
has no EPA or WPA lines, so the market's first off-season (season 5) had nothing to read. **Its reads shape seasons
6–14.** One league of 24 teams over ten seasons is noisy, so read what follows as directions.

Read-out: `node tools/league/forward.mjs <folder> 5`. The full tables for both runs are at the end.

## The answer in short

**Phase 1 (seasons 6–9): the league chases the passing game.**
- QB, then WR and RB, top the importance read, and QB is every year's first want.
- Pay moves to them: QB 5.7% → 12–13%, WR 11.8% → 18%, RB 5.8% → 9%. It moves away from DE (9.6% → 4%), TE and
  MLB.
- The league passes worse than the control: yards an attempt 8.56 vs 8.79, passer EPA a game 7.7 vs 9.1. It runs
  more: run share 59.0% vs 58.0%.
- Run share goes with winning more than in the control (+0.34 vs +0.17).

**Phase 2 (seasons 10–14): it turns to the run game, the line, then the back of the defence.**
- RB becomes the first want (S10–S14).
- WR pay falls back from 18% to 9%, and OL pay rises from 11% to 18.5%.
- CB pay goes to about 11–12%.
- By season 14 the importance read is led by **FS, SS and MLB**: the middle and back of the defence. This is what
  WPA counts that EPA undercounts.

**Ten seasons on (S11–S14 against the control):**

| | live S0–4 | market S11–14 | control S11–14 |
|-|-|-|-|
| points a game | 25.6 | 25.7 | 26.0 |
| passing yards | 209 | 197 | 206 |
| rushing yards | 156 | 169 | 163 |
| run share % | 57.6 | 59.6 | 58.4 |
| yards an attempt | 8.90 | 8.69 | 8.78 |
| yards a carry | 4.85 | 5.03 | 4.94 |
| passer EPA a game | – | 8.7 | 9.2 |
| win % spread (sd) | 0.155 | **0.122** | 0.151 |
| best record (mean) | 11.0 | 10.3 | 11.0 |
| points ↔ winning (corr) | +0.58 | **+0.44** | +0.65 |
| yards an attempt ↔ winning | +0.39 | **+0.17** | +0.55 |
| starters' rating ↔ winning | – | **+0.07** | +0.32 |
| starters' mean rating, S14 | – | 0.677 | 0.669 |
| men kept by their team a year on | – | 68–69% | 83–86% |
| a 53's mean years in the league, S14 | – | **4.1** | 5.6 |
| a stint's median length, S14 | – | 4 seasons | 9 seasons |

**What it means:**
1. **A more run-heavy league:** +6 rushing yards and −9 passing yards a game against the control, scoring the same.
2. **More parity:** records bunch closer, with no 12-win team in seasons 11–14.
   - Once the whole league buys what wins, what wins stops telling the teams apart. Points, yards an attempt and the
     starters' ratings all go with winning far less than in the control.
   - Whose rookies hit, and luck, decide more.
3. **No stable identities and no dynasties.** A team's record carries to its next season about as little as in the
   control (+0.08 vs +0.02, S11–14). The top four rarely repeat.
4. **Faster turnover**, though drifting back up: years in the league 3.2 at S8, then 4.1 at S14. Still well under
   the control's 5.6.

## Against my own hypotheses (checked 22 December)

What the seasons did that my earlier explanations didn't predict. Figures are means over S6–10 and S11–14, from each
game's team lines and the off-season rosters (market against control).

1. **The defence came last, not first.** My one-season study put CB, DT, MLB and FS up by WPA. The league instead
   chased QB, WR and RB for four seasons. The middle and back of the defence led the read only in S14.
2. **Passing got worse even when the lines recovered.** I'd guessed the market passed worse because it let the lines
   thin. In phase 2 it paid the OL 18.5% and the line's and DE's ratings came back (OL 0.568 → 0.583, DE 0.661 →
   0.672). The QB and WR starters rate the same or higher than the control's. Still, yards an attempt in S14 were
   8.43 against 9.02, and passer EPA 8.5 against 10.5.
   - A line's rating doesn't predict its sacks allowed in either league (+0.17 / −0.01 market, +0.12 / +0.03
     control: if anything, better lines allow more).
   - The market's DBs did rate higher (0.707 vs 0.698), which would suppress passing league-wide. But a team's DB
     rating doesn't predict the pass yards it allows (+0.07 / +0.01; control −0.34 / −0.02).
   - **Unexplained.**
3. **"Everyone buys what wins, so talent stops separating teams" is only part of it.**
   - Without kickers and punters, the starters' rating goes with winning +0.02 against the control's +0.18 (S11–14).
   - With them it's +0.07 against +0.32.
   - In the control, the K/P spread between teams carries a good part of "talent wins". In the market every team has
     a top kicker, so that spread is gone.
   - Even in the control, the rest of the roster's rating predicts winning weakly. The rating (`valueOf`) is a poor
     summary of what wins in both leagues.
4. **Clock control didn't become a winning edge.** The 60-game study had runs adding wins late. Time of possession
   goes with winning about equally in both leagues (+0.46 / +0.39 market, +0.49 / +0.34 control). Run share's link
   to winning, high in phase 1 (+0.34), faded to +0.21, about the control's +0.17.
5. **Turnover reversed.** Years in the league fell toward the owner's 2–3 (3.2 at S8), then climbed back to 4.1 by
   S14, while the share kept by their team held at 68%. Men move between teams more but stay in the league longer;
   the median stint rose from 1 to 4 seasons.
6. **No stories.** The market was meant to let talent gather on some teams. The spread of starters' ratings between
   teams never widened (0.007–0.009 in both), and records bunched closer than in the control.
7. **Takeaways stopped marking winners in both leagues** (live S0–4 +0.40; S11–14 +0.24 market, +0.21 control).
   That's the engine, not the off-season.

## Why: the counter-results investigated (22 December)

The owner asked whether my read was a guess that met reality, or a defect in how the defence is valued. It's both: a
defect in how positions are valued (for every position, not only the defence), and a property of the engine that
makes most positions matter less than football says they should. Evidence below; the scripts are
`tools/grid-leverage.mjs` and the read-outs in this report.

### A. The ground truth: what a position is worth to winning, measured directly

`tools/grid-leverage.mjs` takes one team's starters at a position, swaps them for the league's best men there (by
rating), then its worst, and plays the same 60 games both ways: same seeds, same opponents, the staffs reset each
game. The change in point margin is that position's real leverage. The league as written, 24 teams:

| Position | Rating range swapped | Margin a game, best − worst | Wins |
|-|-|-|-|
| OLB | 0.60 → 0.73 | **+9.8 ± 2.7** | +22% |
| CB | 0.62 → 0.81 | **+9.1 ± 2.9** | +24% |
| MLB | 0.61 → 0.78 | **+5.0 ± 3.4** | −3% |
| P | 0.53 → 0.87 | +2.7 ± 2.5 | +4% |
| K | 0.56 → 0.89 | +2.4 ± 2.7 | −1% |
| WR (all three) | 0.65 → 0.80 | +2.4 ± 2.8 | +8% |
| FS | 0.62 → 0.74 | +1.7 ± 2.7 | +4% |
| RB | 0.66 → 0.82 | +1.3 ± 2.6 | +3% |
| OL (all five) | 0.45 → 0.69 | +0.2 ± 2.9 | +1% |
| QB | 0.68 → 0.93 | −1.2 ± 2.6 | +5% |
| TE | 0.53 → 0.68 | −1.4 ± 2.7 | −1% |
| SS | 0.62 → 0.72 | −1.5 ± 2.5 | −12% |
| DT | 0.50 → 0.65 | −2.1 ± 2.9 | −8% |
| DE | 0.60 → 0.76 | −2.7 ± 2.5 | +1% |

(No team starts a fullback or nose tackle.)

**Only the linebackers and corners move games by much.** Quarterback, the line on both sides, the backs and the
receivers move them by less than the noise, across the league's whole range. My one-season study's top position
(CB) was right; the league's read (QB, RB, WR) was the furthest from it.

The swap does reach the game. A quarterback with every attribute cut to a tenth collapses (3–33, 37 passing yards),
so attributes matter at the extremes. Across the range real players span, at most positions, they barely do.

### B. Why the read was wrong: it measured who was credited, not what mattered

1. **Importance tracks credit volume.** Across positions, how many plays a position gets credited on a game predicts
   its importance at **0.84–0.90** (both leagues, S6–14). The QB (25 a game) and RB (34) are in on nearly everything;
   their EPA is the team's offence. A team's offence going with winning made them "important", whatever caused it.
2. **The credit misses what the high-leverage positions do.**
   - OLBs are credited on 17 plays a game at about 0 EPA a play: tackles after gains, coverage when thrown at.
   - Their value (rushing the passer, coverage that makes a quarterback look elsewhere, pursuit that closes a run
     down) is mostly uncredited.
   - Linemen are credited almost only when beaten (OL: 1.2 plays a game at −0.71 a play).
   - Kickers and punters are never credited: kicks aren't snaps with men on them.
3. **A player's EPA is mostly not him.** The same man's EPA a play from one season to the next carries only 0.05–0.20
   at every position (QB 0.17, RB 0.20, CB 0.18, OLB 0.05). Within a season, a starter's rating goes with his own
   EPA a play at only 0.05–0.45. The read bought last season's luck.
4. **One season of 24 teams is noise.** A position's importance moves 0.10–0.26 (sd) from season to season, as big
   as the differences between positions.

So the read was a defect in the valuation method. Positions are judged by the team results that flow through the
credited men (correlation), not by what their talent does to results (cause).

### C. Why most positions matter so little: the duel roll

The block, rush and many other contests are settled by the matchup roll (`matchup.js`, MX-7 … MX-9):
- Each side picks a trait (power, agility, speed, technique), weighted toward its best.
- The pair of traits settles it, rock-paper-scissors style: a quarter won, a half escaped, a quarter countered.
- The skill gap counts only when the two traits are opposites (one pair in four). Even then it moves the result one
  step, with a chance equal to the gap.

So the size of the gap barely changes who wins:
- **A line cut to a tenth of its blocking** (skill 0.05 against starters around 0.6) still wins 22% of its block
  steps and loses 22%, against 30% and 18% at full strength.
- **It allows 3.9 pressures a game against 3.1, and no more sacks** (1.1 against 1.3). Its run game collapses (187
  → 76 yards), because a run needs many blocks to hold at once.
- **Rushers cut to a tenth** do get almost no sacks (2.0 → 0.1). The rush goes through more rolls (a rusher must win
  through to the passer), and each one shaves his chances.

The positions with leverage (OLB, CB, MLB) do their work mostly by movement (speed to the ball, staying with a man,
closing on a carrier), where attributes act continuously, not through a roll whose pairing decides it.

### D. Each counter-result, explained

1. **The defence came last.** The read rewarded credit volume (B1) and last season's luck (B3), and the offence
   holds both. The defence's leverage is real (A) but sits in uncredited work (B2).
2. **Passing stayed worse though the lines recovered.**
   - The lines barely matter to passing (A: OL +0.2; C: pressure hardly moves with blocking).
   - The gap itself is small: yards an attempt 8.62 against 8.78 over S6–14, split between shorter throws (air yards
     4.67 against 4.72) and less after the catch (5.30 against 5.42).
   - In the market, the CB and OLB starters rate 0.733 against 0.720 and 0.658 against 0.653 by S14. The market
     spread the high-leverage defensive positions better, which lowers every offence's yards.
   - Running more doesn't hurt passing: teams that run more average *more* yards an attempt (+0.38, +0.24).
3. **Talent stopped predicting wins.**
   - *(Withdrawn 22 December: I had put this on the kickers. Their own rating goes with winning at −0.04, and they only
     loomed large as a fifth of the spread in my flat roster average. See docs/GRIDIRON-LEVERAGE-PROPOSAL.md, F1.)*
   - The real cause: no place's own rating goes with winning above about 0.27, because the matchup roll is blind to
     level (GRIDIRON-LEVERAGE-PROPOSAL.md, F2).
   - The roster's mean rating weighs every position alike, though only three move games (A). A team's quality is
     mostly its OLB, CB and MLB, which a flat mean dilutes.
   - With kickers left out, it predicts weakly in both leagues (+0.02 market, +0.18 control).
4. **Clock control didn't become an edge.** The off-season changes rosters, not play calling (OS-10), so nothing
   could make a team control the clock. Time of possession goes with winning equally in both leagues.
5. **Turnover "reversed".** A cohort effect, not a change in churn.
   - The first market off-seasons cleared out the old men at once: S6 had 310 expiring contracts and 28% rookies on
     the 53s.
   - That young cohort is still in the league and ageing together. The mean age went 24.9 → 25.6, rookies 28% →
     20%, retirements 27 → 1 a season.
   - The share kept by their team stayed flat (68%). Years in the league will plateau once that cohort starts to
     retire.
6. **No stories.**
   - The cap prices a man by his share of the league at his position. A team with many top men can't keep them, so
     good teams are pulled back: a team's rating change next season goes against its level at −0.31, against the
     control's −0.20.
   - Payroll barely buys rating (+0.20).
   - The market also buys the wrong things (B), so money doesn't gather the talent that wins either.
7. **Takeaways stopped marking winners.** They're luck: a team's takeaways a game carry to its next season at −0.03
   (market) and +0.11 (control). The live league's +0.40 over five seasons, against +0.21–0.24 here, is within that
   noise.

### E. What it points to (for the owner to decide; nothing changed)

1. **Value positions by leverage, not credit.** The off-season could measure what a position is worth the way A
   does: what better men there do to a team's results (the league's own games, or a swap test each off-season). The
   alternative is crediting more of the work (pressure, coverage that turned a throw away, gap fits) and reading it
   over several seasons.
2. **The duel roll's sensitivity to skill is a design question.** As built (MX-7 … MX-9), a block is mostly the pick
   of traits. If linemen and quarterbacks should matter as they do in football, the skill gap needs to count on
   every pairing, not only opposites. This is an engine change, to be agreed first.

## To check (oddities, not findings)

- **Kickers and punters:** starters rated 0.817 and 0.787 at S14 under the market, against 0.728 and 0.699 under the
  control. They are about 1% of pay each, so every team can afford the best. That may be fine, but the size of it
  needs a look.
- **The line's pay rose (to 18.5%), but its starters' rating stayed below the control's** (0.583 vs 0.596).
  Ratings are what a man is; pay is by his share of the league's men at his place. Why paying more bought less needs
  a look.
- **Mild inflation:** the starters' mean rating rose 0.021 over ten seasons, against the control's 0.013. The owner
  asked for no inflation (OS-16 bounds the class), so the extra growth likely comes from younger men developing.
- The league-wide importance numbers aren't in `offseason.json`: `reads.league` is a property on an array, which
  JSON drops. The read-out recomputes it from the teams' reads. The runner should write it.

## Full tables

### Market (the EPA/WPA off-season)

`/tmp/claude-0/-home-claude/dfa1b6ef-d8b5-5815-a00e-d6f2e27dc2c0/scratchpad/f-epa-wpa`: seasons 0–4 the live league as played, **5–14** played forward (in bold).

#### 1. The league by season (per team, per game)

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.6 | 25.9 | 24.4 | 26.0 | 26.9 | 26.0 | 23.9 | 24.0 | 25.1 | 25.2 | 25.4 | 25.0 | 26.6 | 26.1 | 25.2 |
| passing yards | 205.7 | 216.4 | 201.3 | 204.3 | 216.3 | 207.8 | 192.9 | 201.3 | 193.8 | 198.8 | 192.9 | 198.6 | 198.8 | 197.8 | 191.8 |
| rushing yards | 150.8 | 149.3 | 152.3 | 163.4 | 162.1 | 155.3 | 157.7 | 146.5 | 164.5 | 168.4 | 171.0 | 161.1 | 174.2 | 173.6 | 168.3 |
| run share % | 57.5 | 56.5 | 58.5 | 58.6 | 57.0 | 57.3 | 59.0 | 57.7 | 59.3 | 59.0 | 59.9 | 58.7 | 59.7 | 60.4 | 59.7 |
| completion % | 74.0 | 73.4 | 75.0 | 74.0 | 74.2 | 73.7 | 73.7 | 74.4 | 74.2 | 73.6 | 73.9 | 73.5 | 74.0 | 73.3 | 73.6 |
| yards an attempt | 8.79 | 8.92 | 8.77 | 8.94 | 9.07 | 8.57 | 8.53 | 8.46 | 8.52 | 8.62 | 8.65 | 8.59 | 8.78 | 8.96 | 8.43 |
| yards a carry | 4.73 | 4.71 | 4.72 | 4.98 | 5.09 | 4.76 | 4.82 | 4.48 | 4.92 | 5.04 | 5.13 | 4.85 | 5.16 | 5.11 | 5.00 |
| sacks | 1.40 | 1.34 | 1.32 | 1.24 | 1.35 | 1.32 | 1.46 | 1.37 | 1.25 | 1.40 | 1.28 | 1.30 | 1.32 | 1.29 | 1.25 |
| interceptions thrown | 0.51 | 0.45 | 0.39 | 0.38 | 0.45 | 0.48 | 0.45 | 0.48 | 0.42 | 0.39 | 0.39 | 0.40 | 0.43 | 0.43 | 0.38 |
| passer EPA a game | – | – | – | – | – | 8.54 | 6.90 | 7.65 | 7.48 | 8.51 | 7.93 | 8.45 | 9.10 | 8.91 | 8.52 |

#### 2. What went with winning (correlation with win % across the 24 teams)

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| points | +0.50 | +0.65 | +0.37 | +0.74 | +0.62 | +0.53 | +0.65 | +0.70 | +0.65 | +0.70 | +0.68 | +0.44 | +0.61 | +0.48 | +0.21 |
| points allowed | -0.75 | -0.45 | -0.59 | -0.56 | -0.75 | -0.28 | -0.77 | -0.69 | -0.67 | -0.61 | -0.40 | -0.34 | -0.47 | -0.56 | -0.60 |
| yards an attempt | +0.35 | +0.29 | +0.38 | +0.50 | +0.42 | +0.25 | +0.62 | +0.71 | +0.67 | +0.41 | +0.50 | +0.23 | +0.24 | -0.03 | +0.23 |
| yards a carry | +0.46 | +0.43 | +0.11 | +0.30 | +0.22 | +0.35 | +0.49 | +0.45 | +0.37 | +0.54 | +0.35 | +0.45 | +0.43 | +0.19 | +0.06 |
| run share | +0.07 | -0.04 | +0.15 | +0.20 | -0.21 | +0.04 | +0.15 | +0.44 | +0.58 | +0.38 | +0.14 | +0.44 | +0.48 | -0.12 | +0.05 |
| sacks (defence) | +0.22 | +0.44 | +0.10 | +0.33 | +0.61 | -0.22 | +0.18 | -0.06 | +0.22 | +0.02 | +0.28 | +0.06 | +0.47 | +0.31 | +0.29 |
| takeaways | +0.18 | +0.45 | +0.38 | +0.55 | +0.43 | +0.28 | +0.33 | +0.14 | +0.02 | -0.08 | +0.19 | +0.29 | +0.27 | +0.26 | +0.13 |
| interceptions thrown | -0.19 | -0.24 | -0.07 | -0.16 | -0.43 | -0.31 | -0.27 | -0.44 | -0.31 | -0.49 | -0.36 | -0.08 | -0.67 | +0.44 | -0.37 |
| passer EPA | – | – | – | – | – | +0.46 | +0.69 | +0.81 | +0.66 | +0.48 | +0.66 | +0.45 | +0.44 | +0.23 | +0.43 |

#### 3. How even the teams are, and how much a team carries to its next season

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| win % spread (sd) | 0.134 | 0.126 | 0.171 | 0.156 | 0.190 | 0.112 | 0.158 | 0.133 | 0.161 | 0.134 | 0.141 | 0.112 | 0.134 | 0.131 | 0.112 |
| teams at 2 wins or fewer / 12 or more | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 0 | 1 / 0 | 0 / 0 | 0 / 0 | 1 / 0 | 0 / 0 | 1 / 0 | 0 / 0 | 0 / 0 |
| best / worst record (wins) | 11 / 3 | 10 / 4 | 11 / 3 | 11 / 3 | 12 / 0 | 10 / 3 | 11 / 2 | 10 / 2 | 11 / 3 | 11 / 4 | 10 / 1 | 10 / 3 | 10 / 2 | 11 / 3 | 10 / 4 |
| starters' rating: league mean | – | – | – | – | – | 0.656 | 0.655 | 0.658 | 0.660 | 0.663 | 0.667 | 0.671 | 0.673 | 0.675 | 0.677 |
| starters' rating: spread between teams (sd) | – | – | – | – | – | 0.006 | 0.008 | 0.008 | 0.007 | 0.008 | 0.008 | 0.009 | 0.008 | 0.008 | 0.007 |
| starters' rating with win % (corr) | – | – | – | – | – | +0.10 | +0.53 | +0.42 | +0.09 | +0.07 | +0.36 | +0.39 | +0.02 | -0.01 | -0.11 |
| win % carried from last season (corr) | – | +0.25 | -0.16 | +0.12 | +0.01 | +0.16 | -0.05 | +0.29 | +0.37 | +0.32 | +0.33 | -0.02 | -0.36 | +0.39 | +0.32 |
| points carried (corr) | – | -0.08 | +0.36 | +0.30 | +0.05 | +0.01 | -0.07 | +0.44 | +0.55 | +0.40 | +0.41 | -0.41 | +0.19 | -0.00 | -0.13 |
| points allowed carried (corr) | – | +0.22 | +0.08 | +0.13 | -0.29 | +0.09 | -0.01 | +0.20 | +0.37 | +0.31 | -0.11 | -0.08 | +0.21 | +0.00 | +0.11 |
| run share carried (corr) | – | +0.37 | +0.16 | -0.01 | +0.06 | +0.11 | +0.02 | +0.36 | +0.34 | +0.64 | +0.23 | -0.11 | -0.16 | -0.05 | +0.41 |
| last season's top 4 still top 4 | – | 1 | 1 | 0 | 0 | 0 | 0 | 2 | 1 | 2 | 0 | 0 | 0 | 1 | 1 |

#### 4. Where the talent and the pay sit (starters' mean rating by place; each place's share of the league's pay)

| starters' rating | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | 0.794 | 0.805 | 0.813 | 0.810 | 0.808 | 0.813 | 0.816 | 0.825 | 0.832 | 0.835 |
| RB | – | – | – | – | – | 0.749 | 0.753 | 0.759 | 0.765 | 0.773 | 0.780 | 0.780 | 0.783 | 0.776 | 0.782 |
| FB | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| WR | – | – | – | – | – | 0.709 | 0.707 | 0.714 | 0.719 | 0.723 | 0.727 | 0.731 | 0.729 | 0.733 | 0.734 |
| TE | – | – | – | – | – | 0.604 | 0.602 | 0.606 | 0.605 | 0.611 | 0.610 | 0.621 | 0.624 | 0.624 | 0.624 |
| OL | – | – | – | – | – | 0.582 | 0.578 | 0.571 | 0.569 | 0.568 | 0.569 | 0.572 | 0.577 | 0.579 | 0.583 |
| DE | – | – | – | – | – | 0.672 | 0.665 | 0.666 | 0.662 | 0.661 | 0.660 | 0.667 | 0.669 | 0.670 | 0.672 |
| DT | – | – | – | – | – | 0.553 | 0.550 | 0.550 | 0.554 | 0.559 | 0.567 | 0.571 | 0.576 | 0.577 | 0.576 |
| NT | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| OLB | – | – | – | – | – | 0.648 | 0.642 | 0.645 | 0.649 | 0.650 | 0.653 | 0.652 | 0.654 | 0.657 | 0.658 |
| MLB | – | – | – | – | – | 0.654 | 0.650 | 0.652 | 0.654 | 0.655 | 0.657 | 0.657 | 0.654 | 0.656 | 0.655 |
| CB | – | – | – | – | – | 0.704 | 0.706 | 0.718 | 0.721 | 0.726 | 0.730 | 0.733 | 0.731 | 0.733 | 0.733 |
| FS | – | – | – | – | – | 0.652 | 0.664 | 0.665 | 0.670 | 0.667 | 0.674 | 0.676 | 0.677 | 0.676 | 0.682 |
| SS | – | – | – | – | – | 0.649 | 0.656 | 0.664 | 0.672 | 0.678 | 0.684 | 0.690 | 0.687 | 0.683 | 0.685 |
| K | – | – | – | – | – | 0.744 | 0.744 | 0.753 | 0.755 | 0.777 | 0.787 | 0.794 | 0.802 | 0.798 | 0.817 |
| P | – | – | – | – | – | 0.701 | 0.718 | 0.727 | 0.737 | 0.744 | 0.754 | 0.768 | 0.774 | 0.779 | 0.787 |

| pay share % | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | 5.7 | 6.8 | 12.5 | 13.5 | 12.4 | 12.5 | 10.9 | 13.9 | 12.8 | 10.9 |
| RB | – | – | – | – | – | 5.8 | 6.1 | 8.2 | 9.0 | 9.4 | 9.2 | 9.4 | 10.2 | 12.1 | 11.5 |
| FB | – | – | – | – | – | 1.9 | 2.1 | 1.1 | 1.0 | 0.7 | 1.0 | 0.6 | 0.7 | 0.9 | 0.9 |
| WR | – | – | – | – | – | 11.8 | 11.0 | 16.0 | 18.3 | 18.3 | 18.0 | 16.1 | 11.8 | 10.1 | 9.1 |
| TE | – | – | – | – | – | 5.8 | 6.5 | 4.1 | 3.1 | 2.9 | 3.3 | 4.9 | 6.3 | 6.2 | 5.0 |
| OL | – | – | – | – | – | 15.9 | 12.4 | 8.7 | 11.2 | 15.9 | 12.8 | 11.4 | 13.2 | 16.0 | 18.5 |
| DE | – | – | – | – | – | 9.6 | 10.2 | 7.8 | 4.5 | 4.1 | 4.8 | 4.3 | 4.2 | 4.0 | 4.1 |
| DT | – | – | – | – | – | 6.2 | 7.3 | 6.0 | 6.7 | 7.2 | 8.4 | 7.7 | 7.5 | 6.7 | 6.7 |
| NT | – | – | – | – | – | 1.2 | 0.9 | 0.8 | 0.9 | 1.1 | 1.3 | 1.3 | 1.2 | 1.2 | 0.8 |
| OLB | – | – | – | – | – | 7.5 | 8.4 | 7.6 | 8.0 | 6.9 | 6.3 | 5.4 | 4.7 | 5.2 | 6.4 |
| MLB | – | – | – | – | – | 6.2 | 6.0 | 4.6 | 4.1 | 3.8 | 3.2 | 4.4 | 4.2 | 3.6 | 4.6 |
| CB | – | – | – | – | – | 9.9 | 10.0 | 11.3 | 10.0 | 8.9 | 9.7 | 12.4 | 11.5 | 11.6 | 10.8 |
| FS | – | – | – | – | – | 4.0 | 4.1 | 3.9 | 3.5 | 2.4 | 2.7 | 3.6 | 3.6 | 3.1 | 3.6 |
| SS | – | – | – | – | – | 3.6 | 4.1 | 4.8 | 3.5 | 3.5 | 4.2 | 4.6 | 4.2 | 3.7 | 4.1 |
| K | – | – | – | – | – | 1.5 | 0.8 | 0.9 | 0.9 | 0.8 | 0.9 | 0.9 | 1.0 | 0.9 | 1.0 |
| P | – | – | – | – | – | 1.6 | 1.3 | 0.8 | 0.9 | 0.9 | 0.9 | 1.1 | 1.1 | 1.0 | 1.0 |

**Men at each place on a 53, league mean (fewest–most of any team)**

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | 3.0 (3–3) | 3.1 (3–4) | 3.1 (3–4) | 3.1 (3–4) | 3.0 (3–4) | 3.0 (3–4) | 3.0 (3–3) | 3.0 (3–4) | 3.0 (3–4) | 3.1 (3–4) |
| RB | – | – | – | – | – | 3.0 (3–3) | 3.0 (3–4) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.1 (3–4) | 3.0 (3–4) | 3.1 (3–4) | 3.0 (3–4) | 3.0 (3–4) |
| FB | – | – | – | – | – | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–2) | 1.1 (1–2) | 1.0 (1–1) | 1.0 (0–1) | 1.0 (1–1) | 1.0 (1–2) | 1.0 (1–2) | 1.0 (1–1) |
| WR | – | – | – | – | – | 6.0 (6–6) | 6.1 (6–7) | 6.0 (6–7) | 6.0 (6–7) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (5–6) | 6.0 (6–6) | 6.0 (5–6) |
| TE | – | – | – | – | – | 3.0 (2–3) | 3.0 (2–4) | 3.1 (3–4) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (2–4) | 3.0 (2–3) |
| OL | – | – | – | – | – | 9.0 (8–9) | 8.9 (7–9) | 8.7 (7–9) | 8.9 (7–9) | 8.9 (8–9) | 8.9 (8–9) | 9.0 (8–9) | 8.9 (8–9) | 9.0 (9–9) | 9.0 (9–9) |
| DE | – | – | – | – | – | 4.0 (4–5) | 3.9 (3–4) | 4.0 (3–4) | 3.9 (3–4) | 4.0 (4–4) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (3–4) |
| DT | – | – | – | – | – | 3.9 (3–4) | 4.0 (3–4) | 4.0 (4–4) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (4–4) | 4.0 (4–5) | 4.0 (3–4) | 4.0 (4–4) | 4.0 (3–4) |
| NT | – | – | – | – | – | 1.0 (1–2) | 1.1 (1–2) | 1.0 (0–2) | 1.2 (1–2) | 1.1 (1–2) | 1.1 (1–2) | 1.0 (1–1) | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–1) |
| OLB | – | – | – | – | – | 4.0 (3–5) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (3–4) | 4.0 (3–5) | 4.0 (3–4) | 4.0 (4–4) | 4.0 (4–4) |
| MLB | – | – | – | – | – | 3.0 (2–3) | 2.9 (2–3) | 2.9 (2–3) | 3.0 (2–3) | 3.0 (2–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (2–3) | 3.0 (2–3) |
| CB | – | – | – | – | – | 5.0 (4–5) | 5.0 (4–6) | 5.0 (4–5) | 4.9 (4–5) | 5.0 (5–5) | 5.0 (4–5) | 5.0 (4–5) | 4.9 (4–5) | 5.0 (4–5) | 5.0 (4–5) |
| FS | – | – | – | – | – | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–3) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (1–3) | 2.0 (1–2) | 2.0 (2–2) | 2.0 (1–2) | 2.0 (1–3) |
| SS | – | – | – | – | – | 2.0 (2–3) | 2.0 (2–3) | 2.1 (2–3) | 2.0 (1–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.1 (2–3) |
| K | – | – | – | – | – | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–2) | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–2) |
| P | – | – | – | – | – | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–2) | 1.0 (1–2) | 1.0 (1–2) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) |

#### 5. What the league read (the off-season before each season)

A place's importance is how its men's EPA a game and WPA a game went with winning, averaged (recomputed from the teams' reads, last season's alone). The league's wants are the class's lean.

| season | importance, top five | the league's wants (lean), top four | wanted men drafted earlier (corr) | trades | signed | cut |
|-|-|-|-|-|-|-|
| S5 | nothing to read | – | – | 8 | 139 | 888 |
| S6 | QB 0.47, TE 0.31, CB 0.31, WR 0.31, OLB 0.30 | QB 1.00, CB 0.71, WR 0.70, RB 0.60 | +0.13 | 1 | 65 | 888 |
| S7 | WR 0.70, QB 0.70, RB 0.66, DT 0.43, FS 0.29 | QB 1.00, RB 0.93, WR 0.89, SS 0.61 | +0.15 | 9 | 204 | 888 |
| S8 | QB 0.81, RB 0.70, WR 0.66, OL 0.48, DT 0.32 | QB 1.00, WR 0.83, RB 0.67, CB 0.25 | +0.13 | 9 | 165 | 888 |
| S9 | RB 0.68, QB 0.66, WR 0.53, DE 0.46, SS 0.39 | QB 1.00, RB 0.83, WR 0.73, OLB 0.25 | +0.16 | 10 | 151 | 888 |
| S10 | RB 0.66, QB 0.42, CB 0.39, MLB 0.37, TE 0.35 | RB 1.00, QB 0.87, WR 0.42, CB 0.33 | +0.07 | 8 | 175 | 888 |
| S11 | RB 0.64, QB 0.60, SS 0.47, TE 0.43, FS 0.43 | RB 1.00, QB 0.94, CB 0.65, SS 0.54 | +0.19 | 8 | 164 | 888 |
| S12 | QB 0.45, DT 0.40, RB 0.38, CB 0.29, TE 0.25 | QB 1.00, RB 0.92, CB 0.56, SS 0.55 | +0.22 | 9 | 165 | 888 |
| S13 | RB 0.69, CB 0.43, QB 0.41, TE 0.29, SS 0.29 | RB 1.00, QB 0.65, CB 0.36, TE 0.30 | +0.11 | 7 | 159 | 888 |
| S14 | FS 0.47, SS 0.45, MLB 0.45, RB 0.39, DT 0.36 | RB 1.00, QB 0.61, SS 0.35, CB 0.34 | +0.15 | 8 | 176 | 888 |

#### 6. Turnover and careers (from the off-season rosters)

| season | men kept by their team from last season | a 53's mean years in the league | stints that ended: median / mean seasons |
|-|-|-|-|
| S5 | – | 4.17 | – |
| S6 | 64% | 3.73 | 1 / 1.00 |
| S7 | 67% | 3.37 | 1 / 1.49 |
| S8 | 69% | 3.24 | 2 / 2.07 |
| S9 | 71% | 3.28 | 3 / 2.54 |
| S10 | 68% | 3.40 | 3 / 3.02 |
| S11 | 68% | 3.56 | 3 / 3.43 |
| S12 | 68% | 3.75 | 3 / 3.77 |
| S13 | 68% | 3.83 | 5 / 4.53 |
| S14 | 69% | 4.06 | 4 / 4.51 |

### Control (the Stage 33 off-season)

`/tmp/claude-0/-home-claude/dfa1b6ef-d8b5-5815-a00e-d6f2e27dc2c0/scratchpad/f-control`: seasons 0–4 the live league as played, **5–14** played forward (in bold).

#### 1. The league by season (per team, per game)

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| points | 24.6 | 25.9 | 24.4 | 26.0 | 26.9 | 25.5 | 25.2 | 25.9 | 24.8 | 26.1 | 25.1 | 25.4 | 26.6 | 25.7 | 26.3 |
| passing yards | 205.7 | 216.4 | 201.3 | 204.3 | 216.3 | 198.7 | 207.1 | 211.1 | 198.1 | 211.6 | 206.8 | 198.7 | 210.2 | 202.7 | 213.3 |
| rushing yards | 150.8 | 149.3 | 152.3 | 163.4 | 162.1 | 166.6 | 155.9 | 152.4 | 160.6 | 158.5 | 160.7 | 163.2 | 159.8 | 168.9 | 161.5 |
| run share % | 57.5 | 56.5 | 58.5 | 58.6 | 57.0 | 59.5 | 58.2 | 56.6 | 59.2 | 57.8 | 58.1 | 59.0 | 57.8 | 58.5 | 58.2 |
| completion % | 74.0 | 73.4 | 75.0 | 74.0 | 74.2 | 74.0 | 74.8 | 74.7 | 74.4 | 73.2 | 74.6 | 74.3 | 73.9 | 73.3 | 74.1 |
| yards an attempt | 8.79 | 8.92 | 8.77 | 8.94 | 9.07 | 8.69 | 8.82 | 8.69 | 8.75 | 8.89 | 8.80 | 8.61 | 8.87 | 8.61 | 9.02 |
| yards a carry | 4.73 | 4.71 | 4.72 | 4.98 | 5.09 | 4.96 | 4.77 | 4.76 | 4.83 | 4.82 | 4.90 | 4.90 | 4.87 | 5.10 | 4.89 |
| sacks | 1.40 | 1.34 | 1.32 | 1.24 | 1.35 | 1.36 | 1.38 | 1.46 | 1.32 | 1.36 | 1.31 | 1.35 | 1.43 | 1.25 | 1.39 |
| interceptions thrown | 0.51 | 0.45 | 0.39 | 0.38 | 0.45 | 0.45 | 0.51 | 0.44 | 0.39 | 0.44 | 0.39 | 0.43 | 0.47 | 0.41 | 0.36 |
| passer EPA a game | – | – | – | – | – | 8.48 | 9.01 | 9.36 | 8.23 | 9.72 | 9.33 | 8.94 | 8.69 | 8.70 | 10.46 |

#### 2. What went with winning (correlation with win % across the 24 teams)

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| points | +0.50 | +0.65 | +0.37 | +0.74 | +0.62 | +0.47 | +0.75 | +0.74 | +0.64 | +0.49 | +0.74 | +0.53 | +0.63 | +0.75 | +0.67 |
| points allowed | -0.75 | -0.45 | -0.59 | -0.56 | -0.75 | -0.68 | -0.64 | -0.82 | -0.64 | -0.37 | -0.75 | -0.65 | -0.67 | -0.51 | -0.55 |
| yards an attempt | +0.35 | +0.29 | +0.38 | +0.50 | +0.42 | +0.50 | +0.39 | +0.62 | +0.52 | +0.30 | +0.62 | +0.53 | +0.44 | +0.59 | +0.62 |
| yards a carry | +0.46 | +0.43 | +0.11 | +0.30 | +0.22 | +0.13 | +0.52 | +0.46 | +0.44 | +0.17 | +0.31 | +0.42 | +0.32 | +0.15 | +0.19 |
| run share | +0.07 | -0.04 | +0.15 | +0.20 | -0.21 | +0.14 | +0.16 | +0.29 | +0.29 | -0.16 | +0.26 | +0.39 | +0.23 | -0.07 | +0.14 |
| sacks (defence) | +0.22 | +0.44 | +0.10 | +0.33 | +0.61 | +0.21 | +0.27 | +0.26 | +0.02 | +0.41 | +0.09 | +0.42 | +0.16 | +0.51 | +0.17 |
| takeaways | +0.18 | +0.45 | +0.38 | +0.55 | +0.43 | +0.06 | +0.11 | +0.19 | +0.18 | +0.02 | +0.54 | +0.20 | +0.25 | +0.38 | +0.01 |
| interceptions thrown | -0.19 | -0.24 | -0.07 | -0.16 | -0.43 | +0.01 | -0.32 | -0.56 | -0.49 | +0.05 | -0.27 | -0.11 | +0.16 | -0.22 | -0.19 |
| passer EPA | – | – | – | – | – | +0.59 | +0.58 | +0.60 | +0.58 | +0.45 | +0.62 | +0.52 | +0.48 | +0.60 | +0.57 |

#### 3. How even the teams are, and how much a team carries to its next season

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| win % spread (sd) | 0.134 | 0.126 | 0.171 | 0.156 | 0.190 | 0.148 | 0.162 | 0.184 | 0.166 | 0.122 | 0.184 | 0.132 | 0.170 | 0.146 | 0.157 |
| teams at 2 wins or fewer / 12 or more | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 1 / 1 | 0 / 0 | 1 / 0 | 1 / 1 | 1 / 0 | 0 / 0 | 0 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | 0 / 0 |
| best / worst record (wins) | 11 / 3 | 10 / 4 | 11 / 3 | 11 / 3 | 12 / 0 | 10 / 3 | 11 / 1 | 13 / 1 | 11 / 2 | 9 / 3 | 12 / 3 | 10 / 4 | 12 / 2 | 11 / 3 | 11 / 3 |
| starters' rating: league mean | – | – | – | – | – | 0.656 | 0.656 | 0.656 | 0.656 | 0.658 | 0.662 | 0.664 | 0.667 | 0.668 | 0.669 |
| starters' rating: spread between teams (sd) | – | – | – | – | – | 0.007 | 0.007 | 0.008 | 0.009 | 0.009 | 0.009 | 0.010 | 0.009 | 0.008 | 0.007 |
| starters' rating with win % (corr) | – | – | – | – | – | +0.14 | +0.19 | +0.20 | +0.23 | +0.48 | +0.19 | +0.36 | +0.34 | +0.16 | +0.42 |
| win % carried from last season (corr) | – | +0.25 | -0.16 | +0.12 | +0.01 | +0.13 | +0.09 | +0.36 | +0.17 | +0.34 | +0.22 | -0.11 | -0.01 | +0.21 | -0.03 |
| points carried (corr) | – | -0.08 | +0.36 | +0.30 | +0.05 | +0.26 | -0.06 | +0.24 | +0.56 | +0.31 | +0.41 | -0.00 | +0.10 | +0.22 | +0.29 |
| points allowed carried (corr) | – | +0.22 | +0.08 | +0.13 | -0.29 | -0.06 | +0.15 | +0.35 | +0.28 | +0.37 | +0.38 | +0.08 | +0.25 | +0.01 | -0.16 |
| run share carried (corr) | – | +0.37 | +0.16 | -0.01 | +0.06 | -0.28 | +0.38 | +0.29 | +0.45 | +0.37 | +0.37 | +0.14 | -0.03 | -0.25 | +0.29 |
| last season's top 4 still top 4 | – | 1 | 1 | 0 | 0 | 2 | 0 | 1 | 0 | 1 | 1 | 0 | 1 | 0 | 1 |

#### 4. Where the talent and the pay sit (starters' mean rating by place; each place's share of the league's pay)

| starters' rating | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | 0.799 | 0.806 | 0.810 | 0.809 | 0.814 | 0.817 | 0.820 | 0.825 | 0.829 | 0.833 |
| RB | – | – | – | – | – | 0.739 | 0.743 | 0.760 | 0.760 | 0.759 | 0.766 | 0.767 | 0.769 | 0.771 | 0.768 |
| FB | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| WR | – | – | – | – | – | 0.711 | 0.711 | 0.711 | 0.714 | 0.719 | 0.723 | 0.724 | 0.726 | 0.724 | 0.723 |
| TE | – | – | – | – | – | 0.610 | 0.615 | 0.612 | 0.612 | 0.616 | 0.620 | 0.623 | 0.627 | 0.629 | 0.627 |
| OL | – | – | – | – | – | 0.584 | 0.580 | 0.577 | 0.576 | 0.575 | 0.576 | 0.580 | 0.586 | 0.591 | 0.596 |
| DE | – | – | – | – | – | 0.673 | 0.672 | 0.670 | 0.670 | 0.670 | 0.672 | 0.672 | 0.673 | 0.675 | 0.677 |
| DT | – | – | – | – | – | 0.556 | 0.556 | 0.554 | 0.552 | 0.557 | 0.562 | 0.570 | 0.571 | 0.571 | 0.571 |
| NT | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| OLB | – | – | – | – | – | 0.648 | 0.648 | 0.648 | 0.647 | 0.647 | 0.652 | 0.654 | 0.655 | 0.655 | 0.653 |
| MLB | – | – | – | – | – | 0.653 | 0.649 | 0.647 | 0.647 | 0.654 | 0.659 | 0.662 | 0.664 | 0.662 | 0.662 |
| CB | – | – | – | – | – | 0.703 | 0.703 | 0.708 | 0.711 | 0.716 | 0.722 | 0.723 | 0.722 | 0.721 | 0.720 |
| FS | – | – | – | – | – | 0.658 | 0.663 | 0.667 | 0.668 | 0.677 | 0.682 | 0.682 | 0.677 | 0.681 | 0.681 |
| SS | – | – | – | – | – | 0.643 | 0.652 | 0.658 | 0.659 | 0.662 | 0.671 | 0.671 | 0.668 | 0.669 | 0.674 |
| K | – | – | – | – | – | 0.753 | 0.748 | 0.739 | 0.724 | 0.727 | 0.724 | 0.722 | 0.725 | 0.724 | 0.728 |
| P | – | – | – | – | – | 0.676 | 0.673 | 0.677 | 0.674 | 0.679 | 0.679 | 0.689 | 0.695 | 0.695 | 0.699 |

| pay share % | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | – | 0.0 | 2.6 | 3.8 | 3.0 | 2.9 | 4.3 | 4.4 | 3.1 | 4.7 |
| RB | – | – | – | – | – | – | 36.4 | 28.2 | 22.6 | 18.2 | 14.3 | 10.1 | 8.8 | 6.2 | 4.7 |
| FB | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| WR | – | – | – | – | – | – | 13.6 | 17.9 | 22.6 | 27.3 | 24.3 | 20.3 | 22.1 | 23.1 | 23.4 |
| TE | – | – | – | – | – | – | 13.6 | 7.7 | 9.4 | 7.6 | 8.6 | 8.7 | 8.8 | 6.2 | 4.7 |
| OL | – | – | – | – | – | – | 13.6 | 20.5 | 17.0 | 18.2 | 21.4 | 29.0 | 29.4 | 27.7 | 26.6 |
| DE | – | – | – | – | – | – | 0.0 | 0.0 | 1.9 | 6.1 | 7.1 | 7.2 | 7.4 | 7.7 | 6.3 |
| DT | – | – | – | – | – | – | 9.1 | 10.3 | 7.5 | 6.1 | 5.7 | 4.3 | 4.4 | 6.2 | 4.7 |
| NT | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| OLB | – | – | – | – | – | – | 4.5 | 7.7 | 9.4 | 6.1 | 5.7 | 7.2 | 5.9 | 7.7 | 10.9 |
| MLB | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 1.4 | 1.4 | 2.9 | 3.1 | 3.1 |
| CB | – | – | – | – | – | – | 4.5 | 2.6 | 3.8 | 4.5 | 4.3 | 2.9 | 1.5 | 3.1 | 4.7 |
| FS | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 1.4 | 1.4 | 2.9 | 3.1 | 3.1 |
| SS | – | – | – | – | – | – | 4.5 | 2.6 | 1.9 | 3.0 | 2.9 | 2.9 | 1.5 | 3.1 | 3.1 |
| K | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| P | – | – | – | – | – | – | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |

**Men at each place on a 53, league mean (fewest–most of any team)**

|  | S0 | S1 | S2 | S3 | S4 | **S5** | **S6** | **S7** | **S8** | **S9** | **S10** | **S11** | **S12** | **S13** | **S14** |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| QB | – | – | – | – | – | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) |
| RB | – | – | – | – | – | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) |
| FB | – | – | – | – | – | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) |
| WR | – | – | – | – | – | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) | 6.0 (6–6) |
| TE | – | – | – | – | – | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) |
| OL | – | – | – | – | – | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) | 9.0 (9–9) |
| DE | – | – | – | – | – | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) |
| DT | – | – | – | – | – | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) |
| NT | – | – | – | – | – | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) |
| OLB | – | – | – | – | – | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) | 4.0 (4–4) |
| MLB | – | – | – | – | – | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) | 3.0 (3–3) |
| CB | – | – | – | – | – | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) | 5.0 (5–5) |
| FS | – | – | – | – | – | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) |
| SS | – | – | – | – | – | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) | 2.0 (2–2) |
| K | – | – | – | – | – | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) |
| P | – | – | – | – | – | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) | 1.0 (1–1) |

#### 5. What the league read (the off-season before each season)

A place's importance is how its men's EPA a game and WPA a game went with winning, averaged (recomputed from the teams' reads, last season's alone). The league's wants are the class's lean.

| season | importance, top five | the league's wants (lean), top four | wanted men drafted earlier (corr) | trades | signed | cut |
|-|-|-|-|-|-|-|

#### 6. Turnover and careers (from the off-season rosters)

| season | men kept by their team from last season | a 53's mean years in the league | stints that ended: median / mean seasons |
|-|-|-|-|
| S5 | – | 5.74 | – |
| S6 | 85% | 5.46 | 1 / 1.00 |
| S7 | 85% | 5.37 | 2 / 1.87 |
| S8 | 81% | 5.25 | 3 / 2.85 |
| S9 | 82% | 5.07 | 4 / 3.76 |
| S10 | 84% | 5.01 | 5 / 4.57 |
| S11 | 83% | 5.06 | 6 / 5.18 |
| S12 | 85% | 5.18 | 7 / 6.39 |
| S13 | 86% | 5.42 | 8 / 6.92 |
| S14 | 86% | 5.62 | 9 / 7.78 |
