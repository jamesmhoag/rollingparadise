# Grid Iron — anatomy of half a season (Stage 83, 17 December)

Ninety-six games, the first eight weeks of the season as the browser plays it (camp, preseason, each week's practice
against the opponent's film; seed 1, the same schedule as the 15-game run). Every snap was kept with every roll in it
(`DUMP=… node tools/grid-season.mjs 8`, then `node tools/grid-anatomy.mjs`): 11,291 plays from scrimmage, 4,912
designed runs, 6,299 dropbacks, 531,228 matchup rolls. All figures below are from that data unless marked.

## The patterns hold

| Pattern (15-game season) | Half season (96 games) |
| --- | --- |
| backs lead the league in catches | the top three catchers are backs (81, 68, 67); backs get 29% of targets |
| receivers short of yards | the top receiver has 612 yards in eight games; receivers 56.5% of targets at 6.7 air yards (median) |
| outside backers lead in tackles | the top three tacklers are outside backers (98, 85, 83) |
| few sacks, many tackles for loss | sacked on 3.0% of dropbacks; the tackles-for-loss leader has 23 to 6 sacks |
| one back carries it all | a team's top carrier has 91% of its carries in a game (median; 86% at the lower quartile) |

The league as a whole looks about right: 23.0 points a team a game, 4.9 a carry, 44% on third down, 0.9 turnovers.
It is the make-up underneath that is off. Several systems put it there, and they compound.

## 1. The passing game is called short

- **Drops**: one-step 35.4%, three-step 42.4%, five-step 12.3%, screens 6.2%, play action 3.5% of dropbacks. Three in
  four dropbacks are the quick game.
- **Concepts**: mesh 26.8% of all dropbacks (one-step, 1.2 air yards at the median), shallow 11.2%, sprint-out 10.9%.
  The deeper concepts are rare: post-wheel 4.1% (11.7 air), four verticals 2.7% (15.6).
- **By down**: on second down 45% of dropbacks are one-step and 12% screens; on third and 7 or more the median
  throw is 4.0 yards in the air and 58% are thrown short of the sticks.
- **Against the nickel fronts** (wide 4-2-5, over 4-2-5, dime 4-1-6: 3,174 dropbacks) the one-step drop is 41–44% of
  calls; against the 4-3 and the bear it is 24–27%, with more five-step and play action.

## 2. The passer reads two men, then checks it down

- A design's reads are cut to two (`js/content/griddesigns.js`: `reads … .slice(0, 2)`; the hot read keeps two as
  well). Nobody is ever a third read.
- To receivers: first read 6.8 air yards (median), thrown at 1.4 s; second read 2.1 air yards at 1.9 s; a man not in
  his reads (the check-down or hot), 12.0 air at 1.2 s (the hot slant).
- **Air yards do not grow with time**: the median throw is 1.6, 2.7, 1.5, 2.3 and 2.5 air yards in the bands under
  1.2 s, 1.2–1.8, 1.8–2.4, 2.4–3.0 and over 3.0 s. A passer who holds it longer is not throwing deeper.
- **A more open man deeper**: on 25.5% of throws another man was 5+ yards deeper, at least a yard more open and 3+
  yards from anyone. On throws to a back it is 43.0%, almost always a receiver (1,859 receivers against 206 ends).
- So **backs get 29.0% of targets**: 1.6 yards *behind* the line at the median, caught 82%, 4.4 yards a catch.
  Thirty-four per cent of the throws to a back were to a man not in the reads, 31.5% to a back as the first read
  (screens and the sprint-out, flood and stick flats).

## 3. The rush wins at once, and almost never gets there

- **18.2 passrush rolls a dropback**; the rusher wins 6.7 of them; a rusher wins at least one on 92.3% of dropbacks,
  the first at **1.2 seconds** (median), whatever the drop.
