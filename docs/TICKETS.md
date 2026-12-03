# The Sports Book's tickets

The wallet & tickets thread of the Sports Book requirements (the project's `bookie-and-broadcast-requirements.md` and
`bookie-and-broadcast-split.md`): TK-1 … TK-10, BK-6, BK-7, parlays (BK-9), `book.maxBets` as bets a ticket, and the cut
to the match waiting for the segment on screen (WV-4). Built 2 December 2026. The prices are docs/BOOK.md's. **Auto**
means `npm test` checks it (`tests/book.mjs`).

| ID | Requirement | Check |
| --- | --- | --- |
| TK-1 | The odds board is on the big board only (BK-16), the focused game's, dim with nothing picked; a pick draws a ticket above it (a parlay's legs on its chain, its price growing with each). Nothing to bet with is under the sets on the wall. | Game |
| TK-2 | One ticket a game (a game with a ticket on it takes no more; several games of one sport, today's or another floor's, each take their own); a plain ticket is one game, up to `book.maxBets` (3) bets; the wallet's fold holds `tickets` (2–6 by wallet, Gear maker). | Auto · Game |
| TK-3 | Place: the stakes are paid and the ticket goes into the wallet's fold; on the big board it sits under its game's set (*Starting*, *Live*, *Final: check it*), and it comes out when the set is held up close (BK-17). | Auto · Game |
| TK-4 | Once a ticket is on a game, the big board shows no more bets for it: its set and the ticket stay. | Game |
| TK-5 | Nothing settles itself: a game finishes (watched, run out its length, or while you are at a table) and its ticket waits. *Check ticket*: a winner pays in, a loser is thrown out. | Auto · Game |
| TK-6 | A ticket pays once. | Auto |
| TK-7 | An unchecked ticket comes to the next floor (its games played out on the way) and is checked at any Book; left in the wallet when the run ends, it is lost. | Auto |
| TK-8 | Searching the Dodgy Corner can find a ticket (`SHADY.ticket`): a stranger's on one of today's games, played out; it takes no room in the fold. | Auto |
| TK-9 | A ticket given up (✕) or lost goes on the lost pile with its games and can turn up in a later corner. | Auto |
| TK-11 | **The wallet on the big board.** Every ticket held (this floor's or an earlier one's) along the top of the big board, its bets and state, *Check ticket* once over and ✕ to give it up; click one for its game. Full, it says so (and Place points at it), so there is always a way to make room. New games on the wall keep the finished games unchecked tickets need; a game gone altogether voids its legs (the stake back) so no ticket is ever stuck. | Auto · Game |
| TK-10 | Found tickets win `SHADY.ticketWin` of the time (about 1 in 6). | Auto |
| BK-6 | No opposing bets on one ticket (both sides of a game, two runners to win, Packing's rounds); the ticket says why. | Auto · Game |
| BK-7 | Bets on a plain ticket pay on their own; a second or third on the same side pays `stackVig` (5%) less. | Auto |
| BK-9 | A parlay: one stake on legs across games (as many as the wallet holds tickets), up to `maxBets` a game, paying only if every leg lands; the games' prices multiplied, each leg after the first `parlayVig` (5%) less, rounded down the ladder. Legs on one game are priced as its longest of them (they land together at no better), so a same-game parlay never beats its rarest leg. A parlay holds each sport it covers. | Auto · Game |
| WV-4 | A new ticket lets its set finish the segment on screen (at most `cutWait`, 20 s) before cutting to the match, whose clock starts there. | Auto · Game |

For the broadcast thread: `R.ticketsHeld(run)`, `R.eventOf(run, key)` (a game a ticket needs from an earlier floor is kept
in `run.games`), `R.finishGame(run, ev)` (a game over: records and the league's day, nothing paid). `ev.done` is still set
when the game is over, not when its ticket is checked, so the post-game show keys off it as before.
