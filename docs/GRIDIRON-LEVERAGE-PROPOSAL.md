# Grid Iron: making every position's PAST show in its job, within the matchup design (findings and plan, for review)

22 December, revised after the owner's review:
1. LV-1 broke a core tenet (MX-7, MX-9, MX-13: even men 25/50/25, and the gap acts only on opposite traits) instead
   of fitting within it.
2. The goal is every position's skills showing in its value: better RB stats mean an actually better runner, and the
   same at every position, not only the linebackers and the backs.
3. Measure, but with the right understanding and plan first, or changes add complexity and do nothing.
4. Keep elite players scarce at every position, by how many roster spots the league has for it.

LV-1 … LV-3 of the first version are withdrawn. Nothing in the game is changed by this document.

## What the design says skill does

The roll stays as written:
- **MX-7, MX-13:** even men split 25% won, 50% escaped, 25% countered. A gap acts only when the traits picked are
  opposites (MX-9).
- **MX-9:** a man's level enters the roll through the pick: each side leans to the plays its numbers are good at.
- **MX-11:** level enters everything that follows. Every outcome is an action whose size and timing come from the
  men's PAST in the skill: how far a man is moved, how long he's held, how soon the next roll comes, how open a
  receiver is thrown.
- **MX-16, GM-12k:** level enters a stalemate too: the better man in the move gets a bit of ground.

