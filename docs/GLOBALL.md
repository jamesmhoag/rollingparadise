# Globall

The Sports Book's football, renamed from Xoccer: **Globall**. Eleven a side on a full pitch, on the same TV as Prize
Packing and FastCar (docs/SPORTS-TV.md; Stage 1 holds for it). Same 160×120 picture, same six tones, same CRT, same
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

Eleven a side: **a goalkeeper and ten outfield players in three units**, defenders, midfielders and forwards. **Each
club plays its own formation**, every match: 4-4-2, 4-3-3, 3-5-2, 5-3-2, 3-4-3, 5-2-3, 4-2-4 or 3-3-4. Every unit
fields at least two players (and at most five): nobody plays a lone forward.
Each plays their own range of the pitch, moving up with possession and back without it.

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
| GP-5 | The defence holds its line a little up the field to catch forwards offside, and the forwards wait on the brink of it, as far forward as they can stand onside. | Auto |
| GP-3 | Midfielders and forwards can shoot; defenders can, rarely; the goalkeeper never does (but in a shootout, GR-24). | Auto |
| GP-6 | **Formations**: every club has its own (`js/content/clubs.js`), one of the eight, and plays it every match; every formation has at least one club. The squad fills it in order: the goalkeeper, the defenders left to right, the midfielders, the forwards. Full backs and wide midfielders stand a step up, a lone central midfielder a step back, a centre forward ahead of his wingers. Kick-offs, goal kicks, rolls, the offside line and the shootout's order all follow the side's own formation. The formations are kept with the match, so it plays again the same. (A match with no clubs named, in a test or the report, draws each side's from its seed.) | Auto · Report · Lab |
| GP-7 | **Nobody moves as one**: within a unit every player follows the ball up the field and across it by their own measure, pushes on with it or drops off without it by their own, reacts to each play a moment late by their own (up to about half a second) and wanders a little round their place. A line bends and straightens as the ball moves; no two players start, turn or stop together. The man on the ball, his marker and whoever the ball is going to are on time. | Auto · Lab |
| GL-1 | **Legs, and the bench**: every player tires as the match goes on (fresh is 1): a little each match second by his own engine (a midfielder a little faster, a defender slower, the goalkeeper hardly), and more each time he is in a faceoff, with the ball or marking it; half time and the break before extra time give a little back. Fresher legs win more faceoffs (the gap between the marker's legs and the carrier's leans the read) and a tired shooter misses more. Each club has **a bench of five** (a goalkeeper, a defender, two midfielders, a forward). At a stoppage in the second half or extra time (never for a penalty) a side brings off the players tired past *Subs: off when legs below* (and any nearly as tired with them) for bench players of their place, or the next place up or back; up to five changes in three stoppages, one more of each in extra time. The board goes up by the touchline (the number off, the number on), one walks off, one jogs on, *Sub: Name off, Name on*; from then on the substitute is in his man's place, his name in the calls and his own numbers in the stats (minutes from when he came on). | Auto · Report · Lab |
| GL-2 | **All out**: a goal down in the last seven minutes of normal time (or of extra time), at a stoppage, a side with a change left and a forward (or a midfielder) on the bench may gamble (about one stoppage in three then): **the goalkeeper off for another forward**. A defender goes in goal in the keeper's shirt and the forward takes his place; the side is marked less on the ball (an extra man going forward), but the stand-in in goal, reading a shot right, keeps it out less than half the time. The board shows the keeper's number off and the forward's on, *All out! Keeper Name off, Name on*, the crowd up. About one match in thirteen; of those, about one in six equalises and about as many concede again. | Auto · Lab |

### The clubs

| ID | Requirement | Check |
| --- | --- | --- |
| GC-1 | A league of clubs (`js/content/clubs.js`), each with a name, a kit (in the six tones: light or dark shirt, a pattern), a squad of 11 with names, numbers and their places in the club's formation, and a bench of five (GL-1), a record (played, won, lost, goals for and against, home and road) and form. The record before the House kept count is a season the league really played (GB-39): every club twice, home and away, each match played out from its seed. | Auto |
| GC-2 | Every player is one of the twelve animals (owl, hog, fox, ant, yak, emu, olm, eel, cod, bat, asp, fly); a squad mixes them. | Auto |
| GC-3 | A match puts up two different clubs. A settled match adds to both records, kept in this browser across runs; the record before the match is shown as it stood when the bet went on. | Auto |
| GC-4 | The league: whenever a Globall match settles, and on every new floor, the other clubs play too, so records drift apart. Each of those is a match played out in full from a seed, with its own score: never a result drawn. | Auto |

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
| GR-1 | A marked carrier and their marker pick at once, from pass / press / juke and tackle / chase / poke, resolved as in the table: tackle beats press, chase beats juke, poke beats pass. A faceoff is quick: the two are low over the ball for a moment, then the move. The tackle slides through **where the ball was** and on: it comes out with the ball if it won it, and goes on without it, onto the grass, if the ball had gone (a pass). A poke lunges at it: won, the ball is knocked well away, often up off the grass; missed, the poker is left off balance. | Auto |
| GR-2 | Press gains ground but keeps the mark; juke shakes the mark but gains little ground (near the box another defender may step across to cover). | Auto |
| GR-3 | A marked carrier cannot shoot. | Auto |
| GR-4 | **The ball back**: one of a marked carrier's picks, weighed against pass, press and juke (more often deep in their own half and with nobody open ahead, less near the box), never the usual one. It is played under a mark (and, unmarked, to keep the ball in the other half: GR-33), and only **to the man behind**: the nearest outfield teammate standing behind the ball, where he stands; the last man has nobody to give it to. No marker's move beats it; it is hardly ever cut out, and the receiver has time on it. | Auto · Report |
| GR-32 | **Defenders move it on**: a defender on the ball in their own half plays it at once to the nearest free man ahead, short and safe (seldom cut out); nobody is offside in their own half. | Auto |
| GR-44 | **Using the space**: an unmarked carrier with a defender closing (within about ten units) and a teammate in space gives it to him rather than run on into the mark; otherwise he runs into the lane with the most room (a little either way, or straight on), only part of the way toward the nearest defender in it, so the man coming to mark him comes out to meet him. | Auto · Report |
| GR-36 | **Defenders clear it**: a defender in his own half never runs with the ball. He moves it on (GR-32), lofts it up (GR-37) or just **clears** it: booted a line or two up the field to a patch of grass (whoever gets there first has it, and nobody minds who), into touch for the other side's throw-in (more often from out wide), or over the far goal line for a goal kick. The deeper he is, the keener he is to clear it; none from halfway on. Under a mark he clears it as one of his picks (he hardly presses or jukes), and a poke can charge it down. | Auto · Report |
| GR-37 | **Lofted passes**: a carrier with a man free a line or two ahead (12 to 45 units up the field) lofts it up to him, marked or not. Up in the air it is cut out less than the same pass along the grass. | Auto · Report |
| GR-38 | **A pass takes its time**: the further it goes the longer it takes, along the grass or (slower across the ground) in the air. | Auto |
| GR-33 | **Keeping it**: in the other half, with the defence set and nobody open ahead, a carrier often keeps the ball, back down the line (a forward to a midfielder, a midfielder to a defender) and out toward the other side, to work it round. The ball back is hardly ever cut out. | Auto |
| GR-34 | **Crosses are a risk**: a ball from out wide into the box is rare, and a set defence (the more defenders in their box) cuts most of them out. A side crosses far more when it is behind late on. | Auto · Report |
| GR-26 | **The pass to progress** is different: the faceoff's pass (and an unmarked carrier's) goes forward or across to an open man, a cross or a ball into the middle near the box, never back; poke beats it under a mark, and it can be cut out. With nobody open ahead, the faceoff's pass goes back instead. | Auto |
| GR-5 | **A loose ball** (poked, or a shot blocked) goes to the nearest player, either team, by a short scramble. | Auto |
| GR-39 | **Fouls**: a tackle, and less often a poke, can be a foul: the whistle, and a free kick to the side fouled where it happened. Most are just fouls; some are worth a card (GR-35). In his own penalty box a defender goes in carefully (a foul there is a **penalty**, GR-41), so fouls there are rarer. | Auto · Report |
| GR-40 | **Free kicks near the box**: within range of goal and not too wide, a free kick is a set piece. The defence lines up a **wall** ten yards off on the line from the ball to the goal (two to five men, more the nearer it is), the rest of them goal side of the attackers along the edge of the box, nobody nearer the ball than ten yards. The kick is **struck at goal** (the wall stops some; past it, it misses more often than a shot in play, and the goalkeeper reads it as any shot) or **crossed in** as a corner is (GR-16). Elsewhere a free kick is played short to a teammate, the other side ten yards off. | Auto · Report |
| GR-41 | **Penalties in play**: a foul in the box is a penalty. The kicker and the goalkeeper, everyone else out of the box; taken as a shootout's kick (GR-23). Scored, a kick-off; missed, a goal kick; saved, caught (the goalkeeper's ball, GR-42) or parried out for a corner. | Auto · Report |
| GR-35 | **The referee's cards**: a tackle, and less often a poke, can be a foul worth a yellow card: the ball is dead and the side fouled takes a free kick where it happened (GR-39). A booked player no longer tackles (they chase or poke, carefully), so they mark less well. A second yellow, or now and then a straight red for a tackle, sends the player off: they take no further part, and their side plays a man down (it marks less often). | Auto · Report |
| GR-30 | **A poke knocks the ball away** from the carrier: back the way they came or out to a side, some 5 to 16 units. Knocked toward the middle there are players to stop it; knocked toward the nearer touchline, where nobody is, it runs on, and over the line it is **out of play**: a **throw-in** to the side that had it, from where it went out, to a teammate a few yards in from the line (who may be marked as it arrives). | Auto · Report |
| GR-25 | **Players see the open man**: a pass goes to the teammate with the best mix of space (how far the nearest defender is) and ground gained. The more open the receiver, the less likely the pass is cut out and the less likely they are marked when it arrives. Carriers pass a lot. | Auto |
| GR-27 | **Offside**: a pass to a forward on the brink of the defence can be flagged offside: a free kick to the defence. | Auto |
| GR-6 | The picks lean to the situation (pass more when deep in their own half, juke and press more near the box; markers poke more where passes are likely), never always the same. | Auto (spread) |

