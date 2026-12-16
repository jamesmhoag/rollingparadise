# Build's sims: the play sim and the match sim

Two tools in **Build** (the menu's makers: *Play sim*, *Match sim*), each on a page of its own over Build. Grid Iron's
play sim first; the same utility is to be made for every sport.

Code: `js/sport/playlab.js` (the play sim's runs: the engine's call, the record, the broadcast's snap, the file),
`js/ui/playsim.js` (its page), `js/ui/matchsim.js` (the match sim), `js/ui/labkit.js` (what the two share: the page,
the clock, the transport, the file). The engine's hooks are in `js/sport/gridsim.js` (`ctx.log`, `ctx.trace`,
`ctx.absent`). Checks: `tests/playsim.mjs`.

| Id | Requirement | Where |
| --- | --- | --- |
| PS-1 | **A play from the playbook, run** [15 December]: any play (the ones drawn up in Build → Playbook, the book every team runs, the engine's own schemes) against any front (a family's own alignment, a drawn front, the book's fronts), either side as called or to a side, for any two teams' men, at any down, distance, yard line and hash. The engine's own call (`playSnap`, as a game makes it); a run is new rolls every time unless the seed is kept. *Sim it* on any play in the Playbook opens it. | `playlab.js` `runPlay`; `playmaker.js` |
| PS-2 | **The same engine, untouched**: the sim's hooks change nothing about a game's snap (same seed, same play). | `gridsim.js`; test |
| PS-3 | **Every roll shown**: each matchup roll (who engaged whom, the skill and trait each brought, the result, by how much, where it was) in a table to click to its moment, marked on the field in its result's colour; the engine's events (reads, timing, tackles, the throw) in a second table. | `ctx.log`; `playsim.js` |
| PS-4 | **The X's and O's at the engine's pace**: the offence O, the defence X, each where the engine had him every tenth of a second (eased between), so each moves at his own speed and agility; trails, contact, aims, reach. Full speed, slowed (½, ¼, a tenth), or a tenth at a time; paused on any frame; on to the next or last roll; zoom in following the ball. | `playsim.js` |
| PS-5 | **The bodies and the cameras are the same play**: *Bodies* lays each man's body over his X or O from overhead (his shoulders as wide as the engine has him, turned the way he goes or to the man he is in contact with, down laid out); off, only the X's and O's. The live view is the same record handed to the broadcast's own renderer as one snap, on the same clock, from any of its cameras (overhead, the broadcast's, the end zone's, the replays' chase and sideline, field level, the feet), with or without the broadcast's bar. | `playlab.js` `snapShow`; `channels/gridiron.js` (`skyCam`) |
| PS-6 | **Either side alone, or barebones**: any of the 22 off the field (presets: the offence alone, the defence alone against the passer, the lines, the skill men). A man off is no man at all: far off the field, pinned, in nobody's matchup; a block on him finds other work, a cover on him sits in the area he lined up over, a route of his is no read. The passer and a run's carrier are never left off. | `ctx.absent` |
| PS-7 | **Hover anyone, anywhere**: in either view, a man's whole state then (state, job, matchup, contact, place, speed, where he is steering, how far through reading the play, his rolls so far) and every attribute (his numbers, his four in each skill, his body and reach as the engine has them); click one to see only his rolls. | `playsim.js` |
| PS-8 | **Kept to share, then dumped**: one play sim and one match sim at a time; Save writes it as a JSON file (everything that made it, everything it recorded), Dump lets it go. | `playlab.js` `saveFile`; `matchsim.js` |
| PS-9 | **The men a game would put on** [15 December PM]: the play's personnel from the offence's depth chart (the fullback off the bench for 21, a second end for 12) and the front's package from the defence's (a nickel back, the goal line's extra linemen), as a game fills them (`gridiron.js` `lineupFor`, the same filling the game uses); the defence's places named by the package; each place's man named on its chip. A family's own alignment plays the 4-3. | `gridiron.js` `fillPlaces`, `lineupFor`; `playlab.js` `whoPlays` |
| PS-10 | **The engine's rings, seen and read** [15 December PM]: each man's body (the collision radius), reach at his pace, dive (a tackler's), look (a range all round him: the engine has no field of view), how far through his read, and how far round he can turn in half a second, as the engine recorded them every tenth; where they meet (bodies touching, a reach on a body). For the man hovered or picked and the men in his look, or everyone. Hover inside a man's reach for the readout: each ring's size and what makes it, and every man around him, how far, and which rings meet. The live view shows the broadcast's developer rings. | `gridsim.js` (`ringT`), `playlab.js` `ringsAt`, `aroundAt`; `playsim.js` |
| MS-1 | **A match of any two teams, as they stand** [15 December]: Grid Iron, Kickball, DribbleHoops or Globall; any two teams' current rosters, a favourite and a seed; played by the sport's engine and broadcast as the Book airs it, on a set with its own clock (speeds to 32×, next and last play). | `matchsim.js` |
| MS-2 | **The broadcast's parts switched off as it plays**: the live game is always on; at the line, between plays, replays, sideline stories, the build-up, breaks and cards, commercials can each be unticked at any moment, and the set plays on past them. Each part's total time, and the game's with the parts on. | `matchsim.js` `catOf` |
| MS-3 | **The whole game's timeline**: every segment where it falls, coloured by its part (a lane each), the parts switched off dimmed; the periods and the scores marked; hover for what a segment is, click to go there. | `matchsim.js` |

## Open questions

1. **The match sim's sports**: the four team sports so far; Prize Packing, FastCar and Beast Racing are wanted too (15 December PM).
2. **"Player v prop"** read as a man against the ball or a throw (the reads, the catch, the placement are rolls of their
   own in the table, at their place on the field). Say if a prop meant something else.
