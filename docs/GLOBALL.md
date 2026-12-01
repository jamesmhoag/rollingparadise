# Globall

The Sports Book's football, renamed from Xoccer: **Globall**. Eleven a side on a full pitch, on the same TV as Prize
Packing and FastCar (docs/SPORTS-TV.md; Stage 1 holds for it). Same 160×120 picture, same four colours, same CRT, same
low-res pixel style. The rules are a faceoff like Packing's (both sides pick at once, a read decides it), but played
across a pitch by 22 players: the ball carrier against whoever marks them, up the field to a shot, and a goalkeeper who
reads the shot. A locked stadium camera follows the ball goal to goal; close-ups for the moments; a pre-match, announcers,
a crowd and a referee.

Each requirement has an ID and says how to check it. **Auto** means `npm test` checks it (`tests/globall.mjs`);
**Report** means the balance report prints it (`npm run report:globall`); **Lab** means open `tv.html` (Globall: match
/ Globall: studio; a seed that goes to penalties shows the shootout) and look; **Game** means play it in the Sports Book.

Where it lives: the rules and the broadcast's beats in `js/sport/globall.js`, the pictures in
`js/ui/channels/globall.js`, the clubs and players in `js/content/clubs.js`, the numbers in `js/content/tuning.js`
(`globall`), the Book's side in `js/run.js`.

| ID | Requirement | Check |
| --- | --- | --- |
| GL-0 | Xoccer is renamed **Globall** everywhere: the wall label, the odds board, the tuner, the code. Its test card is replaced by the game. | Auto · Game |

## Stage 8 — The pitch and the teams

### The pitch

The pitch is a grid of **zones**: five long (own box, own half, midfield, opponent half, opponent box) by three across
(**left, centre, right**). Each end has its **goal box** (six-yard box) inside the **penalty box**.

| ID | Requirement | Check |
| --- | --- | --- |
| GF-1 | The pitch: halfway line and centre circle, both penalty boxes and goal boxes, penalty spots and arcs, corner flags, goals with nets. Every player and the ball has a place on it (zone, and a position within it). | Auto · Lab |
| GF-2 | Every place on the pitch is **left, centre or right**; that side decides which shot targets are open (GR-12). | Auto |

### The players

Eleven a side: **1 goalkeeper, 4 defenders, 4 midfielders, 2 forwards** (4-4-2). Each plays their own range of the
pitch, moving up with possession and back without it.

| Position | Range |
| --- | --- |
| Goalkeeper | Their goal box and penalty box; out of the box only with risk (GR-17) |
| Defender | Their goal box to midfield |
| Midfielder | Their goal box to the opponent's goal box |
| Forward | Midfield to the opponent's penalty box |

| ID | Requirement | Check |
| --- | --- | --- |
| GP-1 | Every player stays in their position's range, advancing as their team has the ball and retreating as it loses it, holding a shape (lines, and left / centre / right). | Auto |
| GP-2 | The nearest defending player, of any position, goes to **mark** the ball carrier. | Auto |
| GP-4 | Without the ball, everyone is drawn toward it as far as their place allows: the side of the pitch the ball is on fills up and the far side opens. | Auto |
| GP-3 | Midfielders and forwards can shoot; defenders can, rarely; the goalkeeper never does (but in a shootout, GR-24). | Auto |

### The clubs

| ID | Requirement | Check |
| --- | --- | --- |
| GC-1 | A league of clubs (`js/content/clubs.js`), each with a name, a kit (in the four colours: light or dark shirt, a pattern), a squad of 11 with names, numbers and positions, and a record (played, won, lost, goals for and against) and form. | Auto |
| GC-2 | Every player is one of the twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly); a squad mixes them. | Auto |
| GC-3 | A match puts up two different clubs. A settled match adds to both records, kept in this browser across runs; the record before the match is shown as it stood when the bet went on. | Auto |
| GC-4 | The league: whenever a Globall match settles, and on every new floor, the other clubs play too, so records drift apart. | Auto |

## Stage 9 — The rules

### Marked: the faceoff

The ball carrier moves up the field until a defender comes to mark them. Then, every **play**, the carrier and the marker
each pick a move at the same time.

The carrier picks **pass**, **press** (run up field) or **juke** (step inside and dodge the mark). The marker picks
**tackle**, **chase** or **poke** (poke tackle, knock the ball out). Each of the marker's moves beats one of the
carrier's; against the other two, the carrier's move goes through.

