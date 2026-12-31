# Grid Iron: the throw's moments in the fresh league (30 December)

The owner asked to look at the data around the moments of a throw, without tuning anything:
- What are the short throws called against, and are they called when they will work?
- Does pressure change what the passer throws, and how well?
- Can he throw deep when he's running out of time?
- Can the receiver get to the ball?
- Do the defensive backs read the ball in the air? In particular, does the deep safety (watching the passer, with no
  man) break on the throw and make a play?

**Sources:**
- Every throw on downs 1–4 in the 336 games that keep their playback (seasons 18–19, game `a9669ac`, even picks):
  24,263 throws.
- The defenders' positions where the ball comes down come from each play's tracks (10 a second), read at the moment the
  ball arrives.
- "Started 9+ deep" means the defender was 9 or more yards off the ball at the snap. It stands in for the deep safety:
  the game files don't record positions by name.
- The scripts are in the session scratchpad (`moments.mjs`, `an.mjs`).

Success means the play gained 40% of the yards to go on 1st down, 60% on 2nd, and all of them on 3rd and 4th.

NFL figures are from memory and unverified.

## A. The short throws (under 5 air yards, 50% of all throws)

**Against each defence call:**

| Defence | Throws against it | Short share | Short: caught | Short: success | Short: yards | 5–14: success | 15+: success | 15+: yards an attempt |
|-|-|-|-|-|-|-|-|-|
| zone | 11,893 | 68% | 77% | 34% | 3.6 | 48% | 53% | 21.9 |
| man | 5,537 | 41% | 65% | 28% | 2.8 | 46% | 50% | 18.7 |
| blitz | 5,549 | 21% | 72% | 30% | 3.5 | 52% | 51% | 19.7 |
| box | 1,250 | 55% | 76% | 37% | 5.0 | 50% | 50% | 17.2 |

- **Zone gets the most short throws (68% of throws against it), and they're caught 77% of the time,** but they succeed
  only 34% of the time.
- **Against a blitz, passers throw short least (21%).** Short throws against a blitz don't work any better than against
  zone (30% success).
- **No defence makes short throws pay.** Against every defence, the throws of 5–14 yards and 15+ succeed 46–53% of the
  time, against 28–37% for short ones.

**By the offence's call** (short throws only):

| Call | Short throws | Share of short throws | Caught | Yards an attempt | Success |
|-|-|-|-|-|-|
| quick | 2,015 | 17% | 72% | 3.5 | 37% |
| out | 1,232 | 10% | 82% | 7.1 | 51% |
| play-action | 785 | 6% | 64% | 2.5 | 30% |
| deep | 8,140 | 67% | 74% | 3.1 | 29% |

**Two-thirds of the short throws come on deep calls.** They are the check-downs: the passer gave up on the deep routes.
They succeed 29% of the time. The short throws that were the plan do better: the quick game succeeds 37% of the time,
and the out 51% (7.1 yards an attempt).

**By read:** 53% of short throws went to the passer's first read (37% success), 31% to his second (30%) and 16% to his
third or later (24%). The later in his reads, the less a short throw gets.

**By down and distance:**

| Situation | Throws | Short share | Short success | All throws' success |
|-|-|-|-|-|
| 1st & 10 | 9,953 | 52% | 41% | 46% |
| 2nd & 1–4 | 917 | 56% | 53% | 53% |
| 2nd & 5–9 | 3,062 | 54% | 33% | 42% |
| 2nd & 10+ | 3,788 | 52% | 18% | 34% |
| 3rd & 1–3 | 780 | 51% | 57% | 55% |
| 3rd & 4–6 | 1,391 | 44% | 32% | 43% |
| 3rd & 7+ | 3,894 | 41% | 9% | 31% |

**Are they called when they will work?** Partly.
- On short yardage they work as well as any throw: 53% on 2nd & 1–4, 57% on 3rd & 1–3.
- On 2nd & 10+ and 3rd & 7+, 41–52% of throws are still short. They succeed 9–18% of the time: mostly check-downs, short
  of the sticks.
- In the NFL check-downs on 3rd and long are common too (unverified). Here they are 4 in 10 of the throws.

## B. Pressure

| | Throws | Mean air yards | Thrown 15+ | Short | Time to throw | Caught | Yards an attempt | Picked |
|-|-|-|-|-|-|-|-|-|
| clean | 20,992 | 8.9 | 22% | 51% | 2.0 s | 65% | 8.5 | 3% |
| pressured before the throw | 2,230 | 14.1 | 38% | 44% | 3.6 s | 62% | 11.5 | 3% |
| hurried at the throw | 781 | 14.2 | 36% | 41% | 3.4 s | 34% | 4.8 | 8% |
| arm hit (a duck) | 260 | 3.5 | 11% | 67% | 3.4 s | 24% | 0.2 | 14% |

