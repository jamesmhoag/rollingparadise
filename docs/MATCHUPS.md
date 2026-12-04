# Matchups

One generic mechanism for every meeting in every Sports Book sport: a block, a tackle, a route against its cover, a
catch, a pass rush, a read. What differs between them is **data**: who engages whom, the plays and counters each
phase offers, which trait each leans on, and what each outcome does (its action, its timing, its position, its
animation). The engine that resolves them is the same everywhere. Grid Iron is the first to be built on it; the
other sports follow (docs/GRIDIRON.md GM-2 … GM-33 are the version this replaces).

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it; **Report** means the
balance report prints it, to tune against; **Lab** means look at it on the TV.

## MX-A The players: PAST per skill

| ID | Requirement | Check |
| --- | --- | --- |
| MX-1 | **PAST**: power, agility, speed, technique. What each is, for any action: **speed** is how much it gets done in a straight line (how far a jump goes, how quickly a block is reached, how far the blocked man is moved, how quickly a read is decided); **agility** is how much of that can be turned another way (a jump back or sideways, a change of target, steering where the blocked man goes, the time between one read and the next); **power** is how much it holds and how explosive it is (how high a jump goes, how far off a block can be started, holding or putting a man down and for how long, how soon after a read the next thing can be done); **technique** makes each of the other three better, up to and past what the body alone would reach. The opposites: power and agility, speed and technique. | Auto |
| MX-2 | **Not one set per player: one per skill.** Every player has PAST in each of ten skills: **carrying**, **chasing**, **tackling**, **blocking**, **passing**, **catching**, **defending**, **running** (a path or a route), **reading**, **kicking**. A man can be quick on his routes and slow to read, strong tackling and weak blocking. A squad's numbers are made from the player's own body, his position's training in each skill and his own spread, so no two are alike and the teams keep their character. | Auto |
| MX-3 | **Nothing moves at random.** Every movement is toward something: a target (the ball, the catch point, the passer, the runner, a man to block) or along a path (a route, a drop, a lane). Running a path is the running skill. | Auto |

## MX-B A matchup

| ID | Requirement | Check |
| --- | --- | --- |
| MX-4 | **Two sides**: the **engager** (the aggressor, who starts it) and the **engaged** (the man, or men, he targets). Anyone can be either, on either side of the ball. The engaged need not be a player: a route, a catch point or a spot can be the target of a matchup, and its reaction can be nothing. | Auto |
| MX-5 | **A read is a matchup** like any other, and every player reads: what he reads for is his target (a passer reads a route against its cover; a cover reads the passer's eyes; a backer reads the line's stances; a runner reads his blocks; a returner reads the cover coming at him), and it differs by side and position. Its outcome is an action and a reaction like any other matchup's. | Auto |
| MX-6 | **Plays and counters**: in each phase the engager has **up to four plays** (each after a different good result for him) and the engaged has counters. Each counter stands to each play in one of three ways: it **loses to it** (the engager's result), it **escapes it** (nobody wins; the engaged does not lose), or it **counters it** (the engaged's own good result, and the control of the next roll). There need not be four of each, nor the same number of each. | Auto |
| MX-7 | **The roll**: both pick at once, each by what he is good at (MX-9). The basic pattern: the counter that **matches** the play loses to it; the **opposite** counters it; the other two escape. With four and four and even numbers that is a quarter won, a half escaped, a quarter countered. | Auto · Report |
| MX-8 | **Phases**: a matchup can be several steps: winning one starts the next (a block engaged, then driven, then finished; a route released, then broken, then the catch). Each phase has its own plays, counters, outcomes and numbers of each. Countered, the control passes: the engaged leads the next phase or the next matchup. | Auto |
| MX-9 | **PAST in the roll**: every play and every counter has a primary trait (duplicates allowed). Each side picks toward the plays its numbers in that skill are good at, technique sharpening the pick. When the engager's play and the engaged's counter rest on **opposite** traits, their two numbers in those traits are set against each other and the difference shifts the chances of that pairing's outcome; when they rest on the same or unrelated traits, the pairing's outcome stands as written. | Auto · Report |
| MX-10 | **Two or more on a side** (a double team, a gang tackle, two on the passer): the same matchup, with the many's effective numbers raised by each extra man, and fewer or weaker counters open to the one (so a bad outcome for the many costs them little). | Auto · Report |
| MX-11 | **Every outcome is an action**: what happens (ground moved, a man held, a man down and for how long, the ball out, a read made or missed), when (its timing from the men's PAST in the skill: how long the motion takes, how soon the next roll), where it leaves them, and how it is animated: the picture plays the outcome, not a jump between states. | Auto · Lab |
| MX-12 | **Tuned by the levers, not by odds**: the number of plays and counters, their relations, their traits, the phases and what each outcome does are what shape the real-world numbers (completions, yards a carry, sacks). No outcome is a percentage chance standing on its own. | Report |

## Open questions

1. MX-9: when the play's and the counter's traits are the **same**, should the two numbers also be set against each
   other, or leave the written outcome alone?
2. MX-7 swaps today's rule: now a read-right engaged *holds* (the engager loses). Under MX-7 a matching counter
   *loses*. Confirm this is meant for every matchup, including reads.
3. MX-2: should the ten skills replace the current ten matchup types outright, or sit beside them while the engine
   moves over?