| Carrier ↓ / marker → | Tackle | Chase | Poke |
| --- | --- | --- | --- |
| **Pass** | The pass goes: back to the nearest teammate, unless intercepted (GR-4) | The pass goes, as left | **Poked**: the ball is knocked loose (GR-5) |
| **Press** | **Tackled**: the marker takes the ball | Runs up field; the marker keeps up, still marked | Runs up field clear of the poke; still marked, further on |
| **Juke** | **Dodged**: a step inside, the tackle missed; unmarked | **Chased down**: no ground gained, still marked | **Dodged**: a step inside; unmarked |

| ID | Requirement | Check |
| --- | --- | --- |
| GR-1 | A marked carrier and their marker pick at once, from pass / press / juke and tackle / chase / poke, resolved as in the table: tackle beats press, chase beats juke, poke beats pass. | Auto |
| GR-2 | Press gains ground but keeps the mark; juke shakes the mark but gains little ground. | Auto |
| GR-3 | A marked carrier cannot shoot. | Auto |
| GR-4 | **Passing marked**: the ball goes back (or square) to the closest teammate. Any defender near the line of the pass may intercept it. | Auto |
| GR-5 | **A loose ball** (poked, or a shot blocked) goes to the nearest player, either team, by a short scramble. | Auto |
| GR-25 | **Passing pays**: carriers pass a lot (marked or not), and a pass across the pitch, away from where the defence has been drawn (GP-4), is less likely to find its receiver marked than a short one. | Auto |
| GR-6 | The picks lean to the situation (pass more when deep in their own half, juke and press more near the box; markers poke more where passes are likely), never always the same. | Auto (spread) |

### Unmarked: run, pass or shoot

| ID | Requirement | Check |
| --- | --- | --- |
| GR-7 | An unmarked carrier chooses **run** (up field until a defender comes to mark), **pass** or **shoot**. | Auto |
| GR-8 | An unmarked pass may go any way, forward too; it can still be intercepted, more likely the further up the field it is played into the defence. | Auto |
| GR-9 | Players shoot only when unmarked and with the ball, and tend to only near or in the box: the chance of shooting rises steeply from outside the penalty box in. | Auto · Report |

### The shot

The goal has **six targets**: **high post, low post, high corner, low corner, high** (over the keeper) and **between
the legs**.

Five angles across the pitch decide what a shot can aim at:

| Shooting from | Targets open |
| --- | --- |
| Far left or far right (a tight angle) | 2: the far post and the far corner |
| Left or right | 4: high post, low post, high corner, low corner |
| Centre | All 6, less any that defenders in front take away |

