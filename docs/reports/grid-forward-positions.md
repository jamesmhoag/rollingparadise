# Grid Iron: twenty seasons forward on the new play calling, by position (24 December)

The live league was played forward twenty seasons (5–24) on the game with calls worth what they net (CI-1 to CI-5,
game `ee89b17`, forward/calling-1223). Seasons 5–14 are covered in docs/reports/grid-forward-calling.md. Seasons
15–24 were played on to see whether the league settles and to look for odd trends place by place.

The two earlier ten-season runs serve as controls for seasons 5–14: pocket-1223 (game `9e5a7bb`, the old calling) and
epa-wpa (game `0a20c03`). The tables come from `tools/league/forward.mjs` and `tools/league/positions.mjs`. Values are
means over five-season blocks, per team per game unless marked. NFL figures are a signal, not a target.

## The league line

| | S5–9 | S10–14 | S15–19 | S20–24 | S24 |
|-|-|-|-|-|-|
| points | 28.3 | 30.3 | 32.3 | 30.6 | 28.9 |
| passing / rushing yards | 278 / 126 | 301 / 122 | 328 / 116 | 307 / 120 | 282 / 126 |
| run share | 42.1% | 40.5% | 38.0% | 39.3% | 41.9% |
| completion % | 63.2 | 63.6 | 63.9 | 64.3 | 65.0 |
| yards an attempt | 8.04 | 8.46 | 8.73 | 8.46 | 8.20 |
| yards a carry | 5.00 | 5.02 | 5.01 | 5.04 | 5.02 |
| sacks | 3.66 | 3.58 | 3.57 | 3.53 | 3.48 |
| interceptions thrown | 1.07 | 1.07 | 1.09 | 1.08 | 0.97 |
| passer EPA a game | 4.3 | 6.3 | 8.8 | 7.1 | 5.4 |
| win % spread (sd) | 0.15 | 0.15 | 0.14 | 0.16 | 0.11 |

The passing game rose for fifteen seasons and has been coming back down since. Scoring, yards an attempt, passer EPA
and run share all peaked in S15–19 and are now back near their S5–14 levels. Yards a carry, sacks and interceptions
hardly moved in twenty seasons.

## Ratings by place: level now

The mean rating of all men at each place rose from S5 in all three runs. The pocket and epa-wpa runs rose at about the
same rate over S5–14, so the rise comes from the off-season, not the calling. It has stopped:

| mean rating, all men | S5–9 | S10–14 | S15–19 | S20–24 |
|-|-|-|-|-|
| QB | 0.713 | 0.740 | 0.759 | 0.753 |
| RB | 0.669 | 0.687 | 0.684 | 0.690 |
| WR | 0.640 | 0.657 | 0.656 | 0.657 |
| TE | 0.542 | 0.557 | 0.564 | 0.565 |
| DE | 0.605 | 0.614 | 0.627 | 0.635 |
| DT | 0.486 | 0.505 | 0.501 | 0.496 |
| OLB | 0.591 | 0.596 | 0.594 | 0.599 |
| MLB | 0.583 | 0.594 | 0.602 | 0.609 |
| CB | 0.641 | 0.659 | 0.655 | 0.654 |
| FS | 0.596 | 0.602 | 0.604 | 0.612 |
| SS | 0.629 | 0.640 | 0.632 | 0.649 |
| K | 0.749 | 0.792 | 0.831 | 0.831 |
| P | 0.714 | 0.756 | 0.773 | 0.772 |

- Most places stopped rising by S10–14.
- QB, K and P kept rising longest and levelled by S15–19.
- DE and MLB edged up about 0.01 over the last ten seasons.
- The best man at each place hardly moved over the twenty seasons. The rise was in the depth of each roster.

Kickers and punters are getting older: their mean age went from 26.8 to 29.2 and 25.2 to 28.7, and their seasons in
the league from 5.2 to 7.8 and 3.6 to 7.1. Their pay stayed under 1% of the league's each. Teams keep good specialists
cheaply and for a long time. Field goals held at 89–91% and punts at about 45 yards.

## The passers against the coverage: a swing, not a drift

| | S5–9 | S10–14 | S15–19 | S20–24 | S24 |
|-|-|-|-|-|-|
| passer EPA a play | 0.107 | 0.155 | 0.204 | 0.168 | 0.136 |
| CB EPA a game | −7.0 | −7.8 | −9.3 | −8.4 | −7.1 |
| FS EPA a game | −5.1 | −5.6 | −6.0 | −5.8 | −5.9 |
| yards a target allowed, CB | 9.9 | 10.3 | 10.7 | 10.2 | 9.9 |
| yards a target allowed, FS | 10.5 | 11.6 | 11.4 | 10.9 | 10.7 |
| WR EPA a game | 9.1 | 10.8 | 13.0 | 11.3 | 9.8 |

- Through S19 this looked like the one trend that wasn't levelling off. Passer EPA a play peaked at 0.231 in S19.
  Corners' EPA was at its worst, −10.5 a game, in S17.
- By S24 both are back to their S5–9 values.
- Ratings were level on both sides while this happened, so it doesn't come from the men getting better or worse.
- The old-calling run doesn't show it over S5–14 (passer EPA a play flat at about 0.01–0.05). It belongs to the new
  calling, and to how teams' calls, practice and film settle against each other.
- One run can't show whether the swing will come back, or how long it takes.

Quarterbacks have spread apart: the spread of yards an attempt across the 24 starters went from 1.00 to 1.30. The best
passers are pulling away from the rest even as the league's passing came back down.