### Unmarked: run, pass or shoot

| ID | Requirement | Check |
| --- | --- | --- |
| GR-7 | An unmarked carrier chooses **run** (up field until a defender comes to mark), **pass** or **shoot**. | Auto |
| GR-28 | **Mark or give ground**: a defender comes to mark the carrier to force the pass; while nobody has, the carrier **advances**. Unmarked, they take the ground in front of them and play it on only to a man clear ahead of them (ten units or more), or across into the box from the final third. | Auto · Report |
| GR-8 | An unmarked pass may go any way, forward too; it can still be intercepted, more likely the further up the field it is played into the defence. | Auto |
| GR-9 | Players shoot only when unmarked and with the ball, and tend to only near or in the box: the chance of shooting rises steeply from outside the penalty box in, and free in the goal box they hit it first time. | Auto · Report |
| GR-29 | **A mark beaten, a shot on: they just shoot.** A carrier who jukes their mark with a shot on hits it at once, out of the sidestep, in the same move: the juke is quick, the ball is on its way with nothing between, and no covering defender gets across first. In the box that is always (GR-31); from outside it, as likely as the unmarked chance from there, a little less for each defender still in the way (a light weight). Such a shot misses a little more often than one they had time to set. A shot's flight takes longer the further out it is hit. | Auto · Report |
| GR-31 | **Nobody passes in the penalty box.** Whoever has the ball free in the box (defender, midfielder or forward) **always shoots**: 100% in the penalty box and in the goal box (the tuner's two box chances, both 100% as they come). Under a mark in the box the carrier picks only press or juke, to work the shot; never the pass, never the ball back. Out wide of the box a cross into it is still on, and from outside the box players shoot rarely (*Shoots from outside the box*), less the further out. | Auto · Report |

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
| GR-13 | **Blocks**: the defenders in the line each go for a target to block as the shooter picks theirs (more of them from the centre, fewer from the sides, at most one from a tight angle); one who reads it right blocks the shot, high with the head, at the post with the body, low with a foot: out for a corner (GR-16), or loose. | Auto |
| GR-14 | A save is a **catch** (the goalkeeper's ball, GR-18) or a **parry** knocked out for a corner (GR-16). | Auto |
| GR-15 | **Goal kick**: the goalkeeper passes, unmarked and uncontested, to a defender out wide of the box. | Auto |
| GR-43 | **Every restart has its taker**, who goes to the ball before it is taken: the goalkeeper for a goal kick (always), the nearest man for a throw-in, a corner or a free kick, the side's first penalty taker for a penalty. The match clock runs while they do (the tuner's *Set-up* times: a goal kick 16 match seconds, a corner 16, a free kick 10, at a wall 28, a throw-in 8, a penalty 36). | Auto |

### Corners

| ID | Requirement | Check |
| --- | --- | --- |
| GR-16 | **Corner kick**: the attacking team gathers its midfielders and forwards around the goal; the kicker crosses to the **near post**, the **penalty spot** or the **far post**, and the defence picks one to crowd. Read right: headed clear, a loose ball (GR-5). Read wrong: the player there gets a **header** or a **shot**, taken as a shot from there (GR-10–13, a header missing more often). | Auto |

### The goalkeeper

| ID | Requirement | Check |
| --- | --- | --- |
| GR-17 | The goalkeeper stays in the penalty box; coming out to a through ball is a risk: win it, or leave the goal open (a shot into an empty goal from there cannot be saved). | Auto |
| GR-18 | A caught ball goes back into play as a **punt** deep up the field (to whoever wins it, from where it comes down) or a **roll** to a defender. | Auto |
| GR-42 | **The goalkeeper holds it**: after a catch (not a punch away) he usually holds the ball, walking up to the edge of his penalty box (the big box, not the small goal box) while the other side gets back and his defenders get out wide of the box, then rolls it to a defender or punts it. Off a fast break (a shot soon after the other side won the ball in its own half) he sometimes boots it at once, three quarters of the way up the field, before they can get back. | Auto · Report |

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
| GS-3 | The match is played, not drawn: when the tickets go on, the match its seed plays is the match (who wins, when, by how much). The ladder's prices come from how often each bet lands over sampled matches. A bet that would pay even money or less is not offered, but the plain win always stands. | Auto |
| GS-4 | The odds lean to form and the records, as Packing's lean to streaks; by default every match is a coin flip and the odds are the House's price (tuner). | Auto |
| GS-5 | The odds board: a row for each club, columns Win, 90 min, Win by 2. | Game |
| GS-6 | Every number in Stages 8–9 is in the Gameplay tuner (Build → Tuner → Globall). | Auto (hovers) |
| GS-7 | Typical matches score like football: the report prints goals a match, shots, saves, corners, how often it goes to extra time and to penalties, and the rules are tuned from it. | Report |

## Stage 10 — The broadcast

### Views

| ID | Requirement | Check |
| --- | --- | --- |
| GB-1 | **The stadium camera**: one locked perspective from high in the main stand, never changing its angle; it slides along to follow the ball from goal to goal. | Lab |
| GB-2 | In the stadium view the players are small and plain (a few pixels, the two kits light and dark, the keepers marked out, and a keeper stood is set, arms out wide and low), but the ball is always visible, and the players round it suggest every verb: dribbling, passing, juking, pressing, tackling, chasing, poking, intercepting, shooting, saving, heading. | Lab |
| GB-19 | **A goal sinks into the net**: on the stadium camera the goal is a frame you can see into, as the view from behind it shows it: white posts and bar, the net as cords a few pixels apart (the far side, the back and the roof sloping down to the stanchions, the inside a tone darker), the near side's cords see-through over it all. The ball crosses the line between the posts and carries on the way it was going into the net (never in through the side netting),  the net takes most of its pace, it drops and rolls a touch back out, the mesh drawn over it with a bulge behind. **The view from behind the net** is kept for the replay (GB-22), not the kick as it goes in: the ball comes in from where it was struck (a shot from the shooter's left comes in from our right; nearer and sooner the closer in it was hit), the goalkeeper on the line beyond the mesh clearly makes the play they chose, right or wrong (the dive to their post or corner, up for the high one, down for the one through the legs; beaten out of their goal, still down where they were rounded), the net balloons toward us and springs back, and the ball drops. **Which post** follows the angle of the attack: from the left or the right a post shot goes to the near post and a corner shot to the far corner; from far out wide, the far side; from the centre, either. A miss wide goes past the outside of the post, on across and away, clear of the net. **A miss** is shown again from the same view after the shot: off the post or the bar with a jolt of the frame and away (about half of them), or past the frame, the goalkeeper going the ball's way. | Auto (order, sides, every view draws) · Lab |
| GB-3 | **Close-ups** after every shot (a goal's after the reaction on the stadium camera, GB-21), drawn in the manner of a football cartoon (Captain Tsubasa): athletes in full kit (shirt, shorts, socks, boots; docs/SPORTS-TV.md, TV-12: a footballer's build, the legs strong, neither chunky nor thin), the camera running with them, speed lines streaming past behind a runner, an impact burst on the big moment, gloom lines and a bead of sweat over the gutted; animated a frame at a time. A shot is struck with the body in it: the last stride lands the plant foot beside the ball, the body leant back over it and the kicking leg drawn right back, heel high, arms out wide for balance; then over the ball, the plant knee giving, the leg whipping through; then the follow-through high across, up on the toe of the plant foot, the arms swinging against it (the shot, the corner, the penalty and the shootout's kick alike). The run is a whole stride in eight frames, every pose of each step there (the front foot reaching down, the weight on it, the other knee passing through under the hips, pushed off with both feet off the grass; then the other foot), low-frame (15 a second, the arms-back sprint 18) but never just the legs switching. On a goal, the scorers celebrating (the knee slide: run in, drop, slide leaning back with arms flung wide, then the roar; the arms-back sprint; the duck under the corner flag and round it, pumping a fist, stopped beside it; the leap with both fists, then square on arms wide), teammates doing what the scorer does a moment after him, a few strides back (running when he runs, the arms-back sprint when he does, sliding in on their knees when he slides), closing once he stops, then in to grab him; after the replay, the other side's frustration (the goalkeeper sat in the goal slapping the grass, a defender walking off hands on head); on a miss, the shooter pulling up hands on head, crouching, looking up. | Auto (order) · Lab |
| GB-4 | A caught shot: a close-up as the goalkeeper punts it deep (ball in both hands, two steps, the drop, the swing, the follow-through high), or back to the stadium camera as they roll it to a teammate. | Auto (order) · Lab |
| GB-21 | **A goal, the moment after, stays on the stadium camera**: the reaction is immediate and in the wide view, with the crowd. The scorer wheels away toward the touchline with their arms up, the nearest teammates run to them and the rest throw their arms in the air; the side scored on sinks (one down on the grass, one turned away, the rest stood), and the goalkeeper is still finishing the dive they made, then down in the goal. Only then does the camera cut in to the celebration, live. | Auto (order) · Lab |
| GB-22 | **The replay of a goal**, after the live celebration, marked Replay: first the strike close up in the cartoon's manner (the run on to it with the speed lines streaming, the wind-up, a burst as it is hit, the ball away with a trail): **a shot** (the swing through it), **a header** (up to meet a ball coming across, the head snapped through it) or **a tap-in** (from close in, or into an open goal: a foot stuck out to turn it in), the ball arriving along the grass off a pass, through the air off a corner, or run on to at their own feet. Then it cuts to the view from behind the net (GB-19) for the ball going in: by where the ball is, so the closer to goal it was struck the sooner the cut (a tap-in or a close header is in the net view almost at once). | Auto (order) · Lab |
| GB-36 | **A goal again, slowed** (after the celebration, before the strike close up): cued to a moment before the shot in the play it came from, held there an instant, then on slowly (0.4) through the strike and the ball on its way, from a camera in the ground (GB-23), marked Replay and *Slow mo*. | Auto · Lab |
| GB-35 | **Replays of more than goals**, close up in the cartoon's manner and marked Replay: **a save** ( the goalkeeper head on in his goal: set, loading, the dive full stretch so his gloves meet the ball, up for a high one, down for one at his legs; the burst; caught and clutched as he gets up, or parried away wide of the post), and **a booking's foul** ( side on, running with them, the man on the ball at speed, the defender coming in the other way, the slide along the grass with the spray off it or the poke's lunge, through the ball and his legs, the burst, the man going over and sprawled, the ball loose). | Auto · Lab |
| GB-37 | **Replays over live play**: the broadcast is live, so the match never waits for a replay. A replay that a moment calls for (a save, a block, a booking's foul, or a foul that gives a penalty or a free kick at a wall) is shown close up, marked Replay, over the play while it goes on: a small live picture (a third the size) in the bottom right-hand corner, marked Live, and the match display's clock running on. It never cuts in straight after its moment. A foul's is shown as its own restart is set up: the cause, while they get ready. The rest wait at least 25 match seconds (tuner: *Replay: not straight after*) for a calm moment: a goal kick, throw-in or free kick in play being set up, the goalkeeper holding it, or the ball moved about anywhere between the two penalty areas (passes, a run, nothing won or lost). A replay lasts up to 2.4 seconds (at least 1.2), only one at a time, and is off before anything that matters (a shot, a set piece into the box, a tackle won, a foul, the whistle). One with no calm moment within two and a half match minutes, or by the end of the half, is let go (*Replay: let go after*). A goal's own replays still follow its celebration. | Auto · Lab |
| GB-23 | **The highlights' cameras**: a goal shown in the studio show (GB-9) is not seen from the main stand. Another camera in the ground takes the play up to it, the shot and the reaction: **high behind the goal** the attack is coming at (the play coming toward us, the net between us and it), **low by a corner flag** on a long lens, or **low on the touchline** level with the box; each stands still and turns to keep the ball, framed on the ball and the feet round it on a long lens; play away from the goal, and anything right by the chosen camera (a corner by its flag), is from low on the touchline, level with it and keeping with it. A goal going in pushes the cords round the ball back, the net bellying out behind it and springing back. The pitch, its lines, the goals (netted as the other cameras' are: the net's inside in shade, its cords about 40 cm apart over the roof, the back and both sides, the stanchions), the boards and the stands are drawn as that camera sees them, and the 22 and the referee are athletes at a distance (TV-12): small enough to be suggestions, but bodies, each turned as the camera sees it, running, striking, sliding, diving, arms up, their heads in the round. One camera a goal, chosen by the goal. The live match keeps the locked stadium camera (GB-1). | Auto (every camera draws, six tones) · Lab (Globall: studio; Globall: the highlights' cameras) |
| GB-5 | **Kick-off view**: closer, on the centre circle, the two sides lined up: the referee blows with an arm up, the forward taps it back to a midfielder running onto it, the other side starts to close in. | Auto (order) · Lab |
| GB-46 | **The close-ups are cameras on the game** (BC-31). Every close-up in the match's time is a camera in the ground on the one game going on: it stands on the main stand's side (the stadium camera's left and right), high on the stand's front, well back on a long lens framed on whoever it is of, moving along the stand to see past a man in the way; everyone else in it is where the game has them, going on with it. What the man the shot is of does (the referee's card up at the man booked, his whistle with the man fouled down; the assistant's flag on the far touchline; the goalkeeper putting the ball down; the thrower with it over his head; the taker over a free kick, seen from behind him with the wall and the goalkeeper; the shooter's hands on his head; the scorer's celebration where his run has taken him, his teammates running in; the goalkeeper's punt and his punch; the fourth official's board at halfway) is put on him where he is. A faceoff seen close is a camera on it as it happens (no beat after it); the kick-off opens on the centre circle and cuts out as it is played. The game is carried through every cut: nobody is reset when the picture comes back. | Auto (`tests/globall.mjs`) · Lab |
| GB-47 | **The clock never stops for a camera.** The officials' close-ups are the foul's own stoppage (the time a booking or a free kick takes, the clock running); a restart's close-up is the last of its set-up, after the wide of the ball brought and everyone to their places, the set-up going on under it. Nothing adds match time but what the match had. | Auto |
| GB-48 | **Replays are the game as it was**: a save, a block or a foul again over live play (GB-37), the goal's strike, and the shot from behind the net, are the moment itself played again from a camera in the ground, slowed, not drawings of it. | Auto · Lab |
| GB-6 | **Shootout view**: from behind the kicker, the goalkeeper head on; every kick its own shot of the run-up, the plant and the leg drawn back, the strike with his weight through it, the follow-through, the dive and the result. Nothing stops: a goal drops to the floor of the net and rolls a touch, the goalkeeper comes down off his dive and sits slapping the grass (or, his save, up with his fists), and the kicker, who knows a good one as it leaves his foot, turns and runs off roaring away from where the goalkeeper went (or, a miss or a save, hands to his head). | Auto (order) · Lab |
| GB-7 | Players, referees, announcers and crowd have animal heads, of the twelve, drawn as part of the body (outlined with it) like Packing's; seen in the close-ups, the kick-offs and the shootout: in profile side on, and in the round wherever a player is square to the camera or seen from another side (the celebrations to the crowd, the goalkeeper from behind the net and head on in the shootout, the highlights' cameras). In the stadium view they are too small to read. | Auto (cast) · Lab |
| GB-8 | Transitions between poses animate in a few low-res frames; nobody is ever still. | Lab |
| GB-20 | **The game flows**: on the stadium camera nobody stops dead between plays; each player's run carries its speed from one play into the next. A faceoff is decided the moment the mark is made: both low over the ball for a beat (the box-out, GB-26), then its move: the kick of a pass, the sidestep of a juke, the slide of a tackle, the poke. | Lab |
| GB-24 | **Top speed** (15 December, as Grid Iron's GM-45): everyone on the screen is where the sim had him, moment by moment, along the track he ran (TV-24), so nobody moves faster than his own legs, nobody is put anywhere, and nobody, a slide tackle included, goes faster than a flat-out sprint. A side that has lost the ball gets back only as fast as legs allow; after a goal everyone walks back to his half over the restart, never put there. | Auto |
| GB-25 | **Marks from any angle**: the marker comes in from wherever he is (curving his run goal side if he can) and the mark lands at that angle, ahead, beside or behind the carrier; through a long mark he works his way round goal side. Without the ball, each player holds a place in their side's shape and picks up the attacker nearest it, goal side of him (zone marking), wandering a little but never straying more than a tether from it. The angles are the sim's own: the check is that ahead, beside and behind each happen (a twentieth of the marks or more), not that they come in set shares; zone marking goal side makes most land ahead. | Auto · Lab |
| GB-31 | **The ball**: along the grass it slows as it goes (it arrives with about a quarter of the pace it set off with) and never stops dead; in the air it keeps its pace across the ground and only rises and falls. A shadow on the grass under it always (smaller and fainter the higher it goes), to follow it in the air. A player between the camera and the ball hides it; a man stopped on the ball stands with a foot on it. | Auto · Lab |
| GB-26 | **Dribbling**: at speed the man on the ball knocks it on ahead and runs onto it, in stride (from his foot at one touch to his foot at the next, quick off the boot and slowing, so it always runs on ahead and never comes back to him on its own); slowed by a mark he holds it close, his body between his marker and the ball, both of them low over it. | Auto · Lab |
| GB-27 | **The tackle on the screen** goes one way: a slide carries on from the pace and the line he went into it on, through the spot the ball was played from and onto the grass, never quicker than he was running and never turning to follow the ball. Against a pass it goes on through after the ball has gone, and never travels with the pass. | Auto |
| GB-28 | **Cards on the screen**: the referee runs in and holds the card up over his head (yellow the palest tone, red the darkest), the man fouled down on the grass, the call along the bottom (*Yellow card: Name*, *Second yellow: Name is off*). A player sent off is gone from the pitch from the next play. | Auto · Lab |

### The match, start to finish

| ID | Requirement | Check |
| --- | --- | --- |
| GB-9 | Before a bet, the set shows the studio show, round and round, as Packing's: goals from other matches around the league, and with each match's goals one of its bookings, free kicks at a wall or corners (marked Highlights, Replay), the announcers at the studio desk, a commercial break. A bet cuts to the match, which opens on its commercials. | Auto (order) · Lab · Game |
| GB-10 | **Pre-match**: a commercial break; the two clubs introduced with their records and form; the walk-out and the anthems (GB-38); each side introduced (GB-39); the teams out to their places for the kick-off. | Auto (order) · Lab |
| GB-38 | **The walk-out and the anthems**: out of the tunnel close up, side on, the camera walking with them: the two sides in two lines of small animal athletes (the visitors beyond), the referee leading, the tunnel's lamps going by overhead and the light of the pitch at its mouth coming up to meet them (*Out they come*). Then on the stadium camera out to a line by halfway, the home side on the left. Then each club's anthem, the visitors' first (*The anthem: Club*): its eleven in a line square to the camera, the camera going slowly along them, and behind them, over the crowd, **the league's flag** on its pole. The flag has no words on it, only its emblem: a dark green sun half risen over its foot and the casino's palm (the title sign's own palm, `assets/title/palm-back.svg`, `tools/flag-palm.mjs`) in white rising up through it, on a tint green field. It flies in the wind as cloth: folds travel along it, deeper toward the free end, and the emblem moves with them, lit where the cloth turns up to the light, in shade in the troughs; the wind rises and falls on its own slow noise (two waves, each with its own drifting strength, speed and phase; slack, the cloth sags toward the pole; in a gust it streams out), so it never repeats. | Auto · Lab |
| GB-39 | **The introductions**: the visitors first, then the home side. A side's formation on a pitch drawn from above (the club, its formation, each man's number in his place, filled in from the goalkeeper up), *Club line up*; then each of its eleven in turn, **forwards back to the goalkeeper**: the player stood in his kit, his number big, his name and his place, and **this season** (the season before the House kept count and every match since, as it stood at kick-off): appearances (as a substitute), minutes, then what his place is judged by, a forward's goals, assists, shots (on target) and penalties scored of taken; a midfielder's goals, assists, key passes and tackles won; a defender's defences (tackles won, passes cut out, shots blocked and clearances), tackles won, blocks and penalties given away; a goalkeeper's saves, clean sheets, goals conceded and penalties saved; and yellow and red cards. Every number is counted off the matches as they were played (`sport/stats.js`): a club's goals are its players' goals. | Auto · Lab |
| GB-11 | **The referee** follows play and signals: kick-off whistle, goal kicks and corners pointed, the half and full-time whistles. | Lab |
| GB-12 | **The announcers** (two, any of the twelve animals, drawn each match) at the desk at half time and full time, in the studio, with the match's numbers (GB-32), with no score bug or LIVE over them. **Not after a goal** (A-3): as football coverage does, a goal's replays end back live on the stadium camera as both sides walk back for the kickoff. | Auto (cast) · Lab |
| GB-13 | **The crowd** in the stands rises on chances, goals and saves. | Lab |
| GB-34 | **Home and away**: the first club named is at home. It is listed first everywhere (the bar, the cards, the numbers), and its fans fill the ground but for the visitors' corner of the far stand. The home crowd is up for its side's moments (a steal, a save, a chance, a goal, a foul won) and on its feet jeering the visitors' (fists shaking); the visitors' corner is up for theirs. | Auto · Lab |
| GB-14 | A commercial break before the match, at half time, before extra time and before the shootout: three ads each, none repeated in a match. | Auto |
| GB-15 | The end: the full-time whistle, the winners celebrating, the losers down; then the announcers at the desk with the result and the match's numbers (GB-32). The Paradise Sports post-game show follows, from its commercial break (docs/HIGHLIGHTS.md, HL-8). | Auto (order) · Lab |
| GB-29 | **Restarts are set up** on the stadium camera before they are taken (GR-43): the ball rolled to its spot, easing to a stop (the goalkeeper carries his), the taker to it, and everyone where the restart puts them. A goal kick or the goalkeeper's ball: the box cleared, his defenders out wide of it, the other side back, its forwards paired off with his midfielders. A free kick: the other side ten yards off; near the box, the wall lined up and the goalkeeper on his line shouting at it (it is never right), the wall going up as it is struck, and the camera easing toward the goal to keep them in. A penalty: everyone out of the box. A corner: the box filling. A throw-in: the taker at the line, the ball up over his head. The referee points. | Auto · Lab |
| GB-30 | **A corner from behind the taker**: once the box has filled, the picture cuts to a close-up from behind the taker at the flag (the goal line running away to the goal, the box crowded, the goalkeeper on his line): his run-up and the kick, the ball away; at the end of the kick, back to the stadium camera with the ball on its way in. | Auto (order) · Lab |
| GB-32 | **The match's numbers**, with the announcers at the desk under the board: at half time, at the end of normal time (before extra time), after extra time (before the penalties) and at the end, after the winners celebrate. Each club's possession (its share of the ball's time in play), shots, on target, off target, saves, passes (found their man and played), tackles won, corners, fouls, yellow and red cards and offsides, home on the left; the board turns over halfway. | Auto · Lab |
| GB-33 | **Back from each break** (half time, before extra time, before the penalties), before play: this match's goals so far again, marked Replay and *This match* (a moment before each shot through the ball in the net; a penalty's kick close up; the latest four), or, with no goals yet, its two best chances; then the score update, big, over the ground: the clubs and the score, the time, and what comes next (*Second half*, *Extra time*, *Penalties*). | Auto · Lab |

### On screen

| ID | Requirement | Check |
| --- | --- | --- |
| GB-16 | **The match display**, stacked in the top left-hand corner: the score on top, the home club first (*BUR 1-0 PAR*), the period and the match clock under it (*1ST 23:12*, *2ND 67:12*, *ET1 97:00*, *ET2 112:30*; *HT* and *FT*); the stoppage beside the clock (*2ND 90:12 +3*) from the moment it is called, a minute before the half's time is up, and on through it; in the shootout, each side's kicks under it as a row of marks (scored, missed). LIVE (or REPLAY) in the top right. | Auto · Lab |
| GB-17 | Calls along the bottom for the moments: "*Name* scores!", "Saved by *Name*", "Wide", "Corner", "Goal kick", "Offside", "Headed away by *Name*", "*n* minutes added", "Half time", "Full time". | Auto (messages) · Lab |
| GB-18 | **Real time** (15 December; TV-24): one second of the match is one second on the screen, every play shown for as long as it took, the clock running with the picture. A match comes to about an hour and forty minutes with its breaks; how long it runs is what the show comes to, not a requirement (docs/SPORTS-TV.md). Replays play over live play (GB-37), never stopping it. | Auto |

## Stage 11 — The game on the engine (10 December)

The owner's direction: Globall gets the quality pass Kickball had. Every action is the players' own, made by their
PAST (docs/MATCHUPS.md) and their reads; no rates and no magic numbers. The game is played on possession and earned,
timely aggression: a side keeps the ball, works it forward, and puts the other side's goal in danger (the ball near
their box, shots on their goal). More shots is better; making a shot better at too much risk is not.