So the question at each position is whether MX-11 (and the escape's ground) carries the men's numbers into what
happens.

## Findings

**F1 The kicker was my metric, not the game.** A kicker's own rating goes with winning at −0.04. K and P loomed large
only as a fifth of the spread in my flat roster average. Withdrawn.

**F2 A position's job, best men against worst.** One team's starters at a position swapped for the league's best by
rating, then its worst: the same 40 games each way, that position's own job stats.

| Position | Best vs worst at its job | Reads as |
|-|-|-|
| RB | yards a carry +47%, yards after contact +83%, broken tackles +25% | strong |
| MLB | run stops +56%, yards a target allowed −45% | strong |
| SS | yards a target allowed −37%, targets −20% | strong |
| OLB | run stops +36%, pressures +42%, yards a target allowed −23% | strong |
| DT | pressures +43%, sacks +50%, TFL +59% | strong |
| CB | yards a target allowed −26%, opponents' yards an attempt −16% | yes |
| WR | yards after the catch +22%, yards a target +11% | yes |
| P | gross +9%, inside the 20 +20% | yes |
| K | longest +17%, FG% +2% | weak |
| OL (0.45 → 0.69) | pressures and sacks allowed −17%, yards a carry +11% | weak for the range |
| QB | sacks taken −30 to −40%, interceptions down; air yards and yards an attempt no better | timing only |
| TE | catch rate flat, blocks won −8% | no |
| DE | sacks flat, yards a carry allowed +15% | no |
| FS | slightly worse on each | no (small: likely noise) |

- **QB isolated:** the team's own passer with only his passing PAST raised or lowered 15%, the rest of him as he is.
  Up he takes 1.25 sacks a game against 2.02 and throws fewer interceptions, but his throws are no better:
  - air yards an attempt 4.20 against 4.45
  - yards an attempt 8.27 against 8.68
  - EPA a play 0.289 against 0.269

  His skill speeds the decision and the release (MX-11's timing). The throw itself doesn't carry it.
- **Margins are noisy.** A position's swap moved a game's margin by −1.2 in one 60-game run and +6.8 in another
  40-game run, for the quarterback. The job stats above are the reliable reading. The first version's "only OLB, CB
  and MLB matter" was stated too strongly; withdrawn.

**F3 Where the numbers get lost (in the code).**
- **(a) The size of a result uses the gap whoever won.** `resolve` gives each roll `by = |gap| + 0.15`, and `ground`
  scales a result by `0.6 + by`. A weaker man who wins (25% of rolls, MX-7) gets a *bigger* result the further the
  other man is ahead of him. A result should be sized by the winner's numbers over the loser's (MX-11), so an elite
  man's wins count for more and a weak man's for less. This is a defect within the design.
- **(b) A block or rush step's ground is the width of the winner's shoulders** (GM-3b), with at least half of it
  guaranteed (GM-3a); his number against the loser's decides only the other half. For the line, nearly every contest
  is these steps, so a far better blocker opens only a little more. That's why OL, DE and TE barely move.
- **(c) An escape gives ground to the better man only in the pass rush** (GM-12k). In other blocks it's the power
  difference alone (GM-9a), and in a route or a catch nothing. Half of all rolls are escapes (MX-7), so this is where
  level most often goes unused.
- **(d) The throw.** The passer's numbers set his timing; how open the throw leaves his man (MX-18: won, thrown open;
  escaped, catchable) doesn't carry his number. To be traced in the place and ball tables' outcomes.
- **(e) DE and TE.** Their own steps don't respond (DE sacks flat, TE blocks −8%). DT does respond (pressures +43%),
  so the edge path (round the tackle) needs tracing on its own.

**F4 Elites aren't kept scarce.** The league as written has about 5% of each position's roster spots over its elite
bar, already in proportion to the spots: 2 K, 2 P, 4 QB, 6 CB, 8 WR, 11 OL. Ten seasons on, both leagues have
multiplied them:

| Position (spots) | Written | Market S14 | Control S14 |
|-|-|-|-|
| QB (72) | 4 | 15 | 13 |
| RB (72) | 4 | 19 | 12 |
| WR (144) | 8 | 23 | 10 |
| CB (120) | 6 | 13 | 9 |
| P (24) | 2 | 10 | 2 |
| K (24) | 2 | 4 | 0 |
| NT (24) | 2 | 16 | 10 |

A man's craft grows every year to 33 (gridyear `older`), with no ceiling of his own, so the top fills over time under
either off-season. The market adds to it at the positions it chases.

**F5 The market prices the right men, the wrong positions.**
- Within a position it is right: draft order follows rating at −0.72 to −0.87, and cuts keep the better man in 86%
  of pairs.
- Between positions it follows credited EPA, not what a position's men do (first version, F4).
- That can only be put right once a position's skills reach its job (F3), and with a solver to judge it (P3).

## Plan

**P0 The instrument first.** No change goes in without it.
- A test bench (`tools/grid-skilljob.mjs`) runs each position, each of its skills raised and lowered, the same games
  both ways. It reports the position's job stats with their standard errors, enough games to see a 10% change.
- A contest bench reports, for each matchup table, the outcome's size and timing (ground, hold, time to the next roll)
  by the two men's numbers.
- These say whether a change did anything, before and after.

**P1 Fix (a) within MX-11.** Size every result by the winner's numbers over the loser's, never by the absolute gap.
- Even men are unchanged (the roll's 25/50/25 stands).
- *Check:* the contest bench shows a result's size rising with the winner's margin and falling with the loser's.

**P2 Carry level through each job's outcomes (MX-11, MX-16), position by position, starting with those that don't
respond:**
- **The line, the ends and the tight end:** a step's ground by the winner's numbers over the loser's, not mostly his
  shoulders. An escape's bit of ground to the better man in the move in every block, as GM-12k already does for the
  rush. Then trace the edge rush (DE).
- **The passer:** how open his throw leaves the man (thrown open, catchable, off the mark) sized by his numbers
  against the cover's, as his timing already is.
- **The kicker:** his distance and accuracy against the kick's difficulty.

Each change is checked on P0: the position's job stats move the right way, by more for a bigger gap, and no position
becomes a sure thing. Nothing is tuned to a target number.

**P3 Value from the solver.** A man's value is what his PAST does at his position's job, read through P0's measured
response (his skills → his job stats). The job stats are worth what they add in points and wins through EPA and WPA.
- Better RB numbers then mean a better runner, a better runner means more EPA, and the board, the pay and the draft
  read that.
- This replaces both the flat rating and the credit correlation as a position's worth.

**P4 Elite scarcity by roster spots.**
- Each man gets a ceiling of his own when he enters the league (his potential). Elite potential is given to a share
  of each class in proportion to the league's roster spots at the position: about 5% of them by default, a tuning
  number.
- K and P (24 spots) then hold 1–2 elite, QB and RB (72) about 4, CB (120) about 6, WR (144) about 7, the line (216)
  about 11.
- A man's craft grows toward his own ceiling, not without end. The count over the elite bar is logged each season
  (P0's read-out).

**P5 Re-measure.** P0 again, then the ten forward seasons, market against control:
- does each position's job respond?
- does the market's first round follow the solver's value?
- do elites stay within their share?

## P0 and P1, tried (22 December)

**P0 is built:** `tools/grid-skilljob.mjs`.
- Each position's starters on one team are swapped for the league's best men there, then its worst (or one skill is
  raised and lowered 15%). The same games are played both ways.
- It reports the position's own job stats, each with the standard error of the difference (a paired bootstrap over
  the games).
- 48 games a side resolve about a 10–15% change in the busier stats.

**The baseline (before P1), significant at two standard errors:**
- RB: every measure, yards a carry +44%.
- MLB: run stops +60%, yards a target allowed −46%.
- CB: yards a target allowed −28%, opponents' Y/A −19%.
- SS: yards a target allowed −29%.
- OLB: run stops +38%.
- WR: catch rate +7%, yards a target +15%.
- OL: block steps won +11%, lost −13%.
- DT: TFL +50%.
- P: gross +9%, net +5%.

Not significant at all: DE, FS and K on every measure, and the QB (yards an attempt −10%, about two errors *worse*).

**P1, a result sized by the winner's margin:**
- At the contest level it does what it says. A weak man's win off a strong one now counts 0.05 (it was 0.60), the
  strong man's win off the weak one still 0.60, even men unchanged at 0.15. The full Grid Iron suite passed.
- **On the positions' jobs it is mixed.**
  - Better:
    - the QB is no longer worse with better passing: EPA a play −0.10 → +0.03, yards an attempt −0.94 → −0.39
    - a better line allows significantly fewer sacks (−15% → −33%)
    - broken tackles for a better back (+26% → +44%)
    - the punter's net (+5% → +12%) and inside the 20 (+4% → +41%)
    - on a second set of games, the corners: opponents' Y/A −1.26 and targets −1.19 against him, both significant,
      against no effect before
  - Worse, on both sets of games: **the MLB's coverage.** A better MLB's yards a target allowed went −46% → −2%, and
    −3.2 → −1.2 on fresh games, losing significance both times.
  - A likely part: a cover's number is set against the receiver's in a different skill. The MLB's defending (0.61)
    sits near or below the backs' and tight ends' route running (0.65, 0.59), so his results squeeze toward the
    0.05 floor. That doesn't explain why the best MLB gained so little over the worst; still open.
- **Taken back**, since the live game shouldn't carry a mixed change. The finding stands for when P2 comes back to the
  size of a result.

**What the tables show (the lever inside the design).** Each table's response to skill, 6,000 trials a pairing:
- **In 35 of the 44 tables, skill doesn't change who wins.** The engager wins about 26% whether he's 0.9 against 0.4
  or 0.4 against 0.9. A much stronger engaged side counters no more than an even one (25–26%). A strong engager's
  only gain is escaping counters (25% → 3%).
- **The tables with written exceptions do respond**, because their opposite-trait pairing isn't a counter, so MX-9's
  shift can move the result either way:
  - the run block: 40% against 27% won
  - the side and behind tackles: 49% against 27%
  - the sack and the ball: 39% against 26%
- **The pass rush as written**, against the same table with its opposite pairings written as escapes and its counters
  on unrelated traits (still 4 L, 8 E, 4 C):

  | Engager vs engaged | As written (won / escaped / countered) | Opposites as escapes |
  |-|-|-|
  | 0.6 vs 0.6 | 25 / 50 / 25 | 25 / 49 / 26 |
  | 0.9 vs 0.4 | 25 / 63 / 12 | **38** / 36 / 26 |
  | 0.4 vs 0.9 | 25 / 50 / 25 | 25 / 36 / **39** |
  | 0.7 vs 0.6 | 25 / 52 / 23 | 27 / 47 / 26 |

  Even men are unchanged, and the gap now moves the result both ways, the stronger side gaining in proportion. Nothing
  changes in the roll or MX-9's code, only the table's grid (MX-12, MX-21: balance is made by editing a table).
- **What it changes:** where the counter sits. In MX-7's basic pattern the opposite trait counters; here the opposite
  meets the other man head-on (an escape the stronger can turn), and the counters move to unrelated traits. So it's a
  change to the basic pattern's layout, the owner's to decide, though not to the roll or the 25/50/25.

**Proposed next (P2, revised):** a pilot on the line's two tables, the pass rush and the run block's escape.
1. Rewrite the pass rush's grid with opposites as escapes, and bench OL, DE and DT before and after.
2. If the line's jobs respond in the right direction with no position becoming a sure thing, do the same table by
   table (route, the throw's place and ball, the catch's contest), each benched.
3. Then come back to the size of a result (P1), with the cross-skill scale question answered.

## The pass-rush pilot (22 December): kept

**The change:** only the pass rush's grid (`gridmatch.js`), `{ pow: 'LEEC', agi: 'ELCE', spd: 'ECLE', tec: 'CEEL' }`.
- The opposite traits (power–agility, speed–technique) meet head on as an escape, which MX-9's shift turns toward the
  stronger man.
- The counters move to the unrelated traits: the punch on the bull, the kick slide on the spin, the mirror on the
  speed rush, the anchor on the hands.
- Each row keeps one win, two escapes and one counter. The roll and its code are untouched. MATCHUPS.md MX-21 lists it
  among the tables' exceptions.

**The table.** Even men are unchanged: 27% won, 26% countered. A strong rusher on a weak blocker wins 49% of his steps
(26% before); a strong blocker on a weak rusher counters 47% (26% before).

**The line's own job** (best men against worst, 48 games, two sets of games):

| | Before, set 1 | Pilot, set 1 | Before, set 2 | Pilot, set 2 |
|-|-|-|-|-|
| block steps won | +2.9 pts* | **+5.7 pts*** | +2.0* | **+6.2*** |
| block steps lost | −2.7* | **−5.9*** | −1.9* | **−5.4*** |
| sacks allowed a dropback | −15% | −2% | −10% | **−21%** (1.7 SE) |
| pressures allowed a dropback | −17% | −1% | −8% | −11% |
| team yards a carry | +12% | **+21%*** | −2% | +11% |

(* beyond two standard errors)

**The extreme case** (the team's own line at a tenth of its skill):

| | Before | Pilot |
|-|-|-|
| pressures allowed a game | 3.9 against 3.1 | **5.5 against 3.4** |
| sacks allowed | 1.1 against 1.3 | **2.5 against 1.1** |
| QB hits | 2.1 against 2.1 | **3.8 against 1.9** |
| pressures charged to its beaten blockers | 0.4 against 0.4 | **1.6 against 0.4** |

Protection now carries the line's skill to the passer.

**The ends** (their own defending, the rush's skill, ±15%): their sacks 0.036 against 0.018 a dropback (2×, as
before), their pressures 0.086 against 0.040. The whole defence's sacks are +40% (+20% before).

**The league as a whole** (the same 120 games before and after):

| per team-game | Before | Pilot |
|-|-|-|
| points | 25.6 ± 0.7 | 27.1 ± 0.7 |
| sacks a dropback | 0.057 | 0.058 |
| pressures a dropback | 0.142 | 0.142 |
| completion % | 74.5% | 74.7% |
| yards an attempt | 8.74 | 8.59 |
| yards a carry | 4.61 | 4.79 |

The league's pressure and sack rates are untouched, as even men are. The rest is within about 1.5 errors. All Grid
Iron tests pass.

**What it found beyond the pilot:**
- **Pressure is mostly not beaten blocks.** Only about 0.4 pressures a game are charged to beaten blockers; most come
  from free rushers and the passer's clock. A better line's effect on pressure is therefore capped until those are
  looked at.
- **The ends' swap null was the rating, not the rush.** A DE's own pass-rush skill moves his sacks 2×, but the "best"
  ends by rating didn't out-rush the worst.
- **Reading runs backwards for a rushing DE.** More reading gives *fewer* sacks (0.023 against 0.033) and pressures
  (0.063 against 0.082). He may be trading the rush for the run or the screen; it needs tracing with his run stops
  beside it.
- **Reading isn't in the rating at any position** (rating ↔ reading −0.14 to +0.15; the QB's rating is his passing
  alone). If reading drives a job, the rating can't see it. This is P3's case: value has to come from each skill's
  measured effect on the job, not from the rating formula.

**Next (P2, continued):**
1. The DE's reading (trace why it lowers the rush).
2. Where pressure comes from (free rushers, the passer's clock).
3. The same table treatment for the route, the throw (place and ball) and the catch, each benched the same way.
4. A per-skill map for each position (P3's instrument): each skill ±15%, the job's response, so a man's value is what
   his skills do.

## The DE's reading and where pressure comes from (22 December)

**A better-reading DE makes fewer plays in games: real, not yet solved.**
- Raising a DE's reading 15% against lowering it, on three sets of 48 games, gives fewer pressures (0.062 against
  0.085 and 0.075 a dropback). He also makes fewer run stops (2.3 against 2.7 a game; 2.4 against 2.7) and fewer
  tackles (5.6 against 6.4; 5.9 against 6.8). It isn't a trade-off.
- **In isolated snaps, with the play and the call fixed, reading helps:** 211 pressures against 142 in 800 pass snaps,
  97 tackles against 58. So the drop is at game level.
- **Ruled out:**
  - the staff's fit of men to places (reading isn't in it)
  - flags (no difference)
  - snaps on the field (99% either way)
  - the offence reacting to his jumps (no such logic)
- **Localised** (each part of reading ±25% alone, 32 games): its *speed* carries it. Raised, fewer pressures (0.052
  against 0.067) and sacks (0.019 against 0.030), but more run stops (2.84 against 2.41). Its power goes the other way
  on both.
- With better-reading ends, the defence calls more blitzes (19.5% of snaps against 16.0%) and more dime.
- **Leading lead, not a finding:** the defence's own calls shift with him and drop the ends into coverage.

**Pressure comes from the line, and its amount from the coverage call.** 1,500 pass snaps, varied plays, calls and
teams:
- 94% of pressures are the defensive line's; blitzing linebackers and backs make 6%.
- 3–10% of linemen are left unblocked on a snap (10% against a blitz), and those men make 26–37% of the line's
  pressures. That's a free man getting home, as he should.
- **The call sets the passer's clock, and the clock sets the pressure** (300 snaps each):

  | Call | Pressured | Sacked | Mean release |
  |-|-|-|-|
  | zone | 34% | 20% | 2.62 s |
  | blitz | 50% | 22% | 2.13 s |
  | box | 5% | 3% | 2.17 s |
  | man | 6% | 2% | 1.79 s |

  The line's skill acts only inside the window the coverage opens. That's why a better line moves pressure so little
  in the stats.
- **To review (how the passer reads coverage, not skill):**
  - He gets the ball out *faster* against man than zone; tight man coverage should make him hold it longer.
  - A 20% sack rate against zone is far above the NFL's 6–7%. In games the calls mix, so the season rate is about
    5.7%.

## The passing tables, tried (22 December): taken back

**The change:** route, place and contest given the pass rush's treatment, opposites as escapes. Place kept its own
counts: 2 wins, 8 escapes, 6 counters. The ball table already responds and was left alone.

**The tables:** even men unchanged (route 27/25, place 18/34, contest 27/26). The stronger side, either side, gains:
- route: 48% won or 48% countered
- place: 39% / 57%
- contest: 49% / 47%

A strong engager is now countered 25% of the time (it had been 3%) and wins 48% (26%). On balance the same, but more
decisive; what's new is that the engaged's skill counts.

**The positions' jobs** (best men against worst, 48 games, the current game with the pass rush's table as the
baseline):

| | Before | After |
|-|-|-|
| WR yards after the catch | +1.09* | **+1.51*** |
| WR yards a target | +0.23 | +1.18 |
| MLB yards a target allowed | **−3.71*** | −1.28 |
| MLB pressures a game | **+0.23*** | −0.02 |
| FS completion % allowed | **−13%*** | −10% |
| CB yards a target allowed | −0.14 | +1.16 (wrong way) |
| SS yards a target allowed | −3.31 | +2.70 (wrong way) |
| QB EPA a play | +0.16 | −0.09 |

(* beyond two standard errors)

**The league** (the same 120 games):
- pressures a game 4.16 → 3.59 (about 2.6 errors)
- sacks a dropback 0.058 → 0.053
- yards an attempt 8.59 → 8.39
- interceptions an attempt 0.017 → 0.020
- points unchanged

Even men are unchanged, but covers and receivers aren't even (a corner's defending runs about 0.05 above a receiver's
running), so the league moved.

