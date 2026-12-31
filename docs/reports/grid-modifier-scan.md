# Grid Iron: a scan for modifiers outside the matchups (31 December)

The owner's rule:
- What happens in a meeting is the **matchup's result** (MX-12, MX-22: no odds, nothing by a percentage).
- How good or bad it turns out (how far, how fast, how accurate) is that result's effect, sized by the players' PAST in
  it.

The withdrawn first version of GM-28f broke that rule. It lowered the passer's numbers by his speed, outside any
matchup.

This scan looks for anything else of that kind in the play engine (`js/sport/gridsim.js`, 2,125 lines), the game around
it (`js/sport/gridiron.js`, 1,318 lines) and the roll (`js/sport/matchup.js`). It covers Grid Iron only. Nothing has been
changed: what to do with each is the owner's call.

## A. A man's numbers scaled outside any matchup (the same kind as the withdrawn GM-28f)

**1. Every man's play multiplier, `nm`** (gridiron.js line 134, applied at gridsim.js lines 195, 226 and 634). It's set
for each man at the snap and multiplies **every number he brings to every matchup, and his top speed:**

`nm = 1 + edge + T.legs × (legs − 1) − T.mood × mood × 0.5 − 0.12 × caution`, held between 0.5 and 1.5

- **Legs** (`T.legs` 0.25): tiredness, so a man on 70% wind plays at about ×0.93.
- **Mood** (`T.mood` 0.12): a frustrated side plays lower.
- **Caution** (0.12): a man who has been flagged plays a little lower for the rest of the game (GR-10a).
- **Edge** (`T.edge` 0.06): the side's strength (−1 … 1) lifts its men and lowers its opponent's. **It's off in play
  today**: league games and the games a bet watches both run with strengths [0, 0]. But the code is still there.

**2. An iced kicker** (gridsim.js line 1211): `ks.kicker.nm *= 0.93`.

**3. Discipline** (gridsim.js line 202): `disc = his discipline × nm`, lowered further by tired legs and his side's mood
(gridiron.js line 133). A beaten blocker holds when his discipline is worn three tenths below his own (`flagHold`, line
2113). That's a threshold rule, not a matchup. Whether an official sees it is geometry (who is looking where, and what's
in the way), not odds.

## B. Movement and timing slowed by a man's state, not by a matchup's result

**4. Reading the passer costs a cover speed on his man** (`readCost` 0.45, line 1785). While he reads the passer (RD-6) he
moves at `1 − 0.45 × (1 − his reading technique)` of his speed.

**5. A passer's reads come slower while he's moving** (GM-13f, line 1731). Each read is put back by his speed over his top
speed for as long as he moves.

## C. Random draws that touch the play and aren't a matchup's pick

| Where | What | Kind |
|-|-|-|
| gridsim.js line 523 | A Hail Mary's receivers: where each heads in the end zone (a spread of 5 yards deep and 6 across) | where men go, not a result |
| gridsim.js line 2081 | A fumble's bounce off the ground (its speed and direction) | the world's physics, kept by MATCHUPS.md "What does not fit yet", 3 |
| gridiron.js lines 170–172, 398, 415, 427, 440 | The pre-snap clock: when the huddle breaks and the snap comes, and how long the looks and checks take | time, not a result |
| gridiron.js line 417 | Who goes in motion: a weighted pick by formation (backs 0.2, the third receiver and the tight end 0.35) | a weighted choice, not a matchup |
| gridiron.js line 501 | How long an injury keeps a man out (`give`: the little either way in its length). Whether a hit concusses is its own matchup | the size of an effect, drawn at random |
| gridiron.js lines 881–894 | The coin toss | a coin, kept by MATCHUPS.md "What does not fit yet", 2 |
| gridiron.js lines 1063–1279 | Which camera, which crowd shot, the half-time show | the broadcast, not the play |

## D. What is clean

- **Every matchup pick is even** (`roll()` in matchup.js and `pick()` in gridsim.js line 232). No lean is left on any
  pick. The only approved lean is which plays are on each play call's sheet. The call itself is an even pick of the best
  four (gridiron.js lines 306 and 333).
- **No percentage chances in the play engine.** There's no `rng.chance` in gridsim.js. The draws there are the even picks
  and the two physical spreads in C.
- **Effects sized by the result and PAST:**
  - the placement's escape (`placeEdge` × the gap in the roll);
  - a miss's distance (from the roll's margin);
  - going down after a tackle (`downEdge` × the runner's number over the tackler's);
  - the hurried throw (its hurry comes from the duress matchup: won 0, escaped 1, turned round 2).
- **The opposite-trait shift (MX-9)** and the 12 non-basic tables are the design as written (MX-21: by the table).

## The owner's decisions

1. **The play multiplier (A1).** Legs, mood and caution scale every number in every matchup. By the rule, tiredness
   would be part of the matchup itself rather than a multiplier on the numbers. For example, his side of the roll could
   lose options when tired, as GM-28f now does on the move, or a tired man could meet his own tiredness as a situation,
   as kickball's `control` table and Grid Iron's `balance` table (GM-47) already do. Edge could be deleted, since
   nothing uses it.
2. **The iced kicker (A2):** ×0.93. It could become a kick against the situation (the ice), or be dropped.
3. **Holding (A3):** a threshold on worn discipline. It could become a matchup: the beaten blocker against his own
   discipline.
4. **readCost and the moving read (B4, B5):** a man's speed and his read pace slowed by what he's doing. Are these the
   physical cost of looking (as a man's top speed is his body's), or modifiers to replace?
5. **The motion pick and the injury length (C).** One is a weighted choice and the other a random size of effect.
   Keep, or make them come from something?