This replaces the faceoff table and its tastes (GR-1 … GR-6, GR-25, GR-26, GR-28, GR-33, GR-37, GR-44 and the
tuner's chances behind them). The rules of the game itself (the pitch, offside, fouls and cards, set pieces, restarts,
the shootout) stand; what decides each moment changes.

### The players: PAST in every skill

| ID | Requirement | Check |
| --- | --- | --- |
| GE-1 | **PAST per skill** (MX-1, MX-2): every player has power, agility, speed and technique in each of Globall's skills: **dribbling** (the ball at the feet), **passing** (short, long, crossed, lofted), **shooting**, **receiving** (the first touch: foot, thigh, chest, head), **tackling** (standing, sliding, the poke, the shoulder), **marking** (staying with a man: the jockey, the backpedal, the turn), **reading** (seeing the open man and the space going forward; reading the pass and the carrier going back), **heading**, **running** (off the ball: the run, the press, the recovery) and **keeping** (goalkeepers: the set, the dive, the hands, coming off the line). Each made from the player's body (power from his build, speed from his legs), his position's training in it and his own spread, so no two are alike and a club keeps its character (`js/content/glskills.js`). | Auto |
| GE-2 | **Speed** is a man's top pace in a straight line (and how far and fast anything he does in a line goes: a pass's pace, a run's length). | Auto |
| GE-3 | **Power** is his acceleration (the time to his top pace from a stand, and back up to it after a change), the weight he puts through a kick, and how much he holds off or knocks off (a shoulder, a header duel, a tackle through the ball). | Auto |
| GE-4 | **Agility** is how much of his pace he keeps through a change of direction. A turn slows every man by how sharp it is; a man of high agility keeps nearly all of it, one of low agility nearly stops (speed after a turn of θ: his pace × (1 − (θ/180°)·(1 − agility)), then back up by his power). It decides the dribbler's elusive moves and the marker's turn to stay with him. | Auto |
| GE-5 | **Technique** is the base under all of them: each of his power, agility and speed counts for more or less by his technique in that skill (an effective number, × 0.7 + 0.6 × technique), and it is the touch itself (how clean a first touch, how true a pass or a shot goes off his foot). | Auto |
| GE-6 | **Legs**: a man's tiredness (GL-1) lowers his speed and power as it lowers his choices (a tired man takes fewer men on and plays it simpler). | Auto · Report |
| GE-7 | **Every movement has a mover**: each man runs toward something (the ball, a space, his man, his place in the shape) by his running PAST: up to pace by his power, held through turns by his agility, at his top speed (MX-3). Nobody glides: his path and his speed are what the picture draws. | Auto |

