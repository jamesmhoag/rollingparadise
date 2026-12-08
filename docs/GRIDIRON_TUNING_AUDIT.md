# Grid Iron tuning audit (8 December 2026)

This audit covers every key under `TUNING.gridiron` (in `js/content/tuning.js`, editable in the tuner). It records why each key exists and whether it is a "magic chance", meaning a number that decides an outcome directly instead of the players' PAST deciding it through a matchup.

The binding rule: plays resolve only through matchups (plays against counters on power, agility, speed and technique), and players move only as their PAST allows. The rule does not cover a coach's choices (what to call, when to go for it); those are tendencies, not outcomes.

## Removed in this pass: 17 keys nothing read any more

| Key | What it was | Replaced by |
| --- | --- | --- |
| `tip` | Chance a rusher tips the throw | The `tip` matchup (the rusher in front of the passer against the throw) |
| `strip` | Chance a tackle strips the ball | The `secure` matchup inside the tackle |
| `dpi` | Chance a hit on the ball draws interference | The `grab` matchup, then whether an official sees it (`refLook`, `refSpan`) |
| `onside` | Chance the kicking side recovers an onside kick | The `scramble` matchup for the loose ball |
| `muff` | Chance a punt is muffed | The `catchKick` matchup (lost on every phase) |
| `blockKick` | Chance a kick is blocked | The `blockKick` matchup (the rusher against the kicker) |
| `fgBase`, `fgLeg`, `fgAim`, `fgFall`, `fgFall2` | A field-goal percentage formula | The `fieldGoal` matchup (the kicker against the kick's distance) |
| `reverse`, `avoid` | Old read and miss chances | The matchup tables' Lose, Escape and Counter cells |
| `help` | Chance the safety shades the best receiver | The safety now always shades him (a rule of the coverage) |
| `spike`, `ice` | Chance a side spikes, chance it ices the kicker | The situations: always, when they apply |
| `defer` | Chance the toss winner defers | The toss winner always defers |

## Kept: rules of the game (not chances)

- `quarterMins`, `otMins`, `otMax`, `timeouts`: the clock and the overtime.
- `touchback`, `shortSpot`: where the ball is spotted.
- `whistle`: how long a pile stalls before it is whistled down.
- `refLook`, `refSpan`: how far and how wide an official sees.

These are rules. An official's view is geometry, not a dice roll.

## Kept: physics and movement (measured quantities)

- `vBase`, `vSpd`: top speed (yards a second) from the speed number.
- `accLin`, `accTurn`: acceleration in a line and turning, from speed and agility.
- `gravity`, `rollDrag`: the ball in the air and on the grass.
- `easeMin`, `easeYds`: how an unhurried man jogs to his spot.

These turn PAST into motion. Every one is a unit (yards, seconds), not a probability.

## Kept: how a matchup's result becomes ground (the matchup's scale)

- `gPow`, `gSpd`, `gAgi`: yards a win gains.
- `powHold`, `spdHold`, `agiHold`, `square`: what a loser keeps.
- `routeSep`, `recover`, `closeGain`, `crowdShare`: separation on a route, closing speed, and help from others in the matchup.
- `tecLift`: how much technique raises the other three numbers.
- `pickSharp`, `styleLean`, `contest`: how strongly a man leans to his best move or his style.
- `pushOut`: how near the sideline a tackle drives him out of bounds.

These are needed because a matchup says who won, and something has to say how far that win moves him. They are the matchup's units. They are not chances.

## Kept: the side's condition, applied to the numbers

- `edge`, `legs`, `mood`: team strength, fresh legs and frustration.
- `halfRest`, `quarterRest`, `moodFade`: recovery.
- `tiredFlags`, `moodFlags`: tired or frustrated men are less disciplined.

These scale the players' numbers before the matchup. They are not separate rolls.

## Removed in the second pass (8 December, noon): the tendencies and the last rolls

| Key | What it was | Now |
| --- | --- | --- |
| `w_in` … `w_pa`, `d_box` … `d_prevent` | How often each kind of play or defence was called | The playbook filtered by the situation, the call played against what the down says (GK-13, GK-14) |
| `ppRun`, `ppPass`, `concede` | A side's likelihood of passing by down and distance | Gone: there is no lean to pass, only plays that fit the down |
| `draw` | A chance an inside run on a passing down was a draw | The draw is a play in the book (a run off a pass look) that fits passing downs |
| `noHuddle` | A weight for going no huddle after plays that went nowhere | The tempo decision (GK-16): behind late, or an offence short of first downs and points, by its aggression |
| `deepPunt` | Punts from deep blocked more | The punter's real depth (15, less when backed up), the speed punt and the rush on him (GR-14b) |
| `injShort`, `injGame` | A roll splitting how long a hurt man was out | What was hurt and how (GR-20a): legs for weeks, the head a concussion check, the rest a few snaps |

## Kept: coaching choices that are rules of thumb, not rolls

- `twoAggr`, `goAggr`, `fgRange`, `lastPlay`, `spikeSecs`: when to go for two, go for it, kick, or spike.
- `clockLean`, `stripLate`: chasing the clock, going for the ball late.
- `carryYds`, `cushion`, `openTrail`, `scrambleBack`, `screenOff`, `fcGap`: assignments in coverage, screens and the fair catch.

## Kept: presentation and the Book (not the game)

- `huddleBreak`, `breakSpread`, `walkUp`, `hurrySet`: between-play timing.
- `betweenReal`, `pace`, `breakGap`, `breakMust`: the broadcast's pacing and ad breaks.
- `formEdge` … `betProps`: the Book's odds and markets.

## Numbers in the code, not in the tuner

A few constants still live in the code. They should move to the tuner or be derived:

- The trip (MX-26):
  - The gravity scale (0.3 plus 0.5 × speed over top speed).
  - The fall forward (up to 2.5 yards).
  - The slow-down on a stumble (×0.55).
- The escape split (MX-23a): the carry (0.1 + 0.2 × agility + 0.04 × speed).
- The play caller:
  - 60/40 toward the wide side of the field.
  - A 75% chance that an audible stays a run or stays a pass.