**Taken back.** The receivers gained, but coverage at MLB and FS lost its edge, corners and safeties leaned the wrong
way, and the passer's edge went. In these contests a cover's *escapes* appear to have been doing his useful work
(staying with his man), and a more decisive table took that away.

**What it changes in the plan:** a table change should be tested by moving the skills that table uses (the cover's
defending, the receiver's running), not by swapping men by rating, which mixes in every other skill. That's the
per-skill map (next).

## The per-skill map (22 December)

**How it was run:** each position, each skill its job uses, raised 15% against lowered 15% on a team's own men, the
same 48 games both ways (`tools/grid-skilljob.mjs`, run on GitHub, `bench.yml` in the data repo, branches
`bench/skills2-*`). Plus the swap of the league's best men against its worst, for comparison. The current game: the
pass rush's new table, the rest as written.

**What reaches the job**, significant at two standard errors, the right way:

| Position | Skill | What it moves |
|-|-|-|
| RB | carrying | yards a carry +42%, broken tackles +29%, yards after contact +79%, EPA |
| WR | running | catch rate +10%, yards a target +31% |
| WR | carrying | yards after the catch +54%, yards a target +18% |
| QB | passing | sacks −37% (the release only) |
| OL | blocking | block steps won +15%, lost −14% |
| TE | blocking | block steps won +8%, lost −33% |
| DE | defending | pressures +53%, sacks +82%, TFL +49% |
| DE | tackling / chasing | run stops +37% / +29% |
| DT | defending | pressures +67% |
| OLB | tackling | run stops +57% |
| OLB | defending | yards a target allowed −22% |
| MLB | tackling | run stops +41% |
| MLB | defending | yards a target allowed −40% |
| CB | defending | targets against −22% (only) |

**What doesn't reach the job** (the gaps to trace, each a specific path):
1. **Catching does nothing:** WR (every stat flat), TE, RB. For the back, catching even lowers his yards a carry
   (−16%) and after contact (−23%), both significant the wrong way.
2. **The passer's throw:** passing moves only his release (sacks). Completion %, yards an attempt and EPA don't move
   significantly. Reading moves nothing (interceptions −38%, not significant).
3. **The deep defence's coverage:** for CB, FS and SS, defending doesn't move completion % or yards allowed, where the
   linebackers' defending does (−22%, −40%). The backs' coverage runs through a path that ignores their skill.
4. **Reading moves nothing at any position** (QB, OL, DE, DT, OLB, MLB, CB, FS, SS).
5. **Kicking moves nothing for K or P.** Distance and range come from the *leg* attribute directly. Accuracy is the
   field-goal roll against the kick's difficulty, one of the tables blind to skill. The swap's effect (FG% +23%, punts
   +11%) is the leg.
6. **The line's blocking stops at its steps:** pressures allowed, sacks allowed and yards a carry don't move with it.
   Pressure is set by the coverage call and the passer's clock (above).
7. **FS and SS:** no skill moves any of their stats.

**Next:** trace each gap's path in the code (as done for the rush and the kick), fix it within the design (the
tables, MX-11's sizes, or the attribute that bypasses the skill), and re-run the map. Every fix is judged by this map
and the league sample.

## Catching and kicking, fixed (22 December): kept

**Catching.** A catch nobody contested was made with no matchup (`catchIt(r, false)` at the end of the ball's
arrival), so a man's hands never counted on a routine ball.
- **The fix:** a new table, `hands`. The receiver's catching against the ball as it comes, a thing whose number is how
  hard the catch is: 0.3, plus up to 0.35 for how far he has to reach for it, plus 0.1 with a man at his back. Basic
  pattern; a drop when the ball beats him (MX-22: a matchup, not a chance). Under MX-13, better hands get out of the
  ball's counter.
- **Two rolls were tried first** (as the returner's): drops 0.4% of throws, too few for hands to count. One roll:
  3.7% at the snap level, near the NFL's 3–5% (a signal, not a target).
  - Receivers with hands of 0.70 or better drop 3.7%, the rest 4.6%.
  - Tight ends drop 6.3%.

**Kicking.** A kick's distance and range read the raw leg attribute. The kicking skill (made from the leg and the aim,
and trained) was left out.
- **The fix (MX-2, MX-1):** distance and range from the kicking skill's speed, a punt's hang from its power.
- The skill's speed sits close to the leg (0.66 against 0.65 for a typical kicker), so the league's kicking isn't
  moved on average.

**The bench** (each skill ±15%, 48 games, `bench/skills3-*`), against the first map:

| | First map | Now |
|-|-|-|
| P kicking: gross / net a punt | +1% / −1% | **+7%* / +7%*** |
| K kicking: FG% / tries | +7% / −11% | +16% / +30% |
| RB catching: yards a carry | **−16% (wrong way)*** | −8% |
| TE catching: catch rate / yards a target | −3% / −6% | +12% / +45% |
| WR catching: catch rate | −1% | +4% |

Drops are a small share of incompletions, so hands move a receiver's catch rate by about a point. Most incompletions
are coverage and the throw (gaps 2 and 3).

**The league** (the same 120 games):
- completion % 74.7% → **68.6%**
- yards an attempt 8.59 → 8.09
- points 27.1 → 25.5
- the rest within noise

That's toward the NFL's 65–67%, and the passing game's richness that MATCHUPS.md left open (completions about 71%).
All Grid Iron tests pass.

## The throw, fixed (22 December): kept

**What was wrong:**
1. **The cover brought his catching to the throw, not his coverage.** The kind was declared
   `place: { a: 'passing', b: 'catching' }`, from when the engaged was the receiver. Covers' catching (0.53–0.58) sits
   far below their coverage (0.65–0.75) and the passer's passing (0.79), so the passer nearly always out-ranked the
   cover, and how good the cover was never showed.
2. **A countered throw was off by the absolute gap**, so a great passer's rare misses were the biggest.
3. **An escaped throw** (the common case with a cover in reach) was the same catchable ball whoever was better.
4. **A throw nobody could reach went through untouched (MX-4)**, so on most throws the passer's skill never entered.

**The fixes, each within the design:**
1. The cover brings his *defending* (MX-18: the cover reads where it's going).
2. A countered throw is off by the cover's own margin (MX-11), in the throw only (P1 elsewhere stays out).
3. An escaped throw lands a little away from the cover when the passer is the better man, a little toward him when the
   cover is: GM-12k's way. The lever is `placeEdge` (4 yards a point, at most 1.5).
4. A throw nobody can reach is the passer against the throw's own difficulty (MX-4, as a kick against its distance):
   0.15 plus one for every `throwHard` (60) yards it travels, to 0.9. Countered, it's off by as much as the throw beat
   him.

**The bench** (48 games; skills ±15% and the best men against the worst):

| | Before (first map) | After fix 1 | After all four |
|-|-|-|-|
| QB swap: yards an attempt | +4% | −5% | **+14%*** |
| QB swap: air yards | −0% | −9% | **+25%*** |
| QB swap: EPA a play | +141%* | −6% | **+494%*** |
| QB passing: air yards / EPA | −6% / +20% | **−21%✗ / −79%✗** | +13% / +292% |
| QB passing: interceptions | +9% | −14% | −30% |
| QB reading: completion % / interceptions | +2% / −38% | +4% / **−60%*** | **+5%*** / −7% |
| WR catching: catch rate | −1% | — | **+10%*** |
| CB defending: passes defensed | −10% | **+91%*** | +26% |
| CB swap: yards a target allowed | +18% | **−35%*** | −13% |
| FS swap: yards a target allowed | −14% | +9% | **−38%*** |

(* beyond two standard errors; ✗ significant the wrong way)

The passer's skill now points the right way on every stat, and the best passer clearly beats the worst. The corners
read clearer after fix 1 than after all four; at 48 games the difference is within the noise between runs. The strong
safety still shows nothing.

**The league** (the same 120 games):

| | Catching and kicking | Fix 1 | All four | NFL (a signal) |
|-|-|-|-|-|
| completion % | 68.6% | 69.1% | **63.4%** | about 65% |
| yards an attempt | 8.09 | 8.12 | **7.51** | about 7.0 |
| interceptions an attempt | 1.6% | 1.9% | **2.6%** | about 2.3% |
| points | 25.5 | 25.2 | 24.4 | about 22–23 |
| pressures a dropback | 0.139 | 0.136 | 0.149 | |

All Grid Iron tests pass.

**The corners' remaining gap: the route (MX-13's asymmetry).** In a route the receiver is the engager and the cover
the engaged. Under MX-13 only the engager's edge acts: a stronger receiver escapes the cover's counters, and the
cover's numbers matter only while the receiver is ahead of him. Linebackers (coverage 0.61) usually cover backs and
tight ends level with them (route running 0.59–0.65), so their skill decides it. Corners (0.75) usually cover
receivers behind them (0.70), so a better corner gets nothing more out of being better. Either fix is a design choice
for the owner:
- **(a)** In press and man coverage the *cover* is the engager (he jams, he mirrors). Who engages is data (MX-4:
  anyone can be either).
- **(b)** The route table with opposites as escapes. Tried once, before the throw was fixed: receivers gained,
  coverage lost.


**Chosen: (a), the mirror (kept, 22 December).** A new table, `mirror`, in the basic pattern: in press and in man
coverage the cover engages his receiver (jam on power, mirror on agility, trail on speed, read on technique) against
the receiver's release, break, stem and craft. In zone the receiver still engages (the route table). The result is
read back as the route's result, so nothing downstream changed.

Bench (48 games a side, same seeds both ways; skills6):

| Position, skill | Stat | Before the mirror | With the mirror |
|-|-|-|-|
| CB defending | yards allowed / passes defensed | −13% / +26% | −10% / +19% (neither significant) |
| CB swap (best vs worst) | opponent's yards an attempt | −13% | **−11%*** |
| OLB defending | completion % / yards allowed | — | **−10%*** / **−33%*** |
| WR running | yards a target / yards after catch | — | **+23%*** / **+36%*** |
| QB passing | EPA a dropback | right way, not significant | −6% (not significant) |

League (120 games): completion 64.4%, yards an attempt 7.32, interceptions 2.8%, pressures 0.138 a dropback. All
Grid Iron tests pass. Calls on pass snaps in those games: man 150, blitz 137, zone 226, box 26 (of 540).

The receivers and the linebackers now read clearly; the corners improved only at the swap (the best corner against the
worst). The corner's skill moves his numbers in the right direction but not beyond the noise at 48 games.

**Next experiment: the contest dial (MX-9).** Every opposite pairing in every table shifts the stronger man's way with
chance |gap| × `contest` (2.2). At a typical starter-to-starter gap of 0.05 that is an 11% shift, so most of a better
man's edge disappears into the even 25/50/25 (MX-7 is kept: even men are untouched by the dial). Raised to 4 for a
trial (skills7: every position's main skill), then taken back (below). League sample at 4 (120 games): completion 67.5%, yards an attempt
7.62, interceptions 2.05%, sacks 0.066 a dropback, yards a carry 4.90, points 24.4. All tests pass.

**The dial's result (skills7, taken back).** Before → with the dial at 4 (48 games a side; * beyond two standard
errors; "before" is each cell's latest earlier bench):

| Position, skill | Stat | Before | Dial 4 |
|-|-|-|-|
| OL blocking | pressures / sacks allowed a dropback | −8% / −11% | **−26%*** / **−32%*** |
| OL swap | pressures / sacks allowed a dropback | −1% / +1% | **−27%*** / **−32%*** |
| RB carrying | yards after contact a carry | **+41%*** | **+130%*** |
| MLB, OLB defending | pressures a game | +33%, +61% | **+110%***, **+125%*** |
| QB swap | EPA a play | +442% (n.s.) | **+110%*** |
| OLB defending | yards a target allowed | **−33%*** | −0% |
| MLB swap | yards a target allowed | **−38%*** | +15% |
| WR running | yards a target / after the catch | **+23%*** / **+36%*** | +7% / −6% |
| CB swap | their yards an attempt | **−11%*** | +14% |
| DE defending | pressures a dropback | **+53%*** | +14% |

The line, the backs and the blitzers gained clearly; the coverage lost every signal it had, and the receivers'
route running went quiet. League at 4: completion 67.5% (from 64.4%), interceptions 2.05% (from 2.8%). One global
dial moves every table at once, and the front's tables (opposites as escapes, MX-21) gain from it at the coverage's
cost, so it is the wrong lever. The dial is back at 2.2. If the coverage tables need a stronger shift, that belongs in
those tables (a table's own shift, MX-21: balance by tables), as the owner's call.

**Also found: the win probability saturated (WN-8, fixed).** In a 44–2 game the late states' win probability came
out exactly 1 in floating point (the logistic saturates past a 40-point lead), which reads as a game decided before
its end. It is now held just inside 0 and 1.

**Found on the way: a replay defect (GL-7, fixed).** The trial first failed GL-7 (a kept game plays again exactly from
its pin). Cause: the league as written had no salt on its men, and a man's body (height, reach) comes from his name
and salt. When an injury sent a man to injured reserve, the street signing put season 0's copies (salted) on the
teams, so every man had a different build from then on, and a game played before that did not play again the same.
The dial only exposed it (that game had a long injury). Now the league as written carries the same salt as its
season-0 copies. A man put on injured reserve in season 0 was also marked with 0, which read as no mark.


**The corners at the snap (22 December, evening).** One play at a time, the same seeds both ways, the defence's
corners' defending ×1.15 against ×0.85 (2,400 snaps a call; throws whose cover is a corner):

| Call | Air yards | Yards after the catch | Completion % | Yards a target (from those) | Interceptions |
|-|-|-|-|-|-|
| man, better corners | 14.0 | 6.0 | 56% | about 11.2 | 5% |
| man, worse corners | 16.3 | 8.8 | 56% | about 14.1 | 3% |
| zone, better corners | 4.0 | 4.1 | 71% | about 5.8 | 2% |
| zone, worse corners | 4.9 | 4.6 | 70% | about 6.6 | 2% |

So a corner's skill does act: about −20% yards a target in man and −12% in zone. Against worse corners the passer
throws sooner (1.89 s against 2.16 s) and deeper. In zone the corners are thrown at only short (4 yards in the air): the
deep balls in zone are the safeties'. A corner sees about 40% of his team's targets, so the effect on the team's yards
an attempt is about −5%. That is the size the games showed (−5%, not significant at 48 games). The question is
whether the effect is real but small, or missing. The 192-game bench of the corners alone (cb192) settles it:

| Corners | Yards a target allowed | Targets against a game | Their yards an attempt | Margin a game |
|-|-|-|-|-|
| defending ×1.15 against ×0.85 | −10% (1.5 SE) | −9% (2.0 SE) | −5% (1.5 SE) | +3.0 points (2.0 SE) |
| the best against the worst | **−14%*** (2.4 SE) | −5% | −7% (1.8 SE) | **+5.5 points*** (2.9 SE) |

Every cell points the right way, and the swap is clearly beyond the noise. **The corners' skill is working, at about
half the size of a back's.** They were not missing; 48 games could not see an effect this size. Whether a corner
should count for more is a question of how big an elite corner's edge ought to be, not a defect.

**The passer's clock by coverage: the earlier flag was a sampling artefact.** The earlier "zone 20% sacks at 2.62 s, man
2% at 1.79 s" came from a harness that tied each coverage call to a fixed six of the 24 offences. Run with every call
against every offence and play (1,200 snaps a call):

| Call | Sacks | Pressured | Thrown at | Thrown away |
|-|-|-|-|-|
| zone | 9.2% | 19% | 2.12 s | 10.6% |
| man | 5.3% | 14% | 1.96 s | 3.5% |
| blitz | 20.3% | 45% | 1.93 s | 2.5% |
| box | 2.8% | 6% | 2.07 s | 15.7% |

Zone holds the ball a little longer than man, as coverage sacks would. What stands out is the throwaways in zone and
box (10–16%; the NFL's are a few percent of dropbacks) and the blitz's sacks (20%; the NFL's are under 10% when
blitzing). Both are noted, not yet changed.

**The ends' reading, measured again.** At the snap, better reading in the ends brings more of their pressure:
+27% in zone and +38% in man, with blitz unchanged (the ends rarely get home on a blitz). In whole games (three runs:
48, 96 and 96 team-games), the ends' own pressures a dropback were +10%, −25% and +13%. Pooled, there is no
difference (0.066 against 0.070). The earlier "wrong way, replicated" is not borne out. But the snap's effect does
not carry into the games either. Two things are different in games:
- **Noise.** A paired game diverges from its first roll, so the pairing does not cancel the game-to-game spread. Runs
  of 48 to 96 games move about ±15% between them.
- **The ends' share.** In games they make 0.067 pressures a dropback, against about 0.2 at the snap from the gun. The
  game's protections, formations and quick throws take most of the rush away.

The second is the next thing to look into.


**Found: the designed rush walks to the line (GK-17b).** Played again one snap at a time with each piece of the
game's context taken away in turn, the one that takes the ends' pressure away is the defence's drawn-up call. With
it, the ends make 0.036 pressures a dropback; without it, 0.149, about what they make from the gun at the harness.
Inside the call, the cause is one step (`gridsim.js`, the rush case):

> a designed rusher goes to his gap **at the line** (0.3 yards off the ball) for his first 0.45 s plus his reaction,
> then rushes the passer.

Nine snaps in ten the drawn-up calls give the ends the C gap, just outside the tackle (3.6 yards from the ball). An
end lined up 5.4 yards out spends his get-off walking 1.8 yards inside along the line, straight into the tackle's set:
his runs into a body (`ram`) double, and he is a yard and a half shallower after a second than without the step.
Only then does the edge rush (GM-12b) send him back round the outside. GK-17b says "a rush **through** a gap": the
step stops at the line instead of going through it.

A trial of the step as written, through the gap (to his gap's width a yard and a half into the backfield, then at
the passer):

| | Now | Through the gap | NFL (a signal) |
|-|-|-|-|
| pressures a dropback | 0.140 | 0.239 | about 0.30 |
| sacks a dropback | 0.059 | **0.094** | about 0.065–0.07 |
| sacks per pressure | 42% | 39% | about 20% |
| yards an attempt | 7.46 | 6.99 | about 7.0 |
| completion % | 64.2% | 65.0% | about 65% |
| points | 25.1 | 22.9 | about 22–23 |

(120 games, the same both ways.) The ends' skill shows twice as much in the games:

| Ends, ±15% (96 team-games) | Now | Through the gap |
|-|-|-|
| defending: their pressures a dropback | 0.058 → 0.092 (+0.034) | 0.111 → 0.172 (+0.061) |
| reading: their pressures a dropback | 0.069 → 0.058 (wrong way, within the noise) | 0.129 → 0.149 (right way) |

Everything moves toward the field except the sacks. Those overshoot because four pressures in ten become a sack,
twice the NFL's share. A passer under pressure escapes, throws it away or gets it out too rarely. That is a second,
separate lever, and it was already there: it was hidden while the rush was crippled. **Proposed, for the owner:**
1. Make the designed rush go through its gap, as GK-17b says.
2. Then bring sacks per pressure down through the passer's own answer to pressure. That would be his reading and
   passing against the rusher, his escape and his throwaway, as matchups (MX-22), not a percentage.


**Why the passer cannot escape (22 December, the owner's question).** The owner rejected bringing sacks down with
throwaways. A throwaway is already gated, and throwing it up or a pump-fake are the more common answers. A bad
throw can be as costly as a sack, so it must not be a die roll that takes the stat away. The question is why a passer
under pressure does not get out. Measured in 24 games of the current engine (1,475 dropbacks, every snap as played):

1. **He almost never takes off: 0.2% of dropbacks** (the NFL's passers scramble on a few percent). His lane test
   (GM-13l) is a running back's. It asks for a straight line to the line of scrimmage, straight up or on an angle to a
   gap within 8 yards either side, that no rusher can reach first at any point. Every rusher counts, including one
   still in a block. With the line engaged at the line of scrimmage, such a lane almost never exists. Nothing looks
   out the side of the pocket or back and then up.
2. **He feels pressure only in arm's reach.** The duress check (GM-13g) fires when a rusher is within about his
   reaction time times the closing speed, a yard or two. The pocket escape (GM-13b) fired with the nearest defender
   0.97 yards away. In two sacks in three he had "escaped", and he had moved 0.33 yards across before he went down:
   the sack matchup starts in the same tick.
3. **He holds and stays in his box.** The pocket keeps him between his set depth and 2.5 yards up, within 3 yards of
   his spot, at under half speed (GM-13p). Of dropbacks still going at 5 seconds, 45% end in a sack. Of the sacks
   where the sacker was blocked first (50 of 77), the sacker came free at 5.8 s on average, 2.1 yards from the passer.
   33 of those 50 were within 2 yards: the block was driven back into him while he stood there. The other 27 sacks were
   rushers never blocked, on him at 2.6 s, a protection question of its own.

| Ball out or down | Share | Thrown | Sacked | Ran | Left the pocket |
|-|-|-|-|-|-|
| under 2 s | 56% | 100% | 0% | 0% | 1% |
| 2–3 s | 24% | 95% | 5% | 0% | 26% |
| 3–4 s | 11% | 84% | 12% | 1% | 48% |
| 4–5 s | 4% | 84% | 9% | 4% | 59% |
| 5 s and on | 5% | 55% | 45% | 0% | 83% |

**Proposed (for review, nothing changed yet):**
- **(q1) The passer feels the pocket by what he sees, not by contact.** A rusher come free, or winning his block and
  driving it back, is pressure once the time until he arrives is within the passer's reaction and a step. The duress
  matchup stays as it is (MX-22); it is only triggered by what is coming, early enough to act on.
- **(q2) Escape is any gap round the pocket.** Out either side, up into the pocket, or back and out, chosen by the
  same race the lane test runs (who gets to each yard of it first), toward where the rush is not. Once outside, the
  existing scramble mode takes over: look down the field, throw it, or run.
- **(q3) A rusher in a block is in the race only from when he can get off it** (by the block's state, as a man on the
  ground counts from when he is up), not as a free man.
- No throwaway is added or changed.


**Built and measured: the designed rush through its gap, the pocket's feel and its ways out (22 December, late).**
Built from the owner's answers. GK-17b is fixed; PE-1, PE-2 and PE-3 are in docs/GRIDIRON.md. No throwaway was added
or changed. 120 games, the same each way:

| | Before | The rush fixed only | The pocket only | Both (built) | NFL (a signal) |
|-|-|-|-|-|-|
| sacks a dropback | 0.059 | 0.094 | 0.059 | 0.099 | about 0.065–0.07 |
| pressures a dropback | 0.140 | 0.239 | 0.144 | 0.237 | about 0.30 |
| the passer takes off | 0.2% | — | — | 5.0% (4.3 yd) | a few percent |
| completion % | 64.2% | 65.0% | 65.2% | 64.1% | about 65% |
| yards an attempt | 7.46 | 6.99 | 7.58 | 7.23 | about 7.0 |
| interceptions an attempt | 2.7% | 2.75% | 2.1% | 2.95% | about 2.3% |
| points | 25.1 | 22.9 | 23.8 | 23.0 | about 22–23 |

The passer now gets out. He takes off on 5% of dropbacks, and an escape rarely ends in a sack: 5 of about 116 in 24
games, against 50 of 77 sacks before. But the sacks did not come down, because they now come from where the passer
has no time:
- **Rushers nobody blocked: half the sacks** (59 of 116), on him at 2.2 s. In the NFL an unblocked sack is perhaps a
  fifth of them. Rushing through their gaps, the designed rushes find the protection's holes, so the protection is
  the next thing to look at.
- **Blocked rushers who shed their man within 2 yards of the passer** (31 of the 57 blocked). A block driven back
  slowly is not felt until the man is off it.
- Once a rusher is on him, the sack matchup makes it a sack about half the time (139 of 268), close to the NFL's
  share of sacks among sacks and hits.

Tried and taken back on the way: the feel triggering the duress matchup itself. Felt further out, every pass-blocked
snap made the passer "spooked", interceptions went to 3.4% and every felt rusher counted as a pressure. The forward
ways out had first run to the line of scrimmage, and they never opened. Then counting a forward way as a run made
15% of dropbacks scrambles. Each is now as in PE-1 and PE-2. A lower bar for feeling a block driven back did not
help either.


**Why half the plays are runs (23 December, the owner's question).** Measured in 48 games of the current engine:

| Down and distance | Plays | Pass share | NFL (rough, a signal) |
|-|-|-|-|
| 1st & 10 | 2,322 | 39% | about half |
| 2nd & 8+ | 1,193 | 63% | about 60% |
| 2nd & 4–7 | 598 | 32% | about half |
| 2nd & 1–3 | 206 | 25% | about a third |
| 3rd & 1–2 | 173 | 14% | under half |
| 3rd & 3–6 | 445 | 77% | about 80% |
| 3rd & 7+ | 797 | 80% | about 90% |

The early downs and the short ones are where the passes are missing. The cause is **GK-46**, the kind of play the
situation wants, in order (`gridread.js` intent):
- 1st and 10, 2nd and up to 7, and 3rd and up to 2 all list the run first.
- The coordinator calls the first kind in that list unless its every play is beaten by the defence's likeliest family
  (the call table), or it has been failing today at that down and distance.
- The staff's own worth of each play, its practice against this defence and today's snaps, chooses only *within* the
  kind.

The first kind was called on 72% of first downs, 81% of 2nd and 4–7, and 92% of 3rd and 1–2. On 761 of the 1,518
first-down runs, by the staff's own numbers, a pass kind was worth more than the best run.

What the plays really did (the same 48 games; success is the down's share of the distance, as practice scores it):

| | Runs: yards, success | Passes: yards, success |
|-|-|-|
| 1st & 10 | 5.1, 35% | 4.3, 40% |
| 2nd & 4–7 | 4.8, 37% | 4.1, 42% |
| 2nd & 8+ | 5.6, 24% | 5.8, 31% |
| 3rd & 1–2 | 4.9, 67% | 6.3, 76% |
| 3rd & 7+ | 5.5, 13% | 6.7, 25% |

Passes succeed a little more often at every down and distance, but the order keeps calling the run. (Pass yards
include the sacks, 9% of dropbacks.)

If the kind followed the staff's own worth instead of the order, the first downs would be about 61% passes, 2nd and
4–7 about 51%, and 3rd and 1–2 about 40%. 3rd and 7+ would fall to about 65%. The staff's worths run about 1.6 times
what plays really return, and they rate a run on 3rd and long near a deep ball. That calibration is a question of its
own.

**Proposed, for the owner:** the kind is chosen by the staff's worth, like the play within it. The situation stops
ordering the kinds and only says what a play is worth there (the down's success, as now). "Beaten" and "failing today"
become part of that worth, not gates on a fixed order. Then the worths' calibration: practice against what the games
really give.

## Order

P0 → P1 → P2 (one position group at a time, each checked on P0) → P3 → P4 (independent of P1 to P3, can go any time)
→ P5.
