# Grid Iron: the open league issues, looked into (25 December)

The five issues left open by the twenty-season forward run (docs/reports/grid-forward-positions.md): the offensive line's
EPA and pay, the defensive tackles' pay, punts, sacks, and the top receiver's share of targets.

## Data

- **Season lines** for S5–S24 of forward/calling-1223 (game `ee89b17`): every man's season line, each game's team
  stats, and each off-season's market read, rosters, ratings and pay.
- **Play-by-play** for 35 league games, three new weeks of S25. They were played from the run's final state on the
  same game `ee89b17` with `tools/league/gridiron.mjs`. They give each play's call, result, time, read and the moves
  the game keeps. Contact matchups (rushes, blocks) aren't kept move by move. Their outcomes are in each blocker's
  season line: blocks, won, lost, doubled, pressures and sacks allowed.
- The NFL figures that come from a source are cited. Those that don't are marked unverified.

## 1. The offensive line's EPA: the report was wrong

**Cause: a bug in our report tool.** `tools/league/positions.mjs` added up the line's EPA by the position "OL". The
season lines name the five places instead (LT, LG, C, RG, RT), so the line always summed to 0. The tool is fixed.

What the line really carries:

- **EPA a team-game:** about −1.6 to −2.3 in every five-season block. It's negative because of the WN-7 credit rule
  (below).
- **The market read sees it.** The line's importance before each season ranged from 0.03 to 0.50, the same range as
  most other places.
- **The line's pay share swings with that read; it doesn't drift:**

| Season | Importance read | OL pay share |
|-|-|-|
| S7 | 0.50 | 19.8% |
| S10 | 0.19 | 10.2% |
| S13 | 0.35 | 17.8% |
| S18 | 0.13 | 10.8% |
| S21 | 0.33 | 15.1% |
| S24 | 0.10 | 9.7% |

  S24's 9.7% is the bottom of a swing, not the end of a slide. Pay per lineman is 2.3 to 5.5 over the run, with the
  same shape.

Two structural facts, which aren't bugs but are worth knowing:

- **A lineman can only lose EPA.** The credit rule (WN-7) puts a blocker "in on" a play only when he is beaten for a
  pressure or a sack. His EPA is all blame, and his EPA a play only counts his bad plays.
- **Almost no lineman gets a production read.** The market reads a man's own production only once he has 20 plays
  "in on". In S24 the five places averaged 0.2 to 0.9 such plays a game. Each season only 0 to 7 of about 120 regular
  linemen reach 20, so a lineman's own pay is set without production.

Block outcomes, S24 (per game for the place):

| | blocks won | doubles | pressures allowed | sacks allowed | sacks allowed per pass set |
|-|-|-|-|-|-|
| LT | 63% | 19.0 | 0.87 | 0.32 | 0.0082 |
| LG | 49% | 14.0 | 0.52 | 0.28 | 0.0095 |
| C | 61% | 27.6 | 0.20 | 0.08 | 0.0021 |
| RG | 61% | 18.0 | 0.21 | 0.08 | 0.0021 |
| RT | 60% | 19.9 | 0.53 | 0.18 | 0.0045 |

- **The left side gives up about twice the sacks of the right per pass set.** It's the same in the play-by-play: the
  blockers charged on sacks were 70 on the left (LT, LG) against 28 on the right.
- **Part of this is who lines up there.** The depth chart puts each team's better DE (0.704) and better DT (0.579)
  on the offence's left, against 0.677 and 0.540 on the right.
- **That isn't the whole of it.** LT and RT give up the same rating gap to the end in front of them (−0.069 each),
  yet LT allows nearly twice the sacks per pass set. Something else leans left, and I haven't found it. A test with
  the line mirrored would settle it.
- **LG's 49% blocks won is partly a label.** Every backup lineman on a roster is listed as LG (109 of them), so LG's
  season line mixes in the backups who come on.

## 2. Defensive tackles' pay

**What changed:**
- DT pay share fell from 8.0% (S6) and 8.8% (S12) to 4.0% (S24). Pay per starter in S24 was 3.5, against DE's 11.3
  and OLB's 10.5.

**What didn't change:**
- DT ratings stayed level: about 0.49–0.51 for all men, 0.56 for starters.
- DT production a game stayed flat from S6 to S24: tackles 1.24–1.37, tackles for loss 0.55–0.72, sacks 0.32–0.44,
  pressures 0.70–0.84.
- Their production read works: 26 to 35 of about 46 regular DTs reach 20 plays "in on" each season.

**Cause: the market read rates DTs lower, and the read is noisy.**
- The place's importance moved between 0.00 and 0.55 from one season to the next: 0.00 in S9, S10 and S20, 0.55 in
  S12.
- It averaged 0.22 over S6–S14 and 0.16 over S15–S24.
- Pay follows the read with the lag of multi-year contracts. The S12 spike (0.55) is the season DT pay peaked
  (8.8%).
- At the same time DE importance rose (0.30–0.45, then 0.50–0.61 in S22–S24), and the cap went to the edge
  rushers.

**Why a DT reads low.** He is "in on" about 1.9 plays a game, only when he makes the tackle or the pressure. Taking
on two blockers to free a linebacker isn't credited to anyone; centres face about 28 doubled blocks a game. If tackles
are worth more than the plays they finish, the read can't see it. Same structure as the line, from the defensive side.

## 3. Punts: many short drives

