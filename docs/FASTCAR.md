# FastCar

The Sports Book's open-wheel series, raced round a circuit of five tracks: each event is *FastCar at the
Paradise 100* (or the Sunset, Neon, Lakeside or Canyon 100), the circuit's tracks in turn. An open-wheel race, on the same TV as Prize Packing (docs/SPORTS-TV.md; Stage 1 holds for it, except
that this TV is on before the bet, showing qualifying): 24 cars, 100 laps of one of the circuit's tracks, broadcast like an IndyCar
race. Same 160×120 picture, same six tones, same CRT; what changes is the event and how it is shown: qualifying to
watch before you bet, a director cutting between cameras around the track, chase cams on the lead pack, a running order
and a track map on screen, the podium at the end.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/fastcar.mjs`);
**Report** means the balance report prints it (`npm run report:fastcar`), to tune against rather than pass or fail;
**Lab** means open `tv.html` (pick a track; FastCar: qualifying / FastCar: race) and look; **Game** means play it in the Sports Book.

Where it lives: the circuit's tracks in `js/sport/track.js` (sections, pit lane, scenery, cameras), the rules in `js/sport/fastcar.js`, the broadcast and the director in
`js/sport/fastcar-broadcast.js`, the pictures in `js/ui/channels/fastcar.js` (through `js/ui/pix3d.js`), the drivers in
`js/content/drivers.js`, the numbers in `js/content/tuning.js` (`fastcar`), the Book's side in `js/run.js`.

## Stage 4 — The tracks

A lap is **100 increments**, measured down the middle lane. The road is **7 lanes** wide at most, numbered 1–7 from the
right-hand edge (the inside of a right-hander is lane 1, of a left-hander lane 7). In a corner every lane has its own
length: at full width a hard corner runs 3 cells on the inside lane to 10 on the outside, so a car on the inside covers
it in a third of the moves. Progress is a car's place in the lap whatever its lane: crossing a corner's cells moves a
car through that corner's share of the 100 in proportion.

### The circuit

Five tracks, raced in turn: the Book's FastCar event is at the circuit's next track (the round kept with the drivers'
records, so it carries on run to run; a race settled moves it on). **Each track is its own length** (Paradise 358
increments, Sunset 326, Neon 330, Lakeside 320, Canyon 300; a car is about one long); the cars go as fast on screen as they
always did (a beat the same on every track: about 33 seconds for each 100 increments of lap), so a lap takes about
100–120 seconds and a 100-lap race about two hours; a longer track's qualifying laps and race times are longer too. Every track is 5 or 7 lanes wide, opens with a straight of at least 10
from the line and closes with one of at least 18 for the grid, and has its pit lane beside a full-width straight on
the left. **Folded in on itself**: where a plain loop would leave open ground, the track turns in and back out (the
island tracks dive into a bay and round the Bowl and back; Neon steps in a block; Lakeside winds in through the
Esses), so the lap is longer and the place round it busier. In the drawing two of its straights are stretched a
little so the loop closes (each corner's angle chosen with them so it closes with little stretch and no part of the
road comes near another). Each has its own scenery: **the main grandstand**, deep and tall under its roof, along the
run to the line and past it, **a second facing it** across the road, big stands on the outside of its big corners
(each cut back where it would reach the road beside it), boards at the ends of its straights, a bridge over its
longest other straight; and its own cameras: the line's, a locked camera on each stretch of about 20 increments
round the lap (alternately low by the track and high), towers at up to three of its sharpest corners (not in a
U-turn), the grandstand's and the gantry, all placed by a search for spots that see and frame their stretch.

| Track | Shape | Corners |
| --- | --- | --- |
| **Paradise** | road course round the resort, clockwise, mostly right-handers ("feel the excitement of right hand turns"): Turn 1, the kink and the Esses, the Neck into the hairpin, Turn 4, the Lagoon and the Boulevard, Casino Row's jog, the back straight, the Marina and the Carousel, then the Dive into the bay, round the Bowl and back up the home straight; the resort's hotels and pools filling the island | 13 |
| **Sunset** | beachfront tri-oval, the city across the bay: Turns 1–2 and 3–4 long sweeping rights, a chicane on the back stretch, a kink on the boardwalk run, the dogleg, the Dive and the Bowl and back up the home stretch; hotels and pools on the plaza | 7 |
| **Neon** | street circuit, square corners round the blocks: ten of them, stepping in a block at Harbour Drive (the Alley up and the long Jog back); the streets in two districts at an angle to each other, the blocks of all sizes, the towers stepping back as they rise, all heights | 10 |
| **Lakeside** | anticlockwise round the lake and **over it**: the lake (its shore baying and jutting) cuts in across the track and the road crosses it on the Lake Bridge (the deck's edge over the water, a rail along it, piers down into the lake); Turn 1, the chicane, the Shore, the bridge, the back straight, then in through the Esses (left, a long right, left) and down through the Woods | 11 |
| **Canyon** | back and forth down the canyon's levels: Turns 1 and 2 down to the Canyon straight and its kinks, the hairpin, the Gulch and its chicane, the long Sweeper, the Ledge, Turns 3 and 4 up onto the home straight | 10 |

### Paradise

Mostly right-handers, run clockwise ("feel the excitement of right hand turns"):

| From → to | Section | Kind | Width | Lane lengths, inside → outside |
| --- | --- | --- | --- | --- |
| 0 → 26 | The Front Straight (start/finish line at 0, main grandstand) | straight | 7 | 26 |
| 26 → 33 | Turn 1 | hard right, 120° | 7 | 3 4 5 7 8 9 10 |
| 33 → 51 | The Chute | straight | 7 | 18 |
| 51 → 59 | The Kink | soft left, 16° | 5 | 7 7 8 9 9 |
| 59 → 66 | The Esses | soft right, 58° | 5 | 6 6 7 8 8 |
| 66 → 70 | The Esses, Middle | straight | 5 | 4 |
| 70 → 77 | The Esses Out | soft left, 32° | 5 | 6 6 7 8 8 |
| 77 → 93 | The Neck | straight | 5 | 16 |
| 93 → 105 | The Hairpin | hard right, 145° | 5 | 3 8 12 14 15 |
| 105 → 115 | Poolside | straight | 5 | 10 |
| 115 → 121 | Turn 4 | hard left, 68° | 5 | 3 5 6 8 9 |
| 121 → 137 | The Lagoon | straight | 7 | 16 |
| 137 → 149 | The Lagoon Bend | soft right, 44° | 7 | 10 11 11 12 13 13 14 |
| 149 → 173 | The Boulevard | straight | 7 | 24 |
| 173 → 180 | Turn 6 | hard right, 90° | 7 | 3 4 5 7 8 9 10 |
| 180 → 188 | Casino Row | straight | 5 | 8 |
| 188 → 194 | Turn 7 | hard left, 46° | 5 | 3 5 6 8 9 |
| 194 → 202 | The Strip | straight | 5 | 8 |
| 202 → 208 | Turn 8 | hard right, 62° | 5 | 3 5 6 8 9 |
| 208 → 230 | The Back Straight (the pit lane alongside) | straight | 7 | 22 |
| 230 → 240 | The Marina Bend | soft right, 32° | 7 | 8 9 9 10 11 11 12 |
| 240 → 246 | The Marina | straight | 7 | 6 |
| 246 → 266 | The Carousel | soft right, 141° | 7 | 18 19 19 20 21 21 22 |
| 266 → 306 | The Dive | straight | 7 | 40 |
| 306 → 328 | The Bowl | soft left, 170° | 7 | 20 21 21 22 23 23 24 |
| 328 → 358 | The Home Straight | straight | 7 | 30 |

| ID | Requirement | Check |
| --- | --- | --- |
| FT-1 | The sections add up to the track's own lap (each track its own length); every corner's middle lane is its share of the lap. **The first corner is far enough past the line** that nobody is braking for it there: the straight after the line at least 10 increments long on every track. The pit lane sits on its straight a little nearer the start of it than the end. | Auto |
| FT-2 | Corners are shorter on the inside: a hard corner at full width runs 3 on the inside lane to 10 on the outside; a soft corner closer together; a narrow section has fewer lanes and so a shorter outside. | Auto |
| FT-3 | Straights, hard and soft corners, both directions, and narrowings: a third of the lap at 5 lanes (at Paradise the Kink through Turn 4, and Casino Row's jog), lanes 6–7 closed. | Auto · Lab |
| FT-4 | The pit lane runs beside a full-width straight on every track (the back straight at Paradise), long enough for its eight boxes with room between them (9.2 increments), with a road in 2.5 increments long and a road out 3.5. | Auto |
| FT-5 | **The circuit**: five tracks of different shapes (one anticlockwise), each closing without running into itself, every part named for the calls; each event names its track (*FastCar at the Paradise 100*), qualifies and races there; the next event goes to the next track. Each new FastCar event on the Book (a new Book in developer mode too) goes to the next track. | Auto |

## Stage 5 — Qualifying, before the bet

Qualifying is for show and for the grid: it is decided from the event's seed when the Book opens, and it plays out on
the TV before anyone bets.

| ID | Requirement | Check |
| --- | --- | --- |
| FQ-1 | Before a bet the Fastcar TV is on, showing qualifying: one car at a time alone on the track, seen coming up to the line at the end of its out lap (from the gantry), then **flat out** round its flying lap (the most aggressive a driver gets, never easing off), then over the line. Same track, cars, cameras and screen as the race; no other cars, no pit stops. | Lab · Game |
| FQ-2 | While a car is on its lap the status bar gives the driver, "Qualifying", and its pace against the provisional pole, plus or minus in seconds (*−0.3s*, *+0.8s*), at each split as it passes it; at the line, its time and the place it takes. The bug carries the race too, in the race as well: one box top left of a fixed width (the same on every track), two rows, *FastCar* over the race (*Paradise 100*; in a replay *From Paradise*), LIVE or REPLAY on the right. | Auto (messages) · Lab |
| FQ-3 | **The timing tower** on the right shows the session so far, and only that: the drivers who have their time, quickest first, the pole's time and the rest's gap to it (paging through them), and under them the car on its lap, its time running and then its gap to the pole at each split. Nobody who has not run yet is listed: the session is never given away before it is done. | Auto · Lab |
| FQ-4 | A commercial break after every fourth driver, into it from the blimp (*We'll be right back*, the tower still up) and back from it on the blimp (*Next out: …*); the replays the set shows after each break (docs/HIGHLIGHTS.md HL-7) play over the session, which **runs on under them**: the tower and the bar stay up over the replay and keep up with the car on track, so the session is never behind. Only a commercial covers it. The replay keeps its own bug (*Replay*, and *From Sunset*: the race it is from), never *Live*; once every driver has run, nothing is drawn over the replays. FastCar's races from around the league are from the circuit's **other** tracks, so none looks like the race about to be run before the bet. | Auto (order) · Lab |
| FQ-5 | Qualifying is set from the seed before it is shown: every driver's time and the order they run in. Watching it, or not, changes nothing. Its order is the grid (FR-1), and the odds the Book posts follow it (FD-2). | Auto |
| FQ-6 | You can watch the whole session, driver by driver, before betting; it runs on its own clock from when the set first shows it. Placing a bet completes the rest of qualifying during a commercial, then the race build-up (FB-16). | Auto (order) · Game |
| FQ-7 | **The Book's list of drivers follows the session**: those who have their time ranked by it (their place and time), the rest under them in the order they will run, marked *yet to run*, with no place until they have one; with a ticket on, or once the session is over, the whole grid. | Auto · Game |
| FQ-8 | **From the blimp**: on every third flying lap the cameras go up to the blimp for part of the lap, the whole circuit in the picture and the car on it picked out with a marker and its number, then back down to the track for the end of the lap. The blimp's picture is the track, top to bottom above the timing tower and the bar, and moves smoothly through the shot (FB-30). | Auto · Lab |

## Stage 6 — The race

### The start

| ID | Requirement | Check |
| --- | --- | --- |
| FR-1 | 24 cars line up two by two in lanes 3 and 5: twelve rows, the pole's nose on the line, each row 1.5 increments behind the one before (a car's length and a half), in qualifying order. The whole grid stands on the straight to the line: on every track that straight is at least 18 increments long. | Auto |
| FR-3 | The race is a run of **beats**. Every beat each car moves once, front of the field first. 100 laps; the first car across the line at the end of lap 100 wins. **Every car then races on to its own flag**, the next time it crosses the line (a lapped car a lap short), and the result is the order they took it (cars out of the race after them, the last out first); then the field cruises round, slow. | Auto |

### Moving and passing

Each car is **ahead of**, **behind** or **inline with** (level with, side by side) every other. A car **in reach** of
another is 1 or 2 increments behind it.

| Situation | Move |
| --- | --- |
| Open road (nobody in reach ahead) | **+2** on a straight; through a corner, by the radius of its line (FR-15), a little more or less by how hard the driver pushes (aggression), and less on fading tyres |
| The tow: on a straight, close behind another car in its lane | **+3** (up to a cell more) until it is in reach; a car on its own gets nothing. There is no catching up otherwise |
| Passing (the defender read it wrong) | passer **+2**, the car being passed **+1** |
| Held up (the defender read it right) | attacker and defender both **+1** |
| Worn out (tyres or fuel spent) | **+1** until it pits |

A car with another in reach ahead must **attack** it. The attacker picks **inside**, **outside** (if there is a free
lane that side) or **draft** (stays in its lane, tucked in). The defender at the same time picks **cover inside**,
**cover outside** or **hold the line**. After an attack a car takes a few beats to set up the next (its driver's
aggression decides how many, FR-13), sitting in the draft, tucked in, until then; the car ahead is not under attack
meanwhile.

| Attack | Defence wrong | Defence right |
| --- | --- | --- |
| Inside / outside | **Alongside**: the attacker comes inline with the defender, in the lane it picked | **Held up**: neither gets by; both move +1 and lose ground on every car that moves freely, and the cars behind close up on them |
| Draft | **Slingshot**: the attacker comes inline on the open side | **Tucked in**: the attacker stays where it is behind, moving with the defender; no tyre wear |

| ID | Requirement | Check |
| --- | --- | --- |
| FR-4 | Every move is one of the table's: +2 (corner speed by push and tyres), the tow, +2/+1 on a pass, +1/+1 held up (out of fuel or on worn-out tyres: FP-2). Free running is the car's speed (FR-16); the table's moves are the rules at a steady +2. | Auto |
| FR-5 | A car with another in reach ahead attacks it: inside, outside or draft against cover inside, cover outside or hold the line, resolved as in the table. Inside or outside is only on offer when there is a free lane that side; boxed in, the draft is all there is and it is read. Between attacks it sits in the draft. **The car ahead**: a car attacks the nearest car ahead within reach (3 increments, more at speed) in its own lane or the next one (at speed the lines run close), never one it is already alongside; a car making for the pits attacks nobody. A pass is counted when the car that got alongside is clear ahead of the other, however it got there. **A car boxed in** (nowhere to go but the draft) makes no attack: it keeps pace in the tow until a lane opens. | Auto |
| FR-6 | Inline with a car, an attacker carries on to the next car ahead with one option fewer: the side the inline car is on is closed. With nobody ahead in reach, it completes the pass and leads (that row, or the race). | Auto |
| FR-7 | **Pass and thwart**: a car attacked from behind while it attacks ahead rolls both at once. Pass and thwart: it comes inline with the car ahead, and its attacker is held up. Pass, but not thwart: it and its attacker both come even with the car it was attacking, three inline. Thwart, but not pass: all three are held up. Neither: it is held up, and its attacker comes alongside it. | Auto |
| FR-8 | **Gaps**: a fight slows the cars in it, so the car ahead of a fight, with nobody attacking it, pulls away and the pack splits there; the cars behind a fight close up on it. Nothing pulls a lone car back up: a leader clear of the pack is caught when its tyres fade (FP-6) or when it stops and the others stop later on fresher tyres. | Auto |
| FR-9 | **Corners**: a car on the inside lane through a corner (on fresh tyres) gains on the cars not on it, passing them without a roll; only a car in its own lane ahead has to be attacked. | Auto |
| FR-17 | **The race moves a driver**: with a gap to the car ahead (beyond reach, within 40 increments) a driver chases: a little more aggressive and up to 10% more of its grip used (quicker through the corners, harder on its tyres). Leading with nobody within 20 behind, it drives within itself (less aggressive) and saves 8% of its fuel and tyre, to stretch its stints and perhaps make a stop fewer. | Auto · Report |
| FR-16 | **Speed**: each car carries its speed from beat to beat, driven in eight small steps a beat. Flat out on a straight it runs at **3.5** cells a beat (the tow on top); it looks ahead along the way it means to go and brakes (1.2 a beat) from far enough out to make every bend on it within its grip; out of a corner it accelerates (0.8 a beat). An aggressive driver brakes later and harder, gets on the power sooner, and uses a little more grip (2%), so it is quicker into and out of the corners; braking hard and loading the tyres up wear them. In reach and the tow are measured in time: at speed, the same gap in seconds is more increments. | Auto · Report |
| FR-15 | **The line, by physics** (sport/drive.js): round a corner each lane is an arc of the turn, of radius its length over the turn's angle (Turn 1: the inside 3 cells round 120°, radius 1.4; the outside 10, radius 4.8). A car drives a real path: a place across the road (fractional between lanes), a heading, a speed. The tyres hold it only while its sideways load (speed² × how sharply its path bends) is within their grip, so round a lane of radius r it can go √(grip × r): **faster round the outside, but further; shorter on the inside, but slower** (both true at once). The quickest way is the path that bends least: a driver comes in from wide, brakes, cuts across to the inside at the apex and accelerates out, and the car runs out wide on the exit because its grip will not hold a tighter path at the rising speed; then it sets up for the next corner. Nothing rewards the line: it is the bend of the path the car drives. Traffic: a car can only move into lanes that are free, so one held off its line takes a tighter path and is slower (and one that comes in too fast for the path it is left slides wide, scrubbing speed and tyre). Turn 1 alone, from the straight: on the inside lane 5.6 beats, the outside 8.0 (it carries 2.2 a beat to the inside's 1.4, but has over three times as far), out-in-out 5.4. Fading tyres hold less. | Auto |
| FR-10 | **Packs** (cars each in reach of the next) are not forced: the report prints how many packs there are lap by lap, and how big, and the mechanics are tuned from what it shows. | Report |
| FR-11 | **Driver AI**: each car makes for the inside lane into a corner and drifts out to the middle on the exit, unless a car is in the way. Attack and defence picks lean to the coming corner (inside before a corner, the draft on a straight), never always the same. | Auto (spread) |
| FR-12 | A lapped car is raced like any other car ahead: the leader catching it has to pass it by the same rules. A pass between cars on different laps puts the passer a length ahead **on the road**: its lap count never changes (a lapped car passing a car a lap up stays a lap down). | Auto |
| FR-13 | **Aggression** (hidden: not on screen, not in the odds): every driver has their own (`aggr`, 0 … 1). An aggressive driver pushes through the corners (a little more corner speed), sets up its attacks sooner, attacks by changing lanes more than by the draft, and has a small edge on the read against a more cautious driver: it gains and passes more. The cost: pushing and fighting wear its tyres (fights harder as the tyres age), so it fades and stops sooner and more often, and it crashes more (FC-3). **The race raises it**: every driver but the leader gets more aggressive as the race goes on (up to 0.3 by the flag, rising with the square of the distance run), and chasing (FR-17); only leading calms a driver. Tuned so neither style wins on average (the report shows finish, passes and stops by aggression). | Auto · Report |
| FR-14 | **The tow**: on a straight, a car up to 8 increments behind another in its lane rides its slipstream, gaining up to a cell a beat until it is in reach; nothing for a car on its own. It holds packs together without pulling anyone back up from far behind. | Auto |

### Wear and pit stops

| ID | Requirement | Check |
| --- | --- | --- |
| FP-1 | Every car carries **fuel** (25 laps from full) and **tyres** (25 laps of driving from new). Each inside or outside attack or cover (a lane change) wears the tyres extra, and more the older they are. Drafting and the racing line do not. | Auto |
| FP-2 | **Out of fuel or on worn-out tyres** (either; both are no worse than one), a car loses every challenge until it has pitted: it cannot attack, and every attack on it gets by, even one it reads; it drives on otherwise and must pit the next time it reaches the pit lane, where the stop takes longer (FP-3). | Auto |
| FP-3 | **A pit stop, driven**: a car heading for the pits makes for lane 7 and leaves the track at the road in (2.5 increments before the pit lane), slowing to the pit lane's speed limit (1.5 cells a beat); it drives down the pit lane's fast lane, beside the track behind a low pit wall, to its box (eight boxes, 1.15 increments apart, each shared by three teams: if its box is taken it waits behind), turns across into it, stands there while the crew works (5–7 beats, rolled each stop; 3 more for a car come in out of fuel or on worn-out tyres), pulls back out into the fast lane, pulls away down the road out (2.5 increments past the pit lane), picking up speed (no limit there), towards the outermost lane that runs on past it (lane 5 where the road narrows just after), and **comes back on as it goes** once that lane is clear beside and behind it, from halfway down the road out, at the speed it has, across the lanes smoothly; only if it is still not clear at the end does it wait there, rolling. In the pits a car is off the track (nobody on the track drives through it) and keeps a length behind the car ahead in the fast lane; it is drawn where it drives, so it is seen turning off, stopping, and driving back on. Fuel and tyres go back to full. A stop costs about a third of a lap. | Auto · Lab |
| FP-6 | **Tyre fade**: past half a set's life the tyres lose corner speed, down to 70% of it on a dead set; fresh tyres after a stop are quicker through the corners than old ones, so the stops are where a leader can be caught. | Auto |
| FP-4 | Pit AI: a car starts weighing a stop with 3 laps of fuel or tyres left, but most **run on past the pits** once or twice: the chance it comes in at a chance to is small at first and rises (at most 45%, with the square of how little is left) until its last chance, when it must. It prefers to pit under caution, or with the cars round it (to come out in the same order); a leader with a gap may run long. Over a race the stops fall off a fixed cadence: about four and a half a car. | Auto (spread) |
| FP-5 | Every car pits at least three times in 100 laps (fuel), barring a crash. | Auto |

### Crashes and cautions

Crashes are rare. Drivers make room rather than collide: they move over early for a narrowing, and a pass that has no
room fails (held up) rather than making contact.

| ID | Requirement | Check |
| --- | --- | --- |
| FC-1 | No driver can choose to drive into another: a lane that is taken is never an option for a move, and a car that cannot fit backs off. A car's line through its lane stays short of the next lane's car (a car is about six tenths of a lane wide), and two cars that would still end a beat on top of each other are sorted out: in lanes of their own, each is held to its own; in one lane they touch, the car behind is knocked back a length, and a touch may be a crash (25%). | Auto |
| FC-2 | The AI makes room ahead of time: into every narrowing (Turn 2, Turn 4) it moves out of lanes 6–7 early, and it does not go three wide into one. | Auto |
| FC-3 | **A crash comes from how hard the drivers push and the state of their cars.** Any fight (an attack) can go wrong, by a chance built from: the attacker's aggression now (against middling, squared: a driver pushing late in the race or chasing crashes far more often), the wear on the two cars' tyres (with the square of the wear: a car running long before a stop it needs), more for each car abreast beyond two, the corner (hard more than soft, straights least) and the narrowing. Early in the race, on new tyres at middling aggression, a crash is possible but rare. Who goes out is not always the one pushing: the crash takes the attacker or the car it hits, and the cars round them may be collected. | Auto · Report |
| FC-4 | Crashes stay uncommon, about one and a half a race, more of them late: the report prints crashes per race and by quarter, and the factors are tuned from it. | Report |
| FC-5 | **A crash is seen and has a shape.** The cars in it are out of the race and cannot win. Each goes off its own way: a spin (round once or more), into the wall, a wheel torn off (bouncing on down the road), or, the car that starts it at speed, over on its back through the air. It slides on down the road and across to the outside of the corner (the nearer wall on a straight), slowing, and comes to rest by the wall, off the racing lanes: sparks as it slides, smoke once it stops. Usually two or more cars: the car right behind or beside one may be collected (a cautious driver less often). While a wreck slides it is in the way: the cars behind brake for it and steer round it into a clear lane. | Auto · Lab |
| FC-6 | **The caution**: a crash brings it out for two of the leader's laps (round to the wreck, and one more). The field slows behind the pace car (1.4 cells a beat) and closes up a length apart, no passing; the laps count. The wreck is cleared away as the field comes round to it: the tow truck pulls up beside it, the crew hook it on and it is towed off. Pit stops go on. Then green. | Auto |

### Fairness, the seed, and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| FS-1 | The same seed always runs the same qualifying and race (watching and not watching agree). | Auto |
| FS-2 | Three bets on any driver, each with its own odds: **to win** (first), **a podium** (top 3) and **in the winnings** (top 10). The longer the shot, the bigger the payout. | Auto · Game |
| FS-3 | Where a driver is so short a price that a bet would pay even money or less (a front-row qualifier to finish in the top 10, say), that bet is not offered: the slip shows "no bet". | Auto |
| FS-4 | The race is run, not drawn: when the tickets go on, the race its seed runs is the race, and the finishing order is the result. No car is helped, hindered or kept out of a crash for a ticket. The prices are the House's (FD-2: from the grid and form) and are not measured against how races actually run, so they can be beaten or be poor value: the report is where to see how the grid really finishes. | Auto |
| FS-5 | The Book offers all 24 drivers (the stub's field of 12 goes to 24). | Auto · Game |
| FS-6 | Every number in Stages 4–6 is in the Gameplay tuner (Build → Tuner → FastCar). | Auto (hovers) |
| FS-7 | **The odds board**: under each set, a table: a row for each runner (Fastcar's in grid order with the car's number), a column for each bet the game takes (Fastcar: Win, Podium, Top 10; Packing: Win, Finish, Rd 1–3; the rest: Win). Each price is a ticket: click it to place that bet at the stake. A bet the House will not take is a dash. A long field scrolls under a header that stays put; once you bet, your row and price are lit and the rest spent. | Game |

### The drivers

| ID | Requirement | Check |
| --- | --- | --- |
| FD-1 | 24 drivers in a roster (`js/content/drivers.js`), two to each of the twelve animals, each with a name, a car number, a livery and a career record (starts, wins, podiums) and form. | Auto |
| FD-2 | The odds for all three bets follow the qualifying order, leaning to the front of the grid, and to form, as Packing's lean to streaks; the record before the race is shown as it stood when the bet went on. | Auto |
| FD-3 | A settled race adds a start to everyone, a win to the winner and podiums to the top three, kept in this browser across runs. | Auto |

## Stage 7 — The broadcast

### The cars and the place

| ID | Requirement | Check |
| --- | --- | --- |
| FB-1 | Cars read as IndyCars at every size: the needle nose and front wing, four open wheels standing proud of a slim body, sidepods, the airbox over the driver's helmet, the rear wing on its struts. Wheels black, body light, so the four corners of the silhouette carry it when the car is a few pixels long. A lane change or a pass is a drift sideways: the car keeps pointing down the road (it turns only with a bend). | Lab |
| FB-2 | Each car drawn from enough angles for every camera (from behind, three-quarter, side, three-quarter front, head on, both sides), in a few sizes by distance, 1-pixel black outline on the near sizes. | Lab |
| FB-3 | 24 liveries, no two alike, from patterns in the six tones (stripe, twin stripe, chevron, halves, checks, dots, sash, nose cone) on a light or dark body, with the number on the nose and sidepod. | Auto (cast) · Lab |
| FB-4 | Advertising on the cars (sidepods and rear wing, each car its sponsor), and round the track: wall boards, billboards, a bridge over the track, banners on the grandstands, from the same brands as the commercial breaks. All lettering in the world (boards, the bridge, car numbers) is painted on its surface and drawn in 3D with it: it turns, shrinks and foreshortens with the camera like the board it is on, and is simply not drawn when it would come out under half a pixel. No screen font in the scene (the bar, the order and the map are the only flat text). Each advertiser's board has its own colours: a light or dark ground with the name in a colour that stands out on it, and on some a band top and bottom, stripes at the ends, a panel behind the name, or a mark beside it (a diamond, a ring, a star). | Lab |
| FB-5 | The place: the road with its lane marks, kerbs on the corners, walls, run-off, grandstands and bleachers full of crowd (painted pixel by pixel from where each pixel lands on the stand in the world, so the crowd stays put as the camera moves and never crawls; far off, neighbours are taken together), the pit lane and garages, and land beyond (trees, hills, a skyline) that tells the cameras apart. Nothing beside the road stands over it or its wall (Neon's blocks of buildings included). No lane lines on any track. The grandstands are laid along the track in strips, so a stand runs on unbroken round a bend (stands that nearly meet are one), the crowd a band of small people on every step, many of them. Each track has its own look, and its name in big letters over the main grandstand. **Nothing stands on the road**: every tree, rock, tower and plateau is placed only on clear ground: off the road and its wall, clear of the pit lane, its roads and the garages, the stands, boards and the bridge's legs (with room round them), the tram's line, and every camera's view of its stretch; Neon's towers stand on the lots between its streets, square to them (each district's own grid; a big lot two towers). **The whole place is painted in it, out to the horizon**, in the six tones (patterns and dithers, no new colours): the ground knows how far every spot is from the road and whether it is in the infield, so the same place shows from the blimp and from every camera by the track. **Paradise at sunrise**: the resort's island, lawns mown in stripes in the infield; outside the road a white beach with the surf lapping it, the light coral shallows (the reef in dark patches), a quick drop to the dark sea, waves rolling in here and there, the sun coming up over the sea and its glitter across the water; palms only on the land; the rest of the resort (crowned towers) across the bay. **Neon by night**: a night sky with stars (no clouds), black streets everywhere in a grid, their centre lines dashed, pools of lamplight at the corners, the city lit window by window all round; its set pieces glowing over the skyline: the big wheel turning, its rim lit bulb by bulb; spires with their beacons blinking; searchlights swinging; lit signs on the towers, their letters chasing. **Canyon at sunset**: pale sand all round, speckled and rippled, the run-off packed hard, cactus and boulders, plateaus standing out in the sand (sheer banded sides, flat tops, clear of every camera's view), the sun going down behind the banded mesas. **Lakeside**: a dark lake in the infield (deep in the middle, glints moving on it), mown grass by the road, the forest floor beyond under tall dark pines, many of them, and the pines along the ridge. **Sunset, the beach at sundown and the city on the bay**: a boardwalk along the road and a plaza paved in squares with palms in the infield; outside, a wide pale beach, the surf, sandy shallows and the sea, the sun going down into it with its path of light across the water; across the bay the city's towers in silhouette against the glow, a hazed rank behind, windows coming on. | Lab |
| FB-6 | Nobody's face is seen: drivers in helmets (in the car and on the podium), the crowd a mass in the stands at TV distance, the pit crews in helmets (four at the wheels and one at the nose, working round a stopped car). The pit crews' heads are crash helmets with a dark visor, their team's animal showing through (ears, horns, feelers). The Paradise Sports announcers have only their animal heads (no round head behind). | Lab |

### Cameras and the director

| ID | Requirement | Check |
| --- | --- | --- |
| FB-7 | **Static cameras** stationed round the track at different heights and angles: high over the start line; on Turn 1 looking at the cars coming at it, then watching them away; low on the wall at the chute, panning with them; high over the hairpin; wide and high on the back straight with the land behind; in the pit lane; outside Turn 4 looking in; in the infield at the Carousel. A static camera is a **locked composition**: it does not turn with the cars at all — one framing of its stretch, the cars driving into and out of it. **Framed on the road**: the picture is fitted to the road's own outline (both edges), turned and zoomed until the road fills it between the bug (both its rows) and the bar, so no camera stands further off than its stretch needs; the last eighth of the stretch at the end nearer the camera runs out of the frame (held in, that end takes half the picture and leaves the rest a thin band); a stretch that still comes out a band (seen from low down, side on) sits below the middle of the picture, so what is left over is the stands and the land beyond, not the empty ground in front. The turning cameras (Turn 1, the chute, and the close ones of FB-27) pan, and only from spots with a clear line to every lane of their stretch. **A locked camera whose picture would end on the straight just before a corner takes in the corner's turn-in too** (2.5 increments into it): cars braking for a corner the picture does not show look wrong. Every camera stands where stands, boards, the bridge, Neon's skybridge, the garages **and the low walls along the road** (its own and, where the track folds back, the next part of the lap's) don't block its stretch (Auto: at least 85% of its stretch seen, 80% of it in frame; the turning ones 98%). About half the static cameras on each track stand low by the track, close to it (eye level with the cars), the others higher; **none inside a stand** as it is drawn (a stand running on round a bend, no gaps between its strips). **The cameras that go where the car is never stand in anything either**: the wreck's crane goes lower or higher to clear the bridge and the skybridge; the track guide's camera takes the other side of a section, or stands higher, where the fold of the track and its pits would come in between; the grid's cameras alongside stand up over the road's edges, the walls and the stands just beyond them. A billboard that would stand between a camera and its stretch is left out. The sight lines are taken to a point just off the road (a car's lower body), so a low camera whose line to the far end of its stretch only just clears a wall stands higher. **The pictures themselves are checked**: `node tools/fastcar-cams.mjs` draws every camera of every kind (the locked and turning ones, the chase, alongside, wreck and pit cameras, the track guide's, the gantry and the line) on every track with and without a car in it, all round the lap, and lists any picture where the car is in frame but mostly hidden; what it lists now is cars just running into or out of the edge of a picture and a few far off at the end of a stretch. The line's camera stands over the road's shoulder, inside the wall, so the stand facing the main grandstand is not between it and the straight. The broadcast as a whole is checked with every sport's: docs/SPORTS-TV.md BC-27. | Auto (sight lines, nothing inside) · Lab · `node tools/fastcar-cams.mjs` |
| FB-8 | **Chase cameras** (from behind, and alongside, panning with the cars) for tense moments only: a fight for the lead in the last ten laps, the last lap; and for replays. | Auto (shot log) · Lab |
| FB-9 | The director stays on the lead pack by default, in **composed static shots**: the camera whose stretch the pack is coming into takes it, the cars driving into and out of the frame, then hands it to the next camera. Twelve static cameras round the track (start line, Turn 1, the chute, the sweeper, the Neck, the hairpin, the back straight wide, the bridge, the pit lane, Turn 4, the Carousel, its exit). Most of the race is static shots. | Auto (shot log) · Lab |
| FB-10 | It cuts to action elsewhere: a crash, a lead change, a stop by a car near the front, packs coming together, the start and restarts; unless something is happening in the lead pack at the same time, which wins. So not every moment of the race is seen, but action is. | Auto (shot log) |
| FB-22 | **Replays**: a lead change or a crash is shown again from a chase camera (about five seconds, marked Replay) once things are quiet (a crash: as soon as the wreck has come to rest); the bar, the order and the map stay live. | Auto (shot log) · Lab |
| FB-23 | **The pits**: a stop by a car in the top 8 is watched on the pit lane's camera, close on the box, the crew working, until the car is back out. The pit lane's boxes stand back from its fast lane, far enough apart that the cars in them never overlap. The crew wait by the garage as their car comes in, **run to it** once it has stopped (the far side's two round its nose and its tail), work, and run clear before it pulls out (the far side's two back behind it, as it leaves forwards; the rest to the garage), so no car drives through them. The pit camera is up on the pit wall ahead of the car, looking back down the pit lane at it. | Auto (shot log) · Lab |
| FB-25 | **Commercial breaks and the Paradise Sports desk**: a break of three ads every five minutes or so of the race (**into it from the blimp**, pulling out over the whole track, the leader marked, *We'll be right back* across the top; **back from it on the blimp**, drifting in, then the race), and the Paradise Sports desk (two announcers, the race live behind them) every three and a half minutes for about 24 seconds; the desk is cut away from for the lead pack's action and comes back; neither in the last ten laps. The bar and the running order stay up at the desk. | Auto (shot log) · Lab |
| FB-24 | **A crash, on air**: the crash as it happens, held until the wreck comes to rest; its replay; then the driver out of the car beside it, a fist in the air (all right), from a crane over the road behind the wreck. Under the caution the director **follows the field round** (no commercial breaks while it is out); as the field comes round to the wreck, the crane again: the tow truck pulling up, the crew hooking it on, the truck towing it away as the field comes by. When the camera comes back to that spot later, the wreck is gone. | Auto (shot log) · Lab |
| FB-11 | **The last lap is the leader's**: from the white flag the director follows the leader the whole lap, whatever happens elsewhere, and is on the line for the chequered flag (from the gantry over it, FB-28). | Auto (shot log) |
| FB-12 | Shots last long enough to read: no cut within 2 seconds of the last (but a crash, the white flag or the chequered flag), a static camera takes the cars as they come into its stretch and hands them on as they leave it, a held shot is moved on after about 12. The picture moves between beats smoothly: cars glide, they do not jump a cell at a time. Their drawn speed and lane are averaged over about three beats round the moment, so they brake, settle and pick up speed over a second or two instead of stepping between +1, +2 and +3 (the speed changes about a ninth as sharply); a car drifting across holds off alongside another rather than running through it. Drawing only: the race itself is unchanged. | Auto (shot log) · Lab |
| FB-29 | **Challenges on air, and less of a pattern**: the director cuts to challenges near the front (in the top 12: one that gets alongside, or any in the top four), at most about one every 14 seconds (varied), and not the same pair twice in 20 seconds; an action shot runs at least 4 seconds; now and then an action that runs out of a static camera's picture is followed alongside or from behind. Quiet shots of the lead pack are held while any of its front five is in the picture, for varied lengths, and about one in twenty quiet hand-ons is a follow shot instead (5–9 seconds); breaks and the desk come at varied times and run varied lengths. | Auto (shot log) |
| FB-30 | **The blimp and the track guide**, in the build-up: the circuit whole **from the blimp** under the event's name, drifting in (the field on the grid); the grid, row by row (FB-17); then **the track guide**: the commentator takes the track a section at a time, start to finish, each from beside it with its line marked out along it: the strip names it and gives its kind (*Turn 4 / Hard left 60 degrees*, *The Home Straight / Straight, 18 long*), the bar *Track guide* and *4/11*, and the line under it says how it is taken (brake hard and take it tight, taken fast, flat out, where it narrows, the pits, the line); then the blimp again, pulling out (*The start, after the break*), into a commercial; then the start. Every turn and straight on every track has its own name. **The blimp's picture** is the track and little else: high and looking well down on it (about 60°), from the side that shows it biggest, its far edge at the top of the picture (just under the bug) and its near edge at the bottom (on the bar), centred across; a long track may run out a little at the sides rather than the blimp stand further off. The title shows over it only for its first moments; the pull-out's line is in the bar. It swings a little round the circuit and drifts in or out smoothly all through the shot. **The blimp's own shadow** is on the ground in its picture: by day it looks down from the sun's side (within about 25° of it, the side that shows the track biggest of those), so the sun is at its back and its shadow, thrown away from the sun as every shadow is, lies out in the picture, a long hull with its tail fins in one flat dark tone (the ground's pattern gone under it), along the way it is going round; it drifts across the ground as the blimp swings. None by night (Neon, Sunset once the sun is down). | Auto (order, moves) · Lab |
| FB-31 | **The drivers' cards on the grid**: each row of the grid is held about 7 seconds with one panel along the bottom (no bar under it, so it takes as little of the picture as it can): the row's two drivers either side of a single column of labels (place, number and name over each side); **Points** this season (a season is a lap of the circuit, one race at each track; points by place as IndyCar gives them: 50, 40, 35, 32, 30 … down to 5); then, under *Best at Paradise*, their **Finish**, **Lap** (the quickest they have qualified there, to the hundredth, *29.36s*), **Race** (their quickest race there, green flag to chequered flag, *43:24*) and how many **Races** they have run there. A driver's years before the game count at every track, drawn from their career record; every race since is kept with the records. The cards are as they stood when the Book posted the race. | Auto · Lab |
| FB-26 | **An action cut is timed by its action**, not by a clock. The director knows what is coming, so it cuts to a pass, a change of leader or a late fight for the lead a moment **before** it happens (1.5 seconds; a crash a second at most), on a camera that will still have the car in its picture when it does: the action happens in the shot, never just before it. The shot is held while that car is in the action (to a little over a second after, and on through anything more it does meanwhile) and no longer than its longest (7 seconds), then goes back to the lead pack. Action seen coming too soon after the last cut is cut to as soon as it can be, while it is still to come. A static camera hands on when the car leaves its **picture** (FB-7), not the end of its stretch, and the next camera is picked by what it frames. Both numbers are in the tuner (*Cuts to action ahead by*, *Longest action shot*). | Auto (shot log) · Lab |
| FB-27 | **Close cameras, up looking down**, on every track, among the composed shots: two **towers** by the wall at the end of a corner, high and close, looking back down on the cars and following the one they are on in under themselves; one in front of the **main grandstand**, looking down on the run to the line; and the **gantry** over the line (a truss across the road, the camera on a mast above it): it watches a car come up the straight, tips down as it nears and follows it under, squared to the road, the line across the picture and the road seen wall to wall, so cars crossing together are seen side by side on it. | Auto (sight lines, shot log) · Lab · `node tools/tv-shots.mjs fastcar cams out.png paradise` |
| FB-28 | **The finish and the photo**: the chequered flag is seen from the gantry, the winner coming at it and under it; then the line from the infield as before. When second crosses within a car's length of the winner (tuner: *Photo finish within*), the **photo** goes up first: the still at the line from the top of the infield wall, square to it, a line down the winner's nose, the margin in thousandths of a second, about five seconds. | Auto (shot log, draws) · Lab |
| FB-13 | In qualifying the director follows the one car round, by the same static and chase cameras. | Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| FB-14 | The status bar along the bottom left, beside the running order (two rows, short, so it covers little of the picture): the latest play-by-play on top, and under it the lap (*42/100*), the leader's number and the gap to second in seconds (*7 +1.4s*). **The race's state**, up top between the bug and LIVE whenever it is not plain racing: *Caution* (flashing, a yellow flag's stripes either side), *Final lap* (white flags), *Chequered flag* (chequers). **Pit clocks** over the bar on the left: each car in the pits (the two nearest the front), its number and how long it has been in, counting, held a moment once it is back out. The play-by-play running across as a ticker when it is longer than the bar: "*7 Name* passes *12* on the inside", "*7 Name* pits: 4.2s", "Caution: *3* & *18* crash in Turn 4", "Green flag", "White flag", "*7 Name* wins". Passes are called near the front (the top 10). The leader shown (bar and running order) is the called leader: a new one once it is a length clear, so two cars side by side swapping the front do not flicker it. | Auto (messages) · Lab |
| FB-15 | The running order down in the bottom right corner, beside the status bar: four drivers at a time (position, number, name, readable), turning over through all 24. A car in the pits, out, or home under the chequered flag is marked (P, X, a little chequer). Each driver's last move shows by its position: a triangle pointing up (the lightest tone) for a place gained, pointing down (a tone darker) for one lost, held until its next challenge (made or met) leaves it where it was. The box is wide enough for every name in full. After the flag the order is the finishing order as the cars take it. | Lab |
| FB-16 | Just above the running order, the track from above (the track being raced, centred in its box): every car a dot, no numbers (the running order says who is where); the leader a ring, cars in the pits hollow, the caution a flag. Switched off for now (more of the picture shown instead); kept, to bring back. | Lab |
| FB-17 | The build-up, after the bet: a commercial (qualifying completes); the blimp (FB-30); the grid introduced under the event's name (*FastCar at the Paradise 100*): the whole field from the grandstand, each row in turn from its own angle (alongside from either side, three-quarters from the front and from behind, from above), then from the front looking back down the field; the track guide, the blimp pulling out and a commercial (FB-30); a fly-over of the grid from the back to the front, the grandstand behind the cars on the line, the starter's flag; the green flag. | Auto (order) · Lab |
| FB-18 | The end: the chequered flag, and the broadcast stays on until **every car has taken it** (from the line, the gantry and the grandstand, each as it comes up to the line; the gantry and the grandstand's tower only for a car a few seconds off the line, since they look up the straight: a car still far off, a lap down, or one already over the line is seen from the line's camera, never an empty straight or the stands); then the podium with the top three (helmets on), each with a bottle: the winner's cork goes, and all three spray the champagne (the winner at the other two in turn, they at the winner); then the result. | Auto (order) · Lab |
| FB-19 | The crowd stands on the start, passes for the lead, crashes and the finish. | Lab |
| FB-20 | The cars run at their pace on screen (some 20–36 seconds for each 100 increments of lap with the cars' top speed), so a race on the long tracks runs about two hours plus its breaks and qualifying, before the bet, about fifty minutes. **The length is not a requirement** (docs/SPORTS-TV.md): it can run as long as a real race broadcast, over the top for what is a weighted coin flip. The gaps on screen are real seconds. Nobody has to watch it all: play a table and the ticket settles after it, as before. | Auto (pace) |
| FB-21 | A race settled while you were away (at a table) picks up, when you come back to the set, just before the chequered flag: the flag, the podium, the result. | Auto · Game |

## Decided

- 24 cars (the 12 in the Book was a stub).
- A pass held up slows both cars (+1 each); a pass made with the thwart lost brings you and your attacker even with the
  car you were attacking.
- Packs are not forced by a test; the report shows them and the mechanics are tuned from it.
- Crashes only in a tight spot, by a several-factor chance on any pass or thwart roll; drivers never choose contact and
  make room early.
- Lapped cars race the leader like any other car.
- No marker for your driver: the field's names are readable, as on a casino's TV.
- Drivers in helmets; no recognisable faces, drivers or crowd.
- Bets: to win, a podium, the top 10, each priced from qualifying; none at even money or less.
- Qualifying before the bet, a commercial after each driver, completed during a commercial once you bet.
- The director always has the leader's last lap and the chequered flag; the podium at the end.
- About half a minute a lap, some 50 minutes a race; an odds board to bet from.
- Aggression hidden: not on screen and not in the odds.
- Commercial breaks under the caution.
- Static, composed camera work by default; chase cameras for tense moments and replays
- Cameras framed on the road, close ones up looking down, the gantry at the flag; action cuts ahead of the action, held by it..
- Lane changes and passes drift; cars rotate only with the bends.

## As built: the numbers the report shows

**On the long tracks** (300–358 increments a lap, 2 races a track): the cars at their old speed on screen, so a lap takes about 100–120 seconds and a race about two hours on screen (plus its breaks); qualifying, a flying lap each, about 50 minutes. The field strings out round the longer lap (the median gap between cars about 8–10 increments, where on the 100-increment lap it was 2–4, the whole field then filling the lap), so there are fewer passes: about 55–160 a race (Lakeside and Sunset fewest, Paradise most); crashes about 0–1 a race; stops about 4.9–5.5 a car (tyres wear more over the longer lap). The race rules were not retuned. The numbers below are from the 100-increment lap.

With the tuner's defaults, 30 races (`npm run report:fastcar 30`): about 350 passes and 38 lead changes a race; about
one crash a race; stops every 19–26 laps, about 4 a car; the field together early (2 packs at lap 10) and strung out by
the end (7 at lap 95) as fights and stops separate it, the biggest pack about 13 cars at half distance. By aggression
(cautious / middling / aggressive): average finish 13.6 / 10.6 / 10.6; passes 11.5 / 14.8 / 19.5; laps between stops
24.0 / 22.3 / 20.7. The broadcast: about 90–95% static camera time; 15–20 replays a race.

**The cameras and the cuts** (10 races, two a track): about 83% of the race on static cameras (10% of it the close
ones of FB-27), 4% on the chase cameras. Before, 3 action cuts in 100 had their action in the shot (the cut came the
beat after it); now every one is on air before it, 1.2 seconds ahead on average, and stays 1.3 after.

**Lead changes** are changes of 1st place (the race leader), counted three ways (10 races): the front of the order
flipping at all, about 75 a race (half of them back within 7 seconds, two cars side by side); a clean change, the new
leader a length clear (what the report counts, and what the screen now shows), about 37 before the corner line and
**about 53 with it**; the leader at the line lap to lap (how IndyCar counts), about 22 before, from about 15 different
leaders.

With the corner line (30 races): 52.8 lead changes a race — 15.0 in laps 1–25, 9.8 in 26–50, 13.1 in 51–75, 14.5 in
76–100. Why: the leader in or just out of the pits 0.8; taken coming out of a stop 0.6; a crash 0.0; a pass 12.8; gained
through the corners or the leader held up in a fight 38.4. Pit stops 88.8 a race (4.3 a car, every 19–23 laps), so only
about 1.4 lead changes a race come from the stops: the field stops on much the same cadence. Lead changes are plentiful
without catch-up; the stops are not yet a strategy that swings the lead. Crashes about 2 a race (more fights in tight
spots with the wide entries). Average finish by aggression 10.1 / 10.8 / 10.6. About 32 seconds a lap, 53 minutes a race.

**The circuit**, with the driving physics (16 races a track, `npm run report:fastcar 16`):

| Track | Minutes | Passes | Lead changes (from the pits) | Stops a car | Crashes | Finish by aggression (cautious / middling / aggressive) |
| --- | --- | --- | --- | --- | --- | --- |
| Paradise | 38.6 | 196 | 21.3 (3.6) | 4.21 | 0.9 | 11.8 / 11.0 / 12.3 |
| Sunset | 36.2 | 185 | 20.8 (6.3) | 4.45 | 0.0 | 12.5 / 12.0 / 13.0 |
| Neon | 39.0 | 151 | 17.6 (3.5) | 4.24 | 1.1 | 12.1 / 10.9 / 11.5 |
| Lakeside | 39.7 | 141 | 17.3 (4.3) | 4.18 | 0.7 | 12.7 / 11.8 / 10.9 |
| Canyon | 37.5 | 177 | 23.7 (5.1) | 4.15 | 1.2 | 12.0 / 11.8 / 10.6 |

Through each of Paradise's corners alone (beats, 3 before it to 6 after), held on the inside lane / the middle / the
outside / the driver's own line: Turn 1 5.6 / 6.6 / 8.0 / **5.4**; Turn 2 (a 20° kink) 5.4 / 4.7 / 7.0 / **4.6**;
the hairpin 5.7 / 6.3 / 7.4 / **5.6**; Turn 4 5.4 / 4.9 / 6.6 / **4.7**; the Carousel 7.4 / 8.1 / 7.4 / **7.1** (round
the Carousel the outside's speed makes up its extra distance: as quick as the inside).

## Interpretations to confirm

1. **"1:1 means no bet"** read as: a bet that would pay even money or less is not offered. Say if the cut-off should
   be shorter (1:2) or longer.
2. **Qualifying**: one flying lap each, run in an order drawn from the seed; the pace shown against the provisional pole
   at a third and two thirds of the lap.
3. **Held up against a draft**: a drafter read right moves with the defender (+1 behind its +1), so it never falls back
   on it, but the fight still slows both.
4. **Pass and thwart, thwart but no pass**: all three held up (no one gains).
5. **No catching up**: the rubber band is gone. A leader clear of the pack is caught only by tyre fade and the stops;
   the tow (a slipstream for a car already close) is what holds packs together. Say if the tow is too much like catch-up.
6. **Time between attacks**: with a roll every beat a car is in reach, the lead changed hands about 160 times a race. A
   driver now sets up its next attack over 10 beats at middling aggression (6 aggressive, 14 cautious), in the draft
   meanwhile, and defenders read a little better than the guess alone (read edge 0.65): about 32 lead changes.
7. **Tight spot**: all lanes but two taken by the cars round the fight, never fewer than three. With a third of the lap
   at five lanes, that is three lanes there and five on the wide parts.
8. **Caution**: one lap, everyone +2, gaps held; a commercial break in each one, after the crash and its replay.
9. **Pits**: driven in, stopped and driven out at the speed limit, a stop costs about a third of a lap (more than before, when cars jumped in and out). Fuel forces at least three. Pit stops now account for about 6 lead changes a race at Paradise (from about 3).
10. **The finish**: everyone else placed where they stand when the leader crosses the line.
11. **Track layout** in Stage 4 is a first design to the brief; names and lengths are open. In the drawing the front
    straight is stretched a little so the loop closes; the rules' lengths are exact.
12. **One bet or several**: up to the Book's tickets a game (docs/SPORTS-TV.md, SB-4), any drivers and bets, placed
    together before the race. The podium's and the winnings' places are tuned (3 and 10 unless changed).
13. **Form**: a driver's form moves with results (a podium +1, the back half of the field −1, between −2 and +2), so
    qualifying and the odds drift race to race.
14. **Aggression's benefit and cost**: pushing through the corners (a few percent of corner speed) and attacking more
    often, with a small edge on the read; paid for in tyre wear from pushing and fighting, so earlier fade and more stops.
16. **The corner line**: "brake into the turn, outside to inside to outside; having to take it tighter wears the tyres
    more and holds the car at its minimum speed longer, so the outside can be equal or faster" read as FR-15: speed by
    the line's radius, a wide entry widens the line, tight costs speed, wear and worse fade. Tuner: corner speed by
    radius, tyre wear on a tight line, fade on a tight line, wide entry.
18. **The circuit**: five tracks raced in turn, each event at the next; every race 100 laps ("the Paradise
    100"). Track names and shapes are a first design; say which to change, or whether the circuit should be a fixed
    season order shown somewhere.
22. **The physics of the line** replaces the earlier "corner speed by radius" rule (a power between speed and time, which faked it). Grip 1.4; the line runs 3 lanes out, starting 6 increments before a corner. Crashes needed a higher base chance (packs spread over fewer lanes on the same line, so fewer tight spots).
20. **Speed**: top speed 3.5 against corners of about 2 makes the braking and acceleration show; laps are shorter (about 24 s). Aggressive drivers finish about two places better on average; the late-braking edge is small and paid in tyres.
21. **The desk and the breaks**: "Paradise Sports" with two of the animals at the desk; breaks every five minutes, the desk every three and a half.
19. **The overlay**: the bar short and beside the running order, the order and the map down in the corner; the bar's
    leader is a number only (the order box names it).
17. **The leader on screen** is the called leader (a length clear), not whoever is a fraction ahead this second.
15. **The odds board** replaces the bet-type buttons: one table, every bet at once, so nothing is hidden behind a
    selector.
23. **Closer, not close**: "the cameras are further out than they need to be; don't come in too much, reframe" read as:
    the same camera spots, each one's picture refitted to its road (FB-7) rather than moved. The low trackside cameras
    still show their stretch as a band, lower in the picture now; say which of them should move nearer or lose part of
    their stretch.
24. **"Up looking down, close"** read as four turning cameras a track (FB-27): two towers, the grandstand's and the
    gantry's. Tower spots are a first pick (Paradise: Turn 1 and Turn 4); say which corners should have them.
25. **The photo** needs second within a car's length, and as the race runs that is rare (30 races at Sunset: the closest
    finish two lengths). The gantry shows every finish from above either way. *Photo finish within* in the tuner widens
    it; say if finishes themselves should be closer.
26. **Cutting ahead of the action** means the director is on a pass before it is made, as a live director could not be.
    Say if that reads as too knowing; at 0 the cut comes after, as it did.

## The hour, the tram and the skybridge

- **The hour through the race.** Sunset starts as the sun goes down into the sea and ends at night: the sky deepens,
  the stars come out, the city's windows come on and the land falls into the dark. Canyon starts in the middle of the
  day (the sun high, the sky pale) and the sun sets behind the mesas near the end. The others keep their hour
  (`hour()` in `js/ui/channels/fastcar.js`, from how far through the race it is).
- **Neon's tram.** A tram line runs round the city a street out from the road, on the outside of the loop, with its
  rails, the wire over them and its poles; a three-car tram, lit inside, runs round it all the time, in the background
  of the race.
- **Neon's skybridge.** A glazed walkway, lit inside, runs from a tower across the street, high over the road, into the
  main grandstand and on through it to a tower behind, on legs.
- **The country without the road.** `landscape()` draws a track's ground, sky, hour, trees and tram with no road,
  walls or stands, for the commercials; `courseView()` draws the course with no cars from anywhere.
