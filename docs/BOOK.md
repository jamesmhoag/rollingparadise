# The Sports Book's math

Stage 1 of the Sports Book, tickets and broadcast requirements (the project's `bookie-and-broadcast-requirements.md`),
the prices only. Built 1 December 2026. The ticket rules (BK-6, no opposing bets on a ticket; BK-7, stacked bets) and
everything about tickets and the wallet (TK-) are built in another thread (`bookie-and-broadcast-split.md`).

**Decided** (1 December): prices are tidy, a bookmaker's board. **Changed 2 December:** every bet is priced from its
real chance (how often the game, played out, lands it), with a margin set by how much the House knows about the game,
and rounded the House's way; no bet pays over the odds. Spreads, to make mismatches worth betting, are the next idea
(below).

**What a Roller gets back** (the Book's real boards, a new browser): the plain win about 0.90 of the stake in a game
between two; bets up the ladder 0.75–0.85 (rarer, so more shaded); races 0.75–0.85. As the league plays on and the
House's records grow, its margins thin.

**Auto** means `npm test` checks it (`tests/bookmath.mjs`; `BOOK_N` sets the games played for BK-1, 2,000 by default).

| ID | Requirement | Check |
| --- | --- | --- |
| BK-1 | **Prices mean something.** *(Kickball since 9 December: played at even, its line the House's guess from the season's table, docs/KICKBALL.md KS-2, KS-3.)* Every other TV sport is played with each side at the strength its price says (`trueOdds` 1 by default; 0 is a coin flip whatever the price). The two-sided sports are calibrated: `tools/calibrate-book.mjs` plays each at strengths [s, −s] over random pairings of the league's sides and writes how often the first (home) side wins (`js/content/calibration.js`); a side priced at p is played at the strength that wins p of the time (`strengthsFor`). FastCar's prices come from how often each grid slot was measured to win (P1 about three times P24: `gridLean` 0.05); form is in the grid already, through qualifying, so it leans the odds no further (`formLean` 0). Beast Racing's prices were always run off the race itself. | Auto (every two-sided sport: three brackets of chance, each within 5 points) |
| BK-2 | **Parity.** Records, form and streaks move a two-sided game's price only inside a band (25%–75% by default, tuner *Shortest* / *Longest chance offered*), so most games are live and an upset is common. Races keep their long fields. | Auto |
| BK-3 | **A margin from what the House knows.** Every bet is priced as if its real chance were the margin more. The margin runs from `vigHi` (10%, a game the House barely knows) to `vigLo` (4%, one it knows well), half way at `knowAt` (10) games of history on the thinner side's lifetime record; `swingVig` (2%) more when form and streaks pull hard; `thinVig` (1%) more when either side's key player has played under 3 games this season. Races run from `vigFieldHi` (14%) to `vigFieldLo` (8%) by the field's average career starts. A chance the House sampled is shaded `shade` (half a) standard error further. | Auto |
| BK-4 | **A bookmaker's ladder, rounded the House's way.** Prices are the steps a board shows (1:5, 2:9, 1:4 … 4:6, 8:11, 4:5, 5:6, 10:11, Evens, 11:10 … 500:1), the fair price after the margin rounded down to the step at or below it. A chance too short for the first step (1:5) is not offered; a bet up the ladder (a margin, a finish, a place) at even money or less is not offered. | Auto |
| BK-5 | **No bet pays over the odds.** On the Book's real boards every bet returns under its stake (by its real chance), and under 0.97 on average. | Auto |
| BK-8 | The margins and the band are in the tuner (Sports Book), each with a hover. | Auto |

## Spreads

Added 2 December 2026, from the brief: *add spreads to the existing systems* (spreads help with outmatched teams).

| ID | Requirement | Check |
| --- | --- | --- |
| BK-10 | **The spread** on every two-sided game (Prize Packing in points, Globall in goals, Kickball in runs, DribbleHoops in points): the favourite to win by more than a half-point line, the underdog to lose by less than it or win. The line is the half-point line nearest the margin the game's price says (`spreadOf` in `js/sport/lines.js`, BK-11; Kickball, which never ends level, from its winning-margin model; Globall's goals are few, so its lines are ±0.5 or ±1.5 and can sit further from even), each side priced from the model's chance of covering, with the game's margin, like any bet. The board has a *Spread* column, each cell the line and its price (*−6.5 4:5*); the ticket names it (*Easy Six −6.5*). A side covers when its margin plus its line is above 0. On one ticket: never both sides of the spread; the underdog taking points can go with the favourite to win (or by a margin smaller than the line), where both can land; the favourite giving points cannot go with the underdog to win (but in Prize Packing, where a finish can come from behind on points, it can). Each sport's tuner has *Take bets: the spread*. | Auto (`tests/bookmath.mjs`: every two-sided board, the lines, covering and settling, the slip, the favourite covering about as often as priced) |

## Made-up lines, props and the parlay chain

Added 2 December 2026, from the brief: *the cost of simming outcomes is high; the games are parody, they are sports: make
the lines up. The money is fake, the experience should lean the player's way but not be exploitable; lines, bets and
parlays should all be viable. Parlays should show as linked, rising, and a game a parlay cannot take should not look
clickable. Stat bets at T2 (the game's or a team's) and T3 (a player's): threes, home runs, strikeouts, takedowns, goals,
over or under the House's number, added to what is there.*

| ID | Requirement | Check |
| --- | --- | --- |
| BK-11 | **The lines are made up, not played for.** Every price on a two-sided game after the win (the margins, Prize Packing's finishes and rounds, Globall's win in normal time, the spread, the props) comes from the game's price alone and a few numbers per sport (`LINES` in `js/sport/lines.js`): the first side's margin about normal around `lean × z(p)` with spread `sd`; Kickball's winning margins from a falling tail (it never ends level); a count is Poisson about a mean that leans with the side's chance. The numbers were read once off the games as they play; no game is played to price a board, so a floor's Book is priced in a moment. The House's margin (BK-3) and the ladder (BK-4) go on top as before. The win itself is still played at its price (BK-1). | Auto (a Book priced in under 0.4 s; over games played at a price, Prize Packing's, Globall's and Kickball's spreads and props land within 9 points of what the model says) |
| BK-12 | **Props**, on every two-sided game: over or under a half-point line, both sides priced like any bet. **T2** the game's and the sides' counts, **T3** named players' (which ones and their lines: BK-14). Settled off the game's stats sheet (`propCount`: each side's players' lines; Globall's goals off the score). The board has tier tabs, *Lines*, *Game props* and *Player props*, a props table with the line and the Over and Under prices; the ticket names the bet (*Stout (Hawks) strikeouts kicking: 2 or more*, *Total home runs: under 3*). On one ticket: anything but both sides of one prop; a prop is never stacked; props go in parlays like any bet. Each sport's tuner has *Take bets: props*. | Auto (every two-sided board has both tiers, half-point lines priced both ways; a prop bet settled by the count off the sheet in every sport; over and under of one prop refused; props with the lines on one ticket and in a parlay; switched off in the tuner, refused) |
| BK-13 | **The parlay chain.** While a parlay is drafted, a chain above it shows each leg as a link, a bar rising with the price so far (×multiplier), joined by chain links; each game in the parlay is outlined in gold on the board with *Parlay link n · ×x*. A game the parlay cannot take (the same game twice, or past the most legs) is dimmed grey and does not take clicks, with the reason on it. | Game (look: draft a parlay on the floor) |

### Interpretations to confirm

1. **"Lean the player's way but not exploitable"** is the margin (BK-3) on top of the made-up chance: still a few points
   the House's way on every bet, so nothing pays over the odds, but the line itself is nearest even, so both sides are live.
   The model is a parody of the sport, not the sim: in the checks the lines land within about 5 points of the games (a
   Kickball underdog covers a little more often than its line says, which favours the player).
2. **T2 is the game's and each side's count; T3 a named player's.** Prize Packing has only the two packers, so its
   per-packer takedowns are T3 and its T2 is the match total.
3. **The player for a T3 prop** is picked from the squad, not the game: Globall's number 9, Kickball's hardest kicker
   (not the roller) and its roller, DribbleHoops' best three-point shooter of the five who start.

## Props from history, the bet's hover, the big board

Added 2 December 2026, from the brief: *prop bets for players and teams should not be what I dictated but based on the
players' and teams' history and season stats, so a bet existing is sensible: a good thing (3 hits or more) or a bad thing
(strikes out 2 or more times); a few unique ones per match of each type. Mousing over a bet shows the history that would
decide it: team records with the team bet on highlighted, player stats against league averages. An option to open the
Book on a large screen that fits all the bets and props, without a scroll inside a scroll.*

| ID | Requirement | Check |
| --- | --- | --- |
| BK-14 | **The props come from history.** Every side's and player's line per game is kept (`js/content/playerbase.js`, from `tools/player-base.mjs`: the league played at even, 1,500 games a sport) and leaned by this season's games as they are played (ST-7; a season's games weigh as much as six of the history's: `js/sport/form.js`). A game's props: **T2** its headline count (Globall's goals, Kickball's home runs, DribbleHoops' threes, Prize Packing's takedowns and escapes) and three of the sides' (goals and shots; hits, home runs and strikeouts kicking; threes, points and rebounds), both sides in it; **T3** up to three players a side, each for what they are known for, the more they stand out from their position the likelier picked, a player once and a stat once a side while there are others (a striker's goals, a keeper's saves, a slugger's home runs, a kicker's hits or how often they strike out, a roller's strikeouts, a shooter's threes, a guard's assists, a big's rebounds, a packer's takedowns or escapes). Which are offered is picked by the game's own seed: different games, different props. Each line is the half-point under the count the side or player reaches about two times in five (between about 1 in 4 and 3 in 5); a count no line can price both ways inside the ladder is not a prop. A count leans with the side's chance (a favourite scores more; strikes out less; its keeper has less to save). | Auto (different props game to game; each player of their side; Kickball's vary; over games played, they land within 9 points of their lines) |
| BK-15 | **A bet's hover shows what it rests on**, under its price: a line on a game between two, the league's table (every side's record and form, best first), the side picked marked and the side it plays underlined, and both sides' home and road records; a side's or the game's prop, each side's count a game and the league's average side; a player's prop, their line a game at what their position is judged by (the bet's stat first) against the league's average at that position, and how many of this season's games it rests on. | Auto (the table with the side picked; the player against their position; the sides against the league) · Game |
| BK-16 | **Bets only on the big board, one game at a time.** The wall carries no betting: on it are *Done*, *Big board* and the sets (each with its name and status; click to hold it up close). The big board focuses on one game: its own set in frame beside it, then every bet it takes (the lines, the game props and the player props, shown whole, no tabs), the stake, Ticket or Parlay, the ticket being drawn up and the parlay's chain, and the tickets you hold on it with *Check ticket*. The games step along the top (‹ ›, or a chip each, marked when you hold a ticket, when it is ready to check, when it is on the parlay); a parlay's legs carry from game to game. Games your tickets need from earlier floors are on it too, to check. The view (wall or board) is remembered in this browser. | Game |
| BK-17 | **Your ticket comes out with the set.** Holding up close a set showing a game you hold a ticket on brings the ticket out beside it (its legs, stake, pays, state; *Check ticket* once over, at the Book). The Book, the lounge and a bar bout. | Game |
| BK-18 | **Two truths and a lie.** Every game is played from its seed (`matchSeed`) the moment its board is made, so the Book knows how its props go. The board shows three props a group (the game's, then three players a side; Prize Packing two) picked from a larger pool (`LN.propsOf`): of each three, `book.propTrue` (2) come true over their line and the rest (1) do not, which is which unmarked, the order the House's own. Each is taken at the House's own line where one fits; else the nearest prop's line is moved just enough and re-priced there. Prices stay the House's (from history), so a player who sees the pattern has an edge on the props and on parlays of them: a steady earner, balanced by `propTrue` or switched off (`book.propTell`: the House picks blind). | Auto (every group of three shown: two over, one under, as the game is played; only the shown props priced; off, the House's own nine) |
| BK-19 | **Grid Iron's props.** T2: the game's touchdowns, each team's touchdowns, rushing and passing yards, sacks and interceptions; T3: a passer's yards, touchdown passes and interceptions thrown, a runner's yards and touchdowns, a catcher's catches, yards and touchdown catches, a defender's tackles, sacks and interceptions, a kicker's field goals. From the league's history (`tools/player-base.mjs 400 gridiron`) and the season. Yards spread wide (a normal, not a count). | Auto |
| BK-20 | **A parlay's price on every price.** Drawing up a parlay, each price on the board shows what the whole parlay would pay with that leg on (gold, italic), and its hover the legs and about how often a parlay at that price lands. A parlay is one ticket in the wallet however many legs. | Game |
| BK-21 | **A short board, in tiers** (3 December). Prize Packing, DribbleHoops, Grid Iron, Globall and Kickball: each side's win and spread only (`boardMarkets`; the margins, rounds and finishes are still priced, off the board). Picking a side opens the game's stats (three, two truths and a lie) and the players' (three, the same, both sides mixed); one pick from each makes a same-game parlay, every price multiplied, so a winner with a right stat in each tier pays big. FastCar: win, podium, top ten; Beast Racing: win, place, show, in each race of the card; any of them alone or together as one parlay. Every price on the board shows what the ticket would pay with it on. | Auto · Game |
