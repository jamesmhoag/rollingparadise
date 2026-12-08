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
| MX-21 | **Every Grid Iron matchup is a table in the tuner** (Build → Tuner → Grid Iron matchups, `js/content/gridmatch.js`): the engager's four plays and the engaged's four counters, one on each trait, each named and saying what it does; how many phases the engager must win in a row for the end result; and a 4×4 grid of how each counter stands to each play (L the counter loses, E it escapes, C it counters). The default is the basic pattern (MX-7): with even men a quarter lost, a half escaped, a quarter countered. Balance is made by editing a table, and every exception says so in the table (today: the run block's drive and scoop, the tackle's hit and dive, the throw's lead and back-shoulder ball, and the catch point's hit and high point). | Auto |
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
| place | kicker (kicking) against the field's shortstop and centre fielder (reading) | into the gap | as it comes | at someone |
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

**The wall** is physical. The fence is 7.5 ft tall. A fly's path is a thrown one from its hang time, so where it crosses the fence and how high are known.
- Below the top, it hits the wall and caroms back 14 ft. It's played off the wall (about 0.3 a match), or caught against the wall by a fielder who got there.
- Above the top, but within the fielder's reach (7.4 ft standing, plus a leap of 1.2 + 1.6 × catching power), is the leap: the wall matchup.
- Higher than that is gone. The outfielder who got there watches it go over their head (about 1.1 a match), or is still on the way.

About one ball in ten past the fence comes over low enough to leap for: a leap about once every ten matches, a robbery rarer.

**The balance** (400 matches, before and after). The sides' strength now enters the kicker's read (`readEdge`) and every fielding matchup (`fieldEdge`), so a stronger side is better in the field as well as at the plate. The Book's calibration, its lines and the players' history were read again off the new games (`tools/calibrate-book.mjs`, `js/sport/lines.js`, `tools/player-base.mjs`).

| | Before (odds) | After (the engine) |
| --- | --- | --- |
| Runs a match | 9.09 | 8.70 |
| Hits | 28.8 | 29.2 |
| Square kicks | 33.2 | 32.7 |
| Dingers | 1.81 | 1.27 (some now off the wall) |
| Robbed | 0.09 | 0.02 |
| Strikeouts | 11.2 | 15.1 |
| Errors | 2.01 | 1.54 |
| Fly-outs | 17.7 | 22.5 |
| Doubled off | 0.69 | 1.28 |
| Win chance across the strengths | 0.06 … 0.94 | 0.12 … 0.89 |

The read table now fools a kicker half the time, part-reads three in eight and reads one in eight in full (only off the heat and the quick roll). With a quarter read in full, square kicks were 50 a match and runs 13.

### Kickball: still open
1. The base coach's decision is a matchup between the runner's reading and the fielder's arm; the coaches themselves carry no PAST.
2. Where the ball goes off the foot (its line, height and distance) is still drawn from the kick's ranges. Only a square kick's placement is a matchup.
3. Strikeouts are up four a match (15.1 against 11.2), and fly-outs five and ground balls fielded down: outfielders cover more ground than the old flat speed gave them. The runs and hits are where they were.
4. Doubled-off is up (1.28 against 0.69), mostly runners who strayed on a catch that looked hard, a rule the engine kept as it was.
