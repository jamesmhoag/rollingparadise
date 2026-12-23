# Grid Iron: a call is worth what it nets (proposal, 23 December)

**For review; nothing is built yet.** From the owner's note of 23 December, after the finding that GK-46's fixed order
of kinds (run first on most early downs) decides half the calls (docs/GRIDIRON-LEVERAGE-PROPOSAL.md, "Why half the
plays are runs").

## The direction

The playbook is not run or pass. It is the yardage a staff expects from each play in this situation, and the staff's
own insight. A play is worth what it nets: not whether it "succeeded", but what its outcomes are worth to the game as
it stands, the clock included. This is the vision the calls already have (GK-40, GK-42: each staff simulates its plays
against what the other side will do with the men both have, and calls what is worth most). What changes is what a
play's worth measures, and the last hand-ordered piece (GK-46) leaves.

## Requirements

| ID | Requirement | Check |
| --- | --- | --- |
| CI-1 | **What a play nets is read off the field's levels**: an incremental gain, a chunk that moves the chains, and a shot at or past where the safeties play. Losses and turnovers are kept apart. These describe a result; they are not categories of play. | Auto |
| CI-2 | **A play's record is its outcomes**, not one success value: what it netted, by level, with the time each snap took off the clock. It is kept as now, against each defensive family and down-and-distance class, from practice and today. | Auto |
| CI-3 | **A play's worth is the win chance it is expected to add**: its record played from the game as it stands (down, distance, spot, score, clock) through the EP and WP models. | Auto |
| CI-4 | **The kind of play is not ordered.** GK-46 and its gates are retired: the call is the plays worth most, run or pass, as GK-40 and GK-42 already choose within a kind. | Auto |
| CI-5 | **Staffs weigh worth in their own way**, by who they are (as boldness does now): how much the upside of a play counts against how sure it is. What each staff knows of a play is its own film and practice. | Report |

## What should follow, if it is right (signals to read, not rules to build)

These come from the owner's note. They should come out of CI-1 to CI-5 without being written in. If they do not, that
says something about the worths, not a rule to add.

- Sustained drives with the lead late, because a play that keeps the clock running adds more win chance there.
- Short, sure gains called as runs or passes alike when the game wants them.
- 3rd and short spread across whatever is surest for these men, not mostly runs.
- Long yardage that is mostly passes, with the odd draw or play action where the deep routes open something.
- Staffs that call the same situation differently.
- A pass share by down that moves toward the field's, read as a signal only.

## Calibration

The staffs' worths now run about 1.6 times what plays return in games. The report should show practice beside the
games, by level, so that gap can be read and closed.