Caught, by depth:

| Depth | Clean | Pressured before | Hurried at the throw |
|-|-|-|-|
| short (under 5) | 76% (10,701) | 72% (975) | 40% (496) |
| 5–14 | 53% (5,643) | 54% (413) | 30% (238) |
| 15+ | 53% (4,648) | 55% (842) | 19% (307) |

- **Pressure before the throw has no effect.** A passer who was pressured during the play but not at the moment he let
  go throws deeper (14.1 air yards against 8.9) and is caught as often at every depth, picked no more, and gains more (11.5
  yards an attempt). He held the ball longer (3.6 s), so his deep routes had come open. Pressure doesn't make him throw
  short or high-percentage.
- **Only a rusher on him at the release matters, and then a lot.** Caught 34% (deep 19%), picked 8%. When the rusher hit
  his arm, the duck was caught 24% of the time and picked 14%. That's 4% of throws.

## C. Time to throw: can he throw deep with the clock running out?

| Released at | Throws | Mean air | Thrown 15+ | 15+ caught | Short caught | Pressured |
|-|-|-|-|-|-|-|
| under 2.0 s | 13,197 | 5.9 | 11% | 50% | 75% | 2% |
| 2.0–2.5 | 3,663 | 8.7 | 32% | 50% | 77% | 16% |
| 2.5–3.0 | 2,423 | 14.5 | 42% | 48% | 69% | 30% |
| 3.0–3.5 | 1,845 | 16.8 | 44% | 52% | 73% | 26% |
| 3.5–4.5 | 1,802 | 20.7 | 49% | 56% | 71% | 29% |
| 4.5+ | 1,333 | 12.5 | 30% | 61% | 64% | 49% |

- **Over half the throws (54%) are out in under 2 seconds,** mostly short.
- **The deep ball gets more accurate the longer he holds it.** 15+ throws let go after 3.5 s are caught 56–61% of the
  time, against 50% at under 2.5 s. That holds even though half of the 4.5 s+ throws were pressured.
- Holding the ball costs him nothing unless a rusher is on him at the moment he throws (B).

## D. The placement, and the receiver getting to the ball

| Depth | Placement won / nothing / held / lost | On the man | Receiver can cover the ground (as the throw left) | Caught if he can | Caught if he can't |
|-|-|-|-|-|-|
| short | 13% / 70% / 1% / 17% | 80% | 83% | 76% | 66% |
| 5–14 | 12% / 62% / 3% / 23% | 73% | 73% | 52% | 53% |
| 15+ | 13% / 52% / 7% / 28% | 68% | 61% | 51% | 53% |

15+ throws by the placement matchup:

| Placement | Throws | Caught | Broken up | Picked |
|-|-|-|-|-|
| won | 756 | 67% | 15% | 2% |
| nothing in it | 3,035 | 60% | 26% | 2% |
| held | 397 | 63% | 23% | 2% |
| lost (off the man) | 1,609 | 25% | 24% | 14% |

- **The placement matchup is what splits the deep ball.** A deep throw the passer didn't lose is caught 60–67% of the
  time; one he lost is caught 25% and picked 14%. With even picks and the basic table this happens about a quarter of
  the time at every depth (17–28%). That's why depth hardly moves the catch rate.
- **"Can the receiver get there" (as figured at the release) predicts nothing.** Deep throws he couldn't reach were
  caught 53% of the time, the ones he could 51%. What decides it is at the arrival: within his reach, else the adjust
  matchup and the defender's play. The `can` figure in the throw record is a forecast the game doesn't use.

## E. The defenders where the ball comes down (15+ throws)

As the ball arrives, the cover man is a median 1.7 yards from the spot, and the nearest defender 1.3.

| Nearest defender as it arrives | Throws | Share | Caught | Broken up | Picked | Yards an attempt | Success |
|-|-|-|-|-|-|-|-|
| within 1 yd | 2,512 | 43% | 37% | 38% | 9% | 11.2 | 36% |
| 1–2 | 1,208 | 21% | 55% | 24% | 2% | 18.2 | 54% |
| 2–3 | 724 | 12% | 68% | 8% | 4% | 26.4 | 68% |
| 3–5 | 699 | 12% | 71% | 5% | 2% | 35.1 | 70% |
| 5+ | 654 | 11% | 65% | 8% | 0% | 34.4 | 65% |

