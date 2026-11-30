# Fastcar 500

The Sports Book's open-wheel race, on the same TV as Prize Packing (docs/SPORTS-TV.md, Stage 1 holds for it unchanged):
24 cars, 100 laps of a road course, broadcast like an IndyCar race. Same 160×120 picture, same four colours, same CRT;
what changes is the event and how it is shown: a director cutting between cameras around the track, chase cams on the
lead pack, a running order and a track map on screen.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/fastcar.mjs`); **Lab**
means open `tv.html` and look; **Game** means play it in the Sports Book.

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
| 25 → 33 | Turn 2 sweeper | soft left | 7 | 6 7 7 8 9 9 10 |
| 33 → 41 | The Neck | straight, narrowing | 5 | 8 |
| 41 → 47 | Turn 3 hairpin | hard right | 5 | 3 4 6 7 8 |
| 47 → 67 | Back straight (pit lane alongside, 55 → 60) | straight | 7 | 20 |
| 67 → 74 | Turn 4 | hard left | 7 | 3 4 5 7 8 9 10 |
| 74 → 78 | Short straight | straight | 7 | 4 |
| 78 → 88 | The Carousel | soft right, long | 7 | 8 9 9 10 11 11 12 |
| 88 → 100 | Front straight | straight | 7 | 12 |

| ID | Requirement | Check |
| --- | --- | --- |
| FT-1 | The sections add up to 100 increments; every corner's middle lane is its share of the lap. | Auto |
| FT-2 | Corners are shorter on the inside: a hard corner at full width runs 3 on the inside lane to 10 on the outside; a soft corner closer together; a narrow section has fewer lanes and so a shorter outside. | Auto |
| FT-3 | Straights, hard and soft corners, both directions, and a narrowing (The Neck and Turn 3 at 5 lanes, lanes 6–7 closed). | Auto · Lab |
| FT-4 | The pit lane runs beside the back straight and covers 5 increments (1/20 of a lap) of it. | Auto |

## Stage 5 — The race

### The start

| ID | Requirement | Check |
| --- | --- | --- |
| FR-1 | 24 cars line up two by two in lanes 3 and 5: twelve rows, the pole on the line, each row 1 increment behind the one before, in qualifying order. | Auto |
| FR-2 | Qualifying sets the order (its rules to come; until then the grid is drawn from the race's seed). | Auto |
| FR-3 | The race is a run of **beats**. Every beat each car moves once, front of the field first. 100 laps; the first car across the line at the end of lap 100 wins, and the rest finish in the order they stand at that moment (cars out of the race after them, by laps run). | Auto |

### Moving and passing

Each car is **ahead of**, **behind** or **inline with** (level with, side by side) every other. A car **in reach** of
another is 1 or 2 increments behind it.

| Situation | Move |
| --- | --- |
| Open road (nobody in reach ahead) | **+2** |
| Catching up: open road and not the race leader | **+3** (rubber band) until it is in reach of the car ahead; it never passes by it |
| Lost ground (a failed pass) | **+1** |
| Passing (the defender read it wrong) | passer **+2**, the car being passed **+1** |
| Worn out (tyres or fuel spent) | **+1** until it pits |

A car with another in reach ahead must **attack** it. The attacker picks **inside**, **outside** (if there is still a
lane that side) or **draft** (stays in its lane, tucked in). The defender at the same time picks **cover inside**,
**cover outside** or **hold the line**.

| Attack | Defence wrong | Defence right |
| --- | --- | --- |
| Inside / outside | **Alongside**: the attacker comes inline with the defender, in the lane it picked | **Lost ground**: the attacker drops back level with the car behind it (even if that car failed a pass on it too); with nobody behind, a gap opens |
| Draft | **Slingshot**: the attacker comes inline on the open side | **Tucked in**: no gain, no loss; it stays where it is behind |

| ID | Requirement | Check |
| --- | --- | --- |
| FR-4 | Every move is one of the table's: +2, +3 catching up, +1 lost ground or worn, +2/+1 on a pass. | Auto |
| FR-5 | A car with another in reach ahead attacks it: inside, outside or draft against cover inside, cover outside or hold the line, resolved as in the table. Inside is only on offer while there is a lane inside it. | Auto |
| FR-6 | Inline with a car, an attacker carries on to the next car ahead with one option fewer: the side the inline car is on is closed. With nobody ahead in reach, it completes the pass and leads (that row, or the race). | Auto |
| FR-7 | **Pass and thwart**: a car attacked from behind while it attacks ahead rolls both at once. Pass and thwart: it comes inline ahead and its attacker drops back. Pass, but not thwart: all three come inline together. Thwart, but not pass: it drops back level with its own attacker, who is held. Neither: it drops back and its attacker comes alongside. | Auto |
| FR-8 | A failed pass on the front car of a pack lets that car go: it separates from the pack, and the gap is the catching up of FR-4. | Auto |
| FR-9 | **Corners**: a car on the inside lane through a corner gains on the cars not on it by the lane lengths alone, passing them without a roll; only a car in its own lane ahead has to be attacked. | Auto |
| FR-10 | **Packs**: lost ground opens gaps and the rubber band closes them, so over a race the field breaks into packs (cars each in reach of the next). By lap 50 most races have three or more packs. | Auto (spread) |
| FR-11 | **Driver AI**: each car makes for the inside lane into a corner and drifts out to the middle on the exit, unless a car is in the way. Attack and defence picks lean to the coming corner (inside before a corner, the draft on a straight), never always the same. | Auto (spread) |
| FR-12 | Lapped cars: the leader, catching a car a lap down, passes it as an attack that always succeeds (the lapped car yields). | Auto |

### Wear and pit stops

| ID | Requirement | Check |
| --- | --- | --- |
| FP-1 | Every car carries **fuel** (30 laps from full) and **tyres** (30 laps of driving from new). Each inside or outside attack (a lane change) wears the tyres extra, so a car that attacks a lot is down to about 25 laps a set. Drafting and the racing line do not. | Auto |
| FP-2 | With fuel or tyres spent the car is worn: +1 a beat, and it must pit the next time it reaches the pit lane. | Auto |
| FP-3 | A pit stop: one beat to stop, 3–5 beats for the crew (rolled each stop), one beat to rejoin. The car leaves the track at the pit entry (55) and rejoins at the exit (60), behind any car level with the exit. Fuel and tyres go back to full. | Auto |
| FP-4 | Pit AI: pits within a window before the fuel or tyres run out, earlier with worn tyres; prefers to pit under caution, or with the cars round it (to come out in the same order); a leader with a gap may run long. Over a race the stops fall off a fixed cadence. | Auto (spread) |
| FP-5 | Every car pits at least three times in 100 laps (fuel), barring a crash. | Auto |

### Crashes and cautions

| ID | Requirement | Check |
| --- | --- | --- |
| FC-1 | A crash can only come from a tangle: more cars inline than there are lanes there (three wide into The Neck, four wide anywhere), two cars resolving into the same lane and place, or a car squeezed off where lanes 6–7 close. Each tangle rolls a crash chance, higher on worn tyres and in hard corners. | Auto |
| FC-2 | Cars in a crash are out of the race and cannot win. A car right behind one in its lane may be collected (a roll). | Auto |
| FC-3 | A crash brings out the caution for one lap: no passing, no catching up, every car +2, the order and the gaps held. Pit stops go on. Green again on the next lap. | Auto |

### Fairness, the seed, and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| FS-1 | The same seed always runs the same race (watching and not watching agree). | Auto |
| FS-2 | The winner is drawn from the posted odds when the bet is placed; the race is then run to that winner. The drawn winner never crashes out. Over many races each driver wins about as often as the odds say (by default, as with Packing, the odds are the House's price and every driver's chance is even). | Auto |
| FS-3 | The bet is on a driver to win; the Book offers all 24 (the Book's field for Fastcar 500 goes from 12 to 24). | Auto · Game |
| FS-4 | Every number in Stages 4–5 is in the Gameplay tuner (Build → Tuner → Fastcar 500). | Auto (hovers) |

### The drivers

| ID | Requirement | Check |
| --- | --- | --- |
| FD-1 | 24 drivers in a roster (`js/content/drivers.js`), two to each of the twelve animals, each with a name, a car number, a livery and a career record (starts, wins, podiums) and form. | Auto |
| FD-2 | The odds lean to the front of the grid and to form, as Packing's lean to streaks; the record before the race is shown as it stood when the bet went on. | Auto |
| FD-3 | A settled race adds a start to everyone, a win to the winner and podiums to the top three, kept in this browser across runs. | Auto |

## Stage 6 — The broadcast

### The cars and the place

| ID | Requirement | Check |
| --- | --- | --- |
| FB-1 | Cars read as IndyCars at every size: the needle nose and front wing, four open wheels standing proud of a slim body, sidepods, the airbox over the driver's helmet, the rear wing on its struts. Wheels black, body light, so the four corners of the silhouette carry it when the car is a few pixels long. | Lab |
| FB-2 | Each car drawn from enough angles for every camera (from behind, three-quarter, side, three-quarter front, head on, both sides), in a few sizes by distance, 1-pixel black outline on the near sizes. | Lab |
| FB-3 | 24 liveries, no two alike, from patterns in the four colours (stripe, twin stripe, chevron, halves, checks, dots, sash, nose cone) on a light or dark body, with the number on the nose and sidepod. | Auto (cast) · Lab |
| FB-4 | Advertising on the cars (sidepods and rear wing, each car its sponsor), and round the track: wall boards, billboards, a bridge over the track, banners on the grandstands, from the same brands as the commercial breaks. | Lab |
| FB-5 | The place: the road with its lane marks, kerbs on the corners, walls, run-off, grandstands and bleachers full of animal crowds, the pit lane and garages, and land beyond (trees, hills, a skyline) that tells the cameras apart. | Lab |
| FB-6 | Drivers wear helmets marked for their animal; their animal heads show out of the car (the winner climbing out), in the pit crews, the crowd and the booth. | Lab |

### Cameras and the director

| ID | Requirement | Check |
| --- | --- | --- |
| FB-7 | **Static cameras** stationed round the track at different heights and angles: high over the start line; on Turn 1 looking at the cars coming at it, then watching them away; low on the wall at the chute, panning with them; high over the hairpin; wide and high on the back straight with the land behind; in the pit lane; outside Turn 4 looking in; in the infield at the Carousel. | Lab |
| FB-8 | **Chase cameras** follow a pack: from behind, and alongside, panning with the cars. | Lab |
| FB-9 | The director stays on the lead pack by default, handing it from static camera to static camera as the pack comes past and to a chase camera on the straights. | Auto (shot log) · Lab |
| FB-10 | It cuts to action elsewhere: a crash, a lead change, packs coming together, a leader's pit stop, the start and restarts; unless something is happening in the lead pack at the same time, which wins. So not every moment of the race is seen, but action is. | Auto (shot log) |
| FB-11 | Shots last long enough to read (no cut within 2 seconds of the last, a held shot moved on after about 8), and the picture moves between beats smoothly: cars glide, they do not jump a cell at a time. | Auto (shot log) · Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| FB-12 | The status bar at the bottom: lap (*42/100*), the leader, the gap to second in seconds (*+1.4s*), and under it the latest play-by-play: "*#7 Name* passes *#12* on the inside", "*#7* pits: 4.1s", "Caution: *#3* and *#18* crash in Turn 4", "Green flag", "*#7 Name* wins". | Auto (messages) · Lab |
| FB-13 | The running order in the bottom right, standing up above the status bar: four drivers at a time (position, number, name), turning over through all 24. A car in the pits or out is marked. | Lab |
| FB-14 | Above the running order, the track from above: every car a dot with its number; the leader, cars in the pits and the caution shown by symbol. | Lab |
| FB-15 | Your driver is marked wherever they appear: the order, the map, the play-by-play. | Lab |
| FB-16 | Before the race: the grid at the line, a commercial break, the field shown down the grid, then the green flag. At the end: the chequered flag, the winner, the result. | Auto (order) · Lab |
| FB-17 | The crowd stands and the announcers react on the start, passes for the lead, crashes and the finish. | Lab |
| FB-18 | The race at pace 1 runs about 4 screen seconds a lap (under 7 minutes for 100 laps, plus cautions); the gaps on screen are race seconds (a lap is 70). | Auto |

## Interpretations to confirm

These were read one way to make the rules testable; each is a tuner number, a table cell or a line to change.

1. **24 cars, 4 at a time.** You said 24 cars and an order list "4 of 12 at a time". Read as 24 cars, shown four at a
   time and cycling through all 24 (six pages). The Book's field for Fastcar 500 is 12 today and goes to 24.
2. **Rows and reach.** "Behind" needed a distance: a car is in reach (must attack) when 1 or 2 increments behind. The grid
   rows are 1 increment apart, so the race opens with attacks straight away.
3. **Pass moves.** "Pass is one driver +2, the in front +1" read as: a successful pass closes the gap by one (passer +2,
   passed car +1), which brings a car one behind alongside. A completed pass from alongside is the same moves again.
4. **Losing ground.** Taken literally: a failed inside or outside pass leaves the attacker level with the car behind it,
   even when that car also failed. A failed draft costs nothing.
5. **What the defender picks.** The same three-way guess as Packing: cover inside, cover outside, hold the line, against
   inside, outside, draft. A right read on a draft is "tucked in", not lost ground.
6. **Rubber band.** Read as: a car with open road ahead, not leading the race, moves +3 until it is back in reach of the
   car ahead, and never uses it to pass. "Up to the leader" read as: it can catch, but not overtake.
7. **Thwart but no pass, and neither.** You gave two of the four outcomes of attacking and defending at once; the other
   two (FR-7) follow from the single rules.
8. **Inside corners passing extra drivers.** Done by geometry: the inside lane is shorter, so a car on it gains on cars
   in other lanes without a roll. Only the car in its own lane blocks it.
9. **Crashes.** "If resolutions get complex" made concrete as the tangles in FC-1. Lanes 6–7 closing at The Neck is the
   track's natural trouble spot.
10. **Caution.** One lap, everyone +2, gaps held (you said no catching up, so the field is not bunched as a real caution
    would). Commercial breaks: before the race only, unless you want one during each caution, as real broadcasts do.
11. **Pits.** The pit lane is beside the back straight covering 5 increments; a stop takes 5–7 beats where the track
    takes about 2.5, so it costs roughly 5–9 increments, a few places in a pack. Fuel forces at least three stops.
12. **Lapped cars** yield to the leader (FR-12). Not in your notes; say if they should fight.
13. **The finish.** Everyone else is placed where they stand when the leader crosses the line, rather than finishing
    their lap.
14. **Your driver marked** (FB-15) is an addition: with 24 cars and a director following the leaders, the bettor needs
    to find their car.
15. **Drivers are animals**, like everyone else in the building, seen in helmets in the car.
16. **Track layout** in Stage 4 is a first design to the brief (straights, hard and soft corners, a narrowing); names
    and lengths are open.
