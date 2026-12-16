# The Sports Book, tickets and the broadcast around the game

Requirements added on 1 December 2026, from the brief: *a vig on multiple bets, and opposing bets that don't pay each
other off (the current Book is too Roller-friendly); the wager always visible, tickets drawn above it, kept in the
wallet's large fold, one ticket a sport holding up to three bets; the wall clears once you bet, and you check for winners
after; other people's tickets turn up in the corner; watch your game from the lounge and during a lounge match; hold a
screen up close; a pregame show; whether a game played off screen is the same game; celebrations, crowds leaving, a
bigger home win; a post-match stats sheet and a player of the game for every sport.* Then: answers to the first
questions, home and away records, a livelier studio desk, the cut to the match waiting for the end of the segment on
screen, and parlays (2 December).

These build on SPORTS-TV (TV-, SB-, BC-), HIGHLIGHTS (HL-) and each sport's own requirements. **Auto** means `npm test`
checks it (tests/book.mjs, tests/bookodds.mjs, tests/bookshow.mjs); **Lab** means `tv.html` or
`node tools/tv-shots.mjs post <sport> out.png`; **Game** means play it.

**Status (2 December 2026, on main).** Built: the prices (BK-1 … BK-5, BK-8: docs/BOOK.md), the tickets (TK-1 … TK-10,
BK-6, BK-7, parlays BK-9, the segment wait WV-4: docs/TICKETS.md), the lounge's screens and holding a TV up close (WV-1 …
WV-3), home and road (HA-1 … HA-3), the studio's wall of monitors and big screen (DK-1, DK-2; DK-3 on the post-game
desk; DK-4 a player's close-up when the pregame names them), the pregame (PG-1 … PG-6: the desk's storylines, the tale of
the tape, each side's key player warming up with their season, each side's last game, the anthem, then the game's own
opening with its commercials), the end of the game (PO-1 the camera holding back on the last of the action, PO-2 the
stands emptying from the edges, PO-3 a home win's longer celebration with the home fans staying), and the stats sheet
and player of the game in every post-game show (PO-4, PO-5, ST-1 … ST-6 including the races' laps led, cautions, pit
stops, fastest lap, time, margins and quarters; MV-1 … MV-7), with players' season stats (ST-7). All four studio shows now put their clips on the desk's big screen (DK-5); the pregame shows each key player's side
warming up on the field (Globall's walk-out, Kickball's fielders running out, DribbleHoops' tip) with the player named
under it, before the desk's close-up; Globall and Kickball end on a moving wide shot of the winners running together
and celebrating (2.5 s) before the close-ups, which run 5.5 s (8.5 s after a home win).

## How it works (read before changing it)

**A game off screen is the same game.** When a ticket goes on, the game is played once from its seed, in full (every
player, the ball, every play); the TV only draws it as a function of the moment. A minimised tab, another room or a
table bout means nobody drew the pictures; the result, the score and the stats are the same (SIM-1).

**The prices** are docs/BOOK.md's (on main).

**Kickball's home side is the second listed** (it kicks last, as the sim plays it); every other sport's is the first.

## Stage 1 — The Book's math (vig and parity)

| ID | Requirement | Check |
| --- | --- | --- |
| BK-1 … BK-5 | **Prices that mean it, parity, a margin, a tidy ladder, the House ahead.** See docs/BOOK.md on main: rounded the player's way; the House ahead on average, no bet over 1.15. | Auto |
| BK-6 | **Opposing bets never sit on one ticket.** All bets on a ticket must be able to land together (a side's win and its margin, yes; both sides' wins, no; Packing's round bets exclude each other; a beast to win and another to place, yes; two to win, no). The ticket refuses a pick that contradicts one on it, and says why. | Auto · Game |
| BK-7 | **Bets on a plain ticket pay on their own**, each at its own price; a second or third bet on the same side pays `stackVig` (5%) less, since those land together. | Auto |
| BK-8 | Every number is in the tuner (Sports Book), with a hover. | Auto |
| BK-9 | **Parlays.** One stake on legs across several games (as many as the wallet holds tickets) and up to three on each game, paying only if every leg lands, at the legs' prices multiplied (each leg after the first `parlayVig` less), rounded down the ladder. The price updates as each leg goes on. Legs on one game are priced as the least likely of them (their joint chance is never more), so a same-game parlay never pays over the odds. A parlay holds the slot of each sport it covers. | Auto · Game |

## Stage 2 — Tickets and the wallet

| ID | Requirement | Check |
| --- | --- | --- |
| TK-1 | **The wager is always on the wall.** Under every TV the odds board is always there, dim with nothing picked; picking a price draws a ticket above it with the bet on it (a parlay's legs are drawn along the top). | Game |
| TK-2 | **One ticket a game, up to three bets.** A game with a ticket on it takes no more (other games of the same sport each take their own); a plain ticket is one game, 1–3 bets (`book.maxBets`); the wallet's fold holds `tickets` (2–6 by wallet, in the Gear maker). | Auto · Game |
| TK-3 | **Committing makes the ticket.** Place: the stakes are paid and the ticket goes into the wallet's fold, listed along the top of every Book (each bet, its price, the stake, what it pays, *Starting* / *Live* / *Final: check it*). | Game |
| TK-4 | **The wall clears once you are in.** The board goes from under that set; the game's status and the ticket's stub stay. | Game |
| TK-5 | **Settle at the Book.** Nothing settles itself: a game finishes (watched, run out its length, or while you are at a table) and its ticket waits. *Check ticket*: a winner pays in, a loser is thrown out. | Auto · Game |
| TK-6 | **Never twice.** A ticket pays once. | Auto |
| TK-7 | **Tickets travel.** An unchecked ticket comes to the next floor (its games played out on the way) and is checked at any Book. Unchecked tickets left in the wallet when the run ends are lost. | Auto · Game |
| TK-8 | **Tickets turn up in the Dodgy Corner** (`SHADY.ticket`): a stranger's, on one of today's games, played out; it goes in the fold, takes no room in the fold, and is checked the same way. | Auto · Game |
| TK-9 | **Your lost tickets come back around.** A ticket given up (✕ on it) or lost at the run's end goes on the lost pile with its games and can turn up in a later corner, this run or another. | Auto |
| TK-10 | Found tickets are mostly losers: a winner `SHADY.ticketWin` of the time (about 1 in 6), staked a floor's minimum or two. | Auto · Card maker |
| TK-11 | **The wallet on the big board.** Every ticket held, from any game or floor, with *Check ticket* once over and ✕ to give it up; full, it says so, so there is always a way to make room. A finished game's unchecked ticket survives new games on the wall; a game gone voids its legs (stake back). | Auto · Game |

## Stage 3 — Watching anywhere

| ID | Requirement | Check |
| --- | --- | --- |
| WV-1 | **Screens in the lounge.** Three TVs over the bar: your tickets' games first (newest first), the rest of the wall on the spares, a switch under each. | Game |
| WV-2 | **And during a lounge match.** A bar bout keeps a screen in view in the corner of the table, playing on. | Game |
| WV-3 | **Hold a screen up close.** Left-click any TV (the Book, the lounge, a bar bout) and it lifts to fill 75% of the window's height (4:3, centred), playing on; right-click (anywhere), a click off it or Escape puts it back; a left click on the held set leaves it up. The pointer never turns into a magnifier. [changed 8 December] | Game |
| WV-4 | **The cut to the match waits for the segment.** A new ticket lets the set finish the segment it has on (a desk, a clip, a commercial, a lap), at most `cutWait` (20 s), then cuts to the match, whose clock starts there (*Starting* until then). | Auto · Game |
| WV-6 | **Nothing of a live game until it is over.** No replay, highlight or picture of a game not yet over plays anywhere but its own live broadcast: the pregame's warm-up is each side's walk-out from its last game, the studio shows and the post-game shows' day take only finished games, and a game joins the highlight sets and the legacy reel only once it is over. | Auto |
| SIM-1 | **Watched and unwatched are the same game.** | Auto |

## Stage 4 — The studio desk

| ID | Requirement | Check |
| --- | --- | --- |
| DK-1 | **A set, not curtains.** A light rig along the top with a lamp running along it, a wall of monitors (a scan, bars, the network's initials, a ticker), lit from above, and a floor catching their glow. Every desk that draws the studio wall has it. | Auto · Lab |
| DK-2 | **Bigger screens, and more of them.** The big screen between the anchors is twice the old one; the monitors round it. | Lab |
| DK-3 | **The screens show the sport.** On the post-game desk the big screen loops a play of the game being talked about. The studio shows' own desks too (Kickball, Globall, Prize Packing: `bigScreen`). | Auto · Lab |
| DK-4 | **A player close-up** on the big screen when the desk names a player (the pregame's key players: `portrait` in js/ui/channels/highlights.js). | Lab |
| DK-5 | **The screens follow the talk**: the desk's big screen loops the clip being talked about, the one just shown or the next. | Lab |

## Stage 5 — The pregame show

| ID | Requirement | Check |
| --- | --- | --- |
| PG-1 | **The desk sets up the game** (a game between two): who hosts whom, the records, home and road, streaks and form, with the two sides on the big screen. Nothing about the bet (BX-1). | Auto · Lab |
| PG-2 | **The tale of the tape**: each side's star (a bout: each packer) close up either side of the sides' codes, then record, home or road record, form and streak, side by side. | Auto · Lab |
| PG-3 | Key players warming up: each side's walk-out from its last game, the player close up in the corner, then the desk on them (`warmUp`). | Lab |
| PG-4 | Recent highlights of these sides: each side's last game, its best moment. | Lab |
| PG-5 | An anthem (`anthemCard`; DribbleHoops has its own in the building, DB-37). | Lab |
| PG-6 | Commercial breaks: the game's own opening follows the pregame, commercials first. | Auto |
| PG-7 | The races keep their own shows (qualifying, the paddock). | Auto |
| PG-8 | **Each side's numbers a game, ranked in the league** (`js/sport/preview.js`, `teamStatsCard`): a card of the two sides' numbers that matter in the sport side by side, each with the side's rank of the twelve (1st the best: the most goals, the fewest conceded), the better of the two bright. Globall: goals, conceded, shots, on target, tackles won, saves, clean sheets. Kickball: runs, runs allowed, hits, dingers, strikeouts rolled, struck out. DribbleHoops: points, points allowed, rebounds, assists, steals, threes. Grid Iron: points, points allowed, passing and rushing yards, sacks, interceptions, picks thrown. Each a game: the history leaned by this season (`teamLine`), points for and against from the record. **The desk says each side's superlatives**: its numbers in the league's top three, or last ("lead the league in tackles won: 33.5 a game", "have the league's fewest picks thrown"). | Auto · Lab |
| PG-9 | **The key matchups by position** (`matchupCard`): for each position the sport keeps (Globall's forwards, midfield, defence and goalkeepers; Kickball's kickers and rollers; DribbleHoops' guards, forwards and centres; Grid Iron's quarterbacks, running backs, receivers, defensive line, linebackers and secondary), each side's best player there by their line against the league's average at the position, with their rank among the league's regulars there; the three with the league's best in them, each the two players' portraits side by side, their numbers against the league's average. | Auto · Lab |
| PG-10 | **The top plays before the game**: each key player's best on record (their top ten, HL-6), and each side's best two this season (its top fifty), the less aired first, each with a title. | Auto · Lab |

## Stage 6 — Home and away

| ID | Requirement | Check |
| --- | --- | --- |
| HA-1 | **Home and road records** for Kickball, Globall and DribbleHoops sides, every match since (yours and the league's); the career records split a little in home's favour. | Auto |
| HA-2 | **Every game has a home side**; `book.homeEdge` (3 points) goes into its price. | Auto · Tuner |
| HA-3 | The board marks the home side (*@ home w–l*, *road w–l*), and the pregame shows the records that apply. | Auto · Game |

## Stage 7 — After the game

| ID | Requirement | Check |
| --- | --- | --- |
| PO-1 … PO-3 | The camera holding wide on the celebration first, the crowd leaving (the edges first, slower after a home win), a longer celebration after a home win. | Lab |
| PO-4 | **The stats sheet** in every post-game show, counted from the game as played. | Auto · Lab |
| PO-5 | **The player of the game** with their line. | Auto · Lab |
| PO-6 | **The box score** (`js/sport/boxscore.js`, `lineCard`): the score by period, each side a row with its badge and code, a column each period and the total lit (Globall's halves and extra time; Kickball's innings with hits and errors, an X for the home side's last half not needed; DribbleHoops' and Grid Iron's quarters and overtime; Prize Packing's rounds), counted from the game as played: the periods add up to the final score. | Auto · Lab |
| PO-7 | **The scoring summary** (`scoringCard`, pages of five): every score in order, its period and clock (Globall's minute, Kickball's half inning and outs, Grid Iron's quarter and clock), the side's badge, the scorer close up (the portrait every graphic uses, A-10) and named, what it was (a goal, a header, a penalty; a dinger and how many came in, a sac fly, a hit; a field goal and its length, a TD catch or run and its length with the extra point, a safety; a bout's moves), and the score after it, the side that scored lit. **DribbleHoops**, whose baskets come by the hundred, has **quarter by quarter** instead (each quarter's leading scorer for each side, close up with their points, and the score at its end) and **the game's flow** (the margin through the game as a line, each side's lead on its own half, the quarters marked, each side's biggest lead). | Auto · Lab |
| PO-8 | **Each side's badge** (`js/ui/badge.js`): a shield in the side's kit and pattern with its three letters, a roundel with its first letter when small; one place, so the teams' own logos replace it everywhere. | Lab |
| PO-9 | **Each side's players' lines** (`playersCard`), the winners first: the ones who did something, best first, in the sport's own columns (Globall's goals, assists, shots, on target, tackles, saves; Kickball's at bats, hits, home runs, RBI, walks, strikeouts; DribbleHoops' points, rebounds, assists, steals, field goals, threes; Grid Iron's passing, rushing, receiving, defence and kicking lines in words). | Auto · Lab |
| PO-10 | **The player of the game's best plays**: their top ten on record (HL-6), up to two, after their card. | Auto · Lab |

| ID | Sport | Match stats | Player of the game |
| --- | --- | --- | --- |
| ST-1 / MV-1 | Kickball | Runs, hits, home runs, walks, strikeouts, errors, innings | A roller (innings, pitches, strikeouts, walks, hits, ERA; a no-hitter) or a kicker (hits, RBI, home runs, walks; a multi-homer game) |
| ST-2 / MV-2 | DribbleHoops | Points, field goals, threes, points from three, free throws, rebounds, steals, turnovers, biggest lead, lead changes | Points, rebounds, assists, steals, FG; double- and triple-doubles, 30-point nights, 10 assists |
| ST-3 / MV-3 | Prize Packing | Score, takedowns, locks and grabs, holds, escapes, blocks | Takedowns, successful moves, escapes, how it was won |
| ST-4 / MV-4 | Globall | Score, shots, on target, possession, corners, fouls, cards, saves, penalties | Goals, assists, shots, key passes, tackles (a keeper: saves, clean sheet); a brace, a hat trick |
| ST-5, ST-6 | FastCar, Beast Racing | The first three, lead changes (FastCar: crashes). Laps led, cautions, pit stops, retirements and fastest lap (FastCar); time, margins and quarters (Beast Racing). | The winner, the leads they took, where they started; a photo finish |
| ST-7 | All | Season stats, every game played (yours and the league's), kept across runs (`seasonGame` in js/run.js). | A side's key players |

Added 2 December 2026, from the brief: *mid and end of game, players of the match with their visage next to their stats;
a comparison against like positions; and when their stats update in an interesting way (a record, a milestone).*

| ID | Requirement | Check |
| --- | --- | --- |
| MV-8 | **The player's face on the card**: the player of the game is shown with their own animal's head over their shirt (the side's light or dark, stripes or hoops) and number, beside their line (`playerFace` in `js/ui/channels/highlights.js`). | Auto · Lab |
| MV-9 | **Against their position**: where the sheet has the player's line (Globall, Kickball, DribbleHoops, Prize Packing), the card shows what their position is judged by, today and the league's average at that position a game (*Lg avg*: `js/sport/form.js`). | Auto |
| MV-10 | **Cards in the game** (live, in its stops: BC-22): when a player's day passes a mark (Globall: two, three, four goals, eight saves; Kickball: two or three home runs, three or four hits, four or six runs kicked in, eight or eleven strikeouts rolled; DribbleHoops: 20, 30, 40 points, five or seven threes, 18 rebounds, 14 assists; Prize Packing: three or five takedowns) their card comes up in the next stop long enough to read it (2.6 s), in place of the fans: four at most a game. Once, in the first such stop after half way, the **player of the half** so far. | Auto (`tests/highlights.mjs`) · Lab |



## Stage 8 — The broadcast is the game (added 3 December 2026)

From the brief: *the Sports Book's games mention the bet though nothing required it; they should not spend the screen
on anything that is not the game; the stats are presented as sportscasts present them, legible, and never with blank
space.*

| ID | Requirement | Check |
| --- | --- | --- |
| BX-1 | **No bet on air.** No game's broadcast, studio show, pregame or post-game show says anything of the bet: no prices, favourites, payouts or "bets open". The tale of the tape has no price row, the desk names no favourite; the studio shows close on what is coming up (*Kick-off coming up, live*); FastCar's grid is *set: lights out next*; Beast Racing's runner cards carry no odds, the infield board shows the race and its distance before the off, the close board in the paddock show is the field (number, name, career wins-places-shows), and the result card gives the margins, not what each place paid. The House's own commercials and promos in the breaks are untouched. | Auto · Lab |
| BX-2 | **Box scores as broadcasts print them.** The stats sheet opens on the line score: Grid Iron and DribbleHoops by quarter and T, Kickball by inning then R H E (the home half not needed an X), Globall by half (extra time E1 E2, the shootout P) and T; the winner's row lit. Then the team stats side by side under the sides' codes, the rows the line score already says left off. | Auto · Lab |
| BX-3 | **Never blank space.** Every stats graphic (the sheet, the tale of the tape, the player of the game, the day's results) fills the picture from its header band to its foot: spare height goes to the rows; a short sheet adds the game's leaders (a side's best lines, in the sheet's own figures); a long one is cut from its least important end. Every cell holds a figure: a period without a score is 0, never empty. No graphic builds up row by row from an empty card. | Auto · Lab |
| BX-4 | **Legible.** Figures in the light tones on the bands, the labels a step down; long labels in the short forms a broadcast uses (RUSH TD, REC YDS) before they are cut; `%` and brackets drawn in the TV's font. | Lab |

### As built (Stage 8)

- `js/sport/stats.js`: each team game's sheet carries `box` (`{ heads, rows, periods, covers }`), from the game's own
  lines (Globall's from its goals by half); every line adds up to the final score.
- `js/ui/channels/highlights.js`: `statsCard`, `mvpCard` and `resultsCard` redrawn on one layout (`fill`), with the
  line score (`boxRows`), the leaders (`leadersOf`) and the faces across the top (the tale of the tape, a bout's sheet).
  The day's results as a scoreboard: each game's sport and FINAL (or what it is remembered for), its two sides and
  scores, the winner lit; one game sits big, five tight.
- The words: `tv.pg.fav`, `tv.pg.even`, `tv.pg.row.price` and `tv.fc.betsOpen` gone; the studio shows' second line and
  the post-game show's last line now say what is coming up.
- The box score's own cards (`js/ui/channels/boxcards.js`: the score by period, the scoring summary, quarter by
  quarter, the players' lines, the pregame's numbers and matchups) on the same rule: their rows share the card to its
  foot, the scores shared evenly across the summary's pages, nothing built up from an empty card. With that score by
  period on air, the stats sheet leaves its own line score off.
- Check: `node tests/bookshow.mjs` (BX-1 … BX-3).


## Stage 9 — The 7 December list (the Book)

| ID | Requirement | Check |
| --- | --- | --- |
| BK-25 | **Grid Iron's line** [28]: the House guesses the score from what it knows before a snap (each side's points for and against a game from the records, its streak pulling them, a little for home), its margin the line. How sure it is (the games behind each record, how much they swing, how big a margin it is calling: the bigger, the less sure) only judges the line, never makes it: an unsure House pulls its line in toward even, and hangs it on the half point. Both sides priced even, the House's edge its margin. Grid Iron's board is **the line only**; its props (the parlays' legs) are still the played game's, "two truths and a lie" (BK-18), on the stats the booth's story is about (passing and rushing yards, sacks, picks, touchdowns). | Auto · Game |
| BK-26 | **A price that would swap a pick** [27] already in its tier is greyed but still a click; one that adds to the ticket stays bright. | Game |
| TK-12 | **The ticket stands up beside the set** [29, 30]: its bets one under another, wrapping rather than cut off, each with how it stands now (*Winning* or *Losing* on the score the set is showing, *Won* or *Lost* once over); Check and give-up on the Book beside it, not on the ticket; *Check all* for every finished ticket at once. | Game |
| TK-13 | **Hover a bet for what it rests on** [30]: the House's guess behind a Grid Iron line (its score, how sure); a prop's line and the average it was set from. | Game |
| TV-20 | **The remote** [26] under the big board's set: the channels (the game before or after on the board), pause and play, ten seconds back, back to live; in developer mode, on to the next segment, live or not. The game runs on whatever you watch. | Game |
| TV-21 | **The Stat Network** [31; changed 8 December]: a channel, not a page over the monitor. Once a Grid Iron game is over, the remote's *Stat Network* button tunes the set to it (*Back to the game* tunes back); its pages are the box score as fans know it (see GRIDIRON.md TV-21a). | Game |
| TV-23 | **SportNet** [10 December; replaces TV-21's Stat Network]: the network is a sports site for every league, on any game's set: home (the game tracker, the day's top stories), each sport's news, scores, standings, bracket, team stats, leaders, history and classics, and every game's page (preview; summary, play by play, players, highlights with slow motion and the full game). Drawn at twice the broadcasts' resolution in its own readable type, used with the pointer on the glass or the remote. The remote's SportNet channel opens the front page; the SportNet button on a game opens that game's page. Requirements: docs/SPORTNET.md (SN-1 … SN-11). | Auto (`tests/sportnet.mjs`) · Game |
| TV-22 | **A set held up close** [9 December]: 95% of the screen; the remote in the other hand (left of the set where there is room, else over its lower left corner: back ten, pause and play, back to live, the Stat Network); the ticket in the hand beside it with how each of its bets stands on the set now under the receipt, as the big board shows it (the floor's sets, the lounge's and the bout's alike). | Lab |
| TV-24 | **SportNet follows a live game** [15 December]: a Grid Iron game on a set has a Play by play tab on its SportNet page while it is live: the score and quarter now, then each quarter (the one being played first), its drives' plays in order, as far as the set has shown it (a play still running counts once it is over), read again every few seconds; flip between the game and SportNet on the remote. With the game on no set: a line saying to put it on one. | Game |
| TV-25 | **One remote, every channel** [15 December]: the remote in your hand with a set held up close is the same remote as the big board's (every game's channel, the rocker, Live, back ten, pause, SportNet, and a Book button for the big board on that game); every game on the board is a channel, live or still to start, whether or not a ticket rides on it (a game not bet on yet comes up with its board, to bet on). A set taken from a game to SportNet keeps the game it left, as the remote had it (paused, rewound, live): Back to the game, or any channel, takes it back there; changing channel from the held remote brings that game's set up instead (the lounge's screens too). | `ui/tv.js` (`back`), `ui/bookui.js` (`remoteEl`, `liftable`), `ui/floor.js` (the Book) | tests: browser |
| SL-15 | **Developer mode: dump the day's games** [15 December]: a Dump games button in the Book's developer row saves a file of every Book game of the day (live, starting, to come, over): its field, its match and, for a team game, its whole playing as its set shows it (Grid Iron's every play with its tracks, moves and links), to share for a look at what was watched. | Game |
| TV-20a | **The remote is a remote** [8 December PM]: a handset beside the set, on the big board and by the wall: the red Live button at the top, a numbered channel button for each sport on the wall (press one and that game's set comes up close; a dot on the ones you hold a ticket on), the channel rocker, back ten and pause, the Stat Network and its pad. | Game |
| TK-12a | **A ticket is a receipt** [8 December PM]: narrow, printed top to bottom, each line item (the game, the bet, the price, the stake) wrapping onto as many lines as it takes; the stake and what it pays at the foot; stamped won or lost once over. It does not track the game. | Game |
| BK-30 | **Your bets, if it ended now** [8 December PM]: beside the set (and by the wall), every bet held on the floor's games with how it would go if the game ended on the play its set is showing live: WINNING, LOSING or LEVEL, by how much (points against the line; a prop's count so far against its line, from each play's part in the players' lines), and the score; WON or LOST once over. | Game |
| BK-31 | **The big screen, top to bottom** [8 December]: the big board's set is as tall as the panel leaves room for, kept 4:3; the remote and the bet tracker (BK-30) down its left, your receipts down its right; the board to bet on under it. | Game |
| SL-1 | **The calendar** [8 December]: one run is one day and five days make a week, kept in this browser (content/calendar.js). Each team league has its own year (its season, its weeks off) and is at its own point in it: some in season, some before it, some done for the year. | Auto |
| SL-2 | **A day's games**: in season, a league plays only some of its games each day (Grid Iron's week: one on the second day, four on the fourth, one on the last; each team once a week). Of a day's games the first are played before you get to the Book (their results in when you arrive); the rest are the slate. A floor's slate games nobody bet on are played as you leave the floor; a bet one is played by its broadcast. No full round of a league is played on any floor any more. | Auto |
| SL-3 | **The slate on the Book**: the day's slate dealt round the run's floors; each floor's Book offers its share, several games of a sport at once if that is the day (they may start together), with the cards and races as before. | Auto · Game |
| SL-4 | **Your games, and the network**: the remote has a channel for every game on the board and one for the Stat Network (its own channel: the box score of the latest Grid Iron game); only the games you hold a ticket on and the network can be tuned (the rest are on the slate to bet on). The wall shows your games and only them, as many sets as that takes; with none yet, it shows the day's slate (each game, its sides and its prices) to pick one and bet. | Game |
| SL-10 | **Offseasons staggered** (10 December): across every sport with a season, no more than two sports are off in any week of the year; Globall's year is thirty weeks of league, the cup and its offseason (docs/GLOBALL.md GC-5 … GC-10). | Auto |
| SL-11 | **A new game's first day** (11 December): a day of the year at random, in a week with two leagues off and not in Kickball's playoffs; the leagues' games before it played behind the game (docs/SPORTNET.md SL-11). | Auto |
| SL-12 | **Conferences and divisions** (11 December): Grid Iron, Kickball and DribbleHoops in two conferences of divisions; Kickball's playoffs each league's three division winners and a wild card, the leagues' champions in the final (docs/SPORTNET.md SL-12). | Auto |
| SL-5 | **Developer mode: the day** [8 December]: beside the Book's developer row, the day before or after: the run moves to it, its early games are played and the Book deals that day's slate. | Game |
| TK-12b | **The ticket in your hand** [8 December]: a ticket is a printed receipt and nothing on it changes (no live state, no stamps); placed, it prints and is torn off; on the big board every ticket you hold is in your hand beside the set, and next to each how its bets stand on the set now (winning, losing, by how much, the score); Check once it is over, ✕ to give it up. The old wallet list is gone (the fold's count stays). Held up close, the same. | Game |
| BK-14a | **The season as fans read it** [8 December]: the props' hovers give season totals and games played (before a side or a player has played this season, the totals before it), with the per game beside the yards and a basketball side's counts; Grid Iron's touchdowns counted (rushing, receiving, returns). | Game |
| AC-9 | **A pack for each sport** [8 December]: the Book sells each sport's Athlete Pack (its collection's cards only, its own colourway). | Game |
| AC-10 | **A card's back is a sports card's** [8 December]: cardboard, the card's number, the name across a band in the side's colour, the position, number and side, and the season's line in the sport's own columns (Grid Iron by position: a passer's completions, attempts, yards, touchdowns, interceptions; a back's carries, yards, average, touchdowns; a receiver's catches, yards, average, touchdowns; a defender's tackles, sacks, picks, forced fumbles; a kicker's field goals and extra points), the totals before this season on the row above. | Game |
| BK-27 | **Grid Iron always on the wall** [superseded by SL-3: Grid Iron is on the Book on the days its slate has games] [8 December]: every floor's Book has a screen for Grid Iron (its line, its tickets, its Stat Network); the other sports share the rest at random. | Auto · Game |
| TK-12d | **The bet status under the receipt** [8 December, evening]: each ticket in your hand with how its bets stand now under it, not beside it; the set as big as the panel leaves room for, centred between the remote and the tickets. | Game |
| AC-12 | **Cards alike, poses never** [8 December, evening]: every sport's back has the same sections (the number, the band, the line, the table of the sport's columns, the foot), the career sports included; a front's pose is caught from the card's own number (how far into the move, each joint, the camera's turn), so no two are the same; a kick is caught at the contact, the ball at the boot. | Game |
| TK-14 | **Buying a bet** [8 December, late]: the bets picked are shown in a plain form (each bet and its price, the stake, what it pays) with *Buy ticket*; the receipt is printed and handed over only once it is bought. A finished ticket is checked on the ticket (*Check ticket*, or *Check all*). | Game |
| AC-12a | **A card is of a season played** [8 December, late]: its back has the season's line and the career under it; the bio is the same size on every card; under the name on the front, the player's kin (the animal his head is). | Game |
| AC-12c | **The shot at a real basket** [8 December, late]: a hoops card's shooter at the scale he is drawn, the goal ten feet up at the same scale (rim, net, the board side on, the stanchion to the floor), the ball on its way. | Game |
| AC-12d | **The number on the front** [8 December, evening]: under the name, beside the kin, the player's shirt number where his sport has one (#84). | Game |

## Decided

1. **Parlays are in** (BK-9), alongside plain tickets whose bets pay on their own.
2. **Tickets wait in the wallet** until checked at the Book.
3. **Home teams, with home and road records.**
4. **Matches are played in full when a ticket goes on**, and the screen plays them back.
5. **The cut to the match waits** for the end of the segment on screen.

## Interpretations to confirm

1. **The margins** are docs/BOOK.md's (decided in the broadcast thread).
2. **One ticket per sport** read as one *open* ticket per sport; a parlay holds every sport it covers.
3. **A same-game parlay** is priced as its least likely leg, so stacking a side's win on its margin pays the margin's
   price: honest, but no bonus. A true joint price would need the House to sample each combination.
4. **Wallet ticket folds**: 2 (worn, tape, neon), 3 (clips, snaps, worn leather), 4 (diamond, velvet), 5 (fine leather), 6
   (royal). Tuned in the Gear maker.
5. **Lounge screens**: three, with a switch each.
6. **The segment wait** is capped at 20 s.
