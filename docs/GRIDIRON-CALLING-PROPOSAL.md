# Grid Iron: calling by what a play nets, not by run or pass (proposal, 23 December)

**For review; nothing is built yet.** This comes from the owner's note of 23 December, answering the finding that half the
plays are runs because GK-46 orders the kinds of play by the situation, run first on most early downs
(docs/GRIDIRON-LEVERAGE-PROPOSAL.md, "Why half the plays are runs").

## What the owner said (the design's starting point)

- NFL staffs value what a run *offers*, not "a run". A long, sustained drive that takes time off the clock is good,
  above all with the lead, and ending it with a score is better. The clock is part of the game, not just its timer.
- The short game is about short gains for easy conversions while taking the most time off a drive. A punch up the
  middle or a gain outside can be a run or a pass.
- The deep game is only passes, and play action lives there. A draw fits 3rd and long too: a rare long run through the
  hole that the deep routes pull open in the middle of the field.
- 3rd and 1–2 is not a run-only situation. There are many options, so the call should not lean hard to the run; it
  should go to **high-confidence yards**.
- The gap may be that **a play's success is a single value**, with nothing about what that success nets. Apply EPA and
  WPA to plays, together with an intent to plod in the stretches of a game when it is time to plod. Plodding drives of
  many first downs happen partly because, run or pass, the team is looking for high-confidence short gains.
- Staffs vary in how they decide.
- **The field has levels.** A shot is around where the safeties play and deeper; a chunk play gets a first down;
  everything else is an incremental gain. A team could be taking shots or chunk plays all game, but the playbook is
  not run or pass: it is **the yardage the staff expects in this situation, and the staff's insight**.

## What there is today

