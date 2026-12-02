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
| BK-1 | **Prices mean something.** Every TV sport is played with each side at the strength its price says (`trueOdds` 1 by default; 0 is a coin flip whatever the price). The two-sided sports are calibrated: `tools/calibrate-book.mjs` plays each at strengths [s, −s] over random pairings of the league's sides and writes how often the first (home) side wins (`js/content/calibration.js`); a side priced at p is played at the strength that wins p of the time (`strengthsFor`). FastCar's prices come from how often each grid slot was measured to win (P1 about three times P24: `gridLean` 0.05); form is in the grid already, through qualifying, so it leans the odds no further (`formLean` 0). Beast Racing's prices were always run off the race itself. | Auto (every two-sided sport: three brackets of chance, each within 5 points) |
| BK-2 | **Parity.** Records, form and streaks move a two-sided game's price only inside a band (25%–75% by default, tuner *Shortest* / *Longest chance offered*), so most games are live and an upset is common. Races keep their long fields. | Auto |
| BK-3 | **A margin from what the House knows.** Every bet is priced as if its real chance were the margin more. The margin runs from `vigHi` (10%, a game the House barely knows) to `vigLo` (4%, one it knows well), half way at `knowAt` (10) games of history on the thinner side's lifetime record; `swingVig` (2%) more when form and streaks pull hard; `thinVig` (1%) more when either side's key player has played under 3 games this season. Races run from `vigFieldHi` (14%) to `vigFieldLo` (8%) by the field's average career starts. A chance the House sampled is shaded `shade` (half a) standard error further. | Auto |
| BK-4 | **A bookmaker's ladder, rounded the House's way.** Prices are the steps a board shows (1:5, 2:9, 1:4 … 4:6, 8:11, 4:5, 5:6, 10:11, Evens, 11:10 … 500:1), the fair price after the margin rounded down to the step at or below it. A chance too short for the first step (1:5) is not offered; a bet up the ladder (a margin, a finish, a place) at even money or less is not offered. | Auto |
| BK-5 | **No bet pays over the odds.** On the Book's real boards every bet returns under its stake (by its real chance), and under 0.97 on average. | Auto |
| BK-8 | The margins and the band are in the tuner (Sports Book), each with a hover. | Auto |

## Next: spreads (proposed)

A **spread** on each two-sided game: the favourite to win by more than a line, the underdog to lose by less than it
(or win), the line set so the two are about even (Globall in goals, Kickball in runs, DribbleHoops in points, Prize
Packing in points). It makes a mismatch worth betting either way, and lets the band (BK-2) widen without the board
going dead. It needs a line per game, carried on the game and named on the board, and a hit rule per sport; the board
and the ticket are the other thread's, so it is to be agreed there first.
