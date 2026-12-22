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

## Order

P0 → P1 → P2 (one position group at a time, each checked on P0) → P3 → P4 (independent of P1 to P3, can go any time)
→ P5.
