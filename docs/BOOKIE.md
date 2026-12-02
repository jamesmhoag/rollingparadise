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

**Status (built 2 December 2026, on main).** Built and checked: the Book's math (BK-1 … BK-9), tickets, parlays and the
wallet's fold (TK-1 … TK-10), the lounge's screens and holding a TV up close (WV-1 … WV-4, SIM-1), home and road (HA-1 …
HA-3), the studio's wall of screens with the big screen (DK-1, DK-2; DK-3 on the post-game desk), the pregame desk and
tale of the tape (PG-1, PG-2), and the stats sheet and player of the game in the post-game show (PO-4, PO-5; ST-1 …
ST-4, MV-1 … MV-4; the races' from their key moments). **Not built yet:** player close-ups (DK-4) and screens that follow
the talk (DK-5), warm-ups, recent highlights in the pregame and the anthem (PG-3 … PG-5), the post-game camera, crowd and
home-win celebrations (PO-1 … PO-3), the races' full sheets (laps led, pit stops, sectionals: ST-5, ST-6) and players'
season stats (ST-7).

**What a Roller gets back now** (measured on games the House did not price from): games between two, about 0.90–0.93
of stakes; FastCar about 0.80 to win and 0.85 on places; Beast Racing lower (about 0.6–0.75). Races take more than a
game between two, as at a track; Beast Racing's margin is the one to tune next (`book.shade`, `beast.priceRaces`).

## How it works (read before changing it)

**A game off screen is the same game.** When a ticket goes on, the game is played once from its seed, in full (every
player, the ball, every play); the TV only draws it as a function of the moment. A minimised tab, another room or a
table bout means nobody drew the pictures; the result, the score and the stats are the same (SIM-1).

**The prices.** Every bet is priced from its real chance (how often the game, played out, lands it) with the House's
margin, then rounded down the ladder (`D.ODDS`). Games between two are played at the strength their price says
(`trueOdds` 1), and priced from tables made ahead of time at those strengths (`js/sport/team-odds.js`, written by
`tools/calibrate-odds.mjs`; the Book samples at runtime if a sport's tuning has changed since). FastCar is priced by grid
slot from a thousand races round the circuit (`js/sport/fastcar-odds.js`, `tools/calibrate-fastcar.mjs`); Beast Racing
from runs of the card; Prize Packing from 4,000 bouts at the strengths played. A sampled chance is shaded by `book.shade`
standard errors so a lucky sample never pays over the odds. Run the tools again after changing a sport's rules.

**Kickball's home side is the second listed** (it kicks last, as the sim plays it); every other sport's is the first.

## Stage 1 — The Book's math (vig and parity)

| ID | Requirement | Check |
| --- | --- | --- |
| BK-1 | **Prices mean something.** Every TV sport plays its match with each side at the strength its price says, not a coin flip (`trueOdds` 1 by default, tuneable down for chaos). Over many played matches, each price lands about as often as its price. | Auto |
| BK-2 | **Parity.** Prices are drawn from records, form and home field (HA-2) but held inside a band (`bandLo`, `bandHi`: 25%–75% for a game between two by default; races keep their long field). | Auto · Tuner |
| BK-3 | **A vig on every market.** Every bet is priced as if its chance were the margin more than it really is (`vig` 7% for a game between two, `vigField` 10% for a field of `fieldAt` or more), from every side. | Auto |
| BK-4 | **A finer ladder, rounded toward the House.** Steps between the old ones (6:4, 7:4, 11:4, 4:5, 4:6, 1:4, 1:8 … and the long ones a racetrack uses), always rounded to the step at or below fair after the vig. A chance too short for the last step (1:10) is not offered. | Auto |
| BK-5 | **No bet is better than even for the Roller.** Measured on other seeds, a stake returns under 0.97 on average across every bet and price, and none clearly above even. | Auto |
| BK-6 | **Opposing bets never sit on one ticket.** All bets on a ticket must be able to land together (a side's win and its margin, yes; both sides' wins, no; Packing's round bets exclude each other; a beast to win and another to place, yes; two to win, no). The ticket refuses a pick that contradicts one on it, and says why. | Auto · Game |
| BK-7 | **Bets on a plain ticket pay on their own**, each at its own price; a second or third bet on the same side pays `stackVig` (5%) less, since those land together. | Auto |
| BK-8 | Every number is in the tuner (Sports Book), with a hover. | Auto |
| BK-9 | **Parlays.** One stake on legs across several games (as many as the wallet holds tickets) and up to three on each game, paying only if every leg lands, at the legs' prices multiplied (each leg after the first `parlayVig` less), rounded down the ladder. The price updates as each leg goes on. Legs on one game are priced as the least likely of them (their joint chance is never more), so a same-game parlay never pays over the odds. A parlay holds the slot of each sport it covers. | Auto · Game |

## Stage 2 — Tickets and the wallet

| ID | Requirement | Check |
| --- | --- | --- |
| TK-1 | **The wager is always on the wall.** Under every TV the odds board is always there, dim with nothing picked; picking a price draws a ticket above it with the bet on it (a parlay's legs are drawn along the top). | Game |
| TK-2 | **One ticket a sport, up to three bets.** One open ticket per sport; a plain ticket is one game, 1–3 bets (`book.maxBets`); the wallet's fold holds `tickets` (2–6 by wallet, in the Gear maker). | Auto · Game |
| TK-3 | **Committing makes the ticket.** Place: the stakes are paid and the ticket goes into the wallet's fold, listed along the top of every Book (each bet, its price, the stake, what it pays, *Starting* / *Live* / *Final: check it*). | Game |
| TK-4 | **The wall clears once you are in.** The board goes from under that set; the game's status and the ticket's stub stay. | Game |
| TK-5 | **Settle at the Book.** Nothing settles itself: a game finishes (watched, run out its length, or while you are at a table) and its ticket waits. *Check ticket*: a winner pays in, a loser is thrown out. | Auto · Game |
| TK-6 | **Never twice.** A ticket pays once. | Auto |
| TK-7 | **Tickets travel.** An unchecked ticket comes to the next floor (its games played out on the way) and is checked at any Book. Unchecked tickets left in the wallet when the run ends are lost. | Auto · Game |
| TK-8 | **Tickets turn up in the Dodgy Corner** (`SHADY.ticket`): a stranger's, on one of today's games, played out; it goes in the fold, holds no sport's slot, and is checked the same way. | Auto · Game |
| TK-9 | **Your lost tickets come back around.** A ticket given up (✕ on it) or lost at the run's end goes on the lost pile with its games and can turn up in a later corner, this run or another. | Auto |
| TK-10 | Found tickets are mostly losers: a winner `SHADY.ticketWin` of the time (about 1 in 6), staked a floor's minimum or two. | Auto · Card maker |

## Stage 3 — Watching anywhere

| ID | Requirement | Check |
| --- | --- | --- |
| WV-1 | **Screens in the lounge.** Three TVs over the bar: your tickets' games first (newest first), the rest of the wall on the spares, a switch under each. | Game |
| WV-2 | **And during a lounge match.** A bar bout keeps a screen in view in the corner of the table, playing on. | Game |
| WV-3 | **Hold a screen up close.** Click any TV (the Book, the lounge, a bar bout) and it lifts to fill 75% of the window's height (4:3, centred), playing on; click, right-click or Escape puts it back. | Game |
| WV-4 | **The cut to the match waits for the segment.** A new ticket lets the set finish the segment it has on (a desk, a clip, a commercial, a lap), at most `cutWait` (20 s), then cuts to the match, whose clock starts there (*Starting* until then). | Auto · Game |
| SIM-1 | **Watched and unwatched are the same game.** | Auto |

## Stage 4 — The studio desk

| ID | Requirement | Check |
| --- | --- | --- |
| DK-1 | **A set, not curtains.** A light rig along the top with a lamp running along it, a wall of monitors (a scan, bars, the network's initials, a ticker), lit from above, and a floor catching their glow. Every desk that draws the studio wall has it. | Auto · Lab |
| DK-2 | **Bigger screens, and more of them.** The big screen between the anchors is twice the old one; the monitors round it. | Lab |
| DK-3 | **The screens show the sport.** On the post-game desk the big screen loops a play of the game being talked about. *To do: the studio shows' own desks.* | Auto · Lab |
| DK-4 | **A player close-up** on the big screen when the desk names a player. *Not built.* | Lab |
| DK-5 | **The screens follow the talk.** *Not built.* | Lab |

## Stage 5 — The pregame show

| ID | Requirement | Check |
| --- | --- | --- |
| PG-1 | **The desk sets up the game** (a game between two): who hosts whom, the records, home and road, streaks and form, who the House favours, with the two sides on the big screen. | Auto · Lab |
| PG-2 | **The tale of the tape**: record, home or road record, form and the price, side by side. | Auto · Lab |
| PG-3 | Key players warming up. *Not built.* | Lab |
| PG-4 | Recent highlights of these sides and players. *Not built (the studio shows before the bet carry the league's).* | Lab |
| PG-5 | An anthem. *Not built.* | Lab |
| PG-6 | Commercial breaks: the game's own opening follows the pregame, commercials first. | Auto |
| PG-7 | The races keep their own shows (qualifying, the paddock). | Auto |

## Stage 6 — Home and away

| ID | Requirement | Check |
| --- | --- | --- |
| HA-1 | **Home and road records** for Kickball, Globall and DribbleHoops sides, every match since (yours and the league's); the career records split a little in home's favour. | Auto |
| HA-2 | **Every game has a home side**; `book.homeEdge` (3 points) goes into its price. | Auto · Tuner |
| HA-3 | The board marks the home side (*@ home w–l*, *road w–l*), and the pregame shows the records that apply. | Auto · Game |

## Stage 7 — After the game

| ID | Requirement | Check |
| --- | --- | --- |
| PO-1 … PO-3 | The camera holding wide on the celebration first, the crowd leaving, a bigger home win. *Not built.* | Lab |
| PO-4 | **The stats sheet** in every post-game show, counted from the game as played. | Auto · Lab |
| PO-5 | **The player of the game** with their line. | Auto · Lab |

| ID | Sport | Match stats | Player of the game |
| --- | --- | --- | --- |
| ST-1 / MV-1 | Kickball | Runs, hits, home runs, walks, strikeouts, errors, innings | A roller (innings, pitches, strikeouts, walks, hits, ERA; a no-hitter) or a kicker (hits, RBI, home runs, walks; a multi-homer game) |
| ST-2 / MV-2 | DribbleHoops | Points, field goals, threes, points from three, free throws, rebounds, steals, turnovers, biggest lead, lead changes | Points, rebounds, assists, steals, FG; double- and triple-doubles, 30-point nights, 10 assists |
| ST-3 / MV-3 | Prize Packing | Score, takedowns, locks and grabs, holds, escapes, blocks | Takedowns, successful moves, escapes, how it was won |
| ST-4 / MV-4 | Globall | Score, shots, on target, possession, corners, fouls, cards, saves, penalties | Goals, assists, shots, key passes, tackles (a keeper: saves, clean sheet); a brace, a hat trick |
| ST-5, ST-6 | FastCar, Beast Racing | The first three, lead changes (FastCar: crashes). *Laps led, pit stops, sectionals not built.* | The winner, the leads they took, where they started; a photo finish |
| ST-7 | All | Season stats. *Not built.* | — |

## Decided

1. **Parlays are in** (BK-9), alongside plain tickets whose bets pay on their own.
2. **Tickets wait in the wallet** until checked at the Book.
3. **Home teams, with home and road records.**
4. **Matches are played in full when a ticket goes on**, and the screen plays them back.
5. **The cut to the match waits** for the end of the segment on screen.

## Interpretations to confirm

1. **The margins**: 7% on a game between two, 10% on a race (plus the shading of sampled prices). Beast Racing comes
   out stingier than the rest; say whether races should be as kind as games between two.
2. **One ticket per sport** read as one *open* ticket per sport; a parlay holds every sport it covers.
3. **A same-game parlay** is priced as its least likely leg, so stacking a side's win on its margin pays the margin's
   price: honest, but no bonus. A true joint price would need the House to sample each combination.
4. **Wallet ticket folds**: 2 (worn, tape, neon), 3 (clips, snaps, worn leather), 4 (diamond, velvet), 5 (fine leather), 6
   (royal). Tuned in the Gear maker.
5. **Lounge screens**: three, with a switch each.
6. **The segment wait** is capped at 20 s.