| Piece | Today |
|-|-|
| A play's worth (`playWorth`, `gridread.js` worthOf) | One number. Each rep scores 1 if it made the down's share of the distance, plus a twentieth of its yards, kept as a mean and a count. |
| The kind of play (GK-46) | A fixed order per situation (run first on 1st and 10, 2nd and up to 7, 3rd and up to 2, the goal line). The first kind called unless beaten or failing. |
| EP and WP (`gridepa.js`) | A model of a down's expected points and a game's win chance from the margin, the expected points and the seconds left. Used for the players' EPA and WPA (WN-8), not for calls. |
| The clock | The play clock and runoff, hurry and protect (GK-3's late game). No play is worth more for the time it takes. |
| The staff | Coordinators with boldness (fourth down, two-point tries) and the week's plan. Nothing varies how they weigh risk in a call. |

## Proposed requirements

### CI-A The field's levels

| ID | Requirement | Check |
| --- | --- | --- |
| CI-1 | **Three levels a play can net**, read off each snap's own result. An **incremental** gain is short of the line to gain. A **chunk** reaches the line to gain or past it, short of the safeties. A **shot** is a gain at or past where the safeties play on that snap: the deeper safety's depth at the snap, so a two-high shell and a single high safety set it differently. A loss, a sack and a turnover are kept apart from the three. | Auto |
| CI-2 | **A play is drawn for a level, and is known by what it nets.** Its design says what it is for (a route's depth, a run's point of attack), but its record is the share of its snaps at each level, in each situation and against each family. | Report |

### CI-B A play's worth is what it nets

| ID | Requirement | Check |
| --- | --- | --- |
| CI-3 | **A play's record is its outcomes, not one value.** Kept per play, against each defensive family, at each down and distance class: its gains by level (CI-1), its losses and turnovers, the time it takes off the clock (a run or a catch in bounds keeps it running), and its yards. Practice reps and today's snaps both add to it, as now (GK-42, GK-42b). | Auto |
| CI-4 | **Its worth in a situation is the win chance it is expected to add** (expected WPA): each outcome on its record is played from this down, distance, spot, score and clock through the EP and WP models, and averaged by how often it happens. A gain and a first down, the time taken off, and a turnover's swing all come into it at once. Early in a game it is close to expected EPA; late, the clock and the margin weigh in. | Auto · Report |
| CI-5 | **The clock is worth something when it is.** Because WP knows the seconds left, a play that keeps the clock running is worth more to a side ahead late, and less to a side behind. A long drive with the lead is good, and better ending in a score, without a rule saying so. | Report |

### CI-C The intent of a series

| ID | Requirement | Check |
| --- | --- | --- |
| CI-6 | **The staff calls for an intent, not a run or a pass**: to plod (high-confidence incremental gains and chunks that keep the chains and the clock moving), to take a chunk, or to take a shot. Run or pass is whatever plays best serve it. | Report |
| CI-7 | **The intent comes from the worth, through the staff's appetite for risk.** Plodding weighs how sure a play is to reach what the down needs (its chance of gaining the needed yards and of not losing ground). A shot weighs its upside (its chance at the shot level and what that is worth). The staff weighs the two by its appetite and by the game: ahead late, sureness and the clock count for more; behind late, the upside does. | Report |
| CI-8 | **3rd and short goes to high-confidence yards**: the plays most sure to make the one or two (the sneak, the quick game, the run, a rollout), whichever they are for these men against this defence. It is not a running down by rule. | Report |
| CI-9 | **The deep game is passes, and its lures come with it.** On long yardage the shot plays (deep routes, play action) are joined by the draw: its record is mostly short, with a rare long run when the deep routes empty the middle, and its worth there is that tail. | Report |
| CI-10 | **GK-46's order of kinds is retired**, and so are its gates. "Beaten by the likeliest family" and "failing today" are already on a play's record against that family and today (CI-3), so they enter its worth instead of stopping it. GK-46b (protection to the pressure expected) and GK-46c (the defence reads the same situation) stay, with the defence expecting the intent rather than a kind. | Auto |

### CI-D The staffs differ

| ID | Requirement | Check |
| --- | --- | --- |
| CI-11 | **Each staff decides in its own way.** It has a risk appetite (how much the upside counts against sureness), patience (how long it stays with a plod that is working before it takes a shot, and how soon a shot that misses sends it back), and clock sense (how much weight the time off gets before the late game). These come from the staff the team has, in the same way boldness does now, and not from a chance per call. | Report |
| CI-12 | **What the staff sees is its own.** A staff that has seen a play net chunks against this defence on film calls it for that; another staff with different film may not. That is the insight. | Report |

### CI-E Calibration

| ID | Requirement | Check |
| --- | --- | --- |
| CI-13 | **Practice is read against the games.** A play's practice reps and its game snaps are on the same record, and the report shows how far practice runs from the games, by level. Today, worths run about 1.6 times what plays return in games. | Report |

## How it would be measured (signals, not targets)

- The pass share by down and distance, beside the NFL's, as a signal only.
- Drives: plays and time per drive, the share of long drives (10+ plays or 5+ minutes), time of possession by margin,
  and points per drive.
- Third-down conversions by distance, and the play types called on 3rd and 1–2.
- What plays net: the share of snaps at each level by down and situation, and explosive plays.
- The staffs: how differently two staffs call the same situation, and whether a plod with the lead late does what it
  is meant to (the clock run off, the win chance held).
- Tests check the mechanism only: the levels read correctly off a snap, the worth is the WPA of the record, and no
  kind order remains. No outcome rate is tested.

## Questions for the owner

1. **The shot's line**: the deeper safety's depth on that snap (as written), or a fixed depth?
2. **The intent's choice**: by the worths through the staff's appetite (CI-7, nothing hand-ordered), or should
   situations also have a default intent (the four-minute drive: plod)? The first is closer to "the staffs sim the
   results"; the second is a table.
3. **The staff's appetite, patience and clock sense** (CI-11): from the coordinators' own numbers (is there a natural
   source in the staff, as boldness is?), or new numbers given to each staff?
4. **Order of work**: build CI-1 to CI-5 first and measure (worth by WPA, with GK-46 still deciding the kind), then
   retire GK-46 (CI-6 to CI-10), then the staffs' variation (CI-11)?