| A second defender within 3 yds | Throws | Share | Caught | Broken up | Picked | Yards an attempt |
|-|-|-|-|-|-|-|
| none | 3,323 | 57% | 57% | 19% | 4% | 24.3 |
| one or more | 2,474 | 43% | 45% | 31% | 7% | 14.4 |
| …one of them a man who started 9+ deep | 1,132 | 20% | 45% | 31% | 6% | 15.5 |

| 15+ by defence | Throws | A second man within 3 yds | Nearest within 2 yds | Caught | Picked |
|-|-|-|-|-|-|
| zone | 2,319 | 41% | 59% | 53% | 5% |
| man | 1,801 | 47% | 71% | 51% | 5% |
| blitz | 1,290 | 37% | 62% | 51% | 5% |

**The cover that broke as it left the hand** (he read the throw):

| Depth | Throws (share) | Caught | Broken up | Picked |
|-|-|-|-|-|
| short | 3,715 (31%) | 71% | 10% | 2% |
| 5–14 | 1,821 (29%) | 51% | 29% | 5% |
| 15+ | 603 (10%) | 45% | 31% | 7% |

**What the data says:**
- **The defence is usually there.** On 64% of deep throws a defender is within 2 yards as the ball arrives, and on 43%
  within 1 yard. In 43% of them a second defender is within 3 yards. A man who started deep is there on 20%.
- **Being there helps less than it should.** With a defender within a yard the ball is still caught 37% of the time.
  With two defenders near it, 45%.
  - For comparison, with nobody within 2 yards it's 65–71%. So a deep throw "covered" is still a good bet, and an open
    one is a long gain.
  - The deep safety's help (20% of deep throws) cuts the catch rate from 57% to 45%. That's no more than any second man.
- **Reading the throw early barely helps deep.** A cover who broke on the release still sees the deep ball caught 45%
  of the time. He reads 31% of the short throws and only 10% of the deep ones.
- **Man and zone end the same.** Man puts a defender close more often (71% within 2 yards against 59%) and a second man
  there more often (47% against 41%), but the deep ball is caught 51–53% either way.

**How the game decides this now (from the code, js/sport/gridsim.js), for the owner's question about the safety:**
- **Every defender breaks on the ball the same way** once it's in the air: after his reaction time (0.12–0.42 s, from
  his reading speed). If he read the route he breaks as it's released; if he was just fooled, a beat later.
- **Nothing tells the man in coverage (his back to the passer, on his receiver) from the deep safety (eyes on the
  passer).** Both see the ball after the same reaction time.
- **When a defender is there, the catch point is one roll of the `ball` table** (the cover against the receiver; a
  second man joins it as a double). Its escape is "a catchable ball, played as it comes" (MX-14), so of the 16 cells only
  some go to the defence.
- **With nobody there it's the receiver's hands against the ball** (the `hands` roll), harder the further he reaches.
  That explains the 65% when nobody is near: drops, plus balls past his reach.

## What we know, and the levers (none changed)

1. **Short throws:** mostly check-downs on deep calls, and poor on 2nd and 3rd and long. The designed short game (outs,
   quick) is fine. Whether to call more designed short throws, or give check-downs more after the catch, is a design
   call.
2. **Pressure:** only a rusher on the passer at the release matters. Earlier pressure doesn't shorten his throws,
   rush him or cost accuracy. In real football a pressured passer throws earlier and shorter (unverified). That would be
   a decision in the passer's read, not a matchup.
3. **Time:** the deep ball gets better the longer he holds it, and holding it costs nothing unless a rusher is on him.
4. **The receiver:** the forecast of his ground at the release doesn't matter. The placement matchup does: lost a
   quarter of the time at every depth, which is why depth doesn't move the catch rate. A deeper throw being harder to
   place (a harder table, or a wider range by depth) is the natural lever.
