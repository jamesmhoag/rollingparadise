# Beast Racing

The Sports Book's horse racing: **Beast Racing** (the brief's *Beast Race*; the Book's table already called the sport
Beast Racing, and the game takes over its set). (Stage 17 grew this to a card of four heats of 8 to 20 from twenty kinds; the rest of
Stages 14 to 16 hold for each heat.) Twelve beasts, one of each of twelve kinds (bear, elk, horse,
crocodile, newt, vulture, wolf, elephant, beetle, wasp, scorpion, raven), each ridden by a jockey: one of the
building's small animal-headed people in racing silks. One race, the **Paradise Derby**: a mile and a quarter on dirt,
left-handed, from a starting gate, run and settled by Derby rules (win, place and show; a photo at the wire; a
stewards' inquiry before the result is official). On the same TV as the other sports (docs/SPORTS-TV.md; Stage 1 holds
for it). Same 160×120 picture, same six tones, same CRT, same low-res pixel style.

The race is simulated in full and its result is the result: tickets are bought, the race is run from its seed, and
you win or you do not. Nothing is drawn beforehand and no runner is steered. The House prices a card by running it.

**What makes a result.** A race is a chain of contests between runners on the track, each one leading into the next:
the break at the gate; who gets which path out of the chute; every move a runner makes on the one ahead (the rail,
outside or wait against the defender's read), which puts it alongside or checks it; cover taken or lost; a duel for the
lead that drains both; where each jockey asks and how long the tank lasts; a bump in a tight spot. Where the runners
are (the path, the ground on the turns, who is boxed in) and what each kind is (its tank, its kick, its traits, the
going and the wind) set the terms of those contests. Nothing else decides it: there is no roll for who wins, and no
roll for how a beast feels on the day. A jockey's nerve and a beast's style change how the race unfolds, for variety;
they are tuned not to be the better way to ride.

The racing is FastCar's (docs/FASTCAR.md): paths for lanes, a runner in reach ahead, inside / outside / sit against
the defender's read, the short way round on the rail. What changes is what a beast is: it has a **tank** in place of
fuel and tyres and no pit to refill it, so pace makes the race; it is ridden, so someone decides when to move; and each
kind of beast runs its own way. It is shown as a horse race is: one long panning shot from the grandstand, cut away
from for the gate, the turns, the stretch head on and the wire.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/beastrace.mjs`);
**Report** means the balance report prints it (`npm run report:beastrace`), to tune against rather than pass or fail;
**Lab** means open `tv.html` (Beast Racing: paddock / Beast Racing: race; the list beside the set jumps to every
segment, camera and call) and look; **Game** means play it in the Sports Book. Stills without a browser:
`node tools/tv-shots.mjs beast race out.png` (also `paddock`, `model`).

Where it lives: the track in `js/sport/course.js`, the rules in `js/sport/beastrace.js`, the broadcast and the director
in `js/sport/beastrace-broadcast.js`, the pictures in `js/ui/channels/beastrace.js` (through `js/ui/pix3d.js`), the
steeds and their jockeys in `js/ui/steed.js`, the beasts and each kind's own way in `js/content/beasts.js`, the jockeys
and silks in `js/content/jockeys.js`, the numbers in `js/content/tuning.js` (`beast`), the Book's side in `js/run.js`.

**Built** is the first pass of everything below. What is in the requirements but not on screen yet is listed under
*Not built yet*, and each requirement it touches says so.

| ID | Requirement | Check |
| --- | --- | --- |
| BE-0 | Beast Racing has its own set on the Book's wall (*Beast Racing: the Paradise Derby*), on the floors the tuner puts it on (SB-1); its test card is replaced by the game. | Auto · Game |

## Stage 14 — The track, the beasts and the jockeys

### The track: Paradise Downs

Distances are in **lengths** (one beast, nose to tail). A **furlong** is 80 lengths, as in life; the race is **10
furlongs, 800 lengths**, measured down the middle path. The track is a dirt oval of 8 furlongs (640 lengths) with a
chute at the head of the stretch: the field starts in the chute, runs the stretch past the stands, and then a full lap
to the wire. Left-handed (anticlockwise): the **rail** is on the runners' left. The track is **7 paths** wide, numbered
from the rail (path 1 on the rail, path 7 by the outside fence). On a turn every path has its own length: 1.5 lengths
more for each path out (about as in life).

| From → to | Section | Kind | Path lengths, rail → outside | Poles and calls |
| --- | --- | --- | --- | --- |
| 0 → 20 | The chute (the gate at 0) | straight | 20 | The break |
| 20 → 160 | The stretch, first time | straight | 140 | The wire at 160: the first quarter |
| 160 → 180 | Past the wire | straight | 20 | |
| 180 → 340 | The clubhouse turn | left, 180° | 155.5 157 158.5 160 161.5 163 164.5 | The half at 320 |
| 340 → 500 | The backstretch | straight | 160 | Three-quarters at 480 |
| 500 → 660 | The far turn | left, 180° | 155.5 157 158.5 160 161.5 163 164.5 | The quarter pole (2 furlongs to run) at 640: the mile |
| 660 → 800 | The stretch | straight | 140 | The eighth pole at 720; the wire at 800 |

| ID | Requirement | Check |
| --- | --- | --- |
| BT-1 | The sections add up to 800 lengths down the middle path; from the wire round to the wire is 640. A furlong's lengths and the race's furlongs are tuned, and the track scales with them. | Auto |
| BT-2 | **Ground**: round a turn each path out is longer by the tuned ground, so a runner four wide round both turns runs 9 lengths further than one on the rail. Progress is a runner's place in the race whatever its path, as FastCar's (Stage 4). | Auto |
| BT-3 | One track, one distance, one way round: every race is the Paradise Derby at Paradise Downs. The poles (each furlong; the quarter pole, the eighth pole) and the points of call are places on it. | Auto |
| BT-4 | A place on the track holds one runner: a length of a path. A runner's place is kept finer than a length, so the order at the wire is never a tie (BR-24). | Auto |

### The day

| ID | Requirement | Check |
| --- | --- | --- |
| BT-5 | **The going**, drawn from the event's seed when the Book opens and shown before the bet: **fast, good, muddy** or **sloppy** (fast most days). Off going slows everyone on the ground a little; the beasts that love the wet lose less than that or gain, and the fliers do not feel it at all. | Auto · Report |
| BT-6 | **The wind**, drawn with it and shown: still, or blowing down one of the straights (against the runners there, behind them on the other). It touches the fliers only: against them it costs tank, behind them it saves it. | Auto · Report |
| BT-7 | **Kickback**: a runner covered up behind another on a muddy or sloppy track takes the dirt in its face and gets nothing from the cover (BR-8), unless it loves the wet, is armoured, flies, or the one ahead flies. | Auto |

### The beasts

Every steed is racing size: big enough to carry a jockey, and near enough to one another to share a path (the beetle,
wasp, scorpion and newt are giants of their kind, the elephant a small one). They still differ in **build** (heavy,
middle, light) and in how they are made and move.

| Beast | Made and moves | Build | Leans to run | Its own way |
| --- | --- | --- | --- | --- |
| **Bear** | Four legs, a rolling bound | Heavy | Speed | The sharpest break of all, a little more early pace and a shorter tank. Never the one moved in a bump |
| **Elk** | Four legs, a long stride, antlers | Middle | Stalker | A touch quicker down the straights, a touch slower round the turns |
| **Horse** | Four legs, the gallop | Middle | Stalker | The benchmark: no trait at all. Every other beast's numbers are set against it |
| **Crocodile** | Sprawled, belly low, the tail swinging | Heavy | Speed | A burst from the gate, then one pace (a weaker kick). Loves the wet. So low it gives half the cover to the one behind |
| **Newt** | Sprawled, sinuous | Light | Closer | Slow away. Loves the wet most of all. Slips through on the rail: its rail move is read less often |
| **Vulture** | Flies low over the track, long glides | Middle | Closer | The slowest away (a run to get up). Glides: with nobody in reach ahead it spends less, and it gets half what others do from cover |
| **Wolf** | Four legs, a lope | Middle | Stalker | A pack runner: the most from cover, and a stronger kick with a tiring runner in reach ahead. Alone on the lead it idles (spends more) |
| **Elephant** | Four legs, an amble (never all four off the ground) | Heavy | Midpack | Slow to its pace and slow to lose it: a check costs it less. Bears out a path on the turns when the path outside is free, so the rail opens behind it. Never the one moved in a bump |
| **Beetle** | Six legs, armoured | Heavy | Midpack | One pace: the biggest tank and the weakest kick. Kickback and bumps are nothing to it |
| **Wasp** | Flies, a darting hover | Light | Speed | The most early speed, and a shorter tank. Nobody likes to race beside it: a runner head and head with the wasp reads a little worse. Feels the wind most |
| **Scorpion** | Eight legs, the tail carried up | Middle | Stalker | Scuttles sideways: a change of path costs it no tank |
| **Raven** | Flies, quick wingbeats | Light | Closer | Clever: it reads a little better, attacking and defending |

The three fliers (vulture, wasp, raven) race at rail height, in a path like anyone else: by the rules of the meet
nothing goes over another runner. They do not feel the going and do feel the wind (BT-5, BT-6).

| ID | Requirement | Check |
| --- | --- | --- |
| BA-1 | Twelve kinds of beast; a stable of 24 (`js/content/beasts.js`), two to a kind, each with a name, a kind, a **running style** (speed, stalker, midpack or closer: its kind's lean, or its own), a career record (starts, wins, places, shows) and form. | Auto |
| BA-2 | The Derby's field is twelve: one of each kind, never two the same. The other twelve run the undercard (BA-6). | Auto |
| BA-3 | Each kind runs its own way, as in the table: each trait a number in the kinds' table (`KINDS` in `js/content/beasts.js`), set against the horse's, which has none. | Auto |
| BA-4 | The kinds are kept near level: over many cards on all goings each kind wins somewhere near a twelfth of the time. Each kind has a `base` pace the report balances it with. This is so no kind is a dead loss or a banker every day, not to make the prices right: a card is priced by running it (BS-5), so on a given day the beasts are not level and the board says so. | Report |
| BA-5 | A settled race adds a start to every runner, a win, place or show to the first three (by the official order, BR-27), and moves form; kept in this browser across runs. The record before the race is shown as it stood when the bet went on. | Auto |
| BA-6 | **The meet**: whenever a Derby settles, and on every new floor, the undercard is run too (the twelve beasts not in the Derby, and the twelve jockeys not riding it), so records drift apart; the next Derby's field is drawn afresh, one of each kind. | Auto |

### The jockeys

| ID | Requirement | Check |
| --- | --- | --- |
| BJ-1 | 24 jockeys (`js/content/jockeys.js`), two to each of the building's twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly), each with a name and a career record (rides, wins). A Derby's twelve riders are one of each animal. | Auto |
| BJ-2 | Rides are drawn for each race from the seed: any jockey on any beast. | Auto |
| BJ-3 | **Nerve** (hidden: not on screen, not in the odds; FastCar's aggression, FR-13): every jockey has their own (0 … 1). It changes how a race is ridden, not who wins it: a jockey with nerve goes for the gap on the rail more than round the outside and sets up the next move sooner; one without waits and goes round. It adds variety to the race and is tuned to favour neither (the report shows the finish by nerve). | Auto · Report |
| BJ-4 | **Post positions** are drawn from the event's seed when the Book opens: stall 1 by the rail to stall 12 outside. A runner's number is its post, on its saddle cloth, all race and on the board. Each post has its own **silks** (BB-3). | Auto |

## Stage 15 — The rules

The race is a run of **beats**, as FastCar's (FR-3): every beat each runner moves once, front of the field first.

### The gate and the break

| ID | Requirement | Check |
| --- | --- | --- |
| BR-1 | Twelve runners load into the gate's twelve stalls in post order and break together. | Auto |
| BR-2 | **The break**: each runner rolls its start: **sharp** (a length up), **clean**, **slow** (a length down) or **stumbles** (two down, and a beat getting going); by its kind (the bear and the crocodile sharp more, the newt, the vulture and the elephant slow more), never always the same. | Auto (spread) |
| BR-3 | **Out of the chute** the twelve stalls close into the seven paths over the chute: each runner makes for the path nearest its stall; one whose place is taken drops in behind. On the run to the first turn runners move across toward the rail as room opens, so the inside posts have the rail and the outside posts start wide. | Auto · Report |
| BR-4 | **Position by style**, through the first run past the stands: speed is sent on for the lead until it has it by two lengths, stalkers sit a length and a half to four behind it, midpack four to eight, closers seven to twelve (held back when closer than that). Two or more speed beasts fight for the lead, and that sets the pace (BR-7). | Auto |

### Pace and the tank

| Gear | Lengths a beat | Tank a beat | When |
| --- | --- | --- | --- |
| **Rated** | 3.8 | 0.55 | Held back off the pace, saving it |
| **Cruising** | 4.0 | 1.0 | The beast's own pace |
| **Sent on** | 4.25 | 1.55 | Going for the lead, holding a place, going with a move |
| **Asked** | 4.5 | 2.15 | The kick (BR-17), until the tank is gone |
| **Spent** | 3.2 | none | Tank empty: tiring, backing up through the field |
| **Checked** | 3 for two beats, then back to its gear | as cruising | Shut off, steadied or bumped (below) |

The gears are a few percent apart, as a horse's are, and the tank's cost is set so that a length gained costs about
the same tank in any gear: what decides a race is who had cover, who fought for the lead, who ran wide and who was shut
off, not one best way to spend it.

| ID | Requirement | Check |
| --- | --- | --- |
| BR-5 | Every runner starts with a full **tank** (225 for the horse; by kind) and there is nowhere to fill it. Each beat costs by the gear, as in the table. | Auto |
| BR-6 | Every move is one of the table's; the runner carries its pace from beat to beat and changes gear over a beat or two, never at once (FR-16). | Auto |
| BR-7 | **Pace makes the race**: runners sent on close together each spend more (a duel), so a fight for the lead drains the leaders; a lone leader left alone cruises and has more left. The report prints who wins by how many speed beasts are in the field. *As built the effect is slight: see the numbers.* | Report |
| BR-8 | **Cover**: a runner in reach behind another in its path spends less (22% less; the wolf more, the vulture half; half behind the crocodile; BT-7 for kickback). This is the tow's place in a horse race: it saves tank, it does not add speed. | Auto |
| BR-9 | **A duel**: two runners both sent on within a length and a half, or both asked head and head, spend more than either would alone. | Auto |
| BR-10 | A change of path costs a little tank (nothing for the scorpion). Running wide costs only the ground (BT-2). | Auto |
| BR-11 | A **spent** runner backs up at the spent pace to the wire; it drifts out a path now and then (the rail opens behind it), defends nothing, and is in the way like anyone else. | Auto |

### Moving and passing

Each runner is **ahead of**, **behind** or **inline with** (head and head) every other. A runner **in reach** of
another is within two and a half lengths behind it in its path. Unlike a car, a runner in reach need not attack: while
its jockey is content with the pace ahead it **sits**, covered up (BR-8). When it wants to go faster than the one
ahead, it must **make a move**. A runner in another path with nobody ahead in it simply goes by.

The mover picks **the rail** (inside, if there is room beside it that side), **outside** (go round, if there is room
that side) or **wait** (stay covered, then burst through as the one ahead comes off its line). The defender at the
same time picks **shut the rail**, **carry them wide** or **kick on** (quicken on its own line).

| Move | Defence wrong | Defence right |
| --- | --- | --- |
| The rail / outside | **Alongside**: the mover takes the path it picked and runs on at its own pace | **Shut off**: the mover is **checked** (the table above); the defender keeps its pace but spends tank for it |
| Wait | **Through**: the mover takes the open side, at no cost | **Still covered**: the mover stays where it is behind; the defender has kicked on for three beats |

| ID | Requirement | Check |
| --- | --- | --- |
| BR-12 | A runner in reach that wants more pace than the one ahead makes a move: the rail, outside or wait, against shut the rail, carry them wide or kick on, resolved as in the table. The rail or outside is only on offer with room that side. After a move a runner takes a few beats to set up the next (its jockey's nerve decides how many), covered up until then. | Auto |
| BR-13 | **Boxed in**: behind one runner with another alongside on every side that is open, there is no move to make; the runner sits until one of them moves on, tires or drifts. | Auto |
| BR-14 | A mover that has come alongside and gets clear of the one it moved on has passed it; with another in reach ahead in its new path it sets up the next move. | Auto |
| BR-15 | **Gaps**: a duel drains the two in it and a shut-off costs the mover about three lengths, so the field strings out and bunches by what happens in it; nothing pulls a runner back to the field, and nothing holds back a leader but its tank. | Auto |
| BR-16 | **Riding the race**: each jockey makes for the rail when there is room there to run (the short way round); round a turn a runner three wide or more will also drop in behind one, covered up, to save the ground. Picks lean to the place (the rail into and round a turn, outside down a straight), never always the same. | Auto (spread) |

### The move and the stretch

| ID | Requirement | Check |
| --- | --- | --- |
| BR-17 | **The ask**: once in the race the jockey asks, and the beast runs asked until its tank is gone, then spent. The jockey asks where they judge what is left will last to the wire, read imperfectly; early if the leaders are getting away; in the last strides whatever is left. Too soon, it flattens out short of the wire; too late, it finishes with tank to spare. | Auto (spread) · Report |
| BR-18 | **The kick** is the beast's: how fast asked is, by kind (the closers' kinds a little more, the beetle and the crocodile less). | Auto |
| BR-19 | **The turn for home**: off the far turn the field fans out across the stretch: spent runners drift out a path, the rail opens, and the closers choose between it and swinging wide. | Report |
| BR-20 | Most moves come from the far turn on; before it most of the field sits. The report prints passes by section. | Report |

### Trouble and the stewards

Nobody falls, nobody is unseated and nothing is hurt. Trouble is a runner **checked** (shut off), **carried wide**, or
**bumped**.

| ID | Requirement | Check |
| --- | --- | --- |
| BR-21 | No jockey can choose to ride into another: a place that is taken is never an option, and a move with no room is not on offer (FC-1). A **bump** is only possible in a **tight spot** (the paths round the move full but three, never fewer than three taken), on a move up the rail or outside, by a chance built from how many are abreast, how tired the runners are, the turn, and the mover's nerve. The lighter of the two is the one checked (never the elephant, the beetle or the bear). | Auto |
| BR-22 | Bumps stay uncommon: the report prints bumps, shut-offs, inquiries and disqualifications a race (most races have no inquiry). | Report |
| BR-23 | **The inquiry**: after the race the stewards look at any bump where the runner that caused it finished ahead of the one it bumped and inside the first four. They rule from how much it cost (the lengths a bump is counted as costing against the margin between them at the wire): **the result stands**, or the runner is **taken down** and placed behind the one it fouled. | Auto |

### The finish

| ID | Requirement | Check |
| --- | --- | --- |
| BR-24 | The first nose to the wire wins and the rest are placed as they cross it. No dead heats: the photo always splits them. | Auto |
| BR-25 | **Margins** are given in racing's terms: a nose, a head, a neck, a half, then lengths. Runners within a neck at the wire (among the first four) are a **photo finish**, and the order is held until the photo is read. | Auto |
| BR-26 | **The clock** shows race time, scaled so a usual Derby reads about 2:01, with the fractions at the quarter, the half, three-quarters and the mile. | Auto |
| BR-27 | **Official**: the order after the photo and any inquiry is the official result; tickets settle and records move by it. | Auto |

### Fairness, the seed and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| BS-1 | The same seed always draws the same day, posts, rides and race (watching and not watching agree). | Auto |
| BS-2 | Three bets on any runner, each with its own odds: **to win** (first), **to place** (first or second) and **to show** (first, second or third), all by the official order. The longer the shot, the bigger the payout. The places are tuned (SB-9). | Auto · Game |
| BS-3 | A bet that would pay even money or less is not offered: the board shows a dash (a hot favourite to show, and now and then to win). | Auto · Game |
| BS-4 | **The race is run, not drawn.** When the tickets go on, the race its seed runs is the race: nothing is drawn beforehand, no runner is helped or hindered for a ticket, and the official order is the result. The same race whatever tickets are on it. Several tickets on one race: SB-4 to SB-6. | Auto |
| BS-5 | **The price is the chance.** When the Book opens the House runs the card itself (the same field, rides, posts, forms, going and wind) a tuned number of times from seeds of its own, and prices each bet on how often each runner finished there, less its edge. So everything on the card is in the price: the kind, the style, the post, the jockey, the form, the going and the wind. The race you bet on is one more run from a seed the House has not seen. A runner that never got there in the House's runs still has a long price. Form is real: a point of form is a little pace. | Auto |
| BS-6 | **The odds board**: a row for each runner in post order (its number, the beast's name, its kind and its jockey), columns Win, Place, Show; each price a ticket (FS-7). | Auto · Game |
| BS-7 | Every number in Stages 14–15 but the kinds' own traits is in the Gameplay tuner (Build → Tuner → Beast Racing), each with its hover. | Auto (hovers) |

## Stage 16 — The broadcast

### The beasts and their riders

| ID | Requirement | Check |
| --- | --- | --- |
| BB-1 | **The steed** (`js/ui/steed.js`), on four body plans: **four legs** (bear, elk, horse, wolf, elephant), **sprawled** (crocodile, newt: legs out to the side, the body and tail swinging against them), **many legs** (beetle six, scorpion eight, in waves) and **fliers** (vulture, raven, wasp: wings, legs tucked, a shadow on the track under them). Each is built in three dimensions of balls, sticks and flat wings in its kind's own form and drawn through the camera from any side, each form shaded from above and the left, a black outline round the whole when it is near. Each kind reads by its silhouette: the bear's hump, the elk's rack, the crocodile's long jaw and tail, the newt's curve, the vulture's broad wings and bare neck, the wolf's brush, the elephant's trunk and ears, the beetle's dome and horn, the wasp's waist and bands, the scorpion's claws and tail, the raven's wedge tail and beak. Legs are two bones of fixed length with the joint solved for (the hock folds back, the knee forward), a ball of muscle at the shoulder and the haunch; wings have a bone along the leading edge, so they show edge on. | Auto (every kind, every gait builds) · Lab · `node tools/tv-shots.mjs beast model sheet.png` |
| BB-2 | **Gaits**, by body plan: standing (never still), the walk (the paddock and the parade), the run (the gallop, hind pair then fore pair; the bear's bound; the elephant's amble; the sprawlers' swing; the wave of legs; the wingbeat, the vulture's glide, the wasp's blur), the drive when asked (the neck out and down, the jockey pushing), tiring, and pulling up after the wire. | Auto (every gait builds) · Lab |
| BB-3 | **The jockey**: a small figure in cap, silks, white breeches and black boots, sat on the steed as that kind is ridden (on the withers; low between the crocodile's shoulders; behind the elephant's head; on the beetle's wing cases; between the wings). Poses: sat up at the walk, crouched in the race, pushing when asked, an arm up after a win. No whip is drawn. Twelve silks, no two alike, from patterns in the six tones (hoops, a sash, stars, quarters, checks, a diamond, chevrons, halves) with the cap to match. From nine pixels a length up the jockey wears its own animal's head, in the round (ui/heads3d.js), turning with the steed; further off it is a ball in its tone. | Auto (cast) · Lab |
| BB-4 | **Told apart**: each runner by its kind's silhouette and tone, its silks, and the number on its saddle cloth (drawn when the runner is big enough to read it). Dust kicks up behind the runners on the ground; on a muddy or sloppy track it is mud and a splash, and the runners darken with it from the legs up as the race goes on. | Lab |
| BB-5 | **Scale for each camera**: on the pan camera a runner is 5 to 12 pixels long (16 down the stretch): it holds the front of the field, the leader to the sixth runner, and the back markers run out of the picture before a runner is let go to a blob; overhead 12; on the clubhouse-turn, backstretch and head-on cameras 9 to 20; at the wire 30 and up; in the paddock, the parade and the winner's circle 45 and up. | Lab |
| BB-6 | Nothing reads as cruel: no whip, no fall, no runner down. | Lab |

### The place

| ID | Requirement | Check |
| --- | --- | --- |
| BB-7 | Paradise Downs: the dirt track, the white inside rail and the outside fence with their posts, a striped pole each furlong (the quarter pole and the eighth pole taller), the wire and its post, the gate (drawn off to the outside once the field is away), the infield (grass, a lake, the track's name in clipped hedge, the tote board with the track's name and under it the race and its distance before the off and the first four as they run (docs/BOOKIE.md BX-1)), the grandstand with its roof, twin spires and crowd, the crowd on the rail, the casino's towers beyond the backstretch, haze along the horizon, the stand's shadow across the outside of the stretch. The going shows: a fast track pale and dusty, a muddy one darker, a sloppy one dark with puddles. The paddock with its walking ring, trees and a rail of crowd. | Lab |
| BB-8 | The crowd in the stands stirs at the break, down the stretch and after the wire. | Lab |

### Cameras and the director

A horse race is one shot, mostly. The director's default is the **pan camera**; every cut away from it is for a
moment, and it comes back.

| Camera | Where | Takes |
| --- | --- | --- |
| **Pan** | High in the grandstand near the wire | The whole race: turns with the front of the field all the way round, tighter when it is bunched, wider when strung out (never so wide a runner is a blob); the far side seen across the infield |
| **Gate** | Low, inside the rail a little ahead of the gate | Loading, the break |
| **Clubhouse turn** | On the outside of the turn, looking back up the stretch | The field coming at it into the first turn |
| **Backstretch** | On the far side, tracking alongside outside the fence | The leaders close up down the back, the stands across the infield behind them |
| **Overhead** | High over the far turn | The far turn from above: the paths, who is boxed, who is going round |
| **Head-on** | Past the wire, looking back up the stretch | The turn for home, the field fanned across the track; the replay; the stewards' view |
| **Wire** | Low on the finish line, square to it | The last strides; the photo |
| **Circle** | On the track by the winner's circle | The winner, garland and jockey, the stands behind |

| ID | Requirement | Check |
| --- | --- | --- |
| BB-9 | The cameras stand where the table puts them; every one draws at every moment it is used. | Auto (every camera draws) · Lab |
| BB-10 | **The race, shot by shot**: the gate camera for the break; the pan camera past the stands; the clubhouse-turn camera as they come into the turn; the pan camera round it; the backstretch camera for the leaders; the pan camera to the far turn; the overhead for the turn; the pan camera at the quarter pole; the head-on for the turn for home; the pan camera, tight, down the stretch; the wire camera for the last strides. Most of the race is the pan camera. | Auto (shot log) · Lab |
| BB-11 | No cut within 2 seconds of the last except the break and the wire (FB-12); between beats the picture moves smoothly, runners gliding, strides in time with their pace. | Auto (shot log) · Lab |
| BB-24 | **A cutaway is timed by the race**, not by the clock. The backstretch camera and the overhead each have their part of the track, and inside it they go to the moves made there (a pass, a change of leader, a runner shut off, bumped or asked, among the first six): on air a moment before the move (1.5 seconds), held while the moves keep coming and a second and a half past the last, no shorter than three and a half seconds and no longer than the longest a cutaway may be (8 seconds); of a run of moves too long to hold, the busiest stretch. A change of leader in a cutaway is seen in it: the cutaway is not dropped for it. The clubhouse turn is held until the leader is nearly on the camera, the head-on to the eighth pole, each within the same longest. With no move to go to, a cutaway takes its usual place and is kept short. Both numbers are in the tuner (*Cuts to action ahead by*, *Longest cutaway*). | Auto (shot log) · Lab |
| BB-12 | **The stretch is the leaders'**: from the eighth pole nothing cuts away from the first runners but the wire camera for the finish. | Auto (shot log) |
| BB-13 | **Replays**, marked Replay, after the gallop out: the stretch run from the head-on camera, then the finish from the wire camera, slowed. For a photo: the photo itself (the still at the wire, a line down the winner's nose). For an inquiry: the bump from overhead, then head on. | Auto (order) · Lab |

### The race, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| BB-14 | **Before a bet** the set shows the paddock show, round and round: each of the Derby's runners in turn walked round the ring with its card (BP-5), the two announcers at the desk, a highlight (the stretch run of another race round the meet, marked Highlights, Replay), a commercial break. A bet cuts to the race, which opens on its commercials. | Auto (order) · Lab · Game |
| BB-15 | **To the post**, after the bet: a commercial break; the call to the post (a bugler in the infield, in front of the tote board); the **post parade** past the stands in post order, each runner close up with its kind, its jockey and its odds; the jog round to the chute; **loading**, stall by stall, the last one balking before it goes in; "They're all in". | Auto (order) · Lab |
| BB-16 | **The points of call**: the break, the quarter, into the clubhouse turn, the half, three-quarters, the mile, the turn for home, the eighth pole, the wire. | Auto (messages) |
| BB-17 | **After the wire**: the gallop out (the winner's jockey with an arm up); "Photo" and the still if it was close; the replays; the beaten walked back past the stands, heads low; "Inquiry", the bump again, a commercial, the stewards' ruling, if there is one; "Official" and the first four with their margins and the time; the winner's circle (the garland over the beast, the jockey's arm up, the beast's own flourish where it has one: the bear up on its hind legs, the elephant's trunk raised, wings spread, the scorpion's tail high); the result with the first three, the price each paid at, and the fractions. | Auto (order) · Lab |
| BB-18 | A commercial break before the race, three ads, and one ad while the stewards look at an inquiry; none repeated in a race. | Auto |
| BB-19 | From the bet to the result is about five minutes on screen: the race itself about two and a half. Nobody has to watch it: play a table and the ticket settles after it, as before. A race settled while you were away picks up, when you come back, at the eighth pole. The length is what the show comes to, **not a requirement** (docs/SPORTS-TV.md): it can run as long as a real broadcast of the sport. | Auto · Game |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| BB-20 | **The running order** along the bottom: all twelve saddle-cloth numbers in a row in the order they run, leader on the left, each a small square in its silks' tone; a gap in the row where the field has a gap of three lengths or more. After the wire the first three hold, lit. | Auto · Lab |
| BB-21 | **The bar** above it, two rows: the leader's number and name and its lead in racing's terms (*5 NAME BY 2*, *BY A HEAD*); the race clock (the fraction for a few seconds when one is passed) and the furlongs to run. Under it the call, running as a ticker when it is long. The sport's name top left; LIVE or REPLAY top right, PHOTO, INQUIRY and OFFICIAL in its place when they apply. | Auto (messages) · Lab |
| BB-22 | **The calls**: "They're all in", "And they're off!", "*3 Name* breaks on top", "*7 Name* stumbles at the start", "*Name* goes to the lead", "*Name* leads by 2 into the turn", "The half in :49.6", "*Name* and *Name*, head and head", "*Name* is shut off on the rail", "*Name* is carried wide", "*Name* is boxed in", "*Name* goes 4 wide", "*Name* is asked", "*Name* is flying on the outside", "*Name* comes through on the rail", "*Name* goes by *Name* on the outside", "*Name* bumps *Name*", "*Name* is tiring", "Down the stretch they come", "*Name* by a neck", "Photo finish", "Inquiry: *5* and *9*", "The result stands", "*5 Name* is taken down, placed 4", "*Name* wins the Paradise Derby". Moves are called near the front (the first six), and a runner making up five places or more. | Auto (messages) · Lab |
| BB-23 | The leader on the bar is the called leader: a new one once it is a neck clear, so two head and head do not flicker it (FB-14). | Auto |

## Stage 17 — The card, and the broadcast's transitions

The Book no longer runs one Derby: it runs a **card of four heats**, and each is shown as a whole broadcast. The
paddock show has a barn the runners come out of and go back into, and no scene puts a runner on the picture where it
was not a moment before.

### The card

| ID | Requirement | Check |
| --- | --- | --- |
| BC-1 | A **card of four heats** (`meet()` in `js/sport/beastrace.js`): the **dry land heat**, the **wet heat** and the **flying heat** in an order drawn for the day, then the **zoo heat** (every realm together) as the feature. Each heat fields **8 to 20** (tuned: *Fewest / Most runners in a heat*), at **8½, 9, 9½ or 10 furlongs**, every one from a gate the same distance before the wire (the gate stands on the stretch for the shorter ones). No beast runs twice on a card; no jockey rides twice in one heat. | Auto |
| BC-2 | **Realms**: every kind is of the land, the wet or the air (`realm` in `KINDS`). The dry land heat is land beasts on a fast or good track; the wet heat wet beasts on a muddy or sloppy one; the flying heat fliers on the day's going; the zoo heat anyone. | Auto |
| BC-3 | **More of them**: twenty kinds (the twelve, and the heron, moth and goose in the air; the frog, otter, hippo and turtle in the wet; the camel on land), each with its own way (`KINDS`) and its own body (`js/ui/steed.js`); a stable of 100, five to each new kind; 36 jockeys, three to each animal; twenty silks, one for each post. | Auto · `node tools/tv-shots.mjs beast model sheet.png` |
| BC-4 | **The races bet on are played one after another** (`cardShow()`), each with its whole broadcast: its commercials, its title over the track, the call to the post, the parade, the gate, the race, the replays, the stewards, the winner's circle and the result. Between two of them the desk ("coming up, race 3") and a race from round the meet. Every race on the card is run when the ticket goes on, watched or not; the last race bet on is the game's own for its highlights and the post-game show. | Auto · Lab |
| BC-5 | **The board** lists every race in turn under its own heading (race, heat, distance, going), each runner by its post in its race. A ticket's bets can be in different races (two to win in different races can both land); the Book's limit of bets on one game still holds. Each race is priced by running it, as BS-5. | Auto · Game |

### The paddock and the cuts

| ID | Requirement | Check |
| --- | --- | --- |
| BP-1 | **The paddock show** (before a bet) covers the whole card: each race's title, then its field in groups of about four. A group **comes out of the barn** at the back of the paddock (the wide shot), walks the ring together while the camera goes round outside the ring with each in turn, its card up (the camera **pans** from one to the next, it does not cut), and **goes back into the barn** while the set cuts away: the board with the race's field (number, name, career record: no prices, docs/BOOKIE.md BX-1), the desk, or a race from round the meet, with a commercial break every other group. | Auto · Lab |
| BP-2 | **Every change of place dissolves** (an ordered dither over 0.6 s), so the set never jumps from one place to another. A cut that keeps the place is left as it is: loading into the break, the race into the gallop out, one runner to the next round the ring. | Auto · Lab |
| BP-3 | **Nobody appears.** The post parade walks out from the horse path into a still picture from off its edge, then each runner close up, the camera panning back along the line; the jog is the field turning and cantering away out of the picture; loading opens on the empty gate and they walk in behind it from off the picture; the beaten walk back into a still picture from one side and out of the other; the winner is led into the winner's circle. | Auto (lead-ins) · Lab |
| BP-4 | **The track from above**: bottom left of the race picture (not on the gate or wire cameras), see-through (no box: the oval, the wire and the dots drawn over the picture, each with a dark rim), the oval about half the picture wide, a dot for every runner and the leader a bigger, brighter one. The gaps behind the leader are drawn five times as long as they are, so the field strings out into separate dots instead of a blob. The running order along the bottom keeps every number: up to fourteen with room round them, to twenty packed edge to edge, a gap of three lengths a bright tick. | Lab |
| BP-5 | **The runner's card** (`introCard` in `js/ui/channels/beastrace.js`): during the introductions (each runner round the paddock ring, close up in the post parade, held in its stall at the gate) the bar and the running order go and the picture runs to the bottom of the tube; one card in the lower left, slid in from the left, carries the runner and its jockey, and the camera is aimed so the runner stands clear of it in the upper right. In a form guide's shorthand, which a regular reads at a glance and a newcomer picks up from seeing it: the number, name and price; kind, style and form (*HIPPO, SPEED, +1*); *CAREER 23 3-3-2* and *SEASON 1 1-0-0* (starts, then wins-places-shows); *LAST 7 7 16 2* (this season's finishes, newest first; *FIRST START* before one); under a rule the jockey and their animal, *180 RIDES 22 WINS .122* (the win rate as a racing paper prints it) and their season. A stripe down its edge in the runner's silks. The season is the races the House has counted (BA-5): every race on every card and the undercard, kept in this browser. | Auto · Lab |
| BP-6 | **Loading the gate, one at a time**: after the field walks in behind the gate, each runner is led into its stall with the camera in front of the gate on it, and held there with its card up (3.2 seconds each, less in a big field, never under 2.2: twenty take about a minute), the camera panning along to the next stall; then the gate from the front, "They're all in". | Auto · Lab |
| BP-7 | **The gate camera lets go**: it stands out in front of the gate looking back at it, and the director cuts away to the pan camera as the last runner goes by it and out of its picture (4½ lengths out), never holding on the empty gate. | Auto |

## Not built yet

- **The steeds' bodies** have solved legs and a muscle at each, but the trunks are still runs of balls, not the
  athlete's slabs of muscle (TV-12), and the many-legged kinds' legs are plain sticks.
- ~~Mud on the silks~~: built (a sloppy going speckles the jockeys' silks from the boots up, `steed()` in js/ui/steed.js).
- **Taken back to come round** when boxed in (BR-13): a boxed runner only waits.
- **Sight-line checks** for the cameras (BB-9): they are placed by hand and checked by drawing.
- The kinds' traits are in the kinds' table, not the tuner (BA-3).

## Decided

From the brief:

- Beast Racing is horse racing, with a field of twelve.
- The racers are the twelve kinds named: bear, elk, horse, crocodile, newt, vulture, wolf, elephant, beetle, wasp,
  scorpion, raven.
- Each is ridden by a tiny animal-headed humanoid jockey.
- Derby rules; the views are a horse-racing broadcast's camera positions and the race's key moments.
- Passing is FastCar's, changed for what animals and horse racing need.
- A furlong is 80 lengths, as in life.
- The race is simulated in full, and the result is the result. The same for every game in the Book.

## Interpretations to confirm

1. **"80 furlongs like real life"** read as 80 lengths to the furlong, the real scale (the first draft had 40). The
   race stays the Derby's 10 furlongs, now 800 lengths. Say if you meant the race itself should be 80 furlongs: it is
   one tuner number (*Furlongs in the race*), ten miles and about twenty minutes.
2. **The jockeys** are the building's animal-headed people (owl, hog, fox and the rest), small, heads at their usual
   size. The twelve racers are the steeds; no steed kind is a house animal, so nothing rides its own kind.
3. **One of each kind a race**, from a stable of 24 (two to a kind, as the packers and drivers are), the other twelve on
   the undercard. Say if the stable should be just the twelve, running every race.
4. **Derby rules** read as: 10 furlongs on dirt, left-handed, a starting gate with post positions, a post parade, win /
   place / show, a photo, a stewards' inquiry and a taking down, an official result. The Derby's own field is twenty;
   yours is twelve.
5. **One track, one race.** FastCar has a circuit of five; this has Paradise Downs only, and the going and the wind make
   the days differ. Say if you want a circuit (a turf course, a sprint, a longer stayers' race).
6. **The gears at real scale**: a horse's paces are a few percent apart, so sent on is 6% over the cruise and the kick
   12%, and the field is strung over 15 to 25 lengths, as a real one is. The first draft's gears were 15% and 35% apart.
7. **Ground on the turns** is 1.5 lengths a path, about as in life (the first draft doubled it). At 3 the inside three
   posts won more than half the races.
8. **What replaces what from FastCar**: fuel and tyres become one tank with no stop; the tow becomes cover (it saves
   tank, it adds no speed); attack / defend becomes the rail / outside / wait against shut the rail / carry wide / kick
   on; held up becomes shut off, and it costs the mover only (in FastCar both slow), because a horse shut off loses
   its momentum and the one in front does not; a runner in reach may sit instead of attacking; crashes and cautions
   become bumps and the stewards; aggression becomes the jockey's nerve; qualifying becomes the post draw and the
   paddock show.
9. **Nobody falls.** Bumps and checks only, and no whip is drawn. Say if you want a jockey unseated (a loose beast
   running on) as a rare event.
10. **The fliers** race in a path at rail height and cannot go over anyone. The beetle runs. Say if the beetle should
    fly, or if the fliers should have some way over the field.
11. **Every steed is racing size.** A giant beetle beside a small elephant. Say if true scale is wanted for the joke of
    it; the path rules would need a rethink.
12. **The traits** are a first pass at "animal considerations": one or two things a kind. The horse is the plain one on
    purpose. Say which to change.
13. **Every game in the Book is simulated, never drawn.** The tickets go on, the game is played from its seed, and
    the result is the result (BS-4, and the same for Prize Packing, FastCar, Globall and Kickball: the step that drew a
    ticket's result first and then found a game to agree is gone from all five). For Beast Racing the price is made
    the same way, by running the card (BS-5), so the going, the wind, the post, the style and the form are all in it.
    For the other four the prices are as they were: Packing's and the team games' are sampled from played matches at
    the sides' real strengths, so they hold; FastCar's come from the grid and form and are not measured against real
    races, and its *How much the odds say who finishes where* setting no longer does anything. Say if FastCar should
    be priced by running the race too (it is a long race to run a hundred times when the Book opens).
14. **Running style is public** (on the paddock card), nerve is hidden.
15. **Bets**: win, place, show. Say if an exacta (first and second in order), or an across-the-board ticket, should be
    there too.
16. **No dead heats** and **no scratches**, so every ticket settles one way and nothing is refunded.
17. **The inquiry** only looks at fouls by a runner in the first four, and only ever moves a runner down. It is real:
    a ticket on a runner taken down loses, and one on the runner moved up wins.
18. **Before the bet** the set shows the paddock show, not a session to watch as FastCar's qualifying is. Say if you
    want morning gallops (each beast alone on the track against the clock) in its place.
19. **Length**: about five minutes a race from the bet, so a ticket on three races of the card is about a quarter of an
    hour on the TV. The card replaces the single Derby (Stage 17).
25. **"A book for this one"** read as a card of races on the Book's board, one game with every race listed, rather than
    four separate games on the wall (which would take four of the Book's screens and four of the wallet's tickets).
26. **Flying, wet and dry land heats and a zoo heat** read as heats by realm: the realm decides who runs and, for the
    wet and dry heats, the going. Eight new kinds were added so every realm can field twenty. Say if the realms should
    be a different split (the crocodile and the newt as wet, for instance, is a guess).
27. **"Racer overview on the track not being used for FastCar"** read as FastCar's track map (built but switched off
    there), put on Beast Racing's race picture as dots.
20. **The pan camera** carries most of the race, unlike FastCar's cut-to-cut statics, because that is how a horse race
    is shown.
21. **The running order** shows all twelve numbers in a row, in place of FastCar's four-at-a-time box.
22. **The name**: the Book's table had the sport as *Beast Racing* ("Tiny jockeys compete on frothing beasts"), and the
    game keeps it. Say if it should read *Beast Race*.
23. **Closer**: "the angles are right but so far away the animals are a blob; not an extreme correction" read as every
    camera where it stood on a longer lens, about half as big again (BB-5). The pan camera now frames the leader to the
    sixth runner, so the tail of a strung-out field is out of the picture; say if the whole field should stay in.
24. **Cutaways by the action** (BB-24) replaces "a cutaway is dropped for a change of leader": the close camera is
    where a change of leader is best seen, so it is held through it.

## As built: the numbers the report shows

With the tuner's defaults, 1,500 Derbies (`npm run report:beastrace 1500`), each beast at its career form:

- **By kind**, wins: every kind between 5.7% and 10.9% (level is 8.3%). The crocodile is in the first three most often
  (35%) and wins less than its share: on the lead and caught.
- **By style**, wins a runner: speed 6.3%, stalker 12.5%, midpack 8.2%, closer 5.3%. Style is meant to be a way of
  running, not an edge, and it is not level yet: sitting just off the pace is the best trip.
- **By nerve**: cautious 8.5%, middling 8.3%, bold 8.3%: level, as it is meant to be.
- **By post**: the inside three posts win about 15% each, posts 4 and 5 about 10%, the outside four 3% to 4%.
- **By going**: on a fast track no kind wins more than 11%; on a sloppy one the wet-lovers and the fliers win 12% to
  16% each and the wolf, the elk and the scorpion almost never.
- **On a card**: the House's favourite is priced to win about 34% of the time (up to 59% on some cards), and over
  150 cards the favourite to show came in about as often as its price said.
- **The race**: 2:01 on the clock (fractions :25.3, :49.5, 1:14.3, 1:38.4), about 147 seconds on screen. 1.4 changes of
  the called leader; a wire-to-wire winner in 6%. About 7 passes by a move, 9 shut-offs and 12 times boxed in; 5 of
  the 7 passes are in the stretch. The ask comes about 119 lengths out. The winner by 4 lengths on average, the field
  21 lengths from first to last.
- **Trouble**: a bump every other race; a photo in 22%; an inquiry in 10%; a runner taken down in 1.4%.

What that says is still off as racing: the winner's margin is long; too few leaders last (wire to wire should be
nearer one race in five); the outside posts are worse than they should be; and pace does not yet make the race (BR-7):
with three or more speed beasts in the field one of them wins 18%, with fewer 14%, where more speed should mean fewer
speed winners. None of that makes a ticket unfair, since the House prices the card by running the same race; it makes
the inside posts short prices and the outside ones long.

## Lines to change in the other docs

- TV-12: the steed as a second body beside the athlete.
- SB-9: Beast Racing's place and show places among the tuned bet numbers.
- FS-7: Beast Racing's columns (Win, Place, Show) on the odds board.

## References

- The Kentucky Derby's conditions (a mile and a quarter on dirt at a one-mile oval, run left-handed from a gate in a
  chute at the head of the stretch) and the usual fractions of a two-minute Derby.
- Win, place and show; the photo finish; the stewards' inquiry and disqualification, with the runner placed behind the
  one it fouled.
- Race coverage: the grandstand pan camera as the main shot, the head-on stretch camera the stewards use, the
  backstretch tracking camera, the running-order strip of saddle-cloth numbers, the points of call.
- Running styles (speed, stalker, midpack, closer) and pace as handicappers use them; ground loss on the turns; cover
  and kickback.
