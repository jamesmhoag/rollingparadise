# Grid Iron: reads, the open man, and receiver production (proposal, for review)

This is for review before anything is built. The figures come from the Stage 86 season (180 games, main at f605682) and
an 8-game read count.

## What is wrong now

- **The passer's read is a duel with one defender.** Today the read is the passer against the cover man on that
  receiver. The requirements say otherwise: GM-13 defines open as "his route won its ground, or no defender near him in
  a zone", and GM-13j's prop is "a route against what is round it". The passer reads a *situation*, not a man.
- **A fooled read on an open man passes him up.** In 8 games, 97 of 312 open reads against a cover man (31%) were
  fooled and skipped (GM-13d). The roll's odds don't change with how open the man is: a receiver five yards clear is
  misread as often as one barely open.
- **The cover man never reads the passer during a route.** His read of the passer (`qbeye`) only starts once the passer
  is loose.
- **A receiver whose route has ended stands still** until the passer goes round his reads again. Only then does he
  go into the scramble drill (GM-13r).

## Other signs behind the low receiver numbers (Stage 86 season)

| Sign | Figure |
|---|---|
| Runs called, though the pass gains more in every down group | 56% of plays. On first down: 70% runs, 4.6 a carry against 6.3 a dropback. Second and long: 49% runs, 5.3 against 7.5 |
| Short drops and short concepts | 1- and 3-step drops are 60% of dropbacks. The top concepts are slant-flat, quick out and curl-flat; a WR's median air yards are 7.7 |
| Wide-open throws gain little | Throws at 5+ yards of separation: 81.8% caught for 7.5 yards a throw, against 10.2 at 2–3 yards. The open men are the short ones |
| A deeper, more open man passed up | 16.3% of throws |
| Targets go to the depth chart | Depth-chart men got 17% of targets: the third and fourth receivers in 10 and 11 personnel |

The call mix is the biggest single lever: the pass outgains the run in every down group and is called less in most.
How the staff grades its book against its men, so that runs come out ahead, needs a look of its own. This proposal
doesn't change it.

## Requirements, as settled (built in Stage 87)

| ID | Requirement |
|---|---|
| RD-1 | **The read is the passer against the picture (a prop).** The prop's number is how hard the route is to read: the men near where the ball would meet it (a man covering it, or one coming onto it; a man on another route who stays there doesn't count) and how close the closest is to getting a hand there. It is hardest when the call is close either way, and harder with two men on it. Read: he sees it as it is. Unsure: a beat more, once. Turned round: he sees it the other way (a covered man is seen open only where a zone baits his second read, GM-13d). |
| RD-2 | **Single coverage can be beaten by the route against the cover man's position; double is harder.** Both come through RD-1's number (the closest man's margin, and +0.12 for each extra man on it). Open itself stays physical (GM-14c). |
| RD-3 | **Open but doubted: no skip.** He pump fakes at it, which moves only a cover man who is reading him: GM-20's check, and if bitten the man comes off the route a step. Then he throws it anyway, placed away from the nearest man by `awayBall` (less the better his touch). The receiver goes to get it (GM-25). This replaces GM-13d's skip for an open man. |
| RD-4 | **A few stars, with subtle edges where their strengths are.** One to three stars at each position across the whole league (35), each with one or two real strengths. A star receiver whose strengths are in his hands or feet counts as open `starEase` yards closer to a man. A star passer with strengths in his eyes or touch reads pictures `starRead` easier; one with strengths in his arm or accuracy misses by `starPlace` less. The rolls still roll. |
| RD-5 | **The scramble drill is a read.** At his route's end (a route that runs on never ends), or when the passer starts his reads again or goes on the move, a receiver reads for room a beat at a time. He weighs the spots round him and where he is by the room there and whether the passer can see it and throw to it. Read: the best spot. Nothing in it: where he is. Turned round: the next best. |
| RD-6 | **The cover reads the passer as his call asks.** A zone man reads the passer as part of his job; a man-to-man one only when the route lets him (his man sitting, slowed or done). A read takes time, at a rate set by his technique, and while he reads he is slower on his man (`readCost`, less with technique), so he can lose the route. The read is against what the passer gives away (staring and set: easy; eyes elsewhere: hard). Read: he has the route's timing and sits on it or breaks as the ball leaves. Turned round: he bites. At the throw, a man who read it breaks at once, one just fooled is a beat late, and one caught mid-read is half a beat late. |
