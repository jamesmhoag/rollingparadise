# Grid Iron: a test season after Stage 85

Built from main at b8491bd, which carries the whole proposal (A–E; F recorded only). One regular season: 24 teams,
15 weeks, 180 games, seed 1, camp of 10 games a team, preseason of 3, and each week's practice against the
opponent's film. It ran on `tools/grid-season.mjs 15 10 1` with DUMP rows, and the anatomy came from
`tools/grid-anatomy.mjs`. The injury figures come from a second run of the same seed's first 4 weeks (48 games),
after injury counts were added to the season tool.

The comparison is with the Stage 83 anatomy (96 games, half a season, before the proposal).

## The league

| | Stage 83 | Stage 85 |
|---|---|---|
| points a team a game | 23.0 | 23.3 |
| yards a carry | 4.9 | 4.8 |
| third downs | 44% | 39.8% |
| turnovers a team a game | 0.9 | 0.9 |
| completion | — | 70.1% |
| sacked, of dropbacks | 3.0% | 4.5% |
| one-score games | — | 45.6% |
| best and worst records | — | 12–3 and 5–10 |

## What changed, measured

| | Stage 83 | Stage 85 | What did it |
|---|---|---|---|
| one-step drops | 35.4% | 24.0% | PC-2: a concept's own drop (mesh, four verts, post-wheel and Y-cross are no longer one- or three-step) |
| three-step drops | 42.4% | 36.8% | |
| five-step and seven-step drops | 12.3% | 29.9% | |
| mesh, of dropbacks | 26.8% | 6.1% | |
| reads a throw went to | first or second only | first 39.5%, second 31.8%, third to fifth 16.1%, not a read 12.5% | PC-4: N reads; the backs come last |
| a deeper, more open man passed up | 25.5% (43.0% on throws to backs) | 20.3% (37.7%) | |
| targets to backs (RB+FB) | 29.0% | 29.3% | unchanged (see below) |
| passrush rolls / rusher wins a dropback | 18.2 / 6.7 | 22.4 / 8.2 | longer drops: the passer holds it longer |
| a rusher win before the throw | 92.3% | 95.0% | |
| top carrier's share of a team's carries in a game (median) | 91% | 86% | PU-2: men by fit; the backup comes on for his own skill |
| outside backers' share of run tackles | 32.9% | 30.9% | |

## Who played (PU, PR-3)

- **Bench snaps a team-game**: WR 36.7, CB 31.4, RB 21.7, TE 12.3, MLB 11.7, NT 10.1, FB 9.7, SS 6.5, DT 4.0,
  DE 2.2, OLB 1.7, LG 1.6. QB, C, LT, RG and RT 0.
- **By tier** (carries / targets): starters 74.9% / 56.8%; role men 13.1% / 9.8%; depth men 1.9% / 21.7% (the
  third and fourth receivers in 10 and 11 personnel are depth-chart men); stars 2.5% / 6.7%; men signed in season
  7.6% / 5.0%.
- **Stars do more with the ball**: 42.1% success on carries (starters 35.7%), 8.1% losses (12.1%), 10.7 yards a target
  (7.9).

## Injuries and the injured list (PI)

- 2.3 men hurt a game; 0.4 a game out for weeks (17 in 48 games), 12 of them long enough (4+ games) for injured
  reserve.
- Over the full season 37 men signed off the street played. Several signed backs took over the carries: 157
  carries for 898 yards for one, 155 for 621 for another, and 118 for 823 for a third.

## Draft (PD), from the earlier offseason run

Starters kept their jobs 85% after one season and 64% after three. Season one had 30 rookie starters (13 of them
first-rounders), and there were 83 pick trades. This test season is season 0, so no draft ran in it.

## What still looks off (findings, not changes)

1. **Workhorse backs.** The top backs carry about 29 times a game (342–442 carries in 15 games), and the leader has
   2,443 yards. Under PU-2 the man with the best fit plays, and for carrying that is the same man every run. His
   wind stays above `spent` (0.88 on his 26th carry and later), so tiredness never takes him off. The backup's 21.7
   snaps come on passing downs, where catching or blocking decides.
2. **The line barely rotates.** DE 2.2 and DT 4.0 bench snaps a team-game. The rush men's wind doesn't fall below
   `spent`, and the staff's estimate rarely puts a backup above a starter.
3. **Backs still draw 29% of targets.** 35.9% of throws to a back are to a man not in the reads (the hot or check-down),
   and the backs as the last read get 445 throws at −1.5 air yards. More reads moved the receivers' throws deeper:
   third reads 8.4 air, fourth 9.5. They did not move throws away from the backs.
4. **A rusher wins on 95% of dropbacks by 1.2 s.** Sacks rose to 4.5% with the longer drops. The pocket at the throw
   (PC-5): the passer 7.4 yards deep, the deepest rusher 2.8 yards past the line, the nearest man 4.6 yards from
   the passer (medians). PC-5's landing behaviour waits on these figures.