- **The ball is out at 1.8 s** on a three-step drop and 2.3 on a five-step (median). For comparison, PFF's league
  average time to throw in the NFL was 2.79 s in 2023 ([PFF](https://www.pff.com/news/nfl-quarterbacks-are-holding-the-ball-longer-than-ever-the-trends-behind-time-to-throw/)).
- **Rushers got to the passer** (a sack roll) on 1,063 dropbacks, and sacked him on 192 of those (18%): 3.0% of
  dropbacks. A rusher's win is a step round his man, not a way through (GM-12k), so most dropbacks are "pressured"
  and very few are sacks.
- **Pressure is not what makes the throws short**: with no rusher's win before the throw the median throw is 1.3 air
  yards (1,893 throws, at 1.1 s); with one win, 3.9; with three or more, 2.0. The calls and the reads (sections 1 and
  2) shorten the game before the rush does.
- **By matchup**: a tackle on a guard 48.1% the rusher's, on the centre 44.6%; an end on a tackle 34–37%; the
  blocker's counter 9–18%.

## 4. The matchup solver gives the engager an edge when the two are alike

- The rule (MX-1): both pick a trait by their numbers; the **same trait is the engager's win**, the opposite the
  engaged's counter, anything else an escape. With even picks that is 25 / 50 / 25.
- Like men pick alike. A tackle and a guard are both power men (defending power 0.86 against blocking power 0.88 on
  the rosters), so they clash **power on power 32% of the time — always the rusher's win**.

| kind (engager) | rolls | engager wins | counter | same trait picked | men with the same best trait: win / counter | different best trait: win / counter |
| --- | --- | --- | --- | --- | --- | --- |
| passrush (rusher) | 119,491 | 37.0% | 15.8% | 37.0% | 38.3% / 15.0% | 28.7% / 20.7% |
| runblock (blocker) | 88,575 | 41.9% | 6.4% | 36.5% | 44.3% / 6.0% | 31.8% / 8.2% |
| climb (blocker) | 69,453 | 36.4% | 7.4% | 31.1% | 41.1% / 6.2% | 28.0% / 9.6% |
| route (receiver) | 49,293 | 29.5% | 16.5% | 29.5% | 30.7% / 15.3% | 27.7% / 18.4% |
| tackle (tackler) | 8,351 | 31.4% | 8.4% | 27.2% | 34.5% / 7.5% | 30.4% / 8.7% |
| tackle from behind | 10,005 | 35.2% | 3.9% | 29.0% | 42.8% / 3.0% | 32.3% / 4.2% |

- The edge feeds the rush (section 3), the blocking in the run game (the blockers' 42% against a 6% counter) and
  the tackling (a broken tackle is a counter: 4–8%).
- Where the counter is also lower is the MX-9 shift: on opposite picks the stronger man moves it a step, and the
  blocker (power 0.88) is usually stronger than the man trying agility against him (runblock: opposite picks become
  the counter only 30.6% of the time).

## 5. The backers make the tackles because that is where the ball ends

- Outside backers are 12.5% of the defenders on the field (40.8 snaps a game: off for the nickel), and make **32.9%
  of run tackles, 21.1% of pass tackles and 27.9% of first hits on runs**.
- **On runs**: the outside runs end at them. Stretch, sweep and toss are 35.6% of carries and 660 of the outside
  backers' 1,543 run tackles (stretch 300, sweep 257, toss 103).
- **On passes**: the short game ends at them. 28.1% of the tackles after throws to backs are outside backers'; the
  short crossers and flats too (307 after throws to receivers, 182 to ends).
- One outside backer: 6 tackles a game at the median, 12 at the 90th percentile, 18 at most; middle backer 7 / 11 /
  17. Corners: 3 / 6 / 12.

## 6. Tackles for loss come from the run game

- 492 runs were stopped behind the line: 202 by an end, 87 a strong safety, 65 a middle backer, 60 a tackle.
- Losses by scheme: counter 27.1%, power 17.5%, toss 13.5% (the pulling and pitching plays); stretch, sweep, zone,
  dive and duo 7–9%; against the bear 13.1%.
- The ends' sacks stay few (section 3), so the leaders' tackles for loss run three or four to one over their sacks.

## 7. Nobody comes off the field

- **The top back** has 91% of his team's carries in a game (median); 15% of team-games he had every one. Bench backs
  play 10 snaps a team-game.
- **The defensive line never rotates**: bench ends 0.3 snaps a team-game, bench tackles 2.6. Linebackers 0.1–0.4.
- Receivers and corners do (14.6 and 30.0 bench snaps a team-game: the packages).
- **Wind wears down but bites little**: a back's legs go from 0.92 over his first five carries to 0.67 over his 26th
  and later, while his yards a carry go 5.3 → 4.7 → 4.5 → 4.8 → 4.3 → 4.7 across those bands.

## What it adds up to

The totals land near football, but the parts don't:

1. **A short passing game by design and by decision**: three dropbacks in four are one- or three-step, mesh alone is a
   quarter of them, the passer reads two men and then dumps it, and holding the ball longer doesn't make him look
   deeper. That is what fills the backs' catch totals and keeps the receivers' yards down. It isn't the coverage:
   targets are 2.5–3.5 yards from the nearest man at the median, and a quarter of throws pass up a deeper, more open
   man.
2. **A matchup solver that pays the engager when the two are alike**: alike men pick alike, and the same pick is the
   engager's. So the rush wins nearly every dropback within 1.2 seconds (feeding the short game), run blocks rarely
   get countered, and tackles rarely get broken.
3. **The rush's win is a step, not a sack**: constant pressure that the quick ball beats, so sacks stay few while
   ends pile up tackles for loss on runs.
4. **No rotation**: one back takes nine carries in ten, the line plays every snap, and wind barely costs anything,
   so the volume all lands on the starters. The backers' tackle totals are where the outside runs and the short
   passes end.

Threads 1 and 2 interact (an early rush gives the quick game a reason to be quick; the quick game hides how early
the rush is), but the data separates them: with no rusher's win before the throw it is still 1.3 air yards.

## Not looked at here

Special teams, penalties, clock and two-minute play, the coaching staff's learning over the weeks, injuries. The
match-up system itself is for the next conversation, as the owner asked.