| ID | Requirement | Check |
| --- | --- | --- |
| GR-10 | A shot first rolls to **miss** (wide or over), more likely the further out and from a tight angle. A miss is a **goal kick** (GR-15). | Auto |
| GR-11 | On target, the shooter picks one of the open targets and the goalkeeper picks one at the same time: the same one is a **save**; any other is a **goal**. | Auto |
| GR-12 | From far out wide only the far post and the far corner; from left or right only four targets are open; from the centre all six, but each defender between the shooter and the goal takes one away (they can leave as few as two). The centre has the most targets and the most defenders. | Auto |
| GR-13 | A shot at a target a defender is covering is **blocked**: knocked out for a corner (GR-16), or loose. | Auto |
| GR-14 | A save is a **catch** (the goalkeeper's ball, GR-18) or a **parry** knocked out for a corner (GR-16). | Auto |
| GR-15 | **Goal kick**: the goalkeeper passes, unmarked and uncontested, to a defender. | Auto |

### Corners

| ID | Requirement | Check |
| --- | --- | --- |
| GR-16 | **Corner kick**: the attacking team gathers its midfielders and forwards around the goal; the kicker crosses to the **near post**, the **penalty spot** or the **far post**, and the defence picks one to crowd. Read right: headed clear, a loose ball (GR-5). Read wrong: the player there gets a **header** or a **shot**, taken as a shot from there (GR-10–13, a header missing more often). | Auto |

### The goalkeeper

| ID | Requirement | Check |
| --- | --- | --- |
| GR-17 | The goalkeeper stays in the penalty box; coming out to a through ball is a risk: win it, or leave the goal open (a shot into an empty goal from there cannot be saved). | Auto |
| GR-18 | A caught ball goes back into play as a **punt** deep up the field (to whoever wins it) or a **roll** to a defender. | Auto |

### Kick-offs, time and the result

| ID | Requirement | Check |
| --- | --- | --- |
| GR-19 | Each half, and play after every goal, starts with a **kick-off** from the centre circle. The halves alternate who kicks off; after a goal, the team scored on kicks off. | Auto |
| GR-20 | Two **halves** of 45 minutes. The match clock runs on, play by play, and each half gets **stoppage time**, a whole number of minutes (1–5), shown when the half's time is up. | Auto |
| GR-21 | Level at full time: two periods of **extra time**, each half as long (22:30, with their own stoppage). | Auto |
| GR-22 | Still level: a **penalty shootout**, five kicks a side, then one each until one side leads after an equal number. | Auto |
| GR-23 | A penalty: the kicker misses 1 time in 10; otherwise the goalkeeper saves 1 in 6; the rest go in. | Auto |
| GR-24 | The shootout kickers are each side's outfield players in turn (forwards, then midfielders, then defenders), the goalkeeper eleventh. | Auto |

### Fairness, the seed and the bet

| ID | Requirement | Check |
| --- | --- | --- |
| GS-1 | The same seed always plays the same match (watching and not watching agree). | Auto |
| GS-2 | **Escalating bets** on a club, each a longer price than the one before: **to win** (shootout and all), **to win in normal time**, **to win by two or more** in normal time. | Auto · Game |
| GS-3 | Whether the bet comes in is drawn from its posted odds when it is placed, and the match is played out to agree (who wins, when, by how much). A bet that would pay even money or less is not offered, but the plain win always stands. | Auto |
| GS-4 | The odds lean to form and the records, as Packing's lean to streaks; by default every match is a coin flip and the odds are the House's price (tuner). | Auto |
| GS-5 | The odds board: a row for each club, columns Win, 90 min, Win by 2. | Game |
| GS-6 | Every number in Stages 8–9 is in the Gameplay tuner (Build → Tuner → Globall). | Auto (hovers) |
| GS-7 | Typical matches score like football: the report prints goals a match, shots, saves, corners, how often it goes to extra time and to penalties, and the rules are tuned from it. | Report |

## Stage 10 — The broadcast

### Views

| ID | Requirement | Check |
| --- | --- | --- |
| GB-1 | **The stadium camera**: one locked perspective from high in the main stand, never changing its angle; it slides along to follow the ball from goal to goal. | Lab |
| GB-2 | In the stadium view the players are small and plain (a few pixels, the two kits light and dark, the keepers marked out), but the ball is always visible, and the players round it suggest every verb: dribbling, passing, juking, pressing, tackling, chasing, poking, intercepting, shooting, saving, heading. | Lab |
| GB-19 | **A goal sinks into the net**: on the stadium camera the ball crosses the line, the net takes most of its pace, it drops and rolls a touch back out, the mesh drawn over it with a bulge behind; then a shot from behind the goal: the ball comes at the camera, the net balloons toward us and springs back, and the ball drops. | Auto (order) · Lab |
| GB-3 | **Close-ups** after every shot, shot as a broadcast's handheld camera runs with the player (the out-of-focus crowd, the boards and the mown stripes sliding past behind, settling as they stop), the players big and in full kit (shirt, shorts, socks, boots), animated a frame at a time with four-frame running cycles: on a goal, the scorers celebrating (the knee slide: run in, drop, slide leaning back with arms flung wide, then the roar; the arms-back sprint; the duck under the corner flag; the leap with both fists, then square on arms wide), teammates running in to grab them; the other side's frustration (the goalkeeper sat in the goal slapping the grass, a defender walking off hands on head); on a miss, the shooter pulling up hands on head, crouching, looking up. | Auto (order) · Lab |
| GB-4 | A caught shot: a close-up as the goalkeeper punts it deep (ball in both hands, two steps, the drop, the swing, the follow-through high), or back to the stadium camera as they roll it to a teammate. | Auto (order) · Lab |
| GB-5 | **Kick-off view**: closer, on the centre circle, the two sides lined up: the referee blows with an arm up, the forward taps it back to a midfielder running onto it, the other side starts to close in. | Auto (order) · Lab |
| GB-6 | **Shootout view**: from behind the kicker, the goalkeeper head on; every kick its own shot of the run-up, the dive and the result. | Auto (order) · Lab |
| GB-7 | Players, referees, announcers and crowd have animal heads, of the twelve, drawn as part of the body (outlined with it) like Packing's; seen in the close-ups, the kick-offs and the shootout. In the stadium view they are too small to read. | Auto (cast) · Lab |
| GB-8 | Transitions between poses animate in a few low-res frames; nobody is ever still. | Lab |
| GB-20 | **The game flows**: on the stadium camera nobody stops dead between plays; each player's run carries its speed from one play into the next (a mark won or lost runs straight on), and the ball at a dribbler's feet runs on with them. | Lab |

### The match, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| GB-9 | Before a bet, the set shows the studio show, round and round, as Packing's: goals from other matches around the league (marked Highlights, Replay), the announcers at the studio desk, a commercial break. A bet cuts to the match, which opens on its commercials. | Auto (order) · Lab · Game |
| GB-10 | **Pre-match**: a commercial break; the two clubs introduced with their records and form; the teams walking out; lined up for the kick-off. | Auto (order) · Lab |
| GB-11 | **The referee** follows play and signals: kick-off whistle, goal kicks and corners pointed, the half and full-time whistles. | Lab |
| GB-12 | **The announcers** (two, any of the twelve animals, drawn each match) at the desk after each goal and at half time. | Auto (cast) · Lab |
| GB-13 | **The crowd** in the stands rises on chances, goals and saves, each club's end for its own side. | Lab |
| GB-14 | A commercial break before the match, at half time, before extra time and before the shootout: three ads each, none repeated in a match. | Auto |
| GB-15 | The end: the full-time whistle, the winners celebrating, the losers down, the result. | Auto (order) · Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| GB-16 | **The broadcast bar along the top**: the two clubs and the score, and the match clock running (*67:12*); stoppage time shown as *+3* when the half's time is up; *ET* in extra time; in the shootout, each side's kicks as a row of marks (scored, missed). | Auto (messages) · Lab |
| GB-17 | Calls under the bar for the moments: "*Name* scores!", "Saved by *Name*", "Wide", "Corner", "Goal kick", "Half time", "Full time". | Auto (messages) · Lab |
| GB-18 | A match runs some 15 minutes on screen with its breaks (the clock runs seven match minutes a minute, through the close-ups too). Nobody has to watch it all: play a table and the ticket settles after it, as before. | Auto |

## Interpretations to confirm

1. **The faceoff table.** You gave tackle → run, chase → juke, poke → pass. The other cells are read as the carrier's
   move going through: press gains ground but stays marked; juke shakes the mark but gains little; an unread pass goes
   back to the nearest teammate.
2. **The six targets.** Read as: high post, low post, high corner, low corner, high (over the keeper), between the legs.
   From a side the four post and corner targets are open; from the centre all six, less one for each defender in the
   way.
3. **Order of a shot**: the miss roll first, then any block, then the goalkeeper's read.
4. **Corners** as a faceoff: near post / penalty spot / far post against the defence crowding one.
5. **Formation 4-4-2**, everyone at the default ranges. Say if clubs should have their own formations.
6. **Clubs**: a league of twelve clubs of mixed animals, rather than one animal to a team. Say if each club should be
   one animal.
7. **Extra time** two periods of 22:30; **shootout** five a side, then sudden death.
8. **Bets**: win (any way), win in normal time, win by two in normal time. Say if a correct score or "to score first"
   should be there instead.
9. **Length**: about 15 minutes on screen; stoppage 1–5 minutes a half.
10. **Commercials** before, at half time, before extra time and before the shootout.
11. **Ends**: the clubs change ends at half time and between the periods of extra time; the first club attacks the
    right-hand goal first. Extra time kicks off as the halves do.
12. **The clock** runs through the close-ups and celebrations (a goal takes about 48 match seconds to the kick-off), as
    a real match clock does; it stops only for the commercials.
13. **The small players** in the stadium view are one tone each (the light kit white, the dark kit black, the
    goalkeepers dark green); the kits' patterns show in the close-ups. When both clubs play in the same tone, the
    second club changes into the other.
14. **The bar** shows each club by a three-letter code (BUR 1-0 PAR); the names in the calls come from the squads.
15. **The highlights** in the studio show are the goals: a moment before the shot through the celebration.
16. **Through balls into the box** bring the goalkeeper out (22% of them); beaten, the attacker has an open goal that
    only a miss can stop.
17. **The far angles**: far left and far right are the outer sixth of the pitch's width on each side, left and right the
    next fifth in, the centre the middle quarter. Few shots come from far out wide, and more of them miss.
18. **Passing pays** through the press: defenders are drawn toward the ball (tuner: *Defence drawn to the ball*), and a
    pass across the pitch finds its man unmarked more often (*A pass across finds space*).

## As built: the numbers the report shows

With the tuner's defaults, 400 matches (`npm run report:globall 400`): 2.80 goals a match in normal time (3.17 with
extra time); about 13 shots a match (3.2 goals, 4.5 saved, 5.4 missed, 0.2 blocked), 1 header and 2.6 corners; by
angle 0.5 from each far side, 2.7 from left and right, 6.8 from the centre. About 237 passes a match (158 find their
man) and about 300 faceoffs (24 tackles, 57 balls poked loose, 62 marks juked). 75% of matches are settled in normal
time, 17% in extra time and 8% on penalties; the first club wins 47% (a coin flip by default). A match runs about 17
minutes on screen with its breaks (14–25, the long ones going to penalties). Corners come only from blocks and parried
saves, so there are fewer than in real football: say if wide shots or cleared crosses should go out for corners too.
