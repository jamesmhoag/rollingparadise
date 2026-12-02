# Highlights for every sport

Requirements added on 1 December 2026, from the brief: *highlights are designated from a list of key moments set during
the simulation of the event, so each can be replayed by the rules of replay for that sport (most the same general
concept). The replays summarize the match: who won and how, and the key moments by either side. Whole plays, with the
close-up and slow-mo of the key event the lead-up enabled. A legacy reel of the best: many key moments close together, a
photo finish, a buzzer beater, a shoot-out, a shot from outside the box, a three in coverage, a dunk through two
defenders, shown as a Paradise Sports reel for that sport and as a montage as the broadcast comes back from commercial;
kept up to date with the best and newest. After a match, the results of today's games: no-hitters, grand slams,
walk-offs. Tell the tale the sim told: a comeback, a dominant performance, or a battle between two even sides. After
the broadcast: commercials, the Paradise Sports open, the sports desk, the replays from the broadcast on that screen, then
round to the day's highlights and back to the legacy reel, the anchors between in segments.*

The moments, the replay rules, the story, the recap and the legacy reel are `js/sport/highlights.js` (pure, tested by
`tests/highlights.mjs`); the pictures are `js/ui/channels/highlights.js`; the post-game show comes on from
`js/ui/channels/index.js` (`liveGame`). **Auto** means `npm test` checks it; **Lab** means look:
`node tools/tv-shots.mjs post <sport> out.png <seed>` draws every part of the post-game show after a finished game.

The match highlights (HL-10, HL-11) were added later on 1 December 2026, from the brief: *a match segment that
presents all the highlights of the game in order, in the match-view cameras, with slow-motion highlights of some of the
bigger scoring plays; shown during the end-game segments, and cycling for every sport in its pre-bet footage, FastCar,
Beast Racing and Prize Packing included.*

## The requirements

