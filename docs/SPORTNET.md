# SportNet

The network on the Sports Book's sets (was the Stat Network, TV-21): a sports site for every league, drawn as the set
draws everything. Code: `js/sportnet.js` (what the pages say), `js/netstories.js` (the stories),
`js/ui/channels/sportnet.js` (the pages), `js/ui/netfont.js` (its type); the ledger in `js/run.js` (TV-23 section).

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/sportnet.mjs`);
**Lab** means `node tools/sportnet-shots.mjs out.png` (stills of every page, no browser); **Game** means use it at the Book.

## The screen

| ID | Requirement | Check |
| --- | --- | --- |
| SN-1 | **Finer picture, readable type.** SportNet draws at twice the broadcasts' resolution (320 × 240, `res: 2`: tv.js takes its resolution from the channel), still six greens under the tube's curve, scanlines, mask and bloom. Its type is a 5 × 7 face with lower case and descenders (`netfont.js`), not the broadcasts' 3 × 5 capitals; bold for headings. A replay on SportNet plays at the broadcast's own pixels (each two of the page's). | Auto (font) · Lab |
| SN-2 | **Used, not only watched.** The pointer on the glass is taken back through the tube's curve to the page's pixel: links light under it, a click follows them, the wheel scrolls. The remote's pad works too (◀ ▶ the page's tabs, ▲ ▼ a page of scrolling). | Auto (a click opens a game) · Game |
| SN-3 | **Getting there.** The remote's SportNet channel opens the front page on the set in view. The SportNet button on a game's remote opens that game's page (any sport, once it has a match); pressed again, back to the game. The masthead is always home, the sports bar each sport's page, a game page's Back where it was opened from. | Game |

## The pages

| ID | Requirement | Check |
| --- | --- | --- |
| SN-4 | **Home**: the game tracker (the day's games in every league, final, live or to come, each a card that opens its game) and the day's top stories across every sport: each game to come's preview and each result's recap, the leagues out of season told from their off-season, live games first. | Auto · Lab |
| SN-5 | **A sport** (team leagues): News (its stories and tracker), Scores (the week, day by day, a week back or on; every game final, live or upcoming, opening its game), Standings (W, L, PCT, GB, home, road, PF, PA, streak +n / -n; the playoff places above a cut line), Bracket (Kickball's playoffs as played; the other leagues play none, so theirs is the picture if the season ended today, marked so), Team stats (offense, defense, special teams; every column sorts, again to turn it round), Leaders (the sport's boards: Grid Iron passing, rushing, receiving, defense, kicking; the others their own), History (champions, runners-up and MVPs; titles; legends), Classics. The races and cards: News, Results, Standings (FastCar's points; each Prize Packing class; the beasts), History, Classics. | Auto (every page draws) · Lab |
| SN-6 | **A game.** Before it: the preview (the story, the two sides' records, places, home and road, for and against, streaks, their leaders). After it: Summary (the line score, the player of the game, the team numbers, the recap); Play by play (each quarter, half, inning or round summed up in a line, opened to its plays with a click: Grid Iron's every snap, the others' scoring plays); Players (each side's, in the leaders' columns); Highlights (the top plays, each at speed then in slow motion; the full game as it aired; each top play on its own). A player bar under a replay: back, and click along it to go there. | Auto · Lab |
| SN-7 | **Classics**: every great play the highlights library keeps for the sport (its classics and every team's best), best first, each to watch close up and slowed. | Lab · Game |

## What it reads

| ID | Requirement | Check |
| --- | --- | --- |
| SN-8 | **The ledger.** Every team-league game played (the day's early games, the slate nobody bet on, the days caught up, the Book's games) goes into SportNet's ledger by season, with what plays it again (a league game's seed and field; a Book game's match). The last two seasons are kept (IndexedDB history: `rollingparadise.league.net.*`). Every finished card or race on the Book, and each Prize Packing league night, goes into its events. The team leagues' players' numbers are kept by season too, so leaders and team stats are this season's (until a season has any, every game on record, said so on the page). | Auto |
| SN-9 | **Played again, the same.** A game page's box score, play by play and highlights come from playing the game again from what the ledger kept; a league game so played comes out with the score it was played to. Where one does not (a Grid Iron game of a season whose men have since changed), the page says so and the result stands. | Auto |
| SN-10 | **History and legends.** Each league's champions, runners-up and MVPs for the eight seasons before this one: the seasons played in this browser from Kickball's annals or the ledger's final table, the ones before written from the league's own seed and its sides' records (the same in every browser). Titles and legends are counted off them, and the stories name the defending champion, dynasties and legends. | Auto |
| SN-11 | **Stories.** Previews (opener, top-of-the-table clash, the champions in action, or a plain preview; head-to-head this season; streaks of three or more; a side's leader) and recaps (blowout, one-score game, shutout, upset by the table, or a win; first place, streaks run on or snapped), each kind several ways of saying it (text/en.js `net.story.*`). Off-season: the champion's season, last season's leaders, Grid Iron's comings and goings (its off-season is played: gridyear.js), the chasers and the rebuilders, a legend, the days to opening day. | Auto · Lab |

## Interpretations to confirm

1. **Brackets for leagues without playoffs.** Only Kickball plays playoffs (content/calendar.js). Grid Iron, Globall and DribbleHoops show the projected bracket (the top eight) and their champion is the top of the final table. Say if those leagues should play playoffs of their own.
2. **History before this browser** is written, not played (it is told, like the athletes' careers). Seasons played here replace it as they finish.
3. **Off-season growth** is real only for Grid Iron (its off-season ages, drafts and signs men). The other leagues keep their squads; their off-season stories come from last season.
4. **This season's numbers** start counting when this version first runs; until then the leaders and team stats read every game on record, and the standings for Globall, DribbleHoops and Grid Iron count the games from then on ("n games on record this season").
