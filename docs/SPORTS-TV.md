# Sports Book TVs and Prize Packing

Match monitoring for the Sports Book: a TV per sport on the Book's wall. It is off until you bet on that sport; then it
turns on and shows the game you bet on. Stay and watch it through, or leave and play a table instead: the game goes on
either way, and a ticket settles when its game ends (on screen, or while you are at the table).

The first game built for the screen is **Prize Packing**, played as Olympic-style wrestling. The other sports get the TV
and a test card until their games are built.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/packing.mjs`);
**Lab** means open `tv.html` (the TV lab, served with `npm start`) and look; **Game** means play it in the Sports Book.

## Stage 1 — The screen

| ID | Requirement | Check |
| --- | --- | --- |
| TV-1 | The Sports Book wall holds one TV per sport on offer that floor, labelled with the sport and its line, the bet buttons under it. | Game |
| TV-2 | The TV is a monitor: a bezel around curved glass. Off, the glass is dark with a reflection on it and nothing behind. | Lab: power off |
| TV-3 | Placing a bet turns that TV on: a CRT switch-on (a line that opens to the full picture), then the picture glows. | Lab: power on · Game |
| TV-4 | The picture runs through a CRT pass: scanlines, a shadow mask, barrel curve, vignette, flicker and bloom. | Lab: toggle CRT |
| TV-5 | A lit screen glows onto the wall around it, in the picture's colour, brighter as the picture brightens. | Lab · Game |
| TV-6 | The scene uses four colours only: white tint, evergreen, shade evergreen, black. White and black never reach pure white or black. | Auto (palette) · Lab |
| TV-7 | Without WebGL the TV still plays (the pixel picture scaled up with CSS scanlines). | Lab: `?gl=0` |
| TV-8 | A sport with no game built yet shows a test card when bet on. | Game |
| TV-9 | The match is live: leave the Book and come back and it has moved on by the time you were away. | Game |
| TV-10 | Watch a match to its end and the ticket settles there and then (paid in, or marked lost). Leave, and it settles after your next table as before. Never twice. | Auto · Game |

## Stage 2 — Prize Packing rules

A match is a run of **shoots**. One wrestler attacks, the other defends. Each picks one of four moves.

| Depth | Offense picks | Defense picks | Defense right | Defense wrong |
| --- | --- | --- | --- | --- |
| Neutral | Grab waist (wrap round the back), Grab leg, Grab head, Grab arm | Protect waist, Protect leg, Protect head, Protect arm | **Blocked**; the wrestlers swap roles | **Takedown** to that grip (T1); the attacker is in control |
| T1 (standing, in control) | Suplex, Headlock, Wrist hold, Knee grab | Break the suplex / headlock / wrist hold / knee grab | **Escape**: the attacker scores the grip's points; the escaper attacks next | **T2**: further down, still in control |
| T2 (going down) | Arching suplex slam, Headlock squeeze, Arm bar, Leg submission | Break the slam / squeeze / arm bar / leg submission | **Escape**: the attacker scores the deeper points; the escaper attacks next | **Pinned (T3)**: on the mat on their back, fighting the pin; the match ends |

| ID | Requirement | Check |
| --- | --- | --- |
| PP-1 | Four offense and four defense moves at each depth, each defense matching one offense move. | Auto |
| PP-2 | A right guess at neutral blocks the shoot and the other wrestler attacks next. | Auto |
| PP-3 | A wrong guess at neutral takes them down into the grip that was picked; the attacker stays on offense. | Auto |
| PP-4 | From a grip, the four T1 moves; a right guess escapes, scores for the attacker, and the escaper attacks next. | Auto |
| PP-5 | Three wrong guesses in a row (neutral, T1, T2) pin the defender and end the match at once. | Auto |
| PP-6 | 3 rounds of 20 shoots. With no pin, the higher score wins. Tied: the higher-value move, then the last to score, then the referee's call. | Auto |
| PP-7 | A lead of the technical-superiority margin ends the match early. | Auto |
| PP-8 | The same seed always plays the same match (watching and not watching agree). | Auto |
| PP-9 | The winner is drawn from the posted odds when the bet is placed; the match is then played out to that winner. Over many matches each wrestler wins about as often as their odds say. | Auto |
| PP-10 | Every number above is in the Gameplay tuner (Build → Tuner → Prize Packing). | Auto (hovers) |

Scoring follows freestyle: a takedown held until the escape is worth 2, one taken to danger (T2) is worth 4, a pin ends
it. Read chances (how often defense guesses right) are tuned per depth so pins are possible but not routine.

## Stage 3 — The broadcast

| ID | Requirement | Check |
| --- | --- | --- |
| BC-1 | Layers, front to back: the front crowd and the front of the mat platform; the mat with both wrestlers and the referee; the announcers' desk and the back crowd. | Lab |
| BC-2 | Low resolution and pixelated, but each state reads apart (stance, each grip, each hold, each pin) and it reads as wrestling between people. | Lab: step every beat |
| BC-3 | Before the match: the clock reads 2:00, both names show, "Match starts shortly"; crowd, announcers and the referee in place; the wrestlers at the edge of the mat by their chair and water bottle. | Lab |
| BC-4 | Then a commercial break, then the wrestlers walk out, shake hands and start. | Auto (order) · Lab |
| BC-5 | Nobody is ever still: every actor has a moving idle for every stage (stance, grips, holds, the pin fight, corners, the desk, the stands). | Lab |
| BC-6 | A shoot holds its idle a varied time before it resolves: some quick, some wriggled out. Never the same 10 seconds. | Auto (spread) |
| BC-7 | Transitions between poses animate in a few low-res frames, not a cut. | Lab |
| BC-8 | The referee follows the action and signals takedowns, escapes, blocks and the pin; raises the winner's arm. | Lab |
| BC-9 | The crowd cheers and the announcers react on takedowns, escapes, and the pin. | Lab |
| BC-10 | The overlay at the bottom: names, scores, round and clock (2:00 a round, counting down a shoot at a time), and the call: "*Name* executes *move*" or "*Name* escapes *move*". | Auto (messages) · Lab |
| BC-11 | Between rounds the wrestlers go back to their chairs; at the end, the result and how it was won. | Lab |

## Interpretations to confirm

These were read one way to get something on screen; each is a tuner number or a single line to change.

1. **The clock.** 20 shoots of 10 seconds is 3:20, but the clock was asked to start at 2:00. Each round starts at
   2:00 and each shoot takes 6 clock seconds (round clock ÷ shoots).
2. **Who scores on an escape.** Read as the attacker scoring for the takedown they held (2 from a grip, 4 from a hold),
   with the escaper attacking next.
3. **Choice of hold.** From any grip all four T1 holds can be tried, and from any hold all four T2 finishes, so each
   depth is the same four-way guess. To tie holds to grips (suplex only from the waist), set *Holds follow the grip*.
4. **The tie-break** follows the Olympic criteria (highest-value move, then last to score); the referee calls a 0–0.
5. **Rounds 3 × 20 shoots** as asked; the Olympics use 2 × 3:00.

## References

- Mat layout (12 m square, 7 m circle with a 1 m centre circle, orange passivity zone, red and blue corners), scoring and
  the fall signal (whistle and a slap of the mat): Wrestling Canada's spectator guide, wrestling.ca/spectator-guide.
- Venue and corners (wrestlers report to their corner and return there between periods): NBC's Wrestling 101: venue.
- Look: four-colour green handheld palettes, 1-pixel black outlines on sprites about 20 pixels tall.
