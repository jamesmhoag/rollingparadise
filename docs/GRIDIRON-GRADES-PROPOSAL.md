# Grid Iron: a grade for every man on every play, by his job in the call (proposal for review, 25 December)

The owner (25 December): defensive tackles take up blocks, and if they are good at it that's useful. The question is
what we determined each man's job is, and whether he did it. EPA is more evidence that it's working, if it's
calculated correctly. Not to force it into the value, but there may need to be a further system, like PFF, that grades
each player on each play against what the play called (his responsibility).

## Why

- **EPA credits a play's result to the few men "in on" it** (WN-7): the passer, the target, the carrier, a blocker
  only when he is beaten; the tackler, the cover man, the rushers who got there.
- **Most of what most men do is invisible to it.** In S24 a lineman was "in on" 0.2–0.9 plays a game and a defensive
  tackle 1.9. Holding a double team, holding a gap, a block that freed the runner, and a corner who took his man away
  all count for nothing.
- **The engine already knows each man's job on each play** (his assignment from the call: a block and its man or gap,
  a rush and its gap, a coverage and its man or zone, a route, the carry). It also knows every matchup he was in and
  how it came out.
- **A grade is that, read against the job.** It needs no new mechanism in the play, only a reading of it.

## Requirements

| ID | Requirement | Check |
| --- | --- | --- |
| JG-1 | **Every man's job each play, from the call**: his assignment as the play gave it at the snap and as it changed in the play (a blocker's man or gap, a climb to the second level, a pull; a rusher's gap or a designed rush; a cover's man or zone; a route; the carry; the passer's reads). Kept with the play. | Auto |
| JG-2 | **A grade for doing the job, not for the result**: each man's play graded −2 … +2 by what happened in his own job's matchups. A blocker held, won or lost his block (and for how long, against the play's timing); a lineman over the hole held the double or was driven. A gap was kept or lost; a rush beat its man or didn't. A cover stayed with his man or kept his zone; a route won or lost its release and break; a tackle was made or missed. With nothing to do, 0. | Auto |
| JG-3 | **The same matchups the engine played**: the grade is read from the matchups and the positions already in the play (MX-1 … MX-30), never rolled. | Auto |
| JG-4 | **Kept and shown**: each man's grades go into his season line (grade a play, plays graded, by kind of job). The Stat Network and the box score show them beside EPA. | Auto · Lab |
| JG-5 | **The market may read it as evidence, beside EPA**: the off-season's read of a place and of a man (OS-1r, OS-2r) can take the grades alongside EPA and WPA. How much weight it gets is a lever, starting at nothing, so the grades can be looked at before they move any pay. | Report |
| JG-6 | **Checked against results**: the report shows whether a side's grades go with its EPA and its wins, place by place, as EPA's importance is read now. A grade that goes with nothing says the grading is wrong, not the place. | Report |

## Questions

1. Scale: −2 … +2 a play (PFF's own scale), or a 0–100 season mark from it?
2. Should the grade weigh the moment (a block held on 3rd and 1 more than in a garbage-time snap), or grade every play
   the same?
3. JG-5's weight starts at nothing: grades are shown and reported, but don't touch pay until you say so. Agree?
