# A run's games (SIM)

How the leagues' games are played, kept and let go. A run is a floor: each floor is a new run of the calendar, five
runs make a Loop. The reasoning and the measurements are in the project doc `claude/sports-sim-memory-readout.md`.
`npm test` checks these in `tests/simday.mjs` and `tests/nosim.mjs`.

| ID | Rule | Where |
| --- | --- | --- |
| SIM-A | **One playing.** Every game is played by the full simulation, frame for frame, as if each frame were drawn: watched or not, early or late, the home league and the leagues abroad, the Prize Packing league's bouts. There is no quick or results-only playing. A game's result, numbers, page and highlights all come from that one playing. | `run.js` league plays, `playAbroad`, `fillDay`; `sport/work.js` `league` |
| SIM-B | **Everything as the floor opens.** The run's early games, the leagues abroad and the bouts are played as the run opens; the Book's games are played as their props are priced; the rest of the run's games are played straight after, on the other cores (Grid Iron's on the page, since its playing keeps its save). The Book takes no bet until all of them are played (`restPending`), so nothing is played after a ticket is bought. | `startDay`, `settleProps`, `dayRest`, `ui/dayrest.js`, `floor.js bookPanel` |
| SIM-C | **Derive, then let go.** As each game is played, everything it leaves is taken from it at once (`ui/channels/derive.js`): its SportNet page (box score, numbers, play by play, story) into the vault (`js/vault.js`, IndexedDB, read when wanted) as `page:<key>`; its plays offered to the library, each kept play's footage (its stretch of the broadcast, 13–82 KB) into the vault as `clip:<id>`; and the run's own cut of it (its broadcast cut to its match reel, recap, studio clips and best moments) for the run's TV (`js/today.js`). Then its full playing is let go. | `played1`, `derive.js` |
| SIM-D | **The Book's games stay whole.** A Book game's playing is held (`played.js`) until the game resolves, so its set shows it frame for frame. | `settleProps`, `played.js` |
| SIM-E | **Resolving off screen is the same.** A Book game resolves by its own playing whether it aired or not: a bet game when its broadcast ends (on screen or while you are at a table), an unbet game when the floor is left. Then it is derived and let go like any other. | `finishGame`, `closeSlate` |
| SIM-F | **Nothing played again, nothing made up.** The studio shows, the post-game round-up and the walk-outs cut from the run's cut games; SportNet's pages read the vault's pages, their highlights the kept plays' footage; the classics air from their footage. No game is played again for any of them (`RESIMS`, checked 0 by `tests/nosim.mjs`), and no show plays a game made up for it (the lab's seeded games, `ui/channels/labgame.js`, are for `tools/` and `tests/` only). | `highlights.js showOf/readGame/playOfLibrary`, `sportnet.js keptPage` |
| SIM-G | **N events a floor.** A floor's Book holds as many events as the floor has screens (`book.screens`, 5 to start). A Prize Packing card or a Beast Racing meet is one event, with every bet on it riding one broadcast. | `pickSlate` |
| SIM-H | **Rarest first.** Every sport on that run gets one event before any sport gets a second, the rarest first (`BOOK_RARITY`, or `book.rarity` in the tuner): FastCar, Grid Iron, Globall, DribbleHoops, Beast Racing, Prize Packing, Kickball. The slots left go to the sports with the most games left. Kickball gives way, even entirely. | `pickSlate` |
| SIM-I | **The Loop.** The calendar moves on a run on each floor after a run's first. DribbleHoops plays half a round a run (`pairs: 'halfround'`): every side plays 2 or 3 games each Loop and 45 over the season, never twice in a run. The game's text says run and Loop, never day or week. | `enterFloor`, `content/calendar.js`, `gamesToday`, `text/en.js` |
| SIM-J | **Bounded.** The library keeps a game's rec once, parses once while unchanged, and holds at most `GAMES_MAX` (240) games; a play let go takes its footage with it. The run's cut games are let go when the next run opens. A listener on the page lives only as long as its screen (`core.js listenWhile`). | `sport/highlights.js`, `today.js`, `core.js` |

## Known gaps
- Plays the library kept before footage was cut have none: they no longer air, and give way as new plays come in.
- FastCar and Beast Racing plays get their footage from the post-game show as their race airs or resolves.
- The commercials' station promo still says "all day" until `npm run reels` is run again.
- A run that ends on a floor leaves its unbet Book games to the next run's catch-up (Kickball and Globall catch up; Grid Iron and DribbleHoops do not).
- Existing browsers: the Prize Packing tournament now moves one stage a run, so a browser's tournament in progress starts afresh. DribbleHoops' current season continues on the new pairings.