Punts are 6.4–7.0 a team-game in every season of the run. That checks out in both the game stats and the punters'
lines. The play-by-play shows why:

| | League games | NFL signal |
|-|-|-|
| drives a team-game | 14.4 | about 11 (unverified) |
| snaps a drive | 4.4 | about 5.5–6 (unverified) |
| three-and-outs | 31% of drives | about 20% (unverified) |
| snaps a team-game | 63 | about 62 (unverified) |
| yards a play | 6.0–6.3 by season | about 5.3 (unverified) |
| points a team-game | 29–32 | about 22 (unverified) |

The offence is boom or bust:

- **Runs:**
  - 60% go for 3 yards or fewer, and 20% for nothing or a loss.
  - 5.1% go 20 yards or more.
  - The median run is 3 yards; the mean, 5.0, comes from that long tail.
- **Passes:**
  - 37% of throws are incomplete or picked.
  - 12.5% of throws gain 20 or more.
  - The median throw gains 3.
- **Success rate:** 38% (on 1st down, 40% of the distance; 60% on 2nd; all of it on 3rd and 4th).
- **3rd down by distance:**

| 3rd and | conversion |
|-|-|
| 1–3 | 59% |
| 4–6 | 39% |
| 7–10 | 23% |
| 11+ | 13% |

  The average third down is 7.8 to go. Over a season the conversion rate is 31–34%.

So drives stall more often than in the NFL, and the ones that score do it in a few big plays. Both mean more drives,
and more of them end in punts.

Fourth downs play a small part:
- Half of all punts (263 of 513) come on 4th and 7 or more, and 108 more on 4th and 4–6.
- 4th and 1 between the own 30 and 49: 14 punts against 4 tries.
- Fourth-down tries converted 70% in these games, but only 23 were tried.

**Verdict: punts come from the offence's shape (too many stuffed runs and incompletions, too many big plays), not from
the kicking game or the fourth-down choice.**

## 4. Sacks

9.7% of drop-backs in the play-by-play (257 of 2,642), 8.2–10.1% by season.

- **Time to throw:** median 1.8 s; a quarter of throws by 1.4 s, three quarters by 2.7 s. 11% are after 3.5 s.
  Passers mostly get it out fast.
- **Time to sack:** median 3.3 s (2.4 s to 5.8 s for the middle half). In the first 30 games' 210 sacks:
  - 32% (68) came after 5 s, and 42% after 4 s.
  - In a third (70) the passer had come to the end of his reads.
  - In 38% (80) he had stepped up, slid or tried to escape first.
- **So most sacks come from long-held balls with nobody open, not quick wins off the edge.** Only 34% of S24's sacks
  were charged to a beaten blocker (393 of 1,168). The rest came off the end of the play: the passer out of reads,
  coverage holding, or an unblocked rusher.
- **By call:**

| | sack rate |
|-|-|
| against the blitz | 15.7% |
| against zone | 8.3% |
| against man | 7.8% |
| deep calls | 10.4% |
| quick calls | 8.4% |
| outs | 0% (98 drop-backs) |

- **Sackers:** DE 111, DT 42, OLB 36, MLB 19 (the season shares are the same: DE 54%, DT 18%).

## 5. The top receiver's share of targets

**Our numbers:**
- Each team's leading target-getter has 19–20% of its targets in every season, then 16%, 14%, 12%, 10% and 8% down
  the list.
- The leader is a WR on 14–20 teams, a TE on 3–7, an RB on 1–3.
- The team's best-rated starting WR averages 13–15% of its targets. He was its leading target in 7 of 24 teams in
  S10, 5 in S17 and 0 in S24.
- A receiver's rating and his targets a game correlate at only 0.40–0.49.
- Within single games, one receiver often draws a third of the targets. Across a season the targets spread out.

**Cause:**
- Throws follow the design's reads by slot, not by man. 54% of throws go to the first read and 28% to the second.
- Which man stands in the first read's slot changes with the formation and the personnel. Nothing in the calling or
  the reads features a team's best receiver: no rule in the requirements puts him in the first read or has the
  passer favour him.
- The defence does know who he is: the safety shades over the best receiver (GM-22).

**NFL comparison:** our "about 25%" for the NFL is unverified. The one figure I found: Ja'Marr Chase led the NFL with
175 targets in 2024 ([StatMuse](https://www.statmuse.com/nfl/ask/most-targets-nfl-2024)). I didn't find a league-wide
table of team target shares.

## Summary

| Issue | What it is |
|-|-|
| OL EPA 0 | A bug in our report tool (fixed). The line's EPA is negative by the credit rule; its pay swings with a noisy read. |
| OL pay drift | Not a drift. The low point of a swing, which follows the importance read. |
| DT pay falling | The read rates DTs lower (0.22 → 0.16 importance, noisy). Production and ratings stayed flat. |
| Punts 6.5 | Many short drives: a boom-or-bust offence, 31% three-and-outs, 31–34% on third down. |
| Sacks 9.7% | Mostly long-held balls (42% after 4 s); the blitz sacks at 15.7%. Only a third charged to a blocker. |
| Top WR 18–20% | Reads go by slot and the design. Nothing features the best receiver; he's the top target on 0–7 of 24 teams. |
| Left side | Gives up about twice the sacks of the right per pass set. Not fully explained by who lines up there. |

Two credit gaps run through all of this: blocks a man eats, and blocks a man holds, aren't counted to anyone. None of
it has been changed in the game. These are findings, for you to decide on.
