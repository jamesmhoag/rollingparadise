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
| MX-7 | **The roll**: both pick at once, **each one of his own options at random, every option as likely** (no lean toward a man's best trait, no style, no situation: the owner, 25 December). A man with an option not open to him in the moment (on the grass, no hit) picks evenly from the rest. The basic pattern: the counter that **matches** the play loses to it; the **opposite** counters it; the other two escape. With four and four and even numbers that is a quarter won, a half escaped, a quarter countered. | Auto · Report |
| MX-8 | **Phases**: a matchup can be several steps: winning one starts the next (a block engaged, then driven, then finished; a route released, then broken, then the catch). Each phase has its own plays, counters, outcomes and numbers of each. Countered, the control passes: the engaged leads the next phase or the next matchup. | Auto |
| MX-9 | **PAST in the roll**: every play and every counter has a primary trait (duplicates allowed). The pick itself is even (MX-7); the numbers act only here. When the engager's play and the engaged's counter rest on **opposite** traits, their two numbers in those traits are set against each other and the difference shifts the chances of that pairing's outcome; when they rest on the same or unrelated traits, the pairing's outcome stands as written. | Auto · Report |
| MX-10 | **Two or more on a side** (a double team, a gang tackle, two on the passer): the same matchup, with the many's effective numbers raised by each extra man, and fewer or weaker counters open to the one (so a bad outcome for the many costs them little). | Auto · Report |
| MX-11 | **Every outcome is an action**: what happens (ground moved, a man held, a man down and for how long, the ball out, a read made or missed), when (its timing from the men's PAST in the skill: how long the motion takes, how soon the next roll), where it leaves them, and how it is animated: the picture plays the outcome, not a jump between states. | Auto · Lab |
| MX-12 | **Tuned by the levers, not by odds**: the number of plays and counters, their relations, their traits, the phases and what each outcome does are what shape the real-world numbers (completions, yards a carry, sacks). No outcome is a percentage chance standing on its own. | Report |

## MX-C The rules the build settled

These came up building Grid Iron on the engine, and are part of it for every sport.

| ID | Rule | Check |
| --- | --- | --- |
| MX-13 | **The same or unrelated traits: the written outcome stands.** Only a play and a counter on opposite traits set the two numbers against each other (MX-9). With the basic pattern the opposite pairing is the counter, so the shift is the engager, stronger in his trait, getting out of being counter-punched (to an escape), and a weaker engager stays countered. | Auto |
| MX-14 | **An escape is nobody winning, everywhere.** It is never the engaged's win in disguise: a read escaped is a man **not fooled, but slower to it** (a beat later, or nothing seen before the snap is called); a hand on the passer escaped is **still on him**; a ball escaped is a **catchable ball, played as it comes**. Only the counter is the engaged's own result. | Report |
| MX-15 | **A read**: lost, he is fooled (he sees it the other way, or bites); escaped, MX-14; countered, he is through it and a step ahead (he jumps the route, the throw, the snap count). | Report |
| MX-16 | **The engager going somewhere through the engaged keeps his feet on an escape**: a runner wrapped and still driving, a rusher on his blocker with the passer behind him. A little of his ground, not nothing, so a stalemate still closes on the target as it does on a field. | Report |
| MX-17 | *(Withdrawn, 7 December: no matchup has plays its engaged cannot counter. Every counter stands to every play as lose, escape or counter, by its table: MX-21.)* | — |
| MX-18 | **A throw's engaged is the cover who can get to where it is going** in its air time; nobody there, the throw is the passer's (MX-4). Won, his man is thrown open; escaped, a catchable ball; countered, the cover read it and it comes off his man toward the cover. Off the mark is otherwise only the rush's doing. | Auto · Report |
| MX-19 | **A crowd is one matchup** (MX-10): several men up for one ball, on one runner, on one passer, roll together with their side's number raised, never one roll each (which would make a crowd near certain). | Report |
| MX-20 | **A beaten man has no block in him** until he has turned (his recovery from his PAST): the man who beat him runs by, not into a fresh matchup with him. | Report |


## MX-D Every matchup a table (7 December)

| ID | Requirement | Check |
| --- | --- | --- |
| MX-21 | **Every Grid Iron matchup is a table in the tuner** (Build → Tuner → Grid Iron matchups, `js/content/gridmatch.js`): the engager's four plays and the engaged's four counters, one on each trait, each named and saying what it does; how many phases the engager must win in a row for the end result; and a 4×4 grid of how each counter stands to each play (L the counter loses, E it escapes, C it counters). The default is the basic pattern (MX-7): with even men a quarter lost, a half escaped, a quarter countered. Balance is made by editing a table, and every exception says so in the table (today: the run block's drive and scoop, the tackle's hit and dive, the throw's lead and back-shoulder ball, the catch point's hit and high point, a routine catch (since 22 December, the `hands` table: the receiver's hands against the ball as it comes, a drop when the ball beats him), and since 22 December the pass rush: its opposite traits meet head on as an escape the stronger man turns his way, its counters on the unrelated traits, the punch on the bull, the kick slide on the spin, the mirror on the speed rush, the anchor on the hands; docs/GRIDIRON-LEVERAGE-PROPOSAL.md, the pass-rush pilot). Who engages is data too (MX-4): since 22 December, in press and in man coverage the cover engages his receiver (the `mirror` table, basic pattern: jam, mirror, trail, read against release, break, stem, craft); in zone the receiver engages (the `route` table). | Auto |
| MX-22 | **No odds.** Nothing in a Grid Iron play happens by a percentage: a man goes to where his job takes him by his PAST, and when he meets someone it is a matchup from its table. What used to be odds are now matchups (the slip round a man, the strength at contact, the hand up at the line, a beaten man's grab and whether he hides it, the ball in the hit, a hurt man, the kick, the field goal, the block of a kick, the punt's hang against the returner's hands, the snap count against the line, a loose ball) or a man's own call by what he sees and who he is (the green dog when he reads the back staying in, the passer pumping when his man is covered, running when there is room, throwing it away with a man on him, a side going for it or for two by its boldness, the timeouts, the ice, the spike, the deferral). Officials throw a flag only for what they see. | Auto |

### What does not fit yet

1. **The calls** (the offence's play, the defence's, the run's side, the draw, the audible's new play) are still the
   coordinators' choices weighed by the situation, not matchups: a call is a choice, not a meeting of two men. They could
   become a matchup between the two coordinators (the call against the read table) once coaches carry PAST.
2. **The coin toss** is a coin.
3. **The physics of a loose ball** (how a bounce goes off its points) and the small spread in where men line up on a
   return are the world's, not a resolution.
4. **The opposite-trait shift** (MX-9) is itself a roll on the gap between the two men's numbers: the softening the
   design asks for, kept.
5. **Delay of game** is no longer called: nothing in the game at the line runs the play clock out yet.

## Answered (were open)

1. MX-9 with the **same** traits: the written outcome stands (MX-13).
2. A matching counter **loses** for every matchup, reads included; a read-right engaged now **escapes** or **counters**
   rather than holding as a win (MX-14, MX-15).
3. The ten skills **replace** the ten matchup types outright (`p.sk`, `SKILLS` in js/content/gridteams.js; the old
   type names survive only as aliases for the pre-snap reads).

## Still open

1. MX-10's one-against-many: the lone man cannot counter-punch (taken as: a counter becomes an escape). Should he also
   lose access to some counters entirely (fewer options), or is "no counter-punch" enough?
2. MX-16: is "keeps his feet" right for any other kind (a run block's drive, a route's stem), or only where the target
   lies through the engaged?
3. The passing game is too rich (completions ~71%, 11 yards an attempt, a fifth of completions 20+): the lever to pull
   is yours to pick, see the report.

## Kickball on the engine (8 December)

Kickball was a sim of odds: a logistic chance for a catch, `rob` for a robbed dinger, `bobble`, `wild`, `misthrow`, a coin for a bang-bang force, `jar` at the plate, `doubleOff`, a coach's noise, a steal's noise, three independent read chances for the kicker. Its fielders didn't move in it, so the picture invented their runs. It now plays on the engine as Grid Iron does.

**The players** (`js/content/kbskills.js`). PAST in each of nine skills: **rolling**, **kicking**, **reading**, **chasing**, **catching**, **throwing**, **running**, **sliding** and **tagging**.
- Each skill is made from the body (strength from the kick's power; agility, technique, hands and an eye by position and the player's own spread) and the trade.
- It is worked up by how much the position trains it, plus the player's own spread in each.
- Averages run 0.50–0.63 a skill.

**The tables** (`js/content/kbmatch.js`, the tuner's "Kickball matchups"). Each is four plays against four counters, one on each trait, with its grid. Where an engaged side is the ball, the ball is a thing with numbers of its own (how hard it is).

| Table | Engager against engaged | Lose (the engager's result) | Escape (the timing stands) | Counter |
| --- | --- | --- | --- | --- |
| read | roller (rolling) against kicker (reading) | fooled: line, pace and delivery all guessed | part read: the eye and one of the three | read: all seen (one in eight) |
| control | roller against their own tiredness | on the line | on the line | drifted a line |
| place | kicker (kicking) against the field's shortstop and centre fielder (reading) | into the gap | as it comes (the best of the near lines) | at someone |
| launch | kicker (kicking) against the ball as rolled (a thing: its pace, the contact, a misread delivery; a spent arm's easier) | the kick meant, shaped by the winning play: driven further (power), lifted (agility), on a line (speed), as meant (technique) | most of it (× 0.93), the ball's counter taking a little | the ball's: dead off the foot, under it (popped up), over it (topped), sliced |
| block | the catcher against a hard roll off the plate (fast, or a bounce in the dirt) with runners on | blocked | blocked | by him: a wild roll |
| jump | fielder (reading) against the kicker (kicking) | a great first step (× 0.6) | a normal one | a beat slow (× 1.6) |
| catch | fielder against the ball | held | held | dropped |
| dive | fielder laid out against the ball | held | held | not held |
| wall | fielder up at the wall against the ball | taken back (robbed) | over the glove | over |
| field | fielder against the hop | clean | a juggle (+0.1 s) | bobbled (+1.1 s, an error) |
| throw | thrower against how hard a throw it is | on the bag | off line (+0.18 s) | away (an error) |
| force | the cover against the runner, by a whisker | out | the timing stands | safe |
| tag | the tag against the slide | out | the timing stands | safe: under it or round it |
| charge | the catcher against the runner at the plate | held on | held on | jarred loose |
| steal | the runner against the catcher's throw | a great jump (+0.15 s) | as it stands | thrown out (−0.15 s) |
| send | runner and coach (reading) against the fielder with the ball (throwing) | read right | read late (held back 0.15 s) | fooled (sent 0.3 s too bold) |

Tables that are not the basic pattern say so in the file. `read` fools a kicker who reads the wrong thing as well as the same one. `catch`, `field`, `throw` and `charge` can only go the engaged's way off one play: a ball he is under is only dropped off soft hands that give too much.

**Fielders move.** Each fielder gets a first step from the jump matchup. Then they move under their chasing PAST:
- top speed: 13 + 6 × speed ft/s;
- time to reach it: 0.95 − 0.6 × power s;
- the turn when the ball is over their head: 0.4 − 0.3 × agility s;
- a line longer than straight by 0.12 × (1 − technique).

Whoever really gets there first plays the ball. For an air ball, how far they still are from it when it comes down decides the rest: there (`catch`), a dive's length away (2 + 6 × catching agility ft, `dive`), or not there. Every fielder's runs and acts are recorded on the play (`play.track`: runs from a place to a place with their mover, and acts: jump, dive, leap, catch, field, throw, take, tag, watch). The picture plays that back.

**The kick** (`intentOf`, `kicked` in `js/sport/kickball.js`). Nothing in it is drawn at random.
- **What the kicker means to do** is a decision from the situation and who they are, the best of four by weight (`want…` in the tuner): a deep fly for kicking power, more ahead in the count, with a runner on third and fewer than two out, behind late; a liner to start and for technique, more with two strikes and runners in scoring position; a grounder for running speed, or to move a runner from second with nobody out, less with a double play on; a bunt for speed over power (less when first and third play in for it), or the sacrifice late in a close game, never with two strikes. On a level count the big kickers go deep and the quick ones put it on the ground.
- **Guessing the roll** is the read against the roller (above). What the kicker can't see they sit on, by what they mean to do: going deep, the fast one inside; a liner, the moderate one down the middle (away when behind); a grounder, the slow one outside (the moderate one with two strikes). Fooled, they take when ahead in the count. The steps off between their guess and the roll say how they met it: square, a step off, hooked, weak, or a miss.
- **The kick itself** is the launch matchup: the foot against the ball. Its speed off the foot is `kickV` × the roll's pace (slow 0.8, moderate 0.91, fast 1) × (0.72 + 0.32 × kicking power) × the contact (square 1, a step off 0.86, hooked 0.8, weak 0.55) × the launch. Its angle is the one meant (a deep fly 30°, a liner 12°, a grounder −6°), moved by the launch, a misread delivery (a bounce gets under the foot +9°, a roll stays down −10°, a spin curls off it) and weak contact. How high and how far is that flight, slowed by the air the longer it hangs (`drag`). Under 5° it goes into the ground, over 19° it's a fly, from 40° a pop-up.
- **Where it goes** is the aim (inside or outside the ball, 16° to the pull side or the other way), a step off (30° more round) or hooked (56°). A square kick is placed among five lines 6° apart round the one aimed down by the place matchup.
- **Dingers** come from kicks meant deep with the launch won or escaped. A big kicker gets one out off a fast roll met square; anyone can with power behind it (a driven launch). Of 552 dingers in 300 matches, 545 were meant deep, 7 were liners that got lifted.
- **A ball through the infield in the air** can be taken on its way up and out by an infielder in its path who is there in time, with a leap if it's over the head (the catch matchup, harder the higher: `leapHard`). Held, or knocked down there off the glove. About 1.1 a match, 0.4 of them leaps.
- **Steals and wild rolls are decisions and matchups too.** The lead runner goes in a running count when their speed, less half the catcher's arm, and the situation (two out, a close game, not for third) come to more than `stealGo`. A wild roll is the block matchup on a hard roll off the plate.

**The roller's approach** (`approachOf`, `pitchOf`). A roller reads the situation as Grid Iron's play caller reads the down and distance, picks an approach to this kicker, and picks the pitch from it, weighted by what they're good at (their rolling: power for pace, technique for the corners, agility for the spinning ones):
- **attack** the zone: behind in the count, three balls, the bases full, a weak kicker;
- **edges**: the corners, the spinning ones and the change, against a kicker who can hurt them;
- **chase**: ahead in the count (0-2 above all), off the plate and the high bouncy, the ones that look hittable and aren't;
- **ground**: the topspin low and quick, for a grounder with a double play on or a runner on third;
- **around**: a big kicker with first open and a runner in scoring position, late and close or with two out: four off the plate on purpose;
- **hold**: a quick runner about to go: the quick one, so the catcher has it at once.

**Seven deliveries.** The rules (WAKA's) put no limit on a pitching style, only that it rolls or bounces in under a foot high: a bouncy in over a foot is a ball wherever it crosses, so a fast bouncy is always out of the zone.
- **roll:** the plain one.
- **spin:** a curve off the side of the hand.
- **bounce:** the bouncy.
- **back:** backspin, braking on the dirt; it arrives a pace slower than it was let go.
- **top:** topspin, skidding on; it arrives a pace quicker.
- **knuckle:** no spin; it wobbles late, hard to read and twice as hard to control.
- **change:** the fast one's motion, let go soft; a pace slower than it looks.

A kicker who reads the pace off the arm but not the spin times it to the pace it was let go at, not the one it arrives at, and is a step early or late. A misread backspin gets under the foot, a topspin is topped, a knuckler comes off the side of the foot the way it was wobbling.

**The kick, wider.** The kick's flight is still the launch matchup's, with continuous pieces in it, so no two kicks off the same roll go the same way:
- **the side of the field meant** (`sideOf`): the power kicker going deep pulls it; on the ground with a runner on second and nobody out, the other way, behind the runner; sitting outside, the other way.
- **margins, not steps:** how far into a step off the kicker was (the read's margin) takes it round; the launch's margin moves its speed and angle. Met square, it stays inside the lines.
- **the roller's own pace** in each speed (their rolling power).
- **a kick a step early or late:** a little lower or higher.
- **spin off the foot:** under the ball, backspin, carrying a little further and checking where it lands; over the top, topspin, dipping and running on.
- **the chopper:** a fifth kick to mean, for the quick with little power.

Slow rollers and bunts are charged and taken barehanded (the charge, below), so a dribbler is no longer a sure hit.

**The wall** is physical. The fence is 7.5 ft tall. A fly's path is a thrown one from its hang time, so where it crosses the fence and how high are known.
- Below the top, it hits the wall and comes back off it as far as its pace takes it: 0.35 of its speed along the ground into the wall, for the 0.9 s it takes (14–23 ft, a hard liner furthest). It's played off the wall (about 0.4 a match), or caught against the wall by a fielder who got there.
- Above the top, but within the fielder's reach (7.4 ft standing, plus a leap of 1.2 + 1.6 × catching power), is the leap: the wall matchup.
- Higher than that is gone. The outfielder who got there watches it go over their head (about 1.1 a match), or is still on the way.

About one ball in ten past the fence comes over low enough to leap for: a leap about once every ten matches, a robbery rarer.

**The balance** (400 matches). The sides' strength enters the kicker's read (`readEdge`), the launch (`kickEdge`) and every fielding matchup (`fieldEdge`), so a stronger side is better in the field as well as at the plate. The Book's calibration, its lines and the players' history were read again off the new games (`tools/calibrate-book.mjs`, `js/sport/lines.js`, `tools/player-base.mjs`).

| | Before (odds) | The engine | The kick from the matchups | The roller's approach, the wider kick | The read an edge, fielding by where it is |
| --- | --- | --- | --- | --- | --- |
| Runs a match | 9.09 | 8.70 | 9.28 | 9.77 | 7.55 |
| Hits | 28.8 | 29.2 | 30.8 | 31.2 | 19.2 |
| Square kicks | 33.2 | 32.7 | 29.3 | 30.1 | 19.9 |
| Dingers | 1.81 | 1.27 | 1.79 | 1.32 | 2.55 |
| Doubles | | 3.78 | 2.23 | 3.41 | 2.99 |
| Robbed | 0.09 | 0.02 | 0.01 | 0.01 | 0.01 |
| Strikeouts | 11.2 | 15.1 | 10.8 | 7.4 | 10.7 |
| Walks | | 0.48 | 0.52 | 0.20 | 6.39 |
| Errors | 2.01 | 1.54 | 1.72 | 1.89 | 1.76 |
| Fly-outs | 17.7 | 22.5 | 22.6 | 18.4 | 16.9 |
| Doubled off | 0.69 | 1.28 | 2.04 | 1.77 | 1.43 |
| Steals | | 1.30 | 1.71 | 0.98 | 1.50 |
| Win chance across the strengths | 0.06 … 0.94 | 0.12 … 0.89 | 0.20 … 0.83 | 0.12 … 0.90 | 0.05 … 0.95 |

With the read an edge the league bats about .26 with an on-base of .32 (it had been about .35), close to the majors' .24–.25, and walks are drawn by the count and the situation.

**9 December: the stat checks find what is broken, they are not targets.** A check that asks for an average (the top of the order reaching base more than the boopers) moved the sim toward it; the changes made for it are out, and the checks are now bounds that catch a sim pegged at either end (no spot in the order under .15 or over .55 on base; nobody kicking a dinger one time in five; no kind of ball in play a sure hit or a sure out; over a season no side winning or losing almost every game). The averages are the report's. Two physical fixes instead of tuning:
- **The ball rolls as a rubber ball does** (`BALL.kickball.rolls` 0.3): the surfaces' rolling slowdown was a match football's on a pitch (14–20 ft/s²); a 10" playground ball slows about 4–6 ft/s² on short grass, as the FIFA roll test has a match ball. Grounders now die at 180 ft, not 70.
- **Fielding is the resolver's:** fewer hits come from fielders getting to balls (their first step, speed, turn and reach from their chasing PAST), not from more pitches off the plate.

Since then the league bats about .22, on base .29, 6.5 runs a match. Played at even (KS-3, docs/KICKBALL.md) the best team over a hundred games goes about 61-39, the worst 34-66.

**Found by the season check, not yet changed:** a season's dinger leader kicks about 80 in a hundred games (the majors' best is about 50 in 162). The power is concentrated in the boopers: the fourth spot hits about a dinger a match. The likely cause is physical: the kick's top speed off the foot (`kickV`, 114 ft/s, about 78 mph) is a professional football striker's, where a 10" rubber ball kicked in sneakers goes perhaps 50–60 mph. Cutting it to 92 ft/s (tried) takes runs to 3 a match and dingers to 0.35, a different game with the fielders where they stand, so it is the owner's call.

The read table now fools a kicker half the time, part-reads three in eight and reads one in eight in full (only off the heat and the quick roll). With a quarter read in full, square kicks were 50 a match and runs 13.

**The read is an edge, not a verdict** (8 December, later). The owner's note: reading was overdone; a read pitch can still look like a strike, and reading it only gives the kicker details that improve their chance and the kick. The read table's result now moves the kicker's guess toward the roll, never to it:
- **read in full** (COUNTER): the guess steps one toward the roll's line and pace, the delivery is picked up, and the launch gets a small edge (`readBonus`, 0.15);
- **part read** (ESCAPE): the one thing read (by the winning play: the line, the pace, or the delivery) steps one toward it;
- **fooled** (LOSE): the guess is the kicker's own, sat on by what they mean to do.

Whether it looks like a strike is separate: read or not, a roll on the black is the kicker's eye (`blackEye`), a late-moving one fools a lesser eye (`chaseEye`), and the count decides the take. 3-0 is taken; the first roll is taken by a patient eye (`patience`); with two strikes anything close is protected. (A table-setter working the count until a strike was tried and taken out, 9 December: it was there to move a test's number.)

**More situational balls.** The roller's lines by approach spread wider: attacking, the edges of the zone come in more often; working the edges, two in three off it. Walks went from 0.2 to about 6 a match and the zone rate to 53%, as the count and the situation (the pitch-around, the chase ahead in the count, nibbling at the big kickers) would have it.

**The quick kickers' own kick** (`wantChop`, `wantQuick`) was raised to chase a test's number and is back where it was (9 December).

**Fielding by where the ball is against the fielder** (`FIELD_STYLE`, FS-1, FS-2). How a ball is fielded decides how hard the take is (the field or catch matchup's hardness), what going wrong can mean, how long until a throw can go (the gather and the release), and how true that throw can be (added to the throw matchup's hardness):

| Way | When | Take | The throw |
| --- | --- | --- | --- |
| set | there early (`setEarly`, 0.45 s) in front of it, in the ready | the surest; a bad one is only a juggle short of a wicked hop | released in 0.4 s, on line |
| step | a step or two to it | a little harder | 0.42 s |
| charge | a slow one coming in (under `chargeV`, 26 ft/s): in on it and taken barehanded on the run | quick to gather | 0.36 s, off balance (`hard` +0.15) |
| range | further to a side, on the run | harder; missed, it's past them to the next | 0.5 s, off balance |
| dive | laid out for one they can't reach on their feet, if it stops it a good deal sooner (`diveWorth`) | the hardest; up off the ground first | 0.95 s to gather, 0.45 to release |
| in the air: set, run, back, dive | under it early; on the run; going back (a drift or the drop step); laid out | set the surest | a diving catch can't stop a runner tagging up: up off the grass first |

A fielder who can reach a ground ball a little later (`setWait`) and be set in front of it there takes it there rather than lunging at the first point they could touch. The glove reaches a step either side of where they stand (`reachGround`).

**The rules round the ball** (FR-1 … FR-3):
- **The lead runner held.** On a ball in the infield, a runner on second or third who is not forced is looked back until the ball is away (`lookBack`). An infielder holding it at a bag with nobody going holds it; it is not thrown away to a cut-off. Of runners on third on a ground ball thrown to first with fewer than two out, almost none now score on it (1 of 47; it had been nearly all).
- **Backups.** Every throw to a base is backed up by the one whose job it is (the right fielder or the catcher at first, the centre or left fielder at second, the left fielder or the shortstop at third, the roller or the first baseman at the plate), set `backupDist` behind the bag on the throw's line.
- **A throw away is an error that has to be run down.** It runs on past the cover (`overrun`, further off a stronger arm), the nearest fielder (the backup first) goes and gets it, and the runners go on it.
- **Wild rolls** come from the trick deliveries' drift, a tired arm (`blockTired`) and the block matchup.
- **Down in a slide, up before going on.** A runner who slid into a base can't leave it again until they have got up (the slide's hold and the get-up's time).

### Kickball: still open
1. The base coach's decision is a matchup between the runner's reading and the fielder's arm; the coaches themselves carry no PAST.
2. The roller's approach and pitch are weighted picks from the situation, as Grid Iron's calls are: a choice, not a meeting of two players. Once rollers and kickers carry a book on each other, it could become the call against the read.
3. The leadoff kickers, with the tuning that chased KP-5 taken out, reach base least (.21–.26): they mean to put it on the ground, and almost every ground ball is fielded (a kickball off the foot is slow against fielders this quick). The kick they choose is still a weight on the situation, not their best chance; choosing from what works for them is open.
4. Doubled-off is 1.4 a match: runners who strayed on a catch that looked hard, a rule kept as it was.
5. The dinger leader's pace (above).
