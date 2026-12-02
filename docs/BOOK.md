# The Sports Book's math

Stage 1 of the Sports Book, tickets and broadcast requirements (the project's `bookie-and-broadcast-requirements.md`),
the prices only. Built 1 December 2026. The ticket rules (BK-6, no opposing bets on a ticket; BK-7, stacked bets) and
everything about tickets and the wallet (TK-) are built in another thread (`bookie-and-broadcast-split.md`).

**Decided** (the same evening): the margins only need to make the Book playable, to be tuned later; prices are tidy, a
bookmaker's board, and rounded the player's way. It is play money; the board should feel right, and nobody knows the
true odds anyway. Spreads, to make mismatches worth betting, are the next idea (below).

**Auto** means `npm test` checks it (`tests/bookmath.mjs`; `BOOK_N` sets the games played for BK-1, 2,000 by default).

| ID | Requirement | Check |
| --- | --- | --- |
| BK-1 | **Prices mean something.** Every TV sport is played with each side at the strength its price says (`trueOdds` 1 by default; 0 is a coin flip whatever the price). The two-sided sports are calibrated: `tools/calibrate-book.mjs` plays each at strengths [s, −s] over random pairings of the league's sides and writes how often the first (home) side wins (`js/content/calibration.js`); a side priced at p is played at the strength that wins p of the time (`strengthsFor`). FastCar's prices come from how often each grid slot was measured to win (P1 about three times P24: `gridLean` 0.05); form is in the grid already, through qualifying, so it leans the odds no further (`formLean` 0). Beast Racing's prices were always run off the race itself. | Auto (every two-sided sport: three brackets of chance, each within 5 points) |
| BK-2 | **Parity.** Records, form and streaks move a two-sided game's price only inside a band (25%–75% by default, tuner *Shortest* / *Longest chance offered*), so most games are live and an upset is common. Races keep their long fields. | Auto |
| BK-3 | **A margin on every market.** Each price is worked from the chance times the overround (two-sided 1.07; fields of 12 or more 1.15; between, in proportion), so a market's prices add to more than 1 and the House keeps a margin. | Auto |
| BK-4 | **A bookmaker's ladder, rounded the player's way.** Prices are the steps a board shows (1:5, 2:9, 1:4 … 4:6, 8:11, 4:5, 5:6, 10:11, Evens, 11:10, 6:5, 5:4, 11:8, 6:4, 13:8, 7:4 … 500:1), the fair price after the margin rounded up to the next step. Where the ladder is sparse (a longshot) and that step is more than a tenth over, the step below. A bet up the ladder (a margin, a finish, a place) at even money or less is still not offered. | Auto |
| BK-5 | **The House wins in the long run, gently.** On the Book's real boards a bet returns under its stake on average, and no single bet returns more than 1.15 of it. | Auto |
| BK-8 | The margins and the band are in the tuner (Sports Book), each with a hover. | Auto |

## Next: spreads (proposed)

A **spread** on each two-sided game: the favourite to win by more than a line, the underdog to lose by less than it
(or win), the line set so the two are about even (Globall in goals, Kickball in runs, DribbleHoops in points, Prize
Packing in points). It makes a mismatch worth betting either way, and lets the band (BK-2) widen without the board
going dead. It needs a line per game, carried on the game and named on the board, and a hit rule per sport; the board
and the ticket are the other thread's, so it is to be agreed there first.
