# Grid Iron: why players' PAST barely moves results, and why the league spends on the wrong places (findings and proposal, for review)

22 December. The owner asked:
- is the kicker a real signal?
- why don't players' PAST attributes move outcomes enough?
- does play calling use the players as intended (plays that work with these men get used more, filtered by the
  defence they expect)?
- why does the league spend on the "wrong" players, where wrong is judged by our own solver for quality, not by a
  hypothesis?

Nothing in the game is changed by this document. Evidence comes from the ten forward seasons
(docs/reports/grid-forward-epa-wpa.md), the swap test (`tools/grid-leverage.mjs`) and direct measurements of the
matchup roll.

## Findings

**F1 The kicker was my metric, not the game.**
- I had pointed at kickers and punters to explain why roster ratings stopped predicting wins. That came from the flat
  roster average I built: K and P made up about a fifth of its spread between teams.
- A kicker's own rating goes with winning at −0.04 (control, S6–14). The swap test puts K at +2.4 ± 2.7 points a game
  and P at +2.7 ± 2.5: noise.
- Withdrawn.
- What stands is that **every place's own rating goes with winning at 0.27 or less**, in both leagues.

**F2 The matchup roll is blind to how good a man is. This is the root cause.**
- Nearly every contest is settled by the roll (`matchup.js` roll, MX-7 … MX-9): run and pass blocks, the rush,
  tackles, routes, the throw's placement, the catch, the reads, kicks, and the front offices' own decisions.
- Each side picks a trait (pow, agi, spd, tec), weighted to its best, and the pair decides, rock-paper-scissors style.
  The skill gap counts only through MX-9, which fires only when the picks are opposites, and in every table opposites
  are a counter.
- So skill can only turn a stronger engager's counter into an escape. **It can never make a win, and a stronger
  engaged side gains nothing.** Measured over 40,000 rolls each:

  | engager vs engaged (all traits alike) | won | escaped | countered |
  |-|-|-|-|
  | 0.60 vs 0.60 | 25% | 50% | 25% |
  | 0.80 vs 0.40 | 25% | 60% | 15% |
  | 0.95 vs 0.30 | 25% | 67% | 8% |
  | 0.60 vs 0.05 | 25% | 64% | 11% |
  | 0.05 vs 0.60 | 25% | 50% | 25% |

  The pass rush's own table behaves the same: 0.9 against 0.3, and 0.3 against 0.9, both win 25%. A multi-phase
  contest (trialOf) needs a win in every phase, so it compounds the 25%.
- **In the game:**
  - A line cut to a tenth of its blocking still wins 22% of its block steps (30% at full strength). It allows 3.9
    pressures a game against 3.1, and no more sacks.
  - Skill still counts through the size of a result (`by`, the ground gained) and through movement: speed, reach,
    reaction, pursuit, staying with a man.
  - That's why the places with real leverage are those whose work is movement: OLB +9.8 ± 2.7 points a game best
    against worst, CB +9.1 ± 2.9, MLB +5.0 ± 3.4. Everything else is within noise, QB (−1.2) and the whole line
    (+0.2) included.
  - Even there, a man's rating goes with his own yards only where the work is movement: a back's rating with his
    yards a carry +0.40 to +0.47, the line's +0.10.

**F3 Play calling already works the way the owner describes; the roll undercuts it.**
- Each staff plays its own men in the engine (camp, the preseason, the week's practice: `gridpractice.js`) and grades
  its plays by what they gained (GL-4). The book is chosen with those grades, and the week's plan weighs plays
  against the next opponent.
- In a game, the sheet draws from plays expected to work against what's coming (`offCall`), and the audible checks
  the play against the defence it reads (`callBeats`, `callCountered`).
- Style does follow the roster: a team's back's rating goes with its run share at +0.31 to +0.40.
- But the grades come from the same roll. A play grades well for its design and its luck, not because it suits these
  men, so better players can't make their plays grade better in any consistent way.

**F4 The market picks the right men but the wrong positions, because of how it values a position.**
- **Within a position it's right.** Draft order follows a man's rating at −0.72 to −0.87, pay follows it at 0.54 to
  0.70, and cuts keep the better man in 86% of pairs. (I'd suggested the staff's seen worth was close to noise; the
  cuts show it isn't. Withdrawn.)
- **Between positions it's wrong.** First-round picks over S6–14: RB 36, WR 29, QB 22, CB 22, OLB 16, MLB 7. The
  solver says OLB, CB and MLB are the only places that move games.
- **The cause is the importance read (OS-1r, WN-7).** It is the correlation between the EPA and WPA credited to a
  place's men and the team's winning:
  - It tracks how many plays a place is credited on (0.84–0.90 across places). QBs and backs are on nearly every
    play.
  - It misses uncredited work, which is where the OLB, CB and MLB value sits.
  - It reads a man's luck: his EPA a play carries from one season to the next at only 0.05–0.20.
  - It reads one season of 24 teams, which is mostly noise.
- **Not the cause:** the draft class's lean (OS-6a). The class mix stays steady: RB 60–73 a class, WR 109–129.

## Proposed requirements

**LV-1 Skill moves the roll's outcome, both ways, on every pairing.**
- The pick of traits still makes the contest (variety, styles, game plans). But the gap between the two sides'
  numbers in the traits picked shifts the result toward the better side on every pairing, not only opposites:
  - a stronger engager wins more, and is countered less
  - a stronger engaged counters more, and is beaten less
- Equal men keep today's split (25% won, 50% escaped, 25% countered). How far a gap moves it is a tuning number
  (`gapShift`), set so an elite man against an average one wins his contests clearly more often, and never always.
- *Test (a property, not an outcome rate):* the win share rises with the gap and the counter share falls, for both
  sides, in every table.

**LV-2 A place's importance comes from the solver, not from who was credited.**
- Each off-season (on the server), the league measures each place's leverage in its own engine: what moving a team's
  men there from the league's worse to its better men does to a game's margin. That's `tools/grid-leverage.mjs`'s
  swap test, with fewer games a place, pooled over seasons.
- That leverage replaces the EPA/WPA correlation as the place's importance in the wants, the board's bonus, the class
  lean and the pay ceilings.
- EPA and WPA stay the stats each man is shown and judged on within his place.
- *Cost:* about 16 places × 30 paired games, about 1,000 games, roughly 40 minutes a season on the server.

**LV-3 Re-measure after LV-1.**
- Run the swap test again and play the ten seasons forward again (market against control).
- Check that:
  - an elite man at a place moves its results consistently in the expected direction
  - a man's rating goes with his own production
  - play grades now differ by the men running them
  - the market's first rounds follow the measured leverage
- Nothing is tuned to a target; the measurement decides.

## Order

LV-1 first: until skill counts in the roll, no valuation can find much to value except movement. Then LV-2. Then
LV-3.