| ID | Requirement | Check |
| --- | --- | --- |
| HL-1 | **Moments come from the game as played.** Nothing is drawn for a highlight: every key moment is read off the game's own broadcast as the seed played it, so the replays are always the real result (`momentsOf(sport, show)`). A moment has a kind, whose it was (a side, or a runner), the start of its play (the lead-up), its key instant, the end of its play, a weight (what it did to the game) and tags (what made it special). | Auto |
| HL-2 | **Each sport's key moments.** Prize Packing: takedowns, slams (a pin hold put on: it goes up and lands), slam escapes, escapes from a hold, pins and submissions, the arm raised. FastCar: passes near the front that are on air, lead changes, crashes, the chequered flag (a photo finish tagged). Beast Racing: passes in the first four, lead changes, bumps, the wire (a photo tagged). Globall: goals (headers apart; a shot from outside the box tagged; a penalty in play tagged), corners (from the box filling, the kick from behind the taker), free kicks at a wall (the wall, the kick, where it went), bookings (the foul, the card, the foul again close up; a red tagged), easy misses (from close in or with the goal open), tackles, pokes and interceptions (tagged late in the last two minutes of a half), the last play, the deciding penalty of a shoot-out, the winners celebrating. Kickball: home runs (four runs a grand slam), runs scoring (the lead changing tagged), double plays, strikeouts, the final out (a walk-off, and a no-hitter, tagged). DribbleHoops: dunks and threes (a look covered, or marked: through traffic, tagged), steals, fast-break scores, blocks, the game winner (the basket that put the winner ahead for good in the last minute), the last play (a buzzer beater tagged). Every game has its decider: the finish (or the winner's last score, won on points), the flag, the wire, the final out, the goal that won it, the game winner or the last play. | Auto |
| HL-3 | **The rules of replay**, one for most kinds: the whole play at speed from its lead-up (to about two seconds after the moment), then the key instant close up (twice as close, framed on what is moving in the picture (Globall: on the ball, low in the window so the feet round it are in the middle: football is played with the feet), inside the sport's picture so a bar is never blown up; a cut or a pan holds the middle) and slowed to 0.4. A race's moment opens three seconds before it (five for the flag and the wire, slowed to 0.3). A strike three is the strike three alone, and a recap's strikeouts are cut together one after another. A celebration is not slowed. Each sport's channel marks the replay at speed (Replay, its own way); close up it is marked Slow mo, with the moment's name along the bottom (*Home run: Burien Pips*, *Photo finish: Big Tembo*). | Auto · Lab |
| HL-4 | **The story the game told** (`storyOf`): a **comeback** when the winner was behind by enough (2 goals, 3 runs, 10 points in DribbleHoops, 4 in Prize Packing; a race, from 5th or further back: FastCar from the grid, the pit stops shuffle the order); **dominant** when the winner won by a rout (3 goals, 6 runs, 16 points, 8 in Prize Packing) and was never far behind (a race: led 70% of the way and won clear); otherwise a **battle**. The desk tells it in those words, with the score. | Auto |
| HL-5 | **The recap** (`recapOf`): the decider always; the losing side's best moment if it had one that mattered; then the rest by what they mattered, no more than two of a lesser kind, never two whose plays overlap, inside about a minute of replays; strikeouts (three or more) cut together; the winners celebrating last; in the order they happened. | Auto |
| HL-6 | **The legacy reel**: the best moments ever aired, by sport, kept in this browser across runs. A moment's legacy score is its weight and what made it special (a photo finish, a buzzer beater, a grand slam, a walk-off, a shot from distance, a three in coverage or a dunk through traffic, a no-hitter, a late winner, a shoot-out, the decider of a comeback); 7 and up is kept. Each sport keeps its best 8 and its newest 4 past those, so the reel stays the best and the newest. With each moment is kept what it takes to play its game again (its seed and sides), not the pictures. Every finished game shown by the post-game show is offered to it, and every other game of the day the show reads. | Auto |
| HL-7 | **The legacy montage**: every sport's show before the bet (HL-11) and the post-game show come back from each commercial break on it: up to four of the best moments (this sport's, or every sport's while this one has fewer than two), each cut quick, close and slowed, a white flash between, then the network's name and *Paradise legacy*. With nothing kept yet there is no montage. | Auto · Lab |
| HL-8 | **The Paradise Sports post-game show.** When a game on the wall is over (its last picture held two seconds), the set stays on Paradise Sports: a commercial break; the open (the network's name swept on, the sport, *Postgame*); the desk (the two anchors, *Final* and the score on the screen between them): the result, then the story (HL-4); the game's **match highlights** (HL-10), the desk once in the middle of them; the desk again. Then round and round: a break and the legacy montage; the desk (*Around Paradise Sports today*); **today's results**, every game on the Book's wall finished today, its winner and score and what it is remembered for (no-hitter, walk-off, grand slam, photo, buzzer, shoot-out, comeback); the day's highlights (the best one or two moments of each other game, marked with its sport); the desk; this sport's legacy reel (marked Paradise legacy); the desk (*Back after the break*). A game settled while you were away picks up in the show when you come back. | Auto · Lab · Game |
| HL-9 | **The game so far, after a break** (every sport, as its broadcast comes back from a break in the game and before play): the game's own key moments so far shown again, marked Replay. Globall has it (docs/GLOBALL.md, GB-33: the goals so far, then the score update); the other sports to follow. | Auto (Globall) · Lab |
| HL-10 | **The match highlights**: a segment presenting every highlight of a game in the order it happened (`matchReelOf`, `matchSeg`). It opens on *Match highlights* and the result, and closes on *Final* and the result. Each play is shown at speed **in the match's own cameras** (the ones it was broadcast on, marked Replay), its call along the bar as it was made; plays that run into each other are one stretch. The bigger **scoring** plays are then shown again **slowed**: a goal or header, a home run, a run scoring two or taking the lead, a walk-off or grand slam, a dunk, a three, the game winner, a slam, a pin, a submission, a lead change, a crash, the flag, the wire, and any decider; six at most a game, the biggest first, in the replay's cameras (Prize Packing's far side, Globall's and Kickball's close cameras, DribbleHoops' at the rim) or, for a race (which has none), close up on the match camera; marked *Slow mo* with the play's name along the bottom. About two and a half minutes at most: past that, the plays that matter least go (the lesser kinds before the scoring ones, and of a kind there are many of, the one nearest another of its kind, so what is left is every kind of play the game had, spread through it); the decider, the last play and the celebration always stay. A result won by a finish reads *pinned* or *tapped to*. | Auto · Lab |
| HL-11 | **Highlights before the bet, every sport**: Prize Packing's, Globall's, Kickball's and DribbleHoops' studio shows, FastCar's qualifying and Beast Racing's paddock show each come back from every commercial break on the legacy montage, then the match highlights of a game (HL-10), then go on where they left off (the show's own clock stops while the highlights are on). The games cycle: this sport's games already finished today on the Book's wall, then two from around the league (two sides the seed picks; FastCar a race on the day's track, Beast Racing a race on another card), round and round. A game is read in the commercial break before its highlights, so the pause to read it falls in the commercials. | Auto · Lab · Game |

The desk itself (SPORTS-TV.md, BC-19): the announcers three-quarters on and turned to the camera, the tie forward, the
near arm from the outer shoulder down the side and onto the desk, the inner arm from the inner shoulder behind the
chest (the talker's gesturing to the other with it).

## Interpretations to confirm

1. **"Daily highlights"** read as the games on the Book's wall that have finished today (on this floor), every sport,
   not only the one on the set: Paradise Sports is the network. The league's other matches (the studio shows' clips)
   are not in it; say if they should be.
2. **The legacy reel's bar** is a score of 7 (a pin with its decider tag, a home run late, a grand slam, a goal from
   distance, a photo finish). Prize Packing reaches it only with a pin or a submission, so a match won on points
   leaves nothing there; the tag bonuses are in `TAG_BONUS` and the bar is `LEGACY_MIN`.
3. **The close-up** is the broadcast's own picture blown up twice, framed on where things are moving: no new camera
   was built for it. It finds the players and the ball well; on a camera that pans (the chase cameras, the gantry)
   it holds the middle of the picture, where that camera keeps its car.
4. **Coming back from commercial** is the breaks of the shows before the bet and the post-game show's. A live game's
   own breaks (between rounds, at half time) are left as they were: the montage would push the game's clock back.
5. **"A dunk through two defenders"** reads as a dunk with the look marked (the nearest defender within a step);
   the simulation does not count how many defenders were near.
6. **The match highlights replace the recap** in the post-game show (HL-8): every highlight in order, rather than the
   minute of the biggest. The recap's choice still gives the story's decider and the day's picks.
7. **"Some of the bigger scoring plays"** read as six slowed at most, the biggest first (a game with many baskets
   slows the six biggest, not every one); the scoring kinds are `SCORING` in `js/sport/highlights.js`.
8. **"Match view cameras"** read as the cameras the game was broadcast on, for the plays at speed; the slowed
   scoring plays use the replay's cameras where the sport has them, so each is seen a second way. A FastCar race
   before the bet takes about a second and a half to read (in the break before it).
