# Fastcar 500

The Sports Book's open-wheel race, on the same TV as Prize Packing (docs/SPORTS-TV.md; Stage 1 holds for it, except
that this TV is on before the bet, showing qualifying): 24 cars, 100 laps of a road course, broadcast like an IndyCar
race. Same 160×120 picture, same four colours, same CRT; what changes is the event and how it is shown: qualifying to
watch before you bet, a director cutting between cameras around the track, chase cams on the lead pack, a running order
and a track map on screen, the podium at the end.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/fastcar.mjs`);
**Report** means the balance report prints it (`npm run report:fastcar`), to tune against rather than pass or fail;
**Lab** means open `tv.html` (Fastcar: qualifying / Fastcar: race) and look; **Game** means play it in the Sports Book.

Where it lives: the track in `js/sport/track.js`, the rules in `js/sport/fastcar.js`, the broadcast and the director in
`js/sport/fastcar-broadcast.js`, the pictures in `js/ui/channels/fastcar.js` (through `js/ui/pix3d.js`), the drivers in
`js/content/drivers.js`, the numbers in `js/content/tuning.js` (`fastcar`), the Book's side in `js/run.js`.

## Stage 4 — The track

A lap is **100 increments**, measured down the middle lane. The road is **7 lanes** wide at most, numbered 1–7 from the
right-hand edge (the inside of a right-hander is lane 1, of a left-hander lane 7). In a corner every lane has its own
length: at full width a hard corner runs 3 cells on the inside lane to 10 on the outside, so a car on the inside covers
it in a third of the moves. Progress is a car's place in the lap whatever its lane: crossing a corner's cells moves a
car through that corner's share of the 100 in proportion.

Mostly right-handers, run clockwise ("feel the excitement of right hand turns"):

| From → to | Section | Kind | Width | Lane lengths, inside → outside |
| --- | --- | --- | --- | --- |
| 0 → 12 | Front straight (start/finish line at 0, main grandstand) | straight | 7 | 12 |
| 12 → 19 | Turn 1 | hard right | 7 | 3 4 5 7 8 9 10 |
| 19 → 25 | The chute | straight | 7 | 6 |
| 25 → 33 | Turn 2 sweeper | soft left, narrowing | 5 | 6 7 8 9 10 |
| 33 → 41 | The Neck | straight | 5 | 8 |
| 41 → 47 | Turn 3 hairpin | hard right | 5 | 3 4 6 7 8 |
| 47 → 67 | Back straight (pit lane alongside, 55 → 60) | straight | 7 | 20 |
| 67 → 74 | Turn 4 | hard left, narrowing | 5 | 3 5 7 8 10 |
| 74 → 78 | Short straight | straight | 5 | 4 |
| 78 → 88 | The Carousel | soft right, long | 7 | 8 9 9 10 11 11 12 |
| 88 → 100 | Front straight | straight | 7 | 12 |

| ID | Requirement | Check |
| --- | --- | --- |
| FT-1 | The sections add up to 100 increments; every corner's middle lane is its share of the lap. | Auto |
| FT-2 | Corners are shorter on the inside: a hard corner at full width runs 3 on the inside lane to 10 on the outside; a soft corner closer together; a narrow section has fewer lanes and so a shorter outside. | Auto |
| FT-3 | Straights, hard and soft corners, both directions, and narrowings: a third of the lap at 5 lanes (Turn 2 through the hairpin, and Turn 4 with the short straight), lanes 6–7 closed. | Auto · Lab |
| FT-4 | The pit lane runs beside the back straight and covers 5 increments (1/20 of a lap) of it. | Auto |

## Stage 5 — Qualifying, before the bet

Qualifying is for show and for the grid: it is decided from the event's seed when the Book opens, and it plays out on
the TV before anyone bets.

| ID | Requirement | Check |
| --- | --- | --- |
| FQ-1 | Before a bet the Fastcar TV is on, showing qualifying: one car at a time alone on the track for a flying lap. Same track, cars, cameras and screen as the race; no other cars, no pit stops. | Lab · Game |
| FQ-2 | While a car is on its lap the status bar gives the driver, "Qualifying", and its pace against the provisional pole, plus or minus in seconds (*−0.3s*, *+0.8s*), updated through the lap; at the line, its time and the place it takes. | Auto (messages) · Lab |
| FQ-3 | The running order shows the session so far: drivers who have run, in order of their times, then those still to run, marked as such. | Lab |
| FQ-4 | A commercial break after each driver's lap. | Auto (order) · Lab |
| FQ-5 | Qualifying is set from the seed before it is shown: every driver's time and the order they run in. Watching it, or not, changes nothing. Its order is the grid (FR-1), and the odds the Book posts follow it (FD-2). | Auto |
| FQ-6 | You can watch the whole session, driver by driver, before betting. Placing a bet completes the rest of qualifying during a commercial, then the race build-up (FB-16). | Auto (order) · Game |

## Stage 6 — The race

### The start

| ID | Requirement | Check |
| --- | --- | --- |
| FR-1 | 24 cars line up two by two in lanes 3 and 5: twelve rows, the pole on the line, each row 1 increment behind the one before, in qualifying order. | Auto |
| FR-3 | The race is a run of **beats**. Every beat each car moves once, front of the field first. 100 laps; the first car across the line at the end of lap 100 wins, and the rest finish in the order they stand at that moment (cars out of the race after them, by laps run). | Auto |

### Moving and passing

Each car is **ahead of**, **behind** or **inline with** (level with, side by side) every other. A car **in reach** of
another is 1 or 2 increments behind it.

| Situation | Move |
| --- | --- |
| Open road (nobody in reach ahead) | **+2** |
| Catching up: open road and not the race leader | **+2½** (the rubber band, tuned to half a cell) until it is in reach of the car ahead; it never passes by it |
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
| FR-4 | Every move is one of the table's: +2, +2½ catching up, +2/+1 on a pass, +1/+1 held up, +1 worn. | Auto |
| FR-5 | A car with another in reach ahead attacks it: inside, outside or draft against cover inside, cover outside or hold the line, resolved as in the table. Inside or outside is only on offer when there is a free lane that side; boxed in, the draft is all there is and it is read. Between attacks it sits in the draft. | Auto |
| FR-6 | Inline with a car, an attacker carries on to the next car ahead with one option fewer: the side the inline car is on is closed. With nobody ahead in reach, it completes the pass and leads (that row, or the race). | Auto |
| FR-7 | **Pass and thwart**: a car attacked from behind while it attacks ahead rolls both at once. Pass and thwart: it comes inline with the car ahead, and its attacker is held up. Pass, but not thwart: it and its attacker both come even with the car it was attacking, three inline. Thwart, but not pass: all three are held up. Neither: it is held up, and its attacker comes alongside it. | Auto |
| FR-8 | **Gaps**: a fight slows the cars in it, so the car ahead of a fight, with nobody attacking it, pulls away and the pack splits there; the cars behind a fight close up on it. A split-off car with open road ahead catches up by the rubber band. | Auto |
| FR-9 | **Corners**: a car on the inside lane through a corner gains on the cars not on it by the lane lengths alone, passing them without a roll; only a car in its own lane ahead has to be attacked. | Auto |
| FR-10 | **Packs** (cars each in reach of the next) are not forced: the report prints how many packs there are lap by lap, and how big, and the mechanics are tuned from what it shows. | Report |
| FR-11 | **Driver AI**: each car makes for the inside lane into a corner and drifts out to the middle on the exit, unless a car is in the way. Attack and defence picks lean to the coming corner (inside before a corner, the draft on a straight), never always the same. | Auto (spread) |
| FR-12 | A lapped car is raced like any other car ahead: the leader catching it has to pass it by the same rules. | Auto |
| FR-13 | **Aggression**: every driver has their own (`aggr`, 0 … 1). An aggressive driver sets up its attacks sooner, attacks by changing lanes (inside, outside) more than by the draft, and has a small edge on the read against a more cautious driver: it passes more. The cost: every lane change in a fight wears its tyres, harder as they age, so it stops sooner and more often. Tuned so neither style wins on average (the report shows finish, passes and stops by aggression). | Auto · Report |

### Wear and pit stops

| ID | Requirement | Check |
| --- | --- | --- |
| FP-1 | Every car carries **fuel** (30 laps from full) and **tyres** (30 laps of driving from new). Each inside or outside attack or cover (a lane change) wears the tyres extra, and more the older they are, so an aggressive driver is down to about 23 laps a set and a cautious one about 25. Drafting and the racing line do not. | Auto |
| FP-2 | With fuel or tyres spent the car is worn: +1 a beat, and it must pit the next time it reaches the pit lane. | Auto |
| FP-3 | A pit stop: one beat to stop, 3–5 beats for the crew (rolled each stop), one beat to rejoin. The car leaves the track at the pit entry (55) and rejoins at the exit (60), behind any car level with the exit. Fuel and tyres go back to full. | Auto |
| FP-4 | Pit AI: pits within a window before the fuel or tyres run out, earlier with worn tyres; prefers to pit under caution, or with the cars round it (to come out in the same order); a leader with a gap may run long. Over a race the stops fall off a fixed cadence. | Auto (spread) |
| FP-5 | Every car pits at least three times in 100 laps (fuel), barring a crash. | Auto |

### Crashes and cautions

Crashes are rare. Drivers make room rather than collide: they move over early for a narrowing, and a pass that has no
room fails (held up) rather than making contact.

| ID | Requirement | Check |
| --- | --- | --- |
| FC-1 | No driver can choose to drive into another: a lane that is taken is never an option for a move, and a car that cannot fit backs off. | Auto |
| FC-2 | The AI makes room ahead of time: into every narrowing (Turn 2, Turn 4) it moves out of lanes 6–7 early, and it does not go three wide into one. | Auto |
| FC-3 | A crash is only possible in a **tight spot**: the lanes at that place full of the cars round it (all but two, and never fewer than three lanes taken; with every lane required, no race ever crashes). There, any pass or thwart roll can trigger a crash, by a chance built from several factors: how many cars are abreast, tyre wear, the corner (hard more than soft, straights least) and the narrowing. A car squeezed where its lane closes is a tight spot too. | Auto |
| FC-4 | Crashes stay uncommon: the report prints crashes per race (many races have none), and the factors are tuned from it. | Report |
| FC-5 | Cars in a crash are out of the race and cannot win. A car right behind one in its lane may be collected (a roll). | Auto |
| FC-6 | A crash brings out the caution for one lap: no passing, no catching up, every car +2, the order and the gaps held. Pit stops go on. Green again on the next lap. | Auto |

### Fairness, the seed, and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| FS-1 | The same seed always runs the same qualifying and race (watching and not watching agree). | Auto |
| FS-2 | Three bets on any driver, each with its own odds: **to win** (first), **a podium** (top 3) and **in the winnings** (top 10). The longer the shot, the bigger the payout. | Auto · Game |
| FS-3 | Where a driver is so short a price that a bet would pay even money or less (a front-row qualifier to finish in the top 10, say), that bet is not offered: the slip shows "no bet". | Auto |
| FS-4 | Whether the bet comes in is drawn from its posted odds when it is placed; the race is then run to a finishing order that agrees (the drawn winner, or the drawn finish of your driver, never crashes out unless the draw says they miss). Over many races each bet comes in about as often as its odds say (by default, as with Packing, the odds are the House's price, and every driver's chances are even). | Auto |
| FS-5 | The Book offers all 24 drivers (the stub's field of 12 goes to 24). | Auto · Game |
| FS-6 | Every number in Stages 4–6 is in the Gameplay tuner (Build → Tuner → Fastcar 500). | Auto (hovers) |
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
| FB-1 | Cars read as IndyCars at every size: the needle nose and front wing, four open wheels standing proud of a slim body, sidepods, the airbox over the driver's helmet, the rear wing on its struts. Wheels black, body light, so the four corners of the silhouette carry it when the car is a few pixels long. | Lab |
| FB-2 | Each car drawn from enough angles for every camera (from behind, three-quarter, side, three-quarter front, head on, both sides), in a few sizes by distance, 1-pixel black outline on the near sizes. | Lab |
| FB-3 | 24 liveries, no two alike, from patterns in the four colours (stripe, twin stripe, chevron, halves, checks, dots, sash, nose cone) on a light or dark body, with the number on the nose and sidepod. | Auto (cast) · Lab |
| FB-4 | Advertising on the cars (sidepods and rear wing, each car its sponsor), and round the track: wall boards, billboards, a bridge over the track, banners on the grandstands, from the same brands as the commercial breaks. | Lab |
| FB-5 | The place: the road with its lane marks, kerbs on the corners, walls, run-off, grandstands and bleachers full of crowd, the pit lane and garages, and land beyond (trees, hills, a skyline) that tells the cameras apart. | Lab |
| FB-6 | Nobody's face is seen: drivers in helmets (in the car and on the podium), the crowd a mass in the stands at TV distance, the pit crews in helmets. | Lab |

### Cameras and the director

| ID | Requirement | Check |
| --- | --- | --- |
| FB-7 | **Static cameras** stationed round the track at different heights and angles: high over the start line; on Turn 1 looking at the cars coming at it, then watching them away; low on the wall at the chute, panning with them; high over the hairpin; wide and high on the back straight with the land behind; in the pit lane; outside Turn 4 looking in; in the infield at the Carousel. | Lab |
| FB-8 | **Chase cameras** follow a pack: from behind, and alongside, panning with the cars. | Lab |
| FB-9 | The director stays on the lead pack by default, handing it from static camera to static camera as the pack comes past and to a chase camera on the straights. | Auto (shot log) · Lab |
| FB-10 | It cuts to action elsewhere: a crash, a lead change, packs coming together, a leader's pit stop, the start and restarts; unless something is happening in the lead pack at the same time, which wins. So not every moment of the race is seen, but action is. | Auto (shot log) |
| FB-11 | **The last lap is the leader's**: from the white flag the director follows the leader the whole lap, whatever happens elsewhere, and is on the line for the chequered flag. | Auto (shot log) |
| FB-12 | Shots last long enough to read: no cut within 2 seconds of the last (but a crash, the white flag or the chequered flag), a static camera takes the cars as they come into its stretch and hands them on as they leave it, a held shot is moved on after about 12. The picture moves between beats smoothly: cars glide, they do not jump a cell at a time. | Auto (shot log) · Lab |
| FB-13 | In qualifying the director follows the one car round, by the same static and chase cameras. | Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| FB-14 | The status bar at the bottom: lap (*42/100*), the leader, the gap to second in seconds (*+1.4s*), and under it the latest play-by-play: "*7 Name* passes *12* on the inside", "*7 Name* pits: 4.2s", "Caution: *3* & *18* crash in Turn 4", "Green flag", "White flag", "*7 Name* wins". Passes are called near the front (the top 10). | Auto (messages) · Lab |
| FB-15 | The running order in the bottom right, standing up above the status bar: four drivers at a time (position, number, name, readable), turning over through all 24. A car in the pits or out is marked. | Lab |
| FB-16 | Above the running order, the track from above: every car a dot, the four in the running order's box numbered (24 numbers do not fit 46 pixels); the leader a ring, cars in the pits hollow, the caution a flag. | Lab |
| FB-17 | The build-up, after the bet: a commercial (qualifying completes), the grid shown down the order, pre-race shots round the track and the cars on the line building to the start, then the green flag. | Auto (order) · Lab |
| FB-18 | The end: the chequered flag, then the podium with the top three (helmets on), then the result. | Auto (order) · Lab |
| FB-19 | The crowd stands on the start, passes for the lead, crashes and the finish. | Lab |
| FB-20 | The race is savoured, not rushed: about half a minute of footage a lap, some 50 minutes for 100 laps (qualifying, before the bet, about 20). The gaps on screen are real seconds. Nobody has to watch it all: play a table and the ticket settles after it, as before. | Auto |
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

## As built: the numbers the report shows

With the tuner's defaults, 30 races (`npm run report:fastcar 30`): about 380 passes and 32 lead changes a race; 0.7
crashes a race (about 40 fights a race in a tight spot), most races one or none; stops every 22–27 laps, 3 or 4 a car;
3–4 packs through the race, the biggest about 13 cars at half distance. By aggression (cautious / middling /
aggressive): average finish 11.8 / 12.4 / 11.1; passes 13 / 16 / 20; stops 3.3 / 3.9 / 4.0; laps between stops 25.1 /
24.2 / 23.3.

## Interpretations to confirm

1. **"1:1 means no bet"** read as: a bet that would pay even money or less is not offered. Say if the cut-off should
   be shorter (1:2) or longer.
2. **Qualifying**: one flying lap each, run in an order drawn from the seed; the pace shown against the provisional pole
   at a third and two thirds of the lap.
3. **Held up against a draft**: a drafter read right moves with the defender (+1 behind its +1), so it never falls back
   on it, but the fight still slows both.
4. **Pass and thwart, thwart but no pass**: all three held up (no one gains).
5. **Rubber band**: +2½ for a car with open road ahead, not the leader, until it is back in reach; never used to pass.
   At +3 the packs merge back into one or two.
6. **Time between attacks**: with a roll every beat a car is in reach, the lead changed hands about 160 times a race. A
   driver now sets up its next attack over 10 beats at middling aggression (6 aggressive, 14 cautious), in the draft
   meanwhile, and defenders read a little better than the guess alone (read edge 0.65): about 32 lead changes.
7. **Tight spot**: all lanes but two taken by the cars round the fight, never fewer than three. With a third of the lap
   at five lanes, that is three lanes there and five on the wide parts.
8. **Caution**: one lap, everyone +2, gaps held. Commercial breaks in the race: before it only, unless you want one in
   each caution.
9. **Pits**: a stop costs about 5–9 increments over staying out, a few places in a pack. Fuel forces at least three.
10. **The finish**: everyone else placed where they stand when the leader crosses the line.
11. **Track layout** in Stage 4 is a first design to the brief; names and lengths are open. In the drawing the front
    straight is stretched a little so the loop closes; the rules' lengths are exact.
12. **One bet or several**: one ticket per event, on one driver and one of the three bets.
13. **Form**: a driver's form moves with results (a podium +1, the back half of the field −1, between −2 and +2), so
    qualifying and the odds drift race to race.
14. **Aggression's benefit**: changing lanes in a fight is the cost; the benefit is attacking more often plus a small
    edge on the read against a more cautious driver (aggression edge 0.12). Without that edge aggression only lost
    places; with a big one it won every race. Driver aggression is not shown on screen or in the odds (yet).
15. **The odds board** replaces the bet-type buttons: one table, every bet at once, so nothing is hidden behind a
    selector.