## Who does what (shares of the league's totals)

These held steady for twenty seasons:

| | S5–9 | S20–24 | NFL (a signal) |
|-|-|-|-|
| DE / DT / OLB / MLB share of sacks | 54 / 19 / 17 / 8% | 54 / 18 / 17 / 8% | edge rushers carry most |
| CB / FS / SS share of interceptions | 39 / 13 / 15% | 37 / 14 / 15% | – |
| RB share of carries | 80.5% | 80.0% | about 85% |
| WR / TE / RB share of targets | 61 / 22 / 17% | 62 / 21 / 18% | about 60 / 20 / 20% |
| top WR's share of his team's targets | 17.8% | 17.8% | about 25% |
| catch rate, WR / TE / RB | 59 / 64 / 81% | 60 / 66 / 82% | about 63 / 70 / 77% |

## Standing differences from the NFL signal

These are the same in every run and didn't trend:

| | calling run | pocket run (S5–14) | epa-wpa run (S5–14) | NFL (a signal) |
|-|-|-|-|-|
| punts a team-game | 6.4–6.7 | 6.4–6.7 | about 5.0 | about 4 |
| sacks per drop-back | 8.2–9.7% | about 9% | about 5% | about 7% |
| top WR's share of targets | about 18% | – | – | about 25% |

- **Punts.** Every run has more short drives than the NFL. The punt count came in with the field-size and pocket
  changes (epa-wpa → pocket), not with the calling.
- **Sacks.** The rate came in with the pocket work and has stayed in the 8–10% band.
- **The top receiver.** He is under-targeted, as noted before the calling changed.

## Pay by place (share of the league's pay)

| | S5–9 | S10–14 | S15–19 | S20–24 | S24 |
|-|-|-|-|-|-|
| QB | 8.7 | 12.5 | 13.3 | 11.8 | 12.1 |
| WR | 15.7 | 16.1 | 14.1 | 15.8 | 17.7 |
| OL | 16.1 | 13.9 | 11.9 | 13.2 | 9.7 |
| CB | 10.9 | 10.5 | 11.4 | 9.2 | 8.3 |
| DE | 8.2 | 7.5 | 7.4 | 9.8 | 10.9 |
| OLB | 6.7 | 7.6 | 7.7 | 9.1 | 10.5 |
| DT | 6.2 | 6.6 | 5.2 | 3.9 | 3.8 |
| RB | 4.5 | 5.6 | 5.8 | 4.9 | 5.5 |
| TE | 4.7 | 5.5 | 5.6 | 5.2 | 5.7 |
| MLB | 5.7 | 5.3 | 6.3 | 6.6 | 5.3 |
| FS / SS | 3.7 / 3.4 | 2.1 / 2.4 | 2.6 / 4.7 | 3.6 / 2.9 | 4.1 / 2.4 |
| K / P | 1.0 / 1.0 | 0.8 / 0.9 | 0.9 / 0.8 | 0.7 / 0.8 | 0.8 / 0.8 |

- In S20–24 pay moved toward the edge rushers. DE and OLB went from 15% together in S15–19 to 21% in S24, and the
  league's reads ranked DE and OLB high in four of the five off-seasons.
- DT's share fell steadily, to 3.8%, while DT ratings stayed level. DT EPA a game eased from 1.7 to 1.4.
- OL's share drifted down to 9.7% in S24, from 20% at S7.
  - **Corrected 25 December** (docs/reports/grid-league-issues.md): the zero below was a bug in our report tool, which
    looked for the position "OL" where the season lines name LT, LG, C, RG and RT. The line's EPA is about −2 a team-game
    and the market's read does see it. The original note:
  - The offensive line carries no EPA in the season stats (its EPA a game is 0 in every season of every run). The
    market's EPA side can't see it, so it reaches the reads only through WPA.
  - This is structural. If the line should be valued for protection and run blocking, the league can't see that from
    EPA as recorded.

## The league's read (importance, top three, before each season)

| | |
|-|-|
| S16–19 | SS / QB / CB (S16), QB / RB / CB (S17), OLB / MLB / CB (S18), QB / WR / DE (S19) |
| S20–24 | QB / MLB / TE, QB / OLB / DE, QB / WR / DE, WR / QB / CB, QB / DE / WR |

QB has led or come second in every off-season since S7. Below QB the read moves from season to season. WR and the pass
rush are the most frequent.

## Parity and carry-over

| | S5–14 | S15–24 |
|-|-|-|
| win % spread (sd) | 0.15 | 0.15 (0.11 in S24, the tightest yet) |
| win % carried from last season | +0.11 | +0.16 |
| points carried | +0.17 | +0.47 |
| run share carried | +0.54 | +0.60 |
| starters' rating with win % | +0.19 | +0.17 |

The league stays even, and ratings still only weakly decide records. Teams now carry their scoring and their style from
season to season more than their record.

## Verdict

Nothing glaring is left. The two trends that looked worrying at S14 have resolved:
- Ratings rising at every place levelled off by S15–19.
- The passing game pulling away from the coverage came back to its S5–9 level by S24.

The standing differences from the NFL signal didn't move and predate the calling:
- punts at about 6.5 a game
- sacks at about 9% of drop-backs
- the top receiver under-targeted

Worth knowing, not glaring:
- The offensive line carries no EPA, so the EPA side of the market can't value it, and its pay has drifted to 9.7%.
- DT's pay keeps falling (3.8%).
- Specialists are ageing on cheap contracts.
- Quarterbacks are spreading apart.