### Reads and marks

| ID | Requirement | Check |
| --- | --- | --- |
| GE-8 | **Everybody reads** (MX-5). Going forward, the man on the ball reads the pitch for the open man and the space (his reading against the defence's shape: fooled, he misses the man who was open; escaped, he sees it a beat late; countered, he sees the pass nobody else saw). Going back, every defender reads the man and the ball near him: the pass coming (to step in front of it), the carrier's move (to stay goal side), the run behind (to track it). The goalkeeper reads the shot (where it is going, the moment it is hit). | Auto · Report |
| GE-9 | **Marks are matchups.** Each defender has a man or a zone by his side's plan (GE-20): he stays goal side of it by his marking PAST, and when the ball comes to his man he engages. The carrier's marker against the carrier is the duel (GE-12). | Auto |
| GE-10 | **The initiation is not binding.** A marked carrier chooses whether to take his man on. He can keep it: shield it (his back to the man, an arm out, his power against the marker's), turn away and play it back or square, or take him on. Under a mark a side keeps the ball, and loses it when a man is **doubled** (a second man closes him down and he is out of room to keep it) or when a pass forward is **not taken and controlled** (GE-17). Nobody plays as if that will not happen: a man under a mark looks for the pass forward first. | Auto · Report |
| GE-11 | **The double**: a second defender within reach of a carrier joins the duel as a crowd (MX-10): his options to keep it shrink (no shield against two, no turn into the second), the ball is won or played out of it. | Auto · Report |

### The man on the ball

| ID | Requirement | Check |
| --- | --- | --- |
| GE-12 | **The duel**: a carrier who takes his man on is a matchup on the dribbling skill against the marker's tackling (and marking: the jockey), from a table (`js/content/glmatch.js`): the carrier's plays (a burst past on speed, a turn or a spin on agility, a step-over or a drag-back on technique, the shoulder through on power) against the marker's counters (the slide, the poke, the jockey and the turn, the shoulder). Won, he is past (the man beaten has to turn, MX-20); escaped, still on it and still marked, a step on; countered, the ball is the marker's (the tackle won, or poked loose). The picture plays each one. | Auto · Report |
| GE-13 | **What a man does with it is his position's**, then his own numbers, then the moment: | Auto (spread) |
|  | - **A striker** keeps it and gets it central: to the shooting lane, to the box; his set is the shot's moves (the cut inside onto his stronger foot, the quick shot, the chip, the finesse, the shot round a man); elusive when he is closed down (a turn, a spin), and he can take the shot contested (with a man on him, a block likely: GE-16). | |
|  | - **A midfielder** passes (short, through, the switch, lofted over, the one-two) and beats men with elusive moves (the spin, the knock-on and sprint, the juke, the step-over, the drag-back); shoots from the edge of the box when it is on. | |
|  | - **A defender** passes: short to a free man, long to a forward, the switch, and **the clearing pass**, a ball to a place up the field (the space ahead of his forwards, a channel, into touch when there is nothing on) even with a man on him. A defender never plays it back. With the ball he carries it up the field only steadily and only when the other side sits back (a defensive plan, GE-20). | |
|  | - **A goalkeeper** holds what he catches and distributes it (rolled or thrown to a free man, kicked long, a goal kick played short or long by the plan), and sweeps behind his line. | |
| GE-14 | **Dribblers lean elusive, not aggressive**: taking a man on is mostly the moves that go round him (agility and technique), less the shoulder through (power), by the man (a big strong striker more of the shoulder), his place (more in the last third, less in his own half) and his legs (a tired man less of both). | Auto · Report |
| GE-15 | **Passing is a read of an opening**, not a rate: the passer weighs every team-mate he can see (GE-8) by how open he is (the nearest defender to him and to the ball's path, the time the ball takes to get there against the time the defenders take to get to its path), how far forward he is, how much danger he is in going forward (the box, the shooting lane), and the risk of the pass (its length, a ball through or over men). He plays the best of them, or keeps it, or takes the shot. A midfielder looks for the forward pass first; a defender plays it to a place on the field as well as to a man. | Auto · Report |
| GE-16 | **The shot**: taken when it is on: its worth is where it is from (distance, angle, the men between, where the goalkeeper is: the goal he can see) and the shooter's shooting PAST. A man takes a shot when it is worth more than what he could make of keeping it, counted with the chance of losing it on the way; so an extra touch to make a good chance a great one is taken only when it is safe. More shots, not prettier ones. A shot is the shooter's matchup against the blockers in its line (each a counter) and then the goalkeeper (the keeping skill): on target or not by the shooter's technique and the strike, saved or not by the keeper's read and reach (GE-24). | Auto · Report |
| GE-17 | **Receiving** is a matchup: the receiver's receiving PAST against the ball (its pace, its height, a bounce, a ball over the shoulder) and the man on him: taken clean (the ball where he wants it), a heavy touch (a step away from him, his marker's chance to nick it) or lost (loose, or the marker's). Taken on the foot, the thigh, the chest or the head by how high it comes. A pass forward that is not taken and controlled loses the ball, as it does on a pitch. | Auto · Report |
| GE-18 | **Headers**: a ball in the air is a duel for whoever can get to it (heading power for the leap and the knock, technique for the timing, reading for the place): won, it goes where the header means (cleared, flicked on, down to a team-mate, at goal); the man who loses it is knocked off the ball. A diving header for one at waist height; a big foot stretched out to it instead where it comes too low (the redirect). | Auto · Report |
| GE-19 | **Tackles and fouls are matchups**, never a rate: the tackle a counter in the duel; a foul is the tackler's counter gone wrong (he got the man, not the ball: the play beat him late), worth a card by how late and how reckless (a slide from behind, a man through on goal). In his own box a defender who has been beaten stays on his feet. | Auto · Report |

### The side's plan

| ID | Requirement | Check |
| --- | --- | --- |
| GE-20 | **Each club plays its own way**: its formation (GP-6) and its plan, picked by its manager from its players: **possession** (keep it, short passes, patient), **direct** (long to the forwards early), **counter** (sit deep, break fast when it is won), **press** (high line, close the ball down in their half), **wing play** (wide, crosses), **low block** (deep and compact). The plan sets the defensive line's height, how compact the shape is, who presses and when, how far a side goes forward and how it passes. A side behind late changes it (more direct), a side ahead late sits deeper. | Auto · Report |
| GE-21 | **Advancing the line**: a side with the ball pushes its shape up as the ball goes forward and keeps men behind it by its plan; a side without it drops and compacts goal side. The ball going into the other side's last third and box is the point of possession; the report prints touches in the box, possession, shots for and against. | Report |
| GE-22 | **No rates and no magic numbers**: everything the tuner holds for Globall is a lever with a meaning in the game (a pace, a reach, a time, a plan's line height, a table's plays), not a chance of something happening. Where the old rules had a chance (a mark, a pass cut out, a miss, a block, a save, a foul, a card, a cross, a clearance), the engine has a read, a matchup or a movement race. | Auto (no chance in the tuner) |
| GE-23 | **The record**: every action records each man's run (from, to, his mover) and his acts (receive, carry, pass, shoot, tackle, poke, jockey, head, dive, catch, throw, fall, get up) on the play, so every camera plays the sim, not an invention (MX-11). | Auto |
| GE-24 | **The goalkeeper**: set as the shot is coming (on his toes, weight forward, by his read), across his line with the ball, off it to narrow the angle; the shot against him a matchup of his keeping against the strike: **caught** (held in the hands, gathered to the chest), **parried** (out to a side, loose or for a corner), **tipped** (over the bar or round the post), **punched** (a cross under pressure), **smothered** (at a man's feet), or beaten. Crosses he can reach he comes for. | Auto · Report |
| GE-25 | **Like football**: the report prints, per match, goals (about 2.7), shots (about 25), on target (about 9), possession, passes (about 900 attempted between the sides, about 80% found), tackles, fouls (about 22) and cards, corners (about 10), offsides; tuned to it by the levers. | Report |

## Stage 12 — The animation pass (10 December)

The owner's direction: the same animation principles driving every animation, every transition from A to anything,
no still image moments, no movement without the body action that moves it, bodies and the ball worked out together
(layering and contact), bodies that touch with an impact and never pass through each other. As Kickball's pass
(docs/KICKBALL.md KB-50 … KB-60; docs/ANIMATION.md: the eight-frame rule, the rig, the moves) applied to Globall, and
everything a football broadcast would show that is not named below too.

| ID | Requirement | Check |
| --- | --- | --- |
| GV-1 | **The principles in every move**: anticipation (the wind-up before a kick, the dip before a sprint, the load before a jump), squash and stretch (landing, the plant, the stretch to a ball), follow-through and overlap (the leg after the kick, the arms after the body, the head after the turn), slow in and slow out, arcs, exaggeration sized to the picture. | Lab |
| GV-2 | **From anything to anything**: every change from one action to another blends from where the body is (AN-1), over eight frames at least (AN-0), the feet stepping (AN-4) and the turn through the angles between (AN-5). | Auto (tools/anim-states.mjs) · Lab |
| GV-3 | **No still moments**: nobody on any camera holds one drawing: between plays they breathe and shift their weight (on one leg, then the other), look about, hands on hips, a word; in a play they are in their athletic stance, alive. | Auto (AN-0) · Lab |
| GV-4 | **No movement without the body that moves it**: every change of place is stepped, run or jumped by the legs (the gaits by speed, the backpedal, the shuffle, the drop step); every turn steps round. The sim's paths are what the legs run. | Auto (planted feet do not slide) · Lab |
| GV-5 | **Bodies and the ball as one**: two or more bodies in contact, and the ball among them, are posed together and drawn in one depth pass (AN-30, AN-31): limbs interleave, the ball is in front of or behind each body as it is, a ball at a man's feet or in his hands is part of his drawing; nobody passes through anybody. | Lab |
| GV-6 | **Contact has an impact**: a shoulder, a tackle, a header duel move both bodies (the man hit gives, the hitter checks), by their power and how fast they met. | Lab |
| GV-7 | **Tackles topple**: a man tackled goes down by how he was taken (a slide through his feet: he goes over it, flipped forward; from the side: knocked across and down on his side; from behind: pitched forward), carried on by his pace, then gets up through the knees; a man who rides it stumbles on and recovers. The tackler's slide carries him on along the grass, and he gets up too. | Lab |
| GV-8 | **The poke**: the ball knocked away, the carrier's reaction (a reach after it, a stumble, a turn and chase), the poker's foot stretched in and recovering. | Lab |
| GV-9 | **Goalkeepers that keep**: the set as the shot comes, the shuffle across, the dive (launch, flight, the hands to the ball, down on the side, the ball held to the chest), the catch at the chest or above the head (the ball in the gloves, gathered in), the parry, the tip over and round, the punch, the smother at the feet, coming for a cross (up through a crowd, the knee up), and the distribution: the roll, the throw, the drop kick and the punt, the goal kick. | Lab |
| GV-10 | **Receiving**: the ball taken on the inside of the foot (the foot drawn back to cushion it), the sole (stopped dead), the thigh (lifted to it and dropped away), the chest (chest out to it, then hollowed so it drops to the feet), the head (cushioned down); a heavy touch shown as the ball running away from him. | Lab |
| GV-11 | **Kicks of every kind**: the pass with the inside of the foot (the hips open, the ankle locked), the driven pass and the shot with the laces (the plant beside the ball, the knee over it, the follow-through), the lofted ball (leaning back, under it), the chip, the cross (wrapped round it), the volley and half volley, the bicycle; a foot stretched out to reach a ball (the toe poke, the stab, the slide to get a touch on it: the redirect). | Lab |
| GV-12 | **Defending footwork**: the marker in front of the man backpedals and shuffles facing him (low, side on, the feet never crossing, on his toes), drops a step and turns to run with him when he goes past, closes down at a sprint and slows into the jockey. | Lab |
| GV-13 | **Headers**: the jump (two feet or one, the arms up for leverage, the neck snapping through), the duel (two up together, shoulders meeting, one winning it), the diving header, the flick-on, the clearing header (up and through it), the defensive header back to the keeper. | Lab |
| GV-14 | **The dribbler's moves**: the knock-on and sprint, the step-over, the drag-back, the spin (round the ball, the sole on it), the juke (a shoulder dropped one way, out the other), the shield (back to the man, an arm out, low), each with the marker's reaction (sold, recovering, turning). | Lab |
| GV-15 | **The throw-in**: the ball behind the head with both hands, the arch, the throw over (the trailing foot dragged on the line), the ball's flight (spin and a bounce where it lands). | Lab |
| GV-16 | **The ball as a ball**: rolling with its spin, slowing on the grass, bouncing (squashed on the frame it lands, lower each time), in the air under gravity, curling with the spin it was struck with (a curled shot or cross bends), its pace from the kick's power and how true it was struck; never moving without the thing that moved it. | Auto · Lab |
| GV-17 | **The small players** of the stadium camera are animated bodies, not sprites: each a small stick figure posed every frame from how the sim has him moving and what he is doing (as Kickball's KB-54), with the stances, runs, turns, kicks, tackles, falls, headers and celebrations above. | Lab |
| GV-18 | **The rest of a match** (everything a match has that is not named above): the referee running with play and his signals (advantage, the whistle, the cards), the assistants' flags, the wall (lined up, jumping, turning its back), the free-kick taker's run-up, jostling in the box at corners, a man fouled down and helped up, appeals, the bench and the manager on the touchline, substitutions (the board, the handshake, the jog off), the net taking the ball, the goal celebrations (together, piling on), the restart of the kick-off. | Lab |

## Stage 13 — The leagues and the cup (10 December)

| ID | Requirement | Check |
| --- | --- | --- |
| GC-5 | **Four leagues of sixteen clubs**, one in each of four countries made up for the game (each its own league name, its own way with club names, kits and players' names); today's twelve clubs and four more are the home league. Sixty-four clubs, each with everything GC-1 gives a club (a name, a code, a kit, a formation and a plan, a squad and a bench, a mark). | Auto |
| GC-6 | **The season**: thirty matches a club, every other club in its league twice (home and away), one match a week. | Auto |
| GC-7 | **The table** as the Premier League's: three points for a win, one for a draw, none for a loss; level on points, goal difference, then goals scored, then the points between the clubs level. | Auto |
| GC-8 | **A league match can be drawn**: ninety minutes and stoppage time, no extra time or penalties. The Book's match bet has three outcomes (home, draw, away). | Auto · Game |
| GC-9 | **The cup**: after the season, the top two of each league go to an eight-club knockout across the countries: quarter-finals (each league's winner drawn against a runner-up from another league), semi-finals and a final, each one match with extra time and penalties if level. A champion of each league and a cup winner, kept in the annals. | Auto |
| GC-10 | **The offseason** after the cup. | Auto |
| SL-10 | **Offseasons staggered**: across every sport with a season, no more than two sports are off in any week of the year. Checked over several years of the calendar. | Auto |

### Stage 13 as built

- **The year** (SL-10, `content/calendar.js`): every league now keeps one year of 36 weeks (180 runs), each season at
  its own place in it. Grid Iron (14 weeks) and Kickball (20, then its 3 of playoffs) open the year; Globall's 30 weeks
  start in the fourth week, then its cup's 3; DribbleHoops' 18 start in the 24th week and run into the next year. Off
  per week: Globall alone (weeks 1–3), nobody (4–5), DribbleHoops (6–14), DribbleHoops and Grid Iron (15–23), Kickball
  and Grid Iron (24–36). A browser's first run is still Kickball's first day; Globall's season starts on its 16th.
- **The clubs** (GC-5, `content/clubs.js`, `content/abroad.js`): the home league's 16 (the twelve and Velvet Croupiers,
  Neon Jackpots, Harbor Dealers, Copper Chips) and three countries abroad: **Vellmark** (Vellmark Premier: Ostrand
  Ravens, Kelby Anchors …), **Corazón** (Liga Corazón: Atlético Valdera, Deportivo San Telmo …) and **Tessaly**
  (Tessaly Serie: Aurenza Calcio, Belmonte Lupi …), each country with its own naming, players' names, kits and
  formations. All 64 are `CLUBS` (by index); the Book, SportNet, the athletes and the logo maker list the home 16.
- **The season** (GC-6, GC-7): a double round robin, one round a week (eight matches over the week's five days: one,
  two, two, two, one); the table by points, then goal difference, then goals scored, then the name (the points between
  the clubs level are not yet a tie-break). The leagues abroad play theirs alongside, every match played out from its
  seed as the day begins (quick: without keeping where everyone stood), about three seconds of play a day.
- **The Book** (GC-8): a league match's bets are the win in ninety minutes, the draw (on the first row) and the win
  by two; the cup's are the ladder as before. The three chances come from the price's margin (sport/lines.js).
- **The cup** (GC-9): the quarter-finals on the cup's first day (each league's winner at home to the next league's
  runner-up: home against Vellmark's, Vellmark's against Corazón's …), the semi-finals a week on, the final a week
  after; every tie one match, extra time and penalties if level. The annals keep each league's champion, the table,
  the cup's rounds and winner, and the leading scorers.

## Interpretations to confirm

1. **The faceoff table.** You gave tackle → run, chase → juke, poke → pass. The other cells are read as the carrier's
   move going through: press gains ground but stays marked; juke shakes the mark but gains little; an unread pass goes
   back to the nearest teammate.
2. **The six targets.** Read as: high post, low post, high corner, low corner, high (over the keeper), between the legs.
   From a side the four post and corner targets are open; from the centre all six, less one for each defender in the
   way.
3. **Order of a shot**: the miss roll first, then any block, then the goalkeeper's read.
4. **Corners** as a faceoff: near post / penalty spot / far post against the defence crowding one.
5. **Formations** belong to the clubs (GP-6): Burien Boogeys and Polar Markers 4-4-2, Paradise Rollers and Felt High
   Rollers 4-3-3, Haven Rascals and Urban Pit Bosses 3-5-2, Alley Pips and Satin Antes 5-3-2, Basement Hustlers 5-2-3,
   Royal Sharks 3-4-3, Lunar Snake Eyes 3-3-4, Molten Boxcars 4-2-4. Which club has which was my pick; say if any
   should swap. The match is played, not drawn (GS-3), so a formation shapes how a club plays and with it
   how its matches come out.
6. **Clubs**: a league of twelve clubs of mixed animals, rather than one animal to a team. Say if each club should be
   one animal.
7. **Extra time** two periods of 22:30; **shootout** five a side, then sudden death.
8. **Bets**: win (any way), win in normal time, win by two in normal time. Say if a correct score or "to score first"
   should be there instead.
9. **Length**: about 15 minutes on screen; stoppage 1–5 minutes a half.
10. **Commercials** before, at half time, before extra time and before the shootout.
11. **Ends**: the clubs change ends at half time and between the periods of extra time; the first club attacks the
    right-hand goal first. Extra time kicks off as the halves do.
12. **The clock** runs through the close-ups, celebrations and replays (a goal takes 80 match seconds to the kick-off,
    some eleven on screen: the reaction 1.6, the celebration about 4, the strike again 1 to 1.6, the net 2, the side
    scored on, the desk), as a real match clock does; it stops only for the commercials.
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
19. **The goal's order on screen**: the ball in on the stadium camera, the reaction there, the celebration close up
    (live), then the replay (the strike close up, the view from behind the net), the side scored on, the desk. A miss:
    the shot, again from behind the net, then the shooter. Saves are not shown from behind the net; say if they should be.
20. **Off the woodwork** is the picture's only: a miss is a goal kick either way (the rules do not put a rebound back
    in play). Say if a ball off the post should stay live.
21. **Near post, far corner** from an angle is a reading of "take the attack angle into consideration for the post
    shots"; the goalkeeper's pick is on the same side.

22. **The bodies**: "lanky" is gone. The close-ups' players were long-legged cartoon figures drawn a third longer in
    the leg; they are athletes now (TV-12), a little bigger in the picture (about 71 pixels tall) so the form shows, and
    their drawn heads half as big again, not doubled (TV-12, head to body).
    The small players of the live stadium camera are still the nine-pixel sprites: say if those should be the athlete
    too (it reads from about 14 pixels tall).
23. **The highlights' cameras** are in the studio show only. Say if the live match should cut to them too (a goal's
    replay from behind the goal before the strike close up, say), and which of the three angles to keep, drop or add
    (a crane over the box, a camera running with the scorer).

24. **The ball back** is a pick like the others now, so it happens about a tenth as often as a faceoff, and it travels
    to a real man behind (about twelve units back on average) instead of to a spot roughly level. The tuner's number
    for it (*Marked: plays it back*) is a weight against the other picks, no longer a chance: at 1 a marked carrier is as
    keen to play it back as to press.
25. **Unmarked means advance.** An unmarked carrier used to pass about three times in four; now they run unless a man is
    clear ahead. With the marking chance turned up to always, nearly every run ends in a mark and a faceoff.
26. **The box is for shooting** (GR-31): both box chances are 100% as they come, for every outfield position, and a
    marked carrier there cannot pick the pass. The price is more shots that miss: about 20 of 35 a match.
27. **Throw-ins come from pokes and clearances** (GR-36). A pass or a shot never goes out over the touchline.
28. **The reaction time** each player has (GP-7) is in the picture only; the rules read the shape without it.
29. **Home**: no club had a home ground, so the first club named for a match (the Book's first row) is at home
    (GB-34). The bar always had it first; now the crowd is its too.
30. **"Penalty kicks are the same"** is read as: a penalty in play is taken as a shootout's kick, shown from the same
    camera behind the kicker (GR-41).
31. **How far the goalkeeper walks up** holding a caught ball: right to the edge of the penalty box (the big box,
    its line 16 units out), not the goal box (the small one in front of the goal). The other side's forwards each stand
    by one of his midfielders.
32. **The numbers at the end** come after the winners celebrate, with the announcers, and the post-game show (its
    commercial break, then the highlights) follows. "Misses" is *Off target*; possession is the share of the ball's
    time in play.
33. **The goals again after a break** are this match's (the latest four; its two best chances if nobody has scored).
    The other sports' own breaks do not do this yet: docs/HIGHLIGHTS.md, HL-9.
34. **Defenders clear it** from anywhere in their own half; how keen they are falls away to nothing at halfway, so
    deep in their box they almost always clear and near halfway they mostly pass. A clearance over the far goal line
    (a goal kick) is in the rules but almost never happens with the tuner's lengths.
35. **"Replays should queue"** is read as GB-37: a replay waits for a calm moment rather than following its
    moment, and a foul's shows as its free kick or penalty is set up. **"Game should continue while the replay is
    happening"** is read as the replay drawn over the live broadcast with the match in a corner inset, so it never
    lengthens a stoppage; a "lull" is any spell of the ball moving between the boxes without a moment, about a second
    and a quarter of screen time or more. With the defaults, per match about 7 saves of 8, every booking and about 1.5
    other fouls are shown again, some 12 replays in all.
36. **"Little animal people"** is read as the athletes drawn smaller (about two thirds of a close-up's size) in the
    tunnel; the anthems are each club's, under one flag: the league's (the House's palm and sun), since no club has a flag.
37. **The bench** is five a club, the same places for all (a goalkeeper, a defender, two midfielders, a forward). A
    goalkeeper is only taken off to go all out (GL-2), never for a tired one, so the bench goalkeeper does not play.
38. **"Stats accurate to that season"**: the House had no season of player numbers to show, so the season before it
    kept count is now played for real (22 matches a club, `tools/season0.mjs`): the clubs' records changed with it
    (Paradise Rollers and Felt High Rollers 17-5 at the top, Alley Pips 5-17 at the foot).

39. **Draws are back in the league** (GC-8): the bets on a league match are home, draw and away; extra time and
    penalties only in the cup. The old ladder (to win, in normal time, by two) is the cup's.
40. **The cup** (GC-9): a league's winner meets a runner-up from another league in the quarter-finals; after that the
    draw is open. Single matches, not two legs.
41. **Defenders never play it back** (GE-13), read as: no pass from a defender to a man behind him, the goalkeeper
    included. A defender under pressure clears it to a place instead.
42. **Technique as the base** (GE-5) read as: it scales a man's power, agility and speed in that skill (0.7 to 1.3
    times), and is the cleanness of his touch.
43. **Like football** (GE-25): the targets are a real top league's averages; the old game's 29 shots a match with 16
    missed was a game of rates, and comes down.

44. **The broadcast's clock and the sim's** (GE-23, GV-4, TV-24, settled 15 December): the broadcast now shows one match
    second a second (tuning rate 1), and every beat on the pitch, set-ups, bookings, goal reactions and live close-ups
    included, is drawn where the sim's track has everyone. A new period's kickoff is a cut (the teams changed ends in the
    break). A slide tackle is the sim's lunge: it starts when the sim lunges, slows evenly along one line to a stop past
    where the ball was, and he is down a moment (0.45 s) before he gets up (GB-27). Headers are won by a man who gets to
    the ball, and a ball met, flicked, lost or miscontrolled goes on from where it was met, never from the man who struck
    it. The checks: the drawn positions within 0.5 m of the sim at every sampled moment, no frame over a sprint, the ball
    never jumping between plays (GB-24, GB-27, TV-24).
45. **Throw-ins** come from the ball as it runs: a misplaced pass runs on the way it was struck, a deflection keeps
    half its pace off its line, a tackle near the line goes the safe way, out over it, and a long clearance misses by
    more the longer it is. About 16 a match (a real league has nearer 40).

## Stage 11 as built (the engine, 600 ms a match)

From 30 matches with the tuner's defaults: 2.8 goals a match, 19 shots (6.8 on target, 2.6 scored, 3.8 saved, 6.4
blocked, 5.9 missed), 810 passes (75% found their man), 27 tackles won and 30 balls poked loose, 26 fouls (2.3 yellow
cards, 0.1 red), 8.4 corners, 3.7 offsides, 28 crosses, 16 throw-ins, 1.7 penalties in play; about one league match in
four drawn.

## As built: the numbers the report shows (the old rules, before Stage 11)

With the tuner's defaults, 300 matches (`npm run report:globall 300`): 2.6 goals a match in normal time; about 29
shots a match (2.7 goals, 7.9 saved, 15.9 missed, 2.5 blocked). About 126 passes (67 found their man), 21 of them
lofted (fewer than 1 in 12 cut out), 35 balls back (8 kept in the other half), 14 quick balls and 12 clearances from
defenders in their own half (4 won back, 5 lost, 3 into touch); 1 cross a match from open play, half of them cut out.
About 9 fouls a match (2.4 yellow cards, 0.07 second yellows, 0.03 straight reds), 0.36 penalties (0.27 scored), and
2.7 free kicks against a wall (1.1 struck at goal, 0.29 of those into the wall, 0.07 goals; 1.6 crossed in). 16 goal
kicks, 6 corners and 14 throw-ins; the goalkeeper holds 5 caught balls a match and boots 0.6 at once off a fast break.
About 440 faceoffs (21 tackles won, 36 balls poked loose). Passes now take their time by how far they go and every
restart is set up first, so fewer plays fit in a match than before (440 faceoffs, down from 860). 70% of matches are
settled in normal time, 16% in extra time, 14% on penalties. A match runs about 17.7 minutes on screen with its breaks
(the numbers at the breaks, the goals again after them). On the stadium camera, movement is over a sprint about 1% of
the time, and never faster than a slide.

With legs and the bench (GL-1), 120 matches: 7.5 substitutions a match (both sides) in 3.4 stoppages, on average at the
77th minute, mostly midfielders and forwards; legs at the end average 0.73. Goals stay about 2.4 a match in normal time
(29 shots), and the walk-out, the anthems and the introductions put about 50 seconds on the screen before the kick-off
(a match about 19 minutes on screen with its breaks).