5. **The defenders:** they're usually there, but being there wins too rarely. And there's no difference between the man
   watching his receiver and the safety watching the ball. Those are two separate things:
   - a ball-awareness rule (who sees the throw and when, by where he's looking);
   - the `ball` table's split when someone is there.

## Follow-up (30 December, later): throwing on the move, reaction time, depth, and who's who in the record

### F. Throwing on the move

The passer's speed as he lets go comes from his track: how far he moved in the 0.3 s before the release. Throws
hurried at the release (1,041) are left out, so this is his feet alone.

| Passer at the release | Throws | Share | Mean air | Placement lost | Off the man | Caught | Caught 15+ | Picked | Yards an attempt | Pressured before |
|-|-|-|-|-|-|-|-|-|-|-|
| set (under 1 yd/s) | 14,026 | 60% | 9.3 | 21% | 21% | 65% | 54% | 3% | 8.4 | 5% |
| drifting (1–3 yd/s) | 8,554 | 37% | 9.4 | 21% | 22% | 64% | 53% | 3% | 9.3 | 16% |
| moving (3–5 yd/s) | 223 | 1% | 10.2 | 26% | 27% | 61% | 50% | 4% | 9.8 | 55% |
| on the run (5+ yd/s) | 419 | 2% | 8.3 | 18% | 19% | 56% | 68% | 5% | 8.1 | 0% |

- **Moving makes no difference to the throw.** A passer on the run loses the placement no more often than a set one
  (18% against 21%). The code agrees: the placement matchup (`place`) is the passer against the cover who can get there.
  His own speed, his feet and whether he is set don't enter it. Nothing in the throw looks at how he is moving.
- **Pressured passers mostly don't move.** Only 3% of throws are made moving at 3 yd/s or more. The runs at 5+ are
  almost all designed (none of them pressured first): the bootleg and the rollout. A pressured passer stands and throws.

### G. Reaction time, where it comes from

`react = 0.12 + 0.3 × (1 − reading speed)` seconds (js/sport/gridsim.js line 700). So it runs from 0.12 s (a perfect
reader) to 0.42 s, and it does come off the player:
- His **reading skill's speed** is built from **70% his technique and 30% his body's speed**, then scaled by his
  position's training in reading (DBs 0.9, LBs 0.95, QBs 1.0; js/content/gridteams.js).
- **Experience enters only through technique,** which keeps growing with age (js/sport/gridyear.js). His years in the
  league don't enter it directly, and his body's speed, which fades with age, pulls the other way.

It's used in about 40 places: a defender's break on a thrown ball, a beaten man's turn, the first step to a kick, the
reaction to a cut. How much it decides a play I haven't measured. The game files don't carry each man's numbers, so it
would take a rerun of games with the reaction logged, or a test that varies it.

### H. Depth and catching, against the owner's reading

The owner's view: depth shouldn't make a ball harder to catch. Depth means the defence needs less separation to
affect it, and the passer needs more time and set feet to get it there. The data, 5+ air yards:

| Air yards | Open and placed (nearest defender 3+ yds): throws, caught, dropped | Covered (a defender within 1 yd): throws, caught | Placement lost | Mean time to throw |
|-|-|-|-|-|
| 5–9 | 429, 83%, 8% | 1,223, 39% | 24% | 1.86 s |
| 10–14 | 387, 81%, 10% | 1,904, 36% | 23% | 2.04 s |
| 15–19 | 209, 83%, 9% | 907, 38% | 24% | 2.10 s |
| 20–29 | 246, 73%, 11% | 810, 38% | 25% | 2.57 s |
| 30+ | 471, 76%, 7% | 795, 34% | 33% | 3.52 s |

- **An open, well-placed ball is caught about as often at any depth (73–83%),** and a covered one about as rarely
  (34–39%). That fits the owner's reading: depth itself isn't what makes the catch hard.
- **The passer's side doesn't get harder with depth either.** The placement is lost about a quarter of the time at every
  depth to 29 yards, and a third of the time at 30+. Even the 30+ figure comes only from the throw's own distance (when
  nobody can get there), not from his time or his feet.
  - Deep throws do take longer to come out (3.5 s for 30+ against 1.9 s for 5–9), but holding the ball costs him nothing
    (section C).
  - Moving costs him nothing (section F).
  - Nothing makes the deep ball the risky choice, so nothing pushes him away from it.

### I. Who's who in the game record

The owner is right that every man should be known in the record. The engine knows each man and his position on every
play. What's stored isn't enough:
- Each snap keeps the lineup as roster slots (`lu`) and the players by their index on the field (`thr.cv`, `thr.tgt`,
  `tracks`).
- The game file's player lines carry stats but no id, name or position.
- The season results carry id and position, but for the end-of-season roster, which changes during a season.

So a game's play-by-play can't be tied back to a named man at a position with confidence. "This corner was within a yard
of the ball on 10 of his coverage snaps, covering whom" isn't recoverable from the files as they are. For this report
the deep safety is a stand-in (a man 9+ yards off at the snap). This belongs in the data plan for when the simulation is
settled: who was at which position on each snap, kept compactly.
